"""
The gilt-bronze wick scissors of Wolji (경주 동궁과 월지 출토 금동가위), for trimming lamp and candle wicks.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/wick-scissors.py -- \
        static/models/props/wick-scissors.glb [--preview <png>] [--quick]

RECORD: found in 1975 in the palace pond Wolji (Anapji), Gyeongju; Gyeongju National Museum; 25.5 cm long;
Unified Silla, 7th to 8th century; gilt bronze, most of the gilding now gone; a Treasure (numbered 1844 in
a wiki listing, to confirm). Each blade carries a raised half-round rim along its outer edge, so that when
the blades close the two rims make a little box and the cut wick falls into it instead of onto the table.
The handle arms are chased with vine scrolls on a ground of punched rings (어자문, fish roe).
READING: the loop handles' size, the open angle, the depth of the rims; the chasing as a pattern in the
metal's relief rather than modelled cut by cut.
INVENTION: none intended. The gilding is shown worn through, as it is now.

Z is up and the scissors lie flat, slightly open, the pivot at the origin, the blades toward +X.
"""
import math
import os
import sys
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import link, math_node, ramp, noise, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

T = 0.0026          # the metal's thickness
OPEN = math.radians(1.6)
BL = 0.075          # pivot to the tip of the blade
AL = 0.135          # pivot to the far side of the loop
RO, RI = 0.0195, 0.0125   # the loop's outer and inner radius


def half(sgn, z0):
    """One half of the scissors, lying on z0, turned by sgn * OPEN about the pivot."""
    name = 'gilt'
    rot = Matrix.Rotation(sgn * OPEN, 4, 'Z')
    # the arm: a flat bar tapering from the pivot boss to the loop, slightly bowed
    arm = []
    for i in range(13):
        t = i / 12
        x = -t * (AL - RO * 1.6)
        y = sgn * (0.004 + 0.006 * math.sin(t * math.pi * 0.9))
        w = 0.0062 - 0.0014 * t
        arm.append((x, y, w))
    pts_top = []
    p = bkit.part(name)
    bm = p.bm
    ring = []
    for (x, y, w) in arm:
        q = [rot @ Vector((x, y + s_ * w / 2, z0 + h)) for s_, h in ((-1, 0), (1, 0), (1, T), (-1, T))]
        ring.append([bm.verts.new(v) for v in q])
    for i in range(len(ring) - 1):
        for k in range(4):
            k2 = (k + 1) % 4
            bm.faces.new((ring[i][k], ring[i][k2], ring[i + 1][k2], ring[i + 1][k]))
    bm.faces.new(list(reversed(ring[0])))
    bm.faces.new(ring[-1])
    # the loop at the end of the arm: a flat ring
    lx, ly = arm[-1][0] - RO * 0.75, arm[-1][1] + sgn * 0.006
    c = rot @ Vector((lx, ly, 0))
    hk.revolve(name, [(RI, z0 - 0.0003), (RO, z0 - 0.0003), (RO, z0 + T + 0.0003), (RI, z0 + T + 0.0003)], c.x, c.y, 0, seg=40, closed=True)
    # the pivot boss
    bkit.cyl(name, 0, 0, z0, z0 + T, 0.0065, 0.0065, seg=20)
    # the blade: straight edge on the inside, its back rounding to the tip
    blade = []
    n = 14
    for i in range(n + 1):
        t = i / n
        x = t * BL
        back = 0.0105 * (1 - t ** 3) + 0.0025
        blade.append((x, back))
    outline = [(x, -sgn * 0.0003) for (x, _) in blade] + [(x, sgn * b) for (x, b) in reversed(blade)]
    vs_b = [bm.verts.new(rot @ Vector((x, y, z0))) for (x, y) in outline]
    vs_t = [bm.verts.new(rot @ Vector((x, y, z0 + T))) for (x, y) in outline]
    f1 = bm.faces.new(vs_b)
    f2 = bm.faces.new(list(reversed(vs_t)))
    m = len(outline)
    for i in range(m):
        j = (i + 1) % m
        bm.faces.new((vs_b[i], vs_b[j], vs_t[j], vs_t[i]))
    # the half-round rim standing on the blade's back, near the tip: the wick catcher
    cx, cr = BL * 0.6, 0.0135
    wall = []
    for i in range(17):
        a = math.pi * i / 16
        wall.append(Vector((cx + cr * math.cos(a), sgn * cr * math.sin(a) * 0.78, 0)))
    hgt = 0.0065
    rb = [bm.verts.new(rot @ (v + Vector((0, 0, z0 + T)))) for v in wall]
    rt = [bm.verts.new(rot @ (v + Vector((0, 0, z0 + T + hgt)))) for v in wall]
    inn = [bm.verts.new(rot @ (v * 0.92 + Vector((cx * 0.08, 0, z0 + T + hgt)))) for v in wall]
    inb = [bm.verts.new(rot @ (v * 0.92 + Vector((cx * 0.08, 0, z0 + T)))) for v in wall]
    for i in range(16):
        for (a_, b_) in ((rb, rt), (rt, inn), (inn, inb)):
            bm.faces.new((a_[i], a_[i + 1], b_[i + 1], b_[i]))


half(1, 0.0)
half(-1, T)
# the rivet
bkit.cyl('gilt', 0, 0, -0.0006, 2 * T + 0.0012, 0.0026, 0.0026, seg=14)
import bmesh  # noqa: E402
bmesh.ops.recalc_face_normals(bkit.part('gilt').bm, faces=bkit.part('gilt').bm.faces[:])

M = {}
nt, b = hk.gilt(M, 'gilt', wear=0.6)
# the chased vine scroll along the arms, faint in the relief only
c = coord(nt)
vine = math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', bkit.wave(nt, 60, 6, 2, c, direction='X'), 0.5)), 0.06)
bkit.bump(nt, b, vine, 0.15, 0.0002)

VIEWS = (((0.03, -0.22, 0.24), (-0.025, 0, 0.0), 50), ((0.17, -0.09, 0.07), (0.05, 0, 0.005), 50), ((-0.03, 0.0, 0.33), (-0.03, 0, 0.0), 40))
bkit.finish(OUT, M, {'gilt': 1.0}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.006, ground=0.0)
