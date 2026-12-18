"""
The stage's tree library and ground-cover pieces, as geometry for the instancers of src/lib/stage/build/kit.ts
(Forest) and nature.ts (Cover). Geometry only: the stage keeps its own foliage, bark, shrub and rock materials,
so the instance colours, the wind sway, the seasons, snow and growth all go on working; what Blender brings is
the shape (a bent red-pine trunk with flat cloud pads, a zelkova's vase of limbs, a willow's falling curtain).

    Blender -b --python scripts/blender/stage-flora.py -- static/models/scenes/stage-flora.glb [--preview <png>]

Nodes, each in its instancer's unit frame (glTF Y up):
- crown-<kind>, trunk-<kind> for pine, zelkova, willow, broad, cherry, maple: the Forest's frame, foot at the
  origin, the crown's top near y = 1 and its spread within about ±0.6, scaled (w, h, w) per tree. The trunk is in
  the same frame (the loader moves it into the Forest's trunk frame).
- cover-shrub (about 1 across, foot at 0), cover-rock (radius about 0.5, sunk 0.1), cover-reed (blades to ~1).

RECORD: the trees of Gyeongju's grounds and hills: Korean red pine (소나무, Pinus densiflora), zelkova (느티나무)
by villages and shrines, willows by water, cherry and maple on the hills.
READING / INVENTION: every shape here is a stylised reading of those trees at the stage's scale.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenekit as sk  # noqa: E402

OUT, opt, ARGV = sk.args()
PREVIEW = opt('--preview')
sk.reset()


def new_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def lump(bm, c, r, squash=1.0, sub=2, rough=0.18, seed=0, sag=0.0):
    """A clump of leaves: an icosphere roughened with noise, squashed, its underside flattened a little."""
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    off = Vector((seed * 7.1, seed * 3.3, seed * 5.7))
    for v in res['verts']:
        d = v.co.normalized()
        n = noise.noise(d * 2.2 + off) * 0.6 + noise.noise(d * 5.0 + off) * 0.4
        k = r * (1 + rough * n)
        p = d * k
        p.z *= squash
        if p.z < 0:
            p.z *= 0.65
        p.z -= sag * (d.x * d.x + d.y * d.y) * r
        v.co = c + p
    return res['verts']


def tube(bm, pts, r0, r1, seg=6):
    """A tapered branch along pts."""
    rings = []
    n = len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = t.orthogonal().normalized()
        b = t.cross(a).normalized()
        r = r0 + (r1 - r0) * i / (n - 1)
        rings.append([bm.verts.new(p + (a * math.cos(2 * math.pi * k / seg) + b * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for j in range(n - 1):
        for k in range(seg):
            bm.faces.new((rings[j][k], rings[j][(k + 1) % seg], rings[j + 1][(k + 1) % seg], rings[j + 1][k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


def bend(a, b, sway, n=5, seed=0):
    out = []
    for i in range(n):
        t = i / (n - 1)
        p = a.lerp(b, t)
        p += Vector((noise.noise(Vector((seed, t * 2, 0))) * sway, noise.noise(Vector((t * 2, seed, 1))) * sway, 0)) * math.sin(math.pi * t)
        out.append(p)
    return out


R = random.Random(3)
SPECS = {}
# each: lumps (centre, radius, squash), limbs from the trunk top to each lump, trunk top, trunk radius
SPECS['pine'] = dict(
    lumps=[((0.0, 0.0, 0.9), 0.30, 0.42), ((0.32, 0.1, 0.76), 0.24, 0.4), ((-0.3, -0.12, 0.8), 0.25, 0.4), ((0.05, -0.28, 0.96), 0.2, 0.42),
           ((-0.12, 0.28, 0.7), 0.19, 0.42), ((0.18, 0.26, 0.88), 0.16, 0.45)],
    top=(0.06, 0.02, 0.78), r=0.05, lean=0.12, sag=0.25)
SPECS['zelkova'] = dict(
    lumps=[((0.0, 0.0, 0.72), 0.4, 0.75), ((0.36, 0.08, 0.62), 0.3, 0.75), ((-0.34, -0.12, 0.64), 0.3, 0.75), ((0.06, 0.34, 0.66), 0.28, 0.75),
           ((-0.08, -0.34, 0.7), 0.27, 0.75), ((0.0, 0.0, 0.92), 0.26, 0.8)],
    top=(0.0, 0.0, 0.42), r=0.055, lean=0.03, sag=0.0)
SPECS['willow'] = dict(
    lumps=[((0.0, 0.0, 0.62), 0.38, 1.05), ((0.28, 0.12, 0.46), 0.3, 1.3), ((-0.28, -0.1, 0.46), 0.3, 1.3), ((0.04, -0.3, 0.42), 0.27, 1.35),
           ((-0.06, 0.3, 0.44), 0.27, 1.35)],
    top=(0.02, 0.0, 0.42), r=0.05, lean=0.08, sag=0.0, droop=True)
SPECS['broad'] = dict(
    lumps=[((0.0, 0.0, 0.66), 0.4, 0.9), ((0.28, 0.16, 0.56), 0.3, 0.9), ((-0.26, -0.14, 0.58), 0.3, 0.9), ((0.08, -0.14, 0.82), 0.28, 0.9),
           ((-0.06, 0.28, 0.52), 0.24, 0.9)],
    top=(0.0, 0.0, 0.46), r=0.045, lean=0.05, sag=0.0)
SPECS['cherry'] = dict(
    lumps=[((0.0, 0.0, 0.66), 0.38, 0.8), ((0.32, 0.12, 0.58), 0.28, 0.78), ((-0.3, -0.1, 0.6), 0.28, 0.78), ((0.08, -0.28, 0.72), 0.26, 0.8),
           ((-0.06, 0.3, 0.68), 0.25, 0.8)],
    top=(0.0, 0.0, 0.4), r=0.045, lean=0.06, sag=0.08)
SPECS['maple'] = dict(
    lumps=[((0.0, 0.0, 0.66), 0.4, 0.85), ((0.3, 0.14, 0.56), 0.29, 0.85), ((-0.28, -0.14, 0.58), 0.3, 0.85), ((0.06, -0.26, 0.8), 0.27, 0.85),
           ((-0.08, 0.28, 0.76), 0.26, 0.85)],
    top=(0.0, 0.0, 0.44), r=0.045, lean=0.04, sag=0.04)

objs = []
for kind, s in SPECS.items():
    seed = len(kind) * 13
    # the crown: its lumps, joined by a voxel remesh into one soft mass, thinned to a few hundred faces
    bm = bmesh.new()
    for i, (c, r, sq) in enumerate(s['lumps']):
        lump(bm, Vector(c), r, sq, 2, 0.2, seed + i, s['sag'])
        if s.get('droop'):
            # the willow's curtain: long hanging lumps under the crown's rim
            ang = math.atan2(c[1], c[0]) if (c[0] or c[1]) else 0
            for k in range(3):
                a = ang + (k - 1) * 0.6
                p = Vector((c[0] + math.cos(a) * r * 0.7, c[1] + math.sin(a) * r * 0.7, c[2] - r * 0.9))
                lump(bm, p, r * 0.42, 2.4, 1, 0.25, seed + i * 5 + k)
    ob = new_obj(f'crown-{kind}', bm)
    rm = ob.modifiers.new('remesh', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = 0.035
    sm = ob.modifiers.new('smooth', 'SMOOTH')
    sm.iterations = 4
    dec = ob.modifiers.new('decimate', 'DECIMATE')
    dec.ratio = 0.06
    objs.append(ob)

    # the trunk and the limbs up into the lumps
    bm = bmesh.new()
    top = Vector(s['top'])
    foot = Vector((0, 0, -0.02))
    mid = Vector((s['lean'], s['lean'] * 0.4, top.z * 0.5))
    tube(bm, [foot, foot.lerp(mid, 0.5), mid, mid.lerp(top, 0.5), top], s['r'], s['r'] * 0.62, 7)
    # root flare
    tube(bm, [Vector((0, 0, -0.02)), Vector((0, 0, 0.05))], s['r'] * 1.6, s['r'] * 1.05, 7)
    for i, (c, r, sq) in enumerate(s['lumps']):
        tip = Vector(c) - Vector((0, 0, r * sq * 0.3))
        if (tip - top).length < 0.08:
            continue
        tube(bm, bend(top, tip, 0.05, 4, seed + i), s['r'] * 0.55, s['r'] * 0.18, 5)
    ob = new_obj(f'trunk-{kind}', bm)
    objs.append(ob)

# ground cover: a shrub of a few remeshed lumps, a split field stone, a clump of reeds
bm = bmesh.new()
for i, (c, r) in enumerate((((0, 0, 0.42), 0.5), ((0.32, 0.12, 0.32), 0.34), ((-0.28, -0.14, 0.34), 0.36), ((0.06, 0.3, 0.3), 0.3))):
    lump(bm, Vector(c), r, 0.72, 2, 0.22, 90 + i)
ob = new_obj('cover-shrub', bm)
rm = ob.modifiers.new('remesh', 'REMESH')
rm.mode = 'VOXEL'
rm.voxel_size = 0.03
ob.modifiers.new('smooth', 'SMOOTH').iterations = 3
ob.modifiers.new('decimate', 'DECIMATE').ratio = 0.05
objs.append(ob)

bm = bmesh.new()
res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.5)
for v in res['verts']:
    d = v.co.normalized()
    k = 0.5 * (0.82 + 0.3 * noise.noise(d * 1.8 + Vector((4, 1, 2))))
    p = d * k
    p.z = max(-0.1, p.z * 0.62)
    # a flat split face on one side, as field granite breaks
    if p.x > 0.28:
        p.x = 0.28 + (p.x - 0.28) * 0.2
    v.co = p + Vector((0, 0, 0.12))
objs.append(new_obj('cover-rock', bm))

bm = bmesh.new()
for i in range(11):
    a = R.random() * math.tau
    r = R.random() * 0.22
    x, y = math.cos(a) * r, math.sin(a) * r
    h = 0.7 + R.random() * 0.3
    lean = Vector(((R.random() - 0.5) * 0.45, (R.random() - 0.5) * 0.45, 0))
    w = 0.03
    c, s_ = math.cos(a + math.pi / 2) * w, math.sin(a + math.pi / 2) * w
    vs = [bm.verts.new((x - c, y - s_, 0)), bm.verts.new((x + c, y + s_, 0)),
          bm.verts.new((x + c * 0.6 + lean.x * 0.5, y + s_ * 0.6 + lean.y * 0.5, h * 0.55)), bm.verts.new((x - c * 0.6 + lean.x * 0.5, y - s_ * 0.6 + lean.y * 0.5, h * 0.55)),
          bm.verts.new((x + lean.x, y + lean.y, h))]
    bm.faces.new((vs[0], vs[1], vs[2], vs[3]))
    bm.faces.new((vs[3], vs[2], vs[4]))
objs.append(new_obj('cover-reed', bm))

mat = bpy.data.materials.new('flora')
mat.diffuse_color = (0.3, 0.45, 0.25, 1)
for ob in objs:
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True

# lay them out in a row for the preview, then put each back at the origin for export
if PREVIEW:
    for i, ob in enumerate(objs):
        ob.location = ((i // 2) * 1.6 - 7, 0 if ob.name.startswith(('crown', 'trunk')) else 2.0, 0)
    sk.preview(PREVIEW, [((0, -9, 3.2), (0, 0.6, 0.6), 40)], res=(1600, 700), samples=24)
    for ob in objs:
        ob.location = (0, 0, 0)
sk.export(OUT, objs)
