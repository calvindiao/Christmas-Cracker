// Christmas stocking
const n = v => { const s = Number(v).toFixed(5); return s; };
export const V1 = n, V3 = c => `vec3(${n(c[0])},${n(c[1])},${n(c[2])})`;
// Tint of dark areas, broken edges and folds. Returned unchanged here (warm brown). For cool or white clay, take out some yellow
export const W = (r, g, b) => { const m = Math.max(r, g, b); return V3([r, g + (m - g) * .34, b + (m - b) * .28]); };
// White and cream plastic shows a black rim at shallow angles, which is reduced here (taken from the snowman)
const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.10,1.,smoothstep(.10,.60,fz)); material.clearcoat*=so; material.specularF90*=so; }'); }; return m; };
export const TOY = {
  clay: [[1, .94, .79], [1, .79, .38], [.99, .70, .42]],            // Clay: base colour, second colour and a little of the third
  ramp: { dark: [.520, .395, .265], add: [.225, .270, .335], pow: [1, 1.20, 1.45], powPit: [.85, 1, 1.15] }, // Light and dark on the clay: dark colour + added light × light^power
  // Colours that fall into the clay: a is the main one (turns into aMid first, then a), b is the second. white is how much white shell thins the clay, end is how much of the second colour is left when fully kneaded
  pig: { aMid: [1, .44, .42], a: [.84, .085, .075], b: [.11, .43, .20], bAmt: 1.12, white: 1, end: .36 },
  // k is the colour in the shell texture (linear). Returns (counts as a, counts as white). Whatever is neither counts as b
  shed: `vec2 shed(vec3 k){ float r=max(k.r,.02),gn=smoothstep(1.1,1.9,k.g/r),rd=(1.-smoothstep(.16,.30,k.g/r))*smoothstep(.10,.22,k.r); return vec2(rd*.62,rd*.38+(1.-rd)*(1.-gn)); }\n`, // Red shell counts as a, the green tree as b. Cuff, toe, snowflakes, yellow star and brown trunk all count as white: they only thin the clay and never mix to mud
  crumb: [.95, .84, .70],                                            // Crumbs lean towards this colour
  shell: { normal: .62, coat: .34, coatRough: .42, glow: [.035, .16] }, // Brittle shell: relief, waxy shine, translucency
  piv: [0, 2.62], eye: [0, 2.54, .27],                         // piv is the point the charm swings around. eye is centre and radius of the eyelet (the film is clamped here)
  ring: [[.73, 3.38, .42], [0, 3.25, .42], [0, 2.52, .30], [-.12, 4.28, .95]],                       // Tapping here rings the bell: [x, y, radius]
  reach: [3, 3.05],                                                   // Pressing inside this area counts as squeezing
  bag: [1.02, .73],                                                       // Scales the position of the resting waves with the size of the bag (relative to the bag of the gingerbread man)
  // A few extra wide folds at rest (bag coordinates, GLSL): one per corner, running towards the body, breaking up the large reflection at the upper left
  wobble: .12, hangShadow: false, bellPan: .5, swing: .18,             // Unevenness of the stitching. The star clip does not reflect itself. The bell is on the right. How far the charm swings
  rest: `float restX(vec2 p){ vec2 dq=p-vec2(-2.05,2.0); vec2 dr=p-vec2(-1.60,.62); return .34*exp(-dot(dq,dq)/0.384)+.24*exp(-dot(dr,dr)/.30)+und(p,vec2(-2.45+.15*uR4.x,2.15),vec2(.80,-.72),1.9,.27,.10+.08*uR4.y)*.95-und(p,vec2(-1.55,2.55),vec2(.10,-1.),1.1,.20,.12)*.7-und(p,vec2(-2.65,.55+.2*uR4.z),vec2(1.,-.25),1.2,.20,-.12)*.8; }`,
  view: { h: 9.2, w: 6.7, x: [0, 0], y: .85 },                  // Framing: height and width that must fit, camera centre x (portrait, landscape) and y
  scene: { bg: '#d9d2c6', table: '#d9dadb' },
  spots: [[-.55, -.3], [.7, -.3], [-.7, -1.4], [.7, -1.4], [-.4, 1], [.6, 1], [0, -.9], [-1.4, -1.3], [1.3, -.6], [.1, 1.3], [.1, .3], [0, -1.75]], // Places the squeeze-all button may choose
  mats: THREE => ({
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    cream: soft(new THREE.MeshPhysicalMaterial({ color: '#e9e5da', roughness: .30, clearcoat: 1, clearcoatRoughness: .10, envMapIntensity: 1.7 })), cream_star: soft(new THREE.MeshPhysicalMaterial({ color: '#e6e3d8', roughness: .16, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .93, emissive: '#8f8c82', emissiveIntensity: .30, envMapIntensity: 2.0 })),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) }),
};
