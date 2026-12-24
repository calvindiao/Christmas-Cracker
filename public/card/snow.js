// Light snow shared by the whole page, on one canvas at 30 frames per second. Drops to 15 while calm() is true, leaving the power to the squishy toy
export function startSnow(cv, n, calm = () => false) {
  const c = cv.getContext('2d'); let w = 0, h = 0, d = 1, last = 0;
  const f = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() ** 2 * 2.6, v: 0.018 + Math.random() * 0.03, s: Math.random() * 6.3 }));
  const fit = () => { d = Math.min(devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; };
  const ro = new ResizeObserver(fit); ro.observe(cv); fit();
  const tick = t => {
    requestAnimationFrame(tick); if (t - last < (calm() ? 64 : 32)) return;
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = '#fffaf0';
    for (const p of f) {
      p.y += p.v * dt * (0.6 + p.r / 3); if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      c.globalAlpha = 0.35 + p.r / 7; c.beginPath(); c.arc((p.x + Math.sin(t / 2600 + p.s) * 0.018) * w, p.y * h, p.r, 0, 7); c.fill();
    }
  };
  requestAnimationFrame(tick);
}
