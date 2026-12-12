"""Shared helpers for the MakeHuman (MPFB) people scripts: clothes cut from the body, turned skirts,
lumps weighted to one bone, posing, export and preview. Used by mh-people.py and toon-hero.py."""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector


def C(h):
    """A #rrggbb colour as linear RGBA, as Blender's Base Color wants it."""
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures, bpy.data.actions):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)



def activate(o):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
    for x in bpy.context.selected_objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


def bone_weights(obj):
    """Per vertex: {bone: weight}."""
    names = {g.index: g.name for g in obj.vertex_groups}
    out = []
    for v in obj.data.vertices:
        out.append({names[g.group]: g.weight for g in v.groups if g.weight > 0.01})
    return out


def dominant(w):
    return max(w.items(), key=lambda kv: kv[1])[0] if w else ''


def new_mat(name, color, rough=0.85, sheen=0.4, double=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = sheen
    m.use_backface_culling = not double
    return m


def garment(body, name, keep, push, mats, pick=None, smooth=8):
    """A shell cut from a copy of the body: the faces whose vertices `keep(bone, w, co)` accepts, pushed out
    along the normal by `push(bone, w, co)`. `pick(face_centre, bones)` chooses a material index."""
    g = body.copy()
    g.data = body.data.copy()
    g.name = name
    if g.data.shape_keys:
        g.shape_key_clear()  # the face's shapes stay on the body; clothes need none
    for m in list(g.modifiers):
        if m.type != 'ARMATURE':
            g.modifiers.remove(m)
    body.users_collection[0].objects.link(g)
    W = bone_weights(g)
    bm = bmesh.new()
    bm.from_mesh(g.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    kept = set()
    moves = []
    for v in bm.verts:
        w = W[v.index]
        b = dominant(w)
        moves.append((v, v.normal * push(b, w, v.co)))
        if keep(b, w, v.co):
            kept.add(v.index)
    # every vertex is moved before anything is deleted: deleting renumbers them
    for v, d in moves:
        v.co += d
    drop = [f for f in bm.faces if sum(v.index in kept for v in f.verts) * 2 < len(f.verts)]
    dropped = set(drop)
    covered = {v.index for f in bm.faces if f not in dropped for v in f.verts}
    bmesh.ops.delete(bm, geom=drop, context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    smooth_edges(bm, smooth)
    g.data.materials.clear()
    for m in mats:
        g.data.materials.append(m)
    if pick:
        W2 = None
        for f in bm.faces:
            f.material_index = pick(f.calc_center_median(), f)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(g.data)
    bm.free()
    COVERED.update(covered)
    return g


COVERED = set()


def smooth_edges(bm, iterations=8):
    """Round off a cut garment's open edges: the cut follows the body's quads and comes out stair-stepped,
    so each boundary vertex is pulled toward the mean of its two boundary neighbours, a few times over."""
    if not iterations:
        return
    edge = [e for e in bm.edges if e.is_boundary]
    nb = {}
    for e in edge:
        a, b = e.verts
        nb.setdefault(a, []).append(b)
        nb.setdefault(b, []).append(a)
    for _ in range(iterations):
        new = {v: sum((n.co for n in ns), v.co * 0) / len(ns) for v, ns in nb.items() if len(ns) == 2}
        for v, c in new.items():
            v.co = v.co * 0.4 + c * 0.6


def hide_covered(body):
    """Drop the skin under the clothes, a ring of faces in from each garment's edge, so it cannot show through."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.verts.ensure_lookup_table()
    inner = {v.index for v in bm.verts if v.index in COVERED and all(n.index in COVERED for e in v.link_edges for n in e.verts)}
    inner2 = {i for i in inner if all(n.index in inner for e in bm.verts[i].link_edges for n in e.verts)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.index in inner2 for v in f.verts)], context='FACES_ONLY')
    bm.to_mesh(body.data)
    bm.free()


def set_weights(obj, rows):
    """rows: per vertex a {bone: weight}."""
    groups = {}
    for i, w in enumerate(rows):
        for b, x in w.items():
            if x <= 0:
                continue
            if b not in groups:
                groups[b] = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            groups[b].add([i], x, 'REPLACE')


def turned(name, rig, rows, mats, weights, pick=None, seg=64, pleats=0, pleat_depth=0.0):
    """A skirt or robe turned round the body: rows are (z, rx, ry, cy) from the top down; weights(t, x) gives a
    vertex's {bone: w} from its height fraction t (0 top, 1 hem) and its side x."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    grid = []
    wrows = []
    for j, (z, rx, ry, cy) in enumerate(rows):
        t = j / (len(rows) - 1)
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            k = 1 + (pleat_depth * t * math.sin(a * pleats) if pleats else 0)
            x, y = math.cos(a) * rx * k, cy + math.sin(a) * ry * k
            ring.append(bm.verts.new((x, y, z)))
            wrows.append(weights(t, x))
        grid.append(ring)
    for j in range(len(grid) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]))
            f.smooth = True
            if pick:
                f.material_index = pick(i, j, seg, len(grid))
            for q, l in enumerate(f.loops):
                l[uv].uv = ((i + (1 if q in (1, 2) else 0)) / seg, 1 - (j + (1 if q >= 2 else 0)) / (len(grid) - 1))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    rig.users_collection[0].objects.link(o)
    for m in mats:
        me.materials.append(m)
    o.parent = rig
    set_weights(o, wrows)
    mod = o.modifiers.new('rig', 'ARMATURE')
    mod.object = rig
    return o


TRUNK = {'pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'}
_W = {}


def section(body, z, band=0.02, bones=None):
    """The trunk's and legs' extent round height z, arms left out: (rx, ry, cx, cy)."""
    if body.name not in _W:
        _W[body.name] = [dominant(w) for w in bone_weights(body)]
    D = _W[body.name]
    xs, ys = [], []
    for v in body.data.vertices:
        if abs(v.co.z - z) < band and D[v.index] in TRUNK:
            xs.append(v.co.x)
            ys.append(v.co.y)
    if not xs:
        return 0.15, 0.12, 0, 0
    return (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2, (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2


def bone_head(rig, b):
    return rig.matrix_world @ rig.data.bones[b].head_local


def bone_tail(rig, b):
    return rig.matrix_world @ rig.data.bones[b].tail_local


def lump(name, rig, bone, loc, radius, scale, mat, seg=20):
    """A rounded lump weighted wholly to one bone: a topknot, a bun, a cap."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=radius,
                              matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1)), calc_uvs=True)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    rig.users_collection[0].objects.link(o)
    me.materials.append(mat)
    o.parent = rig
    g = o.vertex_groups.new(name=bone)
    g.add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    o.modifiers.new('rig', 'ARMATURE').object = rig
    return o


def aim(pb, direction):
    """Turn a posed bone about its head so it points along `direction` (armature space)."""
    bpy.context.view_layer.update()
    head = pb.head.copy()
    cur = (pb.tail - pb.head).normalized()
    q = cur.rotation_difference(Vector(direction).normalized())
    pb.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
    bpy.context.view_layer.update()


def export(rig, path, morph=False):
    activate(rig)
    for o in rig.children_recursive:
        o.select_set(True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_image_format='WEBP', export_image_quality=85, export_animations=True, export_skins=True,
                              export_morph=morph, export_morph_normal=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                              export_draco_position_quantization=14, export_yup=True)
    print('[people] wrote', path, os.path.getsize(path) // 1024, 'KB')


def preview(path, rigs):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.8, 0.86, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(55), 0, math.radians(-30))
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    n = len(rigs)
    views = [((0, -4.6 - 0.6 * n, 1.1), (0, 0, 0.95), 50), ((0.25 - (n - 1) * 0.6, -0.8, 1.55), (-(n - 1) * 0.6, 0, 1.5), 50)]
    for k, (loc, tgt, lens) in enumerate(views):
        cam.location = loc
        cam.data.lens = lens
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[people] preview', scene.render.filepath)
