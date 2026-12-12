"""
Helpers shared by the southern sites' models (cheomseongdae.py, jeongnimsa-pagoda.py, bunhwangsa-pagoda.py,
hwangnyongsa-pagoda.py, gaya-stilt-house.py, wolseong-hall.py): cut stones laid one by one with real joints,
each with its own tint, cheap chamfers instead of bkit's two-step bevel, and the stone, wood, tile and
plaster materials they share. Builds on bkit.py and changes nothing in it.

Each stone writes one random number into its faces' first UV layer ('UVMap', which bkit drops after the
bake). A material reads it back with stone_tint(nt) to give every stone its own shade.
"""
import math
import random
import bmesh
from mathutils import Vector, Matrix

import bkit
from bkit import part, make, link, noise, ramp, coord, mix_rgb, edge_mask

DROP = {}   # part name -> list of faces to delete after chamfering (hidden backs)


def _tint_faces(p, faces, tint):
    for f in faces:
        for l in f.loops:
            l[p.uv].uv = (tint, 0.5)


def hexa(name, c, tint=None, drop=()):
    """A six-sided stone from 8 corners: c[0..3] the bottom ring, c[4..7] the top ring above them, both
    counter-clockwise seen from above. `drop` names faces left out after the chamfer:
    'bottom', 'top', 's0'..'s3' (side k runs from corner k to k+1)."""
    p = part(name)
    bm = p.bm
    v = [bm.verts.new(Vector(q)) for q in c]
    fs = {
        'bottom': bm.faces.new((v[3], v[2], v[1], v[0])),
        'top': bm.faces.new((v[4], v[5], v[6], v[7])),
    }
    for k in range(4):
        k2 = (k + 1) % 4
        fs[f's{k}'] = bm.faces.new((v[k], v[k2], v[4 + k2], v[4 + k]))
    _tint_faces(p, fs.values(), random.random() if tint is None else tint)
    for d in drop:
        DROP.setdefault(name, []).append(fs[d])
    return fs


def block(name, cx, cy, cz, sx, sy, sz, rz=0.0, tint=None, drop=(), taper=0.0, top_shift=(0, 0)):
    """An upright cut stone, centred at (cx, cy, cz). `taper` narrows the top by that much on every side."""
    m = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z')
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    tx, ty = hx - taper, hy - taper
    ox, oy = top_shift
    c = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
         (-tx + ox, -ty + oy, hz), (tx + ox, -ty + oy, hz), (tx + ox, ty + oy, hz), (-tx + ox, ty + oy, hz)]
    return hexa(name, [m @ Vector(q) for q in c], tint, drop)


def ring_stone(name, z0, z1, r0, r1, a0, a1, depth, cols=2, tint=None, centre=(0, 0), keep_inner=False):
    """One stone of a round course: outer face curved (cols flat facets), from angle a0 to a1, radius r0 at
    the bottom and r1 at the top, `depth` thick."""
    p = part(name)
    bm = p.bm
    cx, cy = centre
    ob, ot = [], []
    for i in range(cols + 1):
        a = a0 + (a1 - a0) * i / cols
        ob.append(bm.verts.new((cx + r0 * math.cos(a), cy + r0 * math.sin(a), z0)))
        ot.append(bm.verts.new((cx + r1 * math.cos(a), cy + r1 * math.sin(a), z1)))
    ib = [bm.verts.new((cx + (r0 - depth) * math.cos(a), cy + (r0 - depth) * math.sin(a), z0)) for a in (a0, a1)]
    it = [bm.verts.new((cx + (r1 - depth) * math.cos(a), cy + (r1 - depth) * math.sin(a), z1)) for a in (a0, a1)]
    faces = []
    for i in range(cols):
        f = bm.faces.new((ob[i], ob[i + 1], ot[i + 1], ot[i]))
        f.smooth = True
        faces.append(f)
    faces.append(bm.faces.new(ot + [it[1], it[0]]))
    faces.append(bm.faces.new(list(reversed(ob)) + [ib[0], ib[1]]))
    faces.append(bm.faces.new((ib[0], ob[0], ot[0], it[0])))
    faces.append(bm.faces.new((ob[-1], ib[1], it[1], ot[-1])))
    inner = bm.faces.new((ib[1], ib[0], it[0], it[1]))
    faces.append(inner)
    _tint_faces(p, faces, random.random() if tint is None else tint)
    if not keep_inner:
        DROP.setdefault(name, []).append(inner)
    return faces


def ring_course(name, profile, inner, per_side=2, gap=0.008, tint=None, centre=(0, 0), sides=(0, 1, 2, 3)):
    """A square course of long stones, mitred at the corners: `profile` is the outer face from the bottom up
    as [(half width, z)], `inner` the half width of the hidden back. `per_side` stones on each side (a
    number, or a list of fractions)."""
    p = part(name)
    bm = p.bm
    fr = per_side if isinstance(per_side, (list, tuple)) else [1.0 / per_side] * per_side
    cuts = [0.0]
    for f in fr:
        cuts.append(cuts[-1] + f)
    pts = list(profile) + [(inner, profile[-1][1]), (inner, profile[0][1])]
    cx, cy = centre
    made = []
    for s in sides:
        m = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Z')
        for k in range(len(fr)):
            t0, t1 = cuts[k] * 2 - 1, cuts[k + 1] * 2 - 1
            ra, rb = [], []
            for (o, z) in pts:
                xa = t0 * o + (gap / 2)
                xb = t1 * o - (gap / 2)
                if k > 0:
                    xa = t0 * pts[0][0] + gap / 2
                if k < len(fr) - 1:
                    xb = t1 * pts[0][0] - gap / 2
                ra.append(bm.verts.new(m @ Vector((xa, -o, z))))
                rb.append(bm.verts.new(m @ Vector((xb, -o, z))))
            faces = [bm.faces.new(ra), bm.faces.new(list(reversed(rb)))]
            n = len(pts)
            for i in range(n):
                j = (i + 1) % n
                faces.append(bm.faces.new((ra[i], rb[i], rb[j], ra[j])))
            bmesh.ops.recalc_face_normals(bm, faces=faces)
            _tint_faces(p, faces, random.random() if tint is None else tint)
            made.append(faces)
    return made


def loft(name, sections, tint=None, drop_ends=False):
    """Stack rectangles [(z, x0, x1, y0, y1)] into one stone (a pillar that swells, a tapering block)."""
    p = part(name)
    bm = p.bm
    rings = [[bm.verts.new(q) for q in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))] for (z, x0, x1, y0, y1) in sections]
    faces = []
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            k2 = (k + 1) % 4
            faces.append(bm.faces.new((a[k], a[k2], b[k2], b[k])))
    if not drop_ends:
        faces.append(bm.faces.new(list(reversed(rings[0]))))
        faces.append(bm.faces.new(rings[-1]))
    _tint_faces(p, faces, random.random() if tint is None else tint)
    return faces


def slab(name, x0, x1, y0, y1, ztop, zbot, nx=4, ny=4, tint=None, smooth=False):
    """A stone slab over a rectangle whose top and underside follow functions of (x, y): roof stones
    with lifted corners."""
    p = part(name)
    bm = p.bm
    top = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, ztop(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny))) for i in range(nx + 1)] for j in range(ny + 1)]
    bot = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, zbot(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny))) for i in range(nx + 1)] for j in range(ny + 1)]
    faces = []
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((top[j][i], top[j][i + 1], top[j + 1][i + 1], top[j + 1][i]))
            f.smooth = smooth
            faces.append(f)
            f = bm.faces.new((bot[j][i], bot[j + 1][i], bot[j + 1][i + 1], bot[j][i + 1]))
            f.smooth = smooth
            faces.append(f)
    for i in range(nx):
        faces.append(bm.faces.new((bot[0][i], bot[0][i + 1], top[0][i + 1], top[0][i])))
        faces.append(bm.faces.new((bot[ny][i + 1], bot[ny][i], top[ny][i], top[ny][i + 1])))
    for j in range(ny):
        faces.append(bm.faces.new((bot[j + 1][0], bot[j][0], top[j][0], top[j + 1][0])))
        faces.append(bm.faces.new((bot[j][nx], bot[j + 1][nx], top[j + 1][nx], top[j][nx])))
    _tint_faces(p, faces, random.random() if tint is None else tint)
    return faces


def chamfer(name, width, angle=28.0, segments=1):
    """Cut every sharp edge of a part once (a mason's arris), then drop the faces marked hidden."""
    if name not in bkit.PARTS:
        return
    bm = bkit.PARTS[name].bm
    bm.normal_update()
    lim = math.radians(angle)
    dropped = set(DROP.get(name, []))
    edges = []
    for e in bm.edges:
        if len(e.link_faces) != 2:
            continue
        if e.link_faces[0] in dropped and e.link_faces[1] in dropped:
            continue
        try:
            if e.calc_face_angle() > lim:
                edges.append(e)
        except ValueError:
            pass
    if edges and width > 0:
        bmesh.ops.bevel(bm, geom=edges, offset=width, offset_type='OFFSET', segments=segments, profile=0.5,
                        affect='EDGES', clamp_overlap=True)
    alive = [f for f in DROP.get(name, []) if f.is_valid]
    if alive:
        bmesh.ops.delete(bm, geom=alive, context='FACES')
    DROP.pop(name, None)


def tris():
    n = 0
    for p in bkit.PARTS.values():
        n += sum(len(f.verts) - 2 for f in p.bm.faces)
    return n


# ------------------------------------------------------------------ materials


def stone_tint(nt):
    """The stone's own random number (0..1), written by hexa/block/ring_stone."""
    uv = nt.nodes.new('ShaderNodeUVMap')
    uv.uv_map = 'UVMap'
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, uv.outputs['UV'], sep.inputs[0])
    return sep.outputs['X']


def stretched(nt, scale, sx=1.0, sy=1.0, sz=1.0, detail=5.0):
    """Noise on object coordinates scaled per axis (sz small = streaks running down)."""
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (sx, sy, sz)
    link(nt, coord(nt), mp.inputs['Vector'])
    return noise(nt, scale, detail, mp.outputs['Vector'])


def math_node(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    for sock, val in ((n.inputs[0], a), (n.inputs[1], b)):
        if val is None:
            continue
        if isinstance(val, (int, float)):
            sock.default_value = val
        else:
            link(nt, val, sock)
    return n.outputs[0]


def granite(M, name, base=(0.46, 0.42, 0.355), rough=0.9, lichen=0.5, grime=(-0.3, 1.2), streaks=0.5, vary=0.2,
            warm=(0.50, 0.37, 0.24), dark=(0.10, 0.095, 0.085), edge=0.03, speck=0.4, crevice=0.55, relief=1.0,
            lichen_pale=(0.66, 0.65, 0.58)):
    """Dressed, weathered stone: each stone its own shade, cloudy mottling, a speckle of dark grains, warm
    iron staining in patches, rain streaks running down, lichen blotches, pale worn arrises, and splash
    grime near the ground. `relief` scales the pitted, tooled surface (a bump, baked to a normal map by
    finish(pbr=...)); roughness runs a little lower on the worn arrises and higher in lichen."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    lo = (base[0] * (1 - vary), base[1] * (1 - vary), base[2] * (1 - vary * 0.8))
    hi = (min(1, base[0] * (1 + vary)), min(1, base[1] * (1 + vary * 0.9)), min(1, base[2] * (1 + vary * 0.7)))
    col = ramp(nt, stone_tint(nt), [(0.0, lo), (0.5, base), (1.0, hi)])
    col = mix_rgb(nt, ramp(nt, noise(nt, 1.4, 8, c), [(0.38, (0, 0, 0)), (0.66, (0.5, 0.5, 0.5))]), col, tuple(x * 0.62 for x in base))
    col = mix_rgb(nt, ramp(nt, noise(nt, 3.1, 6, c), [(0.47, (0, 0, 0)), (0.66, (0.45, 0.45, 0.45))]), col, warm)
    if speck > 0:
        sp = ramp(nt, noise(nt, 95, 2, c, 0.85), [(0.50, (0.0, 0.0, 0.0)), (0.64, (speck, speck, speck))])
        col = mix_rgb(nt, sp, col, tuple(x * 0.5 for x in base))
        sp2 = ramp(nt, noise(nt, 140, 2, c, 0.85), [(0.55, (0.0, 0.0, 0.0)), (0.68, (speck * 0.7, speck * 0.7, speck * 0.7))])
        col = mix_rgb(nt, sp2, col, tuple(min(1, x * 1.5) for x in base))
    if streaks > 0:
        st = ramp(nt, stretched(nt, 3.0, 1.0, 1.0, 0.07, 6), [(0.46, (0, 0, 0)), (0.68, (streaks, streaks, streaks))])
        col = mix_rgb(nt, st, col, dark)
    if lichen > 0:
        li = ramp(nt, noise(nt, 4.5, 7, c), [(0.53, (0, 0, 0)), (0.66, (lichen, lichen, lichen))])
        col = mix_rgb(nt, li, col, (0.27, 0.28, 0.20))
        li2 = ramp(nt, noise(nt, 13, 5, c), [(0.61, (0, 0, 0)), (0.67, (lichen * 0.9, lichen * 0.9, lichen * 0.9))])
        col = mix_rgb(nt, li2, col, lichen_pale)
    if relief > 0:
        # (a baked bump keeps only a fraction of what it shows live: these strengths are set by test bakes)
        pit = noise(nt, 15, 4, c, 0.7)
        bkit.bump(nt, b, pit, strength=0.9 * relief, distance=0.12)
        swell = noise(nt, 4.0, 3, c, 0.5)
        bkit.bump(nt, b, swell, strength=0.6 * relief, distance=0.3)
        rf = mix_rgb(nt, edge_mask(nt, edge * 1.5), noise(nt, 6, 4, c), (0.0, 0.0, 0.0))
        bkit.rough_map(nt, b, rf, rough - 0.12, min(1.0, rough + 0.06))
    if edge > 0:
        col = mix_rgb(nt, edge_mask(nt, edge), col, tuple(min(1, x * 1.25) for x in base))
    if crevice > 0:
        col = mix_rgb(nt, crevice_mask(nt, 0.07, crevice), col, dark)
    if grime is not None:
        col = mix_rgb(nt, bkit.height_grime(nt, grime[0], grime[1]), tuple(x * 0.4 for x in base), col)
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def crevice_mask(nt, dist=0.07, strength=0.6):
    """Dirt that gathers in joints and inner corners: 0 on open faces, up to `strength` deep in a crevice."""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = dist
    inv = math_node(nt, 'SUBTRACT', 1.0, ao.outputs['AO'])
    mul = math_node(nt, 'MULTIPLY', inv, strength * 2.0)
    cl = nt.nodes.new('ShaderNodeClamp')
    cl.inputs['Max'].default_value = strength
    link(nt, mul, cl.inputs['Value'])
    return cl.outputs['Result']


def timber(M, name, lo, hi, rough=0.7, grain=1.0, edge=0.03, axis='z', worn=1.35):
    """Wood: grain running along `axis`, darker in the pores, paler on worn edges."""
    nt, b = make(M, name, rough)
    s = {'x': (0.06, 1, 1), 'y': (1, 0.06, 1), 'z': (1, 1, 0.06)}[axis]
    g = stretched(nt, 28, *s, detail=4)
    col = ramp(nt, g, [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, ramp(nt, noise(nt, 3, 5, coord(nt)), [(0.35, (0, 0, 0)), (0.75, (0.35 * grain, 0.35 * grain, 0.35 * grain))]), col, tuple(x * 0.6 for x in lo))
    if edge > 0:
        col = mix_rgb(nt, edge_mask(nt, edge), col, tuple(min(1, x * worn) for x in hi))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def fired_tile(M, name, base=(0.085, 0.082, 0.078), rough=0.72, moss=0.5):
    """Unglazed grey roof tile, fired in reduction: grey-black, lighter where rain has washed it, moss in
    the seams."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    col = ramp(nt, noise(nt, 2.5, 6, c), [(0.3, base), (0.7, tuple(x * 1.55 for x in base))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 26, 3, c), [(0.4, (0, 0, 0)), (0.7, (0.3, 0.3, 0.3))]), col, tuple(x * 2.0 for x in base))
    if moss > 0:
        col = mix_rgb(nt, ramp(nt, noise(nt, 9, 6, c), [(0.6, (0, 0, 0)), (0.78, (moss, moss, moss))]), col, (0.16, 0.18, 0.1))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def plaster(M, name, base=(0.72, 0.68, 0.58), rough=0.92, grime=None):
    """Lime or clay plaster: flat, a little cloudy, hairline stains."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.6, 7, c), [(0.3, tuple(x * 0.86 for x in base)), (0.7, base)])
    col = mix_rgb(nt, ramp(nt, stretched(nt, 5.0, 1, 1, 0.1, 5), [(0.55, (0, 0, 0)), (0.8, (0.4, 0.4, 0.4))]), col, tuple(x * 0.6 for x in base))
    if grime is not None:
        col = mix_rgb(nt, bkit.height_grime(nt, grime[0], grime[1]), tuple(x * 0.5 for x in base), col)
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def flat(M, name, colour, rough=0.9, metal=0.0):
    nt, b = make(M, name, rough, metal)
    b.inputs['Base Color'].default_value = (*colour, 1)
    return nt, b


def gilt(M, name, rough=0.32, wear=0.5):
    """Gilt bronze: gold over bronze, the gold rubbed thin on the edges and dulled green-brown in hollows."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, 6, 5, c), [(0.3, (0.83, 0.56, 0.18)), (0.7, (1.0, 0.76, 0.33))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 14, 6, c), [(0.55, (0, 0, 0)), (0.8, (wear, wear, wear))]), col, (0.36, 0.3, 0.16))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


# ------------------------------------------------------------------ hidden faces, unwrap, bake


def cull_hidden(dist=0.02, skip=()):
    """Delete faces that lie wholly inside a joint or under another stone: every sample on the face sees
    something within `dist` straight ahead. Such faces can never be seen, and unwrapped they would take
    most of the texture. Give stone-by-stone models a dark core behind the stones so the joints stay dark."""
    from mathutils.bvhtree import BVHTree
    verts, polys = [], []
    for p in bkit.PARTS.values():
        p.bm.verts.index_update()
        base = len(verts)
        verts.extend(v.co.copy() for v in p.bm.verts)
        polys.extend([base + v.index for v in f.verts] for f in p.bm.faces)
    tree = BVHTree.FromPolygons(verts, polys, all_triangles=False, epsilon=0.0)
    total = 0
    for name, p in bkit.PARTS.items():
        if name in skip:
            continue
        dead = []
        for f in p.bm.faces:
            n = f.normal
            if n.length < 0.5:
                continue
            c = f.calc_center_median()
            pts = [c] + [c + (v.co - c) * 0.82 for v in f.verts]
            hidden = True
            # a narrow strip (a chamfer down in a joint) is hidden if anything stands close in front of it
            longest = max(e.calc_length() for e in f.edges)
            reach = dist * 3 if f.calc_area() / max(longest, 1e-6) < 0.03 else dist
            for q in pts:
                hit = tree.ray_cast(q + n * 0.0008, n, reach)
                if hit[0] is None:
                    hidden = False
                    break
            if hidden:
                dead.append(f)
        if dead:
            bmesh.ops.delete(p.bm, geom=dead, context='FACES')
            total += len(dead)
    print(f'[sitekit] culled {total} hidden faces')


def _unwrap_stones(me, angle, big_at=500):
    """Unwrap each small connected piece (a stone) by flat projection along its main faces, so a stone's
    face and its chamfers share one island. Pieces of more than `big_at` faces (roof sheets, sweeps) are
    left selected for Blender's smart projection. Returns how many faces were left."""
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv['bake']
    bm.faces.ensure_lookup_table()
    seen = set()
    lim = math.cos(math.radians(angle))
    left = 0
    for f in bm.faces:
        f.select = False
    for seed in bm.faces:
        if seed.index in seen:
            continue
        comp = [seed]
        seen.add(seed.index)
        k = 0
        while k < len(comp):
            for e in comp[k].edges:
                for g in e.link_faces:
                    if g.index not in seen:
                        seen.add(g.index)
                        comp.append(g)
            k += 1
        if len(comp) > big_at:
            for g in comp:
                g.select = True
            left += len(comp)
            continue
        todo = sorted(comp, key=lambda g: -g.calc_area())
        done = set()
        for lead in todo:
            if lead.index in done:
                continue
            n = lead.normal.copy()
            # grow the group across edges, so two faces that look the same way but do not touch stay apart
            group = [lead]
            done.add(lead.index)
            k = 0
            while k < len(group):
                for e in group[k].edges:
                    for g in e.link_faces:
                        if g.index not in done and g.normal.dot(n) > lim:
                            done.add(g.index)
                            group.append(g)
                k += 1
            u = n.cross(Vector((0, 0, 1)))
            if u.length < 0.2:
                u = Vector((1, 0, 0))
            u.normalize()
            v = n.cross(u).normalized()
            for g in group:
                for l in g.loops:
                    l[uv].uv = (l.vert.co.dot(u), l.vert.co.dot(v))
    for e in bm.edges:
        e.select = all(g.select for g in e.link_faces) and len(e.link_faces) > 0
    for vtx in bm.verts:
        vtx.select = any(g.select for g in vtx.link_faces)
    bm.to_mesh(me)
    bm.free()
    return left


def finish(out, M, sizes, tex=2048, preview=None, quick=False, views=(), ao_distance=1.0, ground=0.0, sun_energy=2.6,
           angle=66.0, margin=0.002, ao_floor=0.15, quality=85, pbr=(), pbr_scale=0.5, normal_strength=1.0):
    """As bkit.finish, for models laid stone by stone: islands are cut only at edges sharper than `angle`
    (so a stone's face keeps its chamfers) and packed tight, with a margin that follows each texture's
    size. Bakes colour times ambient occlusion per part and writes a Draco glTF with WebP textures.

    pbr: part names whose material drives Roughness (bkit.rough_map) or Normal (bkit.bump): their
    roughness is baked into the glTF metallic-roughness picture and their relief into a tangent-space
    normal map, each at pbr_scale of the colour picture's size.

    The environment variable SK_FAST=1 renders the --quick previews small and noisy, for shape checks."""
    import bpy
    import os
    import numpy as np
    objs = bkit.objects(M)
    scene = bkit.scene
    print(f'[sitekit] {len(objs)} parts, {sum(len(o.data.polygons) for o in objs)} faces')
    bkit.cycles()
    scene.world.light_settings.distance = ao_distance
    try:
        scene.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    fast = os.environ.get('SK_FAST') == '1'
    if quick:
        bkit.render_preview(preview or 'preview.png', views, ground=ground, sun_energy=sun_energy,
                            res=(800, 450) if fast else (1600, 900), samples=12 if fast else 48)
        return objs
    for ob in objs:
        me = ob.data
        frac = sizes.get(ob.name, 0.5)
        me.uv_layers.new(name='bake')
        me.uv_layers.active = me.uv_layers['bake']
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        mg = min(0.02, margin / max(frac, 0.03))
        big = _unwrap_stones(me, angle)
        bpy.ops.object.mode_set(mode='EDIT')
        if big:
            bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.average_islands_scale()
        try:
            bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=mg, shape_method='AABB')
        except TypeError:
            bpy.ops.uv.pack_islands(margin=mg)
        bpy.ops.object.mode_set(mode='OBJECT')
    baked, ORM, NORMAL = {}, {}, {}
    for ob in objs:
        size = max(64, int(tex * sizes.get(ob.name, 0.5)))
        m, nt, bsdf = M[ob.name]
        px = max(1, int(round(min(0.02, margin / max(sizes.get(ob.name, 0.5), 0.03)) * size / 2)))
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
        metal = bkit.METAL.get(ob.name, 0) > 0.5
        node.image = alb
        scene.cycles.samples = 24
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
            bpy.ops.object.bake(type='EMIT', margin=px, use_clear=True)
            nt.links.new(old, outn.inputs['Surface'])
        else:
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=px, use_clear=True)
        node.image = occ
        scene.cycles.samples = 96
        bpy.ops.object.bake(type='AO', margin=px, use_clear=True)
        a = np.empty(size * size * 4, dtype=np.float32)
        o = np.empty(size * size * 4, dtype=np.float32)
        alb.pixels.foreach_get(a)
        occ.pixels.foreach_get(o)
        a = a.reshape(-1, 4)
        o = o.reshape(-1, 4)
        ao = np.clip(o[:, :1], 0, 1) ** 1.1 * (1 - ao_floor) + ao_floor
        a[:, :3] = a[:, :3] * ao
        a[:, 3] = 1
        img = bpy.data.images.new(ob.name, size, size, alpha=False)
        img.pixels.foreach_set(a.ravel())
        baked[ob.name] = img
        print(f'[sitekit] baked {ob.name} at {size}')
        if ob.name in pbr:
            psize = max(64, int(size * pbr_scale))
            ppx = max(1, px * psize // size)
            if bsdf.inputs['Roughness'].is_linked:
                rimg = bpy.data.images.new(ob.name + '_rough', psize, psize, alpha=False, is_data=True)
                node.image = rimg
                scene.cycles.samples = 8
                bpy.ops.object.bake(type='ROUGHNESS', margin=ppx, use_clear=True)
                r = np.empty(psize * psize * 4, dtype=np.float32)
                rimg.pixels.foreach_get(r)
                r = r.reshape(-1, 4)
                orm = np.ones((psize * psize, 4), dtype=np.float32)
                orm[:, 1] = np.clip(r[:, 0], 0.04, 1)
                orm[:, 2] = bkit.METAL.get(ob.name, 0.0)
                oimg = bpy.data.images.new(ob.name + '_orm', psize, psize, alpha=False, is_data=True)
                oimg.pixels.foreach_set(orm.ravel())
                # packed, or the exporter (which splits channels) reads an empty file and writes black
                oimg.pack()
                ORM[ob.name] = oimg
                print(f'[sitekit] baked {ob.name} roughness at {psize}')
            if bsdf.inputs['Normal'].is_linked:
                nimg = bpy.data.images.new(ob.name + '_normal', psize, psize, alpha=False, is_data=True)
                nimg.generated_color = (0.5, 0.5, 1.0, 1.0)
                node.image = nimg
                scene.cycles.samples = 8
                bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=ppx, use_clear=True)
                nimg.pack()
                NORMAL[ob.name] = nimg
                print(f'[sitekit] baked {ob.name} normal at {psize}')
    for ob in objs:
        me = ob.data
        m = bpy.data.materials.new(ob.name + '_baked')
        m.use_nodes = True
        nt = m.node_tree
        bsdf = nt.nodes['Principled BSDF']
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = baked[ob.name]
        nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = bkit.ROUGH.get(ob.name, 0.8)
        bsdf.inputs['Metallic'].default_value = bkit.METAL.get(ob.name, 0.0)
        if ob.name in ORM:
            # the glTF exporter reads G as roughness and B as metal from one picture
            ot = nt.nodes.new('ShaderNodeTexImage')
            ot.image = ORM[ob.name]
            ot.image.colorspace_settings.name = 'Non-Color'
            sep = nt.nodes.new('ShaderNodeSeparateColor')
            nt.links.new(ot.outputs['Color'], sep.inputs['Color'])
            nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
            nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
        if ob.name in NORMAL:
            tn = nt.nodes.new('ShaderNodeTexImage')
            tn.image = NORMAL[ob.name]
            tn.image.colorspace_settings.name = 'Non-Color'
            nm = nt.nodes.new('ShaderNodeNormalMap')
            nm.uv_map = 'bake'
            nm.inputs['Strength'].default_value = normal_strength
            nt.links.new(tn.outputs['Color'], nm.inputs['Color'])
            nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
        me.materials.clear()
        me.materials.append(m)
        for uvl in list(me.uv_layers):
            if uvl.name != 'bake':
                me.uv_layers.remove(uvl)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=quality, export_texcoords=True,
                              export_normals=True, export_materials='EXPORT',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=16, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)
    print('[sitekit] wrote', out, os.path.getsize(os.path.abspath(out)) // 1024, 'KB')
    if preview:
        bkit.render_preview(preview, views, ground=ground, sun_energy=sun_energy,
                            res=(800, 450) if fast else (1600, 900), samples=12 if fast else 48)
    return objs


# ------------------------------------------------------------------ soft forms and brick


def blob(name, m, c, r, seg=12, rings=8, tint=0.5):
    """An ellipsoid at c with radii r, under the matrix m: for carved, rounded stone (lions, reliefs)."""
    p = part(name)
    mm = m @ Matrix.Translation(Vector(c)) @ Matrix.Diagonal((r[0], r[1], r[2], 1))
    res = bmesh.ops.create_uvsphere(p.bm, u_segments=seg, v_segments=rings, radius=1.0, matrix=mm, calc_uvs=False)
    fs = {f for v in res['verts'] for f in v.link_faces}
    for f in fs:
        f.smooth = True
    _tint_faces(p, fs, tint)
    return fs


def brick(M, name, z0, row=0.075, width=0.36, c1=(0.105, 0.098, 0.09), c2=(0.2, 0.18, 0.155), mortar=(0.035, 0.032, 0.03), rough=0.88,
          lichen=0.5, joint=0.006):
    """Small cut stones laid like brick, as Bunhwangsa's andesite: rows `row` high counted up from z0, the
    bond running round the corners (the pattern follows x + y along the wall and z up it)."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, c, sep.inputs[0])
    u = math_node(nt, 'ADD', sep.outputs['X'], sep.outputs['Y'])
    v = math_node(nt, 'SUBTRACT', sep.outputs['Z'], z0)
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    link(nt, u, comb.inputs['X'])
    link(nt, v, comb.inputs['Y'])
    br = nt.nodes.new('ShaderNodeTexBrick')
    link(nt, comb.outputs['Vector'], br.inputs['Vector'])
    br.inputs['Color1'].default_value = (*c1, 1)
    br.inputs['Color2'].default_value = (*c2, 1)
    br.inputs['Mortar'].default_value = (*mortar, 1)
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Mortar Size'].default_value = joint
    br.inputs['Mortar Smooth'].default_value = 0.15
    br.inputs['Bias'].default_value = -0.15
    br.inputs['Brick Width'].default_value = width
    br.inputs['Row Height'].default_value = row
    col = br.outputs['Color']
    col = mix_rgb(nt, ramp(nt, noise(nt, 1.2, 8, c), [(0.38, (0, 0, 0)), (0.66, (0.55, 0.55, 0.55))]), col, tuple(x * 0.55 for x in c1))
    col = mix_rgb(nt, ramp(nt, noise(nt, 2.6, 6, c), [(0.5, (0, 0, 0)), (0.68, (0.4, 0.4, 0.4))]), col, (0.22, 0.15, 0.1))
    col = mix_rgb(nt, ramp(nt, stretched(nt, 2.5, 1.0, 1.0, 0.08, 6), [(0.5, (0, 0, 0)), (0.72, (0.35, 0.35, 0.35))]), col, (0.33, 0.31, 0.27))
    if lichen > 0:
        col = mix_rgb(nt, ramp(nt, noise(nt, 5.5, 7, c), [(0.55, (0, 0, 0)), (0.68, (lichen, lichen, lichen))]), col, (0.25, 0.27, 0.19))
        col = mix_rgb(nt, ramp(nt, noise(nt, 15, 5, c), [(0.62, (0, 0, 0)), (0.68, (lichen * 0.8, lichen * 0.8, lichen * 0.8))]), col, (0.5, 0.5, 0.44))
    col = mix_rgb(nt, edge_mask(nt, 0.02), col, tuple(min(1, x * 1.5) for x in c2))
    link(nt, col, b.inputs['Base Color'])
    # relief: the joints sunk, each block's face a little rough (baked to a normal map by finish(pbr=...))
    face = math_node(nt, 'SUBTRACT', 1.0, br.outputs['Fac'])
    bkit.bump(nt, b, face, strength=0.8, distance=0.15)
    bkit.bump(nt, b, noise(nt, 30, 4, c, 0.7), strength=0.6, distance=0.1)
    bkit.rough_map(nt, b, noise(nt, 5, 4, c), rough - 0.1, min(1.0, rough + 0.06))
    return nt, b
