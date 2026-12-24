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
