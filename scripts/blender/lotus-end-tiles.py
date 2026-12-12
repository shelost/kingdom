"""
Lotus end-tiles (연화문 수막새) of the three kingdoms side by side, and Silla's smiling face tile.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/lotus-end-tiles.py -- \
        static/models/props/lotus-end-tiles.glb [--preview <png>] [--quick]

RECORD: the round end-tile capped the lowest convex tile of each row at the eaves, moulded with a lotus once
Buddhism came. Each kingdom's lotus is its own and is how archaeologists date a site:
  Goguryeo: sharp, narrow, ridged petals (often six or eight) split by raised dividing lines, a big round
  boss at the centre; red-brown or grey.
  Baekje: eight broad, soft petals whose tips turn up in a little curl, small dots between them, a
  boss set with seed dots; the gentlest of the three (the Buyeo and Gongju sites).
  Silla: first taken from Baekje and Goguryeo, then its own; by the seventh century eight petals with a
  central ridge, a ring of beads (연주문) round the edge.
  The face tile (얼굴무늬 수막새) from the Yeongmyosa temple site, Gyeongju, 7th century, Gyeongju National
  Museum (Treasure 2010): a moulded face with a soft smile, called "the smile of Silla"; part of its lower
  right side is broken off.
READING: the measures (about 14–16 cm across) and the counts of petals and dots in each; the relief's
height; the face's features, modelled after photographs, not cast from the tile.
INVENTION: none intended.

Z is up; the tiles stand faces to -Y on their bottom edges at z = 0, along X: Goguryeo, Baekje, Silla, the face.
Behind each the first hand's length of its convex tile, as it sat on the roof.
"""
import math
import os
import sys
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

NR, NA = 24, 72


def petal_field(a, n, width):
    """0..1 across each of n petals at angle a, 1 on the petal's midline."""
    ph = (a * n / (2 * math.pi)) % 1.0
    return max(0.0, 1.0 - abs(ph - 0.5) / width)


def goguryeo(r, a):
    R = 1.0
    if r > 0.86:
        return 0.09 if r < 0.98 else 0.06
    if r < 0.24:
        return 0.16 * math.sqrt(max(0.0, 1 - (r / 0.24) ** 2)) + 0.05
    n = 8
    ph = (a * n / (2 * math.pi)) % 1.0
    # the dividing lines between petals
    if abs(ph) < 0.025 or abs(ph - 1) < 0.025:
        return 0.06
    t = (r - 0.26) / 0.56
    w = 0.42 * math.sin(math.pi * min(1, max(0, t))) ** 0.6 * (1 - 0.6 * t)
    d = abs(ph - 0.5)
    if d < w:
        ridge = 1 - d / max(w, 1e-3)
        return 0.025 + 0.07 * ridge ** 0.7 * (1 - 0.3 * t)
    return 0.015


def baekje(r, a):
    if r > 0.86:
        return 0.07 if r < 0.98 else 0.05
    if r < 0.22:
        base = 0.055
        for k in range(8):
            ang = 2 * math.pi * k / 8
            px, py = 0.13 * math.cos(ang), 0.13 * math.sin(ang)
            if math.hypot(r * math.cos(a) - px, r * math.sin(a) - py) < 0.03:
                return base + 0.025
        if r < 0.03:
            return base + 0.025
        return base
    n = 8
    ph = (a * n / (2 * math.pi)) % 1.0
    t = (r - 0.24) / 0.6
    d = abs(ph - 0.5)
    w = 0.46 * math.sqrt(max(0, math.sin(math.pi * min(1, max(0, t)) * 0.92 + 0.08)))
    if d < w and t < 1.0:
        dome = math.sqrt(max(0, 1 - (d / w) ** 2)) * max(0.0, math.sin(math.pi * min(1, max(0.0, t) * 1.05))) ** 0.5
        curl = 0.04 * math.exp(-((t - 0.86) / 0.07) ** 2) * (1 - d / w)
        return 0.012 + 0.05 * dome + curl
    # a small dot between petals near the rim
    if 0.7 < t < 0.85 and (abs(ph) < 0.07 or abs(ph - 1) < 0.07):
        return 0.03
    return 0.01


def silla(r, a):
    if r > 0.8:
        if r > 0.97:
            return 0.06
        # the ring of beads
        n = 28
        ph = (a * n / (2 * math.pi)) % 1.0
        rr = (r - 0.885) / 0.06
        db = math.hypot((ph - 0.5) * 2 * math.pi * 0.885 / n / 0.03, rr * 2)
        return 0.06 + (0.035 * math.sqrt(max(0, 1 - db * db)) if db < 1 else 0.0)
    if r < 0.2:
        return 0.06 + (0.02 if r < 0.05 or abs(r - 0.13) < 0.025 and (a * 6 / (2 * math.pi)) % 1 < 0.3 else 0)
    n = 8
    ph = (a * n / (2 * math.pi)) % 1.0
    t = (r - 0.22) / 0.55
    d = abs(ph - 0.5)
    w = 0.44 * math.sin(math.pi * min(1, max(0, t)) * 0.85 + 0.15) ** 0.7
    if d < w and t <= 1:
        ridge = 1 - d / w
        tip = 1 - max(0, t - 0.75) / 0.25 * (d / w > 0.2)
        return 0.015 + 0.055 * ridge ** 0.5 * max(tip, 0.2)
    return 0.012


def face(r, a):
    """The Yeongmyosa face: a full round face filling the disc, heavy-lidded eyes, a broad nose, the smile."""
    x, y = r * math.cos(a), r * math.sin(a)
    if r > 0.92:
        return 0.06
    h = 0.03 + 0.12 * max(0, 1 - (x / 0.86) ** 2 - ((y + 0.05) / 0.9) ** 2) ** 0.5
    for sx in (-1, 1):
        ex, ey = sx * 0.28, 0.18
        de = math.hypot((x - ex) / 0.17, (y - ey) / 0.09)
        if de < 1:
            h -= 0.05 * (1 - de) ** 0.7                     # the socket
        dl = math.hypot((x - ex) / 0.12, (y - ey) / 0.03)
        if dl < 1:
            h += 0.03 * (1 - dl) ** 0.5                     # the narrow smiling eye
        db = abs(math.hypot((x - ex) / 0.2, (y - ey - 0.02) / 0.12) - 1)
        if db < 0.15 and y > ey + 0.05:
            h += 0.025 * (1 - db / 0.15)                   # the brow
        dc = math.hypot((x - sx * 0.34) / 0.2, (y + 0.12) / 0.15)
        if dc < 1:
            h += 0.05 * (1 - dc) ** 1.5                    # the cheek, lifted by the smile
    # the nose: a broad wedge, wider at the foot
    if -0.17 < y < 0.16:
        wn = 0.06 + (0.16 - y) * 0.25
        if abs(x) < wn:
            h += 0.08 * (1 - abs(x) / wn) ** 0.6 * (1 - max(0, y - 0.05) / 0.11 * 0.5)
    # the smile: a mouth curving up at the corners, the lip under it
    my = -0.34 + 0.5 * x * x
    if abs(x) < 0.26:
        dm = abs(y - my)
        if dm < 0.03:
            h -= 0.05 * (1 - dm / 0.03)
        elif my - 0.09 < y < my - 0.03:
            h += 0.02
    return h


def broken(r, a):
    """The face tile's lost piece, lower right: the break runs across as a ragged chord."""
    return break_r(a) < r


def break_r(a):
    den = math.cos(a) - 0.9 * math.sin(a)
    lim = (0.66 + 0.04 * math.sin(a * 11) + 0.025 * math.sin(a * 23)) / den if den > 0 else 9.0
    return max(0.35, lim)


def tile(name, fn, cx, Rm, depth=0.025, broken_fn=None):
    """The disc face (relief from fn(r, a) in units of Rm), its edge and back, and the convex tile behind."""
    p = bkit.part(name)
    bm = p.bm
    cz = Rm
    rows = []
    for i in range(NR + 1):
        r = i / NR
        row = []
        for j in range(NA):
            a = 2 * math.pi * j / NA - math.pi
            rr = r
            if broken_fn and broken_fn(r, a):
                rr = min(r, break_r(a))
            h = fn(rr, a) * Rm * 1.4
            row.append(bm.verts.new(Vector((cx + rr * Rm * math.cos(a), -h, cz + rr * Rm * math.sin(a)))))
        rows.append(row)
    for i in range(NR):
        for j in range(NA):
            j2 = (j + 1) % NA
            try:
                f = bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][j2], rows[i][j2]))
                f.smooth = True
            except ValueError:
                pass
    # the edge round to the back
    back = [bm.verts.new(Vector((v.co.x, depth, v.co.z))) for v in rows[-1]]
    for j in range(NA):
        j2 = (j + 1) % NA
        bm.faces.new((rows[-1][j], back[j], back[j2], rows[-1][j2]))
    bm.faces.new(list(reversed(back)))
    # the convex tile behind: a half pipe over the upper half, as on the roof
    pipe = []
    L = 0.3
    for k in range(17):
        a = math.pi * k / 16
        pipe.append(((Rm * 0.92) * math.cos(a), (Rm * 0.92) * math.sin(a)))
    path_out = [(x, z) for (x, z) in pipe]
    path_in = [(x * 0.86, z * 0.86) for (x, z) in pipe]
    ring = path_out + list(reversed(path_in))
    v0 = [bm.verts.new(Vector((cx + x, depth, cz + z))) for (x, z) in ring]
    v1 = [bm.verts.new(Vector((cx + x, depth + L, cz + z - 0.04))) for (x, z) in ring]
    n = len(ring)
    for k in range(n):
        k2 = (k + 1) % n
        f = bm.faces.new((v0[k], v1[k], v1[k2], v0[k2]))
        f.smooth = k not in (16, n - 1)
    import bmesh
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


HEIGHTS = {}


def height_image(name, fn, n=448):
    import bpy
    arr = np.zeros((n, n), dtype=np.float32)
    for i in range(n):
        for j in range(n):
            x = (j + 0.5) / n * 2 - 1
            y = (i + 0.5) / n * 2 - 1
            r = math.hypot(x, y)
            arr[i, j] = fn(min(r, 0.999), math.atan2(y, x)) if r < 1 else 0.0
    arr = arr / max(arr.max(), 1e-6)
    rgba = np.repeat(arr.reshape(-1, 1), 4, 1)
    rgba[:, 3] = 1
    im = bpy.data.images.new(name + '_h', n, n, alpha=False, is_data=True)
    im.pixels.foreach_set(rgba.ravel())
    return im


def relief_material(M, name, cx, Rm, fn, **kw):
    nt, b = bkit.roof_tile(M, name, moss=0.0, **kw)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.vector_type = 'POINT'
    # the disc's x and z, centred, onto 0..1
    mp.inputs['Location'].default_value = (0.5 - cx / (2 * Rm), 0.5 - Rm / (2 * Rm), 0)
    mp.inputs['Scale'].default_value = (1 / (2 * Rm), 1 / (2 * Rm), 1)
    sw = nt.nodes.new('ShaderNodeSeparateXYZ')
    bkit.link(nt, tc.outputs['Object'], sw.inputs[0])
    cmb = nt.nodes.new('ShaderNodeCombineXYZ')
    bkit.link(nt, sw.outputs['X'], cmb.inputs['X'])
    bkit.link(nt, sw.outputs['Z'], cmb.inputs['Y'])
    bkit.link(nt, cmb.outputs[0], mp.inputs['Vector'])
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = height_image(name, fn)
    tex.extension = 'EXTEND'
    bkit.link(nt, mp.outputs['Vector'], tex.inputs['Vector'])
    # facing -Y only: the disc's front
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sn = nt.nodes.new('ShaderNodeSeparateXYZ')
    bkit.link(nt, geo.outputs['Normal'], sn.inputs[0])
    front = bkit.math_node(nt, 'LESS_THAN', sn.outputs['Y'], -0.3)
    bkit.bump(nt, b, bkit.math_node(nt, 'MULTIPLY', tex.outputs['Color'], front), 0.9, 0.004)
    # dust settled in the hollows
    col = b.inputs['Base Color'].links[0].from_socket
    bkit.link(nt, bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', bkit.math_node(nt, 'SUBTRACT', 0.35, tex.outputs['Color']), front), col, (0.42, 0.4, 0.36)), b.inputs['Base Color'])
    return nt, b


GAP = 0.25
tile('goguryeo', goguryeo, -1.5 * GAP, 0.082)
tile('baekje', baekje, -0.5 * GAP, 0.074)
tile('silla', silla, 0.5 * GAP, 0.072)
tile('face', face, 1.5 * GAP, 0.07, broken_fn=broken)

M = {}
relief_material(M, 'goguryeo', -1.5 * GAP, 0.082, goguryeo, red=True)
relief_material(M, 'baekje', -0.5 * GAP, 0.074, baekje, base=(0.21, 0.2, 0.18))
relief_material(M, 'silla', 0.5 * GAP, 0.072, silla, base=(0.14, 0.14, 0.14))
relief_material(M, 'face', 1.5 * GAP, 0.07, face, base=(0.3, 0.2, 0.14))

VIEWS = (((0.15, -0.95, 0.35), (0.0, 0, 0.07), 40), ((-0.25, -0.35, 0.16), (-0.25, 0, 0.08), 45), ((0.37, -0.32, 0.12), (0.37, 0, 0.07), 45))
bkit.finish(OUT, M, {'goguryeo': 0.5, 'baekje': 0.5, 'silla': 0.5, 'face': 0.5}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.02, ground=0.0, pbr=True, pbr_scale=1.0)
