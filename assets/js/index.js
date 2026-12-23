// Home: brand introduction, the class chooser, and the facts. The film itself is assets/js/clips.js.
import { gsap } from './motion.js';
import { reduced } from './site.js';

const root = document.documentElement;
if (root.classList.contains('intro-wait')) import('./index-intro.js').then((m) => m.intro()).catch((e) => console.warn('intro skipped:', e.message)).finally(() => root.classList.remove('intro-wait'));

/* Which class is your child joining? One tap shows the stage, and carries the class into the enquiry form. Without script all four stages show. */
const row = document.querySelector('.pick__row'), stages = [...document.querySelectorAll('.pick__stage')]; row.hidden = false; row.parentElement.classList.add('is-live');
function pick(c) {
  row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === c));
  stages.forEach((s) => { s.hidden = !s.dataset.for.split(' ').includes(c.replace('Grade ', '')); if (!s.hidden) s.querySelector('[data-pick-go]').href = `admissions.html?class=${encodeURIComponent(c)}#enquiry`; });
}
row.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) pick(b.dataset.pick); }); pick('LKG');

/* the school in brief: pictures uncover, then the facts are ruled in one by one */
if (!reduced) {
  gsap.utils.toArray('.brief__pics img').forEach((im, i) => gsap.fromTo(im, { clipPath: i === 1 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: im.closest('.photo'), start: 'top 95%', end: 'top 50%', scrub: 0.5 } }));
  gsap.utils.toArray('.brief__list > div').forEach((d) => gsap.fromTo(d, { '--on': 0 }, { '--on': 1, ease: 'none', scrollTrigger: { trigger: d, start: 'top 95%', end: 'top 65%', scrub: 0.5 } }));
}
