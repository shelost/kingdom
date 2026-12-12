"""
The map's fortress (산성): a Samhan mountain fort as one small model, for the Military layer of /map.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/map-fort.py -- \
        static/models/map/fort.glb [--preview <png>] [--quick] [--size 1024]

A sign, not a survey: the map stands one of these on every fortress a war turned on, far larger than life,
so the whole fort is drawn about 65 m across where a real one runs one to several kilometres round. What it
keeps true is the kind of thing a Three Kingdoms fort was.

RECORD: the Samhan fought from mountain forts, not walled towns on plains. A stone wall circles a summit
like a headband (테뫼식 산성), following the ground up and down, its outer face of dressed stone laid in
level courses and leaning in (battered), the inside packed with earth and rubble so the inner face is low
(내탁). Square towers stand out from the wall to rake its foot (치, well kept at Goguryeo's Baekam and
Ansi-type forts and at Silla's Samnyeon fort). A gate with a timber tower over it (문루); a command post
on the highest ground (장대지, dug at many forts); long barracks and storehouses; and a round stone-lined
pool to hold rain (집수지, dug at Gongsanseong, Samnyeonsanseong, Achasan and others), since a hilltop has
no spring. Roof tiles, red-lacquered columns and white plaster are the tomb murals' and the digs'.
READING: a parapet with gaps (여장, 타구) on a Three Kingdoms wall (few survive; later Korean walls have
them); the gate passage's flat lintel; the pavilion's and gate tower's roofs, hipped and swept at the corners.
INVENTION: the plan, the sizes and how close everything stands; the pavilion's upper storey (kept from the
map's old toy fort, whose flag flies from it); the pines and their count.

Z is up; the gate faces -Y (three.js +z, as the map's code-built fort faces). The origin is on the ground
under the middle of the fort. The flag's foot (the top of the pole) is printed at the end: FLAG in
src/lib/components/diagrams/three/scenes/map/MapForts.svelte must match it.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402
from bkit import part, cyl, lathe, make, link, noise, ramp, mix_rgb, coord, math_node, piece_uv, bump, rough_map, wave, voronoi, scaled  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(645)

H = 5.5            # the wall's outer height
HALF = 1.6         # half its thickness at the top
BATTER = 0.14      # how far the outer face leans in per metre
GATE_A = -math.pi / 2


def R(a):
    """The wall's centre line: an uneven oval."""
    return 21.0 + 2.6 * math.cos(2 * a - 0.5) + 1.3 * math.sin(3 * a + 1.0)


def ZB(a):
    """The ground at the wall's outer foot: lowest at the gate, highest behind the summit."""
    return 9.0 - 1.5 * math.cos(a - GATE_A) + 0.4 * math.sin(3 * a)


def rfoot(a):
    return R(a) + HALF + H * BATTER


def rout(a):
    return rfoot(a) + 9.0 + 2.5 * math.cos(3 * a + 0.7)


def inner_z(x, y):
    """The ground inside the wall: level with the inner foot at the wall, domed to the summit."""
    r = math.hypot(x, y)
    a = math.atan2(y, x)
    f = min(1.0, r / (R(a) - HALF))
    return (ZB(a) + H - 1.6) * f * f + (9.0 + H - 1.6 + 2.4) * (1 - f * f)


# ------------------------------------------------------------------ small builders
def quad(name, pts, uvs=None, smooth=False):
    p = part(name)
    vs = [p.bm.verts.new(Vector(q)) for q in pts]
    try:
        f = p.bm.faces.new(vs)
    except ValueError:
        return None
    f.smooth = smooth
    if uvs:
        for l, t in zip(f.loops, uvs):
            l[p.uv].uv = t
    return f


def prism(name, base, top, z0, z1):
    """A block between two polygons (lists of (x, y), counter-clockwise from above, same length), with
    UVs in metres so a coursed-stone material keeps its scale: sides by girth and height, the top in plan."""
    n = len(base)
    u = 0.0
    for k in range(n):
        k2 = (k + 1) % n
        w = math.dist(base[k], base[k2])
        quad(name, [(*base[k], z0), (*base[k2], z0), (*top[k2], z1), (*top[k], z1)], [(u, z0), (u + w, z0), (u + w, z1), (u, z1)])
        u += w
    quad(name, [(*q, z1) for q in top], [q for q in top])


def turned(pts, cx, cy, rz):
    c, s = math.cos(rz), math.sin(rz)
    return [(cx + x * c - y * s, cy + x * s + y * c) for (x, y) in pts]


def rect(sx, sy):
    return [(-sx / 2, -sy / 2), (sx / 2, -sy / 2), (sx / 2, sy / 2), (-sx / 2, sy / 2)]


def block(name, cx, cy, z0, z1, sx, sy, rz=0.0, taper=0.0):
    prism(name, turned(rect(sx, sy), cx, cy, rz), turned(rect(sx - 2 * taper, sy - 2 * taper), cx, cy, rz), z0, z1)


def hip_roof(cx, cy, z, w, d, rise, rz=0.0, lift=0.5, k=8, m=5, thick=0.28):
    """A hipped tile roof: four faces hollowed toward the ridge, the eave corners swept up. (cx, cy, z) is
    the middle of the eave line; w along local x, d across. UVs: metres along the eave and up the slope."""
    M4 = bkit.mat4((cx, cy, z), rz)
    hw, hd = w / 2, d / 2
    rl = max(0.0, hw - hd)
    corners = [(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)]
    ridge = [(-rl, 0.0), (rl, 0.0), (rl, 0.0), (-rl, 0.0)]
    slope = math.hypot(hd, rise)
    eave = []
    for f in range(4):
        e0, e1 = corners[f], corners[(f + 1) % 4]
        r0, r1 = ridge[f], ridge[(f + 1) % 4]
        L = math.dist(e0, e1)

        def pt(s, t):
            ex, ey = e0[0] + (e1[0] - e0[0]) * s, e0[1] + (e1[1] - e0[1]) * s
            rx, ry = r0[0] + (r1[0] - r0[0]) * s, r0[1] + (r1[1] - r0[1]) * s
            zz = rise * (0.42 * t + 0.58 * t * t) + lift * (1 - t) ** 2 * (2 * s - 1) ** 4
            return tuple(M4 @ Vector((ex + (rx - ex) * t, ey + (ry - ey) * t, zz)))

        for j in range(m):
            for i in range(k):
                s0, s1, t0, t1 = i / k, (i + 1) / k, j / m, (j + 1) / m
                quad('tile', [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)],
                     [(s0 * L, t0 * slope), (s1 * L, t0 * slope), (s1 * L, t1 * slope), (s0 * L, t1 * slope)], smooth=True)
        eave += [pt(i / k, 0) for i in range(k)]
    # the eave's edge and the boards under it
    low = [(x, y, zz - thick) for (x, y, zz) in eave]
    n = len(eave)
    under = tuple(M4 @ Vector((0, 0, -thick - 0.05)))
    for i in range(n):
        i2 = (i + 1) % n
        quad('tile', [low[i], low[i2], eave[i2], eave[i]], [(i * 0.5, 0), (i * 0.5 + 0.5, 0), (i * 0.5 + 0.5, thick), (i * 0.5, thick)])
        quad('timber', [low[i2], low[i], under])
    # the ridge, its end tiles, and the four hips
    top = rise + 0.16
    a, b = M4 @ Vector((-rl - 0.25, 0, top)), M4 @ Vector((rl + 0.25, 0, top))
    bkit.square_between('ridge', a, b, 0.36, 0.42)
    for sx in (-1, 1):
        e = M4 @ Vector((sx * (rl + 0.2), 0, top + 0.1))
        e2 = M4 @ Vector((sx * (rl + 0.55), 0, top + 0.5))
        bkit.square_between('ridge', e, e2, 0.3, 0.34, up=(0, 0, 1) if rl > 0.3 else (1, 0, 0))
    for (c, r) in zip(corners, ridge):
        bkit.square_between('ridge', M4 @ Vector((r[0], r[1], rise + 0.06)), M4 @ Vector((c[0] * 0.97, c[1] * 0.97, lift + 0.12)), 0.26, 0.24)
    return rise


def hall(cx, cy, z, w, d, h, rz=0.0, nx=4, ny=2, walls=True, rise=1.8, over=1.5, plinth=0.6):
    """A timber hall on a stone platform: red columns, plastered bays, a hipped tile roof."""
    M4 = bkit.mat4((cx, cy, 0), rz)
    block('stone', cx, cy, z - 0.8, z + plinth, w + 1.6, d + 1.6, rz, taper=0.12)
    z0 = z + plinth
    for i in range(nx):
        for j in range(ny):
            if not walls or i in (0, nx - 1) or j in (0, ny - 1):
                q = M4 @ Vector((-w / 2 + w * i / (nx - 1), -d / 2 + d * j / (ny - 1), 0))
                cyl('timber', q.x, q.y, z0, z0 + h, 0.2, 0.17, seg=8)
    if walls:
        block('plaster', cx, cy, z0, z0 + h - 0.1, w - 0.16, d - 0.16, rz)
        # the doors: dark bays along the front
        for i in range(nx - 1):
            q = M4 @ Vector((-w / 2 + w * (i + 0.5) / (nx - 1), -d / 2 + 0.04, 0))
            block('door', q.x, q.y, z0 + 0.05, z0 + h * 0.72, w / (nx - 1) * 0.5, 0.12, rz)
    # the head beams
    for sy in (-1, 1):
        a, b = M4 @ Vector((-w / 2 - 0.2, sy * d / 2, z0 + h)), M4 @ Vector((w / 2 + 0.2, sy * d / 2, z0 + h))
        bkit.square_between('timber', a, b, 0.26, 0.3)
    for sx in (-1, 1):
        a, b = M4 @ Vector((sx * w / 2, -d / 2 - 0.2, z0 + h)), M4 @ Vector((sx * w / 2, d / 2 + 0.2, z0 + h))
        bkit.square_between('timber', a, b, 0.26, 0.3)
    hip_roof(cx, cy, z0 + h + 0.2, w + 2 * over, d + 2 * over, rise, rz)
    return z0 + h + 0.2 + rise


def pine(x, y, z, h=5.5, r=2.3):
    """A red pine (소나무): a leaning red trunk, flat layered crowns."""
    lean = rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5)
    bkit.beam_between('bark', (x, y, z - 0.4), (x + lean[0], y + lean[1], z + h * 0.8), 0.24, 0.12, seg=6)
    for (f, k) in ((0.58, 1.0), (0.8, 0.8), (1.0, 0.52)):
        ox, oy = lean[0] * f + rng.uniform(-0.35, 0.35) * k, lean[1] * f + rng.uniform(-0.35, 0.35) * k
        rr = r * k * rng.uniform(0.85, 1.1)
        lathe('pine', [(0.05, -0.28), (rr * 0.9, -0.12), (rr, 0.1), (rr * 0.62, 0.5), (0.04, 0.72)], x + ox, y + oy, z + h * f, seg=7, a0=rng.uniform(0, 1))


# ------------------------------------------------------------------ the hill: the slope outside, the ground inside
SPOKES = 72
ANG = [2 * math.pi * i / SPOKES for i in range(SPOKES + 1)]
rows = []
RINGS = 8
jit = [[(rng.uniform(-1, 1), rng.uniform(-1, 1)) for _ in range(SPOKES)] for _ in range(RINGS + 1)]
for j in range(RINGS + 1):
    s = j / RINGS
    row = []
    for i, a in enumerate(ANG):
        jr, jz = jit[j][i % SPOKES]
        k = 4 * s * (1 - s)
        r = rfoot(a) - 0.5 + (rout(a) - rfoot(a) + 0.5) * s + jr * 0.5 * k
        z = (ZB(a) + 0.1) * (1 - s) ** 1.25 + jz * 1.1 * k - 0.25 * (s == 1)
        row.append((r * math.cos(a), r * math.sin(a), z))
    rows.append(row)
bkit.grid_surface('ground', rows[::-1], smooth=True, uv_scale=1.0)   # outer row first, so the faces look up
rows = []
for j in range(7):
    f = j / 6
    row = []
    for a in ANG:
        r = max(0.02, (R(a) - HALF + 0.3) * f)
        x, y = r * math.cos(a), r * math.sin(a)
        row.append((x, y, inner_z(x * 0.999, y * 0.999) + (0.0 if j in (0, 6) else rng.uniform(-0.12, 0.12))))
    rows.append(row)
bkit.grid_surface('ground', rows[::-1], smooth=True, uv_scale=1.0)

# ------------------------------------------------------------------ the wall
SEG = 96
PROFILE = [(HALF + (H + 0.8) * BATTER, -0.8), (HALF, H + 0.45), (HALF - 0.6, H + 0.45), (HALF - 0.6, H), (-HALF, H), (-HALF, H - 2.2)]
arc = 0.0
prev = None
for i in range(SEG + 1):
    a = 2 * math.pi * i / SEG
    c, s = math.cos(a), math.sin(a)
    ring = [((R(a) + o) * c, (R(a) + o) * s, ZB(a) + h) for (o, h) in PROFILE]
    if prev is not None:
        da = R(a) * 2 * math.pi / SEG
        v = 0.0
        for k in range(len(PROFILE) - 1):
            dv = math.dist(PROFILE[k], PROFILE[k + 1])
            quad('stone', [prev[k], ring[k], ring[k + 1], prev[k + 1]], [(arc, v), (arc + da, v), (arc + da, v + dv), (arc, v + dv)])
            v += dv
        arc += da
    prev = ring

# the towers that stand out from the wall (치), and where the gate is
CHI = [0.2, 1.62, 2.75, 3.95]
GATE_W = 11.0


def near(a, b, w):
    d = (a - b + math.pi) % (2 * math.pi) - math.pi
    return abs(d) * R(b) < w


for a in CHI:
    r = R(a) + HALF + 2.3
    cx, cy = r * math.cos(a), r * math.sin(a)
    z0, z1 = ZB(a) - 2.2, ZB(a) + H + 0.45
    base = turned(rect(6.6, 6.4), cx, cy, a)
    top = turned(rect(5.0, 5.4), cx - 0.4 * math.cos(a), cy - 0.4 * math.sin(a), a)
    prism('stone', base, top, z0, z1)
    # its parapet on three sides
    for (lx, ly, sx, sy) in ((2.2, 0, 0.55, 5.4), (0.0, 2.42, 4.6, 0.55), (0.0, -2.42, 4.6, 0.55)):
        for q in (-1, 1):
            ox, oy = (lx, q * 1.45) if sx < 1 else (q * 1.2 - 0.2, ly)
            wx, wy = (sx, 1.9) if sx < 1 else (1.7, sy)
            p = turned([(ox, oy)], cx - 0.4 * math.cos(a), cy - 0.4 * math.sin(a), a)[0]
            block('stone', p[0], p[1], z1, z1 + 0.75, wx, wy, a)

# the parapet's merlons along the wall, left out at the gate and the towers
u = 0.0
i = 0
while u < 2 * math.pi:
    a = u
    step = 2.3 / R(a)
    if not near(a, GATE_A, GATE_W / 2 + 0.6) and not any(near(a, b, 3.6) for b in CHI):
        r = R(a) + HALF - 0.3
        block('stone', r * math.cos(a), r * math.sin(a), ZB(a) + H + 0.45, ZB(a) + H + 1.15, 0.6, 1.7, a)
    u += step

# ------------------------------------------------------------------ the gate and its tower
gy = -(R(GATE_A) + 0.5)
gz0, gz1 = ZB(GATE_A) - 1.6, ZB(GATE_A) + H + 0.5
PASS_W, PASS_H, DEEP = 3.6, 4.0, 6.4
for sx in (-1, 1):
    wpier = (GATE_W - PASS_W) / 2
    block('stone', sx * (PASS_W / 2 + wpier / 2), gy, gz0, gz1, wpier, DEEP, 0.0, taper=0.0)
# the long lintel stones over the passage, and the wall above them
block('lintel', 0, gy, gz0 + 1.6 + PASS_H, gz0 + 1.6 + PASS_H + 0.55, PASS_W + 1.2, DEEP + 0.1)
block('stone', 0, gy, gz0 + 1.6 + PASS_H + 0.55, gz1, PASS_W + 0.02, DEEP)
# the way through: dark, with the doors half-way in, and a ramp up to it
block('dark', 0, gy + 0.6, gz0 + 1.5, gz0 + 1.6 + PASS_H, PASS_W, DEEP - 1.4)
for sx in (-1, 1):
    block('door', sx * PASS_W / 4, gy - DEEP / 2 + 1.3, gz0 + 1.6, gz0 + 1.6 + PASS_H - 0.05, PASS_W / 2 - 0.06, 0.2)
# the road up to the gate: a strip of trodden earth laid on the slope
a_ = GATE_A
prev_ = None
for k in range(9):
    q = k / 8
    r_ = rfoot(a_) - 2.2 + (rout(a_) - rfoot(a_) + 3.0) * q
    z_ = (gz0 + 1.62) if k == 0 else (ZB(a_) + 0.1) * max(0.0, 1 - max(0.0, (r_ - rfoot(a_)) / (rout(a_) - rfoot(a_)))) ** 1.25 + 0.45
    wd = 1.75 + 0.9 * q + 0.25 * math.sin(k * 1.7)
    cur = [(-wd + 0.5 * math.sin(k * 0.9), -r_, z_), (wd + 0.5 * math.sin(k * 0.9), -r_, z_)]
    if prev_:
        quad('path', [cur[0], cur[1], prev_[1], prev_[0]], smooth=True)
        quad('path', [cur[0], prev_[0], (prev_[0][0] - 0.5, prev_[0][1], prev_[0][2] - 1.2), (cur[0][0] - 0.5, cur[0][1], cur[0][2] - 1.2)], smooth=True)
        quad('path', [prev_[1], cur[1], (cur[1][0] + 0.5, cur[1][1], cur[1][2] - 1.2), (prev_[1][0] + 0.5, prev_[1][1], prev_[1][2] - 1.2)], smooth=True)
    prev_ = cur
# its parapet either side of the tower
for sx in (-1, 1):
    for q in (0, 1):
        block('stone', sx * (GATE_W / 2 - 0.5 - q * 0.02), gy - DEEP / 2 + 1.0 + q * 2.6, gz1, gz1 + 0.75, 0.6, 1.8)
# the gate tower (문루): an open pavilion of red columns under a hipped roof
TW, TD, TH = 7.6, 3.4, 2.7
for i in range(4):
    for j in range(2):
        cyl('timber', -TW / 2 + TW * i / 3, gy - TD / 2 + TD * j, gz1, gz1 + TH, 0.2, 0.17, seg=8)
for sy in (-1, 1):
    bkit.square_between('timber', (-TW / 2 - 0.25, gy + sy * TD / 2, gz1 + TH), (TW / 2 + 0.25, gy + sy * TD / 2, gz1 + TH), 0.26, 0.3)
    bkit.square_between('timber', (-TW / 2, gy + sy * TD / 2, gz1 + 0.75), (TW / 2, gy + sy * TD / 2, gz1 + 0.75), 0.1, 0.12)
for sx in (-1, 1):
    bkit.square_between('timber', (sx * TW / 2, gy - TD / 2 - 0.25, gz1 + TH), (sx * TW / 2, gy + TD / 2 + 0.25, gz1 + TH), 0.26, 0.3)
    bkit.square_between('timber', (sx * TW / 2, gy - TD / 2, gz1 + 0.75), (sx * TW / 2, gy + TD / 2, gz1 + 0.75), 0.1, 0.12)
block('floor', 0, gy, gz1 - 0.02, gz1 + 0.12, TW + 0.5, TD + 0.5)
hip_roof(0, gy, gz1 + TH + 0.2, TW + 3.2, TD + 3.2, 2.0)

# ------------------------------------------------------------------ inside: the command post, barracks, a store, the pool
PX, PY = 0.0, 5.5
pz = inner_z(PX, PY)
# the command post (장대) on the summit: a hall, and an upper storey through its roof
top1 = hall(PX, PY, pz, 9.0, 5.6, 3.0, nx=4, ny=3, rise=1.7, over=1.7, plinth=1.1)
uz = pz + 1.1 + 3.0 + 0.9
block('plaster', PX, PY, uz, uz + 2.1, 4.6, 2.9)
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl('timber', PX + sx * 2.35, PY + sy * 1.5, uz, uz + 2.2, 0.17, 0.15, seg=8)
for sy in (-1, 1):
    bkit.square_between('timber', (PX - 2.6, PY + sy * 1.5, uz + 2.2), (PX + 2.6, PY + sy * 1.5, uz + 2.2), 0.24, 0.26)
for sx in (-1, 1):
    bkit.square_between('timber', (PX + sx * 2.35, PY - 1.75, uz + 2.2), (PX + sx * 2.35, PY + 1.75, uz + 2.2), 0.24, 0.26)
for i in (-1, 0, 1):
    block('door', PX + i * 1.45, PY - 1.46, uz + 0.75, uz + 1.75, 0.8, 0.1)
hip_roof(PX, PY, uz + 2.4, 7.6, 5.9, 1.9, lift=0.55)
# the steps up the platform
for k in range(4):
    block('lintel', PX, PY - 2.8 - 0.8 - 0.45 * k - 0.6, pz - 0.6, pz + 1.1 - 0.27 * (k + 1), 3.0, 0.5)
# the flagpole from the upper ridge
FLAG_TOP = uz + 2.4 + 1.9 + 10.0
cyl('pole', PX, PY, uz + 2.4 + 1.9, FLAG_TOP, 0.09, 0.06, seg=6)
# barracks either side, a storehouse on short posts (부경) behind
for (x, y, rz, w) in ((-11.5, 1.5, math.radians(84), 9.5), (11.8, -0.5, math.radians(-82), 9.0)):
    hall(x, y, inner_z(x, y), w, 3.4, 2.5, rz=rz, nx=4, ny=2, rise=1.35, over=1.1, plinth=0.45)
sx_, sy_ = -5.5, 14.0
sz_ = inner_z(sx_, sy_)
for qx in (-1, 1):
    for qy in (-1, 1):
        cyl('timber', sx_ + qx * 1.3, sy_ + qy * 1.0, sz_ - 0.3, sz_ + 1.0, 0.16, 0.16, seg=6)
block('floor', sx_, sy_, sz_ + 1.0, sz_ + 1.2, 3.6, 2.9, 0.3)
block('plank', sx_, sy_, sz_ + 1.2, sz_ + 3.0, 3.1, 2.4, 0.3)
hip_roof(sx_, sy_, sz_ + 3.05, 4.8, 4.1, 1.5, rz=0.3, k=5, m=4)
# the pool (집수지): a round stone-lined basin just inside the gate
wx_, wy_ = 6.2, -10.5
wz_ = inner_z(wx_, wy_)
lathe('stone', [(3.3, -0.9), (3.25, 0.32), (2.75, 0.32), (2.6, -0.5)], wx_, wy_, wz_, seg=18)
lathe('water', [(2.7, -0.28), (0.02, -0.28)], wx_, wy_, wz_, seg=18)
# a beacon mound (봉수) at the back of the wall: a low stone drum
bx_, by_ = 6.5, 13.5
lathe('stone', [(1.7, -0.5), (1.45, 1.5), (1.05, 1.5), (0.95, 1.0)], bx_, by_, inner_z(bx_, by_), seg=12)
block('dark', bx_, by_, inner_z(bx_, by_) + 0.9, inner_z(bx_, by_) + 1.05, 1.4, 1.4)

# ------------------------------------------------------------------ the pines: on the slope and a few inside
for a in (0.75, 1.2, 2.2, 3.3, 4.35, 5.2, 5.75, 0.05, 2.95):
    s = rng.uniform(0.35, 0.8)
    r = rfoot(a) + (rout(a) - rfoot(a)) * s
    pine(r * math.cos(a), r * math.sin(a), ZB(a) * (1 - s) ** 1.25, h=rng.uniform(4.6, 6.4), r=rng.uniform(1.9, 2.6))
for (x, y) in ((-7.5, -9.0), (-12.5, 9.5), (12.0, 9.0)):
    pine(x, y, inner_z(x, y), h=rng.uniform(4.2, 5.2), r=rng.uniform(1.7, 2.1))

# every face above is wound to look outward (the blocks have no undersides, so Blender's own
# recalculation would turn some inside out, and the bake would paint those black)
print('[fort] triangles', sum(sum(len(f.verts) - 2 for f in p.bm.faces) for p in bkit.PARTS.values()))
print('[fort] FLAG (three.js x, y, z in metres):', (PX, round(FLAG_TOP, 3), -PY))

# ------------------------------------------------------------------ materials
M = {}


def masonry(name, c1, c2, mortar=(0.07, 0.065, 0.055), width=0.95, row=0.44, lichen=0.6):
    """Coursed dressed stone from the part's metre UVs: every stone its own shade, dark joints, lichen."""
    nt, b = make(M, name, 0.9)
    br = nt.nodes.new('ShaderNodeTexBrick')
    link(nt, piece_uv(nt, 'UVMap'), br.inputs['Vector'])
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Mortar Size'].default_value = 0.022
    br.inputs['Mortar Smooth'].default_value = 0.25
    br.inputs['Bias'].default_value = 0.0
    br.inputs['Brick Width'].default_value = width
    br.inputs['Row Height'].default_value = row
    br.inputs['Color1'].default_value = (*c1, 1)
    br.inputs['Color2'].default_value = (*c2, 1)
    br.inputs['Mortar'].default_value = (*mortar, 1)
    c = coord(nt)
    col = bkit.multiply_rgb(nt, br.outputs['Color'], ramp(nt, noise(nt, 0.5, 5, c), [(0.3, (0.74, 0.72, 0.7)), (0.7, (1.12, 1.1, 1.06))]))
    col = mix_rgb(nt, ramp(nt, noise(nt, 2.4, 6, c), [(0.52, (0, 0, 0)), (0.74, (0.55, 0.55, 0.55))]), col, (0.3, 0.21, 0.13))
    col = mix_rgb(nt, ramp(nt, bkit.streaks(nt, c), [(0.5, (0, 0, 0)), (0.72, (0.5, 0.5, 0.5))]), col, tuple(x * 0.42 for x in c1))
    if lichen:
        col = mix_rgb(nt, ramp(nt, noise(nt, 5, 8, c, 0.78), [(0.56, (0, 0, 0)), (0.68, (lichen, lichen, lichen))]), col, (0.4, 0.43, 0.33))
    link(nt, col, b.inputs['Base Color'])
    joint = math_node(nt, 'SUBTRACT', 1.0, br.outputs['Fac'])
    rough_map(nt, b, noise(nt, 20, 6, c), 0.82, 0.97)
    bump(nt, b, joint, 0.9, 0.05)
    bump(nt, b, noise(nt, 6, 7, c, 0.7), 0.5, 0.03)
    return nt, b


masonry('stone', (0.53, 0.49, 0.42), (0.29, 0.27, 0.235))
masonry('lintel', (0.56, 0.53, 0.47), (0.5, 0.47, 0.41), width=3.2, row=0.56, lichen=0.3)

# the hill: bare rock where it is steep, turf and scrub where it lies flatter, trodden earth inside
nt, b = make(M, 'ground', 0.95)
c = coord(nt)
geo = nt.nodes.new('ShaderNodeNewGeometry')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
link(nt, geo.outputs['Normal'], sep.inputs[0])
flatness = math_node(nt, 'ADD', sep.outputs['Z'], math_node(nt, 'MULTIPLY', noise(nt, 0.9, 5, c), 0.22))
rock = ramp(nt, noise(nt, 0.35, 7, c, 0.7), [(0.25, (0.2, 0.185, 0.165)), (0.5, (0.36, 0.335, 0.3)), (0.75, (0.5, 0.47, 0.42))])
crack = ramp(nt, voronoi(nt, 0.9, scaled(nt, c, 1.0, 1.0, 2.6), feature='DISTANCE_TO_EDGE'), [(0.0, (1, 1, 1)), (0.035, (0, 0, 0))])
rock = mix_rgb(nt, crack, rock, (0.09, 0.085, 0.075))
rock = mix_rgb(nt, ramp(nt, bkit.streaks(nt, c, 0.6, 0.06), [(0.45, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))]), rock, (0.16, 0.15, 0.13))
turf = ramp(nt, noise(nt, 1.3, 6, c), [(0.3, (0.13, 0.19, 0.07)), (0.55, (0.24, 0.3, 0.11)), (0.75, (0.36, 0.35, 0.16))])
turf = mix_rgb(nt, ramp(nt, noise(nt, 0.3, 4, c), [(0.52, (0, 0, 0)), (0.66, (0.75, 0.75, 0.75))]), turf, (0.42, 0.34, 0.22))
flat_ = ramp(nt, flatness, [(0.8, (0, 0, 0)), (0.95, (1, 1, 1))])
col = mix_rgb(nt, flat_, rock, turf)
link(nt, col, b.inputs['Base Color'])
rough_map(nt, b, noise(nt, 9, 5, c), 0.86, 1.0)
bump(nt, b, math_node(nt, 'MAXIMUM', math_node(nt, 'SUBTRACT', 1.0, crack), flat_), 0.9, 0.1)
bump(nt, b, noise(nt, 1.6, 8, c, 0.72), 0.9, 0.2)

# the tiles: grey, fired in reduction, in rows running down the slope
nt, b = make(M, 'tile', 0.72)
c = coord(nt)
rows_ = wave(nt, 0.72, 0.0, 0.0, piece_uv(nt, 'UVMap'), 'X')
col = ramp(nt, rows_, [(0.0, (0.035, 0.034, 0.033)), (0.45, (0.115, 0.112, 0.108)), (1.0, (0.2, 0.196, 0.19))])
col = bkit.multiply_rgb(nt, col, ramp(nt, noise(nt, 1.2, 5, c), [(0.3, (0.72, 0.72, 0.74)), (0.7, (1.15, 1.13, 1.1))]))
col = mix_rgb(nt, ramp(nt, noise(nt, 4, 7, c, 0.75), [(0.6, (0, 0, 0)), (0.74, (0.5, 0.5, 0.5))]), col, (0.2, 0.23, 0.13))
link(nt, col, b.inputs['Base Color'])
rough_map(nt, b, rows_, 0.85, 0.6)
bump(nt, b, rows_, 1.0, 0.09)
bkit.roof_tile(M, 'ridge', base=(0.1, 0.097, 0.093), moss=0.4)
bkit.timber(M, 'timber', lo=(0.3, 0.07, 0.045), hi=(0.47, 0.13, 0.08), lacquer=True)
bkit.timber(M, 'door', lo=(0.13, 0.075, 0.045), hi=(0.24, 0.15, 0.09), axis='Z')
bkit.timber(M, 'plank', lo=(0.2, 0.13, 0.08), hi=(0.36, 0.25, 0.15), axis='X')
bkit.timber(M, 'floor', lo=(0.2, 0.14, 0.09), hi=(0.33, 0.24, 0.15), axis='X')
bkit.timber(M, 'pole', lo=(0.1, 0.07, 0.05), hi=(0.2, 0.14, 0.1), axis='Z')
bkit.timber(M, 'bark', lo=(0.22, 0.1, 0.06), hi=(0.42, 0.22, 0.13), axis='Z', wear=0)
bkit.plaster(M, 'plaster', lo=(0.66, 0.62, 0.53), hi=(0.8, 0.76, 0.67))
nt, b = make(M, 'pine', 0.9)
c = coord(nt)
col = ramp(nt, noise(nt, 2.2, 6, c, 0.7), [(0.25, (0.02, 0.06, 0.03)), (0.5, (0.05, 0.12, 0.05)), (0.75, (0.11, 0.2, 0.08))])
link(nt, col, b.inputs['Base Color'])
bump(nt, b, noise(nt, 5, 6, c, 0.75), 1.0, 0.25)
nt, b = make(M, 'path', 0.95)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 1.5, 6, c), [(0.3, (0.3, 0.24, 0.16)), (0.7, (0.46, 0.38, 0.26))]), b.inputs['Base Color'])
bkit.flat(M, 'dark', (0.02, 0.018, 0.016), 1.0)
bkit.flat(M, 'water', (0.035, 0.09, 0.1), 0.15)

VIEWS = (((52, -78, 46), (0, 0, 9), 50), ((14, -56, 16), (0, -14, 11), 50), ((-46, 30, 60), (0, 2, 9), 50))
bkit.finish(OUT, M, {'ground': 1, 'stone': 1, 'tile': 0.5, 'ridge': 0.25, 'timber': 0.25, 'plaster': 0.25, 'lintel': 0.25, 'pine': 0.25,
                     'bark': 0.125, 'door': 0.125, 'plank': 0.125, 'floor': 0.125, 'pole': 0.0625, 'path': 0.125, 'dark': 0.03125, 'water': 0.03125},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=3.0, ground=-0.3, pbr=('stone', 'ground', 'tile'), pbr_scale=1.0)
