#!/usr/bin/env node
// Whole-site check: node v7/lab/e2e.cjs [--base http://localhost:5100/] [--only pages,links,calm,film,keys,forms,tamil]
// Pages run a few at a time in one browser; everything is reported, exit 1 on any failure.
const { chromium } = require('D:/RW/node_modules/playwright-core'), fs = require('fs'), path = require('path');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; };
const BASE = opt('base', 'http://localhost:5100/'), only = opt('only'), ROOT = path.resolve(__dirname, '..');
const NINE = ['index', 'about', 'academics', 'islamic-education', 'extracurricular', 'life-skills', 'admissions', 'album', 'campus-tour'], ALL = [...NINE, 'privacy', '404'];
let pass = 0; const bad = []; const ok = (c, m) => { if (c) pass++; else { bad.push(m); console.log('  ✗ ' + m); } };
const run = async (jobs, n) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { ok(false, 'crashed: ' + e.message.split('\n')[0]); } } })); };

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const open = async (page, { w = 1366, h = 640, calm = false, q = '', phone = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: phone, hasTouch: phone });
    await c.addInitScript(() => { try { sessionStorage.setItem('rw5-intro', '1'); } catch {} });
    const p = await c.newPage(), errs = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160))); p.on('pageerror', (e) => /^Transition was (aborted|skipped)/.test(e.message) || errs.push(e.message)); /* Chrome drops the fade between pages when it is busy; the page still opens */ p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    p.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText) && errs.push('failed ' + r.url()));
    await p.goto(`${BASE}${page}.html${q}`, { waitUntil: 'load' }); await p.waitForTimeout(500); return { p, errs, end: () => c.close() };
  };
  const through = (p, step = 0.8) => p.evaluate(async (k) => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * k) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } await new Promise((r) => setTimeout(r, 500)); }, step);
  const T = {
    pages: () => ALL.flatMap((pg) => [['desktop', 1366, 640], ['laptop', 1280, 720], ['tablet', 820, 1180, true], ['phone', 390, 760, true], ['small phone', 320, 640, true]].map(([n, w, h, phone]) => async () => {
      const { p, errs, end } = await open(pg, { w, h, phone }); await through(p, w > 1300 || w === 390 ? 0.8 : 2.5);
      const r = await p.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), hs = [...document.querySelectorAll('main :is(h1,h2,h3,h4)')].filter((e) => e.checkVisibility()).map((e) => +e.tagName[1]);
        const vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        return { over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth, h1: hs.filter((x) => x === 1).length, skip: hs.some((x, i) => i && x > hs[i - 1] + 1), dup: ids.filter((x, i) => ids.indexOf(x) !== i),
          broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.checkVisibility()).map((i) => i.src), noalt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
          names: [...document.querySelectorAll('a,button')].filter((e) => vis(e) && !(e.innerText.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))).length,
          small: [...document.querySelectorAll('main button, main input, main select, .site-head a, .site-head button, .apply')].filter((e) => vis(e) && !e.closest('[aria-hidden=true]')).map((e) => [e, (e.closest('label') || e).getBoundingClientRect()]).filter(([, q]) => q.width && (q.height < 43.5 || q.width < 43.5)).map(([e]) => e.className || e.textContent.trim() || e.tagName),
          tiny: [...document.querySelectorAll('main *, footer *')].filter((e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) && vis(e) && !e.closest('svg,[aria-hidden=true]') && parseFloat(getComputedStyle(e).fontSize) < 13.9).length,
          apply: !!document.querySelector('[data-apply]'), leftover: /<x-|\{\{|undefined|NaN|lorem/i.test(document.querySelector('main').innerText) };
      });
      const L = `${pg} (${n})`; ok(!errs.length, `${L}: console/network: ${[...new Set(errs)].slice(0, 3).join(' | ')}`); ok(r.over <= 0, `${L}: sideways overflow ${r.over}px`); ok(r.h1 === 1, `${L}: ${r.h1} h1`); ok(!r.skip, `${L}: heading level skipped`);
      ok(!r.dup.length, `${L}: duplicate ids ${r.dup}`); ok(!r.broken.length, `${L}: broken images ${r.broken}`); ok(!r.noalt, `${L}: images without alt`); ok(!r.names, `${L}: ${r.names} unnamed controls`); ok(!r.small.length, `${L}: small targets ${[...new Set(r.small)].slice(0, 4)}`); ok(!r.tiny, `${L}: ${r.tiny} texts under 14px`); ok(r.apply, `${L}: no admission control`); ok(!r.leftover, `${L}: unfinished text on the page`);
      await end();
    })),
    links: () => [async () => { // every href and asset in the built files resolves
      const htm = Object.fromEntries(ALL.map((x) => [x + '.html', fs.readFileSync(path.join(ROOT, x + '.html'), 'utf8')])); let n = 0;
      for (const [f, s] of Object.entries(htm)) for (const [, h] of s.matchAll(/(?<![\w-])(?:href|src)="([^"]*)"/g)) {
        n++; if (/^(https?:|tel:|mailto:)/.test(h)) continue; ok(h && h !== '#', `${f}: dead link "${h}"`); const [file, id] = h.split('?')[0].split('#'), t = file || f;
        ok(fs.existsSync(path.join(ROOT, t)), `${f}: missing ${h}`); if (id && htm[t]) ok(htm[t].includes(`id="${id}"`), `${f}: no #${id} in ${t}`);
      }
      for (const [f, s] of Object.entries(htm)) for (const [, set] of s.matchAll(/srcset="([^"]*)"/g)) for (const x of set.split(',')) ok(fs.existsSync(path.join(ROOT, x.trim().split(' ')[0])), `${f}: missing ${x}`);
      const nav = htm['index.html'].match(/<nav class="menu__nav"[\s\S]*?<\/nav>/)[0]; NINE.forEach((x) => ok(nav.includes(`href="${x}.html"`), `menu lacks ${x}`)); console.log(`  ${n} links and assets`);
    }],
    calm: () => ALL.map((pg) => async () => { // reduced motion: nothing hidden, nothing keeps moving
      const { p, errs, end } = await open(pg, { calm: true }); await through(p, 1.5);
      ok(await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused && !v.src)), `${pg} (calm): a film started by itself`);
      const r = await p.evaluate(async () => ({ hid: [...document.querySelectorAll('main :is(h1,h2,h3,p,li,a,figure)')].filter((e) => e.checkVisibility() && !e.closest('[aria-hidden=true],dialog,details') && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 30)), run: await (async () => { const on = (l) => l.filter((a) => a.playState === 'running'), l = on(document.getAnimations()); await new Promise((r) => setTimeout(r, 300)); return on(l).length; })() })); // the instant colour changes of the header last one frame; only what keeps going counts
      ok(!r.hid.length, `${pg} (calm): hidden content ${r.hid.slice(0, 3)}`); ok(!r.run, `${pg} (calm): ${r.run} animations still running`); ok(!errs.length, `${pg} (calm): ${errs[0]}`); await end();
    }),
    film: () => [...NINE.flatMap((pg) => [{}, { w: 390, h: 760, phone: true }].map((v) => async () => { // every clip plays when seen, the covered or passed one stops
      const { p, errs, end } = await open(pg, v), L = `${pg}${v.phone ? ' (phone)' : ''}`;
      for (const f of await p.locator('main [data-clip]:not(dialog *)').all()) { if (!await f.isVisible()) continue; // the chooser hides the other stages
        await f.evaluate((e) => (e.closest('.reel__panel') || e).scrollIntoView({ block: e.closest('.reel__panel') ? 'start' : 'center', behavior: 'instant' }));
        const r = await f.evaluate(async (e) => { const v = e.querySelector('video'), t0 = Date.now(); while ((v.paused || v.currentTime < 0.05) && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 60)); return { on: !v.paused && v.currentTime > 0, src: v.src.split('/').pop(), n: [...document.querySelectorAll('video')].filter((x) => !x.paused).length, tall: innerWidth / innerHeight <= 0.8 }; });
        ok(r.on, `${L}: ${r.src || 'a clip'} did not play`); ok(r.n <= 7, `${L}: ${r.n} films play at once`); ok(r.src.endsWith('-p.mp4') === r.tall || !r.tall, `${L}: ${r.src} is the wide film on a phone`);
      }
      await p.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(400); ok(await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)), `${L}: a film plays on out of sight`); ok(!errs.length, `${L}: ${errs[0]}`); await end();
    })), async () => { // the visitor's own pause is kept; with reduced motion the button still plays
      const { p, end } = await open('extracurricular'), f = p.locator('.opener [data-clip]'), b = f.locator('[data-clip-btn]'), on = () => f.evaluate((e) => !e.querySelector('video').paused); await b.click(); ok(!await on(), 'pause button pauses');
      await p.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' })); await p.waitForTimeout(300); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400); ok(!await on(), 'a paused film stays paused'); await b.click(); await p.waitForTimeout(300); ok(await on(), 'play button plays'); await end();
      const c = await open('extracurricular', { calm: true }); await c.p.locator('.opener [data-clip-btn]').click(); await c.p.waitForTimeout(500); ok(await c.p.evaluate(() => !document.querySelector('.opener video').paused), 'reduced motion: the button plays the film'); await c.end();
    }],
    tools: () => [async () => { // class chooser → enquiry, campus map, at-home list
      let { p, errs, end } = await open('index'); await p.locator('[data-pick]', { hasText: /^Grade 6$/ }).click(); ok(await p.locator('[data-pick][aria-pressed=true]').count() === 1, 'chooser: one class is pressed');
      await p.locator('.pick a[href*="#enquiry"]:visible').click(); await p.waitForLoadState('load'); ok(await p.inputValue('#f-class') === 'Grade 6', 'chooser: the enquiry opens with the class filled in'); ok(!errs.length, 'chooser: ' + errs[0]); await end();
      for (const v of [{}, { w: 390, h: 760, phone: true }]) { ({ p, errs, end } = await open('campus-tour', v)); const all = p.locator('[data-place]'), n = await all.count(); ok(n >= 8, `map: ${n} places`);
        for (let i = 0; i < n; i++) { const b = all.nth(i); await b.click(); await p.waitForTimeout(500); const d = p.locator('dialog.place[open]'); ok(await d.count() === 1, `map: place ${i} opens`); ok(await d.evaluate((e) => { const v = e.querySelector('video'), q = e.getBoundingClientRect(); return (!v || !v.paused) && q.left >= 0 && q.right <= innerWidth + 1 && e.scrollWidth <= e.clientWidth; }), `map: place ${i} plays and fits`);
          await p.keyboard.press('Escape'); ok(await p.locator('dialog[open]').count() === 0 && await b.evaluate((e) => e === document.activeElement && [...document.querySelectorAll('dialog video')].every((v) => v.paused)), `map: place ${i} closes, stops, and gives the focus back`); }
        ok(!errs.length, 'map: ' + errs[0]); await end(); }
      ({ p, end } = await open('life-skills')); const box = p.locator('.ls-try input'); ok(await box.count() === 6, 'six things to try'); await box.nth(2).check(); await p.reload(); ok(await box.nth(2).isChecked() && !await box.nth(1).isChecked(), 'ticks are remembered'); await end();
    }],
    keys: () => [async () => {
      const { p, end } = await open('about'); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.className) === 'skip', 'first Tab is the skip link');
      for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const e = document.activeElement, q = e.getBoundingClientRect(), s = getComputedStyle(e); return { n: e.className || e.tagName, on: q.bottom > 0 && q.top < innerHeight, ring: s.outlineStyle !== 'none' || s.boxShadow !== 'none' }; }); ok(r.on && r.ring, `focus not visible on ${r.n}`); } await end();
      const m = await open('about', { w: 390, h: 760, phone: true }); await m.p.click('[data-menu-open]'); ok(await m.p.evaluate(() => document.getElementById('menu').open && getComputedStyle(document.documentElement).overflowY === 'hidden'), 'menu opens and holds the page still'); await m.p.keyboard.press('Escape'); ok(await m.p.evaluate(() => !document.getElementById('menu').open && getComputedStyle(document.documentElement).overflowY !== 'hidden'), 'menu closes on Escape and scrolling returns'); await m.p.click('[data-menu-open]'); await Promise.all([m.p.waitForURL(/album/), m.p.click('.menu__nav a[href="album.html"]')]); ok(true, ''); await m.end();
    }],
    tamil: () => ALL.map((pg) => async () => { const { p, errs, end } = await open(pg, { w: 390, h: 760, phone: true, q: '?lang=ta' }); await through(p, 2);
      const r = await p.evaluate(() => ({ l: document.documentElement.lang, over: document.documentElement.scrollWidth - innerWidth, en: [...document.querySelectorAll('main :is(h1,h2,h3,p,button,label)')].filter((e) => e.checkVisibility() && /[a-z]{4,} [a-z]{3,} [a-z]{3,}/i.test(e.innerText) && !/[\u0B80-\u0BFF]/.test(e.innerText) && !e.closest('address,[lang=en]')).map((e) => e.innerText.slice(0, 40)) }));
      ok(r.l === 'ta', `${pg}: lang not ta`); ok(r.over <= 0, `${pg} (ta): overflow ${r.over}px`); ok(!r.en.length, `${pg} (ta): ${r.en.length} English texts, e.g. ${r.en.slice(0, 2).join(' / ')}`); ok(!errs.length, `${pg} (ta): ${errs[0]}`); await end(); }),
    forms: () => [async () => {
      const { p, errs, end } = await open('admissions'); const f = p.locator('#enquiry form'); await f.locator('[type=submit]').click(); const inv = await f.locator('[aria-invalid=true]').count(); ok(inv >= 3, `empty form flags required fields (${inv})`); ok(await p.evaluate(() => !!document.activeElement.closest('#enquiry')), 'focus moves to the error'); ok(!errs.length, 'form errors in console: ' + errs[0]); await end();
    }]
  };
  const names = only ? only.split(',') : Object.keys(T);
  for (const n of names) { const t0 = Date.now(), before = bad.length; await run(T[n](), 2); console.log(`${bad.length === before ? '✓' : '✗'} ${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  await b.close(); console.log(`\n${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
})();
