"""
The helmet of upright plates (종장판주, 縱長板冑) that Silla and Gaya shared, modelled in Blender for
the relic hall and the hall of dress.

    blender -b --python scripts/blender/silla-helm.py -- static/models/relics/silla-helm.glb [--preview <png>] [--quick]

RECORD: iron helmets of the 4th and 5th centuries from the tombs of Gyeongju (Sara-ri, Jjokssaem),
of Bokcheon-dong, Busan, and of Gaya (Daeseong-dong, Gimhae; Jisan-dong, Goryeong): a tall bell of
long narrow strips, each bowed like a barrel stave, laid edge over edge and riveted, every strip
with its own line of rivets; a small domed cap (복발) closing the top, often with a tube for a
crest; cheek guards and a neck guard of small lamellae laced in rows, each row hanging outside the
one above (static/research/silla-sara-ri-armor.jpg, gaya-iron-armor-helmet.jpg).
READING: the strips' slight forward lean at the top; the lacing in red; the iron shown as made,
oiled and dark, not as dug up.
INVENTION: the red tuft at the crown (the chronicle's); the count of rivets and lamellae.

Z is up; the front faces -Y (glTF +Z). The origin is on the brow line, as the code's helmets
(src/lib/stage/build/relicHelms.ts, sillaPlateHelm; helmKit RX 0.099).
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
bkit.reset()
rk.quick_on_cpu(QUICK)
TAU = 2 * math.pi
Z = Vector((0, 0, 1))
rnd = random.Random(450)

H = 0.215
TOPV = 0.95


def prof(t):
    k = (1 - t) ** 0.6 * (1 + 0.1 * math.sin(t * math.pi)) * 0.96 + 0.2 * t
    return max(0.06, min(1.02, k))


def at(a, z, d=0.0):
    p = rk.on_head(a, prof(min(1.0, z / H)) if z > 0 else 1.0, z, d)
    if z > 0:
        p.y -= 0.012 * (z / H) ** 2       # the crown leans a little forward
    return p


def out(a, z):
    return (at(a, z, 1.0) - at(a, z, 0.0)).normalized()


# ------------------------------------------------------------------ the bell: 24 strips, bowed, laid edge over edge, one line of rivets to a strip
ZT = H * TOPV
NS = 24
rk.skin('iron', lambda u, v: at(u * TAU, 0.0 + v * (ZT - 0.004), 0.0025), 72, 20, 0.0014, close_u=True)
riv = []
for k in range(NS):
    ak = k * TAU / NS
    half = TAU / NS * 0.56
    over = k % 2

    def strip(u, v, ak=ak, half=half, over=over):
        z = 0.0 + v * (ZT - 0.008)
        bow = 0.0011 * (1 - (2 * u - 1) ** 2)
        return at(ak + (u - 0.5) * 2 * half, z, 0.0036 + 0.0014 * over + bow)

    rk.skin('iron', strip, 3, 16, 0.0013, uv=(1.0, 1.0))
    if over:
        for j in range(7):
            p = strip(0.86, 0.06 + j * 0.13)
            riv.append((p, out(ak, p.z)))
rk.rivets('rivet', riv, r=0.0021, h=0.0014)

# the brow band, riveted over the strips' feet
B0, B1 = -0.012, 0.022
rk.skin('iron', lambda u, v: at(u * TAU, B0 + v * (B1 - B0), 0.0064), 72, 2, 0.0018, close_u=True)
for zz in (B0, B1):
    rk.tube('iron', [at(i / 72 * TAU, zz, 0.0074) for i in range(73)], 0.0016, seg=5)
rk.rivets('rivet', [(at(a, (B0 + B1) / 2, 0.0084), out(a, 0)) for a in [(i + 0.5) * TAU / NS for i in range(NS)]], r=0.0023, h=0.0015)

# ------------------------------------------------------------------ the cap: a small dome over the strips' tops, and the tube with its red tuft
CY = at(0, ZT, 0).y * 0 + (at(0, ZT, 0).y + at(math.pi, ZT, 0).y) / 2
cap_c = Vector((0, CY, ZT - 0.012))
rk.revolve('iron', [(0.0, -0.002), (0.038, -0.002), (0.039, 0.004), (0.033, 0.014), (0.02, 0.021), (0.009, 0.024),
                    (0.0065, 0.026), (0.0065, 0.05), (0.0085, 0.052), (0.0085, 0.056), (0.0, 0.056)], seg=28, at=tuple(cap_c), cap_bottom=True)
rk.rivets('rivet', [(cap_c + Vector((math.cos(a) * 0.034, math.sin(a) * 0.034, 0.007)), Vector((math.cos(a), math.sin(a), 0.8))) for a in [i * TAU / 8 for i in range(8)]], r=0.0022, h=0.0014)
TOPP = cap_c + Vector((0, 0, 0.054))
for i in range(36):
    ang = i / 36 * TAU + rnd.uniform(-0.08, 0.08)
    c, sn = math.cos(ang), math.sin(ang)
    h = rnd.uniform(0.045, 0.07)
    ctrl = [TOPP, TOPP + Vector((c * 0.008, sn * 0.008, h * 0.6)), TOPP + Vector((c * 0.022, sn * 0.022 + 0.008, h)), TOPP + Vector((c * 0.034, sn * 0.034 + 0.02, h * 0.82))]
    spine = rk.spline(ctrl, 8)
    side = Vector((-sn, c, 0))
    wid = rnd.uniform(0.006, 0.009)

    def lock(u, v, spine=spine, side=side, wid=wid):
        k_ = min(len(spine) - 2, int(v * (len(spine) - 1)))
        f = v * (len(spine) - 1) - k_
        return spine[k_].lerp(spine[k_ + 1], f) + side * (u - 0.5) * wid * (1 - 0.55 * v ** 1.4)

    rk.skin('hair', lock, 1, 8, 0.0007)

# ------------------------------------------------------------------ cheek guards and neck guard: lamellae in rows, each row outside the one above


def curtain(a0, a1, rows, top, row_h, reach, flare):
    for r in range(rows):
        zt = top - r * row_h * 0.76

        def row(u, v, r=r, zt=zt):
            a = a0 + (a1 - a0) * u
            return at(a, zt - row_h * v, reach + flare * (r + v) / rows + 0.0018 * r)

        span = abs(a1 - a0) * rk.HY
        rk.skin('lame', row, max(8, int(span / 0.012)), 2, 0.0013, uv=(span / 0.0118, 1.0))
        rk.tube('cord', [row(i / 40, 0.14) + out(a0 + (a1 - a0) * i / 40, 0) * 0.0012 for i in range(41)], 0.0011, seg=4)


curtain(1.85, TAU - 1.85, 4, B0 - 0.002, 0.036, 0.0085, 0.034)
for s in (1, -1):
    curtain(s * 0.95, s * 1.9, 3, B0 - 0.002, 0.034, 0.0095, 0.012)

# ------------------------------------------------------------------ materials
M = {}
mn = bkit.math_node
IR = (0.105, 0.1, 0.095)
nt, b = rk.iron(M, 'iron', 0.4, rust=0.22, scale=70, base=IR)
bkit.bump(nt, b, noise(nt, 240, 4, coord(nt), 0.6), 0.35, 0.0009)
bkit.rough_map(nt, b, noise(nt, 50, 4, coord(nt)), 0.3, 0.55)
rk.iron(M, 'rivet', 0.32, rust=0.1, scale=80, base=tuple(x * 1.25 for x in IR))
nt, b = rk.iron(M, 'lame', 0.42, rust=0.22, scale=70, base=IR)
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
link(nt, bkit.piece_uv(nt, 'UVMap'), sep.inputs[0])
fu = mn(nt, 'FRACT', sep.outputs['X'])
gap = mn(nt, 'MINIMUM', 1.0, mn(nt, 'MULTIPLY', mn(nt, 'MINIMUM', fu, mn(nt, 'SUBTRACT', 1.0, fu)), 14.0))
bkit.bump(nt, b, mn(nt, 'MULTIPLY', gap, mn(nt, 'SUBTRACT', 1.0, mn(nt, 'MULTIPLY', mn(nt, 'ABSOLUTE', mn(nt, 'SUBTRACT', fu, 0.5)), 0.8))), 0.8, 0.0012)
link(nt, mix_rgb(nt, mn(nt, 'MULTIPLY', mn(nt, 'SUBTRACT', 1.0, gap), 0.6), b.inputs['Base Color'].links[0].from_socket, (0.02, 0.018, 0.017)), b.inputs['Base Color'])
rk.plain(M, 'cord', (0.4, 0.03, 0.03), 0.75, scale=400, vary=0.2)
nt, b = make(M, 'hair', 0.5)
streak = noise(nt, 1.0, 3, bkit.scaled(nt, bkit.piece_uv(nt, 'UVMap'), 40, 1.5, 1))
link(nt, ramp(nt, streak, [(0.3, (0.24, 0.006, 0.012)), (0.7, (0.55, 0.02, 0.03))]), b.inputs['Base Color'])
b.inputs['Sheen Weight'].default_value = 0.3

VIEWS = (((-0.6, -0.9, 0.28), (0, 0, 0.06), 50), ((0.0, -1.1, 0.12), (0, 0, 0.06), 50), ((-1.05, 0.25, 0.16), (0, 0, 0.05), 50))
objs = bkit.finish(OUT, M, {'iron': 1.0, 'rivet': 0.125, 'lame': 0.5, 'cord': 0.125, 'hair': 0.25}, tex=TEX, preview=PREVIEW, quick=QUICK,
                   views=VIEWS, ao_distance=0.02, ground=None, pbr=('iron', 'lame'), pbr_scale=0.5)
print('[silla]', 'triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
