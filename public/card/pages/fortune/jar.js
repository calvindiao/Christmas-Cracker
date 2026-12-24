// Balls in the jar: a very small 2D physics simulation on one canvas. Units are pixels of the machine picture (1232 wide)
export const UNIT = { w: 1232, h: 1738, top: 160, height: 1030 };
const CELL = 186, SPR = 248;                       // Pixels per atlas cell / the matching pixels of the machine picture
// Each ball in the atlas: colour, radius, and whether its pattern turns while rolling (highlights on plain balls do not)
const SPRITES = [['brown', 104], ['brown', 107], ['green', 109], ['green', 105], ['coral', 117, 1], ['coral', 117, 1], ['yellow', 110], ['blue', 108, 1], ['pink', 117, 1], ['white', 104, 1], ['white', 108, 1]];
const LIGHT = 11;                                  // Highlights and dark rim, drawn over balls that turn, always facing up
// Positions of the 18 balls in the original painting: [atlas index, x, y, radius]
const HOME = [[0, 492, 284, 104], [2, 380, 474, 108], [4, 610, 474, 115], [6, 836, 420, 108], [7, 1014, 380, 96], [7, 204, 582, 99], [6, 494, 668, 108], [9, 796, 624, 98], [8, 990, 586, 110], [1, 216, 784, 110], [10, 412, 870, 105], [1, 620, 866, 104], [5, 836, 830, 115], [3, 1056, 786, 105], [8, 232, 1018, 114], [2, 472, 1064, 106], [7, 742, 1050, 105], [10, 994, 988, 107]];
// Inside of the glass, going down and around from the top left corner
const WALL = [[232, 176], [232, 240], [196, 288], [146, 330], [110, 392], [94, 492], [86, 630], [84, 760], [90, 890], [106, 990], [136, 1066], [186, 1120], [262, 1150], [430, 1160], [800, 1160], [946, 1148], [1026, 1118], [1084, 1064], [1112, 990], [1126, 890], [1134, 760], [1130, 630], [1118, 492], [1100, 392], [1064, 330], [1018, 288], [984, 240], [984, 176]];
const EDGES = WALL.map((a, i) => { const b = WALL[(i + 1) % WALL.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { ax: a[0], ay: a[1], dx: dx / l, dy: dy / l, l, nx: dy / l, ny: -dx / l }; });
const MOUTH = { x: 602, y: 1052 };                 // Balls drop into the machine here
const G = 3000, H = 1 / 120;

export function createJar(canvas, sheet, onHit) {
  const c = canvas.getContext('2d');
  let balls = [], stir = 0, stirDir = 1, still = 0, dirty = true, acc = 0, scale = 1, out = null;

  const make = ([k, x, y, r]) => ({ k, x, y, r, vx: 0, vy: 0, a: 0, va: 0, color: SPRITES[k][0] });
  const reset = () => { balls = HOME.map(make); stir = 0; still = 0; acc = 0; out = null; dirty = true; };

  const hits = [];
  function sub(h) {
    for (const b of balls) {
      if (b.out) continue;
      b.px = b.x; b.py = b.y; b.vy += G * h;
      if (stir > 0.01) {                            // The knob moves the balls: stirs around the centre of the jar and pushes up from below
        const dx = b.x - 610, dy = b.y - 700, d = Math.hypot(dx, dy) || 1, f = 5200 * stir;
        b.vx += (-dy / d * f * stirDir - dx * 3) * h; b.vy += (dx / d * f * stirDir - 1500 * stir * (b.y > 820)) * h;
      }
      const v = Math.hypot(b.vx, b.vy), m = 2100; if (v > m) { b.vx *= m / v; b.vy *= m / v; }
      b.x += b.vx * h; b.y += b.vy * h; b.touch = 0;
    }
    hits.length = 0;
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i]; if (a.out) continue;
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j]; if (b.out) continue;
          const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= R * R || !d2) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, p = (R - d) / 2;
          a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
          if (!it) hits.push([a, b, nx, ny, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny]);
        }
        for (const e of EDGES) {
          let t = (a.x - e.ax) * e.dx + (a.y - e.ay) * e.dy; t = t < 0 ? 0 : t > e.l ? e.l : t;
          let nx = a.x - e.ax - e.dx * t, ny = a.y - e.ay - e.dy * t; const d = Math.hypot(nx, ny); if (d >= a.r || !d) continue;
          const inside = nx * e.nx + ny * e.ny > 0; nx /= d; ny /= d;
          const push = inside ? a.r - d : a.r + d; if (!inside) { nx = -nx; ny = -ny; }
          a.x += nx * push; a.y += ny * push;
          if (!it) hits.push([null, a, nx, ny, a.vx * nx + a.vy * ny]);
        }
      }
    }
    for (const b of balls) if (!b.out) { b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; }
    for (const [a, b, nx, ny, pre] of hits) {
      if (pre < -90) {                              // Bounce
        const now = (b.vx - (a ? a.vx : 0)) * nx + (b.vy - (a ? a.vy : 0)) * ny, add = Math.max(0, -pre * 0.32 - now) * (a ? 0.5 : 1);
        b.vx += nx * add; b.vy += ny * add; if (a) { a.vx -= nx * add; a.vy -= ny * add; }
        if (pre < -260) onHit(Math.min(1, -pre / 1500), b.x / UNIT.w);
      }
      const tx = -ny, ty = nx, rel = (b.vx - (a ? a.vx : 0)) * tx + (b.vy - (a ? a.vy : 0)) * ty;   // Friction makes them roll
      b.va += (rel / b.r - b.va) * 0.12; if (a) a.va += (-rel / a.r - a.va) * 0.12;
      b.touch = 1; if (a) a.touch = 1;
    }
    for (const b of balls) { if (b.out) continue; const k = b.touch ? 0.988 : 0.9995; b.vx *= k; b.vy *= k; b.va *= b.touch ? 0.97 : 0.999; b.a += b.va * h; }
  }

  function step(dt, pace = 1) {
    if (out) moveOut(dt * pace);
    if (still > 0.5 && stir < 0.01 && !out) return;
    acc = Math.min(acc + dt, 0.05); let top = 0;
    while (acc >= H) { sub(H); acc -= H; }
    for (const b of balls) if (!b.out) top = Math.max(top, Math.hypot(b.vx, b.vy));
    still = top < 26 ? still + dt : 0; dirty = true;
  }
  // The chosen ball moves to the middle of the jar floor first, then sinks into the machine
  function moveOut(dt) {
    out.t += dt; const b = out.b, p = Math.min(1, out.t / 0.34), e = p * p * (3 - 2 * p), q = Math.max(0, Math.min(1, (out.t - 0.3) / 0.36));
    b.x = out.x + (MOUTH.x - out.x) * e; b.y = out.y + (MOUTH.y - out.y) * e + 260 * q * q; b.a += dt * 5; dirty = true;
    if (q >= 1) { balls = balls.filter(x => x !== b); out = null; still = 0; }
  }

  function draw() {
    if (!dirty || !canvas.width) return; dirty = false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.save();
    c.setTransform(scale, 0, 0, scale, 0, -UNIT.top * scale);
    c.beginPath(); c.moveTo(188, 168); c.lineTo(1022, 164);            // Balls are visible only inside the glass
    for (const [x, y] of [[1150, 330], [1190, 700], [1160, 1010], [1060, 1158], [990, 1166], [610, 1176], [240, 1168], [150, 1130], [50, 960], [30, 660], [60, 380], [180, 240]]) c.lineTo(x, y);
    c.closePath(); c.clip();
    const list = out ? [out.b, ...balls.filter(b => !b.out)] : balls;      // The sinking ball passes behind the others
    for (const b of list) {
      const [, r, roll] = SPRITES[b.k], s = SPR * b.r / r;
      const cell = k => c.drawImage(sheet, (k % 6) * CELL, (k / 6 | 0) * CELL, CELL, CELL, -s / 2, -s / 2, s, s);
      c.translate(b.x, b.y); if (roll) { c.rotate(b.a); cell(b.k); c.rotate(-b.a); if (b.color !== 'white') cell(LIGHT); } else cell(b.k);
      c.translate(-b.x, -b.y);
    }
    c.restore();
  }

  reset();
  return {
    reset, step, draw,
    get count() { return balls.length; },
    get busy() { return !!out; },
    resize(cssWidth, dpr) { const w = Math.round(cssWidth * dpr), h = Math.round(w * UNIT.height / UNIT.w); if (canvas.width === w && canvas.height === h) return; canvas.width = w; canvas.height = h; scale = w / UNIT.w; dirty = true; },
    /** Strength of the stirring from 0 to 1, direction 1 or -1 */
    stir(v, dir = 1) { stir = v; stirDir = dir; if (v > 0.01) still = 0; },
    /** A knock on the glass. x and y go from 0 to 1 */
    knock(x, y, k = 1) { const X = x * UNIT.w, Y = y * UNIT.h; still = 0; for (const b of balls) { const d = Math.hypot(b.x - X, b.y - Y), f = Math.max(0.25, 1 - d / 620); b.vy -= 900 * f * k; b.vx += (b.x - X) / (d || 1) * 520 * f * k; } },
    /** Picks a ball to drop out and returns its colour. avoid lists colours to skip */
    release(color, avoid) {
      const low = balls.filter(b => (color ? b.color === color : b.color !== 'white' && b.color !== avoid)).sort((p, q) => q.y - p.y);
      const b = low[color ? 0 : Math.random() * Math.min(5, low.length) | 0] || balls[0];
      b.out = true; out = { b, x: b.x, y: b.y, t: 0 }; still = 0; return b.color;
    },
    /** With reduced motion there is no sinking animation, the chosen ball is simply removed */
    finish() { if (!out) return; const b = out.b; balls = balls.filter(x => x !== b); out = null; dirty = true; },
    /** Adds a ball of the same colour through the top of the jar */
    refill(color) { const h = HOME.find(b => SPRITES[b[0]][0] === color); const b = make([h[0], 560 + Math.random() * 100, 150, h[3]]); balls.push(b); still = 0; },
    settle(n = 420) { const f = onHit; onHit = () => {}; for (let i = 0; i < n; i++) sub(H); onHit = f; for (const b of balls) { b.vx = b.vy = b.va = 0; } still = 9; dirty = true; },
    /** For testing: position of every ball */
    peek: () => balls.map(b => ({ x: b.x, y: b.y, r: b.r, out: !!b.out })),
  };
}
