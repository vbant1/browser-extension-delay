const assert = require('assert');

// Mirror of background.js compareVersions — kept in sync manually.
function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

assert.strictEqual(compareVersions('0.1.0', '0.1.0'), 0);
assert.ok(compareVersions('0.2.0', '0.1.9') > 0);
assert.ok(compareVersions('0.1.0', '1.0.0') < 0);
assert.ok(compareVersions('1.0', '1.0.0') === 0);
assert.ok(compareVersions('0.10.0', '0.9.0') > 0);
assert.strictEqual(String('v0.2.1').replace(/^v/i, ''), '0.2.1');
assert.ok(/^\d+(\.\d+){0,3}$/.test('0.2.1'));
assert.ok(!/^\d+(\.\d+){0,3}$/.test('not-a-version'));

console.log('update version tests passed');
