"""
The Goguryeo warship of the vehicle hall, modelled in Blender. Same measure as the code-built ship
(src/lib/stage/build/boats.ts, kind 'goguryeo'): 25 m long, 6 m in the beam, draft 1.3 m.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-ship.py -- \
        static/models/vehicles/goguryeo-ship.glb [--preview <png>] [--quick]

RECORD: Goguryeo had a navy (Gwanggaeto's stele: a fleet against Baekje in 396); no Goguryeo hull
survives. READING: the hull follows the Korean hulls that do survive (flat bottom, thick strakes
stepped one over the next, cross-beams whose ends pass through the sides, square transoms at bow
and stern, a deep rudder). INVENTION: the stern castle, the shields, the sails and colours, as the
canon's board draws them.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, bow to +z, as the code ship).
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, sweep, lathe, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, square_between, grid_surface, extrude_profile  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

L, B, DRAFT = 25.0, 6.0, 1.3
BOT = -DRAFT
STERN_Y, BOW_Y = L / 2, -L / 2


def sheer(u):
    """Height of the top of the hull side at u (0 the stern, 1 the bow)."""
    mid = 1.2
    return mid + 1.6 * (1 - u) ** 3 + 0.9 * u ** 3


def half_beam(u, z):
    """Half the beam at u and height z: a flat bottom flaring out to the sheer, narrowing to the transoms."""
    end = min(1.0, (u / 0.18) ** 0.6, ((1 - u) / 0.22) ** 0.6)
    ends = 0.8 * B / 2 * (1 - (1 - u) * 0) if u < 0.5 else 0.48 * B / 2
    full = B / 2
    hb = ends + (full - ends) * end
    t = max(0.0, min(1.0, (z - BOT) / (sheer(u) - BOT)))
    return hb * (0.62 + 0.38 * t ** 0.7)


def y_of(u, z):
    """The transoms rake: the bow leans forward 1.8 m, the stern back 1.1 m, from bottom to sheer."""
    t = max(0.0, min(1.0, (z - BOT) / (sheer(u) - BOT)))
    y = STERN_Y - u * L
    if u > 0.999:
        y -= 1.8 * t
    if u < 0.001:
        y += 1.1 * t
    return y


# ------------------------------------------------------------------ the hull: strakes stepped one over the next
STRAKES = 7
NU = 48
for k in range(STRAKES):
    rows = []
    for j in range(5):
        f = (k + j / 4) / STRAKES
        row = []
        for side in (1,):
            pass
        for i in range(NU + 1):
            u = i / NU
            z = BOT + f * (sheer(u) - BOT)
            # each strake's lower edge stands proud of the one below it
            proud = 0.045 * (1 - j / 4)
            x = half_beam(u, z) + proud
            row.append((x, y_of(u, z), z))
        rows.append(row)
    name = 'band' if k == STRAKES - 1 else ('hull' if k % 2 == 0 else 'hullDark')
    grid_surface(name, rows)
    grid_surface(name, [[(-x, y, z) for (x, y, z) in reversed(r)] for r in rows])
# the flat bottom
bot = []
for i in range(NU + 1):
    u = i / NU
    hb = half_beam(u, BOT)
    bot.append([(-hb, y_of(u, BOT), BOT), (hb, y_of(u, BOT), BOT)])
grid_surface('hullDark', [[r[0] for r in bot], [r[1] for r in bot]])
# transoms: flat boards across bow and stern, planked across
for u, nm in ((0.0, 'hull'), (1.0, 'hull')):
    rows = []
    for j in range(9):
        z = BOT + (sheer(u) - BOT) * j / 8
        hb = half_beam(u, z)
        rows.append([(-hb + 2 * hb * a / 10, y_of(u, z), z) for a in range(11)])
    grid_surface(nm, rows if u == 0 else [list(reversed(r)) for r in rows], smooth=False)
    for j in range(1, 8):
        z = BOT + (sheer(u) - BOT) * j / 8
        hb = half_beam(u, z)
        box('hullDark', 0, y_of(u, z) + (0.03 if u == 0 else -0.03), z, 2 * hb, 0.05, 0.06)
# cross-beams (가룡목) whose squared ends pass out through both sides at two levels
for i in range(1, 12):
    u = 0.08 + 0.84 * i / 12
    for z in (0.15, sheer(u) - 0.55):
        hb = half_beam(u, z)
        box('timber', 0, y_of(u, z), z, 2 * hb + 0.5, 0.2, 0.2)

# ------------------------------------------------------------------ deck, bulwark and rail
DECK = 1.05


def deck_z(u):
    return DECK + 0.8 * (1 - u) ** 3 + 0.5 * u ** 3


rows = []
for i in range(NU + 1):
    u = i / NU
    z = deck_z(u)
    hb = half_beam(u, z) - 0.05
    rows.append([(-hb + 2 * hb * a / 12, y_of(u, z), z) for a in range(13)])
grid_surface('deck', rows)
# deck planks as faint ridges
for a in range(1, 12):
    pts = []
    for i in range(NU + 1):
        u = i / NU
        z = deck_z(u)
        hb = half_beam(u, z) - 0.05
        pts.append(Vector((-hb + 2 * hb * a / 12, y_of(u, z), z + 0.005)))
    sweep('deckDark', pts, (1, 0, 0), [(-0.012, 0), (0.012, 0)], smooth=False)
# bulwark rising above the sheer, and the red rail on it
BW = 0.95
for side in (1, -1):
    low, high, rail_pts = [], [], []
    for i in range(NU + 1):
        u = 0.005 + 0.99 * i / NU
        z0 = sheer(u)
        hb = half_beam(u, z0)
        low.append((side * hb, y_of(u, z0), z0))
        high.append((side * (hb + 0.04), y_of(u, z0), z0 + BW))
        rail_pts.append(Vector((side * (hb + 0.04), y_of(u, z0), z0 + BW + 0.06)))
    grid_surface('band', [low, high] if side > 0 else [high, low])
    sweep('rail', rail_pts, (1, 0, 0), [(-0.12, -0.08), (0.12, -0.08), (0.12, 0.08), (-0.12, 0.08), (-0.12, -0.08)], smooth=False, caps=True)
    # stanchions inside the bulwark
    for i in range(1, 24):
        u = i / 24
        z0 = sheer(u)
        hb = half_beam(u, z0)
        box('timber', side * (hb - 0.14), y_of(u, z0), z0 + BW / 2, 0.12, 0.14, BW - 0.05)
# the bulwark closes across the transoms at bow and stern, with the rail along its top
for u in (0.005, 0.995):
    z0 = sheer(u)
    hb = half_beam(u, z0) + 0.04
    y = y_of(u, z0)
    box('band', 0, y, z0 + BW / 2, 2 * hb, 0.1, BW)
    box('rail', 0, y, z0 + BW + 0.06, 2 * hb + 0.24, 0.24, 0.16)
# shields along the bulwark, red and black, each with a gilt boss
shield_n = round(L * 0.5 / 1.1)
for i in range(shield_n):
    u = 0.3 + 0.5 * (i + 0.5) / shield_n
    for side in (1, -1):
        z0 = sheer(u) + BW * 0.5
        hb = half_beam(u, sheer(u)) + 0.1
        nm = 'shieldRed' if i % 2 == 0 else 'shieldBlack'
        beam_between(nm, (side * hb, y_of(u, z0), z0), (side * (hb + 0.07), y_of(u, z0), z0), 0.42, 0.42, 22)
        beam_between('gilt', (side * (hb + 0.07), y_of(u, z0), z0), (side * (hb + 0.16), y_of(u, z0), z0), 0.09, 0.05, 12)
        # a rim of rawhide lacing
        ring = [Vector((side * (hb + 0.075), y_of(u, z0) + 0.4 * math.cos(a * math.pi / 12), z0 + 0.4 * math.sin(a * math.pi / 12))) for a in range(25)]
        sweep('rope', ring, (1, 0, 0), [(math.cos(q * math.pi / 3) * 0.02, math.sin(q * math.pi / 3) * 0.02) for q in range(7)])

# ------------------------------------------------------------------ oars: ten a side, through ports, blades in the water
for i in range(10):
    u = 0.34 + 0.5 * i / 9
    for side in (1, -1):
        z0 = sheer(u) + 0.25
        hb = half_beam(u, sheer(u))
        y = y_of(u, z0)
        inboard = Vector((side * (hb - 1.2), y + 0.5, z0 + 0.6))
        port = Vector((side * (hb + 0.05), y, z0))
        blade = Vector((side * (hb + 4.6), y - 0.9, -0.25))
        beam_between('oar', inboard, blade, 0.055, 0.045, 8)
        d = (blade - port).normalized()
        square_between('oar', blade - d * 1.1, blade + d * 0.15, 0.04, 0.28, up=(0, 1, 0.2))
        box('hullDark', side * (hb + 0.02), y, z0, 0.08, 0.26, 0.22)

# ------------------------------------------------------------------ the stern castle: one storey, dark red posts, lattice, grey tile
CU = 0.14
cy = y_of(CU, deck_z(CU))
cz = deck_z(CU) + 0.05
CW, CL, CH = 4.0, 5.2, 2.3
for sx in (-1, 1):
    for sy in (-1, 1):
        bkit.cyl('lacquer', sx * CW / 2, cy + sy * CL / 2, cz, cz + CH, 0.12, 0.11, 12)
    bkit.cyl('lacquer', sx * CW / 2, cy, cz, cz + CH, 0.12, 0.11, 12)
for sx in (-1, 1):
    # side walls: panels below, lattice above
    for k in (-1, 1):
        yc = cy + k * CL / 4
        box('panel', sx * CW / 2, yc, cz + 0.45, 0.08, CL / 2 - 0.26, 0.9)
        box('lacquer', sx * CW / 2, yc, cz + 0.92, 0.14, CL / 2 - 0.2, 0.1)
        for q in range(9):
            box('lattice', sx * CW / 2, yc - CL / 4 + 0.15 + q * (CL / 2 - 0.3) / 8, cz + 1.55, 0.05, 0.04, 1.15)
        for q in range(4):
            box('lattice', sx * CW / 2, yc, cz + 1.05 + q * 0.38, 0.05, CL / 2 - 0.26, 0.04)
box('panel', 0, cy + CL / 2, cz + CH / 2, CW - 0.2, 0.08, CH)
for k in (-1, 1):
    box('lattice', k * CW / 4, cy - CL / 2, cz + CH / 2 + 0.2, CW / 2 - 0.3, 0.06, CH - 0.6)
box('lintel', 0, cy - CL / 2, cz + CH - 0.1, CW + 0.25, 0.22, 0.24)
box('lintel', 0, cy + CL / 2, cz + CH - 0.1, CW + 0.25, 0.22, 0.24)
box('lintel', CW / 2, cy, cz + CH - 0.1, 0.22, CL + 0.25, 0.24)
box('lintel', -CW / 2, cy, cz + CH - 0.1, 0.22, CL + 0.25, 0.24)
# its roof: hipped, grey tile in rows, the eaves lifting at the corners, chimi on the ridge
RO = 0.8
rw, rl = CW / 2 + RO, CL / 2 + RO
rz0 = cz + CH + 0.1
RH = 1.5


def croof(x, y, d):
    u = min(1.0, d / rw)
    c = (abs(x) / rw) * (abs(y - cy) / rl)
    return rz0 + RH * u ** 1.2 + 0.35 * c ** 3


ridge_half = rl - rw
for sx in (-1, 1):
    rows = []
    for j in range(9):
        d = rw * j / 8
        x = sx * (rw - d)
        rows.append([(x, cy - (rl - d) + 2 * (rl - d) * a / 16, croof(x, cy - (rl - d) + 2 * (rl - d) * a / 16, d)) for a in range(17)])
    grid_surface('tileRoof', rows if sx > 0 else [list(reversed(r)) for r in rows])
for sy in (-1, 1):
    rows = []
    for j in range(9):
        d = rw * j / 8
        y = cy + sy * (rl - d)
        rows.append([(-(rw - d) + 2 * (rw - d) * a / 10, y, croof(-(rw - d) + 2 * (rw - d) * a / 10, y, d)) for a in range(11)])
    grid_surface('tileRoof', rows if sy < 0 else [list(reversed(r)) for r in rows])
half = [(math.cos(math.pi * q / 4) * 0.07, math.sin(math.pi * q / 4) * 0.065) for q in range(5)]
for sx in (-1, 1):
    n = 20
    for i in range(n):
        y = cy - rl + (i + 0.5) * 2 * rl / n
        dmax = min(rw - 0.1, rl - abs(y - cy) - 0.05)
        if dmax < 0.2:
            continue
        pts = [Vector((sx * (rw - dmax * t), y, croof(sx * (rw - dmax * t), y, dmax * t))) for t in [q / 4 for q in range(5)]]
        sweep('tile', pts, (0, 1, 0), half)
for sy in (-1, 1):
    n = 15
    for i in range(n):
        x = -rw + (i + 0.5) * 2 * rw / n
        dmax = rw - abs(x) - 0.05
        if dmax < 0.2:
            continue
        pts = [Vector((x, cy + sy * (rl - dmax * t), croof(x, cy + sy * (rl - dmax * t), dmax * t))) for t in [q / 4 for q in range(5)]]
        sweep('tile', pts, (1, 0, 0), half)
rtop = rz0 + RH
square_between('ridge', (0, cy - ridge_half - 0.1, rtop + 0.12), (0, cy + ridge_half + 0.1, rtop + 0.12), 0.36, 0.3)
for sx in (-1, 1):
    for sy in (-1, 1):
        hip = [Vector((sx * (rw - rw * t), cy + sy * (rl - rw * t), croof(sx * (rw - rw * t), cy + sy * (rl - rw * t), rw * t) + 0.06)) for t in [q / 8 for q in range(9)]]
        sweep('ridge', hip, (sy, -sx, 0), [(-0.12, 0), (0.12, 0), (0.12, 0.2), (-0.12, 0.2), (-0.12, 0)], smooth=False, caps=True)
for sy in (-1, 1):
    pts = [(0, 0), (0.25, 0), (0.28, 0.35), (0.22, 0.8), (0.05, 0.95), (0.12, 0.6), (0.0, 0.45), (-0.1, 0.3), (-0.12, 0.12)]
    extrude_profile('gilt', [(sy * x * 0.7, z * 0.7) for (x, z) in (pts if sy > 0 else list(reversed(pts)))], 0.1, (0, cy + sy * (ridge_half + 0.05), rtop + 0.25), math.pi / 2)
# rafter ends under the eaves
for sx in (-1, 1):
    for i in range(16):
        y = cy - CL / 2 + (i + 0.5) * CL / 16
        z = croof(sx * rw, y, 0)
        beam_between('lacquer', (sx * CW / 2, y, rz0 + 0.1), (sx * (rw - 0.05), y, z - 0.12), 0.05, 0.05, 6)

# ------------------------------------------------------------------ masts, battened sails, shrouds; rudder; banners; a drum


def sail(cyy, foot, height, width, battens, peak):
    """A battened lug sail across the ship, its yard and boom, cloth bellied a little between battens."""
    rows = []
    for j in range(battens + 1):
        t = j / battens
        z = foot + t * height
        w = width * (1 - 0.18 * t)
        off = -0.3 * width * t * peak * 0.3
        row = []
        for a in range(13):
            s_ = a / 12
            x = -w / 2 + w * s_ + off
            belly = 0.35 * math.sin(math.pi * s_) * (1 - abs(2 * (t * battens % 1) - 1)) * 0.5
            row.append((x, cyy - 0.15 - belly - 0.25 * math.sin(math.pi * s_), z))
        rows.append(row)
        square_between('batten', Vector(row[0]) + Vector((-0.12, -0.02, 0)), Vector(row[-1]) + Vector((0.12, -0.02, 0)), 0.07, 0.07)
    grid_surface('sail', rows)
    grid_surface('sail', [list(reversed(r)) for r in rows])


for (u, height, width, battens, peak) in ((0.53, 10.5, 7.0, 8, 1.0), (0.8, 7.5, 5.2, 6, 0.7)):
    dz = deck_z(u)
    my = y_of(u, dz)
    top = dz + 1.2 + height + 1.5
    bkit.cyl('mast', 0, my, dz - 0.5, top, 0.2, 0.13, 14)
    sail(my, dz + 1.2, height, width, battens, peak)
    # shrouds to the rails
    for sx in (-1, 1):
        for k in (-1, 0, 1):
            beam_between('rope', (0, my, top - 0.6), (sx * (half_beam(u, sheer(u)) + 0.04), my + k * 1.0, sheer(u) + BW), 0.018, 0.018, 4)
    beam_between('rope', (0, my, top - 0.2), (0, y_of(0.98, deck_z(0.98)), deck_z(0.98) + 0.4), 0.018, 0.018, 4)
# the rudder hung through the stern transom
square_between('timber', (0, STERN_Y + 0.6, sheer(0) + BW + 0.4), (0, STERN_Y + 1.2, BOT - 0.8), 0.25, 0.25)
extrude_profile('hullDark', [(-0.0, 0), (1.6, 0), (1.9, 1.4), (1.6, 2.4), (0, 2.6)], 0.14, (0, STERN_Y + 1.2, BOT - 0.9), math.pi / 2)
# a tiller over the castle roof
square_between('timber', (0, STERN_Y + 0.7, sheer(0) + BW + 0.2), (0, STERN_Y - 2.5, sheer(0) + BW + 0.5), 0.12, 0.12)
# banners at the stern: red silk on black poles
for x, h in ((1.5, 5.2), (-1.5, 4.6)):
    z0 = sheer(0.02) + BW
    yb = y_of(0.02, z0)
    bkit.cyl('mast', x, yb, z0 - 0.5, z0 + h, 0.05, 0.04, 8)
    rows = []
    for j in range(7):
        z = z0 + h - 0.15 - 1.8 * j / 6
        rows.append([(x + 0.04, yb + 0.05 + 1.1 * a / 8, z - 0.15 * math.sin(a / 8 * 2.5) + 0.0) for a in range(9)])
        rows[-1] = [(px + 0.08 * math.sin(a * 0.9 + j * 0.4), py, pz) for a, (px, py, pz) in enumerate(rows[-1])]
    grid_surface('banner', rows)
    grid_surface('banner', [list(reversed(r)) for r in rows])
# the war drum amidships
dz = deck_z(0.36)
lathe('lacquer', [(0.0, 0.0), (0.42, 0.0), (0.5, 0.35), (0.42, 0.7), (0.0, 0.7)], 0, y_of(0.36, dz), dz + 0.5, 20)
for sx in (-1, 1):
    square_between('timber', (sx * 0.55, y_of(0.36, dz), dz), (sx * 0.55, y_of(0.36, dz), dz + 0.9), 0.08, 0.08)

# ------------------------------------------------------------------ materials
M = {}


def wood(name, lo, hi, rough=0.75, grime=True):
    nt, b = make(M, name, rough)
    c = coord(nt)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.6, 0.05, 6)
    link(nt, c, mp.inputs['Vector'])
    col = ramp(nt, noise(nt, 3, 8, mp.outputs['Vector']), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.05), col, tuple(min(1, x * 1.3) for x in hi))
    if grime:
        col = mix_rgb(nt, bkit.height_grime(nt, -0.2, 1.0), (0.1, 0.09, 0.07), col)
    link(nt, col, b.inputs['Base Color'])


wood('hull', (0.2, 0.1, 0.045), (0.3, 0.16, 0.08))
wood('hullDark', (0.11, 0.06, 0.03), (0.17, 0.09, 0.05))
wood('band', (0.025, 0.02, 0.018), (0.045, 0.036, 0.03), 0.6, grime=False)
wood('deck', (0.3, 0.2, 0.11), (0.4, 0.28, 0.16), grime=False)
wood('deckDark', (0.12, 0.08, 0.05), (0.16, 0.11, 0.07), grime=False)
wood('timber', (0.14, 0.08, 0.04), (0.22, 0.13, 0.07), grime=False)
wood('oar', (0.3, 0.2, 0.11), (0.42, 0.3, 0.17), grime=False)
wood('mast', (0.2, 0.12, 0.06), (0.28, 0.17, 0.09), grime=False)
wood('rail', (0.18, 0.02, 0.015), (0.24, 0.035, 0.025), 0.45, grime=False)
wood('lacquer', (0.14, 0.015, 0.01), (0.2, 0.03, 0.02), 0.45, grime=False)
wood('lintel', (0.012, 0.01, 0.01), (0.025, 0.02, 0.018), 0.5, grime=False)
wood('panel', (0.22, 0.1, 0.04), (0.3, 0.15, 0.07), 0.7, grime=False)
wood('lattice', (0.01, 0.006, 0.004), (0.025, 0.015, 0.01), 0.6, grime=False)
wood('batten', (0.4, 0.3, 0.15), (0.5, 0.38, 0.2), 0.6, grime=False)
for nm, lo, hi in (('shieldRed', (0.18, 0.02, 0.015), (0.26, 0.04, 0.03)), ('shieldBlack', (0.02, 0.018, 0.016), (0.04, 0.035, 0.03))):
    nt, b = make(M, nm, 0.65)
    c = coord(nt)
    col = ramp(nt, noise(nt, 7, 6, c), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.03), col, (0.35, 0.25, 0.15))
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'gilt', 0.35, 1.0)
link(nt, ramp(nt, noise(nt, 20, 4, coord(nt)), [(0.4, (0.75, 0.52, 0.2)), (0.6, (0.95, 0.72, 0.32))]), b.inputs['Base Color'])
nt, b = make(M, 'rope', 0.9)
link(nt, ramp(nt, noise(nt, 30, 4, coord(nt)), [(0.4, (0.25, 0.2, 0.13)), (0.6, (0.35, 0.28, 0.18))]), b.inputs['Base Color'])
nt, b = make(M, 'sail', 0.9)
c = coord(nt)
wv = nt.nodes.new('ShaderNodeTexWave')
wv.bands_direction = 'X'
wv.inputs['Scale'].default_value = 0.9
wv.inputs['Distortion'].default_value = 0.5
link(nt, c, wv.inputs['Vector'])
weave = ramp(nt, wv.outputs['Fac'], [(0.0, (0.72, 0.68, 0.58)), (0.5, (0.82, 0.79, 0.7)), (1.0, (0.76, 0.72, 0.62))])
stain = ramp(nt, noise(nt, 1.5, 6, c), [(0.4, (0, 0, 0)), (0.8, (0.7, 0.7, 0.7))])
link(nt, mix_rgb(nt, stain, weave, (0.6, 0.55, 0.42)), b.inputs['Base Color'])
nt, b = make(M, 'banner', 0.7)
link(nt, ramp(nt, noise(nt, 4, 5, coord(nt)), [(0.4, (0.42, 0.0, 0.0)), (0.6, (0.55, 0.02, 0.01))]), b.inputs['Base Color'])
for nm, base in (('tile', (0.08, 0.075, 0.07)), ('tileRoof', (0.06, 0.056, 0.053)), ('ridge', (0.05, 0.047, 0.045))):
    nt, b = make(M, nm, 0.7)
    link(nt, ramp(nt, noise(nt, 3, 6, coord(nt)), [(0.3, base), (0.7, tuple(x * 1.5 for x in base))]), b.inputs['Base Color'])

VIEWS = (((-22, -26, 9), (0, 0, 4), 35), ((-7, -14, 3.0), (0, -2, 3), 30), ((12, 16, 7), (0, 8, 3.5), 40))
bkit.finish(OUT, M, {'hull': 1, 'hullDark': 0.5, 'sail': 1, 'deck': 0.5, 'band': 0.5, 'tile': 0.5, 'tileRoof': 0.25, 'oar': 0.5,
                     'rope': 0.25, 'shieldRed': 0.5, 'shieldBlack': 0.5, 'gilt': 0.25, 'banner': 0.25, 'batten': 0.25},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02,
            bevels={'timber': 0.02, 'rail': 0.02, 'lacquer': 0.015, 'lintel': 0.015})
