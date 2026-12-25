const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
for (const f of ['defaults', 'actions', 'progress', 'notes-store', 'tasks', 'moods', 'hats', 'wear', 'backup']) require(`../extension/src/${f}.js`);
const T = globalThis.Thunder, MIN = 60000, make = (due = 100 * MIN, now = 0) => T.newTask({ id: 'a', noteId: 'n', text: 'Bake', due, who: 'pip' }, now);

test('a little one grows in step with the time, calls 5 minutes before, gets old, and dies', () => {
  const t = make();
  for (const [m, s] of [[0, 'egg'], [14, 'egg'], [16, 'crack'], [30, 'baby'], [50, 'child'], [80, 'grown'], [94.9, 'grown'], [95, 'call'], [99.9, 'call'], [100, 'old'], [109.9, 'old'], [110, 'grave'], [9999, 'grave']]) assert.equal(T.taskStage(t, m * MIN), s, `${m} min`);
  assert.equal(T.taskStage({ ...t, doneAt: 5 }, 999 * MIN), 'done');
  assert.equal(T.warnAt(make(4 * MIN)), 2 * MIN, 'very short ones are called half-way');
});
test('more time: never younger while alive, a new egg after a grave, and it calls again', () => {
  const t = { ...make(), warnedAt: 1, toldAt: 2 }, later = T.moveTask(t, 500 * MIN, 60 * MIN);
  assert.equal(T.taskStage(later, 60 * MIN), 'child'); assert.equal(later.warnedAt, undefined); assert.equal(later.toldAt, undefined); assert.equal(T.taskStage(later, 495 * MIN), 'call');
  assert.equal(T.taskStage(T.moveTask(t, 300 * MIN, 105 * MIN), 105 * MIN), 'grown');
  const egg = T.moveTask(t, 300 * MIN, 200 * MIN); assert.equal(T.taskStage(egg, 200 * MIN), 'egg'); assert.equal(egg.text, 'Bake');
});
test('news: each thing is said once, and what was missed is told apart', () => {
  const t = make(); assert.deepEqual(T.taskNews([t], 0), { soon: [], due: [], lost: [], next: 95 * MIN });
  let n = T.taskNews([t], 96 * MIN); assert.equal(n.soon.length, 1); assert.equal(n.next, 100 * MIN);
  n = T.taskNews([{ ...t, warnedAt: 1 }], 96 * MIN); assert.equal(n.soon.length, 0);
  n = T.taskNews([t], 101 * MIN); assert.deepEqual([n.soon.length, n.due.length, n.lost.length, n.next], [0, 1, 0, null]);
  assert.equal(T.taskNews([t], 500 * MIN).lost.length, 1); assert.equal(T.taskNews([{ ...t, toldAt: 1 }], 500 * MIN).lost.length, 0); assert.equal(T.taskNews([{ ...t, doneAt: 1 }], 500 * MIN).lost.length, 0);
});
test('a page never hears the words', () => assert.deepEqual(Object.keys(T.littleOf(make())).sort(), ['age', 'due', 'from', 'id', 'who']));
test('times in words', () => {
  assert.equal(T.dueText(make(5 * MIN), 0), '5 minutes left'); assert.equal(T.dueText(make(60 * MIN), 0), '1 hour left'); assert.equal(T.dueText(make(72 * 60 * MIN), 0), '3 days left'); assert.equal(T.dueText(make(1 * MIN), 3 * MIN), '2 minutes late');
  const d = new Date(T.taskTime('tomorrow', new Date(2026, 11, 31, 23, 0).getTime())); assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2027, 0, 1, 9]);
});
test('every buddy has a picture for every stage', () => {
  const dir = `${__dirname}/../extension/characters`;
  for (const id of JSON.parse(fs.readFileSync(`${dir}/index.json`))) { const png = fs.readFileSync(`${dir}/${id}/little.png`); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [T.LITTLE.width * T.LITTLE.frames.length, T.LITTLE.height], id); }
  const drawn = fs.readFileSync(`${__dirname}/../tools/draw_characters.py`, 'utf8').match(/^LITTLE = \((.*)\)/m)[1].replace(/[' ]/g, '').split(','); assert.deepEqual(drawn, T.LITTLE.frames);
});
test('notepad colours can all be read, and odd settings fall back', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [k, [, paper, , ink, soft, tab]] of Object.entries(T.PAD_COLORS)) { assert.ok(ratio(ink, paper) >= 7, k); assert.ok(ratio(soft, paper) >= 4.5, `${k} soft`); assert.ok(ratio(k === 'night' ? '#ffffff' : '#221f3d', tab) >= 4.5, `${k} tab`); }
  assert.deepEqual(T.cleanPad({ color: 'constructor', paper: 1, font: 'x', size: 900 }), { color: 'lemon', paper: 'lined', font: 'round', size: 32 }); assert.deepEqual(T.cleanPad(T.DEFAULTS.pad), T.DEFAULTS.pad);
});
test('backup keeps tasks and colours, quiets what ran out, and drops nonsense', () => {
  const now = 1e12, t = { ...make(now + 50 * MIN, now - MIN), id: 'a' }, old = { ...make(now - 50 * MIN, now - 99 * MIN), id: 'b' };
  const { data } = T.readBackup(T.packBackup({ 'note:n': { id: 'n', title: 'x', body: '', checklist: [], createdAt: 1, updatedAt: 1, color: 'mint' }, 'task:a': t, 'task:b': old, 'task:c': { due: 'soon' }, 'task:d': { ...t, who: '../evil' }, settings: { pad: { color: 'nope', size: 20 } } }), now);
  assert.deepEqual(data['task:a'], t); assert.ok(data['task:b'].toldAt); assert.equal(data['task:c'], undefined); assert.equal(data['task:d'].who, 'thunder'); assert.equal(data['note:n'].color, 'mint'); assert.deepEqual(data.settings.pad, { color: 'lemon', paper: 'lined', font: 'round', size: 20 });
  assert.equal(T.mergeBackup({ 'task:a': { ...t, doneAt: 5 } }, data)['task:a'], undefined);
});
