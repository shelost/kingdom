"""
Stamped tiles of Sabi and Iksan (인각와, 印刻瓦): six fragments of flat tiles, each with its stamp.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-stamped-tiles.py -- \
        static/models/props/baekje-stamped-tiles.glb [--preview <png>] [--quick]

RECORD (Encyclopedia of Korean Culture, E0077858): stamps of one to six characters or signs in a round or
square frame, pressed into the back of flat and round tiles before firing; most from Gwanbuk-ri (276) and
Busosanseong (269) in Buyeo, many from Wanggung-ri and Mireuksa in Iksan. Eight kinds, among them round
stamps of two characters (丁巳, 己丑 = 629), round stamps of four, naming a ward of the capital and a grade
of tile (上部甲瓦, 前部乙瓦), square stamps of two (首府, Busosanseong and Gwanbuk-ri), and two round stamps
to a tile (午 and 斯). Inscribed round stamps 3.3-4 cm across.
READING: each fragment's outline and size (14-20 cm); the stamp's place on it; the hand of the characters
(set in a book face after the published readings, not traced from the stamps); the faint paddle lines.
INVENTION: none intended.

Z is up; the fragments stand on their lower edges at z = 0, their backs (the stamped, convex side) to -Y,
in a row along X.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

R = 0.32          # the flat tile's curve
T = 0.017
# (picture, width, height, stamp diameter in the picture's units: the picture spans `size` metres)
PIECES = [('stamp-sangbu', 0.17, 0.2), ('stamp-jeonbu', 0.16, 0.18), ('stamp-jeongsa', 0.14, 0.16),
          ('stamp-subu', 0.15, 0.17), ('stamp-osa', 0.2, 0.15), ('stamp-gichuk', 0.14, 0.17)]
# the stamps are 3.3-4 cm across: the picture's 0.1 unit radius stands for 1.8 cm, so it spans 18 cm
SPAN = 0.18
M = {}
x = 0.0
GAP = 0.04
total = sum(w for _, w, _ in PIECES) + GAP * (len(PIECES) - 1)
x = -total / 2
for k, (pic, w, h) in enumerate(PIECES):
    arr = bt.load(pic)
    soft = bt.sampler(bt.box_blur(arr, 2))
    edges = {'l': (k * 3.1, 0.05), 'r': (k * 2.3 + 1, 0.05), 't': (k * 1.7 + 2, 0.07), 'b': (k * 0.9 + 3, 0.025)}
    cx = x + w / 2
    th = w / R

    def uvf(s, t, w=w, h=h, edges=edges):
        s2, t2 = bt.outline(s, t, edges)
        # the picture centred on the fragment, SPAN metres across
        return (0.5 + (s2 - 0.5) * w / SPAN, 0.5 + (t2 - 0.5) * h / SPAN)

    def at(s, t, w=w, h=h, cx=cx, th=th, edges=edges):
        s2, t2 = bt.outline(s, t, edges)
        a = (s2 - 0.5) * th
        return (cx + R * math.sin(a), -T + R * (1 - math.cos(a)), t2 * h), (math.sin(a), -math.cos(a), 0)
    bt.sheet(pic, at, 22, 22, T, field=lambda u, v, soft=soft: soft(u, v) - 0.5, relief=0.006, uvf=uvf)
    bt.clay(M, pic, height=bt.image_of(pic, arr, r=4), strength=0.9, base=(0.27, 0.27, 0.26) if k % 2 else (0.31, 0.3, 0.28), dust=0.8)
    x += w + GAP

VIEWS = (((0.25, -1.0, 0.45), (0, 0, 0.09), 40), ((-0.25, -0.45, 0.12), (-0.26, 0, 0.09), 45), ((0.3, -0.42, 0.12), (0.28, 0, 0.08), 45))
bkit.finish(OUT, M, {n: 0.5 for n in M}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0, pbr=True, pbr_scale=1.0)
