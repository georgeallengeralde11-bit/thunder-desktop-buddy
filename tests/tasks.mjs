// The notepad's looks and tabs, and scheduled tasks with their little ones, in a real browser.
import assert from 'node:assert';
import { ctx, sw, extId, wait, fresh, notepad, shot, stored, check, openPad, set, plan, finish } from './harness.mjs';
plan(11);
const MIN = 60000;
const clear = () => sw.evaluate(async () => { const all = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(all).filter((k) => /^(note|task|reminder):/.test(k))); await chrome.alarms.clear('tasks'); });
const write = (list) => sw.evaluate(async (list) => { const now = Date.now(); let i = 0; for (const n of list) { const made = await notes.create(); await notes.save({ ...made, ...n, createdAt: now + i++ }); } }, list);
// from and due in minutes from now
const task = (id, from, due, more = {}) => sw.evaluate(async ([id, from, due, more, M]) => {
  const now = Date.now(), n = (await notes.list())[0] ?? await notes.create();
  await chrome.storage.local.set({ [`task:${id}`]: { id, noteId: n.id, text: 'Water the plants', who: 'mochi', born: now + from * M, from: now + from * M, age: 0, due: now + due * M, ...more } });
}, [id, from, due, more, MIN]);
const saved = async (id) => (await stored())[`task:${id}`];
const until = async (test, what, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await test().catch(() => false)) return; throw new Error(`never happened: ${what}`); };
const cardOf = async (page, t) => { await t.until((l) => l.task, 5000, 'task card'); return page.frames().find((f) => f.url().includes('task.html')); };
const little = (t, id, stage, ms) => t.until((l) => l.littles.some((o) => o.id === id && o.stage === stage), ms, `${id} is ${stage}`).then((l) => l.littles.find((o) => o.id === id));
const quiet = { warnedAt: 1, toldAt: 1 };
const pad = async () => { const [page, t] = await fresh(); await openPad(page, t); return [page, t, await notepad(page)]; };

await check('Shift + scroll changes the size of the letters, the lines follow, and it is remembered', async () => {
  await clear(); const [page, , p] = await pad(), look = () => p.locator('#body').evaluate((b) => { const s = getComputedStyle(b); return [parseFloat(s.fontSize), parseFloat(s.lineHeight)]; });
  assert.deepEqual(await look(), [15, 24]); await p.locator('#body').hover(); await page.keyboard.down('Shift');
  for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, -100); await wait(40); } assert.deepEqual(await look(), [20, 32]);
  for (let i = 0; i < 30; i++) await page.mouse.wheel(0, -100); await wait(100); assert.equal((await look())[0], 32); for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 100); await wait(100); assert.equal((await look())[0], 12);
  await page.mouse.wheel(0, -100); await page.keyboard.up('Shift'); await page.mouse.wheel(0, -100); await wait(700); assert.equal((await look())[0], 13); assert.equal((await stored()).settings.pad.size, 13);
  const [, , again] = await pad(); assert.equal(await again.locator('#body').evaluate((b) => getComputedStyle(b).fontSize), '13px');
});
await check('colour belongs to a note, paper and letters to the notepad, and one colour can go everywhere', async () => {
  await clear(); await write([{ title: 'One' }, { title: 'Two' }]); const [page, , p] = await pad(), color = () => p.locator('body').getAttribute('data-color');
  await p.getByRole('tab', { name: 'One' }).click(); await p.locator('#style').click(); await p.getByLabel('Mint').check({ force: true }); await p.getByLabel('Squares').check({ force: true }); await p.getByLabel('Typewriter').check({ force: true }); await shot(page, 'pad-style'); await wait(900);
  assert.equal(await color(), 'mint'); await p.getByRole('tab', { name: 'Two' }).click(); await wait(200); assert.equal(await color(), 'lemon'); assert.equal(await p.locator('body').getAttribute('data-paper'), 'squares');
  const all = await stored(); assert.equal(all.settings.pad.font, 'type'); assert.deepEqual(Object.entries(all).filter(([k]) => k.startsWith('note:')).map(([, n]) => [n.title, n.color]).sort(), [['One', 'mint'], ['Two', undefined]]);
  await p.getByLabel('Night').check({ force: true }); await p.locator('#color-all').click(); await p.getByText('Every note is night now.').waitFor(); await p.getByRole('tab', { name: 'One' }).click(); await wait(300); assert.equal(await color(), 'night');
  await p.locator('#new').click(); await wait(200); assert.equal(await color(), 'night'); await page.keyboard.press('Escape'); assert.ok(await p.locator('#style-box').isHidden());
});
await check('tabs: every note has one, arrows turn the page, what was typed goes along, deleting opens the neighbour', async () => {
  await clear(); await write(Array.from({ length: 8 }, (_, i) => ({ title: `Page ${i + 1}` }))); const [page, , p] = await pad();
  const at = async () => [await p.locator('#title').inputValue(), await p.locator('#page-no').textContent(), await p.locator('#tabs [aria-selected=true]').textContent()];
  assert.deepEqual(await at(), ['Page 8', '8 of 8', 'Page 8']); await wait(600); assert.ok(await p.locator('#after').isDisabled()); assert.ok(await p.locator('#tabs [aria-selected=true]').evaluate((b) => b.getBoundingClientRect().right <= document.querySelector('#tabs').getBoundingClientRect().right + 1));
  await p.locator('#before').click(); await wait(150); await page.keyboard.type('quick words'); await p.locator('#before').click(); await wait(200); assert.deepEqual(await at(), ['Page 6', '6 of 8', 'Page 6']);
  assert.ok(Object.values(await stored()).some((n) => n?.title === 'Page 7' && n.body === 'quick words')); assert.equal(await p.locator('#tabs button').count(), 8);
  await p.locator('#tabs [aria-selected=true]').focus(); await page.keyboard.press('Home'); await wait(200); assert.equal((await at())[0], 'Page 1'); await page.keyboard.press('ArrowRight'); await wait(200); assert.equal((await at())[0], 'Page 2');
  await p.locator('#title').fill('Renamed'); assert.equal((await at())[2], 'Renamed'); await p.locator('#delete').click(); await wait(300); assert.deepEqual((await at()).slice(0, 2), ['Page 3', '2 of 7']); await p.locator('#undo').click(); await wait(400); assert.deepEqual((await at()).slice(0, 2), ['Renamed', '2 of 8']); await p.locator('#new').click(); await wait(200); assert.equal((await at())[1], '9 of 9');
});
await check('Schedule: an egg like the chosen buddy appears, and its words never reach the page', async () => {
  await clear(); await set({ characterId: 'pip' }); await write([{ title: 'Garden' }]); const [page, t, p] = await pad(), heard = await sw.evaluate(() => { globalThis.sent = []; const was = chrome.tabs.sendMessage.bind(chrome.tabs); chrome.tabs.sendMessage = (id, m, ...r) => { sent.push(JSON.stringify(m)); return was(id, m, ...r); }; });
  await p.locator('#new-item').fill('Water the secret roses'); await p.locator('#schedule').click(); assert.equal(await p.locator('#task-text').inputValue(), 'Water the secret roses'); await p.locator('#task-when').selectOption('m30'); await shot(page, 'schedule'); await p.locator('#task-ok').click();
  await p.locator('#tasks li[data-stage=egg]').waitFor(); assert.match(await p.locator('#tasks .when').textContent(), /30 minutes left/); const l = await t.until((x) => x.littles.length === 1); assert.equal(l.littles[0].who, 'pip'); assert.equal(l.littles[0].stage, 'egg');
  const sent = await sw.evaluate(() => sent); assert.ok(sent.some((m) => m.includes('"littles"'))); assert.ok(!sent.some((m) => m.includes('secret')), 'words stay private'); assert.equal(heard, undefined);
  const alarm = await sw.evaluate(() => chrome.alarms.get('tasks')); assert.ok(Math.abs(alarm.scheduledTime - Date.now() - 25 * MIN) < 5000);
  // A day and time of one's own, and one that has passed.
  await p.locator('#schedule').click(); await p.locator('#task-text').fill('Far away'); await p.locator('#task-when').selectOption('own'); await p.locator('#task-at').evaluate((i) => { i.min = ''; i.value = '2020-01-01T10:00'; }); await p.locator('#task-ok').click(); await p.getByText('still to come').waitFor();
  await p.locator('#task-at').fill('2031-05-04T10:30'); await p.locator('#task-ok').click(); await until(async () => Object.values(await stored()).some((x) => x?.text === 'Far away' && x.due === new Date(2031, 4, 4, 10, 30).getTime()), 'saved'); await sw.evaluate(async () => { const id = Object.keys(await chrome.storage.local.get(null)).find((k) => k.startsWith('task:')); await chrome.storage.local.remove(id); }); await t.until((x) => x.littles.length === 1);
});
await check('it grows while you watch: egg to grown-up, then old, then a gravestone at the bottom left', async () => {
  await clear(); await write([{ title: 'Garden' }]); const [page, t] = await fresh();
  for (const [from, due, stage] of [[-1, 99, 'egg'], [-20, 80, 'crack'], [-30, 70, 'baby'], [-55, 45, 'child'], [-80, 20, 'grown'], [-97, 3, 'call'], [-100, -1, 'old'], [-100, -10.02, 'grave']]) { await task('g', from, due, quiet); await little(t, 'g', stage); }
  const g = (await t.look()).littles[0]; assert.ok(g.x < 60 && g.y > 750); await page.evaluate(() => scrollTo(0, 600)); await wait(300); assert.equal((await t.look()).littles[0].x, g.x); await shot(page, 'grave');
  // The change of a living page, by the clock alone.
  await task('h', -100, -9.95, quiet); await little(t, 'h', 'old'); await little(t, 'h', 'grave', 9000);
});
await check('5 minutes before, buddy and little one call with a card; More time quiets it; Finished sends it home and crosses it out', async () => {
  await clear(); await write([{ title: 'Garden' }]); const [page, t] = await fresh(); await page.locator('#field').click(); await page.keyboard.type('typing '); await task('a', -95.5, 4.5); await sw.evaluate(() => checkTasks());
  await t.until((l) => /5 minutes left/.test(l.says ?? '')); let card = await cardOf(page, t); await card.getByText('Water the plants').waitFor(); await wait(400); await page.keyboard.type('on and on'); assert.equal(await page.locator('#field').inputValue(), 'typing on and on'); assert.ok(!(await saved('a')).doneAt); await shot(page, 'call'); await little(t, 'a', 'call');
  await card.getByText('More time').click(); await card.getByText('1 hour').click(); await t.until((l) => !l.task); let s = await saved('a'); assert.ok(Math.abs(s.due - Date.now() - 60 * MIN) < 5000); assert.equal(s.warnedAt, undefined); assert.equal((await t.look()).littles[0].stage, 'grown');
  const o = (await t.look()).littles[0]; await page.mouse.click(o.x, o.y); card = await cardOf(page, t); await card.getByRole('button', { name: 'Finished' }).click(); await t.until((l) => l.littles[0]?.leaving); await wait(700); await shot(page, 'goodbye'); await t.until((l) => !l.littles.length, 9000, 'walked off');
  s = await saved('a'); assert.ok(s.doneAt); assert.equal((await stored()).progress.counts.little, 1); await openPad(page, t); const p = await notepad(page); assert.equal(await p.locator('#tasks .done').evaluate((i) => getComputedStyle(i).textDecorationLine), 'line-through'); assert.ok(await p.locator('#tasks input[type=checkbox]').isChecked());
});
await check('the gravestone asks: Not yet hatches a new egg, Yes takes the stone away and crosses the task out', async () => {
  await clear(); await write([{ title: 'Garden' }]); await task('a', -100, -40, quiet); await task('b', -100, -30, quiet); const [page, t] = await fresh(); await little(t, 'a', 'grave');
  const click = async (id) => { const o = (await t.look()).littles.find((x) => x.id === id); await page.mouse.click(o.x, o.y); return cardOf(page, t); };
  let card = await click('a'); await card.getByText(/Did you finish it\?/).waitFor(); await card.getByText('Not yet').click(); await card.getByText('A new egg will hatch').waitFor(); await wait(200); await shot(page, 'not-yet'); await card.getByText('Leave it for now').click(); await t.until((l) => !l.task); await little(t, 'a', 'grave');
  card = await click('a'); await card.getByText('Not yet').click(); await card.getByText('10 minutes').click(); await little(t, 'a', 'egg'); await wait(600);      // the stones close up
  card = await click('b'); await card.getByText('Yes, finished').click(); await wait(500); await shot(page, 'ghost'); await t.until((l) => l.littles.length === 1); assert.ok((await saved('b')).doneAt); assert.equal((await stored()).progress?.counts?.little ?? 1, 1, 'no points for a late one');
});
await check('time is up: said once; what was missed while Chrome was closed is one quiet line', async () => {
  await clear(); await write([{ title: 'Garden' }]); const [page, t] = await fresh(); await task('a', -60, -0.1, { warnedAt: 1 }); await sw.evaluate(() => checkTasks()); await t.until((l) => /Time is up/.test(l.says ?? '') && l.task); await (await cardOf(page, t)).getByLabel('Close').click(); await t.until((l) => !l.task);
  await t('Thunder.buddy.ui.hush()'); await sw.evaluate(() => checkTasks()); await wait(300); assert.equal((await t.look()).task, false);
  await clear(); await write([{ title: 'Garden' }]); await sw.evaluate(async (M) => { const n = (await notes.list())[0], now = Date.now(), one = (id) => ({ [`task:${id}`]: { id, noteId: n.id, text: id, who: 'pip', born: 1, from: now - 900 * M, age: 0, due: now - 300 * M } }); await chrome.storage.local.set({ ...one('x'), ...one('y') }); }, MIN); await t.until((l) => /2 tasks ran out of time/.test(l.says ?? '')); assert.equal((await t.look()).task, false); assert.ok((await saved('x')).toldAt);
});
await check('deleting a note takes its little ones along, undo brings them back, and Settings can hide them', async () => {
  await clear(); await write([{ title: 'Garden' }]); await task('a', -30, 70, quiet); const [, t, p] = await pad(); await little(t, 'a', 'baby'); await p.locator('#delete').click(); await t.until((l) => !l.littles.length); await p.locator('#undo').click(); await little(t, 'a', 'baby');
  await set({ littles: false }); await t.until((l) => !l.littles.length); await set(); await little(t, 'a', 'baby');
  await p.locator('#tasks input[type=checkbox]').click(); await until(async () => (await saved('a')).doneAt, 'done'); await p.locator('#tasks li.finished').waitFor(); await p.locator('#tasks input[type=checkbox]').click(); await until(async () => !(await saved('a')).doneAt, 'undone');
  await p.locator('#tasks input:not([type=checkbox])').fill('Feed the cat'); await p.locator('#title').click(); await until(async () => (await saved('a')).text === 'Feed the cat', 'renamed'); await p.locator('#tasks .drop').click(); await t.until((l) => !l.littles.length); assert.equal(await saved('a'), undefined);
});
await check('games hide them, a full yard says how many more, and strict pages work or fall back', async () => {
  await clear(); await write([{ title: 'Garden' }]); for (let i = 0; i < 11; i++) await task(`g${i}`, -100, -40 - i, quiet); await task('a', -30, 70, quiet); const [page, t] = await fresh(); await until(async () => (await t.look()).littles.length === 9, '8 stones and 1 little one'); assert.equal(await t('Thunder.buddy.root.querySelector(".more").textContent'), '+3'); await shot(page, 'yard');
  await t('Thunder.buddy.run("game-oxo")'); await t.until((l) => l.game && !l.littles.length); await t('Thunder.buddy.games.stop(true)'); await t.until((l) => l.littles.length === 9);
  const [strict, s] = await fresh('/strict'); await little(s, 'a', 'baby'); const o = (await s.look()).littles.find((x) => x.id === 'a'); await wait(300); await strict.mouse.click(o.x, o.y); await (await cardOf(strict, s)).getByText('Water the plants').waitFor(); await strict.close();
  const [iso, u] = await fresh('/isolated'); const q = (await u.until((l) => l.littles.length)).littles.find((x) => x.id === 'a'); await iso.mouse.click(q.x, q.y); await until(async () => ctx.pages().some((x) => x.url().includes(`${extId}/notepad/notepad.html`)), 'its own window');
});
await check('"Schedule a task" from the search opens the form, ready to type', async () => {
  await clear(); const [page, t] = await fresh(); await t('Thunder.buddy.run("schedule-task")'); const p = await notepad(page); await p.locator('#task-form').waitFor(); await wait(200); await page.keyboard.type('Bake bread'); await page.keyboard.press('Enter'); await until(async () => Object.values(await stored()).some((x) => x?.text === 'Bake bread'), 'saved'); await t.until((l) => l.littles.length === 1);
});
await finish();
