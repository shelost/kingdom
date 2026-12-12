"""
Helpers for the everyday props (category `props`, money and writing): cast coins with a square hole,
raised strokes for the characters on them, ink written on wood, cords and ties, and the materials of
daily things (patinated bronze, rusted iron, hemp and ramie, pale wood, grey stoneware).
Everything sits on top of bkit.py and relic_kit.py and changes nothing in them.

Props are made at true size in metres, Z up, standing on z = 0 and centred on the origin; their front
faces -Y (glTF +Z), like the relics.
"""
import math
import os
import random
import bmesh
import bpy
from mathutils import Vector, Matrix

import bkit
import relic_kit as rk
from bkit import part, make, link, noise, ramp, coord, mix_rgb, edge_mask, math_node, rough_map, bump, scaled

SONGTI = '/System/Library/Fonts/Supplemental/Songti.ttc'   # its first face is Simplified only: many traditional characters fall to tofu
# Hiragino Sans GB holds every traditional character these props write, with light outlines: the default
# STHeiti covers every character the props need; Hiragino Sans GB does too, but its overlapping strokes
# leave holes when filled (萬, 足, 大將), and Songti's face 0 is Simplified only.
HEI = '/System/Library/Fonts/STHeiti Medium.ttc'


def setup():
    """Reset the scene; previews render in relic_kit's studio world, on the CPU (PROPS_GPU=1 for the GPU)."""
    bkit.reset()
    orig = bkit.cycles
    if getattr(orig, '_prop', False):
        return

    def studio(samples=64):
        orig(samples)
        # the CPU: on the author's Mac several sessions' Blenders queue for the one GPU, and a prop's
        # small pictures bake as fast on the cores
        if os.environ.get('PROPS_GPU') != '1':
            bkit.scene.cycles.device = 'CPU'
        rk.studio_world()

    studio._prop = True
    bkit.cycles = studio


# ------------------------------------------------------------------ coins


def _ring_to_square(bm, M, R, h, z, n):
    """A loop of n points on a circle of radius R and a loop on a square of half-side h, matched by angle."""
    circ, sq = [], []
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        c, s = math.cos(a), math.sin(a)
        circ.append(M @ Vector((R * c, R * s, z)))
        k = h / max(abs(c), abs(s))
        sq.append(M @ Vector((k * c, k * s, z)))
    return circ, sq


def _band(bm, outer, inner, up=True):
    """Faces between two matched loops of vertices."""
    n = len(outer)
    fs = []
    for i in range(n):
        j = (i + 1) % n
        q = (outer[i], outer[j], inner[j], inner[i]) if up else (outer[i], inner[i], inner[j], outer[j])
        fs.append(bm.faces.new(q))
    return fs


def coin(name, M, R=0.0125, hole=0.0035, t=0.0012, rim=0.0011, rim_h=0.00035, inner_rim=0.0007, seg=40, back_inner=True,
         front_inner=False, rims=True):
    """A cast coin: a disc with a square hole, a raised rim round the edge and, if asked, a raised frame
    round the hole (on the back for the wuzhu, both faces for the kaiyuan). Its face lies in M's XY plane,
    the front up (+Z), the middle of its thickness at z = 0. Returns nothing; adds to part `name`."""
    bm = bmesh.new()
    n = seg - seg % 4
    z0, z1 = -t / 2, t / 2
    # the body: circle to square at both faces, outside wall and the hole's wall
    oc_t, sq_t = _ring_to_square(bm, M, R, hole, z1, n)
    oc_b, sq_b = _ring_to_square(bm, M, R, hole, z0, n)
    Ot = [bm.verts.new(p) for p in oc_t]
    St = [bm.verts.new(p) for p in sq_t]
    Ob = [bm.verts.new(p) for p in oc_b]
    Sb = [bm.verts.new(p) for p in sq_b]
    if not rims:
        _band(bm, Ot, St, True)
        _band(bm, Ob, Sb, False)
    else:
        # front and back each carry a raised outer rim, and a raised frame round the hole where asked
        for (O, S, z, sign, framed) in ((Ot, St, z1, 1, front_inner), (Ob, Sb, z0, -1, back_inner)):
            ri = R - rim
            oc_r, sq_r = _ring_to_square(bm, M, ri, hole + (inner_rim if framed else 0.0), z, n)
            Ri = [bm.verts.new(p) for p in oc_r]
            Si = [bm.verts.new(p) for p in sq_r]
            # top of the rim
            oc_u, _ = _ring_to_square(bm, M, R, hole, z + sign * rim_h, n)
            oc_ui, _ = _ring_to_square(bm, M, ri, hole, z + sign * rim_h, n)
            U = [bm.verts.new(p) for p in oc_u]
            Ui = [bm.verts.new(p) for p in oc_ui]
            up = sign > 0
            _band(bm, O, U, not up)        # the outer wall's top
            _band(bm, U, Ui, up)           # the rim's face
            _band(bm, Ui, Ri, up)          # the rim's inner wall down to the field
            if framed:
                _, sq_u = _ring_to_square(bm, M, R, hole + inner_rim, z + sign * rim_h, n)
                _, sq_h = _ring_to_square(bm, M, R, hole, z + sign * rim_h, n)
                Fu = [bm.verts.new(p) for p in sq_u]
                Fh = [bm.verts.new(p) for p in sq_h]
                _band(bm, Ri, Si, up)      # the field
                _band(bm, Si, Fu, up)      # the frame's outer wall
                _band(bm, Fu, Fh, up)      # the frame's face
                _band(bm, Fh, S, up)       # down the hole's edge to the body
            else:
                _band(bm, Ri, S, up)       # the field, straight to the hole
            # the outer wall from the face up to the rim top
        # where the wall of the coin's edge runs: from bottom rim top to top rim top
    # the outside edge and the hole's walls
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((Ob[i], Ob[j], Ot[j], Ot[i]))
        bm.faces.new((Sb[j], Sb[i], St[i], St[j]))
    merge(name, bm)


def merge(name, bm, smooth=False):
    """Weld a finished piece's bmesh, face its normals outward, and add it to part `name`."""
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if smooth:
        for f in bm.faces:
            f.smooth = True
    me = bpy.data.meshes.new('merge')
    bm.to_mesh(me)
    bm.free()
    part(name).bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def coin_lo(name, M, R=0.0125, hole=0.0035, t=0.0013, seg=16):
    """A coin for a string: a plain disc with the square hole, few faces."""
    coin(name, M, R, hole, t, seg=seg, rims=False)


def strokes(name, M, lines, width, height, z=0.0, scale=1.0):
    """Raised strokes (the characters cast on a coin, or cut in stone): each line a list of (x, y) in
    M's plane, scaled by `scale`; every segment a small box `width` wide standing `height` above z,
    a little longer than the segment so the joints close."""
    bm = part(name).bm
    for li, pts in enumerate(lines):
        pts = [(x * scale, y * scale) for (x, y) in pts]
        for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            L = math.hypot(x1 - x0, y1 - y0)
            if L < 1e-9:
                continue
            ang = math.atan2(y1 - y0, x1 - x0)
            # each segment a hair taller than the last, so where two meet one top wins cleanly
            h = height * (1.3 + 0.05 * ((k + li) % 5))
            T = (M @ Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, z - height * 0.3 + h / 2)) @ Matrix.Rotation(ang, 4, 'Z')
                 @ Matrix.Diagonal((L + width * 0.9, width, h, 1)))
            bmesh.ops.create_cube(bm, size=1.0, matrix=T, calc_uvs=True)


def arc(cx, cy, r, a0, a1, n=8):
    return [(cx + r * math.cos(a0 + (a1 - a0) * k / n), cy + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]


# The wuzhu's two characters in the coin's seal hand, drawn in a unit box (x right, y up, -1..1).
# 五: two bars and an X that swells into two crossing arcs (the Western Han form).
WU = [
    [(-0.62, 0.9), (0.62, 0.9)],
    [(-0.62, -0.9), (0.62, -0.9)],
    [(-0.5, 0.88), (-0.28, 0.4), (-0.02, 0.0), (0.26, -0.45), (0.52, -0.88)],
    [(0.5, 0.88), (0.28, 0.4), (0.02, 0.0), (-0.26, -0.45), (-0.52, -0.88)],
]
# 銖: 金 on the left (a roof, a bar, a stem with two dots, a base) and 朱 on the right (a stem crossed by
# two bars, the lower one with arms bending down), squeezed side by side as on the coin.
ZHU = [
    # 金
    [(-0.95, 0.35), (-0.62, 0.92), (-0.28, 0.35)],
    [(-0.86, 0.18), (-0.38, 0.18)],
    [(-0.62, 0.18), (-0.62, -0.85)],
    [(-0.86, -0.85), (-0.38, -0.85)],
    [(-0.82, -0.25), (-0.74, -0.5)],
    [(-0.42, -0.25), (-0.5, -0.5)],
    # 朱
    [(0.12, 0.62), (0.88, 0.62)],
    [(0.5, 0.95), (0.5, -0.95)],
    [(0.08, -0.4), (0.2, 0.0), (0.92, 0.0), (0.8, -0.4)],
    [(0.5, 0.0), (0.2, -0.6)],
    [(0.5, 0.0), (0.8, -0.6)],
]


def text_mesh(name, text, size, M, depth=0.0002, font=HEI, vertical=True, spacing=1.05, z=0.0, res=2, relief=False):
    """Characters as a thin mesh (ink on wood, or cut letters) laid in M's XY plane, reading top to
    bottom when vertical (the first character at the origin, the column running down -Y), else left to
    right. Each character is `size` tall; `res` is the curve resolution. The glyphs are a flat fill lifted
    `depth` off the surface: no side walls, so half the triangles of extruded type and no mangled overlaps; with relief=True they are
    extruded `depth` tall instead (raised characters on a coin). Adds to part `name`."""
    fnt = bpy.data.fonts.load(font, check_existing=True)
    bm = part(name).bm
    for k, ch in enumerate(text):
        if ch == ' ':
            continue
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body = ch
        cu.font = fnt
        cu.size = size
        cu.extrude = depth / 2 if relief else 0.0
        cu.fill_mode = 'BOTH'
        lift = depth / 2 if relief else depth
        cu.resolution_u = res
        cu.align_x = 'CENTER'
        cu.align_y = 'CENTER'
        ob = bpy.data.objects.new('t', cu)
        bkit.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = ob.evaluated_get(dg).to_mesh()
        off = Vector((0, -k * size * spacing, z + lift)) if vertical else Vector((k * size * spacing, 0, z + lift))
        T = M @ Matrix.Translation(off)
        tmp = bmesh.new()
        tmp.from_mesh(me)
        bmesh.ops.transform(tmp, matrix=T, verts=tmp.verts)
        mm = bpy.data.meshes.new('tmp')
        tmp.to_mesh(mm)
        tmp.free()
        bm.from_mesh(mm)
        ob.evaluated_get(dg).to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(mm)


def cord(name, pts, r=0.0015, seg=6, twist=True):
    """A twisted cord along points: a tube whose radius wobbles so the twist catches the light."""
    rk.tube(name, [Vector(p) for p in pts], r, seg=seg)


def tie(name, c, axis, R, r=0.0015, turns=2, seg=24, squash=(1.0, 1.0), wob=0.0008):
    """Turns of cord round a bundle: loops of radius R about `axis` ('X' or 'Y') at centre c, each a little
    apart, as a tube along one helix. squash=(sy, sz) flattens the loop to the bundle's section."""
    pts = []
    N = seg * turns
    for i in range(N + 1):
        a = 2 * math.pi * i / seg
        u = (i / N - 0.5) * r * 2.4 * turns
        y = math.cos(a) * R * squash[0]
        z = math.sin(a) * R * squash[1]
        if axis == 'X':
            pts.append((c[0] + u + math.sin(a * 3) * wob, c[1] + y, c[2] + z))
        else:
            pts.append((c[0] + y, c[1] + u + math.sin(a * 3) * wob, c[2] + z))
    rk.tube(name, [Vector(p) for p in pts], r, seg=6)


def rect_loop(cx, cz, w, h, r):
    """Points round a rounded rectangle (w by h, corner radius r) in a plane, for a cord that hugs a bundle."""
    out = []
    for (qx, qz, a0) in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(5):
            a = math.radians(a0 + 90 * k / 4)
            out.append((cx + qx + r * math.cos(a), cz + qz + r * math.sin(a)))
    return out


# ------------------------------------------------------------------ materials


def bronze_found(M, name, rough=0.55, green=0.6, scale=220.0):
    """Cast bronze as it comes from the ground: brown-black metal under a crust of green malachite and
    pale blue azurite, thickest in the hollows (baked occlusion), rubbed bright on the high rims."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    metal = ramp(nt, noise(nt, scale, 6, c, 0.6), [(0.3, (0.05, 0.035, 0.022)), (0.7, (0.13, 0.08, 0.045))])
    crust = ramp(nt, noise(nt, scale * 0.6, 8, c, 0.7), [(0.35, (0.05, 0.11, 0.07)), (0.55, (0.11, 0.2, 0.13)), (0.75, (0.2, 0.3, 0.24))])
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value = 0.0015
    hollow = ramp(nt, ao.outputs['AO'], [(0.5, (1, 1, 1)), (0.95, (0, 0, 0))])
    patch_ = ramp(nt, noise(nt, scale * 0.25, 6, c, 0.65), [(0.42, (0, 0, 0)), (0.6, (1, 1, 1))])
    amt = math_node(nt, 'MAXIMUM', hollow, math_node(nt, 'MULTIPLY', patch_, green))
    col = mix_rgb(nt, amt, metal, crust)
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', edge_mask(nt, 0.0004), 0.5), col, (0.26, 0.17, 0.09))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, scale, 4, c), rough - 0.15, min(1, rough + 0.3))
    bump(nt, b, noise(nt, scale * 2, 6, c, 0.7), 0.25, 0.0003)
    return nt, b


def bronze_cast(M, name, rough=0.42, scale=200.0):
    """Bronze in use: brown-gold metal, darkened in the hollows, bright on the worn rims."""
    nt, b = make(M, name, rough, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale, 6, c, 0.6), [(0.3, (0.42, 0.27, 0.12)), (0.7, (0.62, 0.42, 0.2))])
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value = 0.0015
    col = mix_rgb(nt, ramp(nt, ao.outputs['AO'], [(0.5, (0.8, 0.8, 0.8)), (0.95, (0, 0, 0))]), col, (0.1, 0.07, 0.04))
    col = mix_rgb(nt, edge_mask(nt, 0.0004), col, (0.85, 0.62, 0.34))
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def iron_rust(M, name, rough=0.85, scale=40.0, base=(0.17, 0.08, 0.04), crust=0.8):
    """Iron as dug: a crust of brown and orange rust over black, blistered and flaking. Dielectric:
    rust does not shine like metal."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale, 8, c, 0.72), [(0.3, (0.035, 0.03, 0.027)), (0.48, (0.09, 0.05, 0.03)), (0.62, base), (0.78, (0.3, 0.14, 0.05))])
    # a coarser cloud: whole patches black with scale, others brown
    col = mix_rgb(nt, ramp(nt, noise(nt, scale * 0.2, 4, c), [(0.42, (0, 0, 0)), (0.62, (0.6, 0.6, 0.6))]), col, (0.05, 0.04, 0.035))
    blist = ramp(nt, bkit.voronoi(nt, scale * 2.5, c, 'F1', 'Distance'), [(0.0, (1, 1, 1)), (0.3, (0, 0, 0))])
    spot = ramp(nt, noise(nt, scale * 0.7, 5, c), [(0.5, (0, 0, 0)), (0.65, (1, 1, 1))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', blist, spot), 0.8 * crust), col, (0.4, 0.19, 0.06))
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value = 0.004
    col = mix_rgb(nt, ramp(nt, ao.outputs['AO'], [(0.4, (0.7, 0.7, 0.7)), (0.9, (0, 0, 0))]), col, (0.03, 0.025, 0.02))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, scale * 2, 5, c), rough - 0.1, 1.0)
    bump(nt, b, noise(nt, scale * 1.5, 8, c, 0.75), 0.7, 0.0015)
    bump(nt, b, math_node(nt, 'MULTIPLY', blist, spot), 0.6, 0.001)
    bump(nt, b, noise(nt, scale * 0.25, 4, c), 0.5, 0.003)
    return nt, b


def fibre(M, name, lo, hi, axis='X', scale=1.0, rough=0.95, weave=0.0):
    """Hemp, ramie, straw and cord: fibres running along `axis`, a faint weave if `weave` > 0 (threads
    per metre)."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    st = {'X': (2, 60, 60), 'Y': (60, 2, 60), 'Z': (60, 60, 2)}[axis]
    f = noise(nt, 6.0 * scale, 8, scaled(nt, c, *st), 0.7)
    col = ramp(nt, f, [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, ramp(nt, noise(nt, 3 * scale, 5, c), [(0.4, (0, 0, 0)), (0.7, (0.35, 0.35, 0.35))]), col, tuple(x * 0.7 for x in lo))
    if weave:
        w = bkit.wave(nt, weave, 0.0, 0.0, c, 'X' if axis != 'X' else 'Y', True)
        w2 = bkit.wave(nt, weave, 0.0, 0.0, c, axis if axis != 'Z' else 'X', True)
        cross = math_node(nt, 'MULTIPLY', w, w2)
        col = mix_rgb(nt, math_node(nt, 'MULTIPLY', cross, 0.25), col, tuple(x * 0.75 for x in lo))
        bump(nt, b, cross, 0.35, 0.0005)
    link(nt, col, b.inputs['Base Color'])
    bump(nt, b, f, 0.5, 0.0008)
    return nt, b


def stoneware(M, name, lo=(0.2, 0.2, 0.2), hi=(0.32, 0.32, 0.31), rough=0.8, scale=60.0, ash=None):
    """Grey reduction-fired stoneware: smoky grey, speckled with grit, a dull sheen; `ash` adds a
    patch of natural ash glaze (greenish, glossy) on the top."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, scale * 0.08, 6, c), [(0.3, lo), (0.7, hi)])
    grit = ramp(nt, noise(nt, scale * 6, 3, c, 0.5), [(0.66, (0, 0, 0)), (0.72, (1, 1, 1))])
    col = mix_rgb(nt, math_node(nt, 'MULTIPLY', grit, 0.35), col, (0.32, 0.31, 0.29))
    col = mix_rgb(nt, ramp(nt, noise(nt, scale * 0.3, 6, c), [(0.55, (0, 0, 0)), (0.75, (0.5, 0.5, 0.5))]), col, tuple(x * 0.6 for x in lo))
    if ash:
        col = mix_rgb(nt, ash, col, (0.26, 0.28, 0.2))
    link(nt, col, b.inputs['Base Color'])
    rough_map(nt, b, noise(nt, scale, 4, c), rough - 0.15, min(1.0, rough + 0.1))
    bump(nt, b, noise(nt, scale * 4, 4, c, 0.6), 0.25, 0.0004)
    return nt, b


def ink(M, name, rough=0.6):
    """Pine-soot ink on wood: black, faded to brown-grey where it soaked thin."""
    nt, b = make(M, name, rough, 0.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, 500, 4, c, 0.6), [(0.35, (0.02, 0.018, 0.016)), (0.75, (0.07, 0.06, 0.05))])
    link(nt, col, b.inputs['Base Color'])
    return nt, b


def views_round(target, dist, h, lens=60, n=3, a0=-0.55):
    """Three preview cameras round a prop: a three-quarter view, the front, and a closer look from above."""
    tx, ty, tz = target
    out = []
    for k, (a, d, hh) in enumerate(((a0, dist, h), (0.0, dist * 1.05, h * 0.45), (0.5, dist * 0.6, h * 1.6))[:n]):
        out.append(((tx + math.sin(a) * d, ty - math.cos(a) * d, tz + hh), target, lens))
    return out


def coin_string(name, cord_name, N, R, hole, t, path, rnd, seg=16, gap=0.00042, z=None, knot=True, cord_r=0.0016):
    """N cast coins strung on a cord, standing on edge along `path(s)` (s in -0.5..0.5 -> (x, y)), their
    faces across the path, each a little tipped; the cord runs through the holes and is knotted at both
    ends with short tails. Returns the cord's points."""
    pitch = t + gap
    L = N * pitch
    P = [Vector((*path(i / max(1, N - 1) - 0.5, L), 0)) for i in range(N)]
    zc = R + 0.0004 if z is None else z
    for i in range(N):
        p = P[i]
        tng = (P[min(i + 1, N - 1)] - P[max(i - 1, 0)]).normalized()
        yaw = math.atan2(tng.y, tng.x)
        tilt = rnd.uniform(-0.12, 0.12) + 0.18 * math.sin(i * 0.7)
        lean = rnd.uniform(-0.05, 0.05)
        Mi = (Matrix.Translation((p.x, p.y, zc)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(math.pi / 2 + lean, 4, 'Y')
              @ Matrix.Rotation(tilt, 4, 'Z') @ Matrix.Rotation(rnd.uniform(-0.04, 0.04), 4, 'X'))
        coin(name, Mi, R * rnd.uniform(0.985, 1.01), hole, t, seg=seg, rims=False)
    d0 = (P[0] - P[1]).normalized() if N > 1 else Vector((-1, 0, 0))
    d1 = (P[-1] - P[-2]).normalized() if N > 1 else Vector((1, 0, 0))
    cp = [P[0] + d0 * 0.012 + Vector((0, 0, 0.003))] + [Vector((p.x, p.y, zc)) for p in P[::3]] + [P[-1] + d1 * 0.012 + Vector((0, 0, 0.003))]
    rk.tube(cord_name, cp, cord_r, seg=6)
    if knot:
        for end, d in ((cp[0], d0), (cp[-1], d1)):
            side = Vector((-d.y, d.x, 0))
            rk.ball(cord_name, tuple(end), cord_r * 2, seg=8, rings=5)
            for sgn in (-1, 1):
                rk.tube(cord_name, [end, end + d * 0.011 + side * sgn * 0.006 + Vector((0, 0, -0.002)),
                                    end + d * 0.02 + side * sgn * 0.011 + Vector((0, 0, -0.0025))], cord_r * 0.8, seg=5)
    return cp
