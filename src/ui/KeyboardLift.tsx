// Lifts its content above the keyboard. Android draws edge to edge, so the window does not shrink for the keyboard: padding does it on
// both systems. The strip behind the phone's navigation bar stays below the part that is lifted: the keyboard covers it, so counting it
// again would leave an empty band above the keyboard.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** `ground` is the colour behind the navigation bar. */
export function KeyboardLift(props: { ground: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.fill}>
      <KeyboardAvoidingView behavior="padding" style={[styles.fill, props.style]}>{props.children}</KeyboardAvoidingView>
      <View style={{ height: insets.bottom, backgroundColor: props.ground }} />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
