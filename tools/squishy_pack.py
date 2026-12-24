"""Compresses model.json of the squishy toys (about 13 MB) to model.bin (about 1 MB) for page 3 of the card.
After changing model.json, run tools/squishy_thin.mjs in the repository root first (thins the meshes, writes to /tmp/squishy-thin), then: python3 tools/squishy_pack.py
How it works: each array is differenced by vertex stride, then split into byte layers, then gzipped. It is decoded by unpack() in public/squishy/card/embed.js."""
import base64, gzip, json, pathlib
import numpy as np

THIN = pathlib.Path('/tmp/squishy-thin')
UNUSED = {'sb', 'si_', 'cpos', 'cin', 'fg', 'area', 'bc'}  # Arrays the engine never reads
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public/squishy'
TYPES = {'int16': '<i2', 'int8': 'i1', 'uint8': 'u1', 'uint16': '<u2', 'uint32': '<u4', 'float32': '<f4'}


def encode(a, stride):
    """Differences (each component minus the same component of the previous vertex, wrapping as integers), then the first, second, ... bytes grouped together"""
    size = a.dtype.itemsize
    u = a.view(f'<u{size}')
    d = u.copy()
    if stride:
        d[stride:] = u[stride:] - u[:-stride]
    if stride > 1 and len(d) % stride == 0:
        d = d.reshape(-1, stride).T.ravel()
    return np.frombuffer(d.tobytes(), 'u1').reshape(-1, size).T.tobytes()


assert (THIN / 'sock.idx').exists(), 'run tools/squishy_thin.mjs first'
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
