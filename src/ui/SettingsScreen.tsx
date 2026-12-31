// Settings: when, how often, privacy, voice and language. Each in its own card, with a plain summary.
import { type ComponentRef, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from './AppText';

import { APP_VERSION } from '../appInfo';
import { dayStrip } from '../core/dayline';
import { addQuiet, MAX_QUIET, removeQuiet, setQuiet } from '../core/quiet';
import { nextTip, TIP_IDS, tipEdge, tipScrollTarget, type TipId, type TipState } from '../core/tips';
import { EVERY_CHOICES } from '../core/settings';
import { HANDFUL_CHOICES } from '../core/planner';
import { hasLoudness, LOUDNESS, TUNES } from '../core/sounds';
import { speed, speedText } from '../core/speed';
import { shiftTime } from '../core/time';
import type { Language, Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { readBooked } from '../notify/diagnostics';
import { choosePhoneTune, clearSample, hearSound } from '../notify/reminders';
import { chosenVoices, forgetVoices, voiceCounts } from '../notify/voice';
import type { Theme } from '../theme/calmStudy';
import { Button, Choice, Header } from './parts';
import { DayStripCard } from './DayStripCard';
import { RestoreSheet, type RestoreOutcome } from './RestoreSheet';
import { OverflowMenu } from './OverflowMenu';
import { QuietAdder } from './QuietAdder';
import { TimeField } from './TimeField';
import { TipCard } from './TipCard';

const STEP = 30;

/** Test builds only: what the phone really has booked, readable without waiting. */
function TestPanel(props: { t: Strings; theme: Theme; asleep: boolean; onSamples?: () => Promise<void> }) {
  const { t, theme } = props;
  const [info, setInfo] = useState<{ count: number; prompts: number; next: Date[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [voices, setVoices] = useState<{ en: number; hi: number; gu: number } | null>(null);
  const [used, setUsed] = useState<{ en: string; hi: string; gu: string } | null>(null);
  const load = useCallback(async () => {
    try {
      setInfo(await readBooked());
      forgetVoices(); // Refresh asks the engine again
      setVoices(await voiceCounts());
      const c = await chosenVoices();
      setUsed({ en: c.en ?? '-', hi: c.hi ?? '-', gu: c.gu ?? '-' });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load, props.asleep]);
  const when = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <View style={[styles.card, { borderColor: theme.line, backgroundColor: theme.surface }]}>
      <Text style={[styles.section, { color: theme.muted }]}>{t.diagTitle}</Text>
      <Text style={[styles.label, { color: theme.text }]}>{failed || !info ? t.diagUnknown : fill(t.diagBooked, { n: info.count })}</Text>
      {info && info.prompts > 0 && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagPrompts, { n: info.prompts })}</Text>}
      {info && info.next.length > 0 && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagNext, { times: info.next.map(when).join(', ') })}</Text>}
      {used && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagVoiceUsed, used)}</Text>}
      {voices && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagVoices, voices)}</Text>}
      {speed.runs().map((r, i) => <Text key={i} style={[styles.hint, { color: theme.muted }]}>{fill(t.diagSpeed, speedText(r))}</Text>)}
      <Text style={[styles.hint, { color: theme.muted }]}>{props.asleep ? t.diagAsleep : t.diagAwake}</Text>
      <Button label={t.diagRefresh} theme={theme} kind="plain" onPress={() => void load()} />
      {props.onSamples && <Button label={t.diagSamples} theme={theme} kind="plain" onPress={() => void props.onSamples?.()} />}
    </View>
  );
}

export function SettingsScreen(props: { t: Strings; theme: Theme; settings: Settings; onChange: (s: Settings) => void; onBack: () => void; onGo: (to: 'home' | 'help' | 'putaway' | 'about') => void; putAwayCount: number; testing?: boolean; onSamples?: () => Promise<void>; onBackup: () => Promise<void>; onRestore: (text: string) => Promise<RestoreOutcome>; tips: TipState; onTip: (action: 'got' | 'skip', id: TipId) => void }) {
  const { t, theme, settings: s, onChange } = props;
  const set = (patch: Partial<Settings>) => onChange({ ...s, ...patch });
  // From and until can never meet: an empty window would quietly stop every reminder.
  const shift = (key: 'from' | 'to', delta: number) => {
    const next = shiftTime(s[key], delta);
    if (next !== s[key === 'from' ? 'to' : 'from']) set({ [key]: next });
  };
  const everyLabel = (n: number) => (n < 60 ? fill(t.minutes, { n }) : fill(t.hours, { n: n % 60 === 0 ? n / 60 : (n / 60).toFixed(1) }));
  useEffect(() => () => void clearSample(), []);
  // iPhone has no page where the user can pick another sound for an app.
  const tunes = TUNES.filter((x) => x !== 'phone' || Platform.OS === 'android');
  const [restoring, setRestoring] = useState(false);
  const strip = useMemo(() => dayStrip(s, new Date()), [s]);
  // Counted by the planner itself, so quiet hours are left out and the number matches the stars drawn.
  const perDay = strip.stars.length;
  // First-run tips for setting up: one at a time, each under the card it explains, with OK and Skip tips.
  const tip = nextTip(props.tips, TIP_IDS);
  // When a tip opens, scroll once so it and the control it explains are on screen (nothing runs after that; no timer or listener).
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(0);
  // The height of the scrolling area as drawn, which shrinks with a large font; 600 until it is measured.
  const viewportHeight = useRef(600);
  const place = (id: TipId) => (y: number, height: number) => {
    const top = cardTops.current[id];
    // A tip under its card: show from the top of that card down to the tip. Otherwise: the tip with room for its control.
    const to = top !== undefined && top < y
      ? tipScrollTarget('bottom', top, y + height - top, scrolled.current, viewportHeight.current)
      : tipScrollTarget(tipEdge(id), y, height, scrolled.current, viewportHeight.current);
    if (to !== null) scroller.current?.scrollTo({ y: to, animated: true });
  };
  const tipCard = (id: TipId, text: string) =>
    tip === id ? <TipCard id={id} text={text} t={t} theme={theme} onGot={() => props.onTip('got', id)} onSkip={() => props.onTip('skip', id)} onPlace={place(id)} /> : null;
  const langs: [Language, string][] = [['en', t.langEn], ['hi', t.langHi], ['gu', t.langGu]];

  // Where the card a tip explains starts, so the page can scroll to show the whole card with its tip (a tall card would otherwise scroll off the top).
  const cardTops = useRef<Partial<Record<TipId, number>>>({});
  const section = (title: string, children: ReactNode, tipFor?: TipId) => (
    <View style={styles.block} onLayout={tipFor ? (e) => { cardTops.current[tipFor] = e.nativeEvent.layout.y; } : undefined}>
      <Text accessibilityRole="header" style={[styles.section, { color: theme.text }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>{children}</View>
    </View>
  );

  const round = (label: string, text: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.round, { borderColor: theme.text, backgroundColor: pressed ? theme.soft : 'transparent' }]}
    >
      <Text style={[styles.roundText, { color: theme.text }]}>{text}</Text>
    </Pressable>
  );

  const setTime = (key: 'from' | 'to', value: string) => {
    if (value !== s[key === 'from' ? 'to' : 'from']) set({ [key]: value });
  };
  // Tap the time for the phone's picker; − and + nudge it by 30 minutes.
  const stepper = (label: string, key: 'from' | 'to') => (
    <View style={styles.stepperCol}>
      <Text style={[styles.stepLabel, { color: theme.muted }]}>{label}</Text>
      <View style={styles.stepper}>
        {round(fill(t.earlierBy, { label }), '−', () => shift(key, -STEP))}
        <TimeField label={label} value={s[key]} onChange={(v) => setTime(key, v)} t={t} theme={theme} />
        {round(fill(t.laterBy, { label }), '+', () => shift(key, STEP))}
      </View>
    </View>
  );

  const toggle = (label: string, hint: string, value: boolean, onValue: (v: boolean) => void) => (
    <View style={styles.switchRow}>
      <View style={styles.flex}>
        <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.hint, { color: theme.muted }]}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onValueChange={onValue}
        trackColor={{ false: theme.thread, true: theme.button }}
        thumbColor={value ? theme.onButton : theme.muted}
        ios_backgroundColor={theme.chip}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* The title and navigation stay at the top while the page scrolls. */}
      <View style={styles.pinned}>
        <Header
          title={t.settings}
          backLabel={t.back}
          onBack={props.onBack}
          color={theme.text}
          titleColor={theme.text}
          right={<OverflowMenu label={t.menu} theme={theme} items={[{ label: t.home, run: () => props.onGo('home') }, { label: t.help, run: () => props.onGo('help') }, { label: t.aboutTitle, run: () => props.onGo('about') }]} />}
        />
      </View>
      <ScrollView
        ref={scroller}
        onLayout={(e) => { viewportHeight.current = e.nativeEvent.layout.height; }}
        contentContainerStyle={styles.wrap}
        onScrollEndDrag={(e) => { scrolled.current = e.nativeEvent.contentOffset.y; }}
        onMomentumScrollEnd={(e) => { scrolled.current = e.nativeEvent.contentOffset.y; }}
      >
      <DayStripCard strip={strip} summary={fill(t.perDay, { n: perDay, from: s.mode === 'button' ? '00:00' : s.from, to: s.mode === 'button' ? '24:00' : s.to })} t={t} theme={theme} />

      {section(
        t.sectionWhen,
        <>
          <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.sectionWhen}>
            <Choice label={t.modeHours} selected={s.mode === 'hours'} theme={theme} onPress={() => set({ mode: 'hours' })} />
            <Choice label={t.modeButton} selected={s.mode === 'button'} theme={theme} onPress={() => set({ mode: 'button' })} />
          </View>
          <Text style={[styles.hint, { color: theme.muted }]}>{s.mode === 'hours' ? t.modeHoursHint : t.modeButtonHint}</Text>
          {s.mode === 'hours' && (
            <>
              <View style={styles.pair}>
                {stepper(t.from, 'from')}
                {stepper(t.until, 'to')}
              </View>
            </>
          )}
        </>,
        'when',
      )}

      {tipCard('when', t.tipWhen)}

      {section(
        t.quietTitle,
        <>
          <Text style={[styles.hint, { color: theme.muted }]}>{t.quietHint}</Text>
          {s.quiet.map((r, i) => (
            <View key={i} style={styles.quietRow}>
              <TimeField label={`${t.quietTitle} ${i + 1}, ${t.from}`} value={r.start} onChange={(v) => set({ quiet: setQuiet(s.quiet, i, 'start', v) })} t={t} theme={theme} />
              <Text style={[styles.hint, { color: theme.muted }]}>–</Text>
              <TimeField label={`${t.quietTitle} ${i + 1}, ${t.until}`} value={r.end} onChange={(v) => set({ quiet: setQuiet(s.quiet, i, 'end', v) })} t={t} theme={theme} />
              <Button label={t.removeQuiet} theme={theme} kind="quiet" onPress={() => set({ quiet: removeQuiet(s.quiet, i) })} />
            </View>
          ))}
          {s.quiet.length < MAX_QUIET && <QuietAdder t={t} theme={theme} onAdd={(r) => set({ quiet: addQuiet(s.quiet, r) })} />}
        </>,
        'quiet',
      )}

      {tipCard('quiet', t.tipQuiet)}

      {/* Above its card, because the hours and the number of points are at the top of it. */}
      {tipCard('pace', t.tipPace)}

      {section(
        t.pace,
        <>
          <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.pace}>
            {EVERY_CHOICES.map((n) => (
              <Choice key={n} label={everyLabel(n)} selected={s.every === n} theme={theme} onPress={() => set({ every: n })} />
            ))}
          </View>
          <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.perDay, { n: perDay, from: s.mode === 'button' ? '00:00' : s.from, to: s.mode === 'button' ? '24:00' : s.to })}</Text>
          <Text style={[styles.hint, { color: theme.text }]}>{t.handfulLabel}</Text>
          <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.handfulLabel}>
            {HANDFUL_CHOICES.map((n) => (
              <Choice key={n} label={String(n)} selected={s.handful === n} theme={theme} onPress={() => set({ handful: n })} />
            ))}
          </View>
          <Text style={[styles.hint, { color: theme.muted }]}>{t.handfulHint}</Text>
          {s.every <= 30 && <Text style={[styles.hint, { color: theme.muted }]}>{t.openDaily}</Text>}
          {s.mode === 'hours' && toggle(t.morningPromptLabel, t.morningPromptHint, s.morningPrompt, (v) => set({ morningPrompt: v }))}
        </>,
      )}

      {section(t.sectionPrivacy, toggle(t.privateMode, t.privateModeHint, s.privateMode, (v) => set({ privateMode: v })))}
      {section(
        t.sectionVoice,
        <>
          {toggle(t.soundSetting, t.soundHint, s.sound, (v) => set({ sound: v }))}
          {s.sound && (
            <>
              <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.tuneLabel}>
                {tunes.map((x) => (
                  <Choice key={x} label={{ chime: t.tuneChime, bells: t.tuneBells, bowl: t.tuneBowl, gentle: t.tuneGentle, phone: t.tunePhone }[x]} selected={s.tune === x} theme={theme} onPress={() => set({ tune: x })} />
                ))}
              </View>
              {hasLoudness(s.tune) && (
                <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.loudnessLabel}>
                  {LOUDNESS.map((x) => (
                    <Choice key={x} label={{ soft: t.loudnessSoft, medium: t.loudnessMedium, loud: t.loudnessLoud }[x]} selected={s.loudness === x} theme={theme} onPress={() => set({ loudness: x })} />
                  ))}
                </View>
              )}
              {s.tune === 'phone' && <Button label={t.tunePhoneOpen} theme={theme} kind="plain" onPress={() => void choosePhoneTune(s)} />}
              <Button label={t.hearIt} theme={theme} kind="plain" onPress={() => void hearSound(s)} />
              <Text style={[styles.hint, { color: theme.muted }]}>{t.volumeHint}</Text>
            </>
          )}
          {toggle(t.readAloudSetting, t.readAloudHint, s.readAloud, (v) => set({ readAloud: v }))}
          {toggle(t.englishInIndianSetting, t.englishInIndianHint, s.englishInIndian, (v) => set({ englishInIndian: v }))}
        </>,
      )}

      {section(
        t.language,
        <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t.language}>
          {langs.map(([l, label]) => <Choice key={l} label={label} selected={s.language === l} theme={theme} onPress={() => set({ language: l })} />)}
        </View>,
      )}

      {section(
        t.sectionYourPoints,
        <>
          <Button label={t.backUp} theme={theme} kind="plain" onPress={() => void props.onBackup()} />
          <Text style={[styles.hint, { color: theme.muted }]}>{t.backUpHint}</Text>
          <Button label={t.restore} theme={theme} kind="plain" onPress={() => setRestoring(true)} />
          {props.putAwayCount > 0 && <Button label={fill(t.putAwaySection, { n: props.putAwayCount })} theme={theme} kind="plain" onPress={() => props.onGo('putaway')} />}
        </>,
      )}

      {props.testing && <TestPanel t={t} theme={theme} asleep={s.asleep} onSamples={props.onSamples} />}

      <Button label={t.helpTitle} theme={theme} kind="plain" onPress={() => props.onGo('help')} />
      <Button label={t.aboutTitle} theme={theme} kind="plain" onPress={() => props.onGo('about')} />
      <Text style={[styles.hint, { color: theme.muted, textAlign: 'center' }]}>{t.storedNote} {t.noTracking}</Text>
      <Text style={[styles.hint, { color: theme.muted, textAlign: 'center' }]}>{fill(t.versionLabel, { v: APP_VERSION })}</Text>
      <RestoreSheet visible={restoring} t={t} theme={theme} onRestore={props.onRestore} onClose={() => setRestoring(false)} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pinned: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  wrap: { paddingHorizontal: 16, paddingTop: 8, gap: 14, paddingBottom: 48 },
  block: { gap: 8 },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  section: { fontSize: 18, fontWeight: '700' },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  stepperCol: { gap: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  quietRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  stepLabel: { fontSize: 15 },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontSize: 22, fontWeight: '600', lineHeight: 26 },
  label: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 20 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  flex: { flex: 1, gap: 2 },
});
