// Films the Home opening as a first-time visitor sees it: node lab/intro.shot.cjs [out.jpg]
const { chromium } = require('../../node_modules/playwright-core'), fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2] || path.join(require('os').tmpdir(), 'rw5-shots', 'intro.jpg'), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), cdp = await p.context().newCDPSession(p), fr = [];
  cdp.on('Page.screencastFrame', (f) => { fr.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 640, maxHeight: 360 });
  await p.goto('http://localhost:5100/?intro=1'); await p.waitForTimeout(6500); await cdp.send('Page.stopScreencast');
  const t0 = fr[0][0], pick = Array.from({ length: 16 }, (_, i) => fr.reduce((a, f) => Math.abs(f[0] - t0 - i * 0.4) < Math.abs(a[0] - t0 - i * 0.4) ? f : a));
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,400px);gap:4px;background:#888;font:14px sans-serif">${pick.map((f) => `<div><img width=400 src="data:image/jpeg;base64,${f[1]}"><br>${(f[0] - t0).toFixed(1)}s</div>`).join('')}`);
  await p.setViewportSize({ width: 1612, height: 990 }); fs.mkdirSync(path.dirname(out), { recursive: true }); await p.screenshot({ path: out }); console.log(out, fr.length + ' frames'); await b.close();
})();
