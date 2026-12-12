"""
A Gaya potters' yard of the late 4th–5th century on a hillside, after the kilns at Haman Myosa-ri and
Changnyeong Yeocho-ri: two tunnel kilns climbing the slope, the stoke pads, the ash and waster dump, a
workshop, the drying racks, the firewood and the clay. Objects only, no ground: they stand on the plane
z = SLOPE * y (Y uphill), which the stage's ground follows round the yard.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/gaya-kiln.py -- \
        static/models/sites/gaya-kiln.glb [--preview <png>] [--quick]

RECORD (excavation):
- Changnyeong Yeocho-ri A (late 4th c.): a tunnel kiln surviving 13.0 m long, 1.6 m wide, 1.2 m high, no
  steps, a sharp drop at the firebox, the chamber floor about 18°, narrowing and rising to the flue; walls
  repaired three times. The ash dump starts about 5 m from the firebox and spreads 25 x 10 m. Found: a
  potter's anvil and kiln stands; big jars, steamers, stemmed cups and lids.
- Haman Myosa-ri (late 4th c.): kiln 2's chamber 6.5 x 1.55 m at about 15°, about 16 m with its dump; kiln 1
  2.3 m wide, 0.9 m high surviving; at least five kilns; an ash dump about 10 m across.
- Changnyeong Toecheon-ri: the largest Gaya kiln, 15.7 m long, its roof clay 1.3 m thick.
- Jincheon Samnyong-ri (Baekje): thirteen kilns and six workshop pit-houses together.
READING: pots coiled and beaten with anvil and paddle, finished on a turntable; the kilns fired reducing to
  the blue-grey of Gaya stoneware, ash falling as a green glaze on the shoulders; the long-necked jar on a
  stand, the stemmed cup with cut-out windows in its foot.
INVENTION: the stoke-pad shelter, the flue, the workshop's size, the racks, the woodpile, the clay pit, the
  counts, and the yard's plan.

Z up, Y uphill. Origin on the slope in front of the first kiln's stoke hole.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(400)
M = {}

SLOPE = math.tan(math.radians(17))
gz = lambda y: SLOPE * y       # the ground under any point


def post(name, x, y, h, r=0.08):
    z0 = gz(y)
    beam_between(name, (x, y, z0 - 0.3), (x + rng.uniform(-0.02, 0.02), y, z0 + h), r, r * 0.85, 8)


def kiln(cx, length, w0, w1, h0, h1, name='kiln'):
    """A kiln's crown above the slope: a long low hump, widest at the stoke end, rising with the hill.
    Its floor and chamber are under the ground and not shown; only what stands above it."""
    p = part(name)
    bm = p.bm
    uvl = p.uv
    rows = []
    N, K = 26, 14
    for i in range(N + 1):
        t = i / N
        y = 0.6 + t * length
        w = w0 + (w1 - w0) * t
        # the crown rises from the stoke face and falls away at the flue end
        h = (h0 + (h1 - h0) * t) * min(1.0, t * 9) * min(1.0, (1 - t) * 6 + 0.25)
        row = []
        for k in range(K + 1):
            u = -1 + 2 * k / K
            z = gz(y) + h * math.sqrt(max(0.0, 1 - u * u)) * (1 + 0.06 * math.sin(i * 2.3 + k * 1.1) * math.sin(k * 0.7)) - 0.25 * (abs(u) > 0.98)
            row.append(bm.verts.new((cx + u * w / 2 * (1 + 0.04 * math.sin(i * 1.7)), y, z)))
        rows.append(row)
    for i in range(N):
        for k in range(K):
            f = bm.faces.new((rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]))
            f.smooth = True
            for q, l in enumerate(f.loops):
                l[uvl].uv = ((k + (q in (1, 2))) / K, (i + (q >= 2)) / N * 3)


# ------------------------------------------------------------------ the two kilns
KILNS = ((0.0, True), (6.5, False))      # x of each, and whether it is firing
L = 12.0
for kx, firing in KILNS:
    kiln(kx, L, 3.4, 2.4, 1.3, 0.8)
    # the stoke face: the clay wall at the low end, the arched stoke hole, its firebox glowing or cold
    # a wall of clay daubed over stones, smoothed round the arch; scorched black above the hole
    arch = [(-1.6, -0.3)] + [(1.55 * math.cos(math.pi * (1 - i / 12)), 0.1 + 1.25 * math.sin(math.pi * (1 - i / 12))) for i in range(13)] + [(1.6, -0.3)]
    bkit.extrude_profile('clay', arch, 0.45, (kx, 0.82, gz(0.82)), 0.0)
    hole = [(-0.32, 0.0)] + [(0.32 * math.cos(math.pi * (1 - i / 8)), 0.5 + 0.32 * math.sin(math.pi * (1 - i / 8))) for i in range(9)] + [(0.32, 0.0)]
    bkit.extrude_profile('hole', hole, 0.04, (kx, 0.58, gz(0.58)), 0.0)
    if firing:
        bkit.extrude_profile('glow', [(-0.28, 0.02), (0.28, 0.02), (0.26, 0.36), (-0.26, 0.36)], 0.02, (kx, 0.555, gz(0.555)), 0.0)
    # the flue at the top: a short clay chimney, and a ring of stones holding the crown's foot
    fy = 0.6 + L - 0.4
    cyl('clay', kx, fy, gz(fy) + 0.2, gz(fy) + 1.0, 0.32, 0.24, 12)
    cyl('hole', kx, fy, gz(fy) + 0.99, gz(fy) + 1.01, 0.17, 0.17, 10)
    for i in range(16):
        y = 1.0 + i * (L - 1.0) / 15
        w = (3.4 + (2.4 - 3.4) * (y - 0.6) / L) / 2 + 0.15
        for sgn in (-1, 1):
            r = rng.uniform(0.12, 0.2)
            lathe('stone', [(0.0, -r * 0.4), (r, -r * 0.2), (r * 1.1, r * 0.3), (r * 0.6, r * 0.7), (0.0, r * 0.8)], kx + sgn * w, y, gz(y), 7, a0=rng.random())
    # the stoke pad: a level floor cut and filled in front of the hole
    pad = part('pad')
    # the fill's skirt runs out to meet the slope in front and at the sides
    pv = [pad.bm.verts.new(v) for v in ((kx - 3.0, -5.2, gz(-5.2) - 0.1), (kx + 3.0, -5.2, gz(-5.2) - 0.1), (kx + 3.0, 0.65, gz(0.65) - 0.3), (kx - 3.0, 0.65, gz(0.65) - 0.3))]
    top = [pad.bm.verts.new(v) for v in ((kx - 1.8, -3.0, 0.02), (kx + 1.8, -3.0, 0.02), (kx + 1.8, 0.65, 0.02), (kx - 1.8, 0.65, 0.02))]
    pad.bm.faces.new(top)
    for i in range(4):
        j = (i + 1) % 4
        try:
            pad.bm.faces.new((pv[i], pv[j], top[j], top[i]))
        except ValueError:
            pass
    # the shelter over the stoke pad: four posts and a thatched lean-to
    for x in (-1.7, 1.7):
        for y in (-2.8, 0.3):
            post('post', kx + x, y, 2.4 if y > 0 else 2.0)
    a, b = (kx - 2.1, -3.3, 1.85), (kx + 2.1, -3.3, 1.85)
    c, d = (kx + 2.1, 0.7, 2.5), (kx - 2.1, 0.7, 2.5)
    bkit.thatch_slope('thatch', a, b, c, d, layers=4, thick=0.16, seg=10, rng=rng)
    for y, z in ((-2.8, 1.98), (0.3, 2.38)):
        beam_between('post', (kx - 2.0, y, z), (kx + 2.0, y, z), 0.06, 0.06, 6)

# the firing kiln's fuel: pine split and stacked beside the pad; the cold kiln's load, unpacked on the pad
for row in range(3):
    for i in range(9):
        y = -2.6 + i * 0.32
        beam_between('wood', (-2.6 - row * 0.02, y, gz(y) + 0.08 + row * 0.15), (-3.8, y + 0.04, gz(y + 0.04) + 0.08 + row * 0.15), 0.07, 0.065, 6)


# ------------------------------------------------------------------ the pots
def jar_long_neck(x, y, z, s=1.0, ware='ware'):
    lathe(ware, [(0.0, 0.0), (0.06 * s, 0.0), (0.12 * s, 0.05 * s), (0.16 * s, 0.14 * s), (0.15 * s, 0.22 * s), (0.08 * s, 0.27 * s),
                 (0.055 * s, 0.3 * s), (0.055 * s, 0.42 * s), (0.075 * s, 0.46 * s), (0.068 * s, 0.47 * s), (0.0, 0.43 * s)], x, y, z, 16)


def stem_cup(x, y, z, s=1.0, ware='ware'):
    lathe(ware, [(0.0, 0.0), (0.07 * s, 0.0), (0.065 * s, 0.01 * s), (0.03 * s, 0.07 * s), (0.028 * s, 0.1 * s), (0.08 * s, 0.12 * s),
                 (0.09 * s, 0.17 * s), (0.085 * s, 0.18 * s), (0.0, 0.14 * s)], x, y, z, 14)


def big_jar(x, y, z, s=1.0, ware='ware'):
    lathe(ware, [(0.0, 0.0), (0.12 * s, 0.0), (0.3 * s, 0.12 * s), (0.36 * s, 0.32 * s), (0.3 * s, 0.52 * s), (0.17 * s, 0.6 * s),
                 (0.15 * s, 0.66 * s), (0.18 * s, 0.7 * s), (0.0, 0.64 * s)], x, y, z, 18)


def stand(x, y, z, s=1.0, ware='ware'):
    """A tall pot stand with a flaring foot; the jar sits in its bowl."""
    lathe(ware, [(0.0, 0.0), (0.2 * s, 0.0), (0.19 * s, 0.03 * s), (0.08 * s, 0.18 * s), (0.07 * s, 0.32 * s), (0.17 * s, 0.4 * s),
                 (0.19 * s, 0.46 * s), (0.17 * s, 0.46 * s), (0.0, 0.4 * s)], x, y, z, 16)


# the cold kiln's load set out on its pad and the ground beside it, sorted: good ware in rows, wasters aside
KX = 6.5
for i in range(5):
    for j in range(3):
        x, y = KX - 1.4 + i * 0.6, -2.7 + j * 0.55
        [jar_long_neck, stem_cup, big_jar][j](x, y, 0.02, 1.0 if j != 2 else 0.75)
for i in range(4):
    x, y = KX - 1.2 + i * 0.75, -1.0
    stand(x, y, 0.02, 1.4)
    jar_long_neck(x, y, 0.02 + 0.4 * 1.4 - 0.03, 1.1)
for i in range(6):
    stem_cup(KX + 2.6 + rng.uniform(-0.3, 0.3), -1.5 + i * 0.3, gz(-1.5 + i * 0.3) - 0.02, 1.0, 'waster')

# ------------------------------------------------------------------ the ash and waster dump below the firing kiln
AX, AY = 1.5, -9.5
p = part('ash')
bm = p.bm
rows = []
for j in range(13):
    v = -1 + 2 * j / 12
    row = []
    for i in range(21):
        u = -1 + 2 * i / 20
        d = math.sqrt(u * u + v * v)
        h = 0.55 * max(0.0, 1 - d) ** 0.8 + 0.06 * math.sin(i * 1.3 + j * 2.1) * max(0.0, 1 - d)
        x, y = AX + u * 6.0, AY + v * 3.2
        row.append(bm.verts.new((x, y, gz(y) + h - 0.12)))
    rows.append(row)
for j in range(12):
    for i in range(20):
        f = bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
        f.smooth = True
for i in range(70):
    a = rng.uniform(0, 6.28)
    r = math.sqrt(rng.random())
    x, y = AX + math.cos(a) * r * 5.2, AY + math.sin(a) * r * 2.7
    box('waster', x, y, gz(y) + 0.5 * (1 - r) ** 0.8 - 0.06, rng.uniform(0.08, 0.2), rng.uniform(0.06, 0.16), 0.03, rz=rng.uniform(0, 3.14), rx=rng.uniform(-0.6, 0.6))

# ------------------------------------------------------------------ the workshop: a pit house, its roof to the ground
WX, WY = -8.5, -4.0
WR = 3.2
for i in range(10):
    a = 2 * math.pi * i / 10
    x, y = WX + math.cos(a) * (WR - 0.4), WY + math.sin(a) * (WR - 0.4) * 0.85
    beam_between('post', (x, y, gz(y) - 0.2), (WX, WY, gz(WY) + 3.6), 0.07, 0.06, 6)
roof = part('thatch')
rb = roof.bm
ring_lo = []
ring_hi = []
SEG = 20
for i in range(SEG):
    a = 2 * math.pi * i / SEG
    x, y = WX + math.cos(a) * (WR + 0.35), WY + math.sin(a) * (WR + 0.35) * 0.85
    ring_lo.append(rb.verts.new((x, y, gz(y) - 0.05)))
    x2, y2 = WX + math.cos(a) * 0.5, WY + math.sin(a) * 0.45
    ring_hi.append(rb.verts.new((x2, y2, gz(WY) + 3.35)))
apex = rb.verts.new((WX, WY, gz(WY) + 3.75))
for i in range(SEG):
    j = (i + 1) % SEG
    # the door gap on the downhill side, toward the kilns
    if 13 <= i <= 14:
        continue
    f = rb.faces.new((ring_lo[i], ring_lo[j], ring_hi[j], ring_hi[i]))
    f.smooth = True
    f2 = rb.faces.new((ring_hi[i], ring_hi[j], apex))
    f2.smooth = True
# the door: a dark opening under a little porch roof
box('hole', WX + 2.0, WY - 2.1, gz(WY - 2.1) + 0.7, 1.0, 0.05, 1.4, rz=-0.85)
# the turntable and the potter's things under a lean-to by the door
for x in (-0.9, 0.9):
    for y in (-0.9, 0.9):
        post('post', WX + 4.6 + x, WY - 1.0 + y, 1.9)
bkit.thatch_slope('thatch', (WX + 3.4, WY - 2.1, gz(WY - 2.1) + 1.85), (WX + 5.8, WY - 2.1, gz(WY - 2.1) + 1.85),
                  (WX + 5.8, WY + 0.1, gz(WY + 0.1) + 2.15), (WX + 3.4, WY + 0.1, gz(WY + 0.1) + 2.15), layers=3, thick=0.14, seg=6, rng=rng)
TX, TY = WX + 4.6, WY - 1.0
cyl('board', TX, TY, gz(TY) - 0.1, gz(TY) + 0.32, 0.07, 0.07, 8)
cyl('board', TX, TY, gz(TY) + 0.32, gz(TY) + 0.37, 0.34, 0.34, 18)
jar_long_neck(TX, TY, gz(TY) + 0.37, 1.0, 'green')
box('board', TX - 0.55, TY + 0.1, gz(TY) + 0.12, 0.35, 0.25, 0.24)       # the potter's block seat
cyl('board', TX + 0.5, TY - 0.3, gz(TY - 0.3) + 0.25, gz(TY - 0.3) + 0.3, 0.05, 0.05, 6)
# the drying racks: green pots on plank shelves, waiting for the kiln
for r in range(2):
    ry = WY + 3.4 + r * 1.3
    for x in (-1.4, 0.0, 1.4):
        post('post', WX + x, ry, 1.4, 0.05)
    for z in (0.45, 1.0):
        box('board', WX, ry, gz(ry) + z, 3.0, 0.4, 0.04)
        for i in range(7):
            x = WX - 1.25 + i * 0.42
            (stem_cup if (i + r) % 2 else jar_long_neck)(x, ry, gz(ry) + z + 0.02, 0.9, 'green')

# ------------------------------------------------------------------ the clay: a levigation pit and a heap being trodden
CX, CY = -10.5, -10.0
lathe('wetclay', [(0.0, 0.05), (1.4, 0.05), (1.55, 0.2), (1.7, 0.22), (1.7, -0.3)], CX, CY, gz(CY), 20)
lathe('water', [(0.0, 0.0), (1.38, 0.0), (1.38, 0.01), (0.0, 0.01)], CX, CY, gz(CY) + 0.12, 16)
lathe('clayheap', [(0.0, -0.3), (1.2, -0.3), (0.95, 0.15), (0.5, 0.42), (0.0, 0.5)], CX + 3.0, CY + 0.6, gz(CY + 0.6), 14)
# firewood stacked uphill of the workshop for the next firing: pine in long ricks
for rick in range(3):
    ry = WY + 7.0 + rick * 1.4
    for lay in range(4):
        for i in range(30):
            x = WX - 2.4 + i * 0.16 + (lay % 2) * 0.08
            beam_between('wood', (x, ry - 0.55, gz(ry - 0.55) + 0.08 + lay * 0.15), (x + 0.02, ry + 0.55, gz(ry + 0.55) + 0.08 + lay * 0.15), 0.075, 0.07, 6)

# ------------------------------------------------------------------ materials
nt, b = make(M, 'kiln', 0.95)
c = coord(nt)
col = ramp(nt, noise(nt, 1.6, 6, c), [(0.3, (0.34, 0.24, 0.15)), (0.7, (0.44, 0.32, 0.2))])
col = mix_rgb(nt, ramp(nt, noise(nt, 0.5, 4, c), [(0.45, (0, 0, 0)), (0.7, (1, 1, 1))]), col, (0.3, 0.26, 0.19))     # dried grey patches
col = mix_rgb(nt, ramp(nt, noise(nt, 8, 4, c), [(0.55, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))]), col, (0.2, 0.28, 0.12))  # grass taking hold
link(nt, col, b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 4, 6, c, 0.7), 0.6, 0.05)
nt, b = make(M, 'clay', 0.92)
c = coord(nt)
col = ramp(nt, noise(nt, 5.0, 6, c), [(0.3, (0.42, 0.24, 0.13)), (0.7, (0.55, 0.33, 0.18))])
col = mix_rgb(nt, bkit.height_grime(nt, -0.2, 0.7), (0.05, 0.045, 0.04), col)
link(nt, col, b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 14, 5, c), 0.4, 0.01)
nt, b = make(M, 'pad', 0.95)
link(nt, ramp(nt, noise(nt, 3, 6, coord(nt)), [(0.3, (0.18, 0.15, 0.12)), (0.7, (0.27, 0.22, 0.16))]), b.inputs['Base Color'])
nt, b = make(M, 'ash', 0.97)
c = coord(nt)
col = ramp(nt, noise(nt, 2.2, 6, c), [(0.3, (0.05, 0.05, 0.05)), (0.6, (0.12, 0.115, 0.11)), (0.8, (0.2, 0.18, 0.16))])
link(nt, col, b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 6, 6, c, 0.7), 0.5, 0.04)
bkit.flat(M, 'hole', (0.008, 0.007, 0.007))
nt, b = make(M, 'glow', 0.9)
b.inputs['Base Color'].default_value = (1.0, 0.42, 0.08, 1)
# Gaya stoneware: fired hard and blue-grey in a reducing kiln, kiln ash run green on the shoulders
nt, b = make(M, 'ware', 0.6)
c = coord(nt)
col = ramp(nt, noise(nt, 18, 5, c), [(0.3, (0.13, 0.135, 0.15)), (0.7, (0.21, 0.215, 0.22))])
col = mix_rgb(nt, mix_rgb(nt, ramp(nt, noise(nt, 30, 4, c), [(0.5, (0, 0, 0)), (0.7, (1, 1, 1))]), (0, 0, 0), bkit.height_grime(nt, 0.4, 0.15)),
              col, (0.2, 0.25, 0.12))
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'waster', 0.7)
link(nt, ramp(nt, noise(nt, 10, 5, coord(nt)), [(0.3, (0.1, 0.09, 0.09)), (0.5, (0.3, 0.2, 0.14)), (0.7, (0.2, 0.2, 0.21))]), b.inputs['Base Color'])
# green ware, coiled and beaten, drying pale
nt, b = make(M, 'green', 0.95)
link(nt, ramp(nt, noise(nt, 12, 4, coord(nt)), [(0.3, (0.46, 0.42, 0.36)), (0.7, (0.55, 0.5, 0.43))]), b.inputs['Base Color'])
nt, b = make(M, 'stone', 0.92)
link(nt, ramp(nt, noise(nt, 9, 5, coord(nt)), [(0.3, (0.16, 0.15, 0.14)), (0.7, (0.27, 0.25, 0.22))]), b.inputs['Base Color'])
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'board', (0.16, 0.11, 0.07), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'wood', (0.2, 0.14, 0.08), (0.38, 0.27, 0.16), axis='Y')
bkit.thatch(M, 'thatch')
nt, b = make(M, 'wetclay', 0.45)
link(nt, ramp(nt, noise(nt, 4, 5, coord(nt)), [(0.3, (0.24, 0.2, 0.17)), (0.7, (0.33, 0.28, 0.23))]), b.inputs['Base Color'])
nt, b = make(M, 'clayheap', 0.8)
link(nt, ramp(nt, noise(nt, 4, 5, coord(nt)), [(0.3, (0.4, 0.33, 0.26)), (0.7, (0.5, 0.42, 0.33))]), b.inputs['Base Color'])
nt, b = make(M, 'water', 0.08)
b.inputs['Base Color'].default_value = (0.05, 0.05, 0.045, 1)
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((16, -20, 9), (1, 0, 1.5), 30), ((3, -6, 1.6), (0, 2, 1.2), 30), ((-3, -6, 2.0), (-8, -2, 1.2), 32))
SIZES = {'kiln': 1.0, 'clay': 0.25, 'pad': 0.25, 'ash': 0.5, 'hole': 0.03125, 'glow': 0.03125, 'ware': 0.5, 'waster': 0.125, 'green': 0.25,
         'stone': 0.25, 'post': 0.5, 'board': 0.25, 'wood': 0.5, 'thatch': 1.0, 'wetclay': 0.125, 'clayheap': 0.125, 'water': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=None, pbr=True)
