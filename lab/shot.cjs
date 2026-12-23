#!/usr/bin/env node
// Look at a page as a person does: real GPU, real scrolling. One browser runs at a time (lock files), so several people can use it.
// node lab/shot.cjs <page> [--at 0,25,50,100 (percent)] [--y 0,900] [--sel "#id"] [--vp d|m|t|w] [--reduced] [--lang ta] [--wait 700] [--out dir] [--single]
// Writes one contact sheet (or --single files) and prints console errors, failed requests, horizontal overflow, small text and frame time.
const { chromium } = require('D:/RW/node_modules/playwright-core'), sharp = require('D:/RW/node_modules/sharp'), fs = require('fs'), path = require('path'), os = require('os');
const A = process.argv.slice(2), page0 = A[0], opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, has = (n) => A.includes('--' + n);
const VP = { d: [1366, 640], w: [1920, 950], t: [820, 1180], m: [390, 760], s: [320, 640] }, vp = opt('vp', 'd'), [W, H] = VP[vp];
const LOCK = path.join(os.tmpdir(), 'rw5-shot'); fs.mkdirSync(LOCK, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function lock() {
  for (;;) { for (const k of [0]) { const f = path.join(LOCK, String(k)); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return f; } catch { try { if (Date.now() - fs.statSync(f).mtimeMs > 120000) fs.unlinkSync(f); } catch {} } } await sleep(400); }
}
(async () => {
  const f = await lock(); let b;
  const done = () => { try { fs.unlinkSync(f); } catch {} }; process.on('exit', done);
  const kill = setTimeout(() => { console.log('TIMEOUT after 90 s'); process.exit(2); }, 90000);
  try {
    b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: has('reduced') ? 'reduce' : 'no-preference', isMobile: vp === 'm' || vp === 's', hasTouch: vp === 'm' || vp === 's' });
    const p = await c.newPage(), errs = [];
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 240)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    const u = new URLSearchParams(); if (opt('lang')) u.set('lang', opt('lang')); if (opt('q')) new URLSearchParams(opt('q')).forEach((v, k) => u.set(k, v));
    await p.goto(`http://localhost:5100/${page0}.html?${u}`, { waitUntil: 'load' }); await p.waitForTimeout(+opt('first', 1600));
    const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let ys = opt('y') ? opt('y').split(',').map(Number) : opt('at', opt('sel') ? '' : '0,20,40,60,80,100').split(',').filter(Boolean).map((x) => Math.round(max * x / 100));
    if (opt('sel')) ys = [await p.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY), opt('sel'))].concat(ys);
    const out = opt('out', path.join(os.tmpdir(), 'rw5-shots')); fs.mkdirSync(out, { recursive: true }); const im = []; let cur = 0;
    for (const y of ys) { // step there so scroll-driven scenes pass through the same states a person sees
      const n = Math.min(12, Math.ceil(Math.abs(y - cur) / 500)); for (let i = 1; i <= n; i++) { await p.evaluate((v) => scrollTo(0, v), cur + (y - cur) * i / n); await p.waitForTimeout(30); }
      cur = y; await p.waitForTimeout(+opt('wait', 700)); im.push(await p.screenshot({ type: 'jpeg', quality: 82 }));
    }
    const info = await p.evaluate(async () => {
      const small = new Set(); document.querySelectorAll('main *').forEach((e) => { if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.checkVisibility?.()) { const s = parseFloat(getComputedStyle(e).fontSize); if (s < 14 && !e.closest('svg,[aria-hidden=true]')) small.add(e.className + ':' + s); } });
      let n = 0; const t0 = performance.now(); await new Promise((r) => { const k = () => { n++; performance.now() - t0 < 1000 ? requestAnimationFrame(k) : r(); }; requestAnimationFrame(k); });
      return { height: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth, small: [...small].slice(0, 6), fps: Math.round(n / (performance.now() - t0) * 1000), stages: [...document.querySelectorAll('.stage')].map((s) => s.dataset.fallback || ('ready' in s.dataset ? 'ready' : 'not loaded')) };
    });
    const base = path.join(out, `${page0}-${vp}${has('reduced') ? '-calm' : ''}${opt('lang') ? '-' + opt('lang') : ''}`);
    if (has('single')) { im.forEach((x, i) => fs.writeFileSync(`${base}-${i}.jpg`, x)); console.log(im.map((_, i) => path.resolve(`${base}-${i}.jpg`)).join('\n')); }
    else {
      const cols = W > H ? 2 : Math.min(5, im.length), w = W > H ? 800 : 340, h = Math.round(w * H / W), rows = Math.ceil(im.length / cols);
      await sharp({ create: { width: cols * (w + 8), height: rows * (h + 8), channels: 3, background: '#888' } }).composite(await Promise.all(im.map(async (x, i) => ({ input: await sharp(x).resize(w).toBuffer(), left: (i % cols) * (w + 8), top: Math.floor(i / cols) * (h + 8) })))).jpeg({ quality: 80 }).toFile(base + '.jpg'); console.log(path.resolve(base + '.jpg'));
    }
    console.log(JSON.stringify({ ...info, y: ys })); console.log(errs.length ? [...new Set(errs)].join('\n') : 'console clean');
  } catch (e) { console.log('ERR', e.message); process.exitCode = 1; } finally { clearTimeout(kill); await b?.close(); done(); }
})();
