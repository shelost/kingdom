"""
The settings of the museum halls (src/lib/stage/build/hall.ts, buildHall -> raiseShell): for each hall a
kit of the room's parts for the page to instance round whatever floor the current sort needs. One
script, a style per hall (--style):
  attire  the hall of dress and armour, the main hall of figures (attireHall.ts): crimson silk
  crowns  the hall of relics (crownHall.ts): a Baekje treasury, dark red walls over a dado of Oe-ri
          lotus-and-cloud tiles, indigo silk, so the gold reads
  bodies  the hall of bodies (bodyHall.ts): a plain working hall, bare pine, white lime, line-only paint,
          undyed hemp A Three Kingdoms royal hall seen from inside: granite column
bases with a raised round seat, red posts, a painted frieze (lintel, plastered panel with inverted-V
struts, beam and purlin) on bearing blocks, a coffered ceiling painted with lotuses, a floor of grey
fired tiles, and red silk hung in festoons under the lintels as the Goguryeo tomb murals hang it.

    ~/blender/blender -b --python scripts/blender/hall-setting.py -- static/models/halls/hall-attire.glb \
        --style attire [--preview /tmp/halls/hall-attire.png] [--quick]

RECORD
- Square fired-clay floor tiles (전돌), grey from a reducing kiln, about 30-36 cm a side: Silla's Wolji
  (Anapji, 674) and Baekje's Oe-ri and Gunsu-ri sites; halls of the period were floored with them.
- Granite column bases with a raised round seat (원형 주좌) cut on a squared block: Hwangnyongsa and
  Mireuksa, and the Anhak palace site for Goguryeo.
- Red posts, bearing blocks (주두) and bracket arms of one step, and inverted-V struts (人字형 화반)
  between the lintel and the beam above: the Goguryeo tomb murals (Anak no. 3, Ssangyeongchong).
- Silk curtains hung in swags under the beam, caught up at intervals with long ribbons hanging from
  each gather, and side curtains tied back: Anak no. 3 (357, the lord's canopy) and Gakjeochong.
- Lotuses painted on ceilings, honeysuckle (인동) scrolls and pearl bands on beams: the painted ceilings
  and borders of the Goguryeo tombs.
READING
- The colours and order of the dancheong bands (머리초 at the ends of each lintel, a scroll between);
  the coffered ceiling (우물반자) as the frame for the tombs' lotus panels; the post's slight swell.
INVENTION
- The hall's sizes (the page sets them), the 4 m bay, the dado rail, each hall's silk colour.
- crowns: Oe-ri's patterned tiles (RECORD: Buyeo, 7th century, about 29 cm square, lotus and cloud
  among the eight designs) laid as a wall dado is a READING (where they were laid is not known); the
  dark red walls are INVENTION.
- bodies: unpainted pine and line-only paint (긋기단청) for a plain hall: READING of later practice.

Blender is Z-up with the room toward -Y from each wall; the glTF is Y-up with the room toward +Z.
"""
import sys
import os
import math
import random
import numpy as np
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit
import hallkit as hk
from hallkit import module, context, boxuv, quad, lathe, sheet, tube_along, Canvas, soft

out, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
STYLE = argv[argv.index('--style') + 1] if '--style' in argv else 'attire'
STYLES = {
    'attire': dict(silk=(0.42, 0.035, 0.045), lime=((0.8, 0.77, 0.7), (0.88, 0.85, 0.78)), dado='lime',
                   post=((0.34, 0.05, 0.035), (0.5, 0.09, 0.05)), paint='full', coffer='blue'),
    'crowns': dict(silk=(0.025, 0.035, 0.14), lime=((0.24, 0.075, 0.045), (0.3, 0.1, 0.06)), dado='oeri',
                   post=((0.1, 0.03, 0.025), (0.17, 0.05, 0.035)), paint='full', coffer='green'),
    'bodies': dict(silk=(0.62, 0.57, 0.47), lime=((0.84, 0.82, 0.77), (0.9, 0.88, 0.83)), dado='lime',
                   post=((0.42, 0.28, 0.16), (0.56, 0.4, 0.25)), paint='line', coffer='plain'),
}
ST = STYLES[STYLE]
hk.reset()
rng = random.Random(11)

# ------------------------------------------------------------------ dimensions (metres)
H = 8.4          # the nominal wall height (raiseShell's museum walls); the page scales the tall modules
BAY = 4.0        # post centre to post centre; the page stretches a bay by its own width / 4
R = 0.3          # post radius at the foot (the code's columns are 0.6 across)
PY = 0.15        # the post's axis behind the wall's inner face (it stands 0.15 into the room)
WT = 0.3         # wall thickness, from the inner face outward (+Y)
TILE = 0.36      # a floor tile
FP = TILE * 12   # a floor patch, 4.32 m
POST_TOP = H - 1.2
LINTEL = (H - 1.65, H - 1.2)
SILK = ST['silk']

# ------------------------------------------------------------------ the painted dancheong picture

PAL = {
    'red': (0.40, 0.11, 0.065),      # 석간주, the red-brown ground
    'ver': (0.72, 0.16, 0.07),       # 주, vermilion
    'green': (0.16, 0.40, 0.32),     # 뇌록, the green ground
    'lgreen': (0.36, 0.62, 0.44),
    'blue': (0.10, 0.20, 0.44),      # 군청
    'lblue': (0.38, 0.56, 0.78),
    'yel': (0.80, 0.58, 0.18),       # 황
    'white': (0.90, 0.87, 0.78),
    'ink': (0.05, 0.045, 0.04),
    'pink': (0.86, 0.52, 0.48),
}


def lotus(cv, cx, cy, r, aspect=1.0, petals=8, layers=2, colours=('white', 'pink', 'ver'), seed='yel', side=False):
    """A lotus seen from above (or, side=True, a rosette on a band): rings of pointed petals, a seed pod."""
    u = (cv.u - cx) * aspect
    v = cv.v - cy
    rr = np.sqrt(u * u + v * v) / r
    a = np.arctan2(v, u)
    px = 1.0 / (cv.w * r / aspect) if aspect else 0.002
    for L in range(layers):
        k = 1.0 - L * 0.32
        off = (L % 2) * math.pi / petals
        ph = np.mod(a + off + math.pi / petals, 2 * math.pi / petals) - math.pi / petals
        # a petal: wide at its middle, pointed at its tip
        reach = k * (0.55 + 0.45 * np.cos(ph * petals / 2) ** 0.6)
        body = soft(rr - reach, 0.02)
        edge = soft(rr - reach + 0.06, 0.02)
        cv.put(body, PAL['ink'])
        cv.put(edge, PAL[colours[L % len(colours)]])
        # the vein down each petal's middle, the tip blushed
        cv.put(soft(np.abs(ph) * rr * 6 - 0.05, 0.04) * (rr < reach - 0.1), PAL[colours[(L + 1) % len(colours)]], 0.55)
        cv.put((rr > reach - 0.22) * edge, PAL['ver'], 0.35)
    pod = soft(rr - 0.26, 0.02)
    cv.put(soft(rr - 0.3, 0.02), PAL['ink'])
    cv.put(pod, PAL[seed])
    for i in range(7):
        sa = i * 2 * math.pi / 7
        sx, sy = 0.14 * math.cos(sa), 0.14 * math.sin(sa)
        cv.put(soft(np.sqrt((u / r - sx) ** 2 + (v / r - sy) ** 2) - 0.045, 0.02), PAL['green'])


def honeysuckle(cv, u0, u1, v0, v1, ground='red', stem='yel', leaf=('lgreen', 'white')):
    """A running honeysuckle scroll (인동당초): a waved stem with a three-lobed leaf curling from each crest."""
    cv.rect(u0, u1, v0, v1, PAL[ground])
    hgt = v1 - v0
    mid = (v0 + v1) / 2
    asp = cv.w / cv.h
    n = max(2, int(round((u1 - u0) * asp / hgt / 1.1)))
    lam = (u1 - u0) / n
    inside = (cv.u >= u0) & (cv.u < u1)
    t = (cv.u - u0) / lam * 2 * math.pi
    sv = mid + hgt * 0.18 * np.sin(t)
    d = np.abs(cv.v - sv) * cv.h
    cv.put(soft(d - hgt * cv.h * 0.035, 1.0) * inside, PAL[stem])
    for k in range(n * 2):
        cu = u0 + (k + 0.5) * lam / 2
        up = 1 if k % 2 == 0 else -1
        cvv = mid + up * hgt * 0.18
        for j, ang in enumerate((-0.9, 0.0, 0.9)):
            lx = cu + math.sin(ang) * hgt * 0.22 / asp
            ly = cvv + up * math.cos(ang) * hgt * 0.22
            du = (cv.u - lx) * asp / (hgt * 0.13)
            dv = (cv.v - ly) / (hgt * (0.2 if j == 1 else 0.15))
            blob = soft(np.sqrt(du * du + dv * dv) - 1.0, 0.08)
            cv.put(blob, PAL['ink'], 0.9)
            du2 = (cv.u - lx) * asp / (hgt * 0.1)
            dv2 = (cv.v - ly) / (hgt * (0.16 if j == 1 else 0.12))
            cv.put(soft(np.sqrt(du2 * du2 + dv2 * dv2) - 1.0, 0.08), PAL[leaf[j % 2 == 1]])


def bands(cv, u0, u1, v0, v1, order):
    """Stripes across a beam's height (vertical bands), each (colour, share)."""
    tot = sum(s for _, s in order)
    u = u0
    for colour, s in order:
        w = (u1 - u0) * s / tot
        cv.rect(u, u + w, v0, v1, PAL[colour])
        u += w


def rule(cv, u0, u1, v, thick_px, colour):
    cv.rect(u0, u1, v - thick_px / cv.h / 2, v + thick_px / cv.h / 2, PAL[colour])


def head(cv, u0, u1, v0, v1, flip=False):
    """머리초: graded stripes from the post, then a lotus rosette in a roundel, then stripes into the scroll."""
    asp = cv.w / cv.h
    w = u1 - u0
    st = [('ink', 0.6), ('white', 1), ('blue', 1.6), ('lblue', 1.1), ('white', 0.8), ('ver', 1.4), ('ink', 0.5)]
    if flip:
        st = st[::-1]
    sw = w * 0.22
    if not flip:
        bands(cv, u0, u0 + sw, v0, v1, st)
        bands(cv, u1 - sw * 0.6, u1, v0, v1, st[::-1][:4])
        cu = u0 + sw + (w - sw * 1.6) / 2
    else:
        bands(cv, u1 - sw, u1, v0, v1, st)
        bands(cv, u0, u0 + sw * 0.6, v0, v1, st[::-1][3:])
        cu = u0 + sw * 0.6 + (w - sw * 1.6) / 2
    a, b = (u0 + sw, u1 - sw * 0.6) if not flip else (u0 + sw * 0.6, u1 - sw)
    cv.rect(a, b, v0, v1, PAL['green'])
    cvv = (v0 + v1) / 2
    hh = (v1 - v0)
    u = (cv.u - cu) * asp
    vv = cv.v - cvv
    ring = np.sqrt(u * u + vv * vv)
    cv.put(soft(ring - hh * 0.47, 1.0 / cv.h), PAL['ink'])
    cv.put(soft(ring - hh * 0.44, 1.0 / cv.h), PAL['white'])
    cv.put(soft(ring - hh * 0.40, 1.0 / cv.h), PAL['blue'])
    lotus(cv, cu, cvv, hh * 0.38, aspect=asp, petals=8, layers=2)
    # half-palmettes in the corners of the green field
    for su in (-1, 1):
        for sv in (-1, 1):
            lx = cu + su * hh * 0.62 / asp
            ly = cvv + sv * hh * 0.33
            du = (cv.u - lx) * asp / (hh * 0.2)
            dv = (cv.v - ly) / (hh * 0.12)
            cv.put(soft(np.sqrt(du * du + dv * dv) - 1, 0.1) * ((cv.u > a) & (cv.u < b)), PAL['yel'])


def pearls(cv, u0, u1, v0, v1, ground='green', pearl='white'):
    cv.rect(u0, u1, v0, v1, PAL[ground])
    asp = cv.w / cv.h
    hh = v1 - v0
    n = int((u1 - u0) * asp / (hh * 1.3))
    cvv = (v0 + v1) / 2
    for k in range(n):
        cu = u0 + (k + 0.5) * (u1 - u0) / n
        d = np.sqrt(((cv.u - cu) * asp) ** 2 + (cv.v - cvv) ** 2)
        cv.put(soft(d - hh * 0.34, 1.0 / cv.h), PAL['ink'])
        cv.put(soft(d - hh * 0.28, 1.0 / cv.h), PAL[pearl])


def paint_lines():
    """긋기단청 for the plain hall: a green ground with white and black rules only; the coffers bare pine."""
    cv = Canvas(2048, 2048, PAL['green'])
    for (a, b) in ((0.0, 0.16), (0.25, 0.31), (0.36, 0.46)):
        for vv, w, c in ((a + 0.01 * (b - a) / 0.16, 10, 'ink'), (a + 0.02 * (b - a) / 0.16, 6, 'white'), (b - 0.02 * (b - a) / 0.16, 6, 'white'), (b - 0.01 * (b - a) / 0.16, 10, 'ink')):
            rule(cv, 0, 1, vv, w, c)
        bands(cv, 0.0, 0.07, a, b, [('ink', 1), ('white', 1), ('red', 3), ('white', 1)])
        bands(cv, 0.93, 1.0, a, b, [('white', 1), ('red', 3), ('white', 1), ('ink', 1)])
    cv.rect(0.0, 1.0, 0.17, 0.22, PAL['green'])
    cv.rect(0.0, 1.0, 0.31, 0.34, PAL['red'])
    pine = (0.55, 0.4, 0.25)
    cv.rect(0.0, 0.5, 0.5, 1.0, pine)
    # the boards' grain, and the joints between three boards
    g = 0.5 + 0.5 * np.sin(cv.v * 900 + 6 * np.sin(cv.u * 40) + 3 * np.sin(cv.v * 31))
    cv.put((cv.u < 0.5) & (cv.v >= 0.5), (0.42, 0.29, 0.17), 0.0)
    cv.put(((cv.u < 0.5) & (cv.v >= 0.5)) * (g > 0.82), (0.45, 0.31, 0.18), 0.6)
    for k in (1, 2):
        cv.rect(0.0, 0.5, 0.5 + k / 6 - 0.0012, 0.5 + k / 6 + 0.0012, (0.2, 0.13, 0.08))
    cv.rect(0.5, 0.75, 0.5, 0.75, PAL['green'])
    cv.rect(0.75, 1.0, 0.5, 0.75, PAL['red'])
    cv.rect(0.5, 0.75, 0.75, 1.0, PAL['white'])
    cv.rect(0.75, 1.0, 0.75, 1.0, PAL['blue'])
    return cv.image('dancheong')


def paint_oeri(n=512):
    """A Baekje patterned tile of Oe-ri (외리 문양전), the lotus-and-cloud design: a raised frame, a lotus
    of eight petals in a beaded ring, and a cloud curl in each corner. Returns (colour, height) pictures."""
    yy, xx = np.mgrid[0:n, 0:n]
    u = (xx + 0.5) / n * 2 - 1
    v = (yy + 0.5) / n * 2 - 1
    hgt = np.full((n, n), 0.25, np.float32)
    frame = np.maximum(np.abs(u), np.abs(v))
    hgt = np.where(frame > 0.88, 0.75, hgt)
    hgt = np.where(frame > 0.97, 0.45, hgt)
    r = np.sqrt(u * u + v * v)
    a = np.arctan2(v, u)
    ph = np.mod(a + math.pi / 8, math.pi / 4) - math.pi / 8
    reach = 0.2 + 0.2 * np.cos(ph * 4) ** 0.7
    petal = np.clip(1 - (r / reach) ** 2, 0, 1) ** 0.5
    hgt = np.maximum(hgt, 0.25 + 0.6 * petal * (r > 0.11))
    hgt = np.where(r < 0.11, 0.9, hgt)
    for k in range(6):
        sx, sy = 0.06 * math.cos(k * math.pi / 3), 0.06 * math.sin(k * math.pi / 3)
        hgt = np.where(np.sqrt((u - sx) ** 2 + (v - sy) ** 2) < 0.018, 0.65, hgt)
    # the beaded ring
    ring = (r > 0.47) & (r < 0.5)
    hgt = np.where(ring, 0.6, hgt)
    for k in range(24):
        ba = k * 2 * math.pi / 24
        bx, by = 0.56 * math.cos(ba), 0.56 * math.sin(ba)
        d = np.sqrt((u - bx) ** 2 + (v - by) ** 2)
        hgt = np.maximum(hgt, np.where(d < 0.035, 0.3 + 0.45 * np.sqrt(np.clip(1 - (d / 0.035) ** 2, 0, 1)), 0))
    # cloud curls in the corners: a spiral line, raised
    t = np.linspace(0, 3.4 * math.pi, 220)
    for cx, cy, sgn in ((0.66, 0.66, 1), (-0.66, 0.66, -1), (-0.66, -0.66, 1), (0.66, -0.66, -1)):
        rad = 0.02 + 0.0125 * t
        px = cx + sgn * rad * np.cos(t + (0 if cx > 0 else math.pi))
        py = cy + rad * np.sin(t + (0 if cx > 0 else math.pi)) * (1 if cy > 0 else -1)
        best = np.full((n, n), 9.0, np.float32)
        for qx, qy in zip(px[::2], py[::2]):
            best = np.minimum(best, (u - qx) ** 2 + (v - qy) ** 2)
        d = np.sqrt(best)
        hgt = np.maximum(hgt, np.where(d < 0.022, 0.3 + 0.4 * np.clip(1 - d / 0.022, 0, 1), 0))
    hgt = np.clip(hgt, 0, 1).astype(np.float32)
    # grey clay from a reducing kiln: the hollows dark with old grime, the high parts worn paler
    lo = np.array([0.15, 0.15, 0.15], np.float32)
    hi = np.array([0.36, 0.35, 0.33], np.float32)
    k = (hgt[..., None] - 0.2) / 0.7
    col = lo * (1 - k) + hi * k
    cimg = bpy.data.images.new('oeri_col', n, n, alpha=False)
    cimg.pixels.foreach_set(np.concatenate([np.clip(col, 0, 1), np.ones((n, n, 1), np.float32)], axis=2).ravel())
    cimg.pack()
    himg = bpy.data.images.new('oeri_h', n, n, alpha=False)
    himg.pixels.foreach_set(np.concatenate([np.repeat(hgt[..., None], 3, axis=2), np.ones((n, n, 1), np.float32)], axis=2).ravel())
    himg.pack()
    himg.colorspace_settings.name = 'Non-Color'
    return cimg, himg


def oeri_mat():
    cimg, himg = paint_oeri()
    nt, b = bkit.make(M, 'oeri', 0.78)
    uvn = nt.nodes.new('ShaderNodeUVMap')
    uvn.uv_map = 'UVMap'
    outs = []
    for img in (cimg, himg):
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = img
        t.interpolation = 'Cubic'
        bkit.link(nt, uvn.outputs['UV'], t.inputs['Vector'])
        outs.append(t.outputs['Color'])
    c = bkit.coord(nt)
    col = bkit.multiply_rgb(nt, outs[0], bkit.ramp(nt, bkit.noise(nt, 9, 6, c), [(0.3, (0.8, 0.8, 0.8)), (0.7, (1.1, 1.08, 1.04))]))
    bkit.link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, bkit.noise(nt, 30, 5, c), 0.7, 0.9)
    bkit.bump(nt, b, outs[1], 1.0, 0.012)
    bkit.bump(nt, b, bkit.noise(nt, 70, 6, c, 0.7), 0.3, 0.002)


def paint_dancheong():
    if ST['paint'] == 'line':
        return paint_lines()
    cv = Canvas(2048, 2048, PAL['red'])
    # A: the lintel's face (v 0.00-0.16) and underside (0.17-0.22), u 0..1 = post centre to post centre
    v0, v1 = 0.0, 0.16
    head(cv, 0.06, 0.3, v0, v1)
    head(cv, 0.7, 0.94, v0, v1, flip=True)
    honeysuckle(cv, 0.3, 0.7, v0 + 0.022, v1 - 0.022)
    for vv in (v0 + 0.012, v1 - 0.012):
        rule(cv, 0.3, 0.7, vv, 14, 'green')
        rule(cv, 0.3, 0.7, vv, 4, 'white')
    cv.rect(0.0, 0.06, v0, v1, PAL['red'])
    cv.rect(0.94, 1.0, v0, v1, PAL['red'])
    pearls(cv, 0.0, 1.0, 0.17, 0.22, 'green', 'white')
    # B: the beam over the bracket arms (장여): face 0.25-0.31, underside 0.31-0.34
    cv.rect(0.0, 1.0, 0.25, 0.31, PAL['green'])
    for vv in (0.255, 0.305):
        rule(cv, 0, 1, vv, 6, 'white')
    for k in range(16):
        bands(cv, k / 16 + 0.02, k / 16 + 0.045, 0.262, 0.298, [('ink', 1), ('ver', 2), ('yel', 2), ('ver', 2), ('ink', 1)])
    cv.rect(0, 1, 0.31, 0.34, PAL['red'])
    # B2: the round purlin (도리), around it 0.36-0.46: red-brown with white and green rules, banded at the ends
    cv.rect(0, 1, 0.36, 0.46, PAL['red'])
    for vv in (0.37, 0.45):
        rule(cv, 0, 1, vv, 10, 'green')
    bands(cv, 0.0, 0.08, 0.36, 0.46, [('ink', 1), ('white', 1), ('green', 2), ('white', 1), ('ver', 2)])
    bands(cv, 0.92, 1.0, 0.36, 0.46, [('ver', 2), ('white', 1), ('green', 2), ('white', 1), ('ink', 1)])
    # C: one ceiling coffer (u 0-0.5, v 0.5-1.0) = one board two metres square
    c0u, c0v = 0.0, 0.5
    cv.rect(c0u, c0u + 0.5, c0v, c0v + 0.5, PAL[ST['coffer']] if ST['coffer'] in PAL else PAL['blue'])
    asp = 1.0
    cu, cvv = c0u + 0.25, c0v + 0.25
    d = np.sqrt((cv.u - cu) ** 2 + (cv.v - cvv) ** 2)
    sq = np.maximum(np.abs(cv.u - cu), np.abs(cv.v - cvv))
    inq = (cv.u < c0u + 0.5) & (cv.v >= c0v)
    cv.put(soft(sq - 0.235, 1 / 2048) * inq, PAL['green'])
    cv.put(soft(sq - 0.222, 1 / 2048) * inq, PAL['white'])
    cv.put(soft(sq - 0.214, 1 / 2048) * inq, PAL['red'])
    cv.put(soft(d - 0.19, 1 / 2048) * inq, PAL['ink'])
    cv.put(soft(d - 0.185, 1 / 2048) * inq, PAL['white'])
    cv.put(soft(d - 0.175, 1 / 2048) * inq, PAL[ST['coffer']] if ST['coffer'] in PAL else PAL['blue'])
    lotus(cv, cu, cvv, 0.165, petals=8, layers=3, colours=('white', 'pink', 'white'))
    # corner half-palmettes on the red
    for su in (-1, 1):
        for sv in (-1, 1):
            for j, (dx, dy) in enumerate(((0.0, 0.0), (0.028, -0.01), (-0.01, 0.028))):
                lx = cu + su * (0.18 - dx)
                ly = cvv + sv * (0.18 - dy)
                dd = np.sqrt((cv.u - lx) ** 2 + (cv.v - ly) ** 2)
                cv.put(soft(dd - (0.03 if j == 0 else 0.018), 1 / 2048) * inq, PAL['ink'])
                cv.put(soft(dd - (0.024 if j == 0 else 0.013), 1 / 2048) * inq, PAL['yel' if j == 0 else 'lgreen'])
    # D: plain grounds for small painted pieces (u 0.5-1, v 0.5-1): green, red, white, blue blocks
    cv.rect(0.5, 0.75, 0.5, 0.75, PAL['green'])
    cv.rect(0.75, 1.0, 0.5, 0.75, PAL['red'])
    cv.rect(0.5, 0.75, 0.75, 1.0, PAL['white'])
    cv.rect(0.75, 1.0, 0.75, 1.0, PAL['blue'])
    return cv.image('dancheong')


# ------------------------------------------------------------------ materials

M = {}


def materials():
    img = paint_dancheong()
    hk.image_mat(M, 'dancheong', img, rough=0.72, extension='EXTEND', grime=1.5)
    # red lacquered posts and sills (주칠), the grain under the paint
    bkit.timber(M, 'redlac', lo=ST['post'][0], hi=ST['post'][1], axis='Z', rough=(0.42, 0.6) if ST['paint'] == 'full' else (0.6, 0.8), wear=0.02, lacquer=ST['paint'] == 'full')
    bkit.timber(M, 'greenlac', lo=(0.12, 0.3, 0.24), hi=(0.2, 0.44, 0.34), axis='X', rough=(0.55, 0.7), wear=0.015, lacquer=True)
    lo, hi = ST['lime']
    bkit.plaster(M, 'lime', lo=lo, hi=hi, stain=tuple(x * 0.72 for x in lo), rough=(0.88, 0.97))
    if ST['dado'] == 'oeri':
        oeri_mat()
    bkit.dressed_stone(M, 'granite', tint=(0.5, 0.48, 0.44), pieces=False, grime=None, lichen=0.0, scale=1.6, rough=(0.62, 0.85))
    floor_tile()
    silk()


def floor_tile():
    """Grey fired-clay floor tiles in a grid, lime mortar in the joints, each tile its own shade and wear."""
    nt, b = bkit.make(M, 'tile', 0.6)
    c = bkit.coord(nt)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    bkit.link(nt, c, sep.inputs[0])
    gx = bkit.math_node(nt, 'DIVIDE', sep.outputs['X'], TILE)
    gy = bkit.math_node(nt, 'DIVIDE', sep.outputs['Y'], TILE)
    fx = bkit.math_node(nt, 'FRACT', gx)
    fy = bkit.math_node(nt, 'FRACT', gy)
    ix = bkit.math_node(nt, 'FLOOR', gx)
    iy = bkit.math_node(nt, 'FLOOR', gy)
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    bkit.link(nt, ix, comb.inputs[0])
    bkit.link(nt, iy, comb.inputs[1])
    wn = nt.nodes.new('ShaderNodeTexWhiteNoise')
    bkit.link(nt, comb.outputs[0], wn.inputs['Vector'])
    own = wn.outputs['Value']
    # distance to the tile's nearest edge, metres
    ex = bkit.math_node(nt, 'MINIMUM', fx, bkit.math_node(nt, 'SUBTRACT', 1.0, fx))
    ey = bkit.math_node(nt, 'MINIMUM', fy, bkit.math_node(nt, 'SUBTRACT', 1.0, fy))
    e = bkit.math_node(nt, 'MULTIPLY', bkit.math_node(nt, 'MINIMUM', ex, ey), TILE)
    # a ragged joint: wider where an edge has chipped
    chip = bkit.math_node(nt, 'MULTIPLY', bkit.noise(nt, 40, 4, c), 0.004)
    joint = bkit.ramp(nt, bkit.math_node(nt, 'SUBTRACT', e, chip), [(0.0, (1, 1, 1)), (0.0035, (1, 1, 1)), (0.006, (0, 0, 0))])
    jf = nt.nodes.new('ShaderNodeSeparateColor')
    bkit.link(nt, joint, jf.inputs[0])
    jm = jf.outputs['Red']
    tone = bkit.ramp(nt, own, [(0.0, (0.15, 0.15, 0.148)), (0.4, (0.18, 0.177, 0.17)), (0.75, (0.21, 0.205, 0.19)), (0.94, (0.24, 0.22, 0.19)), (1.0, (0.26, 0.22, 0.18))])
    clay = bkit.noise(nt, 18, 6, c, 0.65)
    col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', clay, 0.5), tone, (0.1, 0.1, 0.1))
    # fire clouding from the kiln, and the pale burnish where feet have worn the faces
    col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 4.5, 5, c), [(0.55, (0, 0, 0)), (0.8, (0.6, 0.6, 0.6))]), col, (0.07, 0.07, 0.075))
    wear = bkit.ramp(nt, bkit.noise(nt, 0.35, 3, c), [(0.4, (0, 0, 0)), (0.75, (0.35, 0.35, 0.35))])
    col = bkit.mix_rgb(nt, wear, col, (0.25, 0.245, 0.23))
    col = bkit.mix_rgb(nt, jm, col, (0.42, 0.4, 0.36))
    bkit.link(nt, col, b.inputs['Base Color'])
    rf = bkit.math_node(nt, 'ADD', bkit.math_node(nt, 'MULTIPLY', own, 0.4), bkit.math_node(nt, 'MULTIPLY', clay, 0.4))
    rf = bkit.math_node(nt, 'SUBTRACT', rf, bkit.math_node(nt, 'MULTIPLY', bkit.noise(nt, 0.35, 3, c), 0.25))
    rf = bkit.math_node(nt, 'MAXIMUM', rf, jm)
    bkit.rough_map(nt, b, rf, 0.42, 0.95)
    # relief: the joint sunk, each face a little cushioned and pitted
    cush = bkit.math_node(nt, 'MINIMUM', bkit.math_node(nt, 'MULTIPLY', e, 60.0), 1.0)
    bkit.bump(nt, b, bkit.math_node(nt, 'SUBTRACT', cush, bkit.math_node(nt, 'MULTIPLY', jm, 0.6)), 0.9, 0.006)
    bkit.bump(nt, b, bkit.noise(nt, 55, 6, c, 0.7), 0.25, 0.002)


def silk():
    """Crimson silk: a fine weave, darker in the folds' hollows (the bake's occlusion adds those)."""
    nt, b = bkit.make(M, 'silk', 0.55)
    c = bkit.coord(nt)
    col = bkit.ramp(nt, bkit.noise(nt, 3, 5, c), [(0.3, tuple(x * 0.8 for x in SILK)), (0.7, tuple(min(1, x * 1.18) for x in SILK))])
    weave = bkit.wave(nt, 260, 0.0, 0.0, c, 'X', True)
    col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', weave, 0.12), col, tuple(min(1, x * 1.6) for x in SILK))
    bkit.link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, bkit.noise(nt, 20, 4, c), 0.45, 0.62)
    b.inputs['Sheen Weight'].default_value = 0.6
    b.inputs['Sheen Tint'].default_value = (1.0, 0.75, 0.7, 1)


# ------------------------------------------------------------------ the modules


def uv_metres(scale=1.0):
    return lambda key, co: tuple(q * scale for q in hk._metres(key, co))


def post(x):
    """A round post with a slight swell (배흘림) a third of the way up, from its seat to the lintel's top."""
    h = POST_TOP - 0.1
    prof = []
    for i in range(13):
        t = i / 12
        swell = 1.0 + 0.04 * math.sin(math.pi * min(1, t / 0.66) * 0.5) - 0.07 * max(0, t - 0.33) / 0.67
        prof.append((R * swell, t * h))
    lathe('redlac', prof, x, PY, 0.1, seg=20, cap=False)


def post_base(x):
    """주초: a squared granite block sunk to its top in the floor, a round seat (주좌) raised on it."""
    boxuv('granite', x - 0.5, x + 0.5, PY - 0.5, PY + 0.5, -0.25, 0.012, skip=('-z',))
    lathe('granite', [(0.43, 0.0), (0.43, 0.035), (0.415, 0.055), (0.39, 0.065), (0.37, 0.1), (0.0, 0.1)], x, PY, 0.0, seg=28, cap=False)


def bearing_block(name, x, y, z, s, h):
    """주두 / 소로: a block square in plan whose lower part is cut back in a curve (굽)."""
    k = s * 0.5 * math.sqrt(2)
    prof = [(k - 0.18 * s * math.sqrt(2) * (1 - math.sin(i / 5 * math.pi / 2)), i / 5 * h * 0.55) for i in range(6)] + [(k, h)]
    lathe(name, prof, x, y, z, seg=4, a0=math.pi / 4)


def arm(name, x, y, z, length, h, thick, along='x'):
    """첨차: a bracket arm along the wall, its lower ends cut back in a curve."""
    L = length / 2
    pts = []
    n = 6
    for i in range(n + 1):
        t = i / n
        pts.append((-L + t * 0.3, h * 0.5 * (1 - math.sin(t * math.pi / 2))))
    pts.append((L - 0.3, 0))
    for i in range(n + 1):
        t = i / n
        pts.append((L - 0.3 + t * 0.3, h * 0.5 * math.sin(t * math.pi / 2)))
    pts.append((L, h))
    pts.append((-L, h))
    bkit.extrude_profile(name, pts, thick, (x, y, z), 0.0 if along == 'x' else math.pi / 2)


def bracket(x):
    """On each post: a bearing block, a bracket arm along the wall, and a small block at each end of it."""
    z = POST_TOP
    bearing_block('greenlac', x, PY, z, 0.62, 0.3)
    arm('greenlac', x, PY, z + 0.3, 1.7, 0.26, 0.22)
    for sx in (-0.62, 0.62):
        bearing_block('greenlac', x + sx, PY, z + 0.56, 0.32, 0.15)
    bearing_block('greenlac', x, PY, z + 0.56, 0.36, 0.15)


def lintel_uv(x0, x1, z0, z1, y0, y1, faces):
    """UVs into the dancheong picture: the face along u from post to post, the underside below it."""
    L = x1 - x0
    (fa, fb), (ba, bb) = faces

    def f(key, co):
        u = (co.x - x0) / L
        if key in ('-y', '+y'):
            return (u, fa + (co.z - z0) / (z1 - z0) * (fb - fa))
        if key == '-z':
            return (u, ba + (co.y - y0) / (y1 - y0) * (bb - ba))
        return (0.62, 0.62)
    return f


def frieze(x0):
    """One bay of the frieze: lintel (창방), the plastered panel over it with an inverted-V strut at its
    middle and small blocks, the beam (장여) on the bracket arms, and the round purlin (도리)."""
    x1 = x0 + BAY
    y0, y1 = PY - 0.17, PY + 0.17
    z0, z1 = LINTEL
    boxuv('dancheong', x0, x1, y0, y1, z0, z1, uv=lintel_uv(x0, x1, z0, z1, y0, y1, ((0.0, 0.16), (0.17, 0.22))), skip=('+z', '+x', '-x'))
    # the panel (포벽) between lintel and beam, set back from both faces
    boxuv('lime', x0, x1, PY - 0.07, PY + 0.07, z1, H - 0.48, skip=('+x', '-x', '+z', '-z'))
    # the inverted-V strut (인자형 화반) at mid-bay, as Anak no. 3 and Ssangyeongchong draw it
    cx = x0 + BAY / 2
    hh = H - 0.48 - 0.18 - z1
    s = 0.62
    pts = [(-s - 0.1, 0), (-s + 0.08, 0), (0, hh - 0.14), (s - 0.08, 0), (s + 0.1, 0), (0.09, hh), (-0.09, hh)]
    bkit.extrude_profile('greenlac', pts, 0.2, (cx, PY, z1), 0.0)
    bearing_block('greenlac', cx, PY, H - 0.48 - 0.18, 0.34, 0.18)
    # the beam on the bracket arms
    zb0, zb1 = H - 0.48, H - 0.28
    boxuv('dancheong', x0, x1, PY - 0.13, PY + 0.13, zb0, zb1, uv=lintel_uv(x0, x1, zb0, zb1, PY - 0.13, PY + 0.13, ((0.25, 0.31), (0.31, 0.34))), skip=('+z', '+x', '-x'))
    # the round purlin, half sunk into the ceiling's edge
    r = 0.17
    p = bkit.part('dancheong')
    n = 14
    rings = []
    for xx in (x0, x1):
        rings.append([p.bm.verts.new((xx, PY + r * math.cos(math.pi * k / n * 2), H - 0.28 + 0.02 + r * math.sin(math.pi * k / n * 2))) for k in range(n)])
    for k in range(n):
        k2 = (k + 1) % n
        f = p.bm.faces.new((rings[0][k], rings[1][k], rings[1][k2], rings[0][k2]))
        f.smooth = True
        for m, l in enumerate(f.loops):
            uu = 0.0 if m in (0, 3) else 1.0
            kk = k + (1 if m in (2, 3) else 0)
            l[p.uv].uv = (uu, 0.36 + 0.1 * kk / n)


def wall(x0):
    """The plastered wall between two posts, from the dado rail to under the lintel, a red rail (중인방)
    across it a third of the way up so the tall wall reads as a frame of timber filled with lime."""
    boxuv('lime', x0, x0 + BAY, 0.0, WT, 1.2, LINTEL[0], uv=uv_metres(0.5), skip=('+x', '-x', '+z', '-z'))
    boxuv('redlac', x0, x0 + BAY, -0.035, WT + 0.035, 3.3, 3.48, skip=('+x', '-x'))


def wall_low(x0):
    """The foot of the wall: a granite footing course, a red sill (하방), lime above it, and a red rail."""
    x1 = x0 + BAY
    boxuv('granite', x0, x1, -0.03, WT + 0.03, 0.0, 0.32, skip=('+x', '-x', '-z'))
    boxuv('redlac', x0, x1, -0.045, WT + 0.045, 0.32, 0.56, skip=('+x', '-x'))
    if ST['dado'] == 'oeri':
        # two courses of patterned tiles, 29 cm square, faced on the room side
        boxuv('lime', x0, x1, 0.0, WT, 0.56, 1.14, uv=uv_metres(0.5), skip=('+x', '-x', '+z', '-z', '-y'))
        T = 0.29
        quad('oeri', [(x0, -0.012, 0.56), (x1, -0.012, 0.56), (x1, -0.012, 1.14), (x0, -0.012, 1.14)],
             [(0, 0), (BAY / T, 0), (BAY / T, 2), (0, 2)])
    else:
        boxuv('lime', x0, x1, 0.0, WT, 0.56, 1.14, uv=uv_metres(0.5), skip=('+x', '-x', '+z', '-z'))
    boxuv('redlac', x0, x1, -0.04, WT + 0.04, 1.14, 1.3, skip=('+x', '-x'))


def ceiling(x0, y0):
    """Four coffers two metres square: painted boards (우물반자) in a grid of red frames (반자틀)."""
    for i in range(2):
        for j in range(2):
            bx, by = x0 + i * 2.0, y0 - (j + 1) * 2.0
            quad('dancheong', [(bx, by, H), (bx, by + 2, H), (bx + 2, by + 2, H), (bx + 2, by, H)],
                 [(0.0, 0.5), (0.0, 1.0), (0.5, 1.0), (0.5, 0.5)])
    fw, fd = 0.07, 0.16
    # the frames: whole ones down the middle of the module, half ones on its edges so modules tile
    for xx, a, b in ((x0, 0, fw), (x0 + 2.0, -fw, fw), (x0 + BAY, -fw, 0)):
        boxuv('redlac', xx + a, xx + b, y0 - BAY, y0, H - fd, H - 0.001, skip=('+z', '+y', '-y'))
    for yy, a, b in ((y0, -fw, 0), (y0 - 2.0, -fw, fw), (y0 - BAY, 0, fw)):
        boxuv('redlac', x0, x0 + BAY, yy + a, yy + b, H - fd, H - 0.001, skip=('+z', '+x', '-x'))
    # a gilt-bronze boss where four frames cross (연꽃 정자), the centre one whole
    lathe('redlac', [(0.15, 0), (0.15, 0.02), (0.1, 0.05), (0.0, 0.07)], x0 + 2.0, y0 - 2.0, H - fd - 0.07 + 0.0, seg=12, cap=False)


def floor(x0, y0):
    """One patch of floor, twelve tiles by twelve: a single quad, the joints in its texture and normal map."""
    quad('tile', [(x0, y0 - FP, 0), (x0 + FP, y0 - FP, 0), (x0 + FP, y0, 0), (x0, y0, 0)],
         [(0, 0), (1, 0), (1, 1), (0, 1)])


def swag(x0):
    """Silk hung in two swags under the lintel of a bay, gathered at the posts and at mid-bay, a pair of
    long ribbons falling from each gather (Anak no. 3)."""
    top = LINTEL[0] - 0.01
    yb = PY - 0.2
    for half in range(2):
        a = x0 + half * BAY / 2
        w = BAY / 2

        def fn(u, v, a=a, w=w):
            x = a + u * w
            sag = 0.62 * math.sin(math.pi * u) ** 0.8
            gather = 1 - math.sin(math.pi * u)
            z = top - v * (0.18 + sag)
            pleat = 0.035 * math.sin(u * 2 * math.pi * 7) * (0.4 + 0.6 * v) + 0.12 * v * math.sin(math.pi * u)
            y = yb - pleat - 0.04 * gather
            return (x, y, z)
        sheet('silk', fn, 28, 6, uv=lambda u, v: (u * 2, v * 0.6), thick=0.006)
    for gx in (x0, x0 + BAY / 2):
        for side in (-1, 1):
            def rb(u, v, gx=gx, side=side):
                x = gx + side * (0.04 + 0.05 * u) + 0.02 * math.sin(v * 5 + side)
                z = top - 0.12 - v * 1.25
                y = yb - 0.03 - 0.03 * math.sin(v * 3.1 + side) + 0.01 * u
                return (x, y, z)
            sheet('silk', rb, 1, 8, uv=lambda u, v: (u * 0.1, v), thick=0.004)
        # the knot at the gather
        lathe('silk', [(0.0, -0.06), (0.06, -0.04), (0.07, 0.0), (0.06, 0.04), (0.0, 0.06)], gx, yb - 0.03, top - 0.12, seg=10, cap=False)


def curtain(x0):
    """A front bay's side curtains: from under the lintel to the floor, tied back near each post."""
    top = LINTEL[0] - 0.02
    yb = PY - 0.28
    tie = 2.5
    for side, px in ((1, x0), (-1, x0 + BAY)):
        def fn(u, v, side=side, px=px):
            z = v * top
            if z > tie:
                t = (z - tie) / (top - tie)
                wdt = 0.22 + (1.25 - 0.22) * t ** 0.7
            else:
                t = (tie - z) / tie
                wdt = 0.22 + 0.4 * t ** 0.6
            x = px + side * (R + 0.02 + u * wdt)
            pleat = 0.05 * math.sin(u * math.pi * 2 * 4.5 + v * 2) * (wdt / 1.25 + 0.3)
            bulge = 0.08 * math.sin(math.pi * u) * (1 - abs(z - tie) / top)
            y = yb - pleat - bulge
            return (x, y, z)
        sheet('silk', fn, 16, 24, uv=lambda u, v: (u, v * 6), thick=0.006)
        # the tie: a cord with tassels
        tube_along('silk', [(px + side * (R + 0.02 + 0.11) - 0.14 * side, yb + 0.05, tie), (px + side * (R + 0.13), yb - 0.12, tie + 0.02), (px + side * (R + 0.28), yb + 0.0, tie)], 0.025, seg=8)


def front_sill(x0):
    """A front bay's threshold: a low granite step between the posts."""
    boxuv('granite', x0, x0 + BAY, -0.06, WT + 0.06, 0.0, 0.12, skip=('+x', '-x', '-z'))


# ------------------------------------------------------------------ the assembled bay (anchors are where each module stands)

materials()
# the floor and ceiling patches repeat anywhere in the room, so they bake apart from the walls (only
# their own neighbours shade them), or a post's shadow would print on every patch
FAR = -30.0
with module('floor', (0, FAR, 0)):
    floor(0, FAR)
with module('post-base', (0, 0, 0)):
    post_base(0)
with module('post', (0, 0, 0.1)):
    post(0)
with module('bracket', (0, 0, POST_TOP)):
    bracket(0)
with module('wall-low', (0, 0, 0)):
    wall_low(0)
with module('wall', (0, 0, 1.2)):
    wall(0)
with module('frieze', (0, 0, H)):
    frieze(0)
with module('ceiling', (0, FAR, H)):
    ceiling(0, FAR)
with module('swag', (0, 0, H)):
    swag(0)
# the front bay stands beside it so it is baked in its own light, the next post's base shading both
with module('front-sill', (BAY, 0, 0)):
    front_sill(BAY)
with module('curtain', (BAY, 0, 0)):
    curtain(BAY)

# neighbours that only shade the bake: the next posts and their blocks, the next bays' floor and ceiling
with context():
    for x in (BAY, 2 * BAY, -BAY):
        post_base(x)
        post(x)
        bracket(x)
    for x in (-BAY, BAY):
        frieze(x)
        ceiling(x, 0)
        ceiling(x, FAR)
    ceiling(0, FAR - BAY)
    ceiling(0, FAR + BAY)
    ceiling(0, 0)
    wall_low(-BAY)
    wall(-BAY)
    floor(0, 0)
    floor(FP, FAR)
    floor(-FP, FAR)

SIZES = {'tile': 1.0, 'dancheong': 1.0, 'redlac': 0.5, 'greenlac': 0.25, 'lime': 0.5, 'granite': 0.5, 'silk': 0.5, 'oeri': 0.5}

# ------------------------------------------------------------------ a whole hall from the kit, for the preview
NX, NY = 5, 3                     # bays across and deep: 20 m by 12 m


def assemble(place):
    W, D = NX * BAY, NY * BAY
    x0, y0 = -W / 2, -D / 2       # front wall line y0 (blender -Y), back wall line y0 + D
    yb = y0 + D
    for i in range(int(math.ceil(W / FP))):
        for j in range(int(math.ceil(D / FP))):
            place('floor', (x0 + i * FP, yb - j * FP, 0))
    for i in range(NX):
        for j in range(NY):
            place('ceiling', (x0 + i * BAY, yb - j * BAY, H))

    def line(ox, oy, rz, n, front=False):
        dx, dy = math.cos(rz), math.sin(rz)
        for k in range(n + 1):
            p = (ox + dx * k * BAY, oy + dy * k * BAY, 0)
            place('post-base', p, rz)
            place('post', (p[0], p[1], 0.1), rz)
            place('bracket', (p[0], p[1], POST_TOP), rz)
        for k in range(n):
            p = (ox + dx * k * BAY, oy + dy * k * BAY, 0)
            place('frieze', (p[0], p[1], H), rz)
            place('swag', (p[0], p[1], H), rz)
            if front:
                place('front-sill', p, rz)
                place('curtain', p, rz)
            else:
                place('wall-low', p, rz)
                place('wall', (p[0], p[1], 1.2), rz)
    line(x0, yb, 0.0, NX)                         # back wall, room toward -Y
    line(-x0, y0, math.pi, NX, front=True)        # front, room toward +Y
    line(x0, y0, math.pi / 2, NY)                 # left wall, room toward +X
    line(-x0, yb, -math.pi / 2, NY)               # right wall, room toward -X


VIEWS = [
    ((0.0, -5.2, 6.4), (0.0, 4.0, 2.6), 20),
    ((-6.0, 2.0, 2.2), (-9.0, 6.0, 6.2), 22),
    ((3.0, 3.2, 1.7), (0.0, -6.0, 3.2), 22),
]
LIGHTS = [('AREA', (0, 0, H - 0.6), 2200, 14.0, (0, 0, 0)), ('AREA', (0, -9, 3.5), 900, 12.0, (math.radians(80), 0, 0))]

stats = os.path.join('/tmp/halls', os.path.splitext(os.path.basename(out))[0] + '-stats.json')
os.makedirs('/tmp/halls', exist_ok=True)
hk.finish(out, M, SIZES, quick=QUICK, tex=TEX, assemble=assemble, views=VIEWS, lights=LIGHTS,
          sun=(3.0, (math.radians(62), 0, math.radians(200))), world=0.25, res=(960, 540) if QUICK else (1600, 900),
          pbr={'tile', 'lime', 'granite', 'redlac', 'greenlac', 'silk', 'dancheong', 'oeri'}, pbr_scale=0.5,
          bevels={'granite': 0.012, 'redlac': 0.008, 'greenlac': 0.01},
          preview_path=PREVIEW or f'/tmp/halls/hall-{STYLE}.png', stats_path=stats)
