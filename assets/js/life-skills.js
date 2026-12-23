// Six small jobs to try at home. The ticks are kept on this device and sent nowhere.
import { t } from './site.js';
const boxes = [...document.querySelectorAll('[data-try]')], count = document.querySelector('[data-try-count]'), KEY = 'rw-try';
let done = []; try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) done = v; } catch { /* storage blocked or damaged: start empty */ }
const say = () => { const n = boxes.filter((b) => b.checked).length; if (n) count.textContent = t(`${n} of 6 done. Your ticks stay on this device only.`, `6-இல் ${n} முடிந்தது. குறிகள் இந்தச் சாதனத்தில் மட்டுமே சேமிக்கப்படும்.`); };
boxes.forEach((b) => { b.checked = done.includes(b.dataset.try); b.addEventListener('change', () => { try { localStorage.setItem(KEY, JSON.stringify(boxes.filter((x) => x.checked).map((x) => x.dataset.try))); } catch { /* the ticks last for this page only */ } say(); }); }); say();
