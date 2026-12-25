const test = require('node:test');
const assert = require('node:assert');
for (const f of ['gestures', 'moods', 'defaults', 'actions', 'brain', 'sounds', 'progress', 'games']) require(`../extension/src/${f}.js`);
const T = globalThis.Thunder;
function rig(off = []) {
  let now = 0, id = 0; const jobs = new Map(), seen = [];
  const g = T.createGestures({ emit: (n) => seen.push(n), enabled: (n) => !off.includes(n), later: (fn, ms) => { jobs.set(++id, [now + ms, fn]); return id; }, cancel: (i) => jobs.delete(i) });
  const pass = (ms) => { for (const end = now + ms; now < end; now += 10) for (const [i, [at, fn]] of [...jobs]) if (at <= now + 10) { jobs.delete(i); fn(); } };
  return { g, seen, pass, tap(keys, held = 60) { g.down(); pass(held); g.up(keys); } };
}
test('one, two and three clicks give exactly one gesture each', () => {
  for (const [n, name] of [[1, 'click'], [2, 'double'], [3, 'triple']]) {
    const r = rig(); for (let i = 0; i < n; i++) { r.tap(); r.pass(100); } r.pass(1000); assert.deepEqual(r.seen, [name]);
  }
});
test('two slow clicks are two single clicks', () => { const r = rig(); r.tap(); r.pass(400); r.tap(); r.pass(400); assert.deepEqual(r.seen, ['click', 'click']); });
test('a long press fires once at 500 ms and is not also a click', () => {
  const r = rig(); r.g.down(); r.pass(480); assert.deepEqual(r.seen, []); r.pass(60); assert.deepEqual(r.seen, ['long']); r.g.up({}); r.pass(1000); assert.deepEqual(r.seen, ['long']);
});
test('a drag cancels everything', () => { const r = rig(); r.g.down(); r.g.cancel(); r.pass(900); r.g.up({}); r.pass(900); assert.deepEqual(r.seen, []); });
test('shift and alt act at once', () => { const r = rig(); r.tap({ shift: true }); assert.deepEqual(r.seen, ['shift']); r.tap({ alt: true }); assert.deepEqual(r.seen, ['shift', 'alt']); });
test('turned-off gestures do nothing, and clicks stop waiting for them', () => {
  const r = rig(['double', 'triple']); r.tap(); assert.deepEqual(r.seen, ['click']);
  const s = rig(['double']); s.tap(); s.pass(50); s.tap(); s.pass(900); assert.deepEqual(s.seen, []);
  const l = rig(['long']); l.tap({}, 800); l.pass(400); assert.deepEqual(l.seen, ['click']);
});
test('settings: new defaults join old saved settings, and choices survive', () => {
  const s = T.mergeSettings({ quiet: true, gestures: { click: 'none' }, disabledSites: ['a.com'] });
  assert.equal(s.quiet, true); assert.equal(s.gestures.click, 'none'); assert.equal(s.gestures.double, 'screenshot'); assert.deepEqual(s.disabledSites, ['a.com']); assert.equal(s.look.scale, 1);
  T.mergeSettings().disabledSites.push('x'); assert.deepEqual(T.DEFAULTS.disabledSites, []);
});
test('every menu entry, gesture and requested command is a known action', () => {
  for (const id of [...Object.values(T.MENUS).flat(), ...Object.values(T.DEFAULTS.gestures)]) assert.ok(T.action(id), id);
  for (const [q, id] of Object.entries({ screenshot: 'screenshot', 'copy url': 'copy-url', 'save page': 'save-page', 'open notes': 'open-notes', 'open backpack': 'open-backpack', 'start timer': 'toggle-timer', 'scroll to top': 'scroll-top', 'scroll to bottom': 'scroll-bottom', 'page outline': 'page-outline', 'reading mode': 'reading-mode', 'show pet': 'show-pet', 'hide pet': 'hide-pet', 'pet settings': 'settings' })) assert.equal(T.findActions(q)[0]?.id, id, q);
  assert.equal(T.findActions('zzz').length, 0);
});
test('moods: cooldowns hold, calm settings stay calm, forced ones always show', () => {
  const m = T.createMoods({ random: () => 0 }), tune = T.tuning({ personality: 'balanced', frequency: 'normal' });
  assert.equal(m.feel('success', 0, tune).act, 'pet'); assert.equal(m.feel('success', 1000, tune), null); assert.ok(m.feel('success', 9000, tune));
  const off = T.tuning({ personality: 'playful', frequency: 'off' }); assert.equal(m.feel('curious', 0, off), null); assert.ok(m.feel('error', 0, off));
  assert.deepEqual([0, 1000, 2000, 3000, 4000].map((t) => m.touch(t)), [false, false, false, true, false]);
});
test('brain: performs on request, but ambient moods never interrupt work or sleep', () => {
  const b = T.createBrain({ now: 0, random: () => 0.5 }); b.send('perform', 0, { act: 'sniff', ms: 1000 }); assert.equal(b.tick(100).activity, 'sniff'); assert.equal(b.tick(1200).activity, 'idle');
  b.send('notepad-open', 1300); b.send('perform', 1300, { act: 'sniff', ms: 1000 }); assert.equal(b.tick(1400).activity, 'notepad'); b.send('perform', 1400, { act: 'pet', ms: 500, forced: true }); assert.equal(b.tick(1500).activity, 'pet');
});
test('brain: attends while the menu is open; tuning changes rest and sleep', () => {
  const b = T.createBrain({ now: 0, random: () => 0.5 }); b.send('attend', 0, { on: true }); assert.equal(b.tick(100).activity, 'sit'); b.send('attend', 200, { on: false }); assert.equal(b.tick(300).activity, 'idle');
  b.send('tune', 300, T.tuning({ personality: 'sleepy', frequency: 'off' })); for (let t = 400; t < 25000; t += 100) assert.equal(b.tick(t).activity, 'idle');
  let last; for (let t = 25000; t < 28000; t += 100) last = b.tick(t).activity; assert.equal(last, 'sleep');
});

test('tricks: every one is a real activity with an action and a menu place, and calm people get fewer', () => {
  for (const act of Object.keys(T.TRICKS)) { assert.ok(T.ACTIVITIES.includes(act), act); if (!['giggle', 'sneeze'].includes(act)) { assert.ok(T.action(act), act); assert.ok([...T.MENUS['tricks-menu'], ...T.EXTRA_TRICKS].includes(act), act); } }
  for (const id of T.EXTRA_TRICKS) assert.ok(T.GIFTS[`trick:${id}`], id); for (const id of Object.keys(T.GAMES)) assert.ok(T.MENUS['games-menu'].includes(`game-${id}`), id); for (const k of Object.keys(T.GIFTS)) if (k.startsWith('hover:')) assert.ok(T.HOVERS[k.slice(6)], k);
  for (const m of Object.values(T.MENUS)) { assert.equal(m.length % 3, 0); for (const id of m) assert.ok(T.action(id), id); }
  const w = (personality) => T.tuning({ personality, frequency: 'normal' }).weights; assert.equal(w('professional').ball, 0); assert.equal(w('balanced').ball, 1); assert.equal(w('playful').ball, 2); assert.equal(w('energetic').ball, 2); assert.equal(w('energetic').sing, 1);
});
test('brain: tricks happen by themselves, but never the jumpy ones when asked to stay put', () => {
  for (const on of [false, true]) {
    let n = 0, now = 0; const b = T.createBrain({ now: 0, random: () => (n = (n + 0.137) % 1) }), seen = new Set(); b.send('quiet', now, { on });
    for (; now < 7200000; now += 200) { b.send('input', now); seen.add(b.tick(now).activity); }
    for (const a of ['wave', 'giggle', 'peekaboo', 'sing', 'snack', 'sneeze']) assert.ok(seen.has(a), a); for (const a of ['ball', 'exercise', 'flip']) assert.equal(seen.has(a), !on, a);
  }
});
test('moods: varied tricks get their own length, and quiet settings silence the small answers', () => {
  let n = 0; const m = T.createMoods({ random: () => (n = (n + 0.4) % 1) }), tune = T.tuning({ personality: 'balanced', frequency: 'normal' }), acts = new Set();
  for (let i = 0; i < 12; i++) { const r = m.feel('playful', i * 30000, tune); assert.equal(r.ms, T.TRICKS[r.act]); acts.add(r.act); } assert.equal(acts.size, 3);
  const off = T.tuning({ personality: 'balanced', frequency: 'off' }); for (const k of ['hover', 'linger', 'copied', 'music', 'back']) assert.equal(T.createMoods({ random: () => 0 }).feel(k, 0, off), null, k); assert.ok(T.createMoods().feel('dizzy', 0, off));
});
test('sounds: every activity has one that can be played, and each voice is different', () => {
  const voices = new Set(); for (const [who, v] of Object.entries(T.VOICES)) voices.add(JSON.stringify(v)); assert.equal(voices.size, 9);
  for (const name of [...Object.values(T.ACT_SOUNDS), 'voice', 'pop', 'tick', 'shutter', 'lift', 'land', 'whoosh', 'happy', 'curious', 'proud', 'surprised', 'playful']) for (const who of Object.keys(T.VOICES)) { const s = T.soundOf(name, who); assert.ok(s?.length, name); for (const [wave, a, b, len, loud, start] of s) assert.ok(wave && a > 0 && b > 0 && a < 8000 && b < 8000 && len > 0 && len < 1 && loud > 0 && loud < 1.6 && start >= 0 && start < 5, `${name} ${who}`); }
  for (const [act, name] of Object.entries(T.ACT_SOUNDS)) if (T.TRICKS[act]) for (const s of T.soundOf(name, 'mochi')) assert.ok((s[5] + s[3]) * 1000 < T.TRICKS[act] + 300, `${act} sound ends in time`);
});
