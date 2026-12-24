// Colours the handwritten title tools/title.svg (traced from the reference), adds dry brush strokes and writes public/assets/title.webp. To change the colours, edit the two values below and run: node tools/title.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const [TOP, BOTTOM] = (process.argv[2] || '#fff6df,#ffdf9c').split(','), OUT = process.argv[3] || 'public/assets/title.webp';
const uri = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const url = await p.evaluate(async ([svg, grain, top, bottom]) => {
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const [s, g] = await Promise.all([load(svg), load(grain)]), W = 1200, H = Math.round(W * s.naturalHeight / s.naturalWidth);
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
    x.drawImage(s, 0, 0, W, H); x.globalCompositeOperation = 'source-in';
    const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, top); f.addColorStop(1, bottom); x.fillStyle = f; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-atop'; const t = x.createPattern(g, 'repeat'); t.setTransform(new DOMMatrix().scale(1.9)); x.fillStyle = t; x.fillRect(0, 0, W, H);
    return c.toDataURL('image/webp', .9);
  }, [uri('tools/title.svg', 'image/svg+xml'), uri('public/assets/cracker-grain.webp', 'image/webp'), TOP, BOTTOM]);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
