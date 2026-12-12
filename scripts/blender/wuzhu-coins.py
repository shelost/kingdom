"""
Han wuzhu coins (오수전, 五銖錢): two loose coins, one face up and one turned to show its back, and a
short string of sixty on a hemp cord, as they came into the peninsula with the Han commanderies.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/wuzhu-coins.py -- \
        static/models/props/wuzhu-coins.glb [--preview <png>] [--quick] [--size 1024]

RECORD: the wuzhu, first cast in 118 BC under Han Wudi and kept for seven centuries, is a round cast
bronze coin about 2.5 cm across with a square hole about 1 cm wide. A raised rim runs round the edge on
both faces; the back also has a raised frame round the hole. 五 stands to the right of the hole and
銖 to the left, in the coin's seal hand. Wuzhu are dug at Nangnang (Pyongyang), at Daho-ri (Changwon,
Byeonhan, 1st century BC), at Sanji harbour (Jeju) and in Mahan sites; the Records of the Three
Kingdoms says the south traded iron to the commanderies.
READING: the strokes of the two characters, drawn by hand after the Western Han coins; the string
(Han texts count cash a thousand to the string, 緡; how strings were tied is not dug) and how it lies.
Daho-ri tomb 1 held three, 2.5 to 2.55 cm across (Changwon grand culture encyclopedia).
INVENTION: none intended. The coins are shown as dug, brown metal under green and blue crust.

Z is up; the string lies across the front of the floor in a soft S, the two loose coins behind it.
The front faces -Y (glTF +Z). The origin is on the floor at the middle of the group.
"""
import math
import os
import random
import sys
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(118)

R = 0.0128          # radius: 2.56 cm across
HOLE = 0.0048       # half the square hole: 0.96 cm
T = 0.0011          # the field's thickness
RIM = 0.0011
RIM_H = 0.0004


def glyph(lines, cx, cy, sx, sy):
    return [[(cx + x * sx, cy + y * sy) for (x, y) in ln] for ln in lines]


def wuzhu(M, front=True):
    """One coin in frame M (its face in M's XY plane, front +Z)."""
    pk.coin('bronze', M, R, HOLE, T, RIM, RIM_H, inner_rim=0.0007, seg=48, back_inner=True, front_inner=False)
    sw, sh = 0.0023, 0.0062
    lines = glyph(pk.WU, 0.0083, 0.0, sw, sh) + glyph(pk.ZHU, -0.0083, 0.0, sw * 1.1, sh)
    # a bar over the hole, as on many Western Han coins (穿上橫郭)
    lines.append([(-HOLE - 0.0004, HOLE + 0.0009), (HOLE + 0.0004, HOLE + 0.0009)])
    pk.strokes('bronze', M, lines, 0.00075, RIM_H * 0.85, z=T / 2)


# two loose coins, behind the string: one face up, one turned over and leaning on it
M1 = Matrix.Translation((-0.012, 0.03, T / 2 + RIM_H)) @ Matrix.Rotation(0.25, 4, 'Z')
wuzhu(M1)
M2 = Matrix.Translation((0.024, 0.036, T / 2 + RIM_H + 0.0016)) @ Matrix.Rotation(-0.5, 4, 'Z') @ Matrix.Rotation(math.pi + 0.07, 4, 'X')
wuzhu(M2)

# the string: a hundred coins on edge along a soft S, faces across the path, each a little tipped
N = 60
pitch = T + 0.00042
L = N * pitch
path = []
for i in range(N):
    s = (i / (N - 1) - 0.5)
    x = s * L * 1.05
    y = -0.028 + 0.016 * math.sin(s * math.pi * 1.6)
    path.append(Vector((x, y, 0)))
for i in range(N):
    p = path[i]
    tng = (path[min(i + 1, N - 1)] - path[max(i - 1, 0)]).normalized()
    yaw = math.atan2(tng.y, tng.x)
    tilt = rnd.uniform(-0.12, 0.12) + 0.18 * math.sin(i * 0.7)
    lean = rnd.uniform(-0.05, 0.05)
    # the coin's face normal along the path: rotate the flat coin up on edge about the path's normal
    Mi = (Matrix.Translation((p.x, p.y, R + 0.0004)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(math.pi / 2 + lean, 4, 'Y')
          @ Matrix.Rotation(tilt, 4, 'Z') @ Matrix.Rotation(rnd.uniform(-0.04, 0.04), 4, 'X'))
    pk.coin('bronze', Mi, R * rnd.uniform(0.985, 1.01), HOLE, T + 0.0002, seg=20, rims=False)

# the cord through the holes, knotted at both ends with a short tail
cp = [Vector((path[0].x - 0.012, path[0].y - 0.004, 0.003))] + [Vector((p.x, p.y, R + 0.0004)) for p in path[::3]] + [Vector((path[-1].x + 0.012, path[-1].y + 0.003, 0.003))]
rk.tube('cord', cp, 0.0016, seg=6)
for end, d in ((cp[0], -1), (cp[-1], 1)):
    rk.ball('cord', tuple(end), 0.0032, seg=8, rings=5)
    rk.tube('cord', [end, end + Vector((d * 0.012, -0.008, -0.002)), end + Vector((d * 0.022, -0.012, -0.0025))], 0.0013, seg=5)
    rk.tube('cord', [end, end + Vector((d * 0.01, 0.006, -0.002)), end + Vector((d * 0.019, 0.01, -0.0025))], 0.0013, seg=5)

M = {}
pk.bronze_found(M, 'bronze', rough=0.6, green=0.55, scale=260)
pk.fibre(M, 'cord', (0.22, 0.16, 0.09), (0.4, 0.31, 0.19), axis='X', scale=6)

VIEWS = (((0.16, -0.26, 0.17), (0.0, 0.0, 0.006), 60), ((0.0, -0.24, 0.05), (0.0, 0.0, 0.01), 60), ((0.0, -0.02, 0.11), (0.006, 0.032, 0.0), 60))
objs = bkit.finish(OUT, M, {'bronze': 0.5, 'cord': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.004, ground=0.0, pbr=('bronze',), pbr_scale=0.5)
print('[wuzhu] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
