"""
The tree library for every stage site: the seven kinds the stage's Forest plants (src/lib/stage/build/kit.ts,
TreeKind: pine, broad, willow, zelkova, citrus, cherry, maple), each as three meshes in the Forest's own unit
frame, so the instancer can swap its geometry and keep every tree where and as tall as the code put it.

    ~/blender/blender -b --python scripts/blender/scene-trees.py -- static/models/scenes/trees.glb \
        [--preview <png>] [--quick] [--tmp /tmp/scenes/trees]

Per kind (node names):
  crown-<kind>      the near crown: sprays of leaves on cards (alpha-tested) and the twigs that carry them
  crown-<kind>-far  the same crown in a few dozen big cards, for trees past the Forest's FAR_TREE
  trunk-<kind>      the trunk and its main limbs, in the SAME frame as the crown (not the code's unit cylinder)

The unit frame: foot at y = 0, top at y ≈ 1; the Forest scales a crown by (w, h, w) with w = h × 0.85 (pine),
1.15 (zelkova) or 0.9 (the rest). Each tree is grown here in metres at a typical height and divided by (w, h, w),
so the instance's scale gives its true proportions back.

One picture (2048 × 1024, colour + alpha) serves all: seven 512-pixel tiles of leaf sprays, modelled leaf by leaf
and rendered in Blender, and a tile of bark strips. The sprays are near white: the Forest tints each tree with
its instance colour (TREE_COLORS), which the picture multiplies. Two materials on it: 'tree-leaves' (alpha test
0.5, two-sided) and 'tree-bark'.

RECORD: the kinds are the trees of the Three Kingdoms' landscape the stage already plants: Korean red pine
(소나무, flat cloud pads on a leaning red trunk), zelkova (느티나무, the village tree: a short trunk and a wide
vase of limbs), sawtooth oak for the broadleaf woods (상수리나무), willow on the waterside (버드나무), wild cherry
in blossom (벚나무), maple in autumn red (단풍나무), and Tamla's citrus (귤).
INVENTION: every individual tree's form.
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenekit as sk  # noqa: E402

OUT, opt, ARGV = sk.args()
PREVIEW = opt('--preview')
QUICK = '--quick' in ARGV
TMP = opt('--tmp', '/tmp/scenes/trees')
os.makedirs(TMP, exist_ok=True)

KINDS = ['pine', 'broad', 'willow', 'zelkova', 'citrus', 'cherry', 'maple']
WIDTH = {'pine': 0.85, 'zelkova': 1.15}          # w = h × this (kit.ts); 0.9 for the rest
TILE = 512
AW, AH = 2048, 1024


def tile_uv(i):
    """(u0, v0, u1, v1) of atlas tile i (0-7), v up, inset a few pixels."""
    c, r = i % 4, i // 4
    e = 3
    return ((c * TILE + e) / AW, 1 - ((r + 1) * TILE - e) / AH, ((c + 1) * TILE - e) / AW, 1 - (r * TILE + e) / AH)


# ------------------------------------------------------------------ leaf sprays, modelled and rendered

def leaf_outline(kind):
    """A leaf's outline, stalk at the origin, tip at +y = 1."""
    if kind == 'maple':
        pts = []
        lobes = [(-140, 0.42), (-95, 0.62), (-48, 0.82), (0, 1.0), (48, 0.82), (95, 0.62), (140, 0.42)]
        for k, (a, r) in enumerate(lobes):
            a0 = math.radians(a)
            if k:
                am = math.radians((a + lobes[k - 1][0]) / 2)
                pts.append((math.sin(am) * 0.22, 0.42 + math.cos(am) * 0.22))
            pts.append((math.sin(a0) * r * 0.62, 0.42 + math.cos(a0) * r * 0.58))
        return [(0, 0)] + pts
    w = {'broad': 0.2, 'zelkova': 0.24, 'willow': 0.07, 'citrus': 0.27}.get(kind, 0.2)
    n = 9
    left, right = [], []
    for i in range(1, n):
        t = i / n
        ww = w * math.sin(math.pi * t ** 0.8) * (1 + (0.07 if (i % 2 and kind in ('broad', 'zelkova')) else 0))
        left.append((-ww, t))
        right.append((ww, t))
    return [(0, 0)] + right + [(0, 1)] + list(reversed(left))


def spray(kind, rng):
    """One spray of leaves for a card: twigs fanning from below the middle, leaves along them. Fills [-0.5, 0.5]²
    of the XY plane (camera looks down −Z). Returns (leaf mesh object, twig mesh object)."""
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new('Col')
    tw = bmesh.new()

    def twig(a, b, r):
        d = (b - a)
        if d.length < 1e-5:
            return
        side = d.cross(Vector((0, 0, 1))).normalized() * r
        up = Vector((0, 0, r))
        ring = [side, up, -side, -up]
        vs = [tw.verts.new(a + o) for o in ring] + [tw.verts.new(b + o * 0.6) for o in ring]
        for k in range(4):
            tw.faces.new([vs[k], vs[(k + 1) % 4], vs[4 + (k + 1) % 4], vs[4 + k]])

    def leaf(base, direction, size, roll, tilt, shade):
        y = direction.normalized()
        x = y.cross(Vector((0, 0, 1)))
        if x.length < 1e-4:
            x = Vector((1, 0, 0))
        x.normalize()
        z = x.cross(y)
        m = Matrix((x, y, z)).transposed().to_4x4()
        m = Matrix.Translation(base) @ m @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X')
        out = leaf_outline(kind)
        fold = 0.12 if kind != 'maple' else 0.05
        vs = [bm.verts.new(m @ Vector((px * size, py * size, abs(px) * size * fold * 4))) for px, py in out]
        f = bm.faces.new(vs)
        for l in f.loops:
            l[col] = (shade, shade, shade, 1)

    if kind == 'pine':
        # needles in bottle-brush tufts at the ends of short shoots
        for s in range(rng.integers(17, 21)):
            a = rng.uniform(0, 2 * math.pi)
            r = 0.40 * math.sqrt(rng.uniform(0.02, 1))
            c = Vector((math.cos(a) * r, math.sin(a) * r, rng.uniform(-0.05, 0.05)))
            root = c * 0.25 + Vector((0, 0, -0.03))
            twig(root, c, 0.006)
            ax = (c - root).normalized() if (c - root).length > 1e-3 else Vector((0, 1, 0))
            for k in range(90):
                t = rng.uniform(0.0, 1.0)
                p = c - ax * 0.05 * t
                dirv = (ax * rng.uniform(0.2, 1.0) + Vector(rng.normal(0, 1, 3)).normalized() * 0.9).normalized()
                L = rng.uniform(0.085, 0.125)
                sd = dirv.cross(Vector((0, 0, 1)))
                if sd.length < 1e-3:
                    sd = Vector((1, 0, 0))
                sd = sd.normalized() * 0.003
                sh = rng.uniform(0.62, 1.0)
                vs = [bm.verts.new(p - sd), bm.verts.new(p + sd), bm.verts.new(p + dirv * L + sd * 0.4), bm.verts.new(p + dirv * L - sd * 0.4)]
                f = bm.faces.new(vs)
                for l in f.loops:
                    l[col] = (sh, sh, sh, 1)
    elif kind == 'willow':
        # hanging withes: thin twigs falling from the top of the card, narrow leaves paired down them
        for s in range(13):
            x0 = rng.uniform(-0.4, 0.4)
            p = Vector((x0, 0.49, rng.uniform(-0.03, 0.03)))
            sway = rng.uniform(-0.04, 0.04)
            n = 26
            for k in range(n):
                q = p + Vector((sway * math.sin(k * 0.3) * 0.2 + rng.normal(0, 0.003), -0.97 / n * rng.uniform(0.85, 1.05), 0))
                if q.y < -0.49:
                    break
                twig(p, q, 0.0025)
                for sgn in (-1, 1):
                    if rng.random() < 0.85:
                        d = Vector((sgn * rng.uniform(0.35, 0.8), -1, rng.normal(0, 0.3)))
                        leaf(q, d, rng.uniform(0.07, 0.1), rng.normal(0, 0.5), rng.normal(0, 0.3), rng.uniform(0.7, 1.0))
                p = q
    elif kind == 'cherry':
        # blossom: clusters of five-petalled flowers along bare dark twigs, a few bronze young leaves
        for s in range(7):
            a = rng.uniform(0, 2 * math.pi)
            p = Vector((rng.normal(0, 0.05), rng.normal(0, 0.05), 0))
            d = Vector((math.cos(a), math.sin(a), 0))
            n = 9
            for k in range(n):
                d = (d + Vector((rng.normal(0, 0.25), rng.normal(0, 0.25), 0))).normalized()
                q = p + d * 0.05
                if max(abs(q.x), abs(q.y)) > 0.43:
                    break
                twig(p, q, 0.005 * (1 - k / n) + 0.002)
                for c in range(rng.integers(2, 5)):
                    fc = q + Vector((rng.normal(0, 0.03), rng.normal(0, 0.03), rng.uniform(0.0, 0.04)))
                    fr = rng.uniform(0.02, 0.028)
                    rot = rng.uniform(0, 1.2)
                    sh = rng.uniform(0.86, 1.0)
                    for pe in range(5):
                        an = rot + pe * 2 * math.pi / 5
                        pc = fc + Vector((math.cos(an), math.sin(an), 0)) * fr * 0.62
                        vs = [bm.verts.new(pc + Vector((math.cos(t), math.sin(t), 0)) * fr * 0.6) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
                        f = bm.faces.new(vs)
                        for l in f.loops:
                            l[col] = (sh, sh, sh, 1)
                    vs = [bm.verts.new(fc + Vector((math.cos(t) * fr * 0.3, math.sin(t) * fr * 0.3, 0.002))) for t in np.linspace(0, 2 * math.pi, 6, endpoint=False)]
                    f = bm.faces.new(vs)
                    for l in f.loops:
                        l[col] = (0.5, 0.42, 0.4, 1)
                p = q
    else:
        nt = {'broad': 8, 'zelkova': 10, 'citrus': 8, 'maple': 8}[kind]
        size = {'broad': (0.12, 0.16), 'zelkova': (0.07, 0.1), 'citrus': (0.1, 0.13), 'maple': (0.12, 0.17)}[kind]
        step = {'broad': 0.035, 'zelkova': 0.022, 'citrus': 0.03, 'maple': 0.04}[kind]
        for s in range(nt):
            a = 2 * math.pi * (s + rng.uniform(-0.3, 0.3)) / nt
            p = Vector((rng.normal(0, 0.04), rng.normal(0, 0.04), -0.02))
            d = Vector((math.cos(a), math.sin(a), 0))
            k = 0
            while True:
                d = (d + Vector((rng.normal(0, 0.16), rng.normal(0, 0.16), 0))).normalized()
                q = p + d * step
                if max(abs(q.x), abs(q.y)) > 0.4 or k > 40:
                    break
                twig(p, q, 0.004)
                sgn = 1 if k % 2 else -1
                for rep in range(2 if kind in ('zelkova', 'maple') else 1):
                    side = Vector((-d.y, d.x, 0)) * sgn * (1 if rep == 0 else -1)
                    ld = (d * rng.uniform(0.3, 0.9) + side * rng.uniform(0.6, 1.0) + Vector((0, 0, rng.normal(0, 0.25)))).normalized()
                    leaf(q + Vector((0, 0, rng.uniform(0, 0.05))), ld, rng.uniform(*size), rng.normal(0, 0.45), rng.normal(0, 0.3), rng.uniform(0.66, 1.0))
                p = q
                k += 1
    out = []
    for name, b in (('leaf', bm), ('twig', tw)):
        me = bpy.data.meshes.new(name)
        b.to_mesh(me)
        b.free()
        ob = bpy.data.objects.new(name, me)
        sk.scene.collection.objects.link(ob)
        out.append(ob)
    return out


def render_sprays():
    """Render each kind's spray to RGBA, straight down, with a soft sky and a raking sun. Returns {kind: (rgb, a)}."""
    res = TILE
    out = {}
    for kind in KINDS:
        sk.reset()
        sc = sk.scene
        rng = np.random.default_rng(KINDS.index(kind) * 13 + 5)
        leaf, twig = spray(kind, rng)
        m = bpy.data.materials.new('leaf')
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.6
        leaf.data.materials.append(m)
        t = bpy.data.materials.new('twig')
        t.use_nodes = True
        t.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.2, 0.16, 0.13, 1) if kind != 'cherry' else (0.16, 0.11, 0.11, 1)
        twig.data.materials.append(t)
        cam = bpy.data.cameras.new('c')
        cam.type = 'ORTHO'
        cam.ortho_scale = 1.0
        co = bpy.data.objects.new('c', cam)
        co.location = (0, 0, 2)
        sc.collection.objects.link(co)
        sc.camera = co
        sun = bpy.data.lights.new('s', 'SUN')
        sun.energy = 3.0
        sun.angle = math.radians(12)
        so = bpy.data.objects.new('s', sun)
        so.rotation_euler = (math.radians(38), 0, math.radians(-35))
        sc.collection.objects.link(so)
        w = bpy.data.worlds.new('w')
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
        w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.1
        sc.world = w
        sc.render.engine = 'CYCLES'
        sc.cycles.device = 'CPU'
        sc.cycles.samples = 24 if QUICK else 96
        sc.cycles.use_denoising = True
        sc.render.film_transparent = True
        sc.render.resolution_x = sc.render.resolution_y = res
        sc.render.resolution_percentage = 100
        sc.view_settings.view_transform = 'Standard'
        sc.render.image_settings.file_format = 'PNG'
        sc.render.image_settings.color_mode = 'RGBA'
        path = os.path.join(TMP, f'spray-{kind}.png')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(path)
        px = np.array(img.pixels[:], np.float32).reshape(res, res, 4)[::-1]
        rgb, a = px[..., :3].copy(), px[..., 3].copy()
        # un-premultiply is not needed (PNG is straight); bleed colour outward so mips do not darken the edges
        solid = a > 0.5
        fill = rgb * solid[..., None]
        wsum = solid.astype(np.float32)
        for _ in range(24):
            f2, w2 = fill.copy(), wsum.copy()
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                f2 += np.roll(fill, (dy, dx), (0, 1))
                w2 += np.roll(wsum, (dy, dx), (0, 1))
            grow = (wsum == 0) & (w2 > 0)
            fill[grow] = (f2[grow] / w2[grow][:, None])
            wsum[grow] = 1
        rgb = np.where(solid[..., None], rgb, fill)
        rgb[wsum == 0] = rgb[solid].mean(axis=0) if solid.any() else 0.5
        # the Forest tints by multiplying: lift the spray toward white, keep its shading
        lum = rgb.mean(axis=2)
        top = np.percentile(lum[solid], 92) if solid.any() else 1
        rgb = np.clip(rgb / max(top, 1e-3), 0, 1) ** 0.85
        out[kind] = (rgb, a)
        print('[trees] spray', kind, 'cover', float(solid.mean()))
    return out


def bark_tile(rng):
    """Eight vertical strips of bark, 64 × 512 each, mirrored across so they wrap a trunk without a seam."""
    t = np.zeros((TILE, TILE, 3), np.float32)
    base = {'pine': (0.50, 0.27, 0.17), 'broad': (0.30, 0.26, 0.21), 'willow': (0.34, 0.31, 0.25), 'zelkova': (0.37, 0.35, 0.32),
            'citrus': (0.31, 0.28, 0.21), 'cherry': (0.24, 0.16, 0.15), 'maple': (0.37, 0.34, 0.31)}
    for i, kind in enumerate(KINDS):
        c = np.array(base[kind], np.float32)
        h, w = TILE, 64
        n1 = sk.fnoise(0, 1.6, 300 + i, lo=0.01, hi=0.25, shape=(h, w))
        n2 = sk.fnoise(0, 0.8, 320 + i, lo=0.1, hi=0.5, shape=(h, w))
        strip = np.ones((h, w), np.float32)
        if kind == 'pine':
            f1, f2, _ = sk.voronoi(128, 26, 7 + i, stretch=(1.0, 3.2))
            plates = np.tile(f2 - f1, (4, 1))[:h, :w]
            strip = 0.45 + 0.75 * sk.smooth(plates, 0.0, 0.16)
        elif kind == 'cherry':
            yy = np.arange(h)[:, None]
            bands = (np.sin(yy * 0.55 + n1 * 2.5) > 0.82).astype(np.float32)
            strip = 0.9 + 0.5 * bands * (n2 > -0.2)
        elif kind == 'zelkova':
            f1, f2, _ = sk.voronoi(128, 14, 9, stretch=(1.0, 1.6))
            flake = np.tile(f1, (4, 1))[:h, :w]
            strip = 0.9 + 0.25 * sk.smooth(flake, 0.2, 0.5)
        else:
            xx = np.arange(w)[None, :]
            fur = np.sin(xx * (0.9 if kind == 'willow' else 0.7) + n1 * 3.0 + np.arange(h)[:, None] * 0.01)
            strip = 0.62 + 0.5 * sk.smooth(fur, -0.6, 0.5)
        strip = strip * (1 + 0.12 * n1 + 0.08 * n2)
        rgb = c[None, None, :] * strip[..., None]
        if kind == 'zelkova':
            rgb = rgb * (1 - 0.35 * sk.smooth(n1, 0.9, 1.6)[..., None]) + np.array((0.5, 0.33, 0.2), np.float32) * 0.35 * sk.smooth(n1, 0.9, 1.6)[..., None]
        rgb *= (1 - 0.25 * sk.smooth(n1, 0.3, 1.5))[..., None] * 0 + 1
        half = rgb[:, :32]
        t[:, i * 64:i * 64 + 32] = half
        t[:, i * 64 + 32:i * 64 + 64] = half[:, ::-1]
    t[:, 7 * 64:] = 0.12
    return np.clip(t, 0, 1)


# ------------------------------------------------------------------ growing a tree

class Mesh:
    def __init__(self):
        self.v, self.f, self.uv, self.n = [], [], [], []

    def quad(self, pts, uvs, normals=None):
        i = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.n += [tuple(x) for x in (normals or [None] * len(pts))]
        self.f.append(tuple(range(i, i + len(pts))))
        self.uv.append([tuple(u) for u in uvs])

    def tris(self):
        return sum(len(f) - 2 for f in self.f)

    def obj(self, name, mat, scale, custom_normals=False, double=False):
        """double: every face twice, the second wound the other way with the same normals. Only for the preview:
        the stage's leaf shader keeps a card's normal on its back face, and Cycles would flip it."""
        me = bpy.data.meshes.new(name)
        vs = [(x / scale[0], y / scale[0], z / scale[1]) for (x, y, z) in self.v]
        faces, uvs, nrm = list(self.f), list(self.uv), list(self.n)
        if double:
            n0 = len(vs)
            vs = vs + vs
            nrm = nrm + nrm
            faces = faces + [tuple(i + n0 for i in reversed(f)) for f in self.f]
            uvs = uvs + [list(reversed(u)) for u in self.uv]
        me.from_pydata(vs, [], faces)
        uvl = me.uv_layers.new(name='UVMap')
        k = 0
        for face in uvs:
            for u in face:
                uvl.data[k].uv = u
                k += 1
        for p in me.polygons:
            p.use_smooth = True
        if custom_normals:
            ns = []
            for nn in nrm:
                v = Vector((nn[0] / scale[0], nn[1] / scale[0], nn[2] / scale[1])) if nn else Vector((0, 0, 1))
                ns.append(tuple(v.normalized()))
            me.normals_split_custom_set_from_vertices(ns)
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        sk.scene.collection.objects.link(ob)
        return ob


def tube(mesh, pts, radii, sides, uv, v0=0.0, v1=1.0, weld_normals=True):
    """A tapering tube along pts; uv = (u0, u1) of a bark strip (mirrored across, so it wraps)."""
    pts = [Vector(p) for p in pts]
    ref = Vector((0.31, 0.95, 0.05))
    rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = t.cross(ref)
        if a.length < 1e-3:
            a = t.cross(Vector((1, 0, 0)))
        a.normalize()
        b = t.cross(a)
        rings.append([(p + (a * math.cos(2 * math.pi * k / sides) + b * math.sin(2 * math.pi * k / sides)) * radii[i],
                       (a * math.cos(2 * math.pi * k / sides) + b * math.sin(2 * math.pi * k / sides))) for k in range(sides)])
    L = [0.0]
    for i in range(1, len(pts)):
        L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    tot = max(L[-1], 1e-6)
    for i in range(len(pts) - 1):
        for k in range(sides):
            k2 = (k + 1) % sides
            ua = uv[0] + (uv[1] - uv[0]) * (1 - abs(2 * k / sides - 1))
            ub = uv[0] + (uv[1] - uv[0]) * (1 - abs(2 * (k + 1) / sides - 1))
            va = v0 + (v1 - v0) * L[i] / tot
            vb = v0 + (v1 - v0) * L[i + 1] / tot
            mesh.quad([rings[i][k][0], rings[i][k2][0], rings[i + 1][k2][0], rings[i + 1][k][0]],
                      [(ua, va), (ub, va), (ub, vb), (ua, vb)],
                      [rings[i][k][1], rings[i][k2][1], rings[i + 1][k2][1], rings[i + 1][k][1]])


def card(mesh, c, normal, up, size, uvr, crown_c, lift=0.35, aspect=1.0, flip=False):
    """One leaf card, centre c, facing `normal`, `size` metres across; shaded as part of the crown's mass."""
    n = Vector(normal).normalized()
    u = Vector(up) - n * Vector(up).dot(n)
    if u.length < 1e-3:
        u = Vector((1, 0, 0)) - n * n.x
    u.normalize()
    s = n.cross(u)
    hw, hh = size / 2, size * aspect / 2
    pts = [c - s * hw - u * hh, c + s * hw - u * hh, c + s * hw + u * hh, c - s * hw + u * hh]
    u0, v0, u1, v1 = uvr
    if flip:
        u0, u1 = u1, u0
    ns = []
    for p in pts:
        o = (p - crown_c)
        o = o.normalized() if o.length > 1e-3 else Vector((0, 0, 1))
        ns.append((o * (1 - lift) + Vector((0, 0, 1)) * lift).normalized())
    mesh.quad(pts, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], ns)


SPEC = {
    # H: typical height (m); trunk: share of H to the first limbs; lean: trunk sway; limbs: count; ang: limb angle
    # from the trunk (deg); llen: limb length (× H); sub: sub-branches a limb; card: spray size (m); cards: per tip
    'pine':    dict(H=11, trunk=0.6, lean=0.9, limbs=7, ang=(62, 86), llen=(0.2, 0.3), sub=3, card=1.5, cards=7, flat=0.82, droop=0.0),
    'broad':   dict(H=10, trunk=0.3, lean=0.3, limbs=7, ang=(28, 58), llen=(0.3, 0.42), sub=4, card=1.7, cards=6, flat=0.0, droop=0.0),
    'willow':  dict(H=9, trunk=0.32, lean=0.5, limbs=7, ang=(35, 60), llen=(0.3, 0.4), sub=4, card=1.5, cards=4, flat=0.0, droop=1.0),
    'zelkova': dict(H=12, trunk=0.22, lean=0.2, limbs=9, ang=(24, 50), llen=(0.42, 0.56), sub=4, card=1.7, cards=6, flat=0.0, droop=0.0),
    'citrus':  dict(H=4, trunk=0.22, lean=0.2, limbs=6, ang=(35, 65), llen=(0.3, 0.4), sub=3, card=0.9, cards=6, flat=0.0, droop=0.0),
    'cherry':  dict(H=7, trunk=0.26, lean=0.4, limbs=7, ang=(42, 68), llen=(0.36, 0.5), sub=4, card=1.4, cards=5, flat=0.2, droop=0.0),
    'maple':   dict(H=7, trunk=0.26, lean=0.4, limbs=7, ang=(48, 74), llen=(0.34, 0.46), sub=4, card=1.4, cards=5, flat=0.6, droop=0.0),
}


def grow(kind, seed):
    sp = SPEC[kind]
    rng = np.random.default_rng(seed)
    H = sp['H']
    ki = KINDS.index(kind)
    bu0 = (7 * TILE + ki * 64) / AW      # this kind's bark strip in the atlas (tile 7 is at column 3, row 1)
    bark_uv = ((3 * TILE + ki * 64 + 2) / AW, (3 * TILE + ki * 64 + 62) / AW)
    bv0, bv1 = 1 - (2 * TILE - 3) / AH, 1 - (TILE + 3) / AH
    leaf_uv = tile_uv(ki)
    trunk, crown, far = Mesh(), Mesh(), Mesh()

    # the trunk: a leaning, slightly winding stem with a root flare
    th = H * sp['trunk']
    top_h = H * (0.9 if kind == 'pine' else 0.62)
    n = 7
    lean = Vector((rng.normal(0, 1), rng.normal(0, 1), 0)).normalized() * sp['lean']
    pts, rad = [], []
    r0 = H * (0.03 if kind != 'zelkova' else 0.042)
    ts = [0.0, 0.035, 0.08, 0.15] + [0.15 + 0.85 * (i + 1) / (n - 2) for i in range(n - 2)]
    for t in ts:
        z = -0.35 + (top_h + 0.35) * t
        bend = math.sin(t * math.pi * (1.3 if kind == 'pine' else 0.8)) * (1.0 if kind == 'pine' else 0.5)
        p = Vector((lean.x * bend + rng.normal(0, 0.04), lean.y * bend + rng.normal(0, 0.04), z))
        pts.append(p)
        rad.append(r0 * (1 + 0.7 * math.exp(-t / 0.04)) * (1 - 0.72 * t ** 1.2))
    tube(trunk, pts, rad, 8, bark_uv, bv0, bv1)

    def at_height(z):
        for i in range(len(pts) - 1):
            if pts[i].z <= z <= pts[i + 1].z:
                f = (z - pts[i].z) / (pts[i + 1].z - pts[i].z)
                return pts[i].lerp(pts[i + 1], f), rad[i] + (rad[i + 1] - rad[i]) * f
        return pts[-1].copy(), rad[-1]

    crown_c = Vector((lean.x * 0.5, lean.y * 0.5, H * (0.78 if kind == 'pine' else 0.62)))
    tips = []          # (position, direction, limb index)
    low_c = Vector((crown_c.x, crown_c.y, H * 0.12))      # a willow's curtain is lit as a dome from near its foot

    def branch(mesh, start, d, length, r, level, sides, limb, record):
        segs = 3 if level == 1 else 2
        p = Vector(start)
        d = Vector(d).normalized()
        P, R = [p.copy()], [r]
        for s in range(segs):
            up = 0.22 if not sp['droop'] else (-0.25 if level > 1 else 0.05)
            if kind == 'pine':
                up = 0.1 if s < segs - 1 else 0.32
            d = (d + Vector((rng.normal(0, 0.16), rng.normal(0, 0.16), up + rng.normal(0, 0.08)))).normalized()
            p = p + d * length / segs
            P.append(p.copy())
            R.append(r * (1 - 0.75 * (s + 1) / segs))
        if mesh is not None:
            tube(mesh, P, R, sides, bark_uv, bv0, bv0 + (bv1 - bv0) * min(1, length / 4))
        if record:
            tips.append((P[-1], d, limb))
            if level >= 2:
                tips.append((P[-2].lerp(P[-1], 0.4), d, limb))
        return P, R

    nl = sp['limbs']
    for li in range(nl):
        t = li / (nl - 1)
        z = th + (top_h - th) * (t ** 0.9) * 0.96
        base, br = at_height(z)
        az = li * 2.399 + rng.uniform(-0.4, 0.4)
        ang = math.radians(rng.uniform(*sp['ang'])) * (1 - 0.45 * t if kind not in ('pine', 'maple') else 1 - 0.15 * t)
        d = Vector((math.cos(az) * math.sin(ang), math.sin(az) * math.sin(ang), math.cos(ang)))
        ln = H * rng.uniform(*sp['llen']) * (1 - 0.35 * t if kind != 'pine' else 1 - 0.45 * t)
        P, R = branch(trunk, base, d, ln, br * 0.62, 1, 4 if li < 5 else 3, li, False)
        for si in range(sp['sub']):
            f = 0.35 + 0.65 * (si + 0.5) / sp['sub']
            k = min(len(P) - 2, int(f * (len(P) - 1)))
            sb = P[k].lerp(P[k + 1], f * (len(P) - 1) - k)
            side = Vector((rng.normal(0, 1), rng.normal(0, 1), rng.normal(0.1, 0.5))).normalized()
            dd = ((P[k + 1] - P[k]).normalized() * 0.7 + side * 0.8).normalized()
            branch(crown, sb, dd, ln * rng.uniform(0.38, 0.6), R[k] * 0.5, 2, 3, li, True)
        tips.append((P[-1], (P[-1] - P[-2]).normalized(), li))
    tips.append((pts[-1] + Vector((0, 0, 0.3)), Vector((0, 0, 1)), nl))

    # the leaves: sprays on cards round every tip
    size = sp['card']
    for (p, d, limb) in tips:
        for c in range(sp['cards']):
            off = Vector((rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1 - 0.75 * sp['flat']))) * size * 0.42
            cc = p + off
            if sp['droop']:
                # willow: long hanging cards from the arching limbs
                az = rng.uniform(0, math.pi)
                nrm = Vector((math.cos(az), math.sin(az), 0))
                drop = size * rng.uniform(1.6, 2.4)
                card(crown, Vector((cc.x, cc.y, p.z + size * 0.2 - drop / 2)), nrm, (0, 0, 1), size * 0.95, leaf_uv, low_c, 0.45, aspect=drop / (size * 0.95), flip=rng.random() < 0.5)
                continue
            out = (cc - crown_c)
            out = out.normalized() if out.length > 1e-3 else Vector((0, 0, 1))
            rnd = Vector((rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1))).normalized()
            nrm = (out * 0.55 + rnd * 0.6 + Vector((0, 0, 1)) * (0.25 + 1.4 * sp['flat'])).normalized()
            card(crown, cc, nrm, (rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 0.3)), size * rng.uniform(0.85, 1.2), leaf_uv, crown_c, 0.3 + 0.3 * sp['flat'], flip=rng.random() < 0.5)

    # the far crown: the same mass in a few big cards, one bunch a limb
    by = {}
    for (p, d, limb) in tips:
        by.setdefault(limb, []).append(p)
    for limb, ps in by.items():
        c = sum(ps, Vector()) / len(ps)
        spread = max((q - c).length for q in ps) if len(ps) > 1 else size
        s2 = max(size * 1.7, spread * 1.7)
        if sp['droop']:
            for az in (0.3, 1.87):
                nrm = Vector((math.cos(az + limb), math.sin(az + limb), 0))
                card(far, Vector((c.x, c.y, c.z - s2 * 0.45)), nrm, (0, 0, 1), s2, leaf_uv, low_c, 0.45, aspect=1.7)
            continue
        out = (c - crown_c)
        out = out.normalized() if out.length > 1e-3 else Vector((0, 0, 1))
        card(far, c, (out + Vector((0, 0, 0.5 + 2.5 * sp['flat']))).normalized(), (0.3, 0.2, 1), s2, leaf_uv, crown_c, 0.4)
        card(far, c, Vector((-out.y, out.x, 0.25 + 1.5 * sp['flat'])), (0, 0, 1), s2, leaf_uv, crown_c, 0.4, flip=True)
        if not sp['flat']:
            card(far, c, Vector((0, 0, 1)), (1, 0, 0), s2 * 0.9, leaf_uv, crown_c, 0.5)

    # into the unit frame: the tallest leaf at y = 1, the crown as wide as the code's lumps (radius ≈ 0.6 w)
    zs = [v[2] for v in crown.v]
    xs = [math.hypot(v[0], v[1]) for v in crown.v]
    zt = max(zs)
    rr = float(np.percentile(xs, 97))
    w = WIDTH.get(kind, 0.9) * H
    kz = H / zt
    kx = (0.6 * w) / rr
    for m in (trunk, crown, far):
        m.v = [(x * kx, y * kx, z * kz if z > 0 else z) for (x, y, z) in m.v]
    return trunk, crown, far, (w, H)


# ------------------------------------------------------------------ build

sprays = render_sprays()
sk.reset()
rng0 = np.random.default_rng(3)
atlas = np.zeros((AH, AW, 3), np.float32)
alpha = np.zeros((AH, AW), np.float32)
for i, kind in enumerate(KINDS):
    c, r = i % 4, i // 4
    rgb, a = sprays[kind]
    atlas[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = rgb
    alpha[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = a
atlas[TILE:, 3 * TILE:] = bark_tile(rng0)
alpha[TILE:, 3 * TILE:] = 1
img = sk.image('trees', atlas, alpha=alpha)

leaves = bpy.data.materials.new('tree-leaves')
leaves.use_nodes = True
nt = leaves.node_tree
bs = nt.nodes['Principled BSDF']
tx = nt.nodes.new('ShaderNodeTexImage')
tx.image = img
nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
rnd = nt.nodes.new('ShaderNodeMath')
rnd.operation = 'ROUND'
nt.links.new(tx.outputs['Alpha'], rnd.inputs[0])
nt.links.new(rnd.outputs[0], bs.inputs['Alpha'])
bs.inputs['Roughness'].default_value = 0.85
leaves.use_backface_culling = False
bark = bpy.data.materials.new('tree-bark')
bark.use_nodes = True
nt = bark.node_tree
tb = nt.nodes.new('ShaderNodeTexImage')
tb.image = img
nt.links.new(tb.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95

objs = []
stats = {}
for kind in KINDS:
    trunk, crown, far, (w, H) = grow(kind, 11 + KINDS.index(kind) * 7)
    sc = (w, H)
    o1 = crown.obj(f'crown-{kind}', leaves, sc, custom_normals=True)
    o2 = far.obj(f'crown-{kind}-far', leaves, sc, custom_normals=True)
    o3 = trunk.obj(f'trunk-{kind}', bark, sc)
    objs += [o1, o2, o3]
    if PREVIEW:
        crown.obj(f'pv-crown-{kind}', leaves, sc, custom_normals=True, double=True)
        far.obj(f'pv-crown-{kind}-far', leaves, sc, custom_normals=True, double=True)
    stats[kind] = (crown.tris(), far.tris(), trunk.tris())
    print('[trees]', kind, 'near', crown.tris(), 'far', far.tris(), 'trunk', trunk.tris())

if OUT:
    sk.export(OUT, objs, quality=88)

if PREVIEW:
    # a line of the seven at their typical sizes, each tinted as the Forest would (TREE_COLORS' first colour)
    TINT = {'pine': '#3f7342', 'broad': '#6fa646', 'willow': '#9cc463', 'zelkova': '#5f9442', 'citrus': '#2f5e2c', 'cherry': '#f2b8c6', 'maple': '#d8343a'}

    def lin(hexc):
        v = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        return [((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in v]
    x = 0.0
    for kind in KINDS:
        H = SPEC[kind]['H']
        w = WIDTH.get(kind, 0.9) * H
        m = leaves.copy()
        m.use_backface_culling = True
        nt = m.node_tree
        bsn = nt.nodes['Principled BSDF']
        txn = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]
        mul = nt.nodes.new('ShaderNodeMixRGB')
        mul.blend_type = 'MULTIPLY'
        mul.inputs[0].default_value = 1
        mul.inputs[2].default_value = (*lin(TINT[kind]), 1)
        nt.links.new(txn.outputs['Color'], mul.inputs[1])
        nt.links.new(mul.outputs[0], bsn.inputs['Base Color'])
        x += w * 0.65
        for suffix, dy in (('', 0), ('-far', 22)):
            for nm in (f'pv-crown-{kind}{suffix}', f'trunk-{kind}'):
                src = bpy.data.objects[nm]
                o = src.copy()
                o.data = src.data.copy()
                sk.scene.collection.objects.link(o)
                o.scale = (w, w, H)
                o.location = (x, dy, 0)
                if nm.startswith('pv-crown'):
                    o.data.materials[0] = m
        x += w * 0.65 + 1.0
    for o in objs + [o for o in bpy.data.objects if o.name.startswith('pv-') and o.location.length == 0 and o.scale[0] == 1]:
        o.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=400, location=(x / 2, 0, 0))
    g = bpy.context.object
    gm = bpy.data.materials.new('g')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.2, 0.26, 0.1, 1)
    g.data.materials.append(gm)
    sk.preview(PREVIEW, [((x / 2, -46, 9), (x / 2, 0, 5.5), 30), ((x * 0.2, -16, 4.5), (x * 0.27, 0, 5), 30),
                         ((x * 0.72, -15, 4), (x * 0.78, 0, 4), 30), ((x / 2, -32, 30), (x / 2, 22, 4), 34)],
               res=(1600, 800) if not QUICK else (1200, 600), samples=24 if QUICK else 64)
print('[trees] done', stats)
