// Sounds of the cracker, all synthesised live. c is an AudioContext that may already play, out is the master output
let buf = null;
function noise(c) {
  if (!buf || buf.sampleRate !== c.sampleRate) {
    buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return buf;
}
/** A burst of noise: a is attack, d is decay (seconds) */
function burst(c, out, t, { a = .0006, d, vol, type = 'bandpass', f, q = .7 }) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise(c); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, d / 3);
  s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + a + d * 2.5);
}
/** One low bounce */
function thump(c, out, t, f0, f1, d, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .0015); g.gain.setTargetAtTime(0, t + .002, d / 3.2);
  o.connect(g).connect(out); o.start(t); o.stop(t + d * 2);
}

/** The snap: a sharp crack, two bounces of the paper tube, rustling scraps, and a faint shimmer of bells at the end */
export function pop(c, out, t = c.currentTime + .002) {
  burst(c, out, t, { d: .010, vol: .5, type: 'highpass', f: 1800 });          // The snap paper itself
  burst(c, out, t, { d: .042, vol: 1.1, f: 1450, q: .7 });                     // Body of the snap
  burst(c, out, t + .011, { d: .026, vol: .6, f: 2900, q: .8 });               // The tear right behind it
  thump(c, out, t, 430, 120, .085, .17);                                       // The thump of the empty tube
  thump(c, out, t + .092, 300, 130, .06, .085);                                 // Bounce
  for (let i = 0; i < 16; i++) {                                               // Scraps scattering
    const k = i / 16;
    burst(c, out, t + .05 + k * .42 + Math.random() * .02, { a: .002, d: .02 + Math.random() * .02, vol: .085 * (1 - k) ** 1.4 + .006, f: 3200 + Math.random() * 3200, q: 1.2 });
  }
  [[1568, .10], [2093, .17], [2637, .25]].forEach(([f, at], i) => {            // Small bell, very soft
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f;
    g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(.034 - i * .006, t + at + .004); g.gain.setTargetAtTime(0, t + at + .006, .16);
    o.connect(g).connect(out); o.start(t + at); o.stop(t + at + .9);
  });
}

/** One creak while the tube tightens. k is the tension from 0 to 1 */
export function creak(c, out, k, t = c.currentTime) {
  burst(c, out, t, { a: .001, d: .010 + Math.random() * .012, vol: .12 + k * .2, f: 1500 + k * 1500 + Math.random() * 900, q: 2.2 });
}
