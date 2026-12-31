// Short lines inside an opened row: a symbol, a step number or a mark on the left, a few words on the right.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Icon, type IconName } from './icons';

export function Line(props: { words: string; theme: Theme; icon?: IconName; step?: number; mark?: ReactNode; strong?: boolean }) {
  const { theme, step } = props;
  return (
    <View accessible accessibilityLabel={step ? `${step}. ${props.words}` : props.words} style={styles.line}>
      <View style={[styles.slot, !!props.mark && styles.wide]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {props.mark}
        {props.icon && <Icon name={props.icon} size={20} color={theme.longInk} />}
        {!!step && (
          <View style={[styles.number, { backgroundColor: theme.longTermSoft }]}>
            <Text style={[styles.digit, { color: theme.longInk }]}>{step}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.words, { color: props.strong ? theme.text : theme.muted }]}>{props.words}</Text>
    </View>
  );
}

/** Where the points are, in Help and About. */
export function KeptLines(props: { t: Strings; theme: Theme }) {
  const { t, theme } = props;
  return (
    <>
      <Line icon="phone" words={t.hKeptSent} theme={theme} />
      <Line icon="person" words={t.noTracking} theme={theme} />
      <Line icon="about" words={t.hKeptPlain} theme={theme} />
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 30 },
  slot: { width: 24, alignItems: 'center', justifyContent: 'center' },
  wide: { width: 40 },
  number: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  words: { flex: 1, fontSize: 15, lineHeight: 21 },
});
