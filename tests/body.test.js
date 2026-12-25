const test = require('node:test');
const assert = require('node:assert');
require('../extension/src/body.js');
const { stepFall, walkToward, planClimb, hop } = globalThis.Thunder;
const ledge = (left, right, top) => ({ box: { left, right, top } });
const body = (o) => ({ x: 100, y: 0, vx: 0, vy: 0, facing: 1, ...o });

test('lands on the first surface crossed, even in one long frame', () => {
  const high = ledge(50, 200, 300), low = ledge(50, 200, 500);
  const b = body({ vy: 3 });
  let hit = null;
  for (let i = 0; i < 20 && !hit; i++) hit = stepFall(b, 400, [low, high], 800, 1000);
  assert.equal(hit, high); assert.equal(b.y, 300); assert.equal(b.vy, 0);
});
test('misses a ledge he is not above and lands on the floor', () => {
  const b = body(); let hit = null;
  for (let i = 0; i < 500 && !hit; i++) hit = stepFall(b, 16, [ledge(300, 400, 200)], 800, 1000);
  assert.equal(hit, 'floor'); assert.equal(b.y, 800);
});
test('does not land on a ledge while moving up', () => {
  const b = body({ y: 310, vy: -1 });
  assert.equal(stepFall(b, 16, [ledge(0, 500, 300)], 800, 1000), null);
});
test('stays inside the window when thrown', () => {
  const b = body({ vx: -5 });
  for (let i = 0; i < 100; i++) { stepFall(b, 16, [], 800, 1000); assert.ok(b.x >= 0 && b.x <= 1000); }
});
test('below the floor (window got shorter) counts as landed', () => {
  assert.equal(stepFall(body({ y: 900 }), 16, [], 800, 1000), 'floor');
});
test('walks to a point, faces it and stops exactly there', () => {
  const b = body(); let done = false, n = 0;
  while (!done && n++ < 2000) done = walkToward(b, 40, 16);
  assert.equal(b.x, 40); assert.equal(b.facing, -1);
});
test('climb plan: walk under it, then rope', () => {
  const floor = { left: 0, right: 1000, top: 800 }, target = { left: 400, right: 700, top: 300 };
  const p = planClimb(body({ y: 800 }), floor, target);
  assert.equal(p.do, 'walk'); assert.ok(p.x >= 400 && p.x <= 700);
  assert.equal(planClimb(body({ x: p.x, y: 800 }), floor, target).do, 'rope');
});
test('climb plan: from a ledge that is not underneath, drop off first', () => {
  const on = { left: 50, right: 200, top: 400 };
  assert.equal(planClimb(body({ y: 400 }), on, { left: 600, right: 900, top: 200 }).do, 'drop');
  assert.equal(planClimb(body({ y: 400 }), on, { left: 60, right: 190, top: 600 }).do, 'drop');
});
test('a hop leaves the ground, comes back, and covers walking distance', () => {
  let distance = 0, high = 0;
  for (let t = 0; t < 5600; t += 10) {
    const { lift, pace } = hop(t);
    assert.ok(lift >= 0); if (lift === 0) assert.equal(pace, 0);
    high = Math.max(high, lift); distance += pace * 10;
  }
  assert.ok(high > 10); assert.ok(Math.abs(distance / 5600 - 1) < 0.05, `${distance / 5600}`);
});
