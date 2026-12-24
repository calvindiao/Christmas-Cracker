// All sound is synthesised live, with values measured from recordings of real squishy toys:
//   One squeeze = a burst of about 0.4 seconds, with about 65 hard, short cracks per second (3 to 6 ms, main peak 1.4k to 7k)
//   Below the cracks lies a very dense bed of crumbling. A few late cracks follow the squeeze, and knocking on the shell gives one clean knock
// Only physical events make sound: how much broke, how fast the finger presses, how much shell is left. No loops and no recordings
export function createAudio() {
  const SR = 44100, R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2832 * R());
  const poisson = m => { let k = 0, p = Math.exp(-m), s = p, u = R(); while (u > s && k < 12) { p *= m / ++k; s += p; } return k; };
  let ac, gate, bus, room, pans, bed, goo, air, on = true, voices = 0;

  // ------------------------------------------------------------ Synthesis
  function buf(sec, fn) {
    const n = sec * SR | 0, b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }), d = b.getChannelData(0); fn(d, n);
    let m = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } m = .98 / (m || 1); for (let i = 0; i < n; i++) d[i] *= m; return b;
  }
  // One resonance: starts at t0 with almost no attack and decays exponentially
  function ring(d, t0, f, dec, a, ph = 0) {
    const s = t0 * SR | 0, w = 6.28318 * f / SR, k = Math.exp(-1 / (dec * SR)), end = Math.min(d.length, s + dec * SR * 7 | 0); let e = a;
    for (let i = s; i < end; i++) { d[i] += Math.sin(w * (i - s) + ph) * e; e *= k; }
  }
  // Noise tail. The smaller lp, the duller
  function hiss(d, t0, dec, a, lp) {
    const s = t0 * SR | 0, k = Math.exp(-1 / (dec * SR)), end = Math.min(d.length, s + dec * SR * 6 | 0); let e = a, l = 0, h = 0;
    for (let i = s; i < end; i++) { l += (R() * 2 - 1 - l) * lp; h += (l - h) * .06; d[i] += (l - h) * e; e *= k; }
  }
  // One crack: the shell snaps first, followed at once by 1 to 3 smaller breaks, each exciting a few very short resonances. size 0 = crumb, 1 = large piece
  function crack(d, t0, a, size, oct = 0, len = 1) {
    const base = 4700 * 2 ** (oct - .8 * size + gauss() * .45), hits = 1 + (R() * (1.6 + size * 2.4) | 0); let t = t0, g = a;
    for (let h = 0; h < hits; h++) {
      const modes = 3 + (R() * 3 | 0);
      for (let m = 0; m < modes; m++) { const f = clamp(base * 2 ** (gauss() * .75), 800, 12500); ring(d, t, f, (.00025 + R() * .0006) * len * (1 + size * .9) * (2800 / f) ** .3, g * (.35 + R() * .65) * (R() < .5 ? -1 : 1), R() * .5); }
      hiss(d, t, (.00022 + R() * .0004) * len, g * .9, .8); t += .00025 + R() * .0012 * (1 + size); g *= .45 + R() * .5;
    }
    hiss(d, t0 + .0008, (.005 + size * .006) * len, a * .055, .45);
  }
  // Takes some two hundred milliseconds in total, so it is written in parts that yield after each one, and loading never freezes the picture
  const bank = {}, loops = [], gooBufs = [];
  function* make() {
    const B = bank, many = function* (n, fn) { const L = []; for (let i = 0; i < n; i++) { L.push(fn()); yield; } return L; };
    B.fine = yield* many(28, () => buf(.022, d => crack(d, 0, 1, R() * .25)));
    B.mid = yield* many(30, () => buf(.045, d => { crack(d, 0, 1, .3 + R() * .4); ring(d, .0002, 290 + R() * 190, .006, .05, .6); }));
    B.big = yield* many(18, () => buf(.09, d => { crack(d, 0, 1, .8 + R() * .3); if (R() < .6) crack(d, .003 + R() * .009, .55 + R() * .4, .5); if (R() < .4) crack(d, .012 + R() * .03, .3 + R() * .4, .4); hiss(d, 0, .009, .10, .12); ring(d, .0004, 255 + R() * 150, .0075, .15, .8); }));
    // Late cracks after the squeeze: heard through clay and film, slightly lower and longer than during the squeeze
    B.late = yield* many(24, () => buf(.045, d => crack(d, 0, 1, .1 + R() * .5, -.75, 1.4)));
    // The body of the sound when the shell caves in: low mids that phone speakers can still play
    B.thud = yield* many(6, () => buf(.11, d => { ring(d, 0, 225 + R() * 70, .011, .55); ring(d, 0, 300 + R() * 90, .007, .7, 1); ring(d, .001, 560 + R() * 200, .004, .12, .6); hiss(d, 0, .013, 2.2, .10); }));
    // A fingertip knocking on whole shell: one hard sound with a touch of hollowness behind it
    B.tok = yield* many(10, () => buf(.07, d => { crack(d, 0, 1, .55 + R() * .3); ring(d, .0004, 1150 + R() * 350, .0022, .5); ring(d, .0006, 280 + R() * 200, .004, .26, .4); if (R() < .35) crack(d, .006 + R() * .01, .14, .2); }));
    // Knocking where the shell is gone and only clay is left
    B.pat = yield* many(5, () => buf(.10, d => { ring(d, 0, 150 + R() * 40, .016, .8); hiss(d, 0, .010, 1.6, .07); crack(d, .002, .10, .1); crack(d, .008 + R() * .01, .07, .1); }));
    // The sticky sound of clay pulled off the film
    B.smack = yield* many(6, () => buf(.06, d => { const f = 420 + R() * 380; for (let i = 0, n = 3 + R() * 4 | 0; i < n; i++) { const t = i * (.003 + R() * .006); ring(d, t, f * (1 + i * .13), .0028, .8 - i * .1, R()); hiss(d, t, .003, .5, .15); } }));
    // Letting go: the film peels off the fingertip, first a very soft hiss, then a small pop as it parts
    B.peel = yield* many(8, () => buf(.10, d => { const T = .030 + R() * .025; for (let t = .001; t < T; t += -Math.log(1 - R()) * .0011) { const a = (.15 + .5 * t / T) * Math.exp(gauss() * .5); ring(d, t, 2600 * 2 ** (R() * 1.4), .0004 + R() * .0006, a * .5, R()); hiss(d, t, .0007 + R() * .001, a * .6, .6); } const f = 520 + R() * 260; ring(d, T, f, .0045, .9, .6); ring(d, T, f * 2.3, .0018, .35); hiss(d, T, .0035, .7, .22); }));
    // Plastic film: higher and thinner, in small clusters
    B.film = yield* many(9, () => buf(.26 + R() * .22, (d, n) => { const T = n / SR; let t = .001, c = 0; while (t < T - .02) { if (c-- <= 0) { c = 2 + R() * 9; t += R() ** 2 * .035; } t += -Math.log(1 - R()) * .0022; const e = Math.sin(3.1416 * Math.min(1, t / T)) ** .6, a = Math.exp(gauss() * .8 - .8) * e; ring(d, t, 3400 * 2 ** (R() * 1.5), .0003 + R() * .0006, a); hiss(d, t, .0004 + R() * .0009, a * .8, .85); } }));
    B.bell = yield* many(3, () => buf(1.1, d => { const f = 2350 * (1 + R() * .05); for (const [t, a] of [[0, 1], [.07 + R() * .03, .6], [.15 + R() * .06, .35]]) for (const [m, k, dc] of [[1, 1, .28], [1.52, .5, .2], [2.41, .55, .13], [3.3, .3, .07], [4.7, .2, .04]]) ring(d, t, f * m, dc * .45, a * k, R() * 6); }));
    for (const sec of [3.1, 2.3]) loops.push(yield* crumbleLoop(sec));
    for (const sec of [2.93, 3.71, 4.57]) { gooBufs.push(gooLoop(sec)); yield; }
  }
  // Bed of crumbling: thousands of tiny breaks per second, too small to tell apart, joined without a gap
  function* crumbleLoop(sec) {
    const n = sec * SR | 0, tail = new Float32Array(n + 2000); for (let t = 0, q = 0; t < sec;) { if (q++ % 200 === 199) yield; t += -Math.log(1 - R()) / 1500; if (t >= sec) break; const f = clamp(4200 * 2 ** (gauss() * .85), 800, 12000), a = Math.exp(gauss() * .85); ring(tail, t, f, (.0003 + R() * .0007) * Math.sqrt(2800 / f), a, R()); hiss(tail, t, .0004, a * .6, .75); }
    yield; return buf(sec, d => {
      for (let i = 0; i < n; i++) { let v = tail[i] + (i < 2000 ? tail[n + i] : 0); d[i] = v / (1 + Math.abs(v) * .22); } // Tames the sharpest peaks, the single cracks supply those
    });
  }
  function gooLoop(sec) {
    return buf(sec, (d, n) => {
      const x = 2400; let l = 0, m = .5, g = .5; const raw = new Float32Array(n + x);
      for (let i = 0; i < n + x; i++) { if (i % 900 === 0) m = R() < .3 ? .08 : .25 + R() ** 2 * 1.5; g += (m - g) * .004; l += ((R() * 2 - 1) - l) * .12; raw[i] = l * g; }
      for (let i = 0; i < n; i++) d[i] = i < x ? raw[i] * (i / x) + raw[n + i] * (1 - i / x) : raw[i];
    });
  }
  const job = make(); let made = false; const finish = () => { while (!made) made = job.next().done; };
  const loaded = new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = () => { const t = performance.now(); while (!made && performance.now() - t < 6) made = job.next().done; if (made) { ch.port1.close(); ok(); } else ch.port2.postMessage(0); }; ch.port2.postMessage(0); });

  // ------------------------------------------------------------ Playback
  // Build the audio graph first (silent), so the first tap only has to resume it and does not stutter
  function prime() {
    if (ac) return; finish();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } // Plays on iPhone even with the silent switch on
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    // A soft clipper instead of a compressor, which would round off the attack and lose the crispness
    const clip = ac.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024 * 3, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); } clip.curve = curve;
    gate = ac.createGain(); const pre = ac.createGain(); pre.gain.value = 1 / 3; bus = ac.createGain(); bus.gain.value = on ? 1 : 0; const hp = ac.createBiquadFilter(); air = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 95; air.type = 'highshelf'; air.frequency.value = 6800; air.gain.value = 4.3; bus.connect(hp); hp.connect(air); air.connect(pre); pre.connect(gate); gate.connect(clip); clip.connect(ac.destination);
    // Early reflections from a nearby table, very short and quiet
    const cv = ac.createConvolver(), n = ac.sampleRate * .09 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); cv.normalize = false;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 60; i < n; i++) { l += ((R() * 2 - 1) - l) * .5; d[i] = l * Math.exp(-i / n * 6) * .05; } for (let k = 0; k < 5; k++) d[(.002 + R() * .016) * ac.sampleRate | 0] += (R() < .5 ? -1 : 1) * .22 * (1 - k * .15); }
    cv.buffer = ir; room = ac.createGain(); room.gain.value = .55; room.connect(cv); cv.connect(bus);
    pans = [-.55, -.28, 0, .28, .55].map(p => { const g = ac.createGain(); let o = g; if (ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = p; g.connect(o); } o.connect(bus); o.connect(room); return g; });
    const loop = (b, dest, rate = 1) => { const s = ac.createBufferSource(), g = ac.createGain(); g.rate = s.playbackRate; s.buffer = b; s.loop = true; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g); g.connect(dest); s.start(0, R() * b.duration); return g; };
    bed = [loop(loops[0], pans[1]), loop(loops[1], pans[3], 1.07)];
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = .8; bp.connect(pans[2]); goo = { L: gooBufs.map(b => loop(b, bp)), bp };
  }
  function start() { prime(); if (ac.state !== 'running' && ac.state !== 'closed') { const p = ac.resume(); p && p.catch && p.catch(() => { }); } }
  const ready = () => ac && on && ac.state === 'running';
  function whenRunning(fn) { if (!ac || !on) return; if (ready()) return fn(); const p = ac.resume(); p && p.then && p.then(() => { if (ready()) fn(); }, () => { }); }
  function play(kind, vol, x = 0, rate = 1, delay = 0, top = 0) { // top: the most important sound of each hit, played even when all voices are busy
    if (!ready() || vol < .004 || voices > (top ? 80 : 52)) return; const b = bank[kind], s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b[R() * b.length | 0]; s.playbackRate.value = rate * (.9 + R() * .2); g.gain.value = R() < .5 ? vol : -vol; s.connect(g); g.connect(pans[clamp(Math.round(2 + x * .9), 0, 4)]); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(Math.max(ac.currentTime, clk) + delay);
  }

  // ------------------------------------------------------------ Following the physics
  // worn: how long each spot has been kneaded. Fresh shell gives large cracks, long kneading turns it to fine sand, and finally only clay is heard
  const GX = 16, GY = 24, worn = new Float32Array(GX * GY), cell = (x, y) => clamp((x + 3) / 6 * GX | 0, 0, GX - 1) + GX * clamp((y + 4.5) / 9 * GY | 0, 0, GY - 1);
  let clk = 0, lastT = 0, seen = new WeakMap(), env = 0, sand = 0, grip = 1, gripT = 0, tension = 0, near = 0, filmT = 0, fx0 = 0, tapT = 0, gooG = 0, mushT = 0, gooT = 0, gooTo = 1, gooM = 1, gooT0 = 0, gooT1 = 1, pushV = 0, upT = 9, rapT = 9;
  // integrity: how much shell is left under the finger, 0 = all broken. Hard outside, soft inside, so a dull soft sound always follows the knock
  function tap(integrity, x) { if (integrity > .25) { play('tok', (.85 + .35 * integrity) * .76, x, .96 + .08 * integrity); play('pat', .22 * .76, x, 1, .004); if (integrity < .9) play('fine', .25 * .76, x, 1, .008); } else { play('pat', .7, x); play('smack', .14, x, .8, .012); play('fine', .10, x, 1, .006); } play('film', .035, x, 1.1, .01); }
  // Letting go: the moment finger and film part, very soft. The clay does not spring back, so nothing else follows. Stickier where it is well kneaded
  function letGo(x, d, w) { play('peel', .2 * d *  (1 - .1 * w), x, 1.05 - .25 * w, .004); play('film', .03 + .04 * d, x, .92, .012); if (w > .3) play('smack', .10 * w * d, x, .8, .02); }
  function frame(ev, dt, fingers) {
    // A clock for sound: normally equal to now. When one frame runs two physics steps, the second is moved back by one step so their sounds stay apart
    if (ac) { const t = ac.currentTime; clk = t - lastT > .004 ? t : Math.min(clk + dt, t + .05); lastT = t; }
    let w = 0, mush = 0, fresh = 0, fx = 0, m = 0, creak = 0, mv = 0, give = 0, full = 0, sink = 0, knock = 0, down = 0, press = 0, turn = 0, firm = 0, young = 0, body = 0; const n = ev.breaks.length, rub = Math.min(1, (ev.grind || 0) * .55);
    if (fingers) for (const f of fingers.values()) {
      let q = seen.get(f); if (!q) { seen.set(f, q = { d: 0, up: false, open: false, full: 0, I: 1, w: 0, vx: 0, vy: 0, x: f.x, y: f.y }); play('film', .10, f.x); play('fine', .10 * (1 - .9 * (f.k || 0)), f.x, 1.1); } // The finger has just touched the film
      // Whether there is still shell under the finger: f.k is the share that is only clay. Counting broken bonds is not enough, because bonds inside crumbs are always intact
      const z = clamp(((f.k || 0) - .30) / .5, 0, 1), I0 = f.I * Math.min(1, (1 - (f.k || 0)) * 1.7);
      if (f.firm) firm = 1; if (!f.up && q.full < .45) young = 1; if (!f.up && q.full > .05) body = Math.max(body, clamp((q.full - .05) / .08, 0, 1) * clamp((.46 - q.full) / .12, 0, 1) * (1 - q.w));
      if (f.open && !q.open) { q.open = true; q.I = I0; if (!f.full) { knock = 1; const I = I0, x = f.x, t = performance.now(); whenRunning(() => { if (performance.now() - t < 300) tap(I, x); }); } } // The fingertip has landed: one knock first. A light tap ends here
      if (f.full && f.on && !q.full) { if (I0 < .15) tap(I0, f.x); else give = 1; } // The shell really gave way. Where it is long gone there is only a dull sound
      if (f.full && (q.full || f.on)) q.full += dt; if (f.up) { if (!q.up) { q.up = true; if (q.open && f.on) letGo(f.x, q.full ? .45 + .55 * clamp(f.depth, 0, 1) : .16, q.w); } } q.d = f.depth;
      mv = Math.max(mv, (f.mv || 0) / dt); { const a = (f.x - q.x) / dt, b = (f.y - q.y) / dt; if (!f.up) turn = Math.max(turn, Math.hypot(a - q.vx, b - q.vy)); q.vx += (a - q.vx) * .3; q.vy += (b - q.vy) * .3; q.x = f.x; q.y = f.y; } if (!f.on) { fx0 = f.x; continue; } if (f.full) { full = 1; if (!f.up) sink = Math.max(sink, (.65 + .35 * q.I) * Math.min(1, f.v / .3) * Math.exp(-Math.max(0, q.full - .42) / .10)); } if (f.open && rub) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) worn[cell(f.x + i * .375, f.y + j * .375)] += dt * rub * (i || j ? .55 : 1); q.w = Math.max(1 - Math.exp(-worn[cell(f.x, f.y)] / .8), z); w += q.w; mush += z; fresh = Math.max(fresh, I0); fx += f.x; m++; if (!f.up) { down = 1; press = Math.max(press, f.v || 0); }
      if (!f.full && !f.up && I0 > .3) creak = Math.max(creak, clamp(f.t / .145, 0, 1));
    }
    if (m) { w /= m; mush /= m; fx /= m; sand = w; mushT = mush; } else { mush = mushT *= Math.exp(-dt / .8); fx = n ? ev.breaks[0].x : fx0; }
    rapT += dt; const pul = rapT < .045 ? .06 : rapT < .32 ? Math.max(.16, Math.exp(-Math.max(0, rapT - .085) / .055)) : Math.min(1, .16 + (rapT - .32) * 4);
    // Friction comes in jerks: pieces lock against each other, then suddenly slip
    gripT -= dt; if (gripT < 0) { const g = Math.min(1, mv / 2.5); gripT = .024 + R() * (.08 + .06 * g); grip = clamp(Math.exp(gauss() * 1.05 - .22), .04, 3); }
    // A light tap only cracks a few places, so keep it quiet. Once the shell gives way, something keeps breaking as long as the finger sinks, so it must not fade early
    if (m) tapT = full ? 0 : .5; else tapT -= dt; const act = down ? clamp(press / .3 + mv / 1.2, .12, 1) : .35, soft = tapT > 0, snap = ev.snap * (1 - mush) > .3 ? ev.snap * (1 - mush) : 0, drive = Math.max(Math.min(1, Math.log(1 + n) / 3.7) * (soft ? .2 : act), rub * (.86 - .42 * w) * (1 - .8 * mush), snap, sink * (1 - .35 * w) * (1 - .8 * mush)), was = env;
    env = drive > env ? env + (drive - env) * .8 : env + (drive - env) * (1 - Math.exp(-dt / (down ? .155 : .13))); tension = clamp(tension + env * dt * (soft ? 1 : 5) * (1 - mush), 0, 1) * Math.exp(-dt / .55); near += ((m ? 1 : 0) - near) * (1 - Math.exp(-dt * (m ? 20 : 3)));
    const crowd = m > 1 || firm ? clamp((m - 1) / 3, firm ? .6 : 0, 1) : 0, hush = soft ? .16 : down ? .3 + .7 * act : 1; // Keep the short moment before the crack quieter, so the first sound stands out
    let hit = 0; pushV += (press - pushV) * (1 - Math.exp(-dt / .07)); upT = down ? 0 : upT + dt; const live = young || pushV > .42 || mv > .3, held = down ? live : n > 0, still = down && !live, go = (kind, v, x, rate, delay, top) => { v = held ? Math.min(1.7, v)   : still ? Math.min(n > 8 ? .28 : .20, v * .5) : Math.min(Math.max(.42, .88 * Math.exp(-upT / .30)), v * 1); hit = Math.max(hit, v); play(kind, v, x, rate, delay, top); }; if (knock) hit = .6;
    const where = () => n ? ev.breaks[R() * n | 0].x : fx + (R() - .5) * .6;
    if (snap) { go('big', .9 + .8 * snap, ev.sx, .95, 0, 1); go('big', .9 * snap, ev.sx, 1.1, .003 + R() * .005); go('thud', .5 * (1 - .4 * crowd) * snap, ev.sx, 1, 0); grip = 1.5; gripT = .05; }
    else if (give || (down && !soft && was < .12 && n > 1)) { go('big', (1.25 + R() * .4) * (1 - .6 * w) * (1 - .8 * mush) * (give ? 1 : act * (.35 + .65 * Math.min(1, n / 30))), where(), 1, 0, 1); if (give) go('mid', .9 * (1 - .5 * w), where(), 1, .003 + R() * .006); } // The first sound of each burst must be immediate and hard. Only well-kneaded places start softly
    // Single cracks: very different in strength, which makes it sound like real breaking
    const k = env > .03 ? poisson((1 + 92 * env * pul) * (1 - .3 * w) * (1 - .85 * mush) * (1 - .28 * crowd) * grip * dt) : 0;
    for (let i = 0; i < k; i++) { const r = R(), v = Math.exp(gauss() * (.80 + .25 * crowd  ) + .10 - .22 * crowd) * (.40 + .75 * env) * hush * (1 + .55 * body) * pul ** .8 * (1 - .38 * w) * (1 - .4 * mush), big = .30 * fresh * (n ? 1 : .4), fine = .18 + .6 * w; go(r < big ? 'big' : r > 1 - fine ? 'fine' : 'mid', v, where(), 1 + .18 * w, R() * dt); }
    // Once only small pieces and crumbs are left, every break is one thin, light crackle inside the clay: many breaks sound dense, no breaks are silent
    if (n && mush > .15 && down && mv > .3) for (let i = Math.min(4, poisson(.9 * Math.log(1 + n) * Math.min(1, mush * 1.6))); i > 0; i--) go(R() < .22 * (1 - mush) ? 'mid' : 'fine', Math.exp(gauss() * .55) * .34 * (1 - .45 * mush), where(), 1.05 + .15 * mush, R() * .045);
    if (n > 12 && R() < .35) play('thud', (.10 + .16 * fresh) * (1 - .55 * crowd), where(), 1.1, R() * dt);
    // The shell is still under tension after a squeeze, so a few late cracks follow
    if (env < .22 && tension > .04 && R() < (still ? 3 : down ? 9 : 12) * tension * dt) go('late', Math.exp(gauss() * .8 - .12) * (.45 + .75 * tension) * hush * (1 - .3 * w), where(), 1, R() * dt);
    // Not cracked yet: the shell holds and creaks faster and faster, a sign that it is about to go
    if (creak && R() < (30 + 110 * creak * creak) * dt) play('fine', .05 + .20 * creak * R(), fx, 1.15, R() * dt);
    // Clay being pushed aside: clearer the more the shell is broken
    const s = 1 - Math.exp(-ev.squish * .30); if (s > .12 && R() < (1 + 9 * w * (1 - .4 * mush)) * s * dt) play('smack', (.04 + .30 * w * (1 - .45 * mush)) * s, fx, .8 + R() * .5, R() * dt);
    gooT -= dt; if (gooT < 0) { gooT = .06 + R() * .26; gooTo = Math.exp(gauss() * .62 - .15); if (R() < .3) { gooT0 = R() * 3 | 0; gooT1 = (gooT0 + 1 + (R() * 2 | 0)) % 3; } if (ac && goo) { for (const o of goo.L) o.rate.setTargetAtTime(Math.exp(gauss() * .16), ac.currentTime, .25); for (const o of bed) o.rate.setTargetAtTime(Math.exp(gauss() * .09), ac.currentTime, .3); } } gooM += (Math.min(2.2, gooTo) - gooM) * (1 - Math.exp(-dt / .045));
    // The film rustles as the finger slides over the bag
    filmT -= dt; if (mv > .8 && filmT < 0) { filmT = .16 + R() * .22; play('film', Math.min(.16, .03 + mv * .018), fx, .95); }
    if (ready()) {
      const t = ac.currentTime, set = (p, v, tc) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); p.setTargetAtTime(0, t + .2, .06); }; // The background noise fades by itself when the picture hangs
      const b = .80 * (1 - .15 * crowd) * (1 - .8 * mush) * env * pul * (1 + .12 * body) * (1 - .48 * env) * (.22 + .72 * Math.min(2.2, grip)) * (1 - .38 * w) + .006 * near; set(bed[0].gain, b, .006); set(bed[1].gain, b, .006);
      const g = s * (.22 + .55 * w * w) * 1.0 * (1 - .6 * crowd) * gooM * (1 + Math.min(1, turn * .09)); // The clay sound follows the hand: louder when fast, louder still in turns, varying in between
      goo.L.forEach((o, i) => set(o.gain, g * (i === gooT0 ? 1 : i === gooT1 ? .7 : .12), g < gooG ? .10 : .03)); gooG = g; air.gain.setTargetAtTime(4.3 - 9.3 * w * w, t, .08); // Crumbs wrapped in clay sound dull
       goo.bp.frequency.setTargetAtTime(360 + 560 * s, t, .06);
    }
    return snap ? 1 : Math.min(.95, hit * .8); // The loudest sound of this frame. Vibration follows it
  }
  return {
    start, play, frame,
    prime, whenRunning,
    tap, loaded,
    duck() { rapT = 0; if (ac) { const t = ac.currentTime, g = gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.08, t, .007); g.setTargetAtTime(1, t + .045, .003); } }, // Squeezed again before the last one ended: each squeeze sounds once and stops at once, so they stay distinct
    reset() { worn.fill(0); env = tension = sand = tapT = mushT = 0; rapT = 9; },
    pause(h) { if (!ac) return; if (h) { for (const p of [...bed, ...goo.L].map(g => g.gain)) p.cancelScheduledValues(0), p.value = 0; ac.suspend(); } else ac.resume(); },
    get on() { return on; }, set on(v) { on = v; if (ac) bus.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .02); },
    get ctx() { return ac; }, get running() { return !!ac && ac.state === 'running'; }, get voices() { return voices; }, get sand() { return sand; },
  };
}
