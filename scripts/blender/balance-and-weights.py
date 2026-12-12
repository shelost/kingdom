"""
Weighing: a Han-type pan balance hung from a wooden stand, with the four bronze ring weights of
Daho-ri and a Baekje stone weight, for weighing silver, gold leaf and fine goods in the market.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/balance-and-weights.py -- \
        static/models/props/balance-and-weights.glb [--preview <png>] [--quick] [--size 1024]

RECORD: Changwon Daho-ri tomb 1 (Byeonhan, 1st century BC) held four bronze rings read as Han balance
weights (環權), of 5.25, 10.25, 11.55 and 22.73 g (Lee Kun-moo's reading), with brushes, a scraping
knife and wuzhu coins: the kit of a man who wrote and weighed. Baekje stone weights from Gwanbuk-ri,
Buyeo, run from 51 to 680 g (Buyeo National Museum, 2003). Ring weights of this kind go with the Han
pan balance (天平), a beam hung at its middle with a pan at each end.
READING: the balance itself (no beam or pan of the period is dug in Korea; this follows Han balances):
a lacquered wooden beam of 27 cm, bronze pans 9 cm across on three cords; the rings' sizes, worked out
from their weights in bronze; the stone weight's bun shape and size (about 300 g).
INVENTION: the stand.

Z is up; the stand's foot is centred on the origin, the beam runs along X, the weights lie in front.
The front faces -Y (glTF +Z).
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
from bkit import make, coord, noise, ramp, link, mix_rgb, rough_map, bump  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(735)

# the stand: a foot, a post and an arm with a hook
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((0, 0.03, 0.012)) @ Matrix.Diagonal((0.16, 0.12, 0.024, 1)))
bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.004, segments=2, affect='EDGES')
pk.merge('wood', bm)
bkit.cyl('wood', 0, 0.03, 0.02, 0.36, 0.012, 0.01, seg=12)
bkit.square_between('wood', (0, 0.03, 0.35), (0, -0.0, 0.35), 0.014, 0.018)
bkit.cyl('wood', 0, 0.03, 0.355, 0.37, 0.014, 0.006, seg=12)
# the hanging cord and the beam's handle loop
TOP = Vector((0, -0.002, 0.343))
BEAM_Z = 0.3
rk.tube('cord', [TOP, Vector((0, -0.002, BEAM_Z + 0.006))], 0.0011, seg=5)
rk.torus('bronze', (0, 0, 0), 0.004, 0.0011, Matrix.Translation((0, -0.002, BEAM_Z + 0.008)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 12, 6)
# the beam: lacquered wood, thicker at the middle, bronze caps at the ends
HALF = 0.135
prof = [(-HALF, 0.0035), (-0.06, 0.0042), (0, 0.0055), (0.06, 0.0042), (HALF, 0.0035)]
pts = [Vector((x, -0.002, BEAM_Z)) for (x, _) in prof]
rk.tube('lacquer', pts, lambda t: 0.0035 + 0.002 * (1 - abs(t * 2 - 1)), seg=10)
for s in (-1, 1):
    bkit.cyl('bronze', s * HALF, -0.002, BEAM_Z - 0.0045, BEAM_Z + 0.0045, 0.0045, 0.0045, seg=10)
    # three cords from the beam's end to the pan's rim
    pc = Vector((s * HALF, -0.002, 0.13))
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.3
        rim = pc + Vector((math.cos(a) * 0.043, math.sin(a) * 0.043, 0.012))
        rk.tube('cord', [Vector((s * HALF, -0.002, BEAM_Z - 0.004)), rim], 0.0006, seg=4)
    # the pan: a shallow bronze dish
    rk.revolve('bronze', [(0.0, 0.0), (0.03, 0.002), (0.044, 0.011), (0.046, 0.013), (0.0435, 0.0125), (0.029, 0.0035), (0.0, 0.0018)],
               seg=36, at=(s * HALF, -0.002, 0.13))
# a little cut silver in the left pan
for k in range(3):
    bkit.box('silver', -HALF + rnd.uniform(-0.012, 0.012), -0.002 + rnd.uniform(-0.012, 0.012), 0.1335 + 0.0012 * k,
             rnd.uniform(0.008, 0.014), rnd.uniform(0.005, 0.009), 0.0025, rz=rnd.uniform(0, 3))

# the four ring weights of Daho-ri, in front, largest first; sizes from mass in bronze (8.8 g/cm3)
x = -0.06
for g in (22.73, 11.55, 10.25, 5.25):
    R = 0.0075 * (g / 5.25) ** 0.28
    r = math.sqrt(g / (2 * math.pi ** 2 * (R * 100) * 8.8)) / 100
    rk.torus('bronze', (x, -0.09, r), R, r, None, 24, 8)
    x += R * 2 + 0.012
# the Baekje stone weight: a smooth bun of dark stone, about 300 g
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x * 0.036, v.co.y * 0.034, max(v.co.z, -0.7) * 0.022 + 0.0154))
    v.co.x += 0.1
    v.co.y -= 0.075
pk.merge('stone', bm, smooth=True)

M = {}
bkit.timber(M, 'wood', lo=(0.17, 0.1, 0.055), hi=(0.3, 0.19, 0.1), axis='Z', grain_scale=6, wear=0.002)
bkit.timber(M, 'lacquer', lo=(0.04, 0.025, 0.02), hi=(0.12, 0.05, 0.03), axis='X', rough=(0.3, 0.45), lacquer=True, grain_scale=8, wear=0.0006)
pk.bronze_found(M, 'bronze', rough=0.55, green=0.18, scale=200)
pk.fibre(M, 'cord', (0.3, 0.22, 0.12), (0.48, 0.38, 0.22), axis='Z', scale=8)
rk.metal(M, 'silver', (0.8, 0.79, 0.76), 0.4, scale=200)
nt, b = make(M, 'stone', 0.6)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 40, 6, c), [(0.3, (0.04, 0.04, 0.038)), (0.7, (0.085, 0.082, 0.075))]), b.inputs['Base Color'])
bump(nt, b, noise(nt, 200, 4, c), 0.2, 0.0004)

VIEWS = (((0.6, -1.0, 0.5), (0.0, -0.04, 0.15), 50), ((0.0, -0.95, 0.22), (0.0, 0.0, 0.18), 50), ((0.08, -0.34, 0.2), (0.0, -0.08, 0.01), 55))
objs = bkit.finish(OUT, M, {'wood': 0.25, 'lacquer': 0.125, 'bronze': 0.5, 'cord': 0.0625, 'silver': 0.0625, 'stone': 0.125}, tex=TEX, preview=PREVIEW,
                   quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0, pbr=('bronze',), pbr_scale=0.5)
print('[balance] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
