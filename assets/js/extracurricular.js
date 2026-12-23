// Silambam frame by frame: scrolling turns the real film. Everything else on the page is clips.js.
import { gsap, ScrollTrigger, film, MQ } from './motion.js';
import { saveData } from './site.js';
const sec = document.querySelector('.slow'), canvas = sec.querySelector('canvas'), bar = sec.querySelector('.slow__bar i');
if (!saveData) gsap.matchMedia().add(MQ.motion, () => {
  sec.classList.add('is-live'); let f, p = 0;
  const near = ScrollTrigger.create({ trigger: sec, start: 'top 250%', once: true, onEnter: () => film(canvas, 'silambam').then((x) => { f = x; f.set(p); return f.ready; }).then(() => sec.classList.add('is-ready')).catch(() => sec.classList.remove('is-live')) });
  const go = ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { p = s.progress; f?.set(p); bar.style.transform = `scaleX(${p})`; } });
  ScrollTrigger.refresh();
  return () => { near.kill(); go.kill(); sec.classList.remove('is-live', 'is-ready'); };
});
