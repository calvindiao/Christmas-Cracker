// 邮票怎么飞：每个函数只由时间决定姿态，不存状态，方便逐帧检查。
// 画面单位是 CSS 像素，原点在画面中心，y 向下。g = { w, h, sw, sh, cx, cy }

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };

const NUM = ['x', 'y', 'z', 'spin', 'yaw', 'pitch', 'roll', 'curl', 'dir', 'cup', 'alpha', 'shadow'];
export function blend(a, b, k) {
  const o = { ...b };
  for (const n of NUM) o[n] = mix(a[n] ?? 0, b[n] ?? 0, k);
  o.wave = b.wave.map((v, i) => i === 2 ? v : mix(a.wave[i], v, k));
  o.corner = b.corner.map((v, i) => mix(a.corner[i], v, k));
  return o;
}

/** 开场：三张邮票背面朝外，像挂在风里的叶子。i 是 0、1、2 */
export function hover(g, t, i, still) {
  const k = i - 1, s = still ? 0 : 1, a = t * 1.15 + i * 2.1;
  return {
    x: g.cx + k * g.w * 0.27 + Math.sin(a * 0.8) * 5 * s,
    y: g.cy + (k ? 0.13 : -0.12) * g.sh + Math.sin(a) * 8 * s,
    z: k ? -610 : -420,
    spin: k * 0.2, yaw: Math.PI + (k * -0.34 + Math.sin(a * 0.9) * 0.2 * s),
    pitch: 0.2 + Math.cos(a * 0.7) * 0.12 * s, roll: k * 0.06 + Math.sin(a) * 0.06 * s,
    curl: -(0.62 + Math.sin(a * 1.1) * 0.13 * s), dir: 0.5 * (k || 0.6), cup: 0.05,
    wave: [2.5 * s, 5, t * 2.2 + i], corner: [0, 0, 0, 0], alpha: 1, shadow: 0.32,
  };
}

/** 停在中间：平整，四角还有一点点翘，轻轻呼吸 */
export function rest(g, t, side, still) {
  const s = still ? 0 : 1;
  return {
    x: g.cx, y: g.cy + Math.sin(t * 1.25) * 3.2 * s, z: 0,
    spin: 0, yaw: Math.sin(t * 0.8) * 0.035 * s, pitch: Math.cos(t * 0.95) * 0.03 * s, roll: side * -0.032 + Math.sin(t * 0.7) * 0.007 * s,
    curl: 0.075 + Math.sin(t * 1.1) * 0.03 * s, dir: 0.35 * side, cup: 0,
    wave: [0.7 * s, 4, t * 1.6], corner: [0.12, 0.26, 0.3, 0.16], alpha: 1, shadow: 0.62,
  };
}

/**
 * 飘落。右、左、右、左地荡，越荡越小；荡到两头时停一下、往上飘一点，经过中间时最快。
 * 先一路落到比中间低一点的地方，再被一口风托回中间，边托边展开。
 * 第一次经过中间时整个翻一圈（一闪就能看到正面），之后背面朝人慢慢晃，快到时才翻过来。
 * 最后纸从卷着弹开，过一点头再收回来。
 */
export function fall(g, t, side, T, unfold, low) {
  const u = clamp(t / T), left = 1 - u;
  const phase = Math.PI * (u - 0.1) / 0.285, c = Math.cos(phase), s2 = Math.sin(2 * phase), c2 = Math.cos(2 * phase);
  const env = (1 - Math.pow(u, 1.7)) * smooth(left / 0.12), soft = smooth(left / 0.35);
  const amp = g.w * 0.33 * env;
  // low：开场那张从半空起飞，不去挡标题；之后的从画面上方进来
  const top = low ? -g.h * 0.17 : -g.h * 0.5 - g.sh * 0.42;
  const r = rest(g, t, side, false);
  const sink = mix(top, r.y + g.h * 0.125, 1 - Math.pow(1 - clamp(u / 0.7), low ? 1.15 : 1.5));
  const y = mix(sink, r.y, smooth((u - 0.6) / 0.36));
  const flip = Math.PI * (3 - 2 * smooth((u - 0.14) / 0.235) - smooth((u - 0.64) / 0.27)) + 0.42 * Math.sin(phase * 0.9 + 0.6) * env;
  const after = t - T, bounce = after > 0 ? Math.exp(-3.6 * after) * Math.sin(8.5 * after) : 0;
  const o = t - unfold;
  const hold = 1.36 - 0.42 * c * c * soft;   // 荡到头时松一点，冲下来时卷紧
  const curl = o <= 0 ? hold : (hold - r.curl) * Math.exp(-3.9 * o) * Math.cos(7.4 * o) + r.curl;
  const k = smooth((t - T * 0.82) / (T * 0.18));   // 收进停稳的姿态
  return {
    x: r.x + side * amp * c,
    y: y - g.h * 0.04 * c2 * env * smooth(u / 0.12) + bounce * 7,
    z: -720 * Math.pow(left, 1.25) + (after > -0.35 ? 70 * Math.sin(clamp((after + 0.35) / 1.0) * Math.PI) : 0),
    spin: side * 4.3 * Math.pow(left, 1.35),
    yaw: r.yaw * k + side * flip,
    pitch: r.pitch * k + (0.22 + 0.62 * (1 - c * c)) * soft * Math.pow(left, 0.3),
    roll: r.roll * k - side * 0.78 * c * env + bounce * 0.03 * side,
    curl, dir: mix(0.62 * side, r.dir, k), cup: 0.06 * (1 - k),
    wave: [mix(5, r.wave[0], k), 5, t * 7], corner: r.corner.map(v => v * k),
    alpha: 1, shadow: mix(0.05, r.shadow, smooth((t - T * 0.86) / 0.8)),
  };
}

/** 被风吹走：先被掀起一角，再打着旋从侧上方飞出去 */
export function leave(g, t, from, side, T) {
  const u = clamp(t / T), lift = smooth(u / 0.4), go = Math.pow(clamp((u - 0.12) / 0.88), 2.1);
  const dip = Math.sin(clamp(u / 0.22) * Math.PI) * 7;
  return {
    ...from,
    x: from.x - side * go * g.w * 1.15 + side * Math.sin(clamp(u / 0.5) * Math.PI) * g.w * 0.05,
    y: from.y + dip - go * g.h * 0.5,
    z: from.z + go * 160,
    spin: from.spin - side * go * 1.5, yaw: from.yaw - side * go * 3.6,
    pitch: from.pitch + lift * 0.5, roll: from.roll - side * (lift * 0.12 + go * 0.5),
    curl: mix(from.curl, 1.25, lift), dir: mix(from.dir, -0.6 * side, lift),
    wave: [mix(from.wave[0], 5, lift), 5, from.wave[2] + t * 9], shadow: from.shadow * (1 - lift * 0.75),
    alpha: 1 - smooth((u - 0.86) / 0.14),
  };
}

/** 开场没被抽中的两张：被风卷到画面外 */
export function scatter(g, t, from, i) {
  const u = clamp(t / 1.25), go = Math.pow(u, 1.9), d = i === 0 ? -1 : i === 2 ? 1 : 0.35;
  return {
    ...from,
    x: from.x + d * go * g.w * 1.05, y: from.y + Math.sin(u * Math.PI) * 12 - go * g.h * 0.62, z: from.z + go * 260,
    spin: from.spin + d * go * 3.4, yaw: from.yaw + d * go * 1.1, pitch: from.pitch + go * 0.6, roll: from.roll + d * go * 0.7,
    curl: from.curl - go * 0.5, wave: [mix(from.wave[0], 6, u), 5, from.wave[2] + t * 9], alpha: 1 - smooth((u - 0.85) / 0.15),
  };
}
