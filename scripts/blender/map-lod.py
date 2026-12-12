"""
A light copy of a baked model, for the map: the same shape with far fewer triangles and ONE picture.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/map-lod.py -- \
        --in <model.glb> --out <light.glb> [--tris 9000] [--tex 1024] [--tint <regex>] [--preview <png>]
        [--surfaces static/models/tombs/tex --clip <metres>]
    or  --jobs <jobs.json>   (a list of the same options as objects: {"in", "out", "tris", "tex", "tint", "clip", ...})

The full models are made to be looked at alone in a hall (40-180k triangles, a picture per material). The map
shows dozens at once, each a few hundred pixels at most, so it wants one draw call and a few thousand
triangles apiece. This takes any glb the other scripts wrote and:

  1. joins its meshes (two groups when --tint names some: e.g. a ship's sails, kept apart and baked to grey
     so the map can give each ship its sender's colour; they come out as the mesh `tint`, the rest as `body`);
  2. thins the copy (Decimate, collapse) to about --tris triangles;
  3. unwraps the thin copy and bakes the full model's colour onto it (Cycles, selected to active), so every
     joint, stain and shadow the full bake held is still there as paint;
  4. writes a Draco glb with the one WebP picture.

--surfaces is for the tomb sites, whose glbs hold geometry only and are painted in the browser from shared
tiles (src/lib/stage/build/tombSites.ts): the same tiles are put on here before the bake (UVs are already in
metres over the tile size; the vertex colour carries the baked occlusion). --clip then cuts the site that many
metres from its middle; a job's `keep` discs and `fade` margins (scripts/map-lod-jobs.mjs) keep the ground only
round the mounds, laid again as an even grid, and let it fade out beyond them (the alpha of the vertex colour
'fade', which the map's material reads), since on the map the land between is the map's own.

Nothing here is modelled: record, reading and invention are the source model's.
"""
import json
import math
import os
import re
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d


FLAT = {'gold': '#e0a820', 'iron': '#3a3a3e', 'bronze': '#8c5320'}
GROUND = ('grass', 'soil', 'water')


def lin(hexc):
    out = []
    for i in (1, 3, 5):
        c = int(hexc[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def key_of(name):
    return re.sub(r'[._]\d+$', '', name)


def surface_material(key, tex_dir, colour_layer):
    m = bpy.data.materials.new('src_' + key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = 0.0
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.blend_type = 'MULTIPLY'
    mx.inputs['Factor'].default_value = 1.0
    ins = [s for s in mx.inputs if s.type == 'RGBA']
    path = os.path.join(tex_dir, key + '.webp')
    if key in FLAT or not os.path.exists(path):
        ins[0].default_value = lin(FLAT.get(key, '#8a8478'))
    else:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.abspath(path), check_existing=True)
        t.extension = 'REPEAT'
        nt.links.new(t.outputs['Color'], ins[0])
    if colour_layer:
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = colour_layer
        nt.links.new(vc.outputs['Color'], ins[1])
    else:
        ins[1].default_value = (1, 1, 1, 1)
    nt.links.new([s for s in mx.outputs if s.type == 'RGBA'][0], b.inputs['Base Color'])
    return m


def islands(bm):
    """The mesh's connected pieces, each a list of faces."""
    seen = set()
    for f0 in bm.faces:
        if f0 in seen:
            continue
        stack, isle = [f0], []
        seen.add(f0)
        while stack:
            f = stack.pop()
            isle.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen:
                        seen.add(g)
                        stack.append(g)
        yield isle


def middle(isle):
    c = sum((f.calc_center_median() for f in isle), Vector()) / len(isle)
    return c.x, c.y


def fade_at(x, y, job):
    """1 on the ground the tomb stands on, falling to 0 beyond it: by the job's `keep` discs and `fade`
    margins where it has them, else by the one disc of its `clip` radius."""
    if job.get('keep'):
        d = min(math.hypot(x - cx, y - cy) - r for (cx, cy, r) in job['keep'])
        m0, m1 = job['fade']
    else:
        d = math.hypot(x, y)
        m0, m1 = float(job['clip']) * 0.72, float(job['clip']) * 0.97
    t = min(1.0, max(0.0, (d - m0) / (m1 - m0)))
    return 1.0 - t * t * (3 - 2 * t)


def clip_mesh(ob, job, kind, trunks):
    """Ground: drop the faces beyond the clip radius. Anything else: drop whole pieces that stand where the
    ground has mostly faded. A tree goes or stays whole: a trunk ('bark') is judged by its own middle and
    remembered in `trunks` as (x, y, kept); a crown ('needle') follows the trunk nearest it."""
    radius = float(job['clip'])
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    kill = []
    if kind in GROUND:
        kill = [f for f in bm.faces if math.hypot(*f.calc_center_median().xy) > radius]
    else:
        for isle in islands(bm):
            x, y = middle(isle)
            keep = fade_at(x, y, job) > (0.7 if kind in ('bark', 'needle') else 0.4)
            if kind == 'bark':
                trunks.append((x, y, keep))
            elif kind == 'needle' and trunks:
                keep = min(trunks, key=lambda t: (t[0] - x) ** 2 + (t[1] - y) ** 2)[2]
            if not keep:
                kill += isle
    if kill:
        bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(ob.data)
    n = len(bm.faces)
    bm.free()
    return n


def set_fade(ob, values):
    """A vertex colour named 'fade': white, its alpha the given value per vertex (1 everywhere if None)."""
    ca = ob.data.color_attributes.new('fade', 'FLOAT_COLOR', 'POINT')
    n = len(ob.data.vertices)
    cols = np.ones((n, 4), dtype=np.float32)
    if values is not None:
        cols[:, 3] = values
    ca.data.foreach_set('color', cols.ravel())


def regrid(obs, job, n):
    """The ground of `obs` again, as an even grid over the part of it that is kept, each point dropped onto
    it. Every point carries how much of it shows (fade_at) as the alpha of the vertex colour 'fade'."""
    from mathutils.bvhtree import BVHTree
    verts, polys = [], []
    for o in obs:
        base = len(verts)
        verts += [v.co.copy() for v in o.data.vertices]
        polys += [tuple(base + i for i in p.vertices) for p in o.data.polygons]
    bvh = BVHTree.FromPolygons(verts, polys)
    top = max(v.z for v in verts) + 5.0
    radius = float(job['clip'])
    if job.get('keep'):
        m1 = job['fade'][1]
        x0 = max(-radius, min(cx - r - m1 for (cx, cy, r) in job['keep']))
        x1 = min(radius, max(cx + r + m1 for (cx, cy, r) in job['keep']))
        y0 = max(-radius, min(cy - r - m1 for (cx, cy, r) in job['keep']))
        y1 = min(radius, max(cy + r + m1 for (cx, cy, r) in job['keep']))
    else:
        x0, x1, y0, y1 = -radius, radius, -radius, radius
    cell = max(x1 - x0, y1 - y0) / n
    nx, ny = max(2, math.ceil((x1 - x0) / cell)), max(2, math.ceil((y1 - y0) / cell))
    bm = bmesh.new()
    pts, alpha = {}, {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = x0 + cell * i, y0 + cell * j
            a = fade_at(x, y, job)
            alpha[(i, j)] = a
    for j in range(ny + 1):
        for i in range(nx + 1):
            # a point is laid if it or a neighbour shows at all, so the faded rim reaches clear
            if not any(alpha.get((i + di, j + dj), 0) > 0 for di in (-1, 0, 1) for dj in (-1, 0, 1)):
                continue
            hit = bvh.ray_cast(Vector((x0 + cell * i, y0 + cell * j, top)), Vector((0, 0, -1)))[0]
            if hit is not None:
                pts[(i, j)] = bm.verts.new(hit)
    # where the site's own ground ends before the fade does (a walled precinct, a small park), the grid would
    # stop at a hard, stepped edge: fade the last few cells toward any point the ground does not reach
    reach = {k: 0 for k in alpha if k not in pts and alpha[k] > 0}
    for i in range(-1, nx + 2):
        for j in (-1, ny + 1):
            reach[(i, j)] = 0
    for j in range(-1, ny + 2):
        for i in (-1, nx + 1):
            reach[(i, j)] = 0
    front = list(reach)
    for step in range(1, 5):
        nxt = []
        for (i, j) in front:
            for k in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1), (i + 1, j + 1), (i - 1, j - 1), (i + 1, j - 1), (i - 1, j + 1)):
                if k in pts and k not in reach:
                    reach[k] = step
                    nxt.append(k)
        front = nxt
    for k in pts:
        d = reach.get(k)
        if d is not None:
            t = (d - 1) / 3.0
            alpha[k] *= t * t * (3 - 2 * t)
    order = list(pts.keys())
    for j in range(ny):
        for i in range(nx):
            q = [pts.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            if all(q):
                f = bm.faces.new(q)
                f.smooth = True
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update()
    me = bpy.data.meshes.new('ground')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('ground', me)
    bpy.context.scene.collection.objects.link(ob)
    set_fade(ob, [alpha[k] for k in order])
    return ob


def only(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def tri_count(ob):
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def run(job):
    src, out = job['in'], job['out']
    tris, tex = int(job.get('tris', 9000)), int(job.get('tex', 1024))
    tint = re.compile(job['tint']) if job.get('tint') else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
    bpy.context.view_layer.update()
    meshes = [o for o in scene.objects if o.type == 'MESH']
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.data.transform(mw)
        o.matrix_world = Matrix.Identity(4)
    for o in [o for o in scene.objects if o.type != 'MESH']:
        bpy.data.objects.remove(o)
    if job.get('surfaces'):
        for o in meshes:
            k = key_of(o.name)
            layer = o.data.color_attributes[0].name if len(o.data.color_attributes) else None
            o.data.materials.clear()
            o.data.materials.append(surface_material(k, job['surfaces'], layer))
    if job.get('clip'):
        keep = []
        trunks = []
        # trunks before crowns, so every crown finds its tree
        for o in sorted(meshes, key=lambda o: key_of(o.name) != 'bark'):
            if clip_mesh(o, job, key_of(o.name), trunks):
                keep.append(o)
            else:
                bpy.data.objects.remove(o)
        meshes = keep
    # metal shows no diffuse colour: the bake reads base colour, so every source is made a dielectric
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree.nodes.get('Principled BSDF'):
            b = m.node_tree.nodes['Principled BSDF']
            for l in list(b.inputs['Metallic'].links):
                m.node_tree.links.remove(l)
            b.inputs['Metallic'].default_value = 0.0

    groups = {'body': [o for o in meshes if not (tint and tint.search(key_of(o.name)))],
              'tint': [o for o in meshes if tint and tint.search(key_of(o.name))]}
    total = sum(tri_count(o) for o in meshes)
    scene.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('[lod] GPU unavailable:', e)
    scene.cycles.samples = 4
    lows = []
    any_fade = False
    for gname, obs in groups.items():
        if not obs:
            continue
        n_hi = sum(tri_count(o) for o in obs)
        want = max(300, int(tris * n_hi / total))
        # the thin copy: each mesh thinned on its own, then joined. Open ground gives up most of its
        # triangles (it is nearly flat), so what stands on it keeps its shape
        thin = []
        standing = obs
        faded = bool(job.get('surfaces') and job.get('clip') and any(key_of(o.name) in GROUND for o in obs))
        if job.get('surfaces') and job.get('clip'):
            # open ground is laid again as an even grid dropped onto the full ground (a collapse flattens
            # the tops of low mounds long before it runs out of flat land); what stands on it shares the rest
            land = [o for o in obs if key_of(o.name) in GROUND]
            standing = [o for o in obs if key_of(o.name) not in GROUND]
            if land:
                g = regrid(land, job, int(job.get('grid', 60)))
                thin.append(g)
                want = max(300, want - tri_count(g))
                print(f'[lod]   ground: {sum(tri_count(o) for o in land)} -> {tri_count(g)}')
        n_o = sum(tri_count(o) for o in standing)
        # the budget is shared by the 0.7th power of each mesh's size, so a small part (a stele, a shrine)
        # is thinned far less than a big one (a wood of pines), and nothing is thinned below an eighth
        weight = sum(tri_count(o) ** 0.7 for o in standing) or 1.0
        for o in standing:
            only([o])
            bpy.ops.object.duplicate()
            c = bpy.context.view_layer.objects.active
            c.data.materials.clear()
            for ca in list(c.data.color_attributes):
                c.data.color_attributes.remove(ca)
            while c.data.uv_layers:
                c.data.uv_layers.remove(c.data.uv_layers[0])
            bm = bmesh.new()
            bm.from_mesh(c.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=float(job.get('weld', 0.002)))
            bm.to_mesh(c.data)
            bm.free()
            ratio = 1.0 if n_o <= want else max(0.125, want * (tri_count(o) ** 0.7 / weight) / max(1, tri_count(o)))
            if ratio < 1:
                d = c.modifiers.new('thin', 'DECIMATE')
                d.ratio = max(ratio, 0.002)
                d.use_collapse_triangulate = True
                bpy.ops.object.modifier_apply(modifier='thin')
            print(f'[lod]   {o.name}: {tri_count(o)} -> {tri_count(c)}')
            if faded:
                set_fade(c, None)
            thin.append(c)
        only(thin)
        if len(thin) > 1:
            bpy.ops.object.join()
        low = bpy.context.view_layer.objects.active
        low.name = gname
        low.data.name = gname
        only(obs)
        if len(obs) > 1:
            bpy.ops.object.join()
        hi = bpy.context.view_layer.objects.active
        hi.name = 'hi_' + gname
        only([low])
        try:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(float(job.get('smooth', 40))))
        except Exception:
            bpy.ops.object.shade_flat()
        low.data.uv_layers.new(name='atlas')
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, area_weight=0.0)
        bpy.ops.object.mode_set(mode='OBJECT')
        size = tex if gname == 'body' else max(128, tex // 4)
        img = bpy.data.images.new(gname + '_lod', size, size, alpha=False)
        m = bpy.data.materials.new(gname + '_lod')
        m.use_nodes = True
        nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = img
        nt.nodes.active = t
        low.data.materials.append(m)
        only([hi, low])
        bpy.context.view_layer.objects.active = low
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=float(job.get('cage', 0.05)),
                            max_ray_distance=float(job.get('ray', 0.0)), margin=8, use_clear=True)
        if gname == 'tint':
            a = np.empty(size * size * 4, dtype=np.float32)
            img.pixels.foreach_get(a)
            a = a.reshape(-1, 4)
            v = a[:, :3].max(axis=1)
            top = np.percentile(v[v > 0.01], 97) if (v > 0.01).any() else 1.0
            v = np.clip(v / max(top, 1e-4), 0, 1)
            a[:, 0] = a[:, 1] = a[:, 2] = v
            a[:, 3] = 1
            img.pixels.foreach_set(a.ravel())
        img.pack()
        b = nt.nodes['Principled BSDF']
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = float(job.get('rough', 0.85))
        b.inputs['Metallic'].default_value = 0.0
        if faded:
            any_fade = True
            low.data.color_attributes.active_color = low.data.color_attributes['fade']
            low.data.color_attributes.render_color_index = list(low.data.color_attributes).index(low.data.color_attributes['fade'])
        print(f'[lod] {gname}: {n_hi} -> {tri_count(low)} triangles, picture {size}')
        lows.append(low)
        hi.hide_render = True
        hi.hide_set(True)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    only(lows)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=int(job.get('quality', 80)), export_texcoords=True,
                              export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE' if any_fade else 'NONE',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)
    print('[lod] wrote', out, os.path.getsize(os.path.abspath(out)) // 1024, 'KB')
    if job.get('preview'):
        lo = Vector((min(v[i] for o in lows for v in o.bound_box) for i in range(3)))
        hi_ = Vector((max(v[i] for o in lows for v in o.bound_box) for i in range(3)))
        mid, span = (lo + hi_) / 2, (hi_ - lo).length
        world = bpy.data.worlds.new('sky')
        world.use_nodes = True
        world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.85, 0.9, 1)
        world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7
        scene.world = world
        sun = bpy.data.lights.new('sun', 'SUN')
        sun.energy = 3.0
        so = bpy.data.objects.new('sun', sun)
        so.rotation_euler = (math.radians(50), 0, math.radians(-35))
        scene.collection.objects.link(so)
        cam = bpy.data.cameras.new('cam')
        co = bpy.data.objects.new('cam', cam)
        scene.collection.objects.link(co)
        scene.camera = co
        cam.lens = 50
        scene.render.resolution_x, scene.render.resolution_y = 1400, 800
        scene.cycles.samples = 24
        try:
            scene.view_settings.view_transform = 'Standard'
        except Exception:
            pass
        co.location = mid + Vector((0.75, -1.0, 0.6)).normalized() * span * 1.5
        co.rotation_euler = (mid - co.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.abspath(job['preview'])
        bpy.ops.render.render(write_still=True)
        print('[lod] preview', scene.render.filepath)


if opt('--jobs'):
    jobs = json.load(open(opt('--jobs')))
else:
    jobs = [{k: v for k, v in (('in', opt('--in')), ('out', opt('--out')), ('tris', opt('--tris')), ('tex', opt('--tex')), ('tint', opt('--tint')),
                              ('preview', opt('--preview')), ('surfaces', opt('--surfaces')), ('clip', opt('--clip')), ('cage', opt('--cage')),
                              ('smooth', opt('--smooth'))) if v is not None}]
for j in jobs:
    try:
        run(j)
    except Exception as e:  # one bad model must not stop the batch
        import traceback
        traceback.print_exc()
        print('[lod] FAILED', j.get('in'), e)
