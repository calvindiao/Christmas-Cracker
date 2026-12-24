# 共用袋子和挂件（袜子线程做，2026-12-23）
单位：1 = 参考图 112 px，原点在参考图 (432,670)。z 和姜饼人一样：缝线 -.42，桌面 -.84。
- `bag_arrays.pkl`：直接进 model.json 的数组。pack.py 里：`B=pickle.load(open('bag_arrays.pkl','rb'))`，`for n,a in B['arrays'].items(): add(n,a,a.dtype)`，再写 `hw=B['hw'], bag_=B['bag_']`。含 fp fuv fi bag h*p h*i。`bag` 已经挖掉扣眼到缝线那一块（防漏靠它），不用再跑 bag_eyelet.py。
- `film1.jpg`、`film2.jpg`：只有 B 通道有用（扇贝边遮罩、离缝线的距离），RG 是空的，引擎不读。
- `shade.py`：桌面影子。`python3 shade.py body.npz shade.jpg`，body.npz 里放 `V`（身体顶点，n×3）。要在本目录跑。`shade_empty.jpg` 是只有袋子和挂件的。
- 其他：`bag2d.py`（从两张参考图量轮廓）、`hw.py`（Blender 建挂件）、`bag_hardware.blend`、`outline.npy`（缝线中线）。
## 引擎里要跟着改的位置
- app.js：`piv=[0,3.20]`（钢圈顶）；铃铛点击中心 (.73,3.38) 半径 .42；星扣中心 (-.12,4.28) 半径 .95。
- film.js 的 memM：扣眼 `(-2.,3.23)` 换成 `(0.,2.54)`，半径 .27 不变。restM 的四道起伏、seedCrease 的四个点按新袋子挪（缝线范围 x ±2.72，y -2.85..2.82）。
- 新材质名：`cream`（铃铛、转环）、`cream_star`（星扣，略透的奶白树脂）；`steel`、`thread`、`dark` 沿用。
- 画面范围：x ±3.05，y -3.2..5.0。
