"""
Prototype: one region of the 3D map's relief, built in Blender from the tiles the map already
reads (static/terrain/<col>_<row>.bin, Int16 metres, 121 x 121, edges shared), its light baked
into textures, so the baked look can be set beside the browser's own hillshade.

  /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/map-terrain.py -- \
      --out <dir> [--col 2 --row 8 --n 3] [--tex 1024] [--exag 3] [--samples 32]

Writes into <dir>:
  colour.png       land cover x height colour alone (the same rules as worldRelief.coverClass, summer)
  local-shade.png  colour x the browser's kind of hillshade (one sun, the slope of each cell only)
  ao.png           baked ambient occlusion (Cycles)
  lit.png          baked diffuse light: colour x soft sun x sky, with cast shadows and valley occlusion
  view-local.png / view-baked.png  the same oblique view of the mesh, each texture shown unlit
"""
import sys
import os
import math
import numpy as np
import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'col': 2, 'row': 8, 'n': 3, 'tex': 1024, 'exag': 3.0, 'samples': 32, 'out': None}
    for k in range(0, len(a), 2):
        key = a[k].lstrip('-')
        o[key] = type(o[key])(a[k + 1]) if o.get(key) is not None else a[k + 1]
    return o


A = args()
OUT = A['out']
os.makedirs(OUT, exist_ok=True)
T = 121  # samples per tile side
CELL_KM = 0.28  # MAP_TERRAIN_TILES step (~280 m)

# --- the height grid -------------------------------------------------------------------------
n = A['n']
N = n * (T - 1) + 1
H = np.zeros((N, N), np.float32)
for tj in range(n):
    for ti in range(n):
        p = os.path.join(ROOT, 'static/terrain', f"{A['col'] + ti}_{A['row'] + tj}.bin")
        if not os.path.exists(p):
            continue
        t = np.fromfile(p, '<i2').reshape(T, T).astype(np.float32)
        H[tj * (T - 1):tj * (T - 1) + T, ti * (T - 1):ti * (T - 1) + T] = t
print(f'[map] grid {N}x{N}, {H.min():.0f}..{H.max():.0f} m')

# --- land cover colour (port of worldRelief.coverClass / COVER_SEASON.summer, simplified) ----
def value_noise(x, y):
    i, j = np.floor(x), np.floor(y)
    u, v = x - i, y - j
    su, sv = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    h = lambda a, b: (lambda s: s - np.floor(s))(np.sin(a * 127.1 + b * 311.7) * 43758.5453)
    a0 = h(i, j) + (h(i + 1, j) - h(i, j)) * su
    a1 = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * su
    return a0 + (a1 - a0) * sv


jj, ii = np.mgrid[0:N, 0:N].astype(np.float32)
sx = 180 + A['col'] * 24 + ii * 0.2  # sheet units, for the noise
sy = 246 + A['row'] * 24 + jj * 0.2
nz = 0.65 * value_noise(sx / 7, sy / 7) + 0.35 * value_noise(sx / 2.3 + 40, sy / 2.3 + 40)
pad = np.pad(H, 1, mode='edge')
l, r, u, d = pad[1:-1, :-2], pad[1:-1, 2:], pad[:-2, 1:-1], pad[2:, 1:-1]
cell_m = CELL_KM * 1000
slope = np.hypot(r - l, d - u) / 2 / cell_m
C = {1: (92, 138, 74), 2: (60, 108, 70), 3: (140, 184, 92), 4: (200, 192, 176), 5: (236, 218, 166),
     7: (164, 180, 104), 8: (154, 172, 102), 9: (156, 168, 118)}
cls = np.ones((N, N), np.int8)  # broadleaf
cls[(H > 1100)] = 2
cls[(H > 750) & (slope < 0.05) & (nz < 0.38)] = 7
cls[(H < 420) & (slope < 0.13) & (nz < 0.34)] = np.where(nz < 0.2, 8, 7)[(H < 420) & (slope < 0.13) & (nz < 0.34)]
m = (H < 220) & (slope < 0.06)
cls[m] = np.where(nz > 0.7, 1, np.where(nz < 0.3, 8, 7))[m]
cls[(H < 90) & (slope < 0.025)] = 7  # north of the rice line: dry fields
cls[H > 1850] = 9
cls[H > 2300] = 4
shore = (H > 0) & (np.minimum.reduce([l, r, u, d]) <= 0)
cls[shore & (H < 14) & (slope < 0.04)] = 5
paper = np.array((243, 234, 220), np.float32)  # the light map's paper land
col = np.zeros((N, N, 3), np.float32)
for k, rgb in C.items():
    col[cls == k] = rgb
# the cover sits over the paper at ~0.8, as in the browser
col = paper * 0.2 + col * 0.8
# height lift toward white by ~1,800 m (the browser's "height wash")
lift = np.clip(H / 1800, 0, 1)[..., None] * 0.35
col = col * (1 - lift) + 255 * lift
sea = H <= 0
depth = np.clip(-H / 200, 0, 1)[..., None]
sea_rgb = np.array((214, 224, 242), np.float32) * (1 - depth) + np.array((170, 196, 226), np.float32) * depth
col[sea] = sea_rgb[sea]
col /= 255.0

# --- the browser's hillshade (worldRelief.reliefPaint: one NW sun, the cell's own slope) -----
SUN = np.array([-1, -1, 1.5]); SUN /= np.linalg.norm(SUN)
EXAG = 11
mpc = cell_m / EXAG
gx = (r - l) / 2 / mpc * np.where(sea, 0.35, 1)
gy = (d - u) / 2 / mpc * np.where(sea, 0.35, 1)
s = (-gx * SUN[0] - gy * SUN[1] + SUN[2]) / np.sqrt(gx * gx + gy * gy + 1) - SUN[2]
dark = np.clip(-s * 1.4, 0, 1) * 100 / 255
light = np.clip(s * 1.8, 0, 1) * 90 / 255
local = col * (1 - dark[..., None])
local = np.where((s > 0)[..., None], local * (1 - light[..., None]) + light[..., None], local)


def save_png(name, rgb):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(px[::-1].ravel())  # Blender's rows run from the bottom
    img.filepath_raw = os.path.join(OUT, name + '.png')
    img.file_format = 'PNG'
    img.save()
    return img


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
save_png('colour', col)
save_png('local-shade', local)

# --- the mesh --------------------------------------------------------------------------------
ex = A['exag']
Z = np.where(sea, -0.02, H / 1000 * ex)
X = ii * CELL_KM - (N - 1) * CELL_KM / 2
Y = -(jj * CELL_KM - (N - 1) * CELL_KM / 2)
me = bpy.data.meshes.new('relief')
me.vertices.add(N * N)
me.vertices.foreach_set('co', np.stack([X, Y, Z], -1).astype(np.float32).ravel())
q = (np.arange(N - 1)[None, :] + np.arange(N - 1)[:, None] * N).ravel()
quads = np.stack([q, q + N, q + N + 1, q + 1], -1)  # counter-clockwise seen from above
me.loops.add(quads.size)
me.loops.foreach_set('vertex_index', quads.ravel().astype(np.int32))
me.polygons.add(len(quads))
me.polygons.foreach_set('loop_start', (np.arange(len(quads)) * 4).astype(np.int32))
me.polygons.foreach_set('loop_total', np.full(len(quads), 4, np.int32))
me.update()
me.validate()
uv = me.uv_layers.new(name='UVMap')
vi = quads.ravel()
uvs = np.stack([(vi % N) / (N - 1), 1 - (vi // N) / (N - 1)], -1).astype(np.float32)
uv.data.foreach_set('uv', uvs.ravel())
ca = me.color_attributes.new('cover', 'FLOAT_COLOR', 'POINT')
rgba = np.ones((N * N, 4), np.float32)
rgba[:, :3] = (col.reshape(-1, 3)) ** 2.2  # sRGB -> linear
ca.data.foreach_set('color', rgba.ravel())
me.shade_smooth()
ob = bpy.data.objects.new('relief', me)
scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob
ob.select_set(True)

# --- material: the cover colour, matte ---------------------------------------------------------
mat = bpy.data.materials.new('relief')
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes['Principled BSDF']
attr = nt.nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'cover'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 1.0
me.materials.append(mat)
tex_node = nt.nodes.new('ShaderNodeTexImage')
nt.nodes.active = tex_node

# --- light: a soft NW sun, high, and a pale sky ----------------------------------------------
scene.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for dvc in prefs.devices:
        dvc.use = True
    scene.cycles.device = 'GPU'
except Exception as e:
    print('[map] GPU unavailable:', e)
scene.cycles.samples = A['samples']
world = bpy.data.worlds.new('sky')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.82, 0.95, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4
scene.world = world
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 2.8
sun.angle = math.radians(8)  # a soft edge to the shadows
so = bpy.data.objects.new('sun', sun)
# from the north-west, 40 degrees up (+y is north)
so.rotation_euler = (math.radians(50), 0, math.radians(135))
scene.collection.objects.link(so)


def bake(name, kind, **kw):
    img = bpy.data.images.new(name, A['tex'], A['tex'], alpha=False, float_buffer=False)
    tex_node.image = img
    scene.cycles.bake_type = kind
    for k, v in kw.items():
        setattr(scene.render.bake, k, v)
    bpy.ops.object.bake(type=kind)
    img.filepath_raw = os.path.join(OUT, name + '.png')
    img.file_format = 'PNG'
    img.save()
    print(f'[map] baked {name}')
    return img


scene.world.light_settings.distance = 12.0  # AO reach in km (scene units)
ao = bake('ao', 'AO')
lit = bake('lit', 'DIFFUSE', use_pass_direct=True, use_pass_indirect=True, use_pass_color=True)

# --- the same oblique view, each texture shown as it would be on the web (unlit) ------------
cam = bpy.data.cameras.new('cam')
cam.lens = 40
co = bpy.data.objects.new('cam', cam)
co.location = (0, -118, 92)
co.rotation_euler = (math.radians(52), 0, 0)
scene.collection.objects.link(co)
scene.camera = co
scene.render.resolution_x, scene.render.resolution_y = 1400, 900
scene.cycles.samples = 8
scene.view_settings.view_transform = 'Standard'
sun.energy = 0
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.95, 0.95, 0.95, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1
for n_ in list(nt.nodes):
    if n_ not in (tex_node,) and n_.type != 'OUTPUT_MATERIAL':
        nt.nodes.remove(n_)
emit = nt.nodes.new('ShaderNodeEmission')
nt.links.new(tex_node.outputs['Color'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], nt.nodes['Material Output'].inputs['Surface'])
for name, img in (('view-baked', lit), ('view-local', bpy.data.images['local-shade'])):
    img.colorspace_settings.name = 'sRGB'
    tex_node.image = img
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print(f'[map] rendered {name}')
