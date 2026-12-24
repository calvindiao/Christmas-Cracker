// 轻装画法：贺卡里的捏捏乐用它（embed.js 在引擎启动前设 window.__lite = 1），单独玩的页面不用。
// 手机最怕的是「每个像素算很多东西」和「一帧里换很多次画布」，所以：
//   只跟静止位置有关的花纹，开头画成一张图，以后只查一次（原来每个像素要现算六七次噪声）
//   窗光的漫反射换成九个系数，主光只留一次高光；壳边的投影在小图上算好，不在每个像素里转圈采样
//   清晰度按这台手机的本事挑，不够快就再往下降
// 物理一点没动，手感和原来一样。
import * as THREE from 'three';

/** 把环境场景（一扇窗、几面墙）的漫反射压成九个系数，写成 GLSL：sky(视空间法线) = 这个朝向收到的环境光 */
export function skyGLSL(scene, n = 2400) {
  scene.updateMatrixWorld(true); const ray = new THREE.Raycaster(), d = new THREE.Vector3(), o = new THREE.Vector3(), c = Array.from({ length: 9 }, () => [0, 0, 0]), meshes = []; scene.traverse(m => { if (m.isMesh) meshes.push(m); });
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - z * z), a = i * 2.399963; d.set(Math.cos(a) * r, Math.sin(a) * r, z); ray.set(o, d); const hit = ray.intersectObjects(meshes, false)[0], L = hit ? hit.object.material.color : scene.background, { x, y } = d;
    [.282095 ** 2, .488603 ** 2 * y * 2 / 3, .488603 ** 2 * z * 2 / 3, .488603 ** 2 * x * 2 / 3, 1.092548 ** 2 * x * y / 4, 1.092548 ** 2 * y * z / 4, .315392 ** 2 * (3 * z * z - 1) / 4, 1.092548 ** 2 * x * z / 4, .546274 ** 2 * (x * x - y * y) / 4].forEach((b, k) => { c[k][0] += L.r * b; c[k][1] += L.g * b; c[k][2] += L.b * b; });
  }
  const v = c.map(q => `vec3(${q.map(x => (x * 4 * Math.PI / n).toFixed(5)).join(',')})`);
  return `vec3 sky(vec3 n){ n=(vec4(n,0.)*viewMatrix).xyz; return max(${v[0]}+${v[1]}*n.y+${v[2]}*n.z+${v[3]}*n.x+${v[4]}*n.x*n.y+${v[5]}*n.y*n.z+${v[6]}*(3.*n.z*n.z-1.)+${v[7]}*n.x*n.z+${v[8]}*(n.x*n.x-n.y*n.y),vec3(0.)); }\n`;
}
/** 主光（带四次采样的软影子）+ 环境光。rough 哑光那层的粗糙度，coat、coatR 上面那层蜡光 */
export const KEY = `
float ggx(float nh,float r){ float a=r*r,q=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*q*q); }
void lit(vec3 N,vec3 dif,float rough,float coat,float coatR,float spec,inout ReflectedLight o){
  vec3 L=normalize(spotLights[0].position+vViewPosition),V=normalize(vViewPosition); float nl=saturate(dot(N,L)),sh=1.;
  #ifdef USE_SHADOWMAP
  if(nl>0.&&receiveShadow){ vec3 c=vSpotLightCoord[0].xyz/vSpotLightCoord[0].w; c.z+=spotLightShadows[0].shadowBias; vec2 e=1./spotLightShadows[0].shadowMapSize; sh=.25*(texture(spotShadowMap[0],vec3(c.xy+e*vec2(-.35,1.05),c.z))+texture(spotShadowMap[0],vec3(c.xy+e*vec2(1.05,.35),c.z))+texture(spotShadowMap[0],vec3(c.xy+e*vec2(.35,-1.05),c.z))+texture(spotShadowMap[0],vec3(c.xy+e*vec2(-1.05,-.35),c.z))); }
  #endif
  vec3 I=spotLights[0].color*(nl*sh*smoothstep(spotLights[0].coneCos,spotLights[0].penumbraCos,dot(L,spotLights[0].direction))),S=sky(N); float nh=saturate(dot(N,normalize(L+V)));
  o.directDiffuse=I*dif*RECIPROCAL_PI; o.indirectDiffuse=S*dif; o.directSpecular=(I*.01*(ggx(nh,rough)+coat*ggx(nh,coatR))+S*.04*(.6+coat))*spec; }
`;
/** 用自己的灯光换掉 three 的整套物理光照 */
export const ownLight = fs => fs.replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');

/** 一次转一整组：半精度浮点。输入必须是 Float32Array */
const views = new WeakMap();
export function halves(src, out) { let u = views.get(src); if (!u) views.set(src, u = new Uint32Array(src.buffer, src.byteOffset, src.length)); for (let i = 0, n = out.length; i < n; i++) { const x = u[i], e = x >>> 23 & 255; out[i] = e < 113 ? 0 : e > 142 ? x >>> 16 & 0x8000 | 0x7bff : x >>> 16 & 0x8000 | e - 112 << 10 | x >>> 13 & 0x3ff; } }
