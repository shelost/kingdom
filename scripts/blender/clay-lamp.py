"""
A clay oil lamp (등잔): a shallow stoneware dish with its wick, set on a footed stand, as dug at Wolji.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/clay-lamp.py -- \
        static/models/props/clay-lamp.glb [--preview <png>] [--quick]

RECORD: the lamps of the Three Kingdoms are small open dishes of fired clay holding oil, the wick laid in
the oil with its end over the rim; their rims are blackened by the flame. Many were dug from Wolji, the
palace pond of Silla at Gyeongju, together with the gilt-bronze wick scissors that trimmed them.
READING: the dish's measures (11 cm across) and the pinched spout for the wick; the footed stand under it,
after Silla's pedestal dishes with their cut-out windows.
INVENTION: the oil's level; the wick of twisted hemp.

Z is up; the stand's foot at z = 0.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

# the stand: a flaring foot pierced with four windows, a stem, a small table for the dish
stand = [(0.075, 0.0), (0.077, 0.006), (0.06, 0.03), (0.035, 0.07), (0.026, 0.12), (0.026, 0.19), (0.06, 0.205), (0.072, 0.212)]
hk.vessel('stand', stand, 0.006, 0, 0, 0, seg=64)


def windows(bm):
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        hk.cutter_box(bm, 0.055 * math.cos(a), 0.055 * math.sin(a), 0.03, 0.05, 0.018, 0.03, rz=a + math.pi / 2)


hk.cut('stand', windows)
hk.ring_band('stand', 0.0255, 0.007, 0.13, 0.0035, seg=48)
hk.ring_band('stand', 0.0255, 0.007, 0.17, 0.0035, seg=48)
# the lamp dish, with a pinched lip on one side for the wick
Z = 0.212
dish = [(0.03, 0.0), (0.045, 0.004), (0.054, 0.016), (0.056, 0.028)]
hk.vessel('dish', dish, 0.004, 0, 0, Z, seg=40)
p = bkit.part('dish')
for v in p.bm.verts:
    r = math.hypot(v.co.x, v.co.y)
    if r > 0.03 and v.co.z > Z + 0.012:
        a = math.atan2(v.co.y, v.co.x)
        pinch = max(0.0, math.cos(a)) ** 10
        v.co.x += pinch * 0.014 * (v.co.z - Z - 0.012) / 0.016
        v.co.y *= 1 - 0.25 * pinch
# the oil, and the wick lying in it with its end over the spout
hk.revolve('oil', [(0.0, Z + 0.016), (0.05, Z + 0.016)], 0, 0, 0, seg=32)
hk.tube('wick', [(-0.03, 0.0, Z + 0.017), (0.02, 0.002, Z + 0.018), (0.052, 0.0, Z + 0.026), (0.066, 0.0, Z + 0.03), (0.072, 0.0, Z + 0.036)], 0.002, 6)
# the charred tip
hk.tube('char', [(0.069, 0.0, Z + 0.033), (0.072, 0.0, Z + 0.036), (0.074, 0.0, Z + 0.041)], 0.0024, 6)

M = {}
hk.clay(M, 'stand', 'grey', ash=0.3)
hk.clay(M, 'dish', 'grey', soot=(Z + 0.045, Z + 0.0), soot_strength=0.6)
nt, b = bkit.make(M, 'oil', 0.08)
b.inputs['Base Color'].default_value = (0.2, 0.13, 0.03, 1)
hk.straw(M, 'wick', lo=(0.45, 0.38, 0.26), hi=(0.6, 0.52, 0.38))
bkit.flat(M, 'char', (0.02, 0.018, 0.016), 0.9)

VIEWS = (((0.3, -0.45, 0.42), (0, 0, 0.14), 45), ((0.1, -0.12, 0.42), (0.02, 0, 0.22), 45), ((-0.35, -0.3, 0.12), (0, 0, 0.12), 45))
bkit.finish(OUT, M, {'stand': 0.5, 'dish': 0.25, 'oil': 0.06, 'wick': 0.06, 'char': 0.03}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.04, ground=0.0)
