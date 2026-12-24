"""
Lights the painted-scroll land in Blender (Cycles) and bakes it flat, for the ink.

    python3 scripts/blender/map-scroll-light.py <land.npy> <out.npz>      (the `bpy` module)
    blender --background --python scripts/blender/map-scroll-light.py -- <land.npy> <out.npz>

Two passes seen from straight above, one pixel per height sample:
  sun   a low sun from the upper left, with the ranges' own cast shadows
  sky   how open each point is to the sky: the dark of gullies and the foot of cliffs
"""
import json
import os
import sys
import tempfile

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
LAND, OUT = args[:2]
R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../map-scroll/region.json")))
LIFT = 0.0036  # sheet units a metre: the height the map draws

z = np.load(LAND)[::2, ::2]
ny, nx = z.shape
step = R["step"] * 2
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
x, y = np.meshgrid(np.arange(nx) * step, -np.arange(ny) * step)
co = np.stack([x, y, z * LIFT], -1).reshape(-1, 3).astype(np.float32)
a = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
quads = np.stack([a, a + nx, a + nx + 1, a + 1], -1).astype(np.int32)
me = bpy.data.meshes.new("land")
me.vertices.add(len(co))
me.vertices.foreach_set("co", co.ravel())
me.loops.add(quads.size)
me.loops.foreach_set("vertex_index", quads.ravel())
me.polygons.add(len(quads))
me.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4, dtype=np.int32))
me.update(calc_edges=True)
me.polygons.foreach_set("use_smooth", np.ones(len(quads), dtype=bool))
ob = bpy.data.objects.new("land", me)
sc.collection.objects.link(ob)
mat = bpy.data.materials.new("clay")
mat.use_nodes = True
b = mat.node_tree.nodes.get("Principled BSDF")
b.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
b.inputs["Roughness"].default_value = 1
me.materials.append(mat)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
W, H = (nx - 1) * step, (ny - 1) * step
cam.data.ortho_scale = max(W, H)
cam.data.clip_end = 500
cam.location = (W / 2, -H / 2, 200)
sc.collection.objects.link(cam)
sc.camera = cam
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.0
sun.data.angle = 0.12
sun.rotation_euler = (0.0, -0.95, -np.pi / 4)  # from the upper left, about 35° up
sc.collection.objects.link(sun)
world = bpy.data.worlds.new("sky")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 1
sc.render.resolution_x, sc.render.resolution_y = nx, ny
sc.render.image_settings.file_format = "OPEN_EXR"
sc.render.image_settings.color_depth = "16"
sc.view_settings.view_transform = "Raw"


def shot(sun_on, sky, samples):
    sun.hide_render = not sun_on
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = sky
    sc.cycles.samples = samples
    path = os.path.join(tempfile.mkdtemp(), "o.exr")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path)
    px = np.empty(nx * ny * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    return px.reshape(ny, nx, 4)[::-1, :, 0]


s = shot(True, 0.0, 12)
o = shot(False, 1.0, 40)
np.savez(OUT, sun=(s / np.percentile(s, 99)).astype(np.float16), sky=(o / np.percentile(o, 99)).astype(np.float16))
print("baked", nx, ny)
