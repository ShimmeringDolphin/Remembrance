// Add a point: the words, then one row for how many days. 1 to 6 days is Daily; ∞ is Long-term, which keeps coming back.
import { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, type TextInputInstance } from 'react-native';
import { Text, TextInput } from './AppText';

import { DEFAULT_DAILY_DAYS, resolveDays } from '../core/expiry';
import { MAX_TEXT_LENGTH, cleanText } from '../core/limits';
import type { Category } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { BottomSheet } from './BottomSheet';
import { DaysRow } from './DaysRow';
import { Button } from './parts';

/** One short wait after the panel is shown. */
const FOCUS_DELAY_MS = 150;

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

  // Android opens the keyboard only for a window that already has the focus, which a panel gets just after it is shown; `autoFocus` asks too early.
  const input = useRef<TextInputInstance>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const openKeyboard = () => {
    clearTimeout(wait.current);
    wait.current = setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS);
  };
  useEffect(() => () => clearTimeout(wait.current), []);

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
    <BottomSheet visible={props.visible} title={t.addA11y} t={t} theme={theme} onClose={props.onClose} onShow={openKeyboard}>
      <TextInput
        ref={input}
        value={text}
        onChangeText={(v) => {
          setText(v);
          setFull(false);
        }}
        placeholder={t.addPlaceholder}
        placeholderTextColor={theme.muted}
        maxLength={MAX_TEXT_LENGTH}
        multiline
        accessibilityLabel={t.addPlaceholder}
        style={[styles.input, { color: theme.text, backgroundColor: theme.surface }]}
      />
      <DaysRow
        days={days}
        fromTomorrow={props.fromTomorrow}
        onPick={(d) => {
          setDays(d);
          setFull(false);
        }}
        t={t}
        theme={theme}
      />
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
  words: { fontSize: 15, lineHeight: 21 },
});
