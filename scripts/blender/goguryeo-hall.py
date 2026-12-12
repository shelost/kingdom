"""
The Blender pilot: the main hall of Anhak palace, Pyongyang, modelled and baked in Blender and
rendered on the web by Threlte. It has the same footprint as the hall the stage builds in code
(src/lib/stage/build/pyongyang.ts, `hall(...)` for PALACE): seven bays by four, two-tier stone
stylobate, red-brown tiles, a hip-and-gable roof with owl-tail finials.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-hall.py -- \
        static/models/buildings/goguryeo-hall.glb [--preview <png>] [--size 2048]

What is record and what is ours (see docs/brain/art/blender-pipeline.md):
- RECORD: Anhak palace's halls stood on stone stylobates; red-brown tiles, lotus roof-end tiles and a
  chimi about 2.1 m tall were dug up there. Goguryeo tomb murals (Ssangyeongchong, Anak no. 3) draw
  red columns, bracket sets of one step, and inverted-V struts between the columns.
- INVENTION: the hall's exact proportions, the colours of the bracket paint, the door lattice.

Units are metres. Blender is Z-up with the front of the hall facing -Y; the glTF export turns that
into three.js's Y-up with the front facing +Z, the way the code-built hall faces.
"""
import bpy
import bmesh
import math
import random
import sys
import os
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'goguryeo-hall.glb'
PREVIEW = argv[argv.index('--preview') + 1] if '--preview' in argv else None
TEX = int(argv[argv.index('--size') + 1]) if '--size' in argv else 2048
QUICK = '--quick' in argv
random.seed(7)

# ------------------------------------------------------------------ the scene, empty
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ dimensions (as the code-built hall)
BAYS = [4.4, 4.8, 5.2, 5.6, 5.2, 4.8, 4.4]
DEPTH = [4.4, 5.0, 5.0, 4.4]


def nodes(bays):
    t = sum(bays)
    out = [-t / 2]
    for b in bays:
        out.append(out[-1] + b)
    return out


XS = nodes(BAYS)
YS = nodes(DEPTH)
W = XS[-1] - XS[0]          # 34.4
D = YS[-1] - YS[0]          # 18.8
HW, HD = W / 2, D / 2
R = 0.37                    # column radius at the foot
PAD = 1.55
BASE = 2.2                  # stylobate height
FLOOR = BASE
COL_FOOT = FLOOR + 0.22     # top of the plinth stone
COL_H = 6.0
COL_TOP = COL_FOOT + COL_H  # 8.42
OVER = 3.9                  # eave overhang beyond the wall line
EHW, EHD = HW + OVER, HD + OVER
PURLIN = 10.05              # top of the wall purlin, where the rafters bear
EAVE = 9.45                 # top of the roof at the middle of an eave
ROOF_H = 8.0                # eave to ridge
LIFT = 1.0                  # how far the corners of the eaves rise (앙곡)
GABLE_D = 0.55 * EHD        # how far in from the side eave the gable stands
XG = EHW - GABLE_D          # x of the gable walls; the ridge runs between -XG and XG

# ------------------------------------------------------------------ geometry helpers


class Part:
    """One material's geometry, gathered in a bmesh."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def smooth_last(self, faces):
        for f in faces:
            f.smooth = True


PARTS = {}


def part(name):
    if name not in PARTS:
        PARTS[name] = Part(name)
    return PARTS[name]


def mat4(loc=(0, 0, 0), rz=0.0, scale=(1, 1, 1), rx=0.0, ry=0.0):
    m = Matrix.Translation(Vector(loc))
    m = m @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    s = Matrix.Diagonal((scale[0], scale[1], scale[2], 1))
    return m @ s


def box(name, cx, cy, cz, sx, sy, sz, rz=0.0, ry=0.0, rx=0.0):
    p = part(name)
    r = bmesh.ops.create_cube(p.bm, size=1.0, matrix=mat4((cx, cy, cz), rz, (sx, sy, sz), rx, ry), calc_uvs=True)
    return r['verts']


def cyl(name, x, y, z0, z1, r0, r1, seg=12, smooth=True, caps=True):
    p = part(name)
    h = z1 - z0
    r = bmesh.ops.create_cone(p.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r0, radius2=r1, depth=h,
                              matrix=mat4((x, y, z0 + h / 2)), calc_uvs=True)
    if smooth:
        fs = {f for v in r['verts'] for f in v.link_faces}
        for f in fs:
            # the caps stay flat
            if abs(f.normal.z) < 0.9:
                f.smooth = True
    return r['verts']


def beam_between(name, a, b, r0, r1=None, seg=8):
    """A round beam from point a to point b."""
    p = part(name)
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation((a + b) / 2) @ rot
    r = bmesh.ops.create_cone(p.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r0,
                              radius2=r1 if r1 is not None else r0, depth=L, matrix=m, calc_uvs=True)
    fs = {f for v in r['verts'] for f in v.link_faces}
    axis = d.normalized()
    for f in fs:
        if abs(f.normal.dot(axis)) < 0.9:
            f.smooth = True
    return r['verts']


def square_between(name, a, b, w, h, up=(0, 0, 1)):
    """A squared timber from a to b, w wide and h deep (h along `up`)."""
    p = part(name)
    a, b = Vector(a), Vector(b)
    d = (b - a)
    L = d.length
    x = d.normalized()
    z = Vector(up)
    y = z.cross(x).normalized()
    z = x.cross(y).normalized()
    m = Matrix((
        (x.x * L, y.x * w, z.x * h, (a.x + b.x) / 2),
        (x.y * L, y.y * w, z.y * h, (a.y + b.y) / 2),
        (x.z * L, y.z * w, z.z * h, (a.z + b.z) / 2),
        (0, 0, 0, 1)))
    bmesh.ops.create_cube(p.bm, size=1.0, matrix=m, calc_uvs=True)


def lathe(name, profile, x, y, z, seg=16, a0=0.0):
    """Revolve [(radius, height)] about a vertical axis at (x, y, z)."""
    p = part(name)
    bm = p.bm
    rings = []
    for (r, h) in profile:
        ring = []
        for i in range(seg):
            a = a0 + 2 * math.pi * i / seg
            ring.append(bm.verts.new((x + r * math.cos(a), y + r * math.sin(a), z + h)))
        rings.append(ring)
    uv = p.uv
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            for k, l in enumerate(f.loops):
                l[uv].uv = ((i + (1 if k in (1, 2) else 0)) / seg, (j + (1 if k >= 2 else 0)) / len(rings))
    top = bm.faces.new(rings[-1])
    if top.normal.z < 0:
        top.normal_flip()


def extrude_profile(name, pts, thick, origin, rz=0.0):
    """A flat shape [(u, v)] in a vertical plane, given thickness across it, placed at origin and turned rz.
    u runs along local x, v up; thickness along local y, centred."""
    p = part(name)
    bm = p.bm
    m = mat4(origin, rz)
    front = [bm.verts.new(m @ Vector((u, -thick / 2, v))) for (u, v) in pts]
    back = [bm.verts.new(m @ Vector((u, thick / 2, v))) for (u, v) in pts]
    n = len(pts)
    f1 = bm.faces.new(front)
    f2 = bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=list({f for v in front + back for f in v.link_faces}))


def sweep(name, path, lateral, profile, smooth=True, caps=False):
    """Sweep a 2D profile [(across, up)] along a 3D path. `lateral` is the across axis (a vector, or
    a function of the point index). The up axis is perpendicular to the path and the lateral."""
    p = part(name)
    bm = p.bm
    uv = p.uv
    rings = []
    n = len(path)
    for i, pt in enumerate(path):
        pt = Vector(pt)
        t = (Vector(path[min(i + 1, n - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        l = Vector(lateral(i) if callable(lateral) else lateral)
        l = (l - t * l.dot(t)).normalized()
        u = t.cross(l).normalized()
        if u.z < 0:
            u = -u
        rings.append([bm.verts.new(pt + l * a + u * b) for (a, b) in profile])
    m = len(profile)
    faces = []
    closed = profile[0] == profile[-1]
    for j in range(n - 1):
        for k in range(m - 1):
            f = bm.faces.new((rings[j][k], rings[j][k + 1], rings[j + 1][k + 1], rings[j + 1][k]))
            f.smooth = smooth
            for q, l in enumerate(f.loops):
                l[uv].uv = ((k + (1 if q in (1, 2) else 0)) / (m - 1), (j + (1 if q >= 2 else 0)) * 0.25)
            faces.append(f)
    if caps:
        for ring in (rings[0], rings[-1]):
            try:
                bm.faces.new(ring)
            except ValueError:
                pass
    return faces


def grid_surface(name, rows, smooth=True, uv_scale=1.0):
    """Quads between rows of points (each row the same length)."""
    p = part(name)
    bm = p.bm
    uv = p.uv
    vs = [[bm.verts.new(Vector(q)) for q in row] for row in rows]
    for j in range(len(vs) - 1):
        for i in range(len(vs[j]) - 1):
            quad = (vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i])
            try:
                f = bm.faces.new(quad)
            except ValueError:
                continue
            f.smooth = smooth
            for l in f.loops:
                c = l.vert.co
                l[uv].uv = (c.x * uv_scale, (c.y + c.z) * uv_scale)
    return vs


# ------------------------------------------------------------------ the roof's shape


def roof_h(x, y, d):
    """Height of the roof's top at plan point (x, y), d metres in from the nearest eave of its facet."""
    u = max(0.0, min(1.0, d / EHD))
    c = (abs(x) / EHW) * (abs(y) / EHD)
    return EAVE + ROOF_H * (u ** 1.25) + LIFT * (c ** 3) * (1 - u) ** 0.5


def eave_pt(x, y):
    return Vector((x, y, roof_h(x, y, 0)))


# ------------------------------------------------------------------ the stylobate


def stylobate():
    lower_h, upper_h = BASE * 0.45, BASE * 0.55
    tiers = [
        (HW + PAD + 0.8, HD + PAD + 0.8, -0.5, lower_h),
        (HW + PAD, HD + PAD, lower_h, BASE),
    ]
    for (hx, hy, z0, z1) in tiers:
        # rubble core
        box('core', 0, 0, (z0 + z1) / 2 - 0.02, 2 * hx - 0.3, 2 * hy - 0.3, z1 - z0 - 0.04)
        # dressed facing blocks, course by course, with real joints between them
        courses = max(1, round((z1 - max(z0, -0.1)) / 0.42))
        ch = (z1 - z0 - 0.18) / courses
        for c in range(courses):
            cz = z0 + c * ch
            off = random.random()
            for side in range(4):
                along = 2 * hx if side < 2 else 2 * hy
                pos = -along / 2 - off * 0.8
                while pos < along / 2:
                    ln = random.uniform(0.75, 1.5)
                    a, b = max(pos, -along / 2), min(pos + ln, along / 2)
                    if b - a > 0.15:
                        mid = (a + b) / 2
                        depth = 0.32
                        jitter = random.uniform(-0.012, 0.012)
                        if side == 0:
                            box('stone', mid, -hy + depth / 2 + jitter, cz + ch / 2, b - a - 0.025, depth, ch - 0.025)
                        elif side == 1:
                            box('stone', mid, hy - depth / 2 - jitter, cz + ch / 2, b - a - 0.025, depth, ch - 0.025)
                        elif side == 2:
                            box('stone', -hx + depth / 2 + jitter, mid, cz + ch / 2, depth, b - a - 0.025, ch - 0.025)
                        else:
                            box('stone', hx - depth / 2 - jitter, mid, cz + ch / 2, depth, b - a - 0.025, ch - 0.025)
                    pos += ln
        # coping slabs (갑석) that overhang a little
        cz = z1 - 0.09
        for side in range(4):
            along = 2 * hx + 0.16 if side < 2 else 2 * hy - 0.6
            pos = -along / 2
            while pos < along / 2:
                ln = random.uniform(1.1, 1.9)
                a, b = pos, min(pos + ln, along / 2)
                mid = (a + b) / 2
                if side == 0:
                    box('stone', mid, -hy - 0.08 + 0.3, cz, b - a - 0.02, 0.6, 0.18)
                elif side == 1:
                    box('stone', mid, hy + 0.08 - 0.3, cz, b - a - 0.02, 0.6, 0.18)
                elif side == 2:
                    box('stone', -hx - 0.08 + 0.3, mid, cz, 0.6, b - a - 0.02, 0.18)
                else:
                    box('stone', hx + 0.08 - 0.3, mid, cz, 0.6, b - a - 0.02, 0.18)
                pos += ln
    # the paved floor on top (박석): flags of random size
    y = -(HD + PAD) + 0.6
    while y < HD + PAD - 0.6:
        dy = random.uniform(0.7, 1.2)
        x = -(HW + PAD) + 0.6
        while x < HW + PAD - 0.6:
            dx = random.uniform(0.8, 1.5)
            box('paving', x + dx / 2, y + dy / 2, BASE - 0.05, dx - 0.03, min(dy, HD + PAD - 0.6 - y) - 0.03, 0.1)
            x += dx
        y += dy
    # the stair in front: steps and the sloping stringers (소맷돌)
    sw = 5.6 * 0.85
    n = 11
    edge = -(HD + PAD)
    for i in range(n):
        h = BASE * (i + 1) / n
        run = (n - i) * 0.32
        box('stone', 0, edge - run + 0.16, h - 0.11, sw, 0.34, 0.22)
        box('core', 0, edge - run + 0.16 + 0.17, h / 2 - 0.1, sw - 0.1, 0.32, h - 0.2)
    for sx in (-1, 1):
        x = sx * (sw / 2 + 0.22)
        top = Vector((x, edge + 0.1, BASE + 0.1))
        foot = Vector((x, edge - n * 0.32 - 0.15, 0.35))
        square_between('stone', foot, top, 0.44, 0.5)
        box('stone', x, edge - n * 0.32 - 0.1, 0.2, 0.5, 0.6, 0.6)


# ------------------------------------------------------------------ columns, walls, doors


def perimeter_columns():
    out = []
    for i, x in enumerate(XS):
        for j, y in enumerate(YS):
            if i in (0, len(XS) - 1) or j in (0, len(YS) - 1):
                out.append((x, y))
    return out


def columns():
    for (x, y) in perimeter_columns():
        # the plinth stone (초석): a dressed round with a raised collar
        lathe('stone', [(0.85, -0.05), (0.85, 0.08), (0.74, 0.14), (0.52, 0.17), (0.5, 0.22), (0.0, 0.22)][:-1], x, y, FLOOR, 18)
        # the column, with a little swell (배흘림) and taper
        prof = []
        for k in range(9):
            t = k / 8
            r = R * (1 - 0.13 * t) * (1 + 0.045 * math.sin(math.pi * min(1, t / 0.75)))
            prof.append((r, COL_FOOT - FLOOR + t * COL_H))
        lathe('lacquer', [(R * 0.98, COL_FOOT - FLOOR - 0.02)] + prof, x, y, FLOOR, 18)


def wall_bay(x0, x1, y, face, outward):
    """Fill one bay of the wall line between columns at x0 and x1 (on a line y), facing `outward` (+1/-1)."""
    a, b = x0 + R * 0.9, x1 - R * 0.9
    w = b - a
    cx = (a + b) / 2
    z0, z1 = COL_FOOT, COL_TOP - 0.62
    h = z1 - z0
    t = 0.24
    # sill, middle and head rails (하방, 중방, 상방)
    box('lacquer', cx, y, z0 + 0.14, w, t + 0.04, 0.28)
    box('lacquer', cx, y, z1 - 0.1, w, t + 0.04, 0.2)
    if face == 'wall':
        box('lacquer', cx, y, z0 + h * 0.4, w, t + 0.04, 0.22)
        box('plaster', cx, y, z0 + 0.28 + (h * 0.4 - 0.39) / 2, w, t - 0.06, h * 0.4 - 0.39)
        box('plaster', cx, y, z0 + h * 0.4 + 0.11 + (h * 0.6 - 0.41) / 2, w, t - 0.06, h * 0.6 - 0.41)
        # a small post in the middle of the upper panel, as the murals draw
        box('lacquer', cx, y, z0 + h * 0.7, 0.16, t, h * 0.6 - 0.3)
        return
    # doors: two leaves of 띠살 lattice on paper, in a frame
    box('paper', cx, y - outward * 0.03, z0 + 0.28 + (h - 0.48) / 2, w - 0.05, 0.03, h - 0.48)
    leaves = 2 if w < 4.6 else 4
    lw = (w - 0.12) / leaves
    lz0, lz1 = z0 + 0.3, z1 - 0.22
    lh = lz1 - lz0
    fy = y + outward * 0.02
    for k in range(leaves):
        lx0 = a + 0.06 + k * lw
        lcx = lx0 + lw / 2
        # stiles and rails of the leaf
        box('door', lx0 + 0.05, fy, (lz0 + lz1) / 2, 0.1, 0.09, lh)
        box('door', lx0 + lw - 0.05, fy, (lz0 + lz1) / 2, 0.1, 0.09, lh)
        box('door', lcx, fy, lz0 + 0.06, lw, 0.09, 0.12)
        box('door', lcx, fy, lz1 - 0.06, lw, 0.09, 0.12)
        box('door', lcx, fy, lz0 + 0.55, lw, 0.09, 0.1)
        box('door', lcx, fy, lz0 + 0.3, lw - 0.2, 0.08, 0.36)  # the solid board below the lattice
        # vertical bars
        nb = max(4, int((lw - 0.2) / 0.105))
        for q in range(1, nb):
            bx = lx0 + 0.1 + (lw - 0.2) * q / nb
            box('door', bx, fy, (lz0 + 0.6 + lz1 - 0.12) / 2, 0.032, 0.05, lz1 - 0.12 - lz0 - 0.6)
        # three bands of horizontal bars (띠)
        for zc in (lz0 + 0.6 + 0.35, (lz0 + lz1) / 2 + 0.2, lz1 - 0.12 - 0.35):
            for dz in (-0.1, 0, 0.1):
                box('door', lcx, fy, zc + dz, lw - 0.2, 0.05, 0.032)
        # bronze ring pulls on the middle leaves
        if k in ((leaves // 2) - 1, leaves // 2):
            ringx = lx0 + (lw - 0.18 if k == (leaves // 2) - 1 else 0.18)
            beam_between('bronze', (ringx, fy + outward * 0.06, lz0 + lh * 0.48), (ringx, fy + outward * 0.06, lz0 + lh * 0.48 - 0.12), 0.05, 0.05, 10)


def walls():
    for k in range(len(XS) - 1):
        wall_bay(XS[k], XS[k + 1], YS[0], 'doors', -1)
        wall_bay(XS[k], XS[k + 1], YS[-1], 'wall', 1)
    for k in range(len(YS) - 1):
        # side walls run along y: build along x then turn
        for sx, xline in ((-1, XS[0]), (1, XS[-1])):
            y0, y1 = YS[k] + R * 0.9, YS[k + 1] - R * 0.9
            w = y1 - y0
            cy = (y0 + y1) / 2
            z0, z1 = COL_FOOT, COL_TOP - 0.62
            h = z1 - z0
            t = 0.24
            box('lacquer', xline, cy, z0 + 0.14, t + 0.04, w, 0.28)
            box('lacquer', xline, cy, z1 - 0.1, t + 0.04, w, 0.2)
            box('lacquer', xline, cy, z0 + h * 0.4, t + 0.04, w, 0.22)
            box('plaster', xline, cy, z0 + 0.28 + (h * 0.4 - 0.39) / 2, t - 0.06, w, h * 0.4 - 0.39)
            box('plaster', xline, cy, z0 + h * 0.4 + 0.11 + (h * 0.6 - 0.41) / 2, t - 0.06, w, h * 0.6 - 0.41)
            box('lacquer', xline, cy, z0 + h * 0.7, t, 0.16, h * 0.6 - 0.3)


# ------------------------------------------------------------------ beams and bracket sets


CH_TOP = COL_TOP + 0.02


def bracket_arm(name, length, h, thick, origin, rz, beak=False):
    """첨차 / 살미: an arm with its lower ends cut in a curve; with `beak` the outer end bends down in a
    cow's-tongue tip (쇠서)."""
    L = length / 2
    pts = []
    n = 5
    # lower edge, curved at both ends
    for i in range(n + 1):
        t = i / n
        pts.append((-L + t * 0.35, h * 0.45 * (1 - math.sin(t * math.pi / 2))))
    pts.append((L - 0.35, 0))
    if beak:
        pts += [(L - 0.05, -0.02), (L + 0.12, -0.16), (L + 0.2, -0.12), (L + 0.08, h * 0.55), (L, h)]
    else:
        for i in range(n + 1):
            t = i / n
            pts.append((L - 0.35 + t * 0.35, h * 0.45 * math.sin(t * math.pi / 2)))
        pts.append((L, h))
    pts.append((-L, h))
    extrude_profile(name, pts, thick, origin, rz)


def bearing_block(name, x, y, z, s=0.62, h=0.32, rz=0.0):
    """주두 / 소로: a block whose lower part is cut back in a curve (굽)."""
    p = part(name)
    lathe(name, [(s * 0.36, 0), (s * 0.4, h * 0.25), (s * 0.5, h * 0.5), (s * 0.71, h * 0.5), (s * 0.71, h)], x, y, z, 4, math.pi / 4)


def brackets():
    corner_set = set()
    for (x, y) in perimeter_columns():
        on_x_edge = x in (XS[0], XS[-1])
        on_y_edge = y in (YS[0], YS[-1])
        out_x = (1 if x > 0 else -1) if on_x_edge else 0
        out_y = (1 if y > 0 else -1) if on_y_edge else 0
        z = CH_TOP
        bearing_block('bracket', x, y, z, 0.7, 0.34)
        z1 = z + 0.34
        # arms along the wall (첨차) at two levels, and the projecting arms (살미) out over the eaves
        if on_y_edge:
            bracket_arm('bracket', 1.9, 0.26, 0.24, (x, y, z1), 0)
        if on_x_edge:
            bracket_arm('bracket', 1.9, 0.26, 0.24, (x, y, z1), math.pi / 2)
        for (ox, oy) in ([(0, out_y)] if on_y_edge else []) + ([(out_x, 0)] if on_x_edge else []):
            rz = math.atan2(oy, ox)
            cx, cy = x + ox * 0.5, y + oy * 0.5
            bracket_arm('bracket', 2.2, 0.26, 0.24, (cx, cy, z1), rz, beak=True)
            bracket_arm('bracket', 2.9, 0.26, 0.24, (x + ox * 0.75, y + oy * 0.75, z1 + 0.42), rz, beak=True)
            # small blocks (소로) on the outer step
            bearing_block('bracket', x + ox * 1.1, y + oy * 1.1, z1 + 0.26, 0.4, 0.16)
            bracket_arm('bracket', 1.6, 0.24, 0.22, (x + ox * 1.1, y + oy * 1.1, z1 + 0.42), rz + math.pi / 2)
        if on_x_edge and on_y_edge:
            corner_set.add((x, y))
            rz = math.atan2(out_y, out_x)
            bracket_arm('bracket', 3.4, 0.3, 0.26, (x + out_x * 0.6, y + out_y * 0.6, z1 + 0.2), rz, beak=True)
        # the upper arm along the wall
        if on_y_edge:
            bracket_arm('bracket', 2.6, 0.26, 0.24, (x, y, z1 + 0.42), 0)
        if on_x_edge:
            bracket_arm('bracket', 2.6, 0.26, 0.24, (x, y, z1 + 0.42), math.pi / 2)
    # lintels (창방) between the column heads, and the beam (장여) above the bracket arms
    for (ya, sgn) in ((YS[0], -1), (YS[-1], 1)):
        box('lacquer', 0, ya, COL_TOP - 0.3, W + 0.6, 0.36, 0.62)
        box('paint', 0, ya, CH_TOP + 1.05, W + 1.0, 0.3, 0.3)
        # the outer purlin on the bracket tips, and the wall purlin
        beam_between('lacquer', (-EHW + OVER - 1.6, ya + sgn * 1.1, CH_TOP + 1.26), (EHW - OVER + 1.6, ya + sgn * 1.1, CH_TOP + 1.26), 0.19, 0.19, 10)
        beam_between('lacquer', (-HW - 1.0, ya, CH_TOP + 1.42), (HW + 1.0, ya, CH_TOP + 1.42), 0.22, 0.22, 10)
    for xa, sgn in ((XS[0], -1), (XS[-1], 1)):
        box('lacquer', xa, 0, COL_TOP - 0.3, 0.36, D + 0.6, 0.62)
        box('paint', xa, 0, CH_TOP + 1.05, 0.3, D + 1.0, 0.3)
        beam_between('lacquer', (xa + sgn * 1.1, -HD - 1.6, CH_TOP + 1.26), (xa + sgn * 1.1, HD + 1.6, CH_TOP + 1.26), 0.19, 0.19, 10)
        beam_between('lacquer', (xa, -HD - 1.0, CH_TOP + 1.42), (xa, HD + 1.0, CH_TOP + 1.42), 0.22, 0.22, 10)
    # the plastered wall between the lintel and the beam above (포벽), behind the struts
    zb, zt = COL_TOP + 0.01, CH_TOP + 0.9
    for ya in (YS[0], YS[-1]):
        box('plaster', 0, ya, (zb + zt) / 2, W, 0.12, zt - zb)
    for xa in (XS[0], XS[-1]):
        box('plaster', xa, 0, (zb + zt) / 2, 0.12, D, zt - zb)
    # inverted-V struts (인자형 화반) in every bay, between the lintel and the beam above, as the
    # Goguryeo tomb murals draw them
    def strut(cx, cy, rz):
        h = 0.7
        s = 0.55
        pts = [(-s - 0.08, 0), (-s + 0.06, 0), (0, h - 0.12), (s - 0.06, 0), (s + 0.08, 0), (0.07, h), (-0.07, h)]
        extrude_profile('paint', pts, 0.16, (cx, cy, COL_TOP + 0.01), rz)
    for k in range(len(XS) - 1):
        cx = (XS[k] + XS[k + 1]) / 2
        strut(cx, YS[0], 0)
        strut(cx, YS[-1], 0)
    for k in range(len(YS) - 1):
        cy = (YS[k] + YS[k + 1]) / 2
        strut(XS[0], cy, math.pi / 2)
        strut(XS[-1], cy, math.pi / 2)


# ------------------------------------------------------------------ rafters, soffit and eave


def eave_ring(n_side=60):
    """Points along the eave edge, side by side, with the wall-line point each rafter starts from."""
    out = []
    return out


def rafters():
    pitch = 0.36
    bear = PURLIN + 0.06

    def one(start, eave):
        # round rafter (서까래) from the wall purlin to 0.6 m short of the eave, then a squared flying
        # rafter (부연) out to the eave
        e = Vector(eave)
        s = Vector(start)
        dirh = Vector((e.x - s.x, e.y - s.y, 0)).normalized()
        end = Vector((e.x, e.y, e.z - 0.42)) - dirh * 0.62
        beam_between('rafter', s, end, 0.1, 0.095, 8)
        # the painted end of the round rafter
        cap = end + (end - s).normalized() * 0.012
        beam_between('rafterEnd', end, cap, 0.096, 0.096, 12)
        fs = end + Vector((0, 0, 0.17)) - dirh * 0.7
        fe = Vector((e.x, e.y, e.z - 0.26))
        square_between('rafter', fs, fe, 0.13, 0.13)
        square_between('rafterEnd', fe, fe + (fe - fs).normalized() * 0.012, 0.132, 0.132)

    fan = 3.2
    # front and back
    for sy in (-1, 1):
        n = int((2 * EHW - 1.0) / pitch)
        for i in range(n + 1):
            x = -EHW + 0.5 + i * (2 * EHW - 1.0) / n
            ex, ey = x, sy * EHD
            ax = abs(x)
            if ax <= HW - fan:
                sx = x
            else:
                # fanned rafters (선자연) that open from near the corner
                k = (ax - (HW - fan)) / (EHW - (HW - fan))
                sx = math.copysign(HW - fan + (fan) * (1 - (1 - k) ** 2) * 0.9, x)
            one((sx, sy * HD, bear), eave_pt(ex, ey))
    for sx_ in (-1, 1):
        n = int((2 * EHD - 1.0) / pitch)
        for i in range(n + 1):
            y = -EHD + 0.5 + i * (2 * EHD - 1.0) / n
            ay = abs(y)
            if ay <= HD - fan:
                sy = y
            else:
                k = (ay - (HD - fan)) / (EHD - (HD - fan))
                sy = math.copysign(HD - fan + fan * (1 - (1 - k) ** 2) * 0.9, y)
            one((sx_ * HW, sy, bear), eave_pt(sx_ * EHW, y))
    # the four corner beams (추녀), heavier and squared
    for sx in (-1, 1):
        for sy in (-1, 1):
            e = eave_pt(sx * EHW, sy * EHD)
            square_between('rafter', (sx * (HW - 1.2), sy * (HD - 1.2), bear + 0.3), (e.x + sx * 0.25, e.y + sy * 0.25, e.z - 0.2), 0.34, 0.38)


def soffit_and_fascia():
    """The boarded underside of the eaves above the rafters, and the edge of the roof."""
    N = 90
    sides = [
        lambda t: (Vector((-EHW + 2 * EHW * t, -EHD, 0)), Vector((-HW + 2 * HW * t, -HD, 0))),
        lambda t: (Vector((EHW - 2 * EHW * t, EHD, 0)), Vector((HW - 2 * HW * t, HD, 0))),
        lambda t: (Vector((-EHW, EHD - 2 * EHD * t, 0)), Vector((-HW, HD - 2 * HD * t, 0))),
        lambda t: (Vector((EHW, -EHD + 2 * EHD * t, 0)), Vector((HW, -HD + 2 * HD * t, 0))),
    ]
    for side in sides:
        outer, inner, top, low = [], [], [], []
        for i in range(N + 1):
            o, w = side(i / N)
            h = roof_h(o.x, o.y, 0)
            outer.append((o.x, o.y, h - 0.42 + 0.21))
            inner.append((w.x, w.y, PURLIN + 0.3))
            top.append((o.x, o.y, h + 0.02))
            low.append((o.x, o.y, h - 0.3))
        grid_surface('soffit', [outer, inner], smooth=False)
        grid_surface('rafter', [low, top], smooth=False)


# ------------------------------------------------------------------ the roof


TILE_PITCH = 0.31
TILE_R = 0.088


def half_round(r, k=5):
    return [(r * math.cos(math.pi * i / k), r * math.sin(math.pi * i / k) * 0.95) for i in range(k + 1)]


def roof():
    step = 0.45
    # (A) the main slopes between the gables: rows along x at fixed distance d from the eave
    for sy in (-1, 1):
        rows = []
        nd = int(EHD / step) + 1
        for j in range(nd + 1):
            d = EHD * j / nd
            y = sy * (EHD - d)
            row = []
            nx = 80
            for i in range(nx + 1):
                x = -XG + 2 * XG * i / nx
                row.append((x, y, roof_h(x, y, d)))
            rows.append(row)
        grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows])
    # (B) the ends beyond the gables: front and back facets up to the hip lines, and the hip facets
    for sx in (-1, 1):
        for sy in (-1, 1):
            rows = []
            nd = int(GABLE_D / step) + 1
            for j in range(nd + 1):
                d = GABLE_D * j / nd
                y = sy * (EHD - d)
                row = []
                na = 14
                for i in range(na + 1):
                    a = i / na
                    ax = XG + (EHW - d - XG) * a
                    row.append((sx * ax, y, roof_h(sx * ax, y, d)))
                rows.append(row if sx * sy > 0 else list(reversed(row)))
            grid_surface('roofSurface', rows)
        rows = []
        nd = int(GABLE_D / step) + 1
        for j in range(nd + 1):
            d = GABLE_D * j / nd
            x = sx * (EHW - d)
            row = []
            na = 50
            for i in range(na + 1):
                a = i / na
                y = -(EHD - d) + 2 * (EHD - d) * a
                row.append((x, y, roof_h(x, y, d)))
            rows.append(row)
        grid_surface('roofSurface', rows if sx > 0 else [list(reversed(r)) for r in rows])

    # convex tiles (수키와) in rows down the slopes, each with a lotus end tile (수막새)
    prof = half_round(TILE_R)
    rnd = random.Random(3)

    def row_down(points, lateral, eave_dir):
        if len(points) < 2:
            return
        name = 'tile' if rnd.random() > 0.18 else 'tileDark'
        sweep(name, [p + Vector((0, 0, 0.0)) for p in points], lateral, prof)
        e = points[0]
        tip = e + eave_dir * 0.04
        beam_between('endTile', tip + Vector((0, 0, 0.02)), tip + eave_dir * 0.06 + Vector((0, 0, 0.02)), 0.115, 0.115, 14)

    for sy in (-1, 1):
        n = int(2 * EHW / TILE_PITCH)
        for i in range(n):
            x = -EHW + (i + 0.5) * 2 * EHW / n
            dmax = EHD - 0.25 if abs(x) <= XG else (EHW - abs(x)) - 0.12
            if dmax < 0.4:
                continue
            k = max(2, int(dmax / 0.6))
            pts = []
            for j in range(k + 1):
                d = dmax * j / k
                y = sy * (EHD - d)
                pts.append(Vector((x, y, roof_h(x, y, d))))
            row_down(pts, (1, 0, 0), Vector((0, sy, 0)))
    for sx in (-1, 1):
        n = int(2 * EHD / TILE_PITCH)
        for i in range(n):
            y = -EHD + (i + 0.5) * 2 * EHD / n
            dmax = min(GABLE_D - 0.3, (EHD - abs(y)) - 0.12)
            if dmax < 0.4:
                continue
            k = max(2, int(dmax / 0.6))
            pts = []
            for j in range(k + 1):
                d = dmax * j / k
                x = sx * (EHW - d)
                pts.append(Vector((x, y, roof_h(x, y, d))))
            row_down(pts, (0, 1, 0), Vector((sx, 0, 0)))

    # the gable walls (합각벽), set back a little, plaster in a timber frame
    inset = 0.35
    for sx in (-1, 1):
        x = sx * (XG - inset)
        top, bot = [], []
        yb = EHD - GABLE_D
        n = 40
        for i in range(n + 1):
            y = -yb + 2 * yb * i / n
            dtop = EHD - abs(y)
            top.append((x, y, roof_h(x, y, dtop) - 0.15))
            bot.append((x, y, roof_h(sx * XG, y, GABLE_D) - 0.05))
        grid_surface('plaster', [bot, top] if sx > 0 else [top, bot], smooth=False)
        # the frame: a board along the base and two posts
        square_between('lacquer', (x, -yb, bot[0][2] + 0.1), (x, yb, bot[0][2] + 0.1), 0.25, 0.24)
        for yy in (-yb * 0.45, yb * 0.45):
            ht = roof_h(x, yy, EHD - abs(yy)) - 0.2
            square_between('lacquer', (x, yy, bot[0][2] + 0.2), (x, yy, ht), 0.2, 0.2, up=(1, 0, 0))
        # the verge boards along the slope
        for sy in (-1, 1):
            pts = [Vector((x + sx * 0.05, sy * (yb - yb * t), roof_h(x, sy * (yb - yb * t), EHD - yb + yb * t) - 0.05)) for t in [i / 12 for i in range(13)]]
            sweep('lacquer', pts, (1, 0, 0), [(-0.12, -0.22), (0.12, -0.22), (0.12, 0.02), (-0.12, 0.02), (-0.12, -0.22)], smooth=False)

    # ridges: stacked tile courses with white mortar between them
    def ridge_stack(path, lateral, scale=1.0):
        layers = [
            ('ridgeTile', 0.34, 0.00, 0.20),
            ('mortar', 0.30, 0.20, 0.25),
            ('ridgeTile', 0.30, 0.25, 0.37),
            ('mortar', 0.27, 0.37, 0.41),
            ('ridgeTile', 0.27, 0.41, 0.53),
            ('mortar', 0.24, 0.53, 0.57),
            ('ridgeTile', 0.24, 0.57, 0.69),
        ]
        for (nm, hw, z0, z1) in layers:
            hw *= scale
            z0 *= scale
            z1 *= scale
            sweep(nm, path, lateral, [(-hw, z0), (hw, z0), (hw, z1), (-hw, z1), (-hw, z0)], smooth=False, caps=True)
        top = scale * 0.69
        sweep('ridgeTile', path, lateral, [(x, y + top) for (x, y) in half_round(0.15 * scale, 6)], caps=True)

    # main ridge (용마루)
    rz = EAVE + ROOF_H
    ridge_stack([Vector((-XG + 0.3 + (2 * XG - 0.6) * t, 0, rz - 0.1)) for t in [i / 30 for i in range(31)]], (0, 1, 0), 1.35)
    # descending ridges (내림마루) down the gable edges, and the hip ridges (추녀마루) to the corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            yb = EHD - GABLE_D
            x = sx * (XG + 0.05)
            down = [Vector((x, sy * (0.6 + (yb - 0.6) * t), roof_h(x, sy * (0.6 + (yb - 0.6) * t), EHD - (0.6 + (yb - 0.6) * t)) - 0.05)) for t in [i / 14 for i in range(15)]]
            ridge_stack(down, (1, 0, 0), 0.9)
            hip = []
            for i in range(19):
                t = i / 18
                d = GABLE_D * (1 - t)
                hx, hy = sx * (EHW - d), sy * (EHD - d)
                hip.append(Vector((hx, hy, roof_h(hx, hy, d) - 0.04)))
            ridge_stack(hip, (sy, -sx, 0), 0.85)
            # a round cap at the corner end
            e = hip[-1]
            beam_between('endTile', e + Vector((sx * 0.1, sy * 0.1, 0.32)), e + Vector((sx * 0.22, sy * 0.22, 0.32)), 0.2, 0.2, 14)
    # the ridge along the foot of each gable (합각 마루), closing it onto the hip facet
    for sx in (-1, 1):
        yb = EHD - GABLE_D
        hg = roof_h(sx * XG, 0, GABLE_D)
        foot = [Vector((sx * (XG - 0.1), -yb + 2 * yb * t, roof_h(sx * XG, -yb + 2 * yb * t, GABLE_D) - 0.08)) for t in [i / 20 for i in range(21)]]
        ridge_stack(foot, (1, 0, 0), 0.75)
    # owl-tail finials (치미) at both ends of the main ridge: tall fins with feather steps
    for sx in (-1, 1):
        base = Vector((sx * (XG - 0.1), 0, rz + 0.8))
        H = 2.1
        prof_pts = []
        # outer back edge: rises and curls inward at the top
        for i in range(13):
            t = i / 12
            prof_pts.append((1.0 - 0.55 * t ** 1.8 + 0.18 * math.sin(t * math.pi), H * t))
        # the inner edge comes down in feather steps
        steps = 6
        for k in range(steps):
            t0 = 1 - k / steps
            t1 = 1 - (k + 1) / steps
            u0 = 0.45 - 0.55 * (1 - t0)
            prof_pts.append((0.35 - 0.7 * (1 - t0) + 0.18, H * t0 - 0.08))
            prof_pts.append((0.35 - 0.7 * (1 - t1), H * t1 + 0.05))
        prof_pts.append((-0.6, 0.0))
        pts = [(sx * u, v) for (u, v) in prof_pts]
        if sx < 0:
            pts = list(reversed(pts))
        extrude_profile('chimi', pts, 0.66, base, 0)
        # feather ribs on both faces along the back curve
        for side in (-1, 1):
            for i in range(1, 12):
                t = i / 12
                u = 1.0 - 0.55 * t ** 1.8 + 0.18 * math.sin(t * math.pi)
                p0 = base + Vector((sx * (u - 0.3), side * 0.35, H * t))
                p1 = base + Vector((sx * (u - 0.06), side * 0.35, H * t + 0.06))
                square_between('chimi', p0, p1, 0.06, 0.07, up=(0, side, 0))


# ------------------------------------------------------------------ materials (procedural, baked later)


def lotus_image():
    """The lotus roof-end tile face: eight petals round a seed boss, in red-brown clay."""
    n = 256
    img = bpy.data.images.new('lotus', n, n, alpha=False)
    yy, xx = np.mgrid[0:n, 0:n]
    u = (xx - n / 2 + 0.5) / (n / 2)
    v = (yy - n / 2 + 0.5) / (n / 2)
    r = np.sqrt(u * u + v * v)
    a = np.arctan2(v, u)
    petal = np.clip(np.cos(a * 8) * 0.5 + 0.5, 0, 1) ** 0.6
    relief = np.where(r < 0.22, 0.9, np.where(r < 0.78, 0.35 + 0.55 * petal * (1 - ((r - 0.5) / 0.3) ** 2).clip(0, 1), np.where(r < 0.86, 0.15, 0.7)))
    seeds = np.zeros_like(r)
    for k in range(6):
        cx, cy = 0.12 * math.cos(k * math.pi / 3), 0.12 * math.sin(k * math.pi / 3)
        seeds += (np.sqrt((u - cx) ** 2 + (v - cy) ** 2) < 0.035)
    relief = np.where(seeds > 0, 0.3, relief)
    base = np.array([0.42, 0.2, 0.13])
    hi = np.array([0.62, 0.36, 0.25])
    col = base[None, None, :] * (1 - relief[..., None]) + hi[None, None, :] * relief[..., None]
    rgba = np.concatenate([col, np.ones((n, n, 1))], axis=2).astype(np.float32)
    img.pixels.foreach_set(rgba.ravel())
    return img


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    return m, nt, bsdf


def link(nt, a, b):
    nt.links.new(a, b)


def mix_rgb(nt, fac, a, b):
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    ins = [s for s in mx.inputs if s.type == 'RGBA']
    outs = [s for s in mx.outputs if s.type == 'RGBA']
    if isinstance(fac, float):
        mx.inputs['Factor'].default_value = fac
    else:
        link(nt, fac, mx.inputs['Factor'])
    for sock, val in ((ins[0], a), (ins[1], b)):
        if isinstance(val, tuple):
            sock.default_value = (*val, 1.0) if len(val) == 3 else val
        else:
            link(nt, val, sock)
    return outs[0]


def noise(nt, scale, detail=6.0, coord=None, rough=0.6):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if coord is not None:
        link(nt, coord, n.inputs['Vector'])
    return n.outputs['Fac']


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    link(nt, fac, r.inputs['Fac'])
    els = r.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (*stops[0][1], 1)
    els[1].position, els[1].color = stops[-1][0], (*stops[-1][1], 1)
    for (p, c) in stops[1:-1]:
        e = els.new(p)
        e.color = (*c, 1)
    return r.outputs['Color']


def edge_mask(nt, dist=0.04):
    """1 on worn convex edges, 0 on flat faces (Cycles only)."""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.inside = True
    ao.only_local = True
    ao.samples = 8
    ao.inputs['Distance'].default_value = dist
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1.0
    link(nt, ao.outputs['AO'], inv.inputs[1])
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'MULTIPLY'
    pw.inputs[1].default_value = 2.2
    link(nt, inv.outputs[0], pw.inputs[0])
    cl = nt.nodes.new('ShaderNodeClamp')
    link(nt, pw.outputs[0], cl.inputs['Value'])
    return cl.outputs['Result']


def coord(nt):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    return tc.outputs['Object']


def height_grime(nt, z0, z1):
    """0 at z0, 1 at z1, from the object's height: for splash and grime near the ground."""
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, coord(nt), sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = z0
    mr.inputs['From Max'].default_value = z1
    link(nt, sep.outputs['Z'], mr.inputs['Value'])
    return mr.outputs['Result']


ROUGH = {}


def materials():
    lotus = lotus_image()
    M = {}

    def make(name, rough):
        m, nt, bsdf = new_mat(name)
        bsdf.inputs['Roughness'].default_value = rough
        ROUGH[name] = rough
        M[name] = (m, nt, bsdf)
        return nt, bsdf

    # granite, warm grey, blotched, its worn edges lighter
    for nm, tint in (('stone', (0.40, 0.375, 0.335)), ('paving', (0.36, 0.345, 0.31)), ('core', (0.28, 0.265, 0.24))):
        nt, b = make(nm, 0.86)
        c = coord(nt)
        n1 = noise(nt, 2.2, 8, c)
        n2 = noise(nt, 38, 4, c)
        col = ramp(nt, n1, [(0.3, tuple(t * 0.82 for t in tint)), (0.55, tint), (0.75, tuple(min(1, t * 1.12) for t in tint))])
        speck = ramp(nt, n2, [(0.45, (0, 0, 0)), (0.62, (1, 1, 1))])
        col = mix_rgb(nt, 0.0, col, col)
        col2 = mix_rgb(nt, speck, col, tuple(t * 0.7 for t in tint))
        wear = mix_rgb(nt, edge_mask(nt, 0.05), col2, tuple(min(1, t * 1.25) for t in tint))
        grime = mix_rgb(nt, height_grime(nt, 0.0, 1.2), (0.24, 0.22, 0.18), wear)
        link(nt, grime, b.inputs['Base Color'])
    # lacquered red-ochre timber (columns, lintels, purlins)
    nt, b = make('lacquer', 0.5)
    c = coord(nt)
    grain = nt.nodes.new('ShaderNodeTexWave')
    grain.wave_type = 'BANDS'
    grain.bands_direction = 'Z'
    grain.inputs['Scale'].default_value = 1.2
    grain.inputs['Distortion'].default_value = 2.0
    grain.inputs['Detail'].default_value = 3.0
    link(nt, c, grain.inputs['Vector'])
    col = ramp(nt, grain.outputs['Fac'], [(0.0, (0.33, 0.075, 0.042)), (1.0, (0.37, 0.088, 0.05))])
    blot = noise(nt, 4, 5, c)
    col = mix_rgb(nt, ramp(nt, blot, [(0.4, (0, 0, 0)), (0.75, (0.35, 0.35, 0.35))]), col, (0.25, 0.08, 0.05))
    col = mix_rgb(nt, edge_mask(nt, 0.03), col, (0.5, 0.2, 0.12))
    link(nt, col, b.inputs['Base Color'])
    # the painted bracket arms and struts: green-blue body, worn to red at the edges
    for nm, body in (('bracket', (0.06, 0.2, 0.17)), ('paint', (0.05, 0.17, 0.19))):
        nt, b = make(nm, 0.62)
        c = coord(nt)
        bl = noise(nt, 6, 5, c)
        col = ramp(nt, bl, [(0.35, tuple(t * 0.8 for t in body)), (0.7, tuple(min(1, t * 1.2) for t in body))])
        col = mix_rgb(nt, edge_mask(nt, 0.025), col, (0.55, 0.38, 0.12))
        link(nt, col, b.inputs['Base Color'])
    # rafters, red; their ends painted with a gold whorl on green
    nt, b = make('rafter', 0.6)
    c = coord(nt)
    col = ramp(nt, noise(nt, 5, 5, c), [(0.35, (0.3, 0.07, 0.04)), (0.7, (0.4, 0.1, 0.06))])
    link(nt, col, b.inputs['Base Color'])
    nt, b = make('rafterEnd', 0.55)
    c = coord(nt)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'RINGS'
    wv.inputs['Scale'].default_value = 26
    link(nt, c, wv.inputs['Vector'])
    col = ramp(nt, wv.outputs['Fac'], [(0.3, (0.05, 0.22, 0.16)), (0.55, (0.75, 0.55, 0.16)), (0.8, (0.82, 0.78, 0.66))])
    link(nt, col, b.inputs['Base Color'])
    nt, b = make('soffit', 0.8)
    c = coord(nt)
    col = ramp(nt, noise(nt, 3, 4, c), [(0.3, (0.55, 0.47, 0.35)), (0.7, (0.66, 0.58, 0.45))])
    link(nt, col, b.inputs['Base Color'])
    # lime plaster, whiter above, splashed and stained below
    nt, b = make('plaster', 0.92)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.6, 8, c), [(0.3, (0.74, 0.71, 0.64)), (0.65, (0.84, 0.82, 0.76))])
    stain = ramp(nt, noise(nt, 9, 6, c), [(0.55, (0, 0, 0)), (0.8, (1, 1, 1))])
    col = mix_rgb(nt, stain, col, (0.62, 0.58, 0.5))
    col = mix_rgb(nt, height_grime(nt, COL_FOOT, COL_FOOT + 1.4), (0.5, 0.46, 0.39), col)
    link(nt, col, b.inputs['Base Color'])
    # door lattice: dark oiled pine
    nt, b = make('door', 0.55)
    c = coord(nt)
    col = ramp(nt, noise(nt, 14, 5, c), [(0.3, (0.12, 0.065, 0.04)), (0.7, (0.2, 0.11, 0.065))])
    col = mix_rgb(nt, edge_mask(nt, 0.015), col, (0.3, 0.18, 0.1))
    link(nt, col, b.inputs['Base Color'])
    nt, b = make('paper', 0.95)
    c = coord(nt)
    col = ramp(nt, noise(nt, 20, 6, c), [(0.3, (0.78, 0.74, 0.62)), (0.7, (0.86, 0.82, 0.7))])
    link(nt, col, b.inputs['Base Color'])
    nt, b = make('bronze', 0.4)
    b.inputs['Metallic'].default_value = 1.0
    link(nt, ramp(nt, noise(nt, 30, 4, coord(nt)), [(0.4, (0.22, 0.3, 0.2)), (0.6, (0.45, 0.33, 0.15))]), b.inputs['Base Color'])
    # fired clay tiles, red-brown, each row its own firing
    for nm, k in (('tile', 1.0), ('tileDark', 0.78), ('ridgeTile', 0.82), ('roofSurface', 0.92)):
        nt, b = make(nm, 0.72)
        c = coord(nt)
        n1 = noise(nt, 0.9, 4, c)
        n2 = noise(nt, 11, 6, c)
        base = (0.25 * k, 0.095 * k, 0.06 * k)
        col = ramp(nt, n1, [(0.3, tuple(t * 0.8 for t in base)), (0.5, base), (0.7, (min(1, base[0] * 1.2), base[1] * 1.15, base[2] * 1.05))])
        lichen = ramp(nt, n2, [(0.6, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))])
        col = mix_rgb(nt, lichen, col, (0.3, 0.27, 0.2))
        if nm == 'roofSurface':
            # the concave tiles between the rows: overlapping courses down the slope
            wv = nt.nodes.new('ShaderNodeTexWave')
            wv.wave_type = 'BANDS'
            wv.bands_direction = 'Z'
            wv.wave_profile = 'SAW'
            wv.inputs['Scale'].default_value = 1.35
            wv.inputs['Distortion'].default_value = 0.4
            link(nt, c, wv.inputs['Vector'])
            course = ramp(nt, wv.outputs['Fac'], [(0.0, (0.55, 0.55, 0.55)), (0.85, (1, 1, 1)), (1.0, (0.4, 0.4, 0.4))])
            mm = nt.nodes.new('ShaderNodeMix')
            mm.data_type = 'RGBA'
            mm.blend_type = 'MULTIPLY'
            mm.inputs['Factor'].default_value = 1.0
            ins = [s for s in mm.inputs if s.type == 'RGBA']
            link(nt, col, ins[0])
            link(nt, course, ins[1])
            col = [s for s in mm.outputs if s.type == 'RGBA'][0]
        link(nt, col, b.inputs['Base Color'])
    nt, b = make('mortar', 0.95)
    link(nt, ramp(nt, noise(nt, 6, 5, coord(nt)), [(0.3, (0.62, 0.6, 0.55)), (0.7, (0.75, 0.73, 0.68))]), b.inputs['Base Color'])
    nt, b = make('chimi', 0.7)
    c = coord(nt)
    col = ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.21, 0.08, 0.05)), (0.7, (0.28, 0.11, 0.07))])
    col = mix_rgb(nt, edge_mask(nt, 0.04), col, (0.55, 0.3, 0.2))
    link(nt, col, b.inputs['Base Color'])
    # the lotus end tiles use their own picture on the disc caps
    nt, b = make('endTile', 0.7)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = lotus
    uvn = nt.nodes.new('ShaderNodeUVMap')
    uvn.uv_map = 'UVMap'
    link(nt, uvn.outputs['UV'], tex.inputs['Vector'])
    link(nt, tex.outputs['Color'], b.inputs['Base Color'])
    return M


# ------------------------------------------------------------------ build


stylobate()
columns()
walls()
brackets()
rafters()
soffit_and_fascia()
roof()
MATS = materials()

objs = []
for name, p in PARTS.items():
    me = bpy.data.meshes.new(name)
    bmesh.ops.remove_doubles(p.bm, verts=p.bm.verts, dist=0.0005)
    p.bm.to_mesh(me)
    p.bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.materials.append(MATS[name][0])
    objs.append(ob)

# small bevels on hard-edged parts, so edges catch the light
for ob in objs:
    if ob.name in ('stone', 'paving', 'lacquer', 'bracket', 'paint', 'chimi'):
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = 0.012 if ob.name in ('door',) else 0.03
        bv.segments = 2
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(50)
        bv.harden_normals = True
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier='bevel')
        ob.select_set(False)

tris = sum(len(o.data.polygons) for o in objs)
print(f'[hall] {len(objs)} parts, {tris} faces')

# ------------------------------------------------------------------ bake: albedo x ambient occlusion

prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for dvc in prefs.devices:
        dvc.use = True
    scene.cycles.device = 'GPU'
except Exception as e:
    print('[hall] GPU unavailable, baking on CPU:', e)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64

world = bpy.data.worlds.new('sky')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
scene.world = world

def render_preview(path, views=(((-34, -52, 12), (0, 0, 8), 35),)):
    world = scene.world
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 4.0
    sun.angle = math.radians(2)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    scene.collection.objects.link(so)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    cam = bpy.data.cameras.new('cam')
    cam.lens = 35
    co = bpy.data.objects.new('cam', cam)
    co.location = (-34, -52, 12)
    scene.collection.objects.link(co)
    tgt = Vector((0, 0, 8))
    co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = co
    gp = bpy.data.meshes.new('ground')
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=120)
    bm.to_mesh(gp)
    g = bpy.data.objects.new('ground', gp)
    gm = bpy.data.materials.new('groundm')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.3, 0.24, 1)
    gp.materials.append(gm)
    scene.collection.objects.link(g)
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.cycles.samples = 48
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        co.rotation_euler = (Vector(tgt) - co.location).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[hall] preview', scene.render.filepath)

VIEWS = (((-34, -52, 12), (0, 0, 8), 35), ((-9, -24, 3.5), (-6, -9, 9.5), 30), ((30, -30, 22), (8, 0, 14), 50))
if QUICK:
    render_preview(PREVIEW or 'preview.png', VIEWS)
    sys.exit(0)

# texture size per part, by how much surface it has
SIZE = {'roofSurface': TEX, 'tile': TEX, 'stone': TEX, 'lacquer': TEX, 'rafter': TEX, 'plaster': TEX // 2, 'paving': TEX,
        'bracket': TEX // 2, 'paint': TEX // 2, 'door': TEX // 2, 'soffit': TEX // 2, 'ridgeTile': TEX // 2,
        'tileDark': TEX // 2, 'core': TEX // 4, 'paper': TEX // 4, 'mortar': TEX // 4, 'chimi': TEX // 4,
        'endTile': TEX // 2, 'rafterEnd': TEX // 4, 'bronze': 64}

scene.render.bake.margin = 6

for ob in objs:
    me = ob.data
    if 'bake' not in me.uv_layers:
        me.uv_layers.new(name='bake')
    me.uv_layers.active = me.uv_layers['bake']
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')

bake_imgs = {}
for ob in objs:
    size = SIZE.get(ob.name, TEX // 2)
    m, nt, bsdf = MATS[ob.name]
    alb = bpy.data.images.new(ob.name + '_albedo', size, size, alpha=False, float_buffer=False)
    occ = bpy.data.images.new(ob.name + '_ao', size, size, alpha=False, float_buffer=False)
    node = nt.nodes.new('ShaderNodeTexImage')
    uvn = nt.nodes.new('ShaderNodeUVMap')
    uvn.uv_map = 'bake'
    link(nt, uvn.outputs['UV'], node.inputs['Vector'])
    nt.nodes.active = node
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    node.image = alb
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=6, use_clear=True)
    node.image = occ
    scene.cycles.samples = 96
    bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
    scene.cycles.samples = 64
    a = np.empty(size * size * 4, dtype=np.float32)
    o = np.empty(size * size * 4, dtype=np.float32)
    alb.pixels.foreach_get(a)
    occ.pixels.foreach_get(o)
    a = a.reshape(-1, 4)
    o = o.reshape(-1, 4)
    # soften the occlusion a little so open faces stay bright and crevices go dark
    ao = np.clip(o[:, :1], 0, 1) ** 1.1 * 0.85 + 0.15
    a[:, :3] = a[:, :3] * ao
    a[:, 3] = 1
    out = bpy.data.images.new(ob.name, size, size, alpha=False)
    out.pixels.foreach_set(a.ravel())
    out.file_format = 'WEBP'
    bake_imgs[ob.name] = out
    print(f'[hall] baked {ob.name} at {size}')

# replace every material with a plain one that carries the baked picture
for ob in objs:
    me = ob.data
    m = bpy.data.materials.new(ob.name + '_baked')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bake_imgs[ob.name]
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = ROUGH.get(ob.name, 0.8)
    if ob.name == 'bronze':
        bsdf.inputs['Metallic'].default_value = 1.0
    me.materials.clear()
    me.materials.append(m)
    # keep only the baked UVs
    for uvl in list(me.uv_layers):
        if uvl.name != 'bake':
            me.uv_layers.remove(uvl)

# ------------------------------------------------------------------ export

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format='GLB', use_selection=True, export_apply=True,
                          export_yup=True, export_image_format='WEBP', export_image_quality=82, export_texcoords=True,
                          export_normals=True, export_materials='EXPORT',
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                          export_draco_position_quantization=14, export_draco_normal_quantization=10,
                          export_draco_texcoord_quantization=12)
print('[hall] wrote', OUT, os.path.getsize(os.path.abspath(OUT)) // 1024, 'KB')


if PREVIEW:
    render_preview(PREVIEW, VIEWS)
