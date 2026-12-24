// Settings of the gingerbread man, identical to the first released version. For a new toy, copy this file and rename it to toy.js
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
  piv: [-2.0, 3.23], eye: [-2.0, 3.23, .27],                         // piv is the point the charm swings around. eye is centre and radius of the eyelet (the film is clamped here)
  ring: [[-1.57, 4.41, .5], [-3.04, 4.73, 1]],                       // Tapping here rings the bell: [x, y, radius]
  reach: [2.9, 4],                                                   // Pressing inside this area counts as squeezing
  bag: [1, 1],                                                       // Scales the position of the resting waves with the size of the bag (relative to the bag of the gingerbread man)
  view: { h: 10, w: 7.5, x: [-.45, -.15], y: .72 },                  // Framing: height and width that must fit, camera centre x (portrait, landscape) and y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.8, -.2], [.8, -.2], [-.85, -1.9], [.85, -1.9], [-.45, 1.6], [.45, 1.5], [0, -.9], [-1.6, -.1], [1.6, -.1], [0, 2.4], [0, .35], [-.9, -2.6], [.9, -2.6], [0, 1.0]], // Places the squeeze-all button may choose
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
