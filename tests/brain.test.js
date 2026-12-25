const test = require('node:test');
const assert = require('node:assert');
require('../extension/src/brain.js');
const { createBrain } = globalThis.Thunder;

// Drives the brain in 100 ms steps, as the page would.
function rig(random = () => 0.5) {
  let now = 0;
  const brain = createBrain({ now, random });
  const r = {
    send: (type, data) => brain.send(type, now, data),
    now: () => brain.tick(now).activity,
    run(ms, each) {
      const seen = {};
      for (let t = 0; t < ms; t += 100) {
        now += 100;
        each?.();
        const { activity } = brain.tick(now);
        seen[activity] = (seen[activity] || 0) + 100;
      }
      return seen;
    },
  };
  return r;
}
const near = (actual, wanted) => assert.ok(Math.abs(actual - wanted) <= 200, `${actual} is not about ${wanted}`);

test('sleeps after 60 seconds without input, and not before', () => {
  const r = rig();
  assert.ok(!r.run(59000).sleep);
  const seen = r.run(5000);
  assert.ok(seen.yawn && seen.sleep);
});
test('input wakes him with a stretch', () => {
  const r = rig(); r.run(65000);
  r.send('input');
  assert.equal(r.now(), 'stretch');
  r.run(2000);
  assert.notEqual(r.now(), 'sleep');
});
test('steady input keeps him awake', () => {
  const r = rig();
  assert.ok(!r.run(200000, () => r.send('input')).sleep);
});
test('thinks while typing, then goes back to waiting beside the notepad', () => {
  const r = rig(); r.send('notepad-open');
  assert.equal(r.now(), 'notepad');
  r.send('typing'); assert.equal(r.now(), 'think');
  r.run(2500); assert.equal(r.now(), 'notepad');
});
test('has an idea after a long burst of typing', () => {
  const r = rig(); r.send('notepad-open');
  r.run(16000, () => r.send('typing'));
  assert.ok(r.run(4000).idea);
});
test('works on the computer for 10 seconds after the notepad is hidden', () => {
  const r = rig(); r.send('notepad-open'); r.run(500); r.send('notepad-hide');
  near(r.run(15000).compute, 10000);
});
test('hiding a notepad that is not open does nothing', () => {
  const r = rig(); r.send('notepad-hide'); assert.notEqual(r.now(), 'compute');
});
test('banner lasts 8 seconds and the computer still gets its full 10', () => {
  const r = rig(); r.send('notepad-open'); r.send('notepad-hide');
  const a = r.run(3000); r.send('banner', { text: '3:00 PM' });
  const b = r.run(20000);
  near(b.banner, 8000); near(a.compute + b.compute, 10000);
});
test('sleep resumes straight after a banner', () => {
  const r = rig(); r.run(65000); r.send('banner', { text: 'x' });
  const seen = r.run(9000);
  near(seen.banner, 8000); assert.equal(r.now(), 'sleep'); assert.ok(!seen.yawn);
});
test('banner shows over the notepad, which stays open', () => {
  const r = rig(); r.send('notepad-open'); r.send('typing'); r.send('banner', { text: 'x' });
  assert.equal(r.now(), 'banner'); r.run(9000); assert.equal(r.now(), 'notepad');
});
test('a banner waits until dragging and falling are over', () => {
  const r = rig(); r.send('drag'); r.send('banner', { text: 'x' });
  assert.equal(r.now(), 'dangle'); r.run(12000);
  r.send('drop'); r.send('airborne'); assert.equal(r.now(), 'fall');
  r.send('landed'); near(r.run(12000).banner, 8000);
});
test('no sleeping while the notepad is open', () => {
  const r = rig(); r.send('notepad-open'); assert.ok(!r.run(100000).sleep);
});
test('random actions start 20 to 60 seconds apart', () => {
  for (const v of [0, 0.999]) {
    const r = rig(() => v); let t = 0;
    while (r.now() === 'idle' && t < 90000) { r.run(100, () => r.send('input')); t += 100; }
    near(t, v ? 60000 : 20000);
  }
});
test('quiet mode never walks, climbs or dances', () => {
  let n = 0; const r = rig(() => (n = (n + 0.137) % 1));
  r.send('quiet', { on: true });
  const seen = r.run(900000, () => r.send('input'));
  for (const a of ['walk', 'climb', 'dance']) assert.ok(!seen[a], a);
});
test('walks and climbs do happen, and end even if he never arrives', () => {
  let n = 0; const r = rig(() => (n = (n + 0.137) % 1));
  const seen = r.run(3600000, () => r.send('input'));
  for (const a of ['walk', 'climb', 'sit', 'sniff', 'signature', 'dance', 'idle']) assert.ok(seen[a], a);
});
test('a fall in the middle of a climb does not cancel the climb', () => {
  const r = rig(); r.send('start', { activity: 'climb' });
  assert.equal(r.now(), 'climb'); r.send('airborne'); r.send('landed');
  assert.equal(r.now(), 'climb'); r.send('arrived'); assert.equal(r.now(), 'sit');
});
test('petting and startling show briefly', () => {
  const r = rig(); r.send('pet'); assert.equal(r.now(), 'pet');
  r.run(3000); r.send('startle'); assert.equal(r.now(), 'startled'); r.run(3000); assert.equal(r.now(), 'idle');
});
test('a reminder shows over the notepad and before the banner, which still gets its time', () => {
  const r = rig(); r.send('notepad-open'); r.send('banner', { text: 'x' }); r.send('reminder');
  assert.equal(r.now(), 'deliver'); const seen = r.run(14000);
  near(seen.banner, 8000); assert.equal(r.now(), 'notepad');
});
test('focus: reads the whole time without napping or wandering, then celebrates', () => {
  const r = rig(); r.send('focus', { on: true });
  const seen = r.run(1500000); assert.deepEqual(Object.keys(seen), ['read']);
  r.send('focus', { on: false }); r.send('celebrate'); assert.equal(r.now(), 'celebrate');
  const after = r.run(20000); near(after.celebrate, 5000); assert.ok(!after.sleep);
});
test('focus: hiding the notepad still gives 10 seconds of computer, then back to reading', () => {
  const r = rig(); r.send('focus', { on: true }); r.send('notepad-open'); r.send('notepad-hide');
  near(r.run(12000).compute, 10000); assert.equal(r.now(), 'read');
});
test('coffee is for mornings only', () => {
  for (const on of [true, false]) {
    let n = 0; const r = rig(() => (n = (n + 0.137) % 1)); r.send('morning', { on });
    assert.equal(!!r.run(3600000, () => r.send('input')).coffee, on);
  }
});
