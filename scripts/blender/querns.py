"""
Querns: the saddle quern with its rubbing stone (갈판과 갈돌), and a rotary quern (맷돌).

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/querns.py -- \
        static/models/props/querns.glb [--preview <png>] [--quick]

RECORD: saddle querns, a long slab worn hollow and a stone rubbed to and fro on it, are dug from the
peninsula's village sites from the Neolithic on, and stay in use into the first centuries AD.
Rotary querns, an upper stone turned on a lower one with grain fed through a hole, were in use in Han
China and its commanderies.
READING: that the households of the Three Kingdoms ground with rotary querns as well; this is assumed,
and the date of the rotary quern's spread on the peninsula is still TO VERIFY. The upper stone's wooden
handle, the feed hole and the spindle follow later Korean maetdol.
INVENTION: the flour and the grain on the stones.

Z is up; the ground at z = 0. The saddle quern to -X, the rotary quern to +X.
"""
import math
import os
import sys
from mathutils import Vector, Matrix
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

# --- the saddle quern: a slab worn into a long hollow, and the loaf-shaped rubbing stone across it
SX = -0.42
box('slab', SX, 0, 0.045, 0.58, 0.27, 0.09)


def dish(bm):
    m = Matrix.Translation((SX, 0, 0.115)) @ Matrix.Diagonal((0.27, 0.105, 0.055, 1))
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0, matrix=m)


hk.cut('slab', dish)
# the rubbing stone, a long loaf lying across the hollow
r = bmesh.ops.create_uvsphere(bkit.part('rubber').bm, u_segments=20, v_segments=12, radius=1.0,
                              matrix=Matrix.Translation((SX + 0.03, 0, 0.1)) @ Matrix.Diagonal((0.055, 0.17, 0.04, 1)))
for v in r['verts']:
    for f in v.link_faces:
        f.smooth = True

# --- the rotary quern: lower stone, upper stone, feed hole, handle, on a straw mat
RX = 0.36
R = 0.2
hk.revolve('quern', [(0.0, 0.03), (R, 0.03), (R + 0.004, 0.06), (R, 0.12), (0.06, 0.125), (0.0, 0.13)], RX, 0, 0, seg=40)
hk.revolve('quern', [(R - 0.003, 0.135), (R, 0.15), (R - 0.005, 0.24), (R - 0.03, 0.25), (0.06, 0.245), (0.042, 0.23), (0.042, 0.135)], RX, 0, 0, seg=40, closed=True)
# the handle: a wooden peg set upright near the rim
beam_between('handle', (RX + R - 0.045, 0, 0.2), (RX + R - 0.04, 0, 0.42), 0.022, 0.02, 10)
# the spout lip and the flour round the foot
hk.revolve('flour', [(R + 0.045, 0.031), (R + 0.02, 0.037), (R - 0.01, 0.035)], RX, 0, 0, seg=40)
hk.revolve('mat', [(0.0, 0.0), (0.33, 0.0), (0.34, 0.012), (0.33, 0.03), (0.0, 0.03)], RX, 0, 0, seg=40)
# grain in the feed hole
hk.revolve('grain', [(0.0, 0.235), (0.038, 0.225)], RX, 0, 0, seg=16)
hk.revolve('grain', [(0.0, 0.055), (0.05, 0.052), (0.07, 0.04)], SX - 0.12, 0, 0.0, seg=16)

M = {}
hk.stone(M, 'slab', (0.27, 0.25, 0.23))
hk.stone(M, 'rubber', (0.3, 0.28, 0.25))
hk.stone(M, 'quern', (0.3, 0.29, 0.27))
bkit.timber(M, 'handle', lo=(0.2, 0.13, 0.08), hi=(0.38, 0.28, 0.17), axis='Z', wear=0.006)
nt, b = bkit.make(M, 'flour', 0.95)
bkit.link(nt, bkit.ramp(nt, bkit.noise(nt, 40, 5, bkit.coord(nt)), [(0.4, (0.42, 0.4, 0.34)), (0.6, (0.62, 0.6, 0.52))]), b.inputs['Base Color'])
hk.straw(M, 'mat')
hk.straw(M, 'grain', lo=(0.55, 0.45, 0.25), hi=(0.75, 0.66, 0.42))

VIEWS = (((0.3, -1.4, 0.9), (0.0, 0, 0.08), 40), ((-0.9, -0.7, 0.55), (-0.4, 0, 0.05), 40), ((0.7, -0.6, 0.7), (0.36, 0, 0.15), 40))
bkit.finish(OUT, M, {'slab': 0.5, 'rubber': 0.25, 'quern': 0.5, 'handle': 0.125, 'flour': 0.06, 'mat': 0.25, 'grain': 0.06},
            tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.08, ground=0.0, bevels={'slab': 0.03})
