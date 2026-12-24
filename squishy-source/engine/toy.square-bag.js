// 四瓣方袋（shared/bag）的模板：位置、构图、挂件材质已经填好；颜色还是姜饼人的，按自己的那一款改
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
  piv: [0, 3.20], eye: [0, 2.54, .27],                         // piv 挂件绕着晃的点；eye 扣眼中心和半径（膜在这里夹死）
  ring: [[.73, 3.38, .42], [-.12, 4.28, .95]],                       // 点这里会响铃：[x, y, 半径]
  reach: [3, 3.05],                                                   // 在这个范围里按下去算捏
  rest: `float restX(vec2 p){ return und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`, // 左上角几道宽软褶，把一大片死白的反光拆开（可以不写）
  bag: [1.02, .73],                                                       // 静止起伏的位置按袋子大小缩放（相对姜饼人的袋子）
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // 构图：要装下的高和宽；镜头中心 x（竖屏、横屏）和 y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.7, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1.1], [.5, 1.1], [0, -.9], [-1.3, -.5], [1.3, -.5], [0, 1.6], [0, .3], [0, -1.9]], // 「整只捏」会挑的下手点
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    cream: new THREE.MeshPhysicalMaterial({ color: '#efe9da', roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.0 }), cream_star: new THREE.MeshPhysicalMaterial({ color: '#f3eee0', roughness: .2, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .93, emissive: '#8d8674', emissiveIntensity: .22, envMapIntensity: 1.1 }),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
