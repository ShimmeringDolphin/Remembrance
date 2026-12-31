import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { mergeSettings } from './settings.ts';
import { hasLoudness, LOUDNESS, loudnessAt, SILENT_CHANNEL, soundFor, TUNES, unusedChannels } from './sounds.ts';

const root = new URL('../../', import.meta.url);

test('every tune and loudness has its own channel, and its file is bundled by app.json and exists', () => {
  const app = JSON.parse(readFileSync(new URL('app.json', root), 'utf8'));
  const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications');
  const bundled: string[] = plugin[1].sounds;
  const files = new Set<string>();
  const channels = new Set<string>();
  for (const tune of TUNES) {
    for (const loudness of hasLoudness(tune) ? LOUDNESS : LOUDNESS.slice(0, 1)) {
      const s = soundFor({ sound: true, tune, loudness });
      assert.ok(!channels.has(s.channel), s.channel);
      channels.add(s.channel);
      if (s.file === 'default') continue;
      assert.match(s.file!, /^[a-z][a-z0-9_]*\.wav$/); // Android resource names
      assert.ok(existsSync(new URL(`assets/sounds/${s.file}`, root)), s.file!);
      files.add(`./assets/sounds/${s.file}`);
    }
  }
  assert.deepEqual([...bundled].sort(), [...files].sort());
});

test('sound off is silent whatever the tune', () => {
  assert.deepEqual(soundFor({ sound: false, tune: 'bells', loudness: 5 }), { channel: SILENT_CHANNEL, file: null });
});

test('someone who already had the gentle sound on keeps it and its channel; everyone else starts with the chime', () => {
  const before = mergeSettings({ sound: true }, 'en');
  assert.deepEqual(soundFor(before), { channel: 'points-gentle', file: 'gentle.wav' });
  const fresh = mergeSettings({ sound: false }, 'en');
  assert.deepEqual([fresh.sound, fresh.tune, fresh.loudness], [false, 'chime', 4]);
  const bad = mergeSettings({ sound: true, tune: 'drums', loudness: 11 }, 'en');
  assert.deepEqual([bad.tune, bad.loudness], ['gentle', 4]);
  assert.equal(mergeSettings({ sound: true, tune: 'bowl', loudness: 'loud' }, 'en').tune, 'bowl');
});

test('only our own unused sound channels are removed', () => {
  assert.deepEqual(unusedChannels(['points', 'points-gentle', 'points-bowl-5', 'other'], 'points-bowl-5'), ['points-gentle']);
});

test('a loudness saved before the slider becomes the stop with the same sound', () => {
  const saved = (loudness: unknown) => mergeSettings({ sound: true, tune: 'bowl', loudness }, 'en').loudness;
  assert.deepEqual(['soft', 'medium', 'loud'].map(saved), [3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].map(saved), [1, 2, 3, 4, 5]);
  assert.deepEqual([0, 6, 2.5, '3', 'toString', null].map(saved), [4, 4, 4, 4, 4, 4]);
});

test('after the slider, the old named channels are cleared away', () => {
  assert.deepEqual(unusedChannels(['points', 'points-chime-medium', 'points-chime-4'], 'points-chime-4'), ['points-chime-medium']);
});

test('the slider finds the stop under the finger, also past its ends', () => {
  assert.deepEqual([-30, 0, 39, 40, 100, 199, 200, 500].map((x) => loudnessAt(x, 200)), [1, 1, 1, 2, 3, 5, 5, 5]);
  assert.equal(loudnessAt(10, 0), 1); // before the first layout
});

test('each loudness step is clearly louder than the one before', () => {
  for (const tune of TUNES.filter(hasLoudness)) {
    const levels = LOUDNESS.map((loudness) => {
      const b = readFileSync(new URL(`assets/sounds/${soundFor({ sound: true, tune, loudness }).file}`, root)).subarray(44);
      let sum = 0;
      for (let i = 0; i < b.length; i += 2) sum += b.readInt16LE(i) ** 2;
      return 10 * Math.log10(sum / (b.length / 2));
    });
    for (let i = 1; i < levels.length; i++) assert.ok(levels[i] - levels[i - 1] > 5, `${tune} ${i + 1}: ${levels}`);
  }
});
