// Confetti with a hand-painted look: each piece is first drawn as a small picture with brush marks and paper grain, then tumbles on the canvas
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
const mix = (hex, to, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const a = p(hex), b = p(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };

/** The two sides of one piece of paper */
function sprite(color, size) {
  const px = Math.ceil(size * 3), pad = 6, n = px + pad * 2, path = new Path2D(), c0 = n / 2;
  // Small irregular scraps: three to five corners with slightly curved sides
  const m = 3 + (Math.random() * 3 | 0), asp = R(.5, 1), off = R(0, TAU), v = [];
  for (let i = 0; i < m; i++) { const a = off + (i + R(-.22, .22)) * TAU / m, r = px / 2 * R(.74, 1); v.push([c0 + Math.cos(a) * r, c0 + Math.sin(a) * r * asp]); }
  v.forEach((p, i) => {
    const q = v[(i + 1) % m]; if (!i) path.moveTo(...p);
    path.quadraticCurveTo((p[0] + q[0]) / 2 + R(-.07, .07) * px, (p[1] + q[1]) / 2 + R(-.07, .07) * px, ...q);
  });
  path.closePath();
  return [0, 1].map(back => {
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'), base = back ? mix(color, '#fff3dc', .34) : color;
    g.lineJoin = 'round'; g.save(); g.fillStyle = base; g.fill(path); g.clip(path);
    const dir = R(0, TAU);
    for (let i = 0; i < 30; i++) {                                   // Dry brush strokes, a little uneven in direction, bent at both ends
      const x = R(0, n), y = R(0, n), l = R(.2, .5) * px, d = dir + R(-.6, .6), b = R(-.3, .3) * l;
      g.strokeStyle = mix(color, Math.random() < .55 ? '#fff0d2' : '#3a1c18', R(.12, .4)); g.globalAlpha = R(.12, .34); g.lineWidth = R(1, px * .12);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(d) * l * .5 - Math.sin(d) * b, y + Math.sin(d) * l * .5 + Math.cos(d) * b, x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke();
    }
    for (let i = 0; i < px * 5; i++) { g.globalAlpha = R(.06, .22); g.fillStyle = Math.random() < .5 ? '#fff6e6' : '#4a2c22'; g.fillRect(R(0, n), R(0, n), R(.8, 2), R(.8, 2)); }  // Paper grain
    g.restore();
    // Rough edges, like hand-torn crayon paper
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < v.length; i++) { const p = v[i], q = v[(i + 1) % m]; for (let k = 0; k < 1; k += .035) { g.globalAlpha = R(.3, 1); g.beginPath(); g.arc(p[0] + (q[0] - p[0]) * k + R(-2, 2), p[1] + (q[1] - p[1]) * k + R(-2, 2), R(.6, 2.6), 0, TAU); g.fill(); } }
    return cv;
  });
}

/** Small picture with soft edges, for smoke and light spots */
function soft(rgb, core) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  r.addColorStop(0, `rgba(${rgb},${core})`); r.addColorStop(.45, `rgba(${rgb},${core * .42})`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 96, 96); return cv;
}

export function makeConfetti(cv, cfg) {
  const c = cv.getContext('2d'), kit = [];
  for (let i = 0; i < cfg.count; i++) {
    const src = cfg.crayons[i], size = src ? (src.includes('star') ? R(44, 54) : R(24, 36)) : i % 5 === 0 ? R(36, 50) : R(17, 31);    // A few pieces nearer the viewer are larger
    if (src) { const img = new Image(); img.src = src; kit.push({ star: true, glow: src.includes('star'), size, faces: [img, img] }); }
    else kit.push({ star: false, size, faces: sprite(cfg.colors[i % cfg.colors.length], size) });
  }
  const smoke = soft('255,222,170', .5), spark = soft('255,226,150', 1);
  let bits = [], puffs = [], zones = [], raf = 0, last = 0, w = 0, h = 0, u = 1;
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; u = w / 390;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0);
  }
  function step(dt) {
    for (const p of bits) {
      p.t += dt; if (p.t < 0) continue;
      // Blown outwards first, slowed by the air, then sways down like paper
      const drag = Math.exp(-p.k * dt); p.vx *= drag; p.vy = (p.vy + p.g * dt) * drag;
      const calm = Math.min(1, p.t / .9);
      p.x += (p.vx + Math.sin(p.t * p.sw + p.ph) * p.sa * calm) * dt; p.y += (p.vy + Math.cos(p.t * p.sw * 2 + p.ph) * p.sa * .22 * calm) * dt;
      p.spin *= Math.exp(-1.5 * dt); p.a += (p.spin + Math.cos(p.t * p.sw + p.ph) * 1.1 * calm) * dt;
      p.f += (p.fv * (.35 + .65 * Math.exp(-1.6 * p.t))) * dt;
    }
    for (const s of puffs) { s.t += dt; const d = Math.exp(-s.k * dt); s.vx *= d; s.vy *= d; s.x += s.vx * dt; s.y += s.vy * dt; }
    bits = bits.filter(p => p.y < h + 40 * u); puffs = puffs.filter(s => s.t < s.life);
  }
  function draw() {
    c.clearRect(0, 0, w, h);
    for (const s of puffs) { const k = s.t / s.life, r = s.r0 + (s.r1 - s.r0) * (1 - (1 - k) ** 3); c.globalAlpha = s.o * (1 - k) ** 1.6; c.drawImage(s.img, s.x - r, s.y - r, r * 2, r * 2); }
    for (const p of bits) {
      if (p.t < 0) continue;
      // Fades out behind text so it does not look like a stain
      let near = 1; const m = 20 * u;
      for (const [x0, y0, x1, y1] of zones) { const d = Math.max(x0 - p.x, p.x - x1, y0 - p.y, p.y - y1); near = Math.min(near, Math.max(0, Math.min(1, d / m))); }
      p.a1 += (near - p.a1) * .25; if (p.a1 < .02) continue; c.globalAlpha = p.a1;
      const f = Math.cos(p.f), sz = p.size * u * Math.min(1, .3 + p.t * 9), n = p.star ? sz : sz * (p.face0.width / (p.size * 3));
      const face = f >= 0 ? p.face0 : p.face1; if (!face.width) continue;
      c.save(); c.translate(p.x, p.y);
      // Paper flips over, snowflakes turn slowly, sparkles only fade in and out
      if (p.glow) c.globalAlpha *= .62 + .38 * Math.abs(f); else { c.rotate(p.a); c.scale(1, p.star ? .72 + .28 * Math.abs(f) : Math.max(.08, Math.abs(f))); }
      const nh = n * face.height / face.width; c.drawImage(face, -n / 2, -nh / 2, n, nh); c.restore();
    }
  }
  function tick(t) {
    const dt = Math.min(.04, (t - last) / 1000 || 0); last = t; step(dt); draw();
    raf = bits.length || puffs.length ? requestAnimationFrame(tick) : 0;
  }
  return {
    get live() { return bits.length; },
    /** Burst from (x, y) */
    burst(x, y) {
      fit();
      bits = kit.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(([, k], i) => {
        // Spread evenly in a fan, mostly up and to the sides
        const a = -Math.PI / 2 + ((i + .5) / kit.length * 2 - 1) * 2.3 + R(-.14, .14), v = (i % 4 === 1 ? R(120, 460) : R(560, 1720)) * u * (1 - .28 * Math.abs(Math.sin(a + Math.PI / 2)) ** 3);
        return { a1: 1, star: k.star, glow: k.glow, size: k.size, face0: k.faces[0], face1: k.faces[1], x: x + R(-16, 16) * u, y: y + R(-26, 26) * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          k: R(2.7, 3.7), g: R(205, 330) * u * (k.star ? 1.1 : 1), t: R(-.03, 0), sw: R(1.7, 3), sa: R(26, 58) * u, ph: R(0, TAU), a: R(0, TAU), spin: R(-9, 9), f: R(0, TAU), fv: R(4, 11) * (Math.random() < .5 ? -1 : 1) };
      }).sort(() => Math.random() - .5);
      puffs = []; zones = [];
      for (let i = 0; i < 7; i++) { const a = R(0, TAU), v = R(30, 150) * u; puffs.push({ img: smoke, t: R(-.02, 0), life: R(.55, .95), x, y: y + R(-20, 20) * u, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v - 24 * u, k: 2.6, r0: 14 * u, r1: R(46, 84) * u, o: .22 }); }
      for (let i = 0; i < 12; i++) { const a = R(0, TAU), v = R(260, 720) * u; puffs.push({ img: spark, t: 0, life: R(.2, .42), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: 4, r0: R(5, 8) * u, r1: 1.5 * u, o: 1 }); }
      cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick);
    },
    /** The box around the text [left, top, right, bottom], which the confetti avoids */
    avoid(z) { zones = z; },
    stop() { cancelAnimationFrame(raf); raf = 0; bits = []; puffs = []; c.clearRect(0, 0, cv.width, cv.height); },
  };
}
