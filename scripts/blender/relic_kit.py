"""
Helpers shared by the relic models (builder 4): sheet-gold work cut from flat plate, punched dots,
spangles hung on wire, comma-shaped jade (gogok), and the gold, jade, iron and gilt-bronze materials.
Everything here sits on top of bkit.py and changes nothing in it.

Sheet work is laid out in a local frame (u right, v up, w out of the face) and placed by a 4x4 matrix.
"""
import math
import random
import bmesh
from mathutils import Vector, Matrix

import bkit
from bkit import part, make, link, noise, ramp, coord, mix_rgb, edge_mask


# ------------------------------------------------------------------ frames


def frame(pos, right, up, out):
    """A 4x4 from an origin and three axes (columns u, v, w)."""
    r, u, o = Vector(right), Vector(up), Vector(out)
    return Matrix(((r.x, u.x, o.x, pos[0]), (r.y, u.y, o.y, pos[1]), (r.z, u.z, o.z, pos[2]), (0, 0, 0, 1)))


def ring_frame(angle, radius, z, flare=0.0, lean=0.0):
    """A frame standing on a ring about the Z axis: angle 0 is the front (-Y), positive toward +X.
    u runs along the ring, v up (leaning out by `flare`), w out."""
    n = Vector((math.sin(angle), -math.cos(angle), 0))
    x = Vector((math.cos(angle), math.sin(angle), 0))
    zc = Vector((0, 0, 1))
    up = zc * math.cos(flare) + n * math.sin(flare)
    out = n * math.cos(flare) - zc * math.sin(flare)
    if lean:
        x2 = x * math.cos(lean) + up * math.sin(lean)
        up = up * math.cos(lean) - x * math.sin(lean)
        x = x2
    return frame(n * radius + zc * z, x, up, out)


# ------------------------------------------------------------------ flat plate


def plate(name, pts, thick, M, w0=0.0, smooth=False):
    """A flat plate: outline [(u, v)] given thickness `thick`, its back at w0, placed by M."""
    bm = part(name).bm
    front = [bm.verts.new(M @ Vector((u, v, w0 + thick))) for (u, v) in pts]
    back = [bm.verts.new(M @ Vector((u, v, w0))) for (u, v) in pts]
    n = len(pts)
    faces = [bm.faces.new(front), bm.faces.new(list(reversed(back)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append(bm.faces.new((front[i], front[j], back[j], back[i])))
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    # cut the big n-gons into triangles here so concave outlines never fold
    bmesh.ops.triangulate(bm, faces=faces[:2])
    return faces


def inside(pts, x, y):
    c = False
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            c = not c
    return c


def along(pts, step, closed=True):
    """Points every `step` along an outline, each with its unit tangent: [(x, y, tx, ty)]."""
    out = []
    n = len(pts)
    carry = 0.0
    for i in range(n if closed else n - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 1e-9:
            continue
        tx, ty = (x1 - x0) / L, (y1 - y0) / L
        d = carry
        while d < L:
            out.append((x0 + tx * d, y0 + ty * d, tx, ty))
            d += step
        carry = d - L
    return out


def inset_points(pts, step, inset):
    """Points along an outline, moved `inset` inside it."""
    out = []
    for (x, y, tx, ty) in along(pts, step):
        for s in (1, -1):
            px, py = x - ty * inset * s, y + tx * inset * s
            if inside(pts, px, py) and inside(pts, x - ty * inset * 0.4 * s, y + tx * inset * 0.4 * s):
                out.append((px, py))
                break
    return out


def dot(name, M, u, v, w, size=0.0011, h=0.00045):
    """One punched dot: a small four-sided boss standing on a plate's face."""
    bm = part(name).bm
    s = size / 2
    b = [bm.verts.new(M @ Vector((u + a, v + c, w))) for (a, c) in ((-s, 0), (0, -s), (s, 0), (0, s))]
    t = bm.verts.new(M @ Vector((u, v, w + h)))
    for i in range(4):
        f = bm.faces.new((b[i], b[(i + 1) % 4], t))
        f.smooth = True


def dots(name, M, pts, w, size=0.0011, h=0.00045):
    for (u, v) in pts:
        dot(name, M, u, v, w, size, h)


def bud(cx, by, ws, bw, bh, n=7):
    """The outline of an onion bud (the Silla crown's finial) on a stalk `ws` wide centred at cx,
    from the stalk's left shoulder over the point to its right shoulder."""
    left = []
    for i in range(n + 1):
        s = i / n
        if s < 0.34:
            v = s / 0.34
            f = ws / bw + (1 - ws / bw) * math.sin(v * math.pi / 2)
        else:
            u = (s - 0.34) / 0.66
            f = (1 - u) ** 2 * (1 + 2 * u) * 0.86 + (1 - u) * 0.14
        left.append((cx - bw / 2 * f, by + bh * s))
    right = [(2 * cx - x, y) for (x, y) in reversed(left[:-1])]
    return left + right


def ribbon(spine, width, tip=None):
    """The outline of a strip along a 2D spine; width is a number or a function of 0..1.
    `tip` (ws, bw, bh) ends it in a bud."""
    n = len(spine)
    L, R = [], []
    for i, (x, y) in enumerate(spine):
        x0, y0 = spine[max(i - 1, 0)]
        x1, y1 = spine[min(i + 1, n - 1)]
        d = math.hypot(x1 - x0, y1 - y0) or 1
        tx, ty = (x1 - x0) / d, (y1 - y0) / d
        w = width(i / (n - 1)) if callable(width) else width
        L.append((x - ty * w / 2, y + tx * w / 2))
        R.append((x + ty * w / 2, y - tx * w / 2))
    cap = []
    if tip:
        ws, bw, bh = tip
        x, y = spine[-1]
        x0, y0 = spine[-2]
        d = math.hypot(x - x0, y - y0)
        tx, ty = (x - x0) / d, (y - y0) / d
        for (bx, by) in bud(0, 0, ws, bw, bh)[1:-1]:
            # bud's local x is across (to the left is -x), y along the spine
            cap.append((x + ty * bx + tx * by, y - tx * bx + ty * by))
        cap = list(reversed(cap))
    return R + cap + list(reversed(L))


# ------------------------------------------------------------------ hung things


def wire(name, a, b, r=0.00028):
    """A thin three-sided wire from a to b, no caps."""
    bm = part(name).bm
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    x = d.orthogonal().normalized()
    y = d.cross(x)
    ra = [bm.verts.new(a + (x * math.cos(q) + y * math.sin(q)) * r) for q in (0, 2.094, 4.189)]
    rb = [bm.verts.new(b + (x * math.cos(q) + y * math.sin(q)) * r) for q in (0, 2.094, 4.189)]
    fs = [bm.faces.new((ra[i], ra[(i + 1) % 3], rb[(i + 1) % 3], rb[i])) for i in range(3)]
    bmesh.ops.recalc_face_normals(bm, faces=fs)


def spangle(name, M, u, v, w, r=0.0038, drop=0.0015, rnd=None, seg=10, wire_=True, shape='round'):
    """A gold spangle hung on a twist of wire from a plate's face at (u, v): the wire stands out of
    the face and the disc hangs under it, never quite flat."""
    rnd = rnd or random
    bm = part(name).bm
    out = 0.0014 + rnd.random() * 0.0012
    tilt = (rnd.random() - 0.5) * 0.9
    yaw = (rnd.random() - 0.5) * 0.9
    c = Vector((u, v - drop - r * 0.8, w + out))
    ax = Vector((math.cos(yaw), 0, math.sin(yaw)))                     # across the disc
    ay = Vector((0, math.cos(tilt), math.sin(tilt)))                    # up the disc
    ring = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        rr = r
        if shape == 'leaf':
            # a heart-shaped leaf, point down
            sa = math.sin(a)
            rr = r * (1.35 if sa < -0.9 else (0.72 if sa > 0.9 else 1.0))
        ring.append(M @ (c + ax * math.cos(a) * rr + ay * math.sin(a) * rr))
    nrm = (M.to_3x3() @ ax.cross(ay)).normalized() * 0.00012
    bm.faces.new([bm.verts.new(p + nrm) for p in ring])
    bm.faces.new([bm.verts.new(p - nrm) for p in reversed(ring)])
    if wire_:
        wire(name, M @ Vector((u, v, w)), M @ (c + ay * r * 0.85))


def gogok(name, M, u, v, w, length=0.026, flip=False, rnd=None, turn=0.0, seg=8, rings=10, wire_='spangle'):
    """A comma-shaped jade (곡옥) hung by its pierced head from a wire at (u, v) on a plate's face:
    a fat round head, up, and a plump tail that curls down and to one side."""
    rnd = rnd or random
    bm = part(name).bm
    s = -1 if flip else 1
    R = length * 0.33                    # the radius of the comma's arc
    a0, a1 = math.radians(120), math.radians(-78)
    out = length * 0.22 + 0.001
    sway = (rnd.random() - 0.5) * 0.5 + turn
    roll = (rnd.random() - 0.5) * 0.5
    cs, sn = math.cos(sway), math.sin(sway)
    cr, sr = math.cos(roll), math.sin(roll)
    hy = -length * 0.2
    ax0 = (math.cos(a0) * R, math.sin(a0) * R)
    loops = []
    for i in range(rings + 1):
        t = i / rings
        a = a0 + (a1 - a0) * (t * 1.08 - 0.08)
        px, py = math.cos(a) * R - ax0[0], math.sin(a) * R - ax0[1]
        # the head a ball, a slight waist, then a tail that stays plump and ends blunt
        head = math.sin(min(t / 0.3, 1.0) * math.pi / 2) ** 0.6
        tail = 1 - max(0.0, (t - 0.3) / 0.7) ** 1.6 * 0.45
        rad = length * 0.235 * head * tail
        if i == 0:
            rad = length * 0.035
        if i == rings:
            rad *= 0.55
        nx, ny = math.cos(a), math.sin(a)
        loop = []
        for k in range(seg):
            b = 2 * math.pi * k / seg
            lx = px + nx * math.cos(b) * rad
            ly = py + ny * math.cos(b) * rad
            lz = math.sin(b) * rad * 0.8
            X = s * lx
            # swing in the hanging plane, then turn about the hanging axis
            X, ly = X * cr - ly * sr, X * sr + ly * cr
            x2 = X * cs + lz * sn
            z2 = -X * sn + lz * cs
            loop.append(bm.verts.new(M @ Vector((u + x2, v + hy + ly, w + out + z2))))
        loops.append(loop)
    faces = []
    for i in range(rings):
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((loops[i][k], loops[i][k2], loops[i + 1][k2], loops[i + 1][k]))
            f.smooth = True
            faces.append(f)
    for cap in (loops[0], list(reversed(loops[-1]))):
        f = bm.faces.new(cap)
        f.smooth = True
        faces.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    if wire_:
        wire(wire_, M @ Vector((u, v + 0.002, w)), M @ Vector((u, v + hy + length * 0.05, w + out)), 0.00035)


def ball(name, c, r, seg=10, rings=6):
    bm = part(name).bm
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r, matrix=Matrix.Translation(Vector(c)), calc_uvs=True)
    for f in {f for v in res['verts'] for f in v.link_faces}:
        f.smooth = True


def torus(name, c, R, r, M=None, seg=20, sec=8, squash=1.0):
    """A ring in the frame's u-v plane, centred at c (local)."""
    bm = part(name).bm
    M = M or Matrix.Identity(4)
    loops = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        loop = []
        for k in range(sec):
            b = 2 * math.pi * k / sec
            rr = R + math.cos(b) * r
            loop.append(bm.verts.new(M @ Vector((c[0] + math.cos(a) * rr, c[1] + math.sin(a) * rr * squash, c[2] + math.sin(b) * r))))
        loops.append(loop)
    faces = []
    for i in range(seg):
        i2 = (i + 1) % seg
        for k in range(sec):
            k2 = (k + 1) % sec
            f = bm.faces.new((loops[i][k], loops[i2][k], loops[i2][k2], loops[i][k2]))
            f.smooth = True
            faces.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=faces)


# ------------------------------------------------------------------ materials

GOLD = (1.0, 0.72, 0.29)          # pure gold, linear
GILT = (0.95, 0.66, 0.26)         # mercury gilding over bronze: a little redder and duller
SILVER = (0.9, 0.89, 0.86)
IRON = (0.3, 0.29, 0.28)


def metal(M, name, base, rough, scale=120.0, vary=0.12, wear=None, wear_dist=0.002, grime=None, grime_amt=0.0,
          hammer=None, rough_var=None):
    """A metal: its colour clouded a little, lighter on worn edges, darker where dirt stays.
    hammer=(scale, strength): the shallow dents of sheet beaten out by hand, baked to a normal map
    (finish pbr). rough_var=(lo, hi): roughness wandering between two values, baked likewise."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    if hammer is not None:
        hs, hk = hammer
        dents = bkit.voronoi(nt, hs, c, 'SMOOTH_F1', 'Distance', 1.0) if hasattr(bkit, 'voronoi') else noise(nt, hs, 2, c)
        bkit.bump(nt, b, dents, hk, 0.003)
        bkit.bump(nt, b, noise(nt, hs * 3, 4, c, 0.5), hk * 0.4, 0.0012)
    if rough_var is not None:
        bkit.rough_map(nt, b, noise(nt, scale * 0.5, 4, c, 0.6), rough_var[0], rough_var[1])
    col = ramp(nt, noise(nt, scale, 6, c), [(0.3, tuple(x * (1 - vary) for x in base)), (0.7, base)])
    if grime is not None:
        g = ramp(nt, noise(nt, scale * 0.35, 8, c, 0.7), [(0.45, (0, 0, 0)), (0.75, (1, 1, 1))])
        mul = nt.nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        mul.inputs[1].default_value = grime_amt
        link(nt, g, mul.inputs[0])
        col = mix_rgb(nt, mul.outputs[0], col, grime)
    if wear is not None:
        col = mix_rgb(nt, edge_mask(nt, wear_dist), col, wear)
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def gold(M, name, rough=0.27, base=GOLD, **kw):
    return metal(M, name, base, rough, **kw)


def jade(M, name, rough=0.2, pale=(0.72, 0.8, 0.66), deep=(0.16, 0.42, 0.24), scale=70.0):
    """Nephrite and jadeite as the tombs give them: milky pale green clouded with deeper green, a few
    brown veins. A dielectric: the web material adds whatever translucency it can afford."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale, 5, c, 0.55), [(0.32, deep), (0.5, tuple((p + d) / 2 for p, d in zip(pale, deep))), (0.68, pale)])
    vein = ramp(nt, noise(nt, scale * 3.1, 8, c, 0.8), [(0.62, (0, 0, 0)), (0.7, (1, 1, 1))])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = 0.35
    link(nt, vein, mul.inputs[0])
    col = mix_rgb(nt, mul.outputs[0], col, (0.42, 0.36, 0.2))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def iron(M, name, rough=0.55, rust=0.35, scale=60.0, base=IRON):
    """Forged iron kept oiled: dark grey, brighter on rubbed edges, rust settled in the hollows."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale, 7, c, 0.65), [(0.3, tuple(x * 0.72 for x in base)), (0.7, base)])
    r = ramp(nt, noise(nt, scale * 0.6, 8, c, 0.75), [(0.5, (0, 0, 0)), (0.72, (1, 1, 1))])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = rust
    link(nt, r, mul.inputs[0])
    col = mix_rgb(nt, mul.outputs[0], col, (0.2, 0.09, 0.045))
    col = mix_rgb(nt, edge_mask(nt, 0.003), col, tuple(min(1, x * 1.9) for x in base))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def plain(M, name, color, rough, metal_=0.0, scale=80.0, vary=0.15):
    nt, b = make(M, name, rough, metal_)
    col = ramp(nt, noise(nt, scale, 5, coord(nt)), [(0.3, tuple(x * (1 - vary) for x in color)), (0.7, color)])
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def tri_count(objs):
    n = 0
    for o in objs:
        for p in o.data.polygons:
            n += len(p.vertices) - 2
    return n


# ------------------------------------------------------------------ modelled forms


def tube(name, pts, rad, seg=8, flat=1.0, side=None, caps=True, twist=None):
    """A round or flattened tube along 3D points. `rad` is a number or a function of 0..1; `flat`
    (number or function) squashes the section across `side` (the wide axis at the start, carried
    along the path). Ends are closed to a point-like cap."""
    bm = part(name).bm
    P = [Vector(p) for p in pts]
    n = len(P)
    T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
    s0 = Vector(side) if side is not None else T[0].orthogonal()
    nrm = (s0 - T[0] * s0.dot(T[0])).normalized()
    loops = []
    for i in range(n):
        if i:
            # carry the frame along: project the last normal onto the new section
            nrm = (nrm - T[i] * nrm.dot(T[i]))
            nrm = nrm.normalized() if nrm.length > 1e-9 else T[i].orthogonal()
        b = T[i].cross(nrm).normalized()
        t = i / (n - 1)
        r = rad(t) if callable(rad) else rad
        f = flat(t) if callable(flat) else flat
        tw = twist(t) if twist else 0.0
        loop = []
        for k in range(seg):
            a = 2 * math.pi * k / seg + tw
            loop.append(bm.verts.new(P[i] + nrm * math.cos(a) * r + b * math.sin(a) * r * f))
        loops.append(loop)
    faces = []
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            f_ = bm.faces.new((loops[i][k], loops[i][k2], loops[i + 1][k2], loops[i + 1][k]))
            f_.smooth = True
            faces.append(f_)
    if caps:
        for lp in (list(reversed(loops[0])), loops[-1]):
            f_ = bm.faces.new(lp)
            f_.smooth = True
            faces.append(f_)
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    return loops


def patch(name, fn, nu, nv, back=None, smooth=True):
    """A surface from fn(u, v) -> point, u in -1..1 across and v in 0..1 up. `back` (fn too) closes
    it behind with a second, coarser skin so it can stand free."""
    bm = part(name).bm
    grid = [[bm.verts.new(Vector(fn(-1 + 2 * i / nu, j / nv))) for i in range(nu + 1)] for j in range(nv + 1)]
    faces = []
    for j in range(nv):
        for i in range(nu):
            try:
                f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            except ValueError:
                continue
            f.smooth = smooth
            faces.append(f)
    if back is not None:
        for j in range(nv):
            m0 = bm.verts.new(Vector(back(0, j / nv)))
            m1 = bm.verts.new(Vector(back(0, (j + 1) / nv)))
            for (a, b_, c, d) in ((grid[j][0], m0, m1, grid[j + 1][0]), (m0, grid[j][nu], grid[j + 1][nu], m1)):
                try:
                    f = bm.faces.new((d, c, b_, a))
                    f.smooth = smooth
                    faces.append(f)
                except ValueError:
                    pass
    return grid


def revolve(name, profile, seg=48, squash=1.0, at=(0, 0, 0), cap_top=False, cap_bottom=False):
    """Revolve [(radius, z)] about Z; no caps unless asked (bkit.lathe always caps the top)."""
    bm = part(name).bm
    rings = []
    for (r, z) in profile:
        rings.append([bm.verts.new(Vector((at[0] + r * math.cos(2 * math.pi * i / seg), at[1] + r * squash * math.sin(2 * math.pi * i / seg), at[2] + z))) for i in range(seg)])
    faces = []
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            faces.append(f)
    if cap_top:
        faces.append(bm.faces.new(rings[-1]))
    if cap_bottom:
        faces.append(bm.faces.new(list(reversed(rings[0]))))
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def spline(ctrl, n=24):
    """A smooth curve through 3D control points (Catmull-Rom)."""
    P = [Vector(c) for c in ctrl]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    segs = len(P) - 3
    for k in range(n + 1):
        t = k / n * segs
        i = min(int(t), segs - 1)
        u = t - i
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return out


def gilt_bronze(M, name, rough=0.36, gilt=GILT, patina=(0.1, 0.07, 0.04), cavity=0.004, worn=0.25, scale=45.0):
    """Mercury gilding over cast bronze, long handled: gold on every high place, dark bronze left
    in the hollows, and a few patches where the gilding has rubbed through."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale * 3, 6, c), [(0.3, tuple(x * 0.88 for x in gilt)), (0.7, gilt)])
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.only_local = True
    ao.samples = 12
    ao.inputs['Distance'].default_value = cavity
    cav = ramp(nt, ao.outputs['AO'], [(0.45, (1, 1, 1)), (0.85, (0, 0, 0))])
    col = mix_rgb(nt, cav, col, patina)
    patch_ = ramp(nt, noise(nt, scale, 8, c, 0.7), [(0.62, (0, 0, 0)), (0.75, (1, 1, 1))])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = worn
    link(nt, patch_, mul.inputs[0])
    col = mix_rgb(nt, mul.outputs[0], col, (0.3, 0.17, 0.08))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def studio_world(top=1.6, horizon=0.35, floor=0.08, box=6.0):
    """A photographer's studio for the previews: a dark floor, a bright sky overhead and one broad
    softbox to the front left, so metal has light and dark to reflect and gold reads as gold.
    Only the previews see it: the bake takes colour and occlusion, never the world."""
    w = bkit.scene.world
    nt = w.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    sky = ramp(nt, sep.outputs['Z'], [(0.42, (floor, floor, floor)), (0.5, (horizon, horizon * 0.97, horizon * 0.92)), (0.85, (top, top, top))])
    # two softboxes: a big one to the front left, a smaller one to the right, both a little above the horizon
    acc = sky
    for d, k in (((-0.55, -0.7, 0.45), 1.0), ((0.8, -0.3, 0.35), 0.6)):
        dirv = nt.nodes.new('ShaderNodeVectorMath')
        dirv.operation = 'DOT_PRODUCT'
        dirv.inputs[1].default_value = Vector(d).normalized()
        nt.links.new(tc.outputs['Generated'], dirv.inputs[0])
        soft = ramp(nt, dirv.outputs['Value'], [(0.84, (0, 0, 0)), (0.92, (box * k, box * k * 0.98, box * k * 0.94))])
        add = nt.nodes.new('ShaderNodeMix')
        add.data_type = 'RGBA'
        add.blend_type = 'ADD'
        add.inputs['Factor'].default_value = 1.0
        ins = [q for q in add.inputs if q.type == 'RGBA']
        link(nt, acc, ins[0])
        link(nt, soft, ins[1])
        acc = [q for q in add.outputs if q.type == 'RGBA'][0]
    bg = nt.nodes['Background']
    nt.links.new(acc, bg.inputs['Color'])


def quick_on_cpu(quick=False):
    """Previews render on the CPU (this Linux box has no GPU Cycles can use) and in the studio world."""
    orig = bkit.cycles
    if getattr(orig, '_relic', False):
        return

    def cpu(samples=64):
        orig(samples)
        bkit.scene.cycles.device = 'CPU'
        studio_world()
        # the preview's own sun is kept but dimmed by the caller's sun_energy

    cpu._relic = True
    bkit.cycles = cpu


def _pack_before_colorspace():
    """bkit.finish sets 'Non-Color' on its freshly baked roughness and normal pictures; in Blender 5.3 that
    throws away a generated picture's pixels (they come back flat). Packing first keeps them. Until bkit
    (builder 1's) packs them itself, run a copy of finish with that one step added, so bkit stays untouched."""
    import inspect
    import textwrap
    src = textwrap.dedent(inspect.getsource(bkit.finish))
    fixed = src
    for v in ('ot', 'nt_'):
        fixed = fixed.replace(f"{v}.image.colorspace_settings.name = 'Non-Color'",
                              f"{v}.image.pack()\n            {v}.image.colorspace_settings.name = 'Non-Color'")
    if fixed == src or '.pack()' in src:
        return
    exec(compile(fixed, bkit.__file__, 'exec'), vars(bkit))


_pack_before_colorspace()


# ------------------------------------------------------------------ sheets traced from a museum photograph


def photo_field(path, crop, gold=True, blur=1, down=1, test='gold', pinhole=60, encode=False):
    """A 0..1 field of where the object is, read off a photograph on a dark ground: crop = (x0, y0, x1, y1)
    in pixels. Bright, warm pixels count (gold); a box blur `blur` pixels wide softens the staircase so the
    traced line runs smooth. Row 0 is the top of the picture."""
    import bpy
    import numpy as np
    img = bpy.data.images.load(path, check_existing=True)
    w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[::-1, :, :3]                 # Blender's rows run bottom up
    x0, y0, x1, y1 = crop
    a = a[y0:y1, x0:x1]
    # Blender gives a JPEG's pixels as they are stored (display values). encode=True brightens them once
    # more with the sRGB curve, which loosens the tests: the King Muryeong ornaments were traced that way.
    if encode:
        a = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.clip(a, 0, 1), 1 / 2.4) - 0.055)
    lum = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]
    if test == 'saturated':
        # gilding and verdigris against a grey wall: anything coloured, or very dark (shadowed metal)
        m = (a.max(-1) - a.min(-1) > 38 / 255) | (a.max(-1) < 70 / 255)
    else:
        m = (lum > 55 / 255) & ((a[..., 0] - a[..., 2] > 15 / 255) if gold else True)
    m = clean_mask(m, pinhole=pinhole)
    f = m.astype(np.float32)
    if down > 1:
        hh, ww = (f.shape[0] // down) * down, (f.shape[1] // down) * down
        f = f[:hh, :ww].reshape(hh // down, down, ww // down, down).mean(axis=(1, 3))
    for _ in range(blur):
        p = np.pad(f, 1, mode='edge')
        f = (p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:] + p[1:-1, :-2] + p[1:-1, 1:-1] + p[1:-1, 2:] + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]) / 9
    return f, m


def _label(m):
    """Connected pieces of a boolean picture (4-neighbour): (labels, sizes)."""
    import numpy as np
    h, w = m.shape
    lab = np.zeros((h, w), dtype=np.int32)
    sizes = [0]
    flat = m.ravel()
    lf = lab.ravel()
    n = 0
    for start in np.flatnonzero(flat):
        if lf[start]:
            continue
        n += 1
        stack = [start]
        lf[start] = n
        cnt = 0
        while stack:
            i = stack.pop()
            cnt += 1
            y, x = divmod(i, w)
            for j in ((i - w) if y else -1, (i + w) if y < h - 1 else -1, (i - 1) if x else -1, (i + 1) if x < w - 1 else -1):
                if j >= 0 and flat[j] and not lf[j]:
                    lf[j] = n
                    stack.append(j)
        sizes.append(cnt)
    return lab, np.array(sizes)


def clean_mask(m, speck=40, pinhole=60):
    """Drop loose specks of the background that read as gold, and fill the pinholes that tarnish leaves
    inside the gold; keep only the largest piece of gold (the sheet is one piece)."""
    import numpy as np
    lab, sz = _label(m)
    if len(sz) > 1:
        keep = np.zeros(len(sz), dtype=bool)
        keep[1:] = sz[1:] >= max(speck, sz[1:].max() * 0.002)
        m = keep[lab]
    inv = ~m
    lab, sz = _label(inv)
    # a hole touching the border is the background itself
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
    fill = np.array([(k not in border and k != 0 and s < pinhole) for k, s in enumerate(sz)])
    return m | fill[lab]


def trace(f, iso=0.5):
    """Marching squares: closed loops [(x, y)] in pixel units (x right, y down) where f crosses iso."""
    import numpy as np
    h, w = f.shape
    p = np.zeros((h + 2, w + 2), dtype=np.float32)
    p[1:-1, 1:-1] = f
    segs = {}
    b = (p >= iso)
    code = (b[:-1, :-1].astype(np.int8) * 8 + b[:-1, 1:] * 4 + b[1:, 1:] * 2 + b[1:, :-1] * 1)

    def edge_pt(y, x, e):
        # e: 0 top (y,x)-(y,x+1), 1 right, 2 bottom, 3 left; returns a point and a hashable key
        if e == 0:
            a, c = p[y, x], p[y, x + 1]; t = (iso - a) / (c - a); return (x + t - 1, y - 1), (y, x, 'h')
        if e == 1:
            a, c = p[y, x + 1], p[y + 1, x + 1]; t = (iso - a) / (c - a); return (x, y + t - 1), (y, x + 1, 'v')
        if e == 2:
            a, c = p[y + 1, x], p[y + 1, x + 1]; t = (iso - a) / (c - a); return (x + t - 1, y), (y + 1, x, 'h')
        a, c = p[y, x], p[y + 1, x]; t = (iso - a) / (c - a); return (x - 1, y + t - 1), (y, x, 'v')

    # each case: pairs of edges, oriented so the inside is on the left
    TABLE = {1: [(3, 2)], 2: [(2, 1)], 3: [(3, 1)], 4: [(1, 0)], 5: [(3, 0), (1, 2)], 6: [(2, 0)], 7: [(3, 0)],
             8: [(0, 3)], 9: [(0, 2)], 10: [(0, 1), (2, 3)], 11: [(0, 1)], 12: [(1, 3)], 13: [(1, 2)], 14: [(2, 3)]}
    nxt = {}
    pts = {}
    ys, xs = np.nonzero((code > 0) & (code < 15))
    for y, x in zip(ys.tolist(), xs.tolist()):
        for (e0, e1) in TABLE[int(code[y, x])]:
            p0, k0 = edge_pt(y, x, e0)
            p1, k1 = edge_pt(y, x, e1)
            pts[k0], pts[k1] = p0, p1
            nxt[k0] = k1
    loops = []
    seen = set()
    for k in list(nxt):
        if k in seen:
            continue
        loop = []
        while k not in seen and k in nxt:
            seen.add(k)
            loop.append(pts[k])
            k = nxt[k]
        if len(loop) > 2:
            loops.append(loop)
    return loops


def rdp(pts, tol):
    """Douglas-Peucker on a closed loop."""
    import numpy as np
    P = np.asarray(pts, dtype=np.float64)
    if len(P) < 8:
        return pts
    # split the loop at its two farthest points so each half is an open run
    i0 = 0
    i1 = int(np.argmax(((P - P[0]) ** 2).sum(1)))

    def run(a):
        if len(a) < 3:
            return [0, len(a) - 1]
        keep = np.zeros(len(a), dtype=bool)
        keep[0] = keep[-1] = True
        stack = [(0, len(a) - 1)]
        while stack:
            s, e = stack.pop()
            if e - s < 2:
                continue
            d = a[e] - a[s]
            L = np.hypot(*d) or 1e-9
            seg = a[s + 1:e] - a[s]
            dist = np.abs(seg[:, 0] * d[1] - seg[:, 1] * d[0]) / L
            k = int(np.argmax(dist))
            if dist[k] > tol:
                keep[s + 1 + k] = True
                stack += [(s, s + 1 + k), (s + 1 + k, e)]
        return np.flatnonzero(keep)

    A = P[i0:i1 + 1]
    B = np.vstack([P[i1:], P[:1]])
    ka = run(A)
    kb = run(B)
    out = [tuple(A[i]) for i in ka[:-1]] + [tuple(B[i]) for i in kb[:-1]]
    return out


def area(loop):
    s = 0.0
    n = len(loop)
    for i in range(n):
        x0, y0 = loop[i]
        x1, y1 = loop[(i + 1) % n]
        s += x0 * y1 - x1 * y0
    return s / 2


def traced_sheet(name, loops, thick, xform, min_area=0.0):
    """Cut a sheet `thick` deep from traced loops (local metres, u right, v up; the holes are found by
    even-odd, so open-work comes through), and add it to the part `name`, every vertex placed by
    xform(Vector) -> Vector. Triangulated by constrained Delaunay, so loops that touch do no harm."""
    from mathutils.geometry import delaunay_2d_cdt
    verts, faces = [], []
    for loop in loops:
        if abs(area(loop)) < min_area:
            continue
        i0 = len(verts)
        verts += [Vector((u, v)) for (u, v) in loop]
        faces.append(list(range(i0, len(verts))))
    out_v, _e, out_f, _o1, _o2, _o3 = delaunay_2d_cdt(verts, [], faces, 3, 1e-7)
    bm = part(name).bm
    tmp = bmesh.new()
    tv = [tmp.verts.new((p.x, p.y, 0.0)) for p in out_v]
    for f in out_f:
        try:
            tmp.faces.new([tv[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.triangulate(tmp, faces=tmp.faces[:])
    top = {v: bm.verts.new(xform(Vector((v.co.x, v.co.y, thick)))) for v in tmp.verts}
    bot = {v: bm.verts.new(xform(Vector((v.co.x, v.co.y, 0.0)))) for v in tmp.verts}
    n = 0
    for f in tmp.faces:
        vs = list(f.verts)
        try:
            bm.faces.new([top[v] for v in vs]); bm.faces.new([bot[v] for v in reversed(vs)]); n += 2
        except ValueError:
            pass
    for e in tmp.edges:
        if len(e.link_faces) == 1:
            f = e.link_faces[0]
            # keep the wall's winding with the face's: walk the edge the way the face does
            a_, b_ = e.verts
            loop = [l for l in f.loops if l.edge == e][0]
            if loop.vert != a_:
                a_, b_ = b_, a_
            try:
                bm.faces.new((top[b_], top[a_], bot[a_], bot[b_])); n += 2
            except ValueError:
                pass
    tmp.free()
    return n


def smooth_loop(loop, window=7, passes=2):
    """A running mean round a closed loop: takes the pixel noise out of a traced edge before it is simplified."""
    import numpy as np
    P = np.asarray(loop, dtype=np.float64)
    n = len(P)
    if n < window * 2:
        return loop
    k = window // 2
    for _ in range(passes):
        P = sum(np.roll(P, s, axis=0) for s in range(-k, k + 1)) / (2 * k + 1)
    return [tuple(p) for p in P]


def in_sheet(loops, x, y):
    """Even-odd: is (x, y) inside the sheet the loops cut?"""
    c = False
    for lp in loops:
        if inside(lp, x, y):
            c = not c
    return c


# ------------------------------------------------------------------ helmets
# A helmet's origin is on the brow line, as the code's (src/lib/stage/build/helmKit.ts): the head's
# oval there is HX across and HY front to back. Z is up and the front is -Y (glTF +Z).

HX = 0.099
HY = HX * 1.17


def on_head(a, k=1.0, z=0.0, d=0.0):
    """A point on the head's oval: `a` radians round from the front (-Y) toward +X, at `k` of the
    brow's radius, height z, and `d` metres out along the oval's normal (as helmKit.onOval)."""
    sx, cy = math.sin(a), math.cos(a)
    nx, ny = sx / HX, cy / HY
    ln = math.hypot(nx, ny) or 1.0
    return Vector((sx * HX * k + nx / ln * d, -(cy * HY * k + ny / ln * d), z))


def _normal(fn, u, v, eps=1e-4):
    p = fn(u, v)
    du = fn(min(1, u + eps), v) - fn(max(0, u - eps), v)
    dv = fn(u, min(1, v + eps)) - fn(u, max(0, v - eps))
    n = du.cross(dv)
    return n.normalized() if n.length > 1e-12 else Vector((0, 0, 1))


def skin(name, fn, nu, nv, thick, close_u=False, flip=False, uv=None, walls=True, nfn=None):
    """A plate of metal `thick` deep: fn(u, v) -> Vector on its outer face, u and v in 0..1. The inner
    face lies `thick` inward along the surface normal (du x dv, or its reverse with flip). The UV is
    (u, v) scaled by `uv` (a pair) and written to 'UVMap' so a material can draw on the plate."""
    bm = part(name).bm
    uvl = bm.loops.layers.uv['UVMap']
    su, sv = uv or (1.0, 1.0)
    cols = nu if close_u else nu + 1
    O, I, UV = [], [], []
    for j in range(nv + 1):
        v = j / nv
        ro, ri, ru = [], [], []
        for i in range(cols):
            u = i / nu
            p = fn(u, v)
            n = nfn(u, v) if nfn else _normal(fn, u, v)
            if flip:
                n = -n
            ro.append(bm.verts.new(p))
            ri.append(bm.verts.new(p - n * thick))
            ru.append((u * su, v * sv))
        O.append(ro); I.append(ri); UV.append(ru)

    def quad(vs, uvs):
        try:
            f = bm.faces.new(vs)
        except ValueError:
            return None
        f.smooth = True
        for l, t in zip(f.loops, uvs):
            l[uvl].uv = t
        return f

    faces = []
    span = nu if close_u else nu
    for j in range(nv):
        for i in range(span):
            i2 = (i + 1) % cols
            uvq = [UV[j][i], (UV[j][i][0] + su / nu, UV[j][i][1]), (UV[j][i][0] + su / nu, UV[j + 1][i][1]), UV[j + 1][i]]
            a = (O[j][i], O[j][i2], O[j + 1][i2], O[j + 1][i])
            b = (I[j + 1][i], I[j + 1][i2], I[j][i2], I[j][i])
            if flip:
                a, b = tuple(reversed(a)), tuple(reversed(b))
                faces.append(quad(a, list(reversed(uvq))))
                faces.append(quad(b, [uvq[3], uvq[2], uvq[1], uvq[0]][::-1]))
            else:
                faces.append(quad(a, uvq))
                faces.append(quad(b, [uvq[3], uvq[2], uvq[1], uvq[0]]))
    if walls:
        edges = []
        for i in range(span):
            i2 = (i + 1) % cols
            edges.append((0, i, 0, i2))
            edges.append((nv, i2, nv, i))
        if not close_u:
            for j in range(nv):
                edges.append((j + 1, 0, j, 0))
                edges.append((j, nu, j + 1, nu))
        for (j0, i0, j1, i1) in edges:
            vs = (O[j0][i0], O[j1][i1], I[j1][i1], I[j0][i0])
            if flip:
                vs = tuple(reversed(vs))
            t0, t1 = UV[j0][i0], UV[j1][i1]
            faces.append(quad(vs, [t0, t1, t1, t0]))
    faces = [f for f in faces if f is not None]
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    return O


def rivets(name, pts, r=0.0022, h=0.0013, seg=6):
    """Domed rivet heads: each (point, outward normal) gets a low dome."""
    bm = part(name).bm
    for (p, n) in pts:
        n = Vector(n).normalized()
        t = n.orthogonal().normalized()
        b = n.cross(t)
        rings = []
        for k, (rr, hh) in enumerate(((r, -0.0004), (r * 0.92, h * 0.45), (r * 0.6, h * 0.88))):
            rings.append([bm.verts.new(p + n * hh + (t * math.cos(2 * math.pi * i / seg) + b * math.sin(2 * math.pi * i / seg)) * rr) for i in range(seg)])
        top = bm.verts.new(p + n * h)
        for j in range(2):
            for i in range(seg):
                i2 = (i + 1) % seg
                f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
                f.smooth = True
        for i in range(seg):
            f = bm.faces.new((rings[2][i], rings[2][(i + 1) % seg], top))
            f.smooth = True


def feather(name, mapping, start, direction, length, width, lift, nu=4, nv=9, thick=0.0009, curl=0.0, tip=0.35):
    """One feather of plate laid on a wing: in the wing's own flat plan (metres) from `start` along the
    unit `direction`, `length` long and `width` across, its tip rounded; mapping(x, y, w) -> Vector puts
    a plan point `w` metres off the wing. The UV runs u across the vane, v from the quill's root to the
    tip, so a material can chase the barbs. `curl` bends the tip off the wing."""
    dx, dy = direction
    px, py = -dy, dx

    def w_at(v):
        if v < 0.12:
            return width * (0.55 + 0.45 * v / 0.12)
        t = (v - (1 - tip)) / tip if v > 1 - tip else 0.0
        return width * math.sqrt(max(0.0, 1 - t * t)) if t > 0 else width

    def fn(u, v):
        s = (u - 0.5) * 2
        w = w_at(v) * 0.5
        x = start[0] + dx * v * length + px * s * w
        y = start[1] + dy * v * length + py * s * w
        arch = 0.00045 * (1 - s * s)
        return mapping(x, y, lift + arch + curl * v ** 2.2)

    skin(name, fn, nu, nv, thick, uv=(1.0, 1.0), flip=True)
