"""
Shared helpers for the Blender models the web renders (see docs/brain/art/blender-pipeline.md):
geometry gathered per material in bmeshes, procedural materials, then a bake of each material's
colour times ambient occlusion into one picture, and a Draco-compressed glTF.

A model script does:  import bkit; bkit.reset(); ...build with bkit.box/cyl/sweep...;
then bkit.finish(out, mats, sizes=..., bevel=..., preview=..., views=...).
"""
import bpy
import bmesh
import math
import os
import sys
import numpy as np
from mathutils import Vector, Matrix

scene = None


def reset():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    PARTS.clear()


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = argv[0] if argv else 'model.glb'
    opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
    return out, opt('--preview'), '--quick' in argv, int(opt('--size', 2048))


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


def _layer(p, name):
    return p.bm.loops.layers.uv.get(name) or p.bm.loops.layers.uv.new(name)


def stone_face(name, origin, along, normal, length, height, course=0.3, stone=(0.34, 0.62), joint=0.012,
               chamfer=0.035, lean=0.0, setback=0.0, rough=0.012, skip=None, rng=None, back=None, up=(0, 0, 1),
               depth=0.06, tall=None, clip=None, bulge=0.0, skew=0.0,
               variants=0, shade=None):
    """A coursed face of dressed stones, each one a chamfered cap (a front and four chamfers, 10 triangles),
    so a whole wall stays light. `origin` is the face's bottom-left corner seen from outside, `along` the
    direction of the courses, `normal` the outward direction. `lean` tilts the face back per metre of height,
    `setback` steps each course back by that much (the Goguryeo way), `rough` tilts each stone's front a little.
    `skip(u, v, w, h)` leaves a stone out (openings); `clip(u0, u1, v0, v1)` may return a trimmed rectangle or
    None. `bulge` pushes each stone's middle out by up to that much (a rough-hewn, faceted front, shaded
    smooth); `skew` leans the upright joints by up to that much. `tall(c)` gives course c's height when courses differ. `back` names a part for the dark plane behind
    the joints. `variants` (with finish(atlas={name: (cols, rows)}) and cols * rows == variants) lets the
    stones share that many baked stones instead of each having its own patch of the picture: far sharper
    for a big wall. `shade(point)` gives a grey or (r, g, b) multiplier stored as the vertex colour (damp
    near the ground, soot), which the atlas cannot carry. Each stone's front carries its own 0..1 square in 'UVMap' (for a cushion relief) and one
    random pair in the 'tone' layer (for a colour of its own): see piece_uv and piece_tone."""
    import random as _r
    rng = rng or _r
    p = part(name)
    bm = p.bm
    uv = p.uv
    tone = _layer(p, 'tone')
    var = _layer(p, 'variant')
    col = bm.loops.layers.float_color.get('Col') or bm.loops.layers.float_color.new('Col')
    INSET = 0.07
    O, A, N, U = Vector(origin), Vector(along).normalized(), Vector(normal).normalized(), Vector(up).normalized()
    v = 0.0
    c = 0
    made = 0
    while v < height - 1e-4:
        ch = min(tall(c) if tall else course, height - v)
        if height - (v + ch) < 0.08:
            ch = height - v
        back_off = lean * v + setback * c
        u = -rng.random() * stone[1]
        while u < length:
            w = rng.uniform(stone[0], stone[1])
            u0, u1 = max(u, 0.0), min(u + w, length)
            u += w
            if u1 - u0 < 0.1:
                if u1 >= length and made:
                    continue
                continue
            v0, v1 = v, v + ch
            if clip:
                r = clip(u0, u1, v0, v1)
                if r is None:
                    continue
                u0, u1, v0, v1 = r
            if skip and skip((u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0):
                continue
            j = joint / 2
            ch_ = min(chamfer, (u1 - u0) / 3, (v1 - v0) / 3)
            base = O - N * back_off
            outer = [(u0 + j, v0 + j), (u1 - j, v0 + j), (u1 - j, v1 - j), (u0 + j, v1 - j)]
            inner = [(u0 + j + ch_, v0 + j + ch_), (u1 - j - ch_, v0 + j + ch_), (u1 - j - ch_, v1 - j - ch_), (u0 + j + ch_, v1 - j - ch_)]
            proud = rng.uniform(-rough, rough)
            if skew:
                sk = [rng.uniform(-skew, skew) for _ in range(2)]
                outer = [(outer[0][0] + sk[0], outer[0][1]), (outer[1][0] + sk[1], outer[1][1]), (outer[2][0] - sk[1], outer[2][1]), (outer[3][0] - sk[0], outer[3][1])]
                inner = [(inner[0][0] + sk[0], inner[0][1]), (inner[1][0] + sk[1], inner[1][1]), (inner[2][0] - sk[1], inner[2][1]), (inner[3][0] - sk[0], inner[3][1])]
            ov = [bm.verts.new(base + A * a + U * b - N * ch_ * 0.9) for (a, b) in outer]
            iv = [bm.verts.new(base + A * a + U * b + N * (proud + rng.uniform(-rough, rough) * 0.6)) for (a, b) in inner]
            t = (rng.random(), rng.random())
            corners = [(INSET, INSET), (1 - INSET, INSET), (1 - INSET, 1 - INSET), (INSET, 1 - INSET)]
            rim = [(0, 0), (1, 0), (1, 1), (0, 1)]
            vv = (float(rng.randrange(variants)) if variants else 0.0, 0.0)
            mid = base + A * (u0 + u1) / 2 + U * (v0 + v1) / 2
            sh = shade(mid) if shade else 1.0
            sh = (sh, sh, sh, 1.0) if isinstance(sh, (int, float)) else (*sh, 1.0)
            first = len(bm.faces)
            if bulge:
                cu_, cv_ = rng.uniform(0.35, 0.65), rng.uniform(0.35, 0.65)
                cpos = base + A * (inner[0][0] + (inner[1][0] - inner[0][0]) * cu_) + U * (inner[0][1] + (inner[3][1] - inner[0][1]) * cv_)
                cvert = bm.verts.new(cpos + N * (proud + bulge * rng.uniform(0.3, 1.0)))
                for k in range(4):
                    k2 = (k + 1) % 4
                    f = bm.faces.new((iv[k], iv[k2], cvert))
                    f.normal_update()
                    if f.normal.dot(N) < 0:
                        f.normal_flip()
                    f.smooth = True
                    for l in f.loops:
                        l[uv].uv = (cu_, cv_) if l.vert is cvert else corners[iv.index(l.vert)]
                        l[tone].uv = t
            else:
                f = bm.faces.new(iv)
                f.normal_update()
                if f.normal.dot(N) < 0:
                    f.normal_flip()
                for l in f.loops:
                    l[uv].uv = corners[iv.index(l.vert)]
                    l[tone].uv = t
            for k in range(4):
                k2 = (k + 1) % 4
                g = bm.faces.new((ov[k], ov[k2], iv[k2], iv[k]))
                g.normal_update()
                if g.normal.dot(N) < 0:
                    g.normal_flip()
                for l in g.loops:
                    l[uv].uv = corners[iv.index(l.vert)] if l.vert in iv else rim[ov.index(l.vert)]
                    l[tone].uv = t
            bm.faces.ensure_lookup_table()
            for fi in range(first, len(bm.faces)):
                for l in bm.faces[fi].loops:
                    l[var].uv = vv
                    l[col] = sh
            made += 1
        v += ch
        c += 1
    if back:
        q = part(back)
        top_off = lean * height + setback * c
        pts = [O - N * depth, O + A * length - N * depth, O + A * length + U * height - N * (depth + top_off), O + U * height - N * (depth + top_off)]
        f = q.bm.faces.new([q.bm.verts.new(x) for x in pts])
        f.normal_update()
        if f.normal.dot(N) < 0:
            f.normal_flip()
    return made


def thatch_slope(name, a, b, c, d, layers=5, thick=0.24, seg=18, rng=None, under=None, ragged=0.05):
    """One slope of a thatched roof laid in overlapping courses: eave from a to b, top edge from d to c
    (c == d for a hip's triangle). Each course is a wedge, thick at its butt end, so the roof steps the way
    bundled straw does. `under` names the part for the eave's underside."""
    import random as _r
    rng = rng or _r
    p = part(name)
    bm = p.bm
    uv = p.uv
    a, b, c, d = Vector(a), Vector(b), Vector(c), Vector(d)
    n = (b - a).cross(d - a)
    if n.length < 1e-6:
        n = (b - a).cross(c - a)
    n.normalize()
    if n.z < 0:
        n = -n

    def at(s, t):
        return (a + (b - a) * s) * (1 - t) + (d + (c - d) * s) * t

    prev_top = None
    for i in range(layers):
        t0 = i / layers
        t1 = min(1.0, (i + 1) / layers + 0.5 / layers)
        low, high, foot = [], [], []
        for k in range(seg + 1):
            s_ = k / seg
            j = rng.uniform(-ragged, ragged) / max(0.3, (d - a).length) if 0 < k < seg else 0
            lift = thick * (1.0 + rng.uniform(-0.12, 0.12))
            low.append(bm.verts.new(at(s_, t0 + j) + n * lift))
            high.append(bm.verts.new(at(s_, t1) + n * (thick * 0.3 if i < layers - 1 else thick * 0.75)))
            foot.append(bm.verts.new(at(s_, t0 + j) + n * (0.0 if i == 0 else thick * 0.25)))
        for k in range(seg):
            for quad in ((low[k], low[k + 1], high[k + 1], high[k]), (foot[k], foot[k + 1], low[k + 1], low[k])):
                try:
                    f = bm.faces.new(quad)
                except ValueError:
                    continue
                f.smooth = True
                for l in f.loops:
                    co = l.vert.co
                    l[uv].uv = (co.x * 0.3 + co.y * 0.3, co.z * 0.3)
    if under:
        q = part(under)
        vs = [q.bm.verts.new(x) for x in (at(0, 0), at(1, 0), at(1, 0.45), at(0, 0.45))]
        try:
            q.bm.faces.new(list(reversed(vs)))
        except ValueError:
            pass


def piece_uv(nt, layer='UVMap'):
    """The UV of a named layer as a vector (stone_face writes each stone's own 0..1 square to 'UVMap'
    and a random pair per stone to 'tone')."""
    n = nt.nodes.new('ShaderNodeUVMap')
    n.uv_map = layer
    return n.outputs['UV']


def piece_tone(nt):
    """One random 0..1 number per stone (or per piece that wrote the 'tone' layer)."""
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, piece_uv(nt, 'tone'), sep.inputs[0])
    return sep.outputs['X']


def cushion(nt, power=4.0):
    """0 at a stone's joints rising to 1 over its face: the pillow of a rough-dressed stone, from 'UVMap'."""
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, piece_uv(nt, 'UVMap'), sep.inputs[0])
    outs = []
    for ax in ('X', 'Y'):
        a = math_node(nt, 'SUBTRACT', math_node(nt, 'MULTIPLY', sep.outputs[ax], 2.0), 1.0)
        outs.append(math_node(nt, 'POWER', math_node(nt, 'ABSOLUTE', a), power))
    m = math_node(nt, 'SUBTRACT', 1.0, math_node(nt, 'MAXIMUM', outs[0], outs[1]))
    return m


def set_tone(name, verts, value=None, rng=None):
    """Give the faces of these verts one value in the 'tone' layer (a colour of their own per piece)."""
    import random as _r
    p = part(name)
    tone = _layer(p, 'tone')
    t = (value if value is not None else (rng or _r).random(), (rng or _r).random())
    for f in {f for v in verts for f in v.link_faces}:
        for l in f.loops:
            l[tone].uv = t


# ------------------------------------------------------------------ materials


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


def rough_map(nt, bsdf, fac, lo, hi):
    """Drive the Roughness input from a 0..1 factor (a noise, a wear mask): lo where fac is 0, hi where 1.
    With finish(pbr=True) it is baked into the glTF's metallic-roughness texture."""
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = lo
    mr.inputs['To Max'].default_value = hi
    if isinstance(fac, (int, float)):
        mr.inputs['Value'].default_value = fac
    else:
        link(nt, fac, mr.inputs['Value'])
    link(nt, mr.outputs['Result'], bsdf.inputs['Roughness'])
    return mr.outputs['Result']


def bump(nt, bsdf, height, strength=0.5, distance=0.02):
    """Surface relief from a height factor (noise, grain, joints) through a Bump node on the Normal input.
    With finish(pbr=True) it is baked into a tangent-space normal map. Call it again to stack reliefs."""
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = strength
    bp.inputs['Distance'].default_value = distance
    link(nt, height, bp.inputs['Height'])
    if bsdf.inputs['Normal'].is_linked:
        link(nt, bsdf.inputs['Normal'].links[0].from_socket, bp.inputs['Normal'])
    link(nt, bp.outputs['Normal'], bsdf.inputs['Normal'])
    return bp.outputs['Normal']


def math_node(nt, op, a, b=None):
    """A Math node; a and b are sockets or numbers."""
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    for sock, v in ((n.inputs[0], a), (n.inputs[1], b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            sock.default_value = v
        else:
            link(nt, v, sock)
    return n.outputs[0]


def wave(nt, scale, distortion=2.0, detail=2.0, coord=None, direction='X', bands=True):
    """Bands or rings (wood grain, straw): a Wave texture's factor."""
    n = nt.nodes.new('ShaderNodeTexWave')
    n.wave_type = 'BANDS' if bands else 'RINGS'
    if bands:
        n.bands_direction = direction
    else:
        n.rings_direction = direction
    n.inputs['Scale'].default_value = scale
    n.inputs['Distortion'].default_value = distortion
    n.inputs['Detail'].default_value = detail
    if coord is not None:
        link(nt, coord, n.inputs['Vector'])
    return n.outputs['Fac']


def scaled(nt, vec, sx, sy, sz):
    """A coordinate stretched per axis (multiply), for streaks and grain along one direction."""
    m = nt.nodes.new('ShaderNodeVectorMath')
    m.operation = 'MULTIPLY'
    link(nt, vec, m.inputs[0])
    m.inputs[1].default_value = (sx, sy, sz)
    return m.outputs['Vector']


def voronoi(nt, scale, coord=None, feature='F1', out='Distance', randomness=1.0):
    """Cells (pebbles, cobbles, cracks with DISTANCE_TO_EDGE)."""
    n = nt.nodes.new('ShaderNodeTexVoronoi')
    n.feature = feature
    n.inputs['Scale'].default_value = scale
    n.inputs['Randomness'].default_value = randomness
    if coord is not None:
        link(nt, coord, n.inputs['Vector'])
    return n.outputs[out]


ROUGH = {}
METAL = {}


def make(M, name, rough, metal=0.0):
    """A new material registered for baking: returns (node tree, principled node)."""
    m, nt, bsdf = new_mat(name)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    ROUGH[name] = rough
    METAL[name] = metal
    M[name] = (m, nt, bsdf)
    return nt, bsdf


# ------------------------------------------------------------------ material presets (colour, roughness and relief)


def multiply_rgb(nt, a, b, fac=1.0):
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = fac
    ins = [s for s in mul.inputs if s.type == 'RGBA']
    for sock, val in ((ins[0], a), (ins[1], b)):
        if isinstance(val, tuple):
            sock.default_value = (*val, 1.0)
        else:
            link(nt, val, sock)
    return [s for s in mul.outputs if s.type == 'RGBA'][0]


def streaks(nt, c, across=1.6, down=0.12, detail=5):
    """Rain streaks: a noise stretched along z."""
    return noise(nt, 1.0, detail, scaled(nt, c, across, across, down), 0.6)


def dressed_stone(M, name, tint=(0.33, 0.30, 0.26), pieces=True, grime=(-0.3, 1.4), lichen=1.0, scale=1.0, rough=(0.8, 0.97)):
    """Weathered dressed stone (granite, limestone). With pieces=True it reads the layers stone_face writes:
    each stone gets a shade of its own, dirt in its joints and a cushion in the relief."""
    nt, b = make(M, name, (rough[0] + rough[1]) / 2)
    c = coord(nt)
    col = ramp(nt, noise(nt, 0.45 * scale, 5, c), [(0.3, tuple(t * 0.78 for t in tint)), (0.5, tint), (0.72, tuple(min(1, t * 1.15) for t in tint))])
    cu = None
    if pieces:
        own = ramp(nt, piece_tone(nt), [(0.0, (0.55, 0.53, 0.5)), (0.25, (0.82, 0.8, 0.78)), (0.6, (1.0, 0.98, 0.95)), (0.85, (1.16, 1.08, 0.96)), (1.0, (1.25, 1.2, 1.12))])
        col = multiply_rgb(nt, col, own)
        cu = cushion(nt, 3.0)
    grain = noise(nt, 42 * scale, 8, c, 0.72)
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', grain, 0.4), col, tuple(t * 0.45 for t in tint))
    # iron stain, dark rain streaks, grey and ochre lichen
    col = mix_rgb(nt, ramp(nt, noise(nt, 2.0 * scale, 6, c), [(0.5, (0, 0, 0)), (0.72, (0.6, 0.6, 0.6))]), col, (0.3, 0.2, 0.12))
    col = mix_rgb(nt, ramp(nt, streaks(nt, c), [(0.48, (0, 0, 0)), (0.7, (0.6, 0.6, 0.6))]), col, tuple(t * 0.42 for t in tint))
    if lichen:
        col = mix_rgb(nt, ramp(nt, noise(nt, 6 * scale, 8, c, 0.78), [(0.56, (0, 0, 0)), (0.68, (0.8 * lichen, 0.8 * lichen, 0.8 * lichen))]), col, (0.44, 0.45, 0.38))
        col = mix_rgb(nt, ramp(nt, noise(nt, 11 * scale, 8, c, 0.8), [(0.62, (0, 0, 0)), (0.72, (0.7 * lichen, 0.7 * lichen, 0.7 * lichen))]), col, (0.42, 0.36, 0.17))
    if cu is not None:
        edge = ramp(nt, cu, [(0.0, (1, 1, 1)), (0.5, (0, 0, 0))])
        col = mix_rgb(nt, math_node(nt, 'MULTIPLY', edge, 0.6), col, (0.07, 0.065, 0.055))
    if grime:
        col = mix_rgb(nt, height_grime(nt, grime[0], grime[1]), tuple(t * 0.5 for t in tint), col)
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, grain, rough[0], rough[1])
    if cu is not None:
        bump(nt, b, cu, 0.55, 0.03)
    bump(nt, b, noise(nt, 7 * scale, 7, c, 0.7), 0.7, 0.03)
    bump(nt, b, grain, 0.45, 0.008)
    return nt, b


def timber(M, name, lo=(0.2, 0.12, 0.07), hi=(0.34, 0.22, 0.13), axis='Z', rough=(0.62, 0.85), wear=0.03, grain_scale=1.0, lacquer=False):
    """Wood with the grain along `axis` ('X', 'Y' or 'Z'): bare timber, or with lacquer=True a painted or
    lacquered post whose grain shows only in the relief and whose edges wear pale."""
    nt, b = make(M, name, (rough[0] + rough[1]) / 2)
    c = coord(nt)
    st = {'X': (0.6, 9, 9), 'Y': (9, 0.6, 9), 'Z': (9, 9, 0.6)}[axis]
    g = noise(nt, 2.2 * grain_scale, 9, scaled(nt, c, *st), 0.62)
    fine = noise(nt, 9.0 * grain_scale, 6, scaled(nt, c, *tuple(q * 3 for q in st)), 0.6)
    if lacquer:
        col = ramp(nt, noise(nt, 4, 6, c), [(0.3, lo), (0.7, hi)])
        col = mix_rgb(nt, math_node(nt, 'MULTIPLY', ramp(nt, g, [(0.55, (0, 0, 0)), (0.75, (1, 1, 1))]), 0.25), col, tuple(x * 0.6 for x in lo))
    else:
        col = ramp(nt, g, [(0.28, lo), (0.5, tuple((a + q) / 2 for a, q in zip(lo, hi))), (0.72, hi)])
        col = mix_rgb(nt, math_node(nt, 'MULTIPLY', fine, 0.3), col, tuple(x * 0.55 for x in lo))
        col = mix_rgb(nt, ramp(nt, streaks(nt, c, 2.5, 0.25), [(0.5, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, (0.3, 0.29, 0.27))
    if wear:
        col = mix_rgb(nt, edge_mask(nt, wear), col, tuple(min(1, x * (1.5 if lacquer else 1.35) + (0.05 if lacquer else 0)) for x in hi))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, g, rough[0], rough[1])
    bump(nt, b, g, 0.35 if lacquer else 0.6, 0.012)
    bump(nt, b, fine, 0.2 if lacquer else 0.4, 0.004)
    return nt, b


def plaster(M, name, lo=(0.62, 0.58, 0.5), hi=(0.74, 0.7, 0.62), stain=(0.36, 0.3, 0.22), rough=(0.86, 0.96), grime=None):
    """Clay or lime plaster: trowel unevenness, hairline cracks, rain stains under the eaves, splash at the foot."""
    nt, b = make(M, name, 0.92)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.6, 7, c), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, ramp(nt, streaks(nt, c, 2.2, 0.2), [(0.5, (0, 0, 0)), (0.78, (0.55, 0.55, 0.55))]), col, stain)
    crack = voronoi(nt, 2.6, c, feature='DISTANCE_TO_EDGE')
    cm = ramp(nt, crack, [(0.0, (1, 1, 1)), (0.012, (0, 0, 0))])
    cm = math_node(nt, 'MULTIPLY', cm, ramp(nt, noise(nt, 1.1, 3, c), [(0.5, (0, 0, 0)), (0.62, (1, 1, 1))]))
    col = mix_rgb(nt, cm, col, tuple(x * 0.45 for x in lo))
    if grime:
        col = mix_rgb(nt, height_grime(nt, grime[0], grime[1]), stain, col)
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, 8, 5, c), rough[0], rough[1])
    bump(nt, b, noise(nt, 5, 6, c, 0.6), 0.35, 0.02)
    bump(nt, b, math_node(nt, 'SUBTRACT', 1.0, cm), 0.6, 0.01)
    return nt, b


def roof_tile(M, name, base=(0.085, 0.08, 0.075), moss=0.6, rough=(0.55, 0.85), red=False):
    """Fired roof tile: grey reduction-fired, or with red=True the red-brown oxidised tiles dug up at
    Goguryeo palace and fortress sites. Kiln variation, soot and moss, a dull sheen on the high spots."""
    if red:
        base = (0.3, 0.115, 0.06)
    nt, b = make(M, name, 0.7)
    c = coord(nt)
    col = ramp(nt, noise(nt, 2.5, 6, c), [(0.3, tuple(x * 0.75 for x in base)), (0.7, tuple(min(1, x * 1.35) for x in base))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 26, 4, c), [(0.4, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, tuple(x * 0.5 for x in base))
    col = mix_rgb(nt, ramp(nt, streaks(nt, c, 3, 0.4), [(0.5, (0, 0, 0)), (0.75, (0.45, 0.45, 0.45))]), col, (0.05, 0.05, 0.045))
    if moss:
        col = mix_rgb(nt, ramp(nt, noise(nt, 9, 7, c, 0.75), [(0.6, (0, 0, 0)), (0.74, (moss, moss, moss))]), col, (0.2, 0.22, 0.12))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, 14, 5, c), rough[0], rough[1])
    bump(nt, b, noise(nt, 30, 5, c), 0.3, 0.006)
    return nt, b


def thatch(M, name, lo=(0.22, 0.17, 0.09), hi=(0.5, 0.4, 0.22), axis_down=True):
    """Straw or reed thatch, weathered grey-brown, the stalks running down the slope (object z)."""
    nt, b = make(M, name, 0.95)
    c = coord(nt)
    stalk = noise(nt, 3.0, 8, scaled(nt, c, 26, 26, 1.2), 0.65)
    col = ramp(nt, stalk, [(0.3, lo), (0.55, tuple((a + q) / 2 for a, q in zip(lo, hi))), (0.75, hi)])
    col = mix_rgb(nt, ramp(nt, noise(nt, 1.2, 6, c), [(0.35, (0.7, 0.7, 0.7)), (0.65, (0, 0, 0))]), col, (0.2, 0.18, 0.14))
    col = mix_rgb(nt, ramp(nt, noise(nt, 5, 7, c, 0.75), [(0.6, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, (0.16, 0.18, 0.1))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, stalk, 0.88, 1.0)
    bump(nt, b, stalk, 1.0, 0.03)
    bump(nt, b, noise(nt, 2.0, 5, c), 0.5, 0.08)
    return nt, b


def iron(M, name, rust=0.5):
    """Forged iron, dark with rust in the hollows: metal."""
    nt, b = make(M, name, 0.6, 1.0)
    c = coord(nt)
    r = ramp(nt, noise(nt, 18, 6, c, 0.7), [(0.5 - rust * 0.2, (0, 0, 0)), (0.75, (1, 1, 1))])
    link(nt, mix_rgb(nt, r, ramp(nt, noise(nt, 40, 4, c), [(0.3, (0.1, 0.095, 0.09)), (0.7, (0.2, 0.19, 0.18))]), (0.24, 0.11, 0.05)), b.inputs['Base Color'])
    rough_map(nt, b, r, 0.45, 0.9)
    bump(nt, b, noise(nt, 30, 5, c), 0.4, 0.004)
    return nt, b


def flat(M, name, colour, rough=1.0, metal=0.0):
    nt, b = make(M, name, rough, metal)
    b.inputs['Base Color'].default_value = (*colour, 1)
    return nt, b


def objects(M):
    objs = []
    for name, p in PARTS.items():
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(p.bm, verts=p.bm.verts, dist=0.00005)
        cl = p.bm.loops.layers.float_color.get('Col')
        if cl:
            for f in p.bm.faces:
                for l in f.loops:
                    if l[cl][3] == 0.0:
                        l[cl] = (1.0, 1.0, 1.0, 1.0)
        p.bm.to_mesh(me)
        p.bm.free()
        ob = bpy.data.objects.new(name, me)
        scene.collection.objects.link(ob)
        me.materials.append(M[name][0])
        objs.append(ob)
    return objs


def bevel(objs, names, width, angle=50):
    for ob in objs:
        if ob.name not in names:
            continue
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = width
        bv.segments = 2
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(angle)
        bv.harden_normals = True
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier='bevel')
        ob.select_set(False)


def cycles(samples=64):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for dvc in prefs.devices:
            dvc.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('[bkit] GPU unavailable:', e)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
    scene.world = world


def render_preview(path, views, ground=0.0, size=120, sun_energy=4.0, res=(1600, 900), samples=48, sun_rot=None):
    world = scene.world
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = sun_energy
    sun.angle = math.radians(2)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = sun_rot or (math.radians(50), 0, math.radians(-35))
    scene.collection.objects.link(so)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    cam = bpy.data.cameras.new('cam')
    co = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    if ground is not None:
        gp = bpy.data.meshes.new('ground')
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size, matrix=Matrix.Translation((0, 0, ground)))
        bm.to_mesh(gp)
        g = bpy.data.objects.new('ground', gp)
        gm = bpy.data.materials.new('groundm')
        gm.use_nodes = True
        gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.3, 0.24, 1)
        gp.materials.append(gm)
        scene.collection.objects.link(g)
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.cycles.samples = samples
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        cam.clip_start = 0.01
        co.rotation_euler = (Vector(tgt) - co.location).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[bkit] preview', scene.render.filepath)


def finish(out, M, sizes, tex=2048, preview=None, quick=False, views=(), ao_distance=1.0, ground=0.0, sun_energy=4.0, keep_uv=(), bevels=None, pbr=False, pbr_scale=1.0,
           normal_strength=1.0, preview_res=None, sun=None, atlas=None):
    """Bake every part (colour x occlusion), swap in plain baked materials, export a Draco glTF.
    `sizes` maps part name to a fraction of `tex` (1, 0.5, 0.25...). Parts in keep_uv bake from their
    own 'UVMap' too (image-mapped materials).

    pbr (off by default): True, or a collection of part names. For those parts, a material whose Roughness
    input is linked (see rough_map) gets its roughness baked into the glTF metallic-roughness texture
    (G roughness, B the material's metal value), and a material whose Normal input is linked (see bump)
    gets a tangent-space normal map baked from that relief. Parts with neither keep the plain values.
    pbr_scale sizes those pictures against the part's colour picture (0.5 halves them).

    atlas maps a part made only of stone_face stones (built with variants=cols * rows) to (cols, rows):
    the picture then holds that many stones, each baked once from the first stone of its kind and shared
    by the rest, and the stones' vertex colours (stone_face's shade) multiply it in the glTF."""
    objs = objects(M)
    for name, w in (bevels or {}).items():
        bevel(objs, [name], w)
    print(f'[bkit] {len(objs)} parts, {sum(len(o.data.polygons) for o in objs)} faces')
    cycles()
    scene.world.light_settings.distance = ao_distance
    if quick:
        render_preview(preview or 'preview.png', views, ground=ground, sun_energy=sun_energy, res=preview_res or (1200, 675), samples=32, sun_rot=sun)
        return objs
    scene.render.bake.margin = 6
    atlas = atlas or {}
    AWAY = {}
    for ob in objs:
        me = ob.data
        me.uv_layers.new(name='bake')
        me.uv_layers.active = me.uv_layers['bake']
        if ob.name in atlas:
            cols, rows = atlas[ob.name]
            nl = len(me.loops)
            loc = np.empty(nl * 2, dtype=np.float32)
            me.uv_layers['UVMap'].data.foreach_get('uv', loc)
            loc = loc.reshape(-1, 2)
            vr = np.empty(nl * 2, dtype=np.float32)
            me.uv_layers['variant'].data.foreach_get('uv', vr)
            vr = vr.reshape(-1, 2)
            vi = np.rint(vr[:, 0]).astype(np.int64) % (cols * rows)
            tn = np.empty(nl * 2, dtype=np.float32)
            me.uv_layers['tone'].data.foreach_get('uv', tn)
            tn = tn.reshape(-1, 2)
            key = (tn[:, 0].astype(np.float64) * 1e6).astype(np.int64) * 1000003 + (tn[:, 1].astype(np.float64) * 1e6).astype(np.int64)
            # the owner of each variant: its first stone (a second value of 1 in 'variant' marks a piece
            # that may borrow a stone's picture but never be the one baked)
            owner = {}
            for v in range(cols * rows):
                ks = key[(vi == v) & (vr[:, 1] < 0.5)]
                if len(ks):
                    owner[v] = ks[0]
            own = np.array([owner.get(int(v), -1) for v in vi]) == key
            pad = 0.035
            uvb = np.empty((nl, 2), dtype=np.float32)
            uvb[:, 0] = ((vi % cols) + pad + loc[:, 0] * (1 - 2 * pad)) / cols
            uvb[:, 1] = ((vi // cols) + pad + loc[:, 1] * (1 - 2 * pad)) / rows
            uvb[~own, 0] += 2.0          # out of the picture while baking; brought back after
            me.uv_layers['bake'].data.foreach_set('uv', uvb.ravel())
            AWAY[ob.name] = ~own
            continue
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(margin=0.004)
        bpy.ops.object.mode_set(mode='OBJECT')
    baked = {}
    ORM, NORMAL = {}, {}
    for ob in objs:
        size = max(64, int(tex * sizes.get(ob.name, 0.5)))
        m, nt, bsdf = M[ob.name]
        alb = bpy.data.images.new(ob.name + '_albedo', size, size, alpha=False)
        occ = bpy.data.images.new(ob.name + '_ao', size, size, alpha=False)
        node = nt.nodes.new('ShaderNodeTexImage')
        uvn = nt.nodes.new('ShaderNodeUVMap')
        uvn.uv_map = 'bake'
        nt.links.new(uvn.outputs['UV'], node.inputs['Vector'])
        nt.nodes.active = node
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        # metal shows no diffuse colour: bake its base colour through emission instead
        metal = METAL.get(ob.name, 0) > 0.5
        node.image = alb
        if metal:
            src = bsdf.inputs['Base Color'].links[0].from_socket if bsdf.inputs['Base Color'].is_linked else None
            em = nt.nodes.new('ShaderNodeEmission')
            if src is not None:
                nt.links.new(src, em.inputs['Color'])
            else:
                em.inputs['Color'].default_value = bsdf.inputs['Base Color'].default_value
            outn = nt.nodes['Material Output']
            old = outn.inputs['Surface'].links[0].from_socket
            nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
            bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
            nt.links.new(old, outn.inputs['Surface'])
        else:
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
        ao = np.clip(o[:, :1], 0, 1) ** 1.1 * 0.85 + 0.15
        a[:, :3] = a[:, :3] * ao
        a[:, 3] = 1
        img = bpy.data.images.new(ob.name, size, size, alpha=False)
        img.pixels.foreach_set(a.ravel())
        baked[ob.name] = img
        print(f'[bkit] baked {ob.name} at {size}')
        if pbr is True or (pbr and ob.name in pbr):
            psize = max(64, int(size * pbr_scale))
            if bsdf.inputs['Roughness'].is_linked:
                rimg = bpy.data.images.new(ob.name + '_rough', psize, psize, alpha=False, is_data=True)
                node.image = rimg
                scene.cycles.samples = 16
                bpy.ops.object.bake(type='ROUGHNESS', margin=6, use_clear=True)
                r = np.empty(psize * psize * 4, dtype=np.float32)
                rimg.pixels.foreach_get(r)
                r = r.reshape(-1, 4)
                orm = np.ones((psize * psize, 4), dtype=np.float32)
                orm[:, 1] = np.clip(r[:, 0], 0.04, 1)
                orm[:, 2] = METAL.get(ob.name, 0.0)
                oimg = bpy.data.images.new(ob.name + '_orm', psize, psize, alpha=False, is_data=True)
                oimg.pixels.foreach_set(orm.ravel())
                oimg.pack()     # a generated picture that is not packed can be regenerated blank
                ORM[ob.name] = oimg
                print(f'[bkit] baked {ob.name} roughness at {psize}')
            if bsdf.inputs['Normal'].is_linked:
                nimg = bpy.data.images.new(ob.name + '_normal', psize, psize, alpha=False, is_data=True)
                nimg.generated_color = (0.5, 0.5, 1.0, 1.0)
                node.image = nimg
                scene.cycles.samples = 16
                bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=6, use_clear=True)
                nimg.pack()
                NORMAL[ob.name] = nimg
                print(f'[bkit] baked {ob.name} normal at {psize}')
            scene.cycles.samples = 64
    for ob in objs:
        if ob.name in AWAY:
            me = ob.data
            uvb = np.empty(len(me.loops) * 2, dtype=np.float32)
            me.uv_layers['bake'].data.foreach_get('uv', uvb)
            uvb = uvb.reshape(-1, 2)
            uvb[AWAY[ob.name], 0] -= 2.0
            me.uv_layers['bake'].data.foreach_set('uv', uvb.ravel())
    for ob in objs:
        me = ob.data
        m = bpy.data.materials.new(ob.name + '_baked')
        m.use_nodes = True
        nt = m.node_tree
        bsdf = nt.nodes['Principled BSDF']
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = baked[ob.name]
        tinted = False
        if me.color_attributes.get('Col'):
            cc = np.empty(len(me.color_attributes['Col'].data) * 4, dtype=np.float32)
            me.color_attributes['Col'].data.foreach_get('color', cc)
            tinted = bool(cc.min() < 0.995)
            if not tinted:
                me.color_attributes.remove(me.color_attributes['Col'])
        if tinted:
            # vertex colour times the picture: the exporter writes it as COLOR_0
            me.color_attributes.active_color = me.color_attributes['Col']
            me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes['Col'])
            vc = nt.nodes.new('ShaderNodeVertexColor')
            vc.layer_name = 'Col'
            mx = nt.nodes.new('ShaderNodeMix')
            mx.data_type = 'RGBA'
            mx.blend_type = 'MULTIPLY'
            mx.inputs['Factor'].default_value = 1.0
            ins = [q for q in mx.inputs if q.type == 'RGBA']
            nt.links.new(t.outputs['Color'], ins[0])
            nt.links.new(vc.outputs['Color'], ins[1])
            nt.links.new([q for q in mx.outputs if q.type == 'RGBA'][0], bsdf.inputs['Base Color'])
        else:
            nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = ROUGH.get(ob.name, 0.8)
        bsdf.inputs['Metallic'].default_value = METAL.get(ob.name, 0.0)
        if ob.name in ORM:
            # the glTF exporter reads G as roughness and B as metal from one picture
            ot = nt.nodes.new('ShaderNodeTexImage')
            ot.image = ORM[ob.name]     # made Non-Color (is_data); renaming the colour space here would drop its pixels
            sep = nt.nodes.new('ShaderNodeSeparateColor')
            nt.links.new(ot.outputs['Color'], sep.inputs['Color'])
            nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
            nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
        if ob.name in NORMAL:
            nt_ = nt.nodes.new('ShaderNodeTexImage')
            nt_.image = NORMAL[ob.name]
            nm = nt.nodes.new('ShaderNodeNormalMap')
            nm.uv_map = 'bake'
            nm.inputs['Strength'].default_value = normal_strength
            nt.links.new(nt_.outputs['Color'], nm.inputs['Color'])
            nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
        me.materials.clear()
        me.materials.append(m)
        for uvl in list(me.uv_layers):
            if uvl.name != 'bake':
                me.uv_layers.remove(uvl)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=82, export_texcoords=True,
                              export_normals=True, export_materials='EXPORT',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=16, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)
    print('[bkit] wrote', out, os.path.getsize(os.path.abspath(out)) // 1024, 'KB')
    if preview:
        render_preview(preview, views, ground=ground, sun_energy=sun_energy, res=preview_res or (1600, 900), sun_rot=sun)
    return objs
