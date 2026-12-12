"""
Cloth money: a bolt (필, 匹) of hemp (베) or of ramie (모시), folded back and forth into a flat pack and
tied, as tax was paid and wages and gifts were counted.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/cloth-bolt.py -- \
        static/models/props/hemp-bolt.glb --kind hemp [--preview <png>] [--quick] [--size 1024]
    ... static/models/props/ramie-bolt.glb --kind ramie

RECORD: Book of Sui 81 (Goguryeo): each household pays five bolts of cloth and five seok of grain a
year. Book of Zhou (Baekje): taxes in cloth, silk, silk thread, hemp and rice. Records of the Three
Kingdoms 30: the Mahan and Byeonjin grow hemp and weave cloth. Tang law (唐六典 3) measures silk by
the 匹 of four zhang and hemp cloth by the 端 of five.
READING: a bolt about 1.8 chi wide (about 53 cm, after the Tang statute on taxes as reconstructed)
folded in half along its length and then back and forth into 33 cm folds; Silla's and Baekje's own
standards are not recorded. Hemp shown coarse and grey-beige, ramie finer, paler and with a sheen,
both undyed (the people's white: see the brain's Samhan white and colour).
INVENTION: the ties (a strip torn from the same cloth); the exact number of folds.

Z is up; the pack lies flat, its folds along X, its fold-ends at -X and +X. The front faces -Y
(glTF +Z). The origin is on the floor under its centre.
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
KIND = sys.argv[sys.argv.index('--kind') + 1] if '--kind' in sys.argv else 'hemp'
pk.setup()
rnd = random.Random(7 if KIND == 'hemp' else 11)

FOLD = 0.33                      # length of each fold
WIDE = 0.265                     # the bolt's width, doubled over
T = 0.0016 if KIND == 'hemp' else 0.001   # one doubled layer, with its loft
N = 34 if KIND == 'hemp' else 36  # folds: about 11 m of cloth


def layer_profile(i):
    """The z of layer i, a little sagging and uneven."""
    return T * (i + 0.5)


bm = bmesh.new()
nu, nv = 10, 6
rows = []
# one surface that runs back and forth: a flat sheet per layer joined at alternate ends by a round fold
for i in range(N):
    z = layer_profile(i)
    sx = -1 if i % 2 == 0 else 1
    # each layer creeps a little out of line, as hand folding does
    dx = rnd.uniform(-0.004, 0.004)
    dy = rnd.uniform(-0.003, 0.003)
    for k in range(nu + 1):
        u = k / nu
        x = (-FOLD / 2 + u * FOLD) * sx + dx
        row = []
        for j in range(nv + 1):
            v = j / nv
            y = -WIDE / 2 + v * WIDE + dy
            zz = z + math.sin(u * math.pi) * T * 0.25 * (1 + 0.4 * math.sin(v * 7 + i))
            row.append(Vector((x, y, zz)))
        rows.append(row)
    # the fold to the next layer: a half circle at the far end
    if i < N - 1:
        xe = (FOLD / 2) * sx + dx
        for k in range(1, 4):
            a = math.pi * k / 4
            rows.append([Vector((xe + sx * math.sin(a) * T * 0.6, -WIDE / 2 + j / nv * WIDE + dy, z + T / 2 - math.cos(a) * T / 2)) for j in range(nv + 1)])
verts = [[bm.verts.new(p) for p in r] for r in rows]
for a in range(len(verts) - 1):
    for j in range(nv):
        f = bm.faces.new((verts[a][j], verts[a + 1][j], verts[a + 1][j + 1], verts[a][j + 1]))
        f.smooth = True
# the long open sides are closed by the selvedge: a strip down each side, layer to layer
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
ret = bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=T * 0.85)
pk.merge('cloth', bm, smooth=True)
# fill the side faces between layers so the pack reads solid from the side: a block a hair inside
H = N * T
bkit.box('cloth', 0, 0, H / 2, FOLD - 0.002, WIDE - 0.004, H - T)

# two ties, a strip of the same cloth knotted on top
for s in (-1, 1):
    xc = s * FOLD * 0.27
    loop = pk.rect_loop(0.0, H / 2, WIDE + 0.006, H + 0.006, 0.006)
    pts = [Vector((xc + math.sin(q) * 0.0006, yy, zz)) for q, (yy, zz) in enumerate(loop + loop[:1])]
    rk.tube('tie', pts, 0.0028, seg=6, flat=0.35, side=(1, 0, 0))
    kp = Vector((xc, -0.03, H + 0.004))
    rk.ball('tie', tuple(kp), 0.006, seg=8, rings=5)
    for e in (-1, 1):
        rk.tube('tie', [kp, kp + Vector((e * 0.02, -0.02, -0.001)), kp + Vector((e * 0.03, -0.045, -0.003))], 0.004, seg=5, flat=0.3, side=(0, 0, 1))

M = {}
if KIND == 'hemp':
    pk.fibre(M, 'cloth', (0.2, 0.165, 0.105), (0.33, 0.28, 0.19), axis='X', scale=2.5, rough=0.97, weave=900)
    pk.fibre(M, 'tie', (0.12, 0.09, 0.055), (0.22, 0.17, 0.1), axis='X', scale=3, weave=900)
else:
    # no weave bump: at 1500 threads a metre it glints like brushed metal; ramie's sheen is dull
    pk.fibre(M, 'cloth', (0.37, 0.35, 0.26), (0.5, 0.47, 0.36), axis='X', scale=1.5, rough=0.9, weave=0)
    pk.fibre(M, 'tie', (0.2, 0.16, 0.1), (0.32, 0.26, 0.17), axis='X', scale=2, rough=0.75, weave=1500)

VIEWS = pk.views_round((0.0, 0.0, 0.02), 0.75, 0.42, lens=50)
objs = bkit.finish(OUT, M, {'cloth': 0.5, 'tie': 0.25}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   # pale ramie shows every baked shadow of the inner block as a metallic streak: short AO, no normal map
                   ao_distance=0.01 if KIND == 'hemp' else 0.003, ground=0.0, pbr=('cloth',) if KIND == 'hemp' else False, pbr_scale=0.5)
print('[bolt]', KIND, 'triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
