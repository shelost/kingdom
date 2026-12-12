"""
The pagoda of Bunhwangsa (분황사 모전석탑), raised in Silla's capital in 634, the third year of Queen Seondeok:
dark andesite cut small like brick, on a broad platform with a stone lion at each corner.

    ~/blender/blender -b --python scripts/blender/bunhwangsa-pagoda.py -- \
        static/models/sites/bunhwangsa-pagoda.glb [--preview <png>] [--quick]

RECORD (three storeys stand in Gyeongju; Encyclopedia of Korean Culture, 경주 분황사 모전석탑): a single platform of
rough stones about 13 m a side and 1.06 m high, its top rising another 36 cm toward the tower; a granite
lion on each corner. Storeys of dark grey andesite cut into small brick-shaped blocks. The first storey is
far larger than the rest and has a doorway in each of its four faces: a granite frame, two stone door
leaves, and a guardian (인왕) carved in relief on a granite slab on either side. The roofs step out below
and step back above, course by course. The three storeys stand about 9.3 m; a granite lotus sits on top
today. Samguk Sagi dates the temple to 634.
READING: storeys 4 to 7. Dongyeong japgi says nine storeys, others seven; the stage builds seven
(src/lib/stage/build/moon.ts, bunhwangsa) and so does this, carrying the taper of the lower three upward.
The first storey's exact width and height (6.6 m and 3.3 m, by eye from photographs), the count of
stepping courses, the finial (dew basin, lotus and jewel, after the lotus that survives).
INVENTION: the pose of the lions and guardians beyond "seated lion" and "guardian in a fighting stance".

Z is up, the origin on the ground at the centre; faces look along the axes (doors on all four).
"""
import math
import os
import random
import sys
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import sitekit as sk  # noqa: E402
from bkit import grid_surface, lathe  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(634)

CH = 0.075              # one course of cut stone
PLAT = 6.5              # half the platform
PH = 1.06
Z0 = PH + 0.36          # the tower's foot


# ------------------------------------------------------------------ the platform: rough stones, random courses
def rubble_face(s):
    m = Matrix.Rotation(s * math.pi / 2, 4, 'Z')
    z = -0.15
    while z < PH - 0.02:
        h = min(random.uniform(0.24, 0.4), PH - z)
        if PH - (z + h) < 0.12:
            h = PH - z
        x = -PLAT
        while x < PLAT - 0.01:
            w = random.uniform(0.38, 0.95)
            if PLAT - (x + w) < 0.25:
                w = PLAT - x
            d = random.uniform(-0.035, 0.035)
            c = [(x + 0.006, -PLAT + d, z + 0.006), (x + w - 0.006, -PLAT + d + random.uniform(-0.02, 0.02), z + 0.006),
                 (x + w - 0.006, -PLAT + 0.45, z + 0.006), (x + 0.006, -PLAT + 0.45, z + 0.006),
                 (x + 0.006 + random.uniform(0, 0.03), -PLAT + d + random.uniform(-0.02, 0.03), z + h - 0.006),
                 (x + w - 0.006 - random.uniform(0, 0.03), -PLAT + d + random.uniform(-0.02, 0.03), z + h - 0.006),
                 (x + w - 0.006, -PLAT + 0.45, z + h - 0.006), (x + 0.006, -PLAT + 0.45, z + h - 0.006)]
            sk.hexa('rubble', [m @ Vector(q) for q in c])
            x += w
        z += h


for s in range(4):
    rubble_face(s)
# the top: earth and flat stones, rising toward the tower
N = 26
rows = []
for j in range(N + 1):
    row = []
    for i in range(N + 1):
        x, y = -PLAT + 0.42 + (2 * PLAT - 0.84) * i / N, -PLAT + 0.42 + (2 * PLAT - 0.84) * j / N
        d = max(abs(x), abs(y))
        t = max(0.0, min(1.0, (PLAT - d) / (PLAT - 3.6)))
        row.append((x, y, PH - 0.02 + 0.36 * t * t * (3 - 2 * t) + random.uniform(-0.012, 0.012)))
    rows.append(row)
grid_surface('earth', [list(reversed(r)) for r in rows], smooth=True)
sk.block('core', 0, 0, PH / 2 - 0.1, 2 * PLAT - 0.5, 2 * PLAT - 0.5, PH - 0.1)

# ------------------------------------------------------------------ the storeys
BODY = [6.6, 4.95, 3.8, 3.0, 2.4, 1.95, 1.6]       # width of each body
BODY_N = [44, 8, 7, 6, 6, 5, 5]                    # its height in courses
UNDER = [6, 6, 6, 5, 5, 4, 4]                      # courses stepping out under each roof
OUTSTEP = 0.075
DOOR_W, DOOR_H = 0.62, 1.62                        # half width, height of the opening
SLAB_W, SLAB_H = 0.92, 1.42                        # the guardian slabs


def guardian(m, flip):
    """A guardian in low relief on its slab: wide stance, one fist raised, a scarf flying."""
    f = -1 if flip else 1
    y = -0.045
    B = lambda c, r, seg=10, rg=6: sk.blob('granite', m, (c[0] * f, y, c[1]), (r[0], 0.06, r[1]), seg, rg, 0.55)
    B((0.0, 1.16), (0.105, 0.12))                 # head
    B((0.0, 1.29), (0.07, 0.05))                  # topknot
    B((0.0, 0.86), (0.2, 0.2))                    # chest
    B((0.02, 0.62), (0.17, 0.14))                 # belly
    B((0.0, 0.5), (0.22, 0.09))                   # skirt band
    B((-0.17, 0.3), (0.1, 0.22))                  # legs, set wide
    B((0.2, 0.3), (0.1, 0.22))
    B((-0.2, 0.08), (0.13, 0.06))                 # feet
    B((0.24, 0.08), (0.13, 0.06))
    B((0.27, 0.98), (0.09, 0.12))                 # raised arm
    B((0.33, 1.17), (0.075, 0.1))
    B((0.33, 1.3), (0.07, 0.065))                 # fist
    B((-0.27, 0.8), (0.08, 0.15))                 # lowered arm
    B((-0.31, 0.6), (0.07, 0.07))
    for k in range(5):                            # scarf
        a = k / 4
        B((-0.3 - 0.06 * math.sin(a * 3), 0.95 + 0.4 * a), (0.035, 0.07), 8, 5)


def lion(m):
    """A seated lion: haunches down, chest up, head turned out, on its plinth."""
    sk.block('granite', *(m @ Vector((0, 0, 0.09))), 0.95, 1.25, 0.18, rz=math.atan2(m[1][0], m[0][0]))
    B = lambda c, r, seg=12, rg=8: sk.blob('granite', m, c, r, seg, rg, 0.45)
    B((0, 0.22, 0.47), (0.3, 0.42, 0.3))          # haunches
    B((0, -0.08, 0.66), (0.27, 0.3, 0.4))         # chest
    B((0, -0.16, 1.0), (0.31, 0.27, 0.3))         # mane, heavy, falling to the shoulders
    B((0, -0.08, 0.84), (0.29, 0.22, 0.2))
    B((0, -0.3, 1.06), (0.18, 0.2, 0.18))         # head
    B((0, -0.47, 0.98), (0.13, 0.12, 0.1))        # muzzle, broad
    B((0, -0.5, 0.9), (0.1, 0.07, 0.04))          # open jaw
    for sx in (-1, 1):
        B((sx * 0.15, -0.16, 1.2), (0.035, 0.03, 0.045), 8, 6)      # ears, small, half hidden in the mane
        B((sx * 0.1, -0.44, 1.08), (0.05, 0.04, 0.04), 8, 6)        # brows over the eyes
        B((sx * 0.15, -0.3, 0.42), (0.085, 0.09, 0.3), 10, 6)       # forelegs
        B((sx * 0.15, -0.38, 0.22), (0.1, 0.14, 0.07), 10, 6)       # paws
        B((sx * 0.27, 0.25, 0.36), (0.13, 0.26, 0.19), 10, 6)       # thighs
        B((sx * 0.27, 0.0, 0.24), (0.09, 0.17, 0.07), 10, 6)        # hind paws
    B((0.12, 0.62, 0.4), (0.06, 0.08, 0.2), 8, 6)   # tail


def first_storey(z0, half, h):
    top = z0 + h
    lw = DOOR_W + 0.2 + SLAB_W + 0.02               # half width of the granite work
    for s in range(4):
        rz = s * math.pi / 2
        m = Matrix.Rotation(rz, 4, 'Z')
        put = lambda name, x, y, zc, sx, sy, sz, **k: sk.block(name, *(m @ Vector((x, y, zc))), sx, sy, sz, rz=rz, **k)
        # brick wall either side of the granite, and above it
        gh = DOOR_H + 0.3 + 0.15
        # (each face's wall stops 0.6 short of the corner; the next face's wall turns it)
        for sx in (-1, 1):
            put('brick', sx * (lw + half - 0.6) / 2, -half + 0.3, (z0 + top) / 2, half - 0.6 - lw, 0.6, h)
        put('brick', -half + 0.3, -half + 0.3, (z0 + top) / 2, 0.6, 0.6, h)
        put('brick', 0, -half + 0.3, (z0 + gh + top) / 2, 2 * lw, 0.6, top - z0 - gh)
        # granite: sill, jambs, lintel, the two guardian slabs
        put('granite', 0, -half + 0.28, z0 + 0.075, 2 * lw - G, 0.66, 0.15)
        for sx in (-1, 1):
            put('granite', sx * (DOOR_W + 0.1), -half + 0.26, z0 + 0.15 + DOOR_H / 2, 0.2 - G, 0.62, DOOR_H - G)
            put('granite', sx * (DOOR_W + 0.2 + SLAB_W / 2 + 0.01), -half + 0.2, z0 + 0.15 + DOOR_H / 2, SLAB_W - G, 0.4, DOOR_H - G)
            mg = m @ Matrix.Translation((sx * (DOOR_W + 0.2 + SLAB_W / 2 + 0.01), -half, z0 + 0.2))
            guardian(mg, sx < 0)
        put('granite', 0, -half + 0.27, z0 + 0.15 + DOOR_H + 0.15, 2 * lw - G, 0.64, 0.3 - G)
        # the niche behind: dark, with two stone leaves, one ajar
        put('dark', 0, -half + 1.3, z0 + 0.15 + DOOR_H / 2, 2 * DOOR_W + 0.3, 1.6, DOOR_H + 0.2)
        put('granite', -DOOR_W / 2, -half + 0.5, z0 + 0.15 + DOOR_H / 2, DOOR_W - 0.01, 0.09, DOOR_H - 0.02)
        hinge = m @ Vector((DOOR_W, -half + 0.5, z0 + 0.15 + DOOR_H / 2))
        a = rz + math.radians(38)
        c = hinge + Vector((-math.cos(a) * DOOR_W / 2, -math.sin(a) * DOOR_W / 2, 0))
        sk.block('granite', c.x, c.y, c.z, DOOR_W - 0.01, 0.09, DOOR_H - 0.02, rz=a)


G = 0.006
z = Z0
for i in range(7):
    half = BODY[i] / 2
    h = BODY_N[i] * CH
    if i == 0:
        first_storey(z, half, h)
    else:
        sk.ring_course('brick', [(half, z), (half, z + h)], half - 0.4, per_side=1, gap=0.0)
    sk.block('core', 0, 0, z + h / 2, 2 * half - 1.0, 2 * half - 1.0, h + 1.5)
    z += h
    # the courses stepping out under the roof
    r = half
    for k in range(UNDER[i]):
        r += OUTSTEP
        sk.ring_course('brick', [(r, z + 0.002), (r, z + CH)], r - 0.3, per_side=1, gap=0.0)
        z += CH
    # the roof's edge is two courses thick, then the courses step back to the next body
    nxt = BODY[i + 1] / 2 + 0.1 if i < 6 else 0.34
    up = max(4, int(round((r - nxt) / 0.125)))
    back = (r - nxt) / up
    sk.ring_course('brick', [(r + 0.02, z + 0.002), (r + 0.02, z + CH)], r - 0.4, per_side=1, gap=0.0)
    z += CH
    for k in range(up):
        r -= back
        sk.ring_course('brick', [(r, z + 0.002), (r, z + CH)], max(0.05, r - back - 0.3), per_side=1, gap=0.0)
        z += CH
TOP = z
# the finial: dew basin, an open lotus, a jewel
sk.block('granite', 0, 0, TOP + 0.16, 0.74, 0.74, 0.32, taper=0.03)
lathe('granite', [(0.2, 0.0), (0.3, 0.06), (0.5, 0.22), (0.56, 0.34), (0.5, 0.36), (0.36, 0.3), (0.0, 0.3)], 0, 0, TOP + 0.32, 20)
for k in range(12):
    a = 2 * math.pi * k / 12
    mm = Matrix.Translation((0.47 * math.cos(a), 0.47 * math.sin(a), TOP + 0.5)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.radians(-28), 4, 'Y')
    sk.blob('granite', mm, (0, 0, 0), (0.045, 0.13, 0.17), 8, 6, 0.5)
lathe('granite', [(0.12, 0.0), (0.24, 0.1), (0.27, 0.22), (0.2, 0.36), (0.07, 0.46), (0.0, 0.52)], 0, 0, TOP + 0.62, 16)
print('[bunhwangsa] height', round(TOP + 1.14, 2), 'three storeys would end near', round(Z0 + sum((BODY_N[i] + UNDER[i] + 11) * CH for i in range(3)), 2))

# the four lions on the platform's corners, looking outward
for sx in (-1, 1):
    for sy in (-1, 1):
        a = math.atan2(sy, sx) + math.pi / 2
        m = Matrix.Translation((sx * (PLAT - 1.0), sy * (PLAT - 1.0), PH + 0.0)) @ Matrix.Rotation(a, 4, 'Z')
        lion(m)

sk.chamfer('rubble', 0.03)
sk.chamfer('brick', 0.006)
sk.chamfer('granite', 0.01, angle=50)
sk.cull_hidden(0.02, skip=('core', 'dark', 'earth', 'rubble'))
print('[bunhwangsa] triangles', sk.tris())

# ------------------------------------------------------------------ materials
M = {}
sk.brick(M, 'brick', Z0, row=CH)
sk.granite(M, 'granite', base=(0.5, 0.47, 0.41), grime=None, lichen=0.45, streaks=0.4, vary=0.1)
sk.granite(M, 'rubble', base=(0.33, 0.3, 0.26), grime=(-0.2, 0.6), lichen=0.7, streaks=0.2, vary=0.3, edge=0.05)
nt, b = bkit.make(M, 'earth', 0.97)
c = bkit.coord(nt)
col = bkit.ramp(nt, bkit.noise(nt, 1.5, 8, c), [(0.35, (0.2, 0.16, 0.11)), (0.65, (0.3, 0.25, 0.18))])
col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 14, 4, c), [(0.5, (0, 0, 0)), (0.62, (0.6, 0.6, 0.6))]), col, (0.36, 0.33, 0.28))
col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 3.5, 6, c), [(0.52, (0, 0, 0)), (0.62, (0.6, 0.6, 0.6))]), col, (0.17, 0.2, 0.09))
bkit.link(nt, col, b.inputs['Base Color'])
sk.flat(M, 'core', (0.03, 0.028, 0.026), 1.0)
sk.flat(M, 'dark', (0.02, 0.018, 0.016), 1.0)

VIEWS = (((15.0, -27.0, 7.0), (0, 0, 8.2), 35), ((4.5, -11.0, 3.0), (0, -3.0, 2.6), 35), ((9.5, -9.5, 2.6), (5.0, -5.0, 1.7), 50))
sk.finish(OUT, M, {'brick': 1, 'granite': 0.5, 'rubble': 0.5, 'earth': 0.25, 'core': 0.0625, 'dark': 0.0625}, tex=TEX, preview=PREVIEW,
          quick=QUICK, views=VIEWS, ao_distance=0.7, ground=0.0, pbr=('brick', 'granite', 'rubble'))
