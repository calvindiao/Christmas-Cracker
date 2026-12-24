// Clay (an incompressible thick paste in a bag) + brittle shell (rigid plates that crack along curves). Units: 1 = 100 px of the reference picture
// The clay is a thickness field: volume pressed down by a finger always comes up next to it and slowly spreads to the empty parts of the bag, but can never pass the stitching.
export function createSim(M) {
  const TABLE = -.80, ZTOP = 1.2, hy = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const [TH, TW, TX, TY, TS] = M.top_, [BH, BW, BX, BY, BS] = M.bag_, bag = M.bag;
  function topRest(x, y) { const i = Math.round((x - TX) / TS), j = Math.round((y - TY) / TS); if (i < 0 || j < 0 || i >= TW || j >= TH) return -2; return M.top[j * TW + i] / 8000; }
  function inset(x, y) { let a = (x - BX) / BS, b = (y - BY) / BS; a = clamp(a, 0, BW - 1.001); b = clamp(b, 0, BH - 1.001); const i = a | 0, j = b | 0; a -= i; b -= j; const k = j * BW + i; return ((bag[k] * (1 - a) + bag[k + 1] * a) * (1 - b) + (bag[k + BW] * (1 - a) + bag[k + BW + 1] * a) * b) / 1000; }

  // ---------- Material points of the clay: a grid with spacing H at rest, then moving with the flow
  const H = .125, NX = 53, NY = 73, X0 = -3.3, Y0 = -4.5, NN = NX * NY;
  const px = new Float32Array(NN), py = new Float32Array(NN), sr = new Float32Array(NN).fill(1), vol = new Float32Array(NN), th = new Float32Array(NN), tb = new Float32Array(NN), R0_ = new Float32Array(NN);
  const ex = new Float32Array(NN), ey = new Float32Array(NN), ez = new Float32Array(NN), qx = new Float32Array(NN), qy = new Float32Array(NN), qz = new Float32Array(NN), gz = new Float32Array(NN);
  const disp = new Float32Array(NN * 3), dS = new Float32Array(NN * 3), tmp = new Float32Array(NN * 3), rx0 = new Float32Array(NN), ry0 = new Float32Array(NN), act = [], used = new Uint8Array(NN);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = j * NX + i, x = X0 + i * H, y = Y0 + j * H; rx0[n] = x; ry0[n] = y; let s = 0, c = 0, m = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const w = (Math.abs(a) === 2 ? .25 : 1) * (Math.abs(b) === 2 ? .25 : 1), t = topRest(x + a * .035, y + b * .035); c += w; if (t > -.75) { s += w * (t - TABLE); m = Math.max(m, t - TABLE); } }
    s /= c; if (s > .07) { used[n] = 1; act.push(n); vol[n] = s * H * H; th[n] = Math.max(s, .35); tb[n] = m; }
  }
  const NA = act.length, A = Uint16Array.from(act), nb4 = new Int32Array(NA * 4); for (let q = 0; q < NA; q++) { const n = A[q]; [1, -1, NX, -NX].forEach((d, g) => { nb4[q * 4 + g] = used[n + d] ? n + d : n; }); }
  // A few rings outside the body are extrapolated from their neighbours, so crumbs and edge vertices move along
  const ring = []; { const lvl = Uint8Array.from(used); for (let r = 0; r < 7; r++) { const add = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; if (lvl[n]) continue; const nb = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < NX && y < NY && lvl[y * NX + x]) nb.push(y * NX + x); } if (nb.length) add.push([n, nb]); } for (const [n] of add) lvl[n] = 1; ring.push(...add.map(([n, nb]) => [n, nb, r < 2 ? 1 : .8])); } }

  // ---------- Thickness field: a grid fixed to the bag
  const FG = .15, FW = 43, FH = 60, FX = -3.2, FY = -4.4, FN = FW * FH, T = new Float32Array(FN), P = new Float32Array(FN), C = new Float32Array(FN), Cr = new Float32Array(FN), Cf = new Float32Array(FN), al = new Float32Array(FN), K = new Float32Array(FN), Cm = new Float32Array(FN).fill(9), Cw = new Float32Array(FN).fill(1), open = new Uint8Array(FN), cells = [];
  let Vt = 0, Vf = 0; for (const n of act) Vt += vol[n];
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const c = j * FW + i, d = inset(FX + i * FG, FY + j * FG); if (d > .06 && i > 0 && j > 0 && i < FW - 1 && j < FH - 1) { open[c] = 1; cells.push(c); Cf[c] = Math.sqrt(clamp(d / .55, .12, 1)); Vf += Cf[c] * FG * FG; } }
  for (const c of cells) Cf[c] *= Vt / Vf * .93; // Spread flat, it fills the whole bag exactly
  // The film is not perfectly tight: each bag has a few places that are naturally fuller or flatter, and these large waves remain when clay fills it
  function wavy() { const q = Array.from({ length: 7 }, () => { const a = Math.random() * 6.3, k = 1.5 + Math.random() * 2.3; return [Math.cos(a) * k, Math.sin(a) * k, Math.random() * 6.3]; }); let s = 0, v = 0; for (const c of cells) { let f = 0; const x = FX + c % FW * FG, y = FY + (c / FW | 0) * FG; for (const [a, b, p] of q) f += Math.sin(x * a + y * b + p); Cw[c] = 1 + .085 * f; s += Cf[c] * Cw[c]; v += Cf[c]; } for (const c of cells) Cw[c] *= v / s; }
  const CE = Uint16Array.from(cells), base = new Int32Array(NN), wt = new Float32Array(NN * 6), FI = 1 / FG;
  const weights = n => { const a = clamp((px[n] - FX) * FI, 1, FW - 2.01), b = clamp((py[n] - FY) * FI, 1, FH - 2.01), i = Math.round(a), j = Math.round(b), u = a - i, v = b - j, o = n * 6; base[n] = j * FW + i; wt[o] = .5 * (.5 - u) * (.5 - u); wt[o + 1] = .75 - u * u; wt[o + 2] = .5 * (.5 + u) * (.5 + u); wt[o + 3] = .5 * (.5 - v) * (.5 - v); wt[o + 4] = .75 - v * v; wt[o + 5] = .5 * (.5 + v) * (.5 + v); };
  const gather = (F, n) => { const c = base[n], o = n * 6; let s = 0; for (let b = -1; b < 2; b++) { const r = c + b * FW, w = wt[o + 4 + b]; s += w * (wt[o] * F[r - 1] + wt[o + 1] * F[r] + wt[o + 2] * F[r + 1]); } return s; };
  function splat() { T.fill(0); const k = 1 / (FG * FG); for (let q = 0; q < NA; q++) { const n = A[q], o = n * 6, m = vol[n] * k; weights(n); const c = base[n]; for (let b = -1; b < 2; b++) { const r = c + b * FW, w = wt[o + 4 + b] * m; T[r - 1] += w * wt[o]; T[r] += w * wt[o + 1]; T[r + 1] += w * wt[o + 2]; } } }
  const at = (F, x, y) => { let a = clamp((x - FX) * FI, 0, FW - 1.001), b = clamp((y - FY) * FI, 0, FH - 1.001); const i = a | 0, j = b | 0, c = j * FW + i; a -= i; b -= j; return (F[c] * (1 - a) + F[c + 1] * a) * (1 - b) + (F[c + FW] * (1 - a) + F[c + FW + 1] * a) * b; };

  // ---------- Brittle shell: cracks are smooth curves in rest coordinates, and each area they enclose is one piece. Micro pieces only assign the mesh and count
  const NS = M.cent.length / 3, NB = M.bl.length, cent = M.cent, snrm = M.snrm, bp = M.bp, bm = M.bm;
  const front = new Uint8Array(NS), nBonds = new Uint8Array(NS), nBroken = new Uint8Array(NS), broken = new Uint8Array(NB); let frontN = 0;
  for (let s = 0; s < NS; s++) front[s] = cent[s * 3 + 2] > -.3 && snrm[s * 3 + 2] > -.5 ? 1 : 0;
  for (let b = 0; b < NB; b++) { nBonds[bp[b * 2]]++; nBonds[bp[b * 2 + 1]]++; if (bm[b * 3 + 2] > .1) frontN++; }
  // Piece grid (0.02 per cell): label is the piece this cell belongs to, bar marks cracked cells, ink is the number of the crack
  const GS = .02, GX = -2.9, GY = -3.4, GW = 272, GH = 345, GN = GW * GH, inside = new Uint8Array(GN), label = new Uint16Array(GN), lab2 = new Uint16Array(GN), bar = new Uint8Array(GN), ink = new Uint16Array(GN), stack = new Int32Array(GN);
  const PMAX = 1024, pose = new Float32Array(PMAX * 12), pq = new Float32Array(PMAX * 4), pr = new Float32Array(PMAX * 3), pp = new Float32Array(PMAX * 3), pa = new Float32Array(PMAX), psink = new Float32Array(PMAX), pn = new Int32Array(PMAX), PTS = 40, pts = new Float32Array(PMAX * PTS * 3), pc = new Uint8Array(PMAX);
  const cellPl = new Float32Array(NS * 4), cellPx = [], freeId = []; let frame = 0, fresh = false, copies = 1, relab = false, labVer = 0, top0 = 1;
  // Gap width field: how wide the crack is open at each place, growing as the finger presses and drags
  const WW = 64, WH = 88, WX = -3.15, WY = -4.2, WSX = 6.2 / WW, WSY = 8.45 / WH, wide = new Float32Array(WW * WH), crush = new Float32Array(WW * WH), whim = new Float32Array(WW * WH); let wideVer = 0;
  let fresh2 = true, epoch = 0, stir = 0, slope = 0, calm = 9; const cracks = [], segs = []; let events, brokenN = 0, time = 0, energy = 0, cool = 0, crackId = 0; const fingers = new Map();

  let queue = 0, work = 0, lite = false;
  const still = new Float32Array(NX * NY * 3); let held = false; // Where each point stopped in the previous step
  function reset() { held = false;
    for (let n = 0; n < NN; n++) { px[n] = rx0[n]; py[n] = ry0[n]; sr[n] = 1; } fresh2 = true; for (const a of [ex, ey, ez, qx, qy, qz, disp, dS, P, K, nBroken, broken]) a.fill(0);
    splat(); for (const n of act) R0_[n] = Math.max(.05, gather(T, n)); for (let c = 0; c < FN; c++) Cr[c] = Math.max(T[c] * 1.02, Cf[c]); work = 0; // Empty parts of the bag that clay can flow into
    bar.fill(0); ink.fill(0); tips.length = 0; dabs.length = 0; Cm.fill(9); G.fill(0); next.fill(0); worked = ga = bg = gt = 0; wavy(); cracks.length = 0; segs.length = 0; live.length = 0; liveN = 0; cool = 0; crackId = 0; wide.fill(.012); crush.fill(0); psink.fill(0); pn.fill(0); freeId.length = 0; for (let i = PMAX - 1; i > 1; i--) freeId.push(i);
    { const n = Array.from({ length: 9 }, () => { const a = Math.random() * 6.3, k = 1.2 + Math.random() * 3.6; return [Math.cos(a) * k, Math.sin(a) * k, Math.random() * 6.3]; }); for (let j = 0; j < WH; j++) for (let i = 0; i < WW; i++) { let f = 0; for (const [a, b, c] of n) f += Math.sin(i * WSX * a + j * WSY * b + c); whim[j * WW + i] = Math.exp(f * .30); } }
    weak(); label.set(inside); lab2.fill(0); pc.fill(0); pd.fill(0); pq.fill(0); pd[1] = 1; pq[7] = 1; box.set([1, GW - 2, 1, GH - 2], 4); fresh = true; labels(); fresh = false;
    brokenN = 0; events = { grind: 0, breaks: [], squish: 0, snap: 0, sx: 0 }; energy = 1; fingers.clear(); wideVer++;
  }
  const out = [0, 0, 0];
  function sample(x, y, z) { // Rest position → displacement
    let a = clamp((x - X0) / H, 0, NX - 1.001), b = clamp((y - Y0) / H, 0, NY - 1.001); const i = a | 0, j = b | 0, k = (j * NX + i) * 3, l = k + NX * 3; a -= i; b -= j; const p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, s = a * b;
    out[0] = dS[k] * p + dS[k + 3] * q + dS[l] * r + dS[l + 3] * s; out[1] = dS[k + 1] * p + dS[k + 4] * q + dS[l + 1] * r + dS[l + 4] * s; out[2] = (z - TABLE) * (dS[k + 2] * p + dS[k + 5] * q + dS[l + 2] * r + dS[l + 5] * s); return out;
  }
  function height(x, y) { const t = topRest(x, y); if (t < -1) return TABLE; const d = sample(x, y, t); return Math.max(TABLE, t + d[2]); }
  const MARGIN = .13;
  function contain(n) { const d = inset(px[n], py[n]); if (d >= MARGIN) return; const e = .06, gx = inset(px[n] + e, py[n]) - inset(px[n] - e, py[n]), gy = inset(px[n], py[n] + e) - inset(px[n], py[n] - e), l = Math.hypot(gx, gy) || 1; px[n] += gx / l * (MARGIN - d); py[n] += gy / l * (MARGIN - d); }

  // ---------- Breaking
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (topRest(GX + (i + .5) * GS, GY + (j + .5) * GS) > -1) inside[j * GW + i] = 1;
  for (let k = 0; k < 5; k++) { lab2.set(inside); for (let i = GW + 1; i < GN - GW - 1; i++) if (lab2[i] || lab2[i - 1] || lab2[i + 1] || lab2[i - GW] || lab2[i + GW]) inside[i] = 1; }
  const gAt = (x, y) => { const i = (x - GX) / GS | 0, j = (y - GY) / GS | 0; return x < GX || i < 1 || y < GY || j < 1 || i >= GW - 1 || j >= GH - 1 ? -1 : j * GW + i; };
  { const S_ = Array.from({ length: NS }, () => new Set()), P = M.sp; for (let i = 0; i < P.length / 4; i++) if (front[P[i * 4 + 3]]) { const g = gAt(P[i * 4] / M.ps, P[i * 4 + 1] / M.ps); if (g >= 0) S_[P[i * 4 + 3]].add(g); } if (M.thin) thinned(S_, P); for (const s of S_) cellPx.push(Int32Array.from(s)); }
  // The thinned mesh for the card (tools/squishy_thin.mjs) has few vertices, so points are scattered inside the triangles to find which cells a micro piece covers
  function thinned(S, P) { const I = M.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 4, b = I[i + 1] * 4, c = I[i + 2] * 4, s = P[a + 3]; if (!front[s]) continue; const ax = P[a] / M.ps, ay = P[a + 1] / M.ps, bx = P[b] / M.ps - ax, by = P[b + 1] / M.ps - ay, cx = P[c] / M.ps - ax, cy = P[c + 1] / M.ps - ay, n = Math.ceil(Math.max(Math.hypot(bx, by), Math.hypot(cx, cy), Math.hypot(bx - cx, by - cy)) / (GS * .5)) || 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const g = gAt(ax + (bx * u + cx * v) / n, ay + (by * u + cy * v) / n); if (g >= 0) S[s].add(g); } } }
  const BB = .25, bw = 28, bh = 36, bbin = Array.from({ length: bw * bh }, () => []); // Bonds on the front sorted into buckets by position
  for (let b = 0; b < NB; b++) { if (bm[b * 3 + 2] < -.3) continue; const i = Math.min(bw - 1, Math.max(0, (bm[b * 3] + 3.5) / BB | 0)), j = Math.min(bh - 1, Math.max(0, (bm[b * 3 + 1] + 4.5) / BB | 0)); bbin[j * bw + i].push(b); }
  function breakBond(b, x, y) { broken[b] = 1; if (bm[b * 3 + 2] > .1) brokenN++; nBroken[bp[b * 2]]++; nBroken[bp[b * 2 + 1]]++; const z = bm[b * 3 + 2], d = sample(x, y, z); events.breaks.push({ x: x + d[0], y: y + d[1], z: z + d[2], e: 1, s: bp[b * 2] }); }
  function cutBonds(ax, ay, bx, by) {
    const mx = (ax + bx) / 2, my = (ay + by) / 2, i0 = (mx + 3.5) / BB | 0, j0 = (my + 4.5) / BB | 0;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(bh - 1, j0 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(bw - 1, i0 + 1); i++) { const L = bbin[j * bw + i]; for (let q = 0; q < L.length; q++) { const b = L[q];
      if (broken[b]) continue; const s = bp[b * 2] * 3, t = bp[b * 2 + 1] * 3, px = cent[s], py = cent[s + 1], qx = cent[t], qy = cent[t + 1];
      const d1 = (bx - ax) * (py - ay) - (by - ay) * (px - ax), d2 = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax), d3 = (qx - px) * (ay - py) - (qy - py) * (ax - px), d4 = (qx - px) * (by - py) - (qy - py) * (bx - px);
      if (d1 * d2 <= 0 && d3 * d4 <= 0) breakBond(b, mx, my);
    } }
  }
  const tips = []; // A crack tip that stopped halfway: pressing further continues from here
  // Starts at rest position (x, y) and runs len far in direction a. c: curvature. ring: goes around the finger. Stops as a T when it meets an old crack, and stops when it leaves the body
  function crack(x, y, a, len, o = {}) {
    const g0 = gAt(x, y); if (g0 < 0 || !inside[g0]) return null; const id = o.id || (++crackId), P = [x, y], G = [g0]; let c = o.c || 0, l = 0, end = 'free', wob = Math.random() * 9, last = g0, k = 0;
    while (l < len) {
      if (o.ring) { const [cx, cy, s, R0] = o.ring, rx = x - cx, ry = y - cy, d = Math.hypot(rx, ry) || 1, want = Math.atan2(rx * s, -ry * s) - s * (d - R0 * (1 + .13 * Math.sin(l * .9 + wob))) * 1.4; let e = want - a; e = Math.atan2(Math.sin(e), Math.cos(e)); a += Math.max(-.07, Math.min(.07, e)); }
      else { c += (Math.random() - .5) * .16 - c * .02; a += c * GS; }
      const nx = x + Math.cos(a) * GS, ny = y + Math.sin(a) * GS, g = gAt(nx, ny); if (g < 0) { end = 'edge'; break; }
      l += GS; k++; x = nx; y = ny; if (g !== last) { const di = g % GW - last % GW, dj = (g / GW | 0) - (last / GW | 0); if (di && dj) G.push(last + di); G.push(g); }
      if (k % 3 === 0) P.push(x, y); if (!inside[g]) { end = 'edge'; break; }
      if (l > .05 && g !== last) { let h = 0; for (const q of [g, last + (g % GW - last % GW), g + 1, g - 1, g + GW, g - GW]) if (ink[q] && ink[q] !== id) { h = q; break; } if (h) { G.push(h); end = 'hit'; x += Math.cos(a) * GS; y += Math.sin(a) * GS; break; } } last = g;
    }
    P.push(x, y); if (P.length < (o.min || 6)) return null; const T = { P, G, l, end, id, o }; if (o.dry) return T; if (end === 'free' && o.grow) { tips.push({ x, y, a, id, near: o.near, tail: P.slice(-20) }); if (tips.length > 40) tips.shift(); } return lay(T);
  }
  function lay({ P, G, l, end, id, o }) {
    for (const g of G) ink[g] = id; let tl = 0; if (o.tail) { P = o.tail.slice(0, -2).concat(P); tl = o.tail.length / 2 - 1; } // Continues from an old crack tip: the part that tapered off is drawn wide again
    // Every crack has its own width: open at the start, narrowing to a line at the tip. A free tip ends at zero
    const n = P.length / 2, off = new Float32Array(n), tip = new Float32Array(n), wA = o.wa ?? .01, wB = o.wb ?? .05, w1 = Math.random() * 9, w2 = 2 + Math.random() * 2.5, am = o.am ?? .032;
    const nf = o.near; for (let i = 0; i < n; i++) { const t = Math.max(0, i - tl) / Math.max(1, n - 1 - tl), s = t * l; off[i] = Math.max(0, wA + (wB - wA) * t + am * Math.sin(s * w2 + w1)); if (nf) off[i] += .075 * sst(1.5, 3.3, Math.hypot(P[i * 2] - nf[0], P[i * 2 + 1] - nf[1]) / nf[2]); /* Thinner further away from the finger */ if (end === 'free') { const q = Math.max(0, 1 - (l - s) / .22); tip[i] = .012 * q; off[i] += .06 * q; } if (o.start === 'free') { const q = Math.max(0, 1 - s / .22); tip[i] = Math.max(tip[i], .012 * q); off[i] += .06 * q; } }
    const C = { p: P, g: G, off, tip, n, t: time + (o.delay || 0), v: o.v || 26, l, seg: 0, gi: 0, end, id }; cracks.push(C); energy = 1; return C;
  }
  // A new crack that mostly runs along an old one would only cut off a thin strip, so skip it
  function slim(A, B) { let n = 0, m = 0; for (const C of [A, B]) if (C) { const P = C.P, L = P.length / 2; for (let i = 0; i < L - 1; i++) { const x = P[i * 2], y = P[i * 2 + 1], dx = P[i * 2 + 2] - x, dy = P[i * 2 + 3] - y, l = Math.hypot(dx, dy); if (l < 1e-4) continue; n++; for (let e = .04; e < .115; e += .02) { const a = gAt(x - dy / l * e, y + dx / l * e), b = gAt(x + dy / l * e, y - dx / l * e); if (a < 0 || b < 0 || ink[a] || ink[b] || !inside[a] || !inside[b]) { m++; break; } } } } return m > n * .72; }
  // A piece always breaks across: along its short direction into two. Pieces get smaller, but never turn into noodles
  const G = new Float32Array(FN), next = new Float32Array(PMAX), len = new Float32Array(PMAX); let worked = 0, ga = 0, bg = 0, gt = 0;
  const level = (x, y) => Math.max(1 - Math.exp(-at(G, x, y) / .6), bg);
  function rub(f, dt) { // Holding still counts only one fifth, kneading counts in full
    const q = dt * (.20 + .80 * Math.min(1, f.mv / dt / 2.5)) * (f.firm ? 6 : 1), /* One squeeze of the whole toy is short and strong, worth two seconds of kneading with one finger */ r = f.r * 2, i0 = Math.max(0, Math.ceil((f.x - r - FX) * FI)), i1 = Math.min(FW - 1, (f.x + r - FX) * FI | 0), j0 = Math.max(0, Math.ceil((f.y - r - FY) * FI)), j1 = Math.min(FH - 1, (f.y + r - FY) * FI | 0); worked += q / Math.max(1, fingers.size * .7);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = FX + i * FG - f.x, y = FY + j * FG - f.y; G[j * FW + i] += q * Math.exp(-(x * x + y * y) / (f.r * f.r) * 1.1); }
    if (time > gt) { gt = time + .15; let a = 0, n = 0; for (let c = 0; c < CE.length; c++) { const g = G[CE[c]]; a += 1 - Math.exp(-g / .6); if (g > .10) n++; } bg = Math.max(bg, sst(.35, .80, n / CE.length) * sst(6, 20, worked)); ga = Math.max(ga, a / CE.length + (1 - a / CE.length) * bg); }
  }
  // Crushing: the longer a spot is kneaded, the smaller the pieces it allows. They break one at a time and do not all turn to crumbs at once. Long strips break across whatever their size
  let cuts = 0; function grind(p, dt) {
    const v = level(pp[p * 3], pp[p * 3 + 1]); if (v < .10 || pn[p] < 4) return; const A = pa[p], n = pn[p], b = p * PTS * 3, long = len[p] > .6 + 2.4 * (1 - sst(.08, .30, v)) || lon[p] > 2.5 && len[p] > .16, lim = Math.exp(.9 - 4.9 * Math.pow(v, .8)) * (.6 + .8 * luck[p]);
    if (!long && A < lim) return; if (time < next[p] || Math.random() > dt * (long ? 14 : 2.2 * Math.min(2, A / lim - .5))) return;
    const S = shape(p), t = S[2], cx = Math.cos(t), cy = Math.sin(t), thinner = S[3] > S[4] * 1.3; let k = 0, d = 9; for (let i = 0; i < n; i++) { const x = pts[b + i * 3] - S[0], y = pts[b + i * 3 + 1] - S[1], q = thinner ? Math.abs(x * cx + y * cy) / S[3] + Math.random() * .16 : Math.random(); if (q < d) { d = q; k = i; } }
    next[p] = time + .10; if (split(pts[b + k * 3], pts[b + k * 3 + 1], thinner ? t + 1.5708 + (Math.random() - .5) * .7 : Math.random() * 6.283, 2, { wa: 0, wb: .004, am: .010, min: 4, v: 30, cv: 1.2 })) cuts++; else if (long && A < .3) psink[p] += .25; // Too thin to break, so it gets wrapped into the clay
  }
  const SH = [0, 0, 0, 0, 0], lon = new Float32Array(PMAX); // lon: length squared over area, about 1 for a square, 5 or more for a strip
  function shape(p) { const n = pn[p], b = p * PTS * 3; let a = 0, c = 0, xx = 0, xy = 0, yy = 0; for (let i = 0; i < n; i++) { a += pts[b + i * 3]; c += pts[b + i * 3 + 1]; } a /= n; c /= n; for (let i = 0; i < n; i++) { const x = pts[b + i * 3] - a, y = pts[b + i * 3 + 1] - c; xx += x * x; xy += x * y; yy += y * y; } xx /= n; xy /= n; yy /= n; const m = (xx + yy) / 2, d = Math.sqrt((xx - yy) * (xx - yy) / 4 + xy * xy); SH[0] = a; SH[1] = c; SH[2] = .5 * Math.atan2(2 * xy, xx - yy); SH[3] = Math.sqrt(12 * (m + d)); SH[4] = Math.sqrt(12 * Math.max(0, m - d)); return SH; }
  const thin = new Float32Array(PMAX);
  function chip(x, y, o, f) { const g = gAt(x, y); if (g < 0) return false; const p = label[g]; if (!p || pn[p] < 4 || f && !under_(p, f)) return false; const R = Math.random, A = pa[p]; if (A < .085 + .10 * whim[p] + (.10 + .35 * R()) * sst(.35, .8, at(K, pp[p * 3], pp[p * 3 + 1]))) return false; let a = R() * 6.283; if (A < .8) { const S = shape(p); if (S[3] > S[4] * 1.35) { a = S[2] + 1.5708 + (R() - .5) * .9; if (A < .3) { x += (S[0] - x) * .7; y += (S[1] - y) * .7; } } } return split(x, y, a, A < .8 ? 2 : .5 + R() * .7, o); }
  // Cracks from the middle of the piece to both ends until it meets other cracks
  function split(x, y, a, len, o = {}) { const g = gAt(x, y); if (g < 0 || !inside[g] || ink[g] || ink[g + 2] || ink[g - 2] || ink[g + 2 * GW] || ink[g - 2 * GW]) return false; const id = ++crackId, c = (Math.random() - .5) * (o.cv ?? 2.4), A = crack(x, y, a, len, { ...o, id, c, dry: 1 }), B = crack(x, y, a + 3.1416, len, { ...o, id, c: -c, dry: 1 });
    const h = A && A.end !== 'free', k = B && B.end !== 'free'; if (!h && !k || slim(A, B)) return false; // A crack always grows out of another crack or an edge, never out of nowhere in the middle
    if (h) { A.o = { ...o, start: k ? '' : 'free' }; lay(A); } if (k) { B.o = { ...o, start: h ? '' : 'free' }; lay(B); } return true; }
  // Cracks run at a certain speed: wherever they arrive, cells split, bonds break and the gap is drawn
  const live = []; let liveN = 0;
  function run() {
    for (let i = liveN; i < cracks.length; i++) live.push(cracks[i]); liveN = cracks.length;
    for (let q = live.length - 1; q >= 0; q--) { const c = live[q], s = Math.min(1, (time - c.t) * c.v / Math.max(.05, c.l)); if (s < 0) continue; energy = 1;
      const m = Math.ceil(s * (c.n - 1)), gm = s >= 1 ? c.g.length : Math.floor(s * c.g.length); for (; c.seg < m; c.seg++) { const i = c.seg, P = c.p; segs.push(P[i * 2], P[i * 2 + 1], c.off[i], c.tip[i], P[i * 2 + 2], P[i * 2 + 3], c.off[i + 1], c.tip[i + 1]); cutBonds(P[i * 2], P[i * 2 + 1], P[i * 2 + 2], P[i * 2 + 3]); }
      for (; c.gi < gm; c.gi++) { const g = c.g[c.gi]; if (!bar[g]) { bar[g] = 1; if (label[g]) { pd[label[g]] = 1; relab = true; } } } if (s >= 1) { live[q] = live[live.length - 1]; live.pop(); } }
  }
  const nid2old = new Uint16Array(8192), nsz = new Int32Array(8192), nnew = new Uint16Array(8192), big = new Int32Array(PMAX), pd = new Uint8Array(PMAX), mum = new Uint16Array(PMAX), box = new Int16Array(PMAX * 4);
  // Only pieces just crossed by a crack are identified again: the largest part keeps the old number, the rest separate from it
  function labels() {
    relab = false; labVer++; let x0 = GW, x1 = 0, y0 = GH, y1 = 0, n = 0, any = false; for (let p = 1; p < PMAX; p++) if (pd[p]) { any = true; big[p] = 0; const b = p * 4; if (box[b] < x0) x0 = box[b]; if (box[b + 1] > x1) x1 = box[b + 1]; if (box[b + 2] < y0) y0 = box[b + 2]; if (box[b + 3] > y1) y1 = box[b + 3]; } if (!any) return;
    for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) if (pd[label[g]]) lab2[g] = 0;
    for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) { const old = label[g]; if (!pd[old] || lab2[g] || bar[g]) continue; if (n < 8190) n++; let k = 0, sz = 0; stack[k++] = g; lab2[g] = n;
      while (k) { const q = stack[--k]; sz++; let r = q - 1; if (!lab2[r] && label[r] === old && !bar[r]) { lab2[r] = n; stack[k++] = r; } r = q + 1; if (!lab2[r] && label[r] === old && !bar[r]) { lab2[r] = n; stack[k++] = r; } r = q - GW; if (!lab2[r] && label[r] === old && !bar[r]) { lab2[r] = n; stack[k++] = r; } r = q + GW; if (!lab2[r] && label[r] === old && !bar[r]) { lab2[r] = n; stack[k++] = r; } }
      nid2old[n] = old; nsz[n] = sz; if (!big[old] || sz > nsz[big[old]]) big[old] = n; }
    for (let p = 1; p < PMAX; p++) if (pd[p]) { pc[p] = 0; mum[p] = 0; }
    for (let k = 1; k <= n; k++) { const o = nid2old[k]; if (nsz[k] < 8) { nnew[k] = 0; continue; } if (big[o] === k) { nnew[k] = o; mum[o] = o; } else { const f = freeId.pop(); if (!f) { nnew[k] = o; continue; } nnew[k] = f; mum[f] = o; psink[f] = psink[o]; pq[f * 4] = pq[o * 4]; pq[f * 4 + 1] = pq[o * 4 + 1]; pq[f * 4 + 2] = pq[o * 4 + 2]; pq[f * 4 + 3] = pq[o * 4 + 3]; pd[f] = 1; } }
    for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) if (pd[label[g]]) label[g] = lab2[g] ? nnew[lab2[g]] : 0;
    // Cells taken by a crack are given to the piece next to it
    for (let k = 0; k < 2; k++) for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) if (!label[g] && inside[g]) label[g] = label[g - 1] || label[g + 1] || label[g - GW] || label[g + GW];
    for (let p = 1; p < PMAX; p++) if (pd[p]) { big[p] = 0; nsz[p] = 0; pn[p] = 0; const b = p * 4; box[b] = GW; box[b + 1] = 0; box[b + 2] = GH; box[b + 3] = 0; }
    for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) { const p = label[g]; if (!pd[p]) continue; big[p]++; const b = p * 4; if (i < box[b]) box[b] = i; if (i > box[b + 1]) box[b + 1] = i; if (j < box[b + 2]) box[b + 2] = j; if (j > box[b + 3]) box[b + 3] = j; }
    // A few dozen sample points per piece, used to find the rigid pose that follows the clay
    for (let j = y0; j <= y1; j++) for (let i = x0, g = j * GW + x0; i <= x1; i++, g++) { const p = label[g]; if (!pd[p]) continue; const m = big[p] < 900 ? 10 : PTS, st = big[p] > m ? big[p] / m : 1, c = pn[p]; if (c >= m || nsz[p]++ < c * st + st * .5 - 1) continue; const x = GX + (i + .5) * GS, y = GY + (j + .5) * GS, q = (p * PTS + c) * 3; pts[q] = x; pts[q + 1] = y; pts[q + 2] = Math.max(-.3, topRest(x, y)); pn[p] = c + 1; }
    for (let p = 1; p < PMAX; p++) if (pd[p]) { const m = pn[p]; pa[p] = big[p] * GS * GS; pc[p] = m > 0 ? 1 : 0; if (!m) continue; thin[p] = m > 3 ? shape(p)[4] : .02; lon[p] = m > 3 ? SH[3] * SH[3] / Math.max(.004, pa[p]) : 1; len[p] = m > 3 ? SH[3] : .05; let a = 0, b = 0, c = 0; for (let i = 0; i < m; i++) { const q = (p * PTS + i) * 3; a += pts[q]; b += pts[q + 1]; c += pts[q + 2]; } a /= m; b /= m; c /= m; const o = mum[p] || p; if (labVer > 1 && !fresh) { rotv(o, a - pr[o * 3], b - pr[o * 3 + 1], c - pr[o * 3 + 2]); np[p * 3] = pp[o * 3] + rv[0]; np[p * 3 + 1] = pp[o * 3 + 1] + rv[1]; np[p * 3 + 2] = pp[o * 3 + 2] + rv[2]; } else { np[p * 3] = a; np[p * 3 + 1] = b; np[p * 3 + 2] = c; } nr[p * 3] = a; nr[p * 3 + 1] = b; nr[p * 3 + 2] = c; }
    top0 = 1; for (let p = 1; p < PMAX; p++) { if (pd[p]) { if (pc[p]) for (let k = p * 3; k < p * 3 + 3; k++) { pp[k] = np[k]; pr[k] = nr[k]; } else if (p > 1) freeId.push(p); pd[p] = 0; } if (pc[p]) top0 = p + 1; }
    copies = 1; for (let s = 0; s < NS; s++) { if (!front[s]) continue; let a = 0, b = 0, c = 0, d = 0; const L = cellPx[s]; for (let i = 0; i < L.length; i++) { const p = label[L[i]]; if (!p || p === a || p === b || p === c || p === d) continue; if (!a) a = p; else if (!b) b = p; else if (!c) c = p; else { d = p; break; } } s *= 4; cellPl[s] = a; cellPl[s + 1] = b; cellPl[s + 2] = c; cellPl[s + 3] = d; s /= 4; const m = d ? 4 : c ? 3 : b ? 2 : 1; if (m > copies) copies = m; }
  }
  const rv = [0, 0, 0], np = new Float32Array(PMAX * 3), nr = new Float32Array(PMAX * 3);
  function rotv(p, x, y, z) { const a = pq[p * 4], b = pq[p * 4 + 1], c = pq[p * 4 + 2], w = pq[p * 4 + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); rv[0] = x + w * tx + b * tz - c * ty; rv[1] = y + w * ty + c * tx - a * tz; rv[2] = z + w * tz + a * ty - b * tx; }
  // Weak lines: the wax shell first breaks into large plates, and where it breaks is decided at the start, different for every toy. The lines are curved and the plates vary in size
  let sites = [], seams = [];
  function weak() {
    sites = []; seams = []; const R = Math.random, q = Array.from({ length: 6 }, () => [R() * 6.3, R() * 6.3, .7 + R() * .9, R() * 6.3]), h = Array.from({ length: 5 }, () => [R() * 6.3, R() * 6.3, 3.4 + R() * 4, R() * 6.3]), warp = (x, y) => { let a = 0, b = 0; for (const [u, v, k, c] of q) { a += Math.sin(x * Math.cos(u) * k * 1.6 + y * Math.sin(u) * k * 1.6 + c); b += Math.sin(x * Math.cos(v) * k * 1.6 + y * Math.sin(v) * k * 1.6 + c * 1.7); } for (const [u, v, k, c] of h) { a += Math.sin(x * Math.cos(u) * k + y * Math.sin(u) * k + c) * .30; b += Math.sin(x * Math.cos(v) * k + y * Math.sin(v) * k + c * 1.7) * .30; } return [x + a * .085, y + b * .085]; };
    for (let k = 0; k < 1500 && sites.length < 60; k++) { const x = GX - .5 + R() * (GW * GS + 1), y = GY - .5 + R() * (GH * GS + 1), m = .72 + R() * .62; let ok = true; for (const t of sites) if (Math.hypot(t.x - x, t.y - y) < (m + t.m) * .5) { ok = false; break; } if (ok) sites.push({ x, y, m, e: [], p: warp(x, y) }); }
    const n = sites.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const A = sites[i], B = sites[j], L = Math.hypot(B.x - A.x, B.y - A.y); if (L > 3) continue; const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = -(B.y - A.y) / L, dy = (B.x - A.x) / L; let t0 = -3, t1 = 3;
      for (let k = 0; k < n && t0 < t1; k++) { if (k === i || k === j) continue; const C = sites[k], nx = C.x - A.x, ny = C.y - A.y, c = ((C.x * C.x + C.y * C.y) - (A.x * A.x + A.y * A.y)) / 2 - mx * nx - my * ny, d = dx * nx + dy * ny; if (Math.abs(d) < 1e-6) { if (c < 0) t0 = t1; } else if (d > 0) t1 = Math.min(t1, c / d); else t0 = Math.max(t0, c / d); }
      if (t1 - t0 < .03) continue; // Walk along it and keep the longest part inside the body
      const P = [], G = [], m = Math.ceil((t1 - t0) / (GS * .6)); let last = -1, best = null, cur = null; for (let k = 0; k <= m; k++) { const t = t0 + (t1 - t0) * k / m, w = warp(mx + dx * t, my + dy * t), g = gAt(w[0], w[1]); if (g < 0 || !inside[g]) { cur = null; last = -1; continue; } if (!cur) { cur = { P: [], G: [], a: k > 0, b: true }; } if (g !== last) { if (last >= 0) { const di = g % GW - last % GW, dj = (g / GW | 0) - (last / GW | 0); if (di && dj) cur.G.push(last + di); } cur.G.push(g); last = g; } if (k % 3 === 0 || k === m) cur.P.push(w[0], w[1]); if (k === m) cur.b = false; if (!best || cur.P.length > best.P.length) best = cur; }
      if (!best || best.P.length < 6) continue; const N = best.P.length / 2, h = (N >> 1) * 2, E = { P: best.P, G: best.G, i, j, done: false, x: best.P[h], y: best.P[h + 1], l: N * GS * 1.8 }; seams.push(E); A.e.push(E); B.e.push(E); }
  }
  const reach = (E, x, y) => { let d = 9; for (let k = 0; k < E.P.length; k += 4) { const u = E.P[k] - x, v = E.P[k + 1] - y, q = u * u + v * v; if (q < d) d = q; } return Math.sqrt(d); };
  function seam(E, x, y, r, o = {}) { if (E.done) return false; E.done = true; let { P, G } = E; const n = P.length; if (Math.hypot(P[0] - x, P[1] - y) > Math.hypot(P[n - 2] - x, P[n - 1] - y)) { const Q = []; for (let k = n - 2; k >= 0; k -= 2) Q.push(P[k], P[k + 1]); P = Q; G = G.slice().reverse(); } const R = Math.random; lay({ P: P.slice(), G, l: E.l, end: 'hit', id: ++crackId, o: { near: [x, y, r], wa: R() * .010, wb: .006 + R() * .022, delay: reach(E, x, y) * .02, ...o } }); return true; }
  // How much the finger presses this piece: only when most of the piece is under the fingertip, or most of the fingertip is on the piece. A piece that is only grazed is not gnawed into a spike
  function under_(p, f, q = 1) { const n = pn[p]; if (!n) return false; let k = 0; const r2 = f.r * f.r * .9, b = p * PTS * 3; for (let i = 0; i < n; i++) { const x = pts[b + i * 3] - f.qx, y = pts[b + i * 3 + 1] - f.qy; if (x * x + y * y < r2) k++; } k /= n; return k > .56 * q || k * pa[p] > .52 * q * f.r * f.r * 2.83; }
  // Where the finger presses in rest coordinates
  const rq = [0, 0]; function toRest(x, y) { let a = x, b = y; for (let i = 0; i < 4; i++) { const d = sample(a, b, Math.max(-.3, topRest(a, b))); a += (x - a - d[0]) * .9; b += (y - b - d[1]) * .9; } rq[0] = a; rq[1] = b; return rq; }
  // I: how intact the shell under the finger still is. Pressing where it is already crushed does not burst again
  function snap(f, I) {
    events.snap = Math.max(events.snap, I); events.sx = f.x; if (I < .3) return; const x = f.qx, y = f.qy, r = f.r, full = I > .75, R = Math.random;
    // Three to five whole plates around the fingertip come loose, in the natural plate size of this shell. Further out it stays intact
    const near = [x, y, r], S = sites.map(s => [Math.hypot(s.p[0] - x, s.p[1] - y) / (.6 + .4 * s.m) * (.85 + R() * .3), s]).sort((a, b) => a[0] - b[0]), n = full ? 3 + (R() * 2.6 | 0) : 2 + (R() * 1.6 | 0); let c = 0;
    for (const [d, s] of S) { if (c >= n || c && d > r * 3.4) break; let any = false; for (const E of s.e) if (seam(E, x, y, r)) any = true; if (any) c++; }
  }
  // Pressing deeper or pushing sideways: opens another crack from where it has already cracked
  function grow(f, far = 3.3) {
    f.gr += f.dd + f.mv * .34; if (f.gr < .13) return; f.gr = 0; let q = null, best = f.r * far; for (const E of seams) { if (E.done) continue; const A = sites[E.i], B = sites[E.j]; let t = 0; for (const e of A.e) if (e.done) { t = 1; break; } if (!t) for (const e of B.e) if (e.done) { t = 1; break; } const d = reach(E, f.qx, f.qy) * (.7 + Math.random() * .6) * (t ? 1 : 1.6); if (d < best) { best = d; q = E; } }
    if (q) seam(q, f.qx, f.qy, f.r, { v: 16, delay: 0 }); else if (tips.length) { let k = -1, b = f.r * 1.6; for (let i = 0; i < tips.length; i++) { const d = Math.hypot(tips[i].x - f.qx, tips[i].y - f.qy); if (d < b) { b = d; k = i; } } if (k < 0) return; const t = tips.splice(k, 1)[0]; crack(t.x, t.y, t.a, f.r * (.6 + Math.random() * .8), { id: t.id, c: (Math.random() - .5) * 1.6, near: [f.qx, f.qy, f.r], tail: t.tail, wa: .03, wb: .05 + Math.random() * .03, v: 16 }); }
  }
  // No large pieces remain under the finger: what counts is the size of the piece, not whether it has cracked. Dragging to an unbroken place bursts again
  function under(f, dt, I) {
    if (f.dd < 1e-4 && f.mv < 1e-3 || f.depth < .1) return; f.bt -= dt; if (f.bt > 0) return; f.bt = .02; const R = Math.random, vx = f.qx - f.ox, vy = f.qy - f.oy, lead = Math.min(3.5, .35 / Math.max(.05, Math.hypot(vx, vy))); let big = 0, m = 0; // Cracks first in the direction the finger moves
    for (let k = 0; k < 12; k++) { const a = R() * 6.283, q = f.r * Math.sqrt(R()), x = f.qx + vx * lead + Math.cos(a) * q, y = f.qy + vy * lead + Math.sin(a) * q, g = gAt(x, y), p = g < 0 ? 0 : label[g]; if (!p || psink[p] > 1) continue; if (pa[p] > 2.6) big++; if (m < 3 && pa[p] > .16 + .16 * R() && under_(p, f) && split(x, y, R() * 6.283, pa[p] > .5 ? 1.2 + R() : .45 + R() * .7, { wa: 0, wb: .008, am: .012, min: 6, v: 20 })) m++; }
    if (m) f.bt = .02 + R() * (f.mv > .02 ? .02 : .06); if (big > 3 && Math.hypot(f.qx - f.lx, f.qy - f.ly) > f.r * .45 && f.t - f.lt > .06) { f.lx = f.qx; f.ly = f.qy; f.lt = f.t; snap(f, .62); burst(f, 4); }
  }
  const dabs = []; // Places that were tapped
  function line(x0, y0, x1, y1, bow, o) { const L = Math.hypot(x1 - x0, y1 - y0), m = Math.max(3, Math.ceil(L / (GS * .6))), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, w = Math.random() * 9, P = [], G = []; let last = -1, end = 'hit'; for (let k = 0; k <= m; k++) { const t = k / m, b = (bow * 4 * t * (1 - t) + .035 * Math.sin(t * 7 + w) * t * (1 - t) * 4) * L, x = x0 + (x1 - x0) * t + nx * b, y = y0 + (y1 - y0) * t + ny * b, g = gAt(x, y); if (g < 0 || !inside[g]) { end = 'edge'; break; } if (g !== last) { if (last >= 0) { const di = g % GW - last % GW, dj = (g / GW | 0) - (last / GW | 0); if (di && dj) G.push(last + di); } G.push(g); last = g; } if (k % 3 === 0 || k === m) P.push(x, y); } if (P.length < 6) return; lay({ P, G, l: L, end, id: ++crackId, o }); }
  // A tap: the fingertip pushes three or four pieces of the hard shell into the clay. More taps on the same place break it finer each time
  function dab(f, I) { const R = Math.random, r = f.r, a = R() * 6.283; let c = 0; for (const d of dabs) if (Math.hypot(d[0] - f.qx, d[1] - f.qy) < r * 1.2) c++; dabs.push([f.qx, f.qy]); if (dabs.length > 60) dabs.shift();
    if (!c) { const n = 3 + (R() < .5), x = f.qx + (R() - .5) * r * .35, y = f.qy + (R() - .5) * r * .35, V = Array.from({ length: n }, (_, k) => { const g = a + (k + (R() - .5) * .55) * 6.283 / n, q = r * (.48 + R() * .42); return [x + Math.cos(g) * q, y + Math.sin(g) * q]; }), o = { wa: .006, wb: .012 + R() * .02, am: .012 }, skip = R() < .6 ? R() * n | 0 : -1; for (const v of V) line(x, y, v[0], v[1], (R() - .5) * .22, o); V.forEach((v, k) => { if (k !== skip) { const w = V[(k + 1) % n]; line(v[0], v[1], w[0], w[1], -.08 - R() * .12, { ...o, delay: .02 }); } }); return; }
    for (let k = 0, m = 0, n = Math.min(5, 1 + c * .7 + R() * .7 | 0); k < n * 6 && m < n; k++) { const g = R() * 6.283, q = r * .8 * Math.sqrt(R()); if (split(f.qx + Math.cos(g) * q, f.qy + Math.sin(g) * q, R() * 6.283, .4 + R() * .5, { wa: .01, wb: .04, am: .02, min: 6, v: 20 })) m++; } if (c > 1) for (let k = 0; k < Math.min(2, c - 1); k++) { f.gr = 1; grow(f, 2.2); } }
  // Right below the fingertip it cracks at once instead of only bending like rubber
  function burst(f, n) { for (let k = 0, m = 0; k < n * 5 && m < n; k++) { const a = Math.random() * 6.283, q = f.r * .7 * Math.sqrt(Math.random()); if (split(f.qx + Math.cos(a) * q, f.qy + Math.sin(a) * q, Math.random() * 6.283, .5 + Math.random() * .7, { wa: 0, wb: .008, am: .012, min: 6, v: 14 })) m++; } }
  const fb = Int32Array.from(Array.from({ length: NB }, (_, b) => b).filter(b => bm[b * 3 + 2] >= 0));
  function integrity(x, y, r) { let n = 0, k = 0; for (let q = 0; q < fb.length; q++) { const b = fb[q], dx = bm[b * 3] - x, dy = bm[b * 3 + 1] - y; if (dx * dx + dy * dy < r * r) { n++; if (!broken[b]) k++; } } return n ? k / n : 0; }
  // Under the fingertip: finer the harder it is pressed. The width of the gaps grows with depth and dragging
  function crumble(f) {
    let go = f.dd + f.mv * .55; f.cr = (f.cr || 0) + go * 26 * (f.depth > .12 ? 1 : 0);
    for (; f.cr > 1; f.cr--) for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, q = f.r * .95 * Math.sqrt(Math.random()), x = f.qx + Math.cos(a) * q, y = f.qy + Math.sin(a) * q; if (chip(x, y, { wa: 0, wb: .006, am: .012, min: 6, v: 9 }, f)) break; }
    if (lite) { f.goA = (f.goA || 0) + go; if ((f.goN = (f.goN || 0) + 1) < 3) return; f.goN = 0; go = f.goA; f.goA = 0; } // Light mode updates only every third step
    if (go > 1e-5) { wideVer++; const R = f.r * 4.2, i0 = Math.max(0, (f.qx - R - WX) / WSX | 0), i1 = Math.min(WW - 1, (f.qx + R - WX) / WSX | 0), j0 = Math.max(0, (f.qy - R - WY) / WSY | 0), j1 = Math.min(WH - 1, (f.qy + R - WY) / WSY | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = WX + (i + .5) * WSX - f.qx, y = WY + (j + .5) * WSY - f.qy, u = Math.sqrt(x * x + y * y) / f.r; if (u > 4.2) continue; const k = j * WW + i, h = whim[k]; wide[k] = Math.max(wide[k], Math.min(.022 + .098 * sst(.35, .8, at(K, x + f.qx, y + f.qy)) * (1 - sst(.2, .6, level(x + f.x, y + f.y))), wide[k] + go * h * (.017 * Math.exp(-u * u * 1.5) + .0045 * Math.exp(-u * u / 11)))); { const c = .12 - .09 * sst(.2, .6, level(x + f.x, y + f.y)); if (wide[k] > c) wide[k] += (c - wide[k]) * Math.min(1, go * 2); } crush[k] = Math.min(1, crush[k] + go * 1.3 * Math.exp(-u * u * 1.6)); } }
  }

  // ---------- Fingers
  const HOLD = .145; let fullF = -1;
  function hole(f) { const R = Math.random, n = 5 + (R() * 2.4 | 0), a0 = R() * 6.283, V = Array.from({ length: n }, (_, k) => { const a = a0 + (k + (R() - .5) * .6) * 6.283 / n, q = f.r * (.86 + R() * .46); return [f.qx + Math.cos(a) * q, f.qy + Math.sin(a) * q]; }); V.forEach((v, k) => { const w = V[(k + 1) % n]; line(v[0], v[1], w[0], w[1], (R() - .6) * .16, { wa: .004, wb: .005 + R() * .007, am: .010, v: 30, delay: R() * .03 }); }); }
  function full(f) { const I = f.I0; f.full = true; snap(f, I); if (I > .5) hole(f); if (I > .4) f.bu = 3 + (I * 3 | 0); }
  const LIFT = .27; // How high the ring of clay around the finger rises while pressing
  const LIFE = .17; // Even the quickest tap sinks in fully once
  function press(id, x, y, o = {}) { fingers.set(id, { x, y, x0: x, y0: y, firm: !!o.firm, I0: 1, tx: x, ty: y, px: x, py: y, p: 0, depth: 0, el: 0, r: o.r || .50, max: o.max || 1.08, rate: o.rate || 1, hold: .012 + Math.random() * .02, open: false, up: false, top: TABLE + at(T, x, y), t: 0, seed: Math.random() * 100, v: 0, jam: 0, dd: 0, mv: 0, I: 1, qx: x, qy: y, ox: x, oy: y, cr: 0, gr: 0, bt: 0, lx: x, ly: y, lt: 0, lift: 0, wd: 0, sq: 0 }); energy = 1; }
  function move(id, x, y) { const f = fingers.get(id); if (f && !f.up) { f.tx = x; f.ty = y; energy = 1; } }
  function release(id) { const f = fingers.get(id); if (f) f.up = true; return f; }
  function fingerStep(f, dt) {
    f.t += dt; const down = !f.up || f.t < LIFE || f.full && f.t - f.ot < .07; f.p = down ? Math.min(1, f.p + dt * f.rate * 9) : f.p - dt * 8; const k = 1 - Math.exp(-dt * 26); f.px = f.x; f.py = f.y; f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.mv = Math.hypot(f.x - f.px, f.y - f.py);
    // Height of the clay around, used as the starting point of the finger
    let s = 0, m = 0; for (let a = 0; a < 8; a++) { const v = at(T, f.x + Math.cos(a * .785) * f.r * 1.15, f.y + Math.sin(a * .785) * f.r * 1.15); if (v > .2) { s += v; m++; } } const c = at(T, f.x, f.y); f.on = m > 2 || c > .2; const ref = f.on ? TABLE + Math.max(m ? s / m : 0, Math.min(c, 1.6) * (f.depth < .1 ? 1 : 0)) : TABLE; f.top += (Math.min(ref, ZTOP) - f.top) * (1 - Math.exp(-dt * (f.t < .03 ? 80 : 7)));
    { const q = toRest(f.x, f.y); f.ox = f.qx; f.oy = f.qy; f.qx = q[0]; f.qy = q[1]; } const I = f.on ? integrity(f.qx, f.qy, f.r * .9) : 0; f.I = I; { let n = 0, m = 0; for (let k = 0; k < 16; k++) { const a = k * 2.4, q = f.r * 1.1 * Math.sqrt((k + .5) / 16), g = gAt(f.qx + Math.cos(a) * q, f.qy + Math.sin(a) * q), p = g < 0 ? 0 : label[g]; if (g < 0) continue; m++; if (p) n += 1 - Math.min(1, psink[p]); } const v = m ? n / m : 0; f.k = f.k === undefined ? 1 - v : f.k + (1 - v - f.k) * .3; }
    // Two stages: first a few cracks under the fingertip and the shell bends with the clay (open). After HOLD (0.145 seconds), or once pushed aside, it bursts (full). Letting go before that is a tap, and full stays false
    if (f.on && down && !f.open && f.t > f.hold * (I > .5 ? 1 : .3)) { f.open = true; f.ot = f.lt = f.t; f.lx = f.qx; f.ly = f.qy; f.I0 = I; if (I >= .3 && !f.firm) { dab(f, I); } else full(f); }
    if (f.bu) { burst(f, f.bu); f.bu = 0; } if (f.open && !f.full && !f.up && fullF !== frame && (f.t >= HOLD || Math.hypot(f.tx - f.x0, f.ty - f.y0) > .25)) { f.ot = f.t; fullF = frame; full(f); }
    // Sinks to about half at once (soft), then slowly deeper while held
    const room = Math.max(.12, f.top - TABLE - .17), since = f.open ? f.t - f.ot : 0, st = !f.open ? 0 : f.full ? Math.max(.26, .64 * (1 - Math.exp(-since / .028)) + .36 * (1 - Math.exp(-since * f.rate / .60))) : .28 * (1 - Math.exp(-since / .016)); f.jam -= dt; if (f.jam < -.10 - Math.random() * .22 && since > .25 && I > .1) f.jam = .025 + Math.random() * .06; // Pieces lock against each other in jerks
    const target = down ? (f.open ? Math.min(f.max, room) * st : 0) : 0, d0 = f.depth, go = !down ? 13 : f.jam > 0 ? 2 : 55; f.depth += (target - f.depth) * (1 - Math.exp(-dt * go)); f.dd = Math.max(0, f.depth - d0); f.v = f.dd / dt;
    f.el = f.depth * .08; f.sq = Math.min(.30, f.depth * .45); f.wd += ((down && f.full ? .20 : 0) - f.wd) * (1 - Math.exp(-dt * 7));
    f.lift += ((down && f.open ? LIFT * Math.min(1, f.depth / .75) : 0) - f.lift) * (1 - Math.exp(-dt * 16));
    events.squish += f.v * .30 + f.mv / dt * .5 * Math.min(1, f.depth * 2.5);
    if (f.on && f.open && !f.full && down) work += f.dd * .5 * f.r; if (f.on && f.full && down) { rub(f, dt); crumble(f); grow(f); under(f, dt, I); const w = f.dd * .9 + f.mv * .75 + dt * .10; work += w * f.r; events.grind += (1 - I) * Math.min(1, f.v * .7 + f.mv / dt * .45); }
  }
  const surf = (f, d2) => { const r = f.r; return Math.max(f.top - f.depth, TABLE + .13) + (r - Math.sqrt(Math.max(0, r * r - d2 * .97))) * 1.15; };
  const LEVEL = .07; // How fast kneaded clay levels itself
  const MOB = .85, ALF = .75;
  function flow(dt) {
    if (held && !fingers.size && stir < .03 && calm > .1) return 0; // Nobody touches it and stirring is over: kneaded clay stays in place too and stops levelling
    const at0 = fingers.size > 0, cr = Math.exp(-calm * 1.1); splat(); const Kg = Math.max(sst(.12, .42, ga), sst(.2, .7, bg)) * .96 + sst(.6, 5, work) * .04;
    for (let q = 0; q < CE.length; q++) { const c = CE[q]; if (K[c] < Kg) K[c] += (Kg - K[c]) * Math.min(1, dt * 3); C[c] = Cr[c] + (Cf[c] * Cw[c] - Cr[c]) * K[c]; if (Cm[c] < 8) { Cm[c] += (C[c] + .02 - Cm[c]) * (1 - Math.exp(-dt * (at0 ? 0 : (stir > .02 ? stir * 2.5 * K[c] : 0) + cr * .05 * sst(.45, .9, K[c])))); if (Cm[c] >= C[c]) Cm[c] = 9; else C[c] = Cm[c]; } al[c] = ALF * (1 - .6 * K[c]); if (Cm[c] < 8) al[c] = .05 + (al[c] - .05) * (stir > .02 ? Math.min(1, .3 * K[c] + stir * 2.5) : .3 * K[c]); }
    let busy = false;
    for (const f of fingers.values()) { if (f.depth < .004 || f.p <= 0) continue; busy = true; const R = f.r * 2.6, i0 = Math.max(1, Math.ceil((f.x - R - FX) * FI)), i1 = Math.min(FW - 2, (f.x + R - FX) * FI | 0), j0 = Math.max(1, Math.ceil((f.y - R - FY) * FI)), j1 = Math.min(FH - 2, (f.y + R - FY) * FI | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * FW + i; if (!open[c]) continue; const dx = FX + i * FG - f.x, dy = FY + j * FG - f.y, d2 = dx * dx + dy * dy, u = Math.sqrt(d2) / f.r; if (f.open && f.on) K[c] = Math.min(1, K[c] + (f.dd * .30 + f.mv * .42 + dt * .05) * Math.exp(-u * u * .5)); if (u < 1) { const h = surf(f, d2) - TABLE + f.el * (1 - u * u); if (h < C[c]) { C[c] = h; al[c] = .035; if (f.open) Cm[c] = h; } } } }
    // Pressure: a cell cannot be thicker than the bag can hold. The rest flows to lower places and never passes the stitching
    let ease = 1; for (const f of fingers.values()) if (f.open) ease = Math.min(ease, .6 + .4 * sst(.15, .9, f.t - f.ot)); // Freshly pressed clay bulges up first, then slowly spreads outwards
    const mob = MOB * ease, be = dt * mob / (FG * FG), SW = lite ? 6 : 10; let any = 0;
    for (let s = 0; s < SW; s++) for (let q = 0; q < CE.length; q++) { const c = CE[s & 1 ? CE.length - 1 - q : q], t = T[c]; if (t < 1e-3) { P[c] = 0; continue; } const a = open[c - 1] ? (t + T[c - 1]) * .5 : 0, b = open[c + 1] ? (t + T[c + 1]) * .5 : 0, d = open[c - FW] ? (t + T[c - FW]) * .5 : 0, e = open[c + FW] ? (t + T[c + FW]) * .5 : 0; const p = (t - C[c] + be * (a * P[c - 1] + b * P[c + 1] + d * P[c - FW] + e * P[c + FW])) / (al[c] + be * (a + b + d + e)); P[c] = p > 0 ? p : 0; if (p > any) any = p; }
    const thr = .8 - .58 * Math.min(1, stir * 2.5); // Sharp spots left by stirring round off by themselves. Dents that were only pressed stay
    // Kneaded clay under the film spreads to thinner places by itself, but only where the difference is large, so shallow grooves remain
    for (let q = 0; q < NA; q++) { const n = A[q], kn = gather(K, n); if (kn < .12) continue; const c = base[n], o = n * 6; let ux = 0, uy = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const r = c + b * FW + a; if (!open[r]) continue; const w = wt[o + 1 + a] * wt[o + 4 + b], t = T[r]; ux += w * ((open[r + 1] ? T[r + 1] : t) - (open[r - 1] ? T[r - 1] : t)); uy += w * ((open[r + FW] ? T[r + FW] : t) - (open[r - FW] ? T[r - FW] : t)); }
      ux *= .5 * FI; uy *= .5 * FI; const g = Math.hypot(ux, uy); if (g > .45) { const t = gather(T, n); if (t < .42 && inset(px[n], py[n]) > .32) { const k = .55 * (1 - t / .42) * sst(.12, .4, kn) * dt / g; px[n] += ux * k; py[n] += uy * k; any = Math.max(any, .021); } } if (kn < .3) continue; if (g > slope) slope = g; if (g > thr) { let k = LEVEL * sst(.3, .8, kn) * (1 - thr / g) * dt / Math.max(.25, gather(T, n)); if (g * k > .05) k = .05 / g; px[n] -= ux * k; py[n] -= uy * k; contain(n); if (g > .3) any = Math.max(any, .021); } }
    // Yield: the clay keeps its shape when nobody touches it and softens only near a finger
    for (let q = 0; q < NA; q++) {
      const n = A[q], c = base[n], o = n * 6; let ux = 0, uy = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const r = c + b * FW + a; if (!open[r]) continue; const w = wt[o + 1 + a] * wt[o + 4 + b], pc = P[r]; ux -= w * ((open[r + 1] ? P[r + 1] : pc) - (open[r - 1] ? P[r - 1] : pc)); uy -= w * ((open[r + FW] ? P[r + FW] : pc) - (open[r - FW] ? P[r - FW] : pc)); }
      ux *= .5 * FI; uy *= .5 * FI; const g = Math.hypot(ux, uy); if (g > 1e-4) { const y = (busy ? .06 * (1 - .85 * gather(K, n)) : .9 - .35 * gather(K, n)), k = Math.max(0, 1 - y / g) * mob * dt, l = g * k > .09 ? .09 / (g * k) : 1; px[n] += ux * k * l; py[n] += uy * k * l; }
    }
    for (const f of fingers.values()) { if (!f.open || f.mv < 1e-5) continue; const sn = Math.min(12, Math.ceil(f.mv / (f.r * .22))), mx = (f.x - f.px) / sn, my = (f.y - f.py) / sn; for (let s = 1; s <= sn; s++) for (let q = 0; q < NA; q++) { const n = A[q], dx = px[n] - f.px - mx * s, dy = py[n] - f.py - my * s, u2 = (dx * dx + dy * dy) / (f.r * f.r); if (u2 > 7) continue; const w = Math.exp(-u2 * .8) * Math.min(1, f.depth * 2.4) * .72; px[n] += mx * w; py[n] += my * w; } }
    // The clay is connected: displacement must not jump from cell to cell
    if (busy || any > .02) { for (let q = 0; q < NA; q++) { const n = A[q], o = q * 4, s = .05 * (1 - .96 * sst(.3, .8, gather(K, n))), a = nb4[o], b = nb4[o + 1], c = nb4[o + 2], d = nb4[o + 3]; px[n] += ((px[a] - rx0[a] + px[b] - rx0[b] + px[c] - rx0[c] + px[d] - rx0[d]) * .25 - px[n] + rx0[n]) * s; py[n] += ((py[a] - ry0[a] + py[b] - ry0[b] + py[c] - ry0[c] + py[d] - ry0[d]) * .25 - py[n] + ry0[n]) * s; contain(n); } }
    const k = 1 - Math.exp(-dt * 30); for (let q = 0; q < NA; q++) { const n = A[q], r = clamp(gather(T, n) / R0_[n], .08, 2.4); sr[n] += (r - sr[n]) * k; }
    return any;
  }
  // Plasticity: the clay stays where it was pushed (q is the part that stays). About a tenth returns on release and then it hardly moves. No springs, no wobble
  const KEEP = .97;
  function yields(dt) {
    const cr = Math.exp(-calm * 1.1); let mx = 0; const fast = 1 - Math.exp(-dt * 30), slow_ = 1 - Math.exp(-dt * 7);
    for (let q = 0; q < NA; q++) { const n = A[q], o = q * 4; gz[n] = (ez[nb4[o]] + ez[nb4[o + 1]] + ez[nb4[o + 2]] + ez[nb4[o + 3]]) * .25 - ez[n]; }
    for (let q = 0; q < NA; q++) {
      const n = A[q]; let tx = 0, ty = 0, tz = 0, sx = 0, sy = 0, drive = 0, push = 0;
      for (const f of fingers.values()) { if (f.p <= 0) continue; const dx = px[n] - f.x, dy = py[n] - f.y, d = Math.sqrt(dx * dx + dy * dy), u = d / f.r; if (u > 5.6) continue; const k = Math.min(1, f.p * 1.5), e = f.sq * k, g = Math.exp(-u * u * 1.8), b = Math.exp(-(((u - 1.5) / .46) ** 2)); tz += e * (b * .30 - g * .6) + f.lift * b; push += b * (f.dd + f.mv * .5) * .8; const l = (e * .45 * u * Math.exp(-u * u * .33) + e * f.wd * Math.exp(-(((u - 2.9) / 1.35) ** 2))) / (d || 1); tx += dx * l; ty += dy * l; sx += (f.x - f.px) * 2.2 * g; sy += (f.y - f.py) * 2.2 * g; drive = Math.max(drive, f.p * Math.exp(-u * u * .16)); }
      let to = qz[n]; if (drive > .01) { if (tz < 0) { to = Math.min(to, 0) < tz ? to : tz; if (qz[n] > tz * KEEP) qz[n] += (tz * KEEP - qz[n]) * fast; } else if (to >= 0) { if (tz > to) to = tz; if (qz[n] < tz * KEEP) qz[n] += (tz * KEEP - qz[n]) * fast; } else { qz[n] += (tz * KEEP - qz[n]) * Math.min(.5, push); to = qz[n]; } // Pressing next to an old dent squeezes the old one up, and that stays too
        if (tx * tx + ty * ty > (qx[n] * qx[n] + qy[n] * qy[n]) * 1.23) { qx[n] += (tx * KEEP - qx[n]) * fast; qy[n] += (ty * KEEP - qy[n]) * fast; } else { tx = qx[n]; ty = qy[n]; } } else { tx = qx[n]; ty = qy[n]; }
      const k = drive > .05 ? fast : slow_, a = (to - ez[n]) * k + gz[n] * .012; ez[n] = clamp(ez[n] + a, -.9, .5); ex[n] = clamp(ex[n] + (tx + sx - ex[n]) * k, -.38, .38); ey[n] = clamp(ey[n] + (ty + sy - ey[n]) * k, -.38, .38);
      const s = Math.abs(a) * 30; if (s > mx) mx = s; if (!drive) { const w = Math.exp(-dt * (cr * (.02 + .04 * gather(K, n)) + (stir > .02 ? stir * 2 : 0))); qz[n] *= w; qx[n] *= w; qy[n] *= w; } // Well-kneaded places are softer and slowly even out
    }
    return mx;
  }
  function compose() { let lost = 0, area = 1e-3;
    for (let q = 0; q < NA; q++) {
      const n = A[q], i = n * 3; let x = px[n] + ex[n], y = py[n] + ey[n]; const d = inset(x, y); if (d < MARGIN) { x = px[n]; y = py[n]; } const fz = held && !fingers.size ? 1 - sst(.5, .85, gather(K, n)) : 0; if (fz > 0) { x += (still[i] - x) * fz; y += (still[i + 1] - y) * fz; ex[n] = qx[n] = clamp(x - px[n], -.38, .38); ey[n] = qy[n] = clamp(y - py[n], -.38, .38); }
      const t = Math.max(th[n], tb[n]); let m = Math.min(1, t), top0 = TABLE + t * sr[n]; { const kk = sst(.35, .75, at(K, x, y)); if (kk > 0) { const ts = smooth(T, x, y); top0 += (TABLE + ts - top0) * kk; m += (Math.max(.12, Math.min(1, ts)) - m) * kk; } } if (fz > 0) { const e = clamp((still[i + 2] - top0) / m, -.9, .5); ez[n] += (e - ez[n]) * fz; qz[n] += (e - qz[n]) * fz; } let top = top0 + ez[n] * m; { const a = 1 / Math.max(.15, sr[n]); lost += ez[n] * m * a; area += a * m; } for (const f of fingers.values()) { if (f.depth < .004 || f.p < .5) continue; const dx = x - f.x, dy = y - f.y, d2 = dx * dx + dy * dy; if (d2 < f.r * f.r) { const s = surf(f, d2); if (top > s) { top = s; const e = clamp((s - top0) / m, -.9, .42); ez[n] = e; qz[n] = e * (e < 0 ? KEEP : 1); } } }
      top = clamp(top, TABLE + .07, ZTOP); if (fz > 0) top += (still[i + 2] - top) * fz; still[i] = x; still[i + 1] = y; still[i + 2] = top; disp[i] = x - rx0[n]; disp[i + 1] = y - ry0[n]; disp[i + 2] = (top - TABLE) / t - 1;
    }
    held = true; { const s = held && !fingers.size ? 0 : clamp(-lost / area, -.1, .1) * .3; if (Math.abs(s) > 1e-6) for (let q = 0; q < NA; q++) { const n = A[q]; ez[n] += s; qz[n] += s; } }
    for (const [n, nbs, f] of ring) { let x = 0, y = 0, z = 0; for (const m of nbs) { x += disp[m * 3]; y += disp[m * 3 + 1]; z += disp[m * 3 + 2]; } const k = f / nbs.length; disp[n * 3] = x * k; disp[n * 3 + 1] = y * k; disp[n * 3 + 2] = z * k; }
    // Matches the cubic B-spline on the GPU
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const c = (j * NX + i) * 3, a = i ? c - 3 : c, b = i < NX - 1 ? c + 3 : c; for (let g = 0; g < 3; g++) tmp[c + g] = (disp[a + g] + 4 * disp[c + g] + disp[b + g]) / 6; }
    const S = NX * 3; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const c = (j * NX + i) * 3, a = j ? c - S : c, b = j < NY - 1 ? c + S : c; for (let g = 0; g < 3; g++) dS[c + g] = (tmp[a + g] + 4 * tmp[c + g] + tmp[b + g]) / 6; }
  }
  function step(dt) {
    time += dt; events.breaks.length = 0; events.squish = 0; events.snap = 0; events.sx = 0; events.grind = 0;
    for (const [id, f] of fingers) { fingerStep(f, dt); if (f.p <= 0) fingers.delete(id); }
    if (fingers.size) energy = 1; run(); if (relab && frame & 1) labels(); frame++;
    if (energy > .02) { flow(dt); const b = yields(dt); compose(); if (dt > .02) { plates(dt / 2); plates(dt / 2); } else plates(dt); /* At a locked 30 frames a step is too long and pieces near the edge would jump back and forth, so split it in two */ let mv = 0; for (const f of fingers.values()) if (f.open) mv = Math.max(mv, f.mv / dt); stir += (Math.min(1, mv * .4) - stir) * (1 - Math.exp(-dt * (mv * .4 > stir ? 8 : 1.6))); calm = fingers.size ? 0 : calm + dt; if (!fingers.size) energy = Math.max(energy * Math.exp(-dt * 4), Math.min(.9, b * .4), calm < 2.6 && slope > .15 || calm < .8 ? .3 : 0, stir > .02 ? .1 : 0); if (lite && calm > 3.2) energy = 0; /* Three seconds after release only invisible creeping is left. Stop it, so the phone can rest */ slope = 0; }
    return events;
  }
  const Q4 = [0, 0, 0, 1], Q5 = [0, 0, 0, 1];
  function polar(A, q, it) { // Müller 2016, written out in scalars to avoid garbage on every frame
    let X = q[0], Y = q[1], Z = q[2], W = q[3]; const a0 = A[0], a1 = A[1], a2 = A[2], a3 = A[3], a4 = A[4], a5 = A[5], a6 = A[6], a7 = A[7], a8 = A[8];
    for (let i = 0; i < it; i++) {
      const r0 = 1 - 2 * (Y * Y + Z * Z), r1 = 2 * (X * Y - Z * W), r2 = 2 * (X * Z + Y * W), r3 = 2 * (X * Y + Z * W), r4 = 1 - 2 * (X * X + Z * Z), r5 = 2 * (Y * Z - X * W), r6 = 2 * (X * Z - Y * W), r7 = 2 * (Y * Z + X * W), r8 = 1 - 2 * (X * X + Y * Y);
      const d = 1 / (Math.abs(r0 * a0 + r1 * a1 + r2 * a2 + r3 * a3 + r4 * a4 + r5 * a5 + r6 * a6 + r7 * a7 + r8 * a8) + 1e-9);
      const x = (r3 * a6 - r6 * a3 + r4 * a7 - r7 * a4 + r5 * a8 - r8 * a5) * d, y = (r6 * a0 - r0 * a6 + r7 * a1 - r1 * a7 + r8 * a2 - r2 * a8) * d, z = (r0 * a3 - r3 * a0 + r1 * a4 - r4 * a1 + r2 * a5 - r5 * a2) * d;
      const w = Math.sqrt(x * x + y * y + z * z); if (w < 1e-4) break; const k = Math.sin(w / 2) / w, c = Math.cos(w / 2), ex = x * k, ey = y * k, ez = z * k;
      const nx = c * X + ex * W + ey * Z - ez * Y, ny = c * Y - ex * Z + ey * W + ez * X, nz = c * Z + ex * Y - ey * X + ez * W, nw = c * W - ex * X - ey * Y - ez * Z, l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); X = nx * l; Y = ny * l; Z = nz * l; W = nw * l;
    }
    Q4[0] = X; Q4[1] = Y; Q4[2] = Z; Q4[3] = W; return Q4;
  }
  // Finds one rigid pose per piece (no stretching in the plane) and leaves the height to the GPU, which follows the clay. Large pieces bent too far crack again
  const A9 = new Float32Array(9), lpx = new Float32Array(PTS * 3);
  let visN = 99; const SHOW = 34, luck = Float32Array.from({ length: PMAX }, (_, p) => { const v = Math.sin(p * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }), LUCK = .42; // Lucky pieces stay on top, so some remain in the middle as well as at the edges
  let speck = .035; const dive = (p, d) => pa[p] < speck ? 1 : lucky(p) ? 0 : d, lucky = p => luck[p] < (pr[p * 3 + 1] > 2.2 || Math.abs(pr[p * 3 + 1] - .95) < .4 && Math.abs(pr[p * 3]) < 1 ? .72 : LUCK);
  function plates(dt) {
    let vn = 0; const deep = clamp((visN - SHOW - 150 * ga) / 12, 0, 1); speck = .035 - .030 * sst(.1, .6, ga); cuts = 0; for (let p = 1; p < top0; p++) if (pc[p] && pa[p] > speck && psink[p] < 1.3) { if (lucky(p) && psink[p] > 0) psink[p] = Math.max(0, psink[p] - dt * 1.2); if (psink[p] < .9) vn++; } visN = vn;
    const press0 = fingers.size > 0, e = 1 - Math.exp(-dt * 38); let worst = 0, wp = 0, wx = 0, wy = 0;
    for (let p = 1; p < top0; p++) { if (!pc[p]) continue; const n = pn[p], b = p * PTS * 3, rx = pr[p * 3], ry = pr[p * 3 + 1], rz = pr[p * 3 + 2]; let a0 = 0, a1 = 0, a2 = 0;
      for (let i = 0; i < n; i++) { const q = b + i * 3, d = sample(pts[q], pts[q + 1], pts[q + 2]), k = i * 3; a0 += lpx[k] = pts[q] + d[0]; a1 += lpx[k + 1] = pts[q + 1] + d[1]; a2 += lpx[k + 2] = pts[q + 2] + d[2]; } a0 /= n; a1 /= n; a2 /= n; const flat = sst(.40, .65, at(K, pp[p * 3], pp[p * 3 + 1])); if (flat > 0) { const d = sample(rx, ry, rz); a0 += (rx + d[0] - a0) * flat; a1 += (ry + d[1] - a1) * flat; } const hs_ = .78 * (1 - sst(.4, .75, at(K, pp[p * 3], pp[p * 3 + 1]))); if (hs_ > 0) { const u = rx - a0, v = ry - a1, w = Math.min(hs_, .15 / Math.max(.01, Math.hypot(u, v))); a0 += u * w; a1 += v * w; }
      A9.fill(0); A9[0] = A9[4] = A9[8] = n * .004; for (let i = 0; i < n; i++) { const q = b + i * 3, k = i * 3, x = pts[q] - rx, y = pts[q + 1] - ry, z = pts[q + 2] - rz, u = lpx[k] - a0, v = lpx[k + 1] - a1, w = lpx[k + 2] - a2; A9[0] += u * x; A9[1] += u * y; A9[2] += u * z; A9[3] += v * x; A9[4] += v * y; A9[5] += v * z; A9[6] += w * x; A9[7] += w * y; A9[8] += w * z; }
      const j = p * 4; Q5[0] = pq[j]; Q5[1] = pq[j + 1]; Q5[2] = pq[j + 2]; Q5[3] = pq[j + 3] || 1; polar(A9, Q5, 3); if (flat > 0) { const t = Math.atan2(A9[3] - A9[1], A9[0] + A9[4]) / 2, c = Math.cos(t), z = Math.sin(t), g = Q4[2] * z + Q4[3] * c < 0 ? -flat : flat; Q4[0] *= 1 - flat; Q4[1] *= 1 - flat; Q4[2] += (g > 0 ? z : -z) * flat - Q4[2] * flat; Q4[3] += (g > 0 ? c : -c) * flat - Q4[3] * flat; if (Q4[2] * Q5[2] + Q4[3] * Q5[3] + Q4[0] * Q5[0] + Q4[1] * Q5[1] < 0) for (let k = 0; k < 4; k++) Q4[k] = -Q4[k]; } let l = 0; for (let k = 0; k < 4; k++) { pq[j + k] += (Q4[k] - pq[j + k]) * e; l += pq[j + k] * pq[j + k]; } l = 1 / Math.sqrt(l || 1); for (let k = 0; k < 4; k++) pq[j + k] *= l;
      pp[p * 3] += (a0 - pp[p * 3]) * e; pp[p * 3 + 1] += (a1 - pp[p * 3 + 1]) * e; pp[p * 3 + 2] += (a2 - pp[p * 3 + 2]) * e;
      if (n > 2) for (let i = 0; i < n; i += 2) { const q = b + i * 3; rotv(p, pts[q] - rx, pts[q + 1] - ry, pts[q + 2] - rz); const X = pp[p * 3] + rv[0], Y = pp[p * 3 + 1] + rv[1], d = inset(X, Y); if (d < .10) { const g = .06, gx = inset(X + g, Y) - inset(X - g, Y), gy = inset(X, Y + g) - inset(X, Y - g), l = Math.hypot(gx, gy) || 1; pp[p * 3] += gx / l * (.10 - d); pp[p * 3 + 1] += gy / l * (.10 - d); } }
      if ((press0 || stir > .1) && cuts < 3 && psink[p] < 1.2 && freeId.length > 40) grind(p, dt);
      // Thin strips eaten by cracks on both sides are wrapped into the clay
      if (press0 && pa[p] < .5 && psink[p] < 2) { const w = wide[Math.min(WH - 1, (pr[p * 3 + 1] - WY) / WSY | 0) * WW + Math.min(WW - 1, (pr[p * 3] - WX) / WSX | 0)]; if (lon[p] > 4.5 && at(K, pp[p * 3], pp[p * 3 + 1]) > .5) { psink[p] += dt * 1.8 * Math.min(1, (lon[p] - 4) * .4); if (psink[p] > 1.5) psink[p] = 2; } if (thin[p] < .034 + (.026 + w * .7) * sst(.25, .7, at(K, pp[p * 3], pp[p * 3 + 1]))) { psink[p] += dt * 2.5; if (psink[p] > 1.5) psink[p] = 2; } }
      if (pa[p] < .7 && stir > .05 && psink[p] < 2) { const k = at(K, pp[p * 3], pp[p * 3 + 1]); if (k > .6) { psink[p] += dive(p, deep) * stir * dt * .55 * sst(.6, .95, k) * (1 - pa[p]); if (psink[p] > 1.6) psink[p] = 2; } } // Pieces are buried in the clay one by one while stirring
      if (pa[p] < .16 && press0) { const x = pp[p * 3], y = pp[p * 3 + 1], k = at(K, x, y), t = at(T, x, y); if (t < .12 && time > .5 && (k > .6 || t < .03)) psink[p] += dt * 2; else if (k > .45) psink[p] += dive(p, deep) * dt * .9 * (k - .45) * whim[Math.min(WH - 1, (pr[p * 3 + 1] - WY) / WSY | 0) * WW + Math.min(WW - 1, (pr[p * 3] - WX) / WSX | 0)] * (1 - pa[p] * 5); if (psink[p] > 1.6) psink[p] = 2; }
      if (pa[p] > .10) for (let i = 0, q0 = .9 / Math.sqrt(Math.min(pa[p], 1.6)); i < n; i++) { const q = b + i * 3, k = i * 3; rotv(p, pts[q] - rx, pts[q + 1] - ry, pts[q + 2] - rz); const x = rv[0] + a0 - lpx[k], y = rv[1] + a1 - lpx[k + 1], z = rv[2] + a2 - lpx[k + 2], d = Math.sqrt(x * x + y * y + z * z * .5) * q0; if (d > worst) { worst = d; wp = p; wx = pts[q]; wy = pts[q + 1]; } }
      if (pa[p] < .26) for (const f of fingers.values()) if (f.open) { const x = a0 - f.x, y = a1 - f.y, u = (x * x + y * y) / (f.r * f.r); if (u < 1 && f.full) { psink[p] += (pa[p] < .012 ? 1 : sst(.5, .9, at(K, a0, a1))) * dive(p, Math.max(deep, .9 * (1 - stir * 4))) * ((f.dd * 1.6 + f.mv * .7) * whim[p] + dt * .5) * (1 - u) * (pa[p] < .05 && whim[p] > 1.25 ? .1 : 1); if (psink[p] > 1.7) psink[p] = 2; } }
    }
    let press = false; for (const f of fingers.values()) if (f.full && (f.dd > 2e-4 || f.mv > .002)) press = true;
    if (press && worst > .125 && time > cool) { cool = time + .04 + Math.random() * .07; let f = null, q = 1e9; for (const g of fingers.values()) { const d = Math.hypot(wx - g.qx, wy - g.qy); if (d < q) { q = d; f = g; } }
      const m = .45 + Math.random() * .25, x = wx + (pr[wp * 3] - wx) * m, y = wy + (pr[wp * 3 + 1] - wy) * m; if (q > f.r * .9) { let E = null, b = 1.1; for (const e of seams) if (!e.done) { const d = reach(e, wx, wy); if (d < b) { b = d; E = e; } } if (E) seam(E, f.qx, f.qy, f.r, { v: 18, delay: 0 }); else if (pa[wp] > .9) split(x, y, shape(wp)[2] + 1.5708 + (Math.random() - .5) * .6, 2.5, { cv: 1, wa: .02 + Math.random() * .03, wb: .05 }); } }
  }
  function tap(x, y) { if (at(T, x, y) < .15) return false; toRest(x, y); return integrity(rq[0], rq[1], .45); }

  // ---------- Top height map for the bag: x -3.2..3.1, y -4.4..4.4. R top height, FG amount of clay, B finger pressure, A how much it was kneaded
  const HX = 64, HY = 89, HG = .1, hmap = new Float32Array(HX * HY * 4), hw = new Float32Array(HX * HY), hz = new Float32Array(HX * HY), hs = new Float32Array(HX * HY), he = new Float32Array(HX * HY), hu = new Float32Array(HX * HY), hv = new Float32Array(HX * HY), flowM = new Float32Array(HX * HY * 2), stain = new Float32Array(HX * HY);
  const edgeZ = (x, y) => { const d = clamp(inset(x, y) / .26, 0, 1); return Math.sqrt(1 - (1 - d) * (1 - d)); };
  const full_ = (x, y) => { const a = clamp((x - FX) * FI, 1, FW - 2.01), b = clamp((y - FY) * FI, 1, FH - 2.01), i = Math.round(a), j = Math.round(b), u = a - i, v = b - j, c = j * FW + i; let s = 0, w = 0; for (let e = -1; e < 2; e++) { const r = c + e * FW, k = e < 0 ? .5 * (.5 - v) * (.5 - v) : e ? .5 * (.5 + v) * (.5 + v) : .75 - v * v; for (let g = -1; g < 2; g++) if (open[r + g]) { const q = k * (g < 0 ? .5 * (.5 - u) * (.5 - u) : g ? .5 * (.5 + u) * (.5 + u) : .75 - u * u); s += q * T[r + g]; w += q; } } return w > .02 ? s / w : 0; }; // Counts only cells inside the stitching
  const smooth = (F, x, y) => { const a = clamp((x - FX) * FI, 1, FW - 2.01), b = clamp((y - FY) * FI, 1, FH - 2.01), i = Math.round(a), j = Math.round(b), u = a - i, v = b - j, c = j * FW + i; let s = 0; for (let e = -1; e < 2; e++) { const r = c + e * FW; s += (e < 0 ? .5 * (.5 - v) * (.5 - v) : e ? .5 * (.5 + v) * (.5 + v) : .75 - v * v) * (.5 * (.5 - u) * (.5 - u) * F[r - 1] + (.75 - u * u) * F[r] + .5 * (.5 + u) * (.5 + u) * F[r + 1]); } return s; };
  const rim_ = new Float32Array(HX * HY); for (let c = 0; c < rim_.length; c++) rim_[c] = edgeZ(-3.2 + c % HX * HG, -4.4 + (c / HX | 0) * HG); // Depends only on the cell, so compute it at the start
  const mx_ = new Float32Array(NX * NY), my_ = new Float32Array(NX * NY), mh_ = new Float32Array(NX * NY), du_ = new Float32Array(NX * NY), dv_ = new Float32Array(NX * NY);
  const kI = new Int32Array(HX * HY), kW = new Float32Array(HX * HY * 4), fW = new Float32Array(HX * HY * 9), fI = new Int32Array(HX * HY); for (let c = 0; c < HX * HY; c++) { // Cells and weights for at(K, x, y) and full_(x, y)
    const x = -3.2 + c % HX * HG, y = -4.4 + (c / HX | 0) * HG; { let a = clamp((x - FX) * FI, 0, FW - 1.001), b = clamp((y - FY) * FI, 0, FH - 1.001); const i = a | 0, j = b | 0; a -= i; b -= j; kI[c] = j * FW + i; kW.set([(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], c * 4); }
    const a = clamp((x - FX) * FI, 1, FW - 2.01), b = clamp((y - FY) * FI, 1, FH - 2.01), i = Math.round(a), j = Math.round(b), u = a - i, v = b - j, q = (t, e) => e < 0 ? .5 * (.5 - t) ** 2 : e ? .5 * (.5 + t) ** 2 : .75 - t * t; let w = 0; fI[c] = j * FW + i; for (let e = -1; e < 2; e++) for (let g = -1; g < 2; g++) if (open[fI[c] + e * FW + g]) w += fW[c * 9 + e * 3 + g + 4] = q(v, e) * q(u, g); for (let k = 0; k < 9; k++) fW[c * 9 + k] = w > .02 ? fW[c * 9 + k] / w : 0; }
  const kneaded = c => { const k = kI[c], q = c * 4; return K[k] * kW[q] + K[k + 1] * kW[q + 1] + K[k + FW] * kW[q + 2] + K[k + FW + 1] * kW[q + 3]; }, filled = c => { const k = fI[c], q = c * 9; return T[k - FW - 1] * fW[q] + T[k - FW] * fW[q + 1] + T[k - FW + 1] * fW[q + 2] + T[k - 1] * fW[q + 3] + T[k] * fW[q + 4] + T[k + 1] * fW[q + 5] + T[k + FW - 1] * fW[q + 6] + T[k + FW] * fW[q + 7] + T[k + FW + 1] * fW[q + 8]; };
  function topMap() {
    hw.fill(0); hz.fill(0); he.fill(0); hu.fill(0); hv.fill(0); for (let q = 0; q < NA; q++) { const n = A[q], i3 = n * 3, X = rx0[n] + disp[i3], Y = ry0[n] + disp[i3 + 1]; du_[n] = fresh2 ? 0 : X - mx_[n]; dv_[n] = fresh2 ? 0 : Y - my_[n]; mx_[n] = X; my_[n] = Y; mh_[n] = tb[n] * (1 + disp[i3 + 2]); }
    for (let q = 0; q < NA; q++) {
      const n = A[q], o = q * 4, l = nb4[o], r_ = nb4[o + 1], d = nb4[o + 2], t = nb4[o + 3], x = mx_[n], y = my_[n], h = mh_[n];
      const ax = mx_[r_] - mx_[l], ay = my_[r_] - my_[l], bx = mx_[t] - mx_[d], by = my_[t] - my_[d], dh = mh_[r_] - mh_[l], dk = mh_[t] - mh_[d], D = ax * by - ay * bx; let gx = 0, gy = 0; if (Math.abs(D) > .008) { gx = (dh * by - dk * ay) / D; gy = (dk * ax - dh * bx) / D; const m = Math.hypot(gx, gy); if (m > 2.5) { gx *= 2.5 / m; gy *= 2.5 / m; } } gx *= HG; gy *= HG;
      const a = clamp((x + 3.2) / HG, 1, HX - 2.01), b = clamp((y + 4.4) / HG, 1, HY - 2.01), i = Math.round(a), j = Math.round(b), u = a - i, v = b - j; const w0 = .5 * (.5 - u) ** 2, w1 = .75 - u * u, w2 = .5 * (.5 + u) ** 2, ar = clamp(D / (4 * H * H), 1, 4), v0 = .5 * (.5 - v) ** 2, v1 = .75 - v * v, v2 = .5 * (.5 + v) ** 2;
      for (let e = -1; e < 2; e++) { const r = (j + e) * HX + i, w = (e < 0 ? v0 : e ? v2 : v1) * ar, H0 = h + gy * (e - v) - gx * u; const a0 = w * w0, a1 = w * w1, a2 = w * w2, E = ez[n], du = du_[n], dv = dv_[n]; hw[r - 1] += a0; hw[r] += a1; hw[r + 1] += a2; he[r - 1] += a0 * E; he[r] += a1 * E; he[r + 1] += a2 * E; hu[r - 1] += a0 * du; hu[r] += a1 * du; hu[r + 1] += a2 * du; hv[r - 1] += a0 * dv; hv[r] += a1 * dv; hv[r + 1] += a2 * dv; hz[r - 1] += w * w0 * (H0 - gx); hz[r] += w * w1 * H0; hz[r + 1] += w * w2 * (H0 + gx); }
    }
    if (fresh2) { epoch++; stain.fill(0); } fresh2 = false; const B9 = (F, c) => (F[c] * 4 + (F[c - 1] + F[c + 1] + F[c - HX] + F[c + HX]) * 2 + F[c - HX - 1] + F[c - HX + 1] + F[c + HX - 1] + F[c + HX + 1]) / 16;
    // Points thin out after spreading, a small blur fills the gaps
    for (let j = 1; j < HY - 1; j++) for (let i = 1; i < HX - 1; i++) { const c = j * HX + i, W = (hw[c] * 4 + (hw[c - 1] + hw[c + 1] + hw[c - HX] + hw[c + HX]) * 2 + hw[c - HX - 1] + hw[c - HX + 1] + hw[c + HX - 1] + hw[c + HX + 1]) / 16, Z = (hz[c] * 4 + (hz[c - 1] + hz[c + 1] + hz[c - HX] + hz[c + HX]) * 2 + hz[c - HX - 1] + hz[c - HX + 1] + hz[c + HX - 1] + hz[c + HX + 1]) / 16, o = c * 4, x = -3.2 + i * HG, y = -4.4 + j * HG; hmap[o] = W > .02 ? TABLE + Z / W : TABLE; hmap[o + 1] = sst(.04, .34, W); let pp = 0; for (const f of fingers.values()) { const dx = x - f.x, dy = y - f.y, d = Math.sqrt(dx * dx + dy * dy) / f.r; if (d < 1.15) pp = Math.max(pp, clamp(f.depth * 1.6, 0, 1) * f.p * (1 - sst(.55, 1.15, d))); } hmap[o + 2] = pp; const k = hmap[o + 3] = kneaded(c), iw = 1 / Math.max(W, .02); flowM[c * 2] = B9(hu, c) * iw; flowM[c * 2 + 1] = B9(hv, c) * iw;
      const kk = sst(.35, .75, k); if (kk > 0) { let t = filled(c); stain[c] = Math.max(stain[c], Math.min(.20, t) * kk); t = Math.max(t, stain[c]); let z = TABLE + t + B9(he, c) * iw * Math.min(1, t); for (const f of fingers.values()) { if (f.depth < .004 || f.p < .5) continue; const dx = x - f.x, dy = y - f.y, d2 = dx * dx + dy * dy; if (d2 < f.r * f.r) { const s = surf(f, d2); if (z > s) z = s; } } z = TABLE + (clamp(z, TABLE + Math.min(.07, t), ZTOP) - TABLE) * rim_[c]; hmap[o] += (z - hmap[o]) * kk; hmap[o + 1] += (sst(.06, .22, t) - hmap[o + 1]) * kk; } }
    // Smooth the height once more: points and cells have different spacing, which leaves faint regular ripples that the shine of the film would reveal
    for (let k = 0; k < 2; k++) { for (let c = 0; c < HX * HY; c++) { hw[c] = .05 + hmap[c * 4 + 1]; hz[c] = hw[c] * hmap[c * 4]; } for (let j = 1; j < HY - 1; j++) for (let i = 1; i < HX - 1; i++) { const c = j * HX + i; hmap[c * 4] = (hz[c] * 4 + (hz[c - 1] + hz[c + 1] + hz[c - HX] + hz[c + HX]) * 2 + hz[c - HX - 1] + hz[c - HX + 1] + hz[c + HX - 1] + hz[c + HX + 1]) / (hw[c] * 4 + (hw[c - 1] + hw[c + 1] + hw[c - HX] + hw[c + HX]) * 2 + hw[c - HX - 1] + hw[c - HX + 1] + hw[c + HX - 1] + hw[c + HX + 1]); } }
    return hmap;
  }
  // Squeeze a few times in the background first, so the browser has compiled the hot code and the first real press does not stutter
  reset(); for (let g = 0; g < 3; g++) { press(0, g - 1, g * 1.4 - 2); for (let i = 0; i < 34; i++) { if (i === 12) move(0, 0, 0); if (i === 26) release(0); step(1 / 60); segs.length = 0; } topMap(); }
  reset();
  const fill = () => { let b = 0; for (let q = 0; q < CE.length; q++) if (T[CE[q]] > .22) b++; return b / CE.length; };
  return { cracks, segs, label, pose: { p: pp, q: pq, r: pr, on: pc, sink: psink, area: pa, n: PMAX, get top() { return top0; } }, cellPl, front, wide, crush, grid: { GS, GX, GY, GW, GH, WW, WH }, sheet: { NX, NY, H, X0, Y0, TABLE, HX, HY }, get labVer() { return labVer; }, get copies() { return copies; }, get wideVer() { return wideVer; }, get time() { return time; }, set lite(v) { lite = v; }, step, reset, press, move, release, tap, topRest, height, sample, inset, toRest, fingers, disp, act, broken, nBroken, nBonds, NS, NB, topMap, flowM, get epoch() { return epoch; }, get stir() { return stir; }, fill, K, T, C, P, px, py, sr, get work() { return work; }, get progress() { return .38 * Math.min(1, .10 * Math.min(1, brokenN / frontN / .25) + .45 * Math.min(1, worked / 20) + .47 * Math.min(1, ga / .80)); }, get grind() { return { worked, ga, bg }; }, get busy() { return energy > .02 || live.length > 0; }, stats: { nodes: NA, cells: CE.length, flat: Vt / (CE.length * FG * FG) } };
}
