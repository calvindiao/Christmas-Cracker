// 贺卡里的捏捏乐用的瘦身网格：壳、膜、缝线的三角形减到两三成，顶点一个不动（物理、碎片划分照旧）。
// 先跑这个，再跑 python3 tools/squishy_pack.py，结果只进 model.bin；单独玩的页面读 model.json，还是原来的精细网格。
// 用法：npm i meshoptimizer --prefix /tmp/mo && node tools/squishy_thin.mjs /tmp/mo
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
const { MeshoptSimplifier: S } = await import(pathToFileURL(join(process.argv[2], 'node_modules/meshoptimizer/index.js')).href); await S.ready;
const root = new URL('../public/squishy/', import.meta.url), out = '/tmp/squishy-thin'; mkdirSync(out, { recursive: true });
const GOAL = 18000; // 壳留多少个三角形
const T = { int16: Int16Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array, float32: Float32Array };
for (const toy of ['gingerbread', 'sock', 'snowman']) {
  const J = JSON.parse(readFileSync(new URL(toy + '/model.json', root))), raw = new Uint8Array(Buffer.from(J.b64, 'base64')), M = {}; for (const k in J.arrays) { const a = J.arrays[k]; M[k] = new T[a.t](raw.buffer.slice(a.o, a.o + a.n * T[a.t].BYTES_PER_ELEMENT)); }
  const save = (k, a, was) => { writeFileSync(`${out}/${toy}.${k}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); return `${k} ${was / 3 | 0} → ${a.length / 3 | 0}`; }, said = [];
  { // 脆壳：原来每个微片各有一份顶点，先并起来再减，不然微片的边一条也收不掉。减完按「中心落在哪个微片」重新分给微片，只留用得着的顶点
    const n = M.sp.length / 4, id = new Map(), P = [], A = [], C = [], from = [], use = [], vert = v => { const k = [0, 1, 2].map(q => M.sp[v * 4 + q]) + '|' + [0, 1, 2].map(q => M.sn[v * 4 + q]) + '|' + M.su[v * 2] + ',' + M.su[v * 2 + 1]; let i = id.get(k); if (i === undefined) { id.set(k, i = from.length); from.push(v); for (let q = 0; q < 3; q++) { P.push(M.sp[v * 4 + q] / J.ps); A.push(M.sn[v * 4 + q] / 127); } A.push(M.su[v * 2] / 65535, M.su[v * 2 + 1] / 65535); } return i; };
    const bin = new Map(), key = (x, y, z) => Math.floor(x / .1) + ',' + Math.floor(y / .1) + ',' + Math.floor(z / .1); let was = 0;
    for (let i = 0; i < M.idx.length; i += 3) { const v = [0, 1, 2].map(k => M.idx[i + k]); if (M.sn[v[0] * 4 + 3] > 20) continue; was++; const w = v.map(vert); use.push(...w); const c = [0, 1, 2].map(q => (P[w[0] * 3 + q] + P[w[1] * 3 + q] + P[w[2] * 3 + q]) / 3), k = key(...c); (bin.get(k) || bin.set(k, []).get(k)).push([...c, M.sp[v[0] * 4 + 3]]); }
    const keep = new Uint8Array(from.length), seen = new Map(); for (let i = 0; i < from.length; i++) { const q = [0, 1, 2].map(k => P[i * 3 + k] / .16), k = q.map(Math.round) + '', d = Math.hypot(...q.map(v => v - Math.round(v))), o = seen.get(k); if (!o || d < o[1]) seen.set(k, [i, d]); } for (const [i] of seen.values()) keep[i] = 1; // 每隔 0.16 留一个点：平的地方也要弯得下去
    const [ix, err] = S.simplifyWithAttributes(new Uint32Array(use), new Float32Array(P), 3, new Float32Array(A), 5, [.12, .12, .12, .5, .5], keep, GOAL * 3, .05, []);
    const sp = [], sn = [], su = [], idx = [], mine = new Map(); let long = 0; for (let i = 0; i < ix.length; i += 3) {
      const v = [ix[i], ix[i + 1], ix[i + 2]], c = [0, 1, 2].map(q => (P[v[0] * 3 + q] + P[v[1] * 3 + q] + P[v[2] * 3 + q]) / 3); let d = 9, cell = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const t of bin.get(key(c[0] + a * .1, c[1] + b * .1, c[2] + e * .1)) || []) { const q = Math.hypot(t[0] - c[0], t[1] - c[1], t[2] - c[2]); if (q < d) { d = q; cell = t[3]; } }
      if (cell < 0) throw new Error('没有找到微片'); for (let k = 0; k < 3; k++) { const a = v[k] * 3, b = v[(k + 1) % 3] * 3; long = Math.max(long, Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2])); const g = v[k] * 4096 + cell; let j = mine.get(g); if (j === undefined) { mine.set(g, j = sp.length / 4); const o = from[v[k]]; sp.push(M.sp[o * 4], M.sp[o * 4 + 1], M.sp[o * 4 + 2], cell); sn.push(M.sn[o * 4], M.sn[o * 4 + 1], M.sn[o * 4 + 2], 0); su.push(M.su[o * 2], M.su[o * 2 + 1]); } idx.push(j); } }
    save('sp', Int16Array.from(sp), 0); save('sn', Int8Array.from(sn), 0); save('su', Uint16Array.from(su), 0); said.push(save('idx', Uint32Array.from(idx), was * 3) + `（顶点 ${sp.length / 4}，误差 ${err.toFixed(4)}，最长边 ${long.toFixed(2)}）`);
  }
  { // 膜：高低来自贴图，网格只要够密就行。每隔 0.13 留一个点，边上的都留
    const n = M.fuv.length / 2, P = new Float32Array(n * 3), keep = new Uint8Array(n), seen = new Map(); for (let i = 0; i < n; i++) { const x = P[i * 3] = M.fuv[i * 2] * 6.2, y = P[i * 3 + 1] = M.fuv[i * 2 + 1] * 8.45, k = Math.round(x / .13) + ',' + Math.round(y / .13), d = Math.hypot(x / .13 - Math.round(x / .13), y / .13 - Math.round(y / .13)), o = seen.get(k); if (!o || d < o[1]) seen.set(k, [i, d]); } for (const [i] of seen.values()) keep[i] = 1;
    const [ix] = S.simplifyWithAttributes(new Uint32Array(M.fi), P, 3, P, 3, [0, 0, 0], keep, 0, .004, ['LockBorder']); said.push(save('fi', Uint16Array.from(ix), M.fi.length));
  }
  { // 软芯：大半时间被壳挡着，揉开以后又由补缝的泥面接手，留四成足够。第四个数是材料（面团、内脏、骨头），不能混
    const n = M.cp.length / 4, P = new Float32Array(n * 3), A = new Float32Array(n * 4), keep = new Uint8Array(n), seen = new Map(); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = M.cp[i * 4 + k] / J.ps; A[i * 4 + k] = M.cn[i * 4 + k] / 127; } A[i * 4 + 3] = M.cn[i * 4 + 3]; const q = [0, 1, 2].map(k => P[i * 3 + k] / .16), k = q.map(Math.round) + ',' + M.cn[i * 4 + 3], d = Math.hypot(...q.map(v => v - Math.round(v))), o = seen.get(k); if (!o || d < o[1]) seen.set(k, [i, d]); } for (const [i] of seen.values()) keep[i] = 1;
    const [ix, err] = S.simplifyWithAttributes(new Uint32Array(M.ci), P, 3, A, 4, [.12, .12, .12, 4], keep, Math.round(M.ci.length * .3 / 3) * 3, .03, []); said.push(save('ci', Uint16Array.from(ix), M.ci.length) + ` 误差 ${err.toFixed(4)}`);
  }
  J.hw.forEach(([, mat], h) => { const p = M[`h${h}p`], ix = M[`h${h}i`]; if (ix.length < (mat === 'thread' ? 18000 : 4500)) return; /* 姜饼人的缝线本来就细而省，再减会断 */ const P = Float32Array.from(p, v => v / 5000), [r] = S.simplify(new Uint32Array(ix), P, 3, Math.round(ix.length * .3 / 3) * 3, .01, ['ErrorAbsolute']); said.push(save(`h${h}i`, Uint16Array.from(r), ix.length)); });
  console.log(toy, said.join('；'));
}
