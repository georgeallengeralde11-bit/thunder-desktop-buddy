// Closes the whole browser and opens it again: his place, notes, saved things, pictures, settings and timer must still be there.
import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const EXT = path.resolve(import.meta.dirname, '../extension'), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'thunder-'));
const server = http.createServer((q, s) => { s.setHeader('content-type', 'text/html'); s.end('<title>Home</title><h1>Hello</h1>'); }).listen(0); await new Promise((r) => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const open = async () => { const ctx = await chromium.launchPersistentContext(profile, { channel: 'chromium', viewport: { width: 1000, height: 700 }, args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] }); const sw = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker'); return { ctx, sw }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let { ctx, sw } = await open(); await sleep(500); let page = await ctx.newPage(); await page.goto(url); await sleep(800);
await sw.evaluate(async () => {
  await changeSettings({ personality: 'quiet', gestures: { click: 'copy-url' } }); await changeState((s) => { s.pin = { x: 0.5, y: 0.4, edge: null }; }); await handlers.timer({ to: 'start' });
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await handlers.save({ kind: 'page' }, { tab }); await handlers['add-note']({ text: 'Remember me' }, { tab }); await handlers.capture({}, { tab });
});
await sleep(300); await ctx.close();
({ ctx, sw } = await open()); await sleep(500); page = await ctx.newPage(); await page.goto(url); await sleep(1200);
const after = await sw.evaluate(async () => { const all = Object.values(await chrome.storage.local.get(null)), shot = all.find((v) => v?.kind === 'shot'); return { settings: await getSettings(), pin: (await getState()).pin, focus: await getFocus(), alarm: !!(await chrome.alarms.get('focus')), note: all.some((v) => v?.body === 'Remember me'), page: all.some((v) => v?.kind === 'page'), picture: (await Thunder.shots.get(shot.id))?.size ?? 0 }; });
assert.equal(after.settings.personality, 'quiet'); assert.equal(after.settings.gestures.click, 'copy-url'); assert.equal(after.settings.gestures.double, 'screenshot'); assert.deepEqual(after.pin, { x: 0.5, y: 0.4, edge: null }); assert.ok(after.focus && after.alarm && after.note && after.page); assert.ok(after.picture > 500);
console.log('ok      everything survives a full browser restart');
await ctx.close(); server.close(); fs.rmSync(profile, { recursive: true, force: true });
