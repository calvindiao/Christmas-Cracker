"""Trims the fonts to the characters the card really uses. Run it once in the repository root after changing text: python3 tools/fonts.py
Needs pip install fonttools brotli. The English fonts Mountains of Christmas and Schoolbell are Apache 2.0, all others are OFL. python3 tools/fonts.py en makes only the fonts of the English card. Body text uses the simplified version of LXGW WenKai (in the traditional version, commas and full stops sit in the middle of their box)."""
import pathlib, subprocess, sys, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
CACHE = pathlib.Path.home() / '.cache/card-fonts'; CACHE.mkdir(parents=True, exist_ok=True)
SRC = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
WENKAI = 'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/'
FONTS = {'title': 'zcoolxiaowei/ZCOOLXiaoWei-Regular.ttf', 'text': WENKAI + 'LXGWWenKai-Regular.ttf',
         'text-bold': WENKAI + 'LXGWWenKai-Medium.ttf', 'latin': 'https://raw.githubusercontent.com/google/fonts/main/apache/mountainsofchristmas/MountainsofChristmas-Bold.ttf'}

# The English card uses its own Latin fonts, which are not trimmed to the text, because names may hold any accent
GF = 'https://raw.githubusercontent.com/google/fonts/main/'
LATIN = 'U+20-7E,U+A0-17F,U+218-21B,U+2010-2015,U+2018-201E,U+2026,U+20AC'
for name, path in {'en-text': 'ofl/playpensans/PlaypenSans%5Bwght%5D.ttf', 'en-title': 'apache/mountainsofchristmas/MountainsofChristmas-Bold.ttf', 'en-hand': 'apache/schoolbell/Schoolbell-Regular.ttf'}.items():
    ttf = CACHE / path.split('/')[-1].replace('%5Bwght%5D', '')
    if not ttf.exists(): urllib.request.urlretrieve(GF + path, ttf)
    if name == 'en-text':      # A variable font. The card uses weights 400 to 700
        subprocess.run(['fonttools', 'varLib.instancer', str(ttf), 'wght=400:700', '-o', str(CACHE / 'en-text.ttf')], check=True)
        ttf = CACHE / 'en-text.ttf'
    out = ROOT / f'card/fonts/{name}.woff2'
    subprocess.run(['pyftsubset', str(ttf), f'--unicodes={LATIN}', '--flavor=woff2', '--layout-features=kern,liga,mark,mkmk,ccmp,locl', f'--output-file={out}'], check=True)
    print(out.name, out.stat().st_size // 1024, 'KB')
if sys.argv[1:] == ['en']: sys.exit()

files = [ROOT / 'index.html', ROOT / 'send.html', *(p for p in (ROOT / 'card').rglob('*') if p.suffix in {'.js', '.css', '.html'} and p.stem != 'en')]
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

# Senders type names themselves, so any character may appear: common simplified and traditional characters are cut into small parts, and only the parts a name uses are downloaded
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
