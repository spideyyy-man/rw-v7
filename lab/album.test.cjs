#!/usr/bin/env node
// Album filters and viewer, driven like a person.   node lab/album.test.cjs [screenshot dir]
const { chromium } = require('D:/RW/node_modules/playwright-core'), assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os');
const LOCK = path.join(os.tmpdir(), 'rw5-shot'), out = process.argv[2]; fs.mkdirSync(LOCK, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function lock() { for (;;) { for (const k of [0, 1]) { const f = path.join(LOCK, String(k)); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return f; } catch { try { if (Date.now() - fs.statSync(f).mtimeMs > 120000) fs.unlinkSync(f); } catch {} } } await sleep(400); } }
const U = 'http://localhost:5100/album.html';
async function run(b, name, ctx) {
  const c = await b.newContext(ctx), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + r.url()); });
  const snap = (n) => out && p.screenshot({ path: path.join(out, `album-${name}-${n}.jpg`), type: 'jpeg', quality: 80 });
  const pos = () => p.textContent('[data-v-pos]'), vis = () => p.$$eval('.shot:not([hidden])', (x) => x.length);
  await p.goto(U + '?lang=en'); await p.waitForSelector('[data-filters]:not([hidden])'); const total = await vis(); await p.evaluate(() => document.querySelector('#album').scrollIntoView());
  for (const f of await p.$$eval('[data-filter]', (x) => x.map((b) => b.dataset.filter))) {
    await p.evaluate((k) => document.querySelector(`[data-filter="${k}"]`).click(), f); await p.waitForFunction((k) => document.querySelector(`[data-filter="${k}"]`).getAttribute('aria-pressed') === 'true' && !document.documentElement.classList.contains('vt'), f, { timeout: 8000 });
    const n = +await p.textContent(`[data-filter="${f}"] [data-n]`); assert.equal(await vis(), n, f);
    assert.equal(await p.getAttribute(`[data-filter="${f}"]`, 'aria-pressed'), 'true'); assert.equal(await p.isVisible('[data-empty]'), n === 0, f + ' empty note');
    assert.equal(new URL(p.url()).searchParams.get('show'), f || null);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), f + ' overflows');
    if (['sports-day', 'trips', 'science-exhibitions'].includes(f)) await snap(f);
  }
  await p.goBack(); await p.waitForSelector('[data-filter="special-events"][aria-pressed=true]', { timeout: 8000 }); // back returns to the last filter
  await p.goto(U + '?show=annual-day'); await p.waitForTimeout(900); const n = await vis(); assert(n > 0 && n < total);
  const first = p.locator('.shot:not([hidden]) a').first(); await first.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.viewer[open]', { timeout: 8000 }); await p.waitForTimeout(900);
  assert(await p.isVisible('.viewer')); assert.equal(await pos(), `1 / ${n}`); await snap('viewer');
  await p.keyboard.press('ArrowRight'); assert.equal(await pos(), `2 / ${n}`); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); assert.equal(await pos(), `${n} / ${n}`);
  const box = await p.locator('.viewer__pic').boundingBox(), y = box.y + box.height / 2;
  await p.mouse.move(box.x + box.width * 0.7, y); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.3, y, { steps: 4 }); await p.mouse.up(); assert.equal(await pos(), `1 / ${n}`, 'swipe');
  await p.click('[data-v-next]'); await p.waitForTimeout(500);
  await p.keyboard.press('Escape'); await p.waitForSelector('.viewer', { state: 'hidden', timeout: 8000 }); await p.waitForTimeout(300); assert(!await p.isVisible('.viewer'));
  assert(await p.evaluate(() => document.activeElement === document.querySelectorAll('.shot:not([hidden]) a')[1]), 'focus returns to the picture last seen');
  assert.deepEqual(errs, []); console.log('ok', name, total, 'pictures'); await c.close();
}
(async () => {
  const f = await lock(); const free = () => { try { fs.unlinkSync(f); } catch {} }; process.on('exit', free);
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    await Promise.all([run(b, 'desktop', { viewport: { width: 1366, height: 640 } }), run(b, 'phone', { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true }), run(b, 'calm', { viewport: { width: 1366, height: 640 }, reducedMotion: 'reduce' })]);
    const p = await b.newPage({ javaScriptEnabled: false }); await p.goto(U); assert(await p.isVisible('.shot') && await p.isVisible('.book__page--l') && !await p.isVisible('[data-filters]')); console.log('ok no-js');
  } catch (e) { console.log('FAIL', e.message); process.exitCode = 1; } finally { await b.close(); free(); }
})();
