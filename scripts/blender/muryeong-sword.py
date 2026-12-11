"""
King Muryeong's ring-pommel sword (용봉문 환두대도), modelled in Blender for the relic hall.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/muryeong-sword.py -- \
        static/models/relics/muryeong-sword.glb [--preview <png>] [--quick]

RECORD (Gongju National Museum; the tomb was opened in 1971): 82 cm long; a ring pommel whose ring
carries two dragons in relief, a single dragon's head inside it; the grip wound in gold and silver
wire; a gilt band at each end of the grip with tortoise-shell cells and a phoenix in each cell.
INVENTION: the blade shown bright, as it was made, not as it was dug up; the exact cross-section.

Z is up and the sword stands point down with the ring at the top, its broad face to -Y, the way the
code-built sword (src/lib/stage/build/relicSwords.ts, muryeongSword) stands: ring centre at the
origin's height of one ring radius.
"""
import math
import os
import sys
import numpy as np
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, sweep, lathe, extrude_profile, part, make, link, noise, ramp, coord, mix_rgb, edge_mask  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

L = 0.82            # overall length
RING_RX, RING_RZ = 0.031, 0.029   # outer half-widths of the oval ring
RING_T = 0.0062     # tube radius of the ring
GRIP_L = 0.135
BAND_L = 0.026
TOP = RING_RZ * 2   # ring top
RING_C = RING_RZ    # ring centre height (ring bottom at 0)
GRIP_TOP = 0.002
GRIP_BOT = GRIP_TOP - GRIP_L
BLADE_L = L - (TOP - GRIP_BOT)


def oval(rx, ry, a):
    return math.cos(a) * rx, math.sin(a) * ry


# ------------------------------------------------------------------ the ring, with two dragons along it
N = 96
path = []
for i in range(N + 1):
    a = math.pi / 2 + 2 * math.pi * i / N
    x, z = oval(RING_RX - RING_T, RING_RZ - RING_T, a)
    path.append(Vector((x, 0, RING_C + z)))
# the tube: its radius swells in scales so the ring reads as two dragon bodies
prof_n = 10
rings = []
for i, p in enumerate(path):
    t = i / N
    scale = 1 + 0.16 * max(0, math.sin(t * math.pi * 2 * 13)) ** 2
    # the two bodies meet head to tail at the top and the bottom of the ring
    meet = 1 - 0.25 * math.exp(-((t - 0.5) * 30) ** 2) - 0.25 * math.exp(-(t * 30) ** 2) - 0.25 * math.exp(-((t - 1) * 30) ** 2)
    rings.append(RING_T * scale * meet)
pm = part('gold')
bm = pm.bm
lat = Vector((0, 1, 0))
loops = []
for i in range(N):
    p = path[i]
    t = (path[(i + 1) % N] - path[i - 1]).normalized()
    up = t.cross(lat).normalized()
    r = rings[i]
    loops.append([bm.verts.new(p + lat * (r * math.cos(2 * math.pi * k / prof_n)) + up * (r * math.sin(2 * math.pi * k / prof_n))) for k in range(prof_n)])
for i in range(N):
    j = (i + 1) % N
    for k in range(prof_n):
        k2 = (k + 1) % prof_n
        f = bm.faces.new((loops[i][k], loops[i][k2], loops[j][k2], loops[j][k]))
        f.smooth = True
# a fine raised rim along each face of the ring
for side in (-1, 1):
    rim = []
    for i in range(N + 1):
        a = math.pi / 2 + 2 * math.pi * i / N
        x, z = oval(RING_RX - RING_T * 0.2, RING_RZ - RING_T * 0.2, a)
        rim.append(Vector((x, side * RING_T * 0.75, RING_C + z)))
    sweep('gold', rim, (0, 1, 0), [(math.cos(math.pi * k / 4) * 0.0011, math.sin(math.pi * k / 4) * 0.0011) for k in range(5)])

# ------------------------------------------------------------------ the dragon's head inside the ring
# a flat cast relief in profile, rising from the ring's foot: neck, open jaws, eye, horn and mane
S = 0.001
head = [(-6, 0), (-7, 6), (-9, 12), (-10, 18), (-8, 23), (-3, 27), (3, 30), (10, 31), (17, 30), (21, 28),
        (20, 26), (14, 25.5), (11, 24), (16, 22), (22, 21.5), (23, 19.5), (17, 18.5), (10, 19), (6, 17),
        (5, 12), (6, 6), (6, 0)]
head = [(-7, 0), (-8, 8), (-9, 15), (-8, 21), (-5, 26), (0, 29), (6, 31), (12, 31.5), (18, 33), (23, 34.5), (26, 33.5),
        (25, 31), (20, 29.5), (16, 28.5), (12, 26.5), (16, 24.5), (22, 23.5), (25, 22), (23, 20.5), (17, 20.5), (11, 21),
        (7, 19), (5, 14), (5, 7), (6, 0)]
pts = [(x * S, z * S) for (x, z) in head]
extrude_profile('goldHead', pts, 0.009, (0, 0, RING_C - RING_RZ + RING_T * 1.2), 0)
# the horn sweeping back over the head, and the mane behind the neck
horn = [Vector(((-2 - 6 * t) * S, 0, RING_C - RING_RZ + RING_T * 1.2 + (28 + 8 * math.sin(t * 2.2)) * S)) for t in [i / 8 for i in range(9)]]
sweep('gold', horn, (0, 1, 0), [(math.cos(2 * math.pi * k / 6) * 0.0016, math.sin(2 * math.pi * k / 6) * 0.0016) for k in range(7)])
for k in range(5):
    z0 = RING_C - RING_RZ + RING_T * 1.2 + (6 + k * 4.4) * S
    tuft = [Vector(((-8 - 1.2 * k) * S - 0.0035 * t, 0, z0 + 0.003 * t * t)) for t in [i / 5 for i in range(6)]]
    sweep('gold', tuft, (0, 1, 0), [(math.cos(2 * math.pi * q / 6) * 0.0012 * (1.2 - 0.1 * k), math.sin(2 * math.pi * q / 6) * 0.0012) for q in range(7)])
# eye: a bead each side; teeth along the jaws
for side in (-1, 1):
    eye = part('silver')
    import bmesh
    bmesh.ops.create_uvsphere(eye.bm, u_segments=10, v_segments=6, radius=0.0016,
                              matrix=bkit.mat4((0.0105, side * 0.0046, RING_C - RING_RZ + RING_T * 1.2 + 0.0285)), calc_uvs=True)
part('silver').bm  # make sure it exists
H0 = RING_C - RING_RZ + RING_T * 1.2
for (x, z, dz) in ((23.5, 29.6, -2.2), (19, 28.6, -1.6), (23, 23.6, 2.0), (18.5, 21.4, 1.5)):
    bkit.square_between('silver', (x * S, 0, H0 + z * S), (x * S + 0.0004, 0, H0 + (z + dz) * S), 0.0012, 0.0035, up=(0, 1, 0))
# the pearl in the dragon's jaws
import bmesh as _bm
_bm.ops.create_uvsphere(part('silver').bm, u_segments=12, v_segments=8, radius=0.0032, matrix=bkit.mat4((0.0155, 0, H0 + 0.0255)), calc_uvs=True)

# ------------------------------------------------------------------ the grip: gold and silver wire in turns, between gilt bands
GRX, GRY = 0.0145, 0.0105
band_top = (GRIP_TOP, GRIP_TOP - BAND_L)
band_bot = (GRIP_BOT + BAND_L, GRIP_BOT)
wire_z0, wire_z1 = band_top[1], band_bot[0]
turns = 46
pitch = (wire_z0 - wire_z1) / turns
for i in range(turns):
    z = wire_z0 - (i + 0.5) * pitch
    ring = []
    for k in range(25):
        a = 2 * math.pi * k / 24
        x, y = oval(GRX, GRY, a)
        # each turn leans a little, as a wound wire does
        ring.append(Vector((x, y, z + pitch * 0.35 * math.cos(a))))
    sweep('gold' if i % 2 == 0 else 'silver', ring, lambda j, r=ring: Vector((0, 0, 1)),
          [(math.cos(2 * math.pi * q / 6) * pitch * 0.5, math.sin(2 * math.pi * q / 6) * pitch * 0.5) for q in range(7)])
# the wood core under the wire
lathe('core', [(0.0001, wire_z1), (1, wire_z1), (1, wire_z0), (0.0001, wire_z0)], 0, 0, 0, 24)
core = part('core')
for v in core.bm.verts:
    if abs(v.co.x) > 1e-6 or abs(v.co.y) > 1e-6:
        a = math.atan2(v.co.y, v.co.x)
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.5:
            v.co.x, v.co.y = oval(GRX - pitch * 0.3, GRY - pitch * 0.3, a)
# the bands: oval collars with a raised lip at each edge; their cells are in the band's picture
for (z0, z1) in (band_top, band_bot):
    prof = []
    for (r, z) in ((0.0, z1), (1.06, z1), (1.1, z1 + 0.0015), (1.06, z1 + 0.003), (1.04, z1 + 0.003), (1.04, z0 - 0.003), (1.06, z0 - 0.003), (1.1, z0 - 0.0015), (1.06, z0), (0.0, z0)):
        prof.append((r, z))
    lathe('band', prof, 0, 0, 0, 40)
for v in part('band').bm.verts:
    r = math.hypot(v.co.x, v.co.y)
    if r > 1e-6:
        a = math.atan2(v.co.y, v.co.x)
        x, y = oval(GRX * r, GRY * r, a)
        v.co.x, v.co.y = x, y
# the cap where the ring's shank meets the top band
lathe('gold', [(0.0001, GRIP_TOP + 0.0035), (0.009, GRIP_TOP + 0.0035), (0.0125, GRIP_TOP), (0.0001, GRIP_TOP)], 0, 0, 0, 24)
for v in list(part('gold').bm.verts)[-48:]:
    pass

# ------------------------------------------------------------------ the blade: single-edged, straight, the point cut slanting to the back
W0, W1 = 0.031, 0.026      # width at the hilt and near the point
BACK = 0.0072              # thickness of the back
stations = 40
blade_rows = []
for i in range(stations + 1):
    t = i / stations
    z = GRIP_BOT - t * BLADE_L
    w = W0 + (W1 - W0) * t
    tip = 0.075
    remain = (1 - t) * BLADE_L
    if remain < tip:
        # the edge sweeps up to meet the back at the point
        k = 1 - remain / tip
        w = w * (1 - k ** 1.6) + 0.0004
    back = BACK * (1 - 0.25 * t)
    # cross-section from the back (x = -w/2) to the edge (x = +w/2): flat back, flat sides, then the
    # bevel to the edge (y = 0)
    sec = [(-w / 2, -back / 2), (w * 0.18, -back / 2 * 0.92), (w / 2, 0), (w * 0.18, back / 2 * 0.92), (-w / 2, back / 2), (-w / 2, -back / 2)]
    blade_rows.append([(x, y, z) for (x, y) in sec])
pm = part('blade')
bm = pm.bm
vs = [[bm.verts.new(Vector(q)) for q in row[:-1]] for row in blade_rows]
for j in range(len(vs) - 1):
    for k in range(5):
        k2 = (k + 1) % 5
        f = bm.faces.new((vs[j][k], vs[j][k2], vs[j + 1][k2], vs[j + 1][k]))
        f.smooth = False
bm.faces.new(list(reversed(vs[0])))
bm.faces.new(vs[-1])
# the blade collar (habaki-like band) under the lower grip band
lathe('band', [(0.0, GRIP_BOT - 0.012), (1.0, GRIP_BOT - 0.012), (1.0, GRIP_BOT), (0.0, GRIP_BOT)], 0, 0, 0, 24)
for v in part('band').bm.verts:
    if GRIP_BOT - 0.0121 < v.co.z < GRIP_BOT + 0.0001:
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.5:
            a = math.atan2(v.co.y, v.co.x)
            v.co.x, v.co.y = oval(W0 / 2 + 0.0022, BACK / 2 + 0.0022, a)


# ------------------------------------------------------------------ materials
def band_image():
    """Tortoise-shell cells, each with a small phoenix, chased in gold."""
    n = 512
    img = bpy.data.images.new('tortoise', n, n, alpha=False)
    yy, xx = np.mgrid[0:n, 0:n] / n
    u = xx * 14
    v = yy * 3 * 1.1547
    # hex grid distance
    q = np.stack([u, v], -1)
    best = np.full(u.shape, 9.0)
    for ox in range(-1, 16):
        for oy in range(-1, 5):
            cx = ox + (0.5 if oy % 2 else 0)
            cy = oy * 0.866 * 1.1547
            d = np.hypot(u - cx, v - cy)
            best = np.minimum(best, d)
    # second-nearest trick is costly; a ring at the cell's edge is enough
    line = np.clip((best - 0.49) / 0.02, 0, 1)
    bird = np.exp(-((best - 0.12) / 0.05) ** 2) * 0.5
    g = 1 - 0.55 * line - bird * 0.5
    col = np.stack([0.95 * g, 0.72 * g, 0.32 * g, np.ones_like(g)], -1).astype(np.float32)
    img.pixels.foreach_set(col.ravel())
    return img


M = {}
for nm, base, rough in (('gold', (1.0, 0.74, 0.32), 0.3), ('goldHead', (1.0, 0.74, 0.32), 0.3), ('silver', (0.9, 0.9, 0.88), 0.32)):
    nt, b = make(M, nm, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, 160, 6, c), [(0.35, tuple(x * 0.86 for x in base)), (0.65, base)])
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'band', 0.32, 1.0)
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = band_image()
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
link(nt, tc.outputs['Object'], sep.inputs[0])
# wrap the cells round the band: u from the angle, v from the height
ang = nt.nodes.new('ShaderNodeMath')
ang.operation = 'ARCTAN2'
link(nt, sep.outputs['Y'], ang.inputs[0])
link(nt, sep.outputs['X'], ang.inputs[1])
uu = nt.nodes.new('ShaderNodeMath')
uu.operation = 'MULTIPLY'
uu.inputs[1].default_value = 1 / (2 * math.pi)
link(nt, ang.outputs[0], uu.inputs[0])
vv = nt.nodes.new('ShaderNodeMath')
vv.operation = 'MULTIPLY'
vv.inputs[1].default_value = 1 / BAND_L
link(nt, sep.outputs['Z'], vv.inputs[0])
cmb = nt.nodes.new('ShaderNodeCombineXYZ')
link(nt, uu.outputs[0], cmb.inputs['X'])
link(nt, vv.outputs[0], cmb.inputs['Y'])
link(nt, cmb.outputs[0], tex.inputs['Vector'])
link(nt, tex.outputs['Color'], b.inputs['Base Color'])
nt, b = make(M, 'blade', 0.22, 1.0)
c = coord(nt)
sc = nt.nodes.new('ShaderNodeMapping')
sc.inputs['Scale'].default_value = (900, 900, 4)
link(nt, c, sc.inputs['Vector'])
strokes = noise(nt, 1.0, 4, sc.outputs['Vector'])
col = ramp(nt, strokes, [(0.35, (0.6, 0.61, 0.63)), (0.65, (0.74, 0.75, 0.77))])
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'core', 0.8)
link(nt, ramp(nt, noise(nt, 300, 4, coord(nt)), [(0.4, (0.12, 0.07, 0.04)), (0.6, (0.18, 0.1, 0.06))]), b.inputs['Base Color'])

VIEWS = (((0.0, -0.32, 0.02), (0, 0, -0.01), 50), ((0.25, -0.5, 0.1), (0, 0, -0.25), 45), ((0.12, -0.16, 0.05), (0, 0, 0.02), 60))
bkit.finish(OUT, M, {'gold': 1, 'goldHead': 0.5, 'silver': 0.5, 'band': 0.5, 'blade': 0.5, 'core': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK,
            views=VIEWS, ao_distance=0.004, ground=None, bevels={'blade': 0.0006, 'goldHead': 0.0022})
