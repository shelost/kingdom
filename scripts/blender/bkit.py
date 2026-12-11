"""
Shared helpers for the Blender models the web renders (see docs/brain/art/blender-pipeline.md):
geometry gathered per material in bmeshes, procedural materials, then a bake of each material's
colour times ambient occlusion into one picture, and a Draco-compressed glTF.

A model script does:  import bkit; bkit.reset(); ...build with bkit.box/cyl/sweep...;
then bkit.finish(out, mats, sizes=..., bevel=..., preview=..., views=...).
"""
import bpy
import bmesh
import math
import os
import sys
import numpy as np
from mathutils import Vector, Matrix

scene = None


def reset():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    PARTS.clear()


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = argv[0] if argv else 'model.glb'
    opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
    return out, opt('--preview'), '--quick' in argv, int(opt('--size', 2048))


class Part:
    """One material's geometry, gathered in a bmesh."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def smooth_last(self, faces):
        for f in faces:
            f.smooth = True


PARTS = {}


def part(name):
    if name not in PARTS:
        PARTS[name] = Part(name)
    return PARTS[name]


def mat4(loc=(0, 0, 0), rz=0.0, scale=(1, 1, 1), rx=0.0, ry=0.0):
    m = Matrix.Translation(Vector(loc))
    m = m @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    s = Matrix.Diagonal((scale[0], scale[1], scale[2], 1))
    return m @ s


def box(name, cx, cy, cz, sx, sy, sz, rz=0.0, ry=0.0, rx=0.0):
    p = part(name)
    r = bmesh.ops.create_cube(p.bm, size=1.0, matrix=mat4((cx, cy, cz), rz, (sx, sy, sz), rx, ry), calc_uvs=True)
    return r['verts']


def cyl(name, x, y, z0, z1, r0, r1, seg=12, smooth=True, caps=True):
    p = part(name)
    h = z1 - z0
    r = bmesh.ops.create_cone(p.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r0, radius2=r1, depth=h,
                              matrix=mat4((x, y, z0 + h / 2)), calc_uvs=True)
    if smooth:
        fs = {f for v in r['verts'] for f in v.link_faces}
        for f in fs:
            # the caps stay flat
            if abs(f.normal.z) < 0.9:
                f.smooth = True
    return r['verts']


def beam_between(name, a, b, r0, r1=None, seg=8):
    """A round beam from point a to point b."""
    p = part(name)
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation((a + b) / 2) @ rot
    r = bmesh.ops.create_cone(p.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r0,
                              radius2=r1 if r1 is not None else r0, depth=L, matrix=m, calc_uvs=True)
    fs = {f for v in r['verts'] for f in v.link_faces}
    axis = d.normalized()
    for f in fs:
        if abs(f.normal.dot(axis)) < 0.9:
            f.smooth = True
    return r['verts']


def square_between(name, a, b, w, h, up=(0, 0, 1)):
    """A squared timber from a to b, w wide and h deep (h along `up`)."""
    p = part(name)
    a, b = Vector(a), Vector(b)
    d = (b - a)
    L = d.length
    x = d.normalized()
    z = Vector(up)
    y = z.cross(x).normalized()
    z = x.cross(y).normalized()
    m = Matrix((
        (x.x * L, y.x * w, z.x * h, (a.x + b.x) / 2),
        (x.y * L, y.y * w, z.y * h, (a.y + b.y) / 2),
        (x.z * L, y.z * w, z.z * h, (a.z + b.z) / 2),
        (0, 0, 0, 1)))
    bmesh.ops.create_cube(p.bm, size=1.0, matrix=m, calc_uvs=True)


def lathe(name, profile, x, y, z, seg=16, a0=0.0):
    """Revolve [(radius, height)] about a vertical axis at (x, y, z)."""
    p = part(name)
    bm = p.bm
    rings = []
    for (r, h) in profile:
        ring = []
        for i in range(seg):
            a = a0 + 2 * math.pi * i / seg
            ring.append(bm.verts.new((x + r * math.cos(a), y + r * math.sin(a), z + h)))
        rings.append(ring)
    uv = p.uv
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            for k, l in enumerate(f.loops):
                l[uv].uv = ((i + (1 if k in (1, 2) else 0)) / seg, (j + (1 if k >= 2 else 0)) / len(rings))
    top = bm.faces.new(rings[-1])
    if top.normal.z < 0:
        top.normal_flip()


def extrude_profile(name, pts, thick, origin, rz=0.0):
    """A flat shape [(u, v)] in a vertical plane, given thickness across it, placed at origin and turned rz.
    u runs along local x, v up; thickness along local y, centred."""
    p = part(name)
    bm = p.bm
    m = mat4(origin, rz)
    front = [bm.verts.new(m @ Vector((u, -thick / 2, v))) for (u, v) in pts]
    back = [bm.verts.new(m @ Vector((u, thick / 2, v))) for (u, v) in pts]
    n = len(pts)
    f1 = bm.faces.new(front)
    f2 = bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=list({f for v in front + back for f in v.link_faces}))


def sweep(name, path, lateral, profile, smooth=True, caps=False):
    """Sweep a 2D profile [(across, up)] along a 3D path. `lateral` is the across axis (a vector, or
    a function of the point index). The up axis is perpendicular to the path and the lateral."""
    p = part(name)
    bm = p.bm
    uv = p.uv
    rings = []
    n = len(path)
    for i, pt in enumerate(path):
        pt = Vector(pt)
        t = (Vector(path[min(i + 1, n - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        l = Vector(lateral(i) if callable(lateral) else lateral)
        l = (l - t * l.dot(t)).normalized()
        u = t.cross(l).normalized()
        if u.z < 0:
            u = -u
        rings.append([bm.verts.new(pt + l * a + u * b) for (a, b) in profile])
    m = len(profile)
    faces = []
    closed = profile[0] == profile[-1]
    for j in range(n - 1):
        for k in range(m - 1):
            f = bm.faces.new((rings[j][k], rings[j][k + 1], rings[j + 1][k + 1], rings[j + 1][k]))
            f.smooth = smooth
            for q, l in enumerate(f.loops):
                l[uv].uv = ((k + (1 if q in (1, 2) else 0)) / (m - 1), (j + (1 if q >= 2 else 0)) * 0.25)
            faces.append(f)
    if caps:
        for ring in (rings[0], rings[-1]):
            try:
                bm.faces.new(ring)
            except ValueError:
                pass
    return faces


def grid_surface(name, rows, smooth=True, uv_scale=1.0):
    """Quads between rows of points (each row the same length)."""
    p = part(name)
    bm = p.bm
    uv = p.uv
    vs = [[bm.verts.new(Vector(q)) for q in row] for row in rows]
    for j in range(len(vs) - 1):
        for i in range(len(vs[j]) - 1):
            quad = (vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i])
            try:
                f = bm.faces.new(quad)
            except ValueError:
                continue
            f.smooth = smooth
            for l in f.loops:
                c = l.vert.co
                l[uv].uv = (c.x * uv_scale, (c.y + c.z) * uv_scale)
    return vs




# ------------------------------------------------------------------ materials


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    return m, nt, bsdf


def link(nt, a, b):
    nt.links.new(a, b)


def mix_rgb(nt, fac, a, b):
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    ins = [s for s in mx.inputs if s.type == 'RGBA']
    outs = [s for s in mx.outputs if s.type == 'RGBA']
    if isinstance(fac, float):
        mx.inputs['Factor'].default_value = fac
    else:
        link(nt, fac, mx.inputs['Factor'])
    for sock, val in ((ins[0], a), (ins[1], b)):
        if isinstance(val, tuple):
            sock.default_value = (*val, 1.0) if len(val) == 3 else val
        else:
            link(nt, val, sock)
    return outs[0]


def noise(nt, scale, detail=6.0, coord=None, rough=0.6):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if coord is not None:
        link(nt, coord, n.inputs['Vector'])
    return n.outputs['Fac']


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    link(nt, fac, r.inputs['Fac'])
    els = r.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (*stops[0][1], 1)
    els[1].position, els[1].color = stops[-1][0], (*stops[-1][1], 1)
    for (p, c) in stops[1:-1]:
        e = els.new(p)
        e.color = (*c, 1)
    return r.outputs['Color']


def edge_mask(nt, dist=0.04):
    """1 on worn convex edges, 0 on flat faces (Cycles only)."""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.inside = True
    ao.only_local = True
    ao.samples = 8
    ao.inputs['Distance'].default_value = dist
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1.0
    link(nt, ao.outputs['AO'], inv.inputs[1])
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'MULTIPLY'
    pw.inputs[1].default_value = 2.2
    link(nt, inv.outputs[0], pw.inputs[0])
    cl = nt.nodes.new('ShaderNodeClamp')
    link(nt, pw.outputs[0], cl.inputs['Value'])
    return cl.outputs['Result']


def coord(nt):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    return tc.outputs['Object']


def height_grime(nt, z0, z1):
    """0 at z0, 1 at z1, from the object's height: for splash and grime near the ground."""
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    link(nt, coord(nt), sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = z0
    mr.inputs['From Max'].default_value = z1
    link(nt, sep.outputs['Z'], mr.inputs['Value'])
    return mr.outputs['Result']




ROUGH = {}
METAL = {}


def make(M, name, rough, metal=0.0):
    """A new material registered for baking: returns (node tree, principled node)."""
    m, nt, bsdf = new_mat(name)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    ROUGH[name] = rough
    METAL[name] = metal
    M[name] = (m, nt, bsdf)
    return nt, bsdf


def objects(M):
    objs = []
    for name, p in PARTS.items():
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(p.bm, verts=p.bm.verts, dist=0.00005)
        p.bm.to_mesh(me)
        p.bm.free()
        ob = bpy.data.objects.new(name, me)
        scene.collection.objects.link(ob)
        me.materials.append(M[name][0])
        objs.append(ob)
    return objs


def bevel(objs, names, width, angle=50):
    for ob in objs:
        if ob.name not in names:
            continue
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = width
        bv.segments = 2
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(angle)
        bv.harden_normals = True
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier='bevel')
        ob.select_set(False)


def cycles(samples=64):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for dvc in prefs.devices:
            dvc.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('[bkit] GPU unavailable:', e)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
    scene.world = world


def render_preview(path, views, ground=0.0, size=120, sun_energy=4.0, res=(1600, 900)):
    world = scene.world
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = sun_energy
    sun.angle = math.radians(2)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    scene.collection.objects.link(so)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    cam = bpy.data.cameras.new('cam')
    co = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    if ground is not None:
        gp = bpy.data.meshes.new('ground')
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size, matrix=Matrix.Translation((0, 0, ground)))
        bm.to_mesh(gp)
        g = bpy.data.objects.new('ground', gp)
        gm = bpy.data.materials.new('groundm')
        gm.use_nodes = True
        gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.3, 0.24, 1)
        gp.materials.append(gm)
        scene.collection.objects.link(g)
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.cycles.samples = 48
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        cam.clip_start = 0.01
        co.rotation_euler = (Vector(tgt) - co.location).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[bkit] preview', scene.render.filepath)


def finish(out, M, sizes, tex=2048, preview=None, quick=False, views=(), ao_distance=1.0, ground=0.0, sun_energy=4.0, keep_uv=(), bevels=None):
    """Bake every part (colour x occlusion), swap in plain baked materials, export a Draco glTF.
    `sizes` maps part name to a fraction of `tex` (1, 0.5, 0.25...). Parts in keep_uv bake from their
    own 'UVMap' too (image-mapped materials)."""
    objs = objects(M)
    for name, w in (bevels or {}).items():
        bevel(objs, [name], w)
    print(f'[bkit] {len(objs)} parts, {sum(len(o.data.polygons) for o in objs)} faces')
    cycles()
    scene.world.light_settings.distance = ao_distance
    if quick:
        render_preview(preview or 'preview.png', views, ground=ground, sun_energy=sun_energy)
        return objs
    scene.render.bake.margin = 6
    for ob in objs:
        me = ob.data
        me.uv_layers.new(name='bake')
        me.uv_layers.active = me.uv_layers['bake']
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(margin=0.004)
        bpy.ops.object.mode_set(mode='OBJECT')
    baked = {}
    for ob in objs:
        size = max(64, int(tex * sizes.get(ob.name, 0.5)))
        m, nt, bsdf = M[ob.name]
        alb = bpy.data.images.new(ob.name + '_albedo', size, size, alpha=False)
        occ = bpy.data.images.new(ob.name + '_ao', size, size, alpha=False)
        node = nt.nodes.new('ShaderNodeTexImage')
        uvn = nt.nodes.new('ShaderNodeUVMap')
        uvn.uv_map = 'bake'
        nt.links.new(uvn.outputs['UV'], node.inputs['Vector'])
        nt.nodes.active = node
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        # metal shows no diffuse colour: bake its base colour through emission instead
        metal = METAL.get(ob.name, 0) > 0.5
        node.image = alb
        if metal:
            src = bsdf.inputs['Base Color'].links[0].from_socket if bsdf.inputs['Base Color'].is_linked else None
            em = nt.nodes.new('ShaderNodeEmission')
            if src is not None:
                nt.links.new(src, em.inputs['Color'])
            else:
                em.inputs['Color'].default_value = bsdf.inputs['Base Color'].default_value
            outn = nt.nodes['Material Output']
            old = outn.inputs['Surface'].links[0].from_socket
            nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
            bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
            nt.links.new(old, outn.inputs['Surface'])
        else:
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=6, use_clear=True)
        node.image = occ
        scene.cycles.samples = 96
        bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
        scene.cycles.samples = 64
        a = np.empty(size * size * 4, dtype=np.float32)
        o = np.empty(size * size * 4, dtype=np.float32)
        alb.pixels.foreach_get(a)
        occ.pixels.foreach_get(o)
        a = a.reshape(-1, 4)
        o = o.reshape(-1, 4)
        ao = np.clip(o[:, :1], 0, 1) ** 1.1 * 0.85 + 0.15
        a[:, :3] = a[:, :3] * ao
        a[:, 3] = 1
        img = bpy.data.images.new(ob.name, size, size, alpha=False)
        img.pixels.foreach_set(a.ravel())
        baked[ob.name] = img
        print(f'[bkit] baked {ob.name} at {size}')
    for ob in objs:
        me = ob.data
        m = bpy.data.materials.new(ob.name + '_baked')
        m.use_nodes = True
        nt = m.node_tree
        bsdf = nt.nodes['Principled BSDF']
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = baked[ob.name]
        nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = ROUGH.get(ob.name, 0.8)
        bsdf.inputs['Metallic'].default_value = METAL.get(ob.name, 0.0)
        me.materials.clear()
        me.materials.append(m)
        for uvl in list(me.uv_layers):
            if uvl.name != 'bake':
                me.uv_layers.remove(uvl)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=82, export_texcoords=True,
                              export_normals=True, export_materials='EXPORT',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=16, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)
    print('[bkit] wrote', out, os.path.getsize(os.path.abspath(out)) // 1024, 'KB')
    if preview:
        render_preview(preview, views, ground=ground, sun_energy=sun_energy)
    return objs
