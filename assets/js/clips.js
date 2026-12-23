// Real film on the page. Each [data-clip] is a picture first; its loop plays over it while it is on screen, and has its own pause button.
// A .reel is a stack of full-screen clips: each one slides up over the last, like turning to look at something new.
import { gsap, ScrollTrigger, MQ } from './motion.js';
import { reduced, saveData, t } from './site.js';

const calm = reduced || saveData, held = new WeakSet(); // held: paused by the visitor, so it stays paused
const parts = (f) => ({ v: f.querySelector('video'), img: f.querySelector('img'), b: f.querySelector('[data-clip-btn]') });
const label = (f, on) => { const { b } = parts(f); f.classList.toggle('is-playing', on); b.setAttribute('aria-label', on ? t('Pause the film', 'காணொளியை நிறுத்து') : t('Play the film', 'காணொளியை இயக்கு')); };
export function start(f, asked) {
  const { v, img } = parts(f); if (!asked && (calm || held.has(f))) return;
  if (!v.src) { const s = f.querySelector('source'); v.src = (img.currentSrc || (s && matchMedia(s.media).matches ? s.srcset : img.src)).replace(/\.webp$/, '.mp4'); v.addEventListener('playing', () => f.classList.add('is-on'), { once: true }); } // the film is the same cut as the picture the browser chose
  label(f, true); v.play().catch(() => { if (v.paused) label(f, false); });
}
export function stop(f) { parts(f).v.pause(); label(f, false); }

document.querySelectorAll('[data-clip]').forEach((f) => {
  const { b, v } = parts(f); b.hidden = false; label(f, false);
  b.addEventListener('click', () => { if (v.paused) { held.delete(f); start(f, true); } else { held.add(f); stop(f); } });
  if (f.closest('dialog')) return; // the campus map starts these itself
  const panel = f.closest('.reel__panel'), next = panel?.nextElementSibling;
  ScrollTrigger.create({ trigger: panel || f, start: 'top 95%', endTrigger: next || panel || f, end: next ? 'top top' : 'bottom 5%', onToggle: (s) => (s.isActive ? start(f) : stop(f)) }); // a covered panel stops
});
document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('.is-playing[data-clip]').forEach((f) => { stop(f); f.dataset.back = ''; }); else document.querySelectorAll('[data-back]').forEach((f) => { delete f.dataset.back; start(f); }); });

gsap.matchMedia().add(MQ.motion, () => {
  document.querySelectorAll('.reel').forEach((r) => {
    const panels = [...r.querySelectorAll('.reel__panel')];
    panels.forEach((p, i) => { if (!i) return; // the new picture stays put while its edge travels up over the old one, which leans back
      const trig = { trigger: p, start: 'top bottom', end: 'top top', scrub: true };
      gsap.fromTo(p.querySelector('.clip__move'), { yPercent: -45 }, { yPercent: 0, ease: 'none', scrollTrigger: trig });
      gsap.fromTo(panels[i - 1].querySelector('.clip__move'), { scale: 1 }, { scale: 1.12, ease: 'none', immediateRender: false, scrollTrigger: { ...trig } });
    });
  });
  document.querySelectorAll('.vista').forEach((v) => gsap.fromTo(v.querySelector('img'), { scale: 1 }, { scale: 1.14, ease: 'none', scrollTrigger: { trigger: v, start: 'top bottom', end: 'bottom top', scrub: 0.5 } })); // the wide pictures move slowly closer
});
