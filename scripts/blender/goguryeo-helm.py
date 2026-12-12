"""
Goguryeo's winged and horned helmet, modelled in Blender for the relic hall and the hall of dress.

    blender -b --python scripts/blender/goguryeo-helm.py -- static/models/relics/goguryeo-helm.glb [--preview <png>] [--quick] [--variant <name>]

Variants (one glb each, the same bowl): goguryeo-helm (iron, red wings, gilt horns, red plume; the
default), gesomun-helm (black iron, red wings rimmed in gilt, the three-legged crow over the brow,
crimson plume), goguryeo-wing-helm (iron, silver wings, white plume, no horns), goguryeo-iron-helm
(plain iron wings, black plume, no horns), eulji-helm (Eulji Mundeok's: no wings, an ox's great horns
in gilt sockets, black plume, dark lacing).

RECORD: the armoured foot and riders of Goguryeo's tomb murals (Anak tomb 3, 357; Samsilchong and
Tonggou tomb 12, 5th century) wear a tall, peaked helmet with a knob and a plume at the crown and,
at each temple, a plate standing up and out like a wing, painted red (static/research/
goguryeo-armoured-cavalry-mural.jpg: the foot soldier at the left). The helmets dug from the
Goguryeo forts on Mount Acha (Achasan, Seoul) are bowls of long narrow iron strips riveted edge to
edge, with neck and cheek guards of small lamellae laced in rows.
READING: the wings as the cheek plates hinged at the brow and swung up, lacquered red over iron and
rimmed in gilt bronze; the horns are the projections some mural helmets show at the brow, made
short gilt horns; the flame plate over the brow.
INVENTION: the count of strips, rivets and lamellae; the veining on the wings.

Z is up; the front faces -Y (glTF +Z). The origin is on the brow line, as the code's helmets
(src/lib/stage/build/relicHelms.ts, goguryeoHornHelm; helmKit RX 0.099).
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
VARIANT = argv[argv.index('--variant') + 1] if '--variant' in argv else 'goguryeo-helm'
V = {
    'goguryeo-helm': dict(bowl='iron', wings='red', horns=True, plume=(0.5, 0.02, 0.025), frontal='flame', cord=(0.42, 0.03, 0.03)),
    'gesomun-helm': dict(bowl='black', wings='red', horns=True, plume=(0.38, 0.01, 0.02), frontal='crow', cord=(0.42, 0.03, 0.03)),
    'goguryeo-wing-helm': dict(bowl='iron', wings='silver', horns=False, plume=(0.85, 0.83, 0.78), frontal='flame', cord=(0.05, 0.05, 0.06)),
    'goguryeo-iron-helm': dict(bowl='iron', wings='iron', horns=False, plume=(0.03, 0.028, 0.03), frontal=None, cord=(0.42, 0.03, 0.03)),
    'eulji-helm': dict(bowl='iron', wings=None, horns='great', plume=(0.025, 0.022, 0.026), frontal=None, cord=(0.035, 0.035, 0.04)),
}[VARIANT]
bkit.reset()
rk.quick_on_cpu(QUICK)
TAU = 2 * math.pi
Z = Vector((0, 0, 1))
rnd = random.Random(357)

H = 0.19                       # the bowl's height over the brow: Goguryeo's is tall and peaked
TOPV = 0.9


def prof(t):
    return max(0.06, min(1.02, (max(0.0, 1 - t ** 1.7)) ** 0.62))


def at(a, z, d=0.0):
    return rk.on_head(a, prof(min(1.0, z / H)) if z > 0 else 1.0, z, d)


def out(a, z):
    return (at(a, z, 1.0) - at(a, z, 0.0)).normalized()


# ------------------------------------------------------------------ the bowl: long narrow strips of iron, every other one lapped over its neighbours and riveted
ZT = H * TOPV
NS = 22
rk.skin('bowl', lambda u, v: at(u * TAU, 0.002 + v * (ZT - 0.002), 0.003), 66, 18, 0.0016, close_u=True, uv=(float(NS), 1.0))
riv = []
for k in range(0, NS, 2):
    ak = k * TAU / NS
    half = TAU / NS * 0.6

    def strip(u, v, ak=ak, half=half):
        z = 0.004 + v * (ZT - 0.012)
        return at(ak + (u - 0.5) * 2 * half, z, 0.0048 + 0.0012 * (1 - (2 * u - 1) ** 2))

    rk.skin('bowl', strip, 3, 14, 0.0014)
    for u in (0.12, 0.88):
        for j in range(6):
            p = strip(u, 0.08 + j * 0.15)
            riv.append((p, out(ak, p.z)))
rk.rivets('rivet', riv, r=0.0019, h=0.0012)

# ------------------------------------------------------------------ the brow band and its rims
B0, B1 = -0.012, 0.018
rk.skin('band', lambda u, v: at(u * TAU, B0 + v * (B1 - B0), 0.0066), 56, 2, 0.002, close_u=True, uv=(10.0, 1.0))
for zz in (B0, B1):
    rk.tube('gilt', [at(i / 56 * TAU, zz, 0.0078) for i in range(57)], 0.0019, seg=5)
rk.rivets('gilt', [(at(a, (B0 + B1) / 2, 0.0088), out(a, 0)) for a in [i * TAU / 18 + 0.17 for i in range(18)]], r=0.002, h=0.0014)

# ------------------------------------------------------------------ the crown: a domed cap, a gilt stem with a knob, and the plume
rk.revolve('gilt', [(0.0, ZT - 0.01), (0.03, ZT - 0.01), (0.03, ZT - 0.004), (0.022, ZT + 0.004), (0.008, ZT + 0.01),
                    (0.0055, ZT + 0.016), (0.0055, ZT + 0.05), (0.0, ZT + 0.05)], seg=24, cap_bottom=True)
rk.ball('gilt', Vector((0, 0, ZT + 0.06)), 0.012, seg=14, rings=8)
rk.revolve('gilt', [(0.004, ZT + 0.07), (0.009, ZT + 0.074), (0.007, ZT + 0.08), (0.0, ZT + 0.081)], seg=14)
TOPP = Vector((0, 0.0, ZT + 0.078))
for i in range(40):
    ang = rnd.uniform(-1.1, 1.1)
    spread = math.sin(ang)
    back = rnd.uniform(0.07, 0.11)
    fall = rnd.uniform(0.05, 0.11)
    ctrl = [TOPP, TOPP + Vector((spread * 0.01, 0.008, 0.026)), TOPP + Vector((spread * 0.03, back * 0.6, 0.026)),
            TOPP + Vector((spread * 0.045, back, -fall * 0.4)), TOPP + Vector((spread * 0.05, back + 0.015, -fall))]
    spine = rk.spline(ctrl, 9)
    side = Vector((math.cos(ang * 0.5), -math.sin(ang * 0.5) * 0.3, 0)).normalized()
    wid = rnd.uniform(0.006, 0.01)

    def lock(u, v, spine=spine, side=side, wid=wid):
        k = min(len(spine) - 2, int(v * (len(spine) - 1)))
        f = v * (len(spine) - 1) - k
        return spine[k].lerp(spine[k + 1], f) + side * (u - 0.5) * wid * (1 - 0.6 * v ** 1.4)

    rk.skin('hair', lock, 1, 9, 0.0007)

# ------------------------------------------------------------------ the wings: a cheek plate at each temple, hinged at the brow and swung up and out
WH = 0.16      # the wing's height
WW = 0.085     # its width at the widest
for s in ((1, -1) if V['wings'] else ()):
    a_root = s * 1.18
    R = at(a_root, B1 - 0.004, 0.009)
    N = out(a_root, 0)
    T = Vector((math.cos(a_root) * rk.HX, math.sin(a_root) * rk.HY, 0)).normalized() * s   # toward the back, along the band

    def wing(u, v, R=R, N=N, T=T):
        # a leaf: narrow at the hinge, widest a third of the way up, rising to a point that bends back and out
        w = WW * (math.sin(math.pi * min(1.0, 0.08 + v * 0.95)) ** 0.8) * (1 - 0.35 * v)
        x = (u - 0.5) * w + 0.035 * v ** 1.6
        lean = 0.012 + 0.1 * v ** 1.35
        dish = 0.006 * (1 - (2 * u - 1) ** 2) * math.sin(math.pi * v)
        return R + T * x + Z * (v * WH) + N * (lean + dish)

    rk.skin('wing', wing, 8, 18, 0.0018, uv=(1.0, 1.0))
    edge = [wing(0.0, i / 24) for i in range(25)] + [wing(1.0, 1 - i / 24) for i in range(1, 25)]
    rk.tube('wingrim', edge, 0.0021, seg=5)
    # the hinge: a knuckle of gilt with a pin
    rk.tube('gilt', [R - T * 0.016 + N * 0.006, R + T * 0.016 + N * 0.006], 0.0042, seg=8)
    rk.rivets('gilt', [(wing(0.5, 0.16), N), (wing(0.3, 0.4), N), (wing(0.7, 0.4), N)], r=0.0024, h=0.0016)

# ------------------------------------------------------------------ the horns: short, gilt, from sockets at the front of the bowl
if V['horns']:
    for s in (1, -1):
        a0 = s * 0.62
        base = at(a0, 0.045, 0.004)
        n0 = out(a0, 0.045)
        side = Vector((s, 0, 0))
        if V['horns'] == 'great':
            # an ox's horns: out to the side, then up and a little forward at the points
            pts = [base + n0 * (0.004 + 0.02 * t) + side * (0.14 * t - 0.02 * t ** 3) + Z * (0.11 * t ** 1.6) - Vector((0, 0.03 * t ** 2, 0)) for t in [i / 14 for i in range(15)]]
            rk.tube('horn', pts, lambda t: 0.0135 * (1 - t) ** 0.8 + 0.0007, seg=12)
        else:
            pts = [base + n0 * (0.004 + 0.02 * t) + side * (0.03 * t * t) + Z * (0.085 * t - 0.01 * t ** 3) for t in [i / 14 for i in range(15)]]
            rk.tube('horn', pts, lambda t: 0.0105 * (1 - t) ** 0.85 + 0.0006, seg=10)
        rk.revolve('gilt', [(0.0125, -0.002), (0.0132, 0.004), (0.012, 0.009)], seg=16, at=tuple(base + n0 * 0.002))
        # three rings round the root
        for j, t in enumerate((0.12, 0.22)):
            c = pts[int(t * 14)]
            ax = (pts[int(t * 14) + 1] - pts[int(t * 14)]).normalized()
            p1 = ax.orthogonal().normalized()
            p2 = ax.cross(p1)
            r = 0.0105 * (1 - t) ** 0.85 + 0.0012
            rk.tube('gilt', [c + (p1 * math.cos(k / 16 * TAU) + p2 * math.sin(k / 16 * TAU)) * r for k in range(17)], 0.0012, seg=4)

# ------------------------------------------------------------------ the frontal: a gilt plate over the brow, three flames or the crow in its sun
if V['frontal']:
    def frontal(u, v):
        a = (u - 0.5) * 0.55
        w = abs(2 * u - 1)
        top = 0.072 - 0.03 * w ** 1.5 + 0.012 * math.cos(w * math.pi * 3) * (1 - w)
        z = B1 - 0.004 + (top - B1 + 0.004) * v
        return at(a, z, 0.0085 + 0.002 * math.sin(math.pi * v))

    rk.skin('frontal', frontal, 14, 10, 0.0016, uv=(1.0, 1.0))
    rk.tube('gilt', [frontal(i / 28, 1.0) for i in range(29)] + [frontal(1.0, 1 - i / 6) for i in range(1, 7)] + [frontal(1 - i / 28, 0.0) for i in range(1, 29)] + [frontal(0.0, i / 6) for i in range(1, 7)], 0.0013, seg=4)

# ------------------------------------------------------------------ the lamellae: a neck guard of four rows and a cheek guard of three each side, laced
NA = 1.0


def curtain(a0, a1, rows, top, row_h, reach, flare, name='lame'):
    for r in range(rows):
        zt = top - r * row_h * 0.78

        def row(u, v, r=r, zt=zt):
            a = a0 + (a1 - a0) * u
            z = zt - row_h * v
            return at(a, z, reach + flare * (r + v) / rows + 0.0016 * r)

        span = abs(a1 - a0) * rk.HY
        rk.skin(name, row, max(8, int(span / 0.012)), 2, 0.0013, uv=(span / 0.0125, 1.0))
        rk.tube('cord', [row(i / 40, 0.16) + out(a0 + (a1 - a0) * i / 40, 0) * 0.0012 for i in range(41)], 0.0011, seg=4)


curtain(NA + 0.9, TAU - NA - 0.9, 3, B0 - 0.002, 0.036, 0.0075, 0.04)          # the neck, round the back
for s in (1, -1):
    curtain(s * 1.05, s * 1.95, 3, B0 - 0.002, 0.03, 0.0082, 0.014)            # the cheeks

# ------------------------------------------------------------------ materials
M = {}
mn = bkit.math_node


def iron_mat(name, base, rough=0.38, rust=0.12):
    nt, b = rk.iron(M, name, rough, rust=rust, scale=70, base=base)
    bkit.bump(nt, b, noise(nt, 300, 4, coord(nt), 0.6), 0.25, 0.0008)
    bkit.rough_map(nt, b, noise(nt, 60, 4, coord(nt)), rough - 0.12, rough + 0.12)
    return nt, b


BOWL = (0.1, 0.098, 0.096) if V['bowl'] == 'iron' else (0.05, 0.05, 0.058)
iron_mat('bowl', BOWL, 0.36 if V['bowl'] == 'iron' else 0.28)
iron_mat('band', BOWL, 0.34)
iron_mat('rivet', tuple(x * 1.3 for x in BOWL), 0.3, 0.05)
rk.gilt_bronze(M, 'gilt', 0.3, cavity=0.003, worn=0.2, scale=60)
if V['horns'] == 'great':
    nt, b = make(M, 'horn', 0.3)
    hz = bkit.height_grime(nt, 0.03, 0.15)
    link(nt, ramp(nt, hz, [(0.0, (0.03, 0.025, 0.02)), (0.6, (0.16, 0.12, 0.08)), (1.0, (0.42, 0.36, 0.26))]), b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value = 0.6
elif V['horns']:
    rk.gilt_bronze(M, 'horn', 0.26, gilt=(1.0, 0.72, 0.3), cavity=0.004, worn=0.15, scale=40)
if V['wings'] == 'silver':
    rk.metal(M, 'wingrim', rk.SILVER, 0.26, wear=(1, 1, 1))
elif V['wings']:
    rk.gilt_bronze(M, 'wingrim', 0.3, cavity=0.003, worn=0.2, scale=60)


def wing_mat():
    """The wing plate: red lacquer (or silver, or iron) over iron, a midrib and veins raised in it like a feather's."""
    if V['wings'] == 'red':
        nt, b = make(M, 'wing', 0.24, 0.0)
        base_c = ramp(nt, noise(nt, 50, 4, coord(nt)), [(0.3, (0.3, 0.018, 0.02)), (0.7, (0.46, 0.03, 0.03))])
    elif V['wings'] == 'silver':
        nt, b = rk.metal(M, 'wing', rk.SILVER, 0.24)
        base_c = b.inputs['Base Color'].links[0].from_socket
    else:
        nt, b = rk.iron(M, 'wing', 0.36, rust=0.1, scale=70, base=BOWL)
        base_c = b.inputs['Base Color'].links[0].from_socket
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    mu = mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', u, 0.5))
    rib = mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', mu, 12.0)))
    veins = mn(nt, 'POWER', mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'ADD', mn(nt, 'MULTIPLY', v, 26.0), mn(nt, 'MULTIPLY', mu, -18.0)))), 4.0)
    h = mn(nt, 'MAXIMUM', rib, mn(nt, 'MULTIPLY', veins, 0.6))
    bkit.bump(nt, b, h, 0.6, 0.001)
    if V['wings'] == 'red':
        # the lacquer worn through to the iron on the raised veins, here and there
        wear = mn(nt, 'MULTIPLY', h, ramp(nt, noise(nt, 30, 4, coord(nt)), [(0.55, (0, 0, 0)), (0.7, (1, 1, 1))]))
        link(nt, mix_rgb(nt, mn(nt, 'MULTIPLY', wear, 0.7), base_c, (0.08, 0.07, 0.065)), b.inputs['Base Color'])
        b.inputs['Coat Weight'].default_value = 0.7
        b.inputs['Coat Roughness'].default_value = 0.12
        bkit.rough_map(nt, b, h, 0.22, 0.32)


if V['wings']:
    wing_mat()


def frontal_mat():
    nt, b = rk.gilt_bronze(M, 'frontal', 0.28, gilt=(1.0, 0.72, 0.3), cavity=0.003, worn=0.12, scale=60)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    du = mn(nt, 'SUBTRACT', u, 0.5)
    dv = mn(nt, 'SUBTRACT', v, 0.5)
    r = mn(nt, 'SQRT', mn(nt, 'ADD', mn(nt, 'MULTIPLY', du, du), mn(nt, 'MULTIPLY', dv, dv)))
    if V['frontal'] == 'crow':
        # the sun's ring, its rays, and the crow standing in it (a rough silhouette)
        ring = mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', r, 0.3)), 25.0)))
        body = mn(nt, 'LESS_THAN', mn(nt, 'ADD', mn(nt, 'MULTIPLY', mn(nt, 'MULTIPLY', du, du), 22.0), mn(nt, 'MULTIPLY', mn(nt, 'MULTIPLY', mn(nt, 'SUBTRACT', dv, 0.02), mn(nt, 'SUBTRACT', dv, 0.02)), 60.0)), 1.0)
        rays = mn(nt, 'MULTIPLY', mn(nt, 'GREATER_THAN', r, 0.34), mn(nt, 'POWER', mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'MULTIPLY', mn(nt, 'ARCTAN2', dv, du), 9.0))), 6.0))
        h = mn(nt, 'MAXIMUM', mn(nt, 'MAXIMUM', ring, body), mn(nt, 'MULTIPLY', rays, 0.6))
    else:
        # three flames, the middle tallest
        f = mn(nt, 'ABSOLUTE', mn(nt, 'SINE', mn(nt, 'ADD', mn(nt, 'MULTIPLY', u, 9.42), mn(nt, 'MULTIPLY', v, 2.0))))
        h = mn(nt, 'MULTIPLY', mn(nt, 'POWER', f, 3.0), mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MULTIPLY', v, 0.6)))
    bkit.bump(nt, b, h, 0.8, 0.0009)
    bkit.rough_map(nt, b, h, 0.34, 0.22)


if V['frontal']:
    frontal_mat()


def lame_mat():
    """Lamellae: small iron plates side by side, each with its rounded head, two lacing holes and the cord through them."""
    nt, b = rk.iron(M, 'lame', 0.4, rust=0.12, scale=70, base=BOWL)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    fu = mn(nt, 'FRACT', u)
    gap = mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', mn(nt, 'MINIMUM', fu, mn(nt, 'SUBTRACT', 1.0, fu)), 14.0))
    dome = mn(nt, 'MULTIPLY', gap, mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MULTIPLY', mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', fu, 0.5)), 0.8)))
    bkit.bump(nt, b, dome, 0.8, 0.0012)
    edge = mn(nt, 'SUBTRACT', 1.0, gap)
    link(nt, mix_rgb(nt, mn(nt, 'MULTIPLY', edge, 0.6), b.inputs['Base Color'].links[0].from_socket, (0.02, 0.018, 0.017)), b.inputs['Base Color'])


lame_mat()
rk.plain(M, 'cord', V['cord'], 0.75, scale=400, vary=0.2)
nt, b = make(M, 'hair', 0.5)
streak = noise(nt, 1.0, 3, bkit.scaled(nt, bkit.piece_uv(nt, 'UVMap'), 40, 1.5, 1))
P = V['plume']
link(nt, ramp(nt, streak, [(0.3, tuple(x * 0.5 for x in P)), (0.7, P)]), b.inputs['Base Color'])
bkit.rough_map(nt, b, streak, 0.4, 0.68)
b.inputs['Sheen Weight'].default_value = 0.3

VIEWS = (((-0.6, -0.85, 0.25), (0, 0, 0.05), 50), ((0.0, -1.05, 0.1), (0, 0, 0.05), 50), ((-1.0, 0.3, 0.14), (0, 0, 0.03), 50))
sizes = {'bowl': 0.5, 'band': 0.25, 'rivet': 0.125, 'gilt': 0.5, 'horn': 0.25, 'wingrim': 0.25, 'wing': 0.5, 'frontal': 0.25, 'lame': 0.5, 'cord': 0.125, 'hair': 0.25}
sizes = {k: v for k, v in sizes.items() if k in M}
objs = bkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=None,
                   pbr=tuple(k for k in ('bowl', 'band', 'wing', 'frontal', 'lame', 'hair') if k in M), pbr_scale=0.5)
print('[goguryeo]', VARIANT, 'triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
