"""把捏捏乐的 model.json（约 13 MB）压成 model.bin（约 1 MB），给贺卡第三页用。
model.json 改过以后在仓库根目录先跑 tools/squishy_thin.mjs（瘦身网格，写到 /tmp/squishy-thin），再跑：python3 tools/squishy_pack.py
做法：每个数组按顶点步长做差分，再按字节分层，最后 gzip。解码在 public/squishy/card/embed.js 的 unpack()。"""
import base64, gzip, json, pathlib
import numpy as np

THIN = pathlib.Path('/tmp/squishy-thin')
UNUSED = {'sb', 'si_', 'cpos', 'cin', 'fg', 'area', 'bc'}  # 引擎从来不读的几组
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public/squishy'
TYPES = {'int16': '<i2', 'int8': 'i1', 'uint8': 'u1', 'uint16': '<u2', 'uint32': '<u4', 'float32': '<f4'}


def encode(a, stride):
    """差分（每个分量减去前一个顶点的同一分量，按整数回绕），再把第 1、2… 个字节各排在一起"""
    size = a.dtype.itemsize
    u = a.view(f'<u{size}')
    d = u.copy()
    if stride:
        d[stride:] = u[stride:] - u[:-stride]
    if stride > 1 and len(d) % stride == 0:
        d = d.reshape(-1, stride).T.ravel()
    return np.frombuffer(d.tobytes(), 'u1').reshape(-1, size).T.tobytes()


assert (THIN / 'sock.idx').exists(), '先跑 tools/squishy_thin.mjs'
for toy in ('gingerbread', 'sock', 'snowman'):
    J = json.loads((ROOT / toy / 'model.json').read_text())
    raw = base64.b64decode(J.pop('b64'))
    body, arrays, size = [], {}, 0
    for k, a in J.pop('arrays').items():
        if k in UNUSED:
            continue
        v = np.frombuffer(raw, TYPES[a['t']], a['n'], a['o'])
        thin = THIN / f'{toy}.{k}'
        if thin.exists():
            v = np.fromfile(thin, TYPES[a['t']])
        tries = [(len(gzip.compress(encode(v, s), 6)), s) for s in (0, 1, 2, 3, 4, 6, 8)]
        s = min(tries)[1]
        body.append(encode(v, s))
        arrays[k] = {'t': a['t'], 'n': len(v), 'o': size, 's': s}
        size += v.nbytes + 3 & ~3
    head = json.dumps({**J, 'thin': 1, 'arrays': arrays, 'size': size}, separators=(',', ':')).encode()
    out = gzip.compress(len(head).to_bytes(4, 'little') + head + b''.join(body), 9, mtime=0)
    (ROOT / toy / 'model.bin').write_bytes(out)
    print(toy, round(len(out) / 1e6, 2), 'MB')
