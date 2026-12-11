"""
King Muryeong's ring-pommel sword (용봉문 환두대도), modelled in Blender for the relic hall.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/muryeong-sword.py -- \
        static/models/relics/muryeong-sword.glb [--preview <png>] [--quick]

RECORD (Gongju National Museum; the tomb was opened in 1971): 82 cm long; an oval ring pommel cast
flat, dragons in relief on its faces, a single dragon's head inside it holding a pearl in its jaws;
the grip wound in gold and silver; gilt bands at the ends of the grip with hexagonal tortoise-shell
cells (귀갑문). Flat cast rings with the figure cut in profile are the rule for every ornamented ring
pommel of the Samhan (static/research/silla-ring-pommel-phoenix.jpg).
READING: the phoenix in each cell of the bands; the exact pose of the head and of the ring's dragons.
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


# ------------------------------------------------------------------ the ring: a flat cast plate, as the finds are
# Every ornamented ring pommel from the Samhan tombs is cast flat: an oval band with flat faces, squared
# off at its foot where it sits on the grip, the figures on its faces in low relief, and the head inside
# cut from the same flat plate (see static/research/silla-ring-pommel-phoenix.jpg).
import bmesh
S = 0.001
RT = 0.0072          # the plate's thickness
RW = 0.0068          # the band's width
RXi, RZi = RING_RX - RW, RING_RZ - RW


def contour(rx, rz, a):
    """The ring's oval, squarer at the foot."""
    c, s_ = math.cos(a), math.sin(a)
    if s_ < 0:
        s_ = -abs(s_) ** 0.55
        c = math.copysign(abs(c) ** 0.8, c)
    return rx * c, RING_C + rz * s_


N = 120
pr = part('ringPlate')
bm = pr.bm
rows = []
for i in range(N):
    a = 2 * math.pi * i / N
    ox, oz = contour(RING_RX, RING_RZ, a)
    ix, iz = contour(RXi, RZi, a)
    rows.append([bm.verts.new(Vector(q)) for q in ((ox, -RT / 2, oz), (ix, -RT / 2, iz), (ix, RT / 2, iz), (ox, RT / 2, oz))])
for i in range(N):
    j = (i + 1) % N
    for k in range(4):
        k2 = (k + 1) % 4
        bm.faces.new((rows[i][k], rows[j][k], rows[j][k2], rows[i][k2]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
# the foot the ring stands on over the grip
box('ringPlate', 0, 0, 0.0018, 0.031, RT * 1.06, 0.0042)


def relief(name, pts, side, width, height):
    """A raised strip on a flat face: pts are (x, z) on the face, side -1 front (-Y) or +1 back.
    width and height may be lists, one per point. Half-round in section."""
    pp = part(name)
    bm_ = pp.bm
    n = len(pts)
    prof = 7
    ringz = []
    for i, (x, z) in enumerate(pts):
        x0, z0 = pts[max(i - 1, 0)]
        x1, z1 = pts[min(i + 1, n - 1)]
        tx, tz = x1 - x0, z1 - z0
        ln = math.hypot(tx, tz) or 1
        nx, nz = -tz / ln, tx / ln
        w = width[i] if isinstance(width, list) else width
        h = height[i] if isinstance(height, list) else height
        r = []
        for k in range(prof):
            th = math.pi * k / (prof - 1)
            r.append(bm_.verts.new(Vector((x + nx * w / 2 * math.cos(th), side * (RT / 2 - 0.0002 + h * math.sin(th)), z + nz * w / 2 * math.cos(th)))))
        ringz.append(r)
    for i in range(n - 1):
        for k in range(prof - 1):
            f = bm_.faces.new((ringz[i][k], ringz[i][k + 1], ringz[i + 1][k + 1], ringz[i + 1][k]))
            f.smooth = True
    for r in (ringz[0], ringz[-1]):
        try:
            bm_.faces.new(r)
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces[:])


# two dragons on each face, their bodies writhing up the two sides of the band, the heads meeting at the top
RM_X, RM_Z = (RING_RX + RXi) / 2, (RING_RZ + RZi) / 2
for side in (-1, 1):
    for sx in (-1, 1):
        body, wid, hgt = [], [], []
        n = 60
        for i in range(n + 1):
            t = i / n
            a = -math.pi / 2 + sx * 0.18 + t * (math.pi - 0.42) * (1 if sx > 0 else -1) * 1.0
            a = (-math.pi / 2 + 0.25) + t * (math.pi - 0.47) if sx > 0 else (-math.pi / 2 - 0.25) - t * (math.pi - 0.47)
            wave = 0.0016 * math.sin(t * math.pi * 7)
            x, z = contour(RM_X + wave, RM_Z + wave, a)
            body.append((x, z))
            taper = min(1.0, t * 5) * (0.75 + 0.25 * min(1.0, (1 - t) * 6))
            wid.append(0.0033 * taper + 0.0006)
            hgt.append(0.0011 * (0.85 + 0.3 * math.sin(t * math.pi * 26) ** 2) * (0.5 + 0.5 * taper))
        relief('ringRelief', body, side, wid, hgt)
        # a fore and a hind leg, three claws each, gripping the band's edge
        for t in (0.3, 0.72):
            k = int(t * n)
            x, z = body[k]
            ox, oz = x * 1.045, RING_C + (z - RING_C) * 1.045
            relief('ringRelief', [(x, z), ((x + ox) / 2 + 0.0008, (z + oz) / 2), (ox, oz)], side, 0.0016, 0.0008)
            for q in (-1, 0, 1):
                relief('ringRelief', [(ox, oz), (ox + q * 0.0009 + (ox - x) * 0.15, oz + (oz - z) * 0.15 + q * 0.0005)], side, 0.0008, 0.0005)
        # the head at the top: jaw open toward the other dragon, an eye and a horn
        hx, hz = body[-1]
        hd = [(0, -1.6), (2.5, -1.4), (4.6, -0.4), (4.2, 0.2), (2.4, 0.1), (4.4, 1.0), (4.0, 1.8), (1.2, 2.0), (-1.4, 1.6), (-1.8, 0)]
        hd = [(hx + sx * -u * S, hz + v * S) for (u, v) in hd]
        if sx < 0:
            hd = list(reversed(hd))
        extrude_profile('ringRelief', hd, 0.0012, (0, side * (RT / 2 + 0.0004), 0), 0)
        relief('ringRelief', [(hx - sx * -0.3 * S, hz + 1.6 * S), (hx - sx * 2.5 * S, hz + 3.4 * S)], side, 0.0008, 0.0006)

# ------------------------------------------------------------------ the dragon's head inside: the same flat plate, cut in profile
Z0 = contour(RXi, RZi, -math.pi / 2)[1] - 0.001   # the inside of the ring's foot
head = [(-7, 0), (-8, 7), (-10, 14), (-11, 20), (-9, 26), (-13, 30), (-10, 32), (-15, 36), (-14.5, 41.8), (-8, 40.5),
        (-2, 40), (4, 38.5), (8, 37), (12, 36.5), (17, 35), (21, 34), (22.5, 32.5), (20, 31), (15, 31.5), (12, 29.5),
        (15, 27), (19, 25.5), (20.5, 24), (17, 22.5), (11, 22.5), (7, 20), (5, 14), (5, 7), (6, 0)]
HT = 0.0056


def chaikin(pts, n=2, keep=2):
    """Round a closed outline's corners, keeping its first and last `keep` points (the foot) square."""
    for _ in range(n):
        out = pts[:keep]
        body = pts[keep - 1:len(pts) - keep + 1]
        for a_, b_ in zip(body, body[1:]):
            out += [(0.75 * a_[0] + 0.25 * b_[0], 0.75 * a_[1] + 0.25 * b_[1]), (0.25 * a_[0] + 0.75 * b_[0], 0.25 * a_[1] + 0.75 * b_[1])]
        pts = out + pts[len(pts) - keep:]
    return pts


head = chaikin(head)
extrude_profile('goldHead', [(x * S, z * S) for (x, z) in head], HT, (0, 0, Z0), 0)
# on each face of the head: the eye in a raised ring, the brow, a line of the jaw, the mane's grooves, scales down the neck
for side in (-1, 1):
    y = side * (HT / 2)

    def rel(pts, w, h):
        pp = [(x * S, Z0 + z * S) for (x, z) in pts]
        relief_head(pp, w, h)

    def relief_head(pts, w, h):
        global RT
        keep = RT
        RT = HT
        relief('goldHead', pts, side, w, h)
        RT = keep

    eye = [(6 + 2.2 * math.cos(2 * math.pi * k / 12), 33 + 1.9 * math.sin(2 * math.pi * k / 12)) for k in range(13)]
    rel(eye, 0.0009, 0.0007)
    rel([(1.5, 35.5), (5, 36.6), (9, 36.4), (12, 35.2)], 0.0013, 0.0009)
    rel([(9, 31.5), (13, 32.5), (18, 33.2)], 0.0008, 0.0005)
    rel([(8, 23.5), (13, 24.5), (17.5, 24.5)], 0.0008, 0.0005)
    for k in range(4):
        rel([(-5 + k * 0.5, 34 - k * 3.2), (-9 - k * 0.3, 32 - k * 3.6), (-11 - k * 0.2, 28.5 - k * 3.8)], 0.0008, 0.0006)
    for k in range(5):
        z = 5 + k * 3.4
        rel([(-6.5 + k * -0.4, z), (-0.5, z + 1.6), (4.2, z + 0.4)], 0.0009, 0.0005)
    # the eyeball itself, a silver bead
    bmesh.ops.create_uvsphere(part('silver').bm, u_segments=10, v_segments=6, radius=0.0013,
                              matrix=bkit.mat4((6 * S, side * (HT / 2), Z0 + 33 * S)), calc_uvs=True)
# fangs at the corners of the jaws, and the pearl held between them
for (x, z, dz) in ((20.5, 31.2, -2.0), (16, 31.2, -1.6), (19.5, 25.4, 1.8), (15.5, 26.5, 1.4)):
    bkit.square_between('silver', (x * S, 0, Z0 + z * S), (x * S + 0.0003, 0, Z0 + (z + dz) * S), 0.001, HT * 0.8, up=(0, 1, 0))
bmesh.ops.create_uvsphere(part('silver').bm, u_segments=24, v_segments=16, radius=0.0030, matrix=bkit.mat4((18.5 * S, 0, Z0 + 28.6 * S)), calc_uvs=True)
for f in part('silver').bm.faces:
    f.smooth = True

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
    """Tortoise-shell cells (귀갑문) with raised walls, a small phoenix with spread wings in each, chased in gold."""
    n = 768
    img = bpy.data.images.new('tortoise', n, n, alpha=False)
    yy, xx = np.mgrid[0:n, 0:n] / n
    u = xx * 12
    v = yy * 2.6
    best = np.full(u.shape, 9.0)
    du = np.zeros_like(u)
    dv = np.zeros_like(u)
    for ox in range(-1, 14):
        for oy in range(-1, 5):
            cx = ox + (0.5 if oy % 2 else 0)
            cy = oy * 0.866
            d = np.hypot(u - cx, v - cy)
            m = d < best
            best = np.where(m, d, best)
            du = np.where(m, u - cx, du)
            dv = np.where(m, v - cy, dv)
    # hexagon distance from the cell centre (flat-topped cells of a pointy grid)
    ang = np.arctan2(dv, du)
    hexd = best * np.cos((ang + np.pi / 6) % (np.pi / 3) - np.pi / 6) / 0.5
    wall = np.clip((hexd - 0.8) / 0.08, 0, 1) * np.clip((1.02 - hexd) / 0.06, 0, 1)
    # the bird: body, two spread wings, a long tail curling down, a crest
    def blob(cx, cy, rx, ry, rot=0.0):
        c, s_ = math.cos(rot), math.sin(rot)
        x = (du - cx) * c + (dv - cy) * s_
        y = -(du - cx) * s_ + (dv - cy) * c
        return np.clip(1 - ((x / rx) ** 2 + (y / ry) ** 2), 0, 1) ** 0.3
    bird = np.maximum.reduce([blob(0, 0.02, 0.11, 0.07), blob(-0.17, 0.12, 0.16, 0.045, 0.6), blob(0.17, 0.12, 0.16, 0.045, -0.6),
                              blob(0, -0.2, 0.04, 0.14), blob(0.07, -0.3, 0.1, 0.035, 0.5), blob(0, 0.13, 0.04, 0.04), blob(0.03, 0.19, 0.05, 0.015, -0.8)])
    g = 0.62 + 0.38 * wall + 0.32 * (bird > 0.05) * (0.7 + 0.3 * bird)
    g = np.clip(g, 0, 1)
    col = np.stack([0.98 * g, 0.74 * g, 0.33 * g, np.ones_like(g)], -1).astype(np.float32)
    img.pixels.foreach_set(col.ravel())
    return img


M = {}
for nm, base, rough in (('gold', (1.0, 0.74, 0.32), 0.3), ('goldHead', (1.0, 0.74, 0.32), 0.3), ('ringPlate', (1.0, 0.74, 0.32), 0.3), ('ringRelief', (1.0, 0.76, 0.36), 0.26), ('silver', (0.9, 0.9, 0.88), 0.32)):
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
bkit.finish(OUT, M, {'gold': 0.5, 'goldHead': 0.5, 'ringPlate': 1, 'ringRelief': 1, 'silver': 0.5, 'band': 0.5, 'blade': 0.5, 'core': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK,
            views=VIEWS, ao_distance=0.004, ground=None, bevels={'blade': 0.0006, 'goldHead': 0.0011, 'ringPlate': 0.0012})
