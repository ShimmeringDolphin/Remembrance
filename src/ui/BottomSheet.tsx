// A panel that slides up over the page: a title with a close cross, then its content. The phone's Back, the cross and a tap above it all close it.
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';

import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Icon } from './icons';
import { KeyboardLift } from './KeyboardLift';
import { useReduceMotion } from './useReduceMotion';

export function BottomSheet(props: { visible: boolean; title: string; /** A symbol before the title. */ mark?: ReactNode; t: Strings; theme: Theme; onClose: () => void; /** Once the panel's window is on screen. */ onShow?: () => void; children: ReactNode }) {
  const { theme } = props;
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  return (
    <Modal visible={props.visible} transparent statusBarTranslucent animationType={reduce ? 'none' : 'slide'} onShow={props.onShow} onRequestClose={props.onClose}>
      <KeyboardLift ground={theme.background} style={[styles.scrim, { backgroundColor: theme.scrim, paddingTop: insets.top + 24 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} accessibilityElementsHidden importantForAccessibility="no" />
        <View style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: 16 }]}>
          <View style={styles.head}>
            {props.mark}
            <Text accessibilityRole="header" style={[styles.title, !!props.mark && styles.quiet, { color: theme.text }]}>{props.title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={props.t.close} onPress={props.onClose} style={styles.close}>
              <Icon name="close" color={theme.text} />
            </Pressable>
          </View>
          {/* Scrolls only when a large font or a small phone leaves too little room. */}
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {props.children}
          </ScrollView>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { justifyContent: 'flex-end' },
  sheet: { flexShrink: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 20, paddingRight: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: '700' },
  /** Beside a symbol the title is a line of its own words, not a heading of the page. */
  quiet: { fontSize: 16, lineHeight: 22 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
});
