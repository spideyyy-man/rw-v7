// School album: opening book, category filters (state in ?show=), picture viewer.
import { gsap, ScrollTrigger, MQ } from './motion.js';
import { reduced, t, lang } from './site.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const album = $('#album'), shots = $$('.shot'), filters = $$('[data-filter]'), bar = $('[data-filters]'), root = document.documentElement;
const inCat = (s, c) => !c || (s.dataset.cat || '').split(' ').includes(c);
const label = (c) => $(`[data-filter="${c}"] span`).textContent;
const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };

/** Run a DOM change as a view transition where the browser and the visitor allow it. */
function morph(change, chrome = false) {
  if (reduced || !document.startViewTransition) { change(); return Promise.resolve(); }
  root.classList.toggle('vt', chrome); // header and filters stay on top only when re-filtering; the viewer must cover them
  const v = document.startViewTransition(change);
  return v.finished.catch(() => {}).finally(() => root.classList.remove('vt'));
}

/* ---- filters ---- */
bar.hidden = false;
filters.forEach((b) => {
  const n = shots.filter((s) => inCat(s, b.dataset.filter)).length;
  $('[data-n]', b).textContent = n; b.classList.toggle('is-none', !n);
});
let current = '';
function apply(c) {
  current = c;
  filters.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === c));
  shots.forEach((s) => { s.hidden = !inCat(s, c); });
  $$('.event, .year').forEach((e) => { e.hidden = !e.querySelector('.shot:not([hidden])'); });
  album.classList.toggle('is-filtered', !!c);
  const n = shots.filter((s) => !s.hidden).length;
  $('[data-count]').textContent = !n ? '' : c
    ? t(`${label(c)}: ${n} ${n === 1 ? 'picture' : 'pictures'}`, `${label(c)}: ${n} படங்கள்`) : t(`${n} pictures`, `${n} படங்கள்`);
  $('[data-empty]').hidden = !!n;
  $('[data-empty-text]').textContent = n ? '' : t(`No pictures here yet for ${label(c).toLowerCase()}. The school will add them.`, `${label(c)}: இங்கே இன்னும் படங்கள் இல்லை. பள்ளி அவற்றைச் சேர்க்கும்.`);
}
async function show(c, { push = true } = {}) {
  if (c === current) return;
  if (push) { const u = new URL(location.href); c ? u.searchParams.set('show', c) : u.searchParams.delete('show'); history.pushState(null, '', u); }
  const name = () => shots.forEach((s, i) => { s.style.viewTransitionName = !reduced && onScreen(s) ? `shot-${i}` : ''; });
  name();
  await morph(() => {
    apply(c);
    if (album.getBoundingClientRect().top < 0) scrollTo({ top: album.offsetTop - $('.site-head').offsetHeight, behavior: 'instant' });
    name();
  }, true);
  shots.forEach((s) => { s.style.viewTransitionName = ''; });
  ScrollTrigger.refresh();
}
const fromUrl = () => { const c = new URLSearchParams(location.search).get('show') || ''; return filters.some((b) => b.dataset.filter === c) ? c : ''; };
bar.addEventListener('click', (e) => {
  const b = e.target.closest('[data-filter]'); if (!b) return;
  const row = b.parentElement; row.scrollTo({ left: b.offsetLeft - row.clientWidth / 3, behavior: reduced ? 'auto' : 'smooth' });
  show(b.dataset.filter);
});
$('[data-show-all]').addEventListener('click', () => { show(''); filters[0].focus({ preventScroll: true }); });
addEventListener('popstate', () => show(fromUrl(), { push: false }));
apply(fromUrl());
if (current) album.scrollIntoView({ behavior: 'instant' });
new IntersectionObserver(([e]) => bar.classList.toggle('is-stuck', e.boundingClientRect.top < 0 && !e.isIntersecting)).observe($('.opening'));

/* ---- viewer ---- */
const v = $('.viewer'), big = $('[data-v-img]'); let list = [], at = 0;
const imgOf = (s) => $('img', s);
function fill(i) {
  at = (i + list.length) % list.length;
  const s = list[at], im = imgOf(s);
  big.srcset = im.srcset; big.sizes = '100vw'; big.src = im.src; big.alt = im.alt; big.width = im.width; big.height = im.height;
  $('[data-v-cap]').textContent = $('figcaption', s).textContent;
  $('[data-v-event]').textContent = $('h3', s.closest('.event')).textContent;
  $('[data-v-pos]').textContent = `${at + 1} / ${list.length}`;
  for (const d of [1, -1]) { const n = imgOf(list[(at + d + list.length) % list.length]), p = new Image(); p.sizes = '100vw'; p.srcset = n.srcset; }
}
const swap = (from, to) => { from.style.viewTransitionName = 'album-shot'; return () => { from.style.viewTransitionName = ''; to.style.viewTransitionName = 'album-shot'; }; };
const unname = () => { for (const el of [big, ...shots.map(imgOf)]) el.style.viewTransitionName = ''; };
album.addEventListener('click', (e) => {
  const a = e.target.closest('.shot a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); list = shots.filter((s) => !s.hidden);
  const s = a.closest('.shot'), next = swap(imgOf(s), big);
  morph(async () => { fill(list.indexOf(s)); next(); v.showModal(); root.style.overflow = 'hidden'; await big.decode().catch(() => {}); }).then(unname);
});
function close() {
  const s = list[at], back = imgOf(s), next = swap(big, back);
  morph(() => {
    v.close(); root.style.overflow = '';
    if (!onScreen(back)) back.scrollIntoView({ block: 'center', behavior: 'instant' });
    next(); $('a', s).focus({ preventScroll: true });
  }).then(unname);
}
function step(d) {
  fill(at + d);
  if (!reduced) gsap.fromTo(big, { x: 48 * d, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, overwrite: true, clearProps: 'transform,opacity' });
}
$('[data-v-prev]').addEventListener('click', () => step(-1));
$('[data-v-next]').addEventListener('click', () => step(1));
$('[data-v-close]').addEventListener('click', close);
v.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
v.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
let x0 = null; const pic = $('.viewer__pic');
pic.addEventListener('pointerdown', (e) => { x0 = e.isPrimary ? e.clientX : null; });
pic.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50 && (visualViewport?.scale ?? 1) < 1.05) step(e.clientX < x0 ? 1 : -1); x0 = null; });
if (lang === 'ta') [['prev', 'முந்தைய படம்'], ['next', 'அடுத்த படம்'], ['close', 'மூடு']].forEach(([k, s]) => $(`[data-v-${k}]`).setAttribute('aria-label', s));

/* ---- motion ---- */
gsap.matchMedia().add({ motion: MQ.motion, desk: MQ.desk }, (ctx) => {
  const { motion, desk } = ctx.conditions; if (!motion) return;
  // The album starts closed; then its cover turns over.
  const book = $('.book'), leaf = $('.book__leaf'), left = $('.book__page--l'); book.classList.add('is-bound');
  $('.book__inside').append(left); // the left page is the back of the cover, so it comes round with it
  gsap.timeline({ delay: 0.5, defaults: { duration: 1.8, ease: 'power2.inOut' } })
    .fromTo(leaf, { rotationY: 0 }, { rotationY: -180 }).fromTo(book, { xPercent: -25 }, { xPercent: 0 }, 0);
  // Each year's opening picture grows to full width as it arrives.
  $$('.shot--bleed .photo img').forEach((im) => gsap.from(im, { scale: 0.8, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: im, start: 'top bottom', end: 'top 15%', scrub: 0.4 } }));
  // The strip of hands is drawn across like a contact sheet.
  if (desk) gsap.fromTo('.spread--strip', { xPercent: 9 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.spread--strip', start: 'top bottom', end: 'top 25%', scrub: 0.5 } });
  // 2018–19: prints settle on to the page.
  gsap.utils.toArray('[data-year="2018–19"] .shot:not(.shot--bleed) .photo').forEach((p, i) => gsap.from(p, { rotation: i % 2 ? 3 : -3, y: 40, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'top 60%', scrub: 0.5 } }));
  return () => { book.classList.remove('is-bound'); book.prepend(left); };
});
