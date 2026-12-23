// Drives the enquiry form: errors, phone formats, the WhatsApp hand-over, and a backend that works, fails and refuses.   node lab/admissions.test.cjs
const { chromium } = require('D:/RW/node_modules/playwright-core'), assert = require('assert');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const open = async (endpoint) => {
    const c = await b.newContext(); await c.addInitScript(() => { window.open = (u) => { window.__opened = u; return null; }; });
    const p = await c.newPage(); p.on('pageerror', (e) => { throw e; });
    if (endpoint) await p.route('**/admissions.html', async (r) => { const s = await r.fetch(); await r.fulfill({ response: s, body: (await s.text()).replace('data-endpoint=""', 'data-endpoint="/api/enquiry"') }); });
    await p.goto('http://localhost:5100/admissions.html'); return p;
  };
  const fill = async (p, phone) => { await p.fill('#f-parent', 'Test & Parent'); await p.selectOption('#f-class', 'Grade 3'); await p.fill('#f-phone', phone); };
  const send = (p) => p.click('#enquiry-form [type=submit]'), status = (p) => p.innerText('[data-status]');
  try {
    let p = await open();
    await p.fill('#f-email', 'nope'); await send(p);
    assert.equal(await p.evaluate(() => document.activeElement.matches('[data-summary]')), true, 'summary takes focus');
    assert.equal(await p.locator('[data-summary] li').count(), 4); assert.equal(await p.locator('[aria-invalid=true]').count(), 4);
    assert.equal(await p.getAttribute('#f-phone', 'aria-describedby'), 'h-phone e-phone');
    await p.click('[data-summary] li >> nth=2'); await p.locator('[data-summary] a').nth(2).click(); assert.equal(await p.evaluate(() => document.activeElement.id), 'f-phone');
    await p.fill('#f-email', '');
    for (const bad of ['12345', '1234567890', '98765432101', 'abc']) { await fill(p, bad); await send(p); assert.equal(await p.locator('[aria-invalid=true]').count(), 1, 'rejects ' + bad); }
    assert.equal(await p.evaluate(() => window.__opened), undefined);
    for (const good of ['9876543210', '+91 98765 43210', '098765-43210', '919876543210', '9198765432']) {
      await fill(p, good); await send(p); const u = new URL(await p.evaluate(() => window.__opened));
      const want = good === '9198765432' ? '+919198765432' : '+919876543210';
      assert.equal(u.origin + u.pathname, 'https://wa.me/917708050500'); assert.ok(u.searchParams.get('text').includes('Phone: ' + want), good); assert.ok(u.searchParams.get('text').includes('Name: Test & Parent'));
    }
    assert.match(await status(p), /has not received anything/); assert.equal(await p.inputValue('#f-parent'), 'Test & Parent');
    await p.click('[data-class="UKG"]'); assert.equal(await p.inputValue('#f-class'), 'UKG');

    p = await open('api'); let got, code = 500;
    await p.route('**/api/enquiry', (r) => { got = r.request().postDataJSON(); return code ? r.fulfill({ status: code, body: '{}' }) : r.abort(); });
    assert.match(await p.innerText('#enquiry-form [type=submit]'), /Send enquiry/);
    for (code of [500, 0]) { await fill(p, '9876543210'); await send(p); await p.waitForSelector('.enq__status.is-error'); assert.match(await status(p), /not confirmed/); assert.equal(await p.inputValue('#f-parent'), 'Test & Parent'); }
    code = 201; await send(p); await p.waitForFunction(() => /has your enquiry/.test(document.querySelector('[data-status]').innerText));
    assert.equal(got.phone, '+919876543210'); assert.equal(got.class, 'Grade 3'); assert.equal(await p.inputValue('#f-parent'), '');
    assert.equal(await p.evaluate(() => window.__opened), undefined);
    console.log('admissions form: all checks passed');
  } finally { await b.close(); }
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
