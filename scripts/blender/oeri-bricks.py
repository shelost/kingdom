"""
The eight patterned bricks of Oe-ri, Buyeo (부여 외리 문양전 일괄, Treasure 343), one brick per glb, the brick
named by the output:

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/oeri-bricks.py -- \
        static/models/props/oeri-<landscape|phoenix-landscape|ghost-landscape|ghost-lotus|dragon|phoenix|lotus|cloud>.glb \
        [--preview <png>] [--quick]

RECORD: dug in March 1937 at a temple site in Oe-ri, Gyuam-myeon, Buyeo: about 150 pieces, 42 whole; eight
kinds, designated together Treasure 343 (21 January 1963), National Museum of Korea; early 7th century.
Square bricks of grey clay pressed in a mould, about 29 cm a side and 4 cm thick (the landscape brick
29.6 x 28.8 cm in the encyclopedia, 29.3 x 29.1 x 4.5 cm in the museum's loan record, NMK 본13972).
  산경문전 (山景文塼) landscape: water and pointed rocks below, ranks of round triple-peaked hills with
    pines on the ridges, clouds above, a tile-roofed hall with two chimi on the slope, a monk walking.
  산수봉황문전 (봉황산경문전) phoenix on the landscape: a great phoenix with spread wings on the central peak, a
    hall and a flagpole support below.
  산수귀형문전 (귀형산경문전) ghost on the landscape: the ghost on a strange rock rising from waves, waves above.
  연화귀형문전 (연대귀문전) ghost on a lotus: a frontal ghost, head too big, glaring eyes, fangs, a mane at the
    shoulders, a belt of rings with pendants, standing on a lotus pedestal.
  반룡문전 (蟠龍文塼) coiled dragon, and 봉황문전 (鳳凰文塼) phoenix: each inside a great ring of pearls.
  연화문전 (蓮花文塼) lotus: a seed pod ringed with saw-tooth stamens, ten petals with leaves between them,
    a honeysuckle in each petal; a band of beads between two raised lines round the edge; a quarter of a
    four-petalled flower in each corner, so that four bricks make one flower.
  와운문전 (渦雲文塼) whorled clouds: a small eight-petalled lotus in a heavy ring, eight whorled clouds
    round it; the same border and corners.
READING: every stroke of the pictures (drawn after photographs, not cast or traced); the plain raised frame
  of the four landscape and ghost bricks; the quarter-rings of pearls in the corners of the dragon and
  phoenix bricks; the relief's height (up to about 6 mm); the chips on the edges. The square notches the
  heritage record gives at the four corners (for fitting the bricks together) are not cut here.
INVENTION: none intended.

Z is up; the brick stands on its lower edge at z = 0, its face to -Y, centred on x = 0, its back at y = 0.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
KIND = os.path.splitext(os.path.basename(OUT))[0]
bkit.reset()

# (width, height, thickness, chipped edges as outline() takes them, base colour)
SPEC = {
    'oeri-landscape': (0.296, 0.288, 0.045, {'t': (1.0, 0.012)}, (0.26, 0.26, 0.25)),
    'oeri-phoenix-landscape': (0.29, 0.29, 0.042, {'r': (2.0, 0.01)}, (0.27, 0.26, 0.25)),
    'oeri-ghost-landscape': (0.29, 0.29, 0.042, {'l': (3.0, 0.014)}, (0.25, 0.25, 0.24)),
    'oeri-ghost-lotus': (0.29, 0.29, 0.04, {'b': (4.0, 0.012)}, (0.27, 0.27, 0.26)),
    'oeri-dragon': (0.29, 0.29, 0.04, {'t': (5.0, 0.008)}, (0.25, 0.25, 0.245)),
    'oeri-phoenix': (0.29, 0.29, 0.04, {'r': (6.0, 0.01)}, (0.26, 0.255, 0.25)),
    'oeri-lotus': (0.29, 0.29, 0.04, {'l': (7.0, 0.008)}, (0.27, 0.27, 0.26)),
    'oeri-cloud': (0.29, 0.29, 0.04, {'b': (8.0, 0.008)}, (0.26, 0.26, 0.25)),
}
W, H, T, chips, base = SPEC[KIND]
arr = bt.load(KIND)
soft = bt.sampler(bt.box_blur(bt.box_blur(arr, 3), 3))


def uvf(s, t):
    return bt.outline(s, t, chips)


def at(s, t):
    s, t = uvf(s, t)
    return ((s - 0.5) * W, -T, t * H), (0, -1, 0)


bt.sheet(KIND, at, 80, 80, T, field=soft, relief=0.006, uvf=uvf, back_flat=True)
M = {}
bt.clay(M, KIND, height=bt.image_of(KIND, arr, r=6), strength=0.9, base=base, dust=0.7)
VIEWS = bt.views_front(0, H / 2, W, dist=0.55)
bkit.finish(OUT, M, {KIND: 1.0}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.01, ground=0.0, pbr=True, pbr_scale=1.0,
            sun=(1.1, 0, -0.9))
