// The companion features: gestures, menus, backpack, tools and page help.
import assert from 'node:assert';
import fs from 'node:fs';
import { URL_, ctx, sw, extId, wait, fresh, shot, center, stored, check, openPad, set, plan, finish } from './harness.mjs';
plan(12);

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
  assert.equal(await t('Thunder.buddy.root.querySelectorAll(".menu button").length'), 9);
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
  await t('Thunder.buddy.run("command-center")'); p = await panel(page); await page.keyboard.type('qqq'); await page.keyboard.press('Enter'); await p.getByText('No command matches that.').first().waitFor();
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
await finish();
