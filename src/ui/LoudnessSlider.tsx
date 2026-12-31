// How loud our own tunes are: five fixed stops on one line. Tap a stop or drag; `onChoose` runs once, when the finger lifts.
import { type ComponentRef, useRef, useState } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, View } from 'react-native';

import { LOUDNESS, type Loudness, loudnessAt } from '../core/sounds';
import { fill, type Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Icon } from './icons';

const THUMB = 26;
const DOT = 8;
/** How far a finger moves sideways before it is a drag and not a tap or the start of a scroll. */
const SLOP = 6;

export function LoudnessSlider(props: { value: Loudness; t: Strings; theme: Theme; onChoose: (x: Loudness) => void }) {
  const { value, t, theme, onChoose } = props;
  const line = useRef<ComponentRef<typeof View>>(null);
  const left = useRef(0);
  const start = useRef({ x: 0, y: 0 });
  const [width, setWidth] = useState(0);
  /** Where the finger is while dragging; null when the thumb rests on a stop. */
  const [drag, setDrag] = useState<number | null>(null);

  const share = width / LOUDNESS.length;
  const centre = (x: Loudness) => (LOUDNESS.indexOf(x) + 0.5) * share;
  const at = drag === null ? centre(value) : Math.min(width - share / 2, Math.max(share / 2, drag));
  const under = (e: GestureResponderEvent) => e.nativeEvent.pageX - left.current;
  const step = (by: 1 | -1) => {
    const next = LOUDNESS[LOUDNESS.indexOf(value) + by];
    if (next) onChoose(next);
  };

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t.loudnessLabel}
      accessibilityValue={{ text: fill(t.loudnessStep, { n: value, total: LOUDNESS.length }) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <Icon name="speak" size={16} color={theme.muted} />
      <View
        ref={line}
        style={styles.line}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        // Only notes where the touch began: a tap belongs to the stop under it, an up or down drag to the page.
        onStartShouldSetResponderCapture={(e) => {
          start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          line.current?.measureInWindow((x) => { left.current = x; });
          return false;
        }}
        onMoveShouldSetResponderCapture={(e) => {
          const dx = Math.abs(e.nativeEvent.pageX - start.current.x);
          return dx > SLOP && dx > 1.5 * Math.abs(e.nativeEvent.pageY - start.current.y);
        }}
        // True keeps the page from scrolling away under a sideways drag.
        onResponderGrant={(e) => { setDrag(under(e)); return true; }}
        onResponderMove={(e) => setDrag(under(e))}
        onResponderTerminationRequest={() => false}
        onResponderRelease={(e) => { setDrag(null); onChoose(loudnessAt(under(e), width)); }}
        onResponderTerminate={() => setDrag(null)}
      >
        {width > 0 && (
          <View style={styles.drawing} pointerEvents="none">
            <View style={[styles.track, { left: share / 2, right: share / 2, backgroundColor: theme.thread }]} />
            <View style={[styles.track, { left: share / 2, width: at - share / 2, backgroundColor: theme.button }]} />
            {LOUDNESS.map((x) => (
              <View key={x} style={[styles.dot, { left: centre(x) - DOT / 2, backgroundColor: centre(x) <= at ? theme.button : theme.thread }]} />
            ))}
            <View style={[styles.thumb, { left: at - THUMB / 2, backgroundColor: theme.button }]} />
          </View>
        )}
        {LOUDNESS.map((x) => <Pressable key={x} accessible={false} style={styles.stop} onPress={() => onChoose(x)} />)}
      </View>
      <Icon name="speak" size={24} color={theme.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  line: { flex: 1, height: 48, flexDirection: 'row' },
  drawing: { ...StyleSheet.absoluteFill },
  track: { position: 'absolute', top: 22, height: 4, borderRadius: 2 },
  dot: { position: 'absolute', top: 24 - DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 2 },
  thumb: { position: 'absolute', top: 24 - THUMB / 2, width: THUMB, height: THUMB, borderRadius: THUMB / 2 },
  stop: { flex: 1, height: 48 },
});
