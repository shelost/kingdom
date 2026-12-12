"""
A Goguryeo clay stove with its chimney (부뚜막), an iron cauldron in its pot hole and a siru steaming on top:
the kitchen of the Anak tomb 3 mural (357), made whole.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-stove.py -- \
        static/models/props/goguryeo-stove.glb [--preview <png>] [--quick]

RECORD: Goguryeo tombs give stoves in miniature: the iron stove from Unsan Yongho-dong tomb 1 (National
Museum of Korea) and clay stoves from the Ji'an tombs. They share one plan: a long box with the fire mouth
at one end, a raised plate standing over that mouth, one round hole on top for the cauldron, and the flue
running out of the far end into a chimney. Full-size stoves of the same plan, built of stone slabs and clay,
were dug with their iron cauldrons in the Goguryeo forts on the Han (Guui-dong, Achasan). The Anak tomb 3
kitchen paints a cook at such a stove with a steamer on it, a second woman feeding the fire.
READING: the measures (a portable stove 78 cm long); the plate's height; the chimney's round section and
height; the Goguryeo buff ware of the siru, with its strap handles and many holes.
INVENTION: the firewood and the ash.

Z is up; the stove's foot is at z = 0, its long axis on X, the fire mouth to -X, the chimney to +X.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

L, W, H = 0.78, 0.38, 0.3
T = 0.03            # wall
HX = -0.13          # the pot hole's centre
HR = 0.148          # its radius
S = 0.86            # the cauldron and siru at this scale

# the body: a box, hollowed, with rounded top edges from the bevel
box('stove', 0, 0, H / 2, L, W, H)
# a low lip round the pot hole, where the flange sits
hk.revolve('stove', [(HR, H), (HR + 0.008, H + 0.012), (HR + 0.03, H + 0.014), (HR + 0.05, H)], HX, 0, 0, seg=48)


def cutters(bm):
    hk.cutter_box(bm, 0.0, 0, H / 2 - 0.005, L - 2 * T, W - 2 * T, H - T - 0.005)
    hk.cutter_cyl(bm, HX, 0, H - 0.05, H + 0.05, HR, 48)
    # the fire mouth: an arch in the -X end
    hk.cutter_box(bm, -L / 2, 0, 0.075, 0.1, 0.16, 0.15)
    hk.cutter_cyl(bm, -L / 2, 0, 0.11, 0.19, 0.08, 24, ry=math.pi / 2)


hk.cut('stove', cutters)
# the floor of the box is the ground: a slab under the hollow
box('stove', 0, 0, 0.004, L - 0.01, W - 0.01, 0.008)

# the plate standing over the fire mouth (불막이)
box('stove', -L / 2 + 0.012, 0, H + 0.085, 0.026, W + 0.02, 0.17)
box('stove', -L / 2 + 0.012, 0, H + 0.173, 0.034, W + 0.03, 0.012)

# the chimney: straight up from the far end, out of the flue
CX = L / 2 - 0.075
hk.revolve('stove', [(0.07, H - 0.005), (0.062, H + 0.03), (0.055, H + 0.08), (0.052, H + 0.42), (0.06, H + 0.5), (0.062, H + 0.52), (0.042, H + 0.52), (0.042, H + 0.45)], CX, 0, 0, seg=24)

# the cauldron hangs by its flange in the hole, and the siru stands on its mouth
z0 = H + 0.012 - 0.158 * S
fz, mz, fr = hk.cauldron_parts('iron', HX, 0, z0, S)
top = hk.siru_parts('siru', HX, 0, mz - 0.004, S, kind='goguryeo')
# a cloth band of clay paste seals siru to cauldron (시룻번), so the steam goes up through the grain
hk.ring_band('siru', 0.105 * S, 0.012, mz + 0.002, 0.006, HX, 0, seg=40)

# firewood in the mouth and ash on the floor before it
for (a, b, r) in (((-0.62, 0.04, 0.03), (-0.3, 0.01, 0.05), 0.022), ((-0.6, -0.05, 0.028), (-0.32, -0.02, 0.06), 0.02), ((-0.66, 0.0, 0.07), (-0.35, 0.0, 0.08), 0.018)):
    beam_between('wood', a, b, r, r * 0.85, 8)
hk.revolve('ash', [(0.0, 0.006), (0.08, 0.005), (0.13, 0.0)], -0.5, 0, 0.0, seg=20)

M = {}
hk.clay(M, 'stove', 'buff', soot=(0.0, 0.45), soot_strength=0.7, burnish=0.3)
bkit.iron(M, 'iron', rust=0.45)
hk.clay(M, 'siru', 'buff', burnish=0.6)
hk.clay(M, 'siruFloor', 'buff', burnish=0.6, soot=(0.0, 0.3))
bkit.timber(M, 'wood', lo=(0.12, 0.08, 0.05), hi=(0.28, 0.2, 0.12), axis='X', wear=0.0)
bkit.flat(M, 'ash', (0.25, 0.24, 0.22), 1.0)

VIEWS = (((-1.25, -1.35, 1.05), (0.0, 0, 0.32), 40), ((1.2, -1.0, 0.8), (0, 0, 0.35), 40), ((-0.5, -0.05, 1.6), (-0.1, 0, 0.3), 35))
bkit.finish(OUT, M, {'stove': 1.0, 'iron': 0.25, 'siru': 0.5, 'siruFloor': 0.125, 'wood': 0.125, 'ash': 0.06}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.12, ground=0.0, bevels={'stove': 0.006})
