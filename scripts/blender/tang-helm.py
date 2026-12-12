"""
The Tang general's phoenix-wing helmet (鳳翅盔), modelled in Blender for the relic hall and the hall of
dress: the helmet of the Tang armies the Samhan fought and allied with.

    blender -b --python scripts/blender/tang-helm.py -- static/models/relics/tang-helm.glb [--preview <png>] [--quick] [--variant <name>]

Variants (the chronicle's Four Dragons and Four Beasts): tang-helm (black ray-skin, gilt; the default),
tang-helm-white (white lacquered bowl, silver fittings, white plume), tang-helm-red (red lacquer, gilt, red
plume), tang-helm-blue (blue lacquer, gilt, blue plume), tang-helm-black (black, silver fittings,
black plume). The colours are the chronicle's invention.

RECORD: the armoured guardians (天王, 鎮墓武士) of the Tang tombs of the late 7th and early 8th
century, in sancai and painted pottery, and the Heavenly Kings of the Dunhuang murals, wear a round
helmet with a finial and tassel at the crown, a frame over the brow, a neck guard, and ear guards
cut like a bird's wings. The fully formed phoenix-wing helmet (鳳翅盔), with its wings laid on the
bowl and hanging over the ears, is the Song-to-Ming descendant of that helmet; Ming generals' helmets
of this kind survive and are reproduced.
READING: the chronicle gives its Tang generals the phoenix-wing helmet in its developed form (after
the author's reference pictures of the Ming 鳳翅盔): a bowl of black ray-skin, gilt straps from brow
to crown, a gilt brow frame arched over the eyes and dropping to a point at the nose, a beast's mask
at the middle of the brow, on each side of the bowl a gilt wing, over each ear a gilt wing of
feathers ending in a curl, a lotus finial with a long red horsehair plume, a neck guard of red
felt and rows of lacquered scales set with gilt studs, and red chin cords. So this helmet is a
reading carried back from later helmets, not a Tang find.
INVENTION: the mask's features; the count of feathers and scales.

Z is up; the front faces -Y (glTF +Z). The origin is on the brow line, as the code's helmets
(src/lib/stage/build/relicHelms.ts, tangHelm; helmKit RX 0.099): the head's oval there is 9.9 by 11.6 cm.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
from bkit import make, link, noise, ramp, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
VARIANT = argv[argv.index('--variant') + 1] if '--variant' in argv else 'tang-helm'
# the Four Dragons' and Four Beasts' helmets (the chronicle's colours): the bowl, the fittings' metal, the plume
VAR = {
    'tang-helm': dict(bowl=((0.012, 0.013, 0.02), (0.03, 0.032, 0.045)), metal='gilt', plume=((0.24, 0.006, 0.012), (0.55, 0.02, 0.03))),
    'tang-helm-white': dict(bowl=((0.5, 0.5, 0.52), (0.66, 0.66, 0.68)), metal='silver', plume=((0.55, 0.53, 0.5), (0.85, 0.83, 0.79))),
    'tang-helm-red': dict(bowl=((0.2, 0.01, 0.012), (0.36, 0.02, 0.022)), metal='gilt', plume=((0.24, 0.006, 0.012), (0.55, 0.02, 0.03))),
    'tang-helm-blue': dict(bowl=((0.012, 0.03, 0.1), (0.025, 0.06, 0.18)), metal='gilt', plume=((0.01, 0.04, 0.16), (0.03, 0.1, 0.36))),
    'tang-helm-black': dict(bowl=((0.012, 0.012, 0.014), (0.028, 0.028, 0.03)), metal='silver', plume=((0.012, 0.011, 0.013), (0.04, 0.038, 0.04))),
}[VARIANT]


def fitting(M_, name, rough, cavity=0.003, worn=0.1, scale=60):
    """The fittings' metal: gilt bronze, or silver for the white and black generals."""
    if VAR['metal'] == 'silver':
        return rk.metal(M_, name, rk.SILVER, rough - 0.04, scale=scale, vary=0.08, wear=(1, 1, 1), wear_dist=0.001, grime=(0.25, 0.25, 0.26), grime_amt=0.3)
    return rk.gilt_bronze(M_, name, rough, gilt=(1.0, 0.72, 0.3), cavity=cavity, worn=worn, scale=scale)

bkit.reset()
rk.quick_on_cpu(QUICK)
TAU = 2 * math.pi
Z = Vector((0, 0, 1))
rnd = random.Random(706)

H = 0.158                      # the bowl's height over the brow
TOPV = 0.9


def prof(t):
    return max(0.05, math.sqrt(max(0.0, 1 - t ** 2.1)))


def at(a, z, d=0.0):
    """A point on the helmet: on the bowl above the brow, straight down the head below it."""
    return rk.on_head(a, prof(min(1.0, z / H)) if z > 0 else 1.0, z, d)


def out(a, z):
    return (at(a, z, 1.0) - at(a, z, 0.0)).normalized()


# ------------------------------------------------------------------ the bowl: black ray-skin over iron
ZT = H * TOPV
rk.skin('ray', lambda u, v: at(u * TAU, 0.002 + v * (ZT - 0.002), 0.003), 48, 16, 0.0016, close_u=True)

# ------------------------------------------------------------------ the brow band, all round, under everything
B0, B1 = -0.014, 0.016
rk.skin('gilt', lambda u, v: at(u * TAU, B0 + v * (B1 - B0), 0.0056), 56, 2, 0.002, close_u=True)
rk.tube('gilt', [at(i / 72 * TAU, B0, 0.0068) for i in range(73)], 0.002, seg=5)

# ------------------------------------------------------------------ the brow frame: arched over each eye, a point at the nose, a mask in the middle
FA = 1.28


def frame_bottom(a):
    arch = 0.02 * math.exp(-((abs(a) - 0.43) / 0.2) ** 2)
    point = 0.034 * max(0.0, 1 - abs(a) / 0.17) ** 1.4
    return B0 + 0.002 + arch - point


def frame_top(a):
    peak = 0.066 * max(0.0, 1 - abs(a) / 0.34) ** 1.2
    lobes = 0.007 * abs(math.sin(a * 8.5))
    return B1 + 0.012 + peak + lobes


def frame(u, v):
    a = (u - 0.5) * 2 * FA
    z = frame_bottom(a) + (frame_top(a) - frame_bottom(a)) * v
    return at(a, z, 0.0078 + 0.0016 * math.sin(v * math.pi))


rk.skin('chase', frame, 72, 7, 0.0018, uv=(9.0, 1.0))
rk.tube('gilt', [frame(i / 96, 0.0) + out((i / 96 - 0.5) * 2 * FA, 0) * 0.0006 for i in range(97)], 0.0024, seg=5)
rk.tube('gilt', [frame(i / 96, 1.0) for i in range(97)], 0.0016, seg=5)

# the mask: a beast's face over the brow, gilt, with a red stone over it
MZ = 0.036


def face(a, z, lift):
    return at(a, z, 0.0098 + lift)


for s in (1, -1):
    rk.ball('gilt', face(s * 0.105, MZ, 0.004), 0.0062, seg=12, rings=7)                  # the eyes
    rk.ball('gem', face(s * 0.105, MZ, 0.0085), 0.0027, seg=8, rings=5)
    brow = [face(s * (0.04 + 0.14 * t), MZ + 0.012 + 0.012 * math.sin(t * math.pi), 0.003 + 0.002 * math.sin(t * math.pi)) for t in [i / 10 for i in range(11)]]
    curl = [face(s * (0.18 + 0.025 * math.cos(k)), MZ + 0.012 + 0.02 * math.sin(k) * (1 - k / 9), 0.003) for k in [i * 0.45 for i in range(14)]]
    rk.tube('gilt', brow + curl[1:], lambda t: 0.0034 * (1 - 0.6 * t), seg=5)            # brows curling into horns
    whisk = [face(s * (0.05 + 0.17 * t), MZ - 0.018 - 0.012 * t + 0.008 * math.sin(t * 5), 0.003 * (1 - t)) for t in [i / 12 for i in range(13)]]
    rk.tube('gilt', whisk, lambda t: 0.0026 * (1 - 0.7 * t), seg=5)                       # whiskers
    rk.tube('gilt', [face(s * 0.035, MZ - 0.022, 0.004), face(s * 0.04, MZ - 0.032, 0.0055)], lambda t: 0.0028 * (1 - 0.8 * t), seg=5)  # fangs
rk.ball('gilt', face(0.0, MZ - 0.012, 0.005), 0.0085, seg=12, rings=7)                     # the nose
rk.ball('gilt', face(0.0, MZ + 0.03, 0.003), 0.0062, seg=10, rings=6)
rk.ball('gem', face(0.0, MZ + 0.03, 0.007), 0.0036, seg=10, rings=6)                       # the stone on the brow

# ------------------------------------------------------------------ the straps, front and back, brow to crown, their edges cut in cloud lobes
for a0 in (0.0, math.pi):
    z0 = frame_top(0.0) - 0.006 if a0 == 0.0 else B1

    def strap(u, v, a0=a0, z0=z0):
        z = z0 + v * (ZT - 0.008 - z0)
        w = 0.17 + 0.07 * abs(math.sin(v * math.pi * 3.5))
        return at(a0 + (u - 0.5) * 2 * w / prof(min(1.0, z / H)) ** 0.4 * 0.55, z, 0.0062)

    rk.skin('chase', strap, 6, 18, 0.0016, uv=(1.0, 4.0))
    rk.tube('gilt', [strap(0.5, i / 18) + out(a0, strap(0.5, i / 18).z) * 0.0016 for i in range(19)], 0.0026, seg=5)


def collar(u, v):
    # a lobed collar round the top of the bowl
    a = u * TAU
    lob = 0.012 * abs(math.sin(a * 4))
    z = ZT - 0.02 - lob + v * (0.02 + lob)
    return at(a, z, 0.0064)


rk.skin('chase', collar, 64, 3, 0.0016, close_u=True, uv=(8.0, 1.0))

# ------------------------------------------------------------------ the wings on the bowl: a gilt wing laid on each side
for s in (1, -1):
    ac, zc = s * (math.pi / 2 + 0.12), 0.072

    def side_wing(u, v, s=s, ac=ac, zc=zc):
        # an egg, broad at the back, its feather rows chased across it
        y = (v - 0.5) * 2
        half = 0.62 * math.sqrt(max(0.0, 1 - y * y)) * (0.86 + 0.14 * y)
        a = ac + s * (u - 0.5) * 2 * half * (1.0 if (u - 0.5) * s < 0 else 1.18)
        z = zc + y * 0.05
        return at(a, z, 0.0062 + 0.0022 * (1 - y * y))

    rk.skin('wingplate', side_wing, 14, 14, 0.0018, uv=(1.0, 1.0))
    rk.tube('gilt', [side_wing(0.5 + 0.5 * math.cos(t), 0.5 + 0.5 * math.sin(t)) for t in [i / 40 * TAU for i in range(41)]], 0.0019, seg=5)
    rk.rivets('gilt', [(side_wing(0.5 + 0.42 * math.cos(t), 0.5 + 0.42 * math.sin(t)), out(ac, zc)) for t in [i / 6 * TAU + 0.3 for i in range(6)]], r=0.0022, h=0.0016)

# ------------------------------------------------------------------ the ear wings: a wing of feathers hanging over each ear, ending in a curl
LR = 0.095     # along the side of the head
HD = 0.13     # how far it hangs below the brow
A_E0, A_E1 = 1.12, 2.02


def ear_map(s):
    def m(x, y, w=0.0):
        a = s * (A_E0 + (A_E1 - A_E0) * max(0.0, min(1.1, x / LR)))
        t = max(0.0, y / HD)
        return at(a, B0 + 0.004 - y, 0.0082 + 0.04 * t ** 1.6 + w)
    return m


def ex_front(t):
    return 0.004 + 0.012 * t


def ex_back(t):
    return LR * (1 - 0.62 * t ** 1.25)


for s in (1, -1):
    m = ear_map(s)
    rk.skin('wingplate', lambda u, v: m(ex_front(v) + (ex_back(v) - ex_front(v)) * u, v * HD, 0.0), 10, 14, 0.0016)
    rk.tube('gilt', [m(ex_front(i / 24) - 0.001, i / 24 * HD, 0.001) for i in range(25)], 0.0022, seg=5)
    # coverts: two rows of small round feathers along the top
    for row in range(2):
        for i in range(7 - row):
            x = 0.012 + (i + 0.5 * row) * 0.0118
            rk.feather('feather', m, (x, 0.006 + row * 0.014), (0.18, 0.98), 0.022, 0.0135, 0.0046 - row * 0.0008, nu=3, nv=5, tip=0.6)
    # the long feathers, hanging down and back, the back ones shorter
    for i in range(7):
        f = i / 6
        x = 0.014 + 0.07 * f
        th = math.radians(6 + 26 * f)
        rk.feather('feather', m, (x, 0.028), (math.sin(th), math.cos(th)), 0.084 - 0.04 * f, 0.016, 0.0024, curl=0.002)
    # the curl at the foot, a volute rolled outward
    cx, cy = 0.022, HD - 0.014
    spiral = [m(cx + 0.015 * (1 - k / 30) * math.cos(k / 30 * 1.7 * TAU + 2.2), cy + 0.015 * (1 - k / 30) * math.sin(k / 30 * 1.7 * TAU + 2.2), 0.005) for k in range(31)]
    rk.tube('gilt', spiral, lambda t: 0.0034 * (1 - 0.55 * t), seg=5)
    rk.ball('gilt', m(cx, cy, 0.004), 0.004, seg=10, rings=6)
    # the chin cord: red braid from under the curl, knotted, with a tassel
    p0 = m(cx + 0.004, cy + 0.01, -0.002)
    cord = [p0 + Vector((s * 0.004 * math.sin(k * 0.5), -0.01 * k / 16, -0.012 * k)) for k in range(17)]
    rk.tube('cord', cord, 0.0028, seg=5)
    rk.ball('cord', cord[-1], 0.0065, seg=10, rings=6)
    for j in range(10):
        ang = j / 10 * TAU
        rk.tube('cord', [cord[-1] + Vector((math.cos(ang) * 0.003, math.sin(ang) * 0.003, -0.004)), cord[-1] + Vector((math.cos(ang) * 0.007, math.sin(ang) * 0.007, -0.034))], 0.0018, seg=4)

# ------------------------------------------------------------------ the neck guard: red felt, three rows of lacquered scales, gilt studs
NA = 1.95


def gnorm(u, p):
    return (p - at(NA + u * (TAU - 2 * NA), p.z, 0)).normalized()


def guard(u, v):
    a = NA + u * (TAU - 2 * NA)
    end = min(1.0, min(u, 1 - u) / 0.14)
    depth = 0.118 * (0.45 + 0.55 * math.sqrt(end))
    return at(a, B0 - 0.002 - depth * v, 0.0075 + 0.04 * v ** 1.4)


rk.skin('red', guard, 48, 8, 0.0022, uv=(6.0, 1.0))
rk.tube('gilt', [guard(i / 48, 1.0) for i in range(49)], 0.0021, seg=5)
for row in range(3):
    v0, v1 = 0.04 + row * 0.2, 0.3 + row * 0.2

    def scales(u, v, v0=v0, v1=v1, row=row):
        lobe = 0.5 + 0.5 * abs(math.cos(u * math.pi * 15))
        vv = v0 + (v1 - v0) * v * (0.72 + 0.28 * lobe)
        p = guard(u, vv)
        return p + gnorm(u, p) * (0.0026 + 0.0012 * row)

    rk.skin('lacq', scales, 60, 3, 0.0014, uv=(15.0, 1.0))
    rk.tube('gilt', [scales(i / 90, 1.0) for i in range(91)], 0.0011, seg=4)
    rk.rivets('gilt', [(scales(u, 0.45), gnorm(u, scales(u, 0.45))) for u in [(k + 0.5) / 15 for k in range(15)]], r=0.0021, h=0.0016)
rk.rivets('gilt', [(guard(u, 0.9), gnorm(u, guard(u, 0.9))) for u in [(k + 0.5) / 14 for k in range(14)]], r=0.0026, h=0.0019)

# ------------------------------------------------------------------ the finial: a gilt lotus on a turned stem, and the plume
rk.revolve('gilt', [(0.0, ZT - 0.004), (0.036, ZT - 0.004), (0.034, ZT + 0.003), (0.016, ZT + 0.008), (0.011, ZT + 0.018),
                    (0.016, ZT + 0.022), (0.016, ZT + 0.026), (0.01, ZT + 0.03), (0.012, ZT + 0.036), (0.0, ZT + 0.037)], seg=32, cap_bottom=True)
for ring, (n, r0, z0, ln, lean) in enumerate(((10, 0.011, ZT + 0.036, 0.024, 0.55), (10, 0.009, ZT + 0.038, 0.02, 0.3))):
    for k in range(n):
        ang = (k + 0.5 * ring) / n * TAU
        rad = Vector((math.cos(ang), math.sin(ang), 0))

        def petal(u, v, rad=rad, r0=r0, z0=z0, ln=ln, lean=lean):
            side = Z.cross(rad)
            w = 0.0075 * math.sin(math.pi * min(1.0, 0.15 + v)) * (1 - v ** 3)
            p = rad * (r0 + ln * lean * v + 0.004 * v * v) + Z * (z0 + ln * v * (1 - lean * 0.4))
            return p + side * (u - 0.5) * 2 * w + rad * 0.002 * (1 - (2 * u - 1) ** 2)

        rk.skin('gilt', petal, 3, 6, 0.0012)
rk.ball('gilt', Vector((0, 0, ZT + 0.05)), 0.008, seg=12, rings=7)
# the plume of red horsehair: up out of the lotus, over and down the back
TOPP = Vector((0, 0.002, ZT + 0.048))
for i in range(46):
    ang = rnd.uniform(-1.0, 1.0)
    spread = math.sin(ang)
    rise = rnd.uniform(0.012, 0.03)
    fall = rnd.uniform(0.12, 0.2)
    back = rnd.uniform(0.13, 0.16)
    ctrl = [TOPP + Vector((spread * 0.003, 0, 0)), TOPP + Vector((spread * 0.012, 0.012, rise)), TOPP + Vector((spread * 0.03, back * 0.6, rise * 0.3)),
            TOPP + Vector((spread * 0.045, back, -fall * 0.45)), TOPP + Vector((spread * 0.06, back + 0.02, -fall))]
    spine = rk.spline(ctrl, 10)
    side = Vector((math.cos(ang * 0.5), -math.sin(ang * 0.5) * 0.3, 0)).normalized()
    wid = rnd.uniform(0.006, 0.01)

    def lock(u, v, spine=spine, side=side, wid=wid):
        k = min(len(spine) - 2, int(v * (len(spine) - 1)))
        f = v * (len(spine) - 1) - k
        return spine[k].lerp(spine[k + 1], f) + side * (u - 0.5) * wid * (1 - 0.65 * v ** 1.4)

    rk.skin('hair', lock, 1, 10, 0.0007)

# ------------------------------------------------------------------ materials
M = {}
mn = bkit.math_node
# ray-skin (鮫皮) lacquered black: a field of tiny round beads, glossy
nt, b = make(M, 'ray', 0.38, 0.0)
c = coord(nt)
beads = bkit.voronoi(nt, 1500, c, 'F1', 'Distance', 0.8)
link(nt, ramp(nt, noise(nt, 40, 4, c), [(0.3, VAR['bowl'][0]), (0.7, VAR['bowl'][1])]), b.inputs['Base Color'])
bkit.bump(nt, b, ramp(nt, beads, [(0.15, (1, 1, 1)), (0.5, (0, 0, 0))]), 0.5, 0.0005)
bkit.rough_map(nt, b, beads, 0.22, 0.5)

fitting(M, 'gilt', 0.28)


def chased(name, height_fn, rough=0.28, strength=0.6):
    """Gilt bronze with a pattern chased into it, drawn from the part's own UV."""
    nt, b = fitting(M, name, rough, worn=0.08)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    h = height_fn(nt, sep.outputs['X'], sep.outputs['Y'])
    bkit.bump(nt, b, h, strength, 0.0008)
    bkit.rough_map(nt, b, h, rough + 0.08, rough - 0.06)
    col = b.inputs['Base Color'].links[0].from_socket
    link(nt, mix_rgb(nt, mn(nt, 'MULTIPLY', mn(nt, 'SUBTRACT', 1.0, h), 0.5), col, (0.24, 0.13, 0.05)), b.inputs['Base Color'])


def barbs(nt, u, v):
    # a feather: the quill down the middle, barbs slanting from it toward the tip
    mu = mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', u, 0.5))
    quill = mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', mu, 14.0)))
    phase = mn(nt, 'ADD', mn(nt, 'MULTIPLY', v, 34.0), mn(nt, 'MULTIPLY', mu, -26.0))
    lines = mn(nt, 'POWER', mn(nt, 'ABSOLUTE', mn(nt, 'SINE', phase)), 0.35)
    edge = mn(nt, 'SUBTRACT', 1.0, mn(nt, 'POWER', mn(nt, 'MULTIPLY', mu, 2.0), 6.0))
    return mn(nt, 'MAXIMUM', quill, mn(nt, 'MULTIPLY', lines, mn(nt, 'MULTIPLY', edge, 0.7)))


def feather_rows(nt, u, v):
    # rows of overlapping feather tips, like scales, across a wing plate
    phase = mn(nt, 'ADD', mn(nt, 'MULTIPLY', v, 6.0), mn(nt, 'MULTIPLY', mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'MULTIPLY', u, 22.0))), 0.35))
    saw = mn(nt, 'FRACT', phase)
    lines = mn(nt, 'POWER', mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'MULTIPLY', u, 160.0))), 0.6)
    return mn(nt, 'MULTIPLY', saw, mn(nt, 'ADD', 0.75, mn(nt, 'MULTIPLY', lines, 0.25)))


def scroll(nt, u, v):
    # clouds: a running wave between two lines, a ring at every crest
    w = mn(nt, 'ADD', 0.5, mn(nt, 'MULTIPLY', mn(nt, 'SINE', mn(nt, 'MULTIPLY', u, 6.2832)), 0.24))
    d = mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', v, w))
    line = mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', d, 8.0)))
    ring = mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'MULTIPLY', mn(nt, 'ADD', mn(nt, 'MULTIPLY', mn(nt, 'FRACT', u), 3.0), mn(nt, 'MULTIPLY', v, 9.0)), 3.1416)))
    return mn(nt, 'MAXIMUM', line, mn(nt, 'MULTIPLY', ring, 0.35))


chased('feather', barbs, 0.26, 0.9)
chased('wingplate', feather_rows, 0.28, 0.8)
chased('chase', scroll, 0.28, 0.6)
# the red felt of the neck guard, the red braid of the cords
rk.plain(M, 'red', (0.36, 0.025, 0.03), 0.85, scale=300, vary=0.2)
M['red'][2].inputs['Sheen Weight'].default_value = 0.5
nt, b = make(M, 'cord', 0.7)
tw = bkit.wave(nt, 900, 2.0, 2.0, coord(nt), 'Z')
link(nt, ramp(nt, tw, [(0.3, (0.25, 0.012, 0.018)), (0.7, (0.45, 0.025, 0.03))]), b.inputs['Base Color'])
bkit.bump(nt, b, tw, 0.4, 0.0006)
# the scales: lacquer, dark red-brown, glossy
nt, b = make(M, 'lacq', 0.28)
link(nt, ramp(nt, noise(nt, 120, 4, coord(nt)), [(0.3, (0.06, 0.025, 0.018)), (0.7, (0.11, 0.045, 0.03))]), b.inputs['Base Color'])
rk.plain(M, 'gem', (0.5, 0.02, 0.03), 0.08, scale=200, vary=0.2)
# the plume: dyed horsehair, a sheen along each lock
nt, b = make(M, 'hair', 0.5)
streak = noise(nt, 1.0, 3, bkit.scaled(nt, bkit.piece_uv(nt, 'UVMap'), 40, 1.5, 1))
link(nt, ramp(nt, streak, [(0.3, VAR['plume'][0]), (0.7, VAR['plume'][1])]), b.inputs['Base Color'])
bkit.rough_map(nt, b, streak, 0.4, 0.68)
b.inputs['Sheen Weight'].default_value = 0.3
b.inputs['Sheen Tint'].default_value = (0.9, 0.2, 0.2, 1.0)

VIEWS = (((-0.55, -0.85, 0.22), (0, 0, 0.02), 50), ((0.0, -1.0, 0.08), (0, 0, 0.02), 50), ((-0.95, 0.35, 0.12), (0, 0, 0.0), 50))
objs = bkit.finish(OUT, M, {'ray': 0.5, 'gilt': 0.5, 'chase': 0.5, 'wingplate': 0.25, 'feather': 0.5, 'red': 0.25, 'cord': 0.125, 'lacq': 0.25, 'gem': 0.0625, 'hair': 0.25},
                   tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=None,
                   pbr=('ray', 'chase', 'wingplate', 'feather', 'hair', 'cord'), pbr_scale=0.5)
print('[tang]', VARIANT, 'triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
