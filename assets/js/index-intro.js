// Brand introduction: four elements (one per pillar) → RW → the four strokes of the mark → the school's name → the header.
import { gsap } from './motion.js';
import { t } from './site.js';
import { STROKES } from './mark.js';

const poly = (pts) => 'M' + pts.map((p) => p.map((n) => +n.toFixed(1)).join(' ')).join('L') + 'Z';
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const bar = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * w, y = (b[0] - a[0]) / l * w; return poly([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]); };
const star = (r) => poly(Array.from({ length: 16 }, (_, i) => { const q = i % 2 ? r * 0.7654 : r, a = i * Math.PI / 8; return [q * Math.cos(a), q * Math.sin(a)]; }));
const N = [[-52, -30], [44, -46], [56, 34], [-26, 48]];

// Drawn around 0,0. Then the four parts of RW, in the mark's own 497 × 488 space.
const PARTS = {
  tick: { el: 'M0 -26C-24 -48 -58 -50 -80 -40V40C-58 30 -24 32 0 52C24 32 58 30 80 40V-40C58 -50 24 -48 0 -26Z', rw: 'M82 166H160A50 50 0 0 1 160 266H116V326H82ZM116 196V236H156A20 20 0 0 0 156 196Z' },
  w: { el: star(66), rw: 'M146 274L181 264L218 326H179Z' },
  a: { el: 'M-78 58C-60 -14 -18 -52 34 -56A32 32 0 1 1 28 4C-14 0 -46 18 -78 58Z', rw: 'M218 166H254L276 276L298 166H331L295 326H257Z' },
  y: { el: N.map((n, i) => circle(...n, [19, 23, 18, 21][i])).join('') + bar(N[0], N[1], 4) + bar(N[1], N[2], 4) + bar(N[2], N[3], 4) + bar(N[3], N[0], 4) + bar(N[0], N[2], 4), rw: 'M318 166H354L376 276L398 166H434L395 326H357Z' }
};
const KEYS = Object.keys(PARTS), C = [257, 246];
const HOME = [[-176, -104], [176, -104], [-176, 104], [176, 104]]; // where each element first stands, around the centre

export async function intro() {
  const { MorphSVGPlugin } = await import('../vendor/morph.min.js');
  gsap.registerPlugin(MorphSVGPlugin);
  await document.fonts.load('700 40px "Space Grotesk"').catch(() => {}); // the name is measured below
  const box = document.createElement('div');
  box.className = 'intro'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Rightway Matriculation School');
  box.innerHTML = `<div class="intro__bg"></div><p class="intro__name" aria-hidden="true">Rightway<span>Matriculation School</span></p>
    <div class="intro__id" aria-hidden="true"><svg viewBox="0 0 497 488">${KEYS.map((k) => `<path fill="${STROKES[k].color}" d="${PARTS[k].el}"/>`).join('')}</svg></div>
    <button class="intro__skip" type="button">${t('Skip intro', 'தவிர்')}</button>`;
  const others = [...document.body.children].filter((e) => e.tagName !== 'SCRIPT');
  others.forEach((e) => { e.inert = true; });
  document.body.append(box); document.documentElement.classList.remove('intro-wait');
  const lock = document.documentElement.style; lock.overflow = 'hidden'; scrollTo(0, 0); box.focus();

  const $ = (s) => box.querySelector(s), id = $('.intro__id'), name = $('.intro__name'), paths = [...box.querySelectorAll('path')];
  const size = id.offsetWidth, mid = { x: innerWidth / 2 - size / 2, y: innerHeight / 2 - size * 488 / 497 / 2 };
  const small = Math.min(size, innerWidth * 0.3), gap = small * 0.04, left = (innerWidth - small - gap - name.offsetWidth) / 2; // mark left, name right, centred together
  const target = document.querySelector('.site-head .brand__logo img').getBoundingClientRect(), tn = document.querySelector('.site-head .brand__name').getBoundingClientRect();
  gsap.set(name, { x: left + small + gap, yPercent: -50, autoAlpha: 0 });

  return new Promise((resolve) => {
    let over = false;
    const end = () => {
      if (over) return; over = true; tl.kill(); removeEventListener('keydown', onKey);
      others.forEach((e) => { e.inert = false; }); lock.overflow = ''; box.remove();
      try { sessionStorage.setItem('rw5-intro', '1'); } catch { /* storage blocked: it plays again next time */ }
      resolve();
    };
    const onKey = (e) => { if (e.key === 'Escape') end(); };
    addEventListener('keydown', onKey); $('.intro__skip').addEventListener('click', end);

    const tl = gsap.timeline({ onComplete: end }).timeScale(1.15); // 4.4 s drawn, 3.8 s played
    // One shared turn: every element stands on the same circle; only its angle, radius and size move.
    const o = { turn: -0.9, r: 2.1, s: 0.2 };
    const place = () => paths.forEach((p, i) => {
      const [hx, hy] = HOME[i], c = Math.cos(o.turn), s = Math.sin(o.turn);
      p.setAttribute('transform', `translate(${C[0] + (hx * c - hy * s) * o.r} ${C[1] + (hx * s + hy * c) * o.r}) scale(${o.s})`);
    });
    place(); gsap.set(paths, { opacity: 0 });
    tl.to(paths, { opacity: 1, duration: 0.2 }, 0)
      .to(o, { turn: 0, r: 1, s: 1, duration: 0.95, ease: 'expo.out', onUpdate: place }, 0)
      .to(o, { turn: 1.1, r: 0.3, s: 0.72, duration: 0.5, ease: 'power3.in', onUpdate: place }, 0.95);
    paths.forEach((p, i) => {
      const k = KEYS[i];
      tl.to(p, { morphSVG: { shape: PARTS[k].rw }, attr: { transform: 'translate(0 0) scale(1)' }, duration: 0.5, ease: 'expo.out' }, 1.45)
        .to(p, { morphSVG: { shape: STROKES[k].d }, duration: 0.55, ease: 'power3.inOut' }, 2.3 + i * 0.05);
    });
    tl.to(id, { x: left - mid.x, y: innerHeight / 2 - small * 488 / 497 / 2 - mid.y, scale: small / size, duration: 0.55, ease: 'power3.inOut' }, 2.8)
      .fromTo(name, { clipPath: 'inset(-10% 100% -20% 0)' }, { autoAlpha: 1, clipPath: 'inset(-10% -5% -20% 0)', duration: 0.5 }, 3.05)
      .to(id, { x: target.left - mid.x, y: target.top - mid.y, scale: target.width / size, duration: 0.6, ease: 'expo.inOut' }, 3.8)
      .to(name, { x: tn.left, y: tn.top + tn.height / 2 - innerHeight / 2, scale: tn.width / name.offsetWidth, transformOrigin: '0 50%', duration: 0.6, ease: 'expo.inOut' }, 3.8)
      .to('.intro__skip', { autoAlpha: 0, duration: 0.15 }, 3.8)
      .to('.intro__bg', { autoAlpha: 0, duration: 0.4, ease: 'none' }, 4.0);
  });
}
