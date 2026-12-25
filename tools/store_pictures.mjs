// Takes the pictures for the Chrome Web Store with the real extension, on pages made up for the purpose.
// node tools/store_pictures.mjs   writes store/*.png
import fs from 'node:fs';
import path from 'node:path';
import { ctx, sw, extId, wait, notepad, inside, set, finish, plan } from '../tests/harness.mjs';
plan(0);
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'store'), MIN = 60000;
fs.mkdirSync(OUT, { recursive: true });
const hills = (a, b, c, sun) => `<svg viewBox="0 0 760 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="760" height="300" fill="${a}"/><circle cx="590" cy="86" r="40" fill="${sun}"/><path d="M0 190 130 96l92 70 118-104 150 128 96-66 174 110v66H0z" fill="${b}"/><path d="M0 232q190-44 380 0t380 0v68H0z" fill="${c}"/></svg>`;
const site = ({ name, links, title, by, art, paper, ink, accent, body, side }) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><style>
*{box-sizing:border-box}body{margin:0;background:${paper};color:${ink};font:17px/1.65 Georgia,"DejaVu Serif",serif}nav{display:flex;gap:28px;align-items:center;padding:18px 56px;border-bottom:1px solid color-mix(in srgb,${ink} 18%,transparent);font:15px system-ui,sans-serif}nav b{font:700 21px Georgia,serif;margin-right:auto}
.wrap{display:grid;grid-template-columns:minmax(0,680px) 240px;gap:48px;padding:34px 56px 900px}h1{font-size:42px;line-height:1.12;margin:0 0 8px;letter-spacing:-.01em}.by{font:14px system-ui,sans-serif;opacity:.7;margin:0 0 20px}svg{display:block;width:100%;height:250px}h2{font-size:25px;margin:30px 0 6px}p{margin:14px 0}aside{font:15px/1.5 system-ui,sans-serif}aside h3{font-size:15px;margin:0 0 8px;color:${accent}}aside a{display:block;padding:9px 0;border-top:1px solid color-mix(in srgb,${ink} 16%,transparent);color:inherit;text-decoration:none}</style>
<nav><b>${name}</b>${links.map((l) => `<span>${l}</span>`).join('')}</nav><div class="wrap"><article><h1>${title}</h1><p class="by">${by}</p>${art}${body}</article><aside><h3>More to read</h3>${side.map((s) => `<a href="#">${s}</a>`).join('')}</aside></div></html>`;
const PAGES = {
  '/lake': site({ name: 'Slow Weekends', links: ['Trips', 'Food', 'Gear'], title: 'Two days at a quiet lake', by: 'A packing list, a route and one good breakfast', art: hills('#cfe6ee', '#7fa9a3', '#3f7470', '#ffe9a8'), paper: '#fbfaf6', ink: '#24312f', accent: '#2d6a64',
    body: '<p>We left on Friday after work with one bag each and no plan past breakfast. The road follows the river most of the way, so the drive already feels like part of the trip.</p><h2>What to pack</h2><p>Bring a warm layer even in July. The lake sits high, and the evenings turn cold as soon as the sun drops behind the ridge. A small stove, a pan and a flask will cover every meal.</p><p>Leave the big tent at home. The wooden shelters on the north shore are free, dry and rarely full.</p>', side: ['The best flask we have used', 'Pancakes on a camp stove', 'Reading a paper map', 'Five easy ridge walks'] }),
  '/bread': site({ name: 'The Daily Crumb', links: ['Recipes', 'Basics', 'Letters'], title: 'Why your bread needs a nap', by: 'What happens to dough while you do something else', art: hills('#f6dfc0', '#d99a5b', '#a8612f', '#fff3d6'), paper: '#fffaf2', ink: '#3a2a1c', accent: '#a04d17',
    body: '<p>Dough changes most when nobody is touching it. Give flour and water half an hour together and the gluten starts to line up by itself, so you knead less and get a softer loaf.</p><h2>How long is enough?</h2><p>Thirty minutes works for a weekday loaf. For a deeper taste, leave the dough in the fridge overnight and shape it in the morning.</p><p>You will know it is ready when a finger leaves a dent that slowly fills in again.</p><h2>What to do meanwhile</h2><p>Nothing that needs clean hands. Wipe the counter, heat the oven, or read a chapter of something. The dough is doing the hard part, and it does it better when you leave the lid on.</p><p>If the kitchen is cold, put the bowl in the oven with only the light switched on.</p>', side: ['A starter in seven days', 'Salt, and when to add it', 'Rye for beginners', 'Your oven is lying to you'] }),
};
await ctx.route('http://pages.test/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGES[new URL(r.request().url()).pathname] ?? '' }));
const open = async (where, settings) => {
  await set({ look: {}, ...settings }); const page = await ctx.newPage(); await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(`http://pages.test${where}`);
  const t = await inside(page); await t.until((l) => l.shown && l.support); return [page, t];
};
const panel = async (page) => { for (let i = 0; i < 60; i++) { const f = page.frames().find((f) => f.url().includes('panel.html')); if (f && await f.locator('body[data-ready]').count()) return f; await wait(100); } throw new Error('the panel did not load'); };
const place = (t, x, y) => t(`Thunder.buddy.usePin({x:${x / 1280},y:${y / 800},edge:null})`);
const take = async (page, name) => { await page.screenshot({ path: path.join(OUT, `${name}.png`) }); console.log('ok     ', name); await page.close(); };

{ // 1. Notes, with little ones growing beside the tasks
  await sw.evaluate(async (M) => {
    const now = Date.now(), make = async (n) => { const made = await notes.create(); await notes.save({ ...made, ...n }); return made.id; };
    await make({ title: 'Groceries', body: 'Oats, lemons, coffee', color: 'mint' }); const id = await make({ title: 'Trip to the lake', body: 'Warm layer, even in July.\nWooden shelters on the north shore are free.', color: 'sky' });
    const task = (key, text, who, from, due) => ({ [`task:${key}`]: { id: key, noteId: id, text, who, born: now + from * M, from: now + from * M, age: 0, due: now + due * M, warnedAt: 1 } });
    await chrome.storage.local.set({ ...task('a', 'Borrow the small stove', 'pip', -80, 21), ...task('b', 'Check the weather', 'mochi', -30, 75), ...task('c', 'Pack the flask', 'boba', -2, 180), openNote: id });
  }, MIN);
  const [page, t] = await open('/lake'); await place(t, 1190, 400); await t('Thunder.buddy.run("open-notes")'); await notepad(page); await t.until((l) => l.littles.length === 3); await t.until((l) => l.doing === 'notepad', 8000).catch(() => {}); await wait(700); await take(page, '1-notes');
}
{ // 2. Choosing a buddy
  await sw.evaluate(async () => { const all = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(all).filter((k) => /^(note|task):/.test(k))); }); await set({ characterId: 'boba', look: {} });
  const page = await ctx.newPage(); await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(`chrome-extension://${extId}/welcome/welcome.html`); await page.locator('body[data-ready]').waitFor(); await wait(1200);
  await page.evaluate(() => { Thunder.buddy.usePin({ x: 1110 / 1280, y: 560 / 800, edge: null }); }); await wait(500); await page.evaluate(() => Thunder.buddy.run('wave')); await wait(500); await take(page, '2-friends');
}
{ // 3. The wardrobe
  const [page, t] = await open('/bread', { characterId: 'maple', look: { hat: 'wizard', clothes: 'raincoat', neck: 'scarf', face: 'round', back: 'cape', scale: 1.5 } });
  await place(t, 792, 660); await t('Thunder.buddy.run("wardrobe")'); const p = await panel(page); await p.locator('[data-wear=wizard]').waitFor(); await wait(900); await take(page, '3-wardrobe');
}
{ // 4. A game on the page
  const [page, t] = await open('/lake', { characterId: 'clover' }); await t('Thunder.buddy.run("game-oxo")'); await t.until((l) => l.game); await wait(2600);
  const cells = await t('[...Thunder.buddy.root.querySelectorAll(".game button, .board button, button")].map((b)=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]}).filter(([,,w,h])=>w>40&&Math.abs(w-h)<14)');
  for (const i of [4, 1, 6]) { await page.mouse.click(cells[i][0], cells[i][1]); await wait(2200); }
  await take(page, '4-games');
}
{ // 5. Help with the text you select
  const [page, t] = await open('/bread', { characterId: 'mochi' }); await place(t, 860, 560);
  await page.evaluate(() => scrollTo(0, 330)); await wait(400);
  const b = await page.locator('article h2 + p').first().boundingBox(); await page.mouse.move(b.x + 2, b.y + 12); await page.mouse.down(); await page.mouse.move(b.x + 520, b.y + 40, { steps: 12 }); await page.mouse.up(); await wait(700); await take(page, '5-reading');
}

// The promo tiles: the characters on a hill, no words, as the store asks.
const face = (id) => { const dir = path.join(ROOT, 'extension/characters', id); return { pack: JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')), sheet: `data:image/png;base64,${fs.readFileSync(path.join(dir, 'sheet.png')).toString('base64')}` }; };
const tile = async (name, width, height, ground, cast) => {
  const page = await ctx.newPage(); await page.setViewportSize({ width, height });
  await page.setContent(`<style>body{margin:0;overflow:hidden}canvas{display:block}</style><canvas width="${width}" height="${height}"></canvas>`);
  await page.evaluate(async ({ width, height, ground, cast }) => {
    const c = document.querySelector('canvas').getContext('2d'), P = width > 1000 ? 8 : 4; c.imageSmoothingEnabled = false;
    const cell = (x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x * P, y * P, w * P, h * P); };
    cell(0, 0, width / P + 1, height / P + 1, '#ffd84a');
    const sun = [width / P * 0.8, height / P * 0.3], R = height / P * 0.2;
    for (let y = -R; y <= R; y++) { const w = Math.floor(Math.sqrt(R * R - y * y)); cell(Math.round(sun[0] - w), Math.round(sun[1] + y), w * 2, 1, '#fff0a8'); }
    const cloud = (x, y) => { cell(x + 3, y, 7, 2, '#fff8d6'); cell(x, y + 2, 16, 3, '#fff8d6'); }; cloud(Math.round(width / P * 0.1), Math.round(height / P * 0.14)); cloud(Math.round(width / P * 0.52), Math.round(height / P * 0.09));
    for (let x = 0; x < width / P; x++) { const back = Math.round(ground / P - 9 + Math.sin(x / 13) * 4); cell(x, back, 1, height, '#7f8be0'); }
    for (let x = 0; x < width / P; x++) { const top = Math.round(ground / P + Math.sin(x / 23 + 2) * 1.4); cell(x, top, 1, height, '#4b57d6'); cell(x, top, 1, 1, '#221f3d'); }
    for (const { pack, sheet, x, k, act, i = 0, dy = 0, flip } of cast) {
      const img = new Image(); img.src = sheet; await img.decode(); const f = pack.animations[act].frames[i], S = pack.frame;
      c.save(); c.translate(x, ground + dy + 6); if (flip) c.scale(-1, 1); c.drawImage(img, f % pack.columns * S, Math.floor(f / pack.columns) * S, S, S, -S * k / 2, -S * k, S * k, S * k); c.restore();
    }
  }, { width, height, ground, cast });
  await page.screenshot({ path: path.join(OUT, `${name}.png`) }); console.log('ok     ', name); await page.close();
};
const who = (id, x, k, act, more) => ({ ...face(id), x, k, act, ...more });
await tile('promo-small-440x280', 440, 280, 236, [who('mochi', 82, 3, 'sit'), who('pip', 362, 3, 'sit', { flip: true }), who('thunder', 222, 4, 'wave')]);
await tile('promo-marquee-1400x560', 1400, 560, 470, [who('pebble', 110, 4, 'sit'), who('maple', 300, 5, 'sit'), who('mochi', 500, 5, 'wave'), who('thunder', 715, 7, 'wave'), who('clover', 930, 5, 'sit', { flip: true }), who('boba', 1115, 5, 'wave', { flip: true }), who('pip', 1290, 4, 'sit', { flip: true })]);
await finish();
