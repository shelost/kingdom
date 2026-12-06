"""
The base bodies of the hall of dress: an adult MakeHuman man or woman (MPFB) on the game-engine
skeleton, written as one GLB in the shape src/lib/stage/build/attireBody.ts loads.

    B=/Applications/Blender.app/Contents/MacOS/Blender
    $B -b --python scripts/blender/make-hall-human.py -- static/models/mh/man.glb man
    $B -b --python scripts/blender/make-hall-human.py -- static/models/mh/woman.glb woman

The body is MakeHuman's own, shaped only by its broad measures (sex, age, muscle, weight, proportion)
and never by its fine face and body targets: pushed hard or stacked, those are what deformed the first
Hallakgungi (docs/brain/art/character-model-bar.md). The skeleton's bones carry the names the hall
already poses by; only `head` is renamed `Head`. The materials are named Skin, Eye and Hair (the
lashes), which is how the loader tells the parts apart; teeth and tongue are left out, since a
mannequin's mouth is shut. The skin is painted by the loader, so no image goes with the file.
MakeHuman's core assets are CC0. Needs Blender 4.2+ with the MPFB extension.
"""
import bpy, sys, importlib
args = sys.argv[sys.argv.index("--") + 1:]
out, who = args[0], args[1]
pkg = "bl_ext.blender_org.mpfb"
if pkg not in bpy.context.preferences.addons:
    bpy.ops.preferences.addon_enable(module=pkg)
HumanService = importlib.import_module(pkg + ".services.humanservice").HumanService
TargetService = importlib.import_module(pkg + ".services.targetservice").TargetService
WHO = {
    "gender": 1.0 if who == "man" else 0.0,
    "age": 0.5,
    "muscle": 0.62 if who == "man" else 0.45,
    "weight": 0.5 if who == "man" else 0.42,
    "proportions": 0.75,
    "height": 0.5,
    "cupsize": 0.5,
    "firmness": 0.6,
    "race": {"asian": 1.0, "caucasian": 0.0, "african": 0.0},
}
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
body = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=WHO)
TargetService.bake_targets(body)
rig = HumanService.add_builtin_rig(body, "game_engine", import_weights=True)
rig.data.bones["head"].name = "Head"
KEEP = {"body": "skin"}
for g in body.vertex_groups:
    n = g.name
    if n in ("helper-l-eye", "helper-r-eye"): KEEP[n] = "eye"
    elif "eyelash" in n: KEEP[n] = "lash"
mats = {}
NAMES = {"skin": "Skin", "eye": "Eye", "lash": "Hair"}
for part in ("skin", "eye", "lash"):
    m = bpy.data.materials.new(NAMES[part])
    mats[part] = len(body.data.materials)
    body.data.materials.append(m)
index = {g.index: KEEP[g.name] for g in body.vertex_groups if g.name in KEEP}
part_of = {}
for v in body.data.vertices:
    for g in v.groups:
        if g.group in index and g.weight > 0.5 and part_of.get(v.index, "skin") == "skin":
            part_of[v.index] = index[g.group]
for poly in body.data.polygons:
    parts = [part_of.get(v) for v in poly.vertices]
    poly.material_index = mats[parts[0]] if parts[0] and all(p == parts[0] for p in parts) else 255
import bmesh
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 255], context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(body.data); bm.free()
for m in list(body.modifiers):
    if m.type == "MASK": body.modifiers.remove(m)
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True); rig.select_set(True)
bpy.context.view_layer.objects.active = body
print("VERTS", len(body.data.vertices), "FACES", len(body.data.polygons), "BONES", len(rig.data.bones))
print("BONENAMES", sorted(b.name for b in rig.data.bones))
dims = [max(v.co[i] for v in body.data.vertices) - min(v.co[i] for v in body.data.vertices) for i in range(3)]
print("SIZE", dims)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=False, export_skins=True, export_yup=True, export_animations=False, export_texcoords=True, export_normals=True)
print("WROTE", out)
