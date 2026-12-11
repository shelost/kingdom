"""
The tomb sites, modelled in Blender: each tomb with its ground, mounds, stonework, path, trees and the
furniture of its place (kerbs, steles, offering tables, gates, shrines), exported as a small Draco glTF.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/tomb-sites.py -- \
        --spec <tombs.json> --out static/models/tombs --tex static/models/tombs/tex [--only id,id] [--preview dir] [--quick]

`--spec` is the list `scripts/dump-tombs.mjs` writes from `src/lib/tombs.ts` (shape, size, id), so a measure
changed in the data is changed here on the next run. Units are metres. Blender is Z-up with the tomb's south
(its front, where the path comes in) toward -Y; the glTF exporter turns that into three.js's Y-up, south = +Z, the
way the code-built tombs face.

What each file holds: one mesh per surface (`grass`, `soil`, `granite`, `rubble`, `brick`, `bark`, `needle`, `wood`,
`tile`, `water`, `gold`, `iron`), each with UVs in metres divided by the tile size (see TILE), and per-vertex
colour that carries ambient occlusion and tint. No pictures are inside the files: the web loader gives each
surface its tileable picture from `tex/` (made by `tomb-textures.py`), so a site is a few hundred KB, not megabytes.

Record, reading, invention (docs/brain/world/tombs.md): the measures are the surveys' (in the spec). The ground, the
grass, the count and spacing of trees, the paths, the markers and the furniture are INVENTION, dressed the way a
kept royal tomb is kept today, except where a note says the thing is record (Muryeong's chamber).
"""
import bpy
import bmesh
import math
import os
import sys
import json
import random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise as mnoise
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SPEC = arg('--spec')
OUT = arg('--out', 'static/models/tombs')
TEX = arg('--tex', os.path.join(OUT, 'tex'))
ONLY = arg('--only', '')
PREVIEW = arg('--preview')
QUICK = '--quick' in argv
RAISE = 1.3  # a mound is drawn this much higher than it stands, so it reads from the map
FONT = '/System/Library/Fonts/Supplemental/AppleMyungjo.ttf'

# metres per tile of each surface's picture (the web loader repeats at the same sizes: src/lib/stage/build/tombSites.ts)
TILE = {'grass': 2.5, 'soil': 1.6, 'granite': 1.4, 'rubble': 1.8, 'brick': 1.0, 'bark': 0.9, 'needle': 1.2, 'wood': 1.2,
        'tile': 1.2, 'water': 8.0, 'gold': 1.0, 'iron': 1.0, 'bronze': 1.0}

PARTS = {}
SC = None
rng = random.Random(7)


def reset():
    global SC, PARTS
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves):
        for it in list(coll):
            coll.remove(it)
    PARTS = {}
    SC = bpy.context.scene


class Part:
    def __init__(self, key):
        self.key = key
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.col = self.bm.verts.layers.float_color.new('Color')


def P(key):
    if key not in PARTS:
        PARTS[key] = Part(key)
    return PARTS[key]


def tint_part(p, verts, rgb):
    for v in verts:
        v[p.col] = (rgb[0], rgb[1], rgb[2], 1.0)


def mat4(loc=(0, 0, 0), rz=0.0, scale=(1, 1, 1), rx=0.0, ry=0.0):
    m = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    return m @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1))


def smooth_faces(verts, on=True):
    for f in {f for v in verts for f in v.link_faces}:
        f.smooth = on


def box(key, cx, cy, cz, sx, sy, sz, rz=0.0, bevel=0.0, shade=(1, 1, 1), jit=0.0, rx=0.0, ry=0.0):
    p = P(key)
    n0 = len(p.bm.verts)
    r = bmesh.ops.create_cube(p.bm, size=1.0, matrix=mat4((cx, cy, cz), rz, (sx, sy, sz), rx, ry), calc_uvs=False)
    vs = r['verts']
    if jit:
        for v in vs:
            v.co += Vector((rng.uniform(-jit, jit), rng.uniform(-jit, jit), rng.uniform(-jit, jit)))
    if bevel > 0:
        es = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(p.bm, geom=es, offset=min(bevel, min(sx, sy, sz) * 0.4), segments=1, affect='EDGES', profile=0.5)
    p.bm.verts.ensure_lookup_table()
    vs = [p.bm.verts[i] for i in range(n0, len(p.bm.verts))]
    tint_part(p, vs, shade)
    return vs


def new_verts_since(p, n0):
    return list(p.bm.verts)[n0:]


def blob(key, cx, cy, cz, rx, ry, rz, seed=0, rough=0.25, sub=3, shade=(1, 1, 1), flat=0.0, freq=1.1, rot=0.0):
    """A displaced sphere: a boulder, a clump of needles, a turtle's shell. `flat`: how much of the underside is cut level."""
    p = P(key)
    n0 = len(p.bm.verts)
    r = bmesh.ops.create_icosphere(p.bm, subdivisions=sub, radius=1.0, matrix=mat4((cx, cy, cz), rot, (1, 1, 1)), calc_uvs=False)
    vs = r['verts']
    for v in vs:
        d = (v.co - Vector((cx, cy, cz)))
        d = Matrix.Rotation(-rot, 3, 'Z') @ d
        dirv = d.normalized()
        k = 1.0 + rough * mnoise.fractal(dirv * freq + Vector((seed * 7.3, seed * 3.1, seed * 5.7)), 0.7, 2.0, 3)
        q = Vector((dirv.x * rx * k, dirv.y * ry * k, dirv.z * rz * k))
        if flat > 0 and q.z < -rz * (1 - flat):
            q.z = -rz * (1 - flat)
        v.co = Vector((cx, cy, cz)) + Matrix.Rotation(rot, 3, 'Z') @ q
    smooth_faces(vs)
    tint_part(p, vs, shade)
    return vs


def lathe(key, profile, cx, cy, cz, seg=40, shade=(1, 1, 1), smooth=True, closed=False):
    """A solid of revolution from (radius, height) pairs, bottom to top."""
    p = P(key)
    rings = []
    for (r, z) in profile:
        ring = []
        for i in range(seg):
            a = i / seg * math.tau
            ring.append(p.bm.verts.new((cx + math.cos(a) * r, cy + math.sin(a) * r, cz + z)))
        rings.append(ring)
    fs = []
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            try:
                fs.append(p.bm.faces.new((a[i], a[j], b[j], b[i])))
            except ValueError:
                pass
    if closed:
        try:
            p.bm.faces.new(list(reversed(rings[0])))
            p.bm.faces.new(rings[-1])
        except ValueError:
            pass
    vs = [v for rg in rings for v in rg]
    for f in fs:
        f.smooth = smooth
    tint_part(p, vs, shade)
    return vs


def tube(key, pts, radii, seg=8, shade=(1, 1, 1), cap=True):
    """A tube along a polyline of points with a radius at each; a tree trunk, a serpent."""
    p = P(key)
    pts = [Vector(q) for q in pts]
    rings = []
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0))
        a = t.cross(up).normalized()
        b = t.cross(a).normalized()
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        rings.append([p.bm.verts.new(c + (a * math.cos(k / seg * math.tau) + b * math.sin(k / seg * math.tau)) * r) for k in range(seg)])
    fs = []
    for A, B in zip(rings[:-1], rings[1:]):
        for k in range(seg):
            fs.append(p.bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k])))
    if cap:
        p.bm.faces.new(list(reversed(rings[0])))
        p.bm.faces.new(rings[-1])
    vs = [v for rg in rings for v in rg]
    for f in fs:
        f.smooth = True
    tint_part(p, vs, shade)
    return vs


def surface(key, X, Y, Z, shade=None, smooth=True, flip=False):
    """A quad mesh over arrays (rows × cols) of x, y, z."""
    p = P(key)
    ny, nx = X.shape
    idx = np.empty((ny, nx), dtype=object)
    for j in range(ny):
        for i in range(nx):
            v = p.bm.verts.new((float(X[j, i]), float(Y[j, i]), float(Z[j, i])))
            c = shade[j, i] if shade is not None else (1, 1, 1)
            v[p.col] = (float(c[0]), float(c[1]), float(c[2]), 1.0)
            idx[j, i] = v
    fs = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            q = (idx[j, i], idx[j, i + 1], idx[j + 1, i + 1], idx[j + 1, i])
            if flip:
                q = q[::-1]
            if len({id(v) for v in q}) < 3:
                continue
            try:
                fs.append(p.bm.faces.new(q))
            except ValueError:
                pass
    for f in fs:
        f.smooth = smooth
    return idx


def text_mesh(key, s, loc, size, depth=0.04, rot=(0, 0, 0), shade=(0.25, 0.25, 0.25), align='CENTER'):
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body = s
    cu.size = size
    cu.extrude = depth
    cu.align_x = align
    cu.align_y = 'CENTER'
    try:
        cu.font = bpy.data.fonts.load(FONT)
    except Exception:
        pass
    ob = bpy.data.objects.new('txt', cu)
    SC.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True)
    p = P(key)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(loc)) @ Euler(rot, 'XYZ').to_matrix().to_4x4(), verts=bm.verts)
    vmap = {}
    for v in bm.verts:
        nv = p.bm.verts.new(v.co)
        nv[p.col] = (shade[0], shade[1], shade[2], 1.0)
        vmap[v.index] = nv
    for f in bm.faces:
        try:
            p.bm.faces.new([vmap[v.index] for v in f.verts])
        except ValueError:
            pass
    bm.free()
    bpy.data.meshes.remove(me)


# ------------------------------------------------------------------ numeric helpers
def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def cap(X, Y, cx, cy, R, h, foot=0.07):
    """A spherical cap: a round mound of radius R and height h, its foot rounded into the ground."""
    r = np.hypot(X - cx, Y - cy)
    Rs = (R * R + h * h) / (2 * h)
    z = np.sqrt(np.maximum(Rs * Rs - r * r, 0)) - (Rs - h)
    z = np.where(r < R, z, 0.0)
    return z * (0.55 + 0.45 * smoothstep(0, R * foot * 2.0, R - r))


def lump(X, Y, seed, amp, scale):
    """Gentle ground relief: a few sums of sines, no repeat within a site."""
    X = np.asarray(X, dtype=float)
    Y = np.asarray(Y, dtype=float)
    rr = random.Random(seed)
    z = np.zeros_like(X)
    for k in range(5):
        fx, fy = rr.uniform(0.4, 1.4) / scale * (1.7 ** k), rr.uniform(0.4, 1.4) / scale * (1.7 ** k)
        z += np.sin(X * fx + rr.uniform(0, 6.3)) * np.sin(Y * fy + rr.uniform(0, 6.3)) * amp / (1.9 ** k)
    return z


# ------------------------------------------------------------------ ground
def site_ground(R, hfun, seed=1, dx=None, hill=0.0, rim=0.8, xcut=None, solid=None):
    """The field the tomb stands in: a disc with a wobbling rim, rolled down at the edge, over `hfun(x, y)`."""
    dx = dx or max(0.28, R / 100.0)
    n = int(2 * R / dx) + 1
    n = max(60, min(n, 230))
    xs = np.linspace(-R, R, n)
    X, Y = np.meshgrid(xs, xs)
    r = np.hypot(X, Y)
    th = np.arctan2(Y, X)
    Rw = R * (0.94 + 0.03 * np.sin(3 * th + seed) + 0.015 * np.sin(8 * th + seed * 2.1))
    k = np.minimum(1.0, Rw / np.maximum(r, 1e-6))
    X, Y = X * k, Y * k
    if xcut is not None:
        X = np.minimum(X, xcut)
    r = np.hypot(X, Y)
    Z = hfun(X, Y) + lump(X, Y, seed, 0.12 * min(1.0, R / 30), 14.0 * min(1.5, max(0.5, R / 25)))
    if hill:
        Z += hill * smoothstep(0.1 * R, 1.0 * R, Y) * (0.7 + 0.3 * np.sin(X * 0.2 + seed))
    edge = smoothstep(Rw - max(3.0, R * 0.09), Rw, r)
    Z = Z - edge * rim * min(1.5, max(0.5, R / 25))
    patch = 1 + 0.07 * lump(X, Y, seed + 40, 1.0, 9.0) + 0.04 * lump(X, Y, seed + 41, 1.0, 3.0)
    tintc = np.ones(X.shape + (3,)) * np.stack([patch * 1.02, patch, patch * 0.94], -1)
    soilc = np.array([0.58, 0.42, 0.3])
    tintc = tintc * (1 - edge[..., None]) + soilc * edge[..., None]
    surface('grass', X, Y, Z, shade=tintc)
    if solid is not None:
        skirt(X, Y, Z, Rw, r, xcut, solid)
    return lambda x, y: hfun(np.asarray(x, dtype=float), np.asarray(y, dtype=float)) + lump(np.asarray(x), np.asarray(y), seed, 0.12 * min(1.0, R / 30), 14.0 * min(1.5, max(0.5, R / 25)))


def skirt(X, Y, Z, Rw, r, xcut, zb):
    """The side and underside of a cut-away site: a wall of earth from the rim down to z = zb, and a floor."""
    n = X.shape[0]
    ring = []
    # boundary vertices: where the clamp put the point on the rim and it is not past the cut
    for j in range(n):
        for i in range(n):
            if r[j, i] >= Rw[j, i] * 0.9995 - 1e-6 and X[j, i] < xcut - 1e-3:
                ring.append((math.atan2(Y[j, i], X[j, i]) % math.tau, float(X[j, i]), float(Y[j, i]), float(Z[j, i])))
    ring.sort()
    # thin the ring so the wall is not a thousand slivers
    step = max(1, len(ring) // 360)
    ring = ring[::step]
    pts_top = [Vector((x, y, z - 0.05)) for a, x, y, z in ring]
    p = P('soil')
    top = [p.bm.verts.new(v) for v in pts_top]
    bot = [p.bm.verts.new((v.x, v.y, zb)) for v in pts_top]
    for v in top:
        v[p.col] = (0.55, 0.42, 0.3, 1)
    for v in bot:
        v[p.col] = (0.4, 0.3, 0.22, 1)
    for i in range(len(top) - 1):
        try:
            p.bm.faces.new((top[i], top[i + 1], bot[i + 1], bot[i])).smooth = True
        except ValueError:
            pass
    # the two ends meet the cut plane: close them with the floor
    try:
        f = p.bm.faces.new(list(reversed(bot)))
    except ValueError:
        pass


def path(key, pts, width, hfun, lift=0.035, shade=(1, 1, 1)):
    """A strip of packed earth following the ground along a polyline."""
    pts = [Vector(q) for q in pts]
    # a smooth curve through the points
    dense = []
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        m = max(2, int((b - a).length / 0.6))
        for k in range(m):
            dense.append(a.lerp(b, k / m))
    dense.append(pts[-1])
    rows_x, rows_y = [], []
    for i, c in enumerate(dense):
        t = (dense[min(i + 1, len(dense) - 1)] - dense[max(i - 1, 0)]).normalized()
        nrm = Vector((-t.y, t.x, 0))
        w = width * (0.5 + 0.5 * math.sin(i * 0.9) * 0.06 + 0.5)
        rows_x.append([c.x - nrm.x * w / 2 + 0, c.x, c.x + nrm.x * w / 2])
        rows_y.append([c.y - nrm.y * w / 2, c.y, c.y + nrm.y * w / 2])
    X = np.array(rows_x)
    Y = np.array(rows_y)
    Z = hfun(X, Y) + lift
    surface(key, X, Y, Z, shade=np.ones(X.shape + (3,)) * np.array(shade), smooth=True)


def approach(G, R, ytarget, width=2.2, key='soil'):
    """The path from the south rim to a point in front of the tomb, bending a little."""
    y0 = -R * 0.96
    if ytarget <= y0 + 2:
        return
    pts = [(0.45 * math.sin(i * 1.3 + 0.4) * min(1.0, R / 30), y0 + (ytarget - y0) * i / 4) for i in range(5)]
    path(key, pts, width, G)


# ------------------------------------------------------------------ stone and wood furniture
def granite_box(cx, cy, cz, sx, sy, sz, rz=0.0, key='granite', shade=None, bevel=0.025):
    s = shade if shade else tuple([rng.uniform(0.86, 1.04)] * 3)
    return box(key, cx, cy, cz, sx, sy, sz, rz=rz, bevel=bevel, shade=s)


def offering_table(x, y, z0, rz=0.0):
    """혼유석: the stone table before a royal tomb, with a lantern at each side (a kept tomb's furniture)."""
    c, s = math.cos(rz), math.sin(rz)

    def at(dx, dy):
        return x + dx * c - dy * s, y + dx * s + dy * c
    px, py = at(0, 0)
    granite_box(px, py, z0 + 0.3, 3.4, 2.2, 0.6, rz)
    granite_box(px, py, z0 + 0.75, 3.0, 1.8, 0.3, rz)
    for sx in (-4.2, 4.2):
        lx, ly = at(sx, 0)
        granite_box(lx, ly, z0 + 0.2, 1.0, 1.0, 0.4, rz)
        granite_box(lx, ly, z0 + 1.2, 0.5, 0.5, 1.6, rz)
        granite_box(lx, ly, z0 + 2.2, 1.0, 1.0, 0.7, rz)
        granite_box(lx, ly, z0 + 2.75, 1.5, 1.5, 0.3, rz)
        granite_box(lx, ly, z0 + 3.05, 0.5, 0.5, 0.3, rz)


def marker_stone(x, y, z0, name_hanja, rz=0.0, h=1.6):
    """A name stone at the entrance (표석): a granite slab with the tomb's name cut in it, on a low plinth."""
    granite_box(x, y, z0 + 0.12, 0.9, 0.5, 0.24, rz, bevel=0.02)
    granite_box(x, y, z0 + 0.24 + h / 2, 0.7, 0.22, h, rz, shade=(0.95, 0.95, 0.95), bevel=0.03)
    if name_hanja:
        # vertical lines of cut characters on the south face (-Y when rz = 0)
        text_mesh('granite', '\n'.join(name_hanja[:6]) if len(name_hanja) <= 6 else name_hanja[:6], (x, y - 0.12, z0 + 0.24 + h / 2), 0.2, depth=0.012,
                  rot=(math.pi / 2, 0, rz), shade=(0.18, 0.18, 0.18))


def turtle_stele(x, y, z0, k=1.0, rz=0.0, text=None):
    """귀부: a stone turtle carrying a stele under a capstone of twined dragons (Muyeol's turtle; the stele stone is lost)."""
    c, s = math.cos(rz), math.sin(rz)
    blob('granite', x, y, z0 + 0.5 * k, 1.9 * k, 2.6 * k, 0.9 * k, seed=3, rough=0.12, flat=0.5, rot=rz, shade=(0.82, 0.82, 0.8))
    # shell scutes: a ridge pattern
    for i in range(7):
        for j in range(5):
            u = (j - 2) * 0.55 * k
            v = (i - 3) * 0.6 * k
            blob('granite', x + u * c - v * s, y + u * s + v * c, z0 + 1.15 * k - 0.04 * (u * u + v * v), 0.34 * k, 0.34 * k, 0.1 * k, seed=i * 5 + j, rough=0.2, sub=2, shade=(0.78, 0.78, 0.76), rot=rz)
    # head, neck, four flippers
    hx, hy = x + (-0.0) * c - (3.0 * k) * s, y + 0.0 * s + (3.0 * k) * c
    blob('granite', hx, hy, z0 + 0.95 * k, 0.65 * k, 0.9 * k, 0.6 * k, seed=9, rough=0.12, rot=rz, shade=(0.8, 0.8, 0.78))
    for (u, v) in ((-1.9, 1.6), (1.9, 1.6), (-1.9, -1.7), (1.9, -1.7)):
        blob('granite', x + u * k * c - v * k * s, y + u * k * s + v * k * c, z0 + 0.3 * k, 0.8 * k, 0.5 * k, 0.28 * k, seed=int(u * 7 + v), rough=0.15, flat=0.4, rot=rz, shade=(0.8, 0.8, 0.78))
    # stele slab and its capstone
    zs = z0 + 1.6 * k
    box('granite', x, y, zs + 1.3 * k, 1.5 * k, 0.4 * k, 2.6 * k, rz=rz, bevel=0.04, shade=(0.88, 0.88, 0.88))
    for q in (-1, 1):
        blob('granite', x + q * 0.5 * k * c, y + q * 0.5 * k * s, zs + 2.9 * k, 0.55 * k, 0.32 * k, 0.55 * k, seed=11 + q, rough=0.3, rot=rz, shade=(0.72, 0.72, 0.7))
    blob('granite', x, y, zs + 3.05 * k, 0.5 * k, 0.28 * k, 0.4 * k, seed=15, rough=0.2, rot=rz, shade=(0.7, 0.7, 0.68))
    if text:
        text_mesh('granite', text, (x - 0.21 * k * -s, y - 0.21 * k * c, zs + 1.3 * k), 0.34 * k, depth=0.015, rot=(math.pi / 2, 0, rz), shade=(0.18, 0.18, 0.18))


def pine(x, y, z0, h, seed):
    """A Korean red pine: a leaning orange-grey trunk, branches that carry flat clumps of needles, an umbrella top."""
    r = random.Random(seed)
    lean = Vector((r.uniform(-1, 1), r.uniform(-1, 1), 0)).normalized() * r.uniform(0.04, 0.14) * h
    top = Vector((x, y, z0)) + Vector((0, 0, h * 0.84)) + lean
    pts = []
    for i in range(9):
        t = i / 8.0
        base = Vector((x, y, z0)).lerp(top, t)
        base += Vector((math.sin(t * 5 + seed) * 0.035 * h, math.cos(t * 4 + seed) * 0.035 * h, 0))
        pts.append(base)
    rad = [h * 0.05 * (1 - 0.7 * (i / 8.0)) + 0.012 for i in range(9)]
    bk = r.uniform(0.62, 0.82)
    tube('bark', pts, rad, seg=7, shade=(bk, bk * 0.92, bk * 0.85), cap=False)
    blob('bark', x, y, z0 + 0.15, h * 0.075, h * 0.075, h * 0.1, seed=seed, rough=0.3, sub=1, flat=0.5, shade=(bk, bk * 0.92, bk * 0.85))
    n = r.randint(7, 10)
    for i in range(n):
        t = 0.38 + 0.62 * (i / (n - 1)) + r.uniform(-0.03, 0.03)
        c0 = Vector((x, y, z0)).lerp(top, min(t, 1.0))
        ang = r.uniform(0, math.tau)
        spread = h * 0.24 * (1.12 - t * 0.7) * r.uniform(0.7, 1.15) * (0.15 if i == n - 1 else 1.0)
        c = c0 + Vector((math.cos(ang) * spread, math.sin(ang) * spread, r.uniform(-h * 0.01, h * 0.05)))
        tube('bark', [c0, c0.lerp(c, 0.55) + Vector((0, 0, h * 0.012)), c], [h * 0.016, h * 0.01, h * 0.006], seg=4, cap=False, shade=(bk, bk * 0.9, bk * 0.8))
        w = h * r.uniform(0.09, 0.15) * (1.15 - t * 0.35)
        tone = r.uniform(0.8, 1.25)
        blob('needle', c.x, c.y, c.z + h * 0.012, w, w * r.uniform(0.85, 1.1), w * 0.42, seed=seed * 3 + i, rough=0.55, sub=2, shade=(tone, tone, tone), freq=2.2)
        for j in range(2):
            a2 = r.uniform(0, math.tau)
            blob('needle', c.x + math.cos(a2) * w * 0.8, c.y + math.sin(a2) * w * 0.8, c.z + r.uniform(-0.1, 0.25) * w, w * 0.55, w * 0.55, w * 0.28, seed=seed * 5 + i * 2 + j, rough=0.5, sub=1, shade=(tone * 1.1,) * 3, freq=2.4)


def grove(n, radius, avoid, hfun, seed, hmin=7.0, hmax=13.0, ring=None):
    """Pines scattered over a disc, kept off the mounds (a list of (x, y, r)) and off the south path."""
    r = random.Random(seed)
    made = 0
    for _ in range(n * 40):
        if made >= n:
            break
        a = r.uniform(0, math.tau)
        d = math.sqrt(r.random()) * radius if ring is None else r.uniform(ring[0], ring[1])
        x, y = math.cos(a) * d, math.sin(a) * d
        if any(math.hypot(x - ax, y - ay) < ar + 2.5 for ax, ay, ar in avoid):
            continue
        if y < 0 and abs(x) < 3.0:
            continue
        z = float(hfun(np.array([x]), np.array([y]))[0])
        pine(x, y, z - 0.1, r.uniform(hmin, hmax), seed + made)
        made += 1


def scatter_rocks(n, radius, avoid, hfun, seed, size=(0.4, 1.4)):
    r = random.Random(seed)
    for _ in range(n):
        a = r.uniform(0, math.tau)
        d = math.sqrt(r.random()) * radius
        x, y = math.cos(a) * d, math.sin(a) * d
        if any(math.hypot(x - ax, y - ay) < ar for ax, ay, ar in avoid):
            continue
        s = r.uniform(*size)
        z = float(hfun(np.array([x]), np.array([y]))[0])
        blob('rubble', x, y, z + s * 0.1, s, s * r.uniform(0.7, 1.2), s * 0.6, seed=r.randint(0, 999), rough=0.35, flat=0.5, shade=(rng.uniform(0.85, 1.05),) * 3)


def boulder_ring(cx, cy, R, hfun, n=None, size=1.5, z_off=0.0, seed=0, two=False):
    """A ring of fieldstones round a mound's foot (자연석 호석)."""
    n = n or int(math.tau * R / (size * 0.95))
    r = random.Random(seed)
    for i in range(n):
        a = i / n * math.tau + r.uniform(-0.02, 0.02)
        x, y = cx + math.cos(a) * R, cy + math.sin(a) * R
        z = float(hfun(np.array([x]), np.array([y]))[0])
        s = size * r.uniform(0.75, 1.2)
        blob('rubble', x, y, z + s * 0.35 + z_off, s * 0.55, s * 0.95, s * 0.55, seed=r.randint(0, 999), rough=0.22, sub=2, rot=a + math.pi / 2, shade=(r.uniform(0.82, 1.05),) * 3)
        if two:
            x2, y2 = cx + math.cos(a + 0.05) * (R - s * 0.7), cy + math.sin(a + 0.05) * (R - s * 0.7)
            z2 = float(hfun(np.array([x2]), np.array([y2]))[0])
            blob('rubble', x2, y2, z2 + s * 0.95 + z_off, s * 0.5, s * 0.85, s * 0.5, seed=r.randint(0, 999), rough=0.2, sub=2, rot=a + math.pi / 2, shade=(r.uniform(0.85, 1.08),) * 3)


def tile_roof(cx, cy, z, w, d, rise, over=1.0, seed=0, ridge_len=None):
    """A hipped tile roof (우진각): four slopes, eaves that flare up at the corners, a ridge of thick tile. Centre (cx, cy), eave height z."""
    nx, ny = 22, 22
    xs = np.linspace(-(w / 2 + over), w / 2 + over, nx)
    ys = np.linspace(-(d / 2 + over), d / 2 + over, ny)
    X, Y = np.meshgrid(xs, ys)
    hw, hd = w / 2 + over, d / 2 + over
    ridge = (w - d) / 2 if w > d else 0.0
    # distance from the ridge segment, scaled so the eave is 1
    ux = np.clip(np.abs(X) - ridge * 0.55, 0, None) / max(hw - ridge * 0.55, 0.1)
    uy = np.abs(Y) / hd
    f = np.maximum(ux, uy)
    f2 = (ux ** 6 + uy ** 6) ** (1 / 6)
    prof = 1 - np.minimum(f2, 1.0)
    Z = z + rise * (prof ** 1.25) + 0.45 * (f2 ** 8) * 0.5  # the corners lift
    surface('tile', X + cx, Y + cy, Z, shade=np.ones(X.shape + (3,)) * 0.95, smooth=True)
    # underside, the fascia board and a thick ridge
    surface('wood', X + cx, Y + cy, Z - 0.22, shade=np.ones(X.shape + (3,)) * 0.45, smooth=True, flip=True)
    if ridge > 0.3:
        box('tile', cx, cy, z + rise + 0.12, ridge * 1.3, 0.55, 0.32, bevel=0.06, shade=(0.55, 0.55, 0.55))


def hall(cx, cy, z0, w, d, h, rz=0.0, seed=0, rise=None, bays=3, plinth=0.6, paint=(0.7, 0.26, 0.2)):
    """A small kept hall (the shrine beside a royal tomb): stone plinth and steps, red timber, wooden walls, tile roof. Faces -Y."""
    rise = rise or h * 0.55
    granite_box(cx, cy, z0 + plinth / 2, w + 1.4, d + 1.4, plinth, bevel=0.04)
    granite_box(cx, cy - d / 2 - 1.6, z0 + 0.2, w * 0.35, 0.9, 0.4, bevel=0.03)
    granite_box(cx, cy - d / 2 - 1.15, z0 + 0.4, w * 0.35, 0.5, 0.2, bevel=0.03)
    zc = z0 + plinth
    # columns: bays + 1 across the front, two deep
    for i in range(bays + 1):
        x = cx - w / 2 + i * w / bays
        for y in (cy - d / 2 + 0.15, cy + d / 2 - 0.15):
            cyl_col(x, y, zc, h, 0.2, paint)
    # back and side walls, front doors set back
    box('wood', cx, cy + d / 2 - 0.1, zc + h / 2, w, 0.16, h, bevel=0.02, shade=(0.55, 0.42, 0.3))
    for sx in (-1, 1):
        box('wood', cx + sx * (w / 2 - 0.1), cy, zc + h / 2, 0.16, d, h, bevel=0.02, shade=(0.55, 0.42, 0.3))
    for i in range(bays):
        x = cx - w / 2 + (i + 0.5) * w / bays
        box('wood', x, cy - d / 2 + 0.55, zc + h * 0.46, w / bays - 0.45, 0.07, h * 0.78, shade=(0.42, 0.3, 0.2), bevel=0.01)
    # lintel and bracket course
    box('wood', cx, cy - d / 2 + 0.15, zc + h + 0.12, w + 0.5, 0.3, 0.24, bevel=0.02, shade=paint)
    box('wood', cx, cy + d / 2 - 0.15, zc + h + 0.12, w + 0.5, 0.3, 0.24, bevel=0.02, shade=paint)
    tile_roof(cx, cy, zc + h + 0.25, w + 0.6, d + 0.6, rise, over=1.1, seed=seed)


def cyl_col(x, y, z0, h, r, paint):
    vs = lathe('wood', [(r * 1.15, 0.0), (r, 0.05), (r * 0.92, h * 0.5), (r * 0.8, h)], x, y, z0, seg=10, shade=paint)
    return vs


def gate(cx, cy, z0, w=3.6, h=3.6, rz=0.0):
    """A red spirit gate (홍살문): two posts, two cross-bars, a row of spikes, a taegeuk boss."""
    c, s = math.cos(rz), math.sin(rz)
    red = (0.62, 0.12, 0.08)
    for sx in (-1, 1):
        lathe('wood', [(0.18, 0), (0.15, 0.1), (0.13, h)], cx + sx * w / 2 * c, cy + sx * w / 2 * s, z0, seg=8, shade=red)
    box('wood', cx, cy, z0 + h - 0.35, w + 0.4, 0.14, 0.2, rz=rz, shade=red, bevel=0.01)
    box('wood', cx, cy, z0 + h - 1.05, w + 0.4, 0.14, 0.2, rz=rz, shade=red, bevel=0.01)
    for i in range(1, 8):
        x = -w / 2 + i * w / 8
        box('wood', cx + x * c, cy + x * s, z0 + h - 0.7, 0.07, 0.07, 1.0, rz=rz, shade=red)
        box('wood', cx + x * c, cy + x * s, z0 + h + 0.2, 0.05, 0.05, 0.55, rz=rz, shade=(0.15, 0.15, 0.15))


def wall(x0, y0, x1, y1, hfun, h=1.5, t=0.5):
    """A low field-stone wall (돌담) following the ground, capped with tile."""
    L = math.hypot(x1 - x0, y1 - y0)
    n = max(2, int(L / 0.8))
    xs = np.linspace(x0, x1, n)
    ys = np.linspace(y0, y1, n)
    zs = hfun(xs, ys)
    for i in range(n - 1):
        a = math.atan2(y1 - y0, x1 - x0)
        mx, my = (xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2
        z = (zs[i] + zs[i + 1]) / 2
        box('rubble', mx, my, z + h / 2 - 0.1, L / (n - 1) * 1.02, t, h, rz=a, bevel=0.04, shade=tuple([rng.uniform(0.85, 1.02)] * 3), jit=0.025)
        box('tile', mx, my, z + h + 0.07, L / (n - 1) * 1.02, t + 0.2, 0.16, rz=a, bevel=0.04, shade=(0.6, 0.6, 0.6))


# ------------------------------------------------------------------ sites by kind
# the kept royal tombs and what stands beside each (INVENTION: how a tomb is kept today, on record where noted)
SITES = {
    'oneung': dict(trees=38, shrine=True, gate=True, serpent=True, marker=True),
    'michuneung': dict(trees=16, table=True, gate=True, marker=True),
    'heohwangokneung': dict(trees=12, table=True, gate=True, marker=True, pagoda=True),
    'suroneung': dict(trees=16, table=True, gate=True, marker=True, shrine=True),
    'muyeolneung': dict(trees=20, biggak=True, marker=True),
    'kimyushinmyo': dict(trees=14, marker=True),
    'seondeokneung': dict(trees=34, marker=True),
    'jinpyeongneung': dict(trees=12, table=True, marker=True),
    'jindeokneung': dict(trees=12, table=True, marker=True),
    'jinheungneung': dict(trees=12, table=True, marker=True),
    'jinjineung': dict(trees=12, table=True, marker=True),
    'beopheungneung': dict(trees=12, table=True, marker=True),
    'kiminmunmyo': dict(trees=10, marker=True),
    'gyebaekmyo': dict(trees=10, marker=True, small_shrine=True),
}


def site_cfg(t):
    return SITES.get(t['id'], {})


def tomb_xy(x, z):
    return x, -z


def extent(mounds):
    return max(math.hypot(x, z) + d / 2 for x, z, d, h in mounds)


def build_round(t):
    s = t['shape']
    mounds = [(m[0], -m[1], m[2], m[3] * RAISE) for m in s['mounds']]
    cfg = site_cfg(t)
    ext = max(math.hypot(x, y) + d / 2 for x, y, d, h in mounds)
    R = ext + max(9.0, 0.4 * mounds[0][2])
    if s.get('wall'):
        R = max(R, s['wall'] * 0.62)
    ridge = bool(s.get('ridge'))

    def H(X, Y):
        z = np.zeros_like(X)
        for (x, y, d, h) in mounds:
            c = cap(X, Y, x, y, d / 2, h * (0.55 if ridge else 1.0))
            z = np.maximum(z, c) if not ridge else z + c
            if ridge:
                z += h * 0.5 * np.exp(-(np.hypot(X - x, Y - y) / (d * 0.95)) ** 2)
        return z
    hill = 0.0
    if t['side'] == 'goguryeo':
        hill = 9.0
    G = site_ground(R, H, seed=len(t['id']) * 3 + 1, hill=hill)
    avoid = [(x, y, d / 2 + 1.5) for x, y, d, h in mounds]
    x0, y0, d0, h0 = mounds[0]
    r0 = d0 / 2
    kerb = s.get('kerb')
    if kerb in ('natural', 'two-tier'):
        boulder_ring(x0, y0, r0 * 0.99, G, size=max(0.8, min(1.8, r0 / 6)), seed=5, two=(kerb == 'two-tier'))
    if kerb == 'zodiac':
        zg = float(G(np.array([x0 + r0 + 1.2]), np.array([y0]))[0])
        lathe('granite', [(r0 + 0.02, -0.3), (r0 + 0.02, 1.5)], x0, y0, zg, seg=96, shade=(0.9, 0.9, 0.9), smooth=True)
        lathe('granite', [(r0 + 2.4, -0.15), (r0 + 2.4, 0.12), (r0 + 0.2, 0.2)], x0, y0, zg, seg=96, shade=(0.8, 0.78, 0.74), smooth=False)
        for i in range(12):
            a = i / 12 * math.tau
            px, py = x0 + math.cos(a) * (r0 + 0.25), y0 + math.sin(a) * (r0 + 0.25)
            granite_box(px, py, zg + 0.8, 2.1, 0.32, 1.6, rz=a - math.pi / 2, bevel=0.03)
            nx, ny = math.cos(a), math.sin(a)
            granite_box(px + nx * 0.2, py + ny * 0.2, zg + 0.8, 1.0, 0.1, 1.2, rz=a - math.pi / 2, shade=(0.8, 0.8, 0.8), bevel=0.02)
            blob('granite', px + nx * 0.32, py + ny * 0.32, zg + 1.4, 0.26, 0.15, 0.3, seed=i, rough=0.2, sub=2, shade=(0.85, 0.85, 0.85), rot=a)
    if s.get('rail'):
        Rr = r0 + 4.0
        n = 28
        for i in range(n):
            a = i / n * math.tau
            gx, gy = x0 + math.cos(a) * Rr, y0 + math.sin(a) * Rr
            granite_box(gx, gy, float(G(np.array([gx]), np.array([gy]))[0]) + 1.0, 0.42, 0.42, 2.2, rz=a, bevel=0.03)
        for zz in (0.9, 1.9):
            tube('granite', [(x0 + math.cos(k / 64 * math.tau) * Rr, y0 + math.sin(k / 64 * math.tau) * Rr, float(G(np.array([x0 + math.cos(k / 64 * math.tau) * Rr]), np.array([y0 + math.sin(k / 64 * math.tau) * Rr]))[0]) + zz) for k in range(65)], 0.13, seg=6, shade=(0.88, 0.88, 0.88), cap=False)
    if s.get('stele'):
        sx, sy = s['stele'][0], -s['stele'][1]
        k = max(0.35, min(0.8, max(m[2] for m in mounds) / 45))
        z = float(G(np.array([sx]), np.array([sy]))[0])
        turtle_stele(sx, sy, z, k=k, rz=math.pi * 0.0, text='太宗武烈大王之碑' if t['id'] == 'muyeolneung' else None)
        avoid.append((sx, sy, 3.5 * k))
    if cfg.get('serpent'):
        serpent_tomb(mounds, G)
    if cfg.get('table'):
        offering_table(x0, y0 - r0 - 4.5, float(G(np.array([x0]), np.array([y0 - r0 - 4.5]))[0]))
        avoid.append((x0, y0 - r0 - 4.5, 6.5))
    wallW = s.get('wall')
    if wallW:
        Wh = wallW / 2
        for (xa, ya, xb, yb) in ((-Wh, -Wh, -5.0, -Wh), (5.0, -Wh, Wh, -Wh), (Wh, -Wh, Wh, Wh), (Wh, Wh, -Wh, Wh), (-Wh, Wh, -Wh, -Wh)):
            wall(xa, ya, xb, yb, G)
        gate(0, -Wh, float(G(np.array([0.0]), np.array([-Wh]))[0]), w=7.0, h=3.6)
        avoid.append((0, -Wh, 5))
    if cfg.get('gate') and not wallW:
        gy = -(R * 0.72)
        gate(0, gy, float(G(np.array([0.0]), np.array([gy]))[0]), w=4.2, h=3.8)
    if cfg.get('shrine'):
        sy = y0 + r0 + 9
        sh = hall(0 if not t['id'] == 'oneung' else r0 + 12, sy if t['id'] != 'oneung' else y0 + 2, float(G(np.array([0.0]), np.array([sy]))[0]), 9.0, 5.5, 3.4, bays=3)
        avoid.append((0 if t['id'] != 'oneung' else r0 + 12, sy if t['id'] != 'oneung' else y0 + 2, 8))
    if cfg.get('pagoda'):
        px, py = r0 + 5.5, y0 - r0 - 2
        pagoda(px, py, float(G(np.array([px]), np.array([py]))[0]))
        avoid.append((px, py, 2.5))
    if cfg.get('biggak'):
        sx, sy = s['stele'][0], -s['stele'][1]
        biggak(sx, sy, float(G(np.array([sx]), np.array([sy]))[0]))
    # path from the south rim to the tomb's front
    py = y0 - r0 - 4.5 if cfg.get('table') else y0 - r0
    approach(G, R, py - 1.0)
    if cfg.get('marker'):
        mz = -R * 0.8
        marker_stone(2.6, mz, float(G(np.array([2.6]), np.array([mz]))[0]), t.get('hanja') or '')
    ntree = cfg.get('trees', int(min(26, 4 + R / 6)))
    if ntree:
        grove(ntree, R * 0.85, avoid, G, seed=len(t['id']) * 11, ring=(max(ext * 0.55, 10), R * 0.9))
    scatter_rocks(int(R * 0.5), R * 0.88, avoid, G, seed=3)
    return R


def serpent_tomb(mounds, G):
    """The great serpent of the Five Tombs, wound between the mounds (LEGEND; larger than life)."""
    order = sorted(mounds, key=lambda m: m[0])
    pts = []
    for i, (x, y, d, h) in enumerate(order):
        sd = 1 if i % 2 else -1
        for (dx, dy) in ((-0.55, sd * 0.7), (0.0, -sd * 0.1), (0.55, -sd * 0.7)):
            px, py = x + dx * d * 0.5, y + dy * d * 0.5
            pts.append(Vector((px, py, float(G(np.array([px]), np.array([py]))[0]) + 0.45)))
    lx, ly = order[-1][0] + order[-1][2] * 0.7, order[-1][1]
    lz = float(G(np.array([lx]), np.array([ly]))[0])
    pts += [Vector((lx, ly, lz + 0.5)), Vector((lx + 2.0, ly, lz + 1.6)), Vector((lx + 3.0, ly, lz + 2.6))]
    # smooth the path with Catmull-Rom
    dense = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(8):
            t = k / 8
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    dense.append(pts[-1])
    rad = [0.75 + 0.45 * math.sin(i / max(1, len(dense) - 1) * math.pi) * (1 - 0.5 * (i / len(dense)) ** 3) for i in range(len(dense))]
    tube('needle', dense, rad, seg=10, shade=(1.5, 1.4, 0.9), cap=False)
    h = dense[-1]
    blob('needle', h.x + 0.9, h.y, h.z + 0.2, 1.4, 0.9, 0.7, seed=4, rough=0.1, sub=2, shade=(1.3, 1.2, 0.8))
    for sy in (-0.3, 0.3):
        blob('gold', h.x + 1.9, h.y + sy * 2, h.z + 0.6, 0.16, 0.16, 0.16, seed=1, rough=0.0, sub=1, shade=(1, 1, 1))


def pagoda(x, y, z0):
    """A small stone pagoda (the one said to have come on the queen's ship): stacked slabs and roof-stones."""
    granite_box(x, y, z0 + 0.15, 2.6, 2.6, 0.3, bevel=0.03)
    h = z0 + 0.3
    for i in range(5):
        w = 1.5 - i * 0.18
        granite_box(x, y, h + 0.22, w * 0.7, w * 0.7, 0.44, shade=(0.8, 0.62, 0.52), bevel=0.02)
        granite_box(x, y, h + 0.5, w * 1.35, w * 1.35, 0.1, shade=(0.78, 0.6, 0.5), bevel=0.02)
        h += 0.62
    blob('granite', x, y, h + 0.25, 0.26, 0.26, 0.3, seed=2, rough=0.05, sub=2, shade=(0.8, 0.62, 0.5))


def biggak(x, y, z0):
    """A small pavilion over the turtle and its stele (비각)."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl_col(x + sx * 3.6, y + sy * 3.9, z0, 3.3, 0.18, (0.66, 0.2, 0.14))
    tile_roof(x, y, z0 + 3.5, 8.0, 8.8, 1.6, over=0.9)


# ------------------------------------------------------------------ stepped pyramids (Goguryeo's royal tombs)
def build_stepped(t):
    s = t['shape']
    side, H, tiers = s['side'], s['h'] * 1.15, s['tiers']
    dressed = s['stone'] == 'dressed'
    topRatio = 0.46 if tiers > 3 else 0.7
    unit = H / (tiers + 0.5)
    R = side * 1.25 + 14
    if s.get('companion'):
        R = max(R, math.hypot(*s['companion']) + side * 0.5 + 8)
    G = site_ground(R, lambda X, Y: np.zeros_like(X), seed=len(t['id']), hill=11.0)
    rr = random.Random(len(t['id']))

    def pyramid(cx, cy, side, tiers, H, dressed, ruined):
        unit = H / (tiers + 0.5)
        y = 0.0
        for i in range(tiers):
            th = unit * 1.5 if i == 0 else unit
            sd = side * (1 - (i / max(1, tiers - 1)) * (1 - topRatio))
            if dressed:
                box('granite', cx, cy, y + th / 2, sd - 2.2, sd - 2.2, th, shade=(0.5, 0.5, 0.5))
                courses = max(2, round(th / 0.8))
                ch = th / courses
                for c in range(courses):
                    zc = y + (c + 0.5) * ch
                    off = (c % 2) * 0.6
                    for face in range(4):
                        a = face * math.pi / 2
                        n = max(3, round(sd / 2.1))
                        bl = sd / n
                        for b in range(n):
                            u = -sd / 2 + (b + 0.5) * bl + (off if b else 0) * 0.0
                            lx, ly = u, sd / 2 - 0.8
                            wx = cx + lx * math.cos(a) - ly * math.sin(a)
                            wy = cy + lx * math.sin(a) + ly * math.cos(a)
                            box('granite', wx, wy, zc, bl * 0.985, 1.6, ch * 0.97, rz=a, jit=0.012, shade=tuple([rr.uniform(0.86, 1.05)] * 3))
            else:
                box('rubble', cx, cy, y + th / 2, sd * 0.9, sd * 0.9, th, jit=0.2, shade=(0.8, 0.8, 0.78))
                n = int(4 * sd / 2.4)
                for q in range(n):
                    f = q / n
                    per = f * 4
                    face = int(per)
                    u = (per - face - 0.5) * sd * 0.96
                    a = face * math.pi / 2
                    ly = sd / 2 - rr.uniform(0.1, 0.9)
                    wx = cx + u * math.cos(a) - ly * math.sin(a)
                    wy = cy + u * math.sin(a) + ly * math.cos(a)
                    sz = rr.uniform(1.2, 2.5)
                    blob('rubble', wx, wy, y + rr.uniform(0.2, th - 0.3), sz * 0.8, sz * 0.7, sz * 0.5, seed=rr.randint(0, 999), rough=0.35, sub=1, shade=(rr.uniform(0.7, 1.05),) * 3)
            y += th
        if dressed:
            box('granite', cx, cy, y + unit * 0.07, side * topRatio * 0.9, side * topRatio * 0.9, unit * 0.14, bevel=0.03, shade=(0.95, 0.95, 0.95))
        else:
            blob('rubble', cx, cy, y, side * topRatio * 0.5, side * topRatio * 0.5, unit * 0.5, seed=4, rough=0.3, sub=2)
            for i in range(int(side / 2.0)):
                a = rr.uniform(0, math.tau)
                d = side * (0.55 + rr.uniform(0, 0.3))
                sz = rr.uniform(1.0, 2.4)
                blob('rubble', cx + math.cos(a) * d, cy + math.sin(a) * d, sz * 0.2, sz * 0.9, sz * 0.7, sz * 0.5, seed=i, rough=0.35, sub=1, flat=0.4, shade=(rr.uniform(0.7, 1.0),) * 3)
        return y

    top = pyramid(0, 0, side, tiers, H, dressed, not dressed)
    if s.get('buttress'):
        for f in range(4):
            a = f * math.pi / 2
            for tt in (-0.32, 0, 0.32):
                lx, ly = tt * side, side / 2 + side * 0.035 + 0.6
                wx = lx * math.cos(a) - ly * math.sin(a)
                wy = lx * math.sin(a) + ly * math.cos(a)
                w, hh = side * 0.12, side * 0.12
                box('granite', wx, wy, hh * 0.45, w, side * 0.04, hh, rz=a, rx=0.0, jit=0.08, bevel=0.1, shade=(0.74, 0.74, 0.72))
    if s.get('chamber'):
        i = min(4, tiers - 1)
        sd = side * (1 - (i / (tiers - 1)) * (1 - topRatio))
        yc = unit * 1.5 + unit * (i - 1) + unit * 0.5
        box('granite', 0, -sd / 2 + 0.1, yc, sd * 0.14, 0.8, unit * 0.6, shade=(0.07, 0.07, 0.07))
    if s.get('companion'):
        cx, cz = s['companion']
        pyramid(cx, -cz, side * 0.55, 3, H * 0.5, False, True)
    if s.get('stele'):
        sx, sz = s['stele']
        box('granite', sx, -sz, 6.5, 3.2, 2.6, 13, rz=0.3, bevel=0.1, shade=(0.62, 0.6, 0.57))
    approach(G, R, -side * 0.78, 2.4)
    grove(int(R / 4), R * 0.85, [(0, 0, side * 0.85)], G, seed=5, ring=(side * 0.9, R * 0.9), hmin=8, hmax=15)
    scatter_rocks(int(R * 0.6), R * 0.9, [(0, 0, side * 0.85)], G, seed=4, size=(0.5, 1.8))
    return R


# ------------------------------------------------------------------ square earth mounds over painted chambers
def build_square(t):
    s = t['shape']
    side, h = s['side'], s['h'] * RAISE
    top = s['top']
    R = side * 1.3 + 12

    def H(X, Y):
        m = np.maximum(np.abs(X), np.abs(Y)) / (side / 2)
        u = np.clip((1 - m) / (1 - top), 0, 1)
        z = h * (u * u * (3 - 2 * u)) ** 0.8
        return z * (0.6 + 0.4 * smoothstep(0, 0.3, 1 - m)) if False else z
    G = site_ground(R, H, seed=len(t['id']) + 5, hill=9.0 if t['side'] == 'goguryeo' else 3.0)
    if s.get('kerb'):
        for (cx, cy, w, d) in ((0, -side / 2, side * 1.06, 1.4), (0, side / 2, side * 1.06, 1.4), (-side / 2, 0, 1.4, side * 1.06), (side / 2, 0, 1.4, side * 1.06)):
            granite_box(cx, cy, 0.7, w, d, 1.4, bevel=0.04)
    if s.get('passage'):
        ln = side * 0.5
        yf = -side / 2 - ln / 2 + 3.0
        zt = float(G(np.array([0.0]), np.array([-side / 2 + 2.0]))[0])
        granite_box(0, yf, 0.12, 3.6, ln, 0.24, bevel=0.02, shade=(0.75, 0.74, 0.7))
        for sx in (-1.8, 1.8):
            granite_box(sx, yf, 1.2, 0.9, ln, 2.4, bevel=0.03)
        box('granite', 0, -side / 2 + 1.2, 1.2, 2.7, 0.3, 2.0, shade=(0.05, 0.05, 0.05))
        if s.get('mural'):
            granite_box(0, -side / 2 + 1.0, 2.55, 4.4, 1.0, 0.5, shade=(0.62, 0.22, 0.17), bevel=0.02)
            for (sx, col) in ((-1.2, (0.25, 0.5, 0.35)), (0.0, (0.85, 0.65, 0.2)), (1.2, (0.25, 0.5, 0.35))):
                box('wood', sx, -side / 2 + 0.7, 1.55, 0.45, 0.06, 0.6, shade=col)
    approach(G, R, -side / 2 - 3)
    marker_stone(side * 0.5 + 1.5, -side * 0.7, float(G(np.array([side * 0.5 + 1.5]), np.array([-side * 0.7]))[0]), t.get('hanja') or '')
    avoid = [(0, 0, side * 0.75)]
    grove(int(min(30, R / 3)), R * 0.9, avoid, G, seed=len(t['id']) + 9, ring=(side * 0.8, R * 0.92))
    scatter_rocks(int(R * 0.4), R * 0.9, avoid, G, seed=5)
    return R


# ------------------------------------------------------------------ keyhole and gourd
def build_keyhole(t):
    s = t['shape']
    L, d, front, h, tiers = s['length'], s['d'], s['front'], s['h'] * RAISE, s['tiers']
    Rr = d / 2
    yc = L / 2 - Rr
    yf = -L / 2
    yn = yc - Rr * math.cos(math.radians(40))
    neck = Rr * math.sin(math.radians(40))
    R = L * 0.8 + 10

    def H(X, Y):
        z = cap(X, Y, 0, yc, Rr, h)
        t01 = np.clip((Y - yf) / (yn - yf), 0, 1)
        w = (front / 2) * (1 - t01) + neck * t01
        u = np.clip(1 - np.abs(X) / np.maximum(w, 0.5), 0, 1)
        v = smoothstep(0, 0.12 * L, Y - yf) * (Y <= yn + 0.5)
        zf = h * 0.9 * smoothstep(0, 0.25, u) * v * (0.55 + 0.45 * t01)
        z = np.maximum(z, zf)
        if tiers > 1:
            q = np.floor(z / (h / tiers)) * (h / tiers)
            z = z * 0.55 + q * 0.45
        return z
    G = site_ground(R, H, seed=len(t['id']), hill=0.0)
    approach(G, R, yf - 2.0)
    grove(int(R / 4), R * 0.9, [(0, yc, Rr + 3), (0, 0, front)], G, seed=7, ring=(L * 0.5, R * 0.92))
    scatter_rocks(int(R * 0.4), R * 0.9, [(0, yc, Rr), (0, 0, front)], G, seed=6)
    return R


def build_gourd(t):
    s = t['shape']
    off = (s['length'] - s['width']) / 2
    others = [(m[0], -m[1], m[2], m[3] * RAISE) for m in s.get('others', [])]
    W, h = s['width'], s['h'] * 1.0
    mounds = [(0, -off, W, h * 0.97 * 1.0), (0, off, W, h)] + others
    ext = max(math.hypot(x, y) + d / 2 for x, y, d, hh in mounds)
    R = ext + 14

    def H(X, Y):
        z = np.zeros_like(X)
        for (x, y, d, hh) in mounds:
            z = np.maximum(z, cap(X, Y, x, y, d / 2, hh))
        return z
    G = site_ground(R, H, seed=len(t['id']))
    approach(G, R, -off - W / 2 - 4, 2.6)
    grove(22, R * 0.9, [(x, y, d / 2 + 2) for x, y, d, hh in mounds], G, seed=8, ring=(ext * 0.7, R * 0.93), hmin=8, hmax=14)
    scatter_rocks(int(R * 0.3), R * 0.9, [(x, y, d / 2) for x, y, d, hh in mounds], G, seed=9)
    return R


# ------------------------------------------------------------------ dolmens and the sea rock
def slab(cx, cy, cz, sx, sy, sz, rz, seed, key='rubble', shade=(0.9, 0.9, 0.9)):
    """A great rough slab (a dolmen's cap or wall stone): a displaced box."""
    return blob(key, cx, cy, cz, sx / 2, sy / 2, sz / 2, seed=seed, rough=0.18, sub=3, shade=shade, rot=rz, freq=0.9)


def build_dolmen(t):
    s = t['shape']
    spread = s['spread']
    R = spread * 0.85 + 14
    G = site_ground(R, lambda X, Y: np.zeros_like(X), seed=len(t['id']), hill=4.0)
    r = random.Random(s['n'] * 31 + 7)
    places = []
    for i in range(s['n']):
        big = 1.0 if i == 0 else 0.55 + r.random() * 0.35
        x = 0 if i == 0 else (r.random() - 0.5) * spread
        y = 0 if i == 0 else ((r.random() - 0.5) * spread * 0.22 + math.sin(x / 30) * 8 if s['style'] == 'board' else (r.random() - 0.5) * spread)
        ry = r.random() * math.pi
        cw, cd = 6.5 * big, 5.2 * big
        z0 = float(G(np.array([x]), np.array([y]))[0])
        places.append((x, y, cw))
        c, sn = math.cos(ry), math.sin(ry)
        if s['style'] == 'table':
            for sx in (-1, 1):
                px, py = x + sx * cw * 0.28 * c, y + sx * cw * 0.28 * sn
                slab(px, py, z0 + 1.1 * big, 0.7 * big, cd * 0.8, 2.3 * big, ry, i * 7 + sx)
            slab(x, y, z0 + 2.5 * big, cw, cd, 1.0 * big, ry, i + 3, shade=(0.82, 0.8, 0.78))
        else:
            for j in range(4):
                a = j / 4 * math.tau + 0.6
                px, py = x + math.cos(a) * cw * 0.3 * c - math.sin(a) * cd * 0.3 * sn, y + math.cos(a) * cw * 0.3 * sn + math.sin(a) * cd * 0.3 * c
                blob('rubble', px, py, z0 + 0.3 * big, 0.75 * big, 0.75 * big, 0.55 * big, seed=i * 4 + j, rough=0.22, sub=2, flat=0.4)
            slab(x, y, z0 + 1.4 * big, cw * 0.95, cd * 0.95, 1.5 * big, ry, i + 77, shade=(0.82, 0.8, 0.78))
    approach(G, R, -R * 0.6, 1.8)
    grove(int(R / 5), R * 0.9, [(x, y, c * 0.9) for x, y, c in places], G, seed=3, ring=(R * 0.35, R * 0.92), hmin=6, hmax=11)
    scatter_rocks(int(R * 0.7), R * 0.9, [(x, y, c * 0.9) for x, y, c in places], G, seed=4, size=(0.4, 1.6))
    return R


def build_searock(t):
    s = t['shape']
    d = s['d']
    R = d * 0.9 + 6
    n = 140
    xs = np.linspace(-R, R, n)
    X, Y = np.meshgrid(xs, xs)
    r = np.hypot(X, Y)
    th = np.arctan2(Y, X)
    Rw = R * (0.95 + 0.02 * np.sin(4 * th))
    k = np.minimum(1.0, Rw / np.maximum(r, 1e-6))
    X, Y = X * k, Y * k
    r = np.hypot(X, Y)
    waves = 0.18 * np.sin(X * 0.9 + Y * 0.4) * np.sin(Y * 0.8 - X * 0.3) + 0.08 * np.sin(X * 2.1 + Y * 1.7)
    Z = waves - smoothstep(Rw - 4, Rw, r) * 0.6
    ang = np.arctan2(Y, X)
    # foam round the rock ring
    ringR = d * 0.37
    foam = np.exp(-((r - ringR) / (d * 0.07)) ** 2)
    shade = np.ones(X.shape + (3,)) * (1 - 0.25 * smoothstep(Rw - 6, Rw, r))[..., None]
    shade = shade * (1 - foam[..., None] * 0.0) + foam[..., None] * np.array([0.7, 0.8, 0.8])
    surface('water', X, Y, Z, shade=np.clip(shade, 0, 1.2))
    R2 = d / 2
    for i in range(22):
        a = i / 22 * math.tau
        near = min(abs(((a - q * math.pi / 2 + math.pi * 3) % math.tau) - math.pi) for q in range(4))
        if near > math.pi - 0.2:
            continue
        rr_ = R2 * (0.74 + ((i * 37) % 10) / 50)
        hh = 2.0 + ((i * 53) % 5) * 0.55
        blob('rubble', math.cos(a) * rr_, math.sin(a) * rr_, hh * 0.25, 3.4, 3.0, hh, seed=i, rough=0.4, sub=2, flat=0.3, shade=(rng.uniform(0.6, 0.85),) * 3)
    # the pool and the great slab beneath
    blob('granite', 0, 0, -0.1, R2 * 0.26, R2 * 0.17, 0.45, seed=5, rough=0.08, sub=3, flat=0.3, shade=(0.72, 0.72, 0.7))
    return R


# ------------------------------------------------------------------ materials (preview only; the web gives surfaces their own)
def tex_image(name, nonc=False):
    path_ = os.path.join(TEX, name + '.webp')
    if not os.path.exists(path_):
        return None
    im = bpy.data.images.load(path_, check_existing=True)
    if nonc:
        im.colorspace_settings.name = 'Non-Color'
    return im


def make_materials():
    out = {}
    plain = {'gold': ((0.9, 0.62, 0.12, 1), 1.0, 0.3), 'iron': ((0.2, 0.2, 0.22, 1), 0.9, 0.5), 'bronze': ((0.55, 0.32, 0.12, 1), 1.0, 0.4)}
    rough = {'grass': 0.95, 'soil': 0.95, 'granite': 0.85, 'rubble': 0.95, 'brick': 0.9, 'bark': 0.95, 'needle': 0.9, 'wood': 0.85, 'tile': 0.6, 'water': 0.15}
    for key in list(TILE.keys()):
        m = bpy.data.materials.new(key)
        m.use_nodes = True
        nt = m.node_tree
        bsdf = nt.nodes['Principled BSDF']
        if key in plain:
            c, met, ro = plain[key]
            col = nt.nodes.new('ShaderNodeVertexColor')
            col.layer_name = 'Color'
            bsdf.inputs['Metallic'].default_value = met
            bsdf.inputs['Roughness'].default_value = ro
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            mix.inputs[6].default_value = c
            nt.links.new(col.outputs['Color'], mix.inputs[7])
            nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        else:
            a = tex_image(key)
            n = tex_image(key + '_n', True)
            col = nt.nodes.new('ShaderNodeVertexColor')
            col.layer_name = 'Color'
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            if a:
                ti = nt.nodes.new('ShaderNodeTexImage')
                ti.image = a
                nt.links.new(ti.outputs['Color'], mix.inputs[6])
            nt.links.new(col.outputs['Color'], mix.inputs[7])
            nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
            if n:
                tn = nt.nodes.new('ShaderNodeTexImage')
                tn.image = n
                nm = nt.nodes.new('ShaderNodeNormalMap')
                nm.inputs['Strength'].default_value = 0.8
                nt.links.new(tn.outputs['Color'], nm.inputs['Color'])
                nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
            bsdf.inputs['Roughness'].default_value = rough.get(key, 0.8)
            if key == 'water':
                bsdf.inputs['Specular IOR Level'].default_value = 0.8
        out[key] = m
    return out


# ------------------------------------------------------------------ finishing: UVs, occlusion, objects
def finish(R):
    mats = make_materials()
    objs = []
    # merge-by-distance and UV by box projection in metres / tile
    for key, p in PARTS.items():
        bm = p.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
        tile = TILE.get(key, 1.0)
        uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for l in f.loops:
                c = l.vert.co
                if key in ('grass', 'water') or az >= ax and az >= ay:
                    u, v = c.x, c.y
                elif ax >= ay:
                    u, v = c.y, c.z
                else:
                    u, v = c.x, c.z
                l[uv].uv = (u / tile, v / tile)
        me = bpy.data.meshes.new(key)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(key, me)
        SC.collection.objects.link(ob)
        me.materials.append(mats[key])
        objs.append(ob)
    # ambient occlusion into vertex colour, by casting rays against everything
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    verts, tris, owner = [], [], []
    for ob in objs:
        base = len(verts)
        me = ob.data
        me.calc_loop_triangles()
        verts += [tuple(v.co) for v in me.vertices]
        tris += [tuple(base + i for i in lt.vertices) for lt in me.loop_triangles]
    bvh = BVHTree.FromPolygons(verts, tris)
    samples = [Vector(v).normalized() for v in ((0.0, 0.0, 1), (0.6, 0.0, 0.8), (-0.3, 0.52, 0.8), (-0.3, -0.52, 0.8), (0.85, 0.0, 0.52), (-0.42, 0.74, 0.52), (-0.42, -0.74, 0.52), (0.3, 0.9, 0.3), (-0.9, 0.3, 0.3), (0.2, -0.95, 0.25))]
    reach = max(3.0, min(14.0, R * 0.12))
    for ob in objs:
        me = ob.data
        me.calculate_normals() if hasattr(me, 'calculate_normals') else None
        ca = me.color_attributes['Color'] if 'Color' in me.color_attributes else None
        if ca is None:
            continue
        cols = np.empty(len(me.vertices) * 4, dtype=np.float32)
        ca.data.foreach_get('color', cols)
        cols = cols.reshape(-1, 4)
        for vi, v in enumerate(me.vertices):
            n = v.normal
            tg = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
            bt = n.cross(tg)
            hit = 0.0
            o = v.co + n * 0.03
            for s_ in samples:
                d = tg * s_.x + bt * s_.y + n * s_.z
                loc = bvh.ray_cast(o, d, reach)[0]
                if loc is not None:
                    hit += 1.0
            ao = 1.0 - 0.55 * hit / len(samples)
            cols[vi, :3] *= ao
            cols[vi, 3] = 1.0
        ca.data.foreach_set('color', cols.ravel())
    for ob in objs:
        for p in ob.data.polygons:
            pass
    return objs


def export(objs, path_):
    os.makedirs(os.path.dirname(os.path.abspath(path_)), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objs:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(path_), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
                              export_normals=True, export_texcoords=True, export_image_format='NONE',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12, export_draco_color_quantization=8)
    print('[tomb] wrote', path_, os.path.getsize(os.path.abspath(path_)) // 1024, 'KB')


VIEWS = {'muryeongneung': [((16, -6, 5.5), (0, -0.6, 1.2)), ((30, -22, 16), (-4, 0, 2.0)), ((7, -9.5, 2.4), (0, -3.5, 0.0))]}
CURRENT = ''


def preview(path_, R, views=None):
    scene = SC
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for dvc in prefs.devices:
            dvc.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('[tomb] CPU preview', e)
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.72, 0.86, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    scene.world = world
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 4.0
    sun.angle = math.radians(3)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(52), 0, math.radians(-38))
    scene.collection.objects.link(so)
    cam = bpy.data.cameras.new('cam')
    cam.lens = 38
    co = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    views = views or VIEWS.get(CURRENT, None) or [((0.9 * R, -2.0 * R, 0.85 * R), (0, 0, R * 0.04)), ((0.35 * R, -1.1 * R, 0.25 * R), (0, 0, R * 0.08))]
    for k, (loc, tgt) in enumerate(views):
        co.location = loc
        co.rotation_euler = (Vector(tgt) - co.location).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(path_)
        scene.render.filepath = f'{root}-{k}{ext}'
        bpy.ops.render.render(write_still=True)
        print('[tomb] preview', scene.render.filepath)


# ------------------------------------------------------------------ King Muryeong's tomb, cut open (Songsan-ri No. 7)
def build_muryeong(t):
    """The whole tomb, not its door: the mound cut along its length so the brick vault shows inside, as measured in 1971.

    RECORD (Cultural Heritage Administration, the 1971–73 excavation report): a brick chamber 4.2 m long, 2.72 m wide and 3.14 m
    high under a barrel vault, entered from the south by a passage 2.9 m long, about 1.04 m wide and 1.45 m high; five lamp niches
    (two in each side wall, one in the north wall); a drain under the floor; the mound some 20 m across and 7.7 m high; a stone
    guardian beast and two epitaph stones in the passage; two coffins of Japanese umbrella pine lying side by side.
    READING: the coffins' places (the king west, the queen east), the thickness of the brick shell, the layers of the earth.
    INVENTION: the cut plane, the grass, the pines, the gold on the floor (the real goods lay about the coffins).
    The queen's coffin and the east half of the mound are cut away, so the king's coffin and the passage can be seen whole.
    """
    xc = 0.1
    fl = -0.5          # the chamber floor
    mounds = [(0.0, 0.0, 20.0, 7.7)]   # the neighbouring Songsan-ri mounds are left out so the section can fill the frame
    R = 17.0

    def H(X, Y):
        z = np.zeros_like(X)
        for (x, y, d, h) in mounds:
            z = np.maximum(z, cap(X, Y, x, y, d / 2, h))
        return z
    G = site_ground(R, H, seed=17, xcut=xc, solid=-3.4, rim=0.3)
    # ---- the section: earth in layers on the plane x = xc, with the vault's outline left open
    W_IN, L_IN, H_IN, T = 1.36, 2.1, 3.14, 0.3
    zc_ = fl + H_IN - W_IN                      # the arch's centre height
    def z_in(x, rad=W_IN):
        return zc_ + np.sqrt(np.maximum(rad * rad - x * x, 0))
    z_in_c = float(z_in(xc))
    z_out_c = float(zc_ + math.sqrt((W_IN + T) ** 2 - xc * xc))
    P_IN, P_HALF, P_H = -5.0, 0.52, 1.45
    pc_ = fl + P_H - P_HALF
    zp_in = pc_ + math.sqrt(P_HALF ** 2 - xc * xc)
    zp_out = pc_ + math.sqrt((P_HALF + T) ** 2 - xc * xc)
    ys = sorted(set([float(v) for v in np.linspace(-R * 0.97, R * 0.97, 120)] + [-L_IN - T, -L_IN, L_IN, L_IN + T, P_IN, P_IN - 0.0]))
    levels = sorted(set([-3.4, fl - T, fl, 0.5, 1.5, zp_out, zp_in, z_in_c, z_out_c] + [float(v) for v in np.linspace(2.0, 9.0, 12)]))
    def cavity(y, z):
        if -L_IN - T <= y <= L_IN + T and fl - T <= z <= z_out_c:
            return True
        if P_IN <= y <= -L_IN - T and fl - T <= z <= zp_out:
            return True
        return False
    ptop = [float(G(np.array([xc]), np.array([y]))[0]) for y in ys]
    p = P('soil')
    grid = {}
    def vert(j, i):
        key = (j, i)
        if key not in grid:
            y = ys[j]
            z = min(levels[i], ptop[j])
            v = p.bm.verts.new((xc, y, z))
            d = ptop[j] - z
            c = (0.42, 0.32, 0.22) if d < 0.5 else ((0.78, 0.6, 0.4) if d < 3.2 else (0.86, 0.72, 0.5))
            v[p.col] = (c[0], c[1], c[2], 1.0)
            grid[key] = v
        return grid[key]
    for j in range(len(ys) - 1):
        for i in range(len(levels) - 1):
            ym, zm = (ys[j] + ys[j + 1]) / 2, (levels[i] + levels[i + 1]) / 2
            if levels[i] >= max(ptop[j], ptop[j + 1]) - 0.01 or cavity(ym, zm):
                continue
            q = (vert(j, i), vert(j + 1, i), vert(j + 1, i + 1), vert(j, i + 1))
            if len({tuple(v.co) for v in q}) < 3:
                continue
            try:
                p.bm.faces.new(q).smooth = False
            except ValueError:
                pass
    # ---- the vault: inner surfaces in brick, built as strips from profile points
    def profile(rad, half, zc, z_floor, x_end, n=22):
        """(x, z) from the floor corner on the west wall, up and over the arch to x_end."""
        pts = [(-half, z_floor), (-half, zc)]
        a0 = math.pi
        a1 = math.acos(max(-1, min(1, x_end / rad)))
        for k in range(1, n + 1):
            a = a0 + (a1 - a0) * k / n
            pts.append((rad * math.cos(a), zc + rad * math.sin(a)))
        return pts
    def sweep(pts, y0, y1, flip=False):
        X = np.array([[x for x, z in pts]] * 2)
        Z = np.array([[z for x, z in pts]] * 2)
        Y = np.array([[y0] * len(pts), [y1] * len(pts)])
        sh = np.ones(X.shape + (3,)) * 0.95
        surface('brick', X, Y, Z, shade=sh, smooth=True, flip=flip)
    sweep(profile(W_IN, W_IN, zc_, fl, xc), -L_IN, L_IN)
    pp = profile(P_HALF, P_HALF, pc_, fl, xc, n=14)
    sweep(pp, P_IN, -L_IN)
    # chamber floor and passage floor, bricks laid in the long direction
    def floor(x0, x1, y0, y1):
        X, Y = np.meshgrid(np.linspace(x0, x1, 4), np.linspace(y0, y1, 4))
        surface('brick', X, Y, np.full(X.shape, fl), shade=np.ones(X.shape + (3,)) * 0.9, smooth=False, flip=True)
    floor(-W_IN, xc, -L_IN, L_IN)
    floor(-P_HALF, xc, P_IN, -L_IN)
    # the north wall and the south wall (with the doorway), as vertical strips under the arch
    def end_wall(y, door, inward):
        xs_ = np.linspace(-W_IN, xc, 26)
        for a, b in zip(xs_[:-1], xs_[1:]):
            mid = (a + b) / 2
            zt0, zt1 = float(z_in(a)), float(z_in(b))
            zb0 = zb1 = fl
            if door and abs(mid) < P_HALF:
                zb0 = float(pc_ + math.sqrt(max(P_HALF ** 2 - a * a, 0)))
                zb1 = float(pc_ + math.sqrt(max(P_HALF ** 2 - b * b, 0)))
                if abs(a) > P_HALF or abs(b) > P_HALF:
                    zb0 = zb1 = fl
            v = [P('brick').bm.verts.new(c) for c in ((a, y, zb0), (b, y, zb1), (b, y, zt1), (a, y, zt0))]
            for vv in v:
                vv[P('brick').col] = (0.9, 0.9, 0.9, 1)
            try:
                P('brick').bm.faces.new(v if inward else v[::-1])
            except ValueError:
                pass
    end_wall(L_IN, False, False)
    end_wall(-L_IN, True, True)
    # the thick brick in section: shell rings at the cut plane
    def slab_x(y0, y1, z0, z1):
        v = [P('brick').bm.verts.new(c) for c in ((xc, y0, z0), (xc, y1, z0), (xc, y1, z1), (xc, y0, z1))]
        for vv in v:
            vv[P('brick').col] = (0.8, 0.8, 0.8, 1)
        P('brick').bm.faces.new(v[::-1])
    slab_x(-L_IN - T, L_IN + T, fl - T, fl)                 # chamber floor
    slab_x(-L_IN - T, L_IN + T, z_in_c, z_out_c)             # chamber roof
    slab_x(-L_IN - T, -L_IN, fl, z_in_c)                     # south wall
    slab_x(L_IN, L_IN + T, fl, z_in_c)                       # north wall
    slab_x(P_IN, -L_IN - T, fl - T, fl)                      # passage floor
    slab_x(P_IN, -L_IN - T, zp_in, zp_out)                   # passage roof
    # ---- the lamp niches: pointed recesses in the west wall (two) and the north wall (one), a lamp in each
    for (yy, zz) in ((-0.95, fl + 1.45), (0.95, fl + 1.45)):
        box('brick', -W_IN + 0.01, yy, zz, 0.03, 0.34, 0.5, shade=(0.12, 0.1, 0.09), bevel=0.0)
        box('granite', -W_IN + 0.12, yy, zz - 0.14, 0.2, 0.2, 0.08, shade=(1.0, 0.98, 0.9), bevel=0.01)
        blob('gold', -W_IN + 0.12, yy, zz - 0.06, 0.035, 0.035, 0.07, seed=2, rough=0, sub=1, shade=(1.0, 0.8, 0.3))
    box('brick', -0.7, L_IN - 0.01, fl + 1.45, 0.34, 0.03, 0.5, shade=(0.12, 0.1, 0.09))
    # ---- the king's coffin (pine, on a low platform of brick), the queen's would lie to the east beyond the cut
    box('brick', -0.78, -0.2, fl + 0.07, 1.0, 2.7, 0.14, shade=(0.8, 0.8, 0.8), bevel=0.01)
    box('wood', -0.78, -0.2, fl + 0.14 + 0.28, 0.72, 2.3, 0.56, bevel=0.05, shade=(0.55, 0.42, 0.32))
    box('wood', -0.78, -0.2, fl + 0.14 + 0.62, 0.78, 2.36, 0.12, bevel=0.04, shade=(0.45, 0.34, 0.26))
    # gold flame ornaments at the king's head, a bronze mirror and a ring-pommel sword along his side
    for sx in (-0.95, -0.6):
        blob('gold', sx, 0.7, fl + 0.14 + 0.78, 0.05, 0.02, 0.18, seed=2, rough=0.1, sub=1, shade=(1, 1, 1))
    blob('bronze', -0.45, -0.9, fl + 0.14 + 0.2, 0.12, 0.12, 0.012, seed=1, rough=0.0, sub=2, shade=(1, 1, 1))
    box('iron', -0.28, -0.4, fl + 0.14 + 0.02, 0.05, 1.1, 0.03, shade=(1, 1, 1))
    blob('gold', -0.28, -1.0, fl + 0.14 + 0.025, 0.045, 0.045, 0.02, seed=3, rough=0, sub=1, shade=(1, 1, 1))
    # ---- the passage: the guardian beast with its iron horn, and the two epitaph stones before it
    bx, by = -0.2, -3.35
    blob('granite', bx, by, fl + 0.22, 0.17, 0.23, 0.13, seed=6, rough=0.12, sub=2, shade=(0.62, 0.62, 0.6))
    blob('granite', bx, by - 0.27, fl + 0.3, 0.075, 0.1, 0.085, seed=7, rough=0.1, sub=2, shade=(0.62, 0.62, 0.6))
    for (lx, ly) in ((-0.08, 0.14), (0.08, 0.14), (-0.08, -0.12), (0.08, -0.12)):
        box('granite', bx + lx, by + ly, fl + 0.07, 0.05, 0.05, 0.14, shade=(0.6, 0.6, 0.58))
    box('iron', bx, by - 0.3, fl + 0.46, 0.02, 0.02, 0.2, shade=(1, 1, 1))
    for k_, txt in ((0, '寧東大將軍\n百濟斯麻王'), (1, '')):
        yy = -2.6 - k_ * 0.3
        box('granite', -0.05, yy, fl + 0.03, 0.42, 0.3, 0.06, bevel=0.005, shade=(0.28, 0.27, 0.26))
        if txt:
            text_mesh('granite', txt, (-0.05, yy, fl + 0.062), 0.075, depth=0.004, rot=(0, 0, 0), shade=(0.82, 0.8, 0.74))
    # ---- the drain: a brick-lined channel under the passage, out through the south foot of the mound
    box('brick', 0.0, -6.5, -0.9, 0.5, 3.0, 0.3, shade=(0.7, 0.7, 0.7))
    # ---- the grounds: a marker stone and pines
    gy = -R * 0.6
    marker_stone(3.2, gy, float(G(np.array([3.2]), np.array([gy]))[0]), '武寧王陵')
    avoid = [(m[0], m[1], m[2] / 2 + 2) for m in mounds]
    approach(G, R, -11.5, 2.4)
    grove(7, R * 0.92, avoid, G, seed=21, ring=(11.5, R * 0.95))
    scatter_rocks(8, R * 0.9, avoid, G, seed=22)
    return R


SPECIAL = {'muryeongneung': build_muryeong}
BUILDERS = {'round': build_round, 'stepped': build_stepped, 'square': build_square, 'keyhole': build_keyhole, 'gourd': build_gourd,
            'dolmen': build_dolmen, 'searock': build_searock}

if __name__ == '__main__' or True:
    spec = json.load(open(SPEC))
    only = set(ONLY.split(',')) if ONLY else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for t in spec:
        if only and t['id'] not in only:
            continue
        reset()
        CURRENT = t['id']
        rng.seed(len(t['id']) * 13)
        fn = SPECIAL.get(t['id']) if 'SPECIAL' in globals() else None
        R = (fn or BUILDERS[t['shape']['kind']])(t)
        objs = finish(R)
        tris = sum(len(o.data.polygons) for o in objs)
        print(f"[tomb] {t['id']}: {len(objs)} surfaces, {tris} faces, R={R:.0f}")
        if not QUICK:
            export(objs, os.path.join(OUT, t['id'] + '.glb'))
        if PREVIEW:
            os.makedirs(PREVIEW, exist_ok=True)
            preview(os.path.join(PREVIEW, t['id'] + '.png'), R)
