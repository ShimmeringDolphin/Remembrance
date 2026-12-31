// Home: a band of sky with the day and the Awake switch, the points in their colours, and a bar of five actions under the thumb.
// Nothing to tick off and no counts to keep up. Points from the latest reminder glow for a while.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PointText, Text } from './AppText';

import type { Status } from '../core/awake';
import { dayLine, firstWritten, nextReminder } from '../core/dayline';
import { comesToday } from '../core/firstDay';
import { daysFromToday, lastDayOf, sameDay } from '../core/expiry';
import { MAX_PER_CATEGORY } from '../core/limits';
import { paceFor } from '../core/pace';
import { starSize } from '../core/sky';
import { homeRadius } from '../core/star';
import type { Category, Point, Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import type { Permission } from '../notify/reminders';
import { tint, tintInk, tintSoft, type Theme } from '../theme/calmStudy';
import { AddSheet } from './AddSheet';
import { AwakeSwitch } from './AwakeSwitch';
import { BottomSheet } from './BottomSheet';
import { clock } from './clock';
import { DayArc } from './DayArc';
import { Dock } from './Dock';
import { Icon, type IconName } from './icons';
import { Button } from './parts';
import { Star } from './Star';
import { useReduceMotion } from './useReduceMotion';

interface Props {
  t: Strings;
  theme: Theme;
  points: Point[];
  settings: Settings;
  /** What reminders are doing right now, for the line under the name. */
  status: Status;
  /** Points of the latest reminder, for a while after it came. */
  fresh: Set<string>;
  /** The latest reminder has not been gone through yet. */
  latestNew: boolean;
  /** Due times of the reminders gone through. */
  reviewed: readonly string[];
  skyOpen: boolean;
  listening: boolean;
  permission: Permission;
  batteryTip: boolean;
  /** Reminders were seen arriving late: say what to change. */
  lateTip: boolean;
  samsung: boolean;
  onAdd: (text: string, category: Category, days: number) => Promise<boolean>;
  onOpen: (id: string) => void;
  onAsleep: (asleep: boolean) => void;
  onReview: () => void;
  onListen: () => void;
  onSky: () => void;
  onSettings: () => void;
  onTurnOn: () => void;
  onBatteryTip: (open: boolean) => void;
  onLateTip: (open: boolean) => void;
}

type Section = { key: Category; title: string; icon: IconName; data: Point[] };

/** The one line under the name: when the next reminder comes, or why none does. */
function statusText(props: Props, now: Date, hasLive: boolean): string {
  const { t, status: st, settings } = props;
  if (props.permission !== 'granted') return t.statusOff;
  if (st.kind === 'asleepPrompt') return fill(t.statusAsleepPrompt, { time: clock(st.at) });
  if (st.kind === 'asleepNone') return t.asleepNote;
  if (st.kind === 'waiting') return fill(t.statusStarts, { time: clock(st.at) });
  const next = hasLive ? nextReminder(settings, now) : null;
  if (!next) return '';
  const time = clock(next);
  if (props.points.every((p) => p.appearances === 0)) return fill(t.statusFirst, { time });
  if (st.kind === 'allDay') return fill(t.statusNextOnly, { time });
  // Late in the day the next reminder can be tomorrow's: then "until" would be about the wrong day.
  const until = typeof st.until === 'string' ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), ...(st.until.split(':').map(Number) as [number, number])) : st.until;
  if (until.getTime() <= now.getTime()) until.setDate(until.getDate() + 1);
  return next.getTime() < until.getTime() ? fill(t.statusNext, { time, until: clock(until) }) : fill(t.statusNextOnly, { time });
}

export function Home(props: Props) {
  const { t, theme, points, settings } = props;
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const asleep = settings.asleep;

  // One value turns the switch, the band and the sun together: 0 is Awake, 1 is Asleep. It runs once per tap, on the graphics side.
  const reduce = useReduceMotion();
  const night = useRef(new Animated.Value(asleep ? 1 : 0)).current;
  useEffect(() => {
    const to = asleep ? 1 : 0;
    if (reduce) night.setValue(to);
    else Animated.timing(night, { toValue: to, duration: 500, useNativeDriver: true }).start();
  }, [asleep]);

  const sections = useMemo<Section[]>(() => {
    const live = points.filter((p) => !p.archived);
    const all: Section[] = [
      { key: 'daily', title: t.daily, icon: 'sun', data: live.filter((p) => p.category === 'daily') },
      { key: 'long_term', title: t.longTerm, icon: 'forever', data: live.filter((p) => p.category === 'long_term') },
    ];
    return all.filter((s) => s.data.length > 0);
  }, [points, t]);
  const hasLive = sections.length > 0;

  const list = useRef<SectionList<Point, Section>>(null);
  // After Keep it: the ids already there, so the list can scroll to the new point once it shows up.
  const added = useRef<Set<string> | null>(null);
  useEffect(() => {
    const before = added.current;
    if (!before) return;
    const fresh = points.find((p) => !p.archived && !before.has(p.id));
    if (!fresh) return;
    added.current = null;
    const sectionIndex = sections.findIndex((s) => s.key === fresh.category);
    const itemIndex = sectionIndex < 0 ? -1 : sections[sectionIndex].data.findIndex((p) => p.id === fresh.id);
    if (itemIndex >= 0) list.current?.scrollToLocation({ sectionIndex, itemIndex, viewPosition: 0.5, animated: !reduce });
  }, [points, sections]);
  const add = async (text: string, category: Category, days: number) => {
    added.current = new Set(points.map((p) => p.id));
    const ok = await props.onAdd(text, category, days);
    if (!ok) added.current = null;
    return ok;
  };

  const now = new Date();
  // Drawn again when the points or settings change, which every open of the app does.
  const line = useMemo(() => dayLine(settings, new Date(), firstWritten(points), props.reviewed), [settings, points, props.reviewed]);
  const status = statusText(props, now, hasLive);

  const nightLayer = <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.bandNight, opacity: night }]} />;

  // Stays put while the list scrolls; the arc below it belongs to the list, so it folds away under this row by itself.
  const topBar = (
    <View style={[styles.top, { backgroundColor: theme.band, paddingTop: insets.top + 8 }]}>
      {nightLayer}
      <View style={styles.names}>
        <Text accessibilityRole="header" style={[styles.brand, { color: theme.skyHead }]}>{t.appName}</Text>
        {status !== '' && <Text accessibilityLiveRegion="polite" style={[styles.status, { color: theme.skyText }]}>{status}</Text>}
      </View>
      <AwakeSwitch asleep={asleep} night={night} t={t} theme={theme} onAsleep={props.onAsleep} />
    </View>
  );

  // One line at a time, the most needed first; the full steps open from it.
  const strip: { icon: IconName; text: string; action: string; run: () => void } | null =
    props.permission !== 'granted' ? { icon: 'bellOff', text: t.statusOff, action: t.turnOn, run: props.onTurnOn }
    : props.lateTip ? { icon: 'battery', text: t.lateTipTitle, action: t.fix, run: () => setHelpOpen(true) }
    : props.batteryTip ? { icon: 'battery', text: t.batteryTipTitle, action: t.fix, run: () => setHelpOpen(true) }
    : null;
  const answerHelp = (open: boolean) => {
    setHelpOpen(false);
    if (props.lateTip) props.onLateTip(open);
    else props.onBatteryTip(open);
  };

  const header = (
    <View>
      {hasLive && line && props.permission === 'granted' && (
        <View style={[styles.sky, { backgroundColor: theme.band }]}>
          {/* Carries the band's colour up when the list is pulled down past its top (iPhone). */}
          <View style={[styles.above, { backgroundColor: theme.band }]} />
          <Animated.View pointerEvents="none" style={[styles.above, { backgroundColor: theme.bandNight, opacity: night }]} />
          {nightLayer}
          <DayArc line={line} night={night} t={t} theme={theme} />
        </View>
      )}
      {strip && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${strip.text}. ${strip.action}`}
          onPress={strip.run}
          style={({ pressed }) => [styles.strip, { backgroundColor: theme.tip }, pressed && { opacity: 0.8 }]}
        >
          <Icon name={strip.icon} color={theme.tipText} />
          <Text style={[styles.stripText, { color: theme.tipText }]}>{strip.text}</Text>
          <Text style={[styles.stripAction, { color: theme.tipButton }]}>{strip.action}</Text>
        </Pressable>
      )}
    </View>
  );

  const row = (item: Point, first: boolean, last: boolean) => {
    const isFresh = props.fresh.has(item.id);
    const pace = paceFor(item);
    const paceWords = { every: t.paceEveryTag, often: t.paceOftenTag, rarely: t.paceRarelyTag, normal: '' }[pace];
    const lastDay = lastDayOf(item.expiresAt);
    const daysLeft = daysFromToday(item.expiresAt, now);
    const lastWords = !lastDay ? '' : sameDay(lastDay, now) ? t.lastDayToday : fill(t.lastDayOn, { date: lastDay.toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric', month: 'short' }) });
    // Everything the small marks say, in words, for a screen reader.
    const spoken = [item.text, isFresh ? t.justCameBack : '', lastWords, paceWords, item.private ? t.privateTag : ''].filter(Boolean).join('. ');
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityHint={t.openPoint}
        onPress={() => props.onOpen(item.id)}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: isFresh ? tintSoft(theme, item.category) : theme.surface, borderTopColor: theme.line },
          first ? styles.rowFirst : styles.rowNext,
          last && styles.rowLast,
          pressed && { opacity: 0.7 },
        ]}
      >
        <View style={styles.bullet}>
          <Star radius={homeRadius(starSize(item.appearances))} color={tint(theme, item.category)} />
        </View>
        <PointText style={[styles.pointText, { color: theme.text }]}>{item.text}</PointText>
        <View style={styles.marks}>
          {item.private && <Icon name="lock" size={18} color={theme.muted} />}
          {pace === 'every' && <Icon name="every" size={18} color={theme.muted} />}
          {(pace === 'often' || pace === 'rarely') && <Text style={[styles.mark, { color: theme.muted }]}>{pace === 'often' ? '×2' : '½×'}</Text>}
          {daysLeft !== null && (
            <Text style={[styles.days, { color: tintInk(theme, 'daily'), backgroundColor: isFresh ? theme.surface : theme.dailySoft }]}>{fill(t.dayShort, { n: Math.max(1, daysLeft) })}</Text>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {topBar}
      <SectionList
        ref={list}
        style={styles.flex}
        sections={sections}
        // A point that is not drawn yet cannot be scrolled to exactly; land near the end instead.
        onScrollToIndexFailed={() => list.current?.getScrollResponder()?.scrollToEnd({ animated: !reduce })}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={[styles.empty, { color: theme.muted }]}>{t.emptyHint}</Text>}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <Icon name={section.icon} size={20} color={tintInk(theme, section.key)} width={2.2} />
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>{section.title}</Text>
            <Text style={[styles.count, { color: theme.muted }]}>{fill(t.sectionCount, { n: section.data.length, max: MAX_PER_CATEGORY })}</Text>
          </View>
        )}
        renderItem={({ item, index, section }) => row(item, index === 0, index === section.data.length - 1)}
      />
      <Dock
        t={t}
        theme={theme}
        hasLive={hasLive}
        reviewNew={props.latestNew && props.fresh.size > 0}
        listening={props.listening}
        skyOpen={props.skyOpen}
        onReview={props.onReview}
        onListen={props.onListen}
        onAdd={() => setAdding(true)}
        onSky={props.onSky}
        onSettings={props.onSettings}
      />
      <AddSheet visible={adding} fromTomorrow={adding && !comesToday(points, settings, now)} t={t} theme={theme} onAdd={add} onClose={() => setAdding(false)} />
      <BottomSheet visible={helpOpen && (props.lateTip || props.batteryTip)} title={props.lateTip ? t.lateTipTitle : t.batteryTipTitle} t={t} theme={theme} onClose={() => setHelpOpen(false)}>
        <Text style={[styles.help, { color: theme.text }]}>{props.lateTip ? t.lateTipBody : t.batteryTipBody}</Text>
        {props.samsung && <Text style={[styles.help, { color: theme.text }]}>{t.lateTipSamsung}</Text>}
        <Button label={t.openBattery} theme={theme} onPress={() => answerHelp(true)} />
        <Button label={props.lateTip ? t.notNow : t.gotIt} theme={theme} kind="quiet" onPress={() => answerHelp(false)} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  names: { flex: 1 },
  brand: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  status: { fontSize: 14, lineHeight: 20 },
  sky: { paddingHorizontal: 16, paddingBottom: 8 },
  above: { position: 'absolute', left: 0, right: 0, bottom: '100%', height: 600 },
  list: { paddingBottom: 24 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderRadius: 16, marginHorizontal: 12, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10 },
  stripText: { flex: 1, fontSize: 15, lineHeight: 21 },
  stripAction: { fontSize: 15, fontWeight: '700' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 6 },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  count: { fontSize: 14 },
  empty: { fontSize: 16, textAlign: 'center', padding: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, marginHorizontal: 12, paddingLeft: 10, paddingRight: 12, paddingVertical: 8 },
  rowFirst: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  rowNext: { borderTopWidth: StyleSheet.hairlineWidth },
  rowLast: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  bullet: { width: 34, alignItems: 'center' },
  pointText: { flex: 1, fontSize: 17, lineHeight: 23 },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mark: { fontSize: 14, fontWeight: '600' },
  days: { fontSize: 13, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, overflow: 'hidden' },
  help: { fontSize: 16, lineHeight: 24 },
});
