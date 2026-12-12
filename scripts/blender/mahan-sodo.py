"""
A Mahan sodo (蘇塗) of the 3rd century: inside a ring of ditches on a low rise, the great pole hung with bells
and a drum, poles with wooden birds, the Heaven Lord's gear on a mat, offerings; outside it, the village
of earth houses like grave mounds, entered by a door in the roof. Objects only; the ditches and the rise are
the stage's ground.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/mahan-sodo.py -- \
        static/models/sites/mahan-sodo.glb [--preview <png>] [--quick]

RECORD, Records of the Three Kingdoms 30 (Han): "Each country has a separate town, called a sodo. They set
  up a great tree, hang bells and a drum on it, and serve the spirits. All who flee into it are not
  returned" (諸國各有別邑 名之爲蘇塗 立大木 縣鈴鼓 事鬼神 諸亡逃至其中 皆不還之). "In each capital one person
  presides over the offerings to the god of Heaven, called the Heaven Lord" (天君). "They live in earth
  houses shaped like grave mounds, the door at the top" (居處作草屋土室 形如冢 其戶在上). "They value beads
  as treasure, not gold or silver" (以瓔珠爲財寶).
MEASURED: an eight-bell rattle 14.3 cm across and a pole-top bell 14.9 cm (Yesan Deoksan); a rattle 12.3 cm
  and a fine-line mirror 14.6 cm (Hwasun Daegok-ri); a ten-string instrument 77.2 x 28.2 cm, a willow drum,
  bronze and clay bells, lacquered vessels and bird-shaped wooden objects in the Gwangju Sinchang-dong
  wetland (1st c. BCE); wooden birds also at Nonsan Majeon-ri; bird-shaped vessels about 30-35 cm.
READING: the Iksan Yeongdeung-dong rings of ditches round a pit where a great tree stood, and the ringed
  post at Hongseong Seoktaek-ri, read as sodo (Lee Jong-cheol 2023); smashed pots in the ditch fill as a
  rite; the forked pole with birds after the Daejeon bronze.
UNKNOWN: the ring's diameter, the pole's height, the sizes of the wooden birds.
INVENTION: the pole 9 m, its crossbar and how the bells hang, the drum's size, three bird poles, the mat and
  the arrangement of the gear, the houses' size (5 m across) and their count. Not built, being later or
  unsourced: a stone cairn, a straw rope round the tree, duck poles of the Joseon kind, a tiled shrine.

Z up. Origin at the foot of the great pole, on the top of the rise. The village stands to +X, its ground
VILLAGE_Z below the rise's top.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, make, link, noise, ramp, coord, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(280)
M = {}

POLE_H = 9.0
VILLAGE = (62.0, -8.0)     # keep the same as VILLAGE in sodo.ts
VILLAGE_Z = -1.5
DITCHES = (11.0, 15.0, 19.0)  # keep the same as DITCHES in sodo.ts; each 1.6 m wide, 0.8 m deep


def bell(x, y, z, r=0.04, name='bronze'):
    """A bronze clapper bell hanging mouth down from a cord."""
    lathe(name, [(0.0, 0.0), (r * 0.35, 0.0), (r * 0.6, -r * 0.5), (r * 0.9, -r * 1.4), (r, -r * 1.9), (r * 0.8, -r * 1.95), (0.0, -r * 1.5)], x, y, z, 10)
    beam_between('bronze', (x, y, z - r * 1.3), (x, y, z - r * 2.4), r * 0.12, r * 0.12, 4)


def bird(x, y, z, rz, s=0.3):
    """A wooden bird: a body, a neck and head, a flat tail, carved from one piece."""
    c, sn = math.cos(rz), math.sin(rz)
    beam_between('birdwood', (x - c * s * 0.5, y - sn * s * 0.5, z), (x + c * s * 0.35, y + sn * s * 0.35, z + s * 0.05), s * 0.16, s * 0.12, 8)
    beam_between('birdwood', (x + c * s * 0.3, y + sn * s * 0.3, z + s * 0.04), (x + c * s * 0.45, y + sn * s * 0.45, z + s * 0.3), s * 0.06, s * 0.05, 6)
    beam_between('birdwood', (x + c * s * 0.43, y + sn * s * 0.43, z + s * 0.3), (x + c * s * 0.62, y + sn * s * 0.62, z + s * 0.3), s * 0.07, s * 0.02, 6)
    box('birdwood', x - c * s * 0.6, y - sn * s * 0.6, z + s * 0.02, s * 0.3, s * 0.18, s * 0.03, rz=rz)


# ------------------------------------------------------------------ the great pole
beam_between('pole', (0, 0, -1.2), (0.05, -0.03, POLE_H), 0.19, 0.12, 14)
# the packing stones of the pit round its foot, just showing
for i in range(16):
    a = i / 16 * math.tau + rng.uniform(-0.1, 0.1)
    r = rng.uniform(0.35, 0.6)
    s = rng.uniform(0.13, 0.22)
    lathe('stone', [(0.0, -s), (s, -s * 0.8), (s * 1.05, 0.0), (s * 0.6, s * 0.45), (0.0, s * 0.5)], math.cos(a) * r, math.sin(a) * r, -s * 0.8, 7, a0=rng.random())
# a crossbar lashed near the top, bells hanging from it on cords
CB = 6.2
beam_between('pole', (-1.1, 0.0, CB), (1.15, 0.0, CB + 0.05), 0.06, 0.05, 8)
for k, x in enumerate((-1.0, -0.65, -0.3, 0.35, 0.7, 1.05)):
    drop = 0.4 + (k % 3) * 0.25
    beam_between('cord', (x, 0.0, CB), (x, 0.0, CB - drop), 0.006, 0.006, 4)
    bell(x, 0.0, CB - drop, 0.045 if k % 2 == 0 else 0.035, 'bronze' if k % 3 else 'clay')
for i, a in enumerate((0.8, 2.4, 3.9, 5.4)):
    x, y = math.cos(a) * 0.16, math.sin(a) * 0.16
    beam_between('cord', (x, y, 7.9), (x * 1.6, y * 1.6, 7.3 - i * 0.1), 0.006, 0.006, 4)
    bell(x * 1.6, y * 1.6, 7.3 - i * 0.1, 0.04, 'bronze')
# the drum: a willow barrel with hide heads, hung against the pole at a man's height
DZ = 2.3
beam_between('cord', (0.0, -0.2, 3.1), (0.0, -0.34, DZ + 0.24), 0.01, 0.01, 4)
beam_between('drumwood', (-0.25, -0.38, DZ), (0.25, -0.38, DZ), 0.2, 0.2, 16)
beam_between('drumwood', (-0.12, -0.38, DZ), (0.12, -0.38, DZ), 0.23, 0.23, 16)
for sx in (-1, 1):
    beam_between('hide', (sx * 0.25, -0.38, DZ), (sx * 0.262, -0.38, DZ), 0.198, 0.198, 18)
# a drumstick tucked in the cord
beam_between('drumwood', (0.1, -0.3, 2.7), (0.35, -0.42, 2.2), 0.015, 0.012, 6)

# ------------------------------------------------------------------ the bird poles
for (x, y, h) in ((4.0, 3.5, 3.8), (-4.5, 2.5, 3.4), (1.0, -5.5, 3.6)):
    beam_between('pole', (x, y, -0.6), (x, y, h - 0.5), 0.07, 0.06, 8)
    rz = math.atan2(-y, -x)
    ca, sa = math.cos(rz + math.pi / 2), math.sin(rz + math.pi / 2)
    for s in (-1, 1):
        tx, ty = x + ca * s * 0.35, y + sa * s * 0.35
        beam_between('pole', (x, y, h - 0.55), (tx, ty, h), 0.045, 0.035, 6)
        bird(tx, ty, h + 0.05, rz + rng.uniform(-0.3, 0.3), 0.3)

# ------------------------------------------------------------------ the mat: the Heaven Lord's gear and the offerings
MX, MY = 2.4, -2.2
box('mat', MX, MY, 0.012, 2.2, 1.4, 0.024, rz=0.15)
ca, sa = math.cos(0.15), math.sin(0.15)


def on_mat(u, v):
    return MX + u * ca - v * sa, MY + u * sa + v * ca


# the eight-bell rattle: a hub with eight arms, a bell at each end (about 14 cm across)
x, y = on_mat(-0.7, 0.3)
cyl('bronze', x, y, 0.03, 0.05, 0.025, 0.025, 10)
for k in range(8):
    a = k / 8 * math.tau
    ex, ey = x + math.cos(a) * 0.058, y + math.sin(a) * 0.058
    beam_between('bronze', (x, y, 0.04), (ex, ey, 0.04), 0.006, 0.006, 4)
    lathe('bronze', [(0.0, -0.012), (0.012, -0.012), (0.016, 0.0), (0.012, 0.012), (0.0, 0.014)], ex, ey, 0.04, 8)
# two pole-top bells on short staffs (about 15 cm)
for k in range(2):
    x, y = on_mat(-0.35 + k * 0.18, 0.35)
    beam_between('drumwood', (x - 0.25, y, 0.04), (x + 0.12, y, 0.04), 0.012, 0.012, 6)
    beam_between('bronze', (x + 0.12, y, 0.04), (x + 0.26, y, 0.04), 0.022, 0.035, 10)
# the fine-line mirror (14.6 cm), face down, its two loops up
x, y = on_mat(-0.05, 0.3)
cyl('mirror', x, y, 0.025, 0.035, 0.073, 0.073, 24)
for s in (-1, 1):
    beam_between('bronze', (x + s * 0.02, y, 0.036), (x + s * 0.02, y, 0.05), 0.008, 0.008, 6)
# the ten-string instrument (77 x 28 cm)
x, y = on_mat(0.45, 0.25)
box('drumwood', x, y, 0.04, 0.77, 0.28, 0.04, rz=0.15 + 0.1)
for k in range(10):
    o = -0.12 + k * 0.0267
    box('cord', x + math.sin(0.25) * o * -1, y + math.cos(0.25) * o, 0.065, 0.7, 0.002, 0.002, rz=0.25)
# lacquered vessels on stems, with offerings in them
for k, (u, v) in enumerate(((-0.6, -0.3), (-0.3, -0.35), (0.0, -0.3))):
    x, y = on_mat(u, v)
    lathe('lacquer', [(0.0, 0.0), (0.06, 0.0), (0.05, 0.02), (0.02, 0.04), (0.02, 0.12), (0.09, 0.15), (0.11, 0.2), (0.0, 0.17)], x, y, 0.02, 16)
    lathe('grain', [(0.0, 0.17), (0.09, 0.17), (0.0, 0.215)], x, y, 0.02, 12)
# two bird-shaped vessels (about 32 cm long)
for k, (u, v) in enumerate(((0.45, -0.3), (0.8, -0.32))):
    x, y = on_mat(u, v)
    lathe('pot', [(0.0, 0.0), (0.05, 0.0), (0.05, 0.05), (0.03, 0.07)], x, y, 0.02, 12)
    beam_between('pot', (x - 0.14, y, 0.16), (x + 0.1, y, 0.17), 0.07, 0.06, 12)
    beam_between('pot', (x + 0.09, y, 0.18), (x + 0.15, y, 0.28), 0.025, 0.022, 8)
    beam_between('pot', (x + 0.15, y, 0.28), (x + 0.21, y, 0.28), 0.03, 0.012, 8)
    beam_between('pot', (x - 0.12, y, 0.2), (x - 0.08, y, 0.26), 0.025, 0.03, 8)
# bead strings laid out: blue glass and red carnelian, the treasure the record names
for k in range(3):
    x0, y0 = on_mat(0.75, 0.05 + k * 0.08)
    for j in range(22):
        a = j / 22 * math.tau
        lathe('bead' if (j + k) % 3 else 'carnelian', [(0.0, -0.004), (0.006, -0.003), (0.006, 0.003), (0.0, 0.004)], x0 + math.cos(a) * 0.05, y0 + math.sin(a) * 0.03, 0.03, 6)

# ------------------------------------------------------------------ smashed pots in the inner ditch
for k in range(5):
    a = rng.uniform(0, math.tau)
    r = DITCHES[0] + rng.uniform(-0.2, 0.2)
    cx, cy = math.cos(a) * r, math.sin(a) * r
    for j in range(9):
        s = rng.uniform(0.05, 0.12)
        box('pot', cx + rng.uniform(-0.35, 0.35), cy + rng.uniform(-0.35, 0.35), -0.76, s, s * rng.uniform(0.6, 1), 0.012,
            rz=rng.uniform(0, 3), ry=rng.uniform(-0.6, 0.6), rx=rng.uniform(-0.6, 0.6))

# ------------------------------------------------------------------ the village: earth houses like grave mounds, the door on top
VX, VY = VILLAGE


def mound_house(x, y, r=2.5, h=1.9):
    z = VILLAGE_Z
    prof = []
    for i in range(9):
        t = i / 8
        prof.append((r * math.cos(t * math.pi / 2) ** 0.8 + 0.001, h * math.sin(t * math.pi / 2)))
    prof[-1] = (0.0, h)
    lathe('turf', [(r + 0.15, -0.1)] + prof, x, y, z, 24, a0=rng.random())
    # the hatch on top, a notched pole standing out of it, smoke from a gap beside
    box('hole', x, y, z + h - 0.02, 0.7, 0.6, 0.06)
    beam_between('pole', (x + 0.05, y - 0.1, z + 0.1), (x + 0.25, y - 0.2, z + h + 1.1), 0.06, 0.05, 6)
    box('mat', x - 0.55, y + 0.05, z + h - 0.05, 0.8, 0.7, 0.04, ry=0.35)


HOUSES = [(0, 0), (8, 4), (15, -2), (6, -9), (-4, -13), (14, -12), (22, 6), (-6, 6), (24, -7)]
for (dx, dy) in HOUSES:
    mound_house(VX + dx, VY + dy, rng.uniform(2.2, 2.8), rng.uniform(1.7, 2.1))
# a raised store and jars in the village
for (dx, dy) in ((3, 10), (5, 10), (3, 12), (5, 12)):
    beam_between('pole', (VX + dx, VY + dy, VILLAGE_Z - 0.3), (VX + dx, VY + dy, VILLAGE_Z + 1.5), 0.1, 0.09, 8)
box('mat', VX + 4, VY + 11, VILLAGE_Z + 1.5, 2.6, 2.6, 0.1)
bkit.thatch_slope('thatch', (VX + 2.4, VY + 9.4, VILLAGE_Z + 2.6), (VX + 5.6, VY + 9.4, VILLAGE_Z + 2.6), (VX + 5.6, VY + 11, VILLAGE_Z + 3.6), (VX + 2.4, VY + 11, VILLAGE_Z + 3.6), layers=3, thick=0.18, seg=6, rng=rng)
bkit.thatch_slope('thatch', (VX + 5.6, VY + 12.6, VILLAGE_Z + 2.6), (VX + 2.4, VY + 12.6, VILLAGE_Z + 2.6), (VX + 2.4, VY + 11, VILLAGE_Z + 3.6), (VX + 5.6, VY + 11, VILLAGE_Z + 3.6), layers=3, thick=0.18, seg=6, rng=rng)
box('wall', VX + 4, VY + 11, VILLAGE_Z + 2.05, 2.4, 2.4, 1.0)
for k in range(5):
    x, y = VX + 9 + k * 0.6, VY - 4 + (k % 2) * 0.4
    lathe('pot', [(0.0, 0.0), (0.12, 0.02), (0.22, 0.2), (0.21, 0.36), (0.13, 0.48), (0.15, 0.53), (0.0, 0.5)], x, y, VILLAGE_Z, 14)

# ------------------------------------------------------------------ materials
bkit.thatch(M, 'thatch')
bkit.timber(M, 'pole', (0.13, 0.09, 0.055), (0.27, 0.19, 0.11), axis='Z')
bkit.timber(M, 'drumwood', (0.2, 0.12, 0.06), (0.36, 0.24, 0.13), axis='X')
bkit.timber(M, 'birdwood', (0.3, 0.22, 0.13), (0.45, 0.34, 0.2), axis='X')
nt, b = make(M, 'stone', 0.9)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 8, 5, c), [(0.3, (0.2, 0.19, 0.17)), (0.7, (0.33, 0.31, 0.28))]), b.inputs['Base Color'])
nt, b = make(M, 'bronze', 0.4)
b.inputs['Metallic'].default_value = 0.9
link(nt, ramp(nt, noise(nt, 30, 4, coord(nt)), [(0.4, (0.42, 0.3, 0.14)), (0.7, (0.55, 0.42, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'mirror', 0.35)
b.inputs['Metallic'].default_value = 0.9
b.inputs['Base Color'].default_value = (0.4, 0.33, 0.2, 1)
nt, b = make(M, 'clay', 0.85)
b.inputs['Base Color'].default_value = (0.48, 0.3, 0.18, 1)
nt, b = make(M, 'cord', 0.95)
b.inputs['Base Color'].default_value = (0.4, 0.32, 0.18, 1)
nt, b = make(M, 'hide', 0.8)
link(nt, ramp(nt, noise(nt, 8, 4, coord(nt)), [(0.3, (0.55, 0.45, 0.32)), (0.7, (0.65, 0.55, 0.4))]), b.inputs['Base Color'])
nt, b = make(M, 'mat', 0.95)
link(nt, ramp(nt, noise(nt, 40, 3, coord(nt)), [(0.3, (0.36, 0.29, 0.15)), (0.7, (0.5, 0.41, 0.23))]), b.inputs['Base Color'])
nt, b = make(M, 'lacquer', 0.3)
link(nt, ramp(nt, noise(nt, 6, 3, coord(nt)), [(0.45, (0.02, 0.015, 0.012)), (0.55, (0.3, 0.04, 0.03))]), b.inputs['Base Color'])
nt, b = make(M, 'grain', 0.9)
b.inputs['Base Color'].default_value = (0.6, 0.5, 0.28, 1)
nt, b = make(M, 'pot', 0.85)
link(nt, ramp(nt, noise(nt, 10, 4, coord(nt)), [(0.3, (0.36, 0.25, 0.17)), (0.7, (0.46, 0.33, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'bead', 0.2)
b.inputs['Base Color'].default_value = (0.05, 0.2, 0.45, 1)
nt, b = make(M, 'carnelian', 0.25)
b.inputs['Base Color'].default_value = (0.55, 0.12, 0.05, 1)
nt, b = make(M, 'turf', 0.95)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 4, 5, c), [(0.35, (0.16, 0.17, 0.07)), (0.55, (0.24, 0.2, 0.1)), (0.75, (0.3, 0.26, 0.15))]), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 14, 5, c), 0.5, 0.03)
bkit.plaster(M, 'wall', (0.5, 0.42, 0.3), (0.6, 0.51, 0.38), stain=(0.3, 0.24, 0.16))
bkit.flat(M, 'hole', (0.012, 0.01, 0.009))
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((14, -16, 9), (0, 0, 3.5), 34), ((3.6, -4.4, 1.5), (2.2, -2.0, 0.0), 30), ((50, -30, 10), (VX + 6, VY, -0.5), 34))
SIZES = {'thatch': 0.5, 'pole': 0.5, 'drumwood': 0.125, 'birdwood': 0.0625, 'stone': 0.125, 'bronze': 0.0625, 'mirror': 0.03125,
         'clay': 0.03125, 'cord': 0.03125, 'hide': 0.0625, 'mat': 0.25, 'lacquer': 0.03125, 'grain': 0.03125, 'pot': 0.0625,
         'bead': 0.03125, 'carnelian': 0.03125, 'turf': 1.0, 'wall': 0.25, 'hole': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=None, pbr=True)
