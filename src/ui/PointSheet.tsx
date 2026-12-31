// Everything you can do with one point, in one panel that slides up over the page.
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';

import { daysFromToday } from '../core/expiry';
import { dayOne } from '../core/firstDay';
import { MAX_TEXT_LENGTH, cleanText } from '../core/limits';
import { MAX_EVERY, PACES, paceFor } from '../core/pace';
import { starSize } from '../core/sky';
import { homeRadius } from '../core/star';
import type { Pace, Point, Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { tint, type Theme } from '../theme/calmStudy';
import { BottomSheet } from './BottomSheet';
import { DaysRow, FOREVER } from './DaysRow';
import { Icon, type IconName } from './icons';
import { Button, Choice } from './parts';
import { Star } from './Star';
import { VoiceRecorder } from './VoiceRecorder';

export interface PointActions {
  edit: (id: string, text: string) => void;
  /** 1 to 6 days is Daily, more is Long-term; false when the list it would join is full. */
  setDays: (id: string, days: number) => Promise<boolean>;
  setPrivate: (id: string, value: boolean) => void;
  setPace: (id: string, pace: Pace) => void;
  setVoice: (id: string, voice: string | null) => void;
  putAway: (id: string) => void;
  bringBack: (id: string) => Promise<boolean>;
  deleteForGood: (id: string) => void;
}

export function PointSheet(props: { point: Point | null; points: readonly Point[]; settings: Settings; t: Strings; theme: Theme; actions: PointActions; onClose: () => void }) {
  const { t, theme, actions } = props;
  // The last point stays drawn while the panel slides away.
  const last = useRef<Point | null>(null);
  if (props.point) last.current = props.point;
  const p = props.point ?? last.current;
  const [text, setText] = useState(p?.text ?? '');
  /** Which list was full when the last tap did not go through. */
  const [full, setFull] = useState<'daily' | 'long_term' | null>(null);
  const [everyFull, setEveryFull] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const openId = props.point?.id;
  useEffect(() => {
    if (openId === undefined) return;
    setText(last.current?.text ?? '');
    setFull(null);
    setEveryFull(false);
    setVoiceOpen(false);
  }, [openId]);
  if (!p) return null;

  const colour = p.archived ? theme.thread : tint(theme, p.category);
  const clean = cleanText(text);
  const came = p.appearances === 0 ? t.appearedNone : p.appearances === 1 ? t.appearedOnce : fill(t.appeared, { n: p.appearances });
  const listName = (c: Point['category']) => (c === 'daily' ? t.daily : t.longTerm);
  const paceLabel: Record<Pace, string> = { every: t.paceEvery, often: t.paceOften, normal: t.paceNormal, rarely: t.paceRarely };
  // At most two Daily points in every reminder, so at least one place keeps rotating.
  const everyTaken = p.pace !== 'every' && props.points.filter((x) => !x.archived && x.category === 'daily' && x.pace === 'every').length >= MAX_EVERY;

  const now = new Date();
  const first = dayOne(props.points, props.settings, now, p.id);
  const fromTomorrow = first !== now;
  const left = daysFromToday(p.expiresAt, first);
  const days = p.category === 'long_term' ? FOREVER : left === null ? null : Math.max(0, left);

  const tile = (name: string, icon: IconName, on: boolean, label: string, hint: string, onPress: () => void, state: object) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={state}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: on ? theme.button : theme.surface }, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} color={on ? theme.onButton : theme.text} />
      <Text style={[styles.tileText, { color: on ? theme.onButton : theme.text }]}>{name}</Text>
    </Pressable>
  );

  return (
    <BottomSheet
      visible={!!props.point}
      title={came}
      mark={
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Star radius={homeRadius(starSize(p.appearances)) + 4} color={colour} />
        </View>
      }
      t={t}
      theme={theme}
      onClose={props.onClose}
    >
      <TextInput
        value={text}
        onChangeText={setText}
        maxLength={MAX_TEXT_LENGTH}
        multiline
        accessibilityLabel={t.edit}
        style={[styles.input, { color: theme.text, backgroundColor: theme.surface }]}
      />
      {clean && clean !== p.text && <Button label={t.save} icon="check" theme={theme} onPress={() => actions.edit(p.id, clean)} />}

      {!p.archived && (
        <>
          <DaysRow
            days={days}
            fromTomorrow={fromTomorrow}
            onPick={async (d) => setFull((await actions.setDays(p.id, d)) ? null : d === FOREVER ? 'long_term' : 'daily')}
            t={t}
            theme={theme}
          />
          <View style={styles.paceRow}>
            <Text style={[styles.label, { color: theme.text }]}>{t.pace}</Text>
            <View style={styles.paces} accessibilityRole="radiogroup" accessibilityLabel={t.pointPace}>
              {[...PACES[p.category]].reverse().map((pace) => (
                <Choice
                  key={pace}
                  label={paceLabel[pace]}
                  selected={paceFor(p) === pace}
                  theme={theme}
                  onPress={() => {
                    const blocked = pace === 'every' && everyTaken;
                    setEveryFull(blocked);
                    if (!blocked) actions.setPace(p.id, pace);
                  }}
                />
              ))}
            </View>
          </View>
          <Text accessibilityLiveRegion="polite" style={[styles.small, { color: theme.muted }]}>{everyFull && p.category === 'daily' ? t.paceEveryFull : p.category === 'daily' ? t.pointPaceHint : t.pointPaceHintLong}</Text>
          <View style={styles.tiles}>
            {tile(t.privateTag, 'lock', p.private, t.makePrivate, t.privateHint, () => actions.setPrivate(p.id, !p.private), { selected: p.private })}
            {tile(t.myVoice, 'voice', !!p.voice, t.ownVoice, p.voice ? t.ownVoiceHas : t.ownVoiceHint, () => setVoiceOpen((v) => !v), { expanded: voiceOpen })}
            {tile(t.putAway, 'box', false, t.putAway, t.putAwayHint, () => actions.putAway(p.id), {})}
          </View>
          {/* Taken off the page as soon as the panel starts to close, which also stops the microphone. */}
          {voiceOpen && props.point && (
            <VoiceRecorder key={p.id} point={p} t={t} theme={theme} onSaved={(name) => actions.setVoice(p.id, name)} onRemove={() => actions.setVoice(p.id, null)} />
          )}
        </>
      )}

      {p.archived && (
        <>
          <Button label={t.bringBack} theme={theme} onPress={async () => setFull((await actions.bringBack(p.id)) ? null : p.category)} />
          <Button
            label={t.deleteForGood}
            theme={theme}
            kind="quiet"
            onPress={() =>
              Alert.alert(t.deleteForGood, t.deleteConfirm, [
                { text: t.cancel, style: 'cancel' },
                { text: t.deleteForGood, style: 'destructive', onPress: () => actions.deleteForGood(p.id) },
              ])
            }
          />
        </>
      )}
      {full && <Text accessibilityLiveRegion="polite" style={[styles.words, { color: theme.text }]}>{fill(t.full, { name: listName(full) })}</Text>}
      {!p.archived && p.category === 'long_term' && (
        <Text style={[styles.small, { color: theme.muted }]}>{fill(t.keptForGood, { date: new Date(p.createdAt).toLocaleDateString(t.locale, { day: 'numeric', month: 'long' }) })}</Text>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 76, maxHeight: 140, borderRadius: 16, padding: 14, fontSize: 18, textAlignVertical: 'top' },
  label: { fontSize: 16, fontWeight: '600' },
  words: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 14, lineHeight: 20 },
  paceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  paces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, minHeight: 68, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 8 },
  tileText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
