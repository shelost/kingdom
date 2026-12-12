"""
The treadmill pestle (디딜방아) and its stone mortar, as the Anak tomb 3 mural (357) paints the mill-house.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/treadmill-pestle.py -- \
        static/models/props/treadmill-pestle.glb [--preview <png>] [--quick]

RECORD: the east side chamber of Anak tomb 3 paints a mill-house: a woman treads the end of a single long
beam that pivots on an axle between two posts, the pestle at the far end drops into a mortar in the floor,
and a second woman winnows beside it. The Korean Studies wiki notes the same single-beam type at the
Goguryeo forts on Mount Acha, where stone mortars were dug. This is the one-legged pestle (외다리방아);
the forked two-legged pestle of later Korea is not shown.
READING: the beam's length (2.7 m) and the pivot's place; the handhold rail the treader grips; the
granite block of the mortar set half in the ground; the hulled grain in it.
INVENTION: none beyond the measures.

Z is up; the ground at z = 0. The beam runs along X: the mortar and pestle to +X, the treader's end to -X.
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, beam_between, square_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

PIV = Vector((0.0, 0.0, 0.58))      # the axle
HEAD = 1.75                          # from the axle to the pestle
TAIL = 0.95                          # from the axle to the treader's end
MX = HEAD                            # the mortar under the pestle
ML = 0.28                            # the mortar's lip above the ground

# at rest the pestle stands in the mortar, so the beam slopes down toward it
PL = 0.36                            # the pestle's length below the beam
head_y = ML - 0.13 + PL              # the beam's height over the mortar, the pestle's foot in the bowl
ang = math.atan2(PIV.z - head_y, HEAD)
d = Vector((math.cos(ang), 0, -math.sin(ang)))
head = PIV + d * HEAD
tail = PIV - d * TAIL
# the beam: a squared log, a little bigger toward the head
beam_between('beam', tail - d * 0.1, head + d * 0.18, 0.08, 0.095, 12)
# the tread: the treader's end flattened and worn
box('beam', tail.x - 0.02, 0, tail.z + 0.07, 0.3, 0.2, 0.03, ry=ang)
# the pestle: a round post through the beam, its foot shod in stone-hard wood, worn round
beam_between('pestle', head + Vector((0, 0, 0.18)), head + Vector((0, 0, -PL)), 0.06, 0.07, 14)
hk.revolve('pestle', [(0.07, -0.0), (0.075, -0.03), (0.06, -0.075), (0.0, -0.085)], head.x, 0, head.z - PL, seg=14)
# the axle through the beam and the two posts that carry it
beam_between('axle', PIV + Vector((0, -0.3, 0)), PIV + Vector((0, 0.3, 0)), 0.035, 0.035, 10)
for sy in (-1, 1):
    beam_between('post', (0, sy * 0.22, -0.1), (0, sy * 0.22, PIV.z + 0.16), 0.075, 0.065, 10)
# the handhold: two posts and a rail over the tread, at the treader's hip
for sy in (-1, 1):
    beam_between('post', (tail.x + 0.15, sy * 0.45, 0.0), (tail.x + 0.15, sy * 0.45, 1.15), 0.045, 0.04, 8)
beam_between('post', (tail.x + 0.15, -0.52, 1.1), (tail.x + 0.15, 0.52, 1.1), 0.035, 0.035, 8)

# the mortar: a granite block with a bowl ground into it, half sunk in the floor
box('mortar', MX, 0, (ML - 0.12) / 2, 0.56, 0.56, ML + 0.12)


def bowl(bm):
    hk.cutter_lathe(bm, [(0.0, ML - 0.2), (0.1, ML - 0.19), (0.15, ML - 0.12), (0.17, ML - 0.03), (0.172, ML + 0.1)], MX, 0, 0, seg=32)


hk.cut('mortar', bowl)
# grain in the bowl
hk.revolve('grain', [(0.0, ML - 0.1), (0.12, ML - 0.105), (0.155, ML - 0.12)], MX, 0, 0, seg=24)
# a beaten earth floor round it, trodden smooth
rows = [[(-1.6 + 4.0 * i / 10, -1.1 + 2.2 * j / 6, 0.0) for i in range(11)] for j in range(7)]
bkit.grid_surface('floor', rows)

M = {}
bkit.timber(M, 'beam', lo=(0.17, 0.11, 0.065), hi=(0.32, 0.23, 0.14), axis='X', wear=0.015)
bkit.timber(M, 'pestle', lo=(0.2, 0.13, 0.08), hi=(0.36, 0.26, 0.16), axis='Z', wear=0.015)
bkit.timber(M, 'post', lo=(0.15, 0.1, 0.065), hi=(0.27, 0.19, 0.12), axis='Z')
bkit.timber(M, 'axle', lo=(0.12, 0.08, 0.05), hi=(0.22, 0.15, 0.09), axis='Y')
hk.stone(M, 'mortar', (0.26, 0.25, 0.23))
hk.straw(M, 'grain', lo=(0.55, 0.45, 0.25), hi=(0.75, 0.66, 0.42))
nt, b = bkit.make(M, 'floor', 0.95)
c = bkit.coord(nt)
bkit.link(nt, bkit.ramp(nt, bkit.noise(nt, 4, 7, c), [(0.3, (0.2, 0.16, 0.11)), (0.7, (0.31, 0.26, 0.18))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.noise(nt, 14, 7, c, 0.7), 0.4, 0.01)

VIEWS = (((1.6, -3.6, 1.9), (0.4, 0, 0.4), 35), ((2.6, -1.2, 1.2), (1.6, 0, 0.3), 35), ((-2.4, -2.2, 1.5), (0.2, 0, 0.5), 35))
bkit.finish(OUT, M, {'beam': 0.5, 'pestle': 0.25, 'post': 0.25, 'axle': 0.125, 'mortar': 0.5, 'grain': 0.125, 'floor': 0.25},
            tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.3, ground=-0.005,
            bevels={'beam': 0.01, 'mortar': 0.02})
