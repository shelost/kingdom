"""
The gorikal, the ring-pommel sword (환두대도) with a phoenix in its ring, modelled in Blender for the relic
hall: the sword every Samhan kingdom shares and the measure for every other blade on its floor.

    blender -b --python scripts/blender/ring-sword.py -- static/models/relics/ring-sword.glb [--preview <png>] [--quick]

RECORD: ring-pommel swords from the tombs of Silla, Baekje, Gaya and Goguryeo (3rd-7th century), about
86 cm: straight, single-edged, the handle a quarter of the whole. The pommel is cast flat in gilt metal: an
oval ring squared off at its foot, a phoenix's head inside it cut from the same plate, in profile, its crest
swept back and its beak hooked (static/research/silla-ring-pommel-phoenix.jpg). The outline of the ring,
the head and the openings between them is traced from that photograph, so the pommel is that one's shape.
Below it a gilt band, then the grip, then a gilt collar and no guard (static/research/silla-ring-pommel-swords.jpg).
READING: the rims and the row of beads round the ring's faces (the hall's description; the photographed ring
has worn dragons in their place); the grip of black cord crossed over gold, as the hall describes it; the
tongues on the band and collar; the fuller along the blade's back.
INVENTION: the blade shown bright, as made, not as dug up; the exact cross-section.

Z is up. As the code-built sword stands (src/lib/stage/build/relicSwords.ts, ringSword): the ring at the
bottom with its foot up against the band, the blade rising along +Z to the point at 0.86 m, the ring's flat
faces to -Y and +Y (glTF +Z and -Z). The origin is the bottom of the ring, on the sword's axis. Because the
sword stands point up, the phoenix is upside down here, as it is in the code's own build; the hall turns it.
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
from bkit import part, make, link, noise, ramp, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rk.quick_on_cpu(QUICK)

L = 0.86
SX, SZ = 1.2, 0.68          # the oval of the band, grip and collar (as the code's)
RT = 0.0068                 # the pommel plate's thickness

# ------------------------------------------------------------------ the pommel, traced from the photograph
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'static', 'research', 'silla-ring-pommel-phoenix.jpg')
CROP = (110, 140, 975, 738)          # the ring, the head and the flat foot; the grip below is left out
X_C, Y_TOP = 540, 160                # the ring's middle and its top in the picture
PPM = 805 / 0.066                    # the ring is 6.6 cm across
f, mask = rk.photo_field(REF, CROP, blur=3, test='saturated', pinhole=4000)


def to_xz(x, y):
    # picture pixels (whole picture) to the sword: turned upside down (a rotation, not a mirror), the ring
    # at the bottom and its foot up against the band
    return (-(x - X_C) / PPM, (y - Y_TOP) / PPM)


# The ring is a plain oval band, measured off the picture (outer 805 x 555 px, the opening 616 x 404 px)
# and drawn true, squarer toward its foot; the verdigris on the photographed ring would only roughen it.
OC, OH = to_xz(537, 437), (402 / PPM, 277 / PPM)
IC, IH = to_xz(540, 452), (308 / PPM, 202 / PPM)


def oval_pt(c, h, a):
    ca, sa = math.cos(a), math.sin(a)
    if sa > 0:                         # toward the foot (+Z): squarer
        sa = sa ** 0.6
        ca = math.copysign(abs(ca) ** 0.85, ca)
    return (c[0] + h[0] * ca, c[1] + h[1] * sa)


NO = 96
outer = [oval_pt(OC, OH, 2 * math.pi * i / NO) for i in range(NO)]
inner = [oval_pt(IC, IH, -2 * math.pi * i / NO) for i in range(NO)]      # wound the other way: a hole
rk.traced_sheet('pommel', [outer, inner], RT, lambda p: Vector((p.x, p.z - RT / 2, p.y)))
FOOT0, FOOT1 = (690 - Y_TOP) / PPM, (738 - Y_TOP) / PPM
bkit.box('pommel', 0, 0, (FOOT0 + FOOT1) / 2, 2 * 0.0215, RT * 1.04, FOOT1 - FOOT0)
RING_TOP = FOOT1

# The phoenix's head, traced from inside the opening: crest swept back, the hooked beak, the neck down to the foot.
import numpy as np
h, w = f.shape
yy, xx = np.mgrid[0:h, 0:w]
X = xx + CROP[0]
Y = yy + CROP[1]
grow = 10
inside_open = ((X - 540) / (308 + grow)) ** 2 + ((Y - 452) / (202 + grow)) ** 2 < 1
fh = f * inside_open
loops = rk.trace(fh, 0.5)
loops = [lp for lp in loops if len(lp) > 60]
loops = [[to_xz(x + CROP[0], y + CROP[1]) for (x, y) in rk.rdp(rk.smooth_loop(lp, 13, 3), 0.9)] for lp in loops]
loops = [lp for lp in loops if abs(rk.area(lp)) > 6e-6]
print('[sword] head loops', len(loops))
rk.traced_sheet('pommel', loops, RT * 0.92, lambda p: Vector((p.x, p.z - RT * 0.46, p.y)))
HEAD = loops

# rims along both edges of the band and round the head, on both faces; beads between the band's rims
for (c, hh, d) in ((OC, OH, -0.0011), (IC, IH, 0.0011)):
    pts = [oval_pt(c, (hh[0] + d, hh[1] + d), 2 * math.pi * i / 120) for i in range(121)]
    for side in (-1, 1):
        rk.tube('pommelRim', [Vector((x, side * RT / 2, z)) for (x, z) in pts], 0.00085, 5, 0.6, side=(0, 1, 0), caps=False)
BIG = max(HEAD, key=lambda lp: abs(rk.area(lp)))       # the clipping oval: it lies on the band, no rim there
for lp in HEAD:
    if lp is BIG:
        continue
    rim = []
    for (x, z, tx, tz) in rk.along(lp, 0.0018):
        for s_ in (1, -1):
            px, pz = x - tz * 0.001 * s_, z + tx * 0.001 * s_
            if rk.in_sheet(HEAD, px, pz):
                rim.append((px, pz))
                break
    if len(rim) > 5:
        rim.append(rim[0])
        for side in (-1, 1):
            rk.tube('pommelRim', [Vector((x, side * RT * 0.46, z)) for (x, z) in rim], 0.0007, 5, 0.6, side=(0, 1, 0), caps=False)
# the eye, a raised ring with a bead in it, on both faces (where the photograph shows it)
ex, ez = to_xz(598, 402)
for side in (-1, 1):
    eye = [Vector((ex + 0.0016 * math.cos(2 * math.pi * k / 12), side * RT * 0.46, ez + 0.0016 * math.sin(2 * math.pi * k / 12))) for k in range(13)]
    rk.tube('pommelRim', eye, 0.00055, 5, 0.6, side=(0, 1, 0), caps=False)
    rk.ball('pommelRim', (ex, side * RT * 0.46, ez), 0.0009, 8, 4)
MID = ((OH[0] + IH[0]) / 2, (OH[1] + IH[1]) / 2)
MC = ((OC[0] + IC[0]) / 2, (OC[1] + IC[1]) / 2)
NB = 64
for i in range(NB):
    a = 2 * math.pi * (i + 0.5) / NB
    x, z = oval_pt(MC, MID, a)
    if z > FOOT0 - 0.004:
        continue
    for side in (-1, 1):
        rk.ball('pommelRim', (x, side * (RT / 2 + 0.0001), z), 0.001, 6, 3)

# ------------------------------------------------------------------ band, grip and collar


def oval_lathe(name, prof, rx_scale=SX, rz_scale=SZ, seg=40):
    """A lathe [(r, z)] about Z squashed to the handle's oval."""
    bm = part(name).bm
    rings = []
    for (r, z) in prof:
        rings.append([bm.verts.new(Vector((r * rx_scale * math.cos(2 * math.pi * i / seg), r * rz_scale * math.sin(2 * math.pi * i / seg), z))) for i in range(seg)])
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            fc = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            fc.smooth = True


def tongue(name, z0, direction, length, half, r):
    """A pointed gold tongue lying on each flat of the oval, from z0 toward `direction`."""
    for side in (-1, 1):
        pts = []
        for k in range(9):
            t = k / 8
            pts.append((half * (1 - t ** 1.4), z0 + direction * length * t))
        outline = [(-x, z) for (x, z) in reversed(pts)] + pts[1:]
        bm = part(name).bm
        def on(x, lift):
            # lie on the oval's curve, not flat across it
            q = max(0.0, 1 - (x / (r * SX)) ** 2) ** 0.5
            return side * (r * SZ * q + lift)

        top = [bm.verts.new(Vector((x, on(x, 0.0009), z))) for (x, z) in outline]
        bot = [bm.verts.new(Vector((x, on(x, 0.0002), z))) for (x, z) in outline]
        fs = [bm.faces.new(top), bm.faces.new(list(reversed(bot)))]
        n = len(outline)
        for i in range(n):
            j = (i + 1) % n
            try:
                fs.append(bm.faces.new((top[i], top[j], bot[j], bot[i])))
            except ValueError:
                pass
        import bmesh
        bmesh.ops.recalc_face_normals(bm, faces=fs)
        bmesh.ops.triangulate(bm, faces=fs[:2])


BAND0 = RING_TOP - 0.0045            # the band takes the ring's foot inside it
BAND1 = BAND0 + 0.021
oval_lathe('gold', [(0.0, BAND0), (0.0152, BAND0), (0.0162, BAND0 + 0.0012), (0.0157, BAND0 + 0.003), (0.0157, BAND1 - 0.003), (0.0162, BAND1 - 0.0012), (0.0152, BAND1)])
tongue('gold', BAND1 - 0.002, 1, 0.012, 0.0068, 0.0144)
HANDLE = L / 4
GRIP0, GRIP1 = BAND1, HANDLE - 0.022
GRX = 0.0138
oval_lathe('goldSleeve', [(GRX, GRIP0 - 0.001), (GRX, GRIP1 + 0.001)])
# the cord: black silk cord wound both ways over the gold, crossing in diamonds
TURNS = 7
for direction in (1, -1):
    for start in (0.0, math.pi):
        pts = []
        n = TURNS * 22
        for k in range(n + 1):
            t = k / n
            a = start + direction * t * TURNS * 2 * math.pi
            z = GRIP0 + 0.002 + (GRIP1 - GRIP0 - 0.004) * t
            # over and under: the cord rides a hair higher where it crosses on top
            lift = 0.0009 + 0.00045 * math.cos(a * 2 + (0 if direction > 0 else math.pi))
            pts.append(Vector(((GRX + lift) * SX * math.cos(a), (GRX + lift) * SZ * math.sin(a), z)))
        rk.tube('cord', pts, 0.0019, 6, 0.42, side=(0, 0, 1), caps=True)
oval_lathe('gold', [(0.0, GRIP1), (0.0158, GRIP1), (0.0163, GRIP1 + 0.0012), (0.0154, GRIP1 + 0.003), (0.0154, HANDLE - 0.003), (0.0161, HANDLE - 0.0012), (0.0152, HANDLE), (0.0, HANDLE)], SX * 1.03)
tongue('gold', GRIP1 + 0.002, -1, 0.0115, 0.0066, 0.0143)

# ------------------------------------------------------------------ the blade: single-edged, a fuller along the back
HALF, THICK, TIP = 0.0152, 0.0072, 0.058
BASE = HANDLE
BL = L - BASE
bm = part('blade').bm
rows = []
ST = 44
for i in range(ST + 1):
    t = i / ST
    z = BASE + BL * t
    w = HALF * (1 - 0.05 * t)
    remain = (1 - t) * BL
    if remain < TIP:
        k = 1 - remain / TIP
        w = w * (1 - k ** 1.7) + 0.0003
    b = THICK * (1 - 0.3 * t) / 2
    fd = 0.0007 * min(1.0, (0.7 - t) / 0.05) if t < 0.7 else 0.0           # the fuller runs two thirds
    xb = -w                     # the back
    xe = w                      # the edge
    # back, the fuller's two lips and its floor, the shoulder of the edge bevel, the edge; then the other face
    sec = [(xb, -b), (xb + 0.0045, -b), (xb + 0.0055, -b + fd), (xb + 0.0085, -b + fd), (xb + 0.0095, -b), (w * 0.25, -b * 0.95), (xe, 0.0),
           (w * 0.25, b * 0.95), (xb + 0.0095, b), (xb + 0.0085, b - fd), (xb + 0.0055, b - fd), (xb + 0.0045, b), (xb, b)]
    rows.append([bm.verts.new(Vector((x, y, z))) for (x, y) in sec])
n = len(rows[0])
for j in range(ST):
    for k in range(n):
        k2 = (k + 1) % n
        bm.faces.new((rows[j][k], rows[j][k2], rows[j + 1][k2], rows[j + 1][k]))
bm.faces.new(list(reversed(rows[0])))
bm.faces.new(rows[-1])
# a seat of gold where the blade leaves the collar
oval_lathe('gold', [(0.0, HANDLE), (0.0128, HANDLE), (0.0128, HANDLE + 0.0045), (0.0, HANDLE + 0.0045)], 1.25, 0.6)

# ------------------------------------------------------------------ materials
M = {}
rk.gold(M, 'pommel', 0.3, scale=160, vary=0.12, wear=(1.0, 0.8, 0.44), wear_dist=0.0008, rough_var=(0.22, 0.4),
        grime=(0.2, 0.13, 0.06), grime_amt=0.4, hammer=(900, 0.025))
rk.gold(M, 'pommelRim', 0.26, scale=200, vary=0.1, wear=(1.0, 0.82, 0.46), wear_dist=0.0006)
rk.gold(M, 'gold', 0.28, scale=160, vary=0.1, wear=(1.0, 0.8, 0.44), wear_dist=0.0008, rough_var=(0.2, 0.36))
rk.gold(M, 'goldSleeve', 0.3, scale=200, vary=0.14)
# the cord: black silk, a soft sheen along the twist
nt, b = make(M, 'cord', 0.7)
c = coord(nt)
sc = nt.nodes.new('ShaderNodeMapping')
sc.inputs['Scale'].default_value = (1, 1, 1)
link(nt, c, sc.inputs['Vector'])
twist = bkit.wave(nt, 1400, 3.0, 2.0, sc.outputs['Vector'], 'Z')
link(nt, ramp(nt, twist, [(0.3, (0.008, 0.007, 0.009)), (0.7, (0.024, 0.021, 0.024))]), b.inputs['Base Color'])
bkit.rough_map(nt, b, twist, 0.55, 0.85)
bkit.bump(nt, b, twist, 0.3, 0.0004)
# the blade: bright steel, the polishing strokes along its length
nt, b = make(M, 'blade', 0.2, 1.0)
c = coord(nt)
sc = nt.nodes.new('ShaderNodeMapping')
sc.inputs['Scale'].default_value = (900, 900, 4)
link(nt, c, sc.inputs['Vector'])
strokes = noise(nt, 1.0, 4, sc.outputs['Vector'])
link(nt, ramp(nt, strokes, [(0.35, (0.58, 0.59, 0.61)), (0.65, (0.72, 0.73, 0.75))]), b.inputs['Base Color'])
bkit.rough_map(nt, b, strokes, 0.14, 0.3)

VIEWS = (((0.0, -0.2, 0.03), (0, 0, 0.03), 50), ((0.35, -0.7, 0.55), (0, 0, 0.36), 40), ((0.09, -0.16, 0.12), (0, 0, 0.09), 55))
objs = bkit.finish(OUT, M, {'pommel': 0.5, 'pommelRim': 0.25, 'gold': 0.5, 'goldSleeve': 0.25, 'cord': 0.25, 'blade': 0.5}, tex=TEX, preview=PREVIEW,
                   quick=QUICK, views=VIEWS, ao_distance=0.004, ground=None, bevels={'blade': 0.0005, 'pommel': 0.0008},
                   pbr=('pommel', 'gold', 'cord', 'blade'), pbr_scale=0.5)
print('[sword] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
