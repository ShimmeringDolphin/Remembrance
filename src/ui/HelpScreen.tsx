// Plain answers to the questions people actually ask, with a button where one helps.
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { fill, type Strings } from '../i18n/strings';
import { openAppSettings, openBatterySettings, openSpeechSettings, openVoiceDownload } from '../notify/phoneSettings';
import type { Theme } from '../theme/calmStudy';
import { OverflowMenu } from './OverflowMenu';
import { Icon, type IconName } from './icons';
import { Button, Card, Header } from './parts';
import { Star } from './Star';

// An answer shows two lines. When it is longer, "... Read more" ends the second line and opens the rest;
// "See less" closes it. Hidden copies of the text are measured: the full text to see if it
// needs more than two lines, then the cut text is trimmed until its last line fits "... Read more".
function Answer(props: { text: string; theme: Theme; t: Strings }) {
  const { text, theme, t } = props;
  const [open, setOpen] = useState(false);
  const [base, setBase] = useState<string | null>(null); // first two lines of a long answer
  const [keep, setKeep] = useState(0);
  const [fits, setFits] = useState(false);

  const body = [styles.a, { color: theme.muted }];
  const link = [styles.moreText, { color: theme.text, textDecorationLine: 'underline' as const }];
  const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;
  const cut = base === null ? '' : base.slice(0, keep).trimEnd();

  return (
    <View>
      <Text
        {...hidden}
        style={[styles.a, styles.measure]}
        onTextLayout={(e) => {
          const lines = e.nativeEvent.lines;
          setFits(false);
          if (lines.length > 2) {
            const two = lines[0].text + lines[1].text;
            setBase(two);
            setKeep(two.length);
          } else {
            setBase(null);
          }
        }}
      >
        {text}
      </Text>
      {base !== null && !fits && (
        <Text
          {...hidden}
          style={[styles.a, styles.measure]}
          onTextLayout={(e) => {
            if (e.nativeEvent.lines.length <= 2 || keep <= 0) setFits(true);
            else setKeep(Math.max(0, keep - 2));
          }}
        >
          {cut}… <Text style={link}>{t.readMore}</Text>
        </Text>
      )}
      {base === null || open ? (
        <Text textBreakStrategy="simple" style={body}>{text}</Text>
      ) : (
        <Text textBreakStrategy="simple" style={body} numberOfLines={2} ellipsizeMode="clip" accessibilityLabel={text}>
          {fits ? cut : ''}
          {fits ? '… ' : ''}
          {fits && (
            <Text accessibilityRole="button" accessibilityLabel={t.readMore} style={link} onPress={() => setOpen(true)}>
              {t.readMore}
            </Text>
          )}
          {!fits && text}
        </Text>
      )}
      {base !== null && open && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.seeLess} accessibilityState={{ expanded: true }} hitSlop={8} onPress={() => setOpen(false)} style={styles.more}>
          <Text style={link}>{t.seeLess}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** The one place that explains the symbols in words. Closed until tapped, so the answers below stay in reach. */
function Symbols(props: { t: Strings; theme: Theme }) {
  const { t, theme } = props;
  const [open, setOpen] = useState(false);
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
    <Card theme={theme}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={t.symbolsTitle} onPress={() => setOpen((v) => !v)} style={styles.symbolsHead}>
        <Text style={[styles.q, styles.grow, { color: theme.text }]}>{t.symbolsTitle}</Text>
        <View style={open && styles.turned}>{icon('open')}</View>
      </Pressable>
      {open && rows.map(([symbol, words]) => (
        <View key={words} style={styles.symbolRow}>
          <View style={styles.symbol} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{symbol}</View>
          <Text style={[styles.a, styles.grow, { color: theme.muted }]}>{words}</Text>
        </View>
      ))}
    </Card>
  );
}

export function HelpScreen(props: { t: Strings; theme: Theme; onBack: () => void; onGo: (to: 'home' | 'settings' | 'about') => void; onTipsAgain: () => void }) {
  const { t, theme } = props;
  const android = Platform.OS === 'android';
  const items: { q: string; a: string; actions?: { label: string; run: () => void }[] }[] = [
    ...(android ? [{ q: t.q1, a: t.a1, actions: [{ label: t.openBattery, run: () => void openBatterySettings() }] }] : []),
    { q: t.q2, a: t.a2, actions: [{ label: t.openNotifications, run: () => void openAppSettings() }] },
    { q: t.q3, a: t.a3 },
    ...(android ? [] : [{ q: t.q4, a: t.a4, actions: [{ label: t.openNotifications, run: () => void openAppSettings() }] }]),
    { q: t.q5, a: t.a5 },
    { q: t.q6, a: t.a6 },
    { q: t.q7, a: t.a7 },
    {
      q: t.qSpeech,
      a: t.aSpeech,
      ...(android ? { actions: [{ label: t.openSpeech, run: () => void openSpeechSettings() }, { label: t.downloadVoices, run: () => void openVoiceDownload() }] } : {}),
    },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* The title and navigation stay at the top while the page scrolls. */}
      <View style={styles.pinned}>
        <Header
          title={t.helpTitle}
          backLabel={t.back}
          onBack={props.onBack}
          color={theme.text}
          titleColor={theme.text}
          right={<OverflowMenu label={t.menu} theme={theme} items={[{ label: t.home, run: () => props.onGo('home') }, { label: t.settings, run: () => props.onGo('settings') }, { label: t.aboutTitle, run: () => props.onGo('about') }]} />}
        />
      </View>
      <ScrollView contentContainerStyle={styles.wrap}>
      <Symbols t={t} theme={theme} />
      {items.map((item) => (
        <Card key={item.q} theme={theme}>
          <Text accessibilityRole="header" textBreakStrategy="simple" style={[styles.q, { color: theme.text }]}>{item.q}</Text>
          <Answer text={item.a} theme={theme} t={t} />
          {item.actions?.map((a) => <Button key={a.label} label={a.label} theme={theme} kind="plain" onPress={a.run} />)}
        </Card>
      ))}
      <Button label={t.tipsAgain} theme={theme} kind="plain" onPress={props.onTipsAgain} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pinned: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  wrap: { paddingHorizontal: 16, paddingTop: 8, gap: 14, paddingBottom: 48 },
  q: { fontSize: 17, fontWeight: '700', lineHeight: 24 },
  a: { fontSize: 16, lineHeight: 24 },
  grow: { flex: 1 },
  symbolsHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  turned: { transform: [{ rotate: '180deg' }] },
  symbolRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  symbol: { minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  onBand: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  mark: { fontSize: 16, fontWeight: '600' },
  measure: { position: 'absolute', left: 0, right: 0, opacity: 0 },
  more: { alignSelf: 'flex-start', paddingVertical: 6, minHeight: 32, justifyContent: 'center' },
  moreText: { fontSize: 15, fontWeight: '700' },
});
