// A page of rows, the look Settings, Help and About share: the title stays at the top while cards of rows scroll under it.
import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';

import { revealOffset } from '../core/reveal';
import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Header } from './parts';
import { useReduceMotion } from './useReduceMotion';

/**
 * Keeps one row open at a time. A row that opens near the bottom, or slides up because the one above it closed, is brought back on
 * screen once. `group(n)` goes on each card and `row(id, n)` on each row that opens in it; `first` starts open.
 */
export function useRows<Id extends string>(theme: Theme, first: Id | null = null) {
  const [open, setOpen] = useState<Id | null>(first);
  const reduce = useReduceMotion();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const viewport = useRef(600);
  const groupTops = useRef<number[]>([]);
  const places = useRef<Partial<Record<Id, { group: number; y: number; height: number }>>>({});
  const reveal = (id: Id) => {
    const place = places.current[id];
    if (!place) return;
    const to = revealOffset((groupTops.current[place.group] ?? 0) + place.y, place.height, offset.current, viewport.current);
    if (to !== null) scroller.current?.scrollTo({ y: to, animated: !reduce });
  };
  return {
    setOpen,
    group: (n: number) => ({
      theme,
      onPlace: (y: number) => {
        groupTops.current[n] = y;
        if (open && places.current[open]?.group === n) reveal(open);
      },
    }),
    row: (id: Id, n: number) => ({
      theme,
      open: open === id,
      onPress: () => setOpen(open === id ? null : id),
      onPlace: (y: number, height: number) => {
        places.current[id] = { group: n, y, height };
        if (open === id) reveal(id);
      },
    }),
    scroll: {
      ref: scroller,
      onLayout: (e: LayoutChangeEvent) => { viewport.current = e.nativeEvent.layout.height; },
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = e.nativeEvent.contentOffset.y; },
      scrollEventThrottle: 100,
    },
  };
}

export function RowPage(props: { title: string; t: Strings; theme: Theme; onBack: () => void; scroll: ReturnType<typeof useRows>['scroll']; children: ReactNode }) {
  const { theme } = props;
  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <View style={styles.pinned}>
        <Header title={props.title} backLabel={props.t.back} onBack={props.onBack} color={theme.text} titleColor={theme.text} />
      </View>
      <ScrollView {...props.scroll} contentContainerStyle={styles.wrap}>{props.children}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pinned: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 2 },
  /** 13 between the groups: the owner asked for 1.3 times the first draft. */
  wrap: { paddingHorizontal: 12, paddingTop: 6, gap: 13, paddingBottom: 24 },
});
