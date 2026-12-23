// The header fits at every width, in both languages: node lab/header.cjs
const { chromium } = require('D:/RW/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ channel: 'chrome' }), t0 = Date.now(); let bad = 0;
  await Promise.all(['en', 'ta'].map(async (l) => { const p = await b.newPage(); await p.goto('http://localhost:5100/404.html?lang=' + l, { waitUntil: 'domcontentloaded' });
    for (const w of [320, 360, 379, 390, 430, 599, 600, 820, 1219, 1220, 1280, 1366, 1439, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 640 });
    const r = await p.evaluate(async () => { await document.fonts.ready; const k = [...document.querySelectorAll('.site-head > *, .site-nav a, .brand__name > span')].filter((e) => e.checkVisibility()).map((e) => ({ n: e.className || e.textContent, q: e.getBoundingClientRect(), spill: e.scrollWidth - e.clientWidth })); const top = k.filter((x) => /brand$|brand__name|Matriculation|site-nav|lang|menu-btn/.test(x.n)).sort((a, c) => a.q.left - c.q.left); return { out: k.filter((x) => x.q.right > innerWidth - 8).map((x) => x.n), hit: top.filter((x, i) => x.n !== 'brand' && !/Matric/.test(x.n) && top.some((o) => o !== x && o.q.left < x.q.left && o.q.right > x.q.left + 1)).map((x) => x.n), spill: k.filter((x) => /lang|menu-btn/.test(x.n) && x.spill > 1).map((x) => x.n) }; });
    if (r.out.length || r.hit.length || r.spill.length) { bad++; console.log(l, w, JSON.stringify(r)); } } }));
  console.log(bad ? bad + ' widths fail' : 'header fits at all widths', Date.now() - t0 + 'ms'); await b.close(); process.exit(bad ? 1 : 0); })();
