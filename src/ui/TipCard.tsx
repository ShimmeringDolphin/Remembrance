// A first-run tip: one short sentence next to the control it explains, with OK and Skip tips. Never blocks the screen.
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { tipEdge, type TipId } from '../core/tips';
import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Button } from './parts';

export function TipCard(props: {
  id: TipId; text: string; t: Strings; theme: Theme; onGot: () => void; onSkip: () => void;
  /** Called once, when the card is first drawn, with its place in the scrolling content, so the page can scroll to it. */
  onPlace?: (y: number, height: number) => void;
}) {
  const { t, theme } = props;
  const edge = tipEdge(props.id);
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
      style={[styles.card, { backgroundColor: theme.tip }, edge === 'top' ? styles.roomTop : styles.roomBottom]}
    >
      {/* The arrow: a small square turned into a diamond, half of it hidden behind the card, pointing at the control. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.arrow,
          { backgroundColor: theme.tip },
          edge === 'top' ? styles.arrowTop : styles.arrowBottom,
          styles.arrowLeft,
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

const styles = StyleSheet.create({
  card: { borderRadius: 14, padding: 14, gap: 8 },
  roomTop: { marginTop: 12 },
  roomBottom: { marginBottom: 12 },
  arrow: { position: 'absolute', width: 18, height: 18, borderRadius: 3, transform: [{ rotate: '45deg' }] },
  arrowTop: { top: -8 },
  arrowBottom: { bottom: -8 },
  arrowLeft: { left: '22%' },
  text: { fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
