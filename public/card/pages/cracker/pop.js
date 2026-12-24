// 拉炮的声音，全部实时合成。c 是已经能出声的 AudioContext，out 是总输出
let buf = null;
function noise(c) {
  if (!buf || buf.sampleRate !== c.sampleRate) {
    buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return buf;
}
/** 一段噪声：a 起音，d 衰减（秒） */
function burst(c, out, t, { a = .0006, d, vol, type = 'bandpass', f, q = .7 }) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise(c); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, d / 3);
  s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + a + d * 2.5);
}
/** 一下低频弹跳 */
function thump(c, out, t, f0, f1, d, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .0015); g.gain.setTargetAtTime(0, t + .002, d / 3.2);
  o.connect(g).connect(out); o.start(t); o.stop(t + d * 2);
}

/** 「啪」：脆响、纸筒弹两下、纸屑窸窣，最后一点点铃铛的亮 */
export function pop(c, out, t = c.currentTime + .002) {
  burst(c, out, t, { d: .010, vol: .5, type: 'highpass', f: 1800 });          // 火药纸那一下
  burst(c, out, t, { d: .042, vol: 1.1, f: 1450, q: .7 });                     // 啪的主体
  burst(c, out, t + .011, { d: .026, vol: .6, f: 2900, q: .8 });               // 紧跟着撕开
  thump(c, out, t, 430, 120, .085, .17);                                       // 空纸筒的「嘭」
  thump(c, out, t + .092, 300, 130, .06, .085);                                 // 回弹
  for (let i = 0; i < 16; i++) {                                               // 纸屑散开
    const k = i / 16;
    burst(c, out, t + .05 + k * .42 + Math.random() * .02, { a: .002, d: .02 + Math.random() * .02, vol: .085 * (1 - k) ** 1.4 + .006, f: 3200 + Math.random() * 3200, q: 1.2 });
  }
  [[1568, .10], [2093, .17], [2637, .25]].forEach(([f, at], i) => {            // 小铃铛，很轻
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f;
    g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(.034 - i * .006, t + at + .004); g.gain.setTargetAtTime(0, t + at + .006, .16);
    o.connect(g).connect(out); o.start(t + at); o.stop(t + at + .9);
  });
}

/** 纸筒绷紧时的一粒「咯吱」，k 是绷紧程度 0 到 1 */
export function creak(c, out, k, t = c.currentTime) {
  burst(c, out, t, { a: .001, d: .010 + Math.random() * .012, vol: .12 + k * .2, f: 1500 + k * 1500 + Math.random() * 900, q: 2.2 });
}
