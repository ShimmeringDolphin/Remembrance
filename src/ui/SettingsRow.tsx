// One line of Settings, Help or About: a symbol, a name, and what is chosen now. Tapping it opens its choices in place, or goes to a page.
// A row that is on or off also has a switch, so that takes one tap and the words behind it stay one tap away.
import { Children, Fragment, isValidElement, type ReactNode, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { Text } from './AppText';

import type { Theme } from '../theme/calmStudy';
import { Icon, type IconName } from './icons';
import { useReduceMotion } from './useReduceMotion';

/** Rows that belong together, on one card with a thin line between them. */
export function RowGroup(props: { children: ReactNode; theme: Theme; onPlace: (y: number) => void }) {
  return (
    <View onLayout={(e) => props.onPlace(e.nativeEvent.layout.y)} style={[styles.group, { backgroundColor: props.theme.surface }]}>
      {Children.toArray(props.children).map((row, i) => (
        <Fragment key={isValidElement(row) && row.key !== null ? row.key : i}>
          {i > 0 && <View style={[styles.line, { backgroundColor: props.theme.soft }]} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

interface Toggle {
  on: boolean;
  label: string;
  hint: string;
  set: (on: boolean) => void;
}

export function RowSwitch(props: Toggle & { theme: Theme }) {
  const { theme, on } = props;
  return (
    <Switch
      accessibilityLabel={props.label}
      accessibilityHint={props.hint}
      value={on}
      onValueChange={props.set}
      trackColor={{ false: theme.thread, true: theme.button }}
      thumbColor={on ? theme.onButton : theme.muted}
      ios_backgroundColor={theme.chip}
    />
  );
}

export function SettingsRow(props: {
  icon: IconName;
  name: string;
  /** What is chosen now, in a few words. */
  value?: string;
  /** Nothing chosen: the value is drawn quietly. */
  none?: boolean;
  /** On or off, with its full name and meaning for screen readers. */
  toggle?: Toggle;
  /** A few more words under the name, for a row with nothing to open. */
  note?: string;
  /** Opens another app, such as the browser. */
  leaves?: boolean;
  /** Left out for a row that goes to a page. */
  open?: boolean;
  onPress: () => void;
  /** Where the row is inside its card, each time it moves or grows. */
  onPlace?: (y: number, height: number) => void;
  theme: Theme;
  children?: ReactNode;
}) {
  const { theme, toggle, open } = props;
  const { width, fontScale } = useWindowDimensions();
  const goes = open === undefined;
  return (
    <View onLayout={(e) => props.onPlace?.(e.nativeEvent.layout.y, e.nativeEvent.layout.height)}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole={props.leaves ? 'link' : 'button'}
          accessibilityLabel={props.value ? `${props.name}, ${props.value}` : props.name}
          accessibilityHint={props.note}
          accessibilityState={goes ? undefined : { expanded: open }}
          onPress={props.onPress}
          style={({ pressed }) => [styles.main, pressed && { opacity: 0.6 }]}
        >
          <Icon name={props.icon} size={22} color={theme.longInk} />
          <View style={styles.words}>
            <Text style={[styles.name, { color: theme.text }]}>{props.name}</Text>
            {!!props.note && <Text style={[styles.note, { color: theme.muted }]}>{props.note}</Text>}
          </View>
          {!!props.value && <Text style={[styles.value, { color: props.none ? theme.muted : theme.longInk }]}>{props.value}</Text>}
          <View style={props.leaves ? undefined : goes ? styles.goes : open ? styles.turned : undefined}>
            <Icon name={props.leaves ? 'leave' : 'open'} size={18} color={theme.muted} />
          </View>
        </Pressable>
        {toggle && (
          <View style={styles.switch}>
            <RowSwitch {...toggle} theme={theme} />
          </View>
        )}
      </View>
      {/* Under the name; from the edge when the screen is narrow or the font large, so the choices keep their room. */}
      {open && <Opened style={[styles.panel, { paddingLeft: width < 350 || fontScale > 1.3 ? 14 : 48 }]}>{props.children}</Opened>}
    </View>
  );
}

/** A row that only tells: a name and its value, no arrow and nothing to tap. */
export function InfoRow(props: { icon: IconName; name: string; value: string; theme: Theme }) {
  const { theme } = props;
  return (
    <View accessible style={styles.info}>
      <Icon name={props.icon} size={22} color={theme.longInk} />
      <Text style={[styles.words, styles.name, { color: theme.text }]}>{props.name}</Text>
      <Text style={[styles.value, { color: theme.muted }]}>{props.value}</Text>
    </View>
  );
}

/** What a row holds: fades in once, on the graphics side; at once with reduced motion. */
function Opened(props: { style: object; children: ReactNode }) {
  const reduce = useReduceMotion();
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(shown, { toValue: 1, duration: reduce ? 0 : 180, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reduce, shown]);
  return <Animated.View style={[props.style, { opacity: shown }]}>{props.children}</Animated.View>;
}

const styles = StyleSheet.create({
  group: { borderRadius: 16, overflow: 'hidden' },
  line: { height: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 6 },
  info: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 6 },
  words: { flex: 1 },
  name: { fontSize: 17, lineHeight: 23 },
  note: { fontSize: 15, lineHeight: 21 },
  value: { flexShrink: 1, maxWidth: '55%', textAlign: 'right', fontSize: 15, lineHeight: 21, fontWeight: '600' },
  turned: { transform: [{ rotate: '180deg' }] },
  goes: { transform: [{ rotate: '-90deg' }] },
  switch: { marginRight: 14 },
  panel: { paddingRight: 14, paddingBottom: 14, gap: 10 },
});
