"""
King Muryeong's land-purchase tablet (무령왕릉 매지권, 買地券) with the bundle of Liang iron wuzhu that
lay on it: the price of the grave's ground, paid to the gods of the earth in 525.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/muryeong-land-tablet.py -- \
        static/models/props/muryeong-land-tablet.glb [--preview <png>] [--quick] [--size 1024]

RECORD (Gongju National Museum; tomb of King Muryeong, Songsan-ri, dug 1971): two stone tablets lay
side by side in the passage, each 41.5 x 35.2 cm and about 5 cm thick, of a dark grey-green stone
(hornblendite in the archaeometry study). The king's records his name, Sama (斯麻), and his death in
523; the queen's records her burial, and its back carries the deed. On them lay one bundle of about
ninety iron wuzhu, cast by Liang in 523, each about 2.4 cm across. The deed opens 錢一萬文 右一件: ten
thousand coins, one item. Dated 乙巳 (525), it says the king of Baekje, Sama, with this money buys the
ground to the southwest (申地) from the earth king, the earth lords, the earth's father and mother
and the officials above and below, to make his grave.
READING: the deed's columns as laid out here, after the published transcription (the readings
王/主 and 上/土 are disputed, and the closing phrase is given as usually read); the text set in a modern
face, not traced from the stone; the ruled frame; that the bundle was strung, and lies on the deed's
face; the coins' count (90 here) and how the rust has fused them.
INVENTION: none intended.

Z is up; the tablet lies flat, its long side along X, the text's columns reading from the right (+X)
top (+Y) down. The front faces -Y (glTF +Z). The origin is on the floor under the tablet's centre.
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
from bkit import make, coord, noise, ramp, link, mix_rgb, math_node, rough_map, bump  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(525)

W, D, H = 0.415, 0.352, 0.048

# the tablet: a slab with its edges dressed round, a little uneven
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((0, 0, H / 2)) @ Matrix.Diagonal((W, D, H, 1)))
bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.006, segments=3, affect='EDGES')
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.05], cuts=6, use_grid_fill=True)
for v in bm.verts:
    if v.co.z > H * 0.9:
        # only ever down: the cut letters lie a hair over z = H and must never go under the face
        v.co.z -= rnd.uniform(0.0, 0.0005)
pk.merge('stone', bm)

# the cut text: columns right to left, top to bottom
COLS = [
    '錢一萬文　右一件',
    '乙巳年八月十二日寧東大將軍',
    '百濟斯麻王以前件錢詢土王',
    '土伯土父母上下衆官二千石',
    '買申地爲墓故立券爲明',
    '不從律令',
]
SZ = 0.019
x0 = 0.15
for k, col in enumerate(COLS):
    M = Matrix.Translation((x0 - k * 0.058, 0.142, H + 0.00005))
    pk.text_mesh('cut', col.replace('　', ' '), SZ, M, depth=0.0001, vertical=True, spacing=1.1)
# a ruled frame round the text, cut like the letters
fr = [(-0.19, 0.16), (0.19, 0.16), (0.19, -0.16), (-0.19, -0.16), (-0.19, 0.16)]
pk.strokes('cut', Matrix.Translation((0, 0, H)), [fr], 0.0016, 0.00005)

# the bundle of iron coins on the tablet's face: strung, fused by rust into one crooked roll
pk.coin_string('iron', 'iron', 90, 0.012, 0.0045, 0.0014,
               lambda s, L: (-0.05 + s * L * 0.98 * math.cos(0.5) + 0.01 * math.sin(s * 6), -0.06 + s * L * 0.98 * math.sin(0.5)),
               rnd, seg=10, gap=0.00025, z=H + 0.0122, knot=False, cord_r=0.0018)

M = {}
# hornblendite: near-black grey-green, fine crystals glinting, the face polished smooth and dulled
nt, b = make(M, 'stone', 0.5)
c = coord(nt)
col = ramp(nt, noise(nt, 6, 6, c), [(0.3, (0.03, 0.036, 0.032)), (0.7, (0.065, 0.075, 0.066))])
col = mix_rgb(nt, ramp(nt, noise(nt, 900, 2, c, 0.5), [(0.68, (0, 0, 0)), (0.74, (0.35, 0.35, 0.35))]), col, (0.11, 0.12, 0.11))
col = mix_rgb(nt, ramp(nt, noise(nt, 2, 5, c), [(0.55, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, (0.16, 0.14, 0.11))
link(nt, col, b.inputs['Base Color'])
rough_map(nt, b, noise(nt, 30, 4, c), 0.35, 0.7)
bump(nt, b, noise(nt, 300, 4, c, 0.6), 0.15, 0.0003)
# the cut letters: pale with dust in the grooves
nt, b = make(M, 'cut', 0.95)
link(nt, ramp(nt, noise(nt, 300, 4, coord(nt)), [(0.3, (0.1, 0.105, 0.095)), (0.7, (0.15, 0.15, 0.135))]), b.inputs['Base Color'])
pk.iron_rust(M, 'iron', rough=0.9, scale=200, base=(0.12, 0.06, 0.035))

VIEWS = (((0.32, -0.42, 0.38), (0.0, 0.0, 0.03), 50), ((0.0, -0.5, 0.2), (0.0, 0.0, 0.03), 50), ((-0.05, -0.2, 0.22), (-0.04, -0.03, 0.05), 55))
objs = bkit.finish(OUT, M, {'stone': 0.5, 'cut': 0.25, 'iron': 0.5}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.01, ground=0.0, pbr=('iron', 'stone'), pbr_scale=0.5)
print('[maejigwon] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
