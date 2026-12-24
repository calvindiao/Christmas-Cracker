// 邮票怎么飞：每个函数只由时间决定姿态，不存状态，方便逐帧检查。
// 画面单位是 CSS 像素，原点在画面中心，y 向下。g = { w, h, sw, sh, cx, cy }

export const VIEW = 1500; // 眼睛离画面的距离，越小透视越强
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };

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

const bez = (a, b, c, d, k) => { const i = 1 - k; return i * i * i * a + 3 * i * i * k * b + 3 * i * k * k * c + k * k * k * d; };

/**
 * 飘落：一条弧线。先被风带到一侧，再从中间荡到另一侧，低一点点托回中间。
 * 路上整张纸顺着弧线转一圈，中途翻一次面，最后把卷着的边慢慢放平。
 * 位置、转圈、翻面都跟着同一个进度 e 走，快慢一致才像一个动作。
 * from：开场时它原来的姿态；再抽时没有，从画面上方进来。
 */
export function fall(g, t, side, T, unfold, from) {
  const u = clamp(t / T), e = from ? 1 - Math.pow(1 - Math.pow(u, 1.45), 2.2) : 1 - Math.pow(1 - u, 2.1);
  const a = from || { x: side * g.w * 0.1, y: -g.h * 0.5 - g.sh * 0.5, z: -640, spin: 0, yaw: Math.PI, pitch: 0.25, roll: side * 0.3, curl: 0.8, dir: 0.5 * side, wave: [2, 5, 0], shadow: 0 };
  const r = rest(g, t, side, false), after = t - T, k = smooth((u - 0.7) / 0.3);
  const z = mix(a.z, 0, e) - 230 * Math.sin(Math.PI * e) + (after > -0.25 ? 26 * Math.sin(clamp((after + 0.25) / 0.7) * Math.PI) : 0);
  const far = (VIEW - z) / VIEW, near = VIEW / (VIEW - a.z);   // 弧线按屏幕上看到的位置画，再换回空间里的位置
  const flip = smooth((e - 0.36) / 0.52), o = t - unfold;
  const tight = mix(a.curl, 0.98, smooth(e / 0.4));
  return {
    x: bez(a.x * near, side * g.w * 0.62, -side * g.w * 0.5, r.x, e) * far,
    y: bez(a.y * near, g.cy - g.h * 0.46, g.cy + g.h * 0.2, r.y, e) * far,
    z,
    spin: a.spin * (1 - smooth(e / 0.6)),
    yaw: mix(side > 0 ? a.yaw : a.yaw - Math.PI * 2, r.yaw, flip),
    pitch: mix(a.pitch, r.pitch, e) + 0.3 * Math.sin(Math.PI * e),
    roll: mix(a.roll - side * Math.PI * 2, r.roll, e),
    curl: o <= 0 ? tight : r.curl + (tight - r.curl) * Math.exp(-4.2 * o) * Math.cos(4.4 * o),
    dir: mix(a.dir, r.dir, e), cup: 0.05 * (1 - k),
    wave: [mix(2.2, r.wave[0], k), 5, a.wave[2] + t * 4], corner: r.corner.map(v => v * k),
    alpha: 1, shadow: mix(a.shadow * (1 - smooth(e / 0.3)), r.shadow, smooth((t - T * 0.82) / 0.5)),
  };
}

/** 被风吹走：先被掀起一角，再从侧上方飞出去 */
export function leave(g, t, from, side, T) {
  const u = clamp(t / T), lift = smooth(u / 0.45), go = Math.pow(u, 2.2);
  return {
    ...from,
    x: from.x - side * go * g.w * 1.2, y: from.y - go * g.h * 0.42, z: from.z + go * 120,
    yaw: from.yaw - side * go * 1.2, pitch: from.pitch + lift * 0.35, roll: from.roll - side * go * 1.5,
    curl: mix(from.curl, 0.85, lift), dir: mix(from.dir, -0.6 * side, lift),
    wave: [mix(from.wave[0], 3, lift), 5, from.wave[2] + t * 5], shadow: from.shadow * (1 - lift * 0.8),
    alpha: 1 - smooth((u - 0.86) / 0.14),
  };
}

export const SCATTER = 0.95;

/** 开场没被抽中的两张：被风卷到画面外 */
export function scatter(g, t, from, i) {
  const u = clamp(t / SCATTER), go = Math.pow(u, 1.9), d = i === 0 ? -1 : i === 2 ? 1 : 0.35;
  return {
    ...from,
    x: from.x + d * go * g.w * 1.1, y: from.y + Math.sin(u * Math.PI) * 10 - go * g.h * 0.5, z: from.z + go * 200,
    pitch: from.pitch + go * 0.5, roll: from.roll + d * go * 2.2,
    curl: from.curl - go * 0.3, wave: [mix(from.wave[0], 4, u), 5, from.wave[2] + t * 6], alpha: 1 - smooth((u - 0.85) / 0.15),
  };
}
