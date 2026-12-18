"""
Baekje round end-tiles (수막새) of the three capitals, one family per glb, the family named by the output:

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-end-tiles.py -- \
        static/models/props/baekje-end-tiles-<hanseong|ungjin|sabi|iksan>.glb [--preview <png>] [--quick]

RECORD (see docs/brain/world/baekje-tiles.md for the sources):
  Hanseong (Seoul, to 475): end-tiles only at Pungnap-toseong, Mongchon-toseong and Seokchon-dong; the
    coin pattern (전문, a cross dividing four fields) is the commonest and is Baekje's alone; a beast face
    (수면문) from Pungnap (2008), compared with Eastern Jin; early lotus from Pungnap and Mongchon.
  Ungjin (Gongju, 475-538): eight broad single petals; the tip types of the scholarship: a round knob
    (원형돌기식), a small raised point (삼각돌기식), a pointed willow-leaf tip (판단첨형식); Daetongsa's 13 types.
  Sabi (Buyeo, 538-660): four, six or eight broad shallow petals; the round-knob type through the palace
    and temples (Jeongnimsa, Gwanbuk-ri, Gunsu-ri); the point lifted (삼각반전형, a 7th-century repair tile
    at the Busosan temple); ridged and split petals; the whorl (파문); seeds 1+4 to 1+8.
  Iksan (Mireuksa, Wanggung-ri, 7th century): the Mireuksa six-petal tile with its round tile still on,
    14 cm across, 39.4 cm long (Iksan National Museum, mireuk 5916); the seven-seed tile, 13 cm, sprouts in
    the petals and traces of vermilion (mireuk 9760); the stamen-and-child-leaf type of Wanggung-ri and
    Mireuksa (third quarter of the 7th century); green-glazed rafter tiles (녹유연목와) at Mireuksa.
READING: every diameter not given above (14-15.5 cm, from the ranges published for each period); the petal
  and seed counts of the types not measured here; the height of the relief (about 1 cm); the beast face's
  features; which edge each fragment lost; the bead-ringed late tile (연주문) placed at Iksan in the last
  years of Baekje or just after 660 (Silla and Tang influence; its date is debated).
INVENTION: none intended.

Z is up; the discs stand on their rims at z = 0, faces to -Y, in a row along X; behind each the stub of
its round tile.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
FAMILY = os.path.splitext(os.path.basename(OUT))[0].replace('baekje-end-tiles-', '')
bkit.reset()

GREY = (0.24, 0.24, 0.23)
DARK = (0.11, 0.11, 0.105)
PALE = (0.33, 0.32, 0.3)
BUFF = (0.36, 0.3, 0.22)


def with_hole(fn, r=0.07):
    """A nail hole through the centre (the rafter tiles were nailed to the rafter's end)."""
    return lambda x, y: np.where(np.hypot(x, y) < r, -1.6, fn(x, y))


L = bt.lotus
FAMILIES = {
    'hanseong': [
        # (id, field, diameter m, base colour, breaks, stub, extra)
        ('coin', bt.coin_face, 0.15, DARK, [(-0.8, 0.6, 0.38)], 0.05, {}),
        ('beast', 'beast-face', 0.145, (0.2, 0.15, 0.11), [(-1.7, 0.9, 0.42)], 0.04, {}),
        ('lotus', bt.hanseong_lotus, 0.14, GREY, [(3.9, 0.5, 0.3)], 0.05, {}),
    ],
    'ungjin': [
        ('round-knob', L(n=8, pod=0.22, seeds=(1, 6), tip='nub', between='line'), 0.145, GREY, [], 0.06, {'chip': 0.012}),
        ('raised-point', L(n=8, pod=0.24, seeds=(1, 8), tip='tri', between='line', width=0.8), 0.14, PALE, [(0.3, 0.35, 0.12)], 0.05, {'chip': 0.015}),
        ('willow-leaf', L(n=8, pod=0.2, seeds=(1, 6), tip='pointed', between='dot', width=0.65), 0.15, BUFF, [(3.6, 0.7, 0.35)], 0.05, {}),
    ],
    'sabi': [
        ('round-knob', L(n=8, pod=0.25, seeds=(1, 8), tip='nub', between='line'), 0.155, PALE, [], 0.07, {'chip': 0.01}),
        ('lifted-point', L(n=8, pod=0.24, seeds=(1, 8), tip='upturn', between='line', width=0.72), 0.14, GREY, [(1.2, 0.3, 0.1)], 0.05, {'chip': 0.012}),
        ('ridged', L(n=8, pod=0.22, seeds=(1, 4), tip='pointed', ridge=True, between='line', width=0.7), 0.145, PALE, [], 0.05, {'chip': 0.015}),
        ('split', L(n=8, pod=0.22, seeds=(1, 6), tip='round', split=True, between='dot', width=0.85), 0.14, GREY, [(4.2, 0.5, 0.2)], 0.05, {}),
        ('whorl', bt.whorl_face(), 0.14, DARK, [(5.5, 0.6, 0.25)], 0.05, {}),
    ],
    'iksan': [
        ('mireuksa-six', L(n=6, pod=0.24, seeds=(1, 6), tip='nub', between='line', width=0.8), 0.14, GREY, [], 0.394, {'full': True, 'chip': 0.01}),
        ('mireuksa-seven-seed', L(n=8, pod=0.25, seeds=(1, 6), tip='round', sprout=True, between='line'), 0.13, PALE, [(2.0, 0.4, 0.12)], 0.05, {'paint': 0.45}),
        ('stamen', L(n=8, pod=0.2, seeds=(1, 8), tip='round', sprout=True, stamen=24, between='dot', width=0.8), 0.145, GREY, [], 0.05, {'chip': 0.012}),
        ('beaded', L(n=8, pod=0.2, seeds=(1, 8), r_out=0.7, tip='pointed', ridge=True, between='line', beads=(0.77, 32), rim=(0.86, 0.5), width=0.7), 0.15, PALE, [(-0.6, 0.5, 0.16)], 0.05, {}),
        ('glazed-rafter', with_hole(L(n=8, pod=0.24, seeds=(0, 8), tip='nub', between='line')), 0.13, (0.26, 0.22, 0.16), [], 0.0, {'glaze': (0.12, 0.2, 0.07), 'chip': 0.015}),
    ],
}

tiles = FAMILIES[FAMILY]
GAP = 0.06
xs = []
x = 0.0
for (_, _, D, *_rest) in tiles:
    xs.append(x + D / 2)
    x += D + GAP
off = (x - GAP) / 2
M = {}
for k, (tid, field, D, base, breaks, stub, ex) in enumerate(tiles):
    name = f'{FAMILY}-{tid}'
    cx = xs[k] - off
    R = D / 2
    arr = bt.disc_field(field)
    bt.disc(name, arr, cx, R, relief=0.011 * D / 0.15, breaks=breaks, stub=stub, stub_full=ex.get('full', False), seed=k + 3, chip=ex.get('chip', 0.0))
    bt.clay(M, name, height=bt.image_of(name, arr), strength=0.7, base=base, glaze=ex.get('glaze'), red_paint=ex.get('paint', 0.0),
            burnt=0.4 if base is DARK else 0.0)

width = x - GAP
VIEWS = (((0.1, -0.75 - width * 0.4, 0.28), (0, 0, 0.07), 45),
         ((-off * 0.4, -0.42, 0.1), (-off * 0.4, 0, 0.07), 50),
         ((off * 0.5 + 0.15, -0.3, 0.15), (off * 0.4, 0.05, 0.06), 45))
bkit.finish(OUT, M, {n: 0.5 for n in M}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0, pbr=True, pbr_scale=1.0)
