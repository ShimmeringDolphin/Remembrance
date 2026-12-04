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
  const { ANDROID_GROUPS, APACHE_TEXT, MIT_TEXT } = await import('../androidLicences.ts');
  assert.deepEqual(ANDROID_GROUPS.map((g) => g.licence.split(' ')[0]), ['Apache', 'MIT', 'BSD', 'Google']);
  assert.ok(ANDROID_GROUPS.every((g) => g.items.length > 0 && g.items.every((i) => i.trim() !== '')));
  assert.ok(APACHE_TEXT.startsWith('                                 Apache License') && APACHE_TEXT.includes('Version 2.0, January 2004') && APACHE_TEXT.length > 10000);
  assert.ok(MIT_TEXT.includes('Permission is hereby granted, free of charge') && MIT_TEXT.includes('THE SOFTWARE IS PROVIDED "AS IS"'));
});

test('the About page has no placeholder left, and the privacy link is a web link', async () => {
  const c = await import('../config.ts');
  assert.deepEqual(pendingAbout({ privacyPolicy: c.PRIVACY_POLICY, madeBy: c.MADE_BY, translationReview: c.TRANSLATION_REVIEW }), []);
  assert.ok(isWebLink(c.PRIVACY_POLICY) && isWebLink(c.SURVEY_URL));
});
