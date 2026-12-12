"""
Counting on wood: a notched tally stick split in two, the halves laid side by side so their notches
match, and three cargo tags of the Haman Seongsan kind, one still on its string.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/tally-and-tags.py -- \
        static/models/props/tally-and-tags.glb [--preview <png>] [--quick] [--size 1024]

RECORD:
- Book of Liang 54, on Silla: 無文字 刻木爲信 (they have no writing; they cut notches in wood as
  their pledge). The tally is the older way; the tags are what came when writing did.
- Haman Seongsan fort (dug from 1992; about 561-592): 309 wooden tablets, 250 with ink, most of them
  cargo tags (하찰) sent with sacks of grain to the fort. Average 16.3 x 2.3 x 0.6 cm, the largest
  34.7 cm; most cut with a pair of V notches (〉〈) or a drilled hole near one end for the string;
  some ending in a point; three quarters of pine. They name a place, a village, a man, the grain
  (稗, barnyard millet; 麥, barley) and the measure (石, a seok). One reads ...稗石, one seok of millet.
  (Haman grand culture encyclopedia; encykorea, Haman Seongsan sanseong mokgan.)
READING: the tally's length, notch pattern and wood; the tags' exact outlines.
INVENTION: the wording of each tag, made on the tags' formula (仇利伐, 古阤 and 甘文城 are place names on the
real tags; the villages and the men here are ours): 仇利伐上彡者村波婁, 古阤伊骨利村稗石, 甘文城下麥石.

Z is up; the tally lies at the back along X, the tags in front, their tops toward +Y. The front faces
-Y (glTF +Z). The origin is on the floor at the group's middle.
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(561)


def notched(L, W, T, notch_at, notch_d, point=False):
    """A flat tag outline (u across, v down from the top at 0): V notches in both edges at `notch_at`."""
    h = W / 2
    a, b = notch_at - 0.005, notch_at + 0.005
    pts = [(-h + 0.0015, 0), (h - 0.0015, 0), (h, -0.0015), (h, -a), (h - notch_d, -notch_at), (h, -b)]
    if point:
        pts += [(h, -L + W * 0.9), (0, -L)]
        pts += [(-h, -L + W * 0.9)]
    else:
        pts += [(h, -L + 0.0015), (h - 0.0015, -L), (-h + 0.0015, -L), (-h, -L + 0.0015)]
    pts += [(-h, -b), (-h + notch_d, -notch_at), (-h, -a), (-h, -0.0015)]
    return pts


TAGS = (
    # (x, y, yaw, length, width, point, text)
    (-0.07, -0.02, 0.06, 0.168, 0.024, False, '仇利伐上彡者村波婁'),
    (-0.025, -0.03, -0.04, 0.152, 0.022, True, '古阤伊骨利村稗石'),
    (0.025, -0.012, 0.1, 0.19, 0.026, False, '甘文城下麥石'),
)
for (x, y, yaw, L, W, point, text) in TAGS:
    T = 0.006 * rnd.uniform(0.9, 1.05)
    M = Matrix.Translation((x, y + L / 2, T / 2 + 0.0002)) @ Matrix.Rotation(yaw, 4, 'Z')
    rk.plate('pine', notched(L, W, T, 0.016, 0.0045, point), T, M @ Matrix.Translation((0, 0, -T / 2)))
    n = len(text)
    sz = min(0.0145, (L - 0.04) / n / 1.04)
    pk.text_mesh('ink', text, sz, M @ Matrix.Translation((0, -0.03, T / 2)), depth=0.00012, spacing=1.04)

# the first tag keeps its string, tied round the notches and trailing
x, y, yaw, L, W = TAGS[0][:5]
c = Vector((x, y + L / 2 - 0.016, 0.003))
loop = [c + Vector((math.cos(a) * (W / 2 - 0.003), math.sin(a) * 0.002, math.sin(a) * 0.0045)) for a in [2 * math.pi * k / 14 for k in range(15)]]
rk.tube('cord', loop, 0.0012, seg=5)
rk.tube('cord', [c + Vector((-W / 2, 0, 0.003)), c + Vector((-0.03, 0.02, 0.0015)), c + Vector((-0.045, 0.05, 0.0012)), c + Vector((-0.04, 0.075, 0.0012))], 0.0012, seg=5)

# the tally stick: a squared stick split lengthwise, notches across both halves, the halves side by side
TL, TW = 0.24, 0.016
notches = sorted(rnd.uniform(0.02, TL - 0.02) for _ in range(9))
for half, dy in ((0, 0.085), (1, 0.105)):
    yaw = 0.03 if half else -0.02
    M = Matrix.Translation((0.0, dy, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
    bm = bmesh.new()
    # the half-round back (bark side) and a flat split face up on one, down on the other
    n = 14
    rows = []
    for i in range(n + 1):
        xx = -TL / 2 + TL * i / n
        ring = []
        for k in range(7):
            a = math.pi * k / 6
            ring.append(M @ Vector((xx, math.cos(a) * TW / 2, math.sin(a) * TW * 0.42 + 0.0002)))
        rows.append([bm.verts.new(p) for p in ring])
    for i in range(n):
        for k in range(6):
            bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1])).smooth = True
        bm.faces.new((rows[i][6], rows[i + 1][6], rows[i + 1][0], rows[i][0]))
    bm.faces.new([r for r in rows[0]])
    bm.faces.new([r for r in reversed(rows[-1])])
    pk.merge('stick', bm)
    # the notches: dark grooves across the rounded back, the same places on both halves. Each is a thin
    # strip lying a hair over the stick's own facets (the same angles as the half-round above), wider
    # for every third notch, so the count reads from across a room as it would on a cut stick.
    for k, nx in enumerate(notches):
        xx = -TL / 2 + nx
        w = 0.0016 if k % 3 == 0 else 0.0011
        bm = bmesh.new()
        ring = []
        for kk in range(7):
            a = math.pi * kk / 6
            y, z = math.cos(a) * TW / 2, math.sin(a) * TW * 0.42 + 0.0002 + 0.00012
            ring.append((bm.verts.new(M @ Vector((xx - w, y, z))), bm.verts.new(M @ Vector((xx + w, y, z)))))
        for kk in range(6):
            # wound so the normal faces out of the stick (an open strip cannot be recalculated)
            bm.faces.new((ring[kk][0], ring[kk + 1][0], ring[kk + 1][1], ring[kk][1]))
        pk.merge('cut', bm)

M = {}
bkit.timber(M, 'pine', lo=(0.26, 0.18, 0.095), hi=(0.42, 0.31, 0.18), axis='Y', grain_scale=12, wear=0.002, rough=(0.7, 0.9))
bkit.timber(M, 'stick', lo=(0.2, 0.13, 0.07), hi=(0.34, 0.24, 0.14), axis='X', grain_scale=14, wear=0.002, rough=(0.7, 0.9))
bkit.flat(M, 'cut', (0.07, 0.045, 0.025), 0.95)
pk.ink(M, 'ink')
pk.fibre(M, 'cord', (0.3, 0.22, 0.12), (0.48, 0.38, 0.22), axis='X', scale=8)

VIEWS = (((0.14, -0.28, 0.24), (0.0, 0.03, 0.0), 50), ((0.0, -0.3, 0.12), (0.0, 0.03, 0.0), 50), ((-0.02, -0.06, 0.18), (-0.03, 0.02, 0.0), 55))
objs = bkit.finish(OUT, M, {'pine': 0.5, 'stick': 0.25, 'cut': 0.0625, 'ink': 0.0625, 'cord': 0.0625}, tex=TEX, preview=PREVIEW,
                   quick=QUICK, views=VIEWS, ao_distance=0.006, ground=0.0, pbr=('pine', 'stick'), pbr_scale=0.5)
print('[tally] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
