"""
Helpers shared by the vehicle models (gaema-horse.py, ox-cart.py, the ships): a fast EEVEE preview for
checking shape while other bakes hold the GPU, and the triangle count of what was built.
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix
import bkit


def quick_preview(M, path, views, ground=0.0, res=(1280, 720), bevels=None, sun=4.0):
    """Make the parts into objects and render them with EEVEE (seconds, not minutes). No bake, no export."""
    scene = bkit.scene
    objs = bkit.objects(M)
    for name, w in (bevels or {}).items():
        bkit.bevel(objs, [name], w)
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    print(f'[vkit] {len(objs)} parts, {tris} triangles')
    for o in sorted(objs, key=lambda o: -len(o.data.polygons)):
        print(f'[vkit]   {o.name}: {sum(len(p.vertices) - 2 for p in o.data.polygons)}')
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            continue
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7
    scene.world = world
    sl = bpy.data.lights.new('sun', 'SUN')
    sl.energy = sun
    so = bpy.data.objects.new('sun', sl)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    scene.collection.objects.link(so)
    cam = bpy.data.cameras.new('cam')
    co = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    if ground is not None:
        gp = bpy.data.meshes.new('ground')
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=150, matrix=Matrix.Translation((0, 0, ground)))
        bm.to_mesh(gp)
        g = bpy.data.objects.new('ground', gp)
        gm = bpy.data.materials.new('groundm')
        gm.use_nodes = True
        gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.3, 0.24, 1)
        gp.materials.append(gm)
        scene.collection.objects.link(g)
    scene.render.resolution_x, scene.render.resolution_y = res
    try:
        scene.eevee.taa_render_samples = 16
        scene.eevee.use_gtao = True
    except Exception:
        pass
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        cam.clip_start = 0.02
        cam.clip_end = 2000
        co.rotation_euler = (Vector(tgt) - co.location).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[vkit] preview', scene.render.filepath)
    return objs


def finish(out, M, sizes, **kw):
    """bkit.finish, except that --quick goes to the EEVEE preview."""
    if kw.get('quick'):
        return quick_preview(M, kw.get('preview') or 'preview.png', kw.get('views', ()), ground=kw.get('ground', 0.0), bevels=kw.get('bevels'))
    return bkit.finish(out, M, sizes, **kw)
