"""
scenekit: helpers for whole walkable sites (builder 5, category `scenes`).

A site is too big for bkit's per-object bake (one texture per material over a kilometre would be
blurry and the bake slow), so a scene is made differently:

- **Ground**: a height grid sampled from the stage's own ground function (`dump-*.mjs`), turned into a
  mesh and thinned where it is flat. Its colour is one big picture painted with numpy from the plan
  (what the ground is made of every half metre, the stage's colour, sky occlusion worked out from the
  heights) and laid on from above (UV 0 = plan position). A small tiling normal map on UV 1 (metres)
  gives the close-up grain. So the glb carries the look; nothing has to be dressed in the browser.
- **Pieces that repeat** (gates, halls, trees) are their own glbs, placed by the manifest.
- **Textures** are made with numpy (tileable by construction): no photographs, no downloads.

Coordinates: the stage's metres are +x east, +y up, +z south. In Blender that is X = x, Y = -z, Z = y,
which the glTF exporter (+Y up) turns back into exactly the stage's frame. So a glb exported from here
drops into the stage at the origin, unrotated and unscaled.
"""
import bpy
import bmesh
import math
import os
import sys
import numpy as np
from mathutils import Vector, Matrix

scene = bpy.context.scene


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = argv[0] if argv and not argv[0].startswith('--') else None

    def opt(name, default=None):
        return argv[argv.index(name) + 1] if name in argv else default
    return out, opt, argv


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    return scene


def stage_to_blender(x, y, z):
    return (x, -z, y)


# ------------------------------------------------------------------ numpy pictures

def fnoise(n, beta, seed, lo=0.0, hi=0.5, shape=None):
    """Tileable noise with a 1/f^beta spectrum, band-limited to [lo, hi] cycles per pixel, unit variance."""
    h, w = shape or (n, n)
    rng = np.random.default_rng(seed)
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    r = np.sqrt(fx ** 2 + fy ** 2)
    r[0, 0] = 1.0
    spec = (rng.normal(size=(h, w)) + 1j * rng.normal(size=(h, w))) / r ** (beta / 2.0)
    spec[(r < lo) | (r > hi)] = 0
    spec[0, 0] = 0
    out = np.fft.ifft2(spec).real
    return ((out - out.mean()) / (out.std() + 1e-9)).astype(np.float32)


def smooth(t, a, b):
    x = np.clip((t - a) / (b - a + 1e-9), 0, 1)
    return x * x * (3 - 2 * x)


def blur(a, r):
    """Separable box blur (three passes ~ gaussian) with edge clamp; r in pixels."""
    if r < 1:
        return a
    r = int(r)
    out = a.astype(np.float32)
    for axis in (0, 1):
        for _ in range(3):
            pad = [(0, 0)] * out.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(out, pad, mode='edge'), axis=axis, dtype=np.float64)
            n = out.shape[axis]
            hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
            lo = np.take(c, np.arange(0, n), axis=axis)
            out = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return out


def resize(a, h, w):
    """Bilinear resample of a (H, W[, C]) array to (h, w)."""
    H, W = a.shape[:2]
    ys = np.clip((np.arange(h) + 0.5) * H / h - 0.5, 0, H - 1)
    xs = np.clip((np.arange(w) + 0.5) * W / w - 0.5, 0, W - 1)
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    y1 = np.minimum(y0 + 1, H - 1)
    x1 = np.minimum(x0 + 1, W - 1)
    fy = (ys - y0)[:, None]
    fx = (xs - x0)[None, :]
    if a.ndim == 3:
        fy = fy[..., None]
        fx = fx[..., None]
    top = a[y0][:, x0] * (1 - fx) + a[y0][:, x1] * fx
    bot = a[y1][:, x0] * (1 - fx) + a[y1][:, x1] * fx
    return (top * (1 - fy) + bot * fy).astype(np.float32)


def nearest(a, h, w):
    H, W = a.shape[:2]
    ys = np.minimum((np.arange(h) * H / h).astype(int), H - 1)
    xs = np.minimum((np.arange(w) * W / w).astype(int), W - 1)
    return a[ys][:, xs]


def voronoi(n, cells, seed, jitter=1.0, stretch=(1.0, 1.0)):
    """Tileable Voronoi on an n×n grid: (F1, F2, cell id). `cells` points per side."""
    rng = np.random.default_rng(seed)
    g = np.stack(np.meshgrid(np.arange(cells), np.arange(cells)), -1).reshape(-1, 2)
    pts = (g + 0.5 + (rng.random((cells * cells, 2)) - 0.5) * jitter) / cells
    ys, xs = np.mgrid[0:n, 0:n].astype(np.float32) / n
    f1 = np.full((n, n), 9.0, np.float32)
    f2 = np.full((n, n), 9.0, np.float32)
    idx = np.zeros((n, n), np.int32)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(xs - px)
        dx = np.minimum(dx, 1 - dx) * stretch[0]
        dy = np.abs(ys - py)
        dy = np.minimum(dy, 1 - dy) * stretch[1]
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < f1
        f2 = np.where(closer, f1, np.minimum(f2, d))
        idx = np.where(closer, i, idx)
        f1 = np.where(closer, d, f1)
    return f1 * cells, f2 * cells, idx


def normal_from_height(h, strength, wrap=True):
    """Tangent-space normal map (+Y up, glTF) from a height array in pixels."""
    if wrap:
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
        dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    else:
        dy, dx = np.gradient(h)
    nx_, ny_ = -dx * strength, dy * strength
    nz_ = np.ones_like(h)
    l = np.sqrt(nx_ ** 2 + ny_ ** 2 + nz_ ** 2)
    return np.stack([nx_ / l, ny_ / l, nz_ / l], -1) * 0.5 + 0.5


def image(name, rgb, colorspace='sRGB', alpha=None):
    """A Blender image from an (H, W, 3) float array whose row 0 is the TOP of the picture."""
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=alpha is not None)
    img.colorspace_settings.name = colorspace
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = np.clip(rgb, 0, 1)
    if alpha is not None:
        a[..., 3] = alpha
    img.pixels.foreach_set(np.flipud(a).ravel())
    img.pack()
    img.file_format = 'WEBP'
    return img


# ------------------------------------------------------------------ height-field ground

def horizon_ao(H, cell, reach=40.0, dirs=16, steps=12, power=1.0):
    """Sky occlusion (1 = open sky) from a height grid: the mean of the cosine of each direction's horizon."""
    h, w = H.shape
    occ = np.zeros_like(H, dtype=np.float32)
    for k in range(dirs):
        a = 2 * math.pi * k / dirs
        best = np.zeros_like(H, dtype=np.float32)
        for s in range(1, steps + 1):
            dist = reach * (s / steps) ** 1.6
            di = int(round(math.cos(a) * dist / cell))
            dj = int(round(math.sin(a) * dist / cell))
            if di == 0 and dj == 0:
                continue
            sh = np.pad(H, ((abs(dj), abs(dj)), (abs(di), abs(di))), mode='edge')
            sh = sh[abs(dj) + dj: abs(dj) + dj + h, abs(di) + di: abs(di) + di + w]
            best = np.maximum(best, (sh - H) / math.hypot(di * cell, dj * cell))
        occ += 1.0 - np.sin(np.arctan(best))
    return (occ / dirs) ** power


def grid_mesh(name, H, x0, z0, cell, keep=None):
    """A mesh over a height grid (row j = z0 + j·cell, column i = x0 + i·cell), in Blender axes.
    `keep(i, j)` → bool array of cells to keep (None keeps all)."""
    nz, nx = H.shape
    xs = x0 + np.arange(nx) * cell
    zs = z0 + np.arange(nz) * cell
    X, Z = np.meshgrid(xs, zs)
    verts = np.stack([X, -Z, H], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(nz - 1))
    a = j * nx + i
    quads = np.stack([a, a + 1, a + nx + 1, a + nx], -1)
    if keep is not None:
        quads = quads[keep]
    quads = quads.reshape(-1, 4)
    # Blender's -Z flip mirrors the winding: reverse so faces point up
    quads = quads[:, ::-1]
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co', verts.astype(np.float32).ravel())
    me.loops.add(quads.size)
    me.loops.foreach_set('vertex_index', quads.astype(np.int32).ravel())
    me.polygons.add(len(quads))
    me.polygons.foreach_set('loop_start', (np.arange(len(quads)) * 4).astype(np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(quads), 4, np.int32))
    me.update(calc_edges=True)
    me.validate()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def remove_loose(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()


def decimate(ob, ratio=None, planar_deg=None):
    """Thin a mesh in place: planar dissolve (keeps flats exact) and/or collapse to a ratio."""
    bpy.context.view_layer.objects.active = ob
    for o in scene.objects:
        o.select_set(o is ob)
    if planar_deg:
        m = ob.modifiers.new('planar', 'DECIMATE')
        m.decimate_type = 'DISSOLVE'
        m.angle_limit = math.radians(planar_deg)
        m.delimit = {'NORMAL'}
        bpy.ops.object.modifier_apply(modifier=m.name)
    tri = ob.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=tri.name)
    if ratio and ratio < 1:
        m = ob.modifiers.new('collapse', 'DECIMATE')
        m.decimate_type = 'COLLAPSE'
        m.ratio = ratio
        m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=m.name)


def planar_uv(ob, x0, x1, z0, z1, layer='plan', tile=None):
    """UVs from plan position: u east, v north (v = 1 at z0, the north edge). `tile` metres → a tiling layer instead."""
    me = ob.data
    uv = me.uv_layers.get(layer) or me.uv_layers.new(name=layer)
    n = len(me.loops)
    vi = np.zeros(n, np.int32)
    me.loops.foreach_get('vertex_index', vi)
    co = np.zeros(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    mw = ob.matrix_world
    if mw != Matrix.Identity(4):
        co = np.array([mw @ Vector(c) for c in co], np.float32)
    x = co[vi, 0]
    z = -co[vi, 1]
    if tile:
        u, v = x / tile, -z / tile
    else:
        u = (x - x0) / (x1 - x0)
        v = (z1 - z) / (z1 - z0)
    uv.data.foreach_set('uv', np.stack([u, v], -1).astype(np.float32).ravel())
    return uv


def sample_grid(H, x0, z0, cell, x, z):
    """Bilinear height from a grid at stage (x, z) arrays."""
    nz, nx = H.shape
    u = np.clip((np.asarray(x) - x0) / cell, 0, nx - 1.001)
    v = np.clip((np.asarray(z) - z0) / cell, 0, nz - 1.001)
    i = np.floor(u).astype(int)
    j = np.floor(v).astype(int)
    a = u - i
    b = v - j
    return (H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b


# ------------------------------------------------------------------ plan geometry in numpy

def poly_mask(pts, x, z):
    """Even-odd point-in-polygon for arrays x, z (any shape)."""
    inside = np.zeros(np.shape(x), bool)
    p = np.asarray(pts, np.float64)
    n = len(p)
    for k in range(n):
        xi, zi = p[k]
        xj, zj = p[k - 1]
        c = ((zi > z) != (zj > z)) & (x < (xj - xi) * (z - zi) / ((zj - zi) if zj != zi else 1e-12) + xi)
        inside ^= c
    return inside


def path_distance(pts, x, z, closed=False):
    p = np.asarray(pts, np.float64)
    if closed:
        p = np.vstack([p, p[:1]])
    best = np.full(np.shape(x), np.inf)
    for k in range(len(p) - 1):
        ax, az = p[k]
        bx, bz = p[k + 1]
        vx, vz = bx - ax, bz - az
        L = vx * vx + vz * vz or 1.0
        t = np.clip(((x - ax) * vx + (z - az) * vz) / L, 0, 1)
        best = np.minimum(best, np.hypot(x - ax - vx * t, z - az - vz * t))
    return best


def path_distance_grid(pts, xs, zs, reach, closed=False):
    """Distance to a path on a regular pixel grid (xs columns, zs rows), only within `reach` of it
    (inf beyond): each segment touches just the pixels in its own box, so long paths stay cheap."""
    p = np.asarray(pts, np.float64)
    if closed:
        p = np.vstack([p, p[:1]])
    best = np.full((len(zs), len(xs)), np.inf, np.float32)
    dx = xs[1] - xs[0]
    dz = zs[1] - zs[0]
    for k in range(len(p) - 1):
        ax, az = p[k]
        bx, bz = p[k + 1]
        i0 = max(0, int((min(ax, bx) - reach - xs[0]) / dx))
        i1 = min(len(xs), int((max(ax, bx) + reach - xs[0]) / dx) + 2)
        j0 = max(0, int((min(az, bz) - reach - zs[0]) / dz))
        j1 = min(len(zs), int((max(az, bz) + reach - zs[0]) / dz) + 2)
        if i0 >= i1 or j0 >= j1:
            continue
        X, Z = np.meshgrid(xs[i0:i1], zs[j0:j1])
        vx, vz = bx - ax, bz - az
        L = vx * vx + vz * vz or 1.0
        t = np.clip(((X - ax) * vx + (Z - az) * vz) / L, 0, 1)
        d = np.hypot(X - ax - vx * t, Z - az - vz * t).astype(np.float32)
        best[j0:j1, i0:i1] = np.minimum(best[j0:j1, i0:i1], d)
    return best


def chaikin(pts, it=2, closed=False):
    p = [tuple(q) for q in pts]
    for _ in range(it):
        out = []
        n = len(p)
        rng = range(n) if closed else range(n - 1)
        if not closed:
            out.append(p[0])
        for i in rng:
            a, b = p[i], p[(i + 1) % n]
            out.append((0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]))
            out.append((0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]))
        if not closed:
            out.append(p[-1])
        p = out
    return p


def resample(pts, step, closed=False):
    p = [tuple(q) for q in pts] + ([tuple(pts[0])] if closed else [])
    out = [p[0]]
    carry = 0.0
    for a, b in zip(p, p[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        d = step - carry
        while d <= L:
            t = d / L
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            d += step
        carry = L - (d - step)
    if closed and math.hypot(out[-1][0] - out[0][0], out[-1][1] - out[0][1]) < step * 0.5:
        out.pop()
    return out


def poly_area(pts):
    p = np.asarray(pts, np.float64)
    return 0.5 * float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]))


# ------------------------------------------------------------------ meshes from outlines

def flat_poly(name, pts, y, me_name=None):
    """A flat sheet over a polygon (stage x, z) at height y, triangulated (ngon → beauty)."""
    bm = bmesh.new()
    vs = [bm.verts.new(stage_to_blender(x, y, z)) for x, z in pts]
    f = bm.faces.new(vs if poly_area(pts) < 0 else vs[::-1])
    bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='BEAUTY')
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(me_name or name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def ribbon(name, path, width, y_at):
    """A strip `width` wide along a stage path; y_at(x, z) gives its height."""
    p = np.asarray(path, np.float64)
    bm = bmesh.new()
    rows = []
    for k in range(len(p)):
        a = p[max(0, k - 1)]
        b = p[min(len(p) - 1, k + 1)]
        t = b - a
        t = t / (np.hypot(*t) or 1)
        n = np.array([-t[1], t[0]])
        row = []
        for s in (-0.5, 0.5):
            q = p[k] + n * s * width
            row.append(bm.verts.new(stage_to_blender(q[0], y_at(q[0], q[1]), q[1])))
        rows.append(row)
    for r0, r1 in zip(rows, rows[1:]):
        f = bm.faces.new((r0[0], r0[1], r1[1], r1[0]))
        if f.normal.z < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


# ------------------------------------------------------------------ materials (glTF-shaped)

def gltf_material(name, base_img=None, base_color=(0.8, 0.8, 0.8), rough=0.9, metal=0.0, normal_img=None,
                  normal_uv=None, normal_strength=1.0, base_uv=None, alpha=None):
    """A material the glTF exporter maps one to one: base colour picture (or colour), roughness, metalness,
    and a normal map, each on a named UV layer."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if base_img is not None:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = base_img
        if base_uv:
            u = nt.nodes.new('ShaderNodeUVMap')
            u.uv_map = base_uv
            nt.links.new(u.outputs['UV'], t.inputs['Vector'])
        nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = (*base_color, 1)
    if normal_img is not None:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = normal_img
        t.image.colorspace_settings.name = 'Non-Color'
        if normal_uv:
            u = nt.nodes.new('ShaderNodeUVMap')
            u.uv_map = normal_uv
            nt.links.new(u.outputs['UV'], t.inputs['Vector'])
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = normal_strength
        if normal_uv:
            nm.uv_map = normal_uv
        nt.links.new(t.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if alpha is not None:
        bsdf.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'
    return m


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


def shade_smooth(ob, angle=None):
    for p in ob.data.polygons:
        p.use_smooth = True
    if angle is not None:
        try:
            bpy.context.view_layer.objects.active = ob
            for o in scene.objects:
                o.select_set(o is ob)
            bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
        except Exception as e:
            print('[scenekit] auto smooth skipped:', e)


# ------------------------------------------------------------------ counting and export

def tri_count(objs):
    n = 0
    for o in objs:
        if o.type != 'MESH':
            continue
        dg = bpy.context.evaluated_depsgraph_get()
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
    return n


def export(out, objs, quality=82):
    for o in scene.objects:
        o.select_set(o in objs)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_image_format='WEBP', export_image_quality=quality,
                              export_texcoords=True, export_normals=True, export_materials='EXPORT',
                              export_extras=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=16, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=14)
    kb = os.path.getsize(os.path.abspath(out)) // 1024
    print('[scenekit] wrote', out, kb, 'KB', tri_count(objs), 'triangles')
    return kb


# ------------------------------------------------------------------ preview

def preview(path, views, res=(1600, 900), samples=32, sun=(52, 0, -40), sun_energy=3.2, sky=(0.62, 0.72, 0.86), engine='CYCLES',
            hide=()):
    """Render each (camera location, target, lens) in Blender axes to path, path-1, path-2…"""
    scene.render.engine = engine
    if engine == 'CYCLES':
        scene.cycles.samples = samples
        scene.cycles.use_denoising = True
        scene.cycles.device = 'CPU'
    w = bpy.data.worlds.new('sky')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (*sky, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    scene.world = w
    sl = bpy.data.lights.new('sun', 'SUN')
    sl.energy = sun_energy
    sl.angle = math.radians(3)
    so = bpy.data.objects.new('sun', sl)
    so.rotation_euler = tuple(math.radians(a) for a in sun)
    scene.collection.objects.link(so)
    scene.view_settings.view_transform = 'AgX'
    cam = bpy.data.cameras.new('cam')
    co = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(co)
    scene.camera = co
    cam.clip_end = 20000
    scene.render.resolution_x, scene.render.resolution_y = res
    for o in hide:
        o.hide_render = True
    outs = []
    for k, (loc, tgt, lens) in enumerate(views):
        co.location = loc
        cam.lens = lens
        co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        outs.append(scene.render.filepath)
        print('[scenekit] preview', scene.render.filepath)
    return outs
