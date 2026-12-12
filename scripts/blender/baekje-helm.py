"""
Baekje's visored helmet (차양주, 眉庇付冑), modelled in Blender for the relic hall and the hall of dress:
Gyebek's, and the same bowl in black lacquer for the Gongsanseong armour.

    blender -b --python scripts/blender/baekje-helm.py -- static/models/relics/baekje-helm.glb [--preview <png>] [--quick] [--variant <name>]

Variants: baekje-helm (iron, gilt-bronze fittings, three pheasant tail feathers in the cup; the
default), baekje-lacquer-helm (black lacquer laced in yellow, a gilt knob, no plume).

RECORD: helmets with a broad flat visor (차양주; in Japan 眉庇付冑, mabizashi-tsuki kabuto) are dug from
5th-century tombs of the Baekje and Mahan south-west of the peninsula and of Gaya, as from the kofun
of Japan, with which Baekje traded and fought alongside; the Gildu-ri Andong tomb at Goheung, which
gave a Baekje gilt-bronze crown, gave a helmet and armour with it. They are bowls of bands and small
plates riveted together, with a cup (受鉢) at the crown for a crest, a visor round the front, and a
neck guard (錣) of several bands of plate flaring one below another. (See also static/research/
gaya-iron-helmet.jpg: an iron visor ring below a gilt-bronze crest.)
READING: the chronicle's Baekje wears this helmet through the 7th century; the bands of the neck
guard laced in red; the visor's edge cut in openwork gilt bronze; three pheasant tail feathers in
the cup for Gyebek (the code's). No great U-shaped crest (鍬形): that is Japan's, and later.
INVENTION: the count of plates and rivets; the openwork's pattern.

Z is up; the front faces -Y (glTF +Z). The origin is on the brow line, as the code's helmets
(src/lib/stage/build/relicHelms.ts, baekjeRoundHelm; helmKit RX 0.099).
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
VARIANT = argv[argv.index('--variant') + 1] if '--variant' in argv else 'baekje-helm'
LACQ = VARIANT == 'baekje-lacquer-helm'
bkit.reset()
rk.quick_on_cpu(QUICK)
TAU = 2 * math.pi
Z = Vector((0, 0, 1))
rnd = random.Random(660)

H = 0.15
TOPV = 0.93


def prof(t):
    # a round bowl, a little flattened at the crown
    return max(0.06, (max(0.0, 1 - t ** 2.6)) ** 0.5)


def at(a, z, d=0.0):
    return rk.on_head(a, prof(min(1.0, z / H)) if z > 0 else 1.0, z, d)


def out(a, z):
    return (at(a, z, 1.0) - at(a, z, 0.0)).normalized()


# ------------------------------------------------------------------ the bowl: a skin of small plates between bands, riveted
ZT = H * TOPV
rk.skin('bowl', lambda u, v: at(u * TAU, 0.0 + v * (ZT - 0.0), 0.003), 60, 16, 0.0016, close_u=True, uv=(12.0, 3.0))
riv = []
BANDS = ((0.0, 0.026), (0.06, 0.082), (0.112, 0.128))
for (z0, z1) in BANDS:
    def band(u, v, z0=z0, z1=z1):
        return at(u * TAU, z0 + (z1 - z0) * v, 0.0052)

    rk.skin('bowl', band, 60, 2, 0.0016, close_u=True, uv=(12.0, 1.0))
    n = 30 if z0 < 0.05 else 24 if z0 < 0.1 else 16
    for i in range(n):
        a = (i + 0.5) / n * TAU
        p = band(a / TAU, 0.5)
        riv.append((p, out(a, p.z)))
# the triangular plates' seams between the bands: a rivet at each point
for i in range(16):
    a = i / 16 * TAU
    for z in (0.044, 0.097):
        riv.append((at(a + (TAU / 32 if z > 0.07 else 0), z, 0.0045), out(a, z)))
rk.rivets('rivet', riv, r=0.0021, h=0.0014)

# ------------------------------------------------------------------ the crown: the cup (受鉢) on a short stem, and the plume
rk.revolve('trim', [(0.0, ZT - 0.006), (0.034, ZT - 0.006), (0.034, ZT - 0.001), (0.014, ZT + 0.004), (0.007, ZT + 0.01),
                    (0.007, ZT + 0.02), (0.016, ZT + 0.024), (0.026, ZT + 0.036), (0.028, ZT + 0.04), (0.024, ZT + 0.041),
                    (0.014, ZT + 0.03), (0.0, ZT + 0.03)], seg=28, cap_bottom=True)
if LACQ:
    rk.ball('trim', Vector((0, 0, ZT + 0.04)), 0.011, seg=12, rings=7)
else:
    # three pheasant tail feathers, long and barred, rising from the cup and curving back
    for k, (spread, ln, lean) in enumerate(((0.0, 0.32, 0.9), (-0.55, 0.27, 0.75), (0.55, 0.28, 0.8))):
        base = Vector((spread * 0.02, 0.004, ZT + 0.026))
        ctrl = [base, base + Vector((spread * 0.03, 0.012, ln * 0.3)), base + Vector((spread * 0.09, ln * lean * 0.5, ln * 0.62)), base + Vector((spread * 0.15, ln * lean * 1.1, ln * 0.72))]
        spine = rk.spline(ctrl, 16)
        side = Vector((1, -spread, 0)).normalized()

        def vane(u, v, spine=spine, side=side):
            k_ = min(len(spine) - 2, int(v * (len(spine) - 1)))
            f = v * (len(spine) - 1) - k_
            w = 0.017 * (1 - v ** 3) * min(1.0, v * 12 + 0.3)
            p = spine[k_].lerp(spine[k_ + 1], f)
            return p + side * (u - 0.5) * w + Vector((0, 0, 1)).cross(side) * 0.002 * (1 - (2 * u - 1) ** 2)

        rk.skin('pheasant', vane, 4, 26, 0.0006, uv=(1.0, 1.0))

# ------------------------------------------------------------------ the visor: a broad flat brim round the front, its edge in gilt openwork
VA = 1.75
BR = 0.05


def visor(u, v):
    a = (u - 0.5) * 2 * VA
    w = 1 - abs(2 * u - 1) ** 2.6
    p = at(a, -0.004, 0.0046)
    return p + out(a, 0) * (BR * w * v) - Z * (0.006 * w * v * v)


rk.skin('trim' if LACQ else 'bowl', visor, 56, 5, 0.0018, uv=(10.0, 1.0))


def visor_edge(u, v):
    a = (u - 0.5) * 2 * VA
    w = 1 - abs(2 * u - 1) ** 2.6
    p = at(a, -0.004, 0.0046)
    reach = BR * w + 0.012 * w ** 0.5 * v
    return p + out(a, 0) * reach - Z * (0.006 * w + 0.002 * v) + Z * 0.0012


if not LACQ:
    rk.skin('openwork', visor_edge, 72, 2, 0.0012, uv=(28.0, 1.0))
rk.tube('trim', [visor_edge(i / 96, 1.0 if not LACQ else 0.0) for i in range(97)], 0.0019, seg=5)
rk.tube('trim', [at((i / 72 - 0.5) * 2 * VA, -0.004, 0.0058) for i in range(73)], 0.0022, seg=5)
# the brow band below everything
rk.skin('bowl', lambda u, v: at(u * TAU, -0.012 + v * 0.012, 0.0048), 60, 1, 0.0016, close_u=True)
rk.tube('trim', [at(i / 60 * TAU, -0.012, 0.0058) for i in range(61)], 0.0019, seg=5)

# ------------------------------------------------------------------ the neck guard (錣): four bands of plate, each flaring wider below the last, laced
SA = 1.25
for k in range(4):
    zt = -0.012 - 0.024 * k
    reach0 = 0.006 + 0.024 * k
    flare = 0.026

    def lame(u, v, zt=zt, reach0=reach0, flare=flare):
        a = SA + u * (TAU - 2 * SA)
        end = min(1.0, min(u, 1 - u) / 0.05)
        z = zt - 0.03 * v
        bend = 0.012 * (1 - end) ** 2       # the front ends turn out a little
        return at(a, z, reach0 + flare * v + 0.0016 * k + bend)

    rk.skin('lame', lame, 56, 3, 0.0018, uv=(1.0, 1.0))
    rk.tube('trim', [lame(i / 72, 1.0) for i in range(73)], 0.0016, seg=4)
    # the lacing: short cords looped through pairs of holes
    for i in range(18):
        u = 0.04 + 0.92 * i / 17
        p0, p1 = lame(u, 0.12), lame(u, 0.42)
        n = (p0 - at(SA + u * (TAU - 2 * SA), p0.z, 0)).normalized()
        rk.tube('lace', [p0 + n * 0.0016, p1 + n * 0.0016], 0.0014, seg=4)

# ------------------------------------------------------------------ materials
M = {}
mn = bkit.math_node
if LACQ:
    nt, b = make(M, 'bowl', 0.2)
    link(nt, ramp(nt, noise(nt, 60, 4, coord(nt)), [(0.3, (0.012, 0.011, 0.012)), (0.7, (0.03, 0.026, 0.024))]), b.inputs['Base Color'])
    bkit.bump(nt, b, noise(nt, 200, 3, coord(nt), 0.5), 0.1, 0.0006)
    bkit.rough_map(nt, b, noise(nt, 40, 3, coord(nt)), 0.14, 0.3)
    b.inputs['Coat Weight'].default_value = 0.8
    nt, b = make(M, 'lame', 0.24)
    link(nt, ramp(nt, noise(nt, 60, 4, coord(nt)), [(0.3, (0.014, 0.012, 0.012)), (0.7, (0.03, 0.026, 0.024))]), b.inputs['Base Color'])
    rk.plain(M, 'rivet', (0.03, 0.026, 0.024), 0.22)
    rk.gilt_bronze(M, 'trim', 0.3, cavity=0.003, worn=0.15, scale=60)
    rk.plain(M, 'lace', (0.6, 0.42, 0.08), 0.7, scale=300)
else:
    nt, b = rk.iron(M, 'bowl', 0.36, rust=0.12, scale=70, base=(0.1, 0.098, 0.095))
    bkit.bump(nt, b, noise(nt, 260, 4, coord(nt), 0.6), 0.3, 0.0009)
    bkit.rough_map(nt, b, noise(nt, 60, 4, coord(nt)), 0.26, 0.48)
    nt, b = rk.iron(M, 'lame', 0.38, rust=0.12, scale=70, base=(0.1, 0.098, 0.095))
    bkit.bump(nt, b, noise(nt, 260, 4, coord(nt), 0.6), 0.3, 0.0009)
    rk.gilt_bronze(M, 'rivet', 0.3, cavity=0.002, worn=0.2, scale=80)
    rk.gilt_bronze(M, 'trim', 0.3, cavity=0.003, worn=0.2, scale=60)
    rk.plain(M, 'lace', (0.42, 0.04, 0.035), 0.72, scale=300)
    # the openwork: a gilt strip pierced in a row of hearts and circles, the holes shown dark
    nt, b = rk.gilt_bronze(M, 'openwork', 0.3, cavity=0.003, worn=0.15, scale=60)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    fu = mn(nt, 'SUBTRACT', mn(nt, 'FRACT', u), 0.5)
    dv = mn(nt, 'SUBTRACT', v, 0.5)
    r = mn(nt, 'SQRT', mn(nt, 'ADD', mn(nt, 'MULTIPLY', fu, fu), mn(nt, 'MULTIPLY', mn(nt, 'MULTIPLY', dv, dv), 0.18)))
    hole = mn(nt, 'MULTIPLY', mn(nt, 'LESS_THAN', r, 0.3), mn(nt, 'GREATER_THAN', r, 0.17))
    link(nt, mix_rgb(nt, hole, b.inputs['Base Color'].links[0].from_socket, (0.01, 0.008, 0.006)), b.inputs['Base Color'])
    bkit.bump(nt, b, mn(nt, 'SUBTRACT', 1.0, hole), 0.8, 0.0008)
    # the pheasant's tail: barred black and gold over warm brown, a pale shaft
    nt, b = make(M, 'pheasant', 0.55)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    mu = mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', u, 0.5))
    bars = mn(nt, 'GREATER_THAN', mn(nt, 'SINE', mn(nt, 'ADD', mn(nt, 'MULTIPLY', v, 90.0), mn(nt, 'MULTIPLY', mu, -9.0))), 0.55)
    col = mix_rgb(nt, bars, (0.32, 0.17, 0.06), (0.03, 0.02, 0.015))
    col = mix_rgb(nt, mn(nt, 'LESS_THAN', mu, 0.04), col, (0.62, 0.52, 0.36))
    link(nt, col, b.inputs['Base Color'])
    b.inputs['Sheen Weight'].default_value = 0.4

VIEWS = (((-0.6, -0.85, 0.25), (0, 0, 0.05), 50), ((0.0, -1.05, 0.12), (0, 0, 0.05), 50), ((-1.0, 0.25, 0.14), (0, 0, 0.04), 50))
sizes = {'bowl': 0.5, 'lame': 0.5, 'rivet': 0.125, 'trim': 0.5, 'lace': 0.125, 'openwork': 0.25, 'pheasant': 0.25}
sizes = {k: v for k, v in sizes.items() if k in M}
objs = bkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=None,
                   pbr=tuple(k for k in ('bowl', 'lame', 'openwork') if k in M), pbr_scale=0.5)
print('[baekje]', VARIANT, 'triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
