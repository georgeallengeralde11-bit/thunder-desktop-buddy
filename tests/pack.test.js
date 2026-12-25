const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
require('../extension/src/brain.js');
const dir = `${__dirname}/../extension/characters`;
const ids = JSON.parse(fs.readFileSync(`${dir}/index.json`));
test('the list matches the character folders', () => {
  assert.deepEqual([...ids].sort(), fs.readdirSync(dir).filter((f) => f !== 'index.json').sort());
  assert.deepEqual([...ids].sort(), ['boba', 'clover', 'maple', 'mochi', 'pebble', 'pip', 'sunny', 'thunder']);
});
for (const id of ids) test(`${id} has a frame for every activity`, () => {
  const pack = JSON.parse(fs.readFileSync(`${dir}/${id}/pack.json`));
  for (const k of ['name', 'about', 'gait', 'signature', 'startled']) assert.ok(pack[k], k);
  const png = fs.readFileSync(`${dir}/${id}/sheet.png`);
  const night = fs.readFileSync(`${dir}/${id}/night.png`);
  assert.deepEqual(night.subarray(16, 24), png.subarray(16, 24), 'night sheet is the same size');
  const wide = png.readUInt32BE(16) / pack.frame; assert.equal(wide, pack.columns);
  const count = (png.readUInt32BE(16) / pack.frame) * (png.readUInt32BE(20) / pack.frame);
  for (const a of [...globalThis.Thunder.ACTIVITIES, 'look']) {
    assert.ok(pack.animations[a]?.frames.length, a); for (const f of pack.animations[a].frames) assert.ok(pack.hats[f]?.length === 2, `${a} hat spot`);
    for (const f of pack.animations[a].frames) assert.ok(f < count, `${a} frame ${f}`);
  }
});
