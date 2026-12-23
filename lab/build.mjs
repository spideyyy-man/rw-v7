#!/usr/bin/env node
// Builds v7/*.html from src/layout.html + src/pages/*.html.   node lab/build.mjs [page ...]   (test.data.mjs adds --school and --out)
// Macros: <x-photo id>, <x-clip id>, <x-fact k>, <x-notices>, <x-calendar>, <x-transport>, <x-quotes>, <x-stroke k>, <x-icon n>, {{school.path}}. See CONTRACT.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const opt = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv.splice(i, 2)[1]; };
const OUT = opt('out') || ROOT, school = JSON.parse(read(opt('school') || 'school.json'));
const photos = JSON.parse(read('lab/photos.json'));
const clips = JSON.parse(read('lab/clips.json'));
const mark = JSON.parse(read('lab/mark.json'));
const STROKES = { tick: mark.p0, w: mark.p1, a: mark.p2, y: mark.p3 };
const BOX = { tick: '68 72 202 238', w: '158 192 119 118', a: '240 192 119 118', y: '220 195 227 226' };
const ICONS = {
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  menu: '<path d="M3 8h18M3 16h18"/>', prev: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  apply: '<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 13.5l2.2 2.3 4-5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.8a12 12 0 0 0 4.7 4.7L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  chat: '<path d="M4 20l1.3-4A8 8 0 1 1 8.400 19z"/>', mail: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>', pin: '<path d="M12 21s7-6.300 7-11a7 7 0 0 0-14 0c0 4.700 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>'
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const get = (k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), school);
const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));
// "What · 2022–23 · filmed when the school followed CBSE": the CBSE note is given once, in the footer.
const shortPlate = (s) => (s || '').split(' · ').filter((x) => !/CBSE/.test(x)).join(' · ');

function photo(a, page) {
  const p = photos[a.id];
  if (!p) throw new Error(`${page}: unknown or review-only photo "${a.id}"`);
  const big = p.webp[p.webp.length - 1];
  const srcset = p.webp.map(([w, , f]) => `assets/img/${f} ${w}w`).join(', ');
  const alt = a.alt ?? p.alt;
  const pos = a.pos ?? `${p.focal?.x ?? 50}% ${p.focal?.y ?? 50}%`;
  const cap = a.caption === 'none' ? '' :
    `<figcaption data-ta="${esc(a['caption-ta'] || shortPlate(p.plateTa))}">${esc(a.caption || shortPlate(p.plate))}</figcaption>`;
  const load = 'eager' in a ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<figure class="photo ${a.class || ''}"><img src="assets/img/${a.id}-1280.jpg" srcset="${srcset}" sizes="${a.sizes || '100vw'}" width="${big[0]}" height="${big[1]}" alt="${esc(alt)}" data-ta-alt="${esc(p.altTa || '')}" ${load} decoding="async" style="object-position:${pos}">${cap}</figure>`;
}
function fact(a, page) {
  const v = get(a.k);
  if (v === undefined) throw new Error(`${page}: unknown fact "${a.k}"`);
  if (v === null) return `<span class="tbc" data-fact="${a.k}"><span class="tbc__tag" data-ta="பள்ளி உறுதி செய்ய வேண்டும்">To be confirmed</span> <span${a.ta ? ` data-ta="${esc(a.ta)}"` : ''}>${esc(a.label || '')}</span></span>`;
  if (typeof v === 'object') return `<span data-fact="${a.k}"${v.ta ? ` data-ta="${esc(v.ta)}"` : ''}>${esc(v.value)}</span>${v.provisional ? ' <span class="tbc__tag" data-ta="தற்காலிகம்">Provisional</span>' : ''}`;
  return `<span data-fact="${a.k}">${esc(v)}</span>`;
}
/** Fee table. Real figures come from school.json; made-up ones only ever reach admissions.sample.html, which git ignores. */
function fees(f, sample) {
  if (!f) return '';
  const rs = (n) => '₹' + n.toLocaleString('en-IN');
  return `<section class="section" id="fees" data-tone="grey" aria-labelledby="fee-h"><div class="wrap"><h2 id="fee-h" data-ta="கட்டணம்">Fees</h2>${sample ? '<p class="fees__sample" data-ta="மாதிரி எண்கள் மட்டும். இவை ரைட்வே பள்ளியின் கட்டணம் அல்ல.">Sample figures only. These are not Rightway\'s fees.</p>' : ''}<table class="fees"><thead><tr><th scope="col" data-ta="நிலை">Stage</th><th scope="col" data-ta="சேர்க்கை (ஒரு முறை)">Admission, once</th><th scope="col" data-ta="ஒரு பருவம்">Each term</th><th scope="col" data-ta="முதல் ஆண்டு">First year, ${f.terms} terms</th></tr></thead><tbody>${f.rows.map((r) => `<tr><th scope="row" data-ta="${esc(r.ta)}">${esc(r.stage)}</th><td>${rs(r.admission)}</td><td>${rs(r.term)}</td><td>${rs(r.admission + f.terms * r.term)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
const stroke = (a) => `<svg class="stroke stroke--${a.k} ${a.class || ''}" viewBox="${BOX[a.k]}" aria-hidden="true" focusable="false"><path d="${STROKES[a.k]}"/></svg>`;
const icon = (a) => `<svg class="icon ${a.class || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[a.n]}</svg>`;

/** A looping piece of the school's film (lab/clips.mjs). The first frame is a normal picture; assets/js/clips.js plays the film over it. "tall": always the upright cut. */
function clip(a, page) {
  const c = clips[a.id]; if (!c) throw new Error(`${page}: unknown clip "${a.id}"`);
  const f = `assets/clips/${a.id}`, at = ` style="object-position:${c.focus ?? 50}% 50%"`, tall = 'tall' in a, cap = a.caption === 'none' ? '' : `<figcaption data-ta="${esc(a['caption-ta'] || c.capTa)}">${esc(a.caption || c.cap)}</figcaption>`;
  return `<figure class="photo clip ${a.class || ''}" data-clip><div class="clip__move"><picture>${tall ? '' : `<source media="(max-aspect-ratio:4/5)" srcset="${f}-p.webp" width="540" height="720">`}<img src="${f}${tall ? '-p' : ''}.webp" width="${tall ? 540 : 1280}" height="720" alt="${esc(c.alt)}" ${'eager' in a ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${at}></picture><video${at} muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div><button class="clip__btn" type="button" data-clip-btn aria-label="Play the film" hidden>${icon({ n: 'play', class: 'i-play' })}${icon({ n: 'pause', class: 'i-pause' })}</button>${cap}</figure>`;
}
/* ---- what the school supplies later. Nothing is printed while a list in school.json is empty. ---- */
const both = (o, k = 'value') => (o.ta ? `<span data-ta="${esc(o.ta)}">${esc(o[k])}</span>` : `<span lang="en">${esc(o[k])}</span>`); // no Tamil yet: the English stays
const day = (iso, l) => new Date(iso + 'T00:00:00Z').toLocaleDateString(l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const isDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s));
const when = (e) => { for (const d of [e.date, e.to].filter((x) => x !== undefined)) if (!isDay(d)) throw new Error(`school.json: "${d}" is not a YYYY-MM-DD date`); const s = (l) => day(e.date, l) + (e.to ? ' – ' + day(e.to, l) : ''); return `<time datetime="${e.date}" data-ta="${s('ta-IN')}">${s('en-IN')}</time>`; };
const DATA = {
  notices: () => { const l = school.notices || []; l.forEach((n) => { if (!isDay(n.until)) throw new Error('school.json: every notice needs "until": "YYYY-MM-DD"'); });
    return l.length ? `<aside class="notice" data-tone="night" aria-label="Notices"><ul class="wrap plain">${l.map((n) => `<li data-until="${n.until}">${both(n)}</li>`).join('')}</ul></aside>` : ''; },
  calendar: () => { const l = [...(school.calendar || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
    return l.length ? `<section class="section cal" id="calendar" data-tone="paper" aria-labelledby="cal-h"><div class="wrap"><h2 id="cal-h" data-ta="பள்ளி நாட்காட்டி">School calendar</h2><ol class="plain cal__list">${l.map((e) => `<li data-until="${e.to || e.date}">${when(e)}<h3>${both(e)}</h3></li>`).join('')}</ol></div></section>` : ''; },
  transport: () => { const l = school.transport.routes || [];
    return l.length ? `<table class="fees"><thead><tr><th scope="col" data-ta="வழித்தடம்">Route</th><th scope="col" data-ta="புறப்படும் நேரம்">Leaves</th><th scope="col" data-ta="ஒரு பருவம்">Each term</th></tr></thead><tbody>${l.map((r) => `<tr><th scope="row">${both(r)}</th><td>${esc(r.leaves)}</td><td>₹${r.term.toLocaleString('en-IN')}</td></tr>`).join('')}</tbody></table>` : `<p class="lede">${both(school.transport.ask)}</p>`; },
  quotes: () => { const l = school.quotes || []; l.forEach((q) => { if (q.consent !== true) throw new Error('school.json: a quote needs "consent": true, written permission from the parent'); });
    return l.length ? `<section class="section quotes" data-tone="ink" aria-labelledby="quo-h"><div class="wrap"><h2 id="quo-h" data-ta="பெற்றோர் சொல்வது">What parents say</h2><ul class="plain quotes__list">${l.map((q) => `<li><blockquote>${both(q)}</blockquote><p class="muted">${esc(q.who)}</p></li>`).join('')}</ul></div></section>` : ''; }
};
/** A section takes its colour from its first picture, so words and photograph share one light. data-own keeps the theme's colour. */
const tint = (html) => html.replace(/<(section|article)\b([^>]*)>([\s\S]*?)(?=<\/\1>)/g, (all, tag, a, body) => {
  if (tag === 'section') body = tint(body);
  const id = /data-own|style=/.test(a) ? null : body.match(/<x-(photo|clip)\s[^>]*?id="([^"]+)"/), t = id && { photo: photos, clip: clips }[id[1]][id[2]]?.tone;
  return `<${tag}${a}${t ? ` style="--bg:${t}"` : ''}>${body}`;
});

function expand(html, page) {
  return tint(html.replace(/<x-(notices|calendar|transport|quotes)>/g, (_, k) => DATA[k]()))
    .replace(/<x-(photo|clip|fact|stroke|icon)\s([^>]*?)\/?>(?:<\/x-\1>)?/g, (_, t, s) => ({ photo, clip, fact, stroke, icon })[t](attrs(s), page))
    .replace(/\{\{school\.([\w.]+)\}\}/g, (_, k) => {
      const v = get(k); if (v == null) return ''; return esc(typeof v === 'object' ? v.value : v);
    });
}

const layout = read('src/layout.html');
const all = fs.readdirSync(path.join(ROOT, 'src/pages')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
const want = process.argv.slice(2);
for (const page of want.length ? want : all) {
  const src = read(`src/pages/${page}.html`);
  const m = src.match(/^<!--(\{[\s\S]*?\})-->/);
  if (!m) throw new Error(`${page}: first line must be <!--{"title":...}-->`);
  const meta = JSON.parse(m[1]);
  const css = fs.existsSync(path.join(ROOT, `assets/css/${page}.css`)) ? `<link rel="stylesheet" href="assets/css/${page}.css">` : '';
  const js = fs.existsSync(path.join(ROOT, `assets/js/${page}.js`)) ? `<script type="module" src="assets/js/${page}.js"></script>` : '';
  let html = layout
    .replace('<!--MAIN-->', () => src.slice(m[0].length).trim()).replace('<!--CSS-->', css).replace('<!--JS-->', js)
    .replaceAll('{{title}}', esc(meta.title)).replaceAll('{{desc}}', esc(meta.desc)).replaceAll('{{page}}', page).replaceAll('{{tone}}', meta.tone || 'paper');
  html = html.replace(new RegExp(`(<a\\b[^>]*href="${page}\\.html")(?=[^>]*data-nav)`, 'g'), '$1 aria-current="page"');
  const real = school.admissions.feeTable;
  fs.writeFileSync(path.join(OUT, `${page}.html`), expand(html.replace('<x-fees>', () => fees(real)), page));
  if (page === 'admissions' && !real && OUT === ROOT && fs.existsSync(path.join(ROOT, 'lab/fees.sample.json'))) fs.writeFileSync(path.join(ROOT, 'admissions.sample.html'), expand(html.replace('<x-fees>', () => fees(JSON.parse(read('lab/fees.sample.json')), true)), page));
  console.log('built', page);
}
