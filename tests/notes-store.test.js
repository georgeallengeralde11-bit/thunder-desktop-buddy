const test = require('node:test');
const assert = require('node:assert');
require('../extension/src/notes-store.js');
const { createNotesStore } = globalThis.Thunder;
function area() {
  let d = { settings: { quiet: true } };
  return { get: async (k) => structuredClone(k == null ? d : { [k]: d[k] }),
    set: async (o) => { Object.assign(d, structuredClone(o)); },
    remove: async (k) => { for (const x of [].concat(k)) delete d[x]; }, raw: () => d };
}
test('saves, lists newest first and leaves other data alone', async () => {
  const a = area(); let t = 1; const s = createNotesStore(a, () => t++);
  const one = await s.create(); const two = await s.create();
  await s.save({ ...one, title: 'Milk', body: 'x' });
  const list = await s.list();
  assert.deepEqual(list.map((n) => n.id), [one.id, two.id]);
  assert.equal(list[0].title, 'Milk'); assert.deepEqual(a.raw().settings, { quiet: true });
});
test('delete can be undone; purge removes only old deletions', async () => {
  let t = 0; const s = createNotesStore(area(), () => t);
  const n = await s.create(); const m = await s.create();
  await s.remove(n.id); assert.equal((await s.list()).length, 1);
  await s.restore(n.id); assert.equal((await s.list()).length, 2);
  await s.remove(m.id); t = 8 * 86400000; await s.remove(n.id); await s.purge();
  await s.restore(n.id); assert.deepEqual((await s.list()).map((x) => x.id), [n.id]);
});
test('export has titles, text and ticks', async () => {
  const s = createNotesStore(area()); const n = await s.create();
  await s.save({ ...n, title: 'Shop', body: 'today', checklist: [{ text: 'milk', done: true }, { text: 'tea', done: false }] });
  const out = await s.exportText();
  for (const part of ['# Shop', 'today', '- [x] milk', '- [ ] tea']) assert.ok(out.includes(part), part);
});
