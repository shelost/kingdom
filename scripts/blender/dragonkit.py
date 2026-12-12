"""
The dragon-maker's kit shared by the gods' vehicles (five-dragon-chariot.py, banya-yongseon.py): tubes that
taper along a path, plates cut through with holes, studs and discs, and a dragon's head on its neck, all
gathered into bkit parts; and the materials the gods' gold, lacquer and enamelled scales are made of.

READING shared by both: the dragon is the Korean one of the Goguryeo tomb ceilings and the Baekje incense
burner, as the temple painters kept it: a long scaled neck, antler horns, a long snout with whiskers, a
mane of flames, the jaw open. Its colours are the five directions' (오방색).
"""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix
import bkit
from bkit import sweep, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, grid_surface

TAU = 2 * math.pi


def ttube(name, pts, radii, n=8, flat=1.0, ref=None, close_tip=True):
    """A tube along pts whose radius follows radii (a list, one per point), its section squashed by
    `flat` across the frame's second axis; frames are carried along the path (parallel transport)."""
    pts = [Vector(p) for p in pts]
    m = len(pts)
    ts = []
    for i in range(m):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, m - 1)]
        ts.append((b - a).normalized())
    r0 = Vector(ref) if ref is not None else Vector((0, 0, 1))
    if abs(r0.dot(ts[0])) > 0.95:
        r0 = Vector((1, 0, 0))
    u = (r0 - ts[0] * r0.dot(ts[0])).normalized()
    rings = []
    for i in range(m):
        if i:
            u = (u - ts[i] * u.dot(ts[i])).normalized()
        v = ts[i].cross(u).normalized()
        r = radii[i]
        rings.append([pts[i] + (u * math.cos(TAU * k / n) + v * math.sin(TAU * k / n) * flat) * r for k in range(n + 1)])
    grid_surface(name, rings)
    if close_tip:
        bm = part(name).bm
        tip = bm.verts.new(pts[-1] + ts[-1] * radii[-1] * 0.5)
        ring = [bm.verts.new(p) for p in rings[-1][:-1]]
        for k in range(n):
            bm.faces.new((ring[k], ring[(k + 1) % n], tip))


def curve_pts(ctrl, n):
    """n+1 points along a Catmull-Rom spline through ctrl."""
    P = [Vector(c) for c in ctrl]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    seg = len(P) - 3
    out = []
    for i in range(n + 1):
        t = i / n * seg
        k = min(int(t), seg - 1)
        u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return out


def add_mesh(name, me, xf=None, smooth=True):
    """Copy a mesh datablock into a part, each vertex through xf."""
    bm = part(name).bm
    vs = [bm.verts.new(xf(v.co) if xf else v.co.copy()) for v in me.vertices]
    faces = []
    for p in me.polygons:
        try:
            f = bm.faces.new([vs[i] for i in p.vertices])
            f.smooth = smooth
            faces.append(f)
        except ValueError:
            pass
    return faces


def plate(name, outline, holes, thick, xf, smooth=False, max_edge=None):
    """A flat plate cut through with holes (all [(s, v)] closed outlines), `thick` deep, filled by a 2D
    curve and bent into place by xf(s, v, w), w across the plate from -thick/2 to thick/2. A plate that
    bends (round a car, along a hull) wants max_edge: the fill's long thin triangles are cut until no
    edge runs further than that along s, so none spans the bend as a chord."""
    cu = bpy.data.curves.new('plate', 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = thick / 2
    for loop in [outline] + holes:
        sp = cu.splines.new('POLY')
        sp.points.add(len(loop) - 1)
        for i, (s, v) in enumerate(loop):
            sp.points[i].co = (s, v, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new('plate', cu)
    bkit.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    if max_edge:
        # cut the long edges of the fill (along s, so none spans the bend as a chord; and any edge longer
        # than twice that, so the faces stop being slivers), then even the triangles out on each face of
        # the slab: slivers bake with dark streaks (the light's rays start inside the plate)
        bm = bmesh.new()
        bm.from_mesh(me)
        for _ in range(5):
            long = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > max_edge
                    or (e.verts[0].co.xy - e.verts[1].co.xy).length > 2.5 * max_edge]
            if not long:
                break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=False)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3], quad_method='SHORT_EDGE', ngon_method='BEAUTY')
        bm.normal_update()
        caps = [f for f in bm.faces if abs(f.normal.z) > 0.99]
        inner = [e for e in bm.edges if not e.is_boundary and all(abs(g.normal.z) > 0.99 for g in e.link_faces)
                 and abs(e.link_faces[0].normal.z - e.link_faces[1].normal.z) < 0.01]
        bmesh.ops.beautify_fill(bm, faces=caps, edges=inner)
        bm.to_mesh(me)
        bm.free()
    faces = add_mesh(name, me, lambda c: xf(c.x, c.y, c.z), smooth)
    # the bend into place can mirror the slab: turn its faces out again
    bmesh.ops.recalc_face_normals(part(name).bm, faces=faces)
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    bpy.data.meshes.remove(me)


def cloud_window(cs, cv, w, h, n=28):
    """A ruyi cloud: three lobes over a flat foot."""
    out = []
    for i in range(n):
        a = TAU * i / n
        r = 1 + 0.2 * max(0.0, math.cos(3 * (a - math.pi / 2))) * (1 if math.sin(a) > -0.2 else 0)
        out.append((cs + math.cos(a) * w * r, cv + math.sin(a) * h * r))
    return out


def petal_hole(cs, cv, r, n=24, lobes=8):
    return [(cs + math.cos(TAU * i / n) * r * (1 + 0.12 * math.cos(lobes * TAU * i / n)), cv + math.sin(TAU * i / n) * r * (1 + 0.12 * math.cos(lobes * TAU * i / n))) for i in range(n)]


def stud(name, c, nrm, r, seg=6):
    """A domed stud on a surface: a half sphere pressed flat, looking along nrm."""
    nrm = Vector(nrm).normalized()
    q = nrm.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation(c) @ q @ Matrix.Diagonal((r, r, r * 0.55, 1))
    bm = part(name).bm
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=1.0, matrix=m, calc_uvs=True)
    for f in {f for v in res['verts'] for f in v.link_faces}:
        f.smooth = True


def disc(name, c, nrm, r, t, seg=32):
    nrm = Vector(nrm).normalized()
    q = nrm.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bm = part(name).bm
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=t, matrix=Matrix.Translation(c) @ q, calc_uvs=True)


def ellipsoid_into(bm, c, axes, radii, seg=16):
    """An ellipsoid into a bmesh: centre c, axes (three unit vectors), radii along them."""
    a, b, cc = (Vector(x) for x in axes)
    m = Matrix((
        (a.x * radii[0], b.x * radii[1], cc.x * radii[2], c[0]),
        (a.y * radii[0], b.y * radii[1], cc.y * radii[2], c[1]),
        (a.z * radii[0], b.z * radii[1], cc.z * radii[2], c[2]),
        (0, 0, 0, 1)))
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 2, radius=1.0, matrix=m)


def frame(F, U):
    F = Vector(F).normalized()
    S = Vector(U).cross(F).normalized()
    U = F.cross(S).normalized()
    return F, S, U


def dragon(body, mane, neck, rad, F, K, faces=5200, pearl=False, spines='gold', plates='gold', horn='horn', whisker='gold',
           teeth='ivory', tongue='tongue', eye='gem', pearl_part='pearl', lean=None, manes=13, relief=None,
           whiskers=True, mane_len=1.0):
    """A dragon's head on its neck. neck: points from the root to the back of the skull, rad: the neck's
    radius at each; F: the way the head looks; K: the head's length (m). The head and neck are one
    surface (swellings remeshed and smoothed, then cut down to about `faces`), in part `body`; the mane
    in part `mane`; horns, whiskers, spines, throat plates, teeth, tongue and eyes in their own parts.
    `lean` is the way the crest of spines leans (default: back, away from F). relief: carve the head out of
    a wall instead: horns, mane and whiskers that would reach back behind the head are pressed flat onto
    the wall's face, `relief` metres in front of the head's origin, as a sculptor would cut them."""
    up = Vector((0, 0, 1))
    neck = [Vector(p) for p in neck]
    m = len(neck) - 1
    O = neck[-1]
    F, S, U = frame(F, up)
    Fh = Vector((F.x, F.y, 0)).normalized()
    tmp = bmesh.new()
    rings = []
    t0 = (neck[1] - neck[0]).normalized()
    u = (Fh - t0 * Fh.dot(t0))
    if u.length < 1e-3:
        u = Vector((1, 0, 0)) - t0 * t0.x
    u.normalize()
    for i, p in enumerate(neck):
        t = (neck[min(i + 1, m)] - neck[max(i - 1, 0)]).normalized()
        u = (u - t * u.dot(t)).normalized()
        v = t.cross(u).normalized()
        rings.append([p + (u * math.cos(TAU * k / 16) + v * math.sin(TAU * k / 16)) * rad[i] for k in range(16)])
    vs = [[tmp.verts.new(q) for q in r] for r in rings]
    for j in range(m):
        for k in range(16):
            tmp.faces.new((vs[j][k], vs[j][(k + 1) % 16], vs[j + 1][(k + 1) % 16], vs[j + 1][k]))
    tmp.faces.new(vs[0])
    tmp.faces.new(list(reversed(vs[-1])))
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
    L = lambda f, s, u: O + F * f * K + S * s * K + U * u * K  # noqa: E731

    def flat(pts):
        if relief is None:
            return pts
        out = []
        for p in pts:
            d = (p - O).dot(F)
            out.append(p + F * (relief - d) if d < relief else p)
        return out
    E = lambda c, r, pitch=0.0: ellipsoid_into(tmp, L(*c), (F * math.cos(pitch) + U * math.sin(pitch), S, U * math.cos(pitch) - F * math.sin(pitch)), [x * K for x in r], 18)  # noqa: E731
    E((0.18, 0, 0.06), (0.3, 0.24, 0.22))                 # the skull
    E((0.62, 0, 0.06), (0.36, 0.15, 0.1), -0.06)          # the upper jaw
    E((0.98, 0, 0.1), (0.12, 0.15, 0.1))                  # the nose
    for s2 in (-1, 1):
        E((0.95, s2 * 0.08, 0.17), (0.07, 0.06, 0.06))    # nostrils
        E((0.42, s2 * 0.14, 0.2), (0.17, 0.07, 0.065), 0.15)   # brow ridges
        E((0.22, s2 * 0.2, -0.04), (0.17, 0.07, 0.12), -0.3)  # cheek frills
    E((0.55, 0, -0.2), (0.33, 0.12, 0.055), -0.42)        # the lower jaw, hanging open
    me0 = bpy.data.meshes.new('d')
    tmp.to_mesh(me0)
    tmp.free()
    ob = bpy.data.objects.new('d', me0)
    bkit.scene.collection.objects.link(ob)
    rm = ob.modifiers.new('remesh', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = 0.011 * K / 0.44
    sm = ob.modifiers.new('smooth', 'SMOOTH')
    sm.factor = 0.5
    sm.iterations = 4
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    dc = ob.modifiers.new('decimate', 'DECIMATE')
    dc.ratio = min(1.0, faces / max(1, len(me.polygons)))
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    add_mesh(body, me)
    bpy.data.objects.remove(ob)
    print(f'[dragon] {body} body faces {len(me.polygons)}')

    # the eyes: gems in the sockets under the brows
    for s2 in (-1, 1):
        stud(eye, L(0.4, s2 * 0.165, 0.12), S * s2 + F * 0.4 + U * 0.2, 0.055 * K, 10)
    # teeth along both jaws, fangs at the front
    for i in range(6):
        f = 0.42 + i * 0.09
        for s2 in (-1, 1):
            a = L(f, s2 * (0.1 - i * 0.008), -0.02)
            beam_between(teeth, a, a - U * K * (0.07 if i < 5 else 0.13), 0.018 * K, 0.002, 5)
            lj = L(f - 0.02, s2 * (0.08 - i * 0.007), -0.16 - (f - 0.55) * 0.45)   # on the lower jaw's top edge
            beam_between(teeth, lj, lj + (U * math.cos(0.42) + F * math.sin(0.42)) * K * (0.06 if i < 5 else 0.12), 0.016 * K, 0.002, 5)
    # the tongue, curling out over the lower jaw
    tg = curve_pts([L(0.3, 0, -0.1), L(0.6, 0, -0.16), L(0.9, 0, -0.22), L(1.08, 0, -0.14), L(1.12, 0, -0.04)], 14)
    ttube(tongue, tg, [K * 0.05 * (1 - 0.6 * i / 14) for i in range(15)], 8, flat=0.35, ref=U)
    # horns: antlers swept back and up, each with one tine
    for s2 in (-1, 1):
        hp = flat(curve_pts([L(0.12, s2 * 0.1, 0.22), L(-0.15, s2 * 0.18, 0.42), L(-0.45, s2 * 0.24, 0.55), L(-0.78, s2 * 0.26, 0.72)], 16))
        ttube(horn, hp, [K * (0.06 - 0.05 * i / 16) for i in range(17)], 6)
        tp = flat(curve_pts([hp[7], hp[7] + (U * 0.2 + S * s2 * 0.05) * K, hp[7] + (U * 0.32 - F * 0.04 + S * s2 * 0.08) * K], 6))
        ttube(horn, tp, [K * (0.03 - 0.025 * i / 6) for i in range(7)], 5)
    # whiskers from the nose, long and curling back
    for s2 in ((-1, 1) if whiskers else ()):
        wp = flat(curve_pts([L(0.96, s2 * 0.14, 0.04), L(0.9, s2 * 0.5, -0.1), L(0.5, s2 * 0.85, -0.3), L(0.0, s2 * 1.0, -0.15), L(-0.35, s2 * 0.95, 0.1), L(-0.45, s2 * 0.8, 0.25)], 20))
        ttube(whisker, wp, [K * (0.022 - 0.017 * i / 20) for i in range(21)], 5)
    # the mane: flames off the back of the head, and a beard under the jaw
    for j in range(manes):
        a = -1.25 + j * (2.5 / (manes - 1))
        for s2 in ((-1, 1) if j else (1,)):
            aa = a if s2 > 0 else -a
            d0 = U.copy() if j == 0 else (U * math.cos(aa) + S * math.sin(aa))
            root = L(0.05, 0, 0.0) + d0 * K * 0.2
            ln = K * (0.75 - 0.2 * abs(a)) * mane_len
            mp = flat(curve_pts([root, root + d0 * ln * 0.25 - F * ln * 0.3, root + d0 * ln * 0.6 - F * ln * 0.7, root + d0 * ln * 0.75 - F * ln * 1.05 + U * ln * 0.15], 12))
            ttube(mane, mp, [K * 0.08 * math.sin(math.pi * min(1, (i / 12) * 0.9 + 0.12)) + 0.002 for i in range(13)], 5, flat=0.3, ref=d0.cross(F))
    for i in range(5):
        a = (i - 2) * 0.35
        root = L(0.45 - i * 0.05, a * 0.1, -0.3)
        bp = curve_pts([root, root - U * K * 0.18 - F * K * 0.05, root - U * K * 0.32 - F * K * 0.22, root - U * K * 0.36 - F * K * 0.42], 10)
        ttube(mane, bp, [K * 0.05 * math.sin(math.pi * min(1, (j2 / 10) * 0.9 + 0.12)) + 0.002 for j2 in range(11)], 6, flat=0.35, ref=S)
    # a crest of spines down the back of the neck, and plates under its throat
    crest(neck, rad, spines, plates, K, lean if lean is not None else -Fh, start=2, stop=m - 4)
    if pearl:
        pc = L(0.78, 0, -0.12)
        r = 0.1 * K
        bm = part(pearl_part).bm
        res = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r, matrix=Matrix.Translation(pc))
        for f in {f for v in res['verts'] for f in v.link_faces}:
            f.smooth = True
        for k2 in range(7):
            a = TAU * k2 / 7
            d = (U * math.cos(a) + S * math.sin(a))
            fp = [pc + d * r * 1.2, pc + d * r * 1.9 - F * r * 0.8 + U * r * 0.4, pc + d * r * 2.3 - F * r * 1.9 + U * r * 1.0]
            ttube(spines or mane, fp, [r * 0.24, r * 0.16, 0.002], 5, flat=0.35, ref=F)
    return L, F, S, U


def crest(path, rad, spines, plates, K, lean, start=2, stop=None, step=2, size=1.0):
    """Spines along the back of a scaled body (leaning toward `lean`), and plates across its belly."""
    path = [Vector(p) for p in path]
    m = len(path) - 1
    stop = stop if stop is not None else m - 1
    lean = Vector(lean)
    for i in range(max(1, start), min(stop, m - 1), step):
        p = path[i]
        t = (path[i + 1] - path[i - 1]).normalized()
        back = (lean - t * lean.dot(t))
        if back.length < 1e-3:
            continue
        back.normalize()
        b0 = p + back * rad[i] * 0.85
        h = K * 0.16 * size * (0.5 + 0.5 * rad[i] / max(rad))
        if spines:
            ttube(spines, [b0, b0 + back * h * 0.6 - t * h * 0.25, b0 + back * h - t * h * 0.6], [K * 0.04 * size, K * 0.025 * size, 0.002], 5, flat=0.3, ref=t.cross(back))
        if plates:
            front = -back
            side = t.cross(front).normalized()
            arc = [p + (front * math.cos(q) + side * math.sin(q)) * rad[i] * 1.02 for q in [(-1 + 2 * mm / 8) * 0.9 for mm in range(9)]]
            w = 0.012 * K / 0.44 * size
            sweep(plates, arc, t, [(-w, -0.004), (w, -0.004), (w, 0.004), (-w, 0.004), (-w, -0.004)], smooth=False)


# ------------------------------------------------------------------ materials


def gold_mat(M, name, lo, hi, rough=0.28, hammer=1.0):
    """Gold sheet worked by the hammer: dimpled, a little dull in the hollows, bright on the edges."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, 22, 5, c), [(0.35, lo), (0.65, hi)])
    tarn = ramp(nt, noise(nt, 5, 6, c), [(0.58, (0, 0, 0)), (0.8, (1, 1, 1))])
    col = mix_rgb(nt, tarn, col, tuple(x * 0.62 for x in lo))
    col = mix_rgb(nt, edge_mask(nt, 0.008), col, tuple(min(1, x * 1.12) for x in hi))
    link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, tarn, rough, rough + 0.3)
    bkit.bump(nt, b, bkit.voronoi(nt, 90, c), 0.18 * hammer, 0.002)


def lacquer(M, name, lo, hi, under, rough=0.25, wear=0.6):
    """Lacquer over a darker ground, worn through at the edges."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    col = ramp(nt, noise(nt, 14, 4, c), [(0.3, lo), (0.7, hi)])
    em = edge_mask(nt, 0.012)
    col = mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', em, wear), col, under)
    link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, em, rough, rough + 0.25)


def scales(M, name, lo, hi, edge, rough=0.32, size=38):
    """Enamelled scales: cells of the dragon's colour, each paler at its heart, dark in the seams."""
    nt, b = make(M, name, rough)
    c = coord(nt)
    cells = bkit.voronoi(nt, size, c, 'F1', 'Distance')
    seams = bkit.voronoi(nt, size, c, 'DISTANCE_TO_EDGE', 'Distance')
    col = ramp(nt, cells, [(0.0, hi), (0.55, lo)])
    col = mix_rgb(nt, ramp(nt, seams, [(0.0, (1, 1, 1)), (0.08, (0, 0, 0))]), col, edge)
    col = mix_rgb(nt, ramp(nt, noise(nt, 3, 4, c), [(0.4, (0, 0, 0)), (0.75, (0.35, 0.35, 0.35))]), col, tuple(x * 0.7 for x in lo))
    link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, seams, rough + 0.25, rough)
    bkit.bump(nt, b, seams, 0.35, 0.004)


def mane_mat(M, name, lo, hi):
    nt, b = make(M, name, 0.5)
    col = ramp(nt, bkit.wave(nt, 40, 6, 3, coord(nt), 'X'), [(0.0, tuple(x * 0.6 for x in lo)), (1.0, hi)])
    link(nt, col, b.inputs['Base Color'])


def plain(M, name, lo, hi, rough=0.5, scale=20):
    nt, b = make(M, name, rough)
    link(nt, ramp(nt, noise(nt, scale, 3, coord(nt)), [(0.3, lo), (0.7, hi)]), b.inputs['Base Color'])


def small_parts(M):
    """Teeth, tongue, gem eyes and the pearl."""
    plain(M, 'ivory', (0.7, 0.66, 0.56), (0.86, 0.83, 0.74), 0.35, 30)
    plain(M, 'tongue', (0.42, 0.04, 0.06), (0.6, 0.09, 0.1), 0.4, 25)
    plain(M, 'gem', (0.5, 0.03, 0.02), (0.85, 0.12, 0.04), 0.08, 12)
    plain(M, 'pearl', (0.78, 0.8, 0.84), (0.95, 0.93, 0.9), 0.12, 8)
