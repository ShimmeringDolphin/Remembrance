import assert from 'node:assert/strict';
import test from 'node:test';

import { dark, light, type Theme } from '../theme/calmStudy.ts';
import { contrast } from './contrast.ts';

// Every pair that carries text must reach 4.5:1 (the usual minimum for body text).
const textPairs = (t: Theme): [string, string, string][] => [
  ['text on background', t.text, t.background],
  ['text on surface', t.text, t.surface],
  ['muted on background', t.muted, t.background],
  ['muted on surface', t.muted, t.surface],
  ['muted on chip', t.muted, t.chip],
  ['text on chip', t.text, t.chip],
  ['text on raised', t.text, t.raised],
  ['dailyInk on background', t.dailyInk, t.background],
  ['dailyInk on surface', t.dailyInk, t.surface],
  ['dailyInk on dailySoft', t.dailyInk, t.dailySoft],
  ['longInk on background', t.longInk, t.background],
  ['longInk on surface', t.longInk, t.surface],
  ['longInk on longTermSoft', t.longInk, t.longTermSoft],
  ['onButton on button', t.onButton, t.button],
  ['onDaily on daily', t.onDaily, t.daily],
  ['onLong on longTerm', t.onLong, t.longTerm],
  ['cardText on dailySoft', t.cardText, t.dailySoft],
  ['cardText on longTermSoft', t.cardText, t.longTermSoft],
  ['skyText on sky', t.skyText, t.sky],
  ['skyText on skyCard', t.skyText, t.skyCard],
  ['star on sky', t.star, t.sky],
  ['skyHead on sky', t.skyHead, t.sky],
  ['skyHead on band', t.skyHead, t.band],
  ['skyText on band', t.skyText, t.band],
  ['skyHead on bandNight', t.skyHead, t.bandNight],
  ['skyText on bandNight', t.skyText, t.bandNight],
  ['onStar on star', t.onStar, t.star],
  ['tipButton on tip', t.tipButton, t.tip],
  ['tipText on tip', t.tipText, t.tip],
  ['onTipButton on tipButton', t.onTipButton, t.tipButton],
];

for (const [name, theme] of [['light', light], ['dark', dark]] as const) {
  test(`${name} theme: every text pair reaches 4.5:1`, () => {
    const failed = textPairs(theme)
      .map(([label, fg, bg]) => ({ label, ratio: contrast(fg, bg) }))
      .filter((p) => p.ratio < 4.5)
      .map((p) => `${p.label} ${p.ratio.toFixed(2)}`);
    assert.deepEqual(failed, []);
  });
}

test('contrast of black on white is 21', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21);
});

// A tip card must stand out from the page and from ordinary cards (3:1, the minimum for shapes that matter), so its arrow shows too.
for (const [name, theme] of [['light', light], ['dark', dark]] as const) {
  test(`${name} theme: a tip card stands apart from the page and from other cards`, () => {
    assert.ok(contrast(theme.tip, theme.background) >= 3, `tip on background ${contrast(theme.tip, theme.background).toFixed(2)}`);
    assert.ok(contrast(theme.tip, theme.surface) >= 3, `tip on surface ${contrast(theme.tip, theme.surface).toFixed(2)}`);
    assert.ok(contrast(theme.tipButton, theme.tip) >= 3, `tip button on tip ${contrast(theme.tipButton, theme.tip).toFixed(2)}`);
  });
}

// The stars on the band: the outline that every star has must be easy to see (3:1), because a faint star's fill alone is not.
for (const [name, theme] of [['light', light], ['dark', dark]] as const) {
  test(`${name} theme: a star's outline stands out from the band`, () => {
    assert.ok(contrast(theme.bandStar, theme.band) >= 3, contrast(theme.bandStar, theme.band).toFixed(2));
    assert.ok(contrast(theme.bandStar, theme.bandNight) >= 3);
    assert.ok(contrast(theme.onButtonStar, theme.button) >= 3);
  });
}
