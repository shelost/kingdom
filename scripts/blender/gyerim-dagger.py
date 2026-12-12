"""
The Gyerim-ro dagger and sheath (계림로 보검, Treasure 635, Gyeongju National Museum), modelled in
Blender for the relic hall from the museum photograph.

    blender -b --python scripts/blender/gyerim-dagger.py -- static/models/relics/gyerim-dagger.glb [--preview <png>] [--quick]

RECORD: found in 1973 in tomb 14 on Gyerim-ro, Gyeongju (5th-6th century); 36 cm. Sheet gold over a
wooden sheath, set in cells (cloisonné) with garnets and glass and edged with rows of gold granules:
a half-round pommel, a grip, a broad mouth plate with a P-shaped mount at one side, a lower lug, and a
flared foot with three round settings. The work is from Central Asia or the Black Sea, carried east.
The outline is traced from static/research/silla-gyerim-ro-dagger.jpg, and that photograph is the
front's colour: every cell, stone and granule is the real one, as it lies in the case today, with
the decayed wood of the sheath showing between the gold.
READING: the thickness (1.2 cm, as the code's) and the plain gold back (the back is not in the
photograph); the shine of gold, garnet and wood read from the photograph's colours.
INVENTION: none intended.

Z is up; the front faces -Y (glTF +Z). The origin is the bottom of the foot on the sheath's axis; the
pommel is at the top, 36 cm up, as the code's gyerimDagger (src/lib/stage/build/relicArms.ts) stands.
The photograph puts the P-shaped mount on the right; the code draws it on the left.
"""
import math
import os
import sys
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
from bkit import part, make, link, noise, ramp, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rk.quick_on_cpu(QUICK)
import bpy  # noqa: E402
import numpy as np  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.normpath(os.path.join(HERE, '..', '..', 'static', 'research', 'silla-gyerim-ro-dagger.jpg'))
CROP = (90, 30, 470, 1370)
LENGTH = 0.36
T = 0.012

f, mask = rk.photo_field(REF, CROP, test='saturated', blur=2, pinhole=3000)
rows = np.flatnonzero(mask.any(axis=1))
top, bot = rows.min(), rows.max()
PPM = (bot - top) / LENGTH
foot = mask[bot - 8:bot + 1]
AXIS = float(np.mean(np.nonzero(foot)[1]))
img = bpy.data.images.load(REF, check_existing=True)
IW, IH = img.size
print('[dagger] px/m', round(PPM), 'axis', round(AXIS + CROP[0]), 'rows', top, bot)


def to_m(x, y):
    return ((x - AXIS) / PPM, (bot - y) / PPM)


def to_uv(x, y):
    return ((x + CROP[0]) / IW, 1 - (y + CROP[1]) / IH)


loops = rk.trace(f, 0.5)
loops = [rk.rdp(rk.smooth_loop(lp, 7, 2), 0.6) for lp in loops]
loops = [lp for lp in loops if abs(rk.area(lp)) > 400]
print('[dagger] loops', len(loops), [len(lp) for lp in loops])

# ------------------------------------------------------------------ the sheet: the photograph on the front, plain gold behind and round the edge
from mathutils.geometry import delaunay_2d_cdt  # noqa: E402
verts, faces = [], []
for lp in loops:
    i0 = len(verts)
    verts += [Vector(p) for p in lp]
    faces.append(list(range(i0, len(verts))))
# a few points inside, so the front can swell a little toward the middle
xs = [v.x for v in verts]
for y in range(int(min(v.y for v in verts)) + 6, int(max(v.y for v in verts)) - 6, 14):
    for x in range(int(min(xs)) + 6, int(max(xs)) - 6, 14):
        if rk.in_sheet(loops, x, y):
            verts.append(Vector((x, y)))
out_v, _e, out_f, _o1, _o2, _o3 = delaunay_2d_cdt(verts, [], faces, 3, 1e-6)
tmp = bmesh.new()
tv = [tmp.verts.new((p.x, p.y, 0.0)) for p in out_v]
for fc in out_f:
    try:
        tmp.faces.new([tv[i] for i in fc])
    except ValueError:
        pass
bmesh.ops.triangulate(tmp, faces=tmp.faces[:])
# keep only the triangles inside the sheet
for fc in list(tmp.faces):
    c = fc.calc_center_median()
    if not rk.in_sheet(loops, c.x, c.y):
        tmp.faces.remove(fc)

# the distance of each vertex to the edge, for the swell
edge_pts = np.array([p for lp in loops for p in lp])


def swell(x, y):
    d = np.min(np.hypot(edge_pts[:, 0] - x, edge_pts[:, 1] - y)) / PPM
    return min(1.0, d / 0.006) ** 0.5


fb = part('face').bm
gb = part('gold').bm
fuv = fb.loops.layers.uv['UVMap']
F, B = {}, {}
for v in [v for v in tmp.verts if v.link_faces]:
    X, Zp = to_m(v.co.x, v.co.y)
    s = swell(v.co.x, v.co.y)
    F[v] = fb.verts.new((X, -T / 2 - 0.0015 * s, Zp))
    B[v] = gb.verts.new((X, T / 2 + 0.0008 * s, Zp))
for fc in tmp.faces:
    vs = list(fc.verts)
    nf = fb.faces.new([F[v] for v in vs])
    nf.normal_update()
    if nf.normal.y > 0:
        nf.normal_flip()
    nf.smooth = True
    for l in nf.loops:
        v = [k for k in vs if F[k] is l.vert][0]
        l[fuv].uv = to_uv(v.co.x, v.co.y)
    gf = gb.faces.new([B[v] for v in vs])
    gf.normal_update()
    if gf.normal.y < 0:
        gf.normal_flip()
    gf.smooth = True
# the edge: a wall from front to back, in gold
FW, BW = {}, {}
for e in tmp.edges:
    if len(e.link_faces) != 1:
        continue
    a, b = e.verts
    lp = [l for l in e.link_faces[0].loops if l.edge == e][0]
    if lp.vert != a:
        a, b = b, a
    for v in (a, b):
        if v not in FW:
            FW[v] = gb.verts.new(F[v].co)
            BW[v] = gb.verts.new(B[v].co)
    w = gb.faces.new((FW[a], FW[b], BW[b], BW[a]))
    w.normal_update()
    m = (a.co + b.co) / 2
    # the wall faces out of the sheet: a step along its normal (X right, Z up = pixel y down) leaves it
    if rk.in_sheet(loops, m.x + w.normal.x * 1.5, m.y - w.normal.z * 1.5):
        w.normal_flip()
    w.smooth = True
tmp.free()

# ------------------------------------------------------------------ materials
M = {}
mn = bkit.math_node
nt, b = make(M, 'face', 0.3, 1.0)
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = img
tex.interpolation = 'Cubic'
link(nt, bkit.piece_uv(nt, 'UVMap'), tex.inputs['Vector'])
col = tex.outputs['Color']
link(nt, col, b.inputs['Base Color'])
sep = nt.nodes.new('ShaderNodeSeparateColor')
link(nt, col, sep.inputs['Color'])
r_, g_, b_ = sep.outputs[0], sep.outputs[1], sep.outputs[2]
# gold: bright and warm; garnet and glass: red and dark; wood: brown and dull
lum = mn(nt, 'ADD', mn(nt, 'MULTIPLY', r_, 0.3), mn(nt, 'ADD', mn(nt, 'MULTIPLY', g_, 0.59), mn(nt, 'MULTIPLY', b_, 0.11)))
warm = mn(nt, 'SUBTRACT', g_, mn(nt, 'MULTIPLY', b_, 1.2))
goldness = mn(nt, 'MINIMUM', 1.0, mn(nt, 'MAXIMUM', 0.0, mn(nt, 'MULTIPLY', mn(nt, 'SUBTRACT', warm, 0.05), 5.0)))
link(nt, goldness, b.inputs['Metallic'])
red = mn(nt, 'MINIMUM', 1.0, mn(nt, 'MAXIMUM', 0.0, mn(nt, 'MULTIPLY', mn(nt, 'SUBTRACT', mn(nt, 'SUBTRACT', r_, g_), 0.12), 4.0)))
rough = mn(nt, 'ADD', mn(nt, 'MULTIPLY', goldness, -0.42), 0.68)
rough = mn(nt, 'SUBTRACT', rough, mn(nt, 'MULTIPLY', red, 0.5))
link(nt, mn(nt, 'MAXIMUM', 0.1, rough), b.inputs['Roughness'])
bkit.bump(nt, b, lum, 0.35, 0.0006)
rk.gold(M, 'gold', 0.3, scale=160, vary=0.12, wear=(1.0, 0.8, 0.44), wear_dist=0.001, hammer=(700, 0.04), rough_var=(0.22, 0.38))

VIEWS = (((0.0, -1.15, 0.18), (0, 0, 0.18), 50), ((-0.75, -0.8, 0.35), (0, 0, 0.18), 50), ((0.12, -0.32, 0.24), (0.015, 0, 0.21), 50))
objs = bkit.finish(OUT, M, {'face': 1.0, 'gold': 0.25}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.01,
                   ground=None, keep_uv=('face',), pbr=('face', 'gold'), pbr_scale=0.5)
print('[dagger] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
