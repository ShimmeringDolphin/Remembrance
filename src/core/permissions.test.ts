import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const app = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8'));
const blocked: string[] = app.expo.android.blockedPermissions;

test('permissions the app needs are never on the blocked list', () => {
  for (const p of ['POST_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED', 'VIBRATE', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'WAKE_LOCK', 'FOREGROUND_SERVICE', 'SCHEDULE_EXACT_ALARM']) {
    assert.ok(!blocked.includes(`android.permission.${p}`), p);
  }
});

test('the blocked list has no repeats and only full permission names', () => {
  assert.equal(new Set(blocked).size, blocked.length);
  assert.ok(blocked.every((p) => /^[a-z][\w.]+\.[A-Z_]+$/.test(p)));
});

const eas = JSON.parse(readFileSync(new URL('../../eas.json', import.meta.url), 'utf8'));

test('release setup: final app ID, display name, and a production bundle without the testing flag', () => {
  assert.equal(app.expo.android.package, 'io.github.shimmeringdolphin.memorysky');
  assert.ok(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(app.expo.android.package));
  assert.equal(app.expo.name, 'Memory Sky');
  assert.equal(eas.build.production.android.buildType, 'app-bundle');
  assert.ok(!('EXPO_PUBLIC_TESTING' in (eas.build.production.env ?? {})));
});
