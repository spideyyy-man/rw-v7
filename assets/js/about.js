import { gsap, ScrollTrigger, MQ, reduced } from './motion.js';

const clamp = gsap.utils.clamp(0, 1), smooth = (x) => x * x * (3 - 2 * x);
/** 0…n with a rest at every whole number, so each chapter holds still long enough to read. */
const dwell = (v, rest) => { const i = Math.floor(v), f = v - i; return i + smooth(clamp((f - rest) / (1 - 2 * rest))); };

/* ------------------------------------------------------------- scenes ---- */
const mm = gsap.matchMedia();
mm.add(MQ.motion, () => {
  // Four pictures arrive at different heights and settle level with one another.
  gsap.from('.ab-strips .photo', { y: (n) => [150, 60, 210, 100][n] * (innerWidth < 900 ? 0.3 : 1), ease: 'none', scrollTrigger: { trigger: '.ab-strips', start: 'top bottom', end: 'top 25%', scrub: 0.6 } });
});

const time = document.querySelector('.ab-time'), ringEl = time.querySelector('.ab-ring'), stops = [...ringEl.children];
mm.add(`${MQ.motion} and ${MQ.desk}`, () => {
  time.classList.add('is-ringed');
  const years = stops.map((l) => +l.dataset.y), digits = time.querySelectorAll('.ab-odo__d i'), mark = time.querySelector('.ab-scale__m'), s = { v: 0 }, N = stops.length - 1, STEP = 40;
  digits[0].textContent = '1\n2'; digits[1].textContent = '1234567890123456'.split('').join('\n'); // 2011 … 2026
  const show = () => {
    const p = dwell(Math.min(N, s.v), 0.24), i = Math.min(N - 1, Math.floor(p)), f = p - i, R = stops[0].offsetWidth * 1.62;
    ringEl.style.transform = `translateZ(${R - Math.sin(Math.PI * f) * 340}px) rotateY(${p * STEP}deg)`; // step back between years, close in at each one
    // The past fades quickly, clearing the space where the year stands.
    stops.forEach((l, n) => { l.style.transform = `rotateY(${-n * STEP}deg) translateZ(${-R}px)`; l.style.opacity = clamp(n < p ? 1 - (p - n) * 2.4 : 1.55 - (n - p)); });
    const y = years[i] + (years[i + 1] - years[i]) * f - 2011;
    digits[0].style.transform = `translateY(${-clamp(y - 8)}em)`; digits[1].style.transform = `translateY(${-y}em)`; mark.style.left = `calc((100% - 3px) * ${y / 15})`;
  };
  show();
  gsap.to(s, { v: N + 0.3, ease: 'none', onUpdate: show, scrollTrigger: { trigger: time, start: 'top top', end: 'bottom bottom', scrub: 0.5, onRefresh: show } });
  return () => { time.classList.remove('is-ringed'); ringEl.style.transform = ''; stops.forEach((l) => { l.style.transform = l.style.opacity = ''; }); };
});
mm.add(`${MQ.motion} and ${MQ.phone}`, () => {
  gsap.fromTo(ringEl, { '--line': 0 }, { '--line': 1, ease: 'none', scrollTrigger: { trigger: ringEl, start: 'top 70%', end: 'bottom 70%', scrub: 0.4 } });
});
ScrollTrigger.refresh();
/* vision and mission: each picture opens from the side its words are on */
if (!reduced) gsap.utils.toArray('.ab-aims img').forEach((im, i) => gsap.fromTo(im, { clipPath: i ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: im.closest('.photo'), start: 'top 92%', end: 'top 40%', scrub: 0.5 } }));
