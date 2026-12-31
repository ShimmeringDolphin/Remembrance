import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { isWebLink, pendingAbout } from './about.ts';
import { PENDING } from '../config.ts';
import { LIBRARY_LICENCES } from '../licenceList.ts';

test('pending About items are listed by name until they are filled in', () => {
  const info = { privacyPolicy: 'https://example.org/privacy', madeBy: PENDING, translationReview: PENDING };
  assert.deepEqual(pendingAbout(info), ['madeBy', 'translationReview']);
  assert.deepEqual(pendingAbout({ privacyPolicy: 'a', madeBy: 'b', translationReview: 'c' }), []);
});

test('only an https link becomes a button', () => {
  assert.equal(isWebLink('https://example.org/privacy'), true);
  assert.equal(isWebLink('http://example.org'), false);
  assert.equal(isWebLink(PENDING), false);
  assert.equal(isWebLink('javascript:alert(1)'), false);
});

test('the placeholder is the one marker the owner asked for, so one search finds it', () => {
  assert.equal(PENDING, 'XYABCD');
});

test('the library licence list covers every direct dependency, at the version in package.json order', () => {
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  const wanted = Object.keys(pkg.dependencies).filter((n) => !n.startsWith('@expo-google-fonts/')).sort();
  assert.deepEqual(LIBRARY_LICENCES.map((l) => l.name), wanted);
  assert.ok(LIBRARY_LICENCES.every((l) => l.licence !== '' && l.version !== ''));
});

test('the Android components list has its groups and the licence texts they need', async () => {
  const { ANDROID_GROUPS, APACHE_TEXT, BOLTS_TEXT, MIT_TEXT, PROTOBUF_TEXT } = await import('../androidLicences.ts');
  assert.deepEqual(ANDROID_GROUPS.map((g) => g.licence.split(' ')[0]), ['Apache', 'MIT', 'BSD', 'Google']);
  assert.ok(ANDROID_GROUPS.every((g) => g.items.length > 0 && g.items.every((i) => i.trim() !== '')));
  assert.ok(APACHE_TEXT.startsWith('                                 Apache License') && APACHE_TEXT.includes('Version 2.0, January 2004') && APACHE_TEXT.length > 10000);
  // The two BSD libraries named in the list carry their full licence text, with the copyright holder each project names.
  assert.ok(BOLTS_TEXT.includes('Copyright (c) 2013-present, Facebook, Inc.') && BOLTS_TEXT.includes('Redistributions in binary form must reproduce the above copyright notice'));
  assert.ok(PROTOBUF_TEXT.includes('Copyright 2008 Google Inc.') && PROTOBUF_TEXT.includes('Redistributions in binary form must reproduce the above'));
  assert.ok(MIT_TEXT.includes('Permission is hereby granted, free of charge') && MIT_TEXT.includes('THE SOFTWARE IS PROVIDED "AS IS"'));
});

test('the About page has no placeholder left, and the privacy link is a web link', async () => {
  const c = await import('../config.ts');
  assert.deepEqual(pendingAbout({ privacyPolicy: c.PRIVACY_POLICY, madeBy: c.MADE_BY, translationReview: c.TRANSLATION_REVIEW }), []);
  assert.ok(isWebLink(c.PRIVACY_POLICY) && isWebLink(c.SURVEY_URL));
});

test('the Hindi and Gujarati app names agree in the build files, the app text and the About page', async () => {
  const { readFileSync } = await import('node:fs');
  const { STRINGS } = await import('../i18n/strings.ts');
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../languages/${f}.json`, import.meta.url), 'utf8'));
  for (const lang of ['hi', 'gu'] as const) {
    const file = read(lang);
    const name = STRINGS[lang].appName;
    assert.ok(name.length > 0 && name.length <= 14, `${lang} name fits under an icon`);
    assert.equal(file.android.app_name, name, `${lang} icon name (Android) matches the app`);
    assert.equal(file.ios.CFBundleDisplayName, name, `${lang} icon name (iPhone) matches the app`);
    assert.notEqual(name, 'Memory Sky');
  }
  assert.equal(STRINGS.en.appName, 'Memory Sky');
  const app = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8')).expo;
  assert.deepEqual(app.locales, { hi: './languages/hi.json', gu: './languages/gu.json' });
  assert.equal(app.ios.infoPlist.CFBundleAllowMixedLocalizations, true);
});

test('Hindi and Gujarati text that points to phone settings names the app both ways', async () => {
  const { STRINGS } = await import('../i18n/strings.ts');
  for (const lang of ['hi', 'gu'] as const) {
    const s = STRINGS[lang];
    for (const key of ['hLateBattery', 'hBundle', 'hFocus', 'micDenied', 'lateTipBody', 'lateTipSamsung', 'batteryTipBody', 'aboutDisclaimer'] as const) {
      assert.ok(s[key].includes(`${s.appName} (Memory Sky)`), `${lang}.${key} shows both names`);
    }
  }
});
