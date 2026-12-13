"""
Baekje ridge-end ornaments (치미, 鴟尾), one per glb, named by the output:

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-chimi.py -- \
        static/models/props/chimi-<busosan|mireuksa|wangheungsa>.glb [--preview <png>] [--quick]

RECORD:
  Busosan temple site, Buyeo: 91.4 cm high, 73.7 long, 56.1 wide (Buyeo National Museum, buy 1085). An
    arched opening underneath to sit over the ridge; the body stepped like the ridge tiles piled under it;
    a lotus medallion on the flat end between the wings, like the site's end-tiles. Restored 1978, rebuilt
    with 3D scanning about 2022.
  Mireuksa, Iksan: 99 cm high, 94.8 long, 58.4 wide (mireuk 4949). Made in two halves joined across the
    middle; head, body, back, band (종대), feathers and tail from the bottom up; a bow-shaped back, the tail's
    tip curling up; stepped feather ridges with holes about 1 cm across and 2.5 cm deep along their tops.
  Wangheungsa site, Buyeo (temple founded 577): 123 cm high, 74 cm at its widest; a left and right pair dug
    together in 2013-14, the oldest chimi known; lotus, cloud and plant patterns on the body, a band between
    body and feathers with a lotus end-tile set into it.
READING: the profile (the inner edge, the concave back and the tip) drawn after photographs; the number of
  feather steps; the run of the steps on the body; the patterns' placing on the Wangheungsa piece; the
  arched opening underneath is not cut (the piece stands on its base).
INVENTION: none intended.

Z is up; the chimi stands on z = 0, the ridge running along Y: the inner end (towards the ridge's middle)
at -Y... it faces -Y with its outer end, the end seen from the gable, so the hall shows the medallion.
Centred on x = 0.
"""
import math
import os
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
KIND = os.path.splitext(os.path.basename(OUT))[0].replace('chimi-', '')
bkit.reset()

# height, length (along the ridge), width (across it), colour
SPEC = {'busosan': (0.914, 0.737, 0.561, (0.27, 0.27, 0.26)),
        'mireuksa': (0.99, 0.948, 0.584, (0.24, 0.24, 0.235)),
        'wangheungsa': (1.23, 0.74, 0.56, (0.26, 0.255, 0.25))}
H, D, Wd, base = SPEC[KIND]
name = f'chimi-{KIND}'
arr = bt.load(name)
soft = bt.sampler(bt.box_blur(bt.box_blur(arr, 4), 4))


def out_edge(v):
    return 1 - 0.78 * v ** 0.75


def in_edge(v):
    return -0.02 * math.sin(math.pi * v) + 0.12 * v ** 3


def half_w(u, v):
    """Half the width at fraction u along the ridge (0 inner end), height v: the body narrowing upward,
    the wings flaring out near the back."""
    hw = Wd / 2 * (1 - 0.72 * v ** 1.2) * (0.82 + 0.18 * math.sin(math.pi * min(1.0, max(0.0, u))))
    wing = max(0.0, (u - (out_edge(v) - 0.3)) / 0.3)
    return hw + Wd * 0.06 * (wing ** 1.5) * (1 - 0.5 * v)


NZ, NS, NF, NE = 56, 36, 6, 8           # rows up; points along each side, across the end, across the inner end
RELIEF = 0.045 * H / 0.9
p = bkit.part(name)
bm, uvl = p.bm, p.uv
rings = []
uvs = []
for k in range(NZ + 1):
    v = k / NZ
    vv = min(v, 0.985)
    ui, uo = in_edge(vv), out_edge(vv)
    ring, uvr = [], []
    # left side, inner to outer
    for i in range(NS + 1):
        u = ui + (uo - ui) * i / NS
        h = float(soft(u * 0.5, vv)) if 0 < i < NS else 0.0
        ring.append(Vector((-(half_w(u, vv) + h * RELIEF), (u - 0.5) * D, v * H)))
        uvr.append((u * 0.5, vv))
    # the outer end, left to right
    hw = half_w(uo, vv)
    for i in range(1, NE):
        f = i / NE
        h = float(soft(0.5 + 0.5 * f, vv))
        ring.append(Vector((-hw + 2 * hw * f, (uo - 0.5) * D + h * RELIEF * 1.4 + 0.12 * hw * math.sin(math.pi * f), v * H)))
        uvr.append((0.5 + 0.5 * f, vv))
    # right side, outer to inner
    for i in range(NS, -1, -1):
        u = ui + (uo - ui) * i / NS
        h = float(soft(u * 0.5, vv)) if 0 < i < NS else 0.0
        ring.append(Vector((half_w(u, vv) + h * RELIEF, (u - 0.5) * D, v * H)))
        uvr.append((u * 0.5, vv))
    # the inner end, rounded, right to left
    hw = half_w(ui, vv)
    for i in range(1, NF):
        f = i / NF
        ring.append(Vector((hw - 2 * hw * f, (ui - 0.5) * D - 0.04 * D * math.sin(math.pi * f), v * H)))
        uvr.append((-1.0, -1.0))
    if k == NZ:
        # the tip: draw the last ring in towards its middle
        c = sum(ring, Vector()) / len(ring)
        ring = [c + (q - c) * 0.35 + Vector((0, 0, 0.01)) for q in ring]
    rings.append([bm.verts.new(q) for q in ring])
    uvs.append(uvr)
n = len(rings[0])
for k in range(NZ):
    for i in range(n):
        i2 = (i + 1) % n
        f = bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
        f.smooth = True
        for l, (kk, ii) in zip(f.loops, ((k, i), (k, i2), (k + 1, i2), (k + 1, i))):
            l[uvl].uv = uvs[kk][ii] if uvs[k][i][0] >= 0 and uvs[k][i2][0] >= 0 else (-1.0, -1.0)
top = bm.faces.new(rings[-1])
bot = bm.faces.new(list(reversed(rings[0])))
for f in (top, bot):
    for l in f.loops:
        l[uvl].uv = (-1.0, -1.0)
import bmesh  # noqa: E402
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

# turn it so the outer end faces -Y (the hall's front): the ridge's outer end towards the viewer
for vtx in bm.verts:
    vtx.co.y = -vtx.co.y
    vtx.co.x = -vtx.co.x

M = {}
bt.clay(M, name, height=bt.image_of(name, arr, r=8), strength=0.9, base=base, dust=0.6)
VIEWS = (((1.7 * H, -1.6 * H, 0.9 * H), (0, 0, H * 0.45), 32), ((0.0, -2.6 * H, 0.5 * H), (0, 0, H * 0.45), 32), ((2.6 * H, 0.15, 0.5 * H), (0, 0, H * 0.45), 32))
bkit.finish(OUT, M, {name: 1.0}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.15, ground=0.0, pbr=True, pbr_scale=1.0)
