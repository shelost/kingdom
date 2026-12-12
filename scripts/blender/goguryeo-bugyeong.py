"""
A bugyeong (부경, 桴京): the small raised storehouse every Goguryeo household kept.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-bugyeong.py -- \
        static/models/stages/goguryeo-bugyeong.glb [--preview <png>] [--quick]

RECORD: the Sanguozhi (Wei, Dongyi) says Goguryeo had no great granaries; every house had its own small
store, called bugyeong. The murals of Deokheung-ri (408) and of Maxian'gou Tomb No. 1 at Ji'an paint a
store raised on posts; the Maxian'gou one has walls of logs laid crosswise at the corners (귀틀) under a
gabled roof. Farmhouses round Ji'an still keep raised maize cribs of the same shape.
READING: thatch on the roof (the Old Book of Tang gives tile only to temples, shrines, the palace and
offices), the notched-log ladder, the pad stones under the posts, the weight poles tied over the thatch.
INVENTION: the measures (3.6 by 2.7 m, the floor 1.35 m up), the plank door and its bolt.

Z is up. The door and ladder face -Y; the origin is the middle of the footprint on the ground.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between, sweep  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(21)

W, D = 3.6, 2.7           # log wall centre lines
HW, HD = W / 2, D / 2
POST = 1.35
LOG = 0.085               # wall log radius
TIERS = 9


def log_x(y, z, x0, x1, r=LOG, name='logx'):
    beam_between(name, (x0, y + rng.uniform(-0.008, 0.008), z), (x1, y + rng.uniform(-0.008, 0.008), z), r * rng.uniform(0.94, 1.06), r * rng.uniform(0.9, 1.02), 10)


def log_y(x, z, y0, y1, r=LOG, name='logy'):
    beam_between(name, (x + rng.uniform(-0.008, 0.008), y0, z), (x + rng.uniform(-0.008, 0.008), y1, z), r * rng.uniform(0.94, 1.06), r * rng.uniform(0.9, 1.02), 10)


# ------------------------------------------------------------------ pad stones and posts
for ix, x in enumerate((-HW + 0.12, 0.0, HW - 0.12)):
    for y in (-HD + 0.12, HD - 0.12):
        lathe('pad', [(0.0, -0.1), (0.3, -0.1), (0.33, 0.0), (0.3, 0.07), (0.2, 0.1), (0.0, 0.1)], x + rng.uniform(-0.03, 0.03), y, 0.0, 9, a0=rng.random())
        beam_between('post', (x, y, 0.08), (x + rng.uniform(-0.02, 0.02), y, POST), 0.125 * rng.uniform(0.95, 1.05), 0.105, 12)
# ------------------------------------------------------------------ the floor: sills on the posts, joists across, split-log decking
for y in (-HD + 0.12, HD - 0.12):
    log_x(y, POST + 0.1, -HW - 0.35, HW + 0.35, 0.11)
for i in range(7):
    x = -HW + 0.1 + i * (W - 0.2) / 6
    log_y(x, POST + 0.27, -HD - 0.3, HD + 0.3, 0.075)
FL = POST + 0.36
n = 14
for i in range(n):
    y = -HD - 0.1 + (i + 0.5) * (D + 0.2) / n
    box('plankx', 0, y, FL + 0.02, W + 0.5, (D + 0.2) / n - 0.012, 0.05 + rng.uniform(-0.006, 0.006))
FL += 0.045
# ------------------------------------------------------------------ the walls: logs crossed at the corners, the door in the front
DOOR_W, DOOR_T = 0.8, 6      # the door takes the lowest six tiers of the front
for t in range(TIERS):
    zx = FL + LOG + t * 2 * LOG * 0.94
    zy = zx + LOG * 0.94
    # back wall whole, front wall split by the door
    log_x(HD, zx, -HW - 0.26, HW + 0.26)
    if t < DOOR_T:
        log_x(-HD, zx, -HW - 0.26, -DOOR_W / 2 - 0.06)
        log_x(-HD, zx, DOOR_W / 2 + 0.06, HW + 0.26)
    else:
        log_x(-HD, zx, -HW - 0.26, HW + 0.26)
    for sx in (-1, 1):
        log_y(sx * HW, zy, -HD - 0.26, HD + 0.26)
WALL_TOP = FL + LOG + TIERS * 2 * LOG * 0.94
# door frame and a plank door with a sliding wooden bolt
dz0, dz1 = FL, FL + DOOR_T * 2 * LOG * 0.94 + 0.02
for sx in (-1, 1):
    box('post', sx * (DOOR_W / 2 + 0.01), -HD, (dz0 + dz1) / 2, 0.11, 0.2, dz1 - dz0)
box('plankx', 0, -HD, dz1 + 0.03, DOOR_W + 0.3, 0.2, 0.09)
for i in range(4):
    x = -DOOR_W / 2 + 0.05 + (i + 0.5) * (DOOR_W - 0.1) / 4
    box('door', x, -HD - 0.04, (dz0 + dz1) / 2, (DOOR_W - 0.1) / 4 - 0.008, 0.035, dz1 - dz0 - 0.03)
for z in (dz0 + 0.22, dz1 - 0.22):
    box('plankx', 0, -HD - 0.07, z, DOOR_W - 0.14, 0.03, 0.08)
box('plankx', 0.12, -HD - 0.1, (dz0 + dz1) / 2, 0.5, 0.035, 0.06)
for x in (-0.1, 0.36):
    box('post', x, -HD - 0.1, (dz0 + dz1) / 2, 0.05, 0.06, 0.13)
# ------------------------------------------------------------------ the gables: logs growing shorter, a ridge pole, purlins and rafters
RIDGE = WALL_TOP + 1.25
EAVE_Y = HD + 0.62
EAVE_Z = WALL_TOP - 0.16
slope = (RIDGE - EAVE_Z) / EAVE_Y
gt = 0
z = WALL_TOP + LOG * 0.94
while z < RIDGE - 0.22:
    half = (RIDGE - 0.12 - z) / slope
    for sx in (-1, 1):
        log_y(sx * HW, z, -half, half)
    if gt % 2 == 1:
        for sy in (-1, 1):
            log_x(sy * (half - 0.05), z + LOG * 0.9, -HW - 0.42, HW + 0.42, 0.07)
    z += 2 * LOG * 0.94
    gt += 1
log_x(0, RIDGE - 0.13, -HW - 0.5, HW + 0.5, 0.09)
for sy in (-1, 1):
    log_x(sy * HD, WALL_TOP + LOG * 0.6, -HW - 0.45, HW + 0.45, 0.085)
nr = 13
for i in range(nr):
    x = -HW - 0.4 + i * (W + 0.8) / (nr - 1)
    for sy in (-1, 1):
        beam_between('rafter', (x, sy * 0.02, RIDGE - 0.02), (x, sy * (EAVE_Y - 0.04), EAVE_Z + 0.03), 0.04, 0.035, 7)
# ------------------------------------------------------------------ the thatch, in courses, weighted with poles and straw rope
EX = HW + 0.62
for sy in (-1, 1):
    a = (-EX, sy * EAVE_Y, EAVE_Z + 0.03)
    b_ = (EX, sy * EAVE_Y, EAVE_Z + 0.03)
    c = (EX - 0.06, 0, RIDGE + 0.03)
    d = (-EX + 0.06, 0, RIDGE + 0.03)
    bkit.thatch_slope('thatch', a, b_, c, d, layers=6, thick=0.2, seg=22, rng=rng, under='soffit')
    # the gable edge of the thatch
    for sx in (-1, 1):
        p = part('thatch')
        vs = [p.bm.verts.new(Vector(q)) for q in ((sx * EX, sy * EAVE_Y, EAVE_Z + 0.03), (sx * EX, sy * EAVE_Y, EAVE_Z + 0.23), (sx * (EX - 0.06), 0, RIDGE + 0.2), (sx * (EX - 0.06), 0, RIDGE + 0.03))]
        f = p.bm.faces.new(vs)
        f.normal_update()
        if f.normal.x * sx < 0:
            f.normal_flip()
# the ridge roll
ring = [(math.cos(t) * 0.2, math.sin(t) * 0.13 + 0.02) for t in [math.pi * (-0.15 + 1.3 * i / 10) for i in range(11)]]
sweep('thatch', [Vector((-EX + 0.02 + (2 * EX - 0.04) * i / 12, 0, RIDGE + 0.13 + rng.uniform(-0.012, 0.012))) for i in range(13)], (0, 1, 0), ring, caps=True)
nrm = Vector((0, slope, 1)).normalized()
for sy in (-1, 1):
    nn = Vector((0, sy * nrm.y, nrm.z))
    for t in (0.3, 0.68):
        y = sy * EAVE_Y * (1 - t)
        zz = EAVE_Z + (RIDGE - EAVE_Z) * t
        base = Vector((0, y, zz)) + nn * 0.27
        beam_between('pole', base + Vector((-EX - 0.12, 0, 0)), base + Vector((EX + 0.12, 0, 0)), 0.028, 0.024, 7)
    for i in range(6):
        x = -EX + 0.3 + i * (2 * EX - 0.6) / 5
        pts = [Vector((x, sy * EAVE_Y * (1 - t), EAVE_Z + (RIDGE - EAVE_Z) * t)) + nn * (0.265 if 0.05 < t < 0.95 else 0.2) for t in [i_ / 8 for i_ in range(9)]]
        sweep('rope', pts, (1, 0, 0), [(math.cos(q) * 0.012, math.sin(q) * 0.012) for q in [2 * math.pi * k / 5 for k in range(6)]])
# ------------------------------------------------------------------ the ladder: one log with steps cut in it
top = Vector((0.0, -HD - 0.32, FL - 0.02))
foot = Vector((0.12, -HD - 1.25, 0.02))
beam_between('ladder', foot, top + (top - foot).normalized() * 0.15, 0.115, 0.1, 10)
dirn = (top - foot).normalized()
side = Vector((1, 0, 0))
upv = dirn.cross(side).normalized()
if upv.y > 0:
    upv = -upv
for k in range(5):
    c = foot + dirn * (0.28 + k * 0.3) + upv * 0.085
    # a step: a flat tread cut into the log, shown as a dark notch with a worn tread
    box('notch', c.x, c.y, c.z, 0.2, 0.13, 0.05, rx=0.0)
# a sack and a winnowing basket under the floor
lathe('sack', [(0.0, 0.0), (0.2, 0.0), (0.27, 0.12), (0.26, 0.4), (0.16, 0.52), (0.07, 0.55), (0.1, 0.62), (0.0, 0.6)], -0.9, 0.4, 0.0, 12)
lathe('sack', [(0.0, 0.0), (0.2, 0.0), (0.27, 0.12), (0.25, 0.36), (0.15, 0.47), (0.07, 0.5), (0.1, 0.57), (0.0, 0.55)], -0.4, 0.75, 0.0, 12, a0=0.3)

# ------------------------------------------------------------------ materials
M = {}
bkit.dressed_stone(M, 'pad', (0.34, 0.32, 0.28), pieces=False, grime=(-0.1, 0.12), lichen=0.5)
for nm, ax in (('logx', 'X'), ('logy', 'Y'), ('post', 'Z'), ('plankx', 'X'), ('door', 'Z'), ('ladder', 'Y'), ('rafter', 'Y'), ('pole', 'X')):
    bkit.timber(M, nm, (0.15, 0.1, 0.065), (0.31, 0.22, 0.14), axis=ax, wear=0.025 if nm in ('plankx', 'door', 'post') else 0)
bkit.thatch(M, 'thatch')
bkit.flat(M, 'soffit', (0.12, 0.09, 0.05))
bkit.flat(M, 'notch', (0.09, 0.06, 0.035))
nt, b = make(M, 'rope', 0.95)
tw = noise(nt, 60, 3, coord(nt))
link(nt, ramp(nt, tw, [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.23))]), b.inputs['Base Color'])
nt, b = make(M, 'sack', 0.95)
c = coord(nt)
weave = bkit.math_node(nt, 'MULTIPLY', bkit.wave(nt, 60, 0.3, 1, c, 'X'), bkit.wave(nt, 60, 0.3, 1, c, 'Z'))
link(nt, mix_rgb(nt, weave, (0.34, 0.27, 0.16), (0.52, 0.44, 0.29)), b.inputs['Base Color'])
bkit.bump(nt, b, weave, 0.5, 0.004)

VIEWS = (((-5.2, -6.6, 3.0), (0, 0, 1.9), 35), ((2.6, -3.6, 1.5), (0, -0.6, 1.9), 30), ((6.5, 4.2, 4.6), (0, 0, 2.2), 35))
bkit.finish(OUT, M, {'logx': 1, 'logy': 0.5, 'thatch': 1, 'post': 0.5, 'plankx': 0.5, 'door': 0.25, 'pad': 0.25, 'rafter': 0.25, 'pole': 0.125,
                     'ladder': 0.25, 'rope': 0.125, 'sack': 0.25, 'soffit': 0.0625, 'notch': 0.03125},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.4, bevels={'plankx': 0.008, 'door': 0.006, 'post': 0.008}, pbr=True)
