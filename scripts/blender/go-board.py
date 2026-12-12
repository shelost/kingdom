"""
The go board of the Shōsōin (木画紫檀棊局), the board tradition says Baekje's King Uija sent to Yamato, with its
red and blue ivory stones and two lidded boxes.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/go-board.py -- \
        static/models/props/go-board.glb [--preview <png>] [--quick]

RECORD: the Shōsōin at Nara keeps a go board of red sandalwood (zitan) with inlay, about 49 cm square and
13 cm high: nineteen lines each way inlaid in ivory, seventeen flower-shaped star points, sides of inlaid
panels, a pedestal cut with arched openings, and a drawer on each of two sides that opens with the other.
With it are stones of dyed ivory, red (紅牙撥鏤棊子) and dark blue (紺牙撥鏤棊子), engraved with birds.
The Shōsōin inventory of 756 lists a red-lacquered cabinet as the gift of 義慈, king of Baekje, to the
Inner Minister (Fujiwara no Kamatari); the board is traditionally held to have come with it. Samguk Sagi
says Baekje's King Gaero loved go (the monk Dorim's game, 475).
READING: that the board itself is Baekje's (some hold it Tang); the arrangement of the seventeen star
points (four more than the nine of today, here set symmetrically); the side panels as plain ivory-framed
fields; the stones' birds left out; the boxes as black lacquer with silver inlay bands.
INVENTION: the game in play.

Z is up; the floor at z = 0, the board's centre over the origin, its drawers to -Y and +Y.
"""
import math
import os
import sys
import numpy as np
import bpy
from mathutils import Vector, Matrix
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, link, math_node, ramp, noise, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

W = 0.488
H = 0.127
TOPT = 0.045           # the top block's thickness
PED = H - TOPT         # the pedestal under it
MARGIN = 0.022
CELL = (W - 2 * MARGIN) / 18

# the top block
box('top', 0, 0, H - TOPT / 2, W, W, TOPT)
# the pedestal, a little inset, with an arched opening cut in each side
box('wood', 0, 0, PED / 2, W - 0.02, W - 0.02, PED)


def arches(bm):
    # hollow the pedestal, then cut a wide low opening (格狭間) in each of its four sides
    hk.cutter_box(bm, 0, 0, (PED - 0.012) / 2 - 0.01, W - 0.06, W - 0.06, PED - 0.012 + 0.02)
    for rz in (0.0, math.pi / 2):
        hk.cutter_box(bm, 0, 0, 0.0, W - 0.13, 0.7, 0.07, rz=rz)
        for sx in (-1, 1):
            c = Matrix.Rotation(rz, 4, 'Z') @ Vector((sx * (W / 2 - 0.065), 0, 0.035))
            hk.cutter_cyl(bm, c.x, c.y, 0.035 - 0.35, 0.035 + 0.35, 0.025, 16, rx=math.pi / 2 if rz == 0 else 0, ry=math.pi / 2 if rz else 0)


hk.cut('wood', arches)
# a skirt band at the foot
for sy in (-1, 1):
    box('wood', 0, sy * (W / 2 - 0.016), 0.006, W - 0.02, 0.012, 0.012)
    box('wood', sy * (W / 2 - 0.016), 0, 0.006, 0.012, W - 0.02, 0.012)
# ivory strips framing the side panels of the top block and the pedestal
for sy in (-1, 1):
    for zz in (H - 0.004, H - TOPT + 0.004):
        box('ivory', 0, sy * (W / 2 + 0.0008), zz, W - 0.004, 0.0024, 0.003)
        box('ivory', sy * (W / 2 + 0.0008), 0, zz, 0.0024, W - 0.004, 0.003)
    for k in range(-2, 3):
        box('ivory', k * (W - 0.01) / 4, sy * (W / 2 + 0.0008), H - TOPT / 2, 0.003, 0.0024, TOPT - 0.008)
        box('ivory', sy * (W / 2 + 0.0008), k * (W - 0.01) / 4, H - TOPT / 2, 0.0024, 0.003, TOPT - 0.008)
# the drawer fronts under the top on two sides, one pulled out a little with its stones
for sy, out in ((-1, 0.06), (1, 0.0)):
    y = sy * (W / 2 - 0.01 + out)
    box('wood', 0, y, PED - 0.028, 0.2, 0.02, 0.04)
# a silver ring pull on the open drawer's front
ringv = hk.revolve('silver', [(0.007, -0.0015), (0.0095, 0.0), (0.007, 0.0015), (0.0045, 0.0)], 0, 0, 0, seg=16, closed=True)
rot = Matrix.Translation((0, -(W / 2 + 0.05) - 0.006, PED - 0.04)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
for r_ in ringv[:-1]:
    for v in r_:
        v.co = rot @ v.co
# the open drawer's box and the blue stones in it
box('wood', 0, -(W / 2 - 0.1 + 0.06) + 0.0, PED - 0.044, 0.19, 0.16, 0.008)
for sx in (-1, 1):
    box('wood', sx * 0.092, -(W / 2 - 0.1 + 0.06), PED - 0.03, 0.008, 0.16, 0.03)

STONE_R, STONE_H = 0.0085, 0.006


def stone(name, x, y, z):
    bmesh.ops.create_uvsphere(bkit.part(name).bm, u_segments=14, v_segments=7, radius=1.0,
                              matrix=Matrix.Translation((x, y, z + STONE_H / 2)) @ Matrix.Diagonal((STONE_R, STONE_R, STONE_H / 2, 1)))


rng = np.random.default_rng(5)
for k in range(9):
    stone('blue', rng.uniform(-0.07, 0.07), -(W / 2 - 0.1 + 0.06) + rng.uniform(-0.05, 0.05), PED - 0.04 + rng.uniform(0, 0.004))
# the game in play
moves = [(3, 15, 'red'), (15, 3, 'blue'), (15, 15, 'red'), (3, 3, 'blue'), (2, 13, 'red'), (16, 5, 'blue'), (13, 16, 'red'), (5, 2, 'blue'),
         (9, 9, 'red'), (10, 10, 'blue'), (9, 3, 'red'), (14, 14, 'blue'), (4, 16, 'red'), (16, 14, 'blue')]
for (i, j, col) in moves:
    stone(col, -W / 2 + MARGIN + i * CELL, -W / 2 + MARGIN + j * CELL, H)

# the two lidded boxes for the stones beside the board
for sx, col in ((-1, 'red'), (1, 'blue')):
    bx = sx * (W / 2 + 0.11)
    hk.vessel('box', [(0.05, 0.0), (0.06, 0.004), (0.065, 0.02), (0.064, 0.05)], 0.004, bx, 0.05, 0.0, seg=36)
    hk.vessel('box', [(0.066, 0.048), (0.067, 0.06), (0.06, 0.072), (0.03, 0.08)], 0.003, bx + sx * 0.0, 0.05, 0.0, seg=36, closed=True)
    hk.ring_band('silver', 0.065, 0.004, 0.035, 0.0009, bx, 0.05, seg=36)
    hk.ring_band('silver', 0.0665, 0.004, 0.06, 0.0009, bx, 0.05, seg=36)
# the second box's lid lies open on the floor, stones beside
hk.vessel('box', [(0.066, 0.0), (0.067, 0.012), (0.06, 0.024), (0.03, 0.032)], 0.003, W / 2 + 0.13, -0.12, 0.0, seg=36, closed=True)

M = {}
# the top: a picture of red sandalwood with the ivory lines and star points, by object x, y
IMG = 1024


def top_image():
    n = IMG
    u = (np.arange(n) + 0.5) / n * W - W / 2
    X, Y = np.meshgrid(u, u)
    rng2 = np.random.default_rng(3)
    grain = 0.5 + 0.5 * np.sin((X * 220 + np.sin(Y * 40) * 0.8 + rng2.normal(0, 0.02, X.shape)))
    wood = np.stack([0.14 + 0.05 * grain, 0.045 + 0.02 * grain, 0.025 + 0.01 * grain], -1)
    gx = (X + W / 2 - MARGIN) / CELL
    gy = (Y + W / 2 - MARGIN) / CELL
    lw = 0.0011 / CELL
    inside = (gx > -lw) & (gx < 18 + lw) & (gy > -lw) & (gy < 18 + lw)
    line = ((np.abs(gx - np.round(gx)) < lw) | (np.abs(gy - np.round(gy)) < lw)) & inside
    stars = [(3, 3), (3, 9), (3, 15), (9, 3), (9, 9), (9, 15), (15, 3), (15, 9), (15, 15), (6, 6), (6, 12), (12, 6), (12, 12), (6, 9), (9, 6), (12, 9), (9, 12)]
    flower = np.zeros_like(X, dtype=bool)
    for (i, j) in stars:
        dx, dy = gx - i, gy - j
        r = np.hypot(dx, dy) * CELL
        a = np.arctan2(dy, dx)
        flower |= r < (0.0042 + 0.0016 * np.cos(4 * a))
    ivory = np.array([0.78, 0.72, 0.58])
    img = np.where((line | flower)[..., None], ivory, wood)
    # an ivory border round the playing field
    edge = (np.abs(np.abs(X) - (W / 2 - 0.006)) < 0.0012) & (np.abs(Y) < W / 2 - 0.005) | (np.abs(np.abs(Y) - (W / 2 - 0.006)) < 0.0012) & (np.abs(X) < W / 2 - 0.005)
    img = np.where(edge[..., None], ivory, img)
    rgba = np.concatenate([img, np.ones((n, n, 1))], -1).astype(np.float32)
    im = bpy.data.images.new('goboard_top', n, n, alpha=False)
    im.pixels.foreach_set(rgba.ravel())
    return im


nt, b = bkit.make(M, 'top', 0.35)
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = top_image()
tex.extension = 'EXTEND'
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Location'].default_value = (0.5, 0.5, 0)
mp.inputs['Scale'].default_value = (1 / W, 1 / W, 1)
link(nt, coord(nt), mp.inputs['Vector'])
link(nt, mp.outputs['Vector'], tex.inputs['Vector'])
link(nt, tex.outputs['Color'], b.inputs['Base Color'])
bkit.timber(M, 'wood', lo=(0.12, 0.04, 0.022), hi=(0.22, 0.075, 0.04), axis='X', rough=(0.3, 0.45), wear=0.0, lacquer=True)
nt, b = bkit.make(M, 'ivory', 0.4)
b.inputs['Base Color'].default_value = (0.78, 0.72, 0.58, 1)
for nm, colr in (('red', (0.5, 0.06, 0.04)), ('blue', (0.04, 0.06, 0.22))):
    nt, b = bkit.make(M, nm, 0.3)
    link(nt, ramp(nt, noise(nt, 200, 3, coord(nt)), [(0.4, tuple(x * 0.8 for x in colr)), (0.6, colr)]), b.inputs['Base Color'])
hk.lacquer(M, 'box', (0.02, 0.016, 0.014))
nt, b = bkit.make(M, 'silver', 0.3, 1.0)
b.inputs['Base Color'].default_value = (0.75, 0.74, 0.72, 1)

VIEWS = (((0.35, -0.9, 0.75), (0.0, 0, 0.08), 40), ((0.0, -0.15, 0.85), (0.0, 0, 0.1), 40), ((-0.55, -0.55, 0.2), (0, -0.1, 0.07), 40))
bkit.finish(OUT, M, {'top': 1.0, 'wood': 0.5, 'ivory': 0.06, 'red': 0.06, 'blue': 0.06, 'box': 0.25, 'silver': 0.06}, tex=1024, preview=PREVIEW,
            quick=QUICK, views=VIEWS, ao_distance=0.04, ground=0.0, bevels={'top': 0.003, 'wood': 0.002})
