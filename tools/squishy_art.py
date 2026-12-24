"""Draws the small artwork of page 3: knitted mitten, speech note, receipt, stamp and scraps.
Run in the repository root: python3 tools/squishy_art.py   Needs pip install numpy scipy pillow. Run tools/fonts.py once first to download the fonts."""
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as edt, zoom, map_coordinates

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
OUT = ROOT / 'squishy/card'
FONT = pathlib.Path.home() / '.cache/card-fonts/ZCOOLXiaoWei-Regular.ttf'
R = np.random.default_rng(24)
CREAM, RED, INK = (np.array(c) / 255 for c in ([255, 246, 230], [194, 58, 48], [74, 44, 34]))


def cloud(h, w, s, seed=0):
    """Smooth noise, roughly -1 to 1"""
    g = np.random.default_rng(seed).normal(size=(int(h / s) + 4, int(w / s) + 4))
    y, x = np.mgrid[0:h, 0:w]
    return map_coordinates(g, [y / s + 1, x / s + 1], order=3, mode='nearest')


def grain(h, w, seed=0):
    """Watercolour paper and grainy strokes: fine dots + fibres"""
    n = np.random.default_rng(seed).normal(size=(h, w))
    return .55 * blur(n, .6) * 1.6 + .5 * blur(n, (.5, 3)) * 2 + .5 * blur(n, (3, .5)) * 2


def save(name, rgb, a, size, q=88):
    im = np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)])
    im = Image.fromarray((im * 255 + .5).astype('u1'), 'RGBA').resize(size, Image.LANCZOS)
    im.save(OUT / name, quality=q, method=6)
    print(name, size, (OUT / name).stat().st_size // 1024, 'KB')


def over(rgb, a, back, ba):
    """Lays (rgb,a) over (back,ba)"""
    oa = a + ba * (1 - a)
    return (rgb * a[..., None] + back * (ba * (1 - a))[..., None]) / np.maximum(oa, 1e-4)[..., None], oa


# ------------------------------------------------------------ Knitted mitten
def mitten():
    H, W = 1000, 860
    y, x = np.mgrid[0:H, 0:W]
    px, py = (x - 455) / 400, (y - 470) / 400

    def cap(ax, ay, bx, by, ra, rb):
        t = np.clip(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
        return np.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)) - (ra + t * (rb - ra))

    def smin(a, b, k):
        h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
        return b + (a - b) * h - k * h * (1 - h)

    wob = cloud(H, W, 60, 1) * .008
    hand = cap(0, -.52, .02, .42, .40, .37) + wob
    thumb = cap(-.30, .26, -.66, -.10, .155, .165) + wob
    d = smin(hand, thumb, .07)
    qx, qy = np.abs(px - .02) - .40, np.abs(py - .84) - .13
    cuff = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - .075 + cloud(H, W, 26, 2) * .012

    def puff(d, r):
        t = np.clip(-d / r, 0, 1)
        return r * np.sqrt(np.maximum(1 - (1 - t) ** 2, 0))

    # Stitches: columns of V shapes
    sw, sh = .092, .080
    warp = cloud(H, W, 120, 3) * .010
    u = (px + warp) / sw
    c = np.floor(u)
    f = u - c
    v = py / sh + np.abs(f - .5) * 1.35
    r = np.floor(v)
    g = v - r
    leg = np.sin(np.pi * np.clip(f * 2 % 1, 0, 1)) ** .6 * np.sin(np.pi * g) ** .55   # Each leg of the V is one raised bean
    h = puff(d, .30) * 1.05 + leg * .030
    # Ribbed cuff: upright ribs
    rib = np.abs(np.sin((px + warp) * 34)) ** .7
    hc = puff(cuff, .13) * 1.1 + rib * .030 + cloud(H, W, 9, 4) * .004

    def light(h, amb=.50):
        gy, gx = np.gradient(blur(h, 1.4) * 400)
        n = np.sqrt(gx ** 2 + gy ** 2 + 1)
        k = (-gx * -.52 + -gy * -.62 + .59) / n
        return amb + (1 - amb) * np.clip(k, 0, 1.15) / .82

    # A cream heart knitted into the back of the hand
    heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
    hm = np.zeros((H, W))
    for j, row in enumerate(heart):
        for i, ch in enumerate(row):
            if ch == '#':
                hm[(c == i - 3) & (r == j - 5)] = 1
    red = np.array([.80, .20, .165]) * (1 + .07 * cloud(H, W, 70, 5) + .05 * cloud(H, W, 18, 6))[..., None]
    col = red + (np.array([.99, .93, .82]) - red) * hm[..., None]
    L = light(h)[..., None]
    shade = np.array([.42, .10, .16])
    body = col * L + (1 - np.clip(L, 0, 1)) * shade * .35
    body *= (.80 + .20 * np.clip(leg * 1.5, 0, 1))[..., None]
    body *= (1 - .30 * np.exp(-np.maximum(-d, 0) / .035))[..., None]                    # Darker around the edge, as if painted
    ab = np.clip(.5 - d * 200, 0, 1)
    Lc = light(hc, .62)[..., None]
    cc = np.array([.985, .945, .87]) * Lc + (1 - np.clip(Lc, 0, 1)) * np.array([.55, .45, .50]) * .5
    cc *= (1 - .20 * np.exp(-np.maximum(-cuff, 0) / .03))[..., None]
    ac = np.clip(.5 - cuff * 120 + cloud(H, W, 5, 8) * .5, 0, 1)
    body *= (1 - .35 * np.clip(blur(ac, 10), 0, 1) * (1 - ac))[..., None]
    rgb, a = over(cc, ac, body, ab)
    # Fuzzy edge: fine hairs
    fuzz = np.clip(blur(a, 5) * 2.2 * (np.random.default_rng(9).random((H, W)) > .72), 0, 1)
    fuzz = blur(fuzz, .8) * .55 * (1 - a)
    rgb, a = over(rgb, a, np.where((cuff < .06)[..., None], CREAM, np.array([.80, .28, .24])), fuzz)
    rgb = rgb * (1 + .055 * grain(H, W, 10))[..., None]
    sh_ = np.maximum(blur(np.roll(a, (34, 22), (0, 1)), 20) * .46, blur(a, 13) * .5)      # The shadow is part of the picture, with some right along the edge, so it reads on the red stocking too
    rgb, a = over(rgb, a, np.full((H, W, 3), [.03, .06, .18]), sh_)
    # Leans a little to the left, like a right hand reaching in
    im = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)]) * 255).astype('u1'), 'RGBA').rotate(24, Image.BICUBIC, expand=True)
    im = im.crop(im.getbbox())
    k = 300 / im.width
    im = im.resize((300, round(im.height * k)), Image.LANCZOS)
    im.save(OUT / 'mitten.webp', quality=88, method=6)
    print('mitten', im.size, (OUT / 'mitten.webp').stat().st_size // 1024, 'KB')


# ------------------------------------------------------------ Paper
def paper(h, w, seed, tone=(.972, .938, .872)):
    c = np.ones((h, w, 3)) * tone
    c *= (1 + .007 * cloud(h, w, 120, seed) + .006 * cloud(h, w, 22, seed + 1) + .024 * grain(h, w, seed + 2))[..., None]
    c *= 1 - np.array([.0, .008, .022]) * np.clip(cloud(h, w, 150, seed + 3), 0, 2)[..., None]
    return c


def sheet(mask, col, name, size, lift=10):
    """Gives a sheet of paper a darker edge and a shadow"""
    h, w = mask.shape
    d = edt(mask > .5)
    col = col * (1 - .16 * np.exp(-d / 5) - .05 * np.exp(-d / 26))[..., None]
    a = blur(mask.astype(float), 1.1)
    sh = blur(np.roll(a, lift, 0), lift) * .45
    save(name, *over(col, a, np.full((h, w, 3), [.03, .07, .20]), sh), size)


def slip():
    H, W, m = 300, 1440, 36
    y, x = np.mgrid[0:H, 0:W]
    wob = cloud(H, W, 70, 20) * 3.2 + cloud(H, W, 14, 21) * 1.1
    r = 44
    qx, qy = np.abs(x - W / 2) - (W / 2 - m - r), np.abs(y - H / 2 - 12) - (H / 2 - m - 12 - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r + wob
    sheet(d < 0, paper(H, W, 30, (.945, .892, .795)), 'slip.webp', (1080, 225))
    # The small corner on top that points at the toy while it speaks. A separate picture tucked behind the note, so it can retract for the receipt
    H, W = 208, 278
    y, x = np.mgrid[0:H, 0:W]
    tail = np.maximum(np.abs(x - 124 - (y - 20) * .1) - (y - 20) * .64, y - H + 14)
    sheet(tail + cloud(H, W, 40, 22) * 2 + cloud(H, W, 9, 23) * 1.6 < 0, paper(H, W, 34, (.945, .892, .795)), 'slip-tail.webp', (104, 78), 3)


def receipt():
    H, W, m = 1240, 860, 34
    y, x = np.mgrid[0:H, 0:W]
    tooth = np.abs(((x - m) / 24) % 1 - .5) * 2 * 13
    wob = cloud(H, W, 200, 40) * 3
    mask = (x > m + wob) & (x < W - m + wob) & (y > m + tooth) & (y < H - m - 8 - tooth)
    col = paper(H, W, 44, (.992, .962, .902))
    fold = np.exp(-((y - H * .5 - wob * 2) / 5) ** 2)
    col = col * (1 - .05 * fold + .02 * np.exp(-((y - H * .5 + 9) / 9) ** 2))[..., None]
    sheet(mask, col, 'receipt.webp', (645, 930), 12)


def stamp():
    S = 560
    im = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(im)
    d.ellipse([28, 28, S - 28, S - 28], outline=255, width=20)
    d.ellipse([64, 64, S - 64, S - 64], outline=255, width=6)
    f = ImageFont.truetype(str(FONT), 200)
    d.text((S / 2, S / 2 - 4), '捏透', font=f, fill=255, anchor='mm')
    s = ImageFont.truetype(str(FONT), 58)
    d.text((S / 2, 142), '圣诞解压', font=s, fill=255, anchor='mm')
    d.text((S / 2, S - 142), '不退不换', font=s, fill=255, anchor='mm')
    a = np.asarray(im) / 255
    a = map_coordinates(a, np.mgrid[0:S, 0:S] + np.array([cloud(S, S, 12, 50), cloud(S, S, 12, 51)]) * .7, order=1)
    ink = np.clip(1.02 + .16 * cloud(S, S, 60, 52) + .30 * grain(S, S, 53), 0, 1)            # Uneven ink
    save('stamp.webp', np.ones((S, S, 3)) * RED * (1 + .05 * cloud(S, S, 40, 55))[..., None], blur(a * ink, .5), (240, 240))


# ------------------------------------------------------------ Scraps (one long strip, 8 cells)
def bits():
    S, n = 160, 8
    pal = [[194, 58, 48], [96, 150, 206], [47, 93, 70], [236, 150, 174], [255, 246, 230], [64, 124, 92], [143, 196, 225], [194, 58, 48]]
    rgb, al = np.zeros((S, S * n, 3)), np.zeros((S, S * n))
    y, x = np.mgrid[0:S, 0:S]
    X, Y = (x - S / 2) / (S / 2), (y - S / 2) / (S / 2)
    for i in range(n):
        th, rr = np.arctan2(Y, X), np.hypot(X, Y)
        w = cloud(S, S, 24, 60 + i) * .05
        if i == 4:         # Snowflake
            k = np.abs(((th / (np.pi / 3)) + .5) % 1 - .5) * np.pi / 3
            m = ((rr * np.sin(k) < .075 + w * .4) & (rr < .86)) | ((np.abs(rr * np.cos(k) - .52 - rr * np.sin(k) * .9) < .07) & (rr * np.sin(k) < .25))
        elif i == 7:         # Small heart
            q = X * 1.25
            m = (q ** 2 + (-Y * 1.25 + .15 - np.abs(q) ** .7 * .55) ** 2) < .62 + w
        else:                # Irregular scrap of paper
            q = np.random.default_rng(i)
            A = np.sort(q.uniform(0, 1.2, 4) + np.arange(4) * np.pi / 2)
            P = np.stack([np.cos(A), np.sin(A)], 1) * q.uniform(.62, .92, 4)[:, None]
            m = np.ones((S, S), bool)
            for k in range(4):
                (ax, ay), (bx, by) = P[k], P[(k + 1) % 4]
                m &= (bx - ax) * (Y - ay) - (by - ay) * (X - ax) > w * .7
        e = edt(m)
        c = np.array(pal[i]) / 255 * (1 + .10 * cloud(S, S, 40, 80 + i) + .10 * grain(S, S, 90 + i) - .25 * np.exp(-e / 5))[..., None]
        rgb[:, i * S:(i + 1) * S], al[:, i * S:(i + 1) * S] = c, blur(m.astype(float), 1)
    save('bits.webp', rgb, al, (56 * n, 56))


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    mitten(); slip(); receipt(); stamp(); bits()
