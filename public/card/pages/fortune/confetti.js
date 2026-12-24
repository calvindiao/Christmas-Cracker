// Paper scraps, ribbons, sparkles and splashed snow, drawn on one canvas over the page. Draws nothing at all while nothing is flying
const G = 900, CELL = 96;

const flake = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 24; const c = cv.getContext('2d'); c.fillStyle = '#fdfcf8'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 8 + Math.random() * 3; c.lineTo(12 + Math.cos(a) * r, 12 + Math.sin(a) * r); } c.fill(); return cv; })();

/** art: [atlas of scraps and ribbons, sparkle, snowflake, holly] */
export function createConfetti(canvas, [bits, star, snowflake, holly]) {
  const c = canvas.getContext('2d'); let list = [], d = 1, w = 0, h = 0, clean = true;
  // Shrink to small canvases of roughly the right size first, so drawing is fast and stays sharp
  const cut = (im, x, y, w, h, px) => { const cv = document.createElement('canvas'), k = px / Math.max(w, h, 1); cv.width = Math.round(w * k) || 1; cv.height = Math.round(h * k) || 1; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; if (im.naturalWidth) g.drawImage(im, x, y, w, h, 0, 0, cv.width, cv.height); return cv; };
  const cell = i => cut(bits, i * CELL, 0, CELL, CELL, 64), whole = (im, px) => cut(im, 0, 0, im.naturalWidth, im.naturalHeight, px), any = a => a[Math.random() * a.length | 0];
  const papers = [0, 1, 2, 3, 4, 5, 2, 3, 4].map(cell), glow = whole(star, 120), charms = [whole(snowflake, 80), whole(snowflake, 80), whole(holly, 80)];
  const add = (img, x, y, vx, vy, size, life, o = {}) => list.push({ img, x, y, vx, vy, size, life, t: 0, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 9, f: Math.random() * 6.3, vf: 5 + Math.random() * 7, drag: 2.3, g: G * 0.42, sway: 26, ...o });
  return {
    resize(W, H) { d = Math.min(devicePixelRatio || 1, 2); w = W; h = H; canvas.width = W * d; canvas.height = H * d; clean = true; },
    clear() { list = []; if (!clean) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); clean = true; } },
    /** Capsule opens: bursts outwards first, then sways down */
    burst(cx, y, half, rare) {
      for (let i = 0; i < 26; i++) { const k = Math.random() * 2 - 1, x = cx + k * half, a = -Math.PI / 2 + k * 1.5 + (Math.random() - 0.5) * 1.3, v = 420 + Math.random() * 760; add(any(papers), x, y, Math.cos(a) * v, Math.sin(a) * v - 160, 13 + Math.random() ** 1.6 * 24, 2.6 + Math.random() * 1.2); }
      for (let i = 0; i < (rare ? 16 : 9); i++) { const a = i / (rare ? 16 : 9) * 6.283 + Math.random() * 0.5, v = 520 + Math.random() * 420, g = rare ? Math.random() < 0.6 : i % 3 === 0; add(g ? glow : any(charms), cx + Math.cos(a) * half, y, Math.cos(a) * v, Math.sin(a) * v - 90, g ? 34 + Math.random() * 20 : 20 + Math.random() * 10, 1.8 + Math.random(), { flat: 1, vr: g ? 0 : (Math.random() - 0.5) * 4, r: g ? 0 : Math.random() * 6 }); }
    },
    /** Rare slip and full set: sparkles and snowflakes fall from both sides and leave the text in the middle clear */
    stars(W, y) { for (let i = 0; i < 14; i++) { const g = i % 2, s = Math.random() * 0.2; add(g ? glow : any(charms), W * (i % 4 < 2 ? s : 1 - s), -20 - Math.random() * y * 0.4, 0, 60, g ? 30 + Math.random() * 24 : 18 + Math.random() * 12, 3.6, { flat: 1, g: G * 0.3, r: 0, vr: g ? 0 : (Math.random() - 0.5) * 3 }); } },
    /** A few scraps squeezed out of the small door */
    puff(x, y) { for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 190; add(any(papers), x, y, Math.cos(a) * v, Math.sin(a) * v - 60, 9 + Math.random() * 6, 0.8 + Math.random() * 0.4); } },
    /** Snow splashed by the landing */
    snow(x, y, k) { for (let i = 0; i < 11 * k + 3; i++) { const s = Math.random() < 0.5 ? -1 : 1; add(flake, x + s * Math.random() * 26, y, s * (40 + Math.random() * 190) * k, -(70 + Math.random() * 170) * k, 5 + Math.random() * 7, 0.5 + Math.random() * 0.3, { flat: 1, g: G, drag: 0.6, sway: 0 }); } },
    step(dt) {
      if (!list.length) { if (!clean) this.clear(); return; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); clean = false;
      for (const p of list) {
        p.t += dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.f += p.vf * dt; p.r += p.vr * dt; p.x += (p.vx + Math.sin(p.f * 0.6) * p.sway) * dt; p.y += p.vy * dt;
        const o = Math.min(1, (p.life - p.t) * 2.5); if (o <= 0 || p.y > h + 30) { p.t = 1e9; continue; }
        const s = p.size / Math.max(p.img.width, p.img.height) * d, cs = Math.cos(p.r), sn = Math.sin(p.r), sq = p.flat ? 1 : Math.cos(p.f);
        c.globalAlpha = o; c.setTransform(cs * s, sn * s, -sn * s * sq, cs * s * sq, p.x * d, p.y * d); c.drawImage(p.img, -p.img.width / 2, -p.img.height / 2);
      }
      c.globalAlpha = 1; list = list.filter(p => p.t < 1e8);
    },
    get size() { return list.length; },
  };
}
