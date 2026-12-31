// For how many days: one row, 1 to 6 and ∞, the same when a point is added and on its own panel. More than 6 days is Long-term.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { MAX_DAILY_DAYS } from '../core/expiry';
import type { Category } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { onTint, tint, type Theme } from '../theme/calmStudy';

/** The day number that stands for Long-term. */
export const FOREVER = MAX_DAILY_DAYS + 1;

export function DaysRow(props: {
  /** 1 to 6, FOREVER, 0 when today is the last day and its last reminder has passed, or null for a Daily point with no last day (from the first versions). */
  days: number | null;
  /** Day 1 is tomorrow, because the point would not come back any more today. */
  fromTomorrow: boolean;
  onPick: (days: number) => void;
  t: Strings;
  theme: Theme;
}) {
  const { days, fromTomorrow, t, theme } = props;
  const words =
    days === null ? ''
    : days >= FOREVER ? t.daysLong
    : days < 1 ? t.lastDayToday
    : days === 1 ? (fromTomorrow ? t.daysTomorrow : t.daysToday)
    : fill(fromTomorrow ? t.daysManyTomorrow : t.daysMany, { n: days });
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text style={[styles.label, { color: theme.text }]}>{t.howManyDays}</Text>
        <Text accessibilityLiveRegion="polite" style={[styles.words, { color: theme.muted }]}>{words}</Text>
      </View>
      <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={t.howManyDays}>
        {Array.from({ length: FOREVER }, (_, i) => i + 1).map((d) => {
          const forever = d === FOREVER;
          const cat: Category = forever ? 'long_term' : 'daily';
          const on = days === d;
          return (
            <Pressable
              key={d}
              accessibilityRole="radio"
              accessibilityLabel={forever ? t.daysLong : d === 1 ? t.dayOne : fill(t.dayMany, { n: d })}
              accessibilityState={{ selected: on, checked: on }}
              onPress={() => props.onPick(d)}
              style={({ pressed }) => [styles.pill, { borderColor: on ? tint(theme, cat) : theme.thread, backgroundColor: on ? tint(theme, cat) : theme.surface }, pressed && { opacity: 0.7 }]}
            >
              <Text maxFontSizeMultiplier={1.4} style={[styles.pillText, { color: on ? onTint(theme, cat) : theme.text }]}>{forever ? '∞' : d}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  words: { fontSize: 15, lineHeight: 21 },
  pills: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  pill: { flex: 1, maxWidth: 52, minHeight: 48, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 17, fontWeight: '600' },
});
