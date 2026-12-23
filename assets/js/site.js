// Site chrome: language, menu, header tone, admission control. Page scripts import what they need from here.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const saveData = !!navigator.connection?.saveData;

/* ---- language: every text element carries its Tamil in data-ta ---- */
const q = new URLSearchParams(location.search).get('lang');
let store; try { store = localStorage; } catch { /* storage blocked: the choice lasts for this page only */ }
if (q === 'ta' || q === 'en') store?.setItem('rw5-lang', q);
export const lang = (q || store?.getItem('rw5-lang')) === 'ta' ? 'ta' : 'en';
if (lang === 'ta') {
  document.documentElement.lang = 'ta';
  document.querySelectorAll('[data-ta]').forEach((el) => { if (el.dataset.ta) el.innerHTML = el.dataset.ta; });
  document.querySelectorAll('[data-ta-alt]').forEach((el) => { if (el.dataset.taAlt) el.alt = el.dataset.taAlt; });
  document.querySelectorAll('[data-ta-placeholder]').forEach((el) => { el.placeholder = el.dataset.taPlaceholder; });
}
document.documentElement.classList.remove('ta-pending');
/** Text made by script: t('English', 'தமிழ்') */
export const t = (en, ta) => (lang === 'ta' && ta ? ta : en);

document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
  if (lang === 'ta') { b.textContent = 'English'; b.lang = 'en'; b.setAttribute('aria-label', 'Switch to English'); }
  b.addEventListener('click', () => {
    store?.setItem('rw5-lang', lang === 'ta' ? 'en' : 'ta');
    const u = new URL(location.href); u.searchParams.set('lang', lang === 'ta' ? 'en' : 'ta'); location.replace(u);
  });
});

/* ---- notices and calendar dates leave by themselves once they are over (school.json) ---- */
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
document.querySelectorAll('[data-until]').forEach((li) => { if (li.dataset.until < today) { const box = li.closest('aside,section'); li.remove(); if (!box.querySelector('[data-until]')) box.remove(); } });

/* ---- menu ---- */
const menu = document.getElementById('menu');
document.querySelector('[data-menu-open]')?.addEventListener('click', () => { menu.showModal(); });
menu?.querySelector('[data-menu-close]').addEventListener('click', () => menu.close());
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });

/* ---- header: takes the tone of the section under it, steps aside on the way down ---- */
const head = document.querySelector('.site-head');
let lastY = scrollY, queued = false;
export function syncHead() {
  queued = false;
  const y = scrollY, probe = head.offsetHeight / 2;
  let tone = document.body.dataset.tone;
  for (const s of document.querySelectorAll('main [data-tone], .site-foot')) {
    const r = s.getBoundingClientRect();
    if (r.height && r.top <= probe && r.bottom > probe) tone = s.dataset.tone; // the innermost match wins (document order)
  }
  if (head.dataset.tone !== tone) head.dataset.tone = tone;
  if (Math.abs(y - lastY) > 6) { head.classList.toggle('is-away', y > lastY && y > 200); lastY = y; }
}
const queueHead = () => { if (!queued) { queued = true; requestAnimationFrame(syncHead); } };
addEventListener('scroll', queueHead, { passive: true }); addEventListener('resize', queueHead); syncHead();
/** Change a section's tone while scrolling (pinned scenes); the header follows. */
export function setTone(el, tone) { if (el.dataset.tone !== tone) { el.dataset.tone = tone; queueHead(); } }

/* ---- the admission control steps aside while the enquiry form itself is on screen ---- */
const apply = document.querySelector('[data-apply]'), form = document.getElementById('enquiry');
if (apply && form) new IntersectionObserver(([e]) => apply.classList.toggle('is-away', e.isIntersecting), { threshold: 0.15 }).observe(form);
