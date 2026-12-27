// Makes the picture for chat previews, the background of the QR code picture and the site icons. Run it after changing the background or the cracker (first run python3 -m http.server 8123 -d public in the repository root): node tools/share.cjs
const { chromium } = require('playwright');
const page = (w, h, body) => `<!DOCTYPE html><base href="http://localhost:8123/"><link rel="stylesheet" href="card/base.css"><style>html,body{width:${w}px;height:${h}px;overflow:hidden;display:block;background:#16356f}body>*{position:absolute}
.bg{inset:0;background:url(assets/bg-page1.jpg) center/cover}.t{filter:drop-shadow(0 3px 2px #0c1f4999) drop-shadow(0 5px 14px #0c1f49b3)}.c{filter:drop-shadow(0 16px 20px #2a1a4a73)}</style>${body}`;
const shots = [
  ['share.jpg', 1200, 630, `<div class="bg" style="background-position:50% 34%"></div><div style="inset:0;background:radial-gradient(ellipse 48% 52% at 50% 33%,#12377fd9 45%,#12377f00)"></div>
    <img class="t" src="assets/title.webp" style="width:560px;left:320px;top:26px;transform:rotate(-3deg)">
    <img class="c" src="assets/cracker-full.png" style="width:640px;left:280px;top:318px;transform:rotate(-5deg)">`],
  ['share-tall.jpg', 1080, 1440, `<div class="bg"></div><div style="inset:0;background:radial-gradient(ellipse 62% 28% at 50% 22%,#12377fb3 45%,#12377f00)"></div>
    <img class="t" src="assets/title.webp" style="width:800px;left:140px;top:110px;transform:rotate(-3deg)">
    <img class="c" src="assets/cracker-full.png" style="width:900px;left:90px;top:520px;transform:rotate(-4deg)">`],
  ['share-play.jpg', 1200, 630, `<div class="bg" style="background:url(assets/bg-page2.jpg) 50% 38%/cover"></div><div style="inset:0;background:radial-gradient(ellipse 60% 70% at 50% 62%,#12377f00,#0c1f4966)"></div>
    <img class="c" src="squishy/card/poster-sock.webp" style="height:500px;left:120px;top:150px;transform:rotate(-7deg)">
    <img class="c" src="squishy/card/poster-snowman.webp" style="height:500px;right:120px;top:150px;transform:rotate(7deg)">
    <img class="c" src="squishy/card/poster-gingerbread.webp" style="height:530px;left:calc(50% - 193px);top:128px">
    <h1 class="title" style="left:0;right:0;top:26px;font-size:92px;line-height:1.1">圣诞捏捏乐</h1>`],
  ['icon.png', 256, 256, `<div class="bg" style="background:url(assets/bg-page2.jpg) 50% 40%/300%"></div><img src="assets/deco/bell.webp" style="width:210px;height:210px;object-fit:contain;left:23px;top:23px;filter:drop-shadow(0 6px 8px #0c1f4999)">`],
];
(async () => {
  const b = await chromium.launch(), only = process.argv[2];   // Give a file name to make only that picture
  for (const [name, width, height, body] of shots) {
    if (only && name !== only) continue;
    const p = await b.newPage({ viewport: { width, height } });
    await p.goto('http://localhost:8123/card/config.js'); await p.setContent(page(width, height, body), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `public/assets/${name}`, ...(name.endsWith('jpg') ? { type: 'jpeg', quality: 84 } : {}) }); await p.close();
  }
  await b.close();
})();
