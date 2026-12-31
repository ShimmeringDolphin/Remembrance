// Memory Sky: write a short point once; it comes back to you through the day. See docs/PRODUCT.md.
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Linking, Platform, Share, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { makePointActions } from './src/app/pointActions';
import { useAppFonts } from './src/app/useAppFonts';
import { useListening } from './src/app/useListening';
import type { Booked } from './src/core/appearances';
import { DEFAULT_DAILY_DAYS, expiryFor, resolveDays } from './src/core/expiry';
import { dayOne } from './src/core/firstDay';
import { dueFromData, freshIds, idsFromData, momentPoints, parseShown, reviewTarget } from './src/core/moment';
import { makeBackup, parseBackup, planRestore } from './src/core/backup';
import { markSeen, NO_TIPS_SEEN, parseTips, skipAll, tipsToString, type TipId, type TipState } from './src/core/tips';
import { VOICE_SAMPLES } from './src/core/voiceSamples';
import { goAsleep, startSession, statusFor, tapAwake, type AwakeAction } from './src/core/awake';
import { isReviewed, markReviewed, parseReviewed } from './src/core/review';
import { mergeSettings } from './src/core/settings';
import { skyUnlocked } from './src/core/sky';
import { speed } from './src/core/speed';
import type { Category, Point, Settings } from './src/core/types';
import * as data from './src/data/db';
import { deviceLanguage, fill, strings } from './src/i18n/strings';
import { isSamsung, openBatterySettings } from './src/notify/phoneSettings';
import { dismissLateTip, lateTipNow } from './src/notify/timing';
import { FontContext } from './src/ui/AppText';
import { forgetVoices, setEnglishInIndian, warmVoice } from './src/notify/voice';
import { askPermission, countCome, dismissEmpty, dismissSeen, tidyShade, initNotifications, isSample, permission, syncReminders, type Permission } from './src/notify/reminders';
import { themeFor } from './src/theme/calmStudy';
import { updateWidget } from './src/widget/update';
import { HelpScreen } from './src/ui/HelpScreen';
import { MomentScreen } from './src/ui/MomentScreen';
import { Home } from './src/ui/Home';
import { SessionSheet, StartSheet } from './src/ui/SessionSheet';
import { PointSheet } from './src/ui/PointSheet';
import { SettingsScreen } from './src/ui/SettingsScreen';
import type { RestoreOutcome } from './src/ui/RestoreSheet';
import { SkyScreen } from './src/ui/SkyScreen';
import { AboutScreen } from './src/ui/AboutScreen';
import { PutAwayScreen } from './src/ui/PutAwayScreen';
import { Setup, type SetupChoice } from './src/ui/Setup';

type Screen = 'home' | 'settings' | 'sky' | 'help' | 'putaway' | 'about';

/** Test builds (Expo Go, or an APK built with EXPO_PUBLIC_TESTING=1) open the sky early. */
const TESTING = __DEV__ || process.env.EXPO_PUBLIC_TESTING === '1';

function readSettings(json: string | null): Settings {
  try {
    return mergeSettings(json ? JSON.parse(json) : null, deviceLanguage());
  } catch {
    return mergeSettings(null, deviceLanguage());
  }
}

export default function App() {
  const theme = themeFor(useColorScheme());
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => mergeSettings(null, deviceLanguage()));
  const [points, setPoints] = useState<Point[]>([]);
  const [welcomed, setWelcomed] = useState(false);
  // A line kept on the first setup screen before setup was finished.
  const [draft, setDraft] = useState('');
  const [perm, setPerm] = useState<Permission | null>(null); // null until the phone has been asked
  const [screen, setScreen] = useState<Screen>('home');
  // The phone's Back button or gesture goes back a page (to Settings from the pages it opens, else to Home) instead of leaving the app.
  useEffect(() => {
    if (screen === 'home') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setScreen(screen === 'putaway' || screen === 'about' || screen === 'help' ? 'settings' : 'home');
      return true;
    });
    return () => sub.remove();
  }, [screen]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [remindersPassed, setRemindersPassed] = useState(0);
  // Once open, the sky stays open, also after its points are deleted.
  const [skyKept, setSkyKept] = useState(false);
  const [tipSeen, setTipSeen] = useState(true);
  // Off until the saved tips are read, so a tip never flashes at start-up.
  const [tips, setTips] = useState<TipState>(skipAll());
  const [lateTip, setLateTip] = useState(false);
  const [lastShown, setLastShown] = useState<Booked | null>(null);
  // The points being gone through. `at` is the due time of their reminder, or null when none has come yet.
  const [moment, setMoment] = useState<{ ids: string[]; at: string | null } | null>(null);
  // Due times of the reminders gone through, for the bright stars on Home.
  const [reviewed, setReviewed] = useState<string[]>([]);
  const reviewedRef = useRef<string[]>([]);
  // The latest reminder the user has already opened; the dot on Review hides until the next one.
  const [seenShown, setSeenShown] = useState<string | null>(null);
  const handled = useRef(new Set<string>());
  // A tapped reminder is opening, or its first card is being read. Rebooking up to 120 reminders shares one queue in
  // the phone with the voice, so it waits until then; the reminders booked before stay in place meanwhile.
  const opening = useRef(false);
  const catchUpWaits = useRef(false);
  // The moment whose cards have been on screen: its points stay even if they are put away meanwhile.
  const shownMoment = useRef<object | null>(null);
  const response = Notifications.useLastNotificationResponse();
  // The pop-up for Awake outside the hours, and the start button a wake-up prompt opens.
  const [asking, setAsking] = useState<Extract<AwakeAction, { kind: 'ask' }> | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const settingsRef = useRef(settings);
  // Reminders are booked only after the saved settings have been read. Before that, settingsRef holds the
  // defaults (Awake), and booking with them would wake a phone that was put to sleep.
  const loadedRef = useRef(false);
  const t = strings(settings.language);
  const fonts = useAppFonts(settings.language, points);
  const { listening, toggle: listen, stop: stopListening } = useListening(points, () => settingsRef.current.language, t.speechDown);

  /** Shows what the database holds now and returns the latest reminder that has come. */
  const reload = useCallback(async (): Promise<Booked | null> => {
    try {
      setPoints(await data.listPoints());
      setRemindersPassed(Number(await data.getValue('remindersPassed')) || 0);
      const latest = parseShown(await data.getValue('lastShown'));
      setLastShown(latest);
      return latest;
    } catch {
      // Keep what is on screen.
      return null;
    }
  }, []);

  /** Books the reminders again and returns the latest reminder that has come. */
  const rebook = useCallback(async (s: Settings = settingsRef.current): Promise<Booked | null> => {
    if (!loadedRef.current) return null;
    try {
      await syncReminders(s);
    } catch {
      // Reminders are rebooked again on the next open; never surface point text in errors.
    }
    void updateWidget();
    return reload();
  }, [reload]);

  /** After opening or returning to the app: count what has come and book again, or only count while a tapped reminder is opening. */
  const catchUp = useCallback(async () => {
    if (opening.current) {
      catchUpWaits.current = true;
      await countCome();
      await reload();
      return;
    }
    catchUpWaits.current = false;
    await rebook();
    setLateTip(await lateTipNow());
    void tidyShade(); // after the timing check, which reads the notifications still in the shade
  }, [rebook, reload]);

  /** The first card has been read, or the moment is closed: do what waited. */
  const opened = useCallback(() => {
    opening.current = false;
    if (catchUpWaits.current) void catchUp();
  }, [catchUp]);

  // The voice code reads this choice; no timers or listeners.
  useEffect(() => setEnglishInIndian(settings.englishInIndian), [settings.englishInIndian]);

  // Start-up: open the database, read settings, book reminders.
  useEffect(() => {
    (async () => {
      try {
        let s = readSettings(await data.getValue('settings'));
        // A phone that was put to sleep before prompts existed has no Asleep time: start counting now and keep it.
        if (s.asleep && !s.asleepSince) {
          s = { ...s, asleepSince: new Date().toISOString() };
          await data.setValue('settings', JSON.stringify(s));
        }
        settingsRef.current = s;
        loadedRef.current = true;
        setSettings(s);
        if (opening.current && s.readAloud) warmVoice();
        setWelcomed((await data.getValue('welcomed')) === '1');
        setDraft((await data.getValue('setupDraft')) ?? '');
        reviewedRef.current = parseReviewed(await data.getValue('reviewed'));
        setReviewed(reviewedRef.current);
        setTipSeen((await data.getValue('batteryTipSeen')) === '1');
        setTips(parseTips(await data.getValue('tips')));
        setSeenShown(await data.getValue('seenShown'));
        setSkyKept((await data.getValue('skyOpened')) === '1');
        setPoints(await data.listPoints());
      } finally {
        setReady(true); // the points are read: show them, and do the rest behind them
      }
      await initNotifications(strings(settingsRef.current.language).appName);
      setPerm(await permission());
      await catchUp();
    })();
  }, [catchUp]);

  useEffect(() => {
    if (!ready || skyKept || !skyUnlocked(points, 0, false)) return;
    setSkyKept(true);
    void data.setValue('skyOpened', '1').catch(() => undefined); // tried again on the next open
  }, [ready, skyKept, points]);

  // Tapping a reminder opens its points as a moment, once per notification.
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const key = response.notification.request.identifier;
    if (handled.current.has(key)) return;
    handled.current.add(key);
    const content = response.notification.request.content.data;
    // A wake-up prompt only opens the start button; it never changes settings by itself.
    if ((content as { prompt?: unknown } | null)?.prompt === true) setStartOpen(true);
    const ids = idsFromData(content);
    if (ids.length > 0) {
      speed.tapped();
      opening.current = true;
      if (loadedRef.current && settingsRef.current.readAloud) warmVoice();
      setMoment({ ids, at: dueFromData(content) });
    }
    try {
      Notifications.clearLastNotificationResponse();
    } catch {
      // Older native code: the identifier guard above still prevents reopening.
    }
  }, [response]);

  // A tapped reminder whose points are all deleted or put away: say so, instead of silently showing Home.
  useEffect(() => {
    if (!moment) {
      // Closed just now (not merely "none yet", which would end the wait of a tap that is still arriving).
      if (shownMoment.current) {
        shownMoment.current = null;
        opened();
      }
      return;
    }
    if (!ready) return;
    if (momentPoints(moment.ids, points, shownMoment.current === moment).length > 0) {
      shownMoment.current = moment;
      return;
    }
    setMoment(null);
    opened();
    Alert.alert(t.momentGone);
  }, [ready, moment, points, opened]);

  // A reminder that arrives while the app is open: count it and move "latest" on to it.
  // One event listener, no polling; it fires only when a notification is shown.
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((n) => {
      if (isSample(n)) return;
      void tidyShade();
      void catchUp();
    });
    return () => sub.remove();
  }, [catchUp]);

  // Review opens at once with the latest reminder the app knows about (every open and every arriving reminder already moved it on), or
  // with the current points before any has come. It never waits for a rebook: that runs after.
  const review = async () => {
    const target = reviewTarget(lastShown, points, settings.handful);
    if (!target) return;
    if (settingsRef.current.readAloud) warmVoice();
    opening.current = true;
    catchUpWaits.current = true;
    setMoment(target);
    if (!target.at) return;
    setSeenShown(target.at);
    await data.setValue('seenShown', target.at);
    void dismissSeen(target.at);
  };

  // The last point of a reminder is on screen: its star on Home turns bright.
  const markGoneThrough = async (at: string | null) => {
    if (!at) return;
    reviewedRef.current = markReviewed(reviewedRef.current, at, new Date());
    setReviewed(reviewedRef.current);
    try {
      await data.setValue('reviewed', JSON.stringify(reviewedRef.current));
    } catch {
      // The star is bright until the app closes; nothing else depends on it.
    }
  };

  // Coming back to the app: the user may have changed notification permission or let reminders pass.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') {
        // Release the voice when the app leaves the screen.
        stopListening();
        forgetVoices(); // the user may change the speech engine while away
        opening.current = false; // what waited runs on the way back
        return;
      }
      speed.opened();
      setPerm(await permission());
      await catchUp();
    });
    return () => sub.remove();
  }, [catchUp, stopListening]);

  const changeSettings = async (s: Settings) => {
    const prev = settingsRef.current;
    settingsRef.current = s;
    loadedRef.current = true; // a choice made by the user is the newest word
    setSettings(s);
    const before = prev;
    await data.setValue('settings', JSON.stringify(s));
    // Turning read aloud or the English voice choice on or off changes no reminder, so skip the rebook; anything else rebooks.
    if (JSON.stringify({ ...before, readAloud: s.readAloud, englishInIndian: s.englishInIndian }) !== JSON.stringify(s)) await rebook(s);
  };

  /** Awake and Asleep. Asleep ends any session. Awake gives Daily points back the whole days spent Asleep. */
  const sleepOrWake = async (asleep: boolean) => {
    const now = new Date();
    const prev = settingsRef.current;
    setStartOpen(false);
    if (asleep) {
      setAsking(null);
      if (!prev.asleep) await changeSettings(goAsleep(prev, now));
      return;
    }
    const tap = tapAwake(prev, now);
    // Outside the hours, and not in the hour before the start: nothing changes until a span is chosen.
    if (tap.ask) {
      setAsking(tap.ask);
      return;
    }
    await wake(prev, now);
    await changeSettings(tap.settings);
  };

  /** Gives Daily points back the whole days spent Asleep. Called when Awake really happens. */
  const wake = async (prev: Settings, now: Date) => {
    if (!prev.asleep || !prev.asleepSince) return;
    try {
      await data.shiftDailyExpiry(prev, new Date(prev.asleepSince), now);
    } catch {
      // Points keep their dates; nothing is lost, they may just end sooner.
    }
  };

  const chooseSession = async (hours: number) => {
    const chosen = asking?.sessions[hours];
    setAsking(null);
    if (!chosen) return;
    const prev = settingsRef.current;
    await wake(prev, new Date());
    await changeSettings(startSession(prev, chosen));
  };

  const add = async (text: string, category: Category, days: number = DEFAULT_DAILY_DAYS): Promise<boolean> => {
    // More than 6 days is saved as Long-term, which never stops.
    const r = resolveDays(days);
    const cat: Category = category === 'daily' && r.longTerm ? 'long_term' : category;
    const expires = cat === 'daily' ? expiryFor(dayOne(points, settingsRef.current, new Date()), r.days).toISOString() : null;
    const ok = await data.addPoint(text, cat, expires);
    if (ok) {
      await refresh();
      await rebook();
    }
    return ok;
  };

  // Backup: the user's points as text through the phone's share sheet. Nothing is sent by the app itself.
  const backUp = async () => {
    try {
      await Share.share({ message: makeBackup(await data.listPoints(), new Date()) });
    } catch {
      // The share sheet could not open; nothing was shared.
    }
  };
  const restore = async (text: string): Promise<RestoreOutcome> => {
    const parsed = parseBackup(text);
    if (!parsed.ok) return { ok: false };
    const plan = planRestore(await data.listPoints(), parsed.points, new Date());
    await data.restorePoints(plan.add);
    await refresh();
    await rebook();
    return { ok: true, message: fill(t.restoreDone, { added: plan.add.length, dupes: plan.duplicates + parsed.skipped, full: plan.full }) };
  };

  // Test builds only: adds one Long-term point for each language combination, to hear the voices.
  const addVoiceSamples = async () => {
    for (const text of VOICE_SAMPLES) await data.addPoint(text, 'long_term');
    await refresh();
    await rebook();
  };

  // The end of setup: keep the line as Long-term, so it goes on coming back until the user changes it, with the hours and pace they saw.
  // The phone's own permission question comes only after "Remind me".
  const finishSetup = async (choice: SetupChoice, remind: boolean) => {
    if (!(await data.addPoint(choice.text, 'long_term'))) return;
    // Saved before the phone's question, so the choice is kept even if the app is closed while the question is up.
    const s = { ...settingsRef.current, from: choice.from, to: choice.to, every: choice.every };
    settingsRef.current = s;
    setSettings(s);
    await data.setValue('settings', JSON.stringify(s));
    await data.setValue('welcomed', '1');
    await data.setValue('setupDraft', '');
    if (remind) setPerm(await askPermission());
    await refresh();
    setWelcomed(true);
    // Always, also when the hours and pace were left as they were: this books the first reminders.
    await rebook(s);
  };
  const keepDraft = (text: string) => {
    setDraft(text);
    void data.setValue('setupDraft', text);
  };

  const turnOn = async () => {
    if (perm === 'denied') {
      await Linking.openSettings();
      return;
    }
    setPerm(await askPermission());
    await rebook();
  };

  // The first-run tips on Settings: OK marks one seen, Skip tips switches them all off, Help can bring them back.
  const changeTips = async (next: TipState) => {
    setTips(next);
    await data.setValue('tips', tipsToString(next));
  };
  const answerTip = (action: 'got' | 'skip', id: TipId) => void changeTips(action === 'skip' ? skipAll() : markSeen(tips, id));

  const answerBatteryTip = async (open: boolean) => {
    setTipSeen(true);
    await data.setValue('batteryTipSeen', '1');
    if (open) await openBatterySettings();
  };

  // Show a change at once; rebooking the reminders can take a moment and runs after.
  const refresh = async () => {
    try {
      setPoints(await data.listPoints());
    } catch {
      // Keep what is on screen.
    }
  };

  const answerLateTip = async (open: boolean) => {
    setLateTip(false);
    await dismissLateTip();
    if (open) await openBatterySettings();
  };

  const actions = makePointActions({
    settings: () => settingsRef.current,
    points,
    close: () => setOpenId(null),
    changed: async () => {
      await refresh();
      await rebook();
      void dismissEmpty();
    },
  });

  if (!ready) return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} /></SafeAreaProvider>;

  const showWelcome = !welcomed && points.length === 0;
  const cards = moment ? momentPoints(moment.ids, points, shownMoment.current === moment) : [];
  const inMoment = cards.length > 0;
  const fresh = freshIds(lastShown, new Date());
  const banded = !inMoment && (showWelcome || screen === 'home');
  return (
    <FontContext.Provider value={{ language: settings.language, ...fonts }}>
    <SafeAreaProvider>
      {/* Setup and Home draw their band of sky under the status bar and their bar under the navigation, so they take the insets themselves. */}
      <SafeAreaView edges={banded ? ['left', 'right'] : ['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: banded ? theme.band : screen === 'sky' && !inMoment ? theme.sky : theme.background }}>
        <StatusBar style={banded || (screen === 'sky' && !inMoment) ? 'light' : 'auto'} />
        {inMoment ? (
          <MomentScreen
            key={moment!.ids.join('|')}
            t={t}
            theme={theme}
            language={settings.language}
            moment={cards}
            grew={moment!.at !== null}
            onFirstRead={opened}
            onLast={() => void markGoneThrough(moment!.at)}
            allPoints={points}
            readAloud={settings.readAloud}
            onClose={() => setMoment(null)}
          />
        ) : showWelcome ? (
          <Setup t={t} theme={theme} settings={settings} draft={draft} onDraft={keepDraft} onLanguage={(language) => void changeSettings({ ...settings, language })} onDone={finishSetup} />
        ) : screen === 'settings' ? (
          <SettingsScreen t={t} theme={theme} settings={settings} onChange={changeSettings} onBack={() => setScreen('home')} onGo={setScreen} putAwayCount={points.filter((p) => p.archived).length} onBackup={backUp} onRestore={restore} testing={TESTING} onSamples={TESTING ? addVoiceSamples : undefined} tips={tips} onTip={answerTip} />
        ) : screen === 'putaway' ? (
          <PutAwayScreen t={t} theme={theme} points={points} onOpen={setOpenId} onBack={() => setScreen('settings')} />
        ) : screen === 'about' ? (
          <AboutScreen t={t} theme={theme} language={settings.language} handful={settings.handful} onBack={() => setScreen('settings')} onGo={setScreen} />
        ) : screen === 'help' ? (
          <HelpScreen t={t} theme={theme} onBack={() => setScreen('settings')} onGo={setScreen} onTipsAgain={() => { void changeTips(NO_TIPS_SEEN); setScreen('settings'); }} />
        ) : screen === 'sky' ? (
          <SkyScreen t={t} theme={theme} points={points} onBack={() => setScreen('home')} />
        ) : (
          <Home
            t={t}
            theme={theme}
            points={points}
            settings={settings}
            status={statusFor(settings, new Date())}
            fresh={fresh}
            latestNew={!!lastShown && lastShown.at !== seenShown && !isReviewed(reviewed, new Date(lastShown.at))}
            reviewed={reviewed}
            skyOpen={skyKept || skyUnlocked(points, remindersPassed, TESTING)}
            listening={listening}
            permission={perm ?? 'granted'}
            batteryTip={Platform.OS === 'android' && perm === 'granted' && !tipSeen}
            lateTip={lateTip}
            samsung={isSamsung}
            onAdd={add}
            onOpen={setOpenId}
            onAsleep={(asleep) => void sleepOrWake(asleep)}
            onReview={() => void review()}
            onListen={listen}
            onSky={() => setScreen('sky')}
            onSettings={() => setScreen('settings')}
            onTurnOn={turnOn}
            onBatteryTip={answerBatteryTip}
            onLateTip={answerLateTip}
          />
        )}
        <PointSheet everyCount={points.filter((p) => !p.archived && p.category === 'daily' && p.pace === 'every').length} point={points.find((p) => p.id === openId) ?? null} t={t} theme={theme} actions={actions} onClose={() => setOpenId(null)} />
        <SessionSheet asking={asking} t={t} theme={theme} from={settings.from} onChoose={(h) => void chooseSession(h)} onClose={() => setAsking(null)} />
        <StartSheet visible={startOpen && settings.asleep} t={t} theme={theme} onStart={() => void sleepOrWake(false)} onClose={() => setStartOpen(false)} />
      </SafeAreaView>
    </SafeAreaProvider>
    </FontContext.Provider>
  );
}
