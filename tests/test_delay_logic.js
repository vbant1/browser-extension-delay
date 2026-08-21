const assert = require('assert');
const {
  MAX_DELAY_SECONDS, clampDelay, adjustDelay, toggleSetTimer,
  roomIdFromInput, normalizeConfig, configForRoom,
} = require('../src/delay_logic.js');

assert.strictEqual(MAX_DELAY_SECONDS, 179);
assert.strictEqual(clampDelay(-1), 0);
assert.strictEqual(clampDelay(2.3456), 2.346);
assert.strictEqual(clampDelay(999), MAX_DELAY_SECONDS);
assert.strictEqual(clampDelay('not-a-number'), 0);
assert.strictEqual(adjustDelay(1, 0.5), 1.5);
assert.strictEqual(adjustDelay(0.2, -1), 0);
assert.deepStrictEqual(toggleSetTimer(null, 1000), { startedAt: 1000, delay: null });
assert.deepStrictEqual(toggleSetTimer(1000, 3500), { startedAt: null, delay: 2.5 });
assert.strictEqual(roomIdFromInput('8178490'), '8178490');
assert.strictEqual(roomIdFromInput('https://live.bilibili.com/8178490?foo=1'), '8178490');
assert.strictEqual(roomIdFromInput('live.bilibili.com/8178490'), '8178490');
assert.strictEqual(roomIdFromInput('https://example.com/8178490'), null);

const cfg = normalizeConfig({
  selected: '123',
  rooms: [
    { id: '123', name: 'Room 123', delay: 2.5, enabled: true },
    { id: '456', name: 'Room 456', delay: 5, enabled: false },
  ],
});
assert.strictEqual(cfg.rooms.length, 2);
assert.deepStrictEqual(configForRoom(cfg, '456'), { id: '456', name: 'Room 456', delay: 5, enabled: false });
assert.strictEqual(configForRoom(cfg, 'missing'), null);
assert.deepStrictEqual(normalizeConfig({ rooms: [] }), { rooms: [], selected: null });
assert.deepStrictEqual(normalizeConfig(null), { rooms: [], selected: null });

console.log('delay logic tests passed');
