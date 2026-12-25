// Loads the extension into Chromium and gives the browser checks their helpers.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
// EXT=folder checks another copy, such as an unpacked store zip.
const EXT = process.env.EXT ? path.resolve(process.env.EXT) : path.resolve(import.meta.dirname, '../extension');
const SHOTS = process.argv[2];

const PAGE = `<!doctype html><title>Demo</title><style>body{font:16px system-ui;margin:0;background:#f4f1ea}main{max-width:760px;margin:0 auto;padding:130px 20px 1600px}
.card{background:#fff;border:1px solid #ccc;border-radius:8px;padding:20px;margin:90px 0 0;width:300px}.b{margin-left:380px}</style>
<main><h1>Field notes</h1><div class="card" id="one">First card</div><div class="card b" id="two">Second card<br><button>Open the second card</button></div><textarea id="field" style="width:100%;height:80px;margin-top:40px"></textarea></main>
<script>window.stolen=[];for(const t of ['keydown','keypress','input','beforeinput'])addEventListener(t,e=>stolen.push(t+(e.key||e.data)),true);</script>`;
const SAY = 'The river moved slowly past the old mill, and nobody on the bank seemed to be in any hurry to leave before the light went. ';
const ARTICLE = `<!doctype html><html lang="en"><title>The old mill</title><style>body{font:14px Georgia,serif;margin:0;color:#333}nav,footer{background:#246;color:#fff;padding:20px}.wrap{display:flex;max-width:1100px;margin:auto}aside{width:280px;background:#eef;padding:20px}article{flex:1;padding:20px}p{line-height:1.3;font-size:14px}</style>
<nav>Site menu <a id="out" href="http://127.0.0.1:9/x">Elsewhere</a></nav><div class="wrap"><article><h1>The old mill</h1><p id="p1">${SAY.repeat(3)}</p>${['Morning', 'Noon', 'Evening', 'Night'].map((h) => `<h2>${h}</h2>${`<p>${SAY.repeat(4)}</p>`.repeat(5)}<h3>${h} details</h3><p>${SAY.repeat(5)}</p>`).join('')}</article><aside id="ads"><h4>Offers</h4>Buy things <button id="buy" style="border-radius:6px">Buy</button></aside></div><footer>Small print</footer><script>window.clicks=0;addEventListener('click',()=>clicks++)</script>`;
// Ten numbered colour bands, with bars that stick to the window. In the app, a box scrolls and the page does not.
const BANDS = Array.from({ length: 10 }, (_, i) => `<div style="height:300px;background:rgb(${i * 20},${200 - i * 15},90)">${i}</div>`).join('');
const TALL = `<!doctype html><title>Tall</title><style>body{margin:0}header{position:sticky;top:0;height:40px;background:#f0f}.chat{position:fixed;right:10px;bottom:10px;width:80px;height:80px;background:#0ff}.top{position:fixed;left:0;top:60px;width:30px;height:30px;background:#ff0}</style><header></header><div class="top"></div>${BANDS}<div class="chat"></div>`;
const APP = `<!doctype html><title>App</title><style>html,body{margin:0;height:100%;overflow:hidden}body{display:flex}nav{width:200px;background:#246}main{flex:1;overflow:auto}</style><nav>Menu</nav><main>${BANDS}</main>`;
const server = http.createServer((q, s) => {
  s.setHeader('content-type', 'text/html');
  if (q.url === '/missing') s.statusCode = 404;
  if (q.url === '/strict') { s.setHeader('content-security-policy', "default-src 'none'; frame-src 'none'; style-src 'none'; img-src 'none'"); }
  if (q.url === '/isolated') { s.setHeader('cross-origin-embedder-policy', 'require-corp'); s.setHeader('cross-origin-opener-policy', 'same-origin'); }
  if (q.url === '/article?strict') s.setHeader('content-security-policy', "style-src 'none'");
  s.end(q.url.startsWith('/article') ? ARTICLE : q.url === '/tall' ? TALL : q.url === '/app' ? APP : PAGE);
}).listen(0);
await new Promise((r) => server.once('listening', r));
const URL_ = `http://localhost:${server.address().port}`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'thunder-'));
const ctx = await chromium.launchPersistentContext(profile, { channel: 'chromium', viewport: { width: 1200, height: 800 }, deviceScaleFactor: +(process.env.DSF ?? 1),
  args: [...(process.env.DSF ? [`--force-device-scale-factor=${process.env.DSF}`] : []), `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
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
// Shift + click opens the notepad.
const openPad = async (page, t) => { await page.keyboard.down('Shift'); await page.mouse.click(...await center(t)); await page.keyboard.up('Shift'); };
// Calm, predictable settings, so checks are not disturbed by chance.
const BASE = { enabled: true, quiet: false, bannerOn: true, disabledSites: [], characterId: 'thunder', frequency: 'off', greetings: false, chats: false, invites: false, putDown: 'fall' };
const set = (o = {}) => sw.evaluate((s) => chrome.storage.local.set({ settings: s }), { ...BASE, ...o });
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const center = async (t) => { const l = await t.look(); return [l.x, l.y - 40]; };
const stored = () => sw.evaluate(() => chrome.storage.local.get(null));
const notes = async () => Object.entries(await stored()).filter(([k]) => k.startsWith('note:')).map(([, v]) => v);

// Wait for the extension's own first-run setup.
while (!(await sw.evaluate(() => chrome.storage.local.get('state'))).state) await wait(50);

// The page that greets new people opens by itself.
for (let i = 0; i < 40 && !ctx.pages().some((p) => p.url().includes('welcome')); i++) await wait(100);
for (const p of ctx.pages()) if (p.url().includes('welcome')) await p.close();

let failed = 0, index = 0;
// SHARD=1/4 runs the first quarter. Every check sets up what it needs, so parts can run side by side.
const [part, parts] = (process.env.SHARD ?? '1/1').split('/').map(Number);
let total = 1;
export const plan = (n) => { total = n; };
const only = process.env.ONLY;
async function check(name, fn) {
  const at = index++;
  if (Math.floor((at * parts) / total) !== part - 1 || (only && !name.includes(only))) return;
  await set(); await sw.evaluate(() => changeState((s) => { s.pin = null; }));
  try { await fn(); console.log('ok     ', name); }
  catch (e) { failed++; console.log('FAILED ', name, '\n   ', e.message.split('\n').slice(0, 4).join('\n    ')); }
  for (const p of ctx.pages().slice(1)) await p.close();
}

export async function finish() {
  if (index !== total) { console.log(`FAILED  plan says ${total} checks, found ${index}`); failed++; }
  await ctx.close(); server.close(); fs.rmSync(profile, { recursive: true, force: true });
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
export { URL_, ctx, sw, extId, wait, inside, fresh, notepad, shot, center, stored, notes, check, openPad, set, BASE };
