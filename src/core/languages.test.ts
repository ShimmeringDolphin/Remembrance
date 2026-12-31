import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hasMoreLanguages, languagesShown } from './languages.ts';

test('English and Hindi are offered first, the rest behind More languages', () => {
  assert.deepEqual(languagesShown('en', false), ['en', 'hi']);
  assert.deepEqual(languagesShown('hi', false), ['en', 'hi']);
  assert.equal(hasMoreLanguages('en', false), true);
  assert.deepEqual(languagesShown('en', true), ['en', 'hi', 'gu']);
  assert.equal(hasMoreLanguages('en', true), false);
});

test('the language in use is always shown, also when it is not one of the first', () => {
  assert.deepEqual(languagesShown('gu', false), ['en', 'hi', 'gu']);
  assert.equal(hasMoreLanguages('gu', false), false);
});
