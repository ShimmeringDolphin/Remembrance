// Today as an arc of sky: a star for each reminder and the sun where the day is now. Bright: gone through. Faint with an outline: it
// came. Small and hollow: still to come. Drawn when the screen is drawn; no timer, so the sun moves only when the app is opened or changed.
import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { Text } from './AppText';

import { arcAt, type DayLine } from '../core/dayline';
import { starPoints, starRadius } from '../core/star';
import { fill, type Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { clock } from './clock';

const PAD = 14;
const LIFT = 44;
const HEIGHT = PAD * 2 + LIFT;
const ORB = 9;
/** Enough steps that the sun follows the curve instead of cutting across it. */
const STEPS = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];

/** `night` runs from 0 (Awake) to 1 (Asleep): the sun travels to the end of its arc and turns into the moon, and the stars fade. */
export function DayArc(props: { line: DayLine; night: Animated.Value; t: Strings; theme: Theme }) {
  const { line, night, t, theme } = props;
  const [width, setWidth] = useState(0);
  const at = (frac: number) => arcAt(frac, width, LIFT, PAD);
  // Many reminders a day (every 15 minutes): smaller stars so they stay apart.
  const r = starRadius(width - 2 * PAD, line.stars.length, 6.5);
  const ahead = line.stars.filter((s) => s.state === 'ahead').length;
  const left = at(0);
  const right = at(1);
  const path = STEPS.map((f) => at(line.now + (1 - line.now) * f));
  const follow = (values: number[]) => night.interpolate({ inputRange: STEPS, outputRange: values });
  return (
    <View accessible accessibilityLabel={fill(t.dayLineA11y, { n: line.stars.length, m: ahead })}>
      <View style={styles.arc} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Animated.View style={{ opacity: night.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }) }}>
              <Svg width={width} height={HEIGHT}>
                {/* A quadratic curve through the same three points `arcAt` uses. */}
                <Path d={`M${left.x},${left.y}Q${width / 2},${PAD - LIFT} ${right.x},${right.y}`} fill="none" stroke={theme.skyText} strokeWidth={1.5} opacity={0.6} />
                {line.stars.map((s) => {
                  const p = at(s.frac);
                  const still = s.state === 'ahead';
                  return (
                    <Polygon
                      key={s.at.getTime()}
                      points={starPoints(p.x, p.y, still ? r * 0.7 : r)}
                      fill={theme.bandStar}
                      fillOpacity={s.state === 'reviewed' ? 1 : still ? 0 : 0.3}
                      stroke={theme.bandStar}
                      strokeWidth={1.1}
                      strokeOpacity={still ? 0.75 : 1}
                      strokeLinejoin="round"
                    />
                  );
                })}
              </Svg>
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[styles.orb, { transform: [{ translateX: follow(path.map((p) => p.x - ORB)) }, { translateY: follow(path.map((p) => p.y - ORB)) }] }]}
            >
              <View style={[styles.disc, { backgroundColor: theme.star, borderColor: theme.bandStar }]} />
              <Animated.View style={[styles.disc, { backgroundColor: theme.skyHead, borderColor: theme.skyText, opacity: night }]} />
            </Animated.View>
          </>
        )}
      </View>
      <View style={styles.times}>
        <Text style={[styles.time, { color: theme.skyText }]}>{clock(line.first)}</Text>
        <Text style={[styles.time, { color: theme.skyText }]}>{clock(line.last)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  arc: { height: HEIGHT },
  orb: { position: 'absolute', top: 0, left: 0, width: ORB * 2, height: ORB * 2 },
  disc: { position: 'absolute', width: ORB * 2, height: ORB * 2, borderRadius: ORB, borderWidth: 2 },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontSize: 13 },
});
