// Test builds only, at the end of Settings.
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { speed, speedText } from '../core/speed';
import { fill, type Strings } from '../i18n/strings';
import { readBooked } from '../notify/diagnostics';
import { chosenVoices, forgetVoices, voiceCounts } from '../notify/voice';
import type { Theme } from '../theme/calmStudy';
import { Button } from './parts';

/** What the phone really has booked, readable without waiting. */
export function TestPanel(props: { t: Strings; theme: Theme; asleep: boolean; onSamples?: () => Promise<void> }) {
  const { t, theme } = props;
  const [info, setInfo] = useState<{ count: number; prompts: number; next: Date[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [voices, setVoices] = useState<{ en: number; hi: number; gu: number } | null>(null);
  const [used, setUsed] = useState<{ en: string; hi: string; gu: string } | null>(null);
  const load = useCallback(async () => {
    try {
      setInfo(await readBooked());
      forgetVoices(); // Refresh asks the engine again
      setVoices(await voiceCounts());
      const c = await chosenVoices();
      setUsed({ en: c.en ?? '-', hi: c.hi ?? '-', gu: c.gu ?? '-' });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load, props.asleep]);
  const when = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <Text style={[styles.section, { color: theme.muted }]}>{t.diagTitle}</Text>
      <Text style={[styles.label, { color: theme.text }]}>{failed || !info ? t.diagUnknown : fill(t.diagBooked, { n: info.count })}</Text>
      {info && info.prompts > 0 && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagPrompts, { n: info.prompts })}</Text>}
      {info && info.next.length > 0 && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagNext, { times: info.next.map(when).join(', ') })}</Text>}
      {used && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagVoiceUsed, used)}</Text>}
      {voices && <Text style={[styles.hint, { color: theme.muted }]}>{fill(t.diagVoices, voices)}</Text>}
      {speed.runs().map((r, i) => <Text key={i} style={[styles.hint, { color: theme.muted }]}>{fill(t.diagSpeed, speedText(r))}</Text>)}
      <Text style={[styles.hint, { color: theme.muted }]}>{props.asleep ? t.diagAsleep : t.diagAwake}</Text>
      <Button label={t.diagRefresh} theme={theme} kind="plain" onPress={() => void load()} />
      {props.onSamples && <Button label={t.diagSamples} theme={theme} kind="plain" onPress={() => void props.onSamples?.()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 12 },
  section: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 20 },
});
