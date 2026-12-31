// Books reminders with the OS. No timers, no background task: this runs only when the app opens or
// comes to the front, and after a point or setting changes. Everything after that is the OS's job.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { bookReminders, countPassed } from '../core/booking';
import { reminderData } from '../core/lateness';
import { emptyShown, olderShown, shownFor } from '../core/moment';
import { MAX_BOOKED, MAX_BOOKED_ANDROID } from '../core/planner';
import { SILENT_CHANNEL, soundFor, unusedChannels } from '../core/sounds';
import { serialLatest } from '../core/serialLatest';
import type { Settings } from '../core/types';
import { getValue, listPoints, putAwayExpired, recordAppearances } from '../data/db';
import { strings } from '../i18n/strings';
import { categoryColour } from '../theme/calmStudy';
import { openChannelSettings } from './phoneSettings';

/** The one notification that says how reminders will sound (Settings, "Hear it"). */
const SAMPLE_ID = 'sound-sample';
const isSample = (n: Notifications.Notification): boolean => n.request.identifier === SAMPLE_ID;
export { isSample };

/** Shows reminders quietly even while the app is open. Call once at start-up. */
export async function initNotifications(channelName: string): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: isSample(n), shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync(SILENT_CHANNEL, {
        name: channelName,
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: null,
        vibrationPattern: null,
        enableVibrate: false,
      });
    } catch {
      // A missing channel only means Android uses its default; reminders still work.
    }
  }
}

/** Creates the channel of the chosen sound if it is not there yet. An existing one keeps what the user changed in the phone's settings. */
async function ensureSound(settings: Settings): Promise<{ channel: string; file: string | null }> {
  const s = soundFor(settings);
  if (Platform.OS === 'android' && s.file) {
    try {
      await Notifications.setNotificationChannelAsync(s.channel, {
        name: strings(settings.language).soundChannel,
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: s.file,
        vibrationPattern: null,
        enableVibrate: false,
      });
    } catch {
      // A missing channel only means Android uses its default; reminders still work.
    }
  }
  return s;
}

/** After the reminders have moved to the chosen sound's channel, takes the others off the phone's list. Never throws. */
async function dropUnusedSounds(inUse: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    const existing = ((await Notifications.getNotificationChannelsAsync()) ?? []).map((c) => c.id);
    for (const c of unusedChannels(existing, inUse)) await Notifications.deleteNotificationChannelAsync(c);
  } catch {
    // They just stay in the list.
  }
}

/** Shows one notification now, with the chosen sound, at the phone's own volume. */
export async function hearSound(settings: Settings): Promise<void> {
  try {
    const s = await ensureSound(settings);
    const t = strings(settings.language);
    await Notifications.scheduleNotificationAsync({
      identifier: SAMPLE_ID,
      content: { title: t.notifTitle, body: t.soundSample, sound: s.file ?? false },
      trigger: Platform.OS === 'android' ? { channelId: s.channel } : null,
    });
  } catch {
    // Notifications are off: nothing to hear.
  }
}

/** Takes the sample out of the shade when Settings is closed. */
export async function clearSample(): Promise<void> {
  try {
    await Notifications.dismissNotificationAsync(SAMPLE_ID);
  } catch {
    // It just stays until swiped away.
  }
}

/** Opens the phone's own page for the reminder sound, where any tune on the phone can be chosen (Android). */
export async function choosePhoneTune(settings: Settings): Promise<void> {
  const s = await ensureSound(settings);
  await openChannelSettings(s.channel);
}

export type Permission = 'granted' | 'denied' | 'undetermined';

export async function permission(): Promise<Permission> {
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'undetermined';
  }
}

export async function askPermission(): Promise<Permission> {
  try {
    const p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Rebooks every reminder. One run at a time; a call that arrives during a run makes one more run with the newest settings. */
export const syncReminders = serialLatest<Settings>(async (settings) => {
  syncing = true;
  try {
    await counting;
    await rebook(settings);
  } finally {
    syncing = false;
  }
});

// Counting and rebooking both read and rewrite the stored list, so they never overlap.
let syncing = false;
let counting: Promise<void> | null = null;

/** Counts the reminders that have come, without rebooking. A rebook that is already running does it anyway. Never throws. */
export function countCome(): Promise<void> {
  if (syncing) return Promise.resolve();
  counting ??= countPassed({ readBooked: () => getValue('booked'), record: recordAppearances }, new Date())
    .then(() => undefined, () => undefined)
    .finally(() => {
      counting = null;
    });
  return counting;
}

async function rebook(settings: Settings): Promise<void> {
  const t = strings(settings.language);
  const text = { title: t.notifTitle, privateOne: t.notifPrivateOne, privateMany: t.notifPrivateMany, privateExtra: t.notifPrivateExtra };
  const sound = await ensureSound(settings);
  const limit = Platform.OS === 'android' ? MAX_BOOKED_ANDROID : MAX_BOOKED;
  const result = await bookReminders(
    {
      readBooked: () => getValue('booked'),
      listPoints,
      putAwayExpired,
      permissionGranted: async () => (await Notifications.getPermissionsAsync()).granted,
      cancelAll: () => Notifications.cancelAllScheduledNotificationsAsync(),
      countBooked: async () => (await Notifications.getAllScheduledNotificationsAsync()).length,
      schedule: async (r) => {
        await Notifications.scheduleNotificationAsync({
          // Only ids and the due time travel with the notification, never point text beyond what the body already shows.
          // A wake-up prompt carries no `at` or ids, so it never counts as a late reminder or an appearance.
          content: {
            title: r.title,
            body: r.body,
            sound: sound.file ?? false,
            color: categoryColour(r.category),
            data: r.prompt ? { prompt: true, promptAt: r.at.toISOString() } : r.runway ? { runway: true, runwayAt: r.at.toISOString() } : reminderData(r),
            // Reminders stack under one entry in the shade; prompts and the "open the app" note stand alone.
            ...(r.prompt || r.runway ? {} : { threadIdentifier: 'reminders' }),
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: sound.channel },
        });
      },
      record: recordAppearances,
    },
    settings,
    new Date(),
    limit,
    text,
    { morning: t.promptMorning, afternoon: t.promptAfternoon, evening: t.promptEvening, body: t.promptBody, runwayTitle: t.runwayTitle, runwayBody: t.runwayBody },
  );
  if (!result.aborted) await dropUnusedSounds(sound.channel);
}

/** The reminder was seen in the app: take its notification out of the shade, as other apps do. Never throws. */
export async function dismissSeen(at: string): Promise<void> {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    const ids = shownFor(shown.map((n) => ({ id: n.request.identifier, data: n.request.content.data })), at);
    await Promise.all(ids.map((id) => Notifications.dismissNotificationAsync(id)));
  } catch {
    // The notification just stays; nothing else depends on it.
  }
}

/** After a point is deleted or put away: takes out of the shade any reminder whose points are all gone. Never throws. */
export async function dismissEmpty(): Promise<void> {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    const ids = emptyShown(shown.map((n) => ({ id: n.request.identifier, data: n.request.content.data })), await listPoints());
    await Promise.all(ids.map((id) => Notifications.dismissNotificationAsync(id)));
  } catch {
    // It just stays; opening it says the points are gone.
  }
}

/** Keeps one reminder in the shade: takes out the older ones when a newer one has come. Never throws. */
export async function tidyShade(): Promise<void> {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    const ids = olderShown(shown.map((n) => ({ id: n.request.identifier, data: n.request.content.data })));
    await Promise.all(ids.map((id) => Notifications.dismissNotificationAsync(id)));
  } catch {
    // They just stay; nothing else depends on it.
  }
}
