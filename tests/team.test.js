const test = require('node:test'), assert = require('node:assert/strict');
for (const f of ['defaults', 'actions', 'progress', 'notes-store', 'tasks', 'team', 'moods', 'hats', 'wear', 'backup']) require(`../extension/src/${f}.js`);
const T = globalThis.Thunder, DAY = 86400000, at = (d, h = 12, m = 0) => new Date(2027, 0, d, h, m).getTime();      // 4 January 2027 is a Monday
const person = (more = {}) => T.cleanPerson({ name: 'Maria Santos', every: 7, who: 'mochi', ...more }, { id: 'p', since: at(4), updatedAt: at(4), meets: [], ...more });

test('a one-on-one is due on the morning of the day, counted from the last one or from the day they joined', () => {
  assert.equal(T.checkInAt(person()), at(11, 9)); assert.equal(T.checkInAt(person({ meets: [{ id: 'a', at: at(6, 16) }, { id: 'b', at: at(5) }] })), at(13, 9)); assert.equal(T.checkInAt(person({ every: 0 })), null);
  assert.equal(T.checkInDue(person(), at(11, 8, 59)), false); assert.equal(T.checkInDue(person(), at(11, 9)), true); assert.equal(T.checkInDue(person({ every: 0 }), at(31)), false);
});
test('nudges keep to working hours, come once, and again after three days', () => {
  assert.equal(T.workTime(at(8, 18)), at(11, 9)); assert.equal(T.workTime(at(9, 12)), at(11, 9)); assert.equal(T.workTime(at(5, 7)), at(5, 9)); assert.equal(T.workTime(at(5, 12, 30)), at(5, 12, 30));
  const p = person(); assert.deepEqual(T.teamNews([p], at(5)), { due: [], next: at(11, 9) }); assert.deepEqual(T.teamNews([p], at(11, 9)).due, [p]);
  assert.deepEqual(T.teamNews([p], at(11, 20)), { due: [], next: at(12, 9) }, 'at night it waits for the morning');
  const told = { ...p, nudgedAt: at(11, 9) }; assert.deepEqual(T.teamNews([told], at(11, 10)), { due: [], next: at(14, 9) }); assert.equal(T.teamNews([told], at(14, 9)).due.length, 1);
  assert.deepEqual(T.teamNews([], at(5)), { due: [], next: null }); assert.deepEqual(T.teamNews([person({ every: 0 })], at(5)), { due: [], next: null });
  for (let h = 0; h < 24 * 21; h++) { const now = at(4) + h * 3600000, { due, next } = T.teamNews([p, told], now); assert.ok(next > now || due.length, `the alarm is never in the past, hour ${h}`); if (next) assert.ok(next > now); }
});
test('days in words follow the calendar, not 24 hours', () => {
  assert.equal(T.metText(person(), at(9)), 'No one-on-one yet'); const p = person({ meets: [{ id: 'a', at: at(5, 23) }] });
  assert.equal(T.metText(p, at(5, 23, 30)), 'Last one-on-one today'); assert.equal(T.metText(p, at(6, 0, 10)), 'Last one-on-one yesterday'); assert.equal(T.metText(p, at(9)), 'Last one-on-one 4 days ago');
});
test('names on eggs are short, and longer when two people share one', () => {
  const [a, b, c, d] = ['Maria Santos', 'Ben', 'maria Cruz', 'Maria Silva'].map((name, i) => ({ id: String(i), name }));
  assert.equal(T.shortName(a, [a, b]), 'Maria'); assert.equal(T.shortName(a, [a, b, c]), 'Maria S'); assert.equal(T.shortName(a, [a, c, d]), 'Maria Santos'); assert.equal(T.shortName(b, [a, b]), 'Ben');
});
test('a follow-up names the person, the task and the time, in more than one way, late or not', () => {
  const t = { text: 'Send the report.', due: at(5, 15) }, late = [0, 1, 2].map((i) => T.followUp(t, person(), at(6), i));
  for (const m of late) { assert.match(m, /^Hi Maria, /); assert.match(m, /“Send the report”/); assert.match(m, /was due yesterday at/); } assert.equal(new Set(late).size, 3); assert.equal(T.followUp(t, person(), at(6), 3), late[0]);
  assert.match(T.followUp(t, person(), at(4)), /is due tomorrow at/); assert.match(T.followUp(t, person(), at(5, 9)), /is due today at/); assert.match(T.followUp(t, person(), at(20)), /was due on /);
});
test('a page learns that an egg has a name, never which', () => {
  const t = T.newTask({ id: 'a', noteId: 'n', text: 'Secret', due: 9, who: 'pip', person: 'p' }, 0); assert.equal(t.person, 'p');
  assert.deepEqual(T.littleOf(t), { id: 'a', who: 'pip', from: 0, age: 0, due: 9, named: true }); assert.equal(T.moveTask({ ...t, followedAt: 5 }, 20, 6).followedAt, undefined); assert.equal(T.moveTask(t, 20, 6).person, 'p');
});
test('people are cleaned, and changing one thing leaves the rest', () => {
  const p = person({ notes: 'Likes tea', meets: [{ id: 'a', at: 5 }] }), q = T.cleanPerson({ role: ' Design ', every: 'often', who: '../x' }, p);
  assert.deepEqual([q.role, q.every, q.who, q.notes, q.meets, q.id], ['Design', 14, 'thunder', 'Likes tea', p.meets, 'p']);
});
test('backup keeps the team, drops nonsense, and the newer version of a person wins', () => {
  const now = at(20), p = person({ role: 'Design', strengths: 'Calm', notes: 'Tea', meets: [{ id: 'a', at: at(5), text: 'Goals' }] }), t = { id: 't', noteId: 'n', text: 'x', who: 'pip', born: at(19), from: at(19), age: 0, due: at(25), person: 'p' };
  const { data, count } = T.readBackup(T.packBackup({ 'person:p': p, 'person:q': { name: '  ' }, 'person:r': { ...p, meets: 'no', evil: 1 }, 'task:t': t }), now);
  assert.deepEqual(data['person:p'], p); assert.equal(count.people, 2); assert.equal(data['person:q'], undefined); assert.deepEqual(data['person:r'].meets, []); assert.equal(data['person:r'].evil, undefined); assert.deepEqual(data['task:t'], t);
  assert.equal(T.mergeBackup({ 'person:p': { ...p, updatedAt: p.updatedAt + 1 } }, data)['person:p'], undefined); assert.ok(T.mergeBackup({ 'person:p': { ...p, updatedAt: 1 } }, data)['person:p']);
});
