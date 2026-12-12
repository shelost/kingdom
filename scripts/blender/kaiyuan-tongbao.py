"""
Kaiyuan tongbao (개원통보, 開元通寶), the Tang cash cast from 621: two loose coins, one showing its face
and one its back with the crescent mark, and a string of fifty on a hemp cord.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/kaiyuan-tongbao.py -- \
        static/models/props/kaiyuan-tongbao.glb [--preview <png>] [--quick] [--size 1024]

RECORD: Old Book of Tang, treatise on food and money: cast from 621 under Gaozu to end the bad coin of
Sui, ten to the liang, the legend written by Ouyang Xun. About 2.4 cm across with a square hole; a raised
rim round the edge and a raised frame round the hole on both faces. 開 above the hole, 元 below, 通 to
the right, 寶 to the left. Many backs carry a crescent (the "nail mark"). Tang counted cash a thousand
to the string (貫).
READING: that the coin reached the peninsula with envoys and merchants in the chronicle's last decades
(no Korean find was confirmed for this model); the string of fifty; the patina.
INVENTION: none intended. The legend is set in a modern even-stroked face, not cut after Ouyang Xun's
clerical hand: close in weight, not in every stroke.

Z is up; the string lies in front in a soft curve, the loose coins behind. The front faces -Y (glTF +Z).
The origin is on the floor at the middle of the group.
"""
import math
import os
import random
import sys
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(621)
HEI = '/System/Library/Fonts/STHeiti Medium.ttc'

R = 0.012
HOLE = 0.0035
T = 0.0012
RIM = 0.0012
RIM_H = 0.00035


def kaiyuan(M, back=False):
    pk.coin('bronze', M, R, HOLE, T, RIM, RIM_H, inner_rim=0.0007, seg=48, back_inner=True, front_inner=True)
    if back:
        # the crescent on the back, above the hole (the coin is turned face down, so draw on its -Z face)
        Mb = M @ Matrix.Rotation(math.pi, 4, 'X')
        pk.strokes('bronze', Mb, [pk.arc(0.0, 0.0071, 0.0024, math.radians(205), math.radians(335), 8)], 0.0008, RIM_H * 0.9, z=T / 2)
    d = 0.0077
    for ch, (x, y) in (('開', (0, d)), ('元', (0, -d)), ('通', (d, 0)), ('寶', (-d, 0))):
        pk.text_mesh('bronze', ch, 0.0058, M @ Matrix.Translation((x, y, 0)), depth=RIM_H * 0.9, font=HEI, vertical=False, z=T / 2, res=1, relief=True)


kaiyuan(Matrix.Translation((-0.014, 0.03, T / 2 + RIM_H)) @ Matrix.Rotation(0.15, 4, 'Z'))
kaiyuan(Matrix.Translation((0.02, 0.034, T / 2 + RIM_H)) @ Matrix.Rotation(-0.35, 4, 'Z') @ Matrix.Rotation(math.pi, 4, 'X'), back=True)

pk.coin_string('bronze', 'cord', 50, R, HOLE, T + 0.0002, lambda s, L: (s * L * 1.05, -0.026 + 0.012 * math.sin(s * math.pi * 1.4)), rnd, seg=16)

M = {}
pk.bronze_found(M, 'bronze', rough=0.55, green=0.35, scale=260)
pk.fibre(M, 'cord', (0.22, 0.16, 0.09), (0.4, 0.31, 0.19), axis='X', scale=6)

VIEWS = (((0.14, -0.22, 0.15), (0.0, 0.0, 0.006), 60), ((0.0, -0.22, 0.05), (0.0, 0.0, 0.01), 60), ((0.0, -0.01, 0.11), (0.003, 0.032, 0.0), 60))
objs = bkit.finish(OUT, M, {'bronze': 0.5, 'cord': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.004, ground=0.0, pbr=('bronze',), pbr_scale=0.5)
print('[kaiyuan] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
