"""按贺卡里实际用到的字裁剪字体。改了文案以后在仓库根目录跑一次：python3 tools/fonts.py
需要 pip install fonttools brotli。英文标题 Mountains of Christmas 是 Apache 2.0，其余都是 OFL 许可；正文用简体版霞鹜文楷（繁体版的逗号句号会落在字框正中）。"""
import pathlib, subprocess, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
CACHE = pathlib.Path.home() / '.cache/card-fonts'; CACHE.mkdir(parents=True, exist_ok=True)
SRC = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
WENKAI = 'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/'
FONTS = {'title': 'zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'text': WENKAI + 'LXGWWenKai-Regular.ttf',
         'text-bold': WENKAI + 'LXGWWenKai-Medium.ttf', 'latin': 'https://raw.githubusercontent.com/google/fonts/main/apache/mountainsofchristmas/MountainsofChristmas-Bold.ttf'}
files = [ROOT / 'index.html', *(p for p in (ROOT / 'card').rglob('*') if p.suffix in {'.js', '.css', '.html'})]
chars = {c for p in files for c in p.read_text('utf-8') if ord(c) > 126 and c.isprintable()}
ascii_ = {chr(i) for i in range(32, 127)}
for name, path in FONTS.items():
    ttf = CACHE / path.split('/')[-1]
    if not ttf.exists(): urllib.request.urlretrieve(path if path.startswith('http') else SRC + path, ttf)
    want = ascii_ | set('’‘“”&') if name == 'latin' else chars | ascii_
    if name == 'latin': want -= set('0123456789')
    txt = CACHE / f'{name}.txt'; txt.write_text(''.join(sorted(want)), 'utf-8')
    out = ROOT / f'card/fonts/{name}.woff2'
    subprocess.run(['pyftsubset', str(ttf), f'--text-file={txt}', '--flavor=woff2', '--layout-features=*', f'--output-file={out}'], check=True)
    print(out.name, out.stat().st_size // 1024, 'KB')

# 署名是寄的人自己填的，什么字都可能有：常用简体、繁体字切成小份，名字里用到哪份才下载哪份
def table(enc, hi, lo): return {bytes([a, b]).decode(enc, 'ignore') for a in hi for b in lo} - {''}
names = table('gb2312', range(0xB0, 0xF8), range(0xA1, 0xFF)) | table('big5', range(0xA4, 0xC7), [*range(0x40, 0x7F), *range(0xA1, 0xFF)]) | set('喆堃玥珺昇祎赟翀旻昊珮瑄沄芃翊瀞珈玹彧犇淼垚')
names = sorted(c for c in names if len(c) == 1 and '\u4e00' <= c <= '\u9fff')
out = ROOT / 'card/fonts/names'; out.mkdir(exist_ok=True); css = []
for i in range(0, len(names), 200):
    part = names[i:i + 200]; f = out / f'{i // 200:02d}.woff2'
    subprocess.run(['pyftsubset', str(CACHE / 'LXGWWenKai-Medium.ttf'), '--text=' + ''.join(part), '--flavor=woff2', f'--output-file={f}'], check=True)
    css.append(f'@font-face{{font-family:"Card Name";src:url(./names/{f.name}) format("woff2");font-weight:400 700;font-display:swap;unicode-range:{",".join(f"U+{ord(c):X}" for c in part)}}}')
(ROOT / 'card/fonts/names.css').write_text('\n'.join(css) + '\n', 'utf-8')
print('names', len(names), 'chars', sum(f.stat().st_size for f in out.glob('*.woff2')) // 1024, 'KB in', len(css), 'files')
