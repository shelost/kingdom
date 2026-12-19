"""
The 3D map's ground in Blender: run by scripts/bake-map-ground.mjs, never by hand.

    blender --background --factory-startup --python scripts/blender/map-ground.py -- <raw dir> <out dir> <name>...

Each <name> is one grid the map's dev page (/map/bake-ground) left in <raw dir>: <name>.json (its head)
and <name>.bin (float32 arrays in the head's order, then the uint32 triangle index). For each, this
builds the mesh, dissolves the flat ground (sea floors, plains) down to fewer, larger faces while
keeping every coast, rim and chasm edge where it was, and writes <out dir>/<name>.glb, Draco-compressed.

Dissolving only removes vertices, it never moves one, so every vertex left keeps the exact height,
sheet point and paint the browser would give it: the names, gods and markers that stand on the
browser's own relief field stand on this mesh too.

Axes: the map is three.js y-up (x east, y up, z south). Blender is z-up and its glTF exporter turns
(x, y, z) into (x, z, -y), so a map point (x, y, z) goes in as (x, -z, y). Blender's UVs are flipped
in v on export, so they go in as 1 - v. The custom attributes (the Pangaea shape, the sheet points,
the land shelf) are written as they are, in map units.
"""

import json
import os
import sys

import bmesh
import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :]
RAW, OUT, NAMES = argv[0], argv[1], argv[2:]

# Faces meeting at less than this are one flat stretch of ground and may merge.
FLAT_DEG = 0.6


def load(name):
    head = json.load(open(os.path.join(RAW, name + ".json")))
    raw = np.fromfile(os.path.join(RAW, name + ".bin"), dtype=np.uint8)
    n = head["verts"]
    at = 0
    arrays = {}
    for a in head["attrs"]:
        size = n * a["size"] * 4
        arrays[a["k"]] = raw[at : at + size].view(np.float32).reshape(n, a["size"])
        at += size
    index = raw[at : at + head["tris"] * 12].view(np.uint32).reshape(-1, 3)
    return head, arrays, index


def build(name, arrays, index):
    pos = arrays["position"]
    n = len(pos)
    co = np.empty((n, 3), dtype=np.float32)
    co[:, 0] = pos[:, 0]
    co[:, 1] = -pos[:, 2]
    co[:, 2] = pos[:, 1]

    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.vertices.foreach_set("co", co.ravel())
    t = len(index)
    me.loops.add(t * 3)
    me.loops.foreach_set("vertex_index", index.astype(np.int32).ravel())
    me.polygons.add(t)
    me.polygons.foreach_set("loop_start", np.arange(0, t * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate(clean_customdata=False)

    def point_attr(key, data, kind):
        at = me.attributes.new(key, kind, "POINT")
        at.data.foreach_set("vector" if kind != "FLOAT" else "value", np.ascontiguousarray(data, dtype=np.float32).ravel())

    point_attr("_morphposition", arrays["morphPosition"], "FLOAT_VECTOR")
    point_attr("_sheet", arrays["sheet"], "FLOAT2")
    point_attr("_morphsheet", arrays["morphSheet"], "FLOAT2")
    point_attr("_shelf", arrays["shelf"][:, 0], "FLOAT")
    # UVs live on corners; each vertex has one, so the corners copy their vertex's.
    vi = np.empty(t * 3, dtype=np.int32)
    me.loops.foreach_get("vertex_index", vi)
    for layer, key in (("UVMap", "uv"), ("morphUv", "morphUv")):
        uv = arrays[key].copy()
        uv[:, 1] = 1.0 - uv[:, 1]
        me.uv_layers.new(name=layer).data.foreach_set("uv", uv[vi].ravel())

    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def keep_edges(ob, arrays):
    """Seams on every edge the dissolve must not cross: coasts (land shelf changes), and the mesh's own rims."""
    me = ob.data
    shelf = arrays["shelf"][:, 0]
    morph = arrays["morphPosition"]
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    for e in bm.edges:
        a, b = e.verts[0].index, e.verts[1].index
        coast = shelf[a] != shelf[b]
        # where Pangaea's shape folds though the present one is flat, keep the edge too
        bent = abs(morph[a][1] - morph[b][1]) > 1e-4 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6
        if coast or bent or e.is_boundary:
            e.seam = True
    bm.to_mesh(me)
    bm.free()


def dissolve(ob):
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    before = len(bm.verts)
    bmesh.ops.dissolve_limit(
        bm,
        angle_limit=np.radians(FLAT_DEG),
        use_dissolve_boundaries=False,
        verts=bm.verts[:],
        edges=bm.edges[:],
        delimit={"SEAM", "UV"},
    )
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")
    bm.to_mesh(me)
    after = len(bm.verts)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return before, after


def export(ob, path):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_attributes=True,
        export_materials="NONE",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,
        export_draco_position_quantization=16,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=14,
        export_draco_generic_quantization=14,
    )


for name in NAMES:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)
    head, arrays, index = load(name)
    ob = build(name, arrays, index)
    keep_edges(ob, arrays)
    before, after = dissolve(ob)
    path = os.path.join(OUT, name + ".glb")
    export(ob, path)
    print(f"{name}: {before} → {after} vertices, {os.path.getsize(path) / 1e6:.2f} MB")
