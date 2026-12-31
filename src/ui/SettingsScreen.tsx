// Settings on about one screen: each row says what is chosen now and opens in place, one at a time.
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { APP_VERSION } from '../appInfo';
import { dayStrip } from '../core/dayline';
import { HANDFUL_CHOICES } from '../core/planner';
import { addQuiet, MAX_QUIET, removeQuiet, setQuiet } from '../core/quiet';
import { revealOffset } from '../core/reveal';
import { EVERY_CHOICES } from '../core/settings';
import { hasLoudness, TUNES } from '../core/sounds';
import { shiftTime } from '../core/time';
import type { Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { choosePhoneTune, clearSample, hearSound } from '../notify/reminders';
import type { Theme } from '../theme/calmStudy';
import { clock } from './clock';
import { DayStripView } from './DayStripView';
import { Icon, type IconName } from './icons';
import { LanguageChoice, languageName } from './LanguageChoice';
import { LoudnessSlider } from './LoudnessSlider';
import { Button, Choice, Header } from './parts';
import { QuietAdder } from './QuietAdder';
import { RestoreSheet, type RestoreOutcome } from './RestoreSheet';
import { RowGroup, SettingsRow } from './SettingsRow';
import { TestPanel } from './TestPanel';
import { TimeField } from './TimeField';
import { useReduceMotion } from './useReduceMotion';

const STEP = 30;

type RowId = 'hours' | 'quiet' | 'every' | 'points' | 'prompt' | 'private' | 'sound' | 'read' | 'english' | 'language' | 'backUp';

export function SettingsScreen(props: { t: Strings; theme: Theme; settings: Settings; onChange: (s: Settings) => void; onBack: () => void; onGo: (to: 'home' | 'help' | 'putaway' | 'about') => void; putAwayCount: number; testing?: boolean; onSamples?: () => Promise<void>; onBackup: () => Promise<void>; onRestore: (text: string) => Promise<RestoreOutcome> }) {
  const { t, theme, settings: s, onChange } = props;
  const set = (patch: Partial<Settings>) => onChange({ ...s, ...patch });
  const [open, setOpen] = useState<RowId | null>(null);
  const [restoring, setRestoring] = useState(false);
  useEffect(() => () => void clearSample(), []);

  // A row that opens near the bottom, or slides up because the one above it closed, is brought back on screen once.
  const reduce = useReduceMotion();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const viewport = useRef(600);
  const groupTops = useRef<number[]>([]);
  const places = useRef<Partial<Record<RowId, { group: number; y: number; height: number }>>>({});
  const reveal = (id: RowId | null) => {
    const row = id && places.current[id];
    if (!row) return;
    const to = revealOffset((groupTops.current[row.group] ?? 0) + row.y, row.height, offset.current, viewport.current);
    if (to !== null) scroller.current?.scrollTo({ y: to, animated: !reduce });
  };
  const group = (n: number) => ({
    theme,
    onPlace: (y: number) => {
      groupTops.current[n] = y;
      if (open && places.current[open]?.group === n) reveal(open);
    },
  });

  const strip = useMemo(() => dayStrip(s, new Date()), [s]);
  const allDay = s.mode === 'button';
  // Counted by the planner itself, so quiet hours are left out and the number matches the stars drawn.
  const perDay = fill(t.perDay, { n: strip.stars.length, from: clock(allDay ? '00:00' : s.from), to: clock(allDay ? '00:00' : s.to) });
  const day = <DayStripView strip={strip} summary={perDay} t={t} theme={theme} />;

  const everyLabel = (n: number) => (n < 60 ? fill(t.minutes, { n }) : fill(t.hours, { n: n % 60 === 0 ? n / 60 : (n / 60).toFixed(1) }));
  const tuneName = { chime: t.tuneChime, bells: t.tuneBells, bowl: t.tuneBowl, gentle: t.tuneGentle, phone: t.tunePhone };
  // iPhone has no page where the user can pick another sound for an app.
  const tunes = TUNES.filter((x) => x !== 'phone' || Platform.OS === 'android');

  const hint = (text: string) => <Text style={[styles.hint, { color: theme.muted }]}>{text}</Text>;
  const choices = <T extends string | number>(label: string, list: readonly T[], chosen: T, name: (x: T) => string, pick: (x: T) => void) => (
    <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {list.map((x) => <Choice key={x} label={name(x)} selected={chosen === x} theme={theme} onPress={() => pick(x)} />)}
    </View>
  );
  /** What every row that opens in place shares. */
  const row = (id: RowId) => ({ open: open === id, theme, onPress: () => setOpen(open === id ? null : id) });
  /** Remembers where the row is, so it can be brought on screen. */
  const placed = (id: RowId, n: number) => (y: number, height: number) => {
    places.current[id] = { group: n, y, height };
    if (open === id) reveal(id);
  };

  // From and until can never meet: an empty window would quietly stop every reminder.
  const setTime = (key: 'from' | 'to', value: string) => {
    if (value !== s[key === 'from' ? 'to' : 'from']) set({ [key]: value });
  };
  const nudge = (label: string, icon: IconName, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.nudge, { borderColor: theme.thread }, pressed && { backgroundColor: theme.soft }]}>
      <Icon name={icon} size={20} color={theme.text} width={2.2} />
    </Pressable>
  );
  // Tap the time for the phone's picker; − and + nudge it by 30 minutes.
  const end = (label: string, key: 'from' | 'to') => (
    <View style={styles.end}>
      <Text style={[styles.endLabel, { color: theme.text }]}>{label}</Text>
      {nudge(fill(t.earlierBy, { label }), 'minus', () => setTime(key, shiftTime(s[key], -STEP)))}
      <TimeField label={label} value={s[key]} onChange={(v) => setTime(key, v)} t={t} theme={theme} />
      {nudge(fill(t.laterBy, { label }), 'add', () => setTime(key, shiftTime(s[key], STEP)))}
    </View>
  );

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      {/* The title stays at the top while the page scrolls. */}
      <View style={styles.pinned}>
        <Header title={t.settings} backLabel={t.back} onBack={props.onBack} color={theme.text} titleColor={theme.text} />
      </View>
      <ScrollView
        ref={scroller}
        onLayout={(e) => { viewport.current = e.nativeEvent.layout.height; }}
        onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={100}
        contentContainerStyle={styles.wrap}
      >
        <RowGroup {...group(0)}>
          <SettingsRow {...row('hours')} onPlace={placed('hours', 0)} icon="sun" name={t.setHours} value={allDay ? t.allDay : `${clock(s.from)} – ${clock(s.to)}`}>
            {day}
            {choices(t.setHours, ['hours', 'button'] as const, s.mode, (m) => (m === 'hours' ? t.modeHours : t.modeButton), (mode) => set({ mode }))}
            {!allDay && end(t.from, 'from')}
            {!allDay && end(t.until, 'to')}
            {hint(allDay ? t.modeButtonHint : t.modeHoursHint)}
          </SettingsRow>
          <SettingsRow
            {...row('quiet')}
            onPlace={placed('quiet', 0)}
            icon="quiet"
            name={t.quietTitle}
            none={s.quiet.length === 0}
            value={s.quiet.length === 0 ? t.none : s.quiet.length === 1 ? `${clock(s.quiet[0].start)} – ${clock(s.quiet[0].end)}` : fill(t.quietMany, { n: s.quiet.length })}
          >
            {hint(t.quietHint)}
            {s.quiet.length > 0 && day}
            {s.quiet.map((r, i) => (
              <View key={i} style={styles.quietRow}>
                <TimeField label={`${t.quietTitle} ${i + 1}, ${t.from}`} value={r.start} onChange={(v) => set({ quiet: setQuiet(s.quiet, i, 'start', v) })} t={t} theme={theme} />
                <Text style={[styles.hint, { color: theme.muted }]}>–</Text>
                <TimeField label={`${t.quietTitle} ${i + 1}, ${t.until}`} value={r.end} onChange={(v) => set({ quiet: setQuiet(s.quiet, i, 'end', v) })} t={t} theme={theme} />
                <Pressable accessibilityRole="button" accessibilityLabel={`${t.removeQuiet}: ${t.quietTitle} ${i + 1}`} onPress={() => set({ quiet: removeQuiet(s.quiet, i) })} style={({ pressed }) => [styles.remove, pressed && { opacity: 0.6 }]}>
                  <Icon name="close" size={20} color={theme.text} width={2.2} />
                </Pressable>
              </View>
            ))}
            {s.quiet.length < MAX_QUIET && <QuietAdder t={t} theme={theme} onAdd={(r) => set({ quiet: addQuiet(s.quiet, r) })} />}
          </SettingsRow>
          <SettingsRow {...row('every')} onPlace={placed('every', 0)} icon="clock" name={t.pace} value={everyLabel(s.every)}>
            {day}
            {choices(t.pace, EVERY_CHOICES, s.every, everyLabel, (every) => set({ every }))}
            {s.every <= 30 && hint(t.openDaily)}
          </SettingsRow>
          <SettingsRow {...row('points')} onPlace={placed('points', 0)} icon="cards" name={t.setPoints} value={String(s.handful)}>
            {choices(t.handfulLabel, HANDFUL_CHOICES, s.handful, String, (handful) => set({ handful }))}
            {hint(t.handfulHint)}
          </SettingsRow>
          {!allDay && (
            <SettingsRow {...row('prompt')} onPlace={placed('prompt', 0)} icon="sunrise" name={t.setPrompt} toggle={{ on: s.morningPrompt, label: t.morningPromptLabel, hint: t.morningPromptHint, set: (morningPrompt) => set({ morningPrompt }) }}>
              {hint(t.morningPromptHint)}
            </SettingsRow>
          )}
        </RowGroup>

        <RowGroup {...group(1)}>
          <SettingsRow {...row('private')} onPlace={placed('private', 1)} icon="lock" name={t.privateMode} toggle={{ on: s.privateMode, label: t.privateMode, hint: t.privateModeHint, set: (privateMode) => set({ privateMode }) }}>
            {hint(t.privateModeHint)}
          </SettingsRow>
          <SettingsRow
            {...row('sound')}
            onPlace={placed('sound', 1)}
            icon="bell"
            name={t.setSound}
            value={s.sound ? tuneName[s.tune] : undefined}
            // Switching it on shows the tunes at once.
            toggle={{ on: s.sound, label: t.soundSetting, hint: t.soundHint, set: (sound) => { set({ sound }); if (sound) setOpen('sound'); } }}
          >
            {hint(t.soundHint)}
            {s.sound && (
              <>
                {choices(t.tuneLabel, tunes, s.tune, (x) => tuneName[x], (tune) => set({ tune }))}
                {hasLoudness(s.tune) && <LoudnessSlider value={s.loudness} t={t} theme={theme} onChoose={(loudness) => { if (loudness !== s.loudness) set({ loudness }); void hearSound({ ...s, loudness }); }} />}
                {s.tune === 'phone' && <Button label={t.tunePhoneOpen} theme={theme} kind="plain" onPress={() => void choosePhoneTune(s)} />}
                <Button label={t.hearIt} icon="speak" theme={theme} kind="plain" onPress={() => void hearSound(s)} />
                {hint(t.volumeHint)}
              </>
            )}
          </SettingsRow>
          <SettingsRow {...row('read')} onPlace={placed('read', 1)} icon="speak" name={t.readAloud} toggle={{ on: s.readAloud, label: t.readAloudSetting, hint: t.readAloudHint, set: (readAloud) => set({ readAloud }) }}>
            {hint(t.readAloudHint)}
          </SettingsRow>
          <SettingsRow {...row('english')} onPlace={placed('english', 1)} icon="letters" name={t.setEnglish} toggle={{ on: s.englishInIndian, label: t.englishInIndianSetting, hint: t.englishInIndianHint, set: (englishInIndian) => set({ englishInIndian }) }}>
            {hint(t.englishInIndianHint)}
          </SettingsRow>
        </RowGroup>

        <RowGroup {...group(2)}>
          <SettingsRow {...row('language')} onPlace={placed('language', 2)} icon="language" name={t.language} value={languageName(s.language, t)}>
            <LanguageChoice inUse={s.language} t={t} theme={theme} onChoose={(language) => set({ language })} />
          </SettingsRow>
          <SettingsRow {...row('backUp')} onPlace={placed('backUp', 2)} icon="backUp" name={t.setBackUp}>
            {hint(t.backUpHint)}
            <Button label={t.backUp} theme={theme} kind="plain" onPress={() => void props.onBackup()} />
          </SettingsRow>
          <SettingsRow icon="restore" name={t.restore} theme={theme} onPress={() => setRestoring(true)} />
          {props.putAwayCount > 0 && <SettingsRow icon="box" name={t.putAwayTitle} value={String(props.putAwayCount)} theme={theme} onPress={() => props.onGo('putaway')} />}
          <SettingsRow icon="help" name={t.helpTitle} theme={theme} onPress={() => props.onGo('help')} />
          <SettingsRow icon="about" name={t.aboutTitle} value={APP_VERSION} none theme={theme} onPress={() => props.onGo('about')} />
        </RowGroup>

        {props.testing && <TestPanel t={t} theme={theme} asleep={s.asleep} onSamples={props.onSamples} />}
        <RestoreSheet visible={restoring} t={t} theme={theme} onRestore={props.onRestore} onClose={() => setRestoring(false)} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pinned: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 2 },
  /** 13 between the groups: the owner asked for 1.3 times the first draft. */
  wrap: { paddingHorizontal: 12, paddingTop: 6, gap: 13, paddingBottom: 24 },
  hint: { fontSize: 15, lineHeight: 21 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  end: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  endLabel: { flexGrow: 1, fontSize: 16, fontWeight: '600' },
  nudge: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  quietRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
