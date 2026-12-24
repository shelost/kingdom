"""
Lights the painted-scroll land in Blender (Cycles) and bakes it flat, for the ink.

    python3 scripts/blender/map-scroll-light.py <land.npy> <out.npz> [<land.npy> <out.npz> …]      (the `bpy` module)
    blender --background --python scripts/blender/map-scroll-light.py -- <land.npy> <out.npz> …

One pass seen from straight above, a pixel for every second height sample: how open each point is to an
even white sky, which darkens the gullies and the feet of cliffs. Give it several blocks (sculpt.py) at once.
"""
import json
import os
import sys
import tempfile

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../map-scroll/region.json")))
LIFT = R["lift"]  # sheet units a metre: the height the map draws
EVERY = 2


def bake(LAND, OUT):
    z = np.load(LAND)[::EVERY, ::EVERY]
    ny, nx = z.shape
    step = R["step"] * EVERY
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


    def shot(samples):
        bg.inputs["Color"].default_value = (1, 1, 1, 1)
        bg.inputs["Strength"].default_value = 1
        sc.cycles.samples = samples
        path = os.path.join(tempfile.mkdtemp(), "o.exr")
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(path)
        px = np.empty(nx * ny * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        return px.reshape(ny, nx, 4)[::-1, :, 0]


    o = shot(24)
    # open ground gives back 0.8 of an even white sky
    np.savez(OUT, sky=(o / 0.8).clip(0, 1).astype(np.float16))
    print("baked", nx, ny)


for land, out in zip(args[::2], args[1::2]):
    bake(land, out)
