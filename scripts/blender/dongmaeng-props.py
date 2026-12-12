"""
The things of the Dongmaeng rite at the Suhyeol (국동대혈): one prop per run.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/dongmaeng-props.py -- \
        static/models/sites/dongmaeng-torch.glb --prop torch [--preview <png>] [--quick]

Props: torch, table, su, seat, litter.

RECORD:
- Records of the Three Kingdoms 30 (Goguryeo): "East of the country is a great cave called Suhyeol. In the
  tenth month, at the great gathering of the realm, they welcome the god Su and return to the east of the
  capital to sacrifice to him, and set a wooden su (木隧) on the god's seat."
- Book of Zhou 49: Goguryeo keeps two shrines; one to the god of Buyeo, "carved of wood in the image of a
  woman" (刻木作婦人之象), said to be the mother of the founder (Yuhwa). The other to Gaodeng, his son.
- Samguk Sagi (Yuri 19 and 21; Sansang 12): the pig kept for the suburban sacrifice (郊豕) runs off and is
  chased; the pig is Goguryeo's sacrificial beast.
- Goguryeo's burnished grey-black pottery: four-lugged jars (사이호), steamers (시루) with holes in the
  floor, from Ji'an and Pyongyang tombs and forts. Low legged tables in the Gakjeochong and Muyongchong murals.
READING: that the wooden su is a carved figure of the goddess (after the Book of Zhou's wooden woman), and
  that the god of the cave is Yuhwa, as most Korean scholars now read it; the pine-knot torches (관솔불);
  the pole litter.
INVENTION: every measure, the face of the su, the silk wrapped round it, the litter's form.

Z is up in Blender (Y-up in the glb). Each prop's origin is on the ground under its middle.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between, sweep  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:]
PROP = argv[argv.index('--prop') + 1] if '--prop' in argv else 'torch'
bkit.reset()
rng = random.Random({'torch': 3, 'table': 5, 'su': 7, 'litter': 11, 'seat': 13}.get(PROP, 1))
M = {}


def ring_at(name, c, r, t, axis=(0, 0, 1), seg=14):
    """A rope ring round centre c, radius r, rope thickness t, in the plane normal to axis."""
    ax = Vector(axis).normalized()
    u = ax.orthogonal().normalized()
    v = ax.cross(u)
    pts = [Vector(c) + (u * math.cos(a) + v * math.sin(a)) * r for a in [2 * math.pi * i / seg for i in range(seg + 1)]]
    sweep(name, pts, lambda i: ax, [(math.cos(q) * t, math.sin(q) * t) for q in [2 * math.pi * k / 6 for k in range(7)]])


def straw_rope_mat(name='rope'):
    nt, b = make(M, name, 0.95)
    c = coord(nt)
    tw = noise(nt, 60, 3, c)
    link(nt, ramp(nt, tw, [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.52, 0.42, 0.24))]), b.inputs['Base Color'])
    bkit.bump(nt, b, tw, 0.8, 0.004)


def pottery_mat(name='pot'):
    """Goguryeo's burnished grey-black ware: a dull sheen, kiln mottling, a little ash."""
    nt, b = make(M, name, 0.5)
    c = coord(nt)
    col = ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.07, 0.068, 0.066)), (0.7, (0.15, 0.14, 0.13))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 9, 6, c, 0.7), [(0.56, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))]), col, (0.3, 0.27, 0.22))
    link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, noise(nt, 12, 5, c), 0.35, 0.7)
    bkit.bump(nt, b, bkit.wave(nt, 26, 0.6, 2, c, direction='Z'), 0.25, 0.003)



def matte(M):
    """Keep each material's mean roughness as one value: the baked roughness pictures came out glossy."""
    for name, (_m, nt, b) in M.items():
        for lk in list(b.inputs['Roughness'].links):
            nt.links.remove(lk)
        b.inputs['Roughness'].default_value = bkit.ROUGH[name]


def finish(*a, **k):
    matte(M)
    bkit.finish(*a, **k)


JAR = [(0.0, 0.0), (0.2, 0.0), (0.27, 0.06), (0.4, 0.3), (0.44, 0.48), (0.4, 0.66), (0.28, 0.8), (0.2, 0.86), (0.19, 0.92), (0.25, 0.99), (0.235, 1.0), (0.165, 0.92), (0.0, 0.92)]


def jar(x, y, z, s, lugs=4):
    lathe('pot', [(r * s, h * s) for (r, h) in JAR], x, y, z, 20)
    for k in range(lugs):
        a = math.pi / 4 + k * math.pi / 2
        box('pot', x + math.cos(a) * 0.41 * s, y + math.sin(a) * 0.41 * s, z + 0.66 * s, 0.05 * s, 0.1 * s, 0.07 * s, rz=a)


# ====================================================================== the torch
if PROP == 'torch':
    # a split-pine stake driven at a slight lean, a bundle of resinous pine-knot splints bound on top
    lean = Vector((rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04), 1)).normalized()
    top = lean * 2.0
    beam_between('stake', -lean * 0.35, top, 0.045, 0.035, 9)
    # the bundle: splints round the stake head, flaring a little at the burning end
    base = top - lean * 0.05
    n = 13
    for i in range(n):
        a = 2 * math.pi * i / n + rng.uniform(-0.1, 0.1)
        r0 = 0.05 + rng.uniform(-0.008, 0.008)
        off = Vector((math.cos(a), math.sin(a), 0))
        a0 = base + off * r0
        a1 = base + lean * rng.uniform(0.62, 0.72) + off * (r0 + 0.025)
        mid = a0.lerp(a1, 0.78)
        beam_between('splint', a0, mid, 0.017, 0.019, 5)
        beam_between('char', mid, a1, 0.019, 0.012, 5)
    beam_between('char', base + lean * 0.5, base + lean * 0.74, 0.045, 0.03, 8)
    for h in (0.1, 0.3, 0.46):
        ring_at('rope', base + lean * h, 0.072, 0.011, lean)
    bkit.timber(M, 'stake', (0.07, 0.05, 0.032), (0.15, 0.105, 0.065), axis='Z')
    bkit.timber(M, 'splint', (0.11, 0.055, 0.02), (0.24, 0.12, 0.045), axis='Z', grain_scale=2.0, rough=(0.35, 0.6))
    nt, b = make(M, 'char', 0.85)
    c = coord(nt)
    hot = ramp(nt, noise(nt, 30, 4, c), [(0.55, (0, 0, 0)), (0.7, (1, 1, 1))])
    link(nt, mix_rgb(nt, hot, ramp(nt, noise(nt, 14, 5, c), [(0.3, (0.012, 0.01, 0.009)), (0.7, (0.05, 0.04, 0.03))]), (0.35, 0.09, 0.02)), b.inputs['Base Color'])
    bkit.bump(nt, b, noise(nt, 40, 4, c), 0.8, 0.004)
    straw_rope_mat()
    VIEWS = (((2.6, -3.6, 1.7), (0, 0, 1.25), 32), ((0.6, -0.9, 2.6), (0, 0, 2.25), 40))
    finish(OUT, M, {'stake': 0.25, 'splint': 0.25, 'char': 0.125, 'rope': 0.125}, tex=1024, preview=PREVIEW, quick=QUICK,
                views=VIEWS, ao_distance=0.15, ground=0.0, pbr=True)

# ====================================================================== the offering table and the pig
elif PROP == 'table':
    # a low legged table of the murals, 2.0 by 0.9, the top 0.5 up; its top and legs lacquered black-red
    TW, TD, TH = 2.0, 0.9, 0.5
    box('table', 0, 0, TH - 0.03, TW, TD, 0.06)
    for sx in (-1, 1):
        for sy in (-1, 1):
            # bowed legs as in the Gakjeochong feast tables
            pts = [Vector((sx * (TW / 2 - 0.12) + sx * 0.06 * math.sin(math.pi * t), sy * (TD / 2 - 0.1), TH - 0.06 - t * (TH - 0.06))) for t in [i / 6 for i in range(7)]]
            sweep('table', pts, (1, 0, 0), [(-0.03, -0.03), (0.03, -0.03), (0.03, 0.03), (-0.03, 0.03), (-0.03, -0.03)], smooth=False)
    box('table', 0, 0, TH - 0.08, TW - 0.2, 0.05, 0.05)
    # two four-lugged wine jars, a steamer of millet cakes on its pot, three bowls of grain and of meat
    jar(-0.65, 0.12, TH, 0.42)
    jar(-0.2, 0.18, TH, 0.36)
    # the steamer (시루): a wide bowl on a jar, holes in its floor
    lathe('pot', [(0.0, 0.0), (0.12, 0.0), (0.18, 0.05), (0.2, 0.16), (0.16, 0.22), (0.14, 0.23), (0.0, 0.23)], 0.35, 0.1, TH, 18)
    lathe('pot', [(0.0, 0.0), (0.1, 0.0), (0.22, 0.2), (0.235, 0.21), (0.228, 0.22), (0.0, 0.22)], 0.35, 0.1, TH + 0.23, 18)
    lathe('cake', [(0.0, 0.0), (0.2, 0.0), (0.21, 0.04), (0.19, 0.07), (0.0, 0.08)], 0.35, 0.1, TH + 0.41, 16)
    for i, x in enumerate((-0.55, -0.05, 0.75)):
        lathe('pot', [(0.0, 0.0), (0.06, 0.0), (0.06, 0.04), (0.16, 0.06), (0.21, 0.13), (0.2, 0.135), (0.0, 0.07)], x, -0.24, TH, 16)
        lathe('grain' if i < 2 else 'meat', [(0.0, 0.0), (0.18, 0.0), (0.14, 0.04), (0.07, 0.07), (0.0, 0.08)], x, -0.24, TH + 0.1, 12)
    jar(0.78, 0.18, TH, 0.3)
    # the pig, scalded white and laid on a board in front of the table (the 郊豕 of the Samguk Sagi)
    PX, PY = 0.0, -1.05
    box('board', PX, PY, 0.04, 1.5, 0.62, 0.08)
    body = []
    for i in range(9):
        t = i / 8
        r = 0.23 * math.sin(math.pi * (0.12 + 0.82 * t)) ** 0.6
        body.append((r, t))
    # the body lies along x: build it upright then lay it down
    pp = part('pig')
    nb = len(pp.bm.verts)
    lathe('pig', [(r, -0.55 + t * 1.1) for (r, t) in body], 0, 0, 0, 14)
    pp.bm.verts.ensure_lookup_table()
    for v in pp.bm.verts[nb:]:
        x, y, z = v.co
        v.co = Vector((PX + z, PY + y * 0.9, 0.08 + 0.2 + x * 0.85))
    # head and snout toward +x, ears, folded legs
    lathe('pig', [(0.0, 0.0), (0.12, 0.02), (0.15, 0.12), (0.12, 0.24), (0.075, 0.33), (0.07, 0.36), (0.0, 0.365)], 0, 0, 0, 12)
    pp.bm.verts.ensure_lookup_table()
    nh = len(pp.bm.verts) - 7 * 12
    for v in pp.bm.verts[nh:]:
        x, y, z = v.co
        v.co = Vector((PX + 0.5 + z, PY + y, 0.27 + x * 0.9 - z * 0.15))
    for s in (-1, 1):
        bkit.extrude_profile('pig', [(-0.05, 0.0), (0.05, 0.0), (0.0, 0.13)], 0.015, (PX + 0.58, PY + s * 0.09, 0.38), rz=math.pi / 2 + s * 0.3)
        for dx in (-0.32, 0.3):
            beam_between('pig', (PX + dx, PY + s * 0.1, 0.18), (PX + dx + 0.18, PY + s * 0.16, 0.12), 0.045, 0.035, 8)
    beam_between('pig', (PX - 0.55, PY, 0.32), (PX - 0.62, PY + 0.04, 0.26), 0.015, 0.008, 6)
    bkit.timber(M, 'table', (0.03, 0.012, 0.01), (0.1, 0.03, 0.02), axis='X', lacquer=True, rough=(0.35, 0.55))
    bkit.timber(M, 'board', (0.24, 0.17, 0.1), (0.4, 0.3, 0.18), axis='X')
    pottery_mat()
    nt, b = make(M, 'cake', 0.85)
    link(nt, ramp(nt, noise(nt, 20, 5, coord(nt)), [(0.3, (0.62, 0.55, 0.38)), (0.7, (0.78, 0.7, 0.5))]), b.inputs['Base Color'])
    nt, b = make(M, 'grain', 0.9)
    c = coord(nt)
    link(nt, ramp(nt, bkit.voronoi(nt, 300, c), [(0.2, (0.5, 0.4, 0.12)), (0.6, (0.75, 0.62, 0.25))]), b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.voronoi(nt, 300, c), 0.6, 0.002)
    nt, b = make(M, 'meat', 0.55)
    link(nt, ramp(nt, noise(nt, 18, 5, coord(nt)), [(0.3, (0.32, 0.1, 0.07)), (0.7, (0.5, 0.2, 0.14))]), b.inputs['Base Color'])
    nt, b = make(M, 'pig', 0.6)
    c = coord(nt)
    link(nt, ramp(nt, noise(nt, 4, 5, c), [(0.3, (0.5, 0.33, 0.27)), (0.7, (0.64, 0.45, 0.37))]), b.inputs['Base Color'])
    bkit.bump(nt, b, noise(nt, 60, 4, c), 0.3, 0.002)
    VIEWS = (((2.2, -3.0, 1.7), (0, -0.3, 0.4), 40), ((0.8, -2.2, 0.9), (0.2, -0.9, 0.25), 35))
    finish(OUT, M, {'table': 0.5, 'board': 0.25, 'pot': 0.5, 'cake': 0.125, 'grain': 0.125, 'meat': 0.0625, 'pig': 0.25},
                tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.25, ground=0.0, bevels={'table': 0.006, 'board': 0.01}, pbr=True)

# ====================================================================== the wooden su
elif PROP == 'su':
    # a carved woman of wood, 1.5 m, hands folded in her sleeves, hair in a topknot, standing on a round foot
    H = 1.5
    prof = [(0.0, 0.0), (0.26, 0.0), (0.27, 0.08), (0.23, 0.1), (0.24, 0.3), (0.215, 0.6), (0.19, 0.82), (0.175, 0.95),
            (0.2, 1.02), (0.17, 1.08), (0.09, 1.12), (0.07, 1.16), (0.11, 1.22), (0.12, 1.3), (0.11, 1.37), (0.085, 1.42),
            (0.05, 1.46), (0.055, 1.5), (0.0, 1.52)]
    lathe('su', [(r, h * H / 1.5) for (r, h) in prof], 0, 0, 0, 20)
    # the sleeves meeting in front, and the face cut flat on the front of the head
    # the hands hidden in the sleeves: one rounded muff in front of the waist, the sleeves falling from the shoulders
    for s in (-1, 1):
        beam_between('su', (s * 0.17, -0.02, 1.02), (s * 0.09, -0.17, 0.8), 0.07, 0.075, 12)
    beam_between('su', (-0.11, -0.19, 0.78), (0.11, -0.19, 0.78), 0.085, 0.085, 12)
    # the face: a flat oval plane cut into the front of the head, a ridge of nose, the brow
    lathe('face', [(0.0, 0.0), (0.06, 0.004), (0.075, 0.02), (0.07, 0.03), (0.0, 0.032)], 0, -0.095, 1.29, 16)
    pf = part('face')
    pf.bm.verts.ensure_lookup_table()
    for v in pf.bm.verts[-16 * 5:]:
        x, y, z = v.co
        dy, dz = y + 0.095, z - 1.29
        v.co = Vector((x, -0.095 - dz, 1.29 + dy * 1.25))
    box('su', 0, -0.122, 1.295, 0.016, 0.02, 0.045)
    # the silk she is wrapped in for the day: a white sash crossed over the breast, a red band at the waist
    for s in (-1, 1):
        pts = [Vector((math.cos(a) * 0.205, math.sin(a) * 0.205, 0.65 + 0.35 * ((a + math.pi) / (2 * math.pi)) * s + (0.35 if s < 0 else 0))) for a in [-math.pi + 2 * math.pi * i / 24 for i in range(25)]]
        sweep('silk', pts, (0, 0, 1), [(-0.045, 0.0), (0.045, 0.0), (0.045, 0.012), (-0.045, 0.012)], smooth=True)
    lathe('band', [(0.218, -0.04), (0.226, -0.02), (0.226, 0.02), (0.218, 0.04)], 0, 0, 0.66, 20)
    bkit.timber(M, 'su', (0.1, 0.065, 0.04), (0.2, 0.14, 0.085), axis='Z', grain_scale=1.4)
    nt, b = make(M, 'face', 0.7)
    link(nt, ramp(nt, noise(nt, 10, 4, coord(nt)), [(0.3, (0.5, 0.36, 0.26)), (0.7, (0.6, 0.45, 0.32))]), b.inputs['Base Color'])
    nt, b = make(M, 'silk', 0.55)
    c = coord(nt)
    link(nt, ramp(nt, noise(nt, 6, 4, c), [(0.3, (0.78, 0.76, 0.7)), (0.7, (0.88, 0.86, 0.8))]), b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.wave(nt, 80, 0.5, 1, c, direction='Z'), 0.2, 0.001)
    nt, b = make(M, 'band', 0.6)
    link(nt, ramp(nt, noise(nt, 8, 4, coord(nt)), [(0.3, (0.42, 0.05, 0.03)), (0.7, (0.55, 0.1, 0.05))]), b.inputs['Base Color'])
    VIEWS = (((1.0, -2.4, 1.3), (0, 0, 0.85), 45), ((0.3, -0.9, 1.35), (0, 0, 1.2), 45))
    finish(OUT, M, {'su': 0.5, 'face': 0.125, 'silk': 0.25, 'band': 0.0625}, tex=1024, preview=PREVIEW, quick=QUICK,
                views=VIEWS, ao_distance=0.2, ground=0.0, pbr=True)

# ====================================================================== the god's seat by the water
elif PROP == 'seat':
    # an earth platform 4.4 m square and 0.7 high, faced with river cobbles, two stone steps on the front (-y),
    # a straw mat, a low dais at the back for the su, and a white hemp awning on four poles
    S, H = 2.2, 0.7
    box('earthwork', 0, 0, H / 2 - 0.05, 2 * S, 2 * S, H + 0.1)
    # the cobbles: one course round the foot, a second set back above it
    for course, (z, inset) in enumerate(((0.16, 0.0), (0.44, 0.06))):
        for side in range(4):
            n = 14
            for i in range(n):
                t = -S + (i + 0.5) * 2 * S / n + rng.uniform(-0.05, 0.05)
                r = rng.uniform(0.1, 0.2)
                o = S + 0.04 - inset
                x, y = [(t, -o), (o, t), (-t, o), (-o, -t)][side]
                if side == 0 and abs(t) < 0.75 and course == 0:
                    continue
                lathe('cobble', [(0.0, -r * 0.8), (r * 0.8, -r * 0.6), (r, 0.0), (r * 0.8, r * 0.6), (0.0, r * 0.75)], x, y, z, 8, a0=rng.random())
    for k in range(2):
        box('step', 0, -S - 0.55 + k * 0.28, 0.13 + k * 0.24, 1.5, 0.5, 0.26 + k * 0.24)
    # the mat of rice straw, its woven edge
    box('mat', 0, -0.25, H + 0.015, 3.0, 2.6, 0.03)
    # the dais where the su is set
    box('dais', 0, 1.0, H + 0.17, 1.3, 1.1, 0.34)
    # the awning
    for sx in (-1, 1):
        for sy in (-1, 1):
            beam_between('pole', (sx * (S - 0.25), sy * (S - 0.25), 0.2), (sx * (S - 0.25), sy * (S - 0.25), H + 2.9), 0.05, 0.04, 8)
    rows = []
    for j in range(9):
        y = -S - 0.1 + (2 * S + 0.2) * j / 8
        row = []
        for i in range(9):
            x = -S - 0.1 + (2 * S + 0.2) * i / 8
            row.append((x, y, H + 2.95 - 0.22 * math.cos(math.pi * x / (2 * S + 0.2)) * math.cos(math.pi * y / (2 * S + 0.2))))
        rows.append(row)
    bkit.grid_surface('awning', rows)
    for sy in (-1, 1):
        box('awning', 0, sy * (S + 0.1), H + 2.82, 2 * S + 0.2, 0.01, 0.3)
    # the ropes that stay the poles
    for sx in (-1, 1):
        for sy in (-1, 1):
            beam_between('rope', (sx * (S - 0.25), sy * (S - 0.25), H + 2.85), (sx * (S + 1.3), sy * (S + 1.3), 0.0), 0.012, 0.012, 5)
    nt, b = make(M, 'earthwork', 0.95)
    c = coord(nt)
    link(nt, ramp(nt, noise(nt, 2.5, 6, c), [(0.3, (0.27, 0.21, 0.14)), (0.7, (0.36, 0.29, 0.2))]), b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.wave(nt, 9, 1.5, 3, c, direction='Z'), 0.4, 0.01)
    bkit.dressed_stone(M, 'cobble', (0.24, 0.23, 0.21), pieces=False, grime=None, lichen=0.3, scale=4.0)
    bkit.dressed_stone(M, 'step', (0.28, 0.27, 0.24), pieces=False, grime=None, lichen=0.4, scale=2.0)
    nt, b = make(M, 'mat', 0.9)
    c = coord(nt)
    link(nt, ramp(nt, bkit.wave(nt, 90, 0.3, 1, c, direction='X'), [(0.3, (0.42, 0.34, 0.18)), (0.7, (0.56, 0.46, 0.26))]), b.inputs['Base Color'])
    bkit.timber(M, 'dais', (0.05, 0.02, 0.015), (0.14, 0.04, 0.025), axis='X', lacquer=True, rough=(0.35, 0.55))
    bkit.timber(M, 'pole', (0.12, 0.08, 0.05), (0.24, 0.17, 0.1), axis='Z')
    nt, b = make(M, 'awning', 0.85)
    c = coord(nt)
    link(nt, ramp(nt, noise(nt, 4, 4, c), [(0.3, (0.7, 0.68, 0.6)), (0.7, (0.8, 0.78, 0.7))]), b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.wave(nt, 140, 0.4, 1, c, direction='X'), 0.25, 0.001)
    straw_rope_mat()
    VIEWS = (((5.5, -8.0, 4.0), (0, 0, 1.2), 35), ((1.5, -4.5, 1.8), (0, 0.6, 0.9), 35))
    finish(OUT, M, {'earthwork': 0.5, 'cobble': 0.25, 'step': 0.125, 'mat': 0.25, 'dais': 0.125, 'pole': 0.125, 'awning': 0.25, 'rope': 0.0625},
                tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.4, ground=0.0, bevels={'step': 0.02, 'dais': 0.01}, pbr=True)

# ====================================================================== the litter that carries her
elif PROP == 'litter':
    # two poles 4 m long on the bearers' shoulders (1.4 m), a plank floor, four posts, a cloth canopy
    Z = 1.4
    for s in (-1, 1):
        beam_between('pole', (-2.0, s * 0.42, Z), (2.0, s * 0.42, Z), 0.045, 0.045, 10)
    box('frame', 0, 0, Z + 0.07, 1.1, 1.0, 0.06)
    for sx in (-1, 1):
        for sy in (-1, 1):
            beam_between('frame', (sx * 0.5, sy * 0.45, Z + 0.1), (sx * 0.5, sy * 0.45, Z + 1.85), 0.03, 0.03, 8)
    # the canopy: a cloth roof sagging between the posts, with a hanging valance
    rows = []
    for j in range(7):
        y = -0.55 + 1.1 * j / 6
        row = []
        for i in range(9):
            x = -0.62 + 1.24 * i / 8
            row.append((x, y, Z + 1.95 + 0.12 * math.cos(math.pi * (x / 1.24)) * math.cos(math.pi * (y / 1.1)) - 0.05))
        rows.append(row)
    bkit.grid_surface('canopy', rows)
    for s in (-1, 1):
        box('canopy', 0, s * 0.55, Z + 1.82, 1.24, 0.01, 0.22)
        box('canopy', s * 0.62, 0, Z + 1.82, 0.01, 1.1, 0.22)
    bkit.timber(M, 'pole', (0.2, 0.14, 0.08), (0.34, 0.24, 0.14), axis='X')
    bkit.timber(M, 'frame', (0.25, 0.04, 0.02), (0.42, 0.08, 0.04), axis='Z', lacquer=True)
    nt, b = make(M, 'canopy', 0.8)
    c = coord(nt)
    link(nt, ramp(nt, noise(nt, 5, 4, c), [(0.3, (0.36, 0.05, 0.035)), (0.7, (0.48, 0.09, 0.05))]), b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.wave(nt, 120, 0.5, 1, c, direction='X'), 0.2, 0.001)
    VIEWS = (((3.4, -4.0, 2.8), (0, 0, 1.8), 40),)
    finish(OUT, M, {'pole': 0.25, 'frame': 0.25, 'canopy': 0.25}, tex=1024, preview=PREVIEW, quick=QUICK,
                views=VIEWS, ao_distance=0.2, ground=0.0, pbr=True)
