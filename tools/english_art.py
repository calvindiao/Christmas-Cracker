"""Letters the pictures of the English card: the eight fortune slips and the stamp on the receipt of page 3.
Run in the repository root: python3 tools/english_art.py   Needs pip install numpy scipy pillow. Run tools/fonts.py once first to download the fonts.
The words are read from public/card/en.js, so the picture and the text for screen readers always match. LINES only says where the lines break."""
import json, pathlib, subprocess
from functools import lru_cache
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_dilation, gaussian_filter as blur, map_coordinates
from squishy_art import RED, cloud, grain

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
SLIPS, OUT = ROOT / 'assets/fortune', ROOT / 'assets/en'
FONT = str(pathlib.Path.home() / '.cache/card-fonts/PlaypenSans.ttf')
LINES = {   # How many words go on each line. The ribbon leaves less room at the bottom, so the last lines are short
    'best-luck': [5, 6, 4, 4, 2],
    'breakthrough': [3, 5, 7, 4, 5],
    'easter-egg': [5, 5, 4, 5, 4],
    'freedom': [5, 7, 5, 4, 3],
    'health': [4, 5, 5, 5, 3],
    'koi': [5, 5, 6, 4, 3],
    'travel': [6, 4, 3, 4, 4],
    'wealth': [3, 5, 5, 5, 4],
}


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([weight])
    return f


def plate():
    """The slip without words. The eight slips differ only in their text, so what differs is text. It is filled with paper of the same colour and grain"""
    ids = list(LINES)
    S = np.stack([np.asarray(Image.open(SLIPS / f'sign-{i}.webp').convert('RGBA')).astype(np.float32) for i in ids])
    base, rgb = S[0], S[0][..., :3]
    H, W = rgb.shape[:2]
    words = np.ptp(S[..., :3], axis=0).max(-1) > 30
    area = np.zeros((H, W), bool)
    area[290:384, 250:490] = area[425:665, 122:592] = True
    words &= area
    words[296:378, 405:480] = True                                   # The last character of the heading is the same on all slips
    mean = np.median(S[..., :3], axis=0)
    ribbon = binary_dilation((mean[..., 2] > mean[..., 1] + 12) & (mean[..., 0] > 190), iterations=2)
    words = binary_dilation(words, iterations=9) & area & ~ribbon
    keep = (~words & (np.abs(rgb - [238, 233, 223]).max(-1) < 26)).astype(np.float32)      # Clean paper only, no ribbon and no stars
    keep += 1e-4 * (np.abs(rgb - [238, 233, 223]).max(-1) < 12)        # Where no clean paper is near, the brightest bits between the letters decide
    low = np.dstack([blur(rgb[..., k] * keep, 40) / np.maximum(blur(keep, 40), 1e-9) for k in range(3)])
    # Grain: noise with the spectrum of a clean strip of the same paper
    strip = rgb[386:424, 200:540]
    strip = strip - np.dstack([blur(strip[..., k], 8) for k in range(3)])
    noise = np.fft.rfft2(np.random.default_rng(7).normal(size=(H, W)))
    tex = np.dstack([np.fft.irfft2(noise * np.fft.rfft2(strip[..., k], (H, W)), (H, W)) for k in range(3)]) / np.sqrt(strip[..., 0].size)
    soft = blur(words.astype(np.float32), 2.5)[..., None]
    out = base.copy()
    out[..., :3] = np.clip(rgb * (1 - soft) + (low + tex) * soft, 0, 255)
    return out


@lru_cache
def rough(h, w):
    """How far each spot of a letter is pushed aside, and how much ink it holds. One set for all slips, moved along for each of them"""
    big = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((w * 2, h * 2), Image.BICUBIC))
    return big(cloud(h, w, 8, 100)), big(cloud(h, w, 8, 101)), (.97 + .05 * cloud(h, w, 30, 102) + .10 * grain(h, w, 103)).astype(np.float32)


def ink(h, w, draw, scale, seed):
    """Letters with slightly uneven edges and ink, as if drawn by hand"""
    im = Image.new('L', (w * scale, h * scale), 0)
    draw(ImageDraw.Draw(im), scale)
    a = np.asarray(im.resize((w * 2, h * 2), Image.LANCZOS)).astype(np.float32) / 255
    dy, dx, wet = (np.roll(v, (seed * 37, seed * 61), (0, 1)) for v in rough(h, w))
    y, x = np.mgrid[0:h * 2, 0:w * 2].astype(np.float32)
    a = map_coordinates(a, [y + dy * .9, x + dx * .9], order=1)
    a = np.asarray(Image.fromarray((a * 255).astype('u1')).resize((w, h), Image.LANCZOS)) / 255
    return a * np.clip(wet, 0, 1)


def slip(job):
    clean, n, key, counts, name, say = job
    H, W = clean.shape[:2]
    words, rows, mid = say.split(), [], 370
    assert sum(counts) == len(words), f'{key}: {len(words)} words, LINES has {sum(counts)}'
    for c in counts:
        rows.append(' '.join(words[:c]))
        words = words[c:]

    def head(d, s):
        f = font(47 * s, 700)
        x = mid * s - f.getlength(name) / 2
        for i, c in enumerate(name):                                      # Each letter sits a touch higher or lower, as in handwriting
            d.text((x + f.getlength(name[:i]), (372 + 1.6 * np.sin(i * 2.4 + n)) * s), c, font=f, fill=255, anchor='ls')

    def body(d, s):
        for i, r in enumerate(rows):
            d.text(((mid - 4) * s, (446 + i * 45) * s), r, font=font(32 * s, 480), fill=255, anchor='mm')

    out = clean.copy()
    for k, (draw, colour) in enumerate(((head, (203, 43, 37)), (body, (62, 38, 31)))):
        a = ink(H, W, draw, 3, n * 2 + k)[..., None]
        out[..., :3] = out[..., :3] * (1 - a) + np.array(colour) * a
    Image.fromarray((out + .5).clip(0, 255).astype('u1'), 'RGBA').save(OUT / f'sign-{key}.webp', quality=88, method=6)
    return key, (OUT / f'sign-{key}.webp').stat().st_size // 1024, 'KB'


def slips(texts):
    clean = plate()
    with Pool() as pool:
        for done in pool.imap(slip, [(clean, n, key, counts, *texts['signs'][key]) for n, (key, counts) in enumerate(LINES.items())]):
            print(*done)


def stamp(texts):
    """Same round stamp as squishy_art.stamp(), with the small words running along the ring"""
    top, middle, bottom = texts['stamp']
    S = 560
    im = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(im)
    d.ellipse([24, 24, S - 24, S - 24], outline=255, width=22)
    d.ellipse([66, 66, S - 66, S - 66], outline=255, width=6)

    def ring(text, radius, size, above):
        f = font(size, 700)
        widths = [f.getlength(c) + size * .10 for c in text]
        at = -sum(widths) / 2
        for c, w in zip(text, widths):
            a = (at + w / 2) / radius                                     # Angle from the vertical
            at += w
            tile = Image.new('L', (size * 2, size * 2), 0)
            ImageDraw.Draw(tile).text((size, size * 1.36), c, font=f, fill=255, anchor='ms')
            tile = tile.rotate(-np.degrees(a) if above else np.degrees(a), Image.BICUBIC)
            x, y = S / 2 + np.sin(a) * radius, S / 2 - np.cos(a) * radius * (1 if above else -1)
            im.paste(255, (round(x - size), round(y - size)), tile)

    ring(top, 162, 42, True)
    ring(bottom, 162, 42, False)
    size = 120
    while font(size, 800).getlength(middle) > 430: size -= 1
    d.rectangle([60, S / 2 - 66, S - 60, S / 2 + 66], fill=0)
    d.line([(74, S / 2 - 64), (S - 74, S / 2 - 64)], fill=255, width=7)
    d.line([(74, S / 2 + 64), (S - 74, S / 2 + 64)], fill=255, width=7)
    d.text((S / 2, S / 2 - 2), middle, font=font(size, 800), fill=255, anchor='mm')
    a = np.asarray(im) / 255
    a = map_coordinates(a, np.mgrid[0:S, 0:S] + np.array([cloud(S, S, 12, 50), cloud(S, S, 12, 51)]) * .7, order=1)
    wet = np.clip(1.02 + .16 * cloud(S, S, 60, 52) + .30 * grain(S, S, 53), 0, 1)
    rgb = np.ones((S, S, 3)) * RED * (1 + .05 * cloud(S, S, 40, 55))[..., None]
    out = np.dstack([np.clip(rgb, 0, 1), np.clip(blur(a * wet, .5), 0, 1)])
    Image.fromarray((out * 255 + .5).astype('u1'), 'RGBA').resize((240, 240), Image.LANCZOS).save(OUT / 'squish-stamp.webp', quality=88, method=6)
    print('stamp')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    read = "import('./public/card/en.js').then(m => console.log(JSON.stringify(m.ART)))"
    texts = json.loads(subprocess.run(['node', '--input-type=module', '-e', read], cwd=ROOT.parent, check=True, capture_output=True, text=True).stdout)
    slips(texts)
    stamp(texts)
