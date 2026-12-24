"""把捏捏乐的 model.json（约 13 MB）无损压成 model.bin（约 3 MB），给贺卡第三页用。
model.json 改过以后在仓库根目录跑一次：python3 tools/squishy_pack.py
做法：每个数组按顶点步长做差分，再按字节分层，最后 gzip。解码在 public/squishy/card/embed.js 的 unpack()。"""
import base64, gzip, json, pathlib
import numpy as np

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


for toy in ('gingerbread', 'sock', 'snowman'):
    J = json.loads((ROOT / toy / 'model.json').read_text())
    raw = base64.b64decode(J.pop('b64'))
    body, arrays = [], {}
    for k, a in J.pop('arrays').items():
        v = np.frombuffer(raw, TYPES[a['t']], a['n'], a['o'])
        tries = [(len(gzip.compress(encode(v, s), 6)), s) for s in (0, 1, 2, 3, 4, 6, 8)]
        s = min(tries)[1]
        body.append(encode(v, s))
        arrays[k] = {**a, 's': s}
    head = json.dumps({**J, 'arrays': arrays, 'size': len(raw)}, separators=(',', ':')).encode()
    out = gzip.compress(len(head).to_bytes(4, 'little') + head + b''.join(body), 9, mtime=0)
    (ROOT / toy / 'model.bin').write_bytes(out)
    print(toy, round(len(out) / 1e6, 2), 'MB')
