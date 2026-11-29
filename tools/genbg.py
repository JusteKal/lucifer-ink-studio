"""Génère des fonds 'mur de plâtre + ombres végétales + lumière chaude'."""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1200, 2000
OUT = sys.argv[1]


def noise(seed, octaves=((6, 1.0), (14, .5), (40, .25), (120, .12), (360, .06))):
    rng = np.random.default_rng(seed)
    acc = np.zeros((H, W), np.float32)
    for cells, amp in octaves:
        small = rng.random((max(2, int(cells * H / W)), cells)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        acc += amp * (np.asarray(im, np.float32) / 255 - .5)
    return acc


def cracks(seed, n=70):
    rng = random.Random(seed)
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        ang = rng.uniform(0, 2 * math.pi)
        for _ in range(rng.randint(15, 70)):
            ang += rng.uniform(-.7, .7)
            l = rng.uniform(4, 16)
            nx, ny = x + math.cos(ang) * l, y + math.sin(ang) * l
            d.line([(x, y), (nx, ny)], fill=rng.randint(140, 255), width=rng.choice((1, 1, 2)))
            x, y = nx, ny
            if rng.random() < .08:  # branche
                ang += rng.choice((-1, 1)) * rng.uniform(.8, 1.4)
    return np.asarray(im, np.float32) / 255


def plaster(seed):
    h = noise(seed)
    # plaques irrégulières (relief type enduit)
    blobs = noise(seed + 7, ((3, 1), (9, .6), (25, .3)))
    h += np.clip(blobs * 3, -.4, .4) * .6
    c = cracks(seed)
    h -= c * .35
    gy, gx = np.gradient(np.asarray(Image.fromarray(((h - h.min()) / np.ptp(h) * 255).astype(np.uint8))
                         .filter(ImageFilter.GaussianBlur(1.2)), np.float32))
    shade = (-gx * .7 - gy * .7) / 18  # lumière venant du haut-gauche
    return np.clip(shade, -1, 1), c


def light_mask(cx, cy, rx, ry, rot, soft):
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    # faisceau : ellipse tournée
    pts = []
    for i in range(120):
        t = 2 * math.pi * i / 120
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
    d.polygon(pts, fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(soft)), np.float32) / 255


def frond(d, x0, y0, ang, length, seed, leaf_len=(120, 260), curl=.4):
    """Palme : nervure courbe + folioles fines."""
    rng = random.Random(seed)
    pts = []
    a = ang
    x, y = x0, y0
    steps = 40
    for i in range(steps):
        pts.append((x, y))
        a += curl / steps
        x += math.cos(a) * length / steps
        y += math.sin(a) * length / steps
    d.line(pts, fill=255, width=10)
    for i, (px, py) in enumerate(pts[3:], 3):
        t = i / steps
        tan = math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])
        for side in (-1, 1):
            la = tan + side * rng.uniform(.5, .9)
            ll = rng.uniform(*leaf_len) * (1 - t * .7)
            w = max(4, 18 * (1 - t))
            ex, ey = px + math.cos(la) * ll, py + math.sin(la) * ll
            nx, ny = -math.sin(la) * w / 2, math.cos(la) * w / 2
            d.polygon([(px + nx, py + ny), (ex, ey), (px - nx, py - ny)], fill=255)


def monstera(d, cx, cy, r, rot, seed):
    rng = random.Random(seed)
    # feuille en coeur avec fentes
    pts = []
    for i in range(80):
        t = 2 * math.pi * i / 80
        rr = r * (1 - .25 * abs(math.sin(t / 2)) ** 3)
        pts.append((cx + rr * math.cos(t + rot) * .85, cy + rr * math.sin(t + rot)))
    d.polygon(pts, fill=255)
    for k in range(-5, 6):
        if k == 0:
            continue
        a = rot + k * .32 + rng.uniform(-.05, .05)
        r0 = r * rng.uniform(.35, .55)
        x1, y1 = cx + r0 * math.cos(a) * .85, cy + r0 * math.sin(a)
        x2, y2 = cx + r * 1.1 * math.cos(a) * .85, cy + r * 1.1 * math.sin(a)
        d.line([(x1, y1), (x2, y2)], fill=0, width=int(r * .07))
        if rng.random() < .5:
            hx, hy = cx + r * .3 * math.cos(a) * .85, cy + r * .3 * math.sin(a)
            d.ellipse([hx - r * .04, hy - r * .06, hx + r * .04, hy + r * .06], fill=0)
    d.line([(cx, cy), (cx + math.cos(rot + math.pi) * r * 2.2, cy + math.sin(rot + math.pi) * r * 2.2)], fill=255, width=14)


def shadows(kind, seed):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    rng = random.Random(seed)
    if kind == "palm":
        for i in range(8):
            frond(d, rng.uniform(-200, 150), rng.uniform(-100, H), rng.uniform(-.6, .9), rng.uniform(800, 1300), seed + i,
                  curl=rng.uniform(.2, .8))
    elif kind == "palm-right":
        for i in range(8):
            frond(d, W + rng.uniform(-100, 200), rng.uniform(-100, H), math.pi + rng.uniform(-.8, .6), rng.uniform(800, 1300),
                  seed + i, curl=-rng.uniform(.2, .8))
    elif kind == "monstera":
        for i in range(3):
            monstera(d, rng.uniform(-50, 350), rng.uniform(200, H - 200), rng.uniform(260, 420), rng.uniform(-.6, .6), seed + i)
        frond(d, -150, H * .8, -.5, 900, seed + 9)
    elif kind == "blinds":
        for i in range(-30, 40):
            y = i * 70
            d.polygon([(0, y), (W, y - 500), (W, y - 500 + 34), (0, y + 34)], fill=255)
    elif kind == "top":
        for i in range(9):
            frond(d, rng.uniform(0, W), -150, math.pi / 2 + rng.uniform(-.9, .9), rng.uniform(700, 1100), seed + i,
                  curl=rng.uniform(-.5, .5))
    return m


def render(name, seed, kind, light, blur=22, warmth=1.0, lit=1.0, mirror=False):
    shade, crack = plaster(seed)
    L = light_mask(*light)
    sh = np.asarray(shadows(kind, seed).filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255 if kind else 0
    lum = 0.03 + 0.85 * L * (1 - .92 * sh) * lit
    lum = lum * (1 + shade * (0.55 + .9 * L)) - crack * .05 * (0.4 + L)
    yy, xx = np.mgrid[0:H, 0:W]
    vig = 1 - .55 * (((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2) * 1.6
    lum = np.clip(lum * vig, 0, 1.2)
    lo = np.array([14, 11, 9], np.float32)
    hi = np.array([235, 172, 118], np.float32) * np.array([1, 1/warmth**.3, 1/warmth], np.float32)
    g = lum[..., None] ** 1.9
    rgb = lo + (hi - lo) * g
    rgb += np.random.default_rng(seed).normal(0, 3.2, rgb.shape)
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if mirror:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im.save(f"{OUT}/{name}.jpg", quality=90)
    print("ok", name)


render("02-palmes-droite", 11, "palm-right", (W * .6, H * .4, 380, 1100, -.35, 140), blur=14)
render("03-monstera", 23, "monstera", (W * .35, H * .38, 400, 1050, .3, 150), blur=12)
render("04-persiennes", 31, "blinds", (W * .45, H * .42, 380, 1100, .4, 160), blur=8)
render("05-feuillage-haut", 47, "top", (W * .5, H * .28, 440, 760, 0, 170), blur=18)
render("06-mur-nu", 53, None, (W * .35, H * .3, 340, 1000, .45, 190))
render("07-braise", 61, "palm", (W * .55, H * .6, 360, 700, -.3, 170), blur=16, lit=.8, warmth=1.25)
