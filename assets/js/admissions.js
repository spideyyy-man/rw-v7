/* Admission enquiry form.
 *
 * TODAY there is no backend: school.json has "enquiryEndpoint": null. The form writes a WhatsApp message to the
 * school's number; the parent sends it. The site receives and stores nothing, and the page says so.
 *
 * TO CONNECT A BACKEND: set "enquiryEndpoint" in school.json to an https URL and run `node lab/build.mjs admissions`.
 * The form then POSTs JSON { parent, student, class, phone, email, message, lang }; phone is always "+91XXXXXXXXXX".
 * Reply 2xx only when the enquiry is really stored or delivered: that alone shows "received". Anything else, or no
 * answer in 15 s, shows the failure message with WhatsApp, email and phone instead. If the site is on another
 * origin, allow it with CORS. Validate and rate-limit on the server too, and update privacy.html ("How it travels").
 */
import { t, lang } from './site.js';

const form = document.getElementById('enquiry-form');
const { endpoint, whatsapp, email: office } = form.dataset;
const summary = form.querySelector('[data-summary]'), status = form.querySelector('[data-status]'), button = form.querySelector('[type=submit]');
const F = form.elements;
const asked = new URLSearchParams(location.search).get('class'); if ([...F.class.options].some((o) => o.value === asked)) F.class.value = asked; // from the class chooser on Home

if (endpoint) {
  document.querySelectorAll('[data-wa-only]').forEach((e) => { e.hidden = true; });
  document.querySelectorAll('[data-api-only]').forEach((e) => { e.hidden = false; });
}

/** "+91 98765 43210", "098765 43210", "9876543210" → "+919876543210"; anything else → null */
function mobile(v) {
  const d = v.replace(/[\s().-]/g, '').replace(/^(?:\+91|0091|91(?=\d{10}$)|0)/, '');
  return /^[6-9]\d{9}$/.test(d) ? '+91' + d : null;
}
const CHECK = {
  parent: (v) => (v ? '' : t('Enter your name.', 'உங்கள் பெயரை எழுதுங்கள்.')),
  class: (v) => (v ? '' : t('Choose a class, or "Not sure yet".', 'ஒரு வகுப்பைத் தேர்ந்தெடுங்கள், அல்லது "இன்னும் தெரியவில்லை".')),
  phone: (v) => (mobile(v) ? '' : t('Enter a 10-digit mobile number, like 98765 43210.', '10 இலக்கக் கைபேசி எண்ணை எழுதுங்கள். எடுத்துக்காட்டு: 98765 43210.')),
  email: (v) => (!v || (/^\S+@\S+\.\S+$/.test(v) && F.email.validity.valid) ? '' : t('Check the email address, or leave it empty.', 'மின்னஞ்சல் முகவரியைச் சரிபாருங்கள், அல்லது விட்டுவிடுங்கள்.'))
};
function check(name) {
  const el = F[name], msg = CHECK[name](el.value.trim()), err = document.getElementById('e-' + name), hint = document.getElementById('h-' + name);
  err.textContent = msg; err.hidden = !msg;
  if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  const by = [hint?.id, msg && err.id].filter(Boolean).join(' ');
  if (by) el.setAttribute('aria-describedby', by); else el.removeAttribute('aria-describedby');
  return msg;
}
// A field is corrected as you type only once it has been marked wrong.
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid')) check(e.target.name); });

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

function letter(d) {
  return [t('Hello Rightway, I would like to ask about admission.', 'வணக்கம் ரைட்வே, சேர்க்கை பற்றி விசாரிக்க விரும்புகிறேன்.'), '',
    [t('Name', 'பெயர்'), d.parent], [t('Student', 'மாணவர்'), d.student], [t('Class', 'வகுப்பு'), F.class.selectedOptions[0].text],
    [t('Phone', 'கைபேசி'), d.phone], [t('Email', 'மின்னஞ்சல்'), d.email], [t('Message', 'செய்தி'), d.message]
  ].filter((l) => !Array.isArray(l) || l[1]).map((l) => (Array.isArray(l) ? l.join(': ') : l)).join('\n');
}
function show(kind, title, text, d) {
  const msg = encodeURIComponent(letter(d)), li = (a) => el('li', {}, a);
  status.className = 'enq__status' + (kind === 'error' ? ' is-error' : '');
  status.replaceChildren(el('h3', { textContent: title }), el('p', { textContent: text }));
  if (kind !== 'received') {
    status.append(el('ul', {},
      li(el('a', { href: `https://wa.me/${whatsapp}?text=${msg}`, target: '_blank', rel: 'noopener', textContent: kind === 'error' ? t('Send it on WhatsApp', 'வாட்ஸ்அப்பில் அனுப்புங்கள்') : t('Open WhatsApp again', 'வாட்ஸ்அப்பை மீண்டும் திற') })),
      li(el('a', { href: `mailto:${office}?subject=${encodeURIComponent('Admission enquiry')}&body=${msg}`, textContent: t('Send it by email', 'மின்னஞ்சலில் அனுப்புங்கள்') })),
      li(document.querySelector('.enq__tel').cloneNode()) ));
    status.querySelector('.enq__tel').textContent = t('Call ', 'அழைக்க ') + document.querySelector('.enq__intro .enq__tel').textContent;
    status.querySelector('.enq__tel').className = '';
  }
  status.focus();
}

let busy = false;
form.addEventListener('submit', async (e) => {
  e.preventDefault(); if (busy) return;
  const bad = Object.keys(CHECK).map((n) => [n, check(n)]).filter(([, m]) => m);
  summary.hidden = !bad.length;
  if (bad.length) {
    status.replaceChildren();
    summary.querySelector('h3').textContent = t('Please check these details', 'இந்த விவரங்களைச் சரிபாருங்கள்');
    summary.querySelector('ul').replaceChildren(...bad.map(([n, m]) => {
      const a = el('a', { href: '#f-' + n, textContent: m }); a.onclick = (ev) => { ev.preventDefault(); F[n].focus(); }; return el('li', {}, a);
    }));
    summary.focus(); return;
  }
  const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  d.phone = mobile(d.phone);

  if (!endpoint) {
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(letter(d))}`, '_blank', 'noopener');
    show('ready', t('Your message is ready in WhatsApp', 'உங்கள் செய்தி வாட்ஸ்அப்பில் தயார்'),
      t('Press send in WhatsApp to reach the office. Until you do, the school has not received anything, and this website has not stored your details.',
        'அலுவலகத்தை அடைய வாட்ஸ்அப்பில் அனுப்பு என்பதை அழுத்துங்கள். அதுவரை பள்ளிக்கு எதுவும் வரவில்லை; இந்த இணையதளம் உங்கள் விவரங்களைச் சேமிக்கவும் இல்லை.'), d);
    return;
  }
  busy = true; button.setAttribute('aria-disabled', 'true');
  status.className = 'enq__status'; status.replaceChildren(el('p', { textContent: t('Sending…', 'அனுப்புகிறது…') }));
  let ok = false;
  try {
    ok = (await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, lang }), signal: AbortSignal.timeout(15000) })).ok;
  } catch { /* offline, refused or timed out: the failure message below covers all three */ }
  busy = false; button.removeAttribute('aria-disabled');
  if (ok) {
    show('received', t('The office has your enquiry', 'உங்கள் விசாரணை அலுவலகத்தை அடைந்தது'), t('They will contact you on the number you gave.', 'நீங்கள் தந்த எண்ணில் உங்களைத் தொடர்புகொள்வார்கள்.'), d);
    form.reset();
  } else {
    show('error', t('Your enquiry was not confirmed', 'உங்கள் விசாரணை உறுதியாகவில்லை'),
      t('We could not confirm that it reached the school. Your details are still in the form. Try again, or use one of these.', 'அது பள்ளியை அடைந்ததா என்று உறுதி செய்ய முடியவில்லை. உங்கள் விவரங்கள் படிவத்தில் அப்படியே உள்ளன. மீண்டும் முயலுங்கள், அல்லது இவற்றில் ஒன்றைப் பயன்படுத்துங்கள்.'), d);
  }
});

// "Grade 3" in the class list → the form, with Grade 3 chosen
document.querySelectorAll('[data-class]').forEach((a) => a.addEventListener('click', () => {
  F.class.value = a.dataset.class; if (F.class.getAttribute('aria-invalid')) check('class');
}));
