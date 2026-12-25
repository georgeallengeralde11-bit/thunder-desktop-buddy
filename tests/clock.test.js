const test = require('node:test');
const assert = require('node:assert');
require('../extension/src/clock.js');
const { hourKey, timeText } = globalThis.Thunder;
test('the hour key changes on the hour only', () => {
  assert.equal(hourKey(new Date(2026, 0, 5, 9, 0)), hourKey(new Date(2026, 0, 5, 9, 59)));
  assert.notEqual(hourKey(new Date(2026, 0, 5, 9, 59)), hourKey(new Date(2026, 0, 5, 10, 0)));
  assert.notEqual(hourKey(new Date(2026, 0, 5, 9)), hourKey(new Date(2026, 0, 6, 9)));
});
test('time text in 12 and 24 hour form', () => {
  assert.equal(timeText(new Date(2026, 0, 5, 0, 0), true), '12:00 AM');
  assert.equal(timeText(new Date(2026, 0, 5, 12, 5), true), '12:05 PM');
  assert.equal(timeText(new Date(2026, 0, 5, 15, 0), true), '3:00 PM');
  assert.equal(timeText(new Date(2026, 0, 5, 9, 7), false), '09:07');
});
test('parts of the day', () => {
  const part = (h) => globalThis.Thunder.partOfDay(new Date(2026, 0, 5, h));
  assert.deepEqual([5, 6, 10, 11, 21, 22, 0].map(part), ['night', 'morning', 'morning', 'day', 'day', 'night', 'night']);
});
