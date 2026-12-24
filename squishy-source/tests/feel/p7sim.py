# 手感线程第四版：碾碎的节奏 + 碎片永远是硬的、长条一定折断。python3 p7sim.py <旧 sim.js> <新 sim.js>
import sys
s=open(sys.argv[1]).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
# ---- 每个地方被揉了多久（秒，走一遍约 .25）；ga 是全袋平均，bg 是大半个袋子都揉过以后，剩下的角落也跟着碎
R("  const SH = [0, 0, 0, 0, 0], lon","""  const G = new Float32Array(FN), next = new Float32Array(PMAX), len = new Float32Array(PMAX); let worked = 0, ga = 0, bg = 0, gt = 0;
  const level = (x, y) => Math.max(1 - Math.exp(-at(G, x, y) / .6), bg);
  function rub(f, dt) { // 按着不动只算两成，揉起来才算满
    const q = dt * (.20 + .80 * Math.min(1, f.mv / dt / 2.5)), r = f.r * 2, i0 = Math.max(0, Math.ceil((f.x - r - FX) * FI)), i1 = Math.min(FW - 1, (f.x + r - FX) * FI | 0), j0 = Math.max(0, Math.ceil((f.y - r - FY) * FI)), j1 = Math.min(FH - 1, (f.y + r - FY) * FI | 0); worked += q / Math.max(1, fingers.size * .7);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = FX + i * FG - f.x, y = FY + j * FG - f.y; G[j * FW + i] += q * Math.exp(-(x * x + y * y) / (f.r * f.r) * 1.1); }
    if (time > gt) { gt = time + .15; let a = 0, n = 0; for (let c = 0; c < CE.length; c++) { const g = G[CE[c]]; a += 1 - Math.exp(-g / .6); if (g > .10) n++; } bg = Math.max(bg, sst(.35, .80, n / CE.length) * sst(6, 20, worked)); ga = Math.max(ga, a / CE.length + (1 - a / CE.length) * bg); }
  }
  // 碾碎：揉得越久，这里容得下的碎片越小；一片一片地断，不会一下子全变成渣。长条不管大小都横着断
  let cuts = 0; function grind(p, dt) {
    const v = level(pp[p * 3], pp[p * 3 + 1]); if (v < .10 || pn[p] < 4) return; const A = pa[p], n = pn[p], b = p * PTS * 3, long = len[p] > .6 + 2.4 * (1 - sst(.08, .30, v)) || lon[p] > 2.5 && len[p] > .16, lim = Math.exp(.9 - 4.9 * Math.pow(v, .8)) * (.6 + .8 * luck[p]);
    if (!long && A < lim) return; if (time < next[p] || Math.random() > dt * (long ? 14 : 2.2 * Math.min(2, A / lim - .5))) return;
    const S = shape(p), t = S[2], cx = Math.cos(t), cy = Math.sin(t), thinner = S[3] > S[4] * 1.3; let k = 0, d = 9; for (let i = 0; i < n; i++) { const x = pts[b + i * 3] - S[0], y = pts[b + i * 3 + 1] - S[1], q = thinner ? Math.abs(x * cx + y * cy) / S[3] + Math.random() * .16 : Math.random(); if (q < d) { d = q; k = i; } }
    next[p] = time + .10; if (split(pts[b + k * 3], pts[b + k * 3 + 1], thinner ? t + 1.5708 + (Math.random() - .5) * .7 : Math.random() * 6.283, 2, { wa: 0, wb: .004, am: .010, min: 4, v: 30, cv: 1.2 })) cuts++; else if (long && A < .3) psink[p] += .25; // 太细了断不开，就裹进泥里
  }
  const SH = [0, 0, 0, 0, 0], lon""")
R("lon[p] = m > 3 ? SH[3] * SH[3] / Math.max(.004, pa[p]) : 1;","lon[p] = m > 3 ? SH[3] * SH[3] / Math.max(.004, pa[p]) : 1; len[p] = m > 3 ? SH[3] : .05;")
R("Cm.fill(9); wavy();","Cm.fill(9); G.fill(0); next.fill(0); worked = ga = bg = gt = 0; wavy();")
R("crumble(f); grow(f); under(f, dt, I);","rub(f, dt); crumble(f); grow(f); under(f, dt, I);")
# ---- 浮在面上的碎片：大片时三四十片，揉细以后一百多片小的
R("const deep = clamp((visN - SHOW) / 12, 0, 1); for (let p = 1; p < top0; p++) if (pc[p] && pa[p] > .035 &&","const deep = clamp((visN - SHOW - 150 * ga) / 12, 0, 1); speck = .035 - .030 * sst(.1, .6, ga); cuts = 0; for (let p = 1; p < top0; p++) if (pc[p] && pa[p] > speck &&")
R("  const dive = (p, d) => pa[p] < .035 ?","  let speck = .035; const dive = (p, d) => pa[p] < speck ?")
# ---- 揉开的地方，碎片只在桌面里转和挪，不翻面；位置跟着片心那一点泥走，不会都聚到漩涡中间
R("a0 /= n; a1 /= n; a2 /= n; const hs_ =","a0 /= n; a1 /= n; a2 /= n; const flat = sst(.40, .65, at(K, pp[p * 3], pp[p * 3 + 1])); if (flat > 0) { const d = sample(rx, ry, rz); a0 += (rx + d[0] - a0) * flat; a1 += (ry + d[1] - a1) * flat; } const hs_ =")
R("polar(A9, Q5, 3); let l = 0;","polar(A9, Q5, 3); if (flat > 0) { const t = Math.atan2(A9[3] - A9[1], A9[0] + A9[4]) / 2, c = Math.cos(t), z = Math.sin(t), g = Q4[2] * z + Q4[3] * c < 0 ? -flat : flat; Q4[0] *= 1 - flat; Q4[1] *= 1 - flat; Q4[2] += (g > 0 ? z : -z) * flat - Q4[2] * flat; Q4[3] += (g > 0 ? c : -c) * flat - Q4[3] * flat; if (Q4[2] * Q5[2] + Q4[3] * Q5[3] + Q4[0] * Q5[0] + Q4[1] * Q5[1] < 0) for (let k = 0; k < 4; k++) Q4[k] = -Q4[k]; } let l = 0;")
R("      // 两边都被缝吃掉的细条会被泥裹进去\n","      if ((press0 || stir > .1) && cuts < 3 && psink[p] < 1.2 && freeId.length > 40) grind(p, dt);\n      // 两边都被缝吃掉的细条会被泥裹进去\n")
# 露泥的缝：碎片越小，缝也越细，不然小碎片会被缝吃光
R("Math.min(.022 + .098 * sst(.35, .8, at(K, x + f.qx, y + f.qy)), wide[k] + go * h * (.017 * Math.exp(-u * u * 1.5) + .0045 * Math.exp(-u * u / 11))));","Math.min(.022 + .098 * sst(.35, .8, at(K, x + f.qx, y + f.qy)) * (1 - sst(.2, .6, level(x + f.x, y + f.y))), wide[k] + go * h * (.017 * Math.exp(-u * u * 1.5) + .0045 * Math.exp(-u * u / 11)))); { const c = .12 - .09 * sst(.2, .6, level(x + f.x, y + f.y)); if (wide[k] > c) wide[k] += (c - wide[k]) * Math.min(1, go * 2); }")
# ---- 百分比：一半看揉了多久，一半看揉到了多少地方；一直揉约 22 秒到 100%
R("return .42 * Math.min(1, .5 * Math.min(1, brokenN / frontN / .30) + .5 * sst(.2, 9, work)); }","return .38 * Math.min(1, .10 * Math.min(1, brokenN / frontN / .25) + .45 * Math.min(1, worked / 20) + .47 * Math.min(1, ga / .80)); }, get grind() { return { worked, ga, bg }; }")
# 没揉到的地方留着原来的样子：整袋变软看的是揉过多大一片，不是手指动了多久
R("const Kg = sst(3.2, 11, work) * .96 + sst(.6, 5, work) * .04;","const Kg = Math.max(sst(.12, .42, ga), sst(.2, .7, bg)) * .96 + sst(.6, 5, work) * .04;")
# 帽子和蝴蝶结的红碎片多留一些
R("luck[p] < LUCK && psink[p] > 0","lucky(p) && psink[p] > 0")
R(": luck[p] < LUCK ? 0 : d;",": lucky(p) ? 0 : d, lucky = p => luck[p] < (pr[p * 3 + 1] > 2.2 || Math.abs(pr[p * 3 + 1] - .95) < .4 && Math.abs(pr[p * 3]) < 1 ? .72 : LUCK);")
# 揉过的地方总留着薄薄一层泥粘在袋子上，转圈转久了也不会露出桌面
R("if (kk > 0) { const t = full_(x, y);","if (kk > 0) { let t = full_(x, y); stain[c] = Math.max(stain[c], Math.min(.20, t) * kk); t = Math.max(t, stain[c]);")
R("flowM = new Float32Array(HX * HY * 2);","flowM = new Float32Array(HX * HY * 2), stain = new Float32Array(HX * HY);")
R("if (fresh2) epoch++;","if (fresh2) { epoch++; stain.fill(0); }")
open(sys.argv[2],'w').write(s)
