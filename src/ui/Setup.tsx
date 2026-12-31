// First run, two screens. First a line to keep in mind; then what a reminder looks like, with the hours and pace already filled in, so
// "Remind me" is the only tap needed. Everything here can be changed later in Settings.
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polygon } from 'react-native-svg';
import { PointText, Text, TextInput } from './AppText';

import { arcAt, dayStrip, nextReminder } from '../core/dayline';
import { MAX_TEXT_LENGTH, cleanText } from '../core/limits';
import { starPoints, starRadius } from '../core/star';
import { shiftTime } from '../core/time';
import type { Language, Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { clock } from './clock';
import { Icon, type IconName } from './icons';
import { Button, Choice } from './parts';
import { Star } from './Star';

/** What setup hands over: the line, and the hours and pace the user saw. */
export interface SetupChoice {
  text: string;
  from: string;
  to: string;
  every: number;
}

const STEP = 30;
/** The three paces offered here; Settings has all seven. */
const RHYTHMS = [
  { every: 120, stars: 3 },
  { every: 60, stars: 5 },
  { every: 30, stars: 8 },
] as const;

interface Props {
  t: Strings;
  theme: Theme;
  settings: Settings;
  /** A line kept on the first screen before the app was closed, so it is not lost. */
  draft: string;
  onDraft: (text: string) => void;
  onLanguage: (l: Language) => void;
  onDone: (choice: SetupChoice, remind: boolean) => Promise<void>;
}

export function Setup(props: Props) {
  const { t, theme, settings } = props;
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(props.draft);
  const [step, setStep] = useState<1 | 2>(1);
  const [langOpen, setLangOpen] = useState(false);
  const [from, setFrom] = useState(settings.from);
  const [to, setTo] = useState(settings.to);
  const [every, setEvery] = useState<number>(settings.every);
  const [busy, setBusy] = useState(false);
  const clean = cleanText(text);

  // The phone's Back goes from the second screen to the first instead of leaving the app.
  useEffect(() => {
    if (step === 1) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  const chosen = useMemo<Settings>(() => ({ ...settings, from, to, every }), [settings, from, to, every]);
  const done = async (remind: boolean) => {
    if (!clean || busy) return;
    setBusy(true);
    try {
      await props.onDone({ text: clean, from, to, every }, remind);
    } finally {
      setBusy(false);
    }
  };

  const band = [styles.band, { backgroundColor: theme.band, paddingTop: insets.top + 12 }];
  const footer = [styles.footer, { paddingBottom: insets.bottom + 12 }];

  if (step === 1) {
    const langs: [Language, string][] = [['en', t.langEn], ['hi', t.langHi], ['gu', t.langGu]];
    const ideas = [t.ideaSmile, t.ideaWater, t.example2, t.example1];
    return (
      <KeyboardAvoidingView style={[styles.wrap, { backgroundColor: theme.background }]} behavior="padding">
        <View style={band}>
          <View style={styles.topRow}>
            <Text style={[styles.brand, { color: theme.skyHead }]}>{t.appName}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.language}: ${langs.find(([l]) => l === settings.language)![1]}`}
              accessibilityState={{ expanded: langOpen }}
              onPress={() => setLangOpen((v) => !v)}
              style={[styles.lang, { borderColor: theme.skyText }]}
            >
              <Icon name="language" size={20} color={theme.skyHead} />
              <PointText style={[styles.langText, { color: theme.skyHead }]}>{langs.find(([l]) => l === settings.language)![1]}</PointText>
            </Pressable>
          </View>
          {langOpen && (
            <View style={styles.langs} accessibilityRole="radiogroup" accessibilityLabel={t.language}>
              {langs.map(([l, label]) => (
                <Choice
                  key={l}
                  label={label}
                  selected={settings.language === l}
                  theme={theme}
                  onPress={() => {
                    props.onLanguage(l);
                    setLangOpen(false);
                  }}
                />
              ))}
            </View>
          )}
          <Text accessibilityRole="header" style={[styles.title, { color: theme.skyHead }]}>{t.welcomeTitle}</Text>
        </View>
        <ScrollView style={styles.flex} contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          <Text style={[styles.label, { color: theme.muted }]}>{t.setupBox}</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            maxLength={MAX_TEXT_LENGTH}
            multiline
            accessibilityLabel={t.setupBox}
            style={[styles.input, { color: theme.text, borderColor: theme.thread, backgroundColor: theme.surface }]}
          />
          <Text style={[styles.label, { color: theme.muted }]}>{t.setupIdeas}</Text>
          {ideas.map((idea) => {
            const on = clean === idea;
            return (
              <Pressable
                key={idea}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={idea}
                onPress={() => setText(idea)}
                style={({ pressed }) => [styles.idea, { backgroundColor: on ? theme.dailySoft : theme.surface, borderColor: on ? theme.dailyInk : theme.line }, pressed && { opacity: 0.7 }]}
              >
                <Star radius={7} color={on ? theme.daily : theme.dailyInk} outline={!on} />
                <Text style={[styles.ideaText, { color: theme.text }]}>{idea}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {/* Pinned below the scrolling part so the keyboard never hides it. */}
        <View style={footer}>
          <Button
            label={t.keep}
            icon="forward"
            iconAfter
            theme={theme}
            disabled={!clean}
            onPress={() => {
              props.onDraft(clean ?? '');
              setStep(2);
            }}
          />
        </View>
      </KeyboardAvoidingView>
    );
  }

  const count = dayStrip(chosen, new Date()).stars.length;
  const next = nextReminder(chosen, new Date());
  const shift = (which: 'from' | 'to', delta: number) => {
    const value = shiftTime(which === 'from' ? from : to, delta);
    // From and until can never meet: an empty window would stop every reminder.
    if (value === (which === 'from' ? to : from)) return;
    (which === 'from' ? setFrom : setTo)(value);
  };
  return (
    <View style={[styles.wrap, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.page}>
        <View style={band}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={() => setStep(1)} style={styles.back}>
            <Icon name="back" color={theme.skyHead} width={2.2} />
          </Pressable>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.skyHead }]}>{t.setupTitle}</Text>
          {/* A picture of a reminder, with the user's own line in it. */}
          <View accessible accessibilityLabel={`${t.notifTitle}. ${clean}`} style={[styles.notice, { backgroundColor: theme.surface }]}>
            <View style={[styles.noticeMark, { backgroundColor: theme.sky }]}>
              <Star radius={8} color={theme.star} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.noticeSmall, { color: theme.muted }]}>{t.appName}{next ? ` · ${clock(next)}` : ''}</Text>
              <Text style={[styles.noticeTitle, { color: theme.text }]}>{t.notifTitle}</Text>
              <PointText numberOfLines={3} style={[styles.noticeText, { color: theme.text }]}>{clean ?? ''}</PointText>
            </View>
          </View>
        </View>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <SetupArc count={count} theme={theme} />
          <View style={styles.ends}>
            <End icon="sun" label={t.from} time={from} t={t} theme={theme} onShift={(d) => shift('from', d)} />
            <End icon="moon" label={t.until} time={to} t={t} theme={theme} onShift={(d) => shift('to', d)} />
          </View>
        </View>
        <View style={styles.rhythms} accessibilityRole="radiogroup" accessibilityLabel={t.pace}>
          {RHYTHMS.map((r) => {
            const on = every === r.every;
            const word = r.every === 120 ? t.rhythmFew : r.every === 60 ? t.rhythmHourly : t.rhythmMany;
            return (
              <Pressable
                key={r.every}
                accessibilityRole="radio"
                accessibilityLabel={word}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => setEvery(r.every)}
                style={({ pressed }) => [styles.rhythm, { backgroundColor: on ? theme.button : theme.surface, borderColor: on ? theme.button : theme.line }, pressed && { opacity: 0.7 }]}
              >
                <Svg width={68} height={16}>
                  {Array.from({ length: r.stars }, (_, i) => (
                    <Polygon key={i} points={starPoints(r.stars === 3 ? 14 + i * 20 : r.stars === 5 ? 8 + i * 13 : 5 + i * 8.3, 8, r.stars === 8 ? 4 : 6)} fill={on ? theme.onButtonStar : theme.dailyInk} />
                  ))}
                </Svg>
                <Text style={[styles.rhythmText, { color: on ? theme.onButton : theme.text }]}>{word}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text accessibilityLiveRegion="polite" style={[styles.note, { color: theme.muted }]}>{fill(t.setupPerDay, { n: count })}</Text>
      </ScrollView>
      <View style={footer}>
        <Button label={t.remindMe} icon="bell" theme={theme} disabled={busy} onPress={() => void done(true)} />
        <Button label={t.permissionLater} theme={theme} kind="quiet" disabled={busy} onPress={() => void done(false)} />
      </View>
    </View>
  );
}

/** The day as an arc with a star for each reminder, redrawn as the hours and pace change. */
function SetupArc(props: { count: number; theme: Theme }) {
  const { count, theme } = props;
  const [width, setWidth] = useState(0);
  const pad = 12;
  const lift = 44;
  const r = starRadius(width - 2 * pad, count, 6);
  const at = (f: number) => arcAt(f, width, lift, pad);
  return (
    <View style={{ height: lift + 2 * pad }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {width > 0 && (
        <Svg width={width} height={lift + 2 * pad}>
          <Path d={`M${at(0).x},${at(0).y}Q${width / 2},${pad - lift} ${at(1).x},${at(1).y}`} fill="none" stroke={theme.thread} strokeWidth={2} />
          {Array.from({ length: count }, (_, i) => {
            const p = at(count === 1 ? 0.5 : i / (count - 1));
            return <Polygon key={i} points={starPoints(p.x, p.y, r)} fill={theme.daily} />;
          })}
        </Svg>
      )}
    </View>
  );
}

/** One end of the day: minus, the time, plus. The two ends are equal columns and the time has a full line of its own, so 10:30 takes no more room than 10:00. */
function End(props: { icon: IconName; label: string; time: string; t: Strings; theme: Theme; onShift: (delta: number) => void }) {
  const { t, theme, label } = props;
  const button = (delta: number, icon: IconName) => (
    <Pressable accessibilityRole="button" accessibilityLabel={fill(delta < 0 ? t.earlierBy : t.laterBy, { label })} onPress={() => props.onShift(delta)} style={({ pressed }) => [styles.nudge, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} color={theme.text} width={2.2} />
    </Pressable>
  );
  return (
    <View style={styles.end}>
      <View style={styles.endRow}>
        {button(-STEP, 'minus')}
        <Icon name={props.icon} size={20} color={theme.dailyInk} />
        {button(STEP, 'add')}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} accessibilityLiveRegion="polite" accessibilityLabel={`${label} ${clock(props.time)}`} style={[styles.endText, { color: theme.text }]}>
        {clock(props.time)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  flex: { flex: 1 },
  band: { paddingHorizontal: 20, paddingBottom: 20, gap: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  brand: { fontSize: 17, fontWeight: '700' },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1 },
  langText: { fontSize: 15, fontWeight: '600' },
  langs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
  title: { fontSize: 26, lineHeight: 34, fontWeight: '700' },
  inner: { padding: 20, gap: 10 },
  label: { fontSize: 15, lineHeight: 21 },
  input: { minHeight: 84, borderWidth: 1.5, borderRadius: 16, padding: 14, fontSize: 19, textAlignVertical: 'top', marginBottom: 6 },
  idea: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  ideaText: { flex: 1, fontSize: 17, lineHeight: 23 },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 4 },
  page: { paddingBottom: 12, gap: 14 },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: 12, borderRadius: 18, padding: 14 },
  noticeMark: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  noticeSmall: { fontSize: 13, lineHeight: 18 },
  noticeTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  noticeText: { fontSize: 16, lineHeight: 22 },
  card: { marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
  ends: { flexDirection: 'row', gap: 8 },
  end: { flex: 1, flexBasis: 0 },
  endRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  nudge: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  endText: { fontSize: 17, lineHeight: 24, fontWeight: '600', alignSelf: 'stretch', textAlign: 'center' },
  rhythms: { flexDirection: 'row', gap: 8, marginHorizontal: 16 },
  rhythm: { flex: 1, minHeight: 72, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 8 },
  rhythmText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center', paddingHorizontal: 20 },
});
