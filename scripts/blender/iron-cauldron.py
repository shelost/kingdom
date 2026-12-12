"""
The iron cauldron (솥, 鐵釜) of the Three Kingdoms, with its wooden lid.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/iron-cauldron.py -- \
        static/models/props/iron-cauldron.glb [--preview <png>] [--quick]

RECORD: cast-iron cauldrons with a broad flange (전) round the shoulder are dug from Goguryeo forts on
the Han river (the Guui-dong and Achasan forts, where one still sat in its stove) and from Silla and
Gaya tombs; the flange is what hangs the pot in the stove's hole, the round belly in the fire.
The iron is cast, not forged: the mould's seam runs round under the flange.
READING: the measures (33 cm across the belly, 43 across the flange); the lid of boards, which
does not survive and is read from later use.
INVENTION: none intended beyond the lid's joinery.

Z is up; the bottom of the belly at the origin.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

fz, mz, fr = hk.cauldron_parts('iron', 0, 0, 0, 1.0)
# the mould seam: a thin ridge under the flange
hk.ring_band('iron', 0.158, 0.003, fz - 0.03, 0.0015, seg=64)
# a lid of two boards with a batten, laid on the mouth
cyl('lid', 0, 0, mz, mz + 0.016, 0.132, 0.13, seg=40)
box('lid', 0, 0, mz + 0.022, 0.03, 0.17, 0.012)

M = {}
bkit.iron(M, 'iron', rust=0.25)
bkit.timber(M, 'lid', lo=(0.16, 0.1, 0.06), hi=(0.3, 0.2, 0.12), axis='Y', wear=0.01)

VIEWS = (((0.6, -0.75, 0.5), (0, 0, 0.13), 50), ((0.2, -0.5, 0.05), (0, 0, 0.1), 45), ((0.0, -0.2, 0.8), (0, 0, 0.1), 45))
bkit.finish(OUT, M, {'iron': 0.5, 'lid': 0.25}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.08, ground=0.0)
