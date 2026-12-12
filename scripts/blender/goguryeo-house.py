"""
A Goguryeo commoner's house (초가): thatch, clay walls, a heated bench inside and its chimney outside.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-house.py -- \
        static/models/stages/goguryeo-house.glb [--preview <png>] [--quick]

RECORD: the Old Book of Tang says of Goguryeo that the people roof their houses with thatch and only
temples, shrines, the palace and offices use tile, and that the poor dig long pits (長坑) and burn a fire
under them to keep warm in winter. Digs (Dongdaeja at Ji'an, Achasan's forts, Jeongneungsa) found the
flue it describes: an L-shaped bench of stone and clay (쪽구들) along the walls from the hearth, leading
out through the wall to a chimney that stands apart from the house. The kitchen and hearth of Anak
Tomb No. 3's mural are under the same roof as the rooms.
READING: timber posts with wattle-and-clay walls on a footing of field stones, the hipped shape of the
thatch, the barred window, the plank doors.
INVENTION: the measures (7.6 by 4.4 m), the firewood, the jars, the weight ropes on the roof.

Z is up. The front (doors) faces -Y; the chimney stands off the +X end. Origin: the middle of the
footprint on the ground.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between, sweep, stone_face  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(33)

W, D = 7.6, 4.4
HW, HD = W / 2, D / 2
FOOT = 0.38        # the stone footing
WALL = 2.05        # top of the wall plate
XS = [-HW, -HW + 2.4, -HW + 5.0, HW]      # bay lines: kitchen | room | room

# ------------------------------------------------------------------ footing of field stones
for (o, al, n, L) in (((-HW - 0.12, -HD - 0.12, -0.25), (1, 0, 0), (0, -1, 0), W + 0.24), ((HW + 0.12, HD + 0.12, -0.25), (-1, 0, 0), (0, 1, 0), W + 0.24),
                      ((HW + 0.12, -HD - 0.12, -0.25), (0, 1, 0), (1, 0, 0), D + 0.24), ((-HW - 0.12, HD + 0.12, -0.25), (0, -1, 0), (-1, 0, 0), D + 0.24)):
    stone_face('field', o, al, n, L, FOOT + 0.25, course=0.21, stone=(0.22, 0.5), rng=rng, rough=0.02, chamfer=0.035, bulge=0.04, skew=0.03, joint=0.02, back='mud')
box('mudtop', 0, 0, FOOT - 0.03, W + 0.2, D + 0.2, 0.06)
# ------------------------------------------------------------------ posts, plates, and clay walls between them
for x in XS:
    for y in (-HD, HD):
        beam_between('post', (x, y, FOOT - 0.02), (x + rng.uniform(-0.015, 0.015), y, WALL), 0.1, 0.088, 10)
for y in (-HD, HD):
    beam_between('beamx', (-HW - 0.25, y, WALL + 0.06), (HW + 0.25, y, WALL + 0.06), 0.095, 0.085, 10)
for x in XS:
    beam_between('beamy', (x, -HD - 0.25, WALL + 0.2), (x, HD + 0.25, WALL + 0.2), 0.1, 0.09, 10)


def wall_x(x0, x1, y, z0=FOOT, z1=WALL - 0.02):
    box('clay', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.15, z1 - z0)


def wall_y(x, y0, y1, z0=FOOT, z1=WALL - 0.02):
    box('clay', x, (y0 + y1) / 2, (z0 + z1) / 2, 0.15, y1 - y0, z1 - z0)


# back and sides whole
wall_x(-HW, HW, HD)
wall_y(-HW, -HD, HD)
wall_y(HW, -HD, HD)
# the gable-end triangles are under the hipped thatch, so the wall stops at the plate
# front: kitchen with a wide doorway, room one with a plank door, room two with a barred window
F = -HD
kd0, kd1 = XS[0] + 0.55, XS[0] + 1.75          # kitchen doorway
wall_x(XS[0], kd0, F)
wall_x(kd1, XS[1], F)
wall_x(kd0, kd1, F, WALL - 0.32, WALL - 0.02)
box('dark', (kd0 + kd1) / 2, F + 0.12, (FOOT + WALL - 0.32) / 2, kd1 - kd0, 0.02, WALL - 0.32 - FOOT)
for x in (kd0, kd1):
    box('frame', x, F, (FOOT + WALL - 0.3) / 2, 0.1, 0.19, WALL - 0.3 - FOOT)
box('frame', (kd0 + kd1) / 2, F, WALL - 0.3, kd1 - kd0 + 0.24, 0.19, 0.1)
box('frame', (kd0 + kd1) / 2, F, FOOT + 0.04, kd1 - kd0 + 0.1, 0.22, 0.1)
rd0, rd1 = XS[1] + 0.7, XS[1] + 1.55            # the room's door
wall_x(XS[1], rd0, F)
wall_x(rd1, XS[2], F)
wall_x(rd0, rd1, F, FOOT + 1.62, WALL - 0.02)
wall_x(rd0, rd1, F, FOOT, FOOT + 0.22)
for x in (rd0, rd1):
    box('frame', x, F, FOOT + 0.92, 0.09, 0.19, 1.5)
for z in (FOOT + 0.2, FOOT + 1.64):
    box('frame', (rd0 + rd1) / 2, F, z, rd1 - rd0 + 0.22, 0.19, 0.09)
for i in range(4):
    x = rd0 + 0.045 + (i + 0.5) * (rd1 - rd0 - 0.09) / 4
    box('door', x, F - 0.02, FOOT + 0.92, (rd1 - rd0 - 0.09) / 4 - 0.008, 0.035, 1.36)
for z in (FOOT + 0.45, FOOT + 1.4):
    box('frame', (rd0 + rd1) / 2, F - 0.05, z, rd1 - rd0 - 0.12, 0.03, 0.07)
w0, w1 = XS[2] + 0.8, XS[2] + 1.8               # the barred window
wz0, wz1 = FOOT + 0.95, FOOT + 1.45
wall_x(XS[2], w0, F)
wall_x(w1, XS[3], F)
wall_x(w0, w1, F, FOOT, wz0)
wall_x(w0, w1, F, wz1, WALL - 0.02)
box('dark', (w0 + w1) / 2, F + 0.1, (wz0 + wz1) / 2, w1 - w0, 0.02, wz1 - wz0)
for z in (wz0, wz1):
    box('frame', (w0 + w1) / 2, F, z, w1 - w0 + 0.16, 0.18, 0.07)
for x in (w0, w1):
    box('frame', x, F, (wz0 + wz1) / 2, 0.07, 0.18, wz1 - wz0)
for i in range(7):
    box('frame', w0 + (i + 1) * (w1 - w0) / 8, F - 0.02, (wz0 + wz1) / 2, 0.035, 0.035, wz1 - wz0, rz=math.pi / 4)
# a smoke hole high in the kitchen's end wall
box('dark', -HW - 0.08, 0.2, WALL - 0.45, 0.02, 0.5, 0.26)
for z in (WALL - 0.3, WALL - 0.6):
    box('frame', -HW - 0.02, 0.2, z, 0.19, 0.62, 0.06)

# ------------------------------------------------------------------ the roof: rafters to a short ridge, thatch hipped over all
OV = 0.8
EX, EY = HW + OV, HD + OV
EZ = WALL + 0.02
RIDGE_Z = WALL + 2.0
RX = HW - 1.9        # half the ridge length
beam_between('beamx', (-RX - 0.2, 0, RIDGE_Z - 0.2), (RX + 0.2, 0, RIDGE_Z - 0.2), 0.09, 0.08, 10)
for x in (-RX, RX):
    beam_between('post', (x, 0, WALL + 0.25), (x, 0, RIDGE_Z - 0.25), 0.07, 0.06, 8)
n = 17
for i in range(n):
    x = -RX + 2 * RX * i / (n - 1)
    xe = -EX + 0.25 + (2 * EX - 0.5) * i / (n - 1)
    for sy in (-1, 1):
        beam_between('rafter', (x, sy * 0.03, RIDGE_Z - 0.12), (xe, sy * (EY - 0.05), EZ + 0.02), 0.045, 0.038, 7)
for sx in (-1, 1):
    for i in range(9):
        y = -EY + 0.25 + (2 * EY - 0.5) * i / 8
        beam_between('rafter', (sx * RX, y * 0.05, RIDGE_Z - 0.14), (sx * (EX - 0.05), y, EZ + 0.02), 0.045, 0.038, 7)
A_, B_, C_, D_ = (-EX, -EY, EZ), (EX, -EY, EZ), (EX, EY, EZ), (-EX, EY, EZ)
R0, R1 = (-RX, 0, RIDGE_Z), (RX, 0, RIDGE_Z)
bkit.thatch_slope('thatch', A_, B_, R1, R0, layers=7, thick=0.26, seg=30, rng=rng, under='soffit')
bkit.thatch_slope('thatch', C_, D_, R0, R1, layers=7, thick=0.26, seg=30, rng=rng, under='soffit')
bkit.thatch_slope('thatch', B_, C_, R1, R1, layers=7, thick=0.26, seg=18, rng=rng, under='soffit')
bkit.thatch_slope('thatch', D_, A_, R0, R0, layers=7, thick=0.26, seg=18, rng=rng, under='soffit')
# the ridge roll and the hips' rolls
ring = [(math.cos(t) * 0.26, math.sin(t) * 0.17 + 0.05) for t in [math.pi * (-0.2 + 1.4 * i / 10) for i in range(11)]]
sweep('thatch', [Vector((-RX - 0.25 + (2 * RX + 0.5) * i / 12, 0, RIDGE_Z + 0.16 + rng.uniform(-0.015, 0.015))) for i in range(13)], (0, 1, 0), ring, caps=True)
for (e, r) in ((A_, R0), (B_, R1), (C_, R1), (D_, R0)):
    e, r = Vector(e), Vector(r)
    lat = (r - e).cross(Vector((0, 0, 1))).normalized()
    pts = [e.lerp(r, t) + Vector((0, 0, 0.2 + 0.05 * math.sin(t * 3))) for t in [i / 10 for i in range(11)]]
    sweep('thatch', pts, lat, [(math.cos(t) * 0.2, math.sin(t) * 0.1) for t in [math.pi * (-0.1 + 1.2 * i / 8) for i in range(9)]], caps=True)
# straw ropes over the thatch, tied to a pole under the eave
for sy in (-1, 1):
    for i in range(8):
        t = (i + 0.5) / 8
        xe = -EX + 2 * EX * t
        xr = -RX + 2 * RX * t
        pts = [Vector((xe + (xr - xe) * q, sy * EY * (1 - q), EZ + (RIDGE_Z - EZ) * q)) + Vector((0, sy * 0.1, 0.27)) * (1 if q > 0.02 else 0.4) for q in [k / 8 for k in range(9)]]
        sweep('rope', pts, (1, 0, 0), [(math.cos(a) * 0.014, math.sin(a) * 0.014) for a in [2 * math.pi * k / 5 for k in range(6)]])

# ------------------------------------------------------------------ the chimney, apart from the house, and the flue's hump to it
CX, CY = HW + 1.25, 0.9
prof = [(0.0, 0.0), (0.46, 0.0), (0.4, 0.5), (0.3, 1.5), (0.24, 2.5), (0.22, 2.9), (0.26, 2.95), (0.26, 3.02), (0.17, 3.02), (0.17, 2.7), (0.0, 2.7)]
lathe('chimney', prof, CX, CY, 0.0, 10, a0=0.3)
lathe('dark', [(0.0, 2.71), (0.168, 2.71)], CX, CY, 0.0, 10, a0=0.3)
pts = [Vector((HW + 0.05 + (CX - HW - 0.05) * t, CY, 0.2 + 0.1 * math.sin(t * math.pi))) for t in [i / 6 for i in range(7)]]
sweep('chimney', pts, (0, 1, 0), [(math.cos(t) * 0.3, math.sin(t) * 0.26 - 0.1) for t in [math.pi * i / 8 for i in range(9)]], caps=True)
for k in range(5):
    a = rng.random() * 6.28
    lathe('pad', [(0.0, 0.0), (0.16, 0.0), (0.18, 0.07), (0.1, 0.14), (0.0, 0.15)], CX + math.cos(a) * 0.5, CY + math.sin(a) * 0.5, -0.03, 7, a0=a)

# ------------------------------------------------------------------ the yard's things: firewood, jars, a step stone
for layer in range(4):
    for i in range(7 - layer):
        y = HD + 0.45 + layer * 0.0
        x = -HW + 0.4 + (i + layer * 0.5) * 0.19
        beam_between('firewood', (x, -HD - 0.62, FOOT - 0.3 + 0.1 + layer * 0.17), (x + rng.uniform(-0.03, 0.03), -HD - 0.14, FOOT - 0.3 + 0.1 + layer * 0.17), 0.085 * rng.uniform(0.8, 1.05), 0.08, 7)
JAR = [(0.0, 0.0), (0.2, 0.0), (0.27, 0.06), (0.4, 0.3), (0.44, 0.48), (0.4, 0.66), (0.28, 0.8), (0.2, 0.86), (0.19, 0.92), (0.25, 0.99), (0.235, 1.0), (0.165, 0.92), (0.0, 0.92)]
for (x, y, s) in ((HW - 0.7, -HD - 0.65, 0.8), (HW - 1.45, -HD - 0.55, 0.6), (HW - 0.2, -HD - 1.2, 0.55)):
    lathe('pot', [(r * s, h * s) for (r, h) in JAR], x, y, 0.0, 18)
vs = box('pad', (rd0 + rd1) / 2, F - 0.42, 0.1, 0.9, 0.45, 0.2)
# the ground it stands on
rows = []
for j in range(11):
    rows.append([(-6.2 + 12.6 * i / 14, -4.6 + 9.2 * j / 10, -0.01 + 0.015 * math.sin(i * 1.3 + j * 0.7)) for i in range(15)])
bkit.grid_surface('earth', rows)

# ------------------------------------------------------------------ materials
M = {}
bkit.dressed_stone(M, 'field', (0.3, 0.285, 0.25), grime=(-0.05, 0.3), lichen=0.7)
bkit.dressed_stone(M, 'pad', (0.33, 0.31, 0.275), pieces=False, grime=(-0.05, 0.15), lichen=0.4)
bkit.flat(M, 'mud', (0.07, 0.055, 0.04))
bkit.plaster(M, 'mudtop', (0.3, 0.24, 0.16), (0.4, 0.33, 0.23))
# clay daub over wattle: ochre, straw flecks, cracks, rain splash at the foot
nt, b = bkit.plaster(M, 'clay', (0.42, 0.33, 0.21), (0.56, 0.46, 0.31), stain=(0.25, 0.19, 0.12), grime=(FOOT - 0.1, FOOT + 0.55))
bkit.plaster(M, 'chimney', (0.33, 0.27, 0.19), (0.46, 0.38, 0.27), stain=(0.06, 0.05, 0.045))
for nm, ax in (('post', 'Z'), ('beamx', 'X'), ('beamy', 'Y'), ('frame', 'X'), ('door', 'Z'), ('rafter', 'Y'), ('firewood', 'Y')):
    bkit.timber(M, nm, (0.14, 0.095, 0.06), (0.3, 0.21, 0.13), axis=ax, wear=0.02 if nm in ('frame', 'door') else 0)
bkit.thatch(M, 'thatch')
bkit.flat(M, 'soffit', (0.11, 0.085, 0.05))
bkit.flat(M, 'dark', (0.015, 0.013, 0.011))
nt, b = make(M, 'rope', 0.95)
link(nt, ramp(nt, noise(nt, 60, 3, coord(nt)), [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.23))]), b.inputs['Base Color'])
nt, b = make(M, 'pot', 0.5)
c = coord(nt)
col = ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.07, 0.068, 0.066)), (0.7, (0.15, 0.14, 0.13))])
col = mix_rgb(nt, ramp(nt, noise(nt, 9, 6, c, 0.7), [(0.56, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))]), col, (0.3, 0.27, 0.22))
link(nt, col, b.inputs['Base Color'])
bkit.rough_map(nt, b, noise(nt, 12, 5, c), 0.38, 0.7)
nt, b = make(M, 'earth', 0.95)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 4, 7, c), [(0.3, (0.21, 0.17, 0.115)), (0.7, (0.33, 0.275, 0.19))]), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 14, 7, c, 0.7), 0.5, 0.02)

VIEWS = (((-8.5, -10.5, 4.2), (0.4, 0, 1.7), 35), ((3.2, -6.0, 1.6), (1.4, -1, 1.5), 30), ((10.5, 6.5, 5.5), (0.5, 0, 1.6), 35))
bkit.finish(OUT, M, {'thatch': 1, 'clay': 1, 'field': 0.5, 'earth': 0.5, 'post': 0.25, 'beamx': 0.25, 'beamy': 0.25, 'frame': 0.5, 'door': 0.25, 'rafter': 0.25,
                     'chimney': 0.5, 'pad': 0.25, 'firewood': 0.25, 'pot': 0.25, 'rope': 0.125, 'mudtop': 0.125, 'mud': 0.03125, 'soffit': 0.0625, 'dark': 0.03125},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.03, bevels={'frame': 0.008, 'door': 0.006, 'clay': 0.012, 'pad': 0.03}, pbr=True, pbr_scale=0.5)
