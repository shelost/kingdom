"""
Helpers for the halls' settings (builder 6, category `halls`), on top of bkit (which stays untouched).

A hall's building in code (src/lib/stage/build/hall.ts, raiseShell) is raised round whatever floor the
current sort needs, so its width, depth and wall height change. A hall setting is therefore not one
fixed building but a KIT: one glb holding named modules (a post, a wall bay, a frieze bay, a ceiling
coffer, a floor patch...) that the page instances along the walls and over the floor.

How a kit is made:
  1. Build every module where it would stand in one assembled bay (so the baked occlusion is right
     where a wall meets a post or a floor), each inside `with module('name', anchor):`. Faces are
     gathered per MATERIAL as bkit does, and every face remembers its module.
  2. Geometry that should only shade the bake (a neighbouring post, the next wall) is built inside
     `with context():` and never exported.
  3. `finish(...)` runs bkit's bake (one picture per material, shared by every module that uses it),
     then splits each material's mesh into its modules and parents each module's meshes under an
     empty named for the module, its origin at the module's anchor. The glb is exported, and a preview
     of a whole hall assembled from the kit is rendered.

Blender is Z-up, the room's front (the doors) toward -Y; glTF turns that into Y-up, doors toward +Z.
"""
import bpy
import bmesh
import math
import os
import json
import numpy as np
from contextlib import contextmanager
from mathutils import Vector, Matrix

import bkit

MODULES = []          # [{name, anchor}]
CTX = []              # occluder objects, baked against but never exported
_LAYER = 'module'


# ------------------------------------------------------------------ bkit fix (Blender 5.3), as relic_kit does


def _pack_before_colorspace():
    """bkit.finish sets 'Non-Color' on its freshly baked roughness and normal pictures; in Blender 5.3 that
    throws away a generated picture's pixels. Packing first keeps them (the same in-memory fix as relic_kit)."""
    import inspect
    import textwrap
    src = textwrap.dedent(inspect.getsource(bkit.finish))
    if '.pack()' in src:
        return
    fixed = src
    for v in ('ot', 'nt_'):
        fixed = fixed.replace(f"{v}.image.colorspace_settings.name = 'Non-Color'",
                              f"{v}.image.pack()\n            {v}.image.colorspace_settings.name = 'Non-Color'")
    if fixed != src:
        exec(compile(fixed, bkit.__file__, 'exec'), vars(bkit))


_pack_before_colorspace()


def reset():
    bkit.reset()
    MODULES.clear()
    CTX.clear()


# ------------------------------------------------------------------ modules


def _layer(bm):
    return bm.faces.layers.int.get(_LAYER) or bm.faces.layers.int.new(_LAYER)


@contextmanager
def module(name, anchor=(0, 0, 0)):
    """Everything built inside belongs to module `name`, whose origin is `anchor` (Blender coords)."""
    idx = len(MODULES) + 1
    MODULES.append({'name': name, 'anchor': tuple(anchor)})
    before = {}
    for k, p in bkit.PARTS.items():
        p.bm.faces.ensure_lookup_table()
        before[k] = len(p.bm.faces)
    yield
    for k, p in bkit.PARTS.items():
        lay = _layer(p.bm)
        p.bm.faces.ensure_lookup_table()
        for f in list(p.bm.faces)[before.get(k, 0):]:
            if f[lay] == 0:
                f[lay] = idx


@contextmanager
def context():
    """Geometry built inside only shades the bake (a neighbour's post, the next bay's wall)."""
    saved = dict(bkit.PARTS)
    bkit.PARTS.clear()
    yield
    built = dict(bkit.PARTS)
    bkit.PARTS.clear()
    bkit.PARTS.update(saved)
    m = bpy.data.materials.get('ctx') or bpy.data.materials.new('ctx')
    for name, p in built.items():
        me = bpy.data.meshes.new('ctx_' + name)
        p.bm.to_mesh(me)
        p.bm.free()
        ob = bpy.data.objects.new('ctx_' + name, me)
        bpy.context.scene.collection.objects.link(ob)
        me.materials.append(m)
        CTX.append(ob)


# ------------------------------------------------------------------ geometry with UVs we choose


def quad(name, pts, uvs, smooth=False):
    p = bkit.part(name)
    vs = [p.bm.verts.new(Vector(q)) for q in pts]
    f = p.bm.faces.new(vs)
    f.smooth = smooth
    for l, uv in zip(f.loops, uvs):
        l[p.uv].uv = uv
    return f


def _metres(key, co):
    if key in ('+z', '-z'):
        return (co.x, co.y)
    if key in ('+y', '-y'):
        return (co.x, co.z)
    return (co.y, co.z)


def boxuv(name, x0, x1, y0, y1, z0, z1, uv=None, skip=()):
    """An axis-aligned box. `uv(key, co)` gives each corner's UV per face ('+x', '-x', '+y', '-y', '+z', '-z');
    by default metres projected along the face's axis. Faces named in `skip` are left out."""
    uv = uv or _metres
    p = bkit.part(name)
    bm = p.bm
    c = {}
    for i, x in enumerate((x0, x1)):
        for j, y in enumerate((y0, y1)):
            for k, z in enumerate((z0, z1)):
                c[i, j, k] = bm.verts.new((x, y, z))
    F = {
        '+z': [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
        '-z': [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)],
        '+y': [(1, 1, 0), (0, 1, 0), (0, 1, 1), (1, 1, 1)],
        '-y': [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)],
        '+x': [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)],
        '-x': [(0, 1, 0), (0, 0, 0), (0, 0, 1), (0, 1, 1)],
    }
    out = []
    for key, idx in F.items():
        if key in skip:
            continue
        f = bm.faces.new([c[q] for q in idx])
        for l in f.loops:
            l[p.uv].uv = uv(key, l.vert.co)
        out.append(f)
    return out


def prism(name, outline, z0, z1, uv=None, caps=True, smooth=False):
    """A vertical prism over a closed outline [(x, y)] counter-clockwise from above."""
    p = bkit.part(name)
    bm = p.bm
    lo = [bm.verts.new((x, y, z0)) for x, y in outline]
    hi = [bm.verts.new((x, y, z1)) for x, y in outline]
    n = len(outline)
    acc = 0.0
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        f.smooth = smooth
        seg = (Vector(outline[j]) - Vector(outline[i])).length
        for l in f.loops:
            co = l.vert.co
            along = acc + (0 if l.vert in (lo[i], hi[i]) else seg)
            l[p.uv].uv = uv('side', co, along) if uv else (along, co.z)
        acc += seg
    if caps:
        for ring, up in ((hi, True), (lo, False)):
            f = bm.faces.new(ring if up else list(reversed(ring)))
            for l in f.loops:
                l[p.uv].uv = uv('top' if up else 'bottom', l.vert.co, 0) if uv else (l.vert.co.x, l.vert.co.y)


def lathe(name, profile, x, y, z, seg=24, a0=0.0, cap=True, uvscale=None):
    """bkit.lathe with UVs in metres (around, up), so procedural or tiled textures keep their size."""
    p = bkit.part(name)
    bm = p.bm
    rings = []
    for (r, h) in profile:
        rings.append([bm.verts.new((x + r * math.cos(a0 + 2 * math.pi * i / seg), y + r * math.sin(a0 + 2 * math.pi * i / seg), z + h)) for i in range(seg)])
    hs = [0.0]
    for j in range(1, len(profile)):
        hs.append(hs[-1] + math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]))
    for j in range(len(rings) - 1):
        rr = max(profile[j][0], profile[j + 1][0], 0.01)
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            for k, l in enumerate(f.loops):
                ii = i + (1 if k in (1, 2) else 0)
                jj = j + (1 if k >= 2 else 0)
                l[p.uv].uv = (2 * math.pi * rr * ii / seg, hs[jj])
    if cap and profile[-1][0] > 0.001:
        top = bm.faces.new(rings[-1])
        if top.normal.z < 0:
            top.normal_flip()
        for l in top.loops:
            l[p.uv].uv = (l.vert.co.x, l.vert.co.y)
    return rings


def tube_along(name, path, radius, seg=10, uv_v=None):
    """A round tube along a path (rope, cord, curtain edge)."""
    p = bkit.part(name)
    bm = p.bm
    rings = []
    n = len(path)
    for i, q in enumerate(path):
        q = Vector(q)
        t = (Vector(path[min(i + 1, n - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        a = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        u = t.cross(a).normalized()
        w = t.cross(u).normalized()
        r = radius(i / (n - 1)) if callable(radius) else radius
        rings.append([bm.verts.new(q + (u * math.cos(2 * math.pi * k / seg) + w * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for j in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((rings[j][k], rings[j][k2], rings[j + 1][k2], rings[j + 1][k]))
            f.smooth = True
            for m, l in enumerate(f.loops):
                l[p.uv].uv = ((k + (1 if m in (1, 2) else 0)) / seg, (j + (1 if m >= 2 else 0)) / (n - 1) if uv_v is None else uv_v)
    return rings


def sheet(name, fn, nu, nv, smooth=True, uv=None, thick=0.0):
    """A surface from fn(u, v) -> (x, y, z) over a grid of nu x nv quads; with `thick` a second face behind
    it along the normal (cloth seen from both sides keeps a back)."""
    p = bkit.part(name)
    bm = p.bm
    grid = [[Vector(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    vs = [[bm.verts.new(q) for q in row] for row in grid]
    faces = []
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            f.smooth = smooth
            for m, l in enumerate(f.loops):
                ii = i + (1 if m in (1, 2) else 0)
                jj = j + (1 if m >= 2 else 0)
                l[p.uv].uv = uv(ii / nu, jj / nv) if uv else (ii / nu, jj / nv)
            faces.append(f)
    if thick:
        bm.normal_update()
        back = [[None] * (nu + 1) for _ in range(nv + 1)]
        for j in range(nv + 1):
            for i in range(nu + 1):
                nrm = vs[j][i].normal
                back[j][i] = bm.verts.new(vs[j][i].co - nrm * thick)
        for j in range(nv):
            for i in range(nu):
                f = bm.faces.new((back[j][i], back[j + 1][i], back[j + 1][i + 1], back[j][i + 1]))
                f.smooth = smooth
                for m, l in enumerate(f.loops):
                    ii = i + (1 if m in (2, 3) else 0)
                    jj = j + (1 if m in (1, 2) else 0)
                    l[p.uv].uv = uv(ii / nu, jj / nv) if uv else (ii / nu, jj / nv)
    return faces


# ------------------------------------------------------------------ painted pictures (numpy) for image-mapped materials


class Canvas:
    """An RGB float picture painted with numpy; (u, v) in 0..1 with v up, as Blender's UVs are."""

    def __init__(self, w, h, ground=(0.5, 0.5, 0.5)):
        self.w, self.h = w, h
        self.px = np.zeros((h, w, 3), dtype=np.float32)
        self.px[:] = ground
        yy, xx = np.mgrid[0:h, 0:w]
        self.u = (xx + 0.5) / w
        self.v = (yy + 0.5) / h

    def put(self, mask, colour, alpha=1.0):
        a = np.clip(mask.astype(np.float32) * alpha, 0, 1)[..., None]
        self.px = self.px * (1 - a) + np.array(colour, dtype=np.float32)[None, None, :] * a

    def rect(self, u0, u1, v0, v1, colour, alpha=1.0):
        self.put((self.u >= u0) & (self.u < u1) & (self.v >= v0) & (self.v < v1), colour, alpha)

    def image(self, name, colourspace='sRGB'):
        img = bpy.data.images.new(name, self.w, self.h, alpha=False)
        rgba = np.concatenate([np.clip(self.px, 0, 1), np.ones((self.h, self.w, 1), np.float32)], axis=2)
        img.pixels.foreach_set(rgba.ravel())
        img.pack()
        if colourspace != 'sRGB':
            img.colorspace_settings.name = colourspace
        return img


def soft(d, w):
    """1 inside (d < 0) falling to 0 over w: an anti-aliased fill from a signed distance."""
    return np.clip(0.5 - d / max(w, 1e-6), 0, 1)


def image_mat(M, name, img, rough=0.6, metal=0.0, extension='REPEAT', relief=None, relief_strength=0.3, grime=None):
    """A material whose colour is a painted picture read through 'UVMap' (kept explicit so the bake,
    which makes its own 'bake' UVs active, still reads the painting where we laid it)."""
    nt, b = bkit.make(M, name, rough, metal)
    uvn = nt.nodes.new('ShaderNodeUVMap')
    uvn.uv_map = 'UVMap'
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = img
    t.extension = extension
    t.interpolation = 'Cubic'
    bkit.link(nt, uvn.outputs['UV'], t.inputs['Vector'])
    col = t.outputs['Color']
    c = bkit.coord(nt)
    # pigment is never flat: a little mottling, and the paint thin on the high edges
    col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', bkit.noise(nt, 6, 6, c), 0.18), col, (0.5, 0.45, 0.38))
    if grime:
        col = bkit.multiply_rgb(nt, col, bkit.ramp(nt, bkit.noise(nt, grime, 5, c), [(0.3, (0.82, 0.8, 0.77)), (0.7, (1, 1, 1))]))
    bkit.link(nt, col, b.inputs['Base Color'])
    bkit.rough_map(nt, b, bkit.noise(nt, 14, 5, c), rough - 0.08, rough + 0.1)
    bkit.bump(nt, b, bkit.noise(nt, 30, 6, c, 0.65), relief_strength, 0.004)
    return nt, b


# ------------------------------------------------------------------ finish: bake, split into modules, export, preview


def _split():
    """Cut each baked material object into one object per module, parented to the module's empty."""
    empties = {}
    for k, mdef in enumerate(MODULES, start=1):
        e = bpy.data.objects.new(mdef['name'], None)
        e.empty_display_size = 0.3
        e.location = mdef['anchor']
        bpy.context.scene.collection.objects.link(e)
        empties[k] = e
    made = []
    for ob in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name in bkit.PARTS_NAMES]:
        me = ob.data
        attr = me.attributes.get(_LAYER)
        if attr is None:
            raise RuntimeError(f'part {ob.name} has no module tags')
        tags = np.empty(len(me.polygons), dtype=np.int64)
        attr.data.foreach_get('value', tags)
        if (tags == 0).any():
            raise RuntimeError(f'part {ob.name}: {(tags == 0).sum()} faces outside any module')
        for k in sorted(set(tags.tolist())):
            bm = bmesh.new()
            bm.from_mesh(me)
            lay = bm.faces.layers.int.get(_LAYER)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[lay] != k], context='FACES')
            ax, ay, az = MODULES[k - 1]['anchor']
            bmesh.ops.translate(bm, verts=bm.verts, vec=(-ax, -ay, -az))
            nm = bpy.data.meshes.new(f"{MODULES[k - 1]['name']}.{ob.name}")
            bm.to_mesh(nm)
            bm.free()
            if nm.attributes.get(_LAYER):
                nm.attributes.remove(nm.attributes[_LAYER])
            for mat in me.materials:
                nm.materials.append(mat)
            no = bpy.data.objects.new(nm.name, nm)
            bpy.context.scene.collection.objects.link(no)
            no.parent = empties[k]
            made.append(no)
        bpy.data.objects.remove(ob)
    return empties, made


def stats(empties):
    out = {}
    for e in empties.values():
        tri = 0
        for ch in e.children:
            ch.data.calc_loop_triangles()
            tri += len(ch.data.loop_triangles)
        out[e.name] = tri
    return out


def export(out):
    bpy.ops.object.select_all(action='DESELECT')
    for e in [o for o in bpy.context.scene.objects if o.type == 'EMPTY' and o.get('kit')]:
        e.select_set(True)
        for ch in e.children:
            ch.select_set(True)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=80, export_texcoords=True,
                              export_normals=True, export_materials='EXPORT', export_extras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)
    kb = os.path.getsize(os.path.abspath(out)) // 1024
    print('[hallkit] wrote', out, kb, 'KB')
    return kb


def place(empties, name, loc, rz=0.0, scale=(1, 1, 1)):
    """A linked copy of a module for the preview hall (never exported)."""
    src = next(e for e in empties.values() if e.name == name)
    e = bpy.data.objects.new(name + '_copy', None)
    e.location = loc
    e.rotation_euler = (0, 0, rz)
    e.scale = scale
    bpy.context.scene.collection.objects.link(e)
    for ch in src.children:
        c = bpy.data.objects.new(ch.name + '_copy', ch.data)
        bpy.context.scene.collection.objects.link(c)
        c.parent = e
    return e


def preview(path, views, lights=(), sun=None, world=0.5, res=(1600, 900), samples=64):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.view_settings.view_transform = 'AgX'
    w = scene.world or bpy.data.worlds.new('w')
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.82, 0.92, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = world
    if sun:
        sl = bpy.data.lights.new('psun', 'SUN')
        sl.energy = sun[0]
        sl.angle = math.radians(3)
        so = bpy.data.objects.new('psun', sl)
        so.rotation_euler = sun[1]
        scene.collection.objects.link(so)
    for (kind, loc, energy, size, rot) in lights:
        l = bpy.data.lights.new('pl', kind)
        l.energy = energy
        if kind == 'AREA':
            l.size = size
        else:
            l.shadow_soft_size = size
        lo = bpy.data.objects.new('pl', l)
        lo.location = loc
        lo.rotation_euler = rot
        scene.collection.objects.link(lo)
    cam = bpy.data.cameras.new('pcam')
    co = bpy.data.objects.new('pcam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    root, ext = os.path.splitext(os.path.abspath(path))
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        cam.clip_start = 0.05
        co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[hallkit] preview', scene.render.filepath)


def finish(out, M, sizes, quick=False, tex=2048, assemble=None, views=(), lights=(), sun=None, world=0.5,
           pbr=False, pbr_scale=0.5, bevels=None, preview_path=None, ao_distance=0.8, stats_path=None, res=(1600, 900)):
    """Bake with bkit (not in quick mode), split into modules, export the kit, then preview a hall
    assembled from it by `assemble(place)`."""
    bkit.PARTS_NAMES = set(bkit.PARTS.keys())
    tmp = os.path.join('/tmp/halls', 'tmp-' + os.path.basename(out))
    if quick:
        objs = bkit.objects(M)
        for name, w in (bevels or {}).items():
            bkit.bevel(objs, [name], w)
    else:
        bkit.finish(tmp, M, sizes, tex=tex, quick=False, views=(), preview=None, ao_distance=ao_distance,
                    pbr=pbr, pbr_scale=pbr_scale, bevels=bevels)
        # bkit's own export of the unsplit parts is only a by-product
        if os.path.exists(tmp):
            os.remove(tmp)
    for o in list(bpy.context.scene.objects):
        if o.type in ('LIGHT', 'CAMERA') or o.name == 'ground':
            bpy.data.objects.remove(o)
    empties, made = _split()
    for e in empties.values():
        e['kit'] = True
    st = stats(empties)
    total = sum(st.values())
    print('[hallkit] triangles per module:', json.dumps(st, indent=1), 'total', total)
    kb = None
    if not quick:
        kb = export(out)
    if stats_path:
        with open(stats_path, 'w') as f:
            json.dump({'modules': st, 'triangles': total, 'kb': kb}, f, indent=1)
    for e in empties.values():
        e.hide_render = True
        for ch in e.children:
            ch.hide_render = True
    for o in CTX:
        o.hide_render = True
    if assemble and preview_path:
        assemble(lambda name, loc, rz=0.0, scale=(1, 1, 1): place(empties, name, loc, rz, scale))
        preview(preview_path, views, lights=lights, sun=sun, world=world, res=res, samples=24 if quick else 64)
    return empties, st, kb
