// 圣诞袜
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// 暗部、断口、泥缝的染色。这里原样返回（偏暖棕）；冷色或白色的泥要在这里减掉黄味
export const W = (r, g, b) => { const m = Math.max(r, g, b); return V3([r, g + (m - g) * .34, b + (m - b) * .28]); };
// 白色、奶油色塑料件在掠射角会反出一圈黑边，这里压掉（来自雪人）
const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.10,1.,smoothstep(.10,.60,fz)); material.clearcoat*=so; material.specularF90*=so; }'); }; return m; };
export const TOY = {
  clay: [[1, .94, .79], [1, .79, .38], [.99, .70, .42]],            // 软泥：底色、第二色、少量第三色
  ramp: { dark: [.520, .395, .265], add: [.225, .270, .335], pow: [1, 1.20, 1.45], powPit: [.85, 1, 1.15] }, // 软泥的明暗：暗部颜色 + 亮部增量 × 光^次方
  // 掉进泥里的颜色：a 是主色（先化成 aMid 再到 a），b 是第二种；white 是白壳把泥冲淡多少，end 是揉透后还留多少第二色
  pig: { aMid: [1, .44, .42], a: [.84, .085, .075], b: [.11, .43, .20], bAmt: 1.12, white: 1, end: .36 },
  // k 是壳贴图的颜色（线性），返回 (算不算 a 色, 算不算白)；两样都不算的就是 b 色
  shed: `vec2 shed(vec3 k){ float r=max(k.r,.02),gn=smoothstep(1.1,1.9,k.g/r),rd=(1.-smoothstep(.16,.30,k.g/r))*smoothstep(.10,.22,k.r); return vec2(rd*.62,rd*.38+(1.-rd)*(1.-gn)); }\n`, // 红壳算 a；绿树算 b；袜口、脚尖、雪花、黄星、棕树干都当白的，只把泥冲淡，不会混成泥棕色
  crumb: [.95, .84, .70],                                            // 碎渣往这个颜色靠
  shell: { normal: .62, coat: .34, coatRough: .42, glow: [.035, .16] }, // 脆壳：凹凸、蜡光、透光
  piv: [0, 2.62], eye: [0, 2.54, .27],                         // piv 挂件绕着晃的点；eye 扣眼中心和半径（膜在这里夹死）
  ring: [[.73, 3.38, .42], [0, 3.25, .42], [0, 2.52, .30], [-.12, 4.28, .95]],                       // 点这里会响铃：[x, y, 半径]
  reach: [3, 3.05],                                                   // 在这个范围里按下去算捏
  bag: [1.02, .73],                                                       // 静止起伏的位置按袋子大小缩放（相对姜饼人的袋子）
  // 静止时额外的几道宽软褶（袋子坐标，GLSL）：每个角一道，朝身体走，把左上那片大反光拆开
  wobble: .12, hangShadow: false, bellPan: .5, swing: .18,             // 缝线粗细起伏；星扣不照自己；铃声在右边；挂件晃多大
  rest: `float restX(vec2 p){ vec2 dq=p-vec2(-2.05,2.0); vec2 dr=p-vec2(-1.60,.62); return .34*exp(-dot(dq,dq)/0.384)+.24*exp(-dot(dr,dr)/.30)+und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`,
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // 构图：要装下的高和宽；镜头中心 x（竖屏、横屏）和 y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.55, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1], [.6, 1], [0, -.9], [-1.4, -1.3], [1.3, -.6], [.1, 1.3], [.1, .3], [0, -1.75]], // 「整只捏」会挑的下手点
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    cream: soft(new THREE.MeshPhysicalMaterial({ color: '#e9e5da', roughness: .30, clearcoat: 1, clearcoatRoughness: .10, envMapIntensity: 1.7 })), cream_star: soft(new THREE.MeshPhysicalMaterial({ color: '#e6e3d8', roughness: .16, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .93, emissive: '#8f8c82', emissiveIntensity: .30, envMapIntensity: 2.0 })),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
