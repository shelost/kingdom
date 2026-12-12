"""
The base bodies of the hall of dress: a MakeHuman man, woman, boy or girl (MPFB) on the game-engine
skeleton, written as one GLB in the shape src/lib/stage/build/attireBody.ts loads.

    B=/Applications/Blender.app/Contents/MacOS/Blender
    for who in man woman boy girl; do $B -b --python scripts/blender/make-hall-human.py -- static/models/mh/$who.glb $who; done

The body is MakeHuman's own, shaped only by its broad measures (sex, age, muscle, weight, proportion,
height) and never by its fine body targets. The face alone is taken further, by the short table FACE
below: pushed hard or stacked, the fine targets are what deformed the first Hallakgungi
(docs/brain/art/character-model-bar.md).

Height is MakeHuman's too. The file holds the body at MakeHuman's middle height, and the same body at
its shortest and its tallest as two shape keys (`short`, `tall`); the joints of all three skeletons go
with it as a custom property on the armature (`mh`, read as glTF extras), with the three statures. MakeHuman's height is linear
between the three, so the loader can stand a figure at any height with the proportions MakeHuman gives
that height, not as a scaled copy of one body.

Build is MakeHuman's as well. A grown body also holds itself as MakeHuman makes it heroic, large, stout,
slight, old and young (and, the woman, full and a mother): the same person with other measures of muscle,
weight and age, one shape key each (BUILDS below), with that body's joints and stature beside the
heights'. The children have none: a child is not given a build. The shape keys carry points only; the
loader works out the surface's normals again for a body it has blended. It also goes part of the way
along a shape, or past it (a fit man is some of the heroic one), so not every build is a key here.

Other peoples are kept the same way (PEOPLES below): the grown body again as an Indian and as a Persian,
a mix of MakeHuman's three broad measures with a face table of its own in place of the Korean one.

The skeleton's bones carry the names the hall already poses by; only `head` is renamed `Head`. The
materials are named Skin, Eye and Hair (the lashes), which is how the loader tells the parts apart;
teeth and tongue are left out, since a mannequin's mouth is shut. The skin is painted by the loader, so
no image goes with the file. MakeHuman's core assets are CC0. Needs Blender 4.2+ with the MPFB extension.
"""
import bpy, sys, importlib, json, os
args = sys.argv[sys.argv.index("--") + 1:]
out, who = args[0], args[1]
pkg = "bl_ext.blender_org.mpfb"
if pkg not in bpy.context.preferences.addons:
    bpy.ops.preferences.addon_enable(module=pkg)
HumanService = importlib.import_module(pkg + ".services.humanservice").HumanService
TargetService = importlib.import_module(pkg + ".services.targetservice").TargetService
LocationService = importlib.import_module(pkg + ".services.locationservice").LocationService
male = who in ("man", "boy")
child = who in ("boy", "girl")
WHO = {
    "gender": 1.0 if male else 0.0,
    # MakeHuman's ages: 0.1875 is a child of ten, 0.5 a grown adult of twenty-five
    "age": 0.1875 if child else 0.5,
    "muscle": 0.5 if child else 0.62 if male else 0.45,
    "weight": 0.5 if child else 0.5 if male else 0.42,
    "proportions": 0.75,
    "height": 0.5,
    "cupsize": 0.5,
    "firmness": 0.6,
    "race": {"asian": 1.0, "caucasian": 0.0, "african": 0.0},
}
# The face. MakeHuman's own is a true likeness; the chronicle's people are drawn, and the author's
# concept art for the comic sets the look, a shonen manga's: large open eyes, a small thin-lipped
# mouth. A man's jaw is broad and square; a woman's face and a child's are an oval that comes to a
# small point. The head under the drawing is a Korean one (asked 2026-12-06, of a first try whose
# profile had a jutting pointed nose, a brow ridge and a long skull): short from front to back with a
# flat back, a full upright forehead, high broad cheekbones, and a short nose with a low bridge and a
# rounded tip. The nose therefore shows from the front by its ink stroke, not by its relief.
# These are MakeHuman's own detail targets, and none is a scale of the whole head: pushed hard and
# stacked, those are what deformed the first Hallakgungi. All stay within MakeHuman's own measure (1)
# but one, the size of the eyes, which is carried past it. "*-" is both sides.
# This is the first layer. The loader then melts what relief is left into a simple surface and opens the
# eyes wider still (drawnRaw in attireBody.ts), and skin and features are painted (bodyFace.ts).
FACE = {
    "eyes/*-eye-scale-incr": 1.6 if child else 1.7 if male else 1.8,
    "eyes/*-eye-height2-incr": 0.3 if child else 1.0 if male else 0.3,
    "eyes/*-eye-bag-decr": 0.6,
    "eyes/*-eye-corner2-up": 0.5,
    # a Korean nose: a low bridge that dips a little, a short rounded tip that does not jut, narrow wings
    "nose/nose-scale-depth-decr": 0.12,
    "nose/nose-curve-concave": 0.35,
    "nose/nose-point-up": 0.2,
    "nose/nose-point-width-incr": 0.3,
    "nose/nose-scale-horiz-decr": 0.2,
    "nose/nose-scale-vert-decr": 0.2,
    "nose/nose-volume-decr": 0.3,
    "nose/nose-flaring-decr": 1.0,
    "nose/nose-nostrils-width-decr": 0.8,
    "mouth/mouth-scale-horiz-decr": 0.3,
    "mouth/mouth-scale-vert-decr": 0.3,
    "mouth/mouth-upperlip-volume-decr": 0.7,
    "mouth/mouth-lowerlip-volume-decr": 0.7,
    "mouth/mouth-trans-up": 0.15,
    "mouth/mouth-trans-backward": 0.25,
    "chin/chin-prominent-incr": 0.2,
    "head/head-age-decr": 0.2,
    # a Korean skull: short from front to back with a flat back, a full upright forehead with no ridge
    # over the eyes, and high broad cheekbones on a flat face
    "head/head-back-scale-depth-decr": 0.8,
    "forehead/forehead-trans-forward": 0.45,
    "forehead/forehead-scale-vert-incr": 0.2,
    "eyebrows/eyebrows-trans-backward": 0.7,
    "cheek/*-cheek-bones-incr": 0.6,
}
if male and not child:
    # a man's jaw is broad and cut square, his chin blunt
    FACE.update({"eyes/*-eye-height1-incr": 0.6, "eyes/*-eye-height3-incr": 0.8, "head/head-square": 0.35, "head/head-invertedtriangular": 0.15, "chin/chin-bones-incr": 0.4})
else:
    # a woman's face and a child's are an oval that comes to a small pointed chin, the mouth just smiling
    FACE.update({"head/head-oval": 0.2, "head/head-invertedtriangular": 0.4, "chin/chin-width-decr": 0.5,
                 "expression/units/asian/mouth-corner-puller": 0.2})
# The builds of a grown body, in MakeHuman's own measures (what is not named stays as WHO has it).
# Muscle and weight run 0 to 1 with the average at 0.5; age 0.5 is twenty-five, 0.1875 ten, 1 ninety.
# MakeHuman's heaviest body is a solid one, not a round one, so the two heavy builds are carried on past
# it: `carry` is how many times MakeHuman's own change from the plain body is applied, in the same
# direction, to the points and to the joints alike.
BUILDS = {} if child else {
    # a fighting man or a god in his strength
    "heroic": {"muscle": 0.92 if male else 0.74, "weight": 0.52 if male else 0.46},
    # tall and heavy: a river god, a dragon king
    "large": {"muscle": 0.8 if male else 0.62, "weight": 0.85 if male else 0.8, "carry": 1.3},
    # short and round
    "stout": {"muscle": 0.45 if male else 0.38, "weight": 1.0, "carry": 1.7},
    "slight": {"muscle": 0.38 if male else 0.3, "weight": 0.22 if male else 0.18},
    # old: about seventy
    "elder": {"age": 0.83, "muscle": 0.4 if male else 0.34, "weight": 0.42 if male else 0.4},
    # about sixteen
    "youth": {"age": 0.32, "muscle": 0.5 if male else 0.42, "weight": 0.42 if male else 0.4},
}
if who == "woman":
    # a full figure
    BUILDS["curvy"] = {"cupsize": 0.85, "firmness": 0.7, "weight": 0.55, "proportions": 1.0}
    # a mother of about forty who has borne children: heavier and softer, the breast fuller and lower, the
    # hips and belly let out, less of the ideal in her proportions
    BUILDS["mother"] = {"age": 0.62, "weight": 0.7, "muscle": 0.36, "cupsize": 0.7, "firmness": 0.42, "proportions": 0.5}
# Other peoples who come into the story: the grown body again, as a shape key each. MakeHuman has three
# broad measures of a people and no more (East Asian, European, African), so each of these is a mix of
# them that we chose, with its own face in place of the Korean one: an invention to cut clothes on, not
# a measurement of anyone. `face` is laid over FACE; a 0 takes a Korean measure out.
NOT_KOREAN = {k: 0 for k in (
    "nose/nose-scale-depth-decr", "nose/nose-curve-concave", "nose/nose-point-up", "nose/nose-point-width-incr",
    "nose/nose-scale-vert-decr", "nose/nose-volume-decr", "nose/nose-scale-horiz-decr",
    "head/head-back-scale-depth-decr", "forehead/forehead-trans-forward", "forehead/forehead-scale-vert-incr",
    "eyebrows/eyebrows-trans-backward", "cheek/*-cheek-bones-incr")}
# (and the outline of the head that FACE gives a man or a woman)
NOT_SQUARE = {k: 0 for k in ("head/head-square", "head/head-invertedtriangular", "head/head-oval", "chin/chin-bones-incr", "chin/chin-width-decr")}
PEOPLES = {} if child else {
    # of the Indian subcontinent (the story's Ayuta): a straight nose of middle height with a fuller tip,
    # full lips, large eyes, a skull of middle length
    "indian": {"race": {"asian": 0.25, "caucasian": 0.5, "african": 0.25}, "face": {
        **NOT_KOREAN,
        "nose/nose-scale-depth-incr": 0.1, "nose/nose-scale-vert-incr": 0.1, "nose/nose-point-width-incr": 0.2,
        "mouth/mouth-upperlip-volume-decr": 0.25, "mouth/mouth-lowerlip-volume-decr": 0.2, "mouth/mouth-scale-horiz-decr": 0.15,
        "eyes/*-eye-corner2-up": 0.3, "cheek/*-cheek-bones-incr": 0.25, "head/head-back-scale-depth-decr": 0.2,
    }},
    # of Sasanian Persia: a long high nose with a curved bridge and a tip that turns down, a brow that
    # stands over deep-set eyes, a strong chin, and a long head (장두형, asked 2026-12-07 to be carried a
    # little past life): long from brow to nape, the face long and narrow. The length is in the back of
    # the skull and the cut of the face, MakeHuman's own measures, never a scale of the whole head.
    "persian": {"race": {"asian": 0.1, "caucasian": 0.9, "african": 0.0}, "face": {
        **NOT_KOREAN, **NOT_SQUARE,
        "nose/nose-scale-depth-incr": 0.35, "nose/nose-curve-convex": 0.45, "nose/nose-hump-incr": 0.4,
        "nose/nose-scale-vert-incr": 0.3, "nose/nose-point-down": 0.35,
        "eyebrows/eyebrows-trans-forward": 0.4, "eyebrows/eyebrows-trans-down": 0.3,
        "head/head-back-scale-depth-incr": 0.7, "head/head-rectangular": 0.45, "forehead/forehead-trans-backward": 0.2,
        "cheek/*-cheek-bones-incr": 0.2, "chin/chin-prominent-incr": 0.4, "chin/chin-height-incr": 0.3,
    }},
    # of the far west (the Tang's Fulin, the Eastern Romans): the long head again, a long straight nose
    # standing high from the brow, a heavy brow over deep-set eyes, flat cheeks, a long strong chin
    "european": {"race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0}, "face": {
        **NOT_KOREAN, **NOT_SQUARE,
        "nose/nose-scale-depth-incr": 0.4, "nose/nose-scale-vert-incr": 0.3, "nose/nose-greek-incr": 0.3,
        "eyebrows/eyebrows-trans-forward": 0.5, "eyebrows/eyebrows-trans-down": 0.2,
        "head/head-back-scale-depth-incr": 0.75, "head/head-rectangular": 0.5, "forehead/forehead-trans-backward": 0.15,
        "cheek/*-cheek-bones-decr": 0.3, "chin/chin-prominent-incr": 0.5, "chin/chin-height-incr": 0.4,
    }},
}
# Cuts of face a Korean head may have instead of the plain one: the outline of the head seen from the
# front. Each is a shape key that moves the head alone. `face` is laid over FACE as a people's is.
FACE_TYPES = {} if child else {
    # full and soft: a round outline, full cheeks, a short chin
    "round": {"face": {**NOT_SQUARE, "head/head-round": 0.7, "cheek/*-cheek-volume-incr": 0.5, "chin/chin-height-decr": 0.35, "chin/chin-width-incr": 0.2}},
    # long and narrow: a long jaw and chin
    "long": {"face": {**NOT_SQUARE, "head/head-rectangular": 0.7, "chin/chin-height-incr": 0.45}},
    # broad and heavy in the jaw
    "square": {"face": {**NOT_SQUARE, "head/head-square": 0.95, "chin/chin-width-incr": 0.6, "chin/chin-bones-incr": 0.7, "chin/chin-jaw-drop-incr": 0.3}},
    # wide at the cheekbones and drawn to a pointed chin
    "sharp": {"face": {**NOT_SQUARE, "head/head-invertedtriangular": 0.95, "chin/chin-triangle": 0.6, "chin/chin-width-decr": 0.7, "cheek/*-cheek-volume-decr": 0.3}},
}
if os.environ.get("PLAIN_FACE"):
    FACE = {}
TARGETS = LocationService.get_mpfb_data("targets")
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
import bmesh
NAMES = {"skin": "Skin", "eye": "Eye", "lash": "Hair"}
MATS = {part: bpy.data.materials.new(NAMES[part]) for part in ("skin", "eye", "lash")}


def make(height, build=None):
    """One body at a height of MakeHuman's and in one of its builds, or as another people, cut down to skin, eyes and lashes, on its own skeleton."""
    people = PEOPLES.get(build) or FACE_TYPES.get(build)
    macro = {**WHO, **{k: v for k, v in BUILDS.get(build, {}).items() if k != "carry"}, "height": height}
    if people and "race" in people:
        macro["race"] = people["race"]
    face = {k: w for k, w in {**FACE, **(people["face"] if people and FACE else {})}.items() if w}
    body = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=macro)
    for key, w in face.items():
        for name in ([key.replace("*-", "l-"), key.replace("*-", "r-")] if "*-" in key else [key]):
            path = os.path.join(TARGETS, name + ".target.gz")
            if not os.path.exists(path):
                raise SystemExit("no such target: " + name)
            TargetService.load_target(body, path, weight=w, name=os.path.basename(name))
            if w > 1:
                # a shape key stops at 1 unless its slider is widened
                key = body.data.shape_keys.key_blocks[os.path.basename(name)]
                key.slider_max = w
                key.value = w
    TargetService.bake_targets(body)
    rig = HumanService.add_builtin_rig(body, "game_engine", import_weights=True)
    rig.data.bones["head"].name = "Head"
    KEEP = {"body": "skin"}
    for g in body.vertex_groups:
        n = g.name
        if n in ("helper-l-eye", "helper-r-eye"): KEEP[n] = "eye"
        elif "eyelash" in n: KEEP[n] = "lash"
    mats = {}
    for part in ("skin", "eye", "lash"):
        mats[part] = len(body.data.materials)
        body.data.materials.append(MATS[part])
    index = {g.index: KEEP[g.name] for g in body.vertex_groups if g.name in KEEP}
    part_of = {}
    for v in body.data.vertices:
        for g in v.groups:
            if g.group in index and g.weight > 0.5 and part_of.get(v.index, "skin") == "skin":
                part_of[v.index] = index[g.group]
    for poly in body.data.polygons:
        parts = [part_of.get(v) for v in poly.vertices]
        poly.material_index = mats[parts[0]] if parts[0] and all(p == parts[0] for p in parts) else 255
    bm = bmesh.new(); bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 255], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(body.data); bm.free()
    for m in list(body.modifiers):
        if m.type == "MASK": body.modifiers.remove(m)
    return body, rig


def joints(rig):
    """Where each bone begins, in the file's own axes (y up)."""
    return {b.name: [round(b.head_local.x, 5), round(b.head_local.z, 5), round(-b.head_local.y, 5)] for b in rig.data.bones}


def stature(body):
    return max(v.co.z for v in body.data.vertices) - min(v.co.z for v in body.data.vertices)


body, rig = make(0.5)
extra = {"stature": {"mid": round(stature(body), 4)}, "joints": {"mid": joints(rig)}}
body.shape_key_add(name="Basis")
for name, h in (("short", 0.0), ("tall", 1.0), *((b, 0.5) for b in (*BUILDS, *PEOPLES, *FACE_TYPES))):
    other, other_rig = make(h, name if name in BUILDS or name in PEOPLES or name in FACE_TYPES else None)
    assert len(other.data.vertices) == len(body.data.vertices), "the bodies must share their vertices"
    key = body.shape_key_add(name=name)
    carry = BUILDS.get(name, {}).get("carry", 1.0)
    for i, v in enumerate(other.data.vertices):
        key.data[i].co = body.data.vertices[i].co + (v.co - body.data.vertices[i].co) * carry
    there = joints(other_rig)
    extra["joints"][name] = {b: [round(m + (j - m) * carry, 5) for m, j in zip(extra["joints"]["mid"][b], there[b])] for b in there}
    extra["stature"][name] = round(max(d.co.z for d in key.data) - min(d.co.z for d in key.data), 4)
    bpy.data.objects.remove(other, do_unlink=True)
    bpy.data.objects.remove(other_rig, do_unlink=True)
rig["mh"] = json.dumps(extra, separators=(",", ":"))
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True); rig.select_set(True)
bpy.context.view_layer.objects.active = body
print("VERTS", len(body.data.vertices), "FACES", len(body.data.polygons), "BONES", len(rig.data.bones))
print("STATURE", who, extra["stature"])
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=False, export_skins=True, export_yup=True, export_animations=False, export_texcoords=True, export_normals=True, export_morph=True, export_morph_normal=False, export_extras=True)
print("WROTE", out)
