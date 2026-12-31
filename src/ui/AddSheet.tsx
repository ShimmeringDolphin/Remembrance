// Add a point: the words, then one row for how many days. 1 to 6 days is Daily; ∞ is Long-term, which keeps coming back.
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';

import { DEFAULT_DAILY_DAYS, MAX_DAILY_DAYS, resolveDays } from '../core/expiry';
import { MAX_TEXT_LENGTH, cleanText } from '../core/limits';
import type { Category } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { onTint, tint, type Theme } from '../theme/calmStudy';
import { BottomSheet } from './BottomSheet';
import { Button } from './parts';

export function AddSheet(props: { visible: boolean; fromTomorrow: boolean; t: Strings; theme: Theme; onAdd: (text: string, category: Category, days: number) => Promise<boolean>; onClose: () => void }) {
  const { t, theme } = props;
  // Kept while the panel is closed, so a line half written is still there when it opens again.
  const [text, setText] = useState('');
  const [days, setDays] = useState(DEFAULT_DAILY_DAYS);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);
  const clean = cleanText(text);
  const { longTerm } = resolveDays(days);
  const category: Category = longTerm ? 'long_term' : 'daily';

  const add = async () => {
    if (!clean || busy) return;
    setBusy(true);
    try {
      const ok = await props.onAdd(clean, category, days);
      setFull(!ok);
      if (!ok) return;
      Keyboard.dismiss();
      setText('');
      setDays(DEFAULT_DAILY_DAYS);
      props.onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={props.visible} title={t.addA11y} t={t} theme={theme} onClose={props.onClose}>
      <TextInput
        value={text}
        onChangeText={(v) => {
          setText(v);
          setFull(false);
        }}
        autoFocus
        placeholder={t.addPlaceholder}
        placeholderTextColor={theme.muted}
        maxLength={MAX_TEXT_LENGTH}
        multiline
        accessibilityLabel={t.addPlaceholder}
        style={[styles.input, { color: theme.text, backgroundColor: theme.surface }]}
      />
      <View style={styles.daysHead}>
        <Text style={[styles.label, { color: theme.text }]}>{t.howManyDays}</Text>
        <Text accessibilityLiveRegion="polite" style={[styles.words, { color: theme.muted }]}>
          {longTerm ? t.daysLong : days === 1 ? (props.fromTomorrow ? t.daysTomorrow : t.daysToday) : fill(props.fromTomorrow ? t.daysManyTomorrow : t.daysMany, { n: days })}
        </Text>
      </View>
      <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={t.howManyDays}>
        {Array.from({ length: MAX_DAILY_DAYS + 1 }, (_, i) => i + 1).map((d) => {
          const forever = d > MAX_DAILY_DAYS;
          const cat: Category = forever ? 'long_term' : 'daily';
          const on = days === d;
          return (
            <Pressable
              key={d}
              accessibilityRole="radio"
              accessibilityLabel={forever ? t.daysLong : d === 1 ? t.dayOne : fill(t.dayMany, { n: d })}
              accessibilityState={{ selected: on, checked: on }}
              onPress={() => {
                setDays(d);
                setFull(false);
              }}
              style={({ pressed }) => [styles.pill, { borderColor: on ? tint(theme, cat) : theme.thread, backgroundColor: on ? tint(theme, cat) : theme.surface }, pressed && { opacity: 0.7 }]}
            >
              <Text maxFontSizeMultiplier={1.4} style={[styles.pillText, { color: on ? onTint(theme, cat) : theme.text }]}>{forever ? '∞' : d}</Text>
            </Pressable>
          );
        })}
      </View>
      {full && (
        <Text accessibilityLiveRegion="polite" style={[styles.words, { color: theme.text }]}>
          {fill(t.full, { name: longTerm ? t.longTerm : t.daily })}
        </Text>
      )}
      <Button label={t.keep} theme={theme} disabled={!clean || busy} onPress={() => void add()} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 76, maxHeight: 140, fontSize: 18, borderRadius: 16, padding: 14, textAlignVertical: 'top' },
  daysHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  words: { fontSize: 15, lineHeight: 21 },
  pills: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  pill: { flex: 1, maxWidth: 52, minHeight: 48, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 17, fontWeight: '600' },
});
