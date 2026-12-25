// My Team, tasks with somebody's name on the egg, check-ins and follow-ups, in a real browser.
import assert from 'node:assert';
import { ctx, sw, extId, wait, fresh, notepad, shot, stored, check, openPad, set, plan, finish } from './harness.mjs';
plan(8);
const MIN = 60000, DAY = 1440 * MIN;
const clear = () => sw.evaluate(async () => { const all = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(all).filter((k) => /^(note|task|reminder|person):/.test(k))); await chrome.alarms.clear('tasks'); });
const person = (id, name, more = {}) => sw.evaluate(async ([id, name, more]) => { const p = { id, name, role: '', strengths: '', notes: '', every: 14, who: 'mochi', since: Date.now(), updatedAt: Date.now(), meets: [], ...more }; await chrome.storage.local.set({ [`person:${id}`]: p }); }, [id, name, more]);
const task = (id, from, due, more = {}) => sw.evaluate(async ([id, from, due, more, M]) => {
  const now = Date.now(), n = (await notes.list())[0] ?? await notes.create({ title: 'Work' });
  await chrome.storage.local.set({ [`task:${id}`]: { id, noteId: n.id, text: 'Send the budget', who: 'mochi', born: now + from * M, from: now + from * M, age: 0, due: now + due * M, warnedAt: 1, toldAt: 1, ...more } });
}, [id, from, due, more, MIN]);
const saved = async (key) => (await stored())[key];
const people = async () => Object.entries(await stored()).filter(([k]) => k.startsWith('person:')).map(([, p]) => p);
const until = async (test, what, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await test().catch(() => false)) return; throw new Error(`never happened: ${what}`); };
const own = async (view) => { const p = await ctx.newPage(); await p.setViewportSize({ width: 430, height: 620 }); await p.goto(`chrome-extension://${extId}/panel/panel.html#${view}`); await p.locator('body[data-ready]').waitFor(); return p; };
const frame = async (page, file) => { for (let i = 0; i < 60; i++) { const f = page.frames().find((x) => x.url().includes(file)); if (f && (file !== 'panel.html' || await f.locator('body[data-ready]').count().catch(() => 0))) return f; await wait(100); } throw new Error(`no ${file}`); };
const click = async (page, t, id) => { const o = (await t.look()).littles.find((x) => x.id === id); await page.mouse.click(o.x, o.y); await t.until((l) => l.task); return frame(page, 'task.html'); };
const listen = () => sw.evaluate(() => { globalThis.sent = []; if (globalThis.wrapped) return; globalThis.wrapped = true; const was = chrome.tabs.sendMessage.bind(chrome.tabs); chrome.tabs.sendMessage = (id, m, ...r) => { sent.push(JSON.stringify(m)); return was(id, m, ...r); }; });
// Tuesday 12 January 2027 at noon, whatever the day of the test.
const newsAt = (h = 12) => sw.evaluate(async (h) => { const real = Date.now, at = new Date(2027, 0, 12, h).getTime(); Date.now = () => at; try { await checkTeam(); } finally { Date.now = real; } }, h);
const then = (d) => new Date(2027, 0, d, 12).getTime();

await check('My Team: add somebody, write about them, log a one-on-one, find them, and take them off', async () => {
  await clear(); const p = await own('team'); await p.getByText('never sent anywhere').waitFor(); await shot(p, 'team-empty');
  await p.getByText('Add to my team').click(); await p.getByText('Write their name first').waitFor();
  await p.getByLabel('Name').fill('Maria Santos'); await p.getByLabel('What they do').fill('Designer'); await p.keyboard.press('Enter'); await p.getByText('No one-on-one yet').waitFor();
  await p.getByLabel('Strengths').fill('Calm under pressure'); await p.getByLabel('Notes').fill('Wants to lead a project'); await p.locator('#back').click();       // leaving at once keeps the words
  await until(async () => { const [m] = await people(); return m.strengths === 'Calm under pressure' && m.notes === 'Wants to lead a project' && m.role === 'Designer'; }, 'kept');
  await p.getByRole('button', { name: /Maria Santos/ }).click(); await p.getByLabel('What you talked about').fill('Her goals'); await p.getByText('Save one-on-one').click(); await p.getByText('Last one-on-one today').waitFor(); await p.getByText('Her goals').waitFor();
  const old = new Date(Date.now() - 5 * DAY); await p.getByLabel('Day of the one-on-one').fill(new Date(old - old.getTimezoneOffset() * MIN).toISOString().slice(0, 10)); await p.getByText('Save one-on-one').click(); await until(async () => (await people())[0].meets.length === 2, 'two'); await p.getByText('Last one-on-one today').waitFor();
  for (let i = 0; i < 2; i++) await p.getByLabel('Delete this one-on-one').first().click(); await p.getByText('Last one-on-one 5 days ago').waitFor();
  await p.getByLabel('Remind me to catch up').selectOption('7'); await until(async () => (await people())[0].every === 7, 'every'); await p.getByLabel('Name', { exact: true }).fill(''); await p.getByLabel('Strengths').click(); await wait(300); assert.equal((await people())[0].name, 'Maria Santos');
  await p.goto(`chrome-extension://${extId}/panel/panel.html#commands`); await p.reload(); await p.getByLabel('Search commands').fill('calm'); await p.getByRole('option', { name: /Maria Santos/ }).click(); await p.getByText('One-on-ones').waitFor();
  for (let i = 0; i < 2; i++) await p.getByLabel('Delete Maria Santos').click(); await p.getByText('Add the people you lead').waitFor(); assert.equal((await people()).length, 0);
});
await check('a task given from My Team gets an egg with their name, which the page never hears', async () => {
  await clear(); await person('m', 'Maria Santos', { who: 'pip' }); const [page, t] = await fresh(); await listen(); await t('Thunder.buddy.run("my-team")'); const p = await frame(page, 'panel.html');
  await p.getByRole('button', { name: /Maria/ }).click(); await p.getByLabel('Task', { exact: true }).fill('Prepare the secret launch'); await p.getByText('Give this task').click(); await p.locator('.task').getByText('Prepare the secret launch').waitFor();
  const l = await t.until((x) => x.littles[0]?.named); assert.equal(l.littles[0].who, 'pip'); await page.bringToFront(); const tag = await frame(page, 'name.html'); assert.equal(await tag.locator('#name').textContent(), 'Maria'); await p.locator('#close').click(); await wait(300); await shot(page, 'named-egg');
  const sent = (await sw.evaluate(() => sent)).join(); assert.ok(sent.includes('"named":true')); assert.ok(!/Maria|secret/.test(sent)); assert.ok(!/Maria|secret/.test(await t('Thunder.buddy.root.innerHTML')));
  const all = await stored(), [note] = Object.values(all).filter((n) => n?.checklist); assert.equal(note.title, 'Tasks for Maria Santos');
  await sw.evaluate(() => handlers['task-add']({ text: 'Another', due: Date.now() + 9e6, person: 'm' })); await until(async () => Object.values(await stored()).filter((x) => x?.noteId === note.id).length >= 2, 'same note'); assert.equal(Object.values(await stored()).filter((n) => n?.checklist).length, 1);
  await t.until((x) => x.littles.length === 2 && x.littles.every((o) => o.named)); await person('m', 'Mia'); await until(async () => await tag.locator('#name').textContent() === 'Mia', 'renamed');
});
await check('the notepad: schedule for somebody new, hand it over, take it back, and follow up', async () => {
  await clear(); await sw.evaluate(() => notes.create({ title: 'Work' })); const [page, t] = await fresh(); await openPad(page, t); const p = await notepad(page);
  await p.locator('#schedule').click(); await p.locator('#task-text').fill('Book the room'); await p.locator('#task-for').selectOption('new'); await p.locator('#task-ok').click(); await p.getByText('Write their name first').waitFor(); assert.equal((await people()).length, 0);
  await p.locator('#task-name').fill('Ben Okoro'); await shot(page, 'schedule-for'); await p.locator('#task-ok').click(); await t.until((l) => l.littles[0]?.named); const [ben] = await people(); assert.equal(ben.name, 'Ben Okoro'); assert.notEqual(ben.who, 'thunder');
  const who = p.getByLabel(/^Who does it: /); assert.equal(await who.inputValue(), ben.id); await p.getByText('Follow up').click(); assert.match(await p.locator('.follow textarea').inputValue(), /^Hi Ben, how is “Book the room” coming along\?/); assert.ok(await p.getByText('Copy message').evaluate((b) => { const r = b.getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(); return r.bottom <= m.bottom + 1 && document.elementFromPoint(r.x + 5, r.bottom - 3) === b; }), 'the buttons can be seen'); await shot(page, 'notepad-follow');
  await who.selectOption(''); await t.until((l) => l.littles[0] && !l.littles[0].named && l.littles[0].who === 'thunder'); await who.selectOption(ben.id); await t.until((l) => l.littles[0]?.named && l.littles[0].who === ben.who);
  await p.locator('#tasks input[type=checkbox]').click(); await p.getByText(/Finished .* by Ben Okoro/).waitFor();
});
await check('a late task opens its card with a follow-up to copy, once; earlier it waits to be asked', async () => {
  await clear(); await person('m', 'Maria Santos'); await task('a', -100, 50, { person: 'm' }); const [page, t] = await fresh(); await t.until((l) => l.littles[0]?.named);
  let card = await click(page, t, 'a'); await card.getByText(/With Maria Santos\. Due/).waitFor(); assert.equal(await card.locator('.follow').count(), 0); await card.getByText('Follow up').click(); await card.locator('.follow').waitFor(); await wait(300); await shot(page, 'early'); await card.getByLabel('Close').click(); await t.until((l) => !l.task);
  await task('a', -100, -2, { person: 'm', toldAt: undefined }); await t.until((l) => l.task && /Time is up/.test(l.says ?? '')); card = await frame(page, 'task.html'); await person('b', 'Ben Okoro', { who: 'clover' }); await task('z', -50, 50, { person: 'b', who: 'clover', text: 'Call the new client' }); const area = card.locator('.follow textarea'); assert.match(await area.inputValue(), /^Hi Maria, .*“Send the budget”.* due /); await t.until((l) => l.littles.filter((o) => o.named).length === 2); await wait(400); await shot(page, 'follow-up'); await sw.evaluate(() => chrome.storage.local.remove('task:z'));
  const first = await area.inputValue(); await card.getByText('Other words').click(); assert.notEqual(await area.inputValue(), first); await area.fill('Hi Maria, my own words'); await card.getByText('Copy message').click(); await card.getByText('Copied. Paste it').waitFor(); await until(async () => (await saved('task:a')).followedAt, 'noted');
  await page.locator('#field').click(); await page.keyboard.press('Control+V'); assert.equal(await page.locator('#field').inputValue(), 'Hi Maria, my own words');
  await t('Thunder.buddy.ui.hush()'); if ((await t.look()).task) { await card.getByLabel('Close').click(); await t.until((l) => !l.task); } card = await click(page, t, 'a'); await card.getByText('More time').waitFor(); assert.equal(await card.locator('.follow').count(), 0);
  await task('a', -100, -40, { person: 'm' }); await t.until((l) => l.littles[0]?.stage === 'grave' && l.littles[0].named); await wait(700); if ((await t.look()).task) { await (await frame(page, 'task.html')).getByLabel('Close').click(); await t.until((l) => !l.task); } card = await click(page, t, 'a'); await card.getByText('Did Maria Santos finish it?').waitFor(); await wait(300); await shot(page, 'late-stone');
});
await check('a check-in: the page hears a number, the panel says who, and talking settles it', async () => {
  await clear(); const [page, t] = await fresh(); await set({ checkins: false }); await person('m', 'Maria Santos', { since: then(1), every: 7, role: 'Designer' }); await person('b', 'Ben', { since: then(11) }); await listen();
  await newsAt(); await wait(300); assert.equal((await t.look()).says, null); await set(); await wait(300); await newsAt(20); await wait(300); assert.equal((await t.look()).says, null, 'not in the evening');
  await newsAt(); await t.until((l) => /Somebody on your team/.test(l.says ?? '')); assert.ok(!(await sw.evaluate(() => sent)).join().includes('Maria')); await wait(300); await shot(page, 'check-in'); assert.ok((await saved('person:m')).nudgedAt); assert.equal((await saved('person:b')).nudgedAt, undefined);
  const b = await t('(()=>{const r=[...Thunder.buddy.root.querySelectorAll(".bubble button")][0].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()'); await page.mouse.click(...b); const p = await frame(page, 'panel.html'); await p.getByText('Ben').waitFor();
  await t('Thunder.buddy.ui.hush()'); await newsAt(); await wait(400); assert.equal((await t.look()).says, null, 'said once');
  await sw.evaluate(() => handlers['person-met']({ id: 'm', at: Date.now(), text: '' })); assert.equal((await saved('person:m')).nudgedAt, undefined);
});
await check('taking somebody off the team gives their tasks back', async () => {
  await clear(); await person('m', 'Maria Santos'); await task('a', -10, 90, { person: 'm' }); const [, t] = await fresh(); await t.until((l) => l.littles[0]?.named);
  await sw.evaluate(() => handlers['person-remove']({ id: 'm' })); await t.until((l) => l.littles[0] && !l.littles[0].named); const a = await saved('task:a'); assert.equal(a.text, 'Send the budget'); assert.equal(a.person, undefined);
});
await check('websites cannot reach the team, and strict pages still work', async () => {
  await clear(); await person('m', 'Maria Santos'); await task('a', -10, 90, { person: 'm' }); const [page, t] = await fresh('/strict'); await t.until((l) => l.littles[0]?.named); await (await click(page, t, 'a')).getByText(/With Maria Santos/).waitFor();
  assert.equal(await Promise.race([t('chrome.runtime.sendMessage({type:"person-remove",id:"m"}).then((r)=>r??null,()=>null)'), wait(1500).then(() => null)]), null); assert.ok(await saved('person:m'));
  const [, u] = await fresh('/isolated'); await u.until((l) => l.littles.length === 1); await wait(1200); assert.equal((await u.look()).littles[0].named, false);      // no label, and nothing broken in its place
});
await check('a full team, in light and dark, with late work and due check-ins first', async () => {
  await clear(); await person('m', 'Maria Santos', { role: 'Designer', since: Date.now() - 40 * DAY, meets: [{ id: 'x', at: Date.now() - 3 * DAY, text: 'Portfolio review, and a course she wants to take in spring.' }], strengths: 'Calm under pressure. Explains things clearly.' });
  await person('b', 'Ben Okoro', { role: 'Sales', who: 'clover', since: Date.now() - 40 * DAY, meets: [{ id: 'y', at: Date.now() - 19 * DAY, text: '' }] }); await person('a', 'Aiko', { role: 'Support', who: 'maple' }); await task('t', -900, -90, { person: 'm' }); await task('u', -300, 600, { person: 'm', text: 'Draft the spring newsletter' });
  const p = await own('team'); assert.match(await p.locator('.person').first().textContent(), /Ben Okoro.*Time to catch up/); assert.match(await p.locator('.person').nth(1).textContent(), /Maria Santos.*2 tasks, 1 late/); await shot(p, 'team'); await p.locator('.person').nth(1).click(); await p.locator('.task').first().waitFor(); await shot(p, 'person');
  await p.locator('.task').first().getByText('Follow up').click(); await p.locator('.follow textarea').fill('My words'); await sw.evaluate(() => handlers['task-text']({ id: 'u', text: 'Draft the newsletter' })); await p.getByText('Draft the newsletter').waitFor(); assert.equal(await p.locator('.follow textarea').inputValue(), 'My words'); await p.locator('main').evaluate((m) => m.scrollTo(0, 520)); await shot(p, 'person-2');
  assert.ok(await p.evaluate(() => document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth)); await set({ theme: 'dark' }); await wait(300); await p.locator('#back').click(); await p.locator('.person').first().waitFor(); await shot(p, 'team-dark');
});
await finish();
