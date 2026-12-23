// Motion kit: GSAP, registered once, plus the two helpers every page shares.
import { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin } from '../vendor/gsap.min.js';
import { reduced, saveData } from './site.js';
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin);
gsap.defaults({ ease: 'power3.out', duration: 0.8 });
ScrollTrigger.config({ ignoreMobileResize: true });
document.fonts?.ready.then(() => ScrollTrigger.refresh());
export { gsap, ScrollTrigger, SplitText, reduced };

/** Media conditions for gsap.matchMedia(): mm.add(MQ, (ctx) => { const { motion, desk, phone } = ctx.conditions; … }) */
export const MQ = { motion: '(prefers-reduced-motion: no-preference)', calm: '(prefers-reduced-motion: reduce)', desk: '(min-width: 900px)', phone: '(max-width: 899px)' };

/**
 * Real school film, played by scrolling. film(canvas, 'walk-opening-drone') → { set(progress 0–1), ready }
 * Frames load in a coarse-to-fine order, so scrubbing works before everything has arrived.
 */
export async function film(canvas, id) {
  const all = await (await fetch('assets/walk/walks.json')).json(), w = all[id];
  if (!w) throw new Error('unknown film ' + id);
  const portrait = innerWidth < innerHeight, kind = portrait ? 'p' : 'l', n = w[kind];
  const ctx = canvas.getContext('2d'), imgs = new Array(n);
  let p = 0, at = 0, shown = '', drawn = 0, moving = false;
  const near = (want) => {
    let k = -1;
    for (let d = 0; d < n && k < 0; d++) { if (imgs[want - d]?.ok) k = want - d; else if (imgs[want + d]?.ok) k = want + d; }
    return k;
  };
  const paint = (k, alpha) => {
    const im = imgs[k], W = canvas.width, H = canvas.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    ctx.globalAlpha = alpha; ctx.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
  };
  const draw = () => {
    const a = near(Math.floor(at)), b = near(Math.ceil(at)), mix = a === b ? 0 : Math.round((at % 1) * 16) / 16, key = `${a} ${b} ${mix}`;
    if (a < 0 || key === shown) return; shown = key; drawn++;
    paint(a, 1); if (mix) paint(b, mix);
  };
  const step = (_, ms) => { // glide towards the wanted frame, blending neighbours on the way; it always stops on a sharp one
    const want = Math.round(p * (n - 1)), gap = want - at;
    at = Math.abs(gap) < 0.04 || Math.abs(gap) > n / 2 ? want : at + gap * (1 - Math.exp(-Math.min(ms, 50) / 70)); draw();
    if (at === want) { gsap.ticker.remove(step); moving = false; }
  };
  const size = () => { const r = Math.min(devicePixelRatio, 1.5, w[portrait ? 'pw' : 'w'] / (canvas.clientWidth || 1)); // no more pixels than the footage has: extra ones only cost time
    canvas.width = canvas.clientWidth * r; canvas.height = canvas.clientHeight * r; shown = ''; draw(); };
  new ResizeObserver(size).observe(canvas); size();
  const load = (i) => new Promise((res) => {
    const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => { im.ok = true; draw(); res(); }); im.onerror = res;
    im.src = `assets/walk/${id}/${kind}-${String(i).padStart(3, '0')}.webp`; imgs[i] = im;
  });
  const ready = load(0);
  if (!reduced && !saveData) ready.then(async () => {
    const order = []; for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i) && i) order.push(i);
    for (let i = 0; i < order.length; i += 6) await Promise.all(order.slice(i, i + 6).map(load));
  });
  return { set(v) { p = Math.min(1, Math.max(0, v)); if (!moving && Math.round(p * (n - 1)) !== at) { moving = true; gsap.ticker.add(step); } }, ready, get drawn() { return drawn; }, frames: n, alt: w.alt, plate: w.plate };
}
