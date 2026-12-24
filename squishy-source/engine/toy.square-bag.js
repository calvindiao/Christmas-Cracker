// Template for the four-lobed bag (shared-bag): positions, framing and charm materials are filled in. The colours are still those of the gingerbread man, change them for your toy
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// Tint of dark areas, broken edges and folds. Returned unchanged here (warm brown). For cool or white clay, take out some yellow
export const W = (r, g, b) => V3([r, g, b]);
export const TOY = {
  clay: [[1, .93, .75], [1, .73, .28], [.98, .62, .33]],            // Clay: base colour, second colour and a little of the third
  ramp: { dark: [.400, .275, .170], add: [.345, .390, .430], pow: [1, 1.20, 1.45], powPit: [.85, 1, 1.15] }, // Light and dark on the clay: dark colour + added light × light^power
  // Colours that fall into the clay: a is the main one (turns into aMid first, then a), b is the second. white is how much white shell thins the clay, end is how much of the second colour is left when fully kneaded
  pig: { aMid: [1, .44, .42], a: [.84, .085, .075], b: [.80, .39, .13], bAmt: .75, white: 1, end: .36 },
  // k is the colour in the shell texture (linear). Returns (counts as a, counts as white). Whatever is neither counts as b
  shed: `vec2 shed(vec3 k){ float g=k.g/max(k.r,.02),wh=smoothstep(.42,.70,k.b/max(k.r,.02))*smoothstep(.10,.30,k.r),rd=(1.-smoothstep(.14,.27,g))*smoothstep(.06,.18,k.r)*(1.-wh); return vec2(rd,wh); }\n`,
  crumb: [.93, .74, .45],                                            // Crumbs lean towards this colour
  shell: { normal: .62, coat: .46, coatRough: .36, glow: [.035, .16] }, // Brittle shell: relief, waxy shine, translucency
  piv: [0, 3.20], eye: [0, 2.54, .27],                         // piv is the point the charm swings around. eye is centre and radius of the eyelet (the film is clamped here)
  ring: [[.73, 3.38, .42], [-.12, 4.28, .95]],                       // Tapping here rings the bell: [x, y, radius]
  reach: [3, 3.05],                                                   // Pressing inside this area counts as squeezing
  rest: `float restX(vec2 p){ return und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`, // A few wide soft folds in the upper left corner break up a large dead white reflection (optional)
  bag: [1.02, .73],                                                       // Scales the position of the resting waves with the size of the bag (relative to the bag of the gingerbread man)
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // Framing: height and width that must fit, camera centre x (portrait, landscape) and y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.7, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1.1], [.5, 1.1], [0, -.9], [-1.3, -.5], [1.3, -.5], [0, 1.6], [0, .3], [0, -1.9]], // Places the squeeze-all button may choose
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    cream: new THREE.MeshPhysicalMaterial({ color: '#efe9da', roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.0 }), cream_star: new THREE.MeshPhysicalMaterial({ color: '#f3eee0', roughness: .2, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .93, emissive: '#8d8674', emissiveIntensity: .22, envMapIntensity: 1.1 }),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
