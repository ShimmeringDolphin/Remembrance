// About: what the app is, who made it, the privacy line and policy, feedback, and the licences the fonts and libraries ask us to show.
import { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

import { isWebLink } from '../core/about';
import { feedbackMailto } from '../core/feedback';
import type { Language } from '../core/types';
import { BRAND, FEEDBACK_EMAIL, MADE_BY, PRIVACY_POLICY, SURVEY_URL, TRANSLATION_REVIEW } from '../config';
import { fill, type Strings } from '../i18n/strings';
import { FONT_CREDITS, OFL_TEXT } from '../licences';
import { ANDROID_GROUPS, APACHE_TEXT, BOLTS_TEXT, MIT_TEXT, PROTOBUF_TEXT } from '../androidLicences';
import { LIBRARY_LICENCES } from '../licenceList';
import type { Theme } from '../theme/calmStudy';
import { APP_VERSION } from '../appInfo';
import { OverflowMenu } from './OverflowMenu';
import { Button, Card, Header } from './parts';

export function AboutScreen(props: { t: Strings; theme: Theme; language: Language; handful: number; onBack: () => void; onGo: (screen: 'home' | 'settings' | 'help') => void }) {
  const { t, theme } = props;
  const [fonts, setFonts] = useState(false);
  const [libraries, setLibraries] = useState(false);
  const muted = { color: theme.muted };
  const sendFeedback = () => {
    const url = feedbackMailto(FEEDBACK_EMAIL, { version: APP_VERSION, platform: Platform.OS, osVersion: String(Platform.Version), language: props.language, handful: props.handful });
    // No email app on the phone: nothing to open, and nothing is lost.
    Linking.openURL(url).catch(() => undefined);
  };
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.pinned}>
        <Header title={t.aboutTitle} backLabel={t.back} onBack={props.onBack} color={theme.text} titleColor={theme.text}
          right={<OverflowMenu label={t.menu} theme={theme} items={[{ label: t.home, run: () => props.onGo('home') }, { label: t.settings, run: () => props.onGo('settings') }, { label: t.help, run: () => props.onGo('help') }]} />}
        />
      </View>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Card theme={theme}>
          <Text style={[styles.name, { color: theme.text }]}>{t.appName}</Text>
          {t.appName !== BRAND && <Text style={[styles.body, muted]}>{BRAND}</Text>}
          <Text style={[styles.body, muted]}>{fill(t.versionLabel, { v: APP_VERSION })}</Text>
          <Text style={[styles.body, { color: theme.text }]}>{t.aboutTagline}</Text>
          <Text style={[styles.body, muted]}>{t.storedNote} {t.noTracking}</Text>
          <Text style={[styles.body, muted]}>{t.aboutDisclaimer}</Text>
        </Card>

        <Card theme={theme}>
          <Text style={[styles.body, muted]}>{t.madeBy}: {MADE_BY}</Text>
          <Text style={[styles.body, muted]}>{t.translationReview}: {TRANSLATION_REVIEW}</Text>
          {isWebLink(PRIVACY_POLICY) ? (
            <Button label={t.privacyPolicy} theme={theme} kind="plain" onPress={() => open(PRIVACY_POLICY)} />
          ) : (
            <Text style={[styles.body, muted]}>{t.privacyPolicy}: {PRIVACY_POLICY}</Text>
          )}
        </Card>

        <Card theme={theme}>
          <Text accessibilityRole="header" style={[styles.head, { color: theme.text }]}>{t.sectionFeedback}</Text>
          <Button label={t.sendFeedback} theme={theme} kind="plain" onPress={sendFeedback} />
          <Text style={[styles.hint, muted]}>{t.feedbackHint}</Text>
          {SURVEY_URL !== '' && <Button label={t.takeSurvey} theme={theme} kind="plain" onPress={() => open(SURVEY_URL)} />}
        </Card>

        <Button label={fonts ? t.seeLess : t.licencesTitle} theme={theme} kind="plain" onPress={() => setFonts((v) => !v)} />
        {fonts && (
          <Card theme={theme}>
            <Text accessibilityRole="header" style={[styles.head, { color: theme.text }]}>{t.licencesTitle}</Text>
            <Text style={[styles.body, muted]}>{t.licencesIntro}</Text>
            {FONT_CREDITS.map((c) => <Text key={c} selectable style={[styles.small, muted]}>{c}</Text>)}
            <Text selectable style={[styles.small, muted]}>{OFL_TEXT}</Text>
          </Card>
        )}

        <Button label={libraries ? t.seeLess : t.libraryLicences} theme={theme} kind="plain" onPress={() => setLibraries((v) => !v)} />
        {libraries && (
          <Card theme={theme}>
            <Text accessibilityRole="header" style={[styles.head, { color: theme.text }]}>{t.libraryLicences}</Text>
            <Text style={[styles.body, muted]}>{t.libraryLicencesIntro}</Text>
            {LIBRARY_LICENCES.map((l) => (
              <Text key={l.name} selectable style={[styles.small, muted]}>
                {l.name} {l.version} · {l.licence}
                {l.copyright ? `\n${l.copyright}` : ''}
              </Text>
            ))}
            <Text accessibilityRole="header" style={[styles.head, { color: theme.text }]}>{t.androidComponents}</Text>
            <Text style={[styles.body, muted]}>{t.androidComponentsIntro}</Text>
            {ANDROID_GROUPS.map((g) => (
              <Text key={g.licence} selectable style={[styles.small, muted]}>
                {g.licence}
                {g.items.map((i) => `\n· ${i}`).join('')}
              </Text>
            ))}
            <Text selectable style={[styles.small, muted]}>{MIT_TEXT}</Text>
            <Text selectable style={[styles.small, muted]}>{APACHE_TEXT}</Text>
            <Text selectable style={[styles.small, muted]}>{BOLTS_TEXT}</Text>
            <Text selectable style={[styles.small, muted]}>{PROTOBUF_TEXT}</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pinned: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  wrap: { paddingHorizontal: 16, paddingTop: 8, gap: 14, paddingBottom: 48 },
  name: { fontSize: 22, fontWeight: '700' },
  head: { fontSize: 17, fontWeight: '700', lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  hint: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 13, lineHeight: 19 },
});
