// Loads the extension into Chromium and checks it on real pages. Run: npm run test:browser [screenshot folder]
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const EXT = path.resolve(import.meta.dirname, '../extension');
const SHOTS = process.argv[2];

const PAGE = `<!doctype html><title>Demo</title><style>body{font:16px system-ui;margin:0;background:#f4f1ea}main{max-width:760px;margin:0 auto;padding:130px 20px 1600px}
.card{background:#fff;border:1px solid #ccc;border-radius:8px;padding:20px;margin:90px 0 0;width:300px}.b{margin-left:380px}</style>
<main><h1>Field notes</h1><div class="card" id="one">First card</div><div class="card b" id="two">Second card<br><button>Open the second card</button></div><textarea id="field" style="width:100%;height:80px;margin-top:40px"></textarea></main>
<script>window.stolen=[];for(const t of ['keydown','keypress','input','beforeinput'])addEventListener(t,e=>stolen.push(t+(e.key||e.data)),true);</script>`;
const server = http.createServer((q, s) => {
  s.setHeader('content-type', 'text/html');
  if (q.url === '/strict') { s.setHeader('content-security-policy', "default-src 'none'; frame-src 'none'; style-src 'none'; img-src 'none'"); }
  if (q.url === '/isolated') { s.setHeader('cross-origin-embedder-policy', 'require-corp'); s.setHeader('cross-origin-opener-policy', 'same-origin'); }
  s.end(PAGE);
}).listen(0);
await new Promise((r) => server.once('listening', r));
const URL_ = `http://localhost:${server.address().port}`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'thunder-'));
const ctx = await chromium.launchPersistentContext(profile, { channel: 'chromium', viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
const sw = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker');
const extId = new URL(sw.url()).host;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs code in the extension's private world on a page.
async function inside(page) {
  const cdp = await ctx.newCDPSession(page);
  let id = null;
  cdp.on('Runtime.executionContextCreated', ({ context: c }) => { if (c.origin.startsWith('chrome-extension://') && c.auxData?.type === 'isolated') id = c.id; });
  cdp.on('Runtime.executionContextsCleared', () => { id = null; });
  await cdp.send('Runtime.enable');
  const run = async (code) => {
    for (let i = 0; !id && i < 50; i++) await wait(100);
    const r = await cdp.send('Runtime.evaluate', { expression: code, contextId: id, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  run.look = () => run('(()=>{const l=Thunder.buddy.look();return {...l,support:l.support?.id||l.support?.tagName||l.support,goal:!!l.goal,rope:!!l.goal?.rope,x:Thunder.buddy.body.x,y:Thunder.buddy.body.y}})()');
  run.until = async (test, ms = 6000, what = test) => {
    let l; for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { l = await run.look().catch(() => null); if (l && test(l)) return l; }
    throw new Error(`never happened: ${what}; last ${JSON.stringify(l)}`);
  };
  run.skip = (ms) => run(`(()=>{const p=performance; p.real??=p.now.bind(p); p.skew=(p.skew||0)+${ms}; p.now=()=>p.real()+p.skew})()`);
  run.send = (type, data) => run(`Thunder.buddy.send('${type}',${JSON.stringify(data ?? {})})`);
  return run;
}
const fresh = async (url = '/') => {
  const page = await ctx.newPage(); await page.goto(url.startsWith('/') ? URL_ + url : url);
  const t = await inside(page); await t.until((l) => l.shown && l.support); return [page, t];
};
const notepad = async (page) => {
  for (let i = 0; i < 50; i++) { const f = page.frames().find((f) => f.url().includes('notepad.html')); if (f && await f.locator('body[data-ready]').count()) return f; await wait(100); }
  throw new Error('notepad did not load');
};
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const center = async (t) => { const l = await t.look(); return [l.x, l.y - 40]; };
const stored = () => sw.evaluate(() => chrome.storage.local.get(null));
const notes = async () => Object.entries(await stored()).filter(([k]) => k.startsWith('note:')).map(([, v]) => v);

// Wait for the extension's own first-run setup.
while (!(await sw.evaluate(() => chrome.storage.local.get('state'))).state) await wait(50);

let failed = 0, index = 0;
// SHARD=1/4 runs the first quarter. Every check sets up what it needs, so parts can run side by side.
const [part, parts] = (process.env.SHARD ?? '1/1').split('/').map(Number), TOTAL = 36;
const only = process.env.ONLY;
async function check(name, fn) {
  if (Math.floor((index++ * parts) / TOTAL) !== part - 1 || (only && !name.includes(only))) return;
  try { await fn(); console.log('ok     ', name); }
  catch (e) { failed++; console.log('FAILED ', name, '\n   ', e.message.split('\n').slice(0, 4).join('\n    ')); }
  for (const p of ctx.pages().slice(1)) await p.close();
}

await check('first visit: drops in and lands', async () => {
  const [page, t] = await fresh(); const l = await t.look();
  assert.equal(l.support, 'floor'); assert.equal(l.y, 800); await shot(page, 'idle');
});
await check('climbs a page element by rope and sits on it', async () => {
  const [page, t] = await fresh();
  await t('Math.random=()=>0.5');
  const count = await t('Thunder.buddy.ledges().length'); assert.ok(count >= 3, `only ${count} ledges`);
  await t.send('start', { activity: 'climb' });
  await t.until((l) => l.rope, 25000, 'rope'); await wait(600); await shot(page, 'climb');
  const l = await t.until((l) => l.doing === 'sit' && l.support !== 'floor', 15000, 'sitting on a ledge');
  await shot(page, 'sit');
  // Scrolling carries him with the element.
  await page.mouse.wheel(0, 40); await wait(400);
  const after = await t.look(); assert.ok(Math.abs(l.y - after.y - 40) < 3, `${l.y} -> ${after.y}`);
  // Scroll it right off the top: he falls and lands.
  await page.mouse.wheel(0, 1500); await t.until((l) => l.support && l.support !== after.support, 5000, 'landing after scroll');
});
await check('falls when the element he is on is removed', async () => {
  const [page, t] = await fresh();
  await t(`(()=>{const e=document.querySelector('#two').getBoundingClientRect();Thunder.buddy.body.x=e.left+40;Thunder.buddy.body.y=e.top;})()`);
  const [x, y] = await center(t);
  const box = await page.locator('#two').boundingBox();
  const me = await t.look();
  await page.mouse.move(me.x, 760); await page.mouse.down(); await page.mouse.move(box.x + 60, box.y - 130, { steps: 12 }); await wait(200); await page.mouse.up();
  await t.until((l) => l.support === 'two', 4000, 'on the card');
  await page.evaluate(() => document.querySelector('#two').remove());
  await t.until((l) => l.support && l.support !== 'two', 4000, 'landed again');
});
await check('dragging dangles him, letting go drops him, and it is not a click', async () => {
  const [page, t] = await fresh(); const [x, y] = await center(t);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(300, 300, { steps: 10 });
  await t.until((l) => l.doing === 'dangle'); await shot(page, 'dangle');
  await page.mouse.up(); await t.until((l) => l.doing === 'fall'); const l = await t.until((l) => l.support && l.doing !== 'fall'); assert.ok(!l.notepad);
});
await check('click opens the notepad, typing makes him think, hiding gives 10 seconds of computer', async () => {
  const [page, t] = await fresh(); const [x, y] = await center(t);
  await page.mouse.click(x, y); const pad = await notepad(page);
  await t.until((l) => l.doing === 'notepad' && l.notepad);
  await pad.locator('#title').fill('Groceries'); await pad.locator('#body').click();
  await page.keyboard.type('Oat milk and coffee', { delay: 30 });
  await t.until((l) => l.doing === 'think'); await shot(page, 'think');
  assert.equal((await page.evaluate(() => stolen)).length, 0, 'the page saw keystrokes');
  assert.equal(await page.evaluate(() => document.querySelectorAll('iframe').length), 0);
  await pad.locator('#hide').click();
  await t.until((l) => l.doing === 'compute'); const start = Date.now(); await wait(300); await shot(page, 'compute');
  await t.until((l) => l.doing !== 'compute', 13000); const took = Date.now() - start;
  assert.ok(took > 9300 && took < 10800, `${took} ms`);
  assert.equal((await notes())[0].body, 'Oat milk and coffee');
});
await check('text typed just before leaving the page is saved', async () => {
  const [page, t] = await fresh(); await page.mouse.click(...await center(t)); const pad = await notepad(page);
  await pad.locator('#body').click(); await page.keyboard.type(' LASTWORDS');
  await page.goto(`${URL_}/?next`); await wait(500);
  assert.ok((await notes()).some((n) => n.body.includes('LASTWORDS')));
});
await check('same notes on another page; checklist, delete, undo and search work', async () => {
  await sw.evaluate(async () => { const now = Date.now() + 5; await chrome.storage.local.set({ 'note:seed': { id: 'seed', title: 'Groceries', body: 'Oat milk and coffee', checklist: [], createdAt: now, updatedAt: now } }); });
  const [page, t] = await fresh('/?other'); await page.mouse.click(...await center(t)); const pad = await notepad(page);
  assert.ok((await pad.locator('#body').inputValue()).includes('Oat milk'));
  await pad.locator('#new-item').fill('eggs'); await page.keyboard.press('Enter'); await pad.locator('#checklist input[type=checkbox]').check();
  await wait(500); assert.ok((await notes()).some((n) => n.checklist[0]?.done)); await shot(page, 'notepad');
  await pad.locator('#delete').click(); await t.until((l) => l.doing === 'eat'); await shot(page, 'eat');
  await pad.locator('#undo').click(); await wait(300); assert.equal(await pad.locator('#title').inputValue(), 'Groceries');
  await pad.locator('#show-list').click(); await pad.locator('#search').fill('EGGS'); assert.equal(await pad.locator('#notes button').count(), 1); await shot(page, 'list');
  await pad.locator('#search').fill('zebra'); await pad.locator('#empty').waitFor(); 
  const got = page.waitForEvent('download'); await pad.locator('#export').click(); const d = await got;
  assert.ok(fs.readFileSync(await d.path(), 'utf8').includes('- [x] eggs'));
});
await check('strict security page: he and the notepad both load', async () => {
  const [page, t] = await fresh('/strict'); await page.mouse.click(...await center(t)); const pad = await notepad(page);
  await pad.locator('#body').click(); await page.keyboard.type('x'); await t.until((l) => l.doing === 'think'); await page.keyboard.press('Backspace'); await wait(400);
});
await check('page that blocks all frames: the notepad opens in its own window', async () => {
  const [page, t] = await fresh('/isolated'); const next = ctx.waitForEvent('page'); await page.mouse.click(...await center(t));
  const win = await next; await win.locator('body[data-ready]').waitFor(); assert.ok(await win.locator('#body').isVisible()); assert.ok(!(await t.look()).notepad);
});
await check('a page cannot reach the notepad frame to replace it', async () => {
  const [page, t] = await fresh(); await page.mouse.click(...await center(t)); await notepad(page);
  assert.equal(await page.evaluate(() => window.length + document.querySelectorAll('iframe').length), 0);
});
await check('sleeps after 60 idle seconds and wakes for the cursor', async () => {
  const [page, t] = await fresh(); await page.mouse.move(400, 300); await wait(100); await t.skip(59000); assert.notEqual((await t.look()).doing, 'sleep');
  await t.until((l) => l.doing === 'yawn'); await t.until((l) => l.doing === 'sleep'); await wait(900); await shot(page, 'sleep');
  await page.mouse.move(500, 200); await t.until((l) => l.doing === 'stretch');
});
await check('new hour while the page is open: one banner; asleep, he goes back to sleep', async () => {
  const [page, t] = await fresh(); await wait(300); await t.skip(61000); await t.until((l) => l.doing === 'sleep');
  await t(`(()=>{const R=Date; globalThis.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+3600000)}}})()`);
  await t.until((l) => l.doing === 'banner', 4000); await wait(500); await shot(page, 'banner');
  await t.until((l) => l.doing === 'sleep', 10000); await wait(2500); assert.equal((await t.look()).doing, 'sleep');
});
await check('hour passed while no page was showing: banner on return, in one tab only', async () => {
  await sw.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); state.lastAnnouncedHour = 'old'; await chrome.storage.local.set({ state }); });
  const [, a] = await fresh(); await a.until((l) => l.doing === 'banner');
  const [, b] = await fresh(); await wait(1500); assert.notEqual((await b.look()).doing, 'banner'); assert.ok(!(await a.look()).shown, 'two buddies at once');
});
await check('petting and startling', async () => {
  const [page, t] = await fresh(); const [x, y] = await center(t);
  await page.mouse.move(x - 20, y); for (let i = 0; i < 6; i++) { await page.mouse.move(x + (i % 2 ? -20 : 20), y, { steps: 6 }); await wait(40); }
  await t.until((l) => l.doing === 'pet'); await shot(page, 'pet'); await t.until((l) => l.doing === 'idle' || l.doing === 'look');
  await page.mouse.move(x, y - 420); await wait(100); await page.mouse.move(x, y - 380); await wait(12); await page.mouse.move(x, y - 20);
  await t.until((l) => l.doing === 'startled', 2000); await wait(250); await shot(page, 'startled');
});
await check('moves away from the box you are typing in, and never blocks it', async () => {
  const [page, t] = await fresh();
  await page.evaluate(() => { const f = document.querySelector('#field'); f.style.cssText = 'position:fixed;bottom:0;left:60%;width:30%;height:90px;margin:0'; });
  await t('Thunder.buddy.body.x=innerWidth*0.75'); await wait(250); await page.mouse.click(750, 760); await page.keyboard.type('hello');
  await t.until((l) => !l.faded && (l.x < 690 || l.x > 1110), 12000, 'clear of the field'); assert.equal(await page.locator('#field').inputValue(), 'hello');
});
await check('climbing across a focused text box does not leave him hanging in the air', async () => {
  const [page, t] = await fresh();
  await page.evaluate(() => { const f = document.querySelector('#field'); f.style.cssText = 'position:fixed;top:560px;left:10%;width:80%;height:50px;margin:0'; f.focus(); });
  await t.send('start', { activity: 'climb' }); await t.until((l) => l.rope, 25000, 'rope'); await t.until((l) => l.faded, 8000, 'crossing the box');
  await t.until((l) => l.doing === 'sit' && l.support && l.support !== 'floor', 12000, 'reached the ledge');
});
await check('a box that is focused but not typed in does not send him away', async () => {
  const [page, t] = await fresh();
  await page.evaluate(() => { const f = document.querySelector('#field'); f.style.cssText = 'position:fixed;bottom:0;left:60%;width:30%;height:90px;margin:0'; f.focus(); });
  await t('Thunder.buddy.body.x=innerWidth*0.75'); await t.until((l) => l.faded); await wait(1000); const l = await t.look(); assert.equal(l.doing, 'idle'); assert.ok(Math.abs(l.x - 900) < 2);
  await page.keyboard.type('hi'); await t.until((l) => l.doing === 'walk'); await t.until((l) => !l.faded, 8000);
});
await check('never stands where the banner would be cut off by the top of the window', async () => {
  const [page, t] = await fresh();
  await page.evaluate(() => { document.querySelector('main').style.paddingTop = '0'; document.querySelector('h1').style.margin = '110px 0 0'; });
  const tops = await t('Thunder.buddy.ledges().map((l) => l.box.top)'); assert.ok(tops.length && Math.min(...tops) >= 142, String(tops));
  const c = await page.locator('#two').boundingBox(); await page.mouse.move(...await center(t)); await page.mouse.down(); await page.mouse.move(c.x + 60, c.y - 110, { steps: 8 }); await wait(150); await page.mouse.up();
  await t.until((l) => l.support === 'two'); await page.mouse.wheel(0, Math.round(c.y - 120)); await t.until((l) => l.support && l.support !== 'two', 4000, 'stepped off near the top');
});
await check('hides in full screen and with reduced motion never walks', async () => {
  const [page, t] = await fresh(); await page.locator('#one').click(); await page.evaluate(() => document.documentElement.requestFullscreen());
  await t.until((l) => !l.shown); await page.evaluate(() => document.exitFullscreen()); await t.until((l) => l.shown);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await wait(200); await t.send('start', { activity: 'sit' }); const { x } = await t.look(); await wait(1500); assert.equal((await t.look()).x, x);
});
await check('popup: home, this site, show the time', async () => {
  const [page, t] = await fresh(); const set = (o) => sw.evaluate((o) => chrome.storage.local.set({ settings: o }), o);
  const popup = await ctx.newPage(); await popup.goto(`chrome-extension://${extId}/popup/popup.html`); await popup.setViewportSize({ width: 296, height: 330 }); await wait(300); await shot(popup, 'popup');
  await popup.locator('#enabled').uncheck(); await page.bringToFront(); await wait(500); assert.ok(!(await t.look()).shown);
  await set({ enabled: true, quiet: false, bannerOn: true, disabledSites: ['localhost'] }); await wait(400); assert.ok(!(await t.look()).shown);
  await set({ enabled: true, quiet: false, bannerOn: true, disabledSites: [] }); await t.until((l) => l.shown);
  await sw.evaluate(async () => { const [tab] = await chrome.tabs.query({ active: true }); await chrome.tabs.sendMessage(tab.id, { type: 'show-time' }); }); await t.until((l) => l.doing === 'banner');
});
await check('a web page cannot read stored notes or load the notepad itself', async () => {
  const [page, t] = await fresh();
  const read = await t('chrome.storage.local.get(null).then(()=>"read",()=>"blocked")'); assert.equal(read, 'blocked');
  await page.evaluate((u) => { const f = document.createElement('iframe'); f.src = u; document.body.append(f); }, `chrome-extension://${extId}/notepad/notepad.html`); await wait(500);
  for (const f of page.frames()) assert.equal(await f.locator('#body').count().catch(() => 0), 0);
});
await check('second copy after an extension reload replaces the first', async () => {
  const [page, t] = await fresh();
  await sw.evaluate(async () => { const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: chrome.runtime.getManifest().content_scripts[0].js }); });
  await wait(800); assert.equal(await page.evaluate(() => [...document.documentElement.children].filter((e) => e.tagName === 'DIV').length), 1); await t.until((l) => l.shown);
});
const choose = (id) => sw.evaluate(async (id) => { const { settings } = await chrome.storage.local.get('settings'); await chrome.storage.local.set({ settings: { enabled: true, quiet: false, bannerOn: true, disabledSites: [], ...settings, characterId: id } }); }, id);
await check('picking a character in the popup changes the open page, and stays after a reload', async () => {
  const [page, t] = await fresh(); assert.equal((await t.look()).name, 'Thunder'); const { x } = await t.look();
  const popup = await ctx.newPage(); await popup.setViewportSize({ width: 296, height: 480 }); await popup.goto(`chrome-extension://${extId}/popup/popup.html`);
  await popup.locator('input[value=thunder]').focus(); await popup.keyboard.press('ArrowRight'); await wait(400);
  assert.equal(await popup.locator('#name').textContent(), 'Mochi'); await shot(popup, 'popup');
  await page.bringToFront(); await t.until((l) => l.name === 'Mochi' && l.shown); assert.ok(Math.abs((await t.look()).x - x) < 2, 'moved');
  await page.reload(); await t.until((l) => l.name === 'Mochi' && l.shown && l.support);
});
await check('switching keeps the notepad open, and the name follows', async () => {
  await choose('mochi'); const [page, t] = await fresh(); await page.mouse.click(...await center(t)); const pad = await notepad(page);
  await pad.locator('#title').fill('Pond list'); await choose('pip'); const l = await t.until((l) => l.name === 'Pip'); assert.ok(l.notepad);
  assert.equal(await pad.locator('#title').inputValue(), 'Pond list'); await wait(400);
  await pad.locator('#delete').click(); await wait(200); assert.equal(await pad.locator('#status').textContent(), 'Pip ate that note.'); await pad.locator('#undo').click(); await wait(200);
});
await check('quick switching ends on the last choice; an unknown character becomes Thunder', async () => {
  const [, t] = await fresh(); for (const id of ['mochi', 'pip', 'thunder', 'pip', 'mochi']) await choose(id);
  await wait(800); assert.equal((await t.look()).name, 'Mochi');
  await choose('dragon'); await t.until((l) => l.name === 'Thunder' && l.shown);
});
await check('Pip hops: off the ground, back again, and gets there', async () => {
  await choose('pip'); const [page, t] = await fresh(); const from = await t.look(); await t.send('start', { activity: 'walk' });
  await t.until((l) => l.lift > 10); await shot(page, 'hop'); await t.until((l) => l.goal && l.lift === 0); await t.until((l) => l.lift > 10);
  const to = await t.until((l) => l.doing === 'idle', 20000); assert.equal(to.lift, 0); assert.ok(Math.abs(to.x - from.x) > 40);
});
await check('Mochi tips a cup and Pip catches a fly', async () => {
  const [page, t] = await fresh();
  for (const [id, times] of [['mochi', [500, 1450]], ['pip', [700, 1640]]]) {
    await choose(id); await t.until((l) => l.name.toLowerCase() === id);
    await t(`(()=>{const e=document.querySelector('#one').getBoundingClientRect();Thunder.buddy.body.facing=1;Thunder.buddy.body.x=e.left+200})()`);
    const me = await t.look(); const c = await page.locator('#one').boundingBox();
    await page.mouse.move(me.x, me.y - 40); await page.mouse.down(); await page.mouse.move(c.x + 200, c.y - 100, { steps: 8 }); await wait(150); await page.mouse.up();
    await t.until((l) => l.support === 'one'); await page.mouse.move(1100, 60); await wait(1500);
    await t.send('start', { activity: 'signature' }); await t.until((l) => l.doing === 'signature'); let at = 0;
    for (const [i, ms] of times.entries()) { await wait(Math.max(0, ms - at - 60)); at = ms; await shot(page, `${id}-${i}`); }
    await t.until((l) => l.doing === 'idle', 5000);
  }
});
const remind = async (page, t, text) => {
  await page.mouse.click(...await center(t)); const pad = await notepad(page);
  await pad.locator('#new').click(); await pad.locator('#body').fill(text); await pad.locator('#reminders li').first().waitFor(); return pad;
};
const reminders = async () => Object.entries(await stored()).filter(([k]) => k.startsWith('reminder:')).map(([, r]) => r);
// Moves every waiting reminder to just ahead, then lets the real alarm fire.
const soon = (ms = 400) => sw.evaluate(async (ms) => { const all = await chrome.storage.local.get(null); for (const [k, r] of Object.entries(all)) if (k.startsWith('reminder:') && !r.deliveredAt) { r.dueAt = Date.now() + ms; await chrome.storage.local.set({ [k]: r }); } await schedule(); }, ms);
const alerts = () => sw.evaluate(async () => Object.keys(await chrome.notifications.getAll()));
const cardOf = async (page, t) => { await t.until((l) => l.card, 9000, 'card'); return page.frames().find((f) => f.url().includes('reminder.html')); };

await check('a reminder in a note is delivered by plane, then answered', async () => {
  const [page, t] = await fresh(); const pad = await remind(page, t, 'Today\n@in 30 min call Sam <b>back</b>');
  assert.ok((await pad.locator('#reminders li').textContent()).endsWith('call Sam <b>back</b>')); await shot(page, 'reminder-set');
  const [r] = await reminders(); assert.ok(Math.abs(r.dueAt - Date.now() - 1800000) < 5000);
  assert.ok(Math.abs((await sw.evaluate(() => chrome.alarms.get('reminders'))).scheduledTime - r.dueAt) < 5);
  await pad.locator('#hide').click(); await wait(200); await soon();
  await t.until((l) => l.doing === 'deliver'); await wait(900); await shot(page, 'plane');
  const card = await cardOf(page, t); await wait(200); await shot(page, 'card');
  assert.equal(await card.locator('h1').textContent(), 'call Sam <b>back</b>');
  assert.ok(!(await page.content()).includes('call Sam')); assert.ok(!(await t('document.documentElement.innerHTML')).includes('call Sam'));
  await card.getByText('Done').click(); await t.until((l) => !l.card); assert.ok((await reminders())[0].seenAt);
  await page.reload(); await t.until((l) => l.shown); await wait(500); assert.ok(!(await t.look()).card);
});
await check('an unanswered card follows to the next page; snooze and Open note work', async () => {
  const [page, t] = await fresh(); await remind(page, t, '@in 1h water plants'); await soon(); await cardOf(page, t);
  await page.goto(`${URL_}/?later`); let card = await cardOf(page, t);
  await card.getByText('In 10 minutes').click(); await t.until((l) => !l.card);
  assert.ok((await reminders()).some((r) => !r.deliveredAt && Math.abs(r.dueAt - Date.now() - 600000) < 3000));
  await soon(); card = await cardOf(page, t); await card.getByText('Open note').click(); await t.until((l) => l.notepad && !l.card);
  const pad = await notepad(page); assert.equal(await pad.locator('#body').inputValue(), '@in 1h water plants');
});
await check('a reminder while typing does not take the keyboard', async () => {
  const [page, t] = await fresh(); const pad = await remind(page, t, '@in 1h stretch'); await pad.locator('#body').click(); await page.keyboard.press('End'); await soon(100);
  await page.keyboard.type(' and keep typing here', { delay: 90 }); await cardOf(page, t); await page.keyboard.type('!'); await wait(400);
  assert.equal(await pad.locator('#body').inputValue(), '@in 1h stretch and keep typing here!');
  assert.equal((await reminders()).filter((r) => r.text.startsWith('stretch')).length, 1);
});
await check('no character on the page: a system notification instead', async () => {
  const [page, t] = await fresh(); await remind(page, t, '@in 1h lock up'); await sw.evaluate(() => chrome.storage.local.set({ settings: { enabled: false, characterId: 'thunder', disabledSites: [] } })); await t.until((l) => !l.shown);
  await soon(100); for (let i = 0; i < 40 && !(await alerts()).length; i++) await wait(100); assert.equal((await alerts()).length, 1);
  await sw.evaluate(() => chrome.storage.local.set({ settings: { enabled: true, characterId: 'thunder', disabledSites: [] } }));
});
await check('deleted notes stay silent, and undo brings the reminder back', async () => {
  const [page, t] = await fresh(); const pad = await remind(page, t, '@in 1h bins'); const mine = async () => (await reminders()).find((r) => r.text === 'bins');
  await pad.locator('#delete').click(); await wait(300); await soon(50); await wait(1000); assert.ok(!(await mine()).deliveredAt);
  await pad.locator('#undo').click(); await cardOf(page, t); assert.ok((await mine()).deliveredAt);
});
await check('leaving the tab in the middle of the throw does not lose the card', async () => {
  const [page, t] = await fresh(); await remind(page, t, '@in 1h passport'); await soon(50); await t.until((l) => l.doing === 'deliver');
  const other = await ctx.newPage(); await other.goto('about:blank'); await t.until((l) => !l.shown); await other.close(); await page.bringToFront();
  const card = await cardOf(page, t); assert.ok((await card.locator('h1').allTextContents()).includes('passport'));
});
await check('focus timer: reads, survives a new page, celebrates', async () => {
  const [page, t] = await fresh(); const popup = await ctx.newPage(); await popup.setViewportSize({ width: 296, height: 600 }); await popup.goto(`chrome-extension://${extId}/popup/popup.html`);
  await popup.getByText('25 min').click(); await popup.locator('#focus-stop').waitFor(); await shot(popup, 'popup-focus'); await popup.close(); await page.bringToFront();
  await t.until((l) => l.doing === 'read'); await page.goto(`${URL_}/?two`); await t.until((l) => l.doing === 'read'); await wait(300); await shot(page, 'read');
  await sw.evaluate(async () => { const { focus } = await chrome.storage.local.get('focus'); focus.endsAt = Date.now() + 300; await chrome.storage.local.set({ focus }); await checkFocus(); });
  await t.until((l) => l.doing === 'celebrate'); await wait(500); await shot(page, 'celebrate'); await t.until((l) => l.doing === 'idle', 7000);
});
await check('focus timer can be stopped', async () => {
  const [page, t] = await fresh(); const popup = await ctx.newPage(); await popup.goto(`chrome-extension://${extId}/popup/popup.html`);
  await popup.getByText('15 min').click(); await popup.locator('#focus-stop').click(); await popup.locator('#focus-buttons').waitFor(); assert.ok(!(await stored()).focus);
  await popup.close(); await page.bringToFront(); await t.until((l) => l.shown && l.doing !== 'read' && l.doing !== 'celebrate');
});
await check('pyjamas at night, coffee in the morning', async () => {
  const [page, t] = await fresh(); const at = (h) => t(`(()=>{const R=globalThis.RealDate??=Date;globalThis.Date=class extends R{constructor(...a){if(a.length)super(...a);else{super();this.setHours(${h})}}}})()`);
  await at(23); await t.until((l) => l.night); await wait(500); await t.until((l) => l.doing === 'idle', 12000); await shot(page, 'night');
  await at(8); await t.until((l) => !l.night); await t.until((l) => l.doing === 'banner'); await t.until((l) => l.doing === 'idle', 12000); await t.send('start', { activity: 'coffee' }); await t.until((l) => l.doing === 'coffee'); await wait(1900); await shot(page, 'coffee');
});
await ctx.close(); server.close(); fs.rmSync(profile, { recursive: true, force: true });
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
