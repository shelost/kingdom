"""
Make a cast member's body in Blender with MPFB (MakeHuman), and export it for the stage.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/make-cast-human.py -- <out.glb>

MakeHuman's base body is one mesh for the whole person, with the eyes, teeth and tongue as parts of
it, shaped by "targets": who he is (sex, age, people, build) and what his face is doing (the
expression units). Here the first kind are baked into the mesh and the second kind are kept as
shape keys, the game-engine skeleton is fitted and weighted, and the lot is written as one GLB.
scripts/build-cast-body.mjs takes it from there.

MakeHuman's core assets are CC0. Needs Blender 4.2+ with the MPFB extension enabled.
"""
import bpy, sys, os, glob, importlib

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp/cast-human.glb"

pkg = "bl_ext.blender_org.mpfb"
# for this run only: nothing is saved to the preferences
if pkg not in bpy.context.preferences.addons:
    bpy.ops.preferences.addon_enable(module=pkg)
if pkg not in bpy.context.preferences.addons:
    raise SystemExit("MPFB is not installed or could not be enabled")
HumanService = importlib.import_module(pkg + ".services.humanservice").HumanService
TargetService = importlib.import_module(pkg + ".services.targetservice").TargetService
LocationService = importlib.import_module(pkg + ".services.locationservice").LocationService

# Hallakgungi: a boy of about fifteen, slight. (MakeHuman's age runs 0.1875 at ten to 0.5 at twenty-five.)
WHO = {
    "gender": 1.0,
    "age": 0.31,
    "muscle": 0.42,
    "weight": 0.36,
    "proportions": 0.55,
    "height": 0.42,
    "cupsize": 0.5,
    "firmness": 0.5,
    "race": {"asian": 1.0, "caucasian": 0.0, "african": 0.0},
}

if os.environ.get("STYLE") == "rodin":
    WHO["age"] = 0.29   # fifteen
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
body = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=WHO)

# The drawn face. MakeHuman's own boy is a true likeness; the sheet's is a drawing of one: a round
# young head, large eyes set low, a small nose with no bridge to speak of, a small chin, a soft mouth.
# These are MakeHuman's detail targets, some pushed past 1. ("*-" stands for both sides.)
STYLE = {
    # Only a light hand: MakeHuman's head is a sound one, and every target pushed hard bends it out
    # of true (stacked, they gave a tall egg of a skull with the features crowded low on it). The
    # sheet's boy is a real fifteen-year-old drawn a little softly: eyes a touch larger and more
    # open, a slightly smaller nose.
    "eyes/*-eye-scale-incr": 0.5,
    "eyes/*-eye-height2-incr": 0.5,
    "eyes/*-eye-bag-decr": 0.5,
    "nose/nose-scale-horiz-decr": 0.2,
    "nose/nose-volume-decr": 0.2,
    "nose/nose-flaring-decr": 0.3,
}
# STYLE=rodin: the face of the Rodin sculpt (and the chronicle's stills) on a real fifteen-year-old
# Korean boy: larger almond eyes, more open and lifted a little at the outer corners, a small soft nose
# and mouth, a narrower young jaw and chin. Still a person, not a cartoon: each target well under 1.
RODIN = {
    "eyes/*-eye-scale-incr": 1.0,
    "eyes/*-eye-height2-incr": 0.3,
    "eyes/*-eye-epicanthus-in": 0.3,
    "eyes/*-eye-bag-decr": 0.7,
    "eyes/*-eye-corner2-up": 0.5,
    "eyes/*-eye-trans-out": 0.25,
    "eyes/*-eye-eyefold-angle-up": 0.3,
    "nose/nose-scale-horiz-decr": 0.35,
    "nose/nose-scale-vert-decr": 0.25,
    "nose/nose-volume-decr": 0.4,
    "nose/nose-flaring-decr": 0.4,
    "mouth/mouth-scale-horiz-decr": 0.25,
    "mouth/mouth-upperlip-volume-incr": 0.2,
    "chin/chin-width-decr": 0.35,
    "chin/chin-prominent-decr": 0.2,
    "head/head-oval": 0.45,
    "head/head-scale-vert-decr": 0.25,
    "head/head-age-decr": 0.35,
    "cheek/*-cheek-volume-decr": 0.2,
}
if os.environ.get("STYLE") == "rodin":
    STYLE = RODIN
targets = LocationService.get_mpfb_data("targets")
if os.environ.get("PLAIN"):
    STYLE = {}
for key, w in STYLE.items():
    for name in ([key.replace("*-", "l-"), key.replace("*-", "r-")] if "*-" in key else [key]):
        path = os.path.join(targets, name + ".target.gz")
        if not os.path.exists(path):
            raise SystemExit("no such target: " + name)
        TargetService.load_target(body, path, weight=w, name=os.path.basename(name))
TargetService.bake_targets(body)

# the face's units, as shape keys
units = os.path.join(LocationService.get_mpfb_data("targets"), "expression", "units", "asian")
for path in sorted(glob.glob(os.path.join(units, "*.target.gz"))):
    TargetService.load_target(body, path, weight=0.0, name=os.path.basename(path).replace(".target.gz", ""))

rig = HumanService.add_builtin_rig(body, "game_engine", import_weights=True)

# keep the body and the parts of the head that are really there; the rest of the helpers are scaffolding
KEEP = {"body": "skin"}
for g in body.vertex_groups:
    n = g.name
    if n in ("helper-l-eye", "helper-r-eye"):
        KEEP[n] = "eye"
    elif n in ("helper-upper-teeth", "helper-lower-teeth"):
        KEEP[n] = "teeth"
    elif n == "helper-tongue":
        KEEP[n] = "tongue"
    elif "eyelash" in n:
        KEEP[n] = "lash"
print("GROUPS", sorted(g.name for g in body.vertex_groups if not g.name.startswith("joint-")))
mats = {}
for part in ("skin", "eye", "teeth", "tongue", "lash"):
    m = bpy.data.materials.new(part)
    mats[part] = len(body.data.materials)
    body.data.materials.append(m)
index = {g.index: KEEP[g.name] for g in body.vertex_groups if g.name in KEEP}
part_of = {}
for v in body.data.vertices:
    for g in v.groups:
        if g.group in index and g.weight > 0.5:
            # a part's own group wins over "body"
            if part_of.get(v.index, "skin") == "skin":
                part_of[v.index] = index[g.group]
for poly in body.data.polygons:
    parts = [part_of.get(v) for v in poly.vertices]
    poly.material_index = mats[parts[0]] if parts[0] and all(p == parts[0] for p in parts) else 255
import bmesh
bm = bmesh.new()
bm.from_mesh(body.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 255], context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(body.data)
bm.free()
for m in list(body.modifiers):
    if m.type == "MASK":
        body.modifiers.remove(m)

bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = body
print("VERTS", len(body.data.vertices), "KEYS", [k.name for k in body.data.shape_keys.key_blocks], "BONES", len(rig.data.bones))
dims = [max(v.co[i] for v in body.data.vertices) - min(v.co[i] for v in body.data.vertices) for i in range(3)]
print("SIZE", dims)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=False, export_morph=True, export_morph_normal=False, export_skins=True, export_yup=True, export_animations=False, export_texcoords=True, export_normals=True)
print("WROTE", out)
