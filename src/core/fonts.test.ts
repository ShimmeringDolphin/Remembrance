import assert from 'node:assert/strict';
import test from 'node:test';

import { familyFor, roleOfWeight } from '../theme/fonts.ts';

test('the style weight picks the font role', () => {
  assert.equal(roleOfWeight('700'), 'heading');
  assert.equal(roleOfWeight('bold'), 'heading');
  assert.equal(roleOfWeight('800'), 'heading');
  assert.equal(roleOfWeight('600'), 'semibold');
  assert.equal(roleOfWeight('500'), 'body');
  assert.equal(roleOfWeight('normal'), 'body');
  assert.equal(roleOfWeight(undefined), 'body');
  assert.equal(roleOfWeight(700), 'heading');
});

test('Hindi and English share families; Gujarati has its own', () => {
  assert.equal(familyFor('en', '700'), 'Baloo2_700Bold');
  assert.equal(familyFor('hi', undefined), 'Hind_400Regular');
  assert.equal(familyFor('gu', '700'), 'BalooBhai2_700Bold');
  assert.equal(familyFor('gu', '600'), 'HindVadodara_600SemiBold');
});

import { extraSetsNeeded, fontRuns } from '../theme/fonts.ts';

test('a Hindi line in a Gujarati app is drawn in the Latin/Devanagari set, the English words in the Gujarati set', () => {
  const runs = fontRuns('Drink पानी daily', 'gu');
  assert.deepEqual(runs.map((r) => r.set), ['gu', 'lat', 'gu']);
  assert.equal(runs.map((r) => r.text).join(''), 'Drink पानी daily');
});

test('a Gujarati line in an English app uses the Gujarati set', () => {
  assert.deepEqual(fontRuns('પાણી પીઓ', 'en').map((r) => r.set), ['gu']);
  assert.deepEqual(fontRuns('12 …', 'hi'), [{ text: '12 …', set: 'lat' }]);
});

test('only the missing set is asked for', () => {
  assert.deepEqual(extraSetsNeeded(['hello', 'पानी'], 'en'), []);
  assert.deepEqual(extraSetsNeeded(['hello', 'પાણી'], 'hi'), ['gu']);
  assert.deepEqual(extraSetsNeeded(['hello', 'पानी'], 'gu'), ['lat']);
  assert.deepEqual(extraSetsNeeded(['પાણી'], 'gu'), []);
});

import { lineHeightFor } from '../theme/fonts.ts';

/**
 * How far below the baseline the last line of a text has room, in phone pixels: the sums React Native does on Android
 * (CustomLineHeightSpan), with the descent and ascent of Hind Vadodara.
 */
function roomBelow(size: number, lineHeight: number, density: number): number {
  const descent = Math.round(0.373 * size * density);
  const ascent = Math.round(1.125 * size * density);
  return descent + Math.floor((Math.ceil(lineHeight * density) - ascent - descent) / 2);
}

test('the curl under a Gujarati letter (છુ, હુ, ફુ) has room on the last line, at every size the app uses', () => {
  for (const [size, height] of [[13, 18], [14, 20], [15, 21], [16, 22], [16, 23], [17, 23], [17, 24], [18, 26]]) {
    for (const density of [2, 2.625, 3, 3.5]) {
      // Measured in the font files: the deepest reaches 0.336 of the size below the baseline in regular, 0.361 in semibold.
      const room = roomBelow(size, lineHeightFor('gu', undefined, size, height)!, density);
      assert.ok(room >= 0.336 * size * density - 0.5, `regular ${size}/${height} at ${density}: ${room}`);
      const bold = roomBelow(size, lineHeightFor('gu', '600', size, height)!, density);
      assert.ok(bold >= 0.361 * size * density - 0.5, `semibold ${size}/${height} at ${density}: ${bold}`);
    }
  }
});

test('only Gujarati body text gets a taller line', () => {
  assert.equal(lineHeightFor('lat', undefined, 17, 23), 23);
  assert.equal(lineHeightFor('gu', undefined, 17, 23), 26);
  assert.equal(lineHeightFor('gu', undefined, 20, 34), 34);
  assert.equal(lineHeightFor('gu', '700', 22, 30), 30);
  assert.equal(lineHeightFor('gu', undefined, 17, undefined), undefined);
});
