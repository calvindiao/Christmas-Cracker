// 邮票怎么飞：每个函数只由时间决定姿态，不存状态，方便逐帧检查。
// 画面单位是 CSS 像素，原点在画面中心，y 向下。g = { w, h, sw, sh, cx, cy }

export const VIEW = 1500; // 眼睛离画面的距离，越小透视越强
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
 * 飘落。右、左、右、左地荡，越荡越小；每荡一次下一个台阶：荡到两头时停一下，经过中间时最快。
 * 一路在自己的平面里打着转，背面朝人，每次荡过中间都侧一下身，漏出一点点正面；
 * 快到时才翻过来，比终点多沉一点，再被一口风托住，慢慢展开。
 * first：开场那张从原地被托起来；之后的从画面上方进来。
 */
export function fall(g, t, side, T, unfold, first) {
  const u = clamp(t / T), left = 1 - u, W = Math.PI / 0.285;
  const phase = W * (u - 0.1), c = Math.cos(phase), s = Math.sin(phase);
  const env = (1 - Math.pow(u, 1.7)) * smooth(left / 0.12), soft = smooth(left / 0.35);
  const r = rest(g, t, side, false), after = t - T, bounce = after > 0 ? Math.exp(-3.6 * after) * Math.sin(7 * after) : 0;
  const z = -1000 * Math.pow(left, 0.95) + (after > -0.4 ? 46 * Math.sin(clamp((after + 0.4) / 1.3) * Math.PI) : 0);
  const far = (VIEW - z) / VIEW;   // 下面的 x、y 按屏幕上看到的位置算，再换回空间里的位置
  const stair = p => p - 0.4 * Math.sin(2 * p), s0 = stair(-0.1 * W), s1 = stair(3 * Math.PI);
  const down = u >= 0.955 ? 1 : (stair(phase) - s0) / (s1 - s0);
  const top = first ? -g.h * 0.35 : -g.h * 0.5 - g.sh * 0.32;
  const sink = Math.sin(smooth((u - 0.62) / 0.38) * Math.PI) * g.h * 0.03;
  const flip = Math.PI * (1 - smooth((u - 0.6) / 0.27)) + 1.12 * s * smooth(u / 0.12) * smooth((0.64 - u) / 0.14);
  const o = t - unfold, hold = 1.36 - 0.42 * c * c * soft;   // 荡到头时松一点，冲下来时卷紧
  const curl = o <= 0 ? hold : (hold - r.curl) * Math.exp(-2.5 * o) * Math.cos(3.1 * o) + r.curl;
  const k = smooth((t - T * 0.8) / (T * 0.2));   // 收进停稳的姿态
  return {
    x: r.x + side * g.w * 0.215 * env * c * far,
    y: (mix(top, r.y, down) + sink) * far + bounce * 6,
    z,
    spin: side * 6.9 * Math.pow(left, 1.6),
    yaw: r.yaw * k + side * flip,
    pitch: r.pitch * k + (0.2 + 0.5 * s * s) * soft * Math.pow(left, 0.3),
    roll: r.roll * k - side * 0.7 * c * env + bounce * 0.03 * side,
    curl, dir: mix(0.62 * side, r.dir, k), cup: 0.06 * (1 - k),
    wave: [mix(5, r.wave[0], k), 5, t * 7], corner: r.corner.map(v => v * k),
    alpha: 1, shadow: mix(0.05, r.shadow, smooth((t - T * 0.88) / 0.7)),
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
