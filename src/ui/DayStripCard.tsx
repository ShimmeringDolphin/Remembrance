// Settings' "Your day": the reminders of an ordinary day on one midnight-to-midnight line. Drawn when the screen is drawn; no timer.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import type { DayStrip } from '../core/dayline';
import { starRadius, threadSpans, tooCrowded } from '../core/star';
import type { Strings } from '../i18n/strings';
import { tint, type Theme } from '../theme/calmStudy';
import { clock } from './clock';
import { Card } from './parts';
import { Star } from './Star';

/** Settings: a midnight-to-midnight line with a star for each planned reminder and the quiet hours shaded. */
export function DayStripCard(props: { strip: DayStrip; summary: string; t: Strings; theme: Theme }) {
  const { strip, summary, t, theme } = props;
  const [width, setWidth] = useState(0);
  const usable = Math.max(0, width - 16);
  const at = (frac: number) => 8 + frac * usable;
  const marks = [0, 6, 12, 18, 24];
  const r = starRadius(usable, strip.stars.length, 5);
  // Too many to read as stars (every 15 minutes): one gold thread over each run of reminders, still broken at quiet hours.
  const thread = tooCrowded(usable, strip.stars);
  return (
    <Card theme={theme}>
      <View accessible accessibilityLabel={`${t.yourDay}. ${summary}`}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{t.yourDay}</Text>
        <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 &&
            strip.quiet.map((q, i) => (
              <View key={i} style={[styles.quiet, { left: at(q.from), width: Math.max(2, (q.to - q.from) * usable), backgroundColor: theme.chip }]} />
            ))}
          <View style={[styles.thread, { backgroundColor: theme.thread }]} />
          {width > 0 &&
            !thread &&
            strip.stars.map((f, i) => (
              <View key={i} style={[styles.star, { left: at(f) - (r + 2), top: 14 - (r + 2) }]}>
                <Star radius={r} color={tint(theme, 'daily')} />
              </View>
            ))}
          {width > 0 &&
            thread &&
            threadSpans(strip.stars).map((sp, i) => (
              <View
                key={i}
                style={[styles.goldThread, { left: at(sp.from), width: Math.max(4, (sp.to - sp.from) * usable), backgroundColor: tint(theme, 'daily') }]}
              />
            ))}
        </View>
        <View style={styles.times}>
          {marks.map((h) => (
            <Text key={h} style={[styles.time, { color: theme.muted }]}>{clock(new Date(2000, 0, 1, h % 24))}</Text>
          ))}
        </View>
        <Text style={[styles.summary, { color: theme.muted }]}>{summary}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700' },
  thread: { position: 'absolute', left: 12, right: 12, height: 2, borderRadius: 1 },
  star: { position: 'absolute', top: 6 },
  times: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  time: { fontSize: 13 },
  strip: { height: 28, marginTop: 8, justifyContent: 'center' },
  quiet: { position: 'absolute', top: 2, bottom: 2, borderRadius: 6 },
  goldThread: { position: 'absolute', top: 11, height: 6, borderRadius: 3 },
  summary: { fontSize: 14, marginTop: 6 },
});
