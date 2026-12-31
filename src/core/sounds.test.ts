import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { mergeSettings } from './settings.ts';
import { hasLoudness, LOUDNESS, SILENT_CHANNEL, soundFor, TUNES, unusedChannels } from './sounds.ts';

const root = new URL('../../', import.meta.url);

test('every tune and loudness has its own channel, and its file is bundled by app.json and exists', () => {
  const app = JSON.parse(readFileSync(new URL('app.json', root), 'utf8'));
  const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications');
  const bundled: string[] = plugin[1].sounds;
  const files = new Set<string>();
  const channels = new Set<string>();
  for (const tune of TUNES) {
    for (const loudness of hasLoudness(tune) ? LOUDNESS : LOUDNESS.slice(0, 1)) {
      const s = soundFor({ sound: true, tune, loudness });
      assert.ok(!channels.has(s.channel), s.channel);
      channels.add(s.channel);
      if (s.file === 'default') continue;
      assert.match(s.file!, /^[a-z_]+\.wav$/); // Android resource names
      assert.ok(existsSync(new URL(`assets/sounds/${s.file}`, root)), s.file!);
      files.add(`./assets/sounds/${s.file}`);
    }
  }
  assert.deepEqual([...bundled].sort(), [...files].sort());
});

test('sound off is silent whatever the tune', () => {
  assert.deepEqual(soundFor({ sound: false, tune: 'bells', loudness: 'loud' }), { channel: SILENT_CHANNEL, file: null });
});

test('someone who already had the gentle sound on keeps it and its channel; everyone else starts with the chime', () => {
  const before = mergeSettings({ sound: true }, 'en');
  assert.deepEqual(soundFor(before), { channel: 'points-gentle', file: 'gentle.wav' });
  const fresh = mergeSettings({ sound: false }, 'en');
  assert.deepEqual([fresh.sound, fresh.tune, fresh.loudness], [false, 'chime', 'medium']);
  const bad = mergeSettings({ sound: true, tune: 'drums', loudness: 11 }, 'en');
  assert.deepEqual([bad.tune, bad.loudness], ['gentle', 'medium']);
  assert.equal(mergeSettings({ sound: true, tune: 'bowl', loudness: 'loud' }, 'en').tune, 'bowl');
});

test('only our own unused sound channels are removed', () => {
  assert.deepEqual(unusedChannels(['points', 'points-gentle', 'points-bowl-loud', 'other'], 'points-bowl-loud'), ['points-gentle']);
});
