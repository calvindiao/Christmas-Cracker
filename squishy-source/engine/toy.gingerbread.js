// 姜饼人的配置：和 2026-12-23 07:15Z 的线上版一模一样。做新的一款就复制这个文件，改成 toy.js
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// 暗部、断口、泥缝的染色。这里原样返回（偏暖棕）；冷色或白色的泥要在这里减掉黄味
export const W = (r, g, b) => V3([r, g, b]);
export const TOY = {
  clay: [[1, .93, .75], [1, .73, .28], [.98, .62, .33]],            // 软泥：底色、第二色、少量第三色
  ramp: { dark: [.400, .275, .170], add: [.345, .390, .430], pow: [1, 1.20, 1.45], powPit: [.85, 1, 1.15] }, // 软泥的明暗：暗部颜色 + 亮部增量 × 光^次方
  // 掉进泥里的颜色：a 是主色（先化成 aMid 再到 a），b 是第二种；white 是白壳把泥冲淡多少，end 是揉透后还留多少第二色
  pig: { aMid: [1, .44, .42], a: [.84, .085, .075], b: [.80, .39, .13], bAmt: .75, white: 1, end: .36 },
  // k 是壳贴图的颜色（线性），返回 (算不算 a 色, 算不算白)；两样都不算的就是 b 色
  shed: `vec2 shed(vec3 k){ float g=k.g/max(k.r,.02),wh=smoothstep(.42,.70,k.b/max(k.r,.02))*smoothstep(.10,.30,k.r),rd=(1.-smoothstep(.14,.27,g))*smoothstep(.06,.18,k.r)*(1.-wh); return vec2(rd,wh); }\n`,
  crumb: [.93, .74, .45],                                            // 碎渣往这个颜色靠
  shell: { normal: .62, coat: .46, coatRough: .36, glow: [.035, .16] }, // 脆壳：凹凸、蜡光、透光
  piv: [-2.0, 3.23], eye: [-2.0, 3.23, .27],                         // piv 挂件绕着晃的点；eye 扣眼中心和半径（膜在这里夹死）
  ring: [[-1.57, 4.41, .5], [-3.04, 4.73, 1]],                       // 点这里会响铃：[x, y, 半径]
  reach: [2.9, 4],                                                   // 在这个范围里按下去算捏
  bag: [1, 1],                                                       // 静止起伏的位置按袋子大小缩放（相对姜饼人的袋子）
  view: { h: 10, w: 7.5, x: [-.45, -.15], y: .72 },                  // 构图：要装下的高和宽；镜头中心 x（竖屏、横屏）和 y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.8, -.2], [.8, -.2], [-.85, -1.9], [.85, -1.9], [-.45, 1.6], [.45, 1.5], [0, -.9], [-1.6, -.1], [1.6, -.1], [0, 2.4], [0, .35], [-.9, -2.6], [.9, -2.6], [0, 1.0]], // 「整只捏」会挑的下手点
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
