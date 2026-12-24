// 彩纸、小星星和溅起的雪，画在一张盖住全页的画布上；没有纸片时完全不画
const PAPER = ['#b9483d', '#3f6b52', '#efd7a3', '#e59aae', '#c8655a', '#7f9d84'];
const GOLD = '#f0c060', G = 900;

function stamp(color, kind) {
  const s = 48, cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d'), n = kind === 'star' ? 8 : 4 + (Math.random() * 2 | 0);
  c.translate(s / 2, s / 2); c.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (kind === 'star' ? 0 : (Math.random() - 0.5) * 0.5), r = kind === 'star' ? (i % 2 ? 5.5 : 22) : 15 + Math.random() * 7; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * (kind === 'star' ? 1 : 0.72)); }
  c.closePath(); c.fillStyle = color; c.fill(); c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? '#fff6e633' : '#4a2c2222'; const r = Math.random() * 2.2; c.fillRect((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, r * 2.4, r); }
  return cv;
}
const flake = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 24; const c = cv.getContext('2d'); c.fillStyle = '#fdfcf8'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 8 + Math.random() * 3; c.lineTo(12 + Math.cos(a) * r, 12 + Math.sin(a) * r); } c.fill(); return cv; })();

export function createConfetti(canvas) {
  const c = canvas.getContext('2d'); let list = [], d = 1, w = 0, h = 0, clean = true;
  const papers = PAPER.flatMap(p => [stamp(p), stamp(p)]), stars = [stamp(GOLD, 'star'), stamp('#ffe9b0', 'star')], any = a => a[Math.random() * a.length | 0];
  const add = (img, x, y, vx, vy, size, life, o = {}) => list.push({ img, x, y, vx, vy, size, life, t: 0, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 9, f: Math.random() * 6.3, vf: 5 + Math.random() * 7, drag: 2.3, g: G * 0.42, sway: 26, ...o });
  return {
    resize(W, H) { d = Math.min(devicePixelRatio || 1, 2); w = W; h = H; canvas.width = W * d; canvas.height = H * d; clean = true; },
    clear() { list = []; if (!clean) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); clean = true; } },
    /** 扭蛋打开：先向外爆开，再摇着落下 */
    burst(cx, y, half, rare) {
      for (let i = 0; i < (rare ? 46 : 32); i++) { const k = Math.random() * 2 - 1, x = cx + k * half, a = -Math.PI / 2 + k * 1.5 + (Math.random() - 0.5) * 1.3, v = 420 + Math.random() * 760; add(rare && i % 3 === 0 ? any(stars) : any(papers), x, y, Math.cos(a) * v, Math.sin(a) * v - 160, 11 + Math.random() * 10, 2.6 + Math.random() * 1.2); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + Math.random() * 0.5, x = cx + Math.cos(a) * half, v = 520 + Math.random() * 420; add(any(stars), x, y, Math.cos(a) * v, Math.sin(a) * v - 90, 15 + Math.random() * 11, 1.8 + Math.random(), { flat: 1, vr: (Math.random() - 0.5) * 4 }); }
    },
    /** 隐藏款：金色星星从上面飘下来 */
    stars(W, y) { for (let i = 0; i < 16; i++) add(any(stars), Math.random() * W, -20 - Math.random() * y * 0.4, 0, 60, 12 + Math.random() * 13, 3.4, { flat: 1, g: G * 0.3, vr: (Math.random() - 0.5) * 3 }); },
    /** 从小门挤出来的几片碎纸 */
    puff(x, y) { for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 190; add(i % 3 ? any(papers) : any(stars), x, y, Math.cos(a) * v, Math.sin(a) * v - 60, 7 + Math.random() * 5, 0.8 + Math.random() * 0.4); } },
    /** 落地时溅起的雪 */
    snow(x, y, k) { for (let i = 0; i < 11 * k + 3; i++) { const s = Math.random() < 0.5 ? -1 : 1; add(flake, x + s * Math.random() * 26, y, s * (40 + Math.random() * 190) * k, -(70 + Math.random() * 170) * k, 3 + Math.random() * 5, 0.5 + Math.random() * 0.3, { flat: 1, g: G, drag: 0.6, sway: 0 }); } },
    step(dt) {
      if (!list.length) { if (!clean) this.clear(); return; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); clean = false;
      for (const p of list) {
        p.t += dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.f += p.vf * dt; p.r += p.vr * dt; p.x += (p.vx + Math.sin(p.f * 0.6) * p.sway) * dt; p.y += p.vy * dt;
        const o = Math.min(1, (p.life - p.t) * 2.5); if (o <= 0 || p.y > h + 30) { p.t = 1e9; continue; }
        const s = p.size / 40 * 1.15 * d, cs = Math.cos(p.r), sn = Math.sin(p.r), sq = p.flat ? 1 : Math.cos(p.f);
        c.globalAlpha = o; c.setTransform(cs * s, sn * s, -sn * s * sq, cs * s * sq, p.x * d, p.y * d); c.drawImage(p.img, -p.img.width / 2, -p.img.height / 2);
      }
      c.globalAlpha = 1; list = list.filter(p => p.t < 1e8);
    },
    get size() { return list.length; },
  };
}
