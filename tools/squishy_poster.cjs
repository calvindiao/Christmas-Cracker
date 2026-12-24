// Renders the still pictures shown while page 3 is loading (transparent background, framed exactly like card.html).
// First run python3 -m http.server 8000 -d public in the repository root, then: node tools/squishy_poster.cjs [toy such as gingerbread] [port]
const { chromium } = require('playwright'), { execFileSync } = require('child_process');
const only = process.argv[2], port = process.argv[3] || 8000;
(async () => {
  const { VIEW } = await import('../public/squishy/card/view.js');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(Object.entries(VIEW).filter(([t]) => !only || t === only).map(async ([toy, { w, h }]) => {
    const p = await b.newPage({ viewport: { width: 380, height: Math.round(380 * h / w) }, deviceScaleFactor: 2 });
    await p.goto(`http://localhost:${port}/squishy/${toy}/card.html`); await p.waitForFunction(() => window.__toy?.cam.userData.d, null, { timeout: 120000 });
    await p.evaluate(async () => { const T = window.__toy; T.stop(); await new Promise(r => setTimeout(r, 500)); for (let i = 0; i < 40; i++) T.tick(1 / 60); T.pre(); T.draw(); });
    const png = `/tmp/poster-${toy}.png`; await p.screenshot({ path: png, omitBackground: true });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${__dirname}/../public/squishy/card/poster-${toy}.webp', quality=82, method=6)`]); console.log(toy);
  }));
  await b.close();
})();
