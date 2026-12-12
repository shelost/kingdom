"""
King Muryeong's gold cap ornaments (무령왕 금제 관식, National Treasure 154) on the black silk cap
they were made for, modelled in Blender for the relic hall.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/muryeong-diadem.py -- \
        static/models/relics/muryeong-diadem.glb [--preview <png>] [--quick]

RECORD (Gongju National Museum; found by the king's head when the tomb was opened in 1971): a pair,
30.7 and 29.2 cm tall, each cut from one thin gold sheet about 2 mm thick at most: honeysuckle
(인동당초) vines rise from a tang, a great palmette blossom at the middle, a smaller one over it, a
three-tongued flame at the top, and long tongues of flame sweeping up both sides; two branches droop
at the foot, each with a flower and a spike. The two are not the same and neither is symmetrical.
127 small round spangles hang from each on twisted gold wire. The tang at the foot is bent to go into
the cap. The Old Book of Tang says the king of Baekje wore a black silk cap dressed with gold flowers
(烏羅冠 金花爲飾). See static/research/baekje-muryeong-king-diadem.jpg.
The outline of each sheet, every vine, petal, flame and the openings between them, is traced from the
museum's photograph of the pair (the picture above; 870 px to 30.7 cm and 847 px to 29.2 cm), so the
two differ as the real two do.
READING: the cap itself (no cloth survived): a tall rounded cap of black gauze with a band, and the
ornaments standing at its two sides, as the hall has shown them. Where the 127 spangles of each sit
(spread over the wider gold; the photograph shows them but not one by one). The sheet is cut flat:
the repoussé and punched lines inside the outline are left to the hammered surface and the spangles.
INVENTION: none intended. The tarnish is a light purplish bloom, as on the pieces today.

Z is up, the cap's front faces -Y (glTF +Z). The origin is the centre of the cap's foot, as in the
code-built crown (src/lib/stage/build/baekjeHats.ts, baekjeCrown).
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
from bkit import part  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rk.quick_on_cpu(QUICK)

T = 0.0007
EPS = 0.00004      # each cut shape sits a hair proud of the last, so shapes that cross never share a face


def px(x, y):
    """A point read off the museum's photograph of the left ornament (see the research picture)."""
    return (x - 437) / 2430.0, (870 - y) / 2430.0


def bez(p0, p1, p2, p3, n=14):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return out


class Sheet:
    """One ornament: shapes gathered flat, spangle points, then bent and placed."""

    def __init__(self):
        self.shapes = []
        self.spots = []

    def add(self, outline):
        self.shapes.append(outline)

    def flame(self, a, b, c, d, w0, w1=0.0004, n=14):
        """A tongue from a to d (photo pixels), full near its foot, drawn to a point."""
        sp = bez(px(*a), px(*b), px(*c), px(*d), n)
        self.add(rk.ribbon(sp, lambda t: w0 * (1 - t) ** 0.8 * (0.75 + 0.5 * math.sin(t * math.pi) ** 2) + w1))
        return sp

    def vine(self, pts, w):
        sp = [px(*p) for p in pts]
        sm = rk.spline([(x, y, 0) for (x, y) in sp], max(8, len(pts) * 5))
        self.add(rk.ribbon([(v.x, v.y) for v in sm], w))

    def petal(self, c, ang, ln, w, hook=0.0):
        """A honeysuckle petal from c (metres): a leaf with a pointed end, leaning as it goes."""
        sp = []
        for i in range(9):
            t = i / 8
            a = ang + hook * t * t
            sp.append((c[0] + math.cos(a) * ln * t, c[1] + math.sin(a) * ln * t))
        self.add(rk.ribbon(sp, lambda t: w * math.sin(min(t * 1.15, 1.0) * math.pi * 0.62 + 0.25) ** 1.2 * (1 - t ** 3) + 0.0003))
        self.spots.append((c[0] + math.cos(ang) * ln * 0.55, c[1] + math.sin(ang) * ln * 0.55))

    def blossom(self, cpx, r, n, up=math.pi / 2, fan=2.3, spots=True):
        """A palmette: n petals fanned about `up`, the middle one longest, the outer ones hooked back."""
        c = px(*cpx)
        for i in range(n):
            k = (i - (n - 1) / 2) / ((n - 1) / 2)
            self.petal(c, up + k * fan / 2, r * (1 - 0.3 * abs(k)), r * 0.36, hook=k * 0.5)
        # the cup the petals spring from
        ring = [(c[0] + math.cos(2 * math.pi * q / 10) * r * 0.2, c[1] + math.sin(2 * math.pi * q / 10) * r * 0.2) for q in range(10)]
        self.add(ring)
        self.spots.append(c)

    def build(self, M, rnd, scale=1.0):
        bm = part('gold').bm
        v0 = len(bm.verts)
        I = Matrix.Identity(4)
        for k, outline in enumerate(self.shapes):
            rk.plate('gold', [(x * scale, y * scale) for (x, y) in outline], T + k * EPS, I, 0.0)
        bm.verts.ensure_lookup_table()

        def bend(p):
            # the sheet is sprung a little round the cap and leans back at the top
            return Vector((p.x, p.y, p.z - 1.5 * p.x * p.x + 0.16 * p.y * p.y))

        for v in bm.verts[v0:]:
            v.co = M @ bend(v.co)
        for (x, y) in self.spots:
            p = bend(Vector((x * scale, y * scale, T + len(self.shapes) * EPS)))
            Ml = M @ Matrix.Translation(p)
            rk.spangle('spangle', Ml, 0, 0, 0, r=0.0027 + rnd.random() * 0.0005, drop=0.0006, rnd=rnd, seg=10)


def ornament(variant):
    s = Sheet()
    # the tang, and the hook at its foot
    s.add([px(404, 772), px(471, 772), px(469, 868), px(407, 866)])
    # the stems out of the tang
    s.vine([(437, 780), (436, 700), (432, 610), (436, 520)], 0.0075)
    s.vine([(425, 775), (395, 700), (385, 640), (400, 560)], 0.0045)
    s.vine([(450, 775), (480, 700), (492, 640), (476, 560)], 0.0045)
    # the tongues of flame up both sides: the outer ones sweep widest
    for (a, b, c, d, w) in (
        ((415, 770), (330, 720), (250, 640), (238, 498), 0.0115),
        ((418, 765), (345, 690), (285, 600), (268, 425), 0.0105),
        ((422, 760), (360, 650), (320, 520), (308, 348), 0.0095),
        ((428, 750), (395, 620), (375, 450), (380, 305), 0.0075),
        ((458, 770), (545, 720), (630, 660), (652, 568), 0.0115),
        ((455, 765), (535, 690), (585, 580), (592, 408), 0.0105),
        ((452, 760), (510, 650), (545, 500), (546, 338), 0.0095),
    ):
        if variant:
            d = (d[0] + (8 if d[0] > 437 else -6), d[1] - 14)
        s.flame(a, b, c, d, w)
    # the blossoms up the middle
    s.blossom((432, 520), 0.034, 7, fan=2.7)
    s.blossom((392, 600), 0.02, 5, up=2.3, fan=2.2)
    s.blossom((480, 600), 0.02, 5, up=0.85, fan=2.2)
    s.vine([(436, 520), (440, 430), (443, 370)], 0.006)
    s.blossom((443, 372), 0.027, 7, fan=2.6)
    s.vine([(443, 372), (448, 300), (452, 255)], 0.005)
    s.blossom((452, 258), 0.017, 5, fan=2.4)
    s.vine([(446, 320), (410, 290), (392, 250)], 0.0035)
    s.blossom((392, 252), 0.014, 5, up=1.9, fan=2.4)
    s.vine([(448, 320), (495, 300), (528, 272)], 0.0035)
    s.blossom((528, 274), 0.014, 5, up=1.2, fan=2.4)
    # the flame at the top: one long tongue and a shorter one each side
    s.flame((452, 255), (448, 215), (462, 170), (470, 122 if not variant else 112), 0.0075)
    s.flame((392, 250), (396, 215), (424, 190), (430, 164), 0.0055)
    s.flame((528, 272), (522, 240), (512, 215), (516, 194), 0.0055)
    # curling tendrils among the tongues
    for (c, r, a0, sweep) in (((352, 640), 0.011, -0.6, 4.2), ((520, 640), 0.011, 3.7, -4.2), ((340, 520), 0.009, -0.4, 4.0), ((530, 500), 0.009, 3.5, -4.0),
                              ((398, 440), 0.007, -0.5, 4.3), ((486, 440), 0.007, 3.6, -4.3)):
        cx, cy = px(*c)
        sp = [(cx + math.cos(a0 + sweep * t) * r * (1 - 0.62 * t), cy + math.sin(a0 + sweep * t) * r * (1 - 0.62 * t)) for t in (q / 14 for q in range(15))]
        s.add(rk.ribbon(sp, lambda t: 0.0034 * (1 - 0.65 * t)))
        s.spots.append((cx, cy + r * 0.5))
    # the two drooping branches at the foot, each with its flower and its spike
    s.vine([(412, 790), (350, 800), (300, 790), (262, 800)], 0.0045)
    s.blossom((258, 800), 0.017, 6, up=3.5, fan=3.6)
    s.flame((258, 800), (240, 830), (222, 860), (208, 902), 0.006)
    s.vine([(462, 790), (505, 800), (535, 830), (552, 872)], 0.0045)
    s.blossom((553, 876), 0.017, 6, up=-1.0, fan=3.6)
    s.flame((553, 876), (560, 905), (560, 935), (562, 962), 0.006)
    # a leaf under each branch where it leaves the tang
    s.flame((408, 790), (380, 770), (350, 760), (330, 772), 0.008)
    s.flame((466, 790), (492, 770), (520, 765), (540, 780), 0.008)
    return s


# ------------------------------------------------------------------ the cap of black gauze
PROFILE = [(0.104, 0.0), (0.11, 0.03), (0.113, 0.08), (0.108, 0.13), (0.093, 0.17), (0.07, 0.198), (0.04, 0.214), (0.012, 0.219), (0.0001, 0.22)]
sm = rk.spline([(r, z, 0) for (r, z) in PROFILE], 28)
rk.revolve('gauze', [(v.x, v.y) for v in sm], 48, squash=1.08)
rk.revolve('gauze', [(0.104, 0.0), (0.1, 0.0)], 48, squash=1.08)
# the band at the brow, a doubled strip of the same silk, and the seams of the cap's eight gores
rk.revolve('band', [(0.1055, -0.001), (0.1125, 0.004), (0.1135, 0.044), (0.112, 0.047)], 48, squash=1.08)
for i in range(8):
    a = (i + 0.5) * math.pi / 4
    pts = [Vector((v.x * math.sin(a) * 1.002, -v.x * math.cos(a) * 1.08 * 1.002, v.y)) for v in sm[5:]]
    rk.tube('band', pts, 0.0011, 4, caps=False)

# ------------------------------------------------------------------ the two ornaments at its sides
# Each is cut from the outline of the real one, traced off the museum's photograph of the pair (the
# left one in the picture is 30.7 cm tall, the right 29.2 cm; both stand on their tangs).
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'static', 'research', 'baekje-muryeong-king-diadem.jpg')
PIECES = (
    # crop (x0, y0, x1, y1), the tang's foot (x, y) in the picture, pixels per metre
    ((190, 110, 670, 1005), (437, 866), 870 / 0.307),
    ((735, 125, 1205, 1000), (967, 850), 847 / 0.292),
)
rnd = random.Random(154)
SPOTS = []
NTRI = []
for sgn, (crop, foot, ppm) in zip((1, -1), PIECES):
    f, mask = rk.photo_field(REF, crop, blur=2, encode=True)
    loops = rk.trace(f, 0.5)
    to_m = lambda x, y: ((x + crop[0] - foot[0]) / ppm, (foot[1] - (y + crop[1])) / ppm)
    loops = [[to_m(x, y) for (x, y) in rk.rdp(lp, 0.7)] for lp in loops]
    up = Vector((sgn * math.sin(0.07), 0, math.cos(0.07)))
    out = Vector((sgn * math.cos(0.07), 0, -math.sin(0.07)))
    # the tang goes down into the band; the sheet's origin is the tang's foot
    tang = (foot[1] - 772) / ppm
    M = rk.frame((sgn * 0.1165, -0.004, 0.058 - tang), (0, sgn, 0), up, out)

    def bend(p):
        # sprung a little round the cap and leaning back toward the top
        return Vector((p.x, p.y, p.z - 1.5 * p.x * p.x + 0.16 * p.y * p.y))

    NTRI.append(rk.traced_sheet('gold', loops, T, lambda p: M @ bend(p), min_area=(1.5 / ppm) ** 2 * 8))
    # 127 spangles on each, wired through the sheet where the gold is wide enough to take a hole
    import numpy as np
    er = mask.copy()
    for _ in range(4):
        er = er & np.roll(er, 1, 0) & np.roll(er, -1, 0) & np.roll(er, 1, 1) & np.roll(er, -1, 1)
    ys, xs = np.nonzero(er)
    pick = []
    order = list(range(len(xs)))
    rnd.shuffle(order)
    for i in order:
        x, y = xs[i], ys[i]
        if all((x - a) ** 2 + (y - b_) ** 2 > 18 ** 2 for (a, b_) in pick):
            pick.append((x, y))
        if len(pick) == 127:
            break
    for (x, y) in pick:
        u, v = to_m(x, y)
        Ml = M @ Matrix.Translation(bend(Vector((u, v, T))))
        rk.spangle('spangle', Ml, 0, 0, 0, r=0.0026 + rnd.random() * 0.0005, drop=0.0006, rnd=rnd, seg=10)
    SPOTS.append(len(pick))
    # the gold socket on the band that takes the tang
    bkit.box('gold', sgn * 0.1150, -0.004, 0.026, 0.004, 0.032, 0.03)
print('[diadem] spangles', SPOTS, 'sheet triangles', NTRI)

M_ = {}
rk.gold(M_, 'gold', 0.26, scale=110, vary=0.1, wear=(1.0, 0.8, 0.42), wear_dist=0.001, hammer=(300, 0.12), rough_var=(0.18, 0.36), grime=(0.3, 0.13, 0.08), grime_amt=0.35)
rk.gold(M_, 'spangle', 0.22, scale=200, vary=0.14)
nt, b = rk.plain(M_, 'gauze', (0.012, 0.011, 0.013), 0.82, scale=900, vary=0.5)
rk.plain(M_, 'band', (0.016, 0.014, 0.016), 0.7, scale=400, vary=0.4)

VIEWS = (((0.95, -0.75, 0.3), (0, 0, 0.14), 50), ((0.95, -0.06, 0.17), (0.11, 0, 0.15), 50), ((0.36, -0.1, 0.2), (0.11, 0, 0.17), 50))
objs = bkit.finish(OUT, M_, {'gold': 0.5, 'spangle': 0.125, 'gauze': 0.25, 'band': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.01, ground=None, pbr=('gold',), pbr_scale=1.0)
print('[diadem] triangles', rk.tri_count(objs))
