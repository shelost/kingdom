"""
Storage jars (항아리) of the three kingdoms, side by side: a great Silla stoneware jar on its straw ring,
a Goguryeo four-lugged jar, and a Baekje short-necked jar.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/storage-jars.py -- \
        static/models/props/storage-jars.glb [--preview <png>] [--quick]

RECORD: grain, water, salt, wine and the fermented pastes (Records of the Three Kingdoms 30 says Goguryeo
is good at brewing and storing, 善藏釀) were kept in jars. The great round-bottomed jars (대호) of Silla and
Gaya are hard grey stoneware, their necks combed with wave bands (파상문) and their shoulders often flecked
with natural ash glaze; a round-bottomed jar stands on a ring. Goguryeo's jars are fine buff or grey
earthenware, flat-based, with four horizontal strap handles on the shoulder (네귀 달린 항아리).
Baekje's short-necked jars (단경호) are grey, round-bodied, beaten with a paddle so a lattice shows.
READING: each jar's measures and the number of wave bands; the paddle lattice as a faint texture.
INVENTION: the rope tied round the Silla jar's neck; the board lid on the Goguryeo jar.

Z is up; the ground at z = 0. Silla's jar at the origin, Goguryeo's to +X, Baekje's to -X.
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

# --- Silla's great jar: round bottom, a tall flaring neck combed with waves, on a ring of straw
SX = 0.0
RING = 0.05
silla = [(0.0, 0.0), (0.12, 0.012), (0.22, 0.08), (0.27, 0.2), (0.275, 0.3), (0.25, 0.4), (0.18, 0.48), (0.12, 0.515), (0.11, 0.54),
         (0.115, 0.6), (0.135, 0.65), (0.155, 0.675)]
hk.vessel('silla', [(r, h + RING) for r, h in silla], 0.011, SX, 0, 0, seg=56)
hk.ring_band('silla', 0.155, 0.012, RING + 0.672, 0.006, SX, 0, seg=56)
hk.ring_band('silla', 0.118, 0.008, RING + 0.58, 0.003, SX, 0, seg=56)
# the straw ring it stands on
hk.revolve('straw', [(0.11, 0.0), (0.16, 0.0), (0.17, 0.03), (0.155, 0.055), (0.11, 0.05), (0.1, 0.025), (0.11, 0.0)], SX, 0, 0, seg=40)
# a hemp cord tied round the neck, its ends hanging
hk.revolve('rope', [(0.117, RING + 0.555), (0.124, RING + 0.558), (0.124, RING + 0.566), (0.117, RING + 0.569)], SX, 0, 0, seg=40, closed=True)
hk.tube('rope', [(SX + 0.12, -0.0, RING + 0.56), (SX + 0.15, -0.01, RING + 0.52), (SX + 0.17, -0.015, RING + 0.47)], 0.0045, 6)

# --- Goguryeo's four-lugged jar: flat base, broad shoulder, four strap handles, a lid of boards
GX = 0.62
gog = [(0.1, 0.0), (0.12, 0.02), (0.17, 0.1), (0.205, 0.2), (0.215, 0.27), (0.2, 0.33), (0.15, 0.38), (0.12, 0.395), (0.118, 0.42), (0.128, 0.44)]
hk.vessel('goguryeo', gog, 0.009, GX, 0, 0, seg=48)
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    ca, sa = math.cos(a), math.sin(a)
    rr = 0.185
    t = (-sa, ca, 0)
    p0 = (GX + ca * rr + t[0] * 0.03, ca * 0 + sa * rr + t[1] * 0.03, 0.33)
    p1 = (GX + ca * rr - t[0] * 0.03, sa * rr - t[1] * 0.03, 0.33)
    path = [tuple(p0[i] + (p1[i] - p0[i]) * (j / 8) + (ca, sa, 0)[i] * 0.026 * math.sin(math.pi * j / 8) for i in range(3)) for j in range(9)]
    bkit.sweep('goguryeo', path, (0, 0, 1), [(-0.016, -0.0045), (0.016, -0.0045), (0.016, 0.0045), (-0.016, 0.0045), (-0.016, -0.0045)], caps=True)
cyl('lid', GX, 0, 0.44, 0.455, 0.14, 0.138, seg=36)
box('lid', GX, 0, 0.462, 0.03, 0.17, 0.014)

# --- Baekje's short-necked jar: round, a short upright neck, beaten lattice
BX = -0.58
bae = [(0.0, 0.0), (0.08, 0.01), (0.15, 0.05), (0.19, 0.12), (0.195, 0.19), (0.17, 0.26), (0.11, 0.31), (0.085, 0.325), (0.082, 0.35), (0.092, 0.37)]
hk.vessel('baekje', [(r, h + 0.04) for r, h in bae], 0.008, BX, 0, 0, seg=48)
hk.revolve('straw', [(0.07, 0.0), (0.11, 0.0), (0.118, 0.022), (0.105, 0.042), (0.07, 0.038), (0.063, 0.02), (0.07, 0.0)], BX, 0, 0, seg=32)

M = {}
nt, b = hk.clay(M, 'silla', 'grey', ash=0.9)
hk.incise(nt, b, hk.combed_waves(nt, SX, 0, RING + 0.595, RING + 0.665, rows=2, k=11, amp=0.006), depth=0.8)
hk.incise(nt, b, hk.ring_lines(nt, [RING + 0.44, RING + 0.445, RING + 0.37, RING + 0.375]), depth=0.6)
nt, b = hk.clay(M, 'goguryeo', 'buff', burnish=0.8)
hk.incise(nt, b, hk.ring_lines(nt, [0.36, 0.366]), dark=(0.2, 0.15, 0.09), depth=0.4)
nt, b = hk.clay(M, 'baekje', 'grey')
lat = bkit.voronoi(nt, 55, bkit.scaled(nt, bkit.coord(nt), 1, 1, 0.6), feature='DISTANCE_TO_EDGE')
lm = bkit.math_node(nt, 'LESS_THAN', lat, 0.025)
hk.incise(nt, b, bkit.math_node(nt, 'MULTIPLY', lm, bkit.math_node(nt, 'LESS_THAN', bkit.height_grime(nt, 0.0, 1.0), 0.29)), dark=(0.14, 0.14, 0.15), depth=0.25)
hk.straw(M, 'straw')
hk.straw(M, 'rope', lo=(0.25, 0.2, 0.12), hi=(0.45, 0.38, 0.24))
bkit.timber(M, 'lid', lo=(0.17, 0.11, 0.06), hi=(0.3, 0.21, 0.12), axis='Y', wear=0.01)

VIEWS = (((0.6, -2.2, 1.2), (0.0, 0, 0.32), 40), ((-0.6, -1.4, 0.5), (-0.3, 0, 0.3), 40), ((0.4, -0.6, 1.3), (0.2, 0, 0.45), 40))
bkit.finish(OUT, M, {'silla': 0.75, 'goguryeo': 0.5, 'baekje': 0.5, 'straw': 0.2, 'rope': 0.08, 'lid': 0.15}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.12, ground=0.0)
