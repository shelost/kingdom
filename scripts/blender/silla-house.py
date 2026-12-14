"""
The town houses of Silla's capital, for every site whose Town the stage fills with unit boxes: a tiled house
(기와집) and a thatched house (초가), each at the footprint the stage gives a town house (11.5 × 6.5 m, 4.2 m
"high" in the Town's own unit), so `glbHouses` (src/lib/stage/glbWall.ts) can stand them in for the code's
blocks near the camera with scale (w / 11.5, h / 4.2, d / 6.5).

    ~/blender/blender -b --python scripts/blender/silla-house.py -- static/models/scenes/silla-house-tile.glb \
        [--thatch] [--far] [--preview <png>] [--quick] [--size 1024]

--far makes the same house in a few hundred triangles (silla-house-tile-far.glb, silla-house-thatch-far.glb),
which the stage stands in the wards beyond the near ones (src/lib/stage/build/houses.ts).

Z up; the front (the door) toward -Y, which is the stage's +z; origin at the middle of the footprint on the ground.
The footing runs 1.4 m below the ground so a house on a slope does not hang.

RECORD
- Samguk Sagi, Miscellaneous Treatises (屋舍): Silla's house rules by bone rank limit a room's length and
  breadth (24 cheok for a true-bone, 15 for a commoner), forbid Tang tiles, flying eaves, carved ridge
  ornaments and gold, silver or five-colour paint below the royal house. So: no brackets, no chimi, bare timber.
- Samguk Yusa (Heongang's reign): in the capital "not one thatched house" stood within the walls and eaves
  touched eaves. Tile for the capital's wards, thatch for the villages outside and for earlier years.
- House-shaped vessels of Silla and Gaya (가형토기): gabled and hip-and-gable roofs, plank doors, raised floors.
READING
- Tiled house: a low dressed-stone platform, square posts on pad stones, plastered walls with a waist rail,
  a pair of plank doors and bar windows (살창), a low hip-and-gable roof of grey tile.
- Thatched house: clay walls on a rubble footing, posts showing in the wall, one plank door, a hipped roof of
  rice straw in courses with a straw roll on the ridge.
INVENTION: the three-bay plan, timber sizes and colours.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import scenehall as hk  # noqa: E402
from bkit import box, beam_between, lathe  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
THATCH = '--thatch' in sys.argv
FAR = '--far' in sys.argv      # the same house in a few hundred triangles, for the wards beyond the near ones
bkit.reset()
rnd = random.Random(5)
random.seed(5)

W, D = 11.5, 6.5           # the Town's footprint for a house (its unit box × w, d)
CW, CD = (10.0, 5.2) if THATCH else (W - 0.1, D - 0.1)
if not FAR:
    box('core', 0, 0, -0.72, CW, CD, 1.4)



def far_roof(pw, pd, eave, over, rh, gable):
    """The tiled roof's shape alone: the rows of tiles are in the 'roofX' and 'roofY' colours (bands across the
    front and back slopes, and across the end slopes)."""
    EHW, EHD = pw / 2 + over, pd / 2 + over
    GD = gable * EHD
    XG = EHW - GD

    def z(x, y, d):
        u = min(1.0, d / EHD)
        return eave + rh * u ** 1.3 + 0.5 * ((abs(x) / EHW) * (abs(y) / EHD)) ** 3 * (1 - u) ** 0.5

    for sy in (-1, 1):
        rows = []
        for d in (0.0, GD * 0.5, GD, (GD + EHD) / 2, EHD):
            hw = EHW - min(d, GD)
            rows.append([(sv * hw, sy * (EHD - d), z(sv * hw, EHD - d, d)) for sv in (-1, -0.8, -0.4, 0, 0.4, 0.8, 1)])
        bkit.grid_surface('roofX', rows if sy < 0 else [list(reversed(r)) for r in rows])
    for sx in (-1, 1):
        rows = []
        for d in (0.0, GD * 0.5, GD):
            hd = EHD - d
            rows.append([(sx * (EHW - d), sv * hd, z(EHW - d, sv * hd, d)) for sv in (-1, -0.7, 0, 0.7, 1)])
        bkit.grid_surface('roofY', rows if sx > 0 else [list(reversed(r)) for r in rows])
        yb = EHD - GD
        top = [(sx * XG, sv * yb, z(XG, sv * yb, EHD - abs(sv) * yb)) for sv in (-1, -0.5, 0, 0.5, 1)]
        bot = [(sx * XG, sv * yb, z(XG, yb, GD)) for sv in (-1, -0.5, 0, 0.5, 1)]
        bkit.grid_surface('plaster', [bot, top] if sx > 0 else [top, bot], smooth=False)
    box('ridge', 0, 0, eave + rh + 0.12, 2 * XG + 0.3, 0.42, 0.34)
    box('soffit', 0, 0, eave - 0.1, 2 * EHW - 0.1, 2 * EHD - 0.1, 0.06)
    return eave + rh + 0.3


if FAR and not THATCH:
    FL, PW, PD, COLH = 0.4, 9.9, 4.9, 2.35
    CT = FL + 0.12 + COLH
    box('stone', 0, 0, FL / 2 - 0.3, W, D, FL + 0.6)
    box('stone', 0, -D / 2 - 0.3, 0.1, 2.4, 0.6, 0.2)
    box('plaster', 0, 0, (FL + CT) / 2, PW, PD, CT - FL)
    for x in (-PW / 2, -1.85, 1.85, PW / 2):
        for y in (-PD / 2, PD / 2):
            box('lacquer', x, y, (FL + CT) / 2, 0.24, 0.24, CT - FL)
    for y in (-PD / 2, PD / 2):
        box('lacquer', 0, y, CT - 0.13, PW + 0.5, 0.22, 0.26)
        box('lacquer', 0, y, FL + 1.0, PW, 0.2, 0.16)
    box('door', 0, -PD / 2 - 0.06, FL + 1.05, 1.9, 0.1, 2.0)
    for x in (-3.4, 3.4):
        box('door', x, -PD / 2 - 0.06, FL + 1.55, 1.5, 0.1, 0.8)
    ridge = far_roof(PW, PD, CT + 0.25, 1.25, 2.0, 0.5)
    M = hk.materials('silla')
    bkit.timber(M, 'lacquer', (0.17, 0.11, 0.07), (0.3, 0.2, 0.12))
    for nm, axis in (('roofX', 'X'), ('roofY', 'Y')):
        nt, b = bkit.make(M, nm, 0.75)
        c = bkit.coord(nt)
        col = bkit.ramp(nt, bkit.wave(nt, 0.8, 0.0, 0.0, c, axis), [(0.2, (0.045, 0.045, 0.045)), (0.55, (0.105, 0.105, 0.105)), (0.8, (0.14, 0.14, 0.135))])
        col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 0.6, 4, c), [(0.4, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, (0.13, 0.14, 0.1))
        bkit.link(nt, col, b.inputs['Base Color'])
    M = {k: M[k] for k in ('stone', 'plaster', 'lacquer', 'door', 'roofX', 'roofY', 'ridge', 'soffit')}
    SIZES = {'stone': 0.25, 'plaster': 0.25, 'lacquer': 0.125, 'door': 0.0625, 'roofX': 0.5, 'roofY': 0.25, 'ridge': 0.0625, 'soffit': 0.0625}
    BEVELS = {}
elif FAR:
    PW, PD, WH = 9.6, 4.8, 2.15
    HW, HD = PW / 2, PD / 2
    box('stone', 0, 0, -0.1, PW + 0.5, PD + 0.5, 0.76)
    box('clay', 0, 0, 0.28 + WH / 2, PW, PD, WH)
    for x in (-HW, -HW / 3 - 0.3, HW / 3 + 0.3, HW):
        for y in (-HD, HD):
            box('wood', x, y, 0.28 + WH / 2, 0.22, 0.4, WH)
    box('door', 0.06, -HD - 0.04, 0.28 + (WH - 0.4) / 2, 1.05, 0.1, WH - 0.46)
    for wx in (-HW * 0.62, HW * 0.62):
        box('door', wx, -HD - 0.04, 1.62, 0.9, 0.1, 0.62)
    O = 1.05
    EZ, RZ, RX = 0.28 + WH + 0.05, 0.28 + WH + 2.3, HW - 2.3
    EX, EY = HW + O, HD + O
    mid = lambda p_, q_, lift=0.0: tuple((u + v) / 2 + (lift if k == 2 else 0) for k, (u, v) in enumerate(zip(p_, q_)))  # noqa: E731
    for sy in (-1, 1):
        e = [(-EX, sy * EY, EZ), (-EX / 2, sy * EY, EZ), (0, sy * EY, EZ), (EX / 2, sy * EY, EZ), (EX, sy * EY, EZ)]
        t = [(-RX, 0, RZ), (-RX / 2, 0, RZ), (0, 0, RZ), (RX / 2, 0, RZ), (RX, 0, RZ)]
        m_ = [mid(a_, b_, 0.22) for a_, b_ in zip(e, t)]
        rows = [e, m_, t]
        bkit.grid_surface('thatch', rows if sy < 0 else [list(reversed(r)) for r in rows])
    for sx in (-1, 1):
        e = [(sx * EX, -EY, EZ), (sx * EX, 0, EZ), (sx * EX, EY, EZ)]
        t = [(sx * RX, 0, RZ)] * 3
        m_ = [mid(a_, b_, 0.22) for a_, b_ in zip(e, t)]
        rows = [e, m_, t]
        bkit.grid_surface('thatch', rows if sx > 0 else [list(reversed(r)) for r in rows])
    box('thatch', 0, 0, EZ - 0.12, 2 * EX, 2 * EY, 0.3)
    box('thatch', 0, 0, RZ + 0.1, 2 * RX + 1.0, 0.6, 0.5)
    ridge = RZ + 0.6
    M = {}
    bkit.dressed_stone(M, 'stone', tint=(0.33, 0.31, 0.27), pieces=False)
    bkit.plaster(M, 'clay', lo=(0.47, 0.36, 0.23), hi=(0.6, 0.47, 0.31), stain=(0.3, 0.23, 0.15), grime=(0.2, 1.1))
    bkit.timber(M, 'wood', (0.17, 0.115, 0.07), (0.31, 0.21, 0.13))
    bkit.timber(M, 'door', (0.07, 0.05, 0.035), (0.14, 0.095, 0.06))
    bkit.thatch(M, 'thatch')
    SIZES = {'stone': 0.125, 'clay': 0.25, 'wood': 0.125, 'door': 0.0625, 'thatch': 0.5}
    BEVELS = {}
elif not THATCH:
    FL = 0.4
    hk.platform_frame(W / 2, D / 2, 0.0, FL)
    hk.paving(W / 2, D / 2, FL, rnd)
    hk.steps('s', W / 2, D / 2, 0.0, FL, 2.4)
    BAYS, DEPTH = [3.1, 3.7, 3.1], [2.45, 2.45]
    PW, PD = sum(BAYS), sum(DEPTH)
    XS = [-PW / 2 + sum(BAYS[:i]) for i in range(len(BAYS) + 1)]
    YS = [-PD / 2 + sum(DEPTH[:i]) for i in range(len(DEPTH) + 1)]
    COLH = 2.35
    CT = FL + 0.12 + COLH
    for i, x in enumerate(XS):
        for j, y in enumerate(YS):
            if i in (0, len(XS) - 1) or j in (0, len(YS) - 1):
                box('paving', x, y, FL + 0.06, 0.46, 0.46, 0.12)
                box('lacquer', x, y, FL + 0.12 + COLH / 2, 0.21, 0.21, COLH)
    for y in (YS[0], YS[-1]):
        box('lacquer', 0, y, CT - 0.13, PW + 0.5, 0.2, 0.26)
    for x in XS:
        box('lacquer', x, 0, CT - 0.13, 0.2, PD + 0.5, 0.26)
    faces = {'s': ['window', 'door', 'window'], 'n': ['wall', 'window', 'wall'], 'w': ['wall', 'wall'], 'e': ['wall', 'window']}
    for side, line, axis, cuts in (('s', YS[0], 'x', XS), ('n', YS[-1], 'x', XS), ('w', XS[0], 'y', YS), ('e', XS[-1], 'y', YS)):
        for k, (a, b_) in enumerate(zip(cuts, cuts[1:])):
            hk.face_fill(faces[side][k], a, b_, line, axis, FL, CT + 0.28, rnd)
    # the roof sits straight on the wall plate (no bracket sets): the kit's eave is 1 m over its `br`
    ridge = hk.roof(PW, PD, CT - 0.75, over=1.25, rh=2.0, gable=0.5, tp=0.4, seg=1.5, chimi_h=0.3)
    M = hk.materials('silla')
    # bare timber, not the palace's red: the house rules keep paint for the king
    bkit.timber(M, 'lacquer', (0.17, 0.11, 0.07), (0.3, 0.2, 0.12))
    bkit.timber(M, 'rafter', (0.16, 0.105, 0.065), (0.27, 0.18, 0.11), axis='Y')
    bkit.timber(M, 'lattice', (0.15, 0.1, 0.06), (0.25, 0.17, 0.1))
    SIZES, BEVELS = dict(hk.SIZES), {'stone': 0.02, 'lacquer': 0.01}
    SIZES.update({'roofSurface': 0.5, 'tile': 0.5, 'stone': 0.25, 'paving': 0.25, 'lacquer': 0.25, 'rafter': 0.25, 'plaster': 0.25,
                  'door': 0.125, 'iron': 0.0625, 'soffit': 0.125, 'endTile': 0.125, 'ridge': 0.125, 'chimi': 0.0625, 'lattice': 0.125})
else:
    PW, PD, WH = 9.6, 4.8, 2.15
    HW, HD = PW / 2, PD / 2
    box('stone', 0, 0, 0.14, PW + 0.5, PD + 0.5, 0.28)            # rubble footing
    T = 0.3
    DOOR = 1.15
    # clay walls, the front one in two lengths either side of the door
    for sy in (-1, 1):
        if sy < 0:
            lw = HW - DOOR / 2
            for sx in (-1, 1):
                box('clay', sx * (DOOR / 2 + lw / 2), -HD, 0.28 + WH / 2, lw, T, WH)
            box('clay', 0, -HD, 0.28 + WH - 0.2, DOOR, T, 0.4)
        else:
            box('clay', 0, HD, 0.28 + WH / 2, PW, T, WH)
    for sx in (-1, 1):
        box('clay', sx * HW, 0, 0.28 + WH / 2, T, PD, WH)
    # posts showing in the wall, a wall plate, the door and two small bar windows
    for x in (-HW, -HW / 3 - 0.3, HW / 3 + 0.3, HW):
        for y in (-HD, HD):
            box('wood', x, y, 0.28 + WH / 2, 0.2, T + 0.06, WH)
    for x in (-DOOR / 2 - 0.08, DOOR / 2 + 0.08):
        box('wood', x, -HD, 0.28 + (WH - 0.4) / 2, 0.14, T + 0.08, WH - 0.4)
    for y in (-HD, HD):
        box('wood', 0, y, 0.28 + WH + 0.08, PW + 0.5, 0.22, 0.18)
    for x in (-HW, HW):
        box('wood', x, 0, 0.28 + WH + 0.08, 0.22, PD + 0.5, 0.18)
    box('door', 0.06, -HD - 0.05, 0.28 + (WH - 0.4) / 2, DOOR - 0.12, 0.06, WH - 0.46)
    for z in (0.75, 1.6):
        box('wood', 0.06, -HD - 0.09, z, DOOR - 0.16, 0.04, 0.08)
    box('stone', 0, -HD - 0.55, 0.12, 1.5, 0.7, 0.24)              # a door stone
    for wx in (-HW * 0.62, HW * 0.62):
        box('door', wx, -HD - 0.02, 1.62, 0.9, T, 0.62)            # the dark of the opening
        for k in range(6):
            box('wood', wx - 0.36 + k * 0.144, -HD - 0.12, 1.62, 0.045, 0.06, 0.62)
        for z in (1.28, 1.96):
            box('wood', wx, -HD - 0.12, z, 1.02, 0.1, 0.07)
    # the roof: straw in courses, hipped, a straw roll on the ridge; poles under the eave
    O = 1.05
    EZ, RZ, RX = 0.28 + WH + 0.05, 0.28 + WH + 2.3, HW - 2.3
    a, b_ = (-HW - O, -HD - O, EZ), (HW + O, -HD - O, EZ)
    c, d = (HW + O, HD + O, EZ), (-HW - O, HD + O, EZ)
    r0, r1 = (-RX, 0, RZ), (RX, 0, RZ)
    bkit.thatch_slope('thatch', a, b_, r1, r0, layers=7, thick=0.3, seg=22, rng=rnd, under='under')
    bkit.thatch_slope('thatch', c, d, r0, r1, layers=7, thick=0.3, seg=22, rng=rnd, under='under')
    bkit.thatch_slope('thatch', b_, c, r1, r1, layers=7, thick=0.3, seg=12, rng=rnd, under='under')
    bkit.thatch_slope('thatch', d, a, r0, r0, layers=7, thick=0.3, seg=12, rng=rnd, under='under')
    beam_between('thatch', (-RX - 0.5, 0, RZ + 0.3), (RX + 0.5, 0, RZ + 0.3), 0.3, 0.3, 10)
    for sx in (-1, 1):
        for sy in (-1, 1):
            beam_between('thatch', (sx * (RX + 0.2), 0, RZ + 0.22), (sx * (HW + O - 0.1), sy * (HD + O - 0.1), EZ + 0.3), 0.2, 0.17, 8)
    n = int(2 * (HW + O) / 0.55)
    for i in range(n + 1):
        x = -HW - O + 0.25 + i * (2 * (HW + O) - 0.5) / n
        for sy in (-1, 1):
            beam_between('wood', (x * 0.8, sy * (HD - 0.3), EZ + 0.55), (x, sy * (HD + O - 0.08), EZ - 0.03), 0.05, 0.045, 5)
    n = int(2 * (HD + O) / 0.55)
    for i in range(n + 1):
        y = -HD - O + 0.25 + i * (2 * (HD + O) - 0.5) / n
        for sx in (-1, 1):
            beam_between('wood', (sx * (HW - 0.3), y * 0.7, EZ + 0.55), (sx * (HW + O - 0.08), y, EZ - 0.03), 0.05, 0.045, 5)
    # the yard's own things against the walls: split firewood under the east eave, two jars by the door
    for row in range(4):
        for k in range(9 - row):
            y = -1.6 + (k + row * 0.5) * 0.36
            beam_between('wood', (HW + 0.22, y, 0.42 + row * 0.3), (HW + 0.95, y + rnd.uniform(-0.04, 0.04), 0.42 + row * 0.3), 0.15, 0.14, 6)
    for jx, js in ((-1.75, 1.0), (-2.5, 0.72)):
        lathe('jar', [(0.0, 0.0), (0.2 * js, 0.0), (0.38 * js, 0.3 * js), (0.4 * js, 0.62 * js), (0.24 * js, 0.9 * js), (0.27 * js, 0.98 * js), (0.0, 0.98 * js)],
              jx, -HD - 0.75, 0.0, seg=12)
    ridge = RZ + 0.6
    M = {}
    bkit.dressed_stone(M, 'stone', tint=(0.33, 0.31, 0.27), pieces=False)
    bkit.dressed_stone(M, 'core', tint=(0.3, 0.28, 0.25), pieces=False)
    bkit.plaster(M, 'clay', lo=(0.47, 0.36, 0.23), hi=(0.6, 0.47, 0.31), stain=(0.3, 0.23, 0.15), grime=(0.2, 1.1))
    bkit.timber(M, 'wood', (0.17, 0.115, 0.07), (0.31, 0.21, 0.13))
    bkit.timber(M, 'door', (0.07, 0.05, 0.035), (0.14, 0.095, 0.06))
    bkit.thatch(M, 'thatch')
    bkit.plaster(M, 'jar', lo=(0.1, 0.07, 0.055), hi=(0.2, 0.13, 0.09), stain=(0.06, 0.05, 0.04))
    bkit.timber(M, 'under', (0.2, 0.15, 0.08), (0.36, 0.27, 0.14), axis='Y')
    SIZES = {'stone': 0.25, 'core': 0.125, 'clay': 0.5, 'wood': 0.25, 'door': 0.125, 'thatch': 1.0, 'under': 0.25, 'jar': 0.125}
    BEVELS = {'wood': 0.012, 'clay': 0.03}

print('[silla-house]', 'thatch' if THATCH else 'tile', 'ridge', round(ridge, 2))
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=0.8, bevels=BEVELS,
            views=(((-13, -15, 5.5), (0, 0, 2.2), 32), ((3, -9, 1.7), (0, -2, 1.9), 28), ((12, 12, 9), (0, 0, 2), 32)))
