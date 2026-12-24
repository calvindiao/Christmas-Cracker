// 生成聊天小卡片的图、二维码图的底图和网站图标。换了背景或拉炮以后跑一次（先在仓库根目录开 python3 -m http.server 8123 -d public）：node tools/share.cjs
const { chromium } = require('playwright');
const page = (w, h, body) => `<!DOCTYPE html><base href="http://localhost:8123/"><link rel="stylesheet" href="card/base.css"><style>html,body{width:${w}px;height:${h}px;overflow:hidden;display:block;background:#16356f}body>*{position:absolute}
.bg{inset:0;background:url(assets/bg-page1.jpg) center/cover}.t{font-family:"Card Latin";color:#fff6e6;line-height:.86;text-shadow:0 4px 18px #0c1f49b3,0 2px 3px #0c1f4980;white-space:nowrap}.t span{display:block}.c{filter:drop-shadow(0 16px 20px #2a1a4a73)}</style>${body}`;
const shots = [
  ['share.jpg', 1200, 630, `<div class="bg" style="background-position:50% 34%"></div><div style="inset:0;background:radial-gradient(ellipse 48% 52% at 50% 33%,#12377fd9 45%,#12377f00)"></div>
    <div class="t" style="left:0;right:0;top:44px;font-size:142px;text-align:center;transform:rotate(-4deg)"><span style="margin-right:190px">Merry</span><span style="margin-left:60px">Christmas</span></div>
    <img class="c" src="assets/cracker-full.png" style="width:640px;left:280px;top:318px;transform:rotate(-5deg)">`],
  ['share-tall.jpg', 1080, 1440, `<div class="bg"></div><div style="inset:0;background:radial-gradient(ellipse 62% 28% at 50% 22%,#12377fb3 45%,#12377f00)"></div>
    <div class="t" style="left:0;right:0;top:150px;font-size:196px;text-align:center;transform:rotate(-4deg)"><span style="margin-right:260px">Merry</span><span style="margin-left:70px">Christmas</span></div>
    <img class="c" src="assets/cracker-full.png" style="width:900px;left:90px;top:520px;transform:rotate(-4deg)">`],
  ['icon.png', 256, 256, `<div class="bg" style="background:url(assets/bg-page2.jpg) 50% 40%/300%"></div><img src="assets/deco/bell.webp" style="width:210px;height:210px;object-fit:contain;left:23px;top:23px;filter:drop-shadow(0 6px 8px #0c1f4999)">`],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, width, height, body] of shots) {
    const p = await b.newPage({ viewport: { width, height } });
    await p.goto('http://localhost:8123/card/config.js'); await p.setContent(page(width, height, body), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `public/assets/${name}`, ...(name.endsWith('jpg') ? { type: 'jpeg', quality: 84 } : {}) }); await p.close();
  }
  await b.close();
})();
