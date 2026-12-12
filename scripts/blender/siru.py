"""
A siru (시루), the earthenware steamer of the Three Kingdoms, in the grey stoneware of Silla and Baekje.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/siru.py -- \
        static/models/props/siru.glb [--preview <png>] [--quick]

RECORD: siru are among the commonest pots dug from Three Kingdoms houses, forts and kilns, in every
kingdom: a wide-mouthed pot whose flat floor is pierced with steam holes, set over a cauldron or a pot
on the stove so the steam rises through grain or rice cake. The southern ones carry two bull-horn
handles (우각형 파수) at the sides; Baekje's often have one round hole in the middle and a ring of holes
round it. Grey stoneware fired hard in tunnel kilns is the Silla and Gaya ware. The Anak tomb 3 kitchen
(357) paints a steamer standing on the stove.
READING: this one's measures (30 cm tall, 38 cm across the mouth) and its nine holes, a common
southern pattern among several; the two incised lines round the shoulder.
INVENTION: none intended.

Z is up; the foot's centre is at the origin, the handles along X.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

hk.siru_parts('clay', 0, 0, 0, 1.0, kind='south')

M = {}
nt, b = hk.clay(M, 'clay', 'grey', ash=0.5)
hk.incise(nt, b, hk.ring_lines(nt, [0.245, 0.252], centre=(0, 0), rmin=0.18), depth=0.6)
hk.clay(M, 'clayFloor', 'grey')

VIEWS = (((0.55, -0.75, 0.55), (0, 0, 0.14), 50), ((0.0, -0.25, 0.85), (0, 0, 0.05), 45), ((0.0, -0.08, 0.6), (0, 0, 0.0), 40))
bkit.finish(OUT, M, {'clay': 1.0, 'clayFloor': 0.25}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.08, ground=0.0, sun=None)
