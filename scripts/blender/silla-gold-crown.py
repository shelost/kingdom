"""
The gold crown of Cheonmachong (천마총 금관, National Treasure 188), modelled in Blender for the relic hall.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/silla-gold-crown.py -- \
        static/models/relics/silla-gold-crown.glb [--preview <png>] [--quick]

RECORD (Gyeongju National Museum; dug from Cheonmachong, Hwangnam-dong tomb 155, in 1973): 32.5 cm
tall, the band about 20 cm across. Thin sheet gold throughout. A plain band with punched borders;
riveted inside it three tree uprights (出 one above another, four tiers, where the older crowns have
three) at the front and the two sides, and two antler uprights at the back; every arm ends in an onion
bud. The edges of every plate are lined with dots punched from behind. 58 comma-shaped jades (곡옥)
and several hundred round gold spangles hang on twisted gold wire, so the crown trembles. Two pendants
(수하식) hang from the band: a ring, a cord thick with small leaves, a pen-nib leaf at the end.
See static/research/silla-cheonmachong-gold-crown.jpg and silla-hwangnam-gold-crown.jpg.
READING: the exact count and place of each spangle (500 here) and jade; the wave line between the
band's dotted borders; the antlers' curve (they are bent in the ground).
INVENTION: none intended. The jades are shown clean and the gold bright, as worn, not as found.

Z is up; the crown's front faces -Y (glTF +Z). The origin is the centre of the band (the band runs
from -2.25 cm to +2.25 cm), as in the code-built crown (src/lib/stage/build/crownModels.ts, sillaCrown).
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
from bkit import part  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rk.quick_on_cpu(QUICK)
rnd = random.Random(188)

BAND_R = 0.095
BAND_H = 0.045
T = 0.0008            # the sheet, a little thicker than the real 0.6 mm so it holds a face at a distance
TOP = BAND_H / 2

# ------------------------------------------------------------------ the band: one strip bent round, lapped and riveted at the back
N = 120
bm = part('gold').bm
rows = []
for i in range(N):
    a = 2 * math.pi * i / N
    c, s = math.sin(a), -math.cos(a)
    rows.append([bm.verts.new(Vector((c * r, s * r, z))) for (r, z) in ((BAND_R, -TOP), (BAND_R, TOP), (BAND_R - T, TOP), (BAND_R - T, -TOP))])
for i in range(N):
    j = (i + 1) % N
    for k in range(4):
        k2 = (k + 1) % 4
        f = bm.faces.new((rows[i][k], rows[j][k], rows[j][k2], rows[i][k2]))
        f.smooth = k in (0, 2)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
# the lap at the back, with its two rivets
Mb = rk.ring_frame(math.pi, BAND_R, 0)
rk.plate('gold', [(-0.012, -TOP), (0.012, -TOP), (0.012, TOP), (-0.012, TOP)], T, Mb, 0.0)
for v in (-0.012, 0.012):
    rk.ball('gold', Mb @ Vector((0.006, v, T)), 0.0016, 8, 4)

# the band's borders: a dotted line along each edge, a second inside it, and a wave of dots between
for i in range(180):
    a = 2 * math.pi * i / 180
    M = rk.ring_frame(a, BAND_R, 0)
    for v in (TOP - 0.0022, -TOP + 0.0022):
        rk.dot('gold', M, 0, v, 0)
    for sgn in (1, -1):
        rk.dot('gold', M, 0, sgn * (TOP - 0.0068 + 0.0026 * math.sin(a * 30)), 0, 0.001, 0.0004)


# ------------------------------------------------------------------ the tree uprights (出 on 出, four tiers)
SW = 0.0135          # half the stem
AW = 0.013           # an arm's width
GAP = 0.016          # between the stem and an arm
TIERS = (0.022, 0.081, 0.140, 0.199)
RISE = 0.031         # an arm's rise above its tier to the foot of its bud
BUD = (0.0235, 0.0245)   # a bud's width and height
STEM_TOP = 0.224
APEX = (0.05, 0.056)
FOOT = -BAND_H + 0.004   # the upright runs down behind the band


def tree_outline():
    left = [(-SW, FOOT)]
    for i, y in enumerate(TIERS):
        k = 1 - i * 0.03
        x_out = -(SW + (GAP + AW) * k)
        x_in = x_out + AW
        left += [(-SW, y), (x_out, y)]
        left += rk.bud(x_out + AW / 2, y + RISE, AW, BUD[0], BUD[1])
        left += [(x_in, y + AW * 0.95), (-SW, y + AW * 0.95)]
    half = rk.bud(0, STEM_TOP, SW * 2, APEX[0], APEX[1], 9)
    left += half[:len(half) // 2 + 1]
    right = [(-x, y) for (x, y) in reversed(left[:-1])]
    return left + right


TREE = tree_outline()
TREE_DOTS = [(u, v) for (u, v) in rk.inset_points(TREE, 0.0034, 0.0019) if v > 0.003]


def hang_points_tree():
    """Where the spangles and the jades hang on one tree."""
    sp, jd = [], []
    v = 0.012
    k = 0
    while v < STEM_TOP - 0.004:
        sp.append(((-0.0055 if k % 2 else 0.0055) + (rnd.random() - 0.5) * 0.003, v))
        v += 0.0125
        k += 1
    for i, y in enumerate(TIERS):
        kx = 1 - i * 0.03
        xc = SW + (GAP + AW) * kx - AW / 2
        for s in (-1, 1):
            sp += [(s * (SW + GAP * 0.5), y + AW * 0.5), (s * xc, y + AW * 0.55), (s * xc, y + RISE * 0.62),
                   (s * (xc + 0.004), y + RISE + BUD[1] * 0.3), (s * (xc - 0.004), y + RISE + BUD[1] * 0.55),
                   # more on the arm's outer edge and along the stem's sides: the real crown is thick with them
                   (s * (xc + AW * 0.42), y + RISE * 0.25), (s * (xc + AW * 0.45), y + RISE * 0.9),
                   (s * (SW * 0.75), y + RISE * 0.75), (s * (SW + GAP * 0.5), y - 0.012)]
            jd.append((s * xc, y + RISE + BUD[1] * 0.42, 0.027 - i * 0.0015, s < 0))
        jd.append((0, y + 0.036, 0.03 - i * 0.002, i % 2 == 1))
    for (u, v) in ((-0.014, STEM_TOP + 0.02), (0.014, STEM_TOP + 0.02), (-0.008, STEM_TOP + 0.034), (0.009, STEM_TOP + 0.036), (0, STEM_TOP + 0.008)):
        sp.append((u, v))
    jd.append((0, STEM_TOP + 0.03, 0.026, False))
    return sp, jd


n_sp = 0
n_jd = 0
for ang in (0.0, 1.5, -1.5):
    M = rk.ring_frame(ang, BAND_R - T - 0.0003, TOP, flare=0.19)
    rk.plate('gold', TREE, T, M, -T)
    rk.dots('gold', M, TREE_DOTS, 0.0)
    sp, jd = hang_points_tree()
    for (u, v) in sp:
        rk.spangle('spangle', M, u, v, 0.0, r=0.0037 + rnd.random() * 0.0006, rnd=rnd, seg=10)
        n_sp += 1
    for (u, v, L, flip) in jd:
        rk.gogok('jade', M, u, v, 0.0, L, flip, rnd, rings=9)
        n_jd += 1
    # the two rivets that hold the upright to the band, seen from outside
    Mo = rk.ring_frame(ang, BAND_R, 0)
    for u in (-0.006, 0.006):
        rk.ball('gold', Mo @ Vector((u, 0.004, 0)), 0.0015, 8, 4)


# ------------------------------------------------------------------ the antler uprights at the back
def bez(p0, p1, p2, n=10):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


for sign in (1, -1):
    ang = sign * 2.36
    M = rk.ring_frame(ang, BAND_R - T - 0.0003, TOP, flare=0.22)
    # the beam: it climbs leaning toward the back of the head and sways as an antler does
    spine = []
    for i in range(25):
        t = i / 24
        y = FOOT + (0.262 - FOOT) * t
        x = sign * (0.012 * math.sin(max(y, 0) / 0.262 * math.pi * 1.5) + 0.03 * (max(y, 0) / 0.262) ** 1.3)
        spine.append((x, y))
    beam = rk.ribbon(spine, lambda t: 0.016 - 0.005 * t, tip=(0.011, 0.0225, 0.024))
    rk.plate('gold', beam, T, M, -T)
    rk.dots('gold', M, [(u, v) for (u, v) in rk.inset_points(beam, 0.0034, 0.0018) if v > 0.003], 0.0)
    sp = [(x + (rnd.random() - 0.5) * 0.004, y) for (x, y) in spine[4::1] if y > 0.008]
    jd = []
    # the tines: alternately to one side and the other, each curling up to a bud
    for k, (yb, side, ln) in enumerate(((0.045, 1, 0.05), (0.095, -1, 0.05), (0.148, 1, 0.046), (0.198, -1, 0.04))):
        j = min(range(len(spine)), key=lambda q: abs(spine[q][1] - yb))
        bx, by = spine[j]
        d = side * sign
        tine = bez((bx, by), (bx + d * ln * 0.75, by + ln * 0.1), (bx + d * ln * 0.82, by + ln * 0.95), 10)
        tp = rk.ribbon(tine, lambda t: 0.012 - 0.002 * t, tip=(0.01, 0.021, 0.022))
        rk.plate('gold', tp, T * 0.8, M, 0.0)
        rk.dots('gold', M, [(u, v) for (u, v) in rk.inset_points(tp, 0.0036, 0.0017) if abs(u - bx) > 0.009], T * 0.8)
        ex, ey = tine[-1]
        sp += [tine[4], tine[7], (ex + 0.004, ey + 0.012)]
        jd.append((ex, ey + 0.012, 0.024, d < 0))
    jd.append((spine[-1][0], spine[-1][1] + 0.012, 0.024, sign < 0))
    for (u, v) in sp:
        rk.spangle('spangle', M, u, v, T * 0.8, r=0.0037 + rnd.random() * 0.0006, rnd=rnd, seg=10)
        n_sp += 1
    for (u, v, L, flip) in jd:
        rk.gogok('jade', M, u, v, T * 0.8, L, flip, rnd, rings=9)
        n_jd += 1
    Mo = rk.ring_frame(ang, BAND_R, 0)
    for u in (-0.004, 0.004):
        rk.ball('gold', Mo @ Vector((u, 0.004, 0)), 0.0015, 8, 4)

# ------------------------------------------------------------------ what hangs on the band
jades_band = 58 - n_jd
for i in range(jades_band):
    a = -1.95 + i / (jades_band - 1) * 3.9
    M = rk.ring_frame(a, BAND_R, 0)
    rk.gogok('jade', M, 0, 0.012, 0.0, 0.033 - abs(a) * 0.002, i % 2 == 0, rnd, rings=9)
    n_jd += 1
band_sp = 500 - n_sp
per = max(band_sp // 2, 1)
for row, v in ((0, 0.006), (1, -0.011)):
    cnt = per if row == 0 else band_sp - per
    for i in range(cnt):
        a = -2.9 + (i + 0.5 * row) / cnt * 5.8
        M = rk.ring_frame(a, BAND_R, 0)
        rk.spangle('spangle', M, 0, v, 0.0, r=0.0038 + rnd.random() * 0.0006, rnd=rnd, seg=10)
        n_sp += 1
print(f'[crown] {n_sp} spangles, {n_jd} jades')


# ------------------------------------------------------------------ the two pendants (수하식)
def pendant(side):
    a = side * 1.2
    M = rk.ring_frame(a, BAND_R + 0.001, -TOP)
    # a wire loop through the band's lower edge, then the ring
    rk.torus('spangle', (0, -0.001, 0.001), 0.0035, 0.0005, M, 10, 4)
    rk.torus('gold', (0, -0.0135, 0.001), 0.0085, 0.0022, M, 20, 8)
    top = -0.0225
    for (du, length, leaf, n) in ((0.0, 0.2, 0.05, 44), (side * -0.004, 0.066, 0.036, 13)):
        # the cord of twisted wire
        bkit.beam_between('spangle', M @ Vector((du, top + 0.002, 0.001)), M @ Vector((du, top - length, 0.001)), 0.0007, seg=5)
        for k in range(n):
            v = top - 0.006 - (length - 0.012) * k / n
            th = k * 2.4
            rk.spangle('spangle', M, du + math.cos(th) * 0.0012, v, 0.001 + math.sin(th) * 0.0012 - 0.002, r=0.0034, drop=0.0, rnd=rnd, seg=6, wire_=False)
        # the pen-nib leaf at the end: two halves folded along the rib
        y0 = top - length
        for s in (1, -1):
            half = [(0, y0)]
            for q in range(1, 9):
                t = q / 9
                half.append((s * leaf * 0.24 * math.sin(t * math.pi) ** 0.7 * (1 - 0.35 * t), y0 - leaf * t))
            half.append((0, y0 - leaf))
            bmp = part('gold').bm
            fr = [bmp.verts.new(M @ Vector((du + x, y, 0.001 + abs(x) * -0.45 + 0.002))) for (x, y) in half]
            bk = [bmp.verts.new(M @ Vector((du + x, y, 0.001 + abs(x) * -0.45 + 0.002 - 0.0004))) for (x, y) in half]
            fs = [bmp.faces.new(fr), bmp.faces.new(list(reversed(bk)))]
            bmesh.ops.recalc_face_normals(bmp, faces=fs)


for s in (1, -1):
    pendant(s)

# ------------------------------------------------------------------ materials
M_ = {}
rk.gold(M_, 'gold', 0.27, scale=90, vary=0.1, wear=(1.0, 0.8, 0.42), wear_dist=0.0012, hammer=(260, 0.22), rough_var=(0.18, 0.36))
rk.gold(M_, 'spangle', 0.22, scale=200, vary=0.14)
# Cheonmachong's jades are milky, nearly white, clouded with pale green
rk.jade(M_, 'jade', 0.18, pale=(0.64, 0.75, 0.63), deep=(0.18, 0.43, 0.3))

VIEWS = (((0.0, -1.5, 0.12), (0, 0, 0.03), 50), ((0.75, -0.75, 0.42), (0, 0, 0.1), 50), ((0.05, -0.36, 0.2), (0, -0.09, 0.14), 60))
objs = bkit.finish(OUT, M_, {'gold': 0.5, 'spangle': 0.25, 'jade': 0.25}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.012, ground=None, pbr=('gold',), pbr_scale=1.0)
print('[crown] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
