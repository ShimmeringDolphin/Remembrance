// Awake (a seated figure) and Asleep (Zzz) as two halves of one switch. Both halves stay tappable: tapping Awake while already
// Awake but outside the hours is how a user starts reminders early.
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Icon } from './icons';

const HALF = 50;

/** `night` runs from 0 (Awake) to 1 (Asleep) and is shared with the band, so everything turns together. */
export function AwakeSwitch(props: { asleep: boolean; night: Animated.Value; t: Strings; theme: Theme; onAsleep: (asleep: boolean) => void }) {
  const { t, theme, night } = props;
  return (
    <View accessibilityRole="radiogroup" style={[styles.track, { borderColor: theme.skyText }]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.thumb, { backgroundColor: theme.star, transform: [{ translateX: night.interpolate({ inputRange: [0, 1], outputRange: [0, HALF] }) }] }]}
      />
      {([false, true] as const).map((sleep) => {
        const on = props.asleep === sleep;
        return (
          <Pressable
            key={String(sleep)}
            accessibilityRole="radio"
            accessibilityLabel={sleep ? t.asleepA11y : t.awakeA11y}
            accessibilityState={{ selected: on, checked: on }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => props.onAsleep(sleep)}
            style={styles.half}
          >
            <Icon name={sleep ? 'asleep' : 'awake'} size={26} color={on ? theme.onStar : theme.skyHead} width={1.9} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: 2 * HALF + 2, height: 44, borderRadius: 22, borderWidth: 1, flexDirection: 'row', backgroundColor: 'rgba(8, 14, 34, 0.35)' },
  thumb: { position: 'absolute', top: 3, left: 3, width: HALF - 6, height: 36, borderRadius: 18 },
  half: { width: HALF, alignItems: 'center', justifyContent: 'center' },
});
