// 雪人的配置
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// 暗部、断口、泥缝的染色：引擎原来是给姜饼配的暖棕，白泥上会发脏。这里留住明暗，把黄味减到三成多，暗得也轻一点
export const W = (r, g, b) => { if (r <= 1 && b > .2) { r = 1 - (1 - r) * .72; g = 1 - (1 - g) * .72; b = 1 - (1 - b) * .72; } const y = r * .3 + g * .5 + b * .2, k = .52; return V3([y + (r - y) * k, y + (g - y) * k, y + (b - y) * k]); };
// 白色挂件的边上不要反出一圈黑线：越斜反光越弱
const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.10,1.,smoothstep(.10,.60,fz)); material.clearcoat*=so; material.specularF90*=so; }'); }; return m; };
export const TOY = {
  clay: [[1, .855, .51], [1, .965, .885], [1, .745, .33]],            // 软泥：底色、第二色、少量第三色
  ramp: { dark: [.52, .435, .345], add: [.335, .385, .445], pow: [1.02, 1.12, 1.22], powPit: [.92, 1.0, 1.05] }, // 软泥的明暗：暗部颜色 + 亮部增量 × 光^次方
  // 掉进泥里的颜色：a 是主色（先化成 aMid 再到 a），b 是第二种；white 是白壳把泥冲淡多少，end 是揉透后还留多少第二色
  pig: { aMid: [.98, .50, .50], a: [.84, .13, .135], bMid: [.84, .93, .97], b: [.30, .64, .92], rate: [1.5, 2.6, .3], bAmt: 1.05, white: .18, end: .42, fade: .18, sharp: [.04, .36, .36, .86] },
  // k 是壳贴图的颜色（线性），返回 (算不算 a 色, 算不算白)；两样都不算的就是 b 色
  // 帽子是红，围巾是蓝，其余（身体、绒边、五官）都算白
  shed: `vec2 shed(vec3 k){ float rd=(1.-smoothstep(.16,.30,k.g/max(k.r,.02)))*smoothstep(.10,.25,k.r),bl=smoothstep(1.25,1.9,k.b/max(k.r,.02))*smoothstep(.08,.2,k.b)*(1.-rd); return vec2(rd,1.-rd-bl); }\n`,
  edge: { wall: [.12, .095, .06], cut: [.20, .165, .115], keep: .52, width: 1.4, shadow: [.48, .37, .27], press: 1.15, near: .62, pit: [.95, .84, .67], shellPit: [.98, .95, .90], bounce: [.56, .52, .45] }, // 断口、碎片边、碎片落在泥上的影子
  tear: [1.75, .7], shadowBias: .035,                                 // 壳要拉得更长才撕开；阴影往里收一点，白壳上才没有细格子
  wobble: .12,                                                        // 缝线粗细起伏（1 = 姜饼人；线短的袋子上会一段粗一段细）
  hangShadow: false,                                                  // 白星扣自己照自己会出一圈脏点，关掉
  dry: .74, glare: .42, wet: .38, blur: [.10, .125], smear: .45,                                                          // 膜贴住软泥以后的反光（1 = 姜饼人）
  crumb: [.98, .96, .92],                                            // 碎渣往这个颜色靠
  shell: { normal: .62, coat: .46, coatRough: .36, glow: [.035, .16], pitGlow: 4.5 }, // 脆壳：凹凸、蜡光、透光
  bellPan: .5, swing: .22,                                           // 铃声偏左还是偏右；挂件晃多大
  piv: [0, 2.62], eye: [0, 2.54, .27],                         // piv 挂件绕着晃的点；eye 扣眼中心和半径（膜在这里夹死）
  ring: [[.73, 3.38, .42], [0, 3.25, .42], [0, 2.66, .40], [-.12, 4.28, .95]],                       // 点这里会响铃：[x, y, 半径]
  reach: [3, 3.05],                                                   // 在这个范围里按下去算捏
  rest: `float restX(vec2 p){ vec2 dq=p-vec2(-2.05,2.0); return .32*exp(-dot(dq,dq)/0.384)+und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`, // 左上角几道宽软褶，把一大片死白的反光拆开（可以不写）
  bag: [1.02, .73],                                                       // 静止起伏的位置按袋子大小缩放（相对姜饼人的袋子）
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // 构图：要装下的高和宽；镜头中心 x（竖屏、横屏）和 y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.7, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1.1], [.5, 1.1], [0, -.9], [-1.3, -.5], [1.3, -.5], [0, 1.6], [0, .3], [0, -1.9]], // 「整只捏」会挑的下手点
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c9303a', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .17, envMapIntensity: 1.8 }),
    cream: soft(new THREE.MeshPhysicalMaterial({ color: '#f1ede3', roughness: .22, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.5 })), cream_star: soft(new THREE.MeshPhysicalMaterial({ color: '#f4f0e6', roughness: .14, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .90, iridescence: .35, iridescenceIOR: 1.35, emissive: '#8a857a', emissiveIntensity: .16, envMapIntensity: 1.7 })),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
