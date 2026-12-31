// About: what the app is, who made it, the privacy line and policy, feedback, and the licences the fonts and libraries ask us to show.
import { Linking, Platform, StyleSheet, View } from 'react-native';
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
import { KeptLines } from './Lines';
import { RowPage, useRows } from './RowPage';
import { InfoRow, RowGroup, SettingsRow } from './SettingsRow';
import { Star } from './Star';

export function AboutScreen(props: { t: Strings; theme: Theme; language: Language; handful: number; onBack: () => void }) {
  const { t, theme } = props;
  const { row, group, scroll } = useRows<'kept' | 'disclaimer' | 'fonts' | 'libraries'>(theme);
  const muted = { color: theme.muted };
  const sendFeedback = () => {
    const url = feedbackMailto(FEEDBACK_EMAIL, { version: APP_VERSION, platform: Platform.OS, osVersion: String(Platform.Version), language: props.language, handful: props.handful });
    // No email app on the phone: nothing to open, and nothing is lost.
    Linking.openURL(url).catch(() => undefined);
  };
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  return (
    <RowPage title={t.aboutTitle} t={t} theme={theme} onBack={props.onBack} scroll={scroll}>
      {/* The band of sky from Home. */}
      <View style={[styles.band, { backgroundColor: theme.band }]}>
        <View style={styles.stars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Star radius={5} color={theme.bandStar} fillOpacity={0.45} />
          <Star radius={11} color={theme.bandStar} />
          <Star radius={7} color={theme.bandStar} fillOpacity={0.7} />
        </View>
        <Text accessibilityRole="header" style={[styles.name, { color: theme.skyHead }]}>{t.appName}</Text>
        {t.appName !== BRAND && <Text style={[styles.onBand, { color: theme.skyText }]}>{BRAND}</Text>}
        <Text style={[styles.onBand, { color: theme.skyHead }]}>{t.aboutTagline}</Text>
        <Text style={[styles.version, { color: theme.skyText }]}>{fill(t.versionLabel, { v: APP_VERSION })}</Text>
      </View>

      <RowGroup {...group(0)}>
        <SettingsRow {...row('kept', 0)} icon="phone" name={t.hKept} value={t.hKeptNow}>
          <KeptLines t={t} theme={theme} />
        </SettingsRow>
        <SettingsRow {...row('disclaimer', 0)} icon="about" name={t.disclaimer}>
          <Text style={[styles.body, muted]}>{t.aboutDisclaimer}</Text>
        </SettingsRow>
        {isWebLink(PRIVACY_POLICY) ? (
          <SettingsRow icon="lock" name={t.privacyPolicy} leaves theme={theme} onPress={() => open(PRIVACY_POLICY)} />
        ) : (
          <InfoRow icon="lock" name={t.privacyPolicy} value={PRIVACY_POLICY} theme={theme} />
        )}
      </RowGroup>

      <RowGroup {...group(1)}>
        <SettingsRow icon="mail" name={t.sendFeedback} note={t.feedbackHint} leaves theme={theme} onPress={sendFeedback} />
        {SURVEY_URL !== '' && <SettingsRow icon="list" name={t.takeSurvey} leaves theme={theme} onPress={() => open(SURVEY_URL)} />}
      </RowGroup>

      <RowGroup {...group(2)}>
        <InfoRow icon="person" name={t.madeBy} value={MADE_BY} theme={theme} />
        <InfoRow icon="language" name={t.translationReview} value={TRANSLATION_REVIEW} theme={theme} />
        <SettingsRow {...row('fonts', 2)} icon="letters" name={t.licencesTitle}>
          <Text style={[styles.body, muted]}>{t.licencesIntro}</Text>
          {FONT_CREDITS.map((c) => <Text key={c} selectable style={[styles.small, muted]}>{c}</Text>)}
          <Text selectable style={[styles.small, muted]}>{OFL_TEXT}</Text>
        </SettingsRow>
        <SettingsRow {...row('libraries', 2)} icon="cards" name={t.libraryLicences}>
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
        </SettingsRow>
      </RowGroup>
    </RowPage>
  );
}

const styles = StyleSheet.create({
  band: { borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, gap: 2, alignItems: 'center' },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 4 },
  name: { fontSize: 24, lineHeight: 34, fontWeight: '700', textAlign: 'center' },
  onBand: { fontSize: 16, lineHeight: 23, textAlign: 'center' },
  version: { fontSize: 14, lineHeight: 20 },
  head: { fontSize: 17, fontWeight: '700', lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 19 },
});
