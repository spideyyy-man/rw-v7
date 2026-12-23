import { gsap, ScrollTrigger, MQ, film, reduced } from './motion.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mm = gsap.matchMedia();

/* the corridor: real film, walked by scrolling */
const canvas = $('.ac-walk__film');
let walk; new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return; io.disconnect(); film(canvas, 'walk-2-corridor').then((f) => { walk = f; ScrollTrigger.update(); });
}, { rootMargin: '120%' }).observe(canvas);

mm.add({ motion: MQ.motion, desk: MQ.desk }, (c) => {
  const { motion, desk } = c.conditions; if (!motion) return;
  gsap.fromTo('.ac-hero__pic img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.ac-hero', start: 0, end: 'bottom top', scrub: 0.4 } });

  /* three pictures arrive as one thought: each uncovered from the last */
  $$('.ac-think__steps .photo img').forEach((im) => gsap.fromTo(im, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', scrollTrigger: { trigger: im, start: 'top 92%', end: 'top 45%', scrub: 0.5 } }));

  /* the line. One unit of timeline = one stage of school; the pen stays about 62% across the screen */
  const run = $('.ac-way__run'), stages = $$('.ac-stage'), PEN = 0.62, bars = $$('.ac-classes li'), counts = [2, 5, 3, 2];
  const drawStage = (tl, s, at, len) => {
    tl.fromTo($('.line', s), { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', duration: len }, at);
    $$('.extra', s).forEach((x) => tl.from(x, { autoAlpha: 0, y: 16, duration: 0.1 * len, ease: 'power2.out' }, at + x.dataset.at * len));
  };
  if (desk) {
    run.classList.add('is-pan');
    const tl = gsap.timeline({ scrollTrigger: { trigger: run, start: 'top 60%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    let b = 0;
    stages.forEach((s, i) => {
      drawStage(tl, s, i, 1);
      for (let k = 0; k < counts[i]; k++) tl.fromTo(bars[b++], { '--on': 0 }, { '--on': 1, ease: 'none', duration: 1 / counts[i] }, i + k / counts[i]);
    });
    tl.to('.ac-way__track', { x: () => -3 * innerWidth, ease: 'none', duration: 3 }, PEN).to({}, { duration: 0.3 });
  } else stages.forEach((s) => drawStage(gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 80%', end: 'top 15%', scrub: 0.5 } }), s, 0, 1));

  /* lesson pictures laid one over the other on a slant, like pages */
  if (desk) {
    const grid = $('.ac-how__grid'), items = $$('.ac-how__item', grid); grid.classList.add('is-live');
    $$('.photo', grid).forEach((p, i) => i && gsap.fromTo(p, { clipPath: 'polygon(0% 100%, 100% 140%, 100% 140%, 0% 140%)' }, { clipPath: 'polygon(0% -40%, 100% 0%, 100% 140%, 0% 140%)', ease: 'none', scrollTrigger: { trigger: items[i], start: 'top 75%', end: 'top 15%', scrub: 0.4 } }));
  }

  /* corridor opens from a doorway to the full screen */
  const sec = $('.ac-walk'); sec.classList.add('is-live');
  gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 70%', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => walk?.set((s.progress - 0.12) / 0.88) } })
    .fromTo(canvas, { clipPath: desk ? 'inset(12% 36% 0% 36%)' : 'inset(14% 20% 0% 20%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.inOut', duration: 0.45 }).to({}, { duration: 0.55 });

  $$('.ac-can__list > div').forEach((d) => gsap.fromTo(d, { '--on': 0 }, { '--on': 1, ease: 'none', scrollTrigger: { trigger: d, start: 'top 85%', end: 'top 50%', scrub: 0.4 } }));
  ScrollTrigger.refresh();
  return () => { run.classList.remove('is-pan'); $('.ac-how__grid').classList.remove('is-live'); sec.classList.remove('is-live'); };
});

