const test = require('node:test');
const assert = require('node:assert');
require('../extension/src/reminders.js');
const { parseReminders, resolveTime, syncReminders } = globalThis.Thunder;
const at = (...a) => new Date(2026, 0, 5, ...a).getTime();
const one = (s) => parseReminders(s)[0];

test('finds a time and its text, anywhere in a line', () => {
  assert.deepEqual(one('@3pm call Sam'), { token: '3pm', text: 'call Sam' });
  assert.deepEqual(one('- please @ 3pm no') , undefined);
  assert.deepEqual(one('todo @3:30 PM call Sam'), { token: '3:30pm', text: 'call Sam' });
  assert.deepEqual(one('@tomorrow 9am bins'), { token: 'tomorrow 9am', text: 'bins' });
  assert.deepEqual(one('@in 20 minutes stretch'), { token: 'in 20m', text: 'stretch' });
  assert.deepEqual(one('@in 2 hours stretch'), { token: 'in 2h', text: 'stretch' });
  assert.equal(parseReminders('@3pm a\nnothing\n@15:00 b').length, 2);
});
test('ignores what is not a reminder', () => {
  for (const s of ['@3pm', '@3pm   ', 'bob@3pm.com hi', '@sam hello', '@25:00 x', '@13pm x', '@0am x', '@9:75 x', '@3 x', '@in 0m x', '@in 5 meetings', '@3pmish x']) assert.equal(one(s), undefined, s);
});
test('times: today if still ahead, otherwise tomorrow', () => {
  assert.equal(resolveTime('3pm', at(10, 0)), at(15, 0));
  assert.equal(resolveTime('3pm', at(15, 0)), at(39, 0));
  assert.equal(resolveTime('12am', at(10, 0)), at(24, 0));
  assert.equal(resolveTime('12pm', at(10, 0)), at(12, 0));
  assert.equal(resolveTime('09:05', at(10, 0)), at(33, 5));
  assert.equal(resolveTime('tomorrow 11pm', at(10, 0)), at(47, 0));
  assert.equal(resolveTime('in 20m', at(10, 0)), at(10, 20));
  assert.equal(resolveTime('in 2h', at(10, 0)), at(12, 0));
});
const note = (body, checklist = []) => ({ id: 'n', body, checklist });
function apply(old, n, now) { const { set, remove } = syncReminders(old, n, now); const m = new Map(old.map((r) => [r.id, r])); set.forEach((r) => m.set(r.id, r)); remove.forEach((id) => m.delete(id)); return [...m.values()]; }
test('editing the words keeps the time; changing the time makes a new one', () => {
  let r = apply([], note('@3pm call S'), at(10)); const { id } = r[0];
  r = apply(r, note('milk\n@3pm call Sam'), at(14)); assert.equal(r[0].id, id); assert.equal(r[0].text, 'call Sam'); assert.equal(r[0].dueAt, at(15));
  r = apply(r, note('@4pm call Sam'), at(14)); assert.equal(r.length, 1); assert.notEqual(r[0].id, id); assert.equal(r[0].dueAt, at(16));
});
test('a delivered reminder is not set again by later edits', () => {
  let r = apply([], note('@3pm call Sam'), at(10)); r[0].deliveredAt = at(15);
  r = apply(r, note('@3pm call Sam!\nmore'), at(16)); assert.equal(r.length, 1); assert.equal(r[0].deliveredAt, at(15));
});
test('removing the line or ticking the item removes the reminder; duplicates both count', () => {
  let r = apply([], note('@3pm a\n@3pm a', [{ text: '@4pm b', done: false }]), at(10)); assert.equal(r.length, 3);
  assert.equal(apply(r, note('', [{ text: '@4pm b', done: true }]), at(11)).length, 0);
});
