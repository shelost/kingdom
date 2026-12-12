"""
Gukdong Daehyeol (국동대혈, 國東大穴), the great caves east of Gungnae (Ji'an), one patch of hillside per run:
the crag, the cave carved into it, the terrace in front and the slope round them, at true scale.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/suhyeol-cave.py -- \
        static/models/sites/suhyeol-lower.glb --cave lower [--preview <png>] [--quick] [--heights <json>]

--cave lower: the big cave (대암동, the one most call 국동대혈). --cave upper: Tongcheondong (통천동, 通天洞).

MEASURED (the Ji'an County survey of May 1983, in 《集安縣文物志》, repeated by NAHF and the Korean History DB):
- the lower cave is 25 m wide, 10 m high and 20 m deep; its mouth faces south-east toward the Yalu; the
  terrace in front is about 30 by 20 m (about 600 m²) and ends at a cliff;
- Tongcheondong is 20 m wide, 6 m high and 16 m deep, flat-floored with an arched roof; its mouth faces
  216° (south-south-west) and a second opening goes through to the north-east; its terrace is about 300 m²;
  in the south-east part of the inside is a natural stone platform about 2 m square;
- the Yalu runs about 400 m south of the caves, at Shangjiefang village, Taiwang town, 17 km east of Ji'an.
READ: Tongcheondong lies "about 100 m" up the path to the west (height or path length is not said); the
  "hole to heaven" is the opening front to back, not a skylight.
UNKNOWN, and so INVENTION here: the heights above the river (the lower cave 84 m, the upper 118 m), the
  lean of the slope, the rock (Baidu calls the lower cave limestone karst, NAHF the upper a lava cave; we
  give both a grey limestone with bedding), the shape of the hollows inside the measured box, the height
  of the stone platform (0.8 m), and the crag round each mouth.

The slope comes from one plane that the stage's own ground also uses (src/lib/stage/build/suhyeol.ts,
`hill`): keep the two the same. The patch meets the stage ground exactly at its edge; the stage lowers its
own ground under the patch. --heights writes the patch's top surface on a 2 m grid for the stage
(paths, torches and people stand on it).

Blender: x east, y north, z up (glTF: y up, -z north). The origin is the patch centre at height 0, so the
stage places it at (cx, 0, cz) and the heights stay absolute.
"""
import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import make, link, noise as nnoise, ramp, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:]
CAVE = argv[argv.index('--cave') + 1] if '--cave' in argv else 'lower'
HEIGHTS = argv[argv.index('--heights') + 1] if '--heights' in argv else None
bkit.reset()
rng = random.Random(7 if CAVE == 'lower' else 9)


def hill(x, y):
    """The slope (world metres, Blender axes): the plane the stage's ground uses near the caves."""
    s = 270 + y - 0.35 * x          # stage z = -y
    return 3 + 0.31 * max(0.0, s)


def sst(a, b, t):
    if a == b:
        return 1.0 if t >= b else 0.0
    u = min(1.0, max(0.0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def mix(a, b, t):
    return a + (b - a) * t


HS = 45.0                     # half the patch
if CAVE == 'lower':
    M = Vector((0.0, 0.0))                     # the mouth's middle, world
    D = Vector((0.7071, -0.7071))              # out of the mouth: south-east
    TER = (0.0, 18.0, 15.0)                    # terrace: forward from, to; half-width
    CRAG = dict(back=10.0, rl=24.0, rd=18.0, h=15.0)
    # the hollows: (forward of the mouth, sideways, along, across, high)
    HOLLOWS = [(-6.0, 0.0, 14.0, 13.6, 10.0)]
    CENTRE = M + D * 4
else:
    M = Vector((-90.0, 80.0))
    D = Vector((-0.5878, -0.8090))             # 216°: south-south-west
    TER = (0.0, 14.0, 11.0)
    CRAG = dict(back=7.0, rl=22.0, rd=13.0, h=10.0)
    HOLLOWS = [(-5.0, 0.0, 9.0, 13.0, 7.5), (-15.5, 1.5, 6.5, 2.4, 3.4)]
    CENTRE = M + D * 0.0
L = Vector((-D.y, D.x))                        # sideways (to the left looking out)
YC = round(hill(M.x, M.y), 2)                  # the floor
C = Vector((round(CENTRE.x), round(CENTRE.y)))  # patch centre, world
print(f'[suhyeol] {CAVE}: floor {YC} m, patch centre {tuple(C)}')


def frame(x, y):
    p = Vector((x, y)) - M
    return p.dot(D), p.dot(L)


def top(x, y):
    """The patch's ground before the hollows are cut."""
    h0 = hill(x, y)
    f, la = frame(x, y)
    # the crag over the mouth: a knoll behind the mouth line, cut off sheer at it
    wl = la + 4.0 * noise.noise(Vector((x / 17, y / 17, 1.7)))
    wf = f + 3.0 * noise.noise(Vector((x / 15, y / 15, 2.9)))
    rr = math.hypot(wl / CRAG['rl'], (wf + CRAG['back']) / CRAG['rd'])
    # a rounded knoll, not a mesa; outside it the crag falls away, so only the slope is left
    dome = max(0.0, 1 - rr * rr) ** 0.55
    crag = YC + CRAG['h'] * dome + 2.0 * noise.noise(Vector((x / 9, y / 9, 0.3))) * (1 - sst(0.8, 1.0, rr)) - 40 * sst(0.95, 1.25, rr)
    if f < 0:
        z = max(h0, crag)
    else:
        f0, f1, hw = TER
        # the terrace's edges are the rock's, not a mason's
        hw += 2.5 * noise.noise(Vector((x / 7, y / 7, 4.1)))
        f1 += 2.0 * noise.noise(Vector((x / 6, y / 6, 5.3)))
        z = YC
        # past the terrace's sides the slope comes back
        z = mix(z, h0, sst(hw, hw + 4, abs(la)))
        # its front ends in a drop
        if CAVE == 'lower':
            below = h0 - 2.2 * (1 - sst(f1 + 1, f1 + 8, f))
            z = mix(z, below, sst(f1, f1 + 0.9, f) * (1 - sst(hw, hw + 6, abs(la))))
        else:
            z = mix(z, h0, sst(f1, f1 + 6, f))
        # the crag's cheeks run on past the mouth line beside the terrace
        if abs(la) > hw:
            z = max(z, mix(z, crag, 1 - sst(0, 2.5, f)))
    if CAVE == 'upper':
        # a gully behind the fin, so the back opening comes out somewhere
        if f < -13 and abs(la - 1.5) < 6:
            g = YC + 0.4 + max(0.0, -f - 18) * 0.3
            z = mix(z, min(z, g), 1 - sst(3, 6, abs(la - 1.5)))
    # the edge of the patch is the stage's own slope
    e = max(abs(x - C.x), abs(y - C.y))
    return mix(z, h0, sst(HS - 9, HS - 1.5, e))


# ------------------------------------------------------------------ the solid: the top surface, walls, a floor
STEP = 0.5
N = int(2 * HS / STEP)
bm = bmesh.new()
grid = []
for j in range(N + 1):
    row = []
    for i in range(N + 1):
        x, y = C.x - HS + i * STEP, C.y - HS + j * STEP
        row.append(bm.verts.new((x - C.x, y - C.y, top(x, y))))
    grid.append(row)
for j in range(N):
    for i in range(N):
        bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
ZB = min(YC, min(hill(C.x + sx * HS, C.y + sy * HS) for sx in (-1, 1) for sy in (-1, 1))) - 8
ring = [grid[0][i] for i in range(N + 1)] + [grid[j][N] for j in range(1, N + 1)] + \
       [grid[N][i] for i in range(N - 1, -1, -1)] + [grid[j][0] for j in range(N - 1, 0, -1)]
low = [bm.verts.new((v.co.x, v.co.y, ZB)) for v in ring]
for k in range(len(ring)):
    k2 = (k + 1) % len(ring)
    bm.faces.new((ring[k2], ring[k], low[k], low[k2]))
bm.faces.new(list(reversed(low)))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('massif')
bm.to_mesh(me)
bm.free()
rock = bpy.data.objects.new('massif', me)
bkit.scene.collection.objects.link(rock)


# ------------------------------------------------------------------ the hollows
def in_hollow(x, y, z, grow=1.0):
    """How deep inside any hollow a world point is (<1 inside)."""
    f, la = frame(x, y)
    best = 9.0
    for (fc, lc, a, b, h) in HOLLOWS:
        if z < YC - 0.3:
            continue
        q = math.sqrt(((f - fc) / (a * grow)) ** 2 + ((la - lc) / (b * grow)) ** 2 + ((z - YC) / (h * grow)) ** 2)
        best = min(best, q)
    return best


cutters = []
for k, (fc, lc, a, b, h) in enumerate(HOLLOWS):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.0)
    for v in bm.verts:
        x, y, z = v.co
        # the roof arches; the walls are scalloped by water; the floor is flat
        n = 1 + 0.13 * noise.fractal(Vector((x * 2.2 + k, y * 2.2, z * 2.2)), 0.6, 2.0, 4)
        zz = max(0.0, z)
        ctr = M + D * fc + L * lc
        w = D * (x * a * n) + L * (y * b * n)
        v.co = Vector((ctr.x + w.x - C.x, ctr.y + w.y - C.y, YC + zz * h * n if z > 0 else YC - 0.001))
    me = bpy.data.meshes.new(f'hollow{k}')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(f'hollow{k}', me)
    bkit.scene.collection.objects.link(ob)
    cutters.append(ob)

bpy.context.view_layer.objects.active = rock
for ob in cutters:
    mod = rock.modifiers.new('cut', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = ob
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(ob)

# even topology for the rock's relief
mod = rock.modifiers.new('remesh', 'REMESH')
mod.mode = 'VOXEL'
mod.voxel_size = 0.32 if QUICK else 0.26
mod.adaptivity = 0.0
bpy.ops.object.modifier_apply(modifier=mod.name)
print(f'[suhyeol] remeshed: {len(rock.data.polygons)} faces')

# ------------------------------------------------------------------ the rock's relief, then what never shows goes
bm = bmesh.new()
bm.from_mesh(rock.data)
bm.normal_update()


def is_floor(x, y, z):
    f, la = frame(x, y)
    if abs(z - YC) < 0.35 and in_hollow(x, y, YC + 0.1, 1.08) < 1:
        return True
    return f >= -0.5 and f <= TER[1] + 0.3 and abs(la) <= TER[2] + 1 and abs(z - YC) < 0.35


moves = []
for v in bm.verts:
    wx, wy, z = v.co.x + C.x, v.co.y + C.y, v.co.z
    n = v.normal
    e = max(abs(v.co.x), abs(v.co.y))
    keep = 1 - sst(HS - 8, HS - 2.5, e)
    steep = 1 - sst(0.55, 0.85, n.z)
    inside = in_hollow(wx, wy, z, 1.15) < 1
    if is_floor(wx, wy, z):
        amt = 0.06 * noise.fractal(Vector((wx * 0.7, wy * 0.7, 1.0)), 0.6, 2.0, 3)
    else:
        big = noise.fractal(Vector((wx / 7, wy / 7, z / 7)), 0.5, 2.1, 3)
        fine = noise.fractal(Vector((wx / 1.6, wy / 1.6, z / 1.6)), 0.45, 2.0, 2)
        # limestone bedding: ledges along the strata, wobbling a little
        ph = (z + 1.2 * noise.noise(Vector((wx / 14, wy / 14, 0.5)))) / 1.3
        bed = (abs((ph % 1.0) - 0.5) - 0.25) * 0.7
        r = max(steep, 0.7 if inside else 0.0)
        # vertical joints: the rock splits in blocks along cracks that run down the face
        jn = noise.noise(Vector((wx / 4.5, wy / 4.5, z / 30)))
        joint = max(0.0, 1 - abs(jn) * 9) ** 2
        amt = r * (0.6 * big + 0.1 * fine + bed - 0.45 * joint) + (1 - r) * (0.2 * big + 0.03 * fine)
    moves.append((v, n * amt * keep))
for v, dv in moves:
    v.co += dv

# delete what stays under the stage's ground: the walls and floor of the solid
gone = []
for f in bm.faces:
    c = f.calc_center_median()
    wx, wy = c.x + C.x, c.y + C.y
    e = max(abs(c.x), abs(c.y))
    under = c.z < min(hill(wx, wy), YC) - 4.2
    rim = e > HS - 0.6 and c.z < hill(wx, wy) - 0.25
    if under or rim:
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(rock.data)
bm.free()

# thin it to the budget
target = 110000 if CAVE == 'lower' else 95000
tri = sum(len(p.vertices) - 2 for p in rock.data.polygons)
if tri > target:
    mod = rock.modifiers.new('thin', 'DECIMATE')
    mod.ratio = target / tri
    bpy.ops.object.modifier_apply(modifier=mod.name)
print(f'[suhyeol] {sum(len(p.vertices) - 2 for p in rock.data.polygons)} triangles')

# ------------------------------------------------------------------ the heights the stage stands things on
if HEIGHTS:
    bm = bmesh.new()
    bm.from_mesh(rock.data)
    tree = BVHTree.FromBMesh(bm)
    G = 2.0
    n = int(2 * HS / G) + 1
    hs = []
    for j in range(n):
        for i in range(n):
            x, y = -HS + i * G, HS - j * G      # rows run north to south (stage z grows)
            hit = tree.ray_cast(Vector((x, y, 600)), Vector((0, 0, -1)))
            hs.append(round((hit[0].z if hit[0] else hill(x + C.x, y + C.y)) * 10))
    bm.free()
    data = json.load(open(HEIGHTS)) if os.path.exists(HEIGHTS) else {}
    data[CAVE] = {'cx': C.x, 'cz': -C.y, 'half': HS, 'step': G, 'n': n, 'floor': YC,
                  'mouth': [M.x, -M.y], 'out': [D.x, -D.y], 'h': hs}
    json.dump(data, open(HEIGHTS, 'w'), separators=(',', ':'))
    print('[suhyeol] heights ->', HEIGHTS)

# ------------------------------------------------------------------ the surfaces, split by what they are
bm = bmesh.new()
bm.from_mesh(rock.data)
for f in bm.faces:
    f.smooth = True
bm.normal_update()
KIND = {}
for f in bm.faces:
    c = f.calc_center_median()
    wx, wy = c.x + C.x, c.y + C.y
    nz = f.normal.z
    if in_hollow(wx, wy, c.z, 1.1) < 1 and c.z > YC + 0.4:
        k = 'cave'
    elif is_floor(wx, wy, c.z) or (in_hollow(wx, wy, YC + 0.2, 1.1) < 1 and nz > 0.7 and c.z < YC + 1.0):
        k = 'earth'
    elif nz > 0.84:
        k = 'soil'
    else:
        k = 'rock'
    KIND.setdefault(k, []).append(f.index)
for k, idx in KIND.items():
    b2 = bm.copy()
    keep = set(idx)
    b2.faces.index_update()
    b2.faces.ensure_lookup_table()
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f.index not in keep], context='FACES')
    p = bkit.part(k)
    p.bm.free()
    p.bm = b2
    p.uv = b2.loops.layers.uv.get('UVMap') or b2.loops.layers.uv.new('UVMap')
bm.free()
bpy.data.objects.remove(rock)

# the god's seat in Tongcheondong: a natural platform of rock, about 2 m square
if CAVE == 'upper':
    sp = M + D * -8.5 + L * -5.0          # the south-east side of the inside (L points west of south here)
    # an uneven slab, not a mason's block: a squat lathe of seven sides, its rim jittered
    prof = [(0.0, -0.1), (1.05, -0.1), (1.18, 0.25), (1.12, 0.62), (0.95, 0.8), (0.0, 0.84)]
    bkit.lathe('seat', prof, sp.x - C.x, sp.y - C.y, YC, 7, a0=0.4)
    ps = bkit.part('seat')
    for v in ps.bm.verts:
        v.co.x += 0.12 * noise.noise(Vector((v.co.x * 1.3, v.co.y * 1.3, v.co.z * 1.3)))
        v.co.y += 0.12 * noise.noise(Vector((v.co.y * 1.3 + 5, v.co.x * 1.3, v.co.z)))
        v.co.z += 0.05 * noise.noise(Vector((v.co.x * 2, v.co.y * 2, 9)))

# ------------------------------------------------------------------ materials
MM = {}
bkit.dressed_stone(MM, 'rock', (0.27, 0.262, 0.245), pieces=False, grime=None, lichen=0.7, scale=0.12, rough=(0.75, 0.95))
bkit.dressed_stone(MM, 'cave', (0.27, 0.255, 0.23), pieces=False, grime=None, lichen=0.15, scale=0.3, rough=(0.55, 0.9))
if CAVE == 'upper':
    bkit.dressed_stone(MM, 'seat', (0.36, 0.34, 0.3), pieces=False, grime=None, lichen=0.0, scale=0.6, rough=(0.6, 0.9))
# trodden earth: the terrace and the caves' floors
nt, b = make(MM, 'earth', 0.95)
c = coord(nt)
wet = ramp(nt, nnoise(nt, 0.15, 4, c), [(0.4, (0, 0, 0)), (0.62, (1, 1, 1))])
link(nt, mix_rgb(nt, wet, ramp(nt, nnoise(nt, 0.6, 7, c), [(0.3, (0.2, 0.165, 0.115)), (0.7, (0.3, 0.255, 0.18))]), (0.12, 0.1, 0.075)), b.inputs['Base Color'])
bkit.rough_map(nt, b, wet, 0.97, 0.7)
bkit.bump(nt, b, nnoise(nt, 3, 7, c, 0.7), 0.6, 0.03)
# the forest floor in the tenth month: fallen oak leaves, dry grass, a little green in the hollows
nt, b = make(MM, 'soil', 0.95)
c = coord(nt)
# dark enough to meet the stage's own forest floor (#5c4527 and its kin) at the patch's edge
leaves = ramp(nt, nnoise(nt, 0.9, 6, c, 0.7), [(0.35, (0.075, 0.05, 0.022)), (0.55, (0.11, 0.065, 0.025)), (0.75, (0.15, 0.095, 0.04))])
green = ramp(nt, nnoise(nt, 0.08, 4, c), [(0.45, (0, 0, 0)), (0.65, (0.7, 0.7, 0.7))])
col = mix_rgb(nt, green, leaves, (0.07, 0.08, 0.035))
col = mix_rgb(nt, ramp(nt, bkit.voronoi(nt, 2.5, c), [(0.0, (0.5, 0.5, 0.5)), (0.25, (0, 0, 0))]), col, (0.16, 0.1, 0.045))
link(nt, col, b.inputs['Base Color'])
bkit.rough_map(nt, b, nnoise(nt, 3, 5, c), 0.85, 1.0)
bkit.bump(nt, b, nnoise(nt, 4, 6, c, 0.7), 0.7, 0.04)

if CAVE == 'lower':
    o = (M - C) + D * 20
    VIEWS = (((o.x + 18, o.y - 30, YC + 14), (M.x - C.x, M.y - C.y, YC + 4), 30),
             ((M.x - C.x + D.x * 9, M.y - C.y + D.y * 9, YC + 1.7), (M.x - C.x - D.x * 12, M.y - C.y - D.y * 12, YC + 3), 24),
             ((60, -70, YC + 60), (0, 0, YC), 35))
else:
    o = (M - C) + D * 16
    VIEWS = (((o.x - 16, o.y - 22, YC + 10), (M.x - C.x, M.y - C.y, YC + 3), 30),
             ((M.x - C.x + D.x * 3, M.y - C.y + D.y * 3, YC + 1.7), (M.x - C.x - D.x * 16, M.y - C.y - D.y * 16, YC + 1.5), 22),
             ((-60, -70, YC + 55), (0, 0, YC), 35))
# the rock and the ground keep one roughness each: baked roughness came out glossy on these big surfaces
for nm in ('rock', 'cave', 'earth', 'soil'):
    _m, _nt, _b = MM[nm]
    for lk in list(_b.inputs['Roughness'].links):
        _nt.links.remove(lk)
    _b.inputs['Roughness'].default_value = {'rock': 0.88, 'cave': 0.8, 'earth': 0.95, 'soil': 0.97}[nm]
    bkit.ROUGH[nm] = _b.inputs['Roughness'].default_value
SIZES = {'rock': 1.0, 'cave': 0.5, 'earth': 0.5, 'soil': 0.5, 'seat': 0.125}
bkit.finish(OUT, MM, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=3.0, ground=None,
            pbr=True, sun=(math.radians(55), 0, math.radians(-40)))
