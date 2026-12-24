// Settings of the snowman
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// Tint of dark areas, broken edges and folds. The engine was tuned to the warm brown of the gingerbread man, which looks dirty on white clay. This keeps light and dark, takes most of the yellow out and darkens a little less
export const W = (r, g, b) => { if (r <= 1 && b > .2) { r = 1 - (1 - r) * .72; g = 1 - (1 - g) * .72; b = 1 - (1 - b) * .72; } const y = r * .3 + g * .5 + b * .2, k = .52; return V3([y + (r - y) * k, y + (g - y) * k, y + (b - y) * k]); };
// Keeps a black line from appearing around white charms: weaker reflection at shallow angles
const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.10,1.,smoothstep(.10,.60,fz)); material.clearcoat*=so; material.specularF90*=so; }'); }; return m; };
export const TOY = {
  clay: [[1, .855, .51], [1, .965, .885], [1, .745, .33]],            // Clay: base colour, second colour and a little of the third
  ramp: { dark: [.52, .435, .345], add: [.335, .385, .445], pow: [1.02, 1.12, 1.22], powPit: [.92, 1.0, 1.05] }, // Light and dark on the clay: dark colour + added light × light^power
  // Colours that fall into the clay: a is the main one (turns into aMid first, then a), b is the second. white is how much white shell thins the clay, end is how much of the second colour is left when fully kneaded
  pig: { aMid: [.98, .50, .50], a: [.84, .13, .135], bMid: [.84, .93, .97], b: [.30, .64, .92], rate: [1.5, 2.6, .3], bAmt: 1.05, white: .18, end: .42, fade: .18, sharp: [.04, .36, .36, .86] },
  // k is the colour in the shell texture (linear). Returns (counts as a, counts as white). Whatever is neither counts as b
  // The hat is red, the scarf blue, and everything else (body, fur trim, face) counts as white
  shed: `vec2 shed(vec3 k){ float rd=(1.-smoothstep(.16,.30,k.g/max(k.r,.02)))*smoothstep(.10,.25,k.r),bl=smoothstep(1.25,1.9,k.b/max(k.r,.02))*smoothstep(.08,.2,k.b)*(1.-rd); return vec2(rd,1.-rd-bl); }\n`,
  edge: { wall: [.12, .095, .06], cut: [.20, .165, .115], keep: .52, width: 1.4, shadow: [.48, .37, .27], press: 1.15, near: .62, pit: [.95, .84, .67], shellPit: [.98, .95, .90], bounce: [.56, .52, .45] }, // Broken edges, sides of pieces, and shadows of pieces on the clay
  tear: [1.75, .7], shadowBias: .035,                                 // The shell tears only when stretched further. The shadow is pulled in a little so that white shell shows no fine grid
  wobble: .12,                                                        // Unevenness of the stitching (1 = gingerbread man. On a bag with short stitches it would be thick in places and thin in others)
  hangShadow: false,                                                  // The white star clip reflecting itself gives a ring of dirty dots, so turn that off
  dry: .74, glare: .42, wet: .38, blur: [.10, .125], smear: .45,                                                          // Reflection where the film sticks to the clay (1 = gingerbread man)
  crumb: [.98, .96, .92],                                            // Crumbs lean towards this colour
  shell: { normal: .62, coat: .46, coatRough: .36, glow: [.035, .16], pitGlow: 4.5 }, // Brittle shell: relief, waxy shine, translucency
  bellPan: .5, swing: .22,                                           // Whether the bell is heard more on the left or the right, and how far the charm swings
  piv: [0, 2.62], eye: [0, 2.54, .27],                         // piv is the point the charm swings around. eye is centre and radius of the eyelet (the film is clamped here)
  ring: [[.73, 3.38, .42], [0, 3.25, .42], [0, 2.66, .40], [-.12, 4.28, .95]],                       // Tapping here rings the bell: [x, y, radius]
  reach: [3, 3.05],                                                   // Pressing inside this area counts as squeezing
  rest: `float restX(vec2 p){ vec2 dq=p-vec2(-2.05,2.0); return .32*exp(-dot(dq,dq)/0.384)+und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`, // A few wide soft folds in the upper left corner break up a large dead white reflection (optional)
  bag: [1.02, .73],                                                       // Scales the position of the resting waves with the size of the bag (relative to the bag of the gingerbread man)
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // Framing: height and width that must fit, camera centre x (portrait, landscape) and y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.7, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1.1], [.5, 1.1], [0, -.9], [-1.3, -.5], [1.3, -.5], [0, 1.6], [0, .3], [0, -1.9]], // Places the squeeze-all button may choose
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c9303a', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .17, envMapIntensity: 1.8 }),
    cream: soft(new THREE.MeshPhysicalMaterial({ color: '#f1ede3', roughness: .22, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.5 })), cream_star: soft(new THREE.MeshPhysicalMaterial({ color: '#f4f0e6', roughness: .14, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .90, iridescence: .35, iridescenceIOR: 1.35, emissive: '#8a857a', emissiveIntensity: .16, envMapIntensity: 1.7 })),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
