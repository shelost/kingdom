"""
Helpers for the everyday props of the house, the table, the yard and the workshop
(scripts/blender/<id>.py of the `props` category: stove, siru, cauldron, jars, mortar, quern, lamp...).
It sits on bkit: geometry gathered per material, then bkit.finish bakes and exports.

    vessel()   a thrown pot from its outer profile, with a wall, a rounded lip and an inside
    cut()      a boolean difference on one part (steam holes, a stove's pot hole, a mortar's hollow)
    clay(), bronze(), gilt(), lacquer(), stone()  the materials these things are made of

Profiles are [(radius, height)] from the foot up, in metres.
"""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix

import bkit
from bkit import part, make, link, noise, ramp, coord, mix_rgb, math_node, rough_map, bump, height_grime, edge_mask, scaled, voronoi


# ------------------------------------------------------------------ rendering on the CPU
# On the author's Mac several sessions run Blender at once and a Cycles render can wait forever for the
# shared GPU. These props are small, so with PROP_CPU=1 (the default here) bkit's Cycles set-up renders
# and bakes on the CPU instead.
import os as _os
_gpu_cycles = bkit.cycles


def _cpu_cycles(samples=64):
    if _os.environ.get('PROP_CPU', '1') != '1':
        return _gpu_cycles(samples)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
    sc.world = world


bkit.cycles = _cpu_cycles


# ------------------------------------------------------------------ geometry


def vessel(name, outer, wall, x=0.0, y=0.0, z=0.0, seg=40, lip=None, closed=False, floor=None):
    """A pot thrown on the wheel: `outer` from the foot's centre (r 0) up to the rim. The inside follows
    the outside `wall` in, and the lip rounds over between them. closed=True leaves no mouth (a lid).
    floor='<part>' leaves the floor out of `name` and makes it a separate flat disc in that part (to pierce)."""
    prof = list(outer)
    if floor:
        r0, h0 = prof[0]
        rt, ht = prof[-1]
        lip = lip if lip is not None else wall * 0.5
        n = len(prof)
        inner = []
        for i in range(n - 1, 0, -1):
            r, h = prof[i]
            ra, ha = prof[max(i - 1, 0)]
            rb, hb = prof[min(i + 1, n - 1)]
            ln = math.hypot(rb - ra, hb - ha) or 1.0
            ri, hi = r - (hb - ha) / ln * wall, h + (rb - ra) / ln * wall
            if hi > h0 + wall * 1.2:
                inner.append((ri, hi))
        rib = inner[-1][0] if inner else r0 - wall
        full = prof[:-1] + [(rt, ht), (rt - wall * 0.5, ht + lip)] + inner + [(rib - wall * 0.3, h0 + wall)]
        revolve(name, full, x, y, z, seg)
        revolve(floor, [(0.0002, h0), (r0, h0), (rib - wall * 0.3, h0 + wall), (0.0002, h0 + wall)], x, y, z, seg, closed=True)
        return
    if prof[0][0] > 0.0005:
        prof.insert(0, (0.0, prof[0][1]))
    if closed:
        prof.append((0.0, prof[-1][1]))
        return bkit.lathe(name, [(max(r, 0.0002), h) for r, h in prof], x, y, z, seg)
    rt, ht = prof[-1]
    lip = lip if lip is not None else wall * 0.5
    inner = []
    n = len(prof)
    for i in range(n - 1, 0, -1):
        r, h = prof[i]
        # the inside is the outside moved in along its normal, roughly
        r0, h0 = prof[max(i - 1, 0)]
        r1, h1 = prof[min(i + 1, n - 1)]
        tr, th = r1 - r0, h1 - h0
        ln = math.hypot(tr, th) or 1.0
        nr, nh = th / ln, -tr / ln
        ri, hi = r - nr * wall, h - nh * wall
        if ri < 0.0005 or hi < prof[0][1] + wall * 0.9:
            continue
        inner.append((ri, hi))
    full = prof[:-1] + [(rt, ht), (rt - wall * 0.5, ht + lip)] + inner + [(0.0002, prof[0][1] + wall)]
    full[0] = (0.0002, full[0][1])
    return bkit.lathe(name, full, x, y, z, seg)


def revolve(name, profile, x=0.0, y=0.0, z=0.0, seg=40, closed=False):
    """Revolve [(radius, height)] about a vertical axis, with no caps (a flange, a rim, a band).
    closed=True joins the last point back to the first (a ring of any section)."""
    p = part(name)
    bm = p.bm
    uv = p.uv
    rings = [[bm.verts.new((x + r * math.cos(2 * math.pi * i / seg), y + r * math.sin(2 * math.pi * i / seg), z + h)) for i in range(seg)] for (r, h) in profile]
    if closed:
        rings.append(rings[0])
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            for k, l in enumerate(f.loops):
                l[uv].uv = ((i + (1 if k in (1, 2) else 0)) / seg, (j + (1 if k >= 2 else 0)) / len(rings))
    return rings


def ring_band(name, r, h, z, thick, x=0.0, y=0.0, seg=40):
    """A raised band round a pot's body (a flange, a cordon): a small rounded ring."""
    prof = [(r, z - h / 2), (r + thick, z - h / 4), (r + thick, z + h / 4), (r, z + h / 2)]
    p = part(name)
    bm = p.bm
    rings = []
    for (rr, hh) in prof:
        rings.append([bm.verts.new((x + rr * math.cos(2 * math.pi * i / seg), y + rr * math.sin(2 * math.pi * i / seg), hh)) for i in range(seg)])
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True


def handle_loop(name, a, b, out, r=0.008, seg=10, n=12):
    """A loop handle from a to b bowing out along `out` (a strap or ring handle on a pot)."""
    a, b, o = Vector(a), Vector(b), Vector(out)
    path = []
    for i in range(n + 1):
        t = i / n
        path.append(a.lerp(b, t) + o * math.sin(math.pi * t))
    prof = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg + 1)]
    side = (b - a).cross(o).normalized()
    return bkit.sweep(name, path, side, prof, caps=True)


def tube(name, path, r, seg=10, caps=True):
    """A round rod along a path of points (wire, rope, a bent handle)."""
    path = [Vector(p) for p in path]
    prof = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg + 1)]

    def lat(i):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        return t.cross(up)
    return bkit.sweep(name, path, lat, prof, caps=caps)


def _bm_object(bm, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def cut(name, build_cutters, solver='EXACT'):
    """Subtract shapes from a part. build_cutters(bm) adds the cutting solids to a fresh bmesh."""
    p = part(name)
    target = _bm_object(p.bm, '_cut_target')
    cb = bmesh.new()
    build_cutters(cb)
    cutter = _bm_object(cb, '_cut_tool')
    cb.free()
    mod = target.modifiers.new('cut', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    mod.solver = solver
    dg = bpy.context.evaluated_depsgraph_get()
    ev = target.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    p.bm.free()
    p.bm = bmesh.new()
    p.bm.from_mesh(me)
    p.uv = p.bm.loops.layers.uv.get('UVMap') or p.bm.loops.layers.uv.new('UVMap')
    for f in p.bm.faces:
        if abs(f.normal.z) < 0.95:
            f.smooth = True
    for ob in (target, cutter):
        bpy.data.objects.remove(ob)


def cutter_cyl(bm, x, y, z0, z1, r, seg=16, rx=0.0, ry=0.0, rz=0.0):
    h = z1 - z0
    m = Matrix.Translation((x, y, (z0 + z1) / 2)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h, matrix=m)


def cutter_box(bm, cx, cy, cz, sx, sy, sz, rz=0.0):
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1)))


def cutter_lathe(bm, profile, x=0.0, y=0.0, z=0.0, seg=32):
    """A closed solid of revolution for cutting (a mortar's bowl)."""
    rings = []
    for (r, h) in profile:
        rings.append([bm.verts.new((x + max(r, 0.0003) * math.cos(2 * math.pi * i / seg), y + max(r, 0.0003) * math.sin(2 * math.pi * i / seg), z + h)) for i in range(seg)])
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


# ------------------------------------------------------------------ materials

CLAY = {
    # hard grey stoneware of Silla and Gaya, fired in tunnel kilns: blue-grey, ash flecks, a dull sheen
    'grey': ((0.1, 0.105, 0.11), (0.2, 0.205, 0.21), (0.6, 0.8)),
    # Goguryeo's fine earthenware: yellow-brown or grey-brown, polished smooth before firing
    'buff': ((0.3, 0.22, 0.13), (0.48, 0.37, 0.24), (0.55, 0.75)),
    # soft reddish earthenware of the common house, the oxidised kiln of the yard
    'red': ((0.3, 0.14, 0.08), (0.48, 0.26, 0.15), (0.8, 0.95)),
    # Baekje's burnished black (흑색마연)
    'black': ((0.04, 0.038, 0.036), (0.1, 0.095, 0.09), (0.3, 0.5)),
}


def clay(M, name, kind='grey', soot=None, ash=0.0, burnish=0.0, soot_strength=1.0):
    """Fired clay. soot=(z0, z1) blackens the pot from z0 (black) to z1 (clean), as a cooking pot is.
    ash puts the green-brown flecks of natural ash glaze on the shoulder (a stoneware jar's)."""
    lo, hi, rough = CLAY[kind]
    nt, b = make(M, name, (rough[0] + rough[1]) / 2)
    c = coord(nt)
    col = ramp(nt, noise(nt, 3.0, 6, c), [(0.3, lo), (0.7, hi)])
    # the potter's throwing rings show as faint bands round the body
    rings = bkit.wave(nt, 38.0, 3.0, 2.0, c, direction='Z')
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', rings, 0.06), col, tuple(x * 0.7 for x in lo))
    grit = ramp(nt, noise(nt, 90, 4, c), [(0.55, (0, 0, 0)), (0.72, (1, 1, 1))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', grit, 0.35), col, tuple(min(1, x * 1.5) for x in hi))
    if ash:
        fl = ramp(nt, noise(nt, 22, 6, c, 0.75), [(0.58, (0, 0, 0)), (0.7, (ash, ash, ash))])
        fl = math_node(nt, 'MULTIPLY', fl, height_grime(nt, 0.0, 0.6))
        col = mix_rgb(nt, fl, col, (0.2, 0.21, 0.1))
    if soot:
        s = height_grime(nt, soot[0], soot[1])
        s = math_node(nt, 'ADD', s, math_node(nt, 'MULTIPLY', noise(nt, 6, 5, c), 0.35))
        k = soot_strength
        col = mix_rgb(nt, ramp(nt, s, [(0.25, (k, k, k)), (0.85, (0, 0, 0))]), col, (0.02, 0.018, 0.016))
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', edge_mask(nt, 0.01), 0.35), col, tuple(min(1, x * 1.35) for x in hi))
    link(nt, col, b.inputs['Base Color'])
    r = rough_map(nt, b, noise(nt, 12, 5, c), rough[0] - burnish * 0.2, rough[1] - burnish * 0.2)
    return nt, b


def bronze(M, name, patina=0.35, bright=False):
    """Cast bronze: warm brown-gold, green patina sunk in the hollows (bright=True: newly polished)."""
    nt, b = make(M, name, 0.35, 1.0)
    c = coord(nt)
    base = (0.72, 0.5, 0.28) if bright else (0.5, 0.36, 0.2)
    col = ramp(nt, noise(nt, 30, 6, c), [(0.3, tuple(x * 0.8 for x in base)), (0.7, base)])
    if patina:
        pt = ramp(nt, noise(nt, 9, 7, c, 0.7), [(0.6 - patina * 0.25, (0, 0, 0)), (0.75, (1, 1, 1))])
        pt = math_node(nt, 'MULTIPLY', pt, math_node(nt, 'SUBTRACT', 1.0, edge_mask(nt, 0.006)))
        col = mix_rgb(nt, pt, col, (0.16, 0.3, 0.22))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, 18, 5, c), 0.22 if bright else 0.35, 0.5 if bright else 0.7)
    bump(nt, b, noise(nt, 60, 5, c), 0.15, 0.001)
    return nt, b


def gilt(M, name, wear=0.4):
    """Gilt bronze: mercury gilding over bronze, rubbed through to the brown metal on the high places."""
    nt, b = make(M, name, 0.3, 1.0)
    c = coord(nt)
    gold = ramp(nt, noise(nt, 80, 5, c), [(0.35, (0.86, 0.62, 0.27)), (0.65, (1.0, 0.76, 0.36))])
    w = math_node(nt, 'MULTIPLY', ramp(nt, noise(nt, 14, 6, c, 0.7), [(0.62 - wear * 0.3, (0, 0, 0)), (0.75, (1, 1, 1))]), 1.0)
    w = math_node(nt, 'MAXIMUM', w, math_node(nt, 'MULTIPLY', edge_mask(nt, 0.004), wear))
    col = mix_rgb(nt, w, gold, (0.36, 0.24, 0.13))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, w, 0.25, 0.55)
    bump(nt, b, noise(nt, 120, 4, c), 0.12, 0.0006)
    return nt, b


def lacquer(M, name, colour=(0.02, 0.016, 0.014), sheen=(0.22, 0.32)):
    """Lacquer over wood: deep colour, a soft gloss, the cloth and the grain faint under it, rubbed at the edges."""
    nt, b = make(M, name, sum(sheen) / 2)
    c = coord(nt)
    col = ramp(nt, noise(nt, 5, 5, c), [(0.3, tuple(x * 0.85 for x in colour)), (0.7, tuple(min(1, x * 1.2 + 0.005) for x in colour))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', edge_mask(nt, 0.005), 0.55), col, tuple(min(1, x * 1.8 + 0.04) for x in colour))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, 20, 5, c), sheen[0], sheen[1])
    bump(nt, b, noise(nt, 2.5, 4, scaled(nt, c, 9, 0.6, 9)), 0.08, 0.002)
    return nt, b


def stone(M, name, tint=(0.36, 0.34, 0.31), rough=(0.78, 0.95), scale=1.0):
    """Granite worked with a pick: speckled, rough, darker in the hollows; no courses (one block)."""
    nt, b = make(M, name, (rough[0] + rough[1]) / 2)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.5 * scale, 5, c), [(0.3, tuple(t * 0.8 for t in tint)), (0.7, tint)])
    sp = ramp(nt, noise(nt, 160 * scale, 3, c), [(0.4, (0, 0, 0)), (0.62, (1, 1, 1))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', sp, 0.5), col, tuple(t * 0.35 for t in tint))
    sp2 = ramp(nt, noise(nt, 210 * scale, 3, c), [(0.6, (0, 0, 0)), (0.7, (1, 1, 1))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', sp2, 0.6), col, tuple(min(1, t * 1.6) for t in tint))
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', edge_mask(nt, 0.02), 0.3), col, tuple(min(1, t * 1.3) for t in tint))
    link(nt, col, b.inputs['Base Color'])
    pick = noise(nt, 40 * scale, 6, c, 0.7)
    rough_map(nt, b, pick, rough[0], rough[1])
    bump(nt, b, pick, 0.5, 0.004)
    bump(nt, b, noise(nt, 6 * scale, 5, c), 0.4, 0.01)
    return nt, b


def straw(M, name, lo=(0.32, 0.25, 0.12), hi=(0.6, 0.5, 0.28)):
    """Rice straw or hemp rope: fibres along local Z."""
    nt, b = make(M, name, 0.9)
    c = coord(nt)
    f = noise(nt, 4.0, 6, scaled(nt, c, 60, 60, 2), 0.6)
    link(nt, ramp(nt, f, [(0.3, lo), (0.7, hi)]), b.inputs['Base Color'])
    rough_map(nt, b, f, 0.85, 1.0)
    bump(nt, b, f, 0.5, 0.003)
    return nt, b


def preview_jpg(png, jpg, width=1200):
    """The preview PNG bkit renders, as a small JPEG for scripts/blender/previews/props/."""
    import subprocess
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '70', '-Z', str(width), png, '--out', jpg], check=False, capture_output=True)


# ------------------------------------------------------------------ the hearth set, shared by siru.py, iron-cauldron.py and goguryeo-stove.py


def siru_parts(name, x=0.0, y=0.0, z=0.0, s=1.0, kind='goguryeo'):
    """A siru (시루), the steamer: a wide open pot whose flat floor is pierced with steam holes, two handles
    at the sides. kind 'goguryeo': tall, flat-bottomed, horizontal strap handles (띠고리), many round holes.
    kind 'south' (Silla, Baekje): a wider bowl, bull-horn handles (우각형 손잡이), one hole in the middle and a ring
    of holes round it. z is its foot. Returns the rim height."""
    if kind == 'goguryeo':
        H, R0, R1 = 0.34 * s, 0.11 * s, 0.205 * s
        prof = [(R0, 0), (R0 + 0.01 * s, 0.03 * s), (R0 + 0.05 * s, 0.12 * s), (R1 - 0.02 * s, 0.26 * s), (R1, H - 0.03 * s), (R1 + 0.012 * s, H)]
    else:
        H, R0, R1 = 0.3 * s, 0.085 * s, 0.19 * s
        prof = [(R0, 0), (R0 + 0.015 * s, 0.02 * s), (R0 + 0.07 * s, 0.1 * s), (R1 - 0.01 * s, 0.22 * s), (R1, H - 0.02 * s), (R1 + 0.014 * s, H)]
    wall = 0.009 * s
    vessel(name, prof, wall, x, y, z, seg=48, floor=name + 'Floor')

    def holes(bm):
        if kind == 'goguryeo':
            pts = [(0, 0)] + [(0.045 * s * math.cos(a * math.pi / 3), 0.045 * s * math.sin(a * math.pi / 3)) for a in range(6)] + \
                  [(0.085 * s * math.cos(a * math.pi / 6 + 0.26), 0.085 * s * math.sin(a * math.pi / 6 + 0.26)) for a in range(12)]
            for (u, v) in pts:
                cutter_cyl(bm, x + u, y + v, z - 0.02, z + wall * 2.2, 0.0085 * s, 10)
        else:
            cutter_cyl(bm, x, y, z - 0.02, z + wall * 2.2, 0.018 * s, 16)
            for a in range(8):
                ang = a * math.pi / 4
                cutter_cyl(bm, x + 0.052 * s * math.cos(ang), y + 0.052 * s * math.sin(ang), z - 0.02, z + wall * 2.2, 0.011 * s, 10)
    cut(name + 'Floor', holes)
    # handles on the two sides, a little above the middle of the body
    hz = z + 0.19 * s
    zr = (hz - z)
    rr = next(r0 + (r1 - r0) * (zr - h0) / (h1 - h0) for (r0, h0), (r1, h1) in zip(prof, prof[1:]) if h0 <= zr <= h1)
    for sx in (-1, 1):
        if kind == 'goguryeo':
            # a flat strap bent out from the body: the Goguryeo band handle
            a = Vector((x + sx * (rr - 0.004 * s), y - 0.05 * s, hz))
            b = Vector((x + sx * (rr - 0.004 * s), y + 0.05 * s, hz))
            path = [a.lerp(b, t / 10) * 1.0 + Vector((sx * 0.04 * s * math.sin(math.pi * t / 10), 0, 0)) for t in range(11)]
            bkit.sweep(name, path, (0, 0, 1), [(-0.02 * s, -0.006 * s), (0.02 * s, -0.006 * s), (0.02 * s, 0.006 * s), (-0.02 * s, 0.006 * s), (-0.02 * s, -0.006 * s)], caps=True)
        else:
            # a bull-horn handle (우각형 파수): a thick tapering horn out from the side, curving up at its tip
            pts = []
            for i in range(11):
                t = i / 10
                pts.append(Vector((x + sx * (rr - 0.015 * s + 0.06 * s * math.sin(t * 1.35)), y, hz + 0.05 * s * t ** 2.0)))
            prof_r = [0.03 * s * (1 - 0.55 * (i / 10) ** 0.8) for i in range(11)]
            seg = 12
            bm = part(name).bm
            rings = []
            for i, c0 in enumerate(pts):
                t = (pts[min(i + 1, 10)] - pts[max(i - 1, 0)]).normalized()
                u = t.cross(Vector((0, 1, 0))).normalized()
                w = t.cross(u).normalized()
                rings.append([bm.verts.new(c0 + (u * math.cos(2 * math.pi * k / seg) * 0.85 + w * math.sin(2 * math.pi * k / seg)) * prof_r[i]) for k in range(seg)])
            for i in range(10):
                for k in range(seg):
                    k2 = (k + 1) % seg
                    f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
                    f.smooth = True
            tip = bm.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * prof_r[-1] * 0.8)
            for k in range(seg):
                bm.faces.new((rings[-1][k], rings[-1][(k + 1) % seg], tip))
            bmesh.ops.recalc_face_normals(bm, faces=list({f for r_ in rings for v in r_ for f in v.link_faces}))
    return z + H


def cauldron_parts(name, x=0.0, y=0.0, z=0.0, s=1.0):
    """The iron cauldron (솥, 鐵釜): a round-bottomed body cast in iron, a short upright mouth, and a wide flat
    flange (전) round the shoulder, which is what rests on the rim of the stove's pot hole. z is the
    bottom of the body. Returns (flange height, mouth height, flange radius)."""
    prof = [(0.0, 0.0), (0.05 * s, 0.006 * s), (0.11 * s, 0.035 * s), (0.15 * s, 0.085 * s), (0.162 * s, 0.13 * s), (0.155 * s, 0.165 * s),
            (0.125 * s, 0.19 * s), (0.118 * s, 0.205 * s), (0.122 * s, 0.235 * s)]
    vessel(name, prof, 0.007 * s, x, y, z, seg=48)
    fz = z + 0.158 * s
    fr = 0.215 * s
    revolve(name, [(0.154 * s, fz - 0.006 * s), (fr, fz - 0.003 * s), (fr + 0.002 * s, fz), (fr, fz + 0.004 * s), (0.152 * s, fz + 0.006 * s)], x, y, 0.0, seg=48)
    return fz, z + 0.235 * s, fr


def combed_waves(nt, cx, cy, z0, z1, rows=3, k=14, amp=0.006, width=0.0016, lines=4, gap=0.0035):
    """A mask (1 in the grooves) of the combed wave bands (파상문) cut round a pot's neck or shoulder between
    z0 and z1: `rows` bands, each `lines` grooves drawn at once by a comb, waving k times round the pot."""
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, tc.outputs['Object'], sep.inputs[0])
    xx = math_node(nt, 'SUBTRACT', sep.outputs['X'], cx)
    yy = math_node(nt, 'SUBTRACT', sep.outputs['Y'], cy)
    ang = math_node(nt, 'ARCTAN2', yy, xx)
    wv = math_node(nt, 'MULTIPLY', math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', ang, float(k))), amp)
    zrel = math_node(nt, 'SUBTRACT', sep.outputs['Z'], wv)
    out = None
    band = (z1 - z0) / rows
    for r in range(rows):
        for l in range(lines):
            zc = z0 + band * (r + 0.5) + (l - (lines - 1) / 2) * gap
            d = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', zrel, zc))
            m = math_node(nt, 'LESS_THAN', d, width / 2)
            out = m if out is None else math_node(nt, 'MAXIMUM', out, m)
    return out


def ring_lines(nt, zs, width=0.0015, centre=None, rmin=0.0):
    """A mask of horizontal incised lines round a pot at the heights zs; with centre=(x, y) and rmin, only
    outside that radius (on the outer wall, not the inside)."""
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, tc.outputs['Object'], sep.inputs[0])
    out = None
    if centre is not None:
        dx = math_node(nt, 'SUBTRACT', sep.outputs['X'], centre[0])
        dy = math_node(nt, 'SUBTRACT', sep.outputs['Y'], centre[1])
        rad = math_node(nt, 'SQRT', math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', dx, dx), math_node(nt, 'MULTIPLY', dy, dy)))
        out = None
        gate = math_node(nt, 'GREATER_THAN', rad, rmin)
    else:
        gate = None
    for zc in zs:
        m = math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', sep.outputs['Z'], zc)), width / 2)
        out = m if out is None else math_node(nt, 'MAXIMUM', out, m)
    return out if gate is None else math_node(nt, 'MULTIPLY', out, gate)


def incise(nt, b, mask, dark=(0.05, 0.05, 0.055), depth=0.6):
    """Cut a mask into a clay material: darker in the groove, and sunk in the relief."""
    col_in = b.inputs['Base Color'].links[0].from_socket
    link(nt, mix_rgb(nt, mask, col_in, dark), b.inputs['Base Color'])
