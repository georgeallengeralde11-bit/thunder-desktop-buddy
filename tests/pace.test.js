const test = require('node:test');
const assert = require('node:assert');
for (const f of ['brain', 'body']) require(`../extension/src/${f}.js`);
const { createBrain, walkToward } = globalThis.Thunder;

test('a climb across a very wide window has time to finish', () => {
  // 3440 px of walking, then 1300 px of rope at the speed content.js climbs.
  const body = { x: 0, facing: 1 }; let ms = 0;
  while (!walkToward(body, 3440, 16)) ms += 16;
  ms += 1300 / 0.09;
  for (const name of ['climb', 'walk']) {
    const brain = createBrain({ now: 0, random: () => 0.5 });
    brain.send('start', 0, { activity: name });
    for (let t = 0; t < ms; t += 100) { brain.send('input', t); assert.equal(brain.tick(t).activity, name, `${name} stopped after ${t} of ${Math.round(ms)} ms`); }
  }
});
