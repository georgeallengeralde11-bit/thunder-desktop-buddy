const test = require('node:test'), assert = require('node:assert/strict');
for (const f of ['defaults', 'actions', 'calc', 'text', 'qr', 'pomodoro', 'progress', 'notes-store', 'games', 'backpack-store', 'moods', 'duplicates', 'lines', 'chat', 'hats', 'wear', 'backup']) require(`../extension/src/${f}.js`);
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
const NOON = new Date(2026, 5, 1, 12).getTime(), DAY = 86400000, never = () => 0.99;
const earn = (p, what, times = 1, now = NOON) => { const all = []; for (let i = 0; i < times; i++) { const r = T.award(p, what, never, now); p = r.progress; all.push(...r.news); } return [p, all]; };
test('progress: rewards once, levels rise, unlocks follow', () => {
  const [p, all] = earn(undefined, 'save', 6);
  assert.equal(all.filter((n) => n.startsWith('Packed lunch')).length, 1); assert.deepEqual(T.unlocked(p), ['hat:party']); assert.equal(p.xp, 18); assert.equal(T.level(T.levelStart(5)), 5); assert.equal(T.level(T.levelStart(5) - 1), 4);
  assert.deepEqual([T.isOpen(p, 'hat', 'party'), T.isOpen(p, 'hat', 'crown'), T.isOpen(p, 'hat', 'beanie'), T.isOpen(undefined, 'hover', 'glow')], [true, false, true, true]);
});
test('rewards: every one can be earned, none twice, and nothing needs winning except one badge', () => {
  const ways = [...T.ACHIEVEMENTS.map((a) => a.gift).filter(Boolean), ...Object.values(T.LEVEL_GIFTS), ...T.MYSTERY, 'character:nova'];
  assert.deepEqual([...ways].sort(), Object.keys(T.GIFTS).sort()); assert.equal(new Set(T.ACHIEVEMENTS.map((a) => a.id)).size, T.ACHIEVEMENTS.length); assert.ok(T.ACHIEVEMENTS.length >= 30);
  for (const g of ways) assert.ok(T.howTo(g)); assert.ok(T.ACHIEVEMENTS.filter((a) => a.need[0] !== 'win' && !a.secret).length >= T.FRIEND_AT + 5);
});
test('progress saved by an older version keeps everything', () => {
  const old = { since: 5, xp: 400, counts: { pet: 30, focus: 10 }, done: ['friend', 'deep', 'focused'], finds: { 'Moon rock': 2 } }, { progress: p } = T.award(old, 'pet', never, NOON);
  assert.ok(['hat:bow', 'hat:crown', 'hat:headphones', 'scene:Beach', 'hover:hearts'].every((g) => T.unlocked(p).includes(g))); assert.equal(p.counts.pet, 31); assert.equal(p.since, 5); assert.equal(p.finds['Moon rock'], 2); assert.equal(old.counts.pet, 30);
});
test('daily tasks: three a day, stamps once, ten stamps a present, and a missed day costs nothing', () => {
  let p = T.today(undefined, () => 0, NOON); assert.deepEqual(p.day.tasks, ['pats', 'two', 'shot']);
  let news; [p, news] = earn(p, 'pet', 5); assert.equal(p.stamps, 1); assert.equal(news.filter((n) => n.startsWith('Task done')).length, 1); [p] = earn(p, { kind: 'game', game: 'rps', won: true }, 2); [p] = earn(p, 'screenshot'); assert.equal(p.stamps, 3); assert.equal(p.counts.fullday, 1); assert.ok(p.done.includes('fullday') && p.done.includes('todo'));
  p = T.today(p, () => 0, NOON + 9 * DAY); assert.equal(p.stamps, 3); assert.deepEqual(p.day.done, []); assert.equal(p.counts.pet, 5);
  for (let d = 10; p.presents < 1; d++) { p = T.today(p, () => 0, NOON + d * DAY); [p] = earn(p, 'pet', 3, NOON + d * DAY); assert.ok(d < 40); } assert.equal(p.stamps, 0); assert.ok(p.done.includes('card'));
  const got = T.openPresent(p, () => 0, NOON); assert.ok(T.MYSTERY.includes(got.gift)); assert.ok(T.unlocked(got.progress).includes(got.gift)); assert.equal(T.openPresent(got.progress, () => 0, NOON).gift, null);
  const full = T.openPresent({ ...p, gifts: [...T.MYSTERY] }, () => 0, NOON); assert.equal(full.points, 100); assert.equal(full.gift, null);
});
test('games count towards rewards, best scores are kept, nonsense is ignored, and Nova comes after 20', () => {
  let [p] = earn(undefined, { kind: 'game', game: 'catch', won: true, score: 60 }, 2); assert.equal(p.counts.treats, 120); assert.ok(p.done.includes('treats') && p.done.includes('player')); [p] = earn(p, { kind: 'game', game: 'catch', score: 4 }); assert.equal(p.best.catch, 60); assert.equal(p.counts.lost, 1);
  assert.deepEqual(earn(p, { kind: 'game', game: 'chess' })[0].counts, p.counts); assert.deepEqual(earn(p, 'toString')[0].counts, p.counts);
  const done = T.ACHIEVEMENTS.filter((a) => a.id !== 'model').slice(0, 19).map((a) => a.id); assert.ok(!T.unlocked({ done }).includes('character:nova')); const r = T.award({ done, counts: {}, xp: 0, finds: {} }, 'photo', never, NOON); assert.ok(r.gifts.includes('character:nova')); assert.match(r.news[0], /Somebody new/);
  assert.ok(T.award(undefined, 'pet', never, new Date(2026, 5, 1, 2).getTime()).progress.done.includes('owl'));
});
test('catch: treats score, socks hurt, misses are free, and it always ends', () => {
  const play = (follow, random) => { const g = T.createCatch({ width: 1000, height: 800, random }), seen = []; let x = 500; for (let t = 0; !g.over && t < 60000; t += 16) { const next = follow(g); if (next !== undefined) x = next; seen.push(...g.step(16, x)); } return [g, seen]; };
  let n = 0; const mixed = () => (n = (n + 0.381966) % 1), nearest = (want) => (g) => g.items.filter((i) => want(i) && i.y < 790).sort((a, b) => b.y - a.y)[0]?.x;
  const [good] = play(nearest((i) => i.kind !== 'sock'), mixed); assert.ok(good.over && good.won, `score ${good.score}`);
  const [bad, seen] = play(nearest((i) => i.kind === 'sock'), mixed); assert.equal(bad.hearts, 0); assert.equal(seen.filter((s) => s === 'ouch').length, 3); assert.equal(seen.at(-1), 'over');
  const [away] = play(() => -999, mixed); assert.equal(away.hearts, 3); assert.equal(away.score, 0); assert.ok(away.over && !away.won); assert.ok(away.items.length < 20);
});
test('copy me: grows by one, forgives once, ends after eight', () => {
  const g = T.createCopy({ random: () => 0.3 }); for (let r = 1; r <= 8; r++) { const list = [...g.grow()]; assert.equal(list.length, r); if (r === 3) { assert.equal(g.press((list[0] + 1) % 4), 'again'); } list.forEach((m, i) => assert.equal(g.press(m), i < r - 1 ? 'good' : r === 8 ? 'over' : 'round')); if (r === 1) g.list.length = 1; if (r === 2) break; }
  let n = 0; const h = T.createCopy({ random: () => (n = (n + 0.37) % 1) }); for (let r = 1; r <= 8; r++) for (const m of [...h.grow()]) h.press(m); assert.ok(h.over && h.won); assert.equal(h.rounds, 8);
  const w = T.createCopy({ random: () => 0 }); w.grow(); assert.equal(w.press(1), 'again'); assert.equal(w.press(1), 'over'); assert.ok(!w.won);
});
test('rock, paper, scissors and tic-tac-toe follow the rules, and can be won', () => {
  assert.deepEqual([T.beats('rock', 'scissors'), T.beats('scissors', 'rock'), T.beats('paper', 'rock'), T.beats('paper', 'paper')], [1, -1, 1, 0]);
  assert.equal(T.oxoEnd(['you', 'you', 'you', ...Array(6).fill(null)]).who, 'you'); assert.equal(T.oxoEnd(Array(9).fill(null)), null);
  const cells = ['you', 'you', null, null, 'pet', null, null, null, null]; assert.equal(T.oxoMove(cells, () => 0.9), 2, 'blocks'); assert.equal(T.oxoMove(['you', 'you', null, 'pet', 'pet', null, null, null, null], () => 0.9), 5, 'finishes');
  let seed = 1; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ends = {}; for (let k = 0; k < 400; k++) { const c = Array(9).fill(null); let who = k % 2 ? 'you' : 'pet', end; while (!(end = T.oxoEnd(c))) { const i = T.oxoMove(who === 'pet' ? c : c.map((x) => (x === 'you' ? 'pet' : x && 'you')), random); assert.equal(c[i], null); c[i] = who; who = who === 'you' ? 'pet' : 'you'; } ends[end.who] = (ends[end.who] ?? 0) + 1; }
  assert.ok(ends.you > 60 && ends.pet > 60, JSON.stringify(ends));
});
test('hide and seek: places on a bare page, never off the window, and only the right part shows', () => {
  for (const [boxes, view, s] of [[[], { width: 1200, height: 800 }, 1], [[], { width: 360, height: 500 }, 1.5], [[{ left: 200, right: 500, top: 300, bottom: 420 }, { left: 100, right: 1100, top: 600, bottom: 640 }], { width: 1200, height: 800 }, 1]]) {
    const spots = T.hidingSpots(boxes, view, s); assert.ok(spots.length >= 3, String(spots.length));
    for (const p of spots) { const { x, y, keep, box } = T.hiddenAt(p, 20 * s, s); assert.ok(box.left >= 0 && box.top >= 0 && box.left + box.width <= view.width && box.top + box.height <= view.height); if (keep.bottom !== undefined) assert.equal(box.top + box.height, keep.bottom); if (keep.right !== undefined) assert.equal(box.left + box.width, keep.right); assert.ok(Number.isFinite(x + y)); }
  }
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

test('backup: keeps what is known, refuses other files, drops anything odd', () => {
  const now = 1e12, all = { state: { pin: 1 }, focus: { endsAt: 5 }, settings: T.mergeSettings({ characterId: 'pip', look: { hat: 'crown', tints: { hat: 'red' } }, gestures: { click: 'game-oxo' } }), progress: T.today({ xp: 700, done: ['cheese'], counts: { pet: 4 }, gifts: ['clothes:knight'] }), 'note:a': { id: 'a', title: 'T', body: 'B', checklist: [{ text: 'x', done: true }], createdAt: 5, updatedAt: 6 }, 'item:b': { id: 'b', kind: 'link', url: 'https://a.b/', title: 'L', text: '', note: '', collection: '', savedAt: 7 }, 'reminder:r': { id: 'r', noteId: 'a', token: '3pm', text: 'call', dueAt: 9 } };
  const pack = T.packBackup(all, now); assert.ok(!pack.data.state && !pack.data.focus);
  const { data, count } = T.readBackup(JSON.stringify(pack), now); assert.deepEqual(data.settings, all.settings); assert.deepEqual(data['note:a'], all['note:a']); assert.deepEqual(data['item:b'], all['item:b']); assert.equal(data['reminder:r'].seenAt, now, 'an old reminder stays quiet'); assert.equal(data.progress.xp, 700); assert.deepEqual(count, { notes: 1, items: 1, shots: 0, people: 0 });
  for (const bad of ['', '{}', '[]', '{"app":"thunder-desktop-buddy","format":9,"data":{}}']) assert.throws(() => T.readBackup(bad), Error);
  const evil = T.readBackup({ app: 'thunder-desktop-buddy', format: 1, data: { state: {}, 'item:x': { kind: 'link', url: 'javascript:alert(1)' }, 'item:y': { kind: 'shot', thumb: 'https://spy.example/p.gif', name: '../../x' }, 'note:../q': { title: 'q' }, 'note:n': { title: 5, checklist: 'no', deletedAt: 0 }, settings: { characterId: '../../etc', gestures: { click: 'boom' }, volume: 99, look: { hat: 'toString', scale: 40 }, extra: 1, timer: { focus: -1 } }, progress: { xp: 'lots', done: ['nope'], gifts: ['x:y'] }, sessions: [{ id: 's', name: 'n', tabs: [{ url: 'javascript:1' }, { url: 'https://ok.example/' }] }] }, shots: { y: 'https://spy.example/', z: 'data:image/png;base64,AA' } }, now);
  assert.deepEqual(Object.keys(evil.data).sort(), ['collections', 'item:y', 'note:n', 'progress', 'sessions', 'settings']); assert.equal(evil.data['item:y'].thumb, ''); assert.ok(!/[\\/]/.test(evil.data['item:y'].name)); assert.deepEqual(evil.data.settings, T.DEFAULTS); assert.equal(evil.data.progress.xp, 0); assert.equal(evil.data.sessions[0].tabs.length, 1); assert.deepEqual(evil.shots, {});
});
test('backup: laid over what is here, nothing is lost', () => {
  const out = T.mergeBackup({ progress: { xp: 900 }, 'note:a': { updatedAt: 9 }, collections: [{ id: 'c', name: 'Mine' }] }, { progress: { xp: 5 }, 'note:a': { updatedAt: 3 }, 'note:b': { updatedAt: 1 }, collections: [{ id: 'd', name: 'Old' }], sessions: [] });
  assert.ok(!('progress' in out) && !('note:a' in out) && out['note:b']); assert.deepEqual(out.collections.map((c) => c.id), ['d', 'c']);
});
