// The only place that talks to SQLite. Every query binds its values; no SQL is built from user text.
// Points are stored unencrypted on the device (no SQLCipher yet).
import * as SQLite from 'expo-sqlite';

import type { Booked } from '../core/appearances';
import { fullyAsleepDays, shiftExpiry } from '../core/awake';
import { DEFAULT_DAILY_DAYS, expiryFor, resolveDays } from '../core/expiry';
import { MAX_PER_CATEGORY } from '../core/limits';
import type { BackupPoint } from '../core/backup';
import { isPace } from '../core/pace';
import type { Category, Pace, Point, Settings } from '../core/types';

let opened: Promise<SQLite.SQLiteDatabase> | null = null;

/** Versioned migrations, applied in order using PRAGMA user_version. Never edit one that has shipped. */
const MIGRATIONS: string[] = [
  // 1: points, plus a small key-value table for settings, the booked reminders and first-run flags.
  `CREATE TABLE points (
     id TEXT PRIMARY KEY NOT NULL,
     kind TEXT NOT NULL DEFAULT 'note',
     text TEXT NOT NULL,
     answer TEXT,
     category TEXT NOT NULL CHECK (category IN ('daily', 'long_term')),
     private INTEGER NOT NULL DEFAULT 0,
     archived INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     appearances INTEGER NOT NULL DEFAULT 0,
     last_appeared_at TEXT
   );
   CREATE INDEX points_live ON points (archived, category);
   CREATE TABLE kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
  // 2: Daily points can stop after a few days. Existing points never expire.
  `ALTER TABLE points ADD COLUMN expires_at TEXT;`,
  // 3: each point's share of the turns. Existing points stay Normal.
  `ALTER TABLE points ADD COLUMN pace TEXT NOT NULL DEFAULT 'normal';`,
  // 4: the user's own recording of a point (a file name in the app's documents folder).
  `ALTER TABLE points ADD COLUMN voice TEXT;`,
];

export function db(): Promise<SQLite.SQLiteDatabase> {
  if (!opened) {
    opened = (async () => {
      const d = await SQLite.openDatabaseAsync('memorysky.db');
      await d.execAsync('PRAGMA journal_mode = WAL;');
      const row = await d.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      let version = row?.user_version ?? 0;
      while (version < MIGRATIONS.length) {
        const sql = MIGRATIONS[version];
        const next = version + 1;
        await d.withExclusiveTransactionAsync(async (tx) => {
          await tx.execAsync(sql);
          // PRAGMA cannot take a bound value; `next` is a number from this file, never user input.
          await tx.execAsync(`PRAGMA user_version = ${next}`);
        });
        version = next;
      }
      return d;
    })().catch((e) => {
      opened = null;
      throw e;
    });
  }
  return opened;
}

interface PointRow {
  id: string;
  kind: string;
  text: string;
  answer: string | null;
  category: string;
  private: number;
  archived: number;
  created_at: string;
  updated_at: string;
  appearances: number;
  last_appeared_at: string | null;
  expires_at: string | null;
  pace: string | null;
  voice: string | null;
}

const toPoint = (r: PointRow): Point => ({
  id: r.id,
  kind: r.kind === 'qa' ? 'qa' : 'note',
  text: r.text,
  answer: r.answer,
  category: r.category === 'long_term' ? 'long_term' : 'daily',
  private: r.private === 1,
  archived: r.archived === 1,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  appearances: r.appearances,
  lastAppearedAt: r.last_appeared_at,
  expiresAt: r.expires_at ?? null,
  pace: isPace(r.pace) ? r.pace : 'normal',
  voice: r.voice ?? null,
});

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export async function listPoints(): Promise<Point[]> {
  const d = await db();
  const rows = await d.getAllAsync<PointRow>('SELECT * FROM points ORDER BY created_at, id');
  return rows.map(toPoint);
}

/** Adds a point unless its category is full. The count and insert are one statement, so two quick taps cannot pass the limit. */
export async function addPoint(text: string, category: Category, expiresAt: string | null = null): Promise<boolean> {
  const d = await db();
  const now = new Date().toISOString();
  const r = await d.runAsync(
    `INSERT INTO points (id, kind, text, answer, category, private, archived, created_at, updated_at, expires_at)
     SELECT ?, 'note', ?, NULL, ?, 0, 0, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM points WHERE category = ? AND archived = 0) < ?`,
    newId(), text, category, now, now, category === 'daily' ? expiresAt : null, category, MAX_PER_CATEGORY,
  );
  return r.changes === 1;
}

export async function editPoint(id: string, text: string): Promise<void> {
  const d = await db();
  await d.runAsync('UPDATE points SET text = ?, updated_at = ? WHERE id = ?', text, new Date().toISOString(), id);
}

/** Moves a point to the other category unless that one is full. A Daily point then comes back for `days` days from `first` (see core/firstDay). */
export async function movePoint(id: string, category: Category, first: Date, days: number = DEFAULT_DAILY_DAYS): Promise<boolean> {
  const d = await db();
  const r = await d.runAsync(
    `UPDATE points SET category = ?, updated_at = ?, expires_at = ?, pace = 'normal'
     WHERE id = ? AND category <> ?
       AND (archived = 1 OR (SELECT COUNT(*) FROM points WHERE category = ? AND archived = 0) < ?)`,
    // A Daily point always has a last day; Long-term has none.
    category, new Date().toISOString(), category === 'daily' ? expiryFor(first, resolveDays(days).days).toISOString() : null, id, category, category, MAX_PER_CATEGORY,
  );
  return r.changes === 1;
}

/** Sets the last day of a live Daily point: it comes back for `days` days from `first`. */
export async function setDays(id: string, days: number, first: Date): Promise<void> {
  const d = await db();
  const { days: n } = resolveDays(days);
  await d.runAsync(
    "UPDATE points SET expires_at = ?, updated_at = ? WHERE id = ? AND category = 'daily' AND archived = 0",
    expiryFor(first, n).toISOString(), new Date().toISOString(), id,
  );
}

export async function setPrivate(id: string, value: boolean): Promise<void> {
  const d = await db();
  await d.runAsync('UPDATE points SET private = ?, updated_at = ? WHERE id = ?', value ? 1 : 0, new Date().toISOString(), id);
}

export async function setPace(id: string, pace: Pace): Promise<void> {
  if (!isPace(pace)) return;
  const d = await db();
  await d.runAsync('UPDATE points SET pace = ?, updated_at = ? WHERE id = ?', pace, new Date().toISOString(), id);
}

/** Stores or clears the file name of a point's own recording. */
export async function setVoice(id: string, voice: string | null): Promise<void> {
  const d = await db();
  await d.runAsync('UPDATE points SET voice = ?, updated_at = ? WHERE id = ?', voice, new Date().toISOString(), id);
}

export async function putAway(id: string): Promise<void> {
  const d = await db();
  await d.runAsync('UPDATE points SET archived = 1, updated_at = ? WHERE id = ?', new Date().toISOString(), id);
}

/** Brings a put-away point back unless its category is full. `first` is day 1 of a Daily point (see core/firstDay). */
export async function bringBack(id: string, first: Date): Promise<boolean> {
  const d = await db();
  const r = await d.runAsync(
    `UPDATE points SET archived = 0, updated_at = ?, expires_at = CASE WHEN category = 'daily' THEN ? ELSE NULL END
     WHERE id = ? AND archived = 1
       AND (SELECT COUNT(*) FROM points p WHERE p.category = points.category AND p.archived = 0) < ?`,
    new Date().toISOString(), expiryFor(first, DEFAULT_DAILY_DAYS).toISOString(), id, MAX_PER_CATEGORY,
  );
  return r.changes === 1;
}

/** Puts away Daily points whose last day has ended. Runs whenever reminders are rebooked. */
export async function putAwayExpired(now: Date): Promise<void> {
  const d = await db();
  await d.runAsync(
    'UPDATE points SET archived = 1, updated_at = ? WHERE archived = 0 AND expires_at IS NOT NULL AND expires_at <= ?',
    now.toISOString(), now.toISOString(),
  );
}

/**
 * When the user wakes: each live Daily point's last day moves later by the whole reminder windows spent
 * Asleep (counted from the later of the Asleep tap and the point's creation). One transaction.
 */
export async function shiftDailyExpiry(settings: Settings, since: Date, wakeAt: Date): Promise<void> {
  const d = await db();
  await d.withExclusiveTransactionAsync(async (tx) => {
    const rows = await tx.getAllAsync<{ id: string; created_at: string; expires_at: string }>(
      "SELECT id, created_at, expires_at FROM points WHERE archived = 0 AND category = 'daily' AND expires_at IS NOT NULL",
    );
    for (const r of rows) {
      const days = fullyAsleepDays(settings, since, wakeAt, new Date(r.created_at));
      if (days > 0) await tx.runAsync('UPDATE points SET expires_at = ? WHERE id = ?', shiftExpiry(r.expires_at, days), r.id);
    }
  });
}

/** Adds the points of a backup in one go (the plan already kept each category within its limit). */
export async function restorePoints(points: readonly BackupPoint[]): Promise<void> {
  const d = await db();
  const now = new Date().toISOString();
  await d.withExclusiveTransactionAsync(async (tx) => {
    for (const p of points) {
      await tx.runAsync(
        `INSERT INTO points (id, kind, text, answer, category, private, archived, created_at, updated_at, expires_at, pace)
         VALUES (?, 'note', ?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
        newId(), p.text, p.category, p.private ? 1 : 0, p.archived ? 1 : 0, now, now, p.category === 'daily' ? p.expiresAt : null, p.pace,
      );
    }
  });
}

/** Only a put-away point can be deleted for good. */
export async function deleteForGood(id: string): Promise<void> {
  const d = await db();
  await d.runAsync('DELETE FROM points WHERE id = ? AND archived = 1', id);
}

export async function getValue(key: string): Promise<string | null> {
  const d = await db();
  const row = await d.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setValue(key: string, value: string): Promise<void> {
  const d = await db();
  await d.runAsync('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

/**
 * Adds the appearances of reminders that have passed, then stores the reminders still to come,
 * in one transaction so a count is never added twice.
 */
export async function recordAppearances(
  counts: Map<string, number>,
  lastAt: Map<string, string>,
  passed: number,
  latest: Booked | null,
  future: Booked[],
): Promise<void> {
  const d = await db();
  await d.withExclusiveTransactionAsync(async (tx) => {
    for (const [id, n] of counts) {
      await tx.runAsync(
        `UPDATE points SET appearances = appearances + ?,
           last_appeared_at = CASE WHEN last_appeared_at IS NULL OR last_appeared_at < ? THEN ? ELSE last_appeared_at END
         WHERE id = ?`,
        n, lastAt.get(id) ?? '', lastAt.get(id) ?? null, id,
      );
    }
    await tx.runAsync(
      'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      'booked', JSON.stringify(future),
    );
    if (latest) {
      // The most recent reminder that has passed: its points glow on Home and open as a moment.
      await tx.runAsync(
        'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        'lastShown', JSON.stringify(latest),
      );
    }
    if (passed > 0) {
      // Reminders whose time has passed, in total. Used only to open the sky early while testing.
      await tx.runAsync(
        `INSERT INTO kv (key, value) VALUES ('remindersPassed', ?)
         ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + ? AS TEXT)`,
        String(passed), passed,
      );
    }
  });
}
