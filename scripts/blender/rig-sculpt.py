"""
Rig a generated sculpt of a cast member for the stage: clean it, reduce it, texture it, give it a
skeleton with the stage's bone names, a face to paint on, and bind it.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/rig-sculpt.py -- \
        <base.obj> <texture_diffuse.png> <out.glb> [--face <face-ref.png>] [--pose <out.png>]

The sculpt (Heewon's, made with an image-to-3D tool from the chronicle's sheet) is one fused shell:
skin, clothes, hair, basket and flower are a single surface with one painted texture. So:

- What is not his is cut away: the hairpin through the topknot, and the bunch of red wildflowers
  he cradled against his right sleeve (the gardener's flowers ride in the basket instead, built on
  the stage). The hole the bunch leaves in the sleeve is closed with cloth of the sleeve's colour.
- It is bound as one skin with Blender's automatic (heat) weights, then corrected where heat gets
  cloth wrong: the basket and its handle ride the upper back; the skirt of the po follows the hips
  and only partly the thighs, so a step swings it instead of tearing it; the flower in his right
  hand goes with the hand.
- The flower in his hand gets a material of its own, so the stage can make it glow.
- The face gets a second set of texture coordinates: a projection straight onto the face, along the
  way the sculpt's head is turned. The stage paints eyes, brows and a mouth there (the sculpt's own
  eyes are sculpted shut). A vertex colour marks the skin that may take the paint, and not the hair
  that falls over it. `--face` renders the texture as that projection sees it, for drawing to.

The joints were read off orthographic grids of the sculpt (front and side) at its own size, where he
stands 1.90 m to the top of the topknot and 1.80 m to the top of the skull, and are scaled with it to
the stage's 1.60 m. Figure space: x his left, y up, z forward; Blender: X = x, Y = -z, Z = y.
"""
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:]
src, tex, out = argv[:3]
pose_png = argv[argv.index("--pose") + 1] if "--pose" in argv else None
face_png = argv[argv.index("--face") + 1] if "--face" in argv else None

SKULL_TOP = 1.80
STATURE = 1.60
K = STATURE / SKULL_TOP
FACES = 110_000

# The face projection, in figure space at the stage's size: where it looks, how wide it is, and how
# the head is turned (toward his left, and down, and rolled), read off renders of the sculpt.
FACE = {"at": (0.036, 1.468), "span": 0.16, "yaw": 11.0, "pitch": 10.0, "roll": 6.0}

# name: (parent, head in figure space at the sculpt's size, tail or None to point at the first child)
BONES = {
    "Root": (None, (0, 0, 0), (0, 0.1, 0)),
    "pelvis": ("Root", (0, 0.95, 0.02), None),
    "spine_01": ("pelvis", (0, 1.05, 0.02), None),
    "spine_02": ("spine_01", (0, 1.16, 0.02), None),
    "spine_03": ("spine_02", (0, 1.28, 0.01), None),
    "neck_01": ("spine_03", (0, 1.50, 0.0), None),
    "Head": ("neck_01", (0.01, 1.58, 0.02), (0.01, 1.80, 0.02)),
    "clavicle_l": ("spine_03", (0.03, 1.45, 0.03), None),
    "upperarm_l": ("clavicle_l", (0.16, 1.43, -0.01), None),
    "lowerarm_l": ("upperarm_l", (0.25, 1.16, -0.03), None),
    "hand_l": ("lowerarm_l", (0.29, 0.93, 0.03), (0.30, 0.80, 0.05)),
    "clavicle_r": ("spine_03", (-0.03, 1.45, 0.03), None),
    "upperarm_r": ("clavicle_r", (-0.16, 1.43, -0.01), None),
    "lowerarm_r": ("upperarm_r", (-0.16, 1.16, 0.04), None),
    "hand_r": ("lowerarm_r", (-0.01, 1.24, 0.24), (0.06, 1.28, 0.31)),
    "thigh_l": ("pelvis", (0.09, 0.93, 0.01), None),
    "calf_l": ("thigh_l", (0.115, 0.50, 0.03), None),
    "foot_l": ("calf_l", (0.15, 0.09, -0.01), None),
    "ball_l": ("foot_l", (0.16, 0.02, 0.12), (0.17, 0.02, 0.20)),
    "thigh_r": ("pelvis", (-0.09, 0.93, 0.01), None),
    "calf_r": ("thigh_r", (-0.13, 0.50, 0.03), None),
    "foot_r": ("calf_r", (-0.15, 0.09, -0.01), None),
    "ball_r": ("foot_r", (-0.17, 0.02, 0.12), (-0.18, 0.02, 0.20)),
}
FIRST_CHILD = {"pelvis": "spine_01", "spine_01": "spine_02", "spine_02": "spine_03", "spine_03": "neck_01", "neck_01": "Head",
               "clavicle_l": "upperarm_l", "upperarm_l": "lowerarm_l", "lowerarm_l": "hand_l",
               "clavicle_r": "upperarm_r", "upperarm_r": "lowerarm_r", "lowerarm_r": "hand_r",
               "thigh_l": "calf_l", "calf_l": "foot_l", "foot_l": "ball_l",
               "thigh_r": "calf_r", "calf_r": "foot_r", "foot_r": "ball_r"}


def bl(p):
    """Figure space at the sculpt's size to Blender space at the stage's size."""
    return Vector((p[0] * K, -p[2] * K, p[1] * K))


def colours(me, img):
    """Each vertex's colour in the painted texture (the mean of its corners), and its figure-space position at the sculpt's size."""
    nv, nl = len(me.vertices), len(me.loops)
    co = np.zeros(nv * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    lv = np.zeros(nl, dtype=np.int64); me.loops.foreach_get("vertex_index", lv)
    uv = np.zeros(nl * 2); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    W, H = img.size
    px = np.array(img.pixels[:]).reshape(H, W, 4)
    iu = np.clip((uv[:, 0] % 1) * W, 0, W - 1).astype(int)
    iv = np.clip((uv[:, 1] % 1) * H, 0, H - 1).astype(int)
    vc = np.zeros((nv, 3)); n = np.zeros(nv)
    np.add.at(vc, lv, px[iv, iu, :3]); np.add.at(n, lv, 1)
    vc /= np.maximum(n, 1)[:, None]
    return vc, np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1), uv, lv


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=src)
body = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
body.name = "hallakgungi"
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = body.data
img = bpy.data.images.load(tex)
PX = np.array(img.pixels[:]).reshape(img.size[1], img.size[0], 4)

# --- what is not his -------------------------------------------------------------------------
vc, P, _, _ = colours(me, img)
x, y, z = P[:, 0], P[:, 1], P[:, 2]
r, g, b = vc.T
lum = 0.3 * r + 0.59 * g + 0.11 * b
# the bunch at his right sleeve: red petals, the dark leaves among them, grown a few rings to take their edges
bunch_box = (x < -0.1) & (y > 1.0) & (y < 1.42) & (z > 0.0)
red = bunch_box & (r > 0.3) & (r > g * 1.6) & (r > b * 1.6)
leaf = bunch_box & (lum < 0.2) & (g >= r) & (z > 0.05)
# the pin through the topknot: both ends where they stand out of the knot (the knot is x -0.012..0.098)
pin = ((y > 1.826) & (y < 1.857) & (x > 0.098)) | ((y > 1.831) & (y < 1.857) & (x < -0.012))
kill = red | leaf | pin
import os
if os.environ.get("NOCUT"): kill[:] = False
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
edges = np.array([(e.verts[0].index, e.verts[1].index) for e in bm.edges])
for _ in range(3):
    a, c = edges[:, 0], edges[:, 1]
    grow = np.zeros_like(kill)
    grow[c[kill[a] & bunch_box[c]]] = True
    grow[a[kill[c] & bunch_box[a]]] = True
    kill |= grow
print("CUT bunch", int((kill & bunch_box).sum()), "pin", int(pin.sum()))
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(kill)[0]], context="VERTS")

# loose scraps (the pin's loose end among them)
bm.verts.ensure_lookup_table()
seen = np.zeros(len(bm.verts), bool); scraps = []
for v in bm.verts:
    if seen[v.index]: continue
    st = [v]; seen[v.index] = True; isl = [v]
    while st:
        q = st.pop()
        for e in q.link_edges:
            w = e.other_vert(q)
            if not seen[w.index]: seen[w.index] = True; st.append(w); isl.append(w)
    if len(isl) < 400: scraps += isl
bmesh.ops.delete(bm, geom=scraps, context="VERTS")
print("SCRAPS", len(scraps))

# close the holes the cut left (the sleeve where the bunch was; the knot where the pin went in)
def close_holes(bm, which, scale=1.0):
    """Cap each open loop that `which(x, y, z)` (its centre, in figure space at the sculpt's size) names.

    The cap is filled, given inside points and relaxed so it bellies like cloth instead of lying flat,
    and takes one texel of what is at its rim."""
    bm.edges.ensure_lookup_table()
    loops, used = [], set()
    for e in [e for e in bm.edges if e.is_boundary]:
        if e.index in used: continue
        st = [e]; used.add(e.index); grp = [e]
        while st:
            q = st.pop()
            for v in q.verts:
                for f in v.link_edges:
                    if f.is_boundary and f.index not in used:
                        used.add(f.index); st.append(f); grp.append(f)
        loops.append(grp)
    uvl = bm.loops.layers.uv[0]
    for grp in loops:
        pts = [(v.co.x / scale, v.co.z / scale, -v.co.y / scale) for e in grp for v in e.verts]
        c = [sum(p[k] for p in pts) / len(pts) for k in range(3)]
        label = which(*c)
        if not label: continue
        res = bmesh.ops.holes_fill(bm, edges=grp, sides=0)
        faces = bmesh.ops.triangulate(bm, faces=res["faces"], quad_method="BEAUTY", ngon_method="BEAUTY")["faces"]
        if not faces: continue
        for _ in range(2):
            es = list({e for f in faces for e in f.edges})
            sub = bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)
            faces = [f for f in {f for f in sub["geom"] if isinstance(f, bmesh.types.BMFace)} | set(faces) if f.is_valid]
        fs = set(faces)
        inner = list({v for f in faces for v in f.verts if not any(e.is_boundary for e in v.link_edges) and all(lf in fs for lf in v.link_faces)})
        rim = {v for f in faces for v in f.verts} - set(inner)
        for _ in range(30):
            bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        # the rim's most typical colour: of the texels just outside it, the one nearest their median
        cand = [lp[uvl].uv.copy() for v in rim for lp in v.link_loops if lp.face not in fs]
        src_uv = None
        if cand:
            cu = np.array([(c.x % 1, c.y % 1) for c in cand])
            cc = PX[np.clip((cu[:, 1] * PX.shape[0]).astype(int), 0, PX.shape[0] - 1), np.clip((cu[:, 0] * PX.shape[1]).astype(int), 0, PX.shape[1] - 1), :3]
            src_uv = cand[int(np.argmin(np.linalg.norm(cc - np.median(cc, 0), axis=1)))]
        for f in faces:
            for lp in f.loops:
                if src_uv is not None: lp[uvl].uv = src_uv
        print("HOLE", label, len(grp), "edges ->", len(faces), "faces")


close_holes(bm, lambda cx, cy, cz: "bunch" if (cx < -0.08 and 0.98 < cy < 1.45 and cz > -0.05) else "knot" if cy > 1.8 else None)
bm.to_mesh(me); bm.free()
me.update()

body.data.transform(Matrix.Scale(K, 4))

dec = body.modifiers.new("reduce", "DECIMATE")
dec.ratio = FACES / len(body.data.polygons)
dec.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="reduce")
for p in body.data.polygons:
    p.use_smooth = True
print("FACES", len(body.data.polygons), "VERTS", len(body.data.vertices))
me = body.data

# --- materials: the body, and the flower in his hand -------------------------------------------------
def material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    t = mat.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = img
    mat.node_tree.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.85
    return mat
me.materials.clear()
me.materials.append(material("hallakgungi"))
me.materials.append(material("bloom"))

vc, P, uv, lv = colours(me, img)
P = P / K  # back to the sculpt's own size for the boxes below
x, y, z = P[:, 0], P[:, 1], P[:, 2]
r, g, b = vc.T
lum = 0.3 * r + 0.59 * g + 0.11 * b
flower_box = (x > -0.05) & (x < 0.22) & (y > 1.27) & (y < 1.56) & (z > 0.14)
petal = flower_box & (lum > 0.62) & (y > 1.36)
bloom_v = petal
for p in me.polygons:
    if all(bloom_v[i] for i in p.vertices):
        p.material_index = 1
print("BLOOM", int(bloom_v.sum()))

# --- the face: a projection along the turned head, and which skin takes paint --------------------------
cam = bpy.data.objects.new("face", bpy.data.cameras.new("face"))
bpy.context.scene.collection.objects.link(cam)
cam.data.type = "ORTHO"
cam.data.ortho_scale = FACE["span"]
ya, pi, ro = (math.radians(FACE[k]) for k in ("yaw", "pitch", "roll"))
at = Vector((FACE["at"][0], 0.0, FACE["at"][1]))
# the camera stands where the face looks from: round toward his left by the yaw, and up by the pitch
cam.location = at + Vector((math.sin(ya) * math.cos(pi), -math.cos(ya) * math.cos(pi), math.sin(pi))) * 1.0
cam.rotation_euler = (math.radians(90) - pi, 0, ya)
bpy.context.view_layer.update()
cam.matrix_world = cam.matrix_world @ Matrix.Rotation(-ro, 4, "Z")
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view
scn = bpy.context.scene
scn.render.resolution_x = scn.render.resolution_y = 512
view = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
uvf = me.uv_layers.new(name="face")
mask = np.zeros(len(me.vertices))
why = {"out": 0, "back": 0, "low": 0, "layer": 0, "dark": 0}
bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
proj = np.zeros((len(me.vertices), 2))
for v in me.vertices:
    q = world_to_camera_view(scn, cam, v.co)
    proj[v.index] = (q.x, q.y)
    if not (-0.02 < q.x < 1.02 and -0.02 < q.y < 1.02):
        why["out"] += 1; continue
    if v.normal.dot(-view) < 0.2:
        why["back"] += 1; continue
    if v.co.z < 1.405:  # below the chin (at the stage's size) is collar and neck
        why["low"] += 1; continue
    # hair lies over skin: something dark with surface close behind it, along the view, is a lock on top
    # (light skin with surface behind it is an eyelid over the eye, and keeps its paint)
    c = vc[v.index]
    l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    if l < 0.3:
        hit = bvh.ray_cast(v.co + view * 0.0012, view, 0.014)
        if hit[0] is not None:
            why["layer"] += 1; continue
    if l < 0.12 and c[2] >= c[0] * 0.9:
        why["dark"] += 1; continue  # black hair or headband
    mask[v.index] = 1.0
# close small gaps (the painted lash lines are dark too), and drop specks
adj = [[] for _ in me.vertices]
for e in me.edges:
    a, c = e.vertices
    adj[a].append(c); adj[c].append(a)
inside = (proj[:, 0] > 0) & (proj[:, 0] < 1) & (proj[:, 1] > 0) & (proj[:, 1] < 1)
for _ in range(3):
    nm = mask.copy()
    for i in np.nonzero((mask == 0) & inside)[0]:
        if adj[i] and np.mean(mask[adj[i]]) >= 0.5: nm[i] = 1.0
    mask = nm
for _ in range(1):
    nm = mask.copy()
    for i in np.nonzero(mask > 0)[0]:
        if adj[i] and np.mean(mask[adj[i]]) < 0.25: nm[i] = 0.0
    mask = nm
# soften the edge over a few rings, so the paint fades out across triangles instead of stopping at one
for _ in range(3):
    nm = mask.copy()
    for i in np.nonzero(inside)[0]:
        if adj[i]: nm[i] = 0.5 * mask[i] + 0.5 * np.mean(mask[adj[i]])
    mask = nm
print("FACE skin", int((mask > 0.5).sum()), why)
for l in me.loops:
    uvf.data[l.index].uv = proj[l.vertex_index]
col = me.color_attributes.new("face", "BYTE_COLOR", "POINT")
for v in me.vertices:
    m = mask[v.index]
    col.data[v.index].color = (m, m, m, 1.0)
me.color_attributes.active_color = col
me.color_attributes.render_color_index = me.color_attributes.active_color_index
me.uv_layers.active = me.uv_layers[0]
me.uv_layers[0].active_render = True

if face_png:
    # the texture as the face's projection sees it, flat, for drawing the face to
    scn.camera = cam
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "FLAT"
    scn.display.shading.color_type = "TEXTURE"
    scn.render.film_transparent = True
    # the texture's own colours, untouched by a film look, so the paint matches the skin it lies on
    scn.view_settings.view_transform = "Standard"
    scn.view_settings.look = "None"
    scn.render.filepath = face_png
    bpy.ops.render.render(write_still=True)
    # and the mask, as the same camera sees it
    scn.display.shading.color_type = "VERTEX"
    scn.render.filepath = face_png.replace(".png", "-mask.png")
    bpy.ops.render.render(write_still=True)
    scn.display.shading.color_type = "TEXTURE"

# --- skeleton and skin ------------------------------------------------------------------------
# Heat weighting fails outright once the sculpt has been cut and capped, so the weights are found on
# an uncut copy (reduced the same way) and carried over to the cut one, surface to nearest surface.
bpy.ops.object.select_all(action="DESELECT")
bpy.ops.wm.obj_import(filepath=src)
donor = [o for o in bpy.context.selected_objects if o.type == "MESH"][0]
bpy.context.view_layer.objects.active = donor
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
donor.data.transform(Matrix.Scale(K, 4))
dd = donor.modifiers.new("reduce", "DECIMATE")
dd.ratio = FACES / len(donor.data.polygons)
dd.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="reduce")

arm_data = bpy.data.armatures.new("rig")
rig = bpy.data.objects.new("rig", arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = {}
for name, (parent, head, tail) in BONES.items():
    bn = arm_data.edit_bones.new(name)
    bn.head = bl(head)
    bn.tail = bl(tail if tail else BONES[FIRST_CHILD[name]][1])
    bn.roll = 0
    eb[name] = bn
for name, (parent, _, _) in BONES.items():
    if parent:
        eb[name].parent = eb[parent]
        eb[name].use_connect = False
bpy.ops.object.mode_set(mode="OBJECT")
eb = None
arm_data.bones["Root"].use_deform = False

bpy.ops.object.select_all(action="DESELECT")
donor.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")

for n in BONES:
    if n != "Root" and n not in body.vertex_groups:
        body.vertex_groups.new(name=n)
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
bpy.context.view_layer.objects.active = body
dt = body.modifiers.new("weights", "DATA_TRANSFER")
dt.object = donor
dt.use_vert_data = True
dt.data_types_verts = {"VGROUP_WEIGHTS"}
dt.vert_mapping = "POLYINTERP_NEAREST"
dt.layers_vgroup_select_src = "ALL"
dt.layers_vgroup_select_dst = "NAME"
bpy.ops.object.modifier_apply(modifier="weights")
bpy.data.objects.remove(donor)
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE")
me = body.data

groups = {gr.name for gr in body.vertex_groups}
cnt = {gr.name: 0 for gr in body.vertex_groups}
bare = 0
for v in me.vertices:
    if not v.groups: bare += 1
    for gg in v.groups:
        if gg.weight > 0.2: cnt[body.vertex_groups[gg.group].name] += 1
print("WEIGHTED", cnt, "BARE", bare)

VG = {gr.name: gr for gr in body.vertex_groups}
for n in BONES:
    if n != "Root" and n not in VG:
        VG[n] = body.vertex_groups.new(name=n)
idx = {gr.index: gr.name for gr in body.vertex_groups}


def weights(v):
    return {idx[gg.group]: gg.weight for gg in v.groups}


def assign(v, w):
    for gg in list(v.groups):
        body.vertex_groups[gg.group].remove([v.index])
    tot = sum(w.values()) or 1
    for n, a in w.items():
        if a > 1e-4:
            VG[n].add([v.index], a / tot, "REPLACE")


def smooth(e0, e1, t):
    t = min(1, max(0, (t - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def seg_dist(p, a, b):
    a = np.array(a); b = np.array(b); ab = b - a
    t = np.clip(np.dot(p - a, ab) / np.dot(ab, ab), 0, 1)
    return np.linalg.norm(p - (a + ab * t))


brown = (r > g) & (g > b) & (r - b > 0.06) & (lum < 0.45) & (lum > 0.06)
moved = {"basket": 0, "skirt": 0, "flower": 0}
for v in me.vertices:
    p = P[v.index]
    vx, vy, vz = p
    i = v.index
    # the basket and its handle ride the upper back
    if brown[i] and ((vx < -0.15 and 0.9 < vy < 1.45 and vz < 0.1) or (vx < 0.02 and 1.3 < vy < 1.62 and vz < 0.06 and vx < -0.05)):
        assign(v, {"spine_03": 1.0}); moved["basket"] += 1; continue
    # the flower in his right hand goes with the hand
    if flower_box[i]:
        assign(v, {"hand_r": 1.0}); moved["flower"] += 1; continue
    # the trunk under the arms keeps to the trunk: a raised arm takes the sleeve, not the side of the po
    if 0.99 <= vy < 1.32 and abs(vx) < 0.17:
        w = weights(v)
        arms = {n: a for n, a in w.items() if "arm" in n or "hand" in n or "clavicle" in n}
        if arms and not (vz > 0.12 and vx < 0.05):  # (not the right forearm across the chest)
            for n in arms: w[n] *= 0.25
            w["spine_02"] = w.get("spine_02", 0) + sum(arms.values()) * 0.75
            assign(v, w)
            moved["trunk"] = moved.get("trunk", 0) + 1
            continue
    # the skirt of the po: the hips, and the thighs only partly, fading in toward the hem
    if 0.36 < vy < 0.99:
        w = weights(v)
        arms = sum(a for n, a in w.items() if "arm" in n or "hand" in n)
        if arms > 0.3:
            continue
        # below the knee, the trouser leg itself (the skirt's hem flares well clear of it); above the
        # knee the trousers are hidden under the skirt and go with it
        legl = seg_dist(p, BONES["calf_l"][1], BONES["foot_l"][1])
        legr = seg_dist(p, BONES["calf_r"][1], BONES["foot_r"][1])
        if min(legl, legr) < 0.085 and vy < 0.5:
            continue
        f = smooth(0.99, 0.5, vy) * 0.7
        side = smooth(-0.1, 0.1, vx)
        assign(v, {"pelvis": 1 - f, "thigh_l": f * side, "thigh_r": f * (1 - side)})
        moved["skirt"] += 1
print("REWEIGHT", moved)

# --- the props: the basket on his back and the flower in his hand, cut free ----------------------
# They are cut out of the shell as meshes of their own, with no skin, so the stage can hang them on a
# bone (carried) or set them down; where they touched him the shell is closed with the cloth or skin
# around the hole.
nbr = [[] for _ in me.vertices]
for e in me.edges:
    a, c = e.vertices
    nbr[a].append(c); nbr[c].append(a)


def grow(sel, zone, rings):
    """`sel` widened by up to `rings` steps along edges, into `zone` only."""
    sel = sel.copy()
    front = list(np.nonzero(sel)[0])
    for _ in range(rings):
        nxt = []
        for i in front:
            for j in nbr[i]:
                if zone[j] and not sel[j]:
                    sel[j] = True; nxt.append(j)
        if not nxt: break
        front = nxt
    return sel


skin = (r > g * 1.12) & (r > b * 1.25) & (lum > 0.3) & ~(lum > 0.62)
basket_seed = brown & (((x < -0.15) & (y > 0.9) & (y < 1.45) & (z < 0.1)) | ((x < -0.05) & (y > 1.3) & (y < 1.62) & (z < 0.06)))
# straw: warm and unsaturated to tan, never the sage of the po; flood out from the seed over straw only
straw = (r > g * 1.01) & (g > b * 1.04) & (r - b > 0.04) & (lum > 0.05) & ((r - b) > 0.28 * r)  # (cream linen is warm too, but pale)
neck = (np.abs(x) < 0.055) & (y > 1.42) & (z > -0.06)
# (the handle's near side runs down over his chest, in front of the po, to the basket's rim)
handle_front = (x < -0.04) & (y > 0.9) & (z < 0.27) & ~skin
basket_zone = (((x < 0.16) & (y > 0.86) & (y < 1.68) & (z < 0.16)) | handle_front) & straw & ~neck
# (the near side of the handle meets the rim behind his arm, so it is seeded on its own: strongly brown)
basket_seed = basket_seed | (handle_front & (z > 0.1) & (r - b > 0.12) & (r > g * 1.15))
basket = grow(basket_seed, basket_zone, 200)
# and the weave's dark gaps and specks inside it
for _ in range(3):
    nw = basket.copy()
    for i in np.nonzero(~basket & (x < 0.16) & (y > 0.86) & (y < 1.68) & (z < 0.16))[0]:
        if nbr[i] and np.mean(basket[nbr[i]]) >= 0.6: nw[i] = True
    basket = nw
flower_seed = flower_box & ((lum > 0.55) | ((g > r) & (g > b * 1.15) & (lum > 0.35)))
flower = grow(flower_seed, flower_box & ~skin, 1) & ~basket
print("PROPS basket", int(basket.sum()), "flower", int(flower.sum()))
if os.environ.get("PROBE"):
    hf = handle_front & ~basket & (z > 0.1) & (x > -0.12)
    print("HF", int(hf.sum()), "z", np.percentile(z[hf], [5, 50, 95]) if hf.any() else None)
    for q in np.nonzero(hf)[0][::max(1, int(hf.sum()) // 12)]:
        print("  ", np.round(P[q], 3), np.round(vc[q], 2))

if os.environ.get("PROBE"):
    dbg = me.color_attributes.new("probe", "BYTE_COLOR", "POINT")
    for v in me.vertices:
        i = v.index
        c = vc[i]
        dbg.data[i].color = (1, 0.1, 0.1, 1) if basket[i] else (0.1, 0.3, 1, 1) if flower[i] else (c[0], c[1], c[2], 1)
    me.color_attributes.active_color = dbg
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "FLAT"
    scn.display.shading.color_type = "VERTEX"
    scn.view_settings.view_transform = "Standard"
    scn.render.film_transparent = False
    scn.render.resolution_x = 1200; scn.render.resolution_y = 1200
    c2 = bpy.data.objects.new("probecam", bpy.data.cameras.new("probecam"))
    scn.collection.objects.link(c2); scn.camera = c2
    c2.data.type = "ORTHO"; c2.data.ortho_scale = 0.9
    for nm, ang in (("front", 0), ("back", 180), ("right", -90), ("q", -40)):
        a = math.radians(ang)
        c2.location = (4 * math.sin(a), -4 * math.cos(a), 1.15)
        c2.rotation_euler = (math.radians(90), 0, a)
        scn.render.filepath = os.environ["PROBE"] + f"-{nm}.png"
        bpy.ops.render.render(write_still=True)
    sys.exit(0)

pa = me.attributes.new("prop", "INT", "POINT")
pa.data.foreach_set("value", np.where(basket, 1, np.where(flower, 2, 0)).astype(np.int32))
parts = []
for code, name in ((1, "basket"), (2, "flower")):
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    pv = np.zeros(len(body.data.vertices), np.int32)
    body.data.attributes["prop"].data.foreach_get("value", pv)
    bpy.ops.object.mode_set(mode="EDIT")
    ebm = bmesh.from_edit_mesh(body.data)
    ebm.select_mode = {"VERT"}
    ebm.verts.ensure_lookup_table()
    for v in ebm.verts:
        v.select_set(bool(pv[v.index] == code))
    ebm.select_flush(True)
    bmesh.update_edit_mesh(body.data)
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    part = [o for o in bpy.context.selected_objects if o is not body][0]
    part.name = part.data.name = name
    part.modifiers.clear()
    part.vertex_groups.clear()
    mw = part.matrix_world.copy()
    part.parent = None
    part.matrix_world = mw
    part.data.attributes.remove(part.data.attributes["prop"])
    # where it lay against him it is open: close it, so it reads whole when set down
    pbm = bmesh.new(); pbm.from_mesh(part.data)
    close_holes(pbm, lambda cx, cy, cz, n=name: n, scale=K)
    pbm.to_mesh(part.data); pbm.free()
    parts.append(part)
    print("PART", name, len(part.data.vertices))
body.data.attributes.remove(body.data.attributes["prop"])
# and he is closed where they lay against him: the back of the po under the basket, the fist round the stem
bbm = bmesh.new(); bbm.from_mesh(body.data)
close_holes(bbm, lambda cx, cy, cz: "under basket" if (cx < 0.16 and 0.86 < cy < 1.68 and cz < 0.27 and not (cz > 0.14 and cx > -0.05))
            else "fist" if (-0.08 < cx < 0.24 and 1.2 < cy < 1.6 and cz > 0.12) else None, scale=K)
bbm.to_mesh(body.data); bbm.free()
body.data.update()
me = body.data

if pose_png:
    pb = rig.pose.bones
    def turn(n, x=0, y=0, z=0):
        pb[n].rotation_mode = "XYZ"
        pb[n].rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    turn("Head", 0, 25, 0)
    turn("upperarm_l", -50, 0, 0)
    turn("thigh_l", -35, 0, 0)
    turn("calf_l", 40, 0, 0)
    turn("thigh_r", 20, 0, 0)
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "TEXTURE"
    scn.render.film_transparent = False
    scn.render.resolution_x = 1400
    scn.render.resolution_y = 1000
    c2 = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scn.collection.objects.link(c2)
    scn.camera = c2
    c2.data.type = "ORTHO"
    c2.data.ortho_scale = 1.9
    for nm, ang in (("front", 0), ("side", 90)):
        a = math.radians(ang)
        c2.location = (4 * math.sin(a), -4 * math.cos(a), 0.86)
        c2.rotation_euler = (math.radians(90), 0, a)
        scn.render.filepath = pose_png.replace(".png", f"-{nm}.png")
        bpy.ops.render.render(write_still=True)
    for n in pb:
        n.rotation_euler = (0, 0, 0)

bpy.data.objects.remove(cam)
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
for part in parts:
    part.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                          export_animations=False, export_morph=False, export_image_format="JPEG", export_jpeg_quality=88,
                          export_texcoords=True, export_normals=True, export_apply=False,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False)
print("WROTE", out)
