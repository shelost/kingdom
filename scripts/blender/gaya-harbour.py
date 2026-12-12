"""
The harbour of Geumgwan Gaya at Bonghwang-dong, Gimhae, in the 5th century: the stone-faced bank, a timber
landing stage running out over the mud on posts, a row of raised warehouses and the cargo on the quay.
Objects only, no ground; the ships are the vehicle builder's, placed on the stage.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/gaya-harbour.py -- \
        static/models/sites/gaya-harbour.glb [--preview <png>] [--quick]

RECORD: Records of the Three Kingdoms 30 (Byeonjin): "the country produces iron; Han, Ye and Wa all come to
  take it; in all their markets they buy with iron, as China uses coin, and they supply it to the two
  commanderies". Nihon Shoki, Jingu 46: forty iron ingots (鐵鋌) given to a Wa envoy.
MEASURED (Bonghwang-dong, about 70 seasons of digging): shell middens, raised buildings in rows, docking
  works (접안시설), revetment stones (호안석) along the old shore, stilt-house sites, an earthen rampart about
  1.5 km round, ironworking. The landing stage dug in 2002 (Gyeongnam Development Institute) set its posts
  on wooden planks as footings (판재 초반) beside the Haeban stream. Ship timbers: an outer plank of camphor
  and a fitting of Japanese cedar (Dongyang Research Institute, 2014). A 5th-century shell-fill platform
  up to 4 m deep and over 100 m long. Iron ingots (덩이쇠) by the hundred in Gimhae and Busan tombs.
READING: the old Gimhae Bay came up to the hill (palaeo-geography); the camphor and cedar timbers are from a
  ship built in Japan (Lee Kwang-hee and Kim Dong-yoon 2015). Flat-bottomed hulls taking the ground on the
  mud at low water.
UNKNOWN: the stage's length, its post count and spacing, the water's depth at it, the stores' sizes.
INVENTION: every size here. The stage 3 m wide and 36 m long on posts every 2 m; the deck 1.5 m over the
  mid-tide water; the bank 2 m high, faced with stone on a batter; five stores 4 x 4 m on nine posts each,
  their floors 1.5 m up, thatched; the cargo (jars, bundles of ingots, bolts of hemp, straw bags of grain)
  and the steelyard. The on-site reconstruction at Bonghwang-dong (2002-05) is modern and is not followed.

Z up. Origin on the top of the bank where the landing stage leaves it. The bank runs along X; the sea is
to -Y (the stage's +z), the land to +Y.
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
rng = random.Random(450)
M = {}

BANK = 2.0          # the bank's top over mid-tide water; keep it the same as BANK in harbour.ts
DECK = -0.5         # the landing stage's deck, below the bank's top
LEN = 36.0          # the stage runs from y = 0 to y = -LEN
HALF_W = 1.5


def mud(y):
    """The mud's height (Blender z) seaward of the bank: keep it the same as `mud` in harbour.ts."""
    d = max(0.0, -y - 1.2)
    return -BANK - 0.3 - min(2.2, d * 0.09)


def post(name, x, y, z0, z1, r=0.11):
    beam_between(name, (x + rng.uniform(-0.03, 0.03), y + rng.uniform(-0.03, 0.03), z0), (x, y, z1), r, r * 0.9, 8)


# ------------------------------------------------------------------ the bank: stone facing on a batter
X0, X1 = -48.0, 48.0
TOE = -1.3          # the batter's foot is this far seaward of its top
ROWS = 8
BATTER = math.atan2(-TOE, BANK + 0.3)
for row in range(ROWS):
    t = (row + 0.5) / ROWS
    z = -t * (BANK + 0.3)
    y = TOE * t
    x = X0 + rng.uniform(0, 0.3)
    while x < X1:
        w = rng.uniform(0.28, 0.62)
        h = (BANK + 0.3) / ROWS * rng.uniform(0.75, 1.2)
        # an unshaped fieldstone, set on the batter with its long side along the bank
        box('stone', x + w / 2, y - 0.2 + rng.uniform(-0.07, 0.07), z + rng.uniform(-0.04, 0.04), w * 0.94, rng.uniform(0.35, 0.55), h,
            rz=rng.uniform(-0.2, 0.2), ry=rng.uniform(-0.25, 0.25), rx=-BATTER + rng.uniform(-0.2, 0.2))
        x += w * rng.uniform(0.85, 1.0)
# the coping along the top
x = X0
while x < X1:
    w = rng.uniform(0.6, 1.1)
    box('stone', x + w / 2, 0.25, -0.05, w * 0.96, 0.7, 0.22, rz=rng.uniform(-0.05, 0.05))
    x += w
# boulders tumbled at the toe
for _ in range(80):
    x = rng.uniform(X0, X1)
    r = rng.uniform(0.18, 0.4)
    lathe('stone', [(0.0, -r * 0.5), (r, -r * 0.4), (r * 1.05, r * 0.2), (r * 0.6, r * 0.6), (0.0, r * 0.7)], x, TOE - rng.uniform(0.2, 1.4), mud(TOE - 0.8) + r * 0.2, 7, a0=rng.random())

# ------------------------------------------------------------------ the landing stage
# the ramp down from the bank to the deck
for i in range(14):
    y0 = 0.4 - i * 0.28
    t = min(1.0, i / 12)
    box('board', 0, y0, DECK * t + 0.04 - 0.02, HALF_W * 2 - 0.2, 0.26, 0.06, rx=math.atan2(-DECK, 3.6) * (1 if i < 13 else 0))
ys = [-3.6 - 2.0 * k for k in range(int((LEN - 3.6) / 2.0) + 1)]
for k, y in enumerate(ys):
    for sx in (-1, 1):
        x = sx * (HALF_W - 0.15)
        m = mud(y)
        post('pile', x, y, m - 1.2, DECK - 0.12, 0.12)
        # the plank footing the post stands on, as dug in 2002
        box('board', x, y, m + 0.03, 0.34, 1.0, 0.06, rz=rng.uniform(-0.1, 0.1))
    # the cross-beam (bearer) under the deck
    beam_between('pile', (-HALF_W - 0.1, y, DECK - 0.2), (HALF_W + 0.1, y, DECK - 0.2), 0.09, 0.09, 8)
    # a diagonal brace every other bay
    if k % 2 == 0:
        beam_between('pile', (-HALF_W + 0.15, y, DECK - 0.3), (HALF_W - 0.15, y, mud(y) + 0.4), 0.06, 0.06, 6)
# the stringers along
for x in (-HALF_W + 0.15, -0.5, 0.5, HALF_W - 0.15):
    beam_between('pile', (x, -3.4, DECK - 0.1), (x, -LEN - 0.2, DECK - 0.1), 0.07, 0.07, 6)
# the deck: planks across, each a little different
y = -3.5
while y > -LEN - 0.3:
    w = rng.uniform(0.22, 0.3)
    box('board', rng.uniform(-0.03, 0.03), y - w / 2, DECK + 0.02, HALF_W * 2 + rng.uniform(-0.05, 0.1), w - 0.02, 0.06, rz=rng.uniform(-0.01, 0.01))
    y -= w
# mooring posts standing above the deck, and a ladder down at the head
for y in (-8.0, -18.0, -28.0, -LEN + 0.4):
    for sx in (-1, 1):
        post('pile', sx * (HALF_W + 0.05), y, mud(y) - 0.5, DECK + 0.9, 0.13)
for i in range(6):
    box('board', 0.0, -LEN - 0.35, DECK - 0.35 - i * 0.35, 0.7, 0.08, 0.06)
for sx in (-1, 1):
    beam_between('board', (sx * 0.4, -LEN - 0.38, DECK + 0.1), (sx * 0.4, -LEN - 0.38, DECK - 2.2), 0.04, 0.04, 6)
# rope coils on the deck
for (x, y) in ((-0.9, -9.0), (1.0, -19.2), (-1.0, -29.0)):
    for j in range(4):
        lathe('rope', [(0.18, 0.0), (0.28, 0.0), (0.28, 0.04), (0.18, 0.04)], x, y, DECK + 0.05 + j * 0.04, 12)


# ------------------------------------------------------------------ the warehouses: raised stores in a row
def store(cx, cy, w=4.0, d=4.0, floor=1.5):
    xs = [cx - w / 2, cx, cx + w / 2]
    ys = [cy - d / 2, cy, cy + d / 2]
    for x in xs:
        for y in ys:
            post('post', x, y, -0.3, floor + (2.0 if (x == cx and y in (ys[0], ys[2])) else 1.8), 0.13)
            # a rat guard: a wooden collar under the floor
            cyl('board', x, y, floor - 0.45, floor - 0.38, 0.3, 0.3, 10)
    for y in ys:
        beam_between('post', (xs[0] - 0.2, y, floor - 0.1), (xs[-1] + 0.2, y, floor - 0.1), 0.1, 0.1, 8)
    box('board', cx, cy, floor + 0.02, w + 0.3, d + 0.3, 0.1)
    # walls of upright planks, a door on the side facing the quay (-Y)
    for (y, side) in ((cy - d / 2, -1), (cy + d / 2, 1)):
        x = cx - w / 2
        while x < cx + w / 2 - 0.01:
            pw = min(0.3, cx + w / 2 - x)
            if not (side == -1 and abs(x + pw / 2 - cx) < 0.55):
                box('board', x + pw / 2, y, floor + 0.95, pw - 0.015, 0.08, 1.8)
            x += pw
    for x in (cx - w / 2, cx + w / 2):
        y = cy - d / 2
        while y < cy + d / 2 - 0.01:
            pw = min(0.3, cy + d / 2 - y)
            box('board', x, y + pw / 2, floor + 0.95, 0.08, pw - 0.015, 1.8)
            y += pw
    box('hole', cx, cy - d / 2 - 0.01, floor + 0.85, 1.0, 0.04, 1.55)
    # gables and a thatched roof, the ridge along X
    eave, ridge = floor + 1.85, floor + 3.6
    o = 0.6
    for x in (cx - w / 2, cx + w / 2):
        bkit.extrude_profile('board', [(-d / 2, 0), (d / 2, 0), (0, ridge - eave)], 0.08, (x, cy, eave), rz=math.pi / 2)
    bkit.thatch_slope('thatch', (cx - w / 2 - o, cy - d / 2 - o, eave - 0.25), (cx + w / 2 + o, cy - d / 2 - o, eave - 0.25),
                      (cx + w / 2 + o, cy, ridge), (cx - w / 2 - o, cy, ridge), layers=4, thick=0.2, seg=10, rng=rng)
    bkit.thatch_slope('thatch', (cx + w / 2 + o, cy + d / 2 + o, eave - 0.25), (cx - w / 2 - o, cy + d / 2 + o, eave - 0.25),
                      (cx - w / 2 - o, cy, ridge), (cx + w / 2 + o, cy, ridge), layers=4, thick=0.2, seg=10, rng=rng)
    beam_between('thatch', (cx - w / 2 - o - 0.1, cy, ridge + 0.1), (cx + w / 2 + o + 0.1, cy, ridge + 0.1), 0.16, 0.16, 10)
    # a notched log for a ladder, leaning up to the door
    beam_between('post', (cx + 0.1, cy - d / 2 - 1.5, 0.0), (cx, cy - d / 2 - 0.15, floor + 0.05), 0.12, 0.11, 8)
    for k in range(4):
        t = (k + 0.6) / 5
        box('hole', cx + 0.1 - 0.1 * t, cy - d / 2 - 1.5 + 1.35 * t - 0.09, t * (floor + 0.05) + 0.08, 0.2, 0.05, 0.05, rx=0.8)


STORES = [(-27.0, 13.0), (-19.0, 13.5), (-11.0, 13.0), (11.0, 13.0), (19.0, 13.5)]
for (x, y) in STORES:
    store(x, y)


# ------------------------------------------------------------------ the cargo on the quay
def jar(x, y, h, r, z=0.0):
    """A big round-bottomed storage jar sitting in a straw ring, its mouth stopped with straw."""
    lathe('clay', [(0.0, 0.0), (r * 0.5, 0.03), (r * 0.9, h * 0.18), (r, h * 0.45), (r * 0.88, h * 0.72), (r * 0.5, h * 0.88),
                   (r * 0.42, h * 0.93), (r * 0.48, h), (r * 0.36, h), (0.0, h * 0.97)], x, y, z + 0.06, 16, a0=rng.random())
    lathe('straw', [(r * 0.35, 0.0), (r * 0.62, 0.0), (r * 0.62, 0.1), (r * 0.35, 0.1)], x, y, z, 10)
    lathe('straw', [(0.0, h * 0.97), (r * 0.4, h * 0.97), (r * 0.3, h * 1.05), (0.0, h * 1.07)], x, y, z + 0.06, 8)


def ingots(x, y, z, rz=0.0, n=10):
    """A bundle of iron ingots (덩이쇠): flat plates waisted at the middle, tied with straw rope."""
    ca, sa = math.cos(rz), math.sin(rz)
    for i in range(n):
        dz = i * 0.014
        jx, jy = rng.uniform(-0.005, 0.005), rng.uniform(-0.005, 0.005)
        # two halves flaring from a waist
        for sgn in (-1, 1):
            box('iron', x + jx + ca * sgn * 0.08, y + jy + sa * sgn * 0.08, z + dz + 0.006, 0.17, 0.1, 0.012, rz=rz + sgn * 0.12)
    for s in (-0.09, 0.09):
        cyl('rope', x + ca * s, y + sa * s, z - 0.005, z + n * 0.014 + 0.01, 0.07, 0.07, 8)


# jars by the head of the ramp
for (x, y, h) in ((3.0, 2.0, 0.85), (3.8, 2.4, 0.8), (4.6, 2.0, 0.9), (3.4, 3.0, 0.75), (4.3, 3.2, 0.85), (5.4, 2.6, 0.7)):
    jar(x, y, h, h * 0.5)
# small long-necked jars in a row
for i in range(6):
    x, y = 6.3 + i * 0.36, 1.8
    lathe('clay', [(0.0, 0.0), (0.1, 0.02), (0.15, 0.12), (0.14, 0.22), (0.06, 0.3), (0.05, 0.42), (0.075, 0.46), (0.0, 0.46)], x, y, 0.0, 12)
# the ingots stacked crosswise on a timber skid, and more bundles waiting
box('wood', -4.5, 2.6, 0.06, 1.4, 0.18, 0.12)
box('wood', -4.5, 3.4, 0.06, 1.4, 0.18, 0.12)
for layer in range(4):
    for j in range(4):
        if layer % 2 == 0:
            ingots(-5.05 + j * 0.37, 3.0, 0.13 + layer * 0.17, rz=math.pi / 2)
        else:
            ingots(-4.5, 2.55 + j * 0.3, 0.13 + layer * 0.17, rz=0.0)
for j in range(5):
    ingots(-3.2 + rng.uniform(-0.05, 0.05), 2.4 + j * 0.3, 0.0, rz=rng.uniform(-0.2, 0.2))
# bolts of hemp cloth on a mat
box('straw', -7.4, 3.0, 0.01, 1.6, 1.2, 0.02)
for i in range(6):
    r = 0.09
    x = -7.9 + (i % 3) * 0.48
    y = 2.75 + (i // 3) * 0.5
    beam_between('cloth', (x - 0.0, y - 0.2, 0.1 + r), (x, y + 0.2, 0.1 + r), r, r, 12)
for i in range(2):
    beam_between('cloth', (-7.65 + i * 0.48, 2.75, 0.4), (-7.65 + i * 0.48, 3.25, 0.4), 0.09, 0.09, 12)
# straw bags of grain (one seok each, as the Haman tags count them), lying in a stack
for i in range(9):
    x = 8.0 + (i % 3) * 0.6
    y = 3.6 + (i // 3 % 2) * 0.0
    z = 0.26 if i < 6 else 0.72
    yy = 3.3 + (i // 3) * 0.75 if i < 6 else 3.68
    beam_between('straw', (x, yy - 0.36, z), (x, yy + 0.36, z), 0.27, 0.27, 10)
# a steelyard hung from a tripod, a stone weight on its arm
TX, TY = 0.8, 4.6
for a in (0.3, 2.4, 4.5):
    beam_between('post', (TX + math.cos(a) * 0.9, TY + math.sin(a) * 0.9, 0.0), (TX, TY, 2.3), 0.05, 0.05, 6)
beam_between('rope', (TX, TY, 2.3), (TX, TY, 1.55), 0.01, 0.01, 4)
beam_between('wood', (TX - 0.35, TY, 1.5), (TX + 0.9, TY, 1.56), 0.025, 0.02, 6)
beam_between('rope', (TX - 0.3, TY, 1.5), (TX - 0.3, TY, 1.05), 0.008, 0.008, 4)
box('wood', TX - 0.3, TY, 1.0, 0.36, 0.36, 0.05)
beam_between('rope', (TX + 0.7, TY, 1.55), (TX + 0.7, TY, 1.35), 0.008, 0.008, 4)
lathe('stone', [(0.0, 0.0), (0.06, 0.0), (0.07, 0.06), (0.05, 0.12), (0.0, 0.13)], TX + 0.7, TY, 1.22, 6)
# timber for ship repairs, and a hull plank laid by on the bank
for i in range(6):
    beam_between('wood', (14.0, 2.5 + i * 0.32, 0.15 + (i % 2) * 0.28), (20.0, 2.5 + i * 0.32, 0.15 + (i % 2) * 0.28), 0.14, 0.14, 8)
box('board', 17.0, 5.0, 0.1, 7.0, 0.5, 0.08, rz=0.05)

# ------------------------------------------------------------------ materials
bkit.thatch(M, 'thatch')
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'pile', (0.08, 0.06, 0.04), (0.18, 0.13, 0.08), axis='Z', grain_scale=1.3)
bkit.timber(M, 'board', (0.15, 0.1, 0.065), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'wood', (0.2, 0.14, 0.08), (0.38, 0.27, 0.16), axis='X')
nt, b = make(M, 'stone', 0.9)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 3, 5, c), [(0.3, (0.08, 0.075, 0.065)), (0.5, (0.14, 0.125, 0.1)), (0.7, (0.2, 0.18, 0.15)), (0.85, (0.13, 0.13, 0.11))]), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 9, 6, c), 0.8, 0.03)
bkit.flat(M, 'hole', (0.012, 0.01, 0.009))
nt, b = make(M, 'straw', 0.95)
link(nt, ramp(nt, noise(nt, 40, 3, coord(nt)), [(0.3, (0.38, 0.3, 0.15)), (0.7, (0.55, 0.45, 0.25))]), b.inputs['Base Color'])
nt, b = make(M, 'rope', 0.95)
link(nt, ramp(nt, noise(nt, 60, 3, coord(nt)), [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'clay', 0.75)
link(nt, ramp(nt, noise(nt, 5, 4, coord(nt)), [(0.3, (0.16, 0.16, 0.17)), (0.7, (0.25, 0.25, 0.26))]), b.inputs['Base Color'])
nt, b = make(M, 'iron', 0.6)
b.inputs['Metallic'].default_value = 0.6
link(nt, ramp(nt, noise(nt, 12, 4, coord(nt)), [(0.3, (0.07, 0.065, 0.06)), (0.7, (0.14, 0.12, 0.1))]), b.inputs['Base Color'])
nt, b = make(M, 'cloth', 0.95)
link(nt, ramp(nt, noise(nt, 30, 3, coord(nt)), [(0.3, (0.6, 0.55, 0.44)), (0.7, (0.7, 0.65, 0.53))]), b.inputs['Base Color'])
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((34, -46, 16), (0, -8, -0.5), 30), ((6, -6, 1.7), (-4, 3, 0.4), 34), ((-3, -40, 1.2), (0, -4, 0.0), 32))
SIZES = {'thatch': 1.0, 'post': 0.5, 'pile': 0.5, 'board': 0.25, 'wood': 0.125, 'stone': 0.5, 'hole': 0.03125, 'straw': 0.25,
         'rope': 0.03125, 'clay': 0.125, 'iron': 0.0625, 'cloth': 0.0625}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=None, pbr=True)
