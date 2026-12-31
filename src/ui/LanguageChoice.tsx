// The language choice, in setup and in Settings: English and Hindi, and the others after "More languages".
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { hasMoreLanguages, languagesShown } from '../core/languages';
import type { Language } from '../core/types';
import type { Strings } from '../i18n/strings';
import type { Theme } from '../theme/calmStudy';
import { Choice } from './parts';

/** Each language by its own name. */
export const languageName = (l: Language, t: Strings): string => ({ en: t.langEn, hi: t.langHi, gu: t.langGu })[l];

export function LanguageChoice(props: { inUse: Language; end?: boolean; t: Strings; theme: Theme; onChoose: (l: Language) => void }) {
  const { inUse, t, theme } = props;
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.row, props.end && styles.end]} accessibilityRole="radiogroup" accessibilityLabel={t.language}>
      {languagesShown(inUse, open).map((l) => <Choice key={l} label={languageName(l, t)} selected={inUse === l} theme={theme} onPress={() => props.onChoose(l)} />)}
      {hasMoreLanguages(inUse, open) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.moreLanguages}
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.more, { borderColor: theme.line, backgroundColor: theme.surface }, pressed && { opacity: 0.7 }]}
        >
          <Text style={[styles.moreText, { color: theme.text }]}>{t.moreLanguages} …</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  end: { justifyContent: 'flex-end' },
  more: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 15 },
});
