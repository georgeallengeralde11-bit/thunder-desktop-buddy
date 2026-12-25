// The companion features: gestures, menus, backpack, tools and page help.
import assert from 'node:assert';
import fs from 'node:fs';
import { URL_, ctx, sw, extId, wait, fresh, notepad, shot, center, stored, check, openPad, set, plan, finish } from './harness.mjs';
plan(61);

const panel = async (page) => {
  for (let i = 0; i < 60; i++) { const f = page.frames().find((x) => x.url().includes('panel.html')); if (f && await f.locator('body[data-ready]').count().catch(() => 0)) return f; await wait(100); }
  throw new Error('panel did not open');
};
const items = async (kind) => Object.entries(await stored()).filter(([k, v]) => k.startsWith('item:') && (!kind || v.kind === kind)).map(([, v]) => v);
const inShadow = (t, css) => t(`(()=>{const e=Thunder.buddy.root.querySelector(${JSON.stringify(css)});if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,text:e.textContent}})()`);
const press = async (page, t, css) => { const r = await inShadow(t, css); assert.ok(r, `no ${css}`); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); };
const downloads = () => sw.evaluate(async () => (await chrome.downloads.search({})).map((d) => ({ name: d.filename, state: d.state, bytes: d.totalBytes })));
const drag = async (page, from, to, slow = true) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, { steps: 10 }); if (slow) await wait(150); await page.mouse.up(); };

await check('a click opens the menu, which fits, works by keyboard and closes three ways', async () => {
  const [page, t] = await fresh(); await page.mouse.click(...await center(t)); await t.until((l) => l.menu); await wait(250); await shot(page, 'menu');
  assert.equal(await t('Thunder.buddy.root.querySelectorAll(".menu button").length'), 12);
  await page.keyboard.press('Escape'); await t.until((l) => !l.menu);
  await page.mouse.click(...await center(t)); await t.until((l) => l.menu); await page.mouse.click(200, 300); await t.until((l) => !l.menu);
  await wait(400); await page.mouse.click(...await center(t)); await t.until((l) => l.menu);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await t.until((l) => !l.menu && l.says === 'Page address copied.');
  for (const [x, y] of [[0.01, 0.2], [0.99, 0.2], [0.99, 1], [0.01, 1]]) {
    await t(`Thunder.buddy.usePin({x:${x},y:${y},edge:null})`); await wait(150); await t('Thunder.buddy.run("menu")'); await wait(220); const r = await inShadow(t, '.menu:not(.bye)');
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 1200 && r.y + r.h <= 800, `menu off screen at ${x},${y}`); await page.keyboard.press('Escape'); await wait(150);
  }
});
await check('double-click takes one screenshot, without the pet in it, and never opens the menu', async () => {
  const [page, t] = await fresh(); const [x, y] = await center(t); let menu = false;
  await page.mouse.dblclick(x, y); await t.until((l) => (menu ||= l.menu, l.says?.startsWith('Screenshot saved')), 8000); await shot(page, 'screenshot-said'); assert.ok(!menu);
  const [item, ...more] = await items('shot'); assert.equal(more.length, 0); assert.match(item.name, /^Thunder screenshot \d{4}-\d\d-\d\d at \d\d\.\d\d\.\d\d\.png$/);
  for (let i = 0; i < 30 && (await downloads())[0]?.state !== 'complete'; i++) await wait(100);
  const [d] = await downloads(); assert.equal(d.state, 'complete'); assert.ok(d.bytes > 2000); 
  const blue = await sw.evaluate(async (id) => { const b = await createImageBitmap(await Thunder.shots.get(id)), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); const p = g.getImageData(0, 0, b.width, b.height).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i] === 106 && p[i + 1] === 111 && p[i + 2] === 163) n++; return [n, b.width, b.height]; }, item.id);
  assert.deepEqual(blue, [0, 1200, 800]);
  await press(page, t, '.bubble button'); const p = await panel(page); await p.locator('canvas.shot').waitFor(); await wait(200); await shot(page, 'editor');
});
await check('screenshot editor: draw, undo, redo, crop, keep', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("screenshot")'); const { id } = (await items('shot')).sort((a, b) => b.savedAt - a.savedAt)[0]; await wait(300); await press(page, t, '.bubble button'); const p = await panel(page);
  const c = p.locator('canvas.shot'); await c.waitFor(); const sum = () => c.evaluate((e) => { const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 70) n++; return [n, e.width]; });
  const b = await c.boundingBox(); const stroke = async (x0, y0, x1, y1) => { await page.mouse.move(b.x + x0, b.y + y0); await page.mouse.down(); await page.mouse.move(b.x + x1, b.y + y1, { steps: 6 }); await page.mouse.up(); };
  assert.equal((await sum())[0], 0); await stroke(30, 30, 200, 90); assert.ok((await sum())[0] > 100);
  await p.getByLabel('Undo').click(); assert.equal((await sum())[0], 0); await p.getByLabel('Redo').click(); assert.ok((await sum())[0] > 100);
  await p.getByLabel('Arrow').click(); await stroke(60, 120, 220, 150); await p.getByLabel('Text', { exact: true }).click(); await p.getByLabel('Text to add').fill('Look here'); await page.mouse.click(b.x + 80, b.y + 40); await shot(page, 'editor-marks');
  await p.getByLabel('Crop').click(); await stroke(10, 10, 230, 170); assert.ok((await sum())[1] < 900);
  await p.getByText('Keep edits').click(); await p.getByText('Saved in the backpack.').waitFor(); assert.ok(await sw.evaluate(async (id) => (await createImageBitmap(await Thunder.shots.get(id))).width, id) < 900);
});
await check('triple-click copies the address and nothing else happens', async () => {
  const [page, t] = await fresh('/?copy=1'); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: URL_ }); const before = (await items('shot')).length;
  await page.mouse.click(...await center(t), { clickCount: 3, delay: 20 }); await t.until((l) => l.says === 'Page address copied.'); await wait(500);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${URL_}/?copy=1`); assert.equal((await items('shot')).length, before); assert.ok(!(await t.look()).menu);
});
await check('press and hold opens tools, right-click opens the pet menu, the page keeps its own', async () => {
  const [page, t] = await fresh(); const [x, y] = await center(t); await page.evaluate(() => { window.menus = 0; addEventListener('contextmenu', (e) => { if (!e.defaultPrevented) menus++; }); });
  await page.mouse.move(x, y); await page.mouse.down(); await wait(650); assert.ok((await t.look()).menu); await page.mouse.up(); await wait(400);
  assert.equal(await t('Thunder.buddy.root.querySelector(".menu:not(.bye)").dataset.name'), 'tools-menu'); await shot(page, 'tools-menu'); await page.keyboard.press('Escape');
  await page.mouse.click(x, y, { button: 'right' }); await t.until((l) => l.menu); assert.equal(await t('Thunder.buddy.root.querySelector(".menu:not(.bye)").dataset.name'), 'pet-menu'); assert.equal(await page.evaluate(() => menus), 0);
  await page.keyboard.press('Escape'); await page.mouse.click(200, 300, { button: 'right' }); assert.equal(await page.evaluate(() => menus), 1);
});
await check('put down gently he stays, also after a reload and in another tab; thrown he falls', async () => {
  await set({ putDown: 'stay' }); const [page, t] = await fresh(); await drag(page, await center(t), [500, 300]);
  let l = await t.until((l) => l.pin); assert.equal(l.support, 'cloud'); assert.ok(Math.abs(l.x - 500) < 3 && Math.abs(l.y - 360) < 3); await wait(300); await shot(page, 'cloud');
  assert.equal(await page.evaluate(() => String(getSelection())), '');
  await page.reload(); l = await t.until((l) => l.pin && l.shown); assert.ok(Math.abs(l.x - 500) < 4 && Math.abs(l.y - 360) < 4);
  const [p2, t2] = await fresh('/?second'); l = await t2.until((l) => l.pin); assert.ok(Math.abs(l.x - 500) < 4);
  await p2.setViewportSize({ width: 420, height: 500 }); l = await t2.until((l) => l.x < 420); assert.ok(l.x > 30 && l.y <= 500);
  await p2.setViewportSize({ width: 1200, height: 800 }); await wait(200); const [x, y] = await center(t2); await p2.mouse.move(x, y); await p2.mouse.down(); await p2.mouse.move(x + 200, y - 100, { steps: 4 }); await p2.mouse.up();
  l = await t2.until((l) => !l.pin && l.support && l.support !== 'cloud'); 
});
await check('at an edge he hides, peeks, and comes out for the cursor', async () => {
  await set({ putDown: 'stay' }); const [page, t] = await fresh(); await drag(page, await center(t), [1185, 400]); let l = await t.until((l) => l.pin?.edge === 'right');
  await page.mouse.move(300, 200); l = await t.until((l) => l.x > 1195); await wait(200); await shot(page, 'peek');
  await page.mouse.move(1160, 420); l = await t.until((l) => l.x < 1165); 
  await drag(page, [1160, 420], [30, 10]); l = await t.until((l) => l.pin?.edge === 'left'); assert.equal(l.pin.y, 0); assert.ok(l.y >= 90, 'whole pet visible in the corner');
});
await check('text and links dropped on him go into the backpack', async () => {
  const [page, t] = await fresh(); await page.evaluate(() => { document.querySelector('#one').innerHTML = '<span id="s">A sentence worth keeping</span> <a id="k" href="/a?b=1">Example link</a>'; });
  await t('Thunder.buddy.body.x=900'); await wait(200); await page.evaluate(() => getSelection().selectAllChildren(document.querySelector('#s')));
  const s = await page.locator('#s').boundingBox(), k = await page.locator('#k').boundingBox(), to = await center(t);
  await page.mouse.move(s.x + 30, s.y + 8); await page.mouse.down(); await page.mouse.move(600, 500, { steps: 5 }); await page.mouse.move(...to, { steps: 5 }); await page.mouse.up(); await t.until((l) => l.says?.startsWith('Text saved'));
  await page.evaluate(() => getSelection().removeAllRanges()); await page.mouse.move(k.x + 10, k.y + 8); await page.mouse.down(); await page.mouse.move(600, 500, { steps: 5 }); await page.mouse.move(...to, { steps: 5 }); await page.mouse.up(); await t.until((l) => l.says?.startsWith('Link saved'));
  assert.equal((await items('snippet'))[0].text, 'A sentence worth keeping'); const [link] = await items('link'); assert.equal(link.url, `${URL_}/a?b=1`); assert.equal(link.title, 'Example link');
});
await check('gestures can be changed and switched off in settings', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("settings")'); const p = await panel(page); await wait(200); await shot(page, 'settings');
  await p.getByLabel('Double-click').selectOption('none'); await p.getByLabel('Triple-click').selectOption('none'); await p.getByLabel('Click', { exact: true }).selectOption('copy-url'); await wait(200);
  assert.equal((await stored()).settings.gestures.click, 'copy-url'); await p.locator('#close').click(); await t.until((l) => !l.panel); await page.mouse.click(...await center(t)); await t.until((l) => l.says === 'Page address copied.');
  await t('Thunder.buddy.run("settings")'); const q = await panel(page); await q.getByLabel('Size').fill('1.5'); await wait(300); assert.equal(await t('Thunder.buddy.root.querySelector(".buddy canvas").style.width'), '252px'); await shot(page, 'big');
});
await check('command center: search, keyboard, recents', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("command-center")'); let p = await panel(page); await wait(200); await shot(page, 'commands');
  await page.keyboard.type('scroll to bottom'); assert.equal(await p.locator('.cmd').first().getAttribute('data-id'), 'scroll-bottom'); await page.keyboard.press('Enter'); await t.until((l) => !l.panel);
  await page.waitForFunction(() => scrollY > 300); assert.equal((await stored()).recent[0], 'scroll-bottom');
  await t('Thunder.buddy.run("command-center")'); p = await panel(page); await page.keyboard.type('qqq'); await page.keyboard.press('Enter'); await p.getByText('Nothing matches that.').first().waitFor();
});
await check('shortcuts show, hide and never lose him; restricted pages explain themselves', async () => {
  const [page, t] = await fresh(); await sw.evaluate(() => changeSettings({ enabled: false })); await t.until((l) => !l.shown); await sw.evaluate(() => changeSettings({ enabled: true })); await t.until((l) => l.shown);
  const commands = await sw.evaluate(() => chrome.commands.getAll()); assert.equal(commands.filter((c) => c.shortcut).length, 4, JSON.stringify(commands));
  // Saved pictures are answered only to the extension's own screens, never to a page's script.
  await t('Thunder.buddy.run("screenshot")'); await t.until((l) => l.says); const { id } = (await items('shot'))[0];
  assert.equal(await t(`Promise.race([chrome.runtime.sendMessage({type:"shot",id:"${id}"}).then((r)=>r?"leaked":"refused",()=>"refused"),new Promise((r)=>setTimeout(()=>r("refused"),1500))])`), 'refused');
});
await check('first look at a page: curious; an error page: surprised; a greeting once', async () => {
  await set({ greetings: true, frequency: 'lively', personality: 'playful' }); await sw.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); delete state.lastGreeting; await chrome.storage.local.set({ state }); });
  const [page, t] = await fresh('/missing'); await t.until((l) => l.doing === 'startled', 2500, 'surprised'); 
  const l = await t.look(); assert.ok(l.says, 'greeting'); await shot(page, 'greeting'); await page.reload(); await t.until((l) => l.shown); await wait(600); assert.equal((await t.look()).says, null);
});
// --- Phase 2: backpack and tools ---
const own = async (view) => { const p = await ctx.newPage(); await p.setViewportSize({ width: 430, height: 620 }); await p.goto(`chrome-extension://${extId}/panel/panel.html#${view}`); await p.locator('body[data-ready]').waitFor(); return p; };
const clearItems = () => sw.evaluate(async () => chrome.storage.local.remove(Object.keys(await chrome.storage.local.get(null)).filter((k) => k.startsWith('item:') || k === 'collections')));
await check('backpack: save, search, sort into collections, edit, delete, survive a reload', async () => {
  await clearItems(); const [page, t] = await fresh('/?save'); await t('Thunder.buddy.run("save-page")'); await t.until((l) => l.says === 'Page saved to the backpack.');
  await t('Thunder.buddy.run("save-page")'); await t.until((l) => l.says?.startsWith('Already')); await t('Thunder.buddy.run("screenshot")'); await t.until((l) => l.says?.startsWith('Screenshot'));
  await t('Thunder.buddy.run("open-backpack")'); const p = await panel(page); await p.locator('.items > li').nth(1).waitFor(); assert.equal(await p.locator('.items > li').count(), 2);
  await p.getByRole('button', { name: 'New collection' }).click(); await p.getByLabel('Collection name').fill('Recipes'); await page.keyboard.press('Enter'); await p.getByText('Made "Recipes".').waitFor();
  const row = p.locator('li[data-kind=page]'); await row.getByLabel('Collection', { exact: true }).selectOption({ label: 'Recipes' }); await p.getByLabel('Show collection').selectOption({ label: 'Recipes' }); await p.waitForFunction(() => document.querySelectorAll('.items > li').length === 1);
  await row.getByLabel('Add a note').click(); await p.getByLabel('Note about this page').fill('Read on the train'); await p.getByText('Done').click(); await p.getByText('Read on the train').waitFor(); await row.getByText('Mark read').click(); await p.getByText('Read ✓').waitFor();
  await p.getByLabel('Show collection').selectOption(''); await p.getByLabel('Search the backpack').fill('train'); await p.waitForFunction(() => document.querySelectorAll('.items > li').length === 1); await p.getByLabel('Search the backpack').fill(''); await p.waitForFunction(() => document.querySelectorAll('.items > li').length === 2); await wait(200); await shot(page, 'backpack');
  const pic = p.locator('li[data-kind=shot]'), id = await pic.getAttribute('data-id'); await pic.getByRole('button', { name: /^Delete/ }).click(); await pic.getByText('Sure?').click(); await p.waitForFunction(() => document.querySelectorAll('.items > li').length === 1);
  assert.equal(await sw.evaluate((i) => Thunder.shots.get(i), id), undefined, 'the picture is gone too');
  await page.reload(); await t.until((l) => l.shown); await t('Thunder.buddy.run("open-backpack")'); await (await panel(page)).getByText('Read on the train').waitFor(); assert.equal((await items()).length, 1);
});
await check('text kept by hand: add, edit, copy, empty states', async () => {
  await clearItems(); const p = await own('backpack'); await p.getByRole('button', { name: 'Links' }).click(); await p.getByText('No links yet').waitFor(); await p.getByRole('button', { name: 'Text', exact: true }).click();
  await p.getByLabel('New text').fill('Kind regards'); await p.getByText('Keep text').click(); const li = p.locator('li[data-kind=snippet]'); await li.getByRole('button', { name: 'Edit' }).click(); await p.getByLabel('Text', { exact: true }).last().fill('Kindest regards'); await p.getByText('Done').click(); await li.locator('.clip').getByText('Kindest regards').waitFor();
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await li.getByRole('button', { name: 'Copy' }).click(); await p.getByText('Copied.').waitFor(); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), 'Kindest regards'); await shot(p, 'snippets'); await p.close();
});
await check('a note can be linked to its page and is found in the backpack', async () => {
  const [page, t] = await fresh('/?noted'); await openPad(page, t); const pad = await notepad(page); await pad.locator('#new').click(); await pad.locator('#title').fill('About this page'); await pad.locator('#page-tie').click(); await pad.locator('#page-link').waitFor(); await wait(600); await shot(page, 'note-page');
  const p = await own('backpack'); await p.getByRole('button', { name: 'Notes' }).click(); await p.getByLabel('Search the backpack').fill('noted'); await p.waitForFunction(() => document.querySelectorAll('.items > li').length === 1); await p.locator('li').getByText('About this page').waitFor(); await p.getByLabel('Open its page').waitFor(); await p.close();
});
await check('calculator, text tools and QR code', async () => {
  const p = await own('calculator'); await p.keyboard.type('12*3+4'); await p.keyboard.press('Enter'); assert.equal(await p.getByLabel('Sum').inputValue(), '40'); for (const k of ['÷', '8']) await p.locator('.keys').getByText(k, { exact: true }).click(); assert.equal(await p.locator('.big').textContent(), '5'); await shot(p, 'calculator');
  await p.goto(`chrome-extension://${extId}/panel/panel.html#text`); await p.getByLabel('Text', { exact: true }).fill('hello   big world'); await p.getByText('3 words').waitFor(); await p.getByText('Tidy spaces').click(); await p.getByText('UPPERCASE').click(); assert.equal(await p.getByLabel('Text', { exact: true }).inputValue(), 'HELLO BIG WORLD'); await shot(p, 'text-tools'); await p.close();
  const [page, t] = await fresh('/?qr'); await t('Thunder.buddy.run("qr-code")'); const q = await panel(page); await wait(200); assert.equal(await q.getByLabel('Address or text').inputValue(), `${URL_}/?qr`); await shot(page, 'qr');
});
await check('timer: start, pause, resume after a new page, skip to a break, finish, reset', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("timer")'); const p = await panel(page); await p.getByText('Start focus').click(); await p.getByText('Focus 1').waitFor(); await t.until((l) => l.doing === 'read'); await wait(1900); assert.match(await p.locator('.big').textContent(), /^24:5\d$/); await shot(page, 'timer');
  await p.getByText('Pause').click(); await p.getByText('paused').waitFor(); const left = (await stored()).focus.pausedLeft; await t.until((l) => l.doing !== 'read'); await page.goto(`${URL_}/?later`); await t.until((l) => l.shown); assert.equal((await stored()).focus.pausedLeft, left); assert.deepEqual(await sw.evaluate(() => chrome.alarms.get('focus').then((a) => a ?? null)), null);
  await t('Thunder.buddy.run("toggle-timer")'); await t.until((l) => l.doing === 'read'); assert.ok(await sw.evaluate(() => chrome.alarms.get('focus')));
  await t('Thunder.buddy.run("timer")'); const q = await panel(page); await q.getByText('Skip').click(); await q.locator('p[role=status]').getByText('Short break').waitFor(); await q.locator('#close').click();
  await sw.evaluate(async () => { const { focus } = await chrome.storage.local.get('focus'); focus.endsAt = Date.now() - 10; await chrome.storage.local.set({ focus }); await checkFocus(); }); await t.until((l) => l.says === 'Break is over!'); await press(page, t, '.bubble button'); await t.until((l) => l.doing === 'read'); assert.equal((await stored()).focus.round, 2);
  await sw.evaluate(() => handlers.timer({ to: 'reset' })); await t.until((l) => l.doing !== 'read'); assert.ok(!(await stored()).focus);
});
await check('screenshots leave the panel and pet out, and wait for a preview when asked', async () => {
  await set({ shotPreview: true }); const before = (await downloads()).length; const [page, t] = await fresh(); await t('Thunder.buddy.run("command-center")'); const p = await panel(page); await page.keyboard.type('screenshot'); await page.keyboard.press('Enter'); await p.locator('canvas.shot').waitFor(); await wait(200);
  assert.equal((await downloads()).length, before); const dark = await p.locator('canvas.shot').evaluate((c) => { const d = c.getContext('2d').getImageData(c.width - 100, 14, 60, 60).data; return Math.min(...d.filter((_, i) => i % 4 === 0)); }); assert.ok(dark > 200, 'panel is in the picture');
});
// --- Phase 3: help with the page ---
const look = (page) => page.evaluate(() => ({ html: document.documentElement.outerHTML.replace(/<thunder-[^>]*>.*?<\/thunder-[^>]*>/gs, ''), sheets: document.adoptedStyleSheets.length }));
const clickText = async (page, t, label) => { const r = await t(`(()=>{const e=[...Thunder.buddy.root.querySelectorAll("button")].find((b)=>b.textContent.trim()===${JSON.stringify(label)}||b.getAttribute("aria-label")===${JSON.stringify(label)});if(!e)return null;e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); assert.ok(r, `no button ${label}`); await page.mouse.click(...r); };
await check('outline lists headings, jumps, and marks the current one', async () => {
  const [page, t] = await fresh('/article'); await t('Thunder.buddy.run("page-outline")'); await t.until((l) => l.sheet === 'outline'); assert.equal(await t('Thunder.buddy.root.querySelectorAll(".row").length'), 10); await shot(page, 'outline');
  await clickText(page, t, 'Evening'); await page.waitForFunction(() => { const r = [...document.querySelectorAll('h2')][2].getBoundingClientRect(); return r.top > -5 && r.top < 200; }); await wait(300); assert.equal(await t('Thunder.buddy.root.querySelector(".here").textContent'), 'Evening');
  await page.keyboard.press('Escape'); await t.until((l) => !l.sheet); const [p2, t2] = await fresh('/article'); await p2.evaluate(() => document.querySelectorAll('h1,h2,h3,h4').forEach((h) => h.remove())); await t2('Thunder.buddy.run("page-outline")'); assert.match((await t2.look()).says, /no headings/);
});
await check('page info counts what is there', async () => {
  const [page, t] = await fresh('/article'); await t('Thunder.buddy.run("page-info")'); await t.until((l) => l.sheet === 'info'); const dl = (await inShadow(t, 'dl')).text; assert.match(dl, /The old mill/); assert.match(dl, /localhost/); assert.match(dl, /Headings10/); assert.match(dl, /Links1, 1 to other/); assert.match(dl, /Imagesnone|Images0/); assert.match(dl, /about 2,\d\d\d/); await shot(page, 'info');
});
for (const url of ['/article', '/article?strict']) await check(`reading mode changes the page and puts it back exactly (${url})`, async () => {
  const [page, t] = await fresh(url); const before = await look(page); await t('Thunder.buddy.run("reading-mode")'); await t.until((l) => l.sheet === 'reading'); await wait(200);
  const read = () => page.evaluate(() => ({ aside: document.querySelector('#ads').getClientRects().length, size: document.querySelector('#p1').currentCSSZoom, line: parseFloat(getComputedStyle(document.querySelector('#p1')).lineHeight) / parseFloat(getComputedStyle(document.querySelector('#p1')).fontSize), bg: getComputedStyle(document.querySelector('#p1')).backgroundColor, wide: document.documentElement.scrollWidth <= innerWidth && document.querySelector('#p1').getBoundingClientRect().left >= 20 }));
  let r = await read(); assert.equal(r.aside, 0); assert.ok(Math.abs(r.size - 1.15) < 0.01 && Math.abs(r.line - 1.7) < 0.05 && r.wide, JSON.stringify(r)); await clickText(page, t, 'Text size: more'); await clickText(page, t, 'Sepia'); r = await read(); assert.ok(Math.abs(r.size - 1.25) < 0.01); assert.equal(r.bg, 'rgb(246, 236, 214)');
  await clickText(page, t, 'Focus on one paragraph'); await wait(300); await shot(page, 'reading'); await clickText(page, t, 'Hide distractions'); assert.equal((await read()).aside, 1); await clickText(page, t, 'Back to normal'); assert.deepEqual(await look(page), before); assert.equal((await t.look()).sheet, null);
});
await check('inspector describes an element, holds it, and keeps clicks from the page', async () => {
  const [page, t] = await fresh('/article'); await t('Thunder.buddy.run("inspect-element")'); await page.evaluate(() => document.querySelector('.wrap').style.setProperty('margin-top', '260px')); const b = await page.locator('#buy').boundingBox(); await page.mouse.move(b.x - 60, b.y + 100); await page.mouse.move(b.x + 5, b.y + 5); await wait(100);
  let text = (await inShadow(t, '.sheet')).text; assert.match(text, /button#buy/); assert.match(text, /border-radius6px/); await page.mouse.click(b.x + 5, b.y + 5); await page.mouse.move(100, 500); await wait(100); assert.match((await inShadow(t, '.sheet')).text, /button#buy/); assert.equal(await page.evaluate(() => clicks), 0); await shot(page, 'inspect');
  await page.keyboard.press('Escape'); await t.until((l) => !l.sheet); await page.mouse.click(b.x + 5, b.y + 5); assert.equal(await page.evaluate(() => clicks), 1);
});
await check('selected text: count, save, note twice, look up; never in text boxes; can be off', async () => {
  await clearItems(); const [page, t] = await fresh('/article?sel'); const p = await page.locator('#p1').boundingBox(); const pick = async (x = 130) => { await page.evaluate(() => getSelection().removeAllRanges()); await page.mouse.move(p.x + 2, p.y + 8); await page.mouse.down(); await page.mouse.move(p.x + x, p.y + 8, { steps: 5 }); await page.mouse.up(); await wait(120); };
  await pick(); await shot(page, 'selection'); assert.ok(await inShadow(t, '.bar')); await clickText(page, t, 'Count'); assert.match((await t.look()).says, /^\d+ words, \d+ characters/); assert.ok(!await inShadow(t, '.bar'));
  await pick(); await clickText(page, t, 'Save'); await t.until((l) => l.says?.startsWith('Text saved')); assert.match((await items('snippet'))[0].text, /^The river/); await pick(); await clickText(page, t, 'Note'); await t.until((l) => l.says === 'New note made.'); await pick(); await clickText(page, t, 'Note'); await t.until((l) => l.says?.startsWith('Added'));
  const note = Object.values(await stored()).find((n) => n?.url?.endsWith('/article?sel') && n.checklist); assert.equal(note.body.match(/The river/g).length, 2);
  // Only the address is checked; nothing is sent from a test.
  await sw.evaluate(() => { globalThis.opened = []; globalThis.realCreate = chrome.tabs.create; chrome.tabs.create = async (o) => { opened.push(o.url); }; });
  await page.mouse.dblclick(p.x + 45, p.y + 8); await wait(150); await clickText(page, t, 'Define'); await wait(100); await pick(); await clickText(page, t, 'Translate'); await wait(200); const urls = await sw.evaluate(() => { chrome.tabs.create = realCreate; return opened; });
  assert.equal(urls[0], 'https://en.wiktionary.org/wiki/river'); assert.match(urls[1], /^https:\/\/translate\.google\.com\/\?sl=auto&tl=en&op=translate&text=The%20river/);
  await set({ selectionBar: false }); await wait(150); await pick(); assert.ok(!await inShadow(t, '.bar')); await set(); const [p2, t2] = await fresh(); await p2.locator('#field').fill('some words here'); await p2.locator('#field').dblclick(); await wait(150); assert.ok(!await inShadow(t2, '.bar'));
});
await check('reading progress, link preview when on, and the way back to where reading stopped', async () => {
  await set({ linkPreview: true, rememberScroll: true }); const [page, t] = await fresh('/article?long'); await page.locator('#out').hover(); await wait(700); assert.match((await inShadow(t, '.chip')).text, /127\.0\.0\.1 \(not secure\)/); await shot(page, 'chip');
  await page.mouse.move(600, 600); await page.mouse.wheel(0, 1500); await wait(500); assert.ok((await inShadow(t, '.progress i')).w > 200); await page.goto(`${URL_}/?elsewhere`); await wait(300); await page.goto(`${URL_}/article?long`); await t.until((l) => l.says?.startsWith('Pick up'), 4000); assert.equal(await page.evaluate(() => scrollY), 0); await press(page, t, '.bubble button'); await page.waitForFunction(() => scrollY > 1200);
  await set(); await page.goto(`${URL_}/article?quiet`); await t.until((l) => l.shown); await page.locator('#out').hover(); await wait(700); assert.ok(!await inShadow(t, '.chip'));
});
// --- Phase 4: personality and looks ---
await check('hats: worn on the page, day and night, and earned ones appear', async () => {
  const [page, t] = await fresh(); await sw.evaluate(() => chrome.storage.local.remove('progress')); const look = { hat: 'beanie', scale: 1, opacity: 1, nightClothes: true }; await set({ look, quiet: true }); await wait(300);
  const red = () => t('(()=>{const c=Thunder.buddy.root.querySelector(".buddy canvas"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]===224&&d[i+1]===72&&d[i+2]===90)n++;return n})()'); assert.ok(await red() > 10); await shot(page, 'hat');
  await set({ look: { ...look, hat: 'none' }, quiet: true }); await wait(300); assert.equal(await red(), 0);
  let p = await own('settings'); const crown = async () => { const w = await own('wardrobe'); await w.locator('[data-wear=party]').waitFor(); const open = await w.locator('[data-wear=party]').isEnabled(); await w.close(); return open; }; assert.equal(await crown(), false);
  for (let i = 0; i < 5; i++) await sw.evaluate(() => award('save')); assert.equal(await crown(), true); await p.getByLabel('Buddy', { exact: true }).selectOption('mochi'); await t.until((l) => l.name === 'Mochi'); await p.close();
});
await check('achievements and photo booth', async () => {
  await sw.evaluate(async () => { await chrome.storage.local.remove('progress'); await award('screenshot'); await award('focus'); }); const p = await own('achievements'); await p.getByText('Level 2').waitFor(); assert.equal(await p.locator('li[data-done=true]:not([data-task])').count(), 2); await shot(p, 'achievements'); await p.getByRole('button', { name: 'Wear', exact: true }).first().click(); await wait(200); assert.ok(['beret', 'headphones'].includes((await stored()).settings.look.hat));
  await p.goto(`chrome-extension://${extId}/panel/panel.html#photo`); await p.getByLabel('Pose').selectOption('dance'); await p.getByLabel('Background').selectOption('Night'); await wait(200); await shot(p, 'photo'); const got = p.waitForEvent('download'); await p.getByText('Save photo').click(); assert.equal((await got).suggestedFilename(), 'Thunder photo.png'); await p.close();
});
await check('personalities change how he behaves; repeated clicks make him playful', async () => {
  await set({ gestures: { click: 'show-time' }, frequency: 'normal' }); const [page, t] = await fresh(); const c = await center(t); for (let i = 0; i < 4; i++) { await page.mouse.click(...c); await wait(450); } await t.until((l) => ['signature', 'flip', 'giggle'].includes(l.doing), 3000, 'playful');
  await set({ personality: 'sleepy' }); await page.reload(); await t.until((l) => l.shown && l.doing === 'idle'); assert.equal(await t('Thunder.tuning({personality:"sleepy",frequency:"normal"}).sleepAfter'), 25000); const t0 = Date.now(); await t.skip(27000); await t.until((l) => ['yawn', 'sleep'].includes(l.doing), 9000, 'sleepy'); assert.ok(Date.now() - t0 < 10000);
});
await check('sound stays off until asked for, and stops when turned off', async () => {
  await fresh(); const page = ctx.pages().at(-1); const [p2, t] = await fresh(); await t('globalThis.made=0;globalThis.RealAudio=AudioContext;globalThis.AudioContext=class extends RealAudio{constructor(){super();made++;globalThis.last=this}};1'); await p2.mouse.click(200, 300);
  await t('Thunder.buddy.run("pat")'); await wait(100); assert.equal(await t('made'), 0); await set({ sound: true }); await wait(150); await t('Thunder.buddy.run("pat")'); await wait(100); assert.equal(await t('made'), 1); await set(); await wait(200); assert.equal(await t('last.state'), 'closed');
});
await check('dark colours, and reduced motion holds still', async () => {
  await set({ theme: 'dark' }); const [page, t] = await fresh(); await page.emulateMedia({ reducedMotion: 'reduce' }); await t('Thunder.buddy.run("menu")'); await wait(250); await shot(page, 'menu-dark'); await page.keyboard.press('Escape'); await t('Thunder.buddy.run("open-backpack")'); const p = await panel(page); assert.ok(await p.evaluate(() => document.documentElement.classList.contains('dark'))); await wait(200); await shot(page, 'panel-dark');
});
// --- Phase 5: tabs, reminders and safety ---
await check('tabs: find, switch, close duplicates but not pinned ones, group, save and rename a set', async () => {
  for (const p of ctx.pages().slice(1)) await p.close(); const [page] = await fresh('/?first'); for (const u of ['/?dup', '/?dup', '/article?tabs']) { const p = await ctx.newPage(); await p.goto(URL_ + u); } const pinned = await ctx.newPage(); await pinned.goto(`${URL_}/?dup`); await sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true }); await chrome.tabs.update(t.id, { pinned: true }); });
  const urls = () => sw.evaluate(async () => (await chrome.tabs.query({})).map((t) => t.url)); const p = await own('tabs'); await p.getByLabel('Find an open tab').fill('old mill'); await p.waitForFunction(() => document.querySelectorAll('.items')[0].children.length === 1); await p.getByLabel('Find an open tab').fill(''); await p.getByText('Close 2 duplicates').click(); await p.getByText('No duplicates').waitFor(); assert.equal((await urls()).filter((u) => u?.endsWith('?dup')).length, 1); assert.ok(await sw.evaluate(async () => (await chrome.tabs.query({ pinned: true })).length === 1));
  await p.getByText('Group by website').click(); await p.getByText('Made 1 group.').waitFor(); await p.getByRole('button', { name: 'Save these tabs' }).click(); const name = p.getByLabel('Name of this set'); await name.fill('Mill research'); await name.press('Tab'); await wait(300); const { sessions } = await stored(); assert.equal(sessions[0].name, 'Mill research'); assert.ok(sessions[0].tabs.length >= 3); await shot(p, 'tabs');
  await p.getByLabel('Find an open tab').fill('?first'); await p.waitForFunction(() => document.querySelectorAll('.items')[0].children.length === 1); await p.getByText('Go', { exact: true }).click(); await wait(300); assert.ok(await sw.evaluate(async () => (await chrome.tabs.query({ active: true })).some((t) => t.url?.endsWith('?first')))); assert.ok(page); await p.close();
});
await check('a saved page can be a favourite and set a reminder that finds it again', async () => {
  await clearItems(); const [page, t] = await fresh('/article?later'); await t('Thunder.buddy.run("save-page")'); await t.until((l) => l.says?.startsWith('Page saved')); await t('Thunder.buddy.run("open-backpack")'); const p = await panel(page); await p.getByLabel('Remind me').selectOption('in 2h'); await p.getByText('I will remind you').waitFor(); await wait(400);
  const all = Object.entries(await stored()), r = all.find(([k, v]) => k.startsWith('reminder:') && /old mill/.test(v.text))[1]; assert.ok(Math.abs(r.dueAt - Date.now() - 7200000) < 70000); assert.ok(all.find(([k]) => k === `note:${r.noteId}`)[1].url.endsWith('?later'));
  await p.locator('li[data-kind=page]').getByLabel('Favourite').click(); const q = await own('tabs'); await q.locator('button').filter({ hasText: 'The old mill' }).waitFor(); await q.close();
});
await check('a page that forbids frames opens the panel in its own window, which still works on the page', async () => {
  const [page, t] = await fresh('/isolated'); const popup = ctx.waitForEvent('page'); await t('Thunder.buddy.run("command-center")'); const p = await popup; await p.locator('body[data-ready]').waitFor(); await p.keyboard.type('page outline'); await p.keyboard.press('Enter'); await t.until((l) => l.sheet === 'outline'); await p.close(); assert.ok(page);
});
await check('Chrome\'s own pages: commands explain, nothing breaks', async () => {
  const other = await ctx.newPage(); await other.goto('chrome://version'); const p = await own('commands'); await p.keyboard.type('reading mode'); await p.keyboard.press('Enter'); await p.getByText(/cannot work on this page/).waitFor(); await p.close(); await other.close();
  const [page, t] = await fresh(); await t('Thunder.buddy.run("reading-mode")'); assert.match((await t.look()).says, /not enough text/); assert.ok(page);
});
await check('no errors, one copy of everything, quiet when idle, nothing sent anywhere', async () => {
  const seen = [], page = await ctx.newPage(); page.on('pageerror', (e) => seen.push(e.message)); page.on('console', (m) => m.type() === 'error' && seen.push(`${m.text()} ${m.location().url}`)); const asked = []; ctx.on('request', (r) => { if (!r.url().startsWith(URL_) && /^https?:/.test(r.url())) asked.push(r.url()); });
  await page.close(); const [p, t] = await fresh('/article?clean'); p.on('pageerror', (e) => seen.push(e.message)); p.on('console', (m) => m.type() === 'error' && seen.push(`${m.text()} ${m.location().url}`));
  for (const id of ['menu', 'tools-menu', 'pet-menu', 'page-outline', 'page-info', 'inspect-element', 'inspect-element', 'reading-mode', 'reading-mode', 'save-page', 'screenshot', 'open-notes', 'open-notes', 'open-backpack', 'settings', 'calculator', 'text-tools', 'qr-code', 'tabs', 'timer', 'wardrobe', 'photo', 'achievements', 'guide', 'command-center', 'scroll-bottom', 'scroll-top', 'show-time', 'pat', 'tricks-menu', 'wave', 'flip', 'ball', 'sing', 'snack', 'exercise', 'peekaboo', 'dance', 'signature', 'games-menu', 'game-catch', 'game-hide', 'game-copy', 'game-rps', 'game-oxo', 'come-down']) { await t(`Thunder.buddy.run(${JSON.stringify(id)})`); await wait(60); }
  await wait(600); assert.deepEqual(seen, []); assert.deepEqual(asked, []); assert.equal(await p.evaluate(() => [...document.documentElement.children].filter((e) => !['HEAD', 'BODY'].includes(e.tagName)).length), 1); assert.ok(await t('Thunder.buddy.root.querySelectorAll("iframe").length') <= 2);
});
await check('touch: tap opens the menu, holding opens tools, dragging moves him', async () => {
  await set({ putDown: 'stay' }); const [page, t] = await fresh(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true }); const [x, y] = await center(t);
  const touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.length ? [{ x: p[0], y: p[1] }] : [] });
  await touch('touchStart', x, y); await touch('touchEnd'); await t.until((l) => l.menu); assert.equal(await t('Thunder.buddy.root.querySelector(".menu:not(.bye)").dataset.name'), 'menu'); await page.keyboard.press('Escape'); await wait(400);
  await touch('touchStart', x, y); await wait(700); assert.equal(await t('Thunder.buddy.root.querySelector(".menu:not(.bye)")?.dataset.name'), 'tools-menu'); await touch('touchEnd'); await page.keyboard.press('Escape'); await wait(400);
  await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x + (600 - x) * i / 8, y + (300 - y) * i / 8); await wait(20); } await wait(150); await touch('touchEnd'); const l = await t.until((l) => l.pin); assert.ok(Math.abs(l.x - 600) < 8, `x ${l.x}`);
});
await check('each keyboard shortcut does its job', async () => {
  const [page, t] = await fresh(); const press_ = (c) => sw.evaluate((c) => chrome.commands.onCommand.dispatch(c), c);
  await press_('toggle-pet'); await t.until((l) => !l.shown); await press_('toggle-pet'); await t.until((l) => l.shown); await press_('command-center'); await t.until((l) => l.panel); await press_('toggle-notepad'); await t.until((l) => l.notepad); const n = (await items('shot')).length; await press_('screenshot'); for (let i = 0; i < 40 && (await items('shot')).length === n; i++) await wait(100); assert.equal((await items('shot')).length, n + 1); assert.ok(page);
});
await check('wardrobe: try things on, colour them, be surprised, take it all off', async () => {
  const [page, t] = await fresh(); await set({ quiet: true }); await t('Thunder.buddy.run("wardrobe")'); const p = await panel(page); await p.locator('[data-wear=wizard]').waitFor(); await wait(200); await shot(page, 'wardrobe'); const look = async () => (await stored()).settings.look;
  const picture = () => t('Thunder.buddy.root.querySelector(".buddy canvas").toDataURL()'), count = async (r, g, b) => t(`(()=>{const c=Thunder.buddy.root.querySelector(".buddy canvas"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]===${r}&&d[i+1]===${g}&&d[i+2]===${b})n++;return n})()`);
  await p.locator('[data-wear=wizard]').click(); await wait(250); assert.equal((await look()).hat, 'wizard'); assert.ok(await p.locator('[data-wear=wizard]').evaluate((e) => e === document.activeElement), 'keyboard stays put');
  await p.locator('[data-tab=clothes]').click(); await p.locator('[data-wear=raincoat]').click(); await wait(300); const yellow = await count(255, 216, 74); await p.locator('[data-tint=teal]').click(); await wait(300); assert.equal((await look()).tints.clothes, 'teal'); assert.ok(await count(63, 181, 170) > 15); assert.ok(await count(255, 216, 74) < yellow); assert.equal((await look()).hat, 'wizard');
  await p.locator('[data-tab=back]').click(); await p.locator('[data-wear=cape]').click(); await p.locator('[data-tab=face]').click(); await p.locator('[data-wear=round]').click(); await wait(200); assert.ok((await p.locator('.mirror').getAttribute('aria-label')).includes('wizard hat, raincoat, round glasses, cape')); await shot(page, 'dressed');
  await p.getByText('Surprise me').click(); await wait(200); const a = await look(); await p.getByText('Surprise me').click(); await wait(200); assert.notDeepEqual(await look(), a); await p.getByText('Take it all off').click(); await wait(200); const l = await look(); assert.deepEqual([l.hat, l.clothes, l.neck, l.face, l.back, l.tints], ['none', 'none', 'own', 'none', 'none', {}]); assert.equal(l.scale, 1);
});
await check('every item can be seen on every character, and never breaks a pose', async () => {
  const p = await own('wardrobe');
  const bad = await p.evaluate(async () => {
    const T = Thunder, bad = [], c = document.createElement('canvas');
    for (const id of await (await fetch('../characters/index.json')).json()) {
      const pack = await T.loadPack((f) => `../characters/${id}/${f}`), s = T.createSprite(c, pack), g = c.getContext('2d', { willReadFrequently: true });
      const pixels = (animation, look, frame = 0) => { s.draw({ animation, time: 0, frame, still: true, facing: 1, text: '', look }); return g.getImageData(0, 0, c.width, c.height).data; };
      const base = pixels('sit', {}), plain = pixels('idle', {});
      for (const [slot, [, items]] of Object.entries(T.SLOTS)) for (const item of Object.keys(items)) {
        if (item === T.EMPTY[slot] || (id === 'thunder' && item === 'bare')) continue;
        for (const [pose, from] of [['sit', base], ['idle', plain]]) { const now = pixels(pose, { [slot]: item }); let n = 0; for (let i = 0; i < now.length; i += 4) if (now[i] !== from[i] || now[i + 1] !== from[i + 1] || now[i + 2] !== from[i + 2] || now[i + 3] !== from[i + 3]) n++; if (n < 8) bad.push(`${id} ${pose} ${item} ${n}`); }
      }
      const full = { hat: 'crown', clothes: 'dots', neck: 'scarf', face: 'round', back: 'angel' };
      for (const [name, a] of Object.entries(pack.animations)) a.frames.forEach((_, i) => { try { pixels(name, full, i); } catch (e) { bad.push(`${id} ${name} ${i} ${e.message}`); } });
      try { pixels('idle', { hat: 'gone', clothes: 'toString', neck: 3, tints: { clothes: 'plaid' } }); } catch (e) { bad.push(`${id} unknown ${e.message}`); }
    }
    return bad;
  }); assert.deepEqual(bad, []); await p.close();
});
// --- Tricks, hovering, sounds and reactions ---
// Everything earned already, so no celebration cuts in.
const settled = () => sw.evaluate(() => { const p = Thunder.today({ xp: 10010, done: Thunder.ACHIEVEMENTS.map((a) => a.id) }); p.day.tasks = []; return chrome.storage.local.set({ progress: p }); });
await check('tricks: from the menu, by command, dressed up, then back to normal', async () => {
  await settled();
  await set({ look: { hat: 'wizard', clothes: 'raincoat', neck: 'bandana', face: 'round', back: 'cape' }, characterId: 'maple' }); const [page, t] = await fresh(); await t('Thunder.buddy.run("pet-menu")'); await wait(200); await press(page, t, '[data-id=tricks-menu]'); await wait(250); await shot(page, 'tricks-menu'); assert.equal(await t('Thunder.buddy.root.querySelector(".menu").dataset.name'), 'tricks-menu');
  await press(page, t, '[data-id=flip]'); await t.until((l) => l.doing === 'flip'); await wait(420); await shot(page, 'flip'); await t.until((l) => l.doing === 'idle', 4000);
  for (const a of ['wave', 'ball', 'sing', 'snack', 'exercise', 'peekaboo']) { await t(`Thunder.buddy.run("${a}")`); await t.until((l) => l.doing === a, 2000, a); await wait(300); await shot(page, `trick-${a}`); } await t.until((l) => l.doing === 'idle', 5000);
});
await check('hovering: lights up, shows the name, stops cleanly, and can be changed or switched off', async () => {
  const [page, t] = await fresh(); const filter = () => t('getComputedStyle(Thunder.buddy.root.querySelector(".buddy canvas")).filter'); await page.mouse.move(20, 20); await wait(150); assert.equal(await filter(), 'none');
  await page.mouse.move(...await center(t), { steps: 12 }); await t.until((l) => l.hover); assert.match(await filter(), /drop-shadow/); await t.until((l) => l.tag === 'Thunder'); await shot(page, 'hover');
  await page.mouse.down(); await page.mouse.up(); await t.until((l) => l.menu); assert.equal((await t.look()).tag, null); await page.keyboard.press('Escape'); await page.mouse.move(20, 20, { steps: 12 }); await t.until((l) => !l.hover && !l.tag); assert.equal(await filter(), 'none');
  await set({ hover: 'none', nameTag: false }); await page.mouse.move(...await center(t), { steps: 12 }); await t.until((l) => l.hover); await wait(900); assert.equal((await t.look()).tag, null); assert.equal(await filter(), 'none'); await page.mouse.move(20, 20);
  await set({ hover: 'sparkle' }); await wait(150); await page.mouse.move(...await center(t), { steps: 12 }); await wait(700); await shot(page, 'sparkle');
});
await check('reactions: shaken, offline and online, copying, music, and none of it in someone\'s way', async () => {
  await set({ frequency: 'normal', quiet: true, putDown: 'stay' }); const [page, t] = await fresh(); const c = await center(t);
  await page.mouse.move(...c); await page.mouse.down(); for (let i = 0; i < 9; i++) await page.mouse.move(c[0] + (i % 2 ? -110 : -10), c[1] - 200, { steps: 4 }); await wait(120); await page.mouse.up(); await t.until((l) => l.doing === 'dizzy'); await wait(200); await shot(page, 'dizzy'); await t.until((l) => l.doing !== 'dizzy', 4000); await page.mouse.move(20, 20);
  await ctx.setOffline(true); await t.until((l) => l.says?.includes('went away') && l.doing === 'startled'); await ctx.setOffline(false); await t.until((l) => l.says?.includes('back online') && l.doing === 'clap'); await t('Thunder.buddy.ui.hush()'); await t.until((l) => !['clap', 'startled'].includes(l.doing));
  await page.evaluate(() => getSelection().selectAllChildren(document.querySelector('h1'))); const sometimes = async (again, act) => { for (let i = 0; i < 25; i++) { await again(); if (await t.until((l) => l.doing === act, 500).catch(() => null)) return; } throw new Error(`never answered with ${act}`); }; await sometimes(() => page.keyboard.press('Control+c'), 'clap'); await t.until((l) => l.doing !== 'clap');
  await page.evaluate(async () => { const n = 8000 * 12, b = new DataView(new ArrayBuffer(44 + n)), s = (at, v) => [...v].forEach((x, i) => b.setUint8(at + i, x.charCodeAt())); s(0, 'RIFF'); b.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); s(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); const a = document.createElement('audio'); a.src = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); document.body.append(a); window.tune = a; }); let sang = null; for (let i = 0; i < 10 && !sang; i++) { await page.evaluate(async () => { tune.pause(); await tune.play(); }); sang = await t.until((l) => ['sing', 'dance'].includes(l.doing), 500).catch(() => null); } assert.ok(sang, 'answers music'); await page.evaluate(() => tune.pause());
  await openPad(page, t).catch(() => {}); if (!(await t.look()).notepad) await t('Thunder.buddy.run("open-notes")'); await t.until((l) => l.notepad); await t.until((l) => l.doing === 'notepad', 6000);
});
await check('sounds: tricks and voices when asked, random antics silent unless wanted, off means off', async () => {
  await settled();
  const [page, t] = await fresh(); await page.mouse.click(300, 60); await t('globalThis.made=0;for(const C of [OscillatorNode,AudioBufferSourceNode]){const s=C.prototype.start;C.prototype.start=function(...a){made++;return s.apply(this,a)}}'); const made = () => t('made'), zero = () => t('made=0');
  await t('Thunder.buddy.run("sing")'); await wait(200); assert.equal(await made(), 0); await set({ sound: true }); await wait(150); await t('Thunder.buddy.run("sing")'); await wait(200); await t('Thunder.buddy.run("snack")'); await wait(200); assert.ok(await made() > 5, String(await made()));
  await t.until((l) => l.doing === 'idle', 5000); await wait(2600); await zero(); await t.send('start', { activity: 'sing' }); await t.until((l) => l.doing === 'sing'); await wait(150); assert.equal(await made(), 0); await t.send('arrived'); await t.until((l) => l.doing === 'idle'); await set({ sound: true, soloSound: true }); await wait(150); await t.send('start', { activity: 'sing' }); await t.until((l) => l.doing === 'sing'); await wait(150); assert.ok(await made() > 3); await t.send('arrived'); await wait(200);
  await set(); await wait(150); await zero(); await t('Thunder.buddy.run("wave")'); await wait(200); assert.equal(await made(), 0);
});
// --- Games and rewards ---
const G = 'Thunder.buddy.games.now()', stage = (t, sel) => t(`(()=>{const e=Thunder.buddy.root.querySelector(${JSON.stringify(sel)});return e?e.textContent:null})()`);
const over = (t, ms = 9000) => t.until((l) => l.game, 100).then(async () => { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) if (await stage(t, '.end strong')) return stage(t, '.end strong'); throw new Error('the game never ended'); });
const keep = (p) => sw.evaluate((progress) => chrome.storage.local.set({ progress }), p);
await check('games menu; catch the treats by mouse and by keys, keys stay out of the page, Escape gives everything back', async () => {
  await set({ putDown: 'stay', look: { hat: 'wizard', back: 'cape' } }); const [page, t] = await fresh(); await sw.evaluate(() => changeState((s) => { s.pin = null; })); await page.locator('#field').focus(); const before = await t.look();
  await t('Thunder.buddy.run("games-menu")'); await wait(250); await shot(page, 'games-menu'); await press(page, t, '[data-id=game-catch]'); await t.until((l) => l.game === 'catch'); await wait(300);
  await page.mouse.move(300, 500); await t.until((l) => Math.abs(l.x - 300) < 12); await page.keyboard.down('ArrowRight'); await t.until((l) => l.x > 400); await page.keyboard.up('ArrowRight');
  await page.keyboard.type('hello'); await page.keyboard.press('Space'); assert.equal(await page.locator('#field').inputValue(), ''); const y = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 400); await wait(150); assert.equal(await page.evaluate(() => scrollY), y);
  for (let i = 0; i < 90 && await t(`${G}.rules.score`) < 3; i++) { const x = await t(`(()=>{const i=${G}.rules.items.filter(i=>i.kind!=='sock').sort((a,b)=>b.y-a.y)[0];return i?i.x:null})()`); if (x) await page.mouse.move(x, 500); await wait(200); } assert.ok(await t(`${G}.rules.score`) >= 1); await shot(page, 'catch');
  await page.keyboard.press('Escape'); await t.until((l) => !l.game && l.doing === 'idle'); const after = await t.look(); assert.ok(Math.abs(after.x - before.x) < 2 && after.y === before.y && after.support === before.support); assert.equal(await page.evaluate(() => document.activeElement.id), 'field'); await page.keyboard.type('x'); assert.equal(await page.locator('#field').inputValue(), 'x');
});
await check('catch ends by itself, says the score, counts it once, and can be played again', async () => {
  await sw.evaluate(() => chrome.storage.local.remove('progress')); const [page, t] = await fresh(); await t('Thunder.buddy.run("game-catch")'); await t(`${G}.rules.score=17;${G}.rules.left=200;1`); assert.match(await over(t), /What a catch/); await wait(200); await shot(page, 'game-end'); const p = (await stored()).progress; assert.equal(p.counts.game, 1); assert.ok(p.counts.treats >= 17); assert.ok(p.done.includes('player')); assert.match(await stage(t, '.end p'), /best/);
  await page.keyboard.press('Enter'); await t.until((l) => l.game === 'catch'); assert.equal(await t(`${G}.rules.score`), 0); await page.keyboard.press('Escape'); await t.until((l) => l.says?.includes('Player two'), 6000);
});
await check('hide and seek: on things in the page, found by clicking, and by keyboard, with nothing left behind', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("game-hide")'); await wait(400); await shot(page, 'hide-shut'); assert.ok(await t(`${G}.spots.filter((s) => !s.wall).length`) >= 4);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 80 && !await t('!!Thunder.buddy.root.querySelector("[data-here=true]")'); i++) await wait(60); await wait(250); await shot(page, `hide-${r}`);
    const b = await inShadow(t, '[data-here=true]'); assert.ok(b.x >= -1 && b.y >= 0 && b.x + b.w <= 1201 && b.y + b.h <= 801, JSON.stringify(b)); if (r === 0) await page.mouse.click(600, 90);
    if (r < 2) await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); else for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await t('Thunder.buddy.root.activeElement?.dataset.here') === 'true') { await page.keyboard.press('Enter'); break; } }
    if (r === 0) { await wait(200); await shot(page, 'hide-found'); }
  }
  assert.match(await over(t), /found them/); assert.match(await stage(t, '.end p'), /1 wrong guess/); assert.equal((await stored()).progress.counts.found, 3); await page.keyboard.press('Escape'); await t.until((l) => !l.game); assert.equal(await t('Thunder.buddy.root.querySelector(".buddy").style.clipPath'), '');
});
await check('copy me: watch, copy, one forgiven mistake, then the end', async () => {
  const [page, t] = await fresh(); await t('Thunder.buddy.run("game-copy")'); const mine = async () => { for (let i = 0; i < 90 && !await t(`${G}.mine`); i++) await wait(50); };
  await wait(1250); await shot(page, 'copy'); await mine(); await page.keyboard.press(String(await t(`${G}.rules.list[0]`) + 1)); for (let i = 0; i < 60 && await t(`${G}.rules.list.length`) < 2; i++) await wait(50); await wait(300); await mine();
  for (const m of await t(`${G}.rules.list`)) { await press(page, t, `[data-move="${m}"]`); await wait(60); } for (let i = 0; i < 60 && await t(`${G}.rules.list.length`) < 3; i++) await wait(50); await wait(300);
  for (let i = 0; i < 2; i++) { await mine(); await page.keyboard.press(String((await t(`${G}.rules.list[0]`) + 1) % 4 + 1)); await wait(1300); } await over(t); assert.match(await stage(t, '.end p'), /copied 2 rounds/); await shot(page, 'game-lost'); assert.equal((await stored()).progress.best.copy >= 2, true);
});
await check('rock, paper, scissors and tic-tac-toe can be played to the end', async () => {
  const [page, t] = await fresh(); await t('Math.random=()=>0.99;Thunder.buddy.run("game-rps")'); await wait(200);
  for (let i = 0; i < 3; i++) { await t('new Promise(r=>{const f=()=>Thunder.buddy.root.querySelector("[data-hand=rock]:not(:disabled)")?r(1):setTimeout(f,40);f()})'); await page.keyboard.press('1'); if (!i) { await wait(1200); await shot(page, 'rps'); } } assert.equal(await over(t), 'You win!'); assert.match(await stage(t, '.end p'), /3 to 0/);
  await page.keyboard.press('Escape'); await t('Thunder.buddy.run("game-oxo")');
  for (let i = 0; i < 6 && !await stage(t, '.end strong'); i++) { await wait(1200); if (await t('!!Thunder.buddy.root.querySelector(".oxo .won")||!!Thunder.buddy.root.querySelector(".end")')) break; const n = await t('[...Thunder.buddy.root.querySelectorAll("[data-cell]")].findIndex(b=>!b.firstChild)'); if (n >= 0) await press(page, t, `[data-cell="${n}"]`); if (i === 1) await shot(page, 'oxo'); } assert.match(await over(t), /win|Nobody/);
});
await check('a game stops when the tab is left, a timer rings or the notepad opens; with reduced motion it still works', async () => {
  await set({ putDown: 'stay' }); const [page, t] = await fresh(); await sw.evaluate(() => changeState((s) => { s.pin = { x: 0.3, y: 0.5, edge: null }; })); await page.reload(); await t.until((l) => l.shown && l.pin); const was = await t.look();
  await t('Thunder.buddy.run("game-rps")'); await t.until((l) => l.game); const other = await ctx.newPage(); await other.goto(URL_); await wait(500); await other.close(); await page.bringToFront(); await t.until((l) => l.shown && !l.game && l.pin); const now = await t.look(); assert.ok(Math.abs(now.x - was.x) < 3 && Math.abs(now.y - was.y) < 3, `${now.x},${now.y}`);
  await t('Thunder.buddy.run("game-hide")'); await t.until((l) => l.game); await sw.evaluate(() => showOnPage({ type: 'timer-done', title: 'Focus time is done', worked: true, next: null })); await t.until((l) => !l.game && l.says?.startsWith('Focus time') && l.doing === 'celebrate'); await t('Thunder.buddy.run("game-oxo")'); await t.until((l) => l.game); await t('Thunder.buddy.run("open-notes")'); await t.until((l) => !l.game && l.notepad); await t('Thunder.buddy.run("open-notes")');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await t('Thunder.buddy.run("game-hide")'); await t('new Promise(r=>{const f=()=>Thunder.buddy.root.querySelector("[data-here=true]")?r(1):setTimeout(f,40);f()})'); const b = await inShadow(t, '[data-here=true]'); await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await wait(200); assert.match(await stage(t, '.hud'), /Found 1/); await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 380, height: 480 }); await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' }); await t('Thunder.buddy.run("game-oxo")'); await wait(1300); await shot(page, 'oxo-small'); const g = await inShadow(t, '.board'); assert.ok(g.x >= 0 && g.y >= 0 && g.x + g.w <= 381 && g.y + g.h <= 481, JSON.stringify(g));
});
await check('rewards screen: tasks, stamps, a present, secrets, and what is earned can be used', async () => {
  const day = await sw.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }); await keep({ since: 1, xp: 30, counts: { pet: 25, game: 3 }, done: ['friend', 'player'], finds: { Moon: 1 }, stamps: 9, presents: 0, gifts: [], best: {}, day: { key: day, tasks: ['pats', 'rps', 'save'], counts: { pet: 2 }, done: [] } });
  const [page, t] = await fresh(), p = await own('achievements'); await p.locator('[data-task=pats]').waitFor(); assert.equal(await p.locator('.card .on').count(), 9); assert.equal(await p.locator('[data-open]').count(), 0); await shot(p, 'rewards'); assert.equal(await p.getByText('???').count(), 5);
  await sw.evaluate(() => award('pet')); await p.locator('[data-open]').click(); await p.locator('[data-got]').waitFor(); await shot(p, 'rewards-present'); assert.equal(await p.locator('.card .on').count(), 0); assert.equal((await stored()).progress.gifts.length, 1);
  await p.locator('[data-id=friend]').getByRole('button').click(); await wait(200); assert.equal((await stored()).settings.look.hat, 'bow'); await p.locator('[data-id=friend]').scrollIntoViewIfNeeded(); await shot(p, 'rewards-list'); await p.close();
  await page.bringToFront(); await t('Thunder.buddy.run("tricks-menu")'); await wait(200); assert.equal(await t('Thunder.buddy.root.querySelectorAll(".menu:not(.bye) button").length'), 10); await page.keyboard.press('Escape'); await t('Thunder.buddy.run("magic")'); await t.until((l) => l.says?.startsWith('Not learned yet'));
});
await check('locked things say how to earn them; Nova is hidden, then joins', async () => {
  await sw.evaluate(() => chrome.storage.local.remove('progress')); let p = await own('settings'); const names = () => p.getByLabel('Buddy', { exact: true }).locator('option').allTextContents(); assert.equal((await names()).length, 8); assert.ok(await p.locator('option[value=hearts]').evaluate((o) => o.disabled)); await p.close();
  p = await own('photo'); assert.ok(await p.locator('option[value=Space]').evaluate((o) => o.disabled)); assert.match(await p.locator('option[value=Beach]').textContent(), /level 3/); await p.close(); p = await own('wardrobe'); await p.locator('[data-wear=cake]').waitFor(); assert.ok(await p.locator('[data-wear=cake]').isDisabled()); assert.match(await p.locator('[data-wear=detective]').textContent(), /Find your buddy/); await p.close();
  const [page, t] = await fresh(); await keep({ xp: 4000, counts: {}, finds: {}, gifts: ['scene:Candyland'], done: ['friend', 'inseparable', 'show', 'model', 'dressed', 'week', 'month', 'player', 'allround', 'regular', 'sport', 'winner', 'treats', 'found', 'memory', 'hands', 'rows', 'packed', 'library'] }); await page.reload(); await t.until((l) => l.shown); await sw.evaluate(() => award('screenshot')); await t.until((l) => l.says?.startsWith('Somebody new'), 6000); await shot(page, 'nova-news');
  p = await own('settings'); assert.equal((await names()).length, 9); await p.getByLabel('Buddy', { exact: true }).selectOption('nova'); await t.until((l) => l.name === 'Nova'); await p.close(); await t('Thunder.buddy.ui.hush();Thunder.buddy.run("signature")'); await wait(1400); await shot(page, 'nova');
  p = await ctx.newPage(); await p.setViewportSize({ width: 320, height: 640 }); await p.goto(`chrome-extension://${extId}/popup/popup.html`); await p.getByText('Nova', { exact: true }).first().waitFor(); await wait(200); await shot(p, 'popup-nova'); assert.ok(await p.evaluate(() => document.body.getBoundingClientRect().height) <= 600, String(await p.evaluate(() => document.body.getBoundingClientRect().height)));
  p = await own('photo'); for (const s of ['Beach', 'Space', 'Castle', 'Candyland']) { await p.getByLabel('Background').selectOption(s); await wait(100); await shot(p, `scene-${s}`); }
  await page.bringToFront(); await page.reload(); await t.until((l) => l.shown); assert.equal(await sw.evaluate(async () => { const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); return tell(tab.id, { type: 'chat', invite: true }); }), true); await t.until((l) => l.says?.startsWith('I am bored!')); await shot(page, 'invite'); await press(page, t, '.bubble button'); await t.until((l) => l.game);
});
// --- Cheers and questions ---
const planNow = (kind) => sw.evaluate(async (kind) => { const now = Date.now(); await chrome.storage.local.set({ chatPlan: { until: now + 1500000, list: [{ kind, at: now - 5 }, { kind: 'cheer', at: now + 600000 }] } }); await checkChat(); }, kind);
const plan_ = async () => (await stored()).chatPlan;
await check('he cheers and asks on schedule, takes answers, and can open a note for one', async () => {
  await set({ chats: true }); const [page, t] = await fresh(); await wait(300); const p0 = await plan_(); assert.deepEqual(p0.list.map((l) => l.kind).sort(), ['cheer', 'cheer', 'question']); assert.ok(await sw.evaluate(async (at) => Math.abs((await chrome.alarms.get('chat')).scheduledTime - at) < 1000, p0.list[0].at));
  const cheers = await sw.evaluate(() => Thunder.CHEERS); await planNow('cheer'); assert.ok(cheers.includes((await t.look()).says)); await wait(200); await shot(page, 'cheer'); assert.equal((await plan_()).list.length, 1); assert.ok(await sw.evaluate(async () => (await chrome.alarms.get('chat')).scheduledTime - Date.now() > 500000));
  await t('Thunder.buddy.ui.hush()'); await sw.evaluate(async () => { const i = Thunder.QUESTIONS.findIndex((q) => q.ask === 'Tea or coffee?'), j = Thunder.QUESTIONS.findIndex((q) => q.ask === 'What are you looking forward to?'), { chat } = await chrome.storage.local.get('chat'); await chrome.storage.local.set({ chat: { ...chat, question: { left: [i, j], recent: [], of: Thunder.QUESTIONS.length } } }); });
  await planNow('question'); assert.equal((await t.look()).says, 'Tea or coffee?'); await wait(200); await shot(page, 'question'); await press(page, t, '.bubble button'); await wait(100); const back = (await t.look()).says; assert.ok(back && back !== 'Tea or coffee?'); await t('Thunder.buddy.ui.hush()');
  await planNow('question'); await wait(150); await shot(page, 'question-open'); await press(page, t, '.bubble button'); const pad = await notepad(page); await pad.waitForFunction(() => document.querySelector('#title').value === 'What are you looking forward to?');
});
await check('he waits while you are busy or focusing, without using up the line, and stops when switched off', async () => {
  await set({ chats: true }); const [page, t] = await fresh(); await sw.evaluate(() => chrome.storage.local.remove('chat')); await t('Thunder.buddy.run("menu")'); await planNow('cheer'); assert.equal((await t.look()).says, null); assert.equal((await stored()).chat, undefined); assert.equal((await plan_()).list.length, 2); const gap = await sw.evaluate(async () => (await chrome.alarms.get('chat')).scheduledTime - Date.now()); assert.ok(gap > 50000 && gap < 61000, String(gap));
  await page.keyboard.press('Escape'); await wait(200); await sw.evaluate(() => handlers.timer({ to: 'start' })); await planNow('cheer'); assert.equal((await t.look()).says, null); await sw.evaluate(() => handlers.timer({ to: 'reset' })); await t.until((l) => l.doing !== 'read'); await planNow('cheer'); assert.ok((await t.look()).says);
  await set(); await wait(200); assert.equal(await plan_(), undefined); assert.ok(!await sw.evaluate(() => chrome.alarms.get('chat')));
});
await check('"Say something" works from the command center, and one of each kind is dealt once', async () => {
  const [page, t] = await fresh(); await sw.evaluate(() => chrome.storage.local.remove('chat')); await t('Thunder.buddy.run("command-center")'); await panel(page); await page.keyboard.type('motivation'); await page.keyboard.press('Enter'); await t.until((l) => l.says && !l.panel, 4000);
  const said = new Set([(await t.look()).says]); for (let i = 0; i < 25; i++) { await t('Thunder.buddy.ui.hush()'); await t('Thunder.buddy.run("talk")'); said.add((await t.look()).says); } assert.equal(said.size, 26);
});
// --- Bigger pictures, search, backup, welcome ---
const pixels = (id, points) => sw.evaluate(async ([id, points]) => { const b = await createImageBitmap(await Thunder.shots.get(id)), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); return { w: b.width, h: b.height, at: points.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].join()) }; }, [id, points]);
const band = (i) => [i * 20, 200 - i * 15, 90].join();
await check('whole page: one tall picture, bars only once, page put back; Escape stops', async () => {
  await clearItems(); const [page, t] = await fresh('/tall'); await page.evaluate(() => scrollTo(0, 500)); const before = await page.evaluate(() => document.documentElement.outerHTML.replace(/<thunder.*|<div style="all.*/s, ''));
  void t('Thunder.buddy.run("screenshot-page")').catch(() => {}); await t.until((l) => l.says?.startsWith('Taking the whole page')); await shot(page, 'whole-page'); await t.until((l) => l.says?.startsWith('Screenshot saved'), 12000);
  const [item] = await items('shot'), p = await pixels(item.id, [...Array.from({ length: 10 }, (_, i) => [600, 40 + i * 300 + 150]), [600, 10], [600, 810], [5, 70], [5, 870], [1150, 750]]);
  assert.deepEqual([p.w, p.h], [1200, 3040]); assert.deepEqual(p.at.slice(0, 10), Array.from({ length: 10 }, (_, i) => band(i))); assert.equal(p.at[10], '255,0,255'); assert.equal(p.at[11], band(2)); assert.equal(p.at[12], '255,255,0'); assert.equal(p.at[13], band(2)); assert.equal(p.at[14], band(2), 'no chat button');
  assert.equal(await page.evaluate(() => scrollY), 500); assert.equal(await page.evaluate(() => document.documentElement.outerHTML.replace(/<thunder.*|<div style="all.*/s, '')), before);
  void t('Thunder.buddy.run("screenshot-page")').catch(() => {}); await t.until((l) => l.says?.startsWith('Taking the whole page: 2')); await page.keyboard.press('Escape'); await t.until((l) => l.says?.startsWith('Stopped')); assert.equal((await items('shot')).length, 1); assert.equal(await page.evaluate(() => scrollY), 500);
});
await check('whole page where only a box scrolls, and a box drawn by hand', async () => {
  await clearItems(); const [page, t] = await fresh('/app'); await t('Thunder.buddy.run("screenshot-page")'); let [item] = await items('shot'), p = await pixels(item.id, [[300, 150], [300, 2850]]); assert.equal(p.h, 3000); assert.ok(p.w <= 1000 && p.w > 970); assert.deepEqual(p.at, [band(0), band(9)]);
  await clearItems(); void t('Thunder.buddy.run("screenshot-area")').catch(() => {}); await wait(300); await page.mouse.move(150, 250); await page.mouse.down(); await page.mouse.move(400, 350, { steps: 4 }); await shot(page, 'pick-area'); await page.mouse.up(); for (let i = 0; i < 50 && !(await items('shot')).length; i++) await wait(100);
  [item] = await items('shot'); p = await pixels(item.id, [[10, 10], [100, 20], [100, 80]]); assert.deepEqual([p.w, p.h], [250, 100]); assert.deepEqual(p.at, ['34,68,102', band(0), band(1)]);
  void t('Thunder.buddy.run("screenshot-area")').catch(() => {}); await wait(200); await page.keyboard.press('Escape'); await wait(200); assert.equal((await items('shot')).length, 1);
});
await check('search finds sums, tabs, notes and saved things, and opens them', async () => {
  await clearItems(); await sw.evaluate(async () => { const n = await notes.create(); await notes.save({ ...n, title: 'Zebra plans', body: 'Stripes to buy' }); await backpack.add({ kind: 'snippet', text: 'zebra crossing rules' }); });
  await fresh('/article?zebra'); const [page, t] = await fresh(); await t('Thunder.buddy.run("command-center")'); const p = await panel(page); await p.locator('.cmd').first().waitFor();
  await page.keyboard.type('12*7'); await p.getByText('= 84').waitFor(); await p.getByLabel('Search commands').fill('zebra'); await p.locator('[data-id=note]').waitFor(); assert.deepEqual(await p.locator('.cmd').evaluateAll((l) => l.map((e) => e.dataset.id)), ['tab', 'note', 'snippet']); await shot(page, 'search');
  await p.locator('[data-id=note]').click(); const pad = await notepad(page); await pad.waitForFunction(() => document.querySelector('#body').value === 'Stripes to buy'); await t.until((l) => !l.panel && l.notepad);
  await t('Thunder.buddy.run("command-center")'); const q = await panel(page); await q.getByLabel('Search commands').fill('zebra'); await q.locator('[data-id=tab]').click(); await wait(300); assert.ok(await sw.evaluate(async () => (await chrome.tabs.query({ active: true })).some((x) => x.url?.endsWith('?zebra'))));
});
await check('backup: everything into one file, and back again after it was all lost', async () => {
  await clearItems(); const [page, t] = await fresh('/tall'); await t('Thunder.buddy.run("screenshot")'); await sw.evaluate(async () => { const n = await notes.create(); await notes.save({ ...n, title: 'Keep me', body: 'Precious' }); await backpack.add({ kind: 'link', url: 'https://example.com/a', title: 'A link' }); await chrome.storage.local.set({ progress: { ...Thunder.today({ xp: 640 }), done: ['pats20'] } }); await changeSettings({ characterId: 'mochi', chats: false }); });
  const p = await own('settings'), had = await stored(); const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save a backup' }).click()]); assert.match(file.suggestedFilename(), /^Thunder backup \d{4}-\d\d-\d\d\.json$/); const path = await file.path(), id = (await items('shot'))[0].id;
  await sw.evaluate(async (id) => { await chrome.storage.local.clear(); await Thunder.shots.remove(id); const n = await notes.create(); await notes.save({ ...n, title: 'Written since' }); }, id); await wait(300);
  const bad = p.waitForEvent('filechooser'); await p.getByRole('button', { name: 'Bring back a backup' }).click(); await (await bad).setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await p.getByText('That is not a backup').waitFor();
  await p.getByLabel('Backup file').setInputFiles(path); await p.getByText(/1 picture/).waitFor(); await p.getByRole('button', { name: 'Bring it back' }).scrollIntoViewIfNeeded(); await shot(p, 'backup'); await p.getByRole('button', { name: 'Bring it back' }).click(); await p.getByText('Welcome back!').waitFor();
  const now = await stored(), titles = Object.entries(now).filter(([k]) => k.startsWith('note:')).map(([, n]) => n.title); assert.ok(titles.includes('Keep me') && titles.includes('Written since')); assert.equal(now.settings.characterId, 'mochi'); assert.ok(now.progress.xp >= 640); assert.deepEqual(now[`item:${id}`], had[`item:${id}`]); assert.equal((await pixels(id, [])).w, 1200); assert.ok(page); await sw.evaluate(() => chrome.storage.local.remove('progress')); await p.close();
});
await check('the welcome page: pick a friend, try things, ticks appear', async () => {
  await sw.evaluate(() => chrome.storage.local.remove('settings')); await set({ putDown: 'stay' }); const page = await ctx.newPage(), seen = []; page.on('pageerror', (e) => seen.push(e.message)); await page.goto(`chrome-extension://${extId}/welcome/welcome.html`); await page.locator('body[data-ready]').waitFor(); await page.waitForFunction(() => Thunder.buddy.look().shown && Thunder.buddy.look().support); assert.equal(await page.locator('.pick').count(), 8); await shot(page, 'welcome');
  const spot = () => page.evaluate(() => [Thunder.buddy.body.x, Thunder.buddy.body.y - 40]); await page.getByLabel('Pip').check(); await page.waitForFunction(() => Thunder.buddy.look().name === 'Pip'); assert.equal(await page.locator('#name').textContent(), 'Pip');
  await page.mouse.click(...await spot()); await page.locator('[data-step=click].on').waitFor(); await page.keyboard.press('Escape'); await wait(500); await page.mouse.click(...await spot(), { button: 'right' }); await page.locator('[data-step=right].on').waitFor(); await page.keyboard.press('Escape'); await wait(300);
  await drag(page, await spot(), [300, 400]); await page.locator('[data-step=drag].on').waitFor(); await wait(400); const [x, y] = await spot(); for (let i = 0; i < 8; i++) await page.mouse.move(x + (i % 2 ? 20 : -20), y, { steps: 4 }); await page.locator('[data-step=pet].on').waitFor(); await page.getByText('That is all you need!').waitFor(); await shot(page, 'welcome-done'); assert.deepEqual(seen, []);
});
await check('after an update, one mention of what is new, which opens the guide', async () => {
  await sw.evaluate(() => chrome.storage.local.set({ whatsNew: true })); const [page, t] = await fresh(); await t.until((l) => l.says?.startsWith('I learned some new things'), 9000); await press(page, t, '.bubble button'); const p = await panel(page); await p.getByText('One search for everything').waitFor(); await wait(200); await shot(page, 'guide'); assert.equal((await stored()).whatsNew, undefined);
});
await check('where frames are forbidden, the same small window is used again', async () => {
  const [, t] = await fresh('/isolated'); const n = () => ctx.pages().filter((p) => p.url().includes('panel.html')).length; await t('Thunder.buddy.run("settings")'); for (let i = 0; i < 40 && !n(); i++) await wait(100); await wait(500); await sw.evaluate(() => handlers['open-window']({ view: 'calculator' })); await wait(700); assert.equal(n(), 1); assert.ok(ctx.pages().some((p) => p.url().endsWith('#calculator')));
});
await finish();
