const test = require('node:test'), assert = require('node:assert/strict');
for (const f of ['defaults', 'actions', 'calc', 'text', 'qr', 'pomodoro', 'progress', 'backpack-store', 'moods', 'duplicates', 'lines', 'chat']) require(`../extension/src/${f}.js`);
const T = globalThis.Thunder, MIN = 60000;
const area = () => { const d = {}; return { d, get: async (k) => structuredClone(k === null ? d : k in d ? { [k]: d[k] } : {}), set: async (o) => { Object.assign(d, structuredClone(o)); }, remove: async (k) => { for (const x of [].concat(k)) delete d[x]; } }; };

test('calculator: order, brackets, percent, tiny errors, plain refusals', () => {
  for (const [q, a] of [['2+3*4', 14], ['(2+3)×4', 20], ['10÷4', 2.5], ['-3−-5', 2], ['0.1+0.2', 0.3], ['200*15%', 30], ['1,250 + 1', 1251], ['.5*2', 1], ['7-2-1', 4]]) assert.equal(T.calculate(q), a, q);
  for (const q of ['', '2+', '(2', '1/0', 'alert(1)', '2 2 a', '3)']) assert.throws(() => T.calculate(q), Error, q);
});
test('text tools', () => {
  const c = T.countText("Don't stop.\nIt's 3.5 km"); assert.deepEqual([c.words, c.lines], [5, 2]); assert.equal(T.countText('').words, 0); assert.equal(T.countText('👍🏽a').characters, 3);
  const run = (k, s) => T.TEXT_TOOLS[k][1](s);
  assert.equal(run('title', "the CAT's hat"), "The Cat's Hat"); assert.equal(run('sentence', 'HELLO there. NEXT one'), 'Hello there. Next one'); assert.equal(run('tidy', '  a \t b  \n\n\n\n c '), 'a b\n\nc'); assert.equal(run('join', 'a\n b\n\nc'), 'a b c');
});
test('pomodoro: pause keeps the time left, long break every fourth', () => {
  const P = T.pomodoro, cfg = T.DEFAULTS.timer; let s = P.start(cfg, 0); assert.equal(P.left(s, 5 * MIN), 20 * MIN);
  s = P.pause(s, 5 * MIN); assert.equal(P.left(s, 500 * MIN), 20 * MIN); assert.ok(!P.reading(s)); s = P.resume(s, 100 * MIN); assert.equal(s.endsAt, 120 * MIN); assert.ok(P.reading(s));
  assert.deepEqual(P.next({ phase: 'focus', round: 1 }, cfg), { phase: 'short', round: 1 }); assert.deepEqual(P.next({ phase: 'focus', round: 4 }, cfg), { phase: 'long', round: 4 }); assert.deepEqual(P.next({ phase: 'long', round: 4 }, cfg), { phase: 'focus', round: 5 });
  assert.ok(P.reading({ minutes: 25, endsAt: 9 }), 'timers saved by older versions still count as focus');
});
test('progress: rewards once, levels rise, unlocks follow', () => {
  let p, all = []; for (let i = 0; i < 6; i++) { const r = T.award(p, 'save', () => 0.99); p = r.progress; all.push(...r.news); }
  assert.equal(all.filter((n) => n.startsWith('Packed lunch')).length, 1); assert.deepEqual(T.unlocked(p), ['party']); assert.equal(p.xp, 18); assert.equal(T.level(T.levelStart(5)), 5); assert.equal(T.level(T.levelStart(5) - 1), 4);
});
test('backpack: search, saving twice, collections keep their things, unsafe addresses refused', async () => {
  let now = 1; const a = area(), b = T.createBackpack(a, () => now++);
  const { item } = await b.add({ kind: 'page', title: 'Bread', url: 'https://a.test/x' }); await b.update(item.id, { note: 'try rye' }); await b.add({ kind: 'snippet', text: 'Flour and water', title: 'Bread', url: 'https://a.test/x' });
  const twice = await b.add({ kind: 'page', title: 'Bread!', url: 'https://a.test/x' }); assert.ok(twice.again); assert.equal(twice.item.note, 'try rye'); assert.equal((await b.list({ kind: 'page' })).length, 1);
  assert.equal((await b.list({ find: 'rye bread' })).length, 1); assert.equal((await b.list({ find: 'bread' })).length, 2);
  const g = await b.addCollection(' Baking '); assert.equal((await b.addCollection('baking')).id, g.id); await b.update(item.id, { collection: g.id }); assert.equal((await b.list({ collection: g.id })).length, 1); await b.removeCollection(g.id); assert.equal((await b.list({ kind: 'page' }))[0].collection, '');
  await assert.rejects(b.add({ kind: 'link', url: 'javascript:alert(1)' })); await assert.rejects(b.add({ kind: 'snippet', text: '  ' })); await assert.rejects(b.add({ kind: 'other', text: 'x' }));
});
test('every menu entry and default gesture is a real action', () => {
  for (const id of [...Object.values(T.MENUS).flat(), ...Object.values(T.DEFAULTS.gestures)]) assert.ok(T.action(id), id);
  for (const q of ['screenshot', 'copy url', 'save page', 'open notes', 'open backpack', 'start timer', 'scroll to top', 'scroll to bottom', 'page outline', 'reading mode', 'show pet', 'hide pet', 'pet settings'])
    assert.equal(T.findActions(q)[0].id, { 'copy url': 'copy-url', 'save page': 'save-page', 'open notes': 'open-notes', 'open backpack': 'open-backpack', 'start timer': 'toggle-timer', 'scroll to top': 'scroll-top', 'scroll to bottom': 'scroll-bottom', 'page outline': 'page-outline', 'reading mode': 'reading-mode', 'show pet': 'show-pet', 'hide pet': 'hide-pet', 'pet settings': 'settings' }[q] ?? q, q);
});
test('settings: saved values win, new ones appear, lists are not mixed', () => {
  const s = T.mergeSettings({ quiet: true, gestures: { click: 'none' }, disabledSites: ['a.b'] }); assert.equal(s.quiet, true); assert.equal(s.gestures.click, 'none'); assert.equal(s.gestures.double, 'screenshot'); assert.deepEqual(s.disabledSites, ['a.b']); assert.deepEqual(T.mergeSettings().disabledSites, []);
  T.mergeSettings().disabledSites.push('x'); assert.deepEqual(T.DEFAULTS.disabledSites, []);
});
test('duplicate tabs: keeps the pinned or active one', () => {
  const t = (id, url, o = {}) => ({ id, url, pinned: false, active: false, ...o }), dup = globalThis.Thunder.duplicateTabs;
  assert.deepEqual(dup([t(1, 'a'), t(2, 'a', { active: true }), t(3, 'b')]).map((x) => x.id), [1]);
  assert.deepEqual(dup([t(1, 'a', { pinned: true }), t(2, 'a', { pinned: true }), t(3, 'a', { active: true })]).map((x) => x.id), [3]);
  assert.deepEqual(dup([t(1, undefined), t(2, undefined)]), []);
});

test('lines: many, all different, short enough, every question can be answered', () => {
  const asks = T.QUESTIONS.map((q) => q.ask), all = [...T.CHEERS, ...asks].map((l) => l.toLowerCase());
  assert.equal(new Set(all).size, all.length); assert.ok(T.CHEERS.length >= 200, `${T.CHEERS.length} cheers`); assert.equal(asks.length, 120);
  for (const l of all) assert.ok(l.length <= 90, l);
  for (const q of T.QUESTIONS) { assert.ok(q.ask.includes('?')); assert.ok(q.answers.length >= 2 && q.answers.every(([a, b]) => a && b), q.ask); }
});
test('chat plan: one question and two cheers in every half hour, apart from each other', () => {
  const orders = new Set(); for (let i = 0; i < 500; i++) { const { until, list } = T.planChats(1000); orders.add(list.map((l) => l.kind).join()); assert.equal(until, 1000 + 30 * MIN); assert.deepEqual(list.map((l) => l.kind).sort(), ['cheer', 'cheer', 'question']); list.reduce((a, b) => { assert.ok(b.at - a.at >= 4 * MIN); return b; }); assert.ok(list[0].at > 1000 && list[2].at < until); } assert.equal(orders.size, 3);
});
test('lines never repeat until all are used, nor soon after', () => {
  for (const size of [T.CHEERS.length, 120]) { let deck; const said = []; for (let i = 0; i < size * 4; i++) { const d = T.dealLine(deck, size); deck = JSON.parse(JSON.stringify(d.deck)); said.push(d.line); }
    for (let r = 0; r < 4; r++) assert.equal(new Set(said.slice(r * size, (r + 1) * size)).size, size); said.forEach((l, i) => { const again = said.indexOf(l, i + 1); assert.ok(again < 0 || again - i > 30, `again after ${again - i}`); }); }
});
