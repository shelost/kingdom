"""
Height maps for the Baekje tiles and bricks (scripts/blender/baekjetile.py and the baekje-*.py builders):
the moulded pictures of the Oe-ri bricks, the faces of the beast and ghost tiles, the stamps and the
incised words, and the surface patterns of the plain roof tiles. White is high, black the ground.

Runs under the system Python with Pillow (Blender's own Python has no Pillow), and only draws:
    python3 -I scripts/blender/baekje_tile_art.py <out dir> [name ...]
writes <out dir>/<name>.png (8-bit grey, 1024 square unless the name says otherwise).

Every line drawn here is a READING after photographs of the pieces (Buyeo, Gongju and Iksan National
Museums; National Museum of Korea): the layout of each picture is the record's, the strokes are ours.
"""
import math
import os
import random
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

S = 1024
SONG = ('/System/Library/Fonts/Supplemental/Songti.ttc', 7)       # Songti TC Regular
HEI = '/System/Library/Fonts/STHeiti Light.ttc'


# ------------------------------------------------------------------ drawing helpers


def new(size=S):
    return Image.new('L', (size, size) if isinstance(size, int) else size, 0)


def blur(im, r):
    return im.filter(ImageFilter.GaussianBlur(r)) if r > 0 else im


def scale(im, f):
    return im.point(lambda v: int(min(255, v * f)))


def lighter(a, b):
    return ImageChops.lighter(a, b)


def add(a, b):
    return ImageChops.add(a, b)


def sub(a, b):
    return ImageChops.subtract(a, b)


def dome(mask, n=6, step=3, soft=2.0):
    """A shape raised as a cushion: its edges low, its middle high (stacked erosions, then softened)."""
    acc = new(mask.size)
    m = mask
    for i in range(n):
        acc = add(acc, scale(m, 1.0 / n))
        m = m.filter(ImageFilter.MinFilter(2 * step + 1))
    return blur(acc, soft)


def P(x, y, size=S):
    """Unit coordinates (0..1, y down) to pixels."""
    return (x * size, y * size)


def circle(d, cx, cy, r, fill=255, size=S, width=0):
    box = [(cx - r) * size, (cy - r) * size, (cx + r) * size, (cy + r) * size]
    if width:
        d.ellipse(box, outline=fill, width=max(1, int(width * size)))
    else:
        d.ellipse(box, fill=fill)


def poly(d, pts, fill=255, size=S):
    d.polygon([P(x, y, size) for x, y in pts], fill=fill)


def line(d, pts, w, fill=255, size=S):
    px = [P(x, y, size) for x, y in pts]
    d.line(px, fill=fill, width=max(1, int(w * size)), joint='curve')
    r = w * size / 2
    for (x, y) in (px[0], px[-1]):
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def bez(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        e = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
    return out


def tube(d, pts, r0, r1, fill=255, size=S):
    """A body along a path, its radius running from r0 to r1."""
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        r = r0 + (r1 - r0) * i / max(1, n - 1)
        circle(d, x, y, r, fill, size)


def spiral(cx, cy, r0, r1, turns, a0=0.0, n=60, sense=1):
    return [(cx + (r0 + (r1 - r0) * i / n) * math.cos(a0 + sense * 2 * math.pi * turns * i / n),
             cy + (r0 + (r1 - r0) * i / n) * math.sin(a0 + sense * 2 * math.pi * turns * i / n)) for i in range(n + 1)]


def text(im, s, cx, cy, h, fill=255, vertical=True, font=SONG, size=S, spacing=1.05):
    """Characters set in a column (or a row), centred at cx, cy, each about h high."""
    f = ImageFont.truetype(font[0], int(h * size), index=font[1])
    d = ImageDraw.Draw(im)
    n = len(s)
    for i, ch in enumerate(s):
        off = (i - (n - 1) / 2) * h * spacing
        x, y = (cx, cy + off) if vertical else (cx + off, cy)
        d.text(P(x, y, size), ch, fill=fill, font=f, anchor='mm')


def bead_ring(d, cx, cy, R, n, br, a0=0.0, a1=2 * math.pi, closed=True):
    k = n if closed else n + 1
    for i in range(k):
        a = a0 + (a1 - a0) * i / n
        circle(d, cx + R * math.cos(a), cy + R * math.sin(a), br)


def save(im, out, name):
    im.save(os.path.join(out, name + '.png'))


# ------------------------------------------------------------------ the Oe-ri bricks (부여 외리 문양전)


def frame(im, w=0.035, h=150):
    """The plain raised frame round the landscape and ghost bricks."""
    m = new()
    d = ImageDraw.Draw(m)
    d.rectangle([0, 0, S, S], fill=255)
    d.rectangle([w * S, w * S, (1 - w) * S, (1 - w) * S], fill=0)
    return lighter(im, scale(dome(m, 3, 3, 1.5), h / 255))


def bead_border(im, h=150, corners=True):
    """A band of beads between two raised lines, and (corners) a quarter of a four-petalled flower in each
    corner, so that four bricks laid together make one flower: the lotus and cloud bricks."""
    m = new()
    d = ImageDraw.Draw(m)
    for inset, wd in ((0.022, 0.014), (0.088, 0.012)):
        d.rectangle([inset * S, inset * S, (1 - inset) * S, (1 - inset) * S], outline=255, width=int(wd * S))
    beads = new()
    db = ImageDraw.Draw(beads)
    nb = 19
    for k in range(nb + 1):
        t = 0.11 + 0.78 * k / nb
        for (x, y) in ((t, 0.055), (t, 0.945), (0.055, t), (0.945, t)):
            circle(db, x, y, 0.0125)
    im = lighter(im, scale(blur(m, 1.2), h / 255))
    im = lighter(im, scale(dome(beads, 4, 2, 1.0), h * 1.05 / 255))
    if corners:
        f = new()
        df = ImageDraw.Draw(f)
        for (cx, cy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
            for k in range(4):
                a = math.pi / 4 + k * math.pi / 2
                ex, ey = cx + 0.05 * math.cos(a), cy + 0.05 * math.sin(a)
                df.ellipse([(ex - 0.045) * S, (ey - 0.03) * S, (ex + 0.045) * S, (ey + 0.03) * S], fill=255)
            circle(df, cx, cy, 0.022)
        # the flower sits under the corner beads: clear the band where it lies
        clear = new()
        dc = ImageDraw.Draw(clear)
        for (cx, cy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
            circle(dc, cx, cy, 0.105)
        im = sub(im, clear)
        im = lighter(im, scale(dome(f, 4, 3, 1.2), h / 255))
    return im


def bead_circle(im, cx=0.5, cy=0.5, R=0.43, n=44, h=160, corner_arcs=True):
    """The big ring of pearls (반룡문전, 봉황문전), and a quarter-ring in each corner."""
    m = new()
    d = ImageDraw.Draw(m)
    bead_ring(d, cx, cy, R, n, 0.0115)
    if corner_arcs:
        for (x, y, a0) in ((0, 0, 0), (1, 0, math.pi / 2), (1, 1, math.pi), (0, 1, 1.5 * math.pi)):
            bead_ring(d, x, y, 0.1, 6, 0.0095, a0, a0 + math.pi / 2, closed=False)
    lines = new()
    dl = ImageDraw.Draw(lines)
    for rr in (R - 0.02, R + 0.02):
        circle(dl, cx, cy, rr, width=0.006)
    im = lighter(im, scale(blur(lines, 1.0), h * 0.7 / 255))
    return lighter(im, scale(dome(m, 4, 2, 1.0), h / 255))


def mound(m, inc, cx, by, w, h):
    """A rounded hill of three lobes, the middle one highest, ridged inside with scallop lines (the
    landscape bricks' hills): m takes the shape, inc the incised lines."""
    d = ImageDraw.Draw(m)
    di = ImageDraw.Draw(inc)
    lobes = ((cx - w * 0.3, h * 0.72, w * 0.27), (cx + w * 0.3, h * 0.72, w * 0.27), (cx, h, w * 0.34))
    for (x, hh, r) in lobes:
        d.pieslice([(x - r) * S, (by - hh) * S, (x + r) * S, (by - hh + 2 * r * 1.2) * S], 180, 360, fill=255)
        d.rectangle([(x - r) * S, (by - hh + r * 1.2) * S, (x + r) * S, by * S], fill=255)
        for k in range(1, 4):
            rk = r * (1 - k * 0.22)
            di.arc([(x - rk) * S, (by - hh + (r - rk) * 1.25) * S, (x + rk) * S, (by - hh + (r - rk) * 1.25 + 2 * rk * 1.2) * S], 195, 345,
                   fill=255, width=max(2, int(0.004 * S)))
    return [(x, by - hh) for (x, hh, r) in lobes]


def pine(d, x, y, s):
    """A pine on a crest: a trunk and four tiers of needles, as the bricks draw them."""
    line(d, [(x, y), (x, y - s)], 0.006)
    for k in range(4):
        ty = y - s * (0.25 + 0.22 * k)
        wd = s * (0.42 - 0.08 * k)
        poly(d, [(x - wd, ty + s * 0.05), (x + wd, ty + s * 0.05), (x, ty - s * 0.14)])


def cloud(d, cx, cy, s, sense=1):
    """A scrolling cloud: a curl with a trailing tail."""
    pts = spiral(cx, cy, 0.0, s, 1.15, 0, 40, sense)
    line(d, pts, s * 0.32)
    tail = bez(pts[-1], (pts[-1][0] - sense * s * 1.2, pts[-1][1] + s * 0.2), (pts[-1][0] - sense * s * 2.2, pts[-1][1] - s * 0.6),
               (pts[-1][0] - sense * s * 3.2, pts[-1][1] - s * 0.1), 16)
    for i, (x, y) in enumerate(tail):
        circle(d, x, y, s * 0.16 * (1 - i / len(tail)) + 0.002)


def waves(d, y0, y1, rows=3, k=9, amp=0.012):
    for r in range(rows):
        y = y0 + (y1 - y0) * (r + 0.5) / rows
        pts = [(0.03 + 0.94 * i / 120, y + amp * math.sin(2 * math.pi * k * i / 120 + r)) for i in range(121)]
        line(d, pts, 0.007)


def rocks(d, x0, x1, by, n, h, rnd):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n + rnd.uniform(-0.01, 0.01)
        hh = h * rnd.uniform(0.6, 1.0)
        poly(d, [(x - 0.03, by), (x - 0.006, by - hh), (x + 0.004, by - hh * 0.92), (x + 0.03, by)])


def building(d, inc, x, y, s):
    """A tile-roofed hall on the slope: the roof with its ridge and two chimi, posts, a stair."""
    w = s
    poly(d, [(x - w * 0.62, y - s * 0.36), (x + w * 0.62, y - s * 0.36), (x + w * 0.45, y - s * 0.62), (x - w * 0.45, y - s * 0.62)])
    poly(d, [(x - w * 0.5, y - s * 0.62), (x - w * 0.56, y - s * 0.78), (x - w * 0.44, y - s * 0.64)])
    poly(d, [(x + w * 0.5, y - s * 0.62), (x + w * 0.56, y - s * 0.78), (x + w * 0.44, y - s * 0.64)])
    d.rectangle([(x - w * 0.4) * S, (y - s * 0.36) * S, (x + w * 0.4) * S, y * S], fill=170)
    di = ImageDraw.Draw(inc)
    for k in range(4):
        xx = x - w * 0.3 + k * w * 0.2
        di.line([(xx * S, (y - s * 0.34) * S), (xx * S, y * S)], fill=255, width=3)
    for k in range(6):
        xx = x - w * 0.55 + k * w * 0.22
        di.line([(xx * S, (y - s * 0.38) * S), ((xx + w * 0.03) * S, (y - s * 0.6) * S)], fill=255, width=2)


def monk(d, x, y, s):
    """A small walking figure in a robe, staff in hand."""
    circle(d, x, y - s * 0.9, s * 0.11)
    poly(d, [(x - s * 0.12, y - s * 0.78), (x + s * 0.14, y - s * 0.78), (x + s * 0.26, y), (x - s * 0.22, y)])
    line(d, [(x + s * 0.3, y - s * 1.05), (x + s * 0.36, y)], 0.004)


def landscape_base(im, rnd, peaks_top=0.25, keep_centre=False):
    """The shared landscape: water and rocks below, three ranks of hills with pines, clouds above. The
    ranks are laid back to front, each nearer rank hiding the foot of the one behind it."""
    ranks = ((0.5, 0.2, (0.17, 0.5, 0.83), 0.3), (0.7, 0.21, (0.3, 0.7), 0.34), (0.9, 0.22, (0.14, 0.5, 0.86), 0.33))
    crests = []
    for (by, h, xs, w) in ranks:
        hills = new()
        inc = new()
        for x in xs:
            if keep_centre and abs(x - 0.5) < 0.05 and by < 0.6:
                continue
            crests += mound(hills, inc, x + rnd.uniform(-0.02, 0.02), by, w * rnd.uniform(0.92, 1.08), h * rnd.uniform(0.9, 1.1))
        hh = sub(scale(dome(hills, 6, 3, 2.0), 170 / 255), scale(blur(inc, 1.2), 70 / 255))
        im = Image.composite(hh, im, blur(hills, 1.0))
        tr = new()
        dt = ImageDraw.Draw(tr)
        for (x, y) in crests[-len(xs) * 3:]:
            if keep_centre and abs(x - 0.5) < 0.06 and y < 0.4:
                continue
            pine(dt, x, y + 0.004, 0.06 * rnd.uniform(0.8, 1.15))
            if rnd.random() < 0.7:
                pine(dt, x - 0.04, y + 0.02, 0.045)
            if rnd.random() < 0.7:
                pine(dt, x + 0.04, y + 0.02, 0.045)
        im = lighter(im, scale(dome(tr, 2, 2, 1.0), 200 / 255))
    w = new()
    dw = ImageDraw.Draw(w)
    waves(dw, 0.9, 0.96, 2, 10, 0.006)
    rocks(dw, 0.05, 0.3, 0.93, 4, 0.06, rnd)
    rocks(dw, 0.72, 0.95, 0.93, 3, 0.07, rnd)
    im = lighter(im, scale(dome(w, 3, 2, 1.2), 150 / 255))
    return im


def brick_landscape(out):
    """산경문전 (山景文塼): water and rocks, three ranks of hills with pines, clouds, a hall, a monk."""
    rnd = random.Random(343)
    im = landscape_base(new(), rnd)
    c = new()
    dc = ImageDraw.Draw(c)
    for (x, y, s, sn) in ((0.22, 0.1, 0.034, 1), (0.52, 0.08, 0.036, -1), (0.8, 0.11, 0.032, 1)):
        cloud(dc, x, y, s, sn)
    im = lighter(im, scale(dome(c, 3, 2, 1.0), 170 / 255))
    b = new()
    inc = new()
    building(ImageDraw.Draw(b), inc, 0.5, 0.64, 0.12)
    im = lighter(im, scale(dome(b, 3, 2, 1.0), 220 / 255))
    im = sub(im, scale(inc, 80 / 255))
    f = new()
    monk(ImageDraw.Draw(f), 0.7, 0.83, 0.075)
    im = lighter(im, scale(dome(f, 2, 2, 0.8), 215 / 255))
    save(frame(im), out, 'oeri-landscape')


def phoenix(d, inc, cx, cy, s, standing=True, face=1):
    """A phoenix in profile, rooster-like: crest, hooked beak, wings raised, the long tail in curls."""
    f = face
    # body
    d.ellipse([(cx - s * 0.32) * S, (cy - s * 0.2) * S, (cx + s * 0.32) * S, (cy + s * 0.22) * S], fill=255)
    # neck and head
    neck = bez((cx + f * s * 0.18, cy - s * 0.05), (cx + f * s * 0.42, cy - s * 0.2), (cx + f * s * 0.2, cy - s * 0.45), (cx + f * s * 0.36, cy - s * 0.62), 20)
    tube(d, neck, s * 0.11, s * 0.065)
    hx, hy = neck[-1]
    circle(d, hx, hy, s * 0.085)
    poly(d, [(hx + f * s * 0.06, hy - s * 0.03), (hx + f * s * 0.2, hy + s * 0.02), (hx + f * s * 0.06, hy + s * 0.04)])
    for k in range(3):
        line(d, bez((hx, hy - s * 0.06), (hx - f * s * 0.05, hy - s * 0.18), (hx - f * s * (0.12 + 0.06 * k), hy - s * 0.2), (hx - f * s * (0.2 + 0.08 * k), hy - s * (0.12 - 0.05 * k)), 10), s * 0.03)
    # wattle
    circle(d, hx + f * s * 0.07, hy + s * 0.09, s * 0.035)
    # wing raised behind, a fan of long feathers
    for k in range(6):
        a = math.radians(-60 - 14 * k) if f > 0 else math.radians(-120 + 14 * k)
        x0, y0 = cx - f * s * 0.02, cy - s * 0.08
        line(d, [(x0, y0), (x0 + s * 0.62 * math.cos(a), y0 + s * 0.62 * math.sin(a))], s * 0.07)
    # tail: three long feathers sweeping back and up into curls
    for k in range(3):
        t0 = (cx - f * s * 0.28, cy + s * 0.02)
        pts = bez(t0, (cx - f * s * (0.7 + 0.1 * k), cy + s * (0.2 - 0.1 * k)), (cx - f * s * (0.85 + 0.05 * k), cy - s * (0.5 + 0.15 * k)), (cx - f * s * (0.55 + 0.08 * k), cy - s * (0.55 + 0.2 * k)), 24)
        tube(d, pts, s * 0.07, s * 0.03)
        ex, ey = pts[-1]
        tube(d, spiral(ex + f * s * 0.07, ey, s * 0.07, 0.0, 0.8, math.pi if f > 0 else 0, 14, -f), s * 0.03, s * 0.015)
    if standing:
        for dx in (-0.06, 0.08):
            line(d, [(cx + f * s * dx, cy + s * 0.18), (cx + f * s * (dx + 0.02), cy + s * 0.48)], s * 0.035)
            for a in (-0.5, 0, 0.5):
                line(d, [(cx + f * s * (dx + 0.02), cy + s * 0.48), (cx + f * s * (dx + 0.02) + s * 0.1 * math.sin(a + 0.4 * f), cy + s * 0.5 + s * 0.02)], s * 0.02)
    di = ImageDraw.Draw(inc)
    for k in range(5):
        y = cy - s * 0.1 + k * s * 0.06
        di.arc([(cx - s * 0.25) * S, (y - s * 0.05) * S, (cx + s * 0.1) * S, (y + s * 0.05) * S], 20, 160, fill=255, width=2)


def brick_phoenix_landscape(out):
    """산수봉황문전: the landscape, and on the central peak a great phoenix with its wings spread."""
    rnd = random.Random(7)
    im = landscape_base(new(), rnd, keep_centre=True)
    pk = new()
    inc = new()
    mound(pk, inc, 0.5, 0.56, 0.24, 0.24)
    im = lighter(im, scale(dome(pk, 6, 3, 2.0), 175 / 255))
    im = sub(im, scale(blur(inc, 1.2), 60 / 255))
    p = new()
    pinc = new()
    phoenix(ImageDraw.Draw(p), pinc, 0.5, 0.2, 0.26, True, 1)
    im = lighter(im, scale(dome(p, 4, 2, 1.0), 230 / 255))
    im = sub(im, scale(pinc, 60 / 255))
    b = new()
    inc2 = new()
    building(ImageDraw.Draw(b), inc2, 0.22, 0.76, 0.09)
    im = lighter(im, scale(dome(b, 3, 2, 1.0), 215 / 255))
    # the flagpole support on its base
    fp = new()
    df = ImageDraw.Draw(fp)
    df.rectangle([0.76 * S, 0.6 * S, 0.78 * S, 0.76 * S], fill=255)
    df.rectangle([0.8 * S, 0.6 * S, 0.82 * S, 0.76 * S], fill=255)
    df.rectangle([0.74 * S, 0.76 * S, 0.84 * S, 0.785 * S], fill=255)
    im = lighter(im, scale(dome(fp, 2, 2, 0.8), 210 / 255))
    save(frame(im), out, 'oeri-phoenix-landscape')


def ghost(d, inc, cx, cy, s):
    """The ghost (귀형): a frontal standing demon, the head too big for its body, glaring eyes, fangs,
    a flame-like mane at the shoulders, a ringed belt with long pendants, legs spread, clawed hands."""
    hx, hy = cx, cy - s * 0.42
    # mane
    for k in range(13):
        a = math.radians(200 + k * 11.5)
        line(d, [(hx, hy + s * 0.05), (hx + s * 0.42 * math.cos(a), hy + s * 0.05 + s * 0.36 * math.sin(a))], s * 0.05)
    for k in range(5):
        for sx in (-1, 1):
            line(d, [(hx + sx * s * 0.18, hy + s * 0.12 + k * s * 0.05), (hx + sx * s * (0.42 + 0.02 * k), hy + s * (0.05 + 0.08 * k))], s * 0.04)
    # head
    d.ellipse([(hx - s * 0.24) * S, (hy - s * 0.24) * S, (hx + s * 0.24) * S, (hy + s * 0.22) * S], fill=255)
    # body, belt, legs
    poly(d, [(cx - s * 0.26, cy - s * 0.24), (cx + s * 0.26, cy - s * 0.24), (cx + s * 0.2, cy + s * 0.1), (cx - s * 0.2, cy + s * 0.1)])
    d.rectangle([(cx - s * 0.2) * S, (cy + s * 0.08) * S, (cx + s * 0.2) * S, (cy + s * 0.14) * S], fill=255)
    for sx in (-1, 1):
        line(d, [(cx + sx * s * 0.1, cy + s * 0.12), (cx + sx * s * 0.26, cy + s * 0.32), (cx + sx * s * 0.24, cy + s * 0.5)], s * 0.14)
        for k in range(3):
            line(d, [(cx + sx * s * 0.24, cy + s * 0.5), (cx + sx * s * (0.2 + 0.07 * k), cy + s * 0.58)], s * 0.025)
        # arms bent out, hands on the hips, claws
        line(d, [(cx + sx * s * 0.18, cy - s * 0.18), (cx + sx * s * 0.42, cy - s * 0.04), (cx + sx * s * 0.3, cy + s * 0.1)], s * 0.12)
        for k in range(3):
            line(d, [(cx + sx * s * 0.3, cy + s * 0.1), (cx + sx * s * (0.36 + 0.04 * k), cy + s * (0.18 + 0.02 * k))], s * 0.022)
    # pendants from the belt
    for dx in (-0.12, 0, 0.12):
        line(d, [(cx + s * dx, cy + s * 0.14), (cx + s * dx, cy + s * 0.45)], s * 0.035)
        circle(d, cx + s * dx, cy + s * 0.47, s * 0.03)
    di = ImageDraw.Draw(inc)
    # eye sockets, brows, the mouth with fangs (incised into the head)
    for sx in (-1, 1):
        ex, ey = hx + sx * s * 0.1, hy - s * 0.04
        di.ellipse([(ex - s * 0.055) * S, (ey - s * 0.045) * S, (ex + s * 0.055) * S, (ey + s * 0.045) * S], outline=255, width=max(2, int(s * 0.018 * S)))
        di.line([((ex - sx * s * 0.07) * S, (ey - s * 0.07) * S), ((ex + sx * s * 0.08) * S, (ey - s * 0.11) * S)], fill=255, width=max(2, int(s * 0.02 * S)))
    di.rectangle([(hx - s * 0.13) * S, (hy + s * 0.08) * S, (hx + s * 0.13) * S, (hy + s * 0.15) * S], fill=255)
    di.ellipse([(hx - s * 0.04) * S, (hy) * S, (hx + s * 0.04) * S, (hy + s * 0.05) * S], outline=255, width=2)
    for k in range(4):
        di.line([((cx - s * 0.18) * S, (cy - s * 0.15 + k * s * 0.06) * S), ((cx + s * 0.18) * S, (cy - s * 0.15 + k * s * 0.06) * S)], fill=200, width=2)
    for sx in (-1, 1):
        di.rectangle([(cx + sx * s * 0.08 - s * 0.03) * S, (cy + s * 0.09) * S, (cx + sx * s * 0.08 + s * 0.03) * S, (cy + s * 0.13) * S], outline=255, width=2)
    return (hx, hy)


def ghost_face_marks(im, hx, hy, s, h=255):
    """The bulging eyeballs and the fangs, raised over the incised face."""
    m = new()
    d = ImageDraw.Draw(m)
    for sx in (-1, 1):
        circle(d, hx + sx * s * 0.1, hy - s * 0.04, s * 0.035)
        poly(d, [(hx + sx * s * 0.1 - s * 0.02, hy + s * 0.08), (hx + sx * s * 0.1 + s * 0.02, hy + s * 0.08), (hx + sx * s * 0.1, hy + s * 0.15)])
    circle(d, hx, hy + s * 0.01, s * 0.04)
    return lighter(im, scale(dome(m, 2, 2, 0.8), h / 255))


def lotus_pedestal(d, cx, cy, w, h):
    for k in range(7):
        x = cx - w / 2 + w * (k + 0.5) / 7
        d.ellipse([(x - w * 0.085) * S, (cy - h) * S, (x + w * 0.085) * S, (cy + h * 0.3) * S], fill=255)
    d.ellipse([(cx - w * 0.5) * S, (cy - h * 0.1) * S, (cx + w * 0.5) * S, (cy + h * 0.6) * S], fill=255)


def brick_ghost_landscape(out):
    """산수귀형문전: the ghost standing on a strange rock that rises out of the waves; waves above too."""
    im = new()
    w = new()
    dw = ImageDraw.Draw(w)
    waves(dw, 0.8, 0.95, 3, 9, 0.012)
    waves(dw, 0.05, 0.14, 2, 9, 0.01)
    rocks(dw, 0.05, 0.3, 0.82, 3, 0.12, random.Random(5))
    rocks(dw, 0.7, 0.95, 0.82, 3, 0.12, random.Random(6))
    im = lighter(im, scale(dome(w, 3, 2, 1.2), 150 / 255))
    r = new()
    inc = new()
    dr = ImageDraw.Draw(r)
    poly(dr, [(0.3, 0.86), (0.34, 0.7), (0.4, 0.66), (0.6, 0.66), (0.67, 0.71), (0.7, 0.86)])
    ImageDraw.Draw(inc).arc([0.36 * S, 0.69 * S, 0.64 * S, 0.8 * S], 190, 350, fill=255, width=4)
    im = lighter(im, scale(dome(r, 5, 3, 1.5), 170 / 255))
    g = new()
    hx, hy = ghost(ImageDraw.Draw(g), inc, 0.5, 0.42, 0.46)
    im = lighter(im, scale(dome(g, 5, 3, 1.2), 235 / 255))
    im = sub(im, scale(blur(inc, 0.8), 110 / 255))
    im = ghost_face_marks(im, hx, hy, 0.46)
    save(frame(im), out, 'oeri-ghost-landscape')


def brick_ghost_lotus(out):
    """연화귀형문전 (연대귀문전): the ghost standing frontal on a lotus pedestal."""
    im = new()
    lp = new()
    lotus_pedestal(ImageDraw.Draw(lp), 0.5, 0.86, 0.5, 0.07)
    im = lighter(im, scale(dome(lp, 4, 3, 1.2), 175 / 255))
    g = new()
    inc = new()
    hx, hy = ghost(ImageDraw.Draw(g), inc, 0.5, 0.47, 0.56)
    im = lighter(im, scale(dome(g, 5, 3, 1.2), 235 / 255))
    im = sub(im, scale(blur(inc, 0.8), 110 / 255))
    im = ghost_face_marks(im, hx, hy, 0.56)
    save(frame(im), out, 'oeri-ghost-lotus')


def dragon(d, inc, cx, cy, s):
    """The coiled dragon: an S-coiled body, the head turned back over the shoulder with jaws open, four
    legs flung out, each with three claws and a flame streaming from the joint."""
    path = (bez((cx + s * 0.18, cy - s * 0.42), (cx + s * 0.55, cy - s * 0.15), (cx + s * 0.35, cy + s * 0.45), (cx - s * 0.05, cy + s * 0.3), 30)
            + bez((cx - s * 0.05, cy + s * 0.3), (cx - s * 0.5, cy + s * 0.15), (cx - s * 0.45, cy - s * 0.35), (cx - s * 0.1, cy - s * 0.2), 30)[1:]
            + spiral(cx + s * 0.02, cy - s * 0.02, s * 0.2, s * 0.05, 0.85, math.radians(200), 30, 1)[1:])
    tube(d, path, s * 0.11, s * 0.016)
    di = ImageDraw.Draw(inc)
    for i in range(2, len(path) - 10, 3):
        x, y = path[i]
        r = s * 0.035
        di.arc([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], 200, 340, fill=255, width=2)
    # neck to the head, turned back to the left over the body
    nx, ny = path[0]
    neck = bez((nx, ny), (nx - s * 0.05, ny - s * 0.1), (nx - s * 0.2, ny - s * 0.12), (nx - s * 0.3, ny - s * 0.06), 14)
    tube(d, neck, s * 0.085, s * 0.07)
    hx, hy = neck[-1]
    d.ellipse([(hx - s * 0.1) * S, (hy - s * 0.08) * S, (hx + s * 0.08) * S, (hy + s * 0.08) * S], fill=255)
    # open jaws
    poly(d, [(hx - s * 0.05, hy - s * 0.06), (hx - s * 0.3, hy - s * 0.1), (hx - s * 0.28, hy - s * 0.04), (hx - s * 0.06, hy - s * 0.01)])
    poly(d, [(hx - s * 0.05, hy + s * 0.02), (hx - s * 0.26, hy + s * 0.1), (hx - s * 0.25, hy + s * 0.15), (hx - s * 0.04, hy + s * 0.07)])
    circle(d, hx - s * 0.3, hy - s * 0.1, s * 0.02)
    # horns and the mane streaming back
    for k in range(3):
        line(d, bez((hx + s * 0.02, hy - s * 0.06), (hx + s * 0.1, hy - s * 0.18), (hx + s * (0.2 + 0.05 * k), hy - s * (0.2 - 0.06 * k)), (hx + s * (0.3 + 0.05 * k), hy - s * (0.12 - 0.08 * k)), 12), s * 0.022)
    di.ellipse([(hx - s * 0.06) * S, (hy - s * 0.05) * S, (hx - s * 0.01) * S, (hy) * S], outline=255, width=3)
    # legs at four points of the body
    for (i, a) in ((6, -0.3), (16, 0.6), (40, 2.4), (52, 3.6)):
        x, y = path[i]
        kx, ky = x + s * 0.18 * math.cos(a), y + s * 0.18 * math.sin(a)
        fx, fy = kx + s * 0.14 * math.cos(a + 0.9), ky + s * 0.14 * math.sin(a + 0.9)
        line(d, [(x, y), (kx, ky), (fx, fy)], s * 0.06)
        for c in (-0.6, 0, 0.6):
            line(d, [(fx, fy), (fx + s * 0.06 * math.cos(a + 0.9 + c), fy + s * 0.06 * math.sin(a + 0.9 + c))], s * 0.015)
        fl = bez((kx, ky), (kx - s * 0.1 * math.cos(a), ky - s * 0.1 * math.sin(a) - s * 0.05), (kx - s * 0.05, ky - s * 0.18), (kx - s * 0.12, ky - s * 0.25), 10)
        tube(d, fl, s * 0.018, s * 0.004)


def brick_dragon(out):
    """반룡문전 (蟠龍文塼): a dragon coiled inside a ring of pearls; quarter-rings in the corners."""
    im = bead_circle(new())
    g = new()
    inc = new()
    dragon(ImageDraw.Draw(g), inc, 0.5, 0.52, 0.62)
    im = lighter(im, scale(dome(g, 4, 2, 1.0), 235 / 255))
    im = sub(im, scale(inc, 90 / 255))
    save(im, out, 'oeri-dragon')


def brick_phoenix(out):
    """봉황문전 (鳳凰文塼): one phoenix in profile, rooster-like, filling a ring of pearls."""
    im = bead_circle(new())
    g = new()
    inc = new()
    phoenix(ImageDraw.Draw(g), inc, 0.55, 0.52, 0.5, True, 1)
    im = lighter(im, scale(dome(g, 4, 2, 1.0), 235 / 255))
    im = sub(im, scale(inc, 70 / 255))
    save(im, out, 'oeri-phoenix')


def lotus_petals(d, cx, cy, r0, r1, n, wd, a0=0.0):
    for k in range(n):
        a = a0 + 2 * math.pi * k / n
        pts = []
        for i in range(21):
            t = i / 20
            rr = r0 + (r1 - r0) * t
            w = wd * math.sin(math.pi * min(1, t * 1.05)) ** 0.7
            pts.append((rr, w))
        outline = [(cx + rr * math.cos(a) - w * math.sin(a), cy + rr * math.sin(a) + w * math.cos(a)) for rr, w in pts]
        outline += [(cx + rr * math.cos(a) + w * math.sin(a), cy + rr * math.sin(a) - w * math.cos(a)) for rr, w in reversed(pts)]
        poly(d, outline)


def brick_lotus(out):
    """연화문전 (蓮花文塼): a seed pod ringed by saw-tooth stamens, ten petals with leaves between, a
    honeysuckle palmette in each petal; the bead border and the corner flowers."""
    im = bead_border(new())
    cx = cy = 0.5
    p = new()
    lotus_petals(ImageDraw.Draw(p), cx, cy, 0.12, 0.37, 10, 0.072)
    im = lighter(im, scale(dome(p, 6, 3, 1.5), 190 / 255))
    lv = new()
    lotus_petals(ImageDraw.Draw(lv), cx, cy, 0.24, 0.39, 10, 0.02, math.pi / 10)
    im = lighter(im, scale(dome(lv, 3, 2, 1.0), 150 / 255))
    # the palmette in each petal: incised fan
    inc = new()
    di = ImageDraw.Draw(inc)
    for k in range(10):
        a = 2 * math.pi * k / 10
        bx, by = cx + 0.2 * math.cos(a), cy + 0.2 * math.sin(a)
        for f in (-0.5, -0.25, 0, 0.25, 0.5):
            ex, ey = bx + 0.11 * math.cos(a + f), by + 0.11 * math.sin(a + f)
            di.line([(bx * S, by * S), (ex * S, ey * S)], fill=255, width=4)
    im = sub(im, scale(blur(inc, 1.0), 80 / 255))
    st = new()
    ds = ImageDraw.Draw(st)
    for k in range(28):
        a = 2 * math.pi * k / 28
        a2 = a + math.pi / 28
        poly(ds, [(cx + 0.085 * math.cos(a), cy + 0.085 * math.sin(a)), (cx + 0.12 * math.cos(a2), cy + 0.12 * math.sin(a2)), (cx + 0.085 * math.cos(a + 2 * math.pi / 28), cy + 0.085 * math.sin(a + 2 * math.pi / 28))])
    im = lighter(im, scale(dome(st, 2, 2, 0.8), 175 / 255))
    pod = new()
    dp = ImageDraw.Draw(pod)
    circle(dp, cx, cy, 0.085)
    im = lighter(im, scale(dome(pod, 3, 4, 1.5), 205 / 255))
    sd = new()
    dd = ImageDraw.Draw(sd)
    circle(dd, cx, cy, 0.016)
    for k in range(8):
        a = 2 * math.pi * k / 8
        circle(dd, cx + 0.05 * math.cos(a), cy + 0.05 * math.sin(a), 0.013)
    im = add(im, scale(dome(sd, 2, 2, 0.6), 50 / 255))
    save(im, out, 'oeri-lotus')


def brick_cloud(out):
    """와운문전 (渦雲文塼): a small eight-petalled lotus in a heavy ring at the centre, eight whorled
    clouds round it; the bead border and the corner flowers."""
    im = bead_border(new())
    cx = cy = 0.5
    ring = new()
    dr = ImageDraw.Draw(ring)
    circle(dr, cx, cy, 0.135, width=0.03)
    im = lighter(im, scale(dome(ring, 3, 3, 1.2), 200 / 255))
    p = new()
    lotus_petals(ImageDraw.Draw(p), cx, cy, 0.03, 0.11, 8, 0.03)
    im = lighter(im, scale(dome(p, 3, 2, 1.0), 175 / 255))
    pod = new()
    circle(ImageDraw.Draw(pod), cx, cy, 0.028)
    im = lighter(im, scale(dome(pod, 2, 2, 0.8), 200 / 255))
    c = new()
    dc = ImageDraw.Draw(c)
    for k in range(8):
        a = 2 * math.pi * k / 8 + math.pi / 8
        x, y = cx + 0.27 * math.cos(a), cy + 0.27 * math.sin(a)
        tube(dc, spiral(x, y, 0.0, 0.085, 1.6, a + math.pi, 50, 1), 0.008, 0.022)
        tail = bez((x + 0.07 * math.cos(a + math.pi + 2 * math.pi * 1.6), y + 0.07 * math.sin(a + math.pi + 2 * math.pi * 1.6)),
                   (x + 0.1 * math.cos(a + 0.6), y + 0.1 * math.sin(a + 0.6)), (x + 0.12 * math.cos(a + 1.2), y + 0.12 * math.sin(a + 1.2)),
                   (x + 0.14 * math.cos(a + 1.6), y + 0.14 * math.sin(a + 1.6)), 16)
        tube(dc, tail, 0.016, 0.004)
    im = lighter(im, scale(dome(c, 3, 2, 1.0), 185 / 255))
    save(im, out, 'oeri-cloud')


# ------------------------------------------------------------------ faces: the beast end-tile and the ghost tiles


def beast_face(out):
    """수면문 수막새 (獸面文), Pungnap-toseong: a beast's face filling the disc (after Eastern Jin), big round
    eyes under heavy brows, a flat nose, a wide mouth showing teeth, a mane round it."""
    im = new()
    m = new()
    d = ImageDraw.Draw(m)
    # rim, inner ring
    circle(d, 0.5, 0.5, 0.5)
    rim = new()
    ImageDraw.Draw(rim).ellipse([0, 0, S, S], fill=255)
    ImageDraw.Draw(rim).ellipse([0.1 * S, 0.1 * S, 0.9 * S, 0.9 * S], fill=0)
    im = lighter(im, scale(blur(rim, 2), 200 / 255))
    ring = new()
    circle(ImageDraw.Draw(ring), 0.5, 0.5, 0.39, width=0.015)
    im = lighter(im, scale(blur(ring, 1.5), 150 / 255))
    f = new()
    df = ImageDraw.Draw(f)
    circle(df, 0.5, 0.52, 0.3)
    for k in range(16):
        a = 2 * math.pi * k / 16
        line(df, [(0.5 + 0.28 * math.cos(a), 0.52 + 0.28 * math.sin(a)), (0.5 + 0.36 * math.cos(a + 0.12), 0.52 + 0.36 * math.sin(a + 0.12))], 0.03)
    im = lighter(im, scale(dome(f, 6, 5, 3), 150 / 255))
    fe = new()
    de = ImageDraw.Draw(fe)
    for sx in (-1, 1):
        circle(de, 0.5 + sx * 0.12, 0.45, 0.06)
        line(de, [(0.5 + sx * 0.04, 0.36), (0.5 + sx * 0.2, 0.33)], 0.03)
    poly(de, [(0.46, 0.46), (0.54, 0.46), (0.57, 0.58), (0.43, 0.58)])
    de.chord([0.36 * S, 0.56 * S, 0.64 * S, 0.74 * S], 0, 180, fill=255)
    im = add(im, scale(dome(fe, 4, 3, 1.5), 80 / 255))
    inc = new()
    di = ImageDraw.Draw(inc)
    for sx in (-1, 1):
        circle(di, 0.5 + sx * 0.12, 0.45, 0.022)
    for k in range(6):
        x = 0.4 + k * 0.04
        di.line([(x * S, 0.64 * S), (x * S, 0.7 * S)], fill=255, width=4)
    di.line([(0.38 * S, 0.63 * S), (0.62 * S, 0.63 * S)], fill=255, width=5)
    im = sub(im, scale(blur(inc, 1), 120 / 255))
    save(im, out, 'beast-face')


def honeysuckle_band(d, x0, x1, y, h, n, sense=1):
    """A running honeysuckle scroll (인동당초): a wavy stem with a palmette in each bay."""
    pts = [(x0 + (x1 - x0) * i / 200, y + h * 0.3 * math.sin(2 * math.pi * n * i / 200)) for i in range(201)]
    line(d, pts, 0.012, size=(S))
    for k in range(n * 2):
        t = (k + 0.5) / (n * 2)
        x = x0 + (x1 - x0) * t
        up = 1 if k % 2 == 0 else -1
        bx, by = x, y + h * 0.3 * math.sin(2 * math.pi * n * t)
        for f in (-0.6, -0.3, 0, 0.3, 0.6):
            line(d, [(bx, by), (bx + h * 0.35 * math.sin(f), by - up * h * 0.4 * math.cos(f))], 0.01)


def ghost_mask_face(d, inc, cx, cy, s):
    """A ghost face (귀면) seen full on, as on the rafter tiles and the 암막새: horns, brows, bulging eyes,
    flared nostrils, a wide mouth with fangs and the tongue, a mane round it."""
    for k in range(18):
        a = 2 * math.pi * k / 18
        line(d, [(cx, cy), (cx + s * 0.5 * math.cos(a), cy + s * 0.46 * math.sin(a))], s * 0.08)
    d.ellipse([(cx - s * 0.36) * S, (cy - s * 0.34) * S, (cx + s * 0.36) * S, (cy + s * 0.36) * S], fill=255)
    for sx in (-1, 1):
        line(d, bez((cx + sx * s * 0.18, cy - s * 0.25), (cx + sx * s * 0.3, cy - s * 0.42), (cx + sx * s * 0.42, cy - s * 0.44), (cx + sx * s * 0.46, cy - s * 0.34), 12), s * 0.06)
    di = ImageDraw.Draw(inc)
    di.rectangle([(cx - s * 0.2) * S, (cy + s * 0.08) * S, (cx + s * 0.2) * S, (cy + s * 0.22) * S], fill=255)
    for sx in (-1, 1):
        di.line([((cx + sx * s * 0.05) * S, (cy - s * 0.17) * S), ((cx + sx * s * 0.27) * S, (cy - s * 0.24) * S)], fill=255, width=max(2, int(s * 0.03 * S)))


def ghost_mask_marks(im, cx, cy, s, h=255):
    m = new()
    d = ImageDraw.Draw(m)
    for sx in (-1, 1):
        circle(d, cx + sx * s * 0.15, cy - s * 0.07, s * 0.07)
        poly(d, [(cx + sx * s * 0.15 - s * 0.03, cy + s * 0.08), (cx + sx * s * 0.15 + s * 0.03, cy + s * 0.08), (cx + sx * s * 0.15, cy + s * 0.22)])
    d.ellipse([(cx - s * 0.08) * S, (cy - s * 0.02) * S, (cx + s * 0.08) * S, (cy + s * 0.08) * S], fill=255)
    d.chord([(cx - s * 0.06) * S, (cy + s * 0.12) * S, (cx + s * 0.06) * S, (cy + s * 0.26) * S], 0, 180, fill=200)
    im = lighter(im, scale(dome(m, 3, 3, 1.0), h / 255))
    inc = new()
    di = ImageDraw.Draw(inc)
    for sx in (-1, 1):
        circle(di, cx + sx * s * 0.15, cy - s * 0.07, s * 0.022)
        circle(di, cx + sx * s * 0.04, cy + s * 0.04, s * 0.018)
    return sub(im, scale(blur(inc, 1), 120 / 255))


def ghost_rafter(out):
    """귀면 부연와: a square rafter-end tile with a ghost face, a nail hole through the forehead."""
    im = new()
    fr = new()
    dfr = ImageDraw.Draw(fr)
    dfr.rectangle([0, 0, S, S], fill=255)
    dfr.rectangle([0.07 * S, 0.07 * S, 0.93 * S, 0.93 * S], fill=0)
    im = lighter(im, scale(blur(fr, 2), 180 / 255))
    f = new()
    inc = new()
    ghost_mask_face(ImageDraw.Draw(f), inc, 0.5, 0.54, 0.86)
    clip = new()
    ImageDraw.Draw(clip).rectangle([0.08 * S, 0.08 * S, 0.92 * S, 0.92 * S], fill=255)
    f = ImageChops.multiply(f, clip)
    im = lighter(im, scale(dome(f, 6, 4, 2), 200 / 255))
    im = sub(im, scale(blur(inc, 1), 110 / 255))
    im = ghost_mask_marks(im, 0.5, 0.54, 0.86)
    save(im, out, 'ghost-rafter')


def ghost_amaksae(out):
    """귀면인동당초문 암막새 (Mireuksa, Jeseoksa): the eave-end of a flat tile, a long curved strip with a
    ghost face in the middle and honeysuckle scrolls running out to either side. 1024 × 256."""
    W, H = 1024, 256
    im = Image.new('L', (W, H), 0)
    fr = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(fr)
    d.rectangle([0, 0, W, H], fill=255)
    d.rectangle([22, 22, W - 22, H - 22], fill=0)
    im = lighter(im, blur(scale(fr, 170 / 255), 2))
    sc = Image.new('L', (W, H), 0)
    ds = ImageDraw.Draw(sc)
    for (x0, x1) in ((0.035, 0.38), (0.62, 0.965)):
        pts = [((x0 + (x1 - x0) * i / 200) * W, (0.5 + 0.18 * math.sin(2 * math.pi * 2 * i / 200)) * H) for i in range(201)]
        ds.line(pts, fill=255, width=10, joint='curve')
        for k in range(4):
            t = (k + 0.5) / 4
            bx = (x0 + (x1 - x0) * t) * W
            by = (0.5 + 0.18 * math.sin(2 * math.pi * 2 * t)) * H
            up = 1 if k % 2 == 0 else -1
            for f in (-0.7, -0.35, 0, 0.35, 0.7):
                ds.line([(bx, by), (bx + 40 * math.sin(f), by - up * 0.3 * H * math.cos(f))], fill=255, width=8)
    im = lighter(im, scale(dome(sc, 3, 2, 1.0), 180 / 255))
    # the face, drawn square then set in the middle
    face = new()
    inc = new()
    ghost_mask_face(ImageDraw.Draw(face), inc, 0.5, 0.5, 0.9)
    fh = dome(face, 6, 5, 2)
    fh = sub(scale(fh, 210 / 255), scale(blur(inc, 1), 110 / 255))
    fh = ghost_mask_marks(fh, 0.5, 0.5, 0.9)
    fh = fh.resize((H - 30, H - 30), Image.LANCZOS)
    box = Image.new('L', (W, H), 0)
    box.paste(fh, ((W - (H - 30)) // 2, 15))
    im = lighter(im, box)
    im.save(os.path.join(out, 'ghost-amaksae.png'))


# ------------------------------------------------------------------ words: stamps and incised bricks


def stamp(im, cx, cy, r, chars, square=False, layout='quad', h=1.0):
    """A stamp pressed into the clay: its field sunk, the characters standing in it (the stamp was cut
    in intaglio), and a raised frame line round it. Heights are added to a mid-grey ground (128)."""
    m = new()
    d = ImageDraw.Draw(m)
    if square:
        d.rectangle([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=255)
    else:
        circle(d, cx, cy, r)
    im = sub(im, scale(blur(m, 2), 70 * h / 255))
    ch = new()
    if layout == 'quad' and len(chars) == 4:
        # read in columns from the right: 上部 on the right, 甲瓦 on the left
        for k, c in enumerate(chars):
            col = -1 if k < 2 else 1
            row = -1 if k % 2 == 0 else 1
            text(ch, c, cx - col * r * 0.42, cy + row * r * 0.42, r * 0.7)
    elif len(chars) == 2:
        text(ch, chars, cx, cy, r * 0.78, vertical=True, spacing=1.08)
    else:
        text(ch, chars, cx, cy, r * 1.15)
    clip = new()
    if square:
        ImageDraw.Draw(clip).rectangle([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=255)
    else:
        circle(ImageDraw.Draw(clip), cx, cy, r * 0.98)
    ch = ImageChops.multiply(blur(ch, 1.2), clip)
    im = add(im, scale(ch, 55 * h / 255))
    rim = new()
    if square:
        ImageDraw.Draw(rim).rectangle([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], outline=255, width=int(0.012 * S))
    else:
        circle(ImageDraw.Draw(rim), cx, cy, r, width=0.012)
    return add(im, scale(blur(rim, 1.2), 40 * h / 255))


def stamped(out):
    """The stamped flat-tile fragments (인각와): each picture is one fragment's back, a mid-grey ground."""
    pieces = {
        'stamp-sangbu': [((0.5, 0.5, 0.1), '上部甲瓦', False)],
        'stamp-jeonbu': [((0.48, 0.52, 0.1), '前部乙瓦', False)],
        'stamp-jeongsa': [((0.5, 0.5, 0.09), '丁巳', False)],
        'stamp-subu': [((0.5, 0.5, 0.08), '首府', True)],
        'stamp-osa': [((0.41, 0.5, 0.075), '午', False), ((0.59, 0.5, 0.075), '斯', False)],
        'stamp-gichuk': [((0.5, 0.5, 0.09), '己丑', False)],
    }
    rnd = random.Random(629)
    for name, stamps in pieces.items():
        im = Image.new('L', (S, S), 128)
        # the paddle's light line pattern on a Sabi flat tile's back, mostly smoothed away
        lines = new()
        dl = ImageDraw.Draw(lines)
        for k in range(46):
            y = k / 46 * S + rnd.uniform(-4, 4)
            dl.line([(0, y), (S, y + rnd.uniform(-30, 30))], fill=255, width=3)
        im = sub(im, scale(blur(lines, 2), 14 / 255))
        for (cx, cy, r), chars, sq in stamps:
            im = stamp(im, cx, cy, r, chars, sq)
        save(im, out, name)


def incised_bricks(out):
    """The words on the Gongju bricks, 1024 × 256 for a brick's long side:
    梁官瓦爲師矣, cut with a point into the clay before firing (Songsan-ri tomb 6, the passage blocking);
    士壬辰年作, incised, from the sealing bricks of King Muryeong's tomb (壬辰 = 512), its front lost;
    中方 and 大方, moulded in relief on the ends of the vault bricks."""
    W, H = 1024, 256
    for name, s, mode in (('brick-liangguan', '梁官瓦爲師矣', 'cut'), ('brick-imjin', '士壬辰年作', 'cut'), ('brick-jungbang', '中方', 'raised'), ('brick-daebang', '大方', 'raised')):
        im = Image.new('L', (W, H), 128 if mode == 'cut' else 0)
        t = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(t)
        # a hand cut with a point reads as even strokes: a sans face; the moulded words in the book hand
        f = ImageFont.truetype(HEI, int(H * 0.5), index=0) if mode == 'cut' else ImageFont.truetype(SONG[0], int(H * 0.62), index=SONG[1])
        n = len(s)
        step = W * (0.13 if mode == 'cut' else 0.17)
        x0 = W / 2 - step * (n - 1) / 2
        if name == 'brick-imjin':
            x0 = W * 0.34
        for i, c in enumerate(s):
            d.text((x0 + i * step, H / 2), c, fill=255, font=f, anchor='mm')
        if mode == 'cut':
            # a hand cut: thinner, wobbly strokes (erode the set face), sunk into the ground
            t = t.filter(ImageFilter.MinFilter(3))
            im = sub(im, scale(blur(t, 1.0), 90 / 255))
        else:
            im = lighter(im, scale(dome(t, 2, 2, 1.0), 220 / 255))
        im.save(os.path.join(out, name + '.png'))


# ------------------------------------------------------------------ the Gongju tomb bricks: lotus, lattice, coins


def muryeong_long(out):
    """A Muryeong vault brick's long face, 1024 × 128 (33 × 4.5 cm): a lotus in a diagonal lattice."""
    W, H = 1024, 140
    im = Image.new('L', (W, H), 0)
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, 0, W, H], outline=255, width=9)
    # the lattice: crossing diagonals, a lotus in the middle bay
    step = H * 0.95
    for k in range(-4, 14):
        x = k * step
        d.line([(x, 0), (x + H, H)], fill=255, width=8)
        d.line([(x + H, 0), (x, H)], fill=255, width=8)
    clear = Image.new('L', (W, H), 0)
    ImageDraw.Draw(clear).ellipse([W / 2 - H * 0.62, -H * 0.12, W / 2 + H * 0.62, H * 1.12], fill=255)
    m = sub(m, clear)
    im = lighter(im, scale(blur(m, 1.5), 170 / 255))
    lot = Image.new('L', (W, H), 0)
    dl = ImageDraw.Draw(lot)
    for k in range(8):
        a = 2 * math.pi * k / 8
        cx, cy = W / 2 + H * 0.3 * math.cos(a), H / 2 + H * 0.3 * math.sin(a)
        dl.ellipse([cx - H * 0.16, cy - H * 0.16, cx + H * 0.16, cy + H * 0.16], fill=255)
    lot = dome(lot, 3, 3, 1.5)
    im = lighter(im, scale(lot, 200 / 255))
    pod = Image.new('L', (W, H), 0)
    ImageDraw.Draw(pod).ellipse([W / 2 - H * 0.14, H / 2 - H * 0.14, W / 2 + H * 0.14, H / 2 + H * 0.14], fill=255)
    im = lighter(im, scale(dome(pod, 3, 3, 1), 235 / 255))
    im.save(os.path.join(out, 'muryeong-long.png'))


def muryeong_end(out):
    """A Muryeong brick's end as it shows in the upright course, 140 x 512 (4.5 cm wide, 16 cm tall):
    half a lotus whose centre lies on the right edge, a honeysuckle above and below; set beside its
    mirror, two ends make one whole flower."""
    W, H = 140, 512
    im = Image.new('L', (W, H), 0)
    fr = Image.new('L', (W, H), 0)
    ImageDraw.Draw(fr).rectangle([0, 0, W, H], outline=255, width=8)
    im = lighter(im, scale(blur(fr, 1.5), 170 / 255))
    lot = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(lot)
    cx, cy = W, H / 2
    for k in range(-2, 3):
        a = math.pi + k * math.pi / 5
        x, y = cx + W * 0.62 * math.cos(a), cy + W * 0.62 * math.sin(a)
        d.ellipse([x - W * 0.27, y - W * 0.27, x + W * 0.27, y + W * 0.27], fill=255)
    im = lighter(im, scale(dome(lot, 3, 4, 1.5), 200 / 255))
    pod = Image.new('L', (W, H), 0)
    ImageDraw.Draw(pod).pieslice([cx - W * 0.3, cy - W * 0.3, cx + W * 0.3, cy + W * 0.3], 90, 270, fill=255)
    im = lighter(im, scale(dome(pod, 3, 3, 1), 230 / 255))
    hs = Image.new('L', (W, H), 0)
    dh = ImageDraw.Draw(hs)
    for (by, sg) in ((H * 0.16, 1), (H * 0.84, -1)):
        for f in (-0.9, -0.45, 0, 0.45, 0.9):
            dh.line([(W * 0.75, by), (W * 0.75 - W * 0.55 * math.cos(f), by - sg * W * 0.5 * math.sin(abs(f)) + sg * 10)], fill=255, width=9)
        dh.line([(W * 0.75, by), (W * 0.9, cy - sg * W * 0.75)], fill=255, width=8)
    im = lighter(im, scale(dome(hs, 2, 2, 1), 170 / 255))
    im.save(os.path.join(out, 'muryeong-end.png'))


def muryeong_lattice(out):
    """The plain lattice long face, 1024 x 140: crossing diagonals in a frame, no flower."""
    W, H = 1024, 140
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, 0, W, H], outline=255, width=9)
    step = H * 0.95
    for k in range(-4, 14):
        x = k * step
        d.line([(x, 0), (x + H, H)], fill=255, width=8)
        d.line([(x + H, 0), (x, H)], fill=255, width=8)
    blur(scale(m, 170 / 255), 1.5).save(os.path.join(out, 'muryeong-lattice.png'))


def coin_brick(out):
    """The coin-pattern brick (전문전), Songsan-ri tomb 6 and the sealing wall of Muryeong's tomb: a long
    face 1024 × 140 with wuzhu coins in a row between lines, each coin a ring and a square hole."""
    W, H = 1024, 140
    im = Image.new('L', (W, H), 0)
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, 0, W, H], outline=255, width=9)
    n = 6
    for k in range(n):
        cx = W * (k + 0.5) / n
        cy = H / 2
        r = H * 0.36
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=255, width=10)
        q = r * 0.42
        d.rectangle([cx - q, cy - q, cx + q, cy + q], outline=255, width=8)
        if k < n - 1:
            x = W * (k + 1) / n
            d.line([(x - r * 0.5, 0), (x + r * 0.5, H)], fill=255, width=7)
            d.line([(x + r * 0.5, 0), (x - r * 0.5, H)], fill=255, width=7)
    im = lighter(im, scale(blur(m, 1.5), 190 / 255))
    im.save(os.path.join(out, 'coin-brick.png'))


# ------------------------------------------------------------------ the plain roof tiles' surfaces


def roof_patterns(out):
    """Tiling patterns for the backs of flat and round tiles, 512 square, mid-grey ground:
    lattice (격자문, beaten with a carved paddle, Hanseong), cord (승석문, a cord-wrapped paddle),
    lines (선문, Sabi), and the cloth print left inside every tile by the cloth on the mould (포목흔)."""
    N = 512
    rnd = random.Random(11)
    im = Image.new('L', (N, N), 128)
    d = ImageDraw.Draw(im)
    for k in range(9):
        x = k * N / 8
        d.line([(x, 0), (x, N)], fill=70, width=7)
        d.line([(0, x), (N, x)], fill=70, width=7)
    blur(im, 1.5).save(os.path.join(out, 'pattern-lattice.png'))
    im = Image.new('L', (N, N), 128)
    d = ImageDraw.Draw(im)
    for k in range(40):
        x = k * N / 40
        for j in range(16):
            y = j * N / 16
            d.line([(x, y), (x + N / 40 * 0.9, y + N / 16 * 0.9)], fill=80, width=4)
    blur(im, 1.2).save(os.path.join(out, 'pattern-cord.png'))
    im = Image.new('L', (N, N), 128)
    d = ImageDraw.Draw(im)
    for k in range(24):
        y = k * N / 24 + rnd.uniform(-2, 2)
        d.line([(0, y), (N, y)], fill=85, width=5)
    blur(im, 1.5).save(os.path.join(out, 'pattern-lines.png'))
    im = Image.new('L', (N, N), 128)
    px = im.load()
    for y in range(N):
        for x in range(N):
            px[x, y] = int(128 + 20 * math.sin(x * 2 * math.pi / 8) * math.sin(y * 2 * math.pi / 8) + rnd.uniform(-8, 8))
    blur(im, 0.8).save(os.path.join(out, 'pattern-cloth.png'))


def chimi(out):
    """The faces of the ridge-end ornaments, 2048 x 1024: on the left half a side (u = along the ridge from
    the inner end, v = up), on the right half the outer end face between the wings. Three kinds:
    Busosan temple site (stepped body, a lotus medallion on the end), Mireuksa (stepped feathers with
    holes along their tops, the join of the two halves), Wangheungsa (lotus and cloud on the body, a
    lotus end-tile set into the band)."""
    for kind in ('busosan', 'mireuksa', 'wangheungsa'):
        W, H = 2048, 1024
        side = Image.new('L', (1024, 1024), 0)
        ds = ImageDraw.Draw(side)

        def out_edge(v):          # the outer (back) edge, as in the builder: u at height v
            return 1 - 0.78 * v ** 0.75

        def in_edge(v):
            return -0.02 * math.sin(math.pi * v) + 0.12 * v ** 3
        # the band (종대): a raised strip following the outer edge, a fifth of the way in
        band = [((out_edge(v) - 0.31 * (1 - v * 0.5)) * 1024, (1 - v) * 1024) for v in [i / 60 for i in range(61)]]
        ds.line(band, fill=255, width=46, joint='curve')
        sh = dome(side, 3, 4, 2)
        # feathers: a staircase of ridges between the band and the outer edge, each a step higher than
        # the one inside it, the last at the edge itself
        fe = Image.new('L', (1024, 1024), 0)
        df = ImageDraw.Draw(fe)
        nf = 5 if kind != 'mireuksa' else 6
        vs = [i / 60 for i in range(61)]
        for k in range(nf):
            f = k / nf
            inner = [((out_edge(v) - 0.3 * (1 - v * 0.5) * (1 - f) + 0.01) * 1024, (1 - v) * 1024) for v in vs]
            outer = [(1100, (1 - v) * 1024) for v in reversed(vs)]
            df.polygon(inner + outer, fill=int(255 * (0.35 + 0.65 * (k + 1) / nf)))
        sh = lighter(sh, blur(fe, 2.5))
        body = Image.new('L', (1024, 1024), 0)
        db = ImageDraw.Draw(body)
        # stepped body: the tiles of the ridge piled, a step for each, low in the inner half
        for k in range(7):
            v = 0.04 + k * 0.05
            u1 = out_edge(v) - 0.34
            db.line([(max(0.0, in_edge(v)) * 1024, (1 - v) * 1024), (u1 * 1024, (1 - v) * 1024)], fill=255, width=12)
        sh = lighter(sh, scale(blur(body, 2), 130 / 255))
        if kind == 'wangheungsa':
            bl = Image.new('L', (1024, 1024), 0)
            dbl = ImageDraw.Draw(bl)
            # a lotus end-tile set in the band, and a lotus and clouds on the body
            v = 0.46
            u = out_edge(v) - 0.2 * (1 - v * 0.6)
            dbl.ellipse([(u - 0.07) * 1024, (1 - v - 0.07) * 1024, (u + 0.07) * 1024, (1 - v + 0.07) * 1024], fill=255)
            sh = lighter(sh, scale(dome(bl, 4, 4, 2), 230 / 255))
            pt = Image.new('L', (1024, 1024), 0)
            lotus_petals(ImageDraw.Draw(pt), u, 1 - v, 0.015, 0.06, 8, 0.016)
            sh = add(sh, scale(blur(pt, 1.5), 40 / 255))
            cl = Image.new('L', (1024, 1024), 0)
            dcl = ImageDraw.Draw(cl)
            for (cu, cv) in ((0.25, 0.5), (0.32, 0.66), (0.2, 0.38)):
                tube(dcl, spiral(cu, 1 - cv, 0.0, 0.04, 1.4, 0, 40, 1), 0.004, 0.012, size=1024)
            sh = lighter(sh, scale(dome(cl, 2, 2, 1), 140 / 255))
        if kind == 'mireuksa':
            j = Image.new('L', (1024, 1024), 0)
            ImageDraw.Draw(j).line([(0, 0.5 * 1024), (1024, 0.5 * 1024)], fill=255, width=6)
            sh = sub(sh, scale(blur(j, 1.5), 90 / 255))
        end = Image.new('L', (1024, 1024), 0)
        de = ImageDraw.Draw(end)
        # the outer end face, between the wings: plain edges, and on the Busosan piece a lotus medallion
        de.rectangle([0, 0, 1024, 1024], outline=255, width=36)
        end = scale(blur(end, 3), 150 / 255)
        if kind == 'busosan':
            lm = Image.new('L', (1024, 1024), 0)
            dl = ImageDraw.Draw(lm)
            lotus_petals(dl, 0.5, 0.72, 0.08, 0.32, 8, 0.1)
            end = lighter(end, scale(dome(lm, 5, 4, 2), 220 / 255))
            pod = Image.new('L', (1024, 1024), 0)
            circle(ImageDraw.Draw(pod), 0.5, 0.72, 0.09)
            end = lighter(end, scale(dome(pod, 3, 3, 1.5), 240 / 255))
        if kind == 'mireuksa':
            hl = Image.new('L', (1024, 1024), 0)
            dh = ImageDraw.Draw(hl)
            for k in range(14):
                circle(dh, 0.5, 0.04 + k * 0.07, 0.035)
            end = sub(end, scale(blur(hl, 1), 200 / 255))
        im = Image.new('L', (W, H), 0)
        im.paste(sh, (0, 0))
        im.paste(end, (1024, 0))
        im.save(os.path.join(out, f'chimi-{kind}.png'))


ALL = {
    'chimi': chimi, 'muryeong-lattice': muryeong_lattice,
    'oeri-landscape': brick_landscape, 'oeri-phoenix-landscape': brick_phoenix_landscape, 'oeri-ghost-landscape': brick_ghost_landscape,
    'oeri-ghost-lotus': brick_ghost_lotus, 'oeri-dragon': brick_dragon, 'oeri-phoenix': brick_phoenix, 'oeri-lotus': brick_lotus,
    'oeri-cloud': brick_cloud, 'beast-face': beast_face, 'ghost-rafter': ghost_rafter, 'ghost-amaksae': ghost_amaksae,
    'stamps': stamped, 'incised': incised_bricks, 'muryeong-long': muryeong_long, 'muryeong-end': muryeong_end,
    'coin-brick': coin_brick, 'patterns': roof_patterns,
}

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    names = sys.argv[2:] or list(ALL)
    for n in names:
        ALL[n](out)
        print('[art]', n)
