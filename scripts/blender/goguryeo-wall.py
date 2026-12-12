"""
A Goguryeo stone fortress wall (석성) as reusable pieces, at the measure Ansi's wall is built in code
(src/lib/stage/build/kit.ts stoneWall and fortress.ts bastions: 5.5 m high, 3.5 m thick, bastions 6 m):

    --piece wall   a straight 12 m stretch with its parapet, tiling end to end along x   (default)
    --piece chi    a square bastion (치) that juts 5.5 m out of the wall's outer face

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-wall.py -- \
        static/models/stages/goguryeo-wall.glb [--piece wall|chi] [--h 5.5] [--t 3.5] [--preview <png>] [--quick]

RECORD: Goguryeo mountain walls (Baegam 白巖城, Hwando, Onyeo, Daeseong) are faced with wedge-shaped
stones dressed to a rectangular front some 20 to 30 cm high, laid in level courses with broken joints
(品 pattern), over a rubble core. The lowest courses step out as a plinth (굽도리) and each course above
sits a little back from the one below (퇴물림). Bastions (치) are square and stand out from the wall at
intervals; Baegam's still stand some 5 to 6 m out. Along the wall top of Hwando, Paewang and Heukgu
fortresses run square stone sockets (돌구멍, about 20 to 30 cm, some 2 m apart) just behind the parapet.
A low parapet (여장) survives at Hwando and Onyeo.
READING: the notched top of the parapet (the surviving parapets are stumps; the fortress pictures in the
Yodongseong and Yaksu-ri tomb murals draw notched tops), the coping slabs, the walk of packed earth.
INVENTION: the exact measures, which follow the stage, not a survey.

Z is up; the wall runs along X, its outer face to -Y (three.js +z after export), the walk at z = h,
the ground at z = 0 and 1.6 m of footing below it. The origin is on the wall's centre line.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, part, make, link, noise, ramp, coord, mix_rgb, stone_face  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d: ARGV[ARGV.index(k) + 1] if k in ARGV else d
PIECE = opt('--piece', 'wall')
H = float(opt('--h', 5.5))
T = float(opt('--t', 3.5))
bkit.reset()
rng = random.Random(7 if PIECE == 'wall' else 19)

FOOT = 1.6          # footing below the ground
COURSE = 0.27
SETBACK = 0.022     # each course behind the one below
PLINTH = 4          # courses of the stepped plinth above the ground
PLINTH_STEP = 0.075
PAR_T = 0.7         # parapet thickness
PAR_LOW = 0.5       # the parapet under the notches
PAR_H = 1.15        # to the top of the merlons


VARIANTS = (6, 12)      # the stones share 72 baked stones


def shade(p):
    """Damp and dirt near the ground, a slow drift along the wall: carried by the vertex colour."""
    g = max(0.0, min(1.0, (p.z + 0.1) / 1.5))
    return (0.5 + 0.5 * g ** 0.7) * (0.93 + 0.07 * math.sin(p.x * 0.9 + p.y * 1.3 + p.z * 0.6))


def quad(name, pts, normal, uvval=(0.5, 0.5), tone=None, stone=False):
    p = part(name)
    f = p.bm.faces.new([p.bm.verts.new(Vector(q)) for q in pts])
    f.normal_update()
    if f.normal.dot(Vector(normal)) < 0:
        f.normal_flip()
    t = bkit._layer(p, 'tone')
    tv = tone or (rng.random(), rng.random())
    if stone:
        var = bkit._layer(p, 'variant')
        col = p.bm.loops.layers.float_color.get('Col') or p.bm.loops.layers.float_color.new('Col')
        vv = (float(rng.randrange(VARIANTS[0] * VARIANTS[1])), 1.0)
        sh = shade(sum((Vector(q) for q in pts), Vector()) / len(pts))
        sq = [(0.3, 0.35), (0.7, 0.35), (0.7, 0.65), (0.3, 0.65)]
    for k, l in enumerate(f.loops):
        l[p.uv].uv = sq[k % 4] if stone else uvval
        l[t].uv = tv
        if stone:
            l[var].uv = vv
            l[col] = (sh, sh, sh, 1.0)
    return f


def faced(origin, along, normal, length, z0, z1, plinth=PLINTH, setback=SETBACK, course=COURSE, stone=(0.32, 0.62), ledge=True, corners=(False, False)):
    """One face of the wall from z0 up to z1: plinth courses stepping out near the ground, then each
    course a little back. `origin` is on the face's top line (at z1) at its left end seen from outside.
    Returns nothing; the face at the top is exactly on the origin's line."""
    O, A, N = Vector(origin), Vector(along).normalized(), Vector(normal).normalized()
    n = max(1, round((z1 - z0) / course))
    ch = (z1 - z0) / n
    ground = max(0, round((0 - z0) / ch))      # the first course above the ground
    for c in range(n):
        up = n - 1 - c                           # courses above this one
        out = setback * up
        k = c - ground                           # 0 for the first course above ground
        if 0 <= k < plinth:
            out += PLINTH_STEP * (plinth - k)
        elif k < 0:
            out += PLINTH_STEP * plinth
        z = z0 + c * ch
        big = k < plinth
        e0, e1 = (out if corners[0] else 0), (out if corners[1] else 0)
        stone_face('stone', O + N * out - A * e0 + Vector((0, 0, z - O.z)), A, N, length + e0 + e1, ch,
                   course=ch, stone=(stone[0] * (1.25 if big else 1), stone[1] * (1.3 if big else 1)), rng=rng, back='joint', rough=0.02, chamfer=0.012, bulge=0.03, skew=0.005, joint=0.008,
                   variants=VARIANTS[0] * VARIANTS[1], shade=shade)
        if ledge:
            # the top of the course where the next one sits back: a narrow ledge of the same stone
            nxt = setback * (up - 1) + (PLINTH_STEP * (plinth - k - 1) if 0 <= k + 1 < plinth else (PLINTH_STEP * plinth if k + 1 < 0 else 0))
            if c < n - 1 and out - nxt > 0.005:
                a = O + N * (out - 0.03) + Vector((0, 0, z + ch - O.z - 0.006))
                b = O + N * (nxt - 0.05) + Vector((0, 0, z + ch - O.z - 0.006))
                n0, n1 = (nxt if corners[0] else 0), (nxt if corners[1] else 0)
                quad('stone', [a - A * e0, a + A * (length + e1), b + A * (length + n1), b - A * n0], (0, 0, 1), stone=True)


def parapet(x0, x1, y_out, z, axis='x', sign=-1, notch_every=2.4, solid_ends=False):
    """A parapet along x (or y) whose outer face is at y_out (x_out), outward = sign along the other axis."""
    L = x1 - x0

    def P(a, o, zz):
        return Vector((a, o, zz)) if axis == 'x' else Vector((o, a, zz))

    A = Vector((1, 0, 0)) if axis == 'x' else Vector((0, 1, 0))
    N = Vector((0, sign, 0)) if axis == 'x' else Vector((sign, 0, 0))
    # which way is "left seen from outside"
    left_is_low = (A.cross(Vector((0, 0, 1)))).dot(N) > 0
    o_out, o_in = y_out, y_out - sign * PAR_T

    def face(a0, a1, o, n, z0, hgt):
        stone_face('stone', P(a0, o, z0), A, N * n, a1 - a0, hgt, course=0.2, stone=(0.24, 0.46), rng=rng, back='joint',
                   rough=0.014, chamfer=0.011, depth=0.05, bulge=0.02, skew=0.004, joint=0.008, variants=VARIANTS[0] * VARIANTS[1], shade=shade)

    face(x0, x1, o_out, 1, z, PAR_LOW)
    face(x0, x1, o_in, -1, z, PAR_LOW)
    n = max(1, round(L / notch_every))
    gap = 0.55
    w = (L + gap) / n if solid_ends else L / n
    for i in range(n):
        a0, a1 = (x0 + i * w, x0 + i * w + w - gap) if solid_ends else (x0 + i * w + gap / 2, x0 + (i + 1) * w - gap / 2)
        face(a0, a1, o_out, 1, z + PAR_LOW, PAR_H - PAR_LOW - 0.14)
        face(a0, a1, o_in, -1, z + PAR_LOW, PAR_H - PAR_LOW - 0.14)
        for (a, d) in ((a0, -1), (a1, 1)):
            # the cheeks of the notch
            stone_face('stone', P(a, o_out, z + PAR_LOW), (P(a, o_in, 0) - P(a, o_out, 0)).normalized(), A * d, PAR_T, PAR_H - PAR_LOW - 0.14,
                       course=0.2, stone=(0.3, 0.5), rng=rng, back='joint', rough=0.01, chamfer=0.011, depth=0.05, bulge=0.015, joint=0.008,
                       variants=VARIANTS[0] * VARIANTS[1], shade=shade)
        # coping slabs on the merlon and the sill stones in the notch
        m = (a0 + a1) / 2
        k = max(1, round((a1 - a0) / 0.9))
        for q in range(k):
            c0 = a0 + (a1 - a0) * (q + 0.5) / k
            c = P(c0, (o_out + o_in) / 2, z + PAR_H - 0.07)
            sx, sy = ((a1 - a0) / k - 0.012 + (0.05 if q in (0, k - 1) else 0), PAR_T + 0.1)
            vs = box('cap', c.x, c.y, c.z, sx if axis == 'x' else sy, sy if axis == 'x' else sx, 0.14 + rng.uniform(-0.01, 0.01))
            bkit.set_tone('cap', vs, rng=rng)
    for i in range(n + 1):
        a = x0 + i * w - (gap / 2 if solid_ends else 0)
        lo, hi = max(x0, a - gap / 2), min(x1, a + gap / 2)
        if hi - lo < 0.05:
            continue
        c = P((lo + hi) / 2, (o_out + o_in) / 2, z + PAR_LOW + 0.03)
        vs = box('cap', c.x, c.y, c.z, (hi - lo + 0.02) if axis == 'x' else PAR_T + 0.06, PAR_T + 0.06 if axis == 'x' else (hi - lo + 0.02), 0.1)
        bkit.set_tone('cap', vs, rng=rng)


def socket_stone(x, y, z):
    """A square stone socket (돌구멍) set in the walk behind the parapet."""
    s, hole, hgt = 0.56, 0.24, 0.16
    rim = (s - hole) / 2
    tv = rng.random()
    for (dx, dy, sx, sy) in ((0, -(hole + rim) / 2, s, rim), (0, (hole + rim) / 2, s, rim), (-(hole + rim) / 2, 0, rim, hole), ((hole + rim) / 2, 0, rim, hole)):
        vs = box('cap', x + dx, y + dy, z + hgt / 2 - 0.06, sx, sy, hgt)
        bkit.set_tone('cap', vs, value=tv)
    box('dark', x, y, z - 0.02, hole, hole, 0.02)


if PIECE == 'wall':
    L = 12.0
    yo, yi = -T / 2, T / 2
    # the two faces: the outer battered and stepped, the inner nearly plumb
    faced((-L / 2, yo, H), (1, 0, 0), (0, -1, 0), L, -FOOT, H)
    faced((L / 2, yi, H), (-1, 0, 0), (0, 1, 0), L, -FOOT, H, plinth=2, setback=0.008)
    parapet(-L / 2, L / 2, yo, H)
    # the walk: packed earth and small stones between the parapet and a kerb of flat stones
    rows = []
    for j in range(5):
        y = yo + PAR_T - 0.02 + (yi - 0.42 - (yo + PAR_T - 0.02)) * j / 4
        rows.append([(-L / 2 + L * i / 24, y, H + 0.02 + 0.03 * math.sin(j * 0.8) * (1 if 0 < j < 4 else 0)) for i in range(25)])
    bkit.grid_surface('walk', rows, smooth=True)
    x = -L / 2
    while x < L / 2 - 0.01:
        w = min(rng.uniform(0.55, 0.95), L / 2 - x)
        vs = box('cap', x + w / 2, yi - 0.2, H - 0.03, w - 0.012, 0.44, 0.16 + rng.uniform(-0.012, 0.012))
        bkit.set_tone('cap', vs, rng=rng)
        x += w
    for i in range(6):
        socket_stone(-L / 2 + 1.0 + i * 2.0, yo + PAR_T + 0.36, H + 0.02)
    # the rubble core shows at the two ends
    out_b = SETBACK * round((H + FOOT) / COURSE) + PLINTH_STEP * PLINTH
    for sx in (-1, 1):
        pts = [(sx * (L / 2 - 0.002), yo - out_b + 0.08, -FOOT), (sx * (L / 2 - 0.002), yi + 0.2, -FOOT), (sx * (L / 2 - 0.002), yi - 0.05, H), (sx * (L / 2 - 0.002), yo + 0.05, H)]
        quad('core', pts, (sx, 0, 0))
    VIEWS = (((-11, -15, 5.2), (0, 0, 2.8), 35), ((-2.5, -5.5, 1.7), (1.5, -1.7, 2.6), 28), ((6.5, 4.5, 9.5), (0, -0.6, 5.4), 35))
else:
    S = 6.0
    yo = -T / 2                     # the wall's outer face
    yf = yo - (S - 0.5)             # the bastion's front
    # three faces; the bastion's plinth steps further than the wall's
    faced((-S / 2, yf, H), (1, 0, 0), (0, -1, 0), S, -FOOT, H, plinth=5, corners=(True, True))
    faced((S / 2, yf, H), (0, 1, 0), (1, 0, 0), S, -FOOT, H, plinth=5, corners=(True, False))
    faced((-S / 2, yo + 0.5, H), (0, -1, 0), (-1, 0, 0), S, -FOOT, H, plinth=5, corners=(False, True))
    parapet(-S / 2, S / 2, yf, H, solid_ends=True)
    parapet(yf, yo - 0.02 + 0.275, S / 2, H, axis='y', sign=1, solid_ends=True)
    parapet(yf, yo - 0.02 + 0.275, -S / 2, H, axis='y', sign=-1, solid_ends=True)
    rows = []
    for j in range(7):
        y = yf + PAR_T - 0.02 + (yo + 0.5 - (yf + PAR_T - 0.02)) * j / 6
        rows.append([(-S / 2 + PAR_T - 0.02 + (S - 2 * PAR_T + 0.04) * i / 10, y, H + 0.02) for i in range(11)])
    bkit.grid_surface('walk', rows, smooth=True)
    for x in (-1.4, 1.4):
        socket_stone(x, yf + PAR_T + 0.36, H + 0.02)
    for y in (yf + 2.2, yf + 4.2):
        for sx in (-1, 1):
            socket_stone(sx * (S / 2 - PAR_T - 0.36), y, H + 0.02)
    VIEWS = (((-10, -15, 5.5), (0, -3.5, 2.6), 35), ((7, -9.5, 1.7), (1.5, -5, 2.5), 28), ((5, 3, 11), (0, -4, 5.2), 35))

# ------------------------------------------------------------------ materials
M = {}
bkit.dressed_stone(M, 'stone', (0.3, 0.29, 0.265), grime=None, lichen=1.3)
bkit.dressed_stone(M, 'cap', (0.32, 0.31, 0.28), pieces=False, grime=None, lichen=1.3)
nt, b = make(M, 'joint', 1.0)
link(nt, ramp(nt, noise(nt, 20, 4, coord(nt)), [(0.3, (0.035, 0.032, 0.028)), (0.7, (0.07, 0.062, 0.05))]), b.inputs['Base Color'])
nt, b = make(M, 'dark', 1.0)
b.inputs['Base Color'].default_value = (0.02, 0.02, 0.018, 1)
# the walk: packed earth with pebbles and small flat stones trodden in
nt, b = make(M, 'walk', 0.95)
c = coord(nt)
peb = bkit.voronoi(nt, 9, c)
pm = ramp(nt, peb, [(0.12, (1, 1, 1)), (0.3, (0, 0, 0))])
earth = ramp(nt, noise(nt, 3, 7, c), [(0.3, (0.2, 0.165, 0.115)), (0.7, (0.3, 0.25, 0.18))])
stones = ramp(nt, noise(nt, 1.5, 3, c), [(0.3, (0.3, 0.29, 0.26)), (0.7, (0.42, 0.4, 0.36))])
sparse = ramp(nt, noise(nt, 2.4, 3, c), [(0.45, (0, 0, 0)), (0.6, (1, 1, 1))])
mask = bkit.math_node(nt, 'MULTIPLY', pm, sparse)
link(nt, mix_rgb(nt, mask, earth, stones), b.inputs['Base Color'])
bkit.rough_map(nt, b, mask, 0.97, 0.85)
bkit.bump(nt, b, mask, 0.35, 0.012)
bkit.bump(nt, b, noise(nt, 30, 6, c), 0.4, 0.01)
if PIECE == 'wall':
    # the core: fieldstones packed with earth
    nt, b = make(M, 'core', 0.95)
    c = coord(nt)
    cell = bkit.voronoi(nt, 5.5, c, feature='DISTANCE_TO_EDGE')
    gap = ramp(nt, cell, [(0.0, (1, 1, 1)), (0.09, (0, 0, 0))])
    body = ramp(nt, noise(nt, 3, 5, c), [(0.3, (0.13, 0.12, 0.105)), (0.7, (0.24, 0.22, 0.19))])
    link(nt, mix_rgb(nt, gap, body, (0.09, 0.075, 0.055)), b.inputs['Base Color'])
    bkit.bump(nt, b, ramp(nt, cell, [(0.0, (0, 0, 0)), (0.25, (1, 1, 1))]), 1.0, 0.08)
    bkit.rough_map(nt, b, gap, 0.9, 1.0)

sizes = {'stone': 1, 'cap': 0.5, 'walk': 0.5, 'joint': 0.0625, 'dark': 0.03125, 'core': 0.25}
bkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.5,
            bevels={'cap': 0.018}, pbr=True, ground=0.0, atlas={'stone': VARIANTS})
