// The bar under the thumb on Home: Review, Listen, Add, Sky (once it has opened) and Settings. A symbol with one short word each.
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';

import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Icon, type IconName } from './icons';

export interface DockProps {
  t: Strings;
  theme: Theme;
  /** Is there a point to review or listen to? */
  hasLive: boolean;
  /** A reminder has come that has not been gone through yet: a small dot on Review. */
  reviewNew: boolean;
  listening: boolean;
  skyOpen: boolean;
  onReview: () => void;
  onListen: () => void;
  onAdd: () => void;
  onSky: () => void;
  onSettings: () => void;
}

export function Dock(props: DockProps) {
  const { t, theme } = props;
  const insets = useSafeAreaInsets();
  const items: { key: string; icon: IconName; word: string; label: string; hint?: string; run: () => void; off?: boolean; on?: boolean; main?: boolean; dot?: boolean }[] = [
    { key: 'review', icon: 'review', word: t.dockReview, label: props.reviewNew ? `${t.reviewA11y}. ${t.justCameBack}` : t.reviewA11y, run: props.onReview, off: !props.hasLive, dot: props.reviewNew },
    { key: 'listen', icon: props.listening ? 'stop' : 'listen', word: props.listening ? t.dockStop : t.dockListen, label: props.listening ? t.stopListening : t.listen, hint: t.listenHint, run: props.onListen, off: !props.hasLive, on: props.listening },
    { key: 'add', icon: 'add', word: t.dockAdd, label: t.addA11y, run: props.onAdd, main: true },
    ...(props.skyOpen ? [{ key: 'sky', icon: 'sky' as const, word: t.dockSky, label: t.skyOpen, run: props.onSky }] : []),
    { key: 'settings', icon: 'settings', word: t.settings, label: t.settings, run: props.onSettings },
  ];
  return (
    <View style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.map((it) => (
        <Pressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={it.label}
          accessibilityHint={it.hint}
          accessibilityState={{ disabled: !!it.off, ...(it.on === undefined ? {} : { selected: it.on }) }}
          disabled={it.off}
          onPress={it.run}
          style={({ pressed }) => [styles.item, (pressed || it.off) && { opacity: it.off ? 0.4 : 0.7 }]}
        >
          <View style={[styles.symbol, it.main && { backgroundColor: theme.daily }, it.on && { backgroundColor: theme.button }]}>
            <Icon name={it.icon} color={it.main ? theme.onDaily : it.on ? theme.onButton : theme.text} />
            {it.dot && <View style={[styles.dot, { backgroundColor: theme.daily, borderColor: theme.surface }]} />}
          </View>
          {/* The words stay readable at a large font but stop growing before they push each other off the bar. */}
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.3} style={[styles.word, { color: theme.text }]}>{it.word}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 6, paddingHorizontal: 4, borderTopWidth: StyleSheet.hairlineWidth },
  item: { flex: 1, minHeight: 54, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
  symbol: { width: 56, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 2, right: 12, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  word: { fontSize: 12.5, fontWeight: '600', textAlign: 'center', alignSelf: 'stretch' },
});
