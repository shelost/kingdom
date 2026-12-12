"""
Mokgan (목간, 木簡), the wooden tablets an office wrote on: a bundle of ten document tablets tied with
cord, and beside it a four-sided tablet (觚) of the Wolseong moat kind, written on its faces, the letter
asking for paper.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/mokgan-bundle.py -- \
        static/models/props/mokgan-bundle.glb [--preview <png>] [--quick] [--size 1024]

RECORD:
- Wolseong moat, Gyeongju: about 130 tablets from 1985-86 and more in 2016-17, late 5th to early 7th
  century: documents, tags and writing practice, some four-sided. One four-sided tablet (published
  2017) is a letter to a superior, 大烏知郞足下, asking leave to buy paper (紙) for copying a sutra.
- Neungsan-ri temple site, Buyeo (Baekje, about 540-567): 24 tablets, 7.8 to 46 cm long, 1.5 to 3.7 cm
  wide, 0.2 to 2.5 cm thick. Buyeo's 支藥兒食米記 is a four-sided tablet over 44 cm long.
READING: the document tablets at 25 x 3 x 0.6 cm; the bundle of ten and its cord; the four-sided
tablet at 26 cm with a 2.4 cm square section; the letter's text as given in the 2017 readings,
normalised, set in a modern face (not traced from the wood), three faces full and the fourth
with only 使內.
INVENTION: the writing on the bundled tablets' top face (an issue of rice, on the formula of the
Buyeo ration tablet).

Z is up; the bundle lies along X at the back, the four-sided tablet in front of it. The front faces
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
rnd = random.Random(2017)


def slat(M, L, W, T):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=M @ Matrix.Diagonal((L, W, T, 1)))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(W, T) * 0.12, segments=1, affect='EDGES')
    pk.merge('wood', bm)


# the bundle: ten tablets in two layers of five, tied in two places
L, W, T = 0.25, 0.03, 0.006
y0 = 0.05
for layer in range(2):
    for k in range(5):
        y = y0 + (k - 2) * (W + 0.0008) + rnd.uniform(-0.001, 0.001)
        x = rnd.uniform(-0.004, 0.004)
        z = T / 2 + layer * (T + 0.0003)
        slat(Matrix.Translation((x, y, z)) @ Matrix.Rotation(rnd.uniform(-0.012, 0.012), 4, 'Z'), L * rnd.uniform(0.97, 1.02), W, T)
H = 2 * T + 0.0003
# writing on the top tablet of the bundle, along its length
pk.text_mesh('ink', '十月三日中部支藥兒食米三斗', 0.0118, Matrix.Translation((-0.095, y0, H + 0.00005)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), depth=0.00012, spacing=1.12)
for s in (-1, 1):
    xc = s * L * 0.3
    for turn in range(2):
        loop = pk.rect_loop(0.0, H / 2, 5 * W + 0.006, H + 0.004, 0.003)
        pts = [Vector((xc + (turn - 0.5) * 0.004 + math.sin(q) * 0.0003, y0 + yy, zz)) for q, (yy, zz) in enumerate(loop + loop[:1])]
        rk.tube('cord', pts, 0.0014, seg=5)
    kp = Vector((xc, y0 - 0.02, H + 0.0035))
    rk.ball('cord', tuple(kp), 0.003, seg=8, rings=5)

# the four-sided tablet, lying with one written face up and a second face turned toward us
FL, FS = 0.26, 0.024
MF = Matrix.Translation((0.0, -0.045, FS / 2 * math.sqrt(2) * math.cos(math.radians(45 - 30)))) @ Matrix.Rotation(0.05, 4, 'Z') @ Matrix.Rotation(math.radians(30), 4, 'X')
slat(MF, FL, FS, FS)
FACES = ['大烏知郞足下萬拜白之', '經中入用思買白不雖紙一二个', '牒垂賜敎在之後事者命盡', '使內']
for k, text in enumerate(FACES):
    # face k: rotate the tablet's frame about its length so the face is up (+Z), then lay the column along X
    R = MF @ Matrix.Rotation(-math.pi / 2 * k, 4, 'X') @ Matrix.Translation((0, 0, FS / 2 + 0.0001))
    # no wider than 60% of the face, so the strokes stay off the bevelled corners
    sz = min(FS * 0.6, (FL - 0.02) / max(len(text), 1) / 1.06)
    pk.text_mesh('ink', text, sz, R @ Matrix.Translation((-FL / 2 + 0.012 + sz / 2, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), depth=0.00012, spacing=1.06)

M = {}
bkit.timber(M, 'wood', lo=(0.24, 0.16, 0.085), hi=(0.4, 0.29, 0.17), axis='X', grain_scale=12, wear=0.002, rough=(0.72, 0.9))
pk.ink(M, 'ink')
pk.fibre(M, 'cord', (0.3, 0.22, 0.12), (0.48, 0.38, 0.22), axis='X', scale=8)

VIEWS = (((0.16, -0.3, 0.24), (0.0, 0.0, 0.01), 50), ((0.0, -0.34, 0.1), (0.0, 0.0, 0.01), 50), ((0.0, -0.14, 0.17), (0.0, -0.035, 0.01), 55))
objs = bkit.finish(OUT, M, {'wood': 0.5, 'ink': 0.0625, 'cord': 0.0625}, tex=TEX, preview=PREVIEW,
                   quick=QUICK, views=VIEWS, ao_distance=0.006, ground=0.0, pbr=('wood',), pbr_scale=0.5)
print('[mokgan] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
