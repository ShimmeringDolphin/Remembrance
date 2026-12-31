// Help looks things up instead of explaining them: each row says what is true now, and opens to a few short lines with the fix in place.
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { checkReminders } from '../core/helpCheck';
import type { Point, Settings } from '../core/types';
import { fill, type Strings } from '../i18n/strings';
import { isSamsung, openAppSettings, openBatterySettings, openSpeechSettings, openVoiceDownload } from '../notify/phoneSettings';
import type { Theme } from '../theme/calmStudy';
import { clock } from './clock';
import { Icon, type IconName } from './icons';
import { KeptLines, Line } from './Lines';
import { Button } from './parts';
import { RowPage, useRows } from './RowPage';
import { RowGroup, RowSwitch, SettingsRow } from './SettingsRow';
import { Star } from './Star';

/** The one place that explains the symbols in words. */
function Symbols(props: { t: Strings; theme: Theme }) {
  const { t, theme } = props;
  const icon = (name: IconName) => <Icon name={name} size={24} color={theme.text} />;
  // The stars of the day line, on the band's own colour, as on Home.
  const star = (kind: 'bright' | 'faint' | 'hollow') => (
    <View style={[styles.onBand, { backgroundColor: theme.band }]}>
      <Star radius={kind === 'hollow' ? 5.5 : 8} color={theme.bandStar} outline={kind === 'hollow'} fillOpacity={kind === 'faint' ? 0.3 : 1} />
    </View>
  );
  const mark = (text: string) => <Text style={[styles.mark, { color: theme.text }]}>{text}</Text>;
  const rows: [ReactNode, string][] = [
    [icon('awake'), t.symAwake],
    [icon('asleep'), t.symAsleep],
    [star('bright'), t.symBright],
    [star('faint'), t.symFaint],
    [star('hollow'), t.symHollow],
    [<Star radius={11} color={theme.longTerm} />, t.symGrow],
    [mark(fill(t.dayShort, { n: 3 })), t.symDays],
    [icon('forever'), t.symLong],
    [mark('×2'), t.symOften],
    [mark('½×'), t.symRarely],
    [icon('every'), t.symEvery],
    [icon('lock'), t.symPrivate],
  ];
  return (
    <>
      {rows.map(([symbol, words]) => (
        <Line key={words} mark={symbol} words={words} theme={theme} />
      ))}
    </>
  );
}

type RowId = 'symbols' | 'none' | 'late' | 'lock' | 'morning' | 'battery' | 'kept' | 'voice';

export function HelpScreen(props: {
  t: Strings;
  theme: Theme;
  settings: Settings;
  points: Point[];
  /** The phone lets the app show notifications. */
  allowed: boolean;
  onChange: (s: Settings) => void;
  onTurnOn: () => void;
  onAwake: () => void;
  onHome: () => void;
  onBack: () => void;
}) {
  const { t, theme, settings: s } = props;
  const android = Platform.OS === 'android';
  const check = checkReminders(props.allowed, s, props.points, new Date());
  // When something stops the reminders, its row is already open: that is most likely why the user came.
  const { row, group, scroll } = useRows<RowId>(theme, check.stopped ? 'none' : null);

  const button = (label: string, run: () => unknown) => <Button label={label} theme={theme} kind="plain" onPress={() => void run()} />;
  const says = (icon: IconName, words: string) => <Line icon={icon} words={words} theme={theme} />;
  /** One thing a reminder needs: ticked, or a cross in darker words with the fix under it. */
  const needs = (ok: boolean, yes: string, no: string, fix: ReactNode) => (
    <>
      <Line icon={ok ? 'check' : 'close'} words={ok ? yes : no} strong={!ok} theme={theme} />
      {!ok && fix}
    </>
  );
  const step = (n: number, words: string) => <Line step={n} words={words} theme={theme} />;
  const { stopped } = check;

  return (
    <RowPage title={t.helpTitle} t={t} theme={theme} onBack={props.onBack} scroll={scroll}>
      <RowGroup {...group(0)}>
        <SettingsRow {...row('symbols', 0)} icon="sky" name={t.symbolsTitle}>
          <Symbols t={t} theme={theme} />
        </SettingsRow>
      </RowGroup>

      <RowGroup {...group(1)}>
        <SettingsRow
          {...row('none', 1)}
          icon={stopped ? 'bellOff' : 'bell'}
          name={t.hNone}
          value={stopped === 'off' ? t.statusOff : stopped === 'asleep' ? t.asleep : stopped === 'empty' ? t.hNoPoints : check.next ? fill(t.statusNextOnly, { time: clock(check.next) }) : undefined}
        >
          {needs(props.allowed, t.hAllowed, t.statusOff, button(t.turnOn, props.onTurnOn))}
          {needs(!s.asleep, t.hAwake, t.asleepNote, button(t.startButton, props.onAwake))}
          {needs(check.live > 0, fill(t.hPoints, { n: check.live }), t.hNoPoints, button(t.addA11y, props.onHome))}
          {check.next && says('clock', fill(t.statusNextOnly, { time: clock(check.next) }))}
        </SettingsRow>
        <SettingsRow {...row('late', 1)} icon="clock" name={t.hLate}>
          {android ? (
            <>
              {says('battery', t.hLateWhy)}
              {step(1, t.hLateBattery)}
              {button(t.openBattery, openBatterySettings)}
              {/* Only what this phone needs. */}
              {step(2, isSamsung ? t.lateTipSamsung : t.hLateAuto)}
            </>
          ) : (
            <>
              {step(1, t.hBundle)}
              {button(t.openNotifications, openAppSettings)}
              {step(2, t.hFocus)}
            </>
          )}
        </SettingsRow>
        <SettingsRow {...row('lock', 1)} icon="lock" name={t.hLock}>
          <View style={styles.switchRow}>
            <View style={styles.words}>
              <Text style={[styles.name, { color: theme.text }]}>{t.privateMode}</Text>
              <Text style={[styles.hint, { color: theme.muted }]}>{t.privateModeHint}</Text>
            </View>
            <RowSwitch theme={theme} on={s.privateMode} label={t.privateMode} hint={t.privateModeHint} set={(privateMode) => props.onChange({ ...s, privateMode })} />
          </View>
          {says('lock', t.hLockPoint)}
          {says('phone', t.hLockPhone)}
          {button(t.openNotifications, openAppSettings)}
        </SettingsRow>
        {/* It comes only with set hours, as its switch in Settings. */}
        {s.mode === 'hours' && (
          <SettingsRow {...row('morning', 1)} icon="sunrise" name={t.hMorning} toggle={{ on: s.morningPrompt, label: t.morningPromptLabel, hint: t.morningPromptHint, set: (morningPrompt) => props.onChange({ ...s, morningPrompt }) }}>
            {says('asleep', t.hMorningWhen)}
            {says('awake', t.hMorningTap)}
            {says('bellOff', t.hMorningMiss)}
          </SettingsRow>
        )}
      </RowGroup>

      <RowGroup {...group(2)}>
        <SettingsRow {...row('battery', 2)} icon="battery" name={t.hBattery} value={t.hBatteryNow}>
          {says('bell', t.hBatteryHow)}
        </SettingsRow>
        <SettingsRow {...row('kept', 2)} icon="phone" name={t.hKept} value={t.hKeptNow}>
          <KeptLines t={t} theme={theme} />
        </SettingsRow>
        <SettingsRow {...row('voice', 2)} icon="speak" name={t.hVoice} value={t.hVoiceNow}>
          {step(1, t.hVoiceOpen)}
          {android && button(t.openSpeech, openSpeechSettings)}
          {step(2, t.hVoiceEngine)}
          {step(3, t.hVoiceData)}
          {android && button(t.downloadVoices, openVoiceDownload)}
        </SettingsRow>
      </RowGroup>
    </RowPage>
  );
}

const styles = StyleSheet.create({
  onBand: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  mark: { fontSize: 16, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  words: { flex: 1 },
  name: { fontSize: 16, lineHeight: 23 },
  hint: { fontSize: 15, lineHeight: 21 },
});
