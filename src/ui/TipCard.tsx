// A first-run tip: one short sentence next to the control it explains, with OK and Skip tips. Never blocks the screen.
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { tipPointer, type TipId } from '../core/tips';
import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Button } from './parts';

export function TipCard(props: {
  id: TipId; text: string; t: Strings; theme: Theme; onGot: () => void; onSkip: () => void;
  /** Called once, when the card is first drawn, with its place in the scrolling content, so the page can scroll to it. */
  onPlace?: (y: number, height: number) => void;
}) {
  const { t, theme } = props;
  const pointer = tipPointer(props.id);
  // The card has its own colours so it stands apart from the page and its cards; its buttons follow them.
  const onCard: Theme = { ...theme, text: theme.tipText, button: theme.tipButton, onButton: theme.onTipButton };
  const placed = useRef(false);
  return (
    <View
      onLayout={(e) => {
        if (placed.current) return;
        placed.current = true;
        props.onPlace?.(e.nativeEvent.layout.y, e.nativeEvent.layout.height);
      }}
      // Room for the arrow, which sticks out past the card; without it the top of the page would cut the arrow off.
      style={[styles.card, { backgroundColor: theme.tip }, pointer.edge === 'top' ? styles.roomTop : styles.roomBottom]}
    >
      {/* The arrow: a small square turned into a diamond, half of it hidden behind the card, pointing at the control. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.arrow,
          { backgroundColor: theme.tip },
          pointer.edge === 'top' ? styles.arrowTop : styles.arrowBottom,
          pointer.align === 'left' ? styles.arrowLeft : pointer.align === 'right' ? styles.arrowRight : styles.arrowMiddle,
        ]}
      />
      <Text accessibilityLiveRegion="polite" style={[styles.text, { color: theme.tipText }]}>{props.text}</Text>
      <View style={styles.row}>
        <Button label={t.gotIt} theme={onCard} onPress={props.onGot} />
        <Button label={t.tipSkip} theme={onCard} kind="quiet" onPress={props.onSkip} />
      </View>
    </View>
  );
}

/** A help note that is not tied to one control (battery help): same colours and buttons as a tip, but no arrow, so it reads as help and not as one of the page's own cards. */
export function HelpNote(props: {
  title: string; paragraphs: string[]; theme: Theme;
  primary: { label: string; onPress: () => void }; secondary: { label: string; onPress: () => void };
}) {
  const { theme } = props;
  const onCard: Theme = { ...theme, text: theme.tipText, button: theme.tipButton, onButton: theme.onTipButton };
  return (
    <View style={[styles.card, { backgroundColor: theme.tip }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.tipText }]}>{props.title}</Text>
      {props.paragraphs.map((p) => <Text key={p} style={[styles.text, { color: theme.tipText }]}>{p}</Text>)}
      <View style={styles.row}>
        <Button label={props.primary.label} theme={onCard} onPress={props.primary.onPress} />
        <Button label={props.secondary.label} theme={onCard} kind="quiet" onPress={props.secondary.onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700' },
  card: { borderRadius: 14, padding: 14, gap: 8 },
  roomTop: { marginTop: 12 },
  roomBottom: { marginBottom: 12 },
  arrow: { position: 'absolute', width: 18, height: 18, borderRadius: 3, transform: [{ rotate: '45deg' }] },
  arrowTop: { top: -8 },
  arrowBottom: { bottom: -8 },
  arrowLeft: { left: '22%' },
  arrowRight: { right: 22 },
  arrowMiddle: { alignSelf: 'center', left: '50%', marginLeft: -9 },
  text: { fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
