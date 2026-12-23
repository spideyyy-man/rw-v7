/* 3D campus tour: the place where the real tour will go.
 * When it exists, set data-tour-src on #campus-tour-mount (src/pages/campus-tour.html) to an ES module URL, e.g.
 * "../tour/main.js" (resolved against this file), and rebuild. The module exports `default async function mount(el)`: it fills `el`, and must
 * bring its own keyboard controls, a reduced-motion mode and a text alternative. If it fails, the placeholder stays.
 */
import { gsap, ScrollTrigger, film, MQ } from './motion.js';
import { start, stop } from './clips.js';

const mount = document.getElementById('campus-tour-mount'), waiting = document.querySelector('[data-tour-placeholder]');
if (mount.dataset.tourSrc) {
  try { await (await import(mount.dataset.tourSrc)).default(mount); waiting.hidden = true; }
  catch (e) { console.error('Campus tour did not start:', e); mount.replaceChildren(); }
}

// Tap a place on the picture: its film opens in a dialog, and stops when that closes.
document.querySelectorAll('[data-place]').forEach((b) => b.addEventListener('click', () => { const d = document.getElementById('place-' + b.dataset.place); d.showModal(); start(d.querySelector('[data-clip]')); }));
document.querySelectorAll('.place').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-place-close]')) d.close(); });
  d.addEventListener('close', () => stop(d.querySelector('[data-clip]')));
});
const map = document.querySelector('.map'); const first = map.querySelector('.map__pin'); map.scrollLeft = first.offsetLeft - first.offsetWidth / 2 - 16; // a narrow phone starts at the front steps
// Walk in on film: scrolling plays one clip per stop, then wipes to the next.
const walk = document.querySelector('.walk'), stops = [...walk.querySelectorAll('.walk__stop')], cards = [...walk.querySelectorAll('.walk__card')], WIPE = 0.22, ease = gsap.parseEase('power2.inOut'), on = (v) => ease(gsap.utils.clamp(0, 1, v));
gsap.matchMedia().add(MQ.motion, () => {
  walk.classList.add('is-live');
  const clips = [], need = (i) => { // a clip downloads only when the visitor is about to reach it
    if (!stops[i] || clips[i]) return; const c = stops[i].querySelector('canvas'); clips[i] = {};
    film(c, c.dataset.film).then((f) => { clips[i] = f; show(state.p); }).catch(() => {}); // the photograph underneath stays
  };
  const show = (p) => {
    const at = p * stops.length;
    stops.forEach((s, i) => {
      const last = i === stops.length - 1, k = i ? on((at - i + WIPE) / WIPE) : 1, gone = last ? 0 : on((at - i - 1 + WIPE) / WIPE);
      s.style.clipPath = `inset(0 0 0 ${(1 - k) * 100}%)`; s.style.visibility = k ? '' : 'hidden';
      s.firstElementChild.style.transform = `translateX(${(1 - k - gone) * 30}%)`; // the new place pushes the old one aside
      const seen = (i ? on((at - i) / 0.12) : 1) - (last ? 0 : on((at - i - 1 + WIPE + 0.12) / 0.12)); // one card at a time: down before the push, up after it
      cards[i].style.clipPath = `inset(${(1 - seen) * 100}% 0 0 0)`; cards[i].style.visibility = seen > 0 ? '' : 'hidden';
      clips[i]?.set?.(at - i + (i ? WIPE : 0));
    });
    if (st.isActive) { need(Math.floor(at)); need(Math.floor(at + 0.7)); }
  };
  const state = { p: 0 }, st = gsap.to(state, { p: 1, ease: 'none', onUpdate: () => show(state.p), scrollTrigger: { trigger: '.walk__run', start: 'top top', end: 'bottom bottom', scrub: 0.5 } }).scrollTrigger;
  const near = ScrollTrigger.create({ trigger: walk, start: 'top 150%', once: true, onEnter: () => need(0) });
  show(state.p);
  return () => { walk.classList.remove('is-live'); near.kill(); stops.forEach((s) => { s.style.clipPath = s.style.visibility = s.firstElementChild.style.transform = ''; }); cards.forEach((c) => { c.style.clipPath = c.style.visibility = ''; }); };
});
