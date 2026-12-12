"""
The Goguryeo armoured horse (gaema, 개마, 鎧馬) without its rider, modelled in Blender: a standing
war horse 1.35 m at the withers, with its tack and its armour as separate parts (one mesh per
material: horse, mane, eye, iron = the lamellar bard, chamfron, edging, saddle, pad, leather, gilt,
tackIron, plume), so a stage can show the horse bare, tacked or armoured.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/gaema-horse.py -- \
        static/models/vehicles/gaema-horse.glb [--preview <png>] [--quick] [--bare]

RECORD: armoured riders on armoured horses are painted in Anak Tomb no. 3 (357), Deokheung-ri (408),
Ssangyeongchong and the Tonggou tombs: the horse wears an iron face plate (마주, 馬冑) and a bard of
small plates (마갑, 馬甲) hanging to the knees in grid rows, edged in red, with a plume-holder
(기생, 寄生) standing off the croup and the tail knotted. Whole horse bards of iron lamellae were dug
from Haman Marisan (1992) and Gyeongju Jjoksaem C10 (2009: 740 plates in neck, chest, body and
crupper sections); iron chamfrons with a face plate, cheek plates and an upright crest plate from
Hapcheon Okjeon, Gimhae Daeseong-dong and Gyeongju Sara-ri. Hard saddles with upright bows, ring
stirrups and plate-cheeked bits are found across all three kingdoms.
READING: no complete Goguryeo bard survives, so the cut of the sections follows the Jjoksaem and
Haman finds and the murals' outline; the horse is the small, deep-chested northern type (about 13
hands), the tail knotted as the murals draw it.
INVENTION: the bay coat, the exact plate count and size (about 6 by 11 cm), the saddle pad's red.

Z is up, the head to -Y, hooves on z = 0 (three.js: y up, the head to +z), origin under the belly.
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import vkit  # noqa: E402
from bkit import box, sweep, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, grid_surface, extrude_profile  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
BARE = '--bare' in sys.argv
bkit.reset()


def P(fwd, z, x=0.0):
    """A point given as (forward, up, to the right): the head is to -Y."""
    return Vector((x, -fwd, z))


# ------------------------------------------------------------------ the horse: lofted masses, then one skin
body = bmesh.new()


def loft(rings, cap=True):
    vs = [[body.verts.new(p) for p in ring] for ring in rings]
    n = len(vs[0])
    for j in range(len(vs) - 1):
        for i in range(n):
            i2 = (i + 1) % n
            body.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
    if cap:
        body.faces.new(list(reversed(vs[0])))
        body.faces.new(vs[-1])


def tube(pts, n=16):
    """Elliptical sections along a path in the sagittal plane: pts = [(fwd, z, half depth, half width)],
    offset sideways by x."""
    def make_rings(x):
        rings = []
        for i, (f, z, d, w) in enumerate(pts):
            a = pts[max(i - 1, 0)]
            b = pts[min(i + 1, len(pts) - 1)]
            t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
            u = Vector((-t.y, t.x))  # perpendicular, in the sagittal plane
            ring = []
            for k in range(n):
                ang = 2 * math.pi * k / n
                ring.append(P(f + u.x * d * math.cos(ang), z + u.y * d * math.cos(ang), x + w * math.sin(ang)))
            rings.append(ring)
        return rings
    return make_rings


def ellipsoid(c, r, n=14):
    rings = []
    for j in range(1, n):
        ph = math.pi * j / n
        rings.append([c + Vector((r[0] * math.sin(ph) * math.sin(2 * math.pi * k / n), -r[1] * math.cos(ph), r[2] * math.sin(ph) * math.cos(2 * math.pi * k / n))) for k in range(n)])
    loft(rings)


# the trunk: stations from the buttocks to the breast (fwd, top, bottom, half width, how much the top narrows)
TRUNK = [(-0.90, 1.14, 0.94, 0.10, 0.2), (-0.85, 1.25, 0.82, 0.21, 0.2), (-0.72, 1.335, 0.77, 0.275, 0.22), (-0.55, 1.365, 0.80, 0.295, 0.25),
         (-0.38, 1.34, 0.835, 0.285, 0.3), (-0.20, 1.295, 0.78, 0.30, 0.32), (0.00, 1.275, 0.735, 0.315, 0.34), (0.20, 1.29, 0.715, 0.31, 0.4),
         (0.36, 1.335, 0.715, 0.29, 0.52), (0.48, 1.35, 0.745, 0.265, 0.6), (0.60, 1.30, 0.80, 0.235, 0.5), (0.70, 1.21, 0.86, 0.185, 0.4), (0.77, 1.10, 0.93, 0.10, 0.3)]
rings = []
for (f, zt, zb, w, k) in TRUNK:
    zc = zb + (zt - zb) * 0.45
    ring = []
    for i in range(24):
        a = 2 * math.pi * i / 24
        s, c = math.sin(a), math.cos(a)
        x = w * math.copysign(abs(s) ** 0.85, s) * (1 - k * max(0.0, c) ** 2)
        z = zc + ((zt - zc) if c > 0 else (zc - zb)) * math.copysign(abs(c) ** 0.9, c)
        ring.append(P(f, z, x))
    rings.append(ring)
loft(rings)
# neck and head
NECK = [(0.50, 1.08, 0.32, 0.2), (0.60, 1.2, 0.29, 0.165), (0.72, 1.33, 0.245, 0.13), (0.83, 1.46, 0.2, 0.108), (0.93, 1.58, 0.165, 0.096), (1.0, 1.66, 0.14, 0.09)]
loft(tube(NECK, 18)(0))
POLL, MUZZLE = Vector((0.99, 1.665)), Vector((1.335, 1.245))
HEAD = [(-0.06, 0.1, 0.085), (0.0, 0.132, 0.098), (0.14, 0.135, 0.106), (0.3, 0.122, 0.1), (0.5, 0.09, 0.074), (0.7, 0.07, 0.06), (0.88, 0.064, 0.058), (0.97, 0.058, 0.056), (1.02, 0.03, 0.035)]
HA = (MUZZLE - POLL)
HLEN = HA.length
HDIR = HA.normalized()
HUP = Vector((HDIR.y, -HDIR.x))  # the forehead side
if HUP.x < 0:
    HUP = -HUP
head_pts = []
for (t, d, w) in HEAD:
    # the forehead line stays straight; the jaw hangs below it
    c = POLL + HDIR * (t * HLEN) - HUP * (d - 0.07)
    head_pts.append((c.x, c.y, d, w))
loft(tube(head_pts, 16)(0))
for sx in (-1, 1):
    # ears
    base = POLL + HDIR * 0.015 + HUP * 0.03
    rings = []
    for (h, r) in ((0.0, 0.034), (0.06, 0.03), (0.11, 0.018), (0.145, 0.004)):
        c = P(base.x - 0.035 * h / 0.145, base.y + h, sx * (0.05 + 0.03 * h / 0.145))
        rings.append([c + Vector((r * math.cos(2 * math.pi * k / 8) * 0.7, -r * math.sin(2 * math.pi * k / 8) * 0.9, 0)) for k in range(8)])
    loft(rings)
    # shoulder and haunch
    ellipsoid(P(0.50, 1.0, sx * 0.165), (0.1, 0.17, 0.27))
    ellipsoid(P(-0.60, 1.03, sx * 0.165), (0.13, 0.27, 0.31))
    # the legs
    loft(tube([(0.50, 1.0, 0.14, 0.09), (0.485, 0.80, 0.105, 0.078), (0.475, 0.62, 0.076, 0.06), (0.47, 0.51, 0.06, 0.052), (0.474, 0.455, 0.066, 0.058), (0.47, 0.4, 0.048, 0.043),
               (0.47, 0.24, 0.041, 0.035), (0.47, 0.16, 0.043, 0.038), (0.474, 0.115, 0.056, 0.048), (0.492, 0.075, 0.044, 0.043), (0.505, 0.058, 0.054, 0.054), (0.525, 0.0, 0.072, 0.068)], 14)(sx * 0.155))
    loft(tube([(-0.56, 1.0, 0.21, 0.105), (-0.52, 0.82, 0.155, 0.088), (-0.60, 0.68, 0.105, 0.066), (-0.71, 0.59, 0.074, 0.052), (-0.77, 0.535, 0.07, 0.05), (-0.75, 0.47, 0.052, 0.043),
               (-0.725, 0.26, 0.043, 0.036), (-0.715, 0.17, 0.044, 0.039), (-0.71, 0.12, 0.057, 0.048), (-0.685, 0.075, 0.045, 0.043), (-0.67, 0.058, 0.054, 0.054), (-0.65, 0.0, 0.072, 0.068)], 14)(sx * 0.175))
    # the cheek (the round of the jaw) and the nostril
    cj = POLL + HDIR * (0.16 * HLEN) - HUP * 0.1
    ellipsoid(P(cj.x, cj.y, sx * 0.06), (0.055, 0.105, 0.11), 10)
    nz = POLL + HDIR * (0.94 * HLEN) + HUP * 0.0
    ellipsoid(P(nz.x, nz.y, sx * 0.04), (0.03, 0.04, 0.035), 8)
    # the brow over the eye
    bw = POLL + HDIR * (0.25 * HLEN) + HUP * 0.05
    ellipsoid(P(bw.x, bw.y, sx * 0.062), (0.03, 0.05, 0.025), 8)
bmesh.ops.recalc_face_normals(body, faces=body.faces)
me = bpy.data.meshes.new('horse_raw')
body.to_mesh(me)
body.free()
ob = bpy.data.objects.new('horse_raw', me)
bkit.scene.collection.objects.link(ob)
rm = ob.modifiers.new('remesh', 'REMESH')
rm.mode = 'VOXEL'
rm.voxel_size = 0.01
rm.use_smooth_shade = True
sm = ob.modifiers.new('smooth', 'SMOOTH')
sm.factor = 0.5
sm.iterations = 4
dc = ob.modifiers.new('decimate', 'DECIMATE')
dc.ratio = 0.085
dg = bpy.context.evaluated_depsgraph_get()
skin = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
bpy.data.objects.remove(ob)
hp = part('horse')
hp.bm.from_mesh(skin)
for f in hp.bm.faces:
    f.smooth = True
print('[gaema] horse faces', len(hp.bm.faces))
BVH = BVHTree.FromBMesh(hp.bm)


def extent(c, n, reach=2.0):
    """How far the horse reaches from point c along the unit direction n (None when it does not)."""
    hit = BVH.ray_cast(c + n * reach, -n, reach)
    return None if hit[0] is None else reach - hit[3]


# eyes
for sx in (-1, 1):
    c2 = POLL + HDIR * (0.27 * HLEN) + HUP * 0.03
    e = extent(P(c2.x, c2.y, 0), Vector((sx, 0, 0)))
    c = P(c2.x, c2.y, sx * ((e or 0.1) - 0.012))
    rs = []
    for j in range(1, 6):
        ph = math.pi * j / 6
        rs.append([c + Vector((0.021 * math.cos(ph), 0.021 * math.sin(ph) * math.cos(2 * math.pi * k / 10), 0.021 * math.sin(ph) * math.sin(2 * math.pi * k / 10))) for k in range(10)])
    grid_surface('eye', [r + [r[0]] for r in rs])
    grid_surface('eye', [list(reversed(r + [r[0]])) for r in rs])


# mane (roached, standing through the neck armour) and the knotted tail
def hair_tube(name, pts, n=10):
    rs = []
    for i, (c, r) in enumerate(pts):
        a = pts[max(i - 1, 0)][0]
        b = pts[min(i + 1, len(pts) - 1)][0]
        t = (b - a).normalized()
        u = t.cross(Vector((1, 0, 0))).normalized()
        v = t.cross(u)
        rs.append([c + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r for k in range(n + 1)])
    grid_surface(name, rs)


crest = []
for i in range(15):
    t = i / 14
    f = 0.56 + (0.955 - 0.56) * t
    z = 1.5
    top = BVH.ray_cast(P(f, 2.4, 0), Vector((0, 0, -1)), 2.0)
    zt = top[0].z if top[0] is not None else z
    crest.append((f, zt))
rows = [[], [], [], [], []]
for (f, zt) in crest:
    for q, (dx, dz) in enumerate(((-0.028, -0.03), (-0.024, 0.045), (0, 0.075), (0.024, 0.045), (0.028, -0.03))):
        rows[q].append(P(f, zt + dz, dx))
grid_surface('mane', rows)
# forelock
hair_tube('mane', [(P(1.0, 1.685, 0), 0.03), (P(1.06, 1.65, 0), 0.034), (P(1.11, 1.57, 0), 0.02), (P(1.13, 1.51, 0), 0.004)], 8)
tail = [(P(-0.86, 1.22), 0.04), (P(-0.95, 1.20), 0.04), (P(-1.02, 1.12), 0.038), (P(-1.06, 1.0), 0.036), (P(-1.075, 0.9), 0.05), (P(-1.08, 0.84), 0.056), (P(-1.08, 0.79), 0.032),
        (P(-1.085, 0.7), 0.046), (P(-1.09, 0.58), 0.044), (P(-1.085, 0.45), 0.032), (P(-1.07, 0.34), 0.008)]
hair_tube('mane', tail, 12)
# the cord that knots the tail
ring = [P(-1.078, 0.79) + Vector((0.037 * math.cos(a * math.pi / 8), 0.037 * math.sin(a * math.pi / 8), 0)) for a in range(17)]
sweep('edging', ring, (0, 0, 1), [(math.cos(q * math.pi / 3) * 0.009, math.sin(q * math.pi / 3) * 0.012) for q in range(7)])


# ------------------------------------------------------------------ lamellae on a grid of points
def lamellae(name, G, closed, lift=0.012, thick=0.004, tuck=1.32, gap=0.0):
    """G[column][row] are points on the armour's surface, row 0 the lowest (or None). Each plate
    spans two neighbouring columns and one row, its top tucked under the row above, the lower corners cut."""
    bm = part(name).bm
    ncol = len(G)
    count = 0
    for k in range(ncol if closed else ncol - 1):
        A, B = G[k], G[(k + 1) % ncol]
        for j in range(min(len(A), len(B))):
            if A[j] is None or B[j] is None:
                continue
            a0, b0 = A[j], B[j]
            if j + 1 < len(A) and j + 1 < len(B) and A[j + 1] is not None and B[j + 1] is not None:
                a1 = a0 + (A[j + 1] - a0) * tuck
                b1 = b0 + (B[j + 1] - b0) * tuck
            elif j > 0 and A[j - 1] is not None and B[j - 1] is not None:
                a1 = a0 + (a0 - A[j - 1]) * 0.9
                b1 = b0 + (b0 - B[j - 1]) * 0.9
            else:
                continue
            across = (b0 - a0)
            w = across.length
            if w < 0.012:
                continue
            ax = across / w
            up = ((a1 - a0) + (b1 - b0)) * 0.5
            n = ax.cross(up).normalized()
            g = min(gap, w * 0.1)
            ch = w * 0.24
            upn = up.normalized()
            # outline, from the top left round: the lower corners cut off
            # the left edge runs a little under the neighbour, as laced plates overlap
            la = -ax * 0.006 - n * 0.003
            pts = [a1 + la, b1, b0 + upn * ch + n * lift * 0.8, b0 - ax * ch + n * lift, a0 + ax * ch + n * lift, a0 + la + upn * ch + n * lift * 0.6]
            front = [bm.verts.new(p + n * thick) for p in pts]
            back = [bm.verts.new(p) for p in pts]
            f = bm.faces.new(front)
            if f.normal.dot(n) < 0:
                f.normal_flip()
            for q in range(1, 6):
                q2 = (q + 1) % 6
                sf = bm.faces.new((front[q], back[q], back[q2], front[q2]))
                cen = (pts[q] + pts[q2]) * 0.5 - (a0 + b0 + a1 + b1) * 0.25
                if sf.normal.dot(cen) < 0:
                    sf.normal_flip()
            count += 1
    return count


def resample(curve, step, first=0.0):
    """Points along a polyline (given from the top down) every `step` of arc length, counted from its lower end."""
    pts = list(reversed(curve))
    out = []
    acc = 0.0
    want = first
    for i in range(len(pts) - 1):
        seg = (pts[i + 1] - pts[i]).length
        while want <= acc + seg and seg > 1e-9:
            out.append(pts[i].lerp(pts[i + 1], (want - acc) / seg))
            want += step
        acc += seg
    return out


STEP = 0.078
if not BARE:
    # ---- the body bard: one skirt round the horse, hanging from the back to the knees
    A_F, B_F = -0.60, 0.44   # the ends of the plan's straight run (rear, front)
    HEM = 0.50
    cols = []
    NS, NR = 18, 17

    def column(cf, n, zcap, hem):
        c0 = P(cf, 0, 0)
        curve = []
        D = None
        ztop = None
        z = 1.5
        while z >= hem - 1e-6:
            if z <= zcap:
                e = extent(Vector((c0.x, c0.y, z)), n)
                if D is None:
                    if e is not None:
                        D = e
                        ztop = z
                else:
                    D = max(D, e or 0.0)
                if D is not None:
                    r = D + 0.022 + 0.05 * (ztop - z) / max(0.2, ztop - hem)
                    curve.append(Vector((c0.x, c0.y, z)) + n * r)
            z -= 0.01
        return curve

    plan = []
    for i in range(NS + 1):     # right side, front to rear
        plan.append((B_F + (A_F - B_F) * i / NS, Vector((1, 0, 0)), 9.0, HEM))
    for i in range(1, NR):      # round the rump
        a = math.pi * i / NR
        plan.append((A_F, Vector((math.cos(a), math.sin(a), 0)), 9.0, HEM))
    for i in range(NS + 1):     # left side, rear to front
        plan.append((A_F + (B_F - A_F) * i / NS, Vector((-1, 0, 0)), 9.0, HEM))
    for i in range(1, NR):      # round the breast: its top follows the root of the neck
        a = math.pi + math.pi * i / NR
        cs = abs(math.sin(a))  # 1 dead ahead
        plan.append((B_F, Vector((math.cos(a), math.sin(a), 0)), 1.34 - 0.15 * cs ** 1.5, HEM + 0.05 * cs))
    G = []
    hem_pts = []
    for (cf, n, zcap, hem) in plan:
        cv = column(cf, n, zcap, hem)
        G.append(resample(cv, STEP))
        hem_pts.append((cv[-1], n))
    # the tail comes out through the crupper
    for k, (cf, n, zcap, hem) in enumerate(plan):
        if cf == A_F and n.y > 0.99:
            G[k] = [None if (p is not None and 1.1 < p.z < 1.25) else p for p in G[k]]
    nb = lamellae('iron', G, True)
    # the red binding along the hem, and down the spine where the two sides meet
    hp_ = [p + n * 0.012 for (p, n) in hem_pts]
    hp_.append(hp_[0])
    sweep('edging', hp_, lambda i: hem_pts[i % len(hem_pts)][1], [(-0.009, -0.03), (0.009, -0.03), (0.009, 0.03), (-0.009, 0.03), (-0.009, -0.03)], smooth=False)
    spine = []
    for i in range(40):
        f = A_F - 0.16 + (B_F - A_F + 0.16) * i / 39
        top = BVH.ray_cast(P(f, 2.4, 0), Vector((0, 0, -1)), 2.0)
        spine.append(Vector((0, -f, top[0].z + 0.03)))
    sweep('edging', spine, (1, 0, 0), [(-0.035, 0), (-0.03, 0.012), (0.03, 0.012), (0.035, 0)], smooth=False)

    # ---- the neck armour: rings of plates from the throat-latch down over the shoulders
    def path_pts(pts2, step):
        out = []
        for i in range(len(pts2) - 1):
            a, b = Vector(pts2[i]), Vector(pts2[i + 1])
            m = max(1, int((b - a).length / step))
            for q in range(m):
                out.append(a.lerp(b, q / m))
        out.append(Vector(pts2[-1]))
        return out

    axis = path_pts([(0.9, 1.545), (0.83, 1.46), (0.72, 1.33), (0.60, 1.2), (0.52, 1.10), (0.45, 0.99), (0.4, 0.9)], 0.01)
    NA = 13
    angs = [math.radians(9 + (180 - 9) * i / NA) for i in range(NA + 1)]
    Gn = [[] for _ in range(2 * NA + 1)]
    ring_pts = resample([Vector((a.x, a.y, 0)) for a in axis], 0.074)
    ring_pts = list(reversed(ring_pts))  # from the head down
    prev = {}
    rows_n = []
    for ri, c2 in enumerate(ring_pts):
        nxt = ring_pts[min(ri + 1, len(ring_pts) - 1)]
        prv = ring_pts[max(ri - 1, 0)]
        t = (nxt - prv).normalized()  # down the neck
        u = Vector((-t.y, t.x, 0))
        if u.y < 0:
            u = -u  # the crest side (up and back)
        c = P(c2.x, c2.y, 0)
        row = []
        for ci in range(2 * NA + 1):
            # columns run from the right of the crest, under the throat, to the left of the crest
            if ci <= NA:
                a = angs[ci]
                sx = 1
            else:
                a = angs[2 * NA - ci]
                sx = -1
            d2 = u * math.cos(a)
            d = Vector((sx * math.sin(a), -d2.x, d2.y)).normalized()
            e = extent(c, d, 1.2) or 0.05
            key = ci
            if key in prev:
                e = max(prev[key] - 0.002, min(e, prev[key] + 0.016))
            prev[key] = e
            row.append(c + d * (e + 0.02))
        rows_n.append(row)
    rows_n.reverse()  # row 0 the lowest
    for ci in range(2 * NA + 1):
        Gn[ci] = [rows_n[r][ci] for r in range(len(rows_n))]
    nn = lamellae('iron', Gn, False, lift=0.007)
    low = [rows_n[0][ci] for ci in range(2 * NA + 1)]
    LC = sum(low, Vector()) / len(low)
    sweep('edging', low, lambda i: (low[i] - LC), [(-0.009, -0.03), (0.009, -0.03), (0.009, 0.03), (-0.009, 0.03), (-0.009, -0.03)], smooth=False)
    for side in (0, 2 * NA):
        edge = [rows_n[r][side] for r in range(len(rows_n))]
        sweep('edging', edge, (1, 0, 0), [(-0.016, 0.0), (0.016, 0.0), (0.016, 0.016), (-0.016, 0.016), (-0.016, 0.0)], smooth=False)
    print('[gaema] plates', nb, nn)

    # ---- the chamfron (마주): a face plate with a ridge, cheek plates round the eyes, an upright crest plate
    NT, NTH = 28, 32
    rows = []
    keep = []
    for i in range(NT + 1):
        t = 0.0 + 0.9 * i / NT
        c2 = POLL + HDIR * (t * HLEN) + HUP * 0.0
        c = P(c2.x, c2.y, 0)
        span = math.radians(118 - 52 * t ** 1.3)
        row = []
        for q in range(NTH + 1):
            a = -span + 2 * span * q / NTH
            d2 = HUP * math.cos(a) - Vector((HUP.y, -HUP.x)) * 0.0
            d = Vector((math.sin(a), -HUP.x * math.cos(a), HUP.y * math.cos(a))).normalized()
            e = extent(c, d, 0.8) or 0.06
            ridge = 0.012 * max(0.0, 1 - abs(a) / 0.22)
            row.append(c + d * (e + 0.012 + ridge))
        rows.append(row)
    eye_c = [None, None]
    for sx_i, sx in enumerate((-1, 1)):
        c2 = POLL + HDIR * (0.27 * HLEN) + HUP * 0.03
        e = extent(P(c2.x, c2.y, 0), Vector((sx, 0, 0)))
        eye_c[sx_i] = P(c2.x, c2.y, sx * (e or 0.1))
    bmc = part('chamfron').bm
    orig = [[p.copy() for p in row] for row in rows]
    for row in rows:
        for p in row:
            for ec in eye_c:
                d = (p - ec).length
                if d < 0.07:
                    # the plate's edge is drawn out to a round opening over the eye
                    p += (p - ec).normalized() * (0.04 + 0.03 * (d / 0.07) - d) if d > 1e-6 else Vector()
    vsg = [[bmc.verts.new(p) for p in row] for row in rows]
    for i in range(NT):
        for q in range(NTH):
            cen = (orig[i][q] + orig[i][q + 1] + orig[i + 1][q] + orig[i + 1][q + 1]) * 0.25
            if min((cen - eye_c[0]).length, (cen - eye_c[1]).length) < 0.022:
                continue
            for wind in (0, 1):
                quad = (vsg[i][q], vsg[i][q + 1], vsg[i + 1][q + 1], vsg[i + 1][q])
                if wind:
                    quad = tuple(bmc.verts.new(v.co) for v in reversed(quad))
                f = bmc.faces.new(quad)
                f.smooth = True
    # the seams where the cheek plates are riveted to the face plate, and rivets along them
    for sx in (-1, 1):
        q = NTH // 2 + sx * 6
        seam = [rows[i][q] for i in range(NT + 1)]
        sweep('chamfron', seam, lambda i: (rows[i][q] - rows[i][NTH // 2]), [(-0.007, 0.0), (0.007, 0.0), (0.007, 0.005), (-0.007, 0.005), (-0.007, 0.0)], smooth=False)
        for i in range(1, NT, 3):
            pnt = rows[i][q]
            nrm = (pnt - P((POLL + HDIR * (0.9 * i / NT * HLEN)).x, (POLL + HDIR * (0.9 * i / NT * HLEN)).y, 0)).normalized()
            beam_between('gilt', pnt, pnt + nrm * 0.012, 0.007, 0.004, 8)
    # the crest plate standing at the poll, three-lobed, flared back
    lob = []
    for i in range(33):
        a = math.pi * i / 32
        r = 0.085 + 0.03 * abs(math.sin(a * 3))
        lob.append((math.cos(a) * r * 1.15, math.sin(a) * r))
    cp = P(POLL.x - 0.02, POLL.y + 0.035, 0)
    tilt = Vector((0, 0.3, 0.95)).normalized()  # leaning back
    bmc2 = part('chamfron').bm
    for wind in (0, 1):
        vs = [bmc2.verts.new(cp + Vector((x, 0, 0)) + tilt * z + Vector((0, 0.03 * (abs(x) / 0.15) ** 2, 0))) for (x, z) in lob]
        ctr = bmc2.verts.new(cp)
        for i in range(len(vs) - 1):
            bmc2.faces.new((ctr, vs[i], vs[i + 1]) if wind else (ctr, vs[i + 1], vs[i]))

# ------------------------------------------------------------------ the tack: saddle, pad, girth, stirrups, bit and reins, the plume-holder


def back_z(f, x=0.0):
    for k in range(12):
        top = BVH.ray_cast(P(f, 2.4, x * (1 - 0.08 * k)), Vector((0, 0, -1)), 1.5)
        if top[0] is not None:
            return top[0].z + (0.045 if not BARE else 0.0) - 0.4 * abs(x) * 0.08 * k
    return 1.3


def over_back(f, half, n=12, lift=0.0, drop=0.0):
    """Points across the back at station f, from the right side over the spine to the left."""
    pts = []
    for i in range(n + 1):
        x = -half + 2 * half * i / n
        pts.append(P(f, back_z(f, x) + lift - drop * (abs(x) / half) ** 2, x))
    return pts


S0, S1 = -0.14, 0.3  # cantle and pommel stations
# the pad under the saddle (안장깔개) and the flaps that hang at each side (장니)
LIFT = 0.05 if not BARE else 0.006


def wrap(f, a0, a1, n, lift=0.0, zc=1.02):
    """Points round the barrel at station f, from angle a0 to a1 (0 straight up, positive to the right)."""
    pts = []
    c = P(f, zc, 0)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        d = Vector((math.sin(a), 0, math.cos(a)))
        e = extent(c, d, 1.5) or 0.3
        pts.append(c + d * (e + LIFT + lift))
    return pts


rows = [wrap(S0 - 0.07 + (S1 - S0 + 0.14) * i / 10, math.radians(-62), math.radians(62), 16, 0.0) for i in range(11)]
grid_surface('pad', rows)
grid_surface('pad', [list(reversed(r)) for r in rows])
# the flaps hang only on the bare horse: on the armoured one the bard covers the flanks, and the murals
# show the rider's legs and stirrups straight over the plates
for sx in ((-1, 1) if BARE else ()):
    rows = []
    for i in range(7):
        f = S0 + 0.03 + (S1 - S0 - 0.06) * i / 6
        r = wrap(f, sx * math.radians(50), sx * math.radians(62), 2, 0.008)
        wide = max((extent(P(f, zz, 0), Vector((sx, 0, 0))) or 0.0) for zz in (0.95, 1.0, 1.05, 1.1)) + (0.085 if not BARE else 0.012)
        for zz in (1.12, 1.02, 0.92, 0.82, 0.76):
            r.append(P(f, zz, sx * max(wide, abs(r[2].x) * 0.0 + wide)))
        rows.append(r)
    grid_surface('leather', rows)
    grid_surface('leather', [list(reversed(r)) for r in rows])
# the seat: two side bars and a hollow seat between the bows
rows = []
for i in range(9):
    f = S0 + (S1 - S0) * i / 8
    dip = 0.02 + 0.04 * (2 * i / 8 - 1) ** 2
    rows.append(wrap(f, math.radians(-38), math.radians(38), 10, dip))
grid_surface('saddle', rows)
grid_surface('saddle', [list(reversed(r)) for r in rows])
# the bows (안교): upright arched boards, faced in gilt bronze with a dark rim
for (f, h, w, lean, nm) in ((S1, 0.17, 0.165, -0.1, 'pommel'), (S0, 0.16, 0.19, 0.22, 'cantle')):
    zb = back_z(f) - 0.02
    arch = []
    for i in range(17):
        a = math.pi * i / 16
        arch.append((math.cos(a) * w, math.sin(a) ** 0.8 * h))
    # the feet of the bow come down each side of the back
    outline = [(w, -0.13), (w * 0.72, -0.15)] + [(x * 0.55, -0.02 + 0.05 * (1 - abs(x) / w)) for (x, z) in arch[::-1][3:-3]][::-1] + [(-w * 0.72, -0.15), (-w, -0.13)] + [(x, z) for (x, z) in reversed(arch)]
    bm = part('gilt').bm
    lay = lambda x, z, off: Vector((x, -f + off + lean * z, zb + z))
    for off, flip in ((-0.016, False), (0.016, True)):
        vs = [bm.verts.new(lay(x, z, off)) for (x, z) in outline]
        fc = bm.faces.new(vs)
        want = Vector((0, -1 if not flip else 1, 0))
        if fc.normal.dot(want) < 0:
            fc.normal_flip()
    rim = [lay(x, z, 0) for (x, z) in outline] + [lay(*outline[0], 0)]
    sweep('tackIron', rim, (0, 1, 0), [(-0.02, -0.006), (0.02, -0.006), (0.02, 0.008), (-0.02, 0.008), (-0.02, -0.006)], smooth=False)
# the girth
for f in (0.1,):
    ring = []
    for i in range(41):
        a = 2 * math.pi * i / 40
        d = Vector((math.sin(a), 0, math.cos(a)))
        c = P(f, 1.02, 0)
        e = extent(c, d, 1.5) or 0.3
        ring.append((c + d * (e + (0.01 if (BARE or d.z < -0.5) else 0.05)), d))
    if not BARE:
        ring = [(p, d) for (p, d) in ring if d.z < -0.2]
    sweep('leather', [p for (p, d) in ring], lambda i: Vector((0, 1, 0)), [(-0.03, 0.0), (0.03, 0.0), (0.03, 0.008), (-0.03, 0.008), (-0.03, 0.0)], smooth=False)
# stirrups (등자): a leather from the saddle bar, a long-shanked ring of wood clad in iron
for sx in (-1, 1):
    f = 0.16
    e = max((extent(P(f, zz, 0), Vector((sx, 0, 0))) or 0.0) for zz in (0.9, 0.95, 1.0, 1.05, 1.1)) + (0.1 if not BARE else 0.03)
    top = P(f, back_z(f, sx * 0.2) + 0.03, sx * 0.21)
    eye = P(f, 0.86, sx * e)
    sweep('leather', [top, P(f, 1.12, sx * (e - 0.02)), eye], (0, 1, 0), [(-0.014, -0.003), (0.014, -0.003), (0.014, 0.003), (-0.014, 0.003), (-0.014, -0.003)], smooth=False)
    box('tackIron', eye.x, eye.y, eye.z - 0.045, 0.012, 0.03, 0.1)
    ring = [Vector((eye.x, eye.y + 0.07 * math.sin(a * math.pi / 12), eye.z - 0.165 + 0.075 * math.cos(a * math.pi / 12))) for a in range(25)]
    sweep('tackIron', ring, (1, 0, 0), [(-0.011, -0.007), (0.011, -0.007), (0.011, 0.007), (-0.011, 0.007), (-0.011, -0.007)], smooth=False)
    box('tackIron', eye.x, eye.y, eye.z - 0.243, 0.05, 0.1, 0.012)
# the bit's cheek plates (경판), the headstall and the reins
mouth2 = POLL + HDIR * (0.86 * HLEN) - HUP * 0.075
for sx in (-1, 1):
    e = extent(P(mouth2.x, mouth2.y, 0), Vector((sx, 0, 0))) or 0.05
    m = P(mouth2.x, mouth2.y, sx * (e + (0.02 if not BARE else 0.006)))
    beam_between('gilt', m, m + Vector((sx * 0.006, 0, 0)), 0.042, 0.042, 16)
    beam_between('tackIron', m + Vector((sx * 0.006, 0, 0)), m + Vector((sx * 0.012, 0, 0)), 0.012, 0.008, 8)
    hand = P(S1 + 0.02, back_z(S1) + 0.16, sx * 0.03)
    pts = []
    for i in range(17):
        t = i / 16
        p = m.lerp(hand, t)
        p.z -= 0.12 * math.sin(math.pi * t) * (1 - 0.3 * t)
        p.x += sx * 0.16 * math.sin(math.pi * t)
        pts.append(p)
    sweep('leather', pts, (1, 0, 0), [(-0.009, -0.002), (0.009, -0.002), (0.009, 0.002), (-0.009, 0.002), (-0.009, -0.002)], smooth=False)
    # cheek strap from the bit up to the poll
    cs = []
    for i in range(9):
        t = i / 8
        c2 = (mouth2 + HUP * 0.05 * t).lerp(POLL + HDIR * 0.06 * HLEN - HUP * 0.02, t)
        e2 = extent(P(c2.x, c2.y, 0), Vector((sx, 0, 0))) or 0.06
        cs.append(P(c2.x, c2.y, sx * (e2 + (0.024 if not BARE else 0.006))))
    sweep('leather', cs, (0, 1, 0), [(-0.009, -0.002), (0.009, -0.002), (0.009, 0.002), (-0.009, 0.002), (-0.009, -0.002)], smooth=False)
if not BARE:
    # the plume-holder (기생): a bent iron rod off the croup, a fan of dark feathers at its head
    base = P(-0.42, back_z(-0.42), 0)
    rod = [base, base + Vector((0, 0.03, 0.14)), base + Vector((0, 0.1, 0.3)), base + Vector((0, 0.24, 0.43)), base + Vector((0, 0.4, 0.5))]
    dense = []
    for i in range(len(rod) - 1):
        for q in range(4):
            dense.append(rod[i].lerp(rod[i + 1], q / 4))
    dense.append(rod[-1])
    sweep('tackIron', dense, (1, 0, 0), [(math.cos(q * math.pi / 3) * 0.011, math.sin(q * math.pi / 3) * 0.011) for q in range(7)])
    box('tackIron', base.x, base.y, base.z - 0.012, 0.16, 0.12, 0.02)
    tip = rod[-1]
    for i in range(9):
        a = math.radians(-58 + 116 * i / 8)
        for wind in (0, 1):
            rowsf = []
            for j in range(9):
                t = j / 8
                ln = 0.52 - 0.1 * abs(i - 4) / 4
                curl = 0.22 * t * t
                c = tip + Vector((math.sin(a) * ln * t * 0.75, ln * t * 0.55 + curl * 0.5, ln * t * 0.8 * math.cos(a) - curl * 0.3))
                wdt = 0.045 * math.sin(math.pi * min(1, t * 1.1 + 0.08)) + 0.004
                side = Vector((math.cos(a), 0, -math.sin(a)))
                rowsf.append([c - side * wdt, c + Vector((0, -0.006, 0.006)), c + side * wdt])
            grid_surface('plume', rowsf if wind else [list(reversed(r)) for r in rowsf])

# ------------------------------------------------------------------ materials
M = {}
nt, b = make(M, 'horse', 0.62)
c = coord(nt)
coat = ramp(nt, noise(nt, 5, 6, c), [(0.3, (0.13, 0.055, 0.025)), (0.7, (0.2, 0.09, 0.04))])
# black points: the legs darken below the knee and hock, the hooves slate, the muzzle dark
legs = bkit.height_grime(nt, 0.3, 0.62)
col = mix_rgb(nt, legs, (0.012, 0.01, 0.009), coat)
hoof = bkit.height_grime(nt, 0.05, 0.062)
col = mix_rgb(nt, hoof, (0.09, 0.085, 0.075), col)
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
link(nt, c, sep.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -1.25
mr.inputs['From Max'].default_value = -1.37
link(nt, sep.outputs['Y'], mr.inputs['Value'])
col = mix_rgb(nt, mr.outputs['Result'], col, (0.02, 0.015, 0.013))
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'mane', 0.75)
link(nt, ramp(nt, noise(nt, 40, 4, coord(nt)), [(0.4, (0.008, 0.007, 0.006)), (0.6, (0.03, 0.025, 0.02))]), b.inputs['Base Color'])
nt, b = make(M, 'eye', 0.15)
b.inputs['Base Color'].default_value = (0.01, 0.006, 0.004, 1)


def iron(name, rough, lo, hi, rust, worn):
    """Blackened forged iron (the finds are rust now; new, the plates were dark and oiled): a little
    rust in patches, rougher than the bare metal, and the edges worn bright where they rub."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    base = ramp(nt, noise(nt, 55, 3, c), [(0.3, lo), (0.7, hi)])
    r = ramp(nt, noise(nt, 9, 6, c), [(0.6, (0, 0, 0)), (0.78, (1, 1, 1))])
    col = mix_rgb(nt, r, base, rust)
    wear = edge_mask(nt, 0.01)
    col = mix_rgb(nt, wear, col, worn)
    link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, bkit.math_node(nt, 'SUBTRACT', bkit.math_node(nt, 'MAXIMUM', r, 0.0), bkit.math_node(nt, 'MULTIPLY', wear, 0.5)), rough, 0.85)
    bkit.bump(nt, b, noise(nt, 140, 4, c), 0.25, 0.002)


iron('iron', 0.5, (0.07, 0.07, 0.072), (0.13, 0.13, 0.135), (0.17, 0.1, 0.06), (0.36, 0.35, 0.34))
iron('chamfron', 0.45, (0.08, 0.08, 0.082), (0.14, 0.14, 0.145), (0.17, 0.1, 0.06), (0.4, 0.39, 0.38))
iron('tackIron', 0.55, (0.06, 0.06, 0.062), (0.11, 0.11, 0.115), (0.15, 0.09, 0.05), (0.3, 0.29, 0.28))
nt, b = make(M, 'gilt', 0.32, 1.0)
col = ramp(nt, noise(nt, 30, 4, coord(nt)), [(0.4, (0.72, 0.5, 0.2)), (0.6, (0.93, 0.7, 0.3))])
tarn = ramp(nt, noise(nt, 6, 5, coord(nt)), [(0.6, (0, 0, 0)), (0.8, (1, 1, 1))])
link(nt, mix_rgb(nt, tarn, col, (0.3, 0.24, 0.12)), b.inputs['Base Color'])
bkit.rough_map(nt, b, tarn, 0.28, 0.7)
for nm, lo, hi, rg in (('edging', (0.3, 0.02, 0.015), (0.42, 0.04, 0.03), 0.8), ('pad', (0.26, 0.03, 0.02), (0.36, 0.05, 0.035), 0.9),
                       ('leather', (0.05, 0.03, 0.018), (0.09, 0.055, 0.03), 0.6), ('saddle', (0.035, 0.012, 0.01), (0.06, 0.02, 0.015), 0.4),
                       ('plume', (0.01, 0.009, 0.008), (0.035, 0.03, 0.028), 0.7)):
    nt, b = make(M, nm, rg)
    col = ramp(nt, noise(nt, 18, 5, coord(nt)), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.02), col, tuple(min(1, x * 1.6) for x in hi))
    link(nt, col, b.inputs['Base Color'])
M = {k: v for k, v in M.items() if k in bkit.PARTS}

VIEWS = (((3.4, -3.4, 1.6), (0, -0.2, 0.95), 40), ((3.6, -0.3, 1.1), (0, -0.25, 0.95), 40), ((-3.0, 2.8, 1.8), (0, -0.1, 0.9), 40), ((1.0, -2.6, 1.6), (0, -1.0, 1.35), 50))
vkit.finish(OUT, M, {'horse': 0.5, 'iron': 1, 'chamfron': 0.25, 'mane': 0.25, 'eye': 0.03, 'edging': 0.25, 'pad': 0.25, 'leather': 0.25,
                     'saddle': 0.25, 'gilt': 0.25, 'tackIron': 0.25, 'plume': 0.25},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.25, ground=0.0,
            pbr=('iron', 'chamfron', 'tackIron', 'gilt'), pbr_scale=0.5,
            thin=('pad', 'saddle', 'leather', 'plume', 'eye'), solid=('edging', 'tackIron'))
