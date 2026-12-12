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


def part_apart(names, d=0.003):
    """Two-sided sheets (sails, flags, pads, feathers) are built as two windings in one place; a bake's
    occlusion rays then start inside the other face and the sheet bakes black. Move every vertex a little
    along its own normal, so the windings stand apart, back to back, each looking out into the open."""
    for name in names:
        p = bkit.PARTS.get(name)
        if p is None:
            continue
        p.bm.normal_update()
        moves = [(v, v.normal.copy()) for v in p.bm.verts]
        for v, n in moves:
            v.co += n * d


def outward(names):
    """Make the faces of closed trim (bindings, rims, rods) point out, so the bake looks out of them."""
    for name in names:
        p = bkit.PARTS.get(name)
        if p is not None:
            bmesh.ops.recalc_face_normals(p.bm, faces=p.bm.faces)


def orient(names):
    """Turn every connected piece of these parts outward as a whole: a piece whose faces enclose a negative
    volume (summed over its faces, from its own centre) is inside out, so all its faces are flipped.
    recalc_face_normals cannot do this for open tubes, plates with T-junctions or flattened swept profiles;
    this can, as long as each piece's own faces agree with each other (which the sweeps guarantee)."""
    for name in names:
        p = bkit.PARTS.get(name)
        if p is None:
            continue
        bm = p.bm
        bm.faces.ensure_lookup_table()
        seen = set()
        flipped = 0
        for f0 in bm.faces:
            if f0.index in seen:
                continue
            island, stack = [], [f0]
            seen.add(f0.index)
            while stack:
                f = stack.pop()
                island.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g.index not in seen:
                            seen.add(g.index)
                            stack.append(g)
            vs = {v for f in island for v in f.verts}
            c = sum((v.co for v in vs), Vector()) / len(vs)
            vol = 0.0
            for f in island:
                q = [v.co - c for v in f.verts]
                for i in range(1, len(q) - 1):
                    vol += q[0].dot(q[i].cross(q[i + 1]))
            if vol < 0:
                for f in island:
                    f.normal_flip()
                flipped += len(island)
        bm.normal_update()
        print(f'[vkit] orient {name}: {flipped} faces turned out')


def bevel1(objs, names, width, angle=50):
    """bkit.bevel with one segment instead of two: the edge still catches the light, at half the
    triangles (a ship's timbers are thousands of small boxes)."""
    for ob in objs:
        if ob.name not in names:
            continue
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = width
        bv.segments = 1
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(angle)
        bv.harden_normals = True
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier='bevel')
        ob.select_set(False)


def finish(out, M, sizes, thin=(), solid=(), shells=(), bevel_segments=1, **kw):
    """bkit.finish, except that --quick goes to the EEVEE preview. `thin` names two-sided sheets to part
    (see part_apart), `solid` names closed trim whose normals to recalculate (see outward)."""
    outward(solid)
    orient(shells)
    part_apart(thin)
    if bevel_segments == 1:
        bkit.bevel = bevel1
    if kw.get('quick'):
        return quick_preview(M, kw.get('preview') or 'preview.png', kw.get('views', ()), ground=kw.get('ground', 0.0), bevels=kw.get('bevels'))
    real = bkit.bpy
    bkit.bpy = _PackingBpy()
    try:
        return bkit.finish(out, M, sizes, **kw)
    finally:
        bkit.bpy = real


def _pack_maps(normals=False):
    """Pack the roughness/metal and normal pictures bkit has filled. bkit keeps them only in memory and later
    sets their colour space, which throws an unsaved picture back to its generated colour (black for the
    roughness/metal, flat blue for the normals): the glTF then carries no roughness, no metal and no relief."""
    for img in bpy.data.images:
        if img.packed_file is not None:
            continue
        if (img.name.endswith('_orm') and img.is_dirty) or (normals and img.name.endswith('_normal')):
            img.pack()


class _PackingObjectOps:
    def bake(self, *a, **kw):
        _pack_maps()
        r = bpy.ops.object.bake(*a, **kw)
        _pack_maps(normals=kw.get('type') == 'NORMAL')
        return r

    def __getattr__(self, name):
        return getattr(bpy.ops.object, name)


class _PackingOps:
    object = _PackingObjectOps()

    def __getattr__(self, name):
        return getattr(bpy.ops, name)


class _PackingData:
    @property
    def materials(self):
        _pack_maps()           # bkit's baked materials are made just after the last bake
        return bpy.data.materials

    def __getattr__(self, name):
        return getattr(bpy.data, name)


class _PackingBpy:
    """bpy as bkit sees it during finish(): the maps packed as soon as they are made."""
    ops = _PackingOps()
    data = _PackingData()

    def __getattr__(self, name):
        return getattr(bpy, name)
