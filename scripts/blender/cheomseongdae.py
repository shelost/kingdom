"""
Cheomseongdae (첨성대), the star-watching tower of Silla's capital, stone by stone.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/cheomseongdae.py -- \
        static/models/sites/cheomseongdae.glb [--preview <png>] [--quick]

RECORD (it stands in Gyeongju; Samguk Yusa puts it in Queen Seondeok's reign, 632-647; measures from the
1962-63 survey by Hong Sa-jun as the Cultural Heritage Administration gives them): 9.17 m tall. A square
base of two tiers (the lower of 8 stones, 5.36 m a side; the upper of 12, 5.18 m). A round body of 27
courses of dressed granite, each about 30 cm, 4.93 m across at the foot and 2.85 m at the top, 362 stones;
it draws in on a curve to about the 20th course and stands straight above that. A window about 0.95 m
square through courses 13 to 15, facing south, with two jamb stones; earth and rubble fill the inside up
to the 12th course. At courses 19-20 and 25-26 long tie stones cross the inside in a 井 and their ends
show on the face. On top, two tiers of four long stones (3.06 m) locked in a 井.
READING: how many stones each course holds (the survey's total is kept, the split per course is ours);
the weathering.
INVENTION: none.

Z is up; the window faces -Y (three.js +z, as kit.ts cheomseongdae() and walk/palace.ts place it).
The origin is on the ground at the centre.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import sitekit as sk  # noqa: E402
from bkit import box, lathe, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(647)

# ------------------------------------------------------------------ the base: two square tiers of long slabs
G = 0.008          # a joint
Z1 = 0.20          # top of the lower tier (it sits partly in the ground)
Z2 = 0.47          # top of the upper tier, where the body starts
S1, S2 = 5.36, 5.18


def square_tier(side, z0, z1, rows, name):
    """`rows` slabs laid side by side, each row cut into pieces: [[lengths...], ...] as fractions."""
    y = -side / 2
    for row in rows:
        d = side / len(rows)
        x = -side / 2
        for frac in row:
            w = side * frac
            jx, jy = random.uniform(-0.006, 0.006), random.uniform(-0.006, 0.006)
            sk.block(name, x + w / 2 + jx, y + d / 2 + jy, (z0 + z1) / 2 + random.uniform(-0.004, 0.004), w - G, d - G, z1 - z0, drop=('bottom',))
            x += w
        y += d


# lower tier, 8 stones; upper tier, 12
square_tier(S1, -0.25, Z1, [[0.52, 0.48], [0.3, 0.7], [0.64, 0.36], [0.45, 0.55]], 'base')
square_tier(S2, Z1, Z2, [[0.36, 0.3, 0.34], [0.3, 0.4, 0.3], [0.38, 0.28, 0.34], [0.33, 0.37, 0.3]], 'base')

# ------------------------------------------------------------------ the body: 27 courses
COURSES = 27
CH = 0.30
PROFILE = [(2.465, 0.0), (2.44, 0.6), (2.40, 1.2), (2.30, 2.0), (2.12, 2.9), (1.93, 3.8), (1.76, 4.6), (1.62, 5.3),
           (1.51, 5.9), (1.445, 6.3), (1.425, 6.6), (1.425, 8.1)]


def radius(h):
    for (r0, h0), (r1, h1) in zip(PROFILE, PROFILE[1:]):
        if h <= h1:
            t = (h - h0) / (h1 - h0)
            t = t * t * (3 - 2 * t) * 0.35 + t * 0.65
            return r0 + (r1 - r0) * t
    return PROFILE[-1][0]


WIN_A = -math.pi / 2
WIN_W = 0.95
JAMB = 0.15
WIN_COURSES = (13, 14, 15)
TIES = {19: 0.0, 20: math.pi / 2, 25: 0.0, 26: math.pi / 2}
DEPTH = 0.55
count = 0
for k in range(1, COURSES + 1):
    z0 = Z2 + (k - 1) * CH
    z1 = z0 + CH
    r0, r1 = radius((k - 1) * CH), radius(k * CH)
    rm = (r0 + r1) / 2
    n = max(9, round(2 * math.pi * rm / 0.874))
    if k in WIN_COURSES:
        half = math.asin((WIN_W / 2 + JAMB) / rm)
        start, span = WIN_A + half, 2 * math.pi - 2 * half
        n -= 1
    else:
        start, span = random.uniform(0, 2 * math.pi), 2 * math.pi
    # uneven stone lengths
    ws = [random.uniform(0.78, 1.25) for _ in range(n)]
    tot = sum(ws)
    a = start
    for w in ws:
        da = span * w / tot
        gap = G / rm
        j = random.uniform(-0.008, 0.008)
        sk.ring_stone('stone', z0 + 0.003, z1 - 0.003, r0 + j, r1 + j, a + gap / 2, a + da - gap / 2, DEPTH, cols=3 if da * rm > 0.7 else 2,
                      keep_inner=k >= 26 or k in WIN_COURSES)
        a += da
        count += 1
    if k in TIES:
        # two long stones cross the inside; their ends stand a little proud of the face
        ang = TIES[k]
        off = rm * 0.4
        for s in (-1, 1):
            L = 2 * math.sqrt(rm * rm - off * off) + 0.07
            cx, cy = -math.sin(ang) * off * s, math.cos(ang) * off * s
            sk.block('stone', cx, cy, (z0 + z1) / 2, L, 0.3, CH - 0.012, rz=ang)
print('[cheomseongdae] ring stones', count)

TOP = Z2 + COURSES * CH
# the window's two jamb stones, the sill of the fill behind, and the dark inside
rw = radius(13.5 * CH)
for s in (-1, 1):
    sk.block('stone', s * (WIN_W / 2 + JAMB / 2), -rw + 0.45, Z2 + 13.5 * CH, JAMB - 0.01, 0.6, 3 * CH - 0.012)
lathe('inside', [(radius(12 * CH) - DEPTH + 0.02, 0.0), (0.0, 0.0)], 0, 0, Z2 + 12 * CH - 0.02, 20)
# a dark core behind the lower courses and under the base, so the joints read dark
lathe('inside', [(radius(0) - 0.12, 0.0)] + [(radius(k * CH) - 0.12, k * CH) for k in range(1, 13)] + [(0.0, 12 * CH)], 0, 0, Z2, 24)
box('inside', 0, 0, Z2 / 2 - 0.02, S2 - 0.3, S2 - 0.3, Z2 - 0.02)
rows = []
for k in range(12, COURSES + 1):
    r = radius(k * CH) - DEPTH + 0.02
    rows.append([(r * math.cos(-2 * math.pi * i / 20), r * math.sin(-2 * math.pi * i / 20), Z2 + k * CH) for i in range(21)])
grid_surface('inside', rows, smooth=True)
# the slab that half covers the top, inside the last course
sk.block('stone', 0.0, 0.42, TOP - CH - 0.06, 2 * (1.425 - DEPTH) + 0.3, 1.0, 0.12)

# ------------------------------------------------------------------ the 井 on top: two tiers of four long stones
LJ = 3.06
for t in range(2):
    z = TOP + 0.15 + t * 0.30
    for s in (-1, 1):
        sk.block('stone', 0, s * 1.26, z, LJ + random.uniform(-0.03, 0.03), 0.33, 0.29)
        sk.block('stone', s * 1.26, 0, z + 0.004, 0.33, LJ + random.uniform(-0.03, 0.03), 0.29)

sk.chamfer('stone', 0.016)
sk.chamfer('base', 0.016)
sk.cull_hidden(0.02, skip=('inside',))
print('[cheomseongdae] triangles', sk.tris())

# ------------------------------------------------------------------ materials
M = {}
sk.granite(M, 'stone', grime=(0.25, 1.5), lichen=0.45, streaks=0.5)
sk.granite(M, 'base', base=(0.42, 0.38, 0.31), grime=(-0.1, 0.5), lichen=0.6, streaks=0.2)
sk.flat(M, 'inside', (0.05, 0.045, 0.04), 1.0)

VIEWS = (((8.5, -17.0, 3.2), (0, 0, 4.7), 35), ((2.6, -7.0, 5.0), (0, -1.0, 4.4), 45), ((5.5, -5.5, 13.5), (0, 0, 8.4), 45))
sk.finish(OUT, M, {'stone': 1, 'base': 0.5, 'inside': 0.0625}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.6, ground=0.0)
