"""
Put another body on Hallakgungi's skeleton, as a body the tailor can dress in place of the MakeHuman boy.

    Blender -b --python scripts/blender/transfer-body.py -- static/models/cast/hallakgungi-boy.glb <body> <skin> <out.glb>

Two sources (SOURCE=kit, the default, or SOURCE=hall):

- kit: Quaternius's Universal Base Character (CC0, quaternius.com): <body> is Superhero_Male_FullBody.gltf
  and <skin> its light skin texture. The free kit has only the "Superhero" bodies, in a T-pose. Each bone
  is also thinned to the boy's girth (from the two meshes, bone by bone), so its anatomy, hands and feet
  are Quaternius's and its proportions are his. The kit paints shorts on the skin: they are turned plain
  white, as his underwear.
- hall: a body of the hall of bodies (static/models/mh/man.glb, MakeHuman by make-hall-human.py): <skin> is
  `-`. The file's build and height shapes are mixed first (SHAPES, e.g. "youth=1,tall=0.21": MakeHuman's
  young man, about sixteen, brought to 1.60 m), with the joints the file keeps for each shape. Its girth is
  its own. The file carries no skin picture (the hall paints its bodies as it builds them), so one is
  painted here: the skin tone, and white underwear drawn by height on the body, with a soft edge.

Either way each bone of the body is moved onto the matching joint of the boy's rest stance, turned to point
where his bone points (the hand also turned so the knuckles lie the same way) and stretched to his bone's
length; the body's own weights blend those moves, and bind it to his skeleton. The skin is warmed to the
tone under the sculpt's chin. The feet, and the shins inside the boots, are cut away.

The output is a "boy" file like the input: `skin` (head and hands), `body` (the rest) and the boy's own
hair, headband, shoes and flower, so tailor-human.py can take it as its first argument.
"""
import bpy
import bmesh
import json
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:]
boy_glb, q_gltf, skin_png, out = argv[:4]
SOURCE = os.environ.get("SOURCE", "kit")
SHAPES = {k: float(v) for k, v in (kv.split("=") for kv in os.environ.get("SHAPES", "").split(",") if kv)}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=boy_glb)
O = bpy.data.objects
rig = O["Human.rig"]
MW = rig.matrix_world
BN = [b.name for b in rig.data.bones]
BI = {n: i for i, n in enumerate(BN)}

before = set(O)
bpy.ops.import_scene.gltf(filepath=q_gltf)
new = [o for o in O if o not in before]
qarm = next(o for o in new if o.type == "ARMATURE")
qbody = max((o for o in new if o.type == "MESH"), key=lambda o: len(o.data.vertices))
for o in new:
    if o not in (qarm, qbody):
        O.remove(o, do_unlink=True)
QW = qarm.matrix_world.copy()

if SHAPES:
    # mix the file's shapes into the mesh, and its joints with them (kept per shape as glTF extras)
    keys = qbody.data.shape_keys.key_blocks
    n_ = len(qbody.data.vertices)
    base = np.empty(n_ * 3)
    keys["Basis"].data.foreach_get("co", base)
    mix = base.copy()
    for k, w in SHAPES.items():
        kc = np.empty(n_ * 3)
        keys[k].data.foreach_get("co", kc)
        mix += w * (kc - base)
    for kb in list(keys)[::-1]:
        qbody.shape_key_remove(kb)
    qbody.data.vertices.foreach_set("co", mix)
    qbody.data.update()
    mh = json.loads(qarm["mh"])
    JM = mh["joints"]["mid"]
    MIXJ = {}
    for n in JM:
        j = np.array(JM[n], float)
        for k, w in SHAPES.items():
            j = j + w * (np.array(mh["joints"][k][n], float) - np.array(JM[n], float))
        MIXJ[n] = Vector((j[0], -j[2], j[1]))          # glTF's y up to Blender's z up
    st = mh["stature"]
    print("STATURE", round(st["mid"] + sum(w * (st[k] - st["mid"]) for k, w in SHAPES.items()), 3))
else:
    MIXJ = None

# the leaf bones of the kit have no match in his skeleton: their weight goes to the bone above
RENAME = {"root": "Root"}
for b in qarm.data.bones:
    if "_leaf" in b.name:
        RENAME[b.name] = b.parent.name


def world_bones(arm, joints=None):
    M = arm.matrix_world
    out_ = {}
    for b in arm.data.bones:
        h, t = M @ b.head_local, M @ b.tail_local
        if joints and b.name in joints:
            h2 = joints[b.name]          # the shape's joint (the file's own rest is its middle shape)
            t, h = h2 + (t - h), h2
        out_[b.name] = (h, t, b)
    return out_


BB = world_bones(rig)
QB = world_bones(qarm, MIXJ)


def aim(bones, n):
    """Where bone n points: at its one child's joint, else along itself."""
    h, t, b = bones[n]
    kids = [c for c in b.children if "_leaf" not in c.name] or list(b.children)
    pick = {"hand_l": "middle_01_l", "hand_r": "middle_01_r", "spine_03": "neck_01", "pelvis": "spine_01"}
    if n in pick:
        return bones[pick[n]][0] - h
    if len(kids) == 1:
        return bones[kids[0].name][0] - h
    return t - h


# --- girth: how far each bone's own flesh lies from it, in both meshes ---------------------------------------
def mesh_np(o):
    a = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get("co", a)
    M = np.array(o.matrix_world)
    P = a.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    names = {vg.index: vg.name for vg in o.vertex_groups}
    W = {}
    for v in o.data.vertices:
        for e in v.groups:
            nm = RENAME.get(names[e.group], names[e.group])
            if e.weight > 0.6:
                W.setdefault(nm, []).append(v.index)
    return P, W


def radius(P, idx, h, t):
    if len(idx) < 12:
        return None
    h, t = np.array(h), np.array(t)
    d = t - h
    L = np.linalg.norm(d)
    if L < 1e-6:
        return None
    d /= L
    X = P[idx] - h
    along = X @ d
    keep = (along > -0.1 * L) & (along < 1.1 * L)
    if keep.sum() < 8:
        return None
    perp = X[keep] - np.outer(along[keep], d)
    return float(np.median(np.linalg.norm(perp, axis=1)))


Pq, Wq = mesh_np(qbody)
boy_parts = [O["skin"], O["body"]]
Pb_list, Wb = [], {}
off = 0
for o in boy_parts:
    P_, W_ = mesh_np(o)
    Pb_list.append(P_)
    for k, v in W_.items():
        Wb.setdefault(k, []).extend([i + off for i in v])
    off += len(P_)
Pb = np.concatenate(Pb_list)

GIRTH = {}
for n in (BN if SOURCE == "kit" else []):
    if n not in QB:
        continue
    qh = QB[n][0]
    bh = BB[n][0]
    rq = radius(Pq, Wq.get(n, []), qh, qh + aim(QB, n))
    rb = radius(Pb, Wb.get(n, []), bh, bh + aim(BB, n))
    if rq and rb:
        GIRTH[n] = float(np.clip(rb / rq, 0.55, 1.15))
# the trunk's bones are short and their flesh overlaps: even them out along the spine
CHAIN = ["pelvis", "spine_01", "spine_02", "spine_03"]
if all(n in GIRTH for n in CHAIN):
    g0 = [GIRTH[n] for n in CHAIN]
    for i, n in enumerate(CHAIN):
        GIRTH[n] = float(np.mean(g0[max(0, i - 1):i + 2]))
print("GIRTH", {k: round(v, 2) for k, v in GIRTH.items()})

# --- carry the kit's body onto his rest stance, bone by bone ---------------------------------------------------
# Each bone gets its own affine map: from its joint in the kit to his, turned onto his bone's line (each
# turn built on its parent's, so nothing twists), stretched along that line to his length and thinned
# across it to his girth. The body's own weights blend the maps. (The bones' axes as the importer makes
# them are not used: they need not lie along the limb.)
def knuckles(bones, s):
    return bones[f"index_01_{s}"][0] - bones[f"pinky_01_{s}"][0]


def order(b):
    out_ = [b]
    for c in b.children:
        out_ += order(c)
    return out_


ROT, DEF = {}, {}
ROOTS = [b for b in qarm.data.bones if b.parent is None]
for b in [x for r in ROOTS for x in order(r)]:
    n = b.name
    parent = b.parent.name if b.parent else None
    Rp = ROT.get(parent, Matrix.Identity(3))
    if b.parent is None or n not in BB:
        ROT[n] = Rp
        continue
    if n == "Head":
        # the head keeps the neck's bearing (its own line in the kit is not one we can read)
        R = Rp
        u = np.array([0.0, 0.0, 1.0])
        s_len = g = GIRTH.get("neck_01", 1.0)
        if SOURCE != "kit":
            # its own head on his neck: moved and turned, its size its own
            s_len = g = 1.0
    else:
        qv = aim(QB, n)
        bv = aim(BB, n)
        R = (Rp @ qv).rotation_difference(bv).to_matrix() @ Rp
        if n.startswith("hand_"):
            s = n[-1]
            kq = R @ knuckles(QB, s)
            kb = knuckles(BB, s)
            ax = bv.normalized()
            kq_ = (kq - ax * kq.dot(ax)).normalized()
            kb_ = (kb - ax * kb.dot(ax)).normalized()
            ang = math.atan2(ax.dot(kq_.cross(kb_)), kq_.dot(kb_))
            R = Matrix.Rotation(ang, 3, ax) @ R
        u = np.array(qv.normalized())
        s_len = bv.length / max(qv.length, 1e-6)
        g = (GIRTH.get(n) or GIRTH.get(parent) or s_len) if SOURCE == "kit" else 1.0
    ROT[n] = R
    Lm = np.array(R) @ (g * np.eye(3) + (s_len - g) * np.outer(u, u))
    DEF[n] = (Lm, np.array(BB[n][0]) - Lm @ np.array(QB[n][0]))

groups = [RENAME.get(vg.name, vg.name) for vg in qbody.vertex_groups]
wts = [[(groups[e.group], e.weight) for e in v.groups] for v in qbody.data.vertices]
K = list(DEF)
KI = {k: i for i, k in enumerate(K)}
Wk = np.zeros((len(Pq), len(K)))
for i, ws in enumerate(wts):
    for g_, w in ws:
        Wk[i, KI.get(g_, KI["pelvis"])] += w
Wk /= np.maximum(Wk.sum(1, keepdims=True), 1e-9)
Pn = np.zeros_like(Pq)
for k, (Lm, t) in DEF.items():
    w = Wk[:, KI[k]]
    if w.any():
        Pn += w[:, None] * (Pq @ Lm.T + t)
print("BODY spans", Pn.min(0).round(3), Pn.max(0).round(3))

me = qbody.data.copy()
me.vertices.foreach_set("co", Pn.ravel())
for a_ in [a_.name for a_ in me.attributes if "normal" in a_.name]:
    me.attributes.remove(me.attributes[a_])
# the kit's colour masks and second UV set are not ours (the stage reads a second set as a painted face)
for a_ in list(me.color_attributes):
    me.color_attributes.remove(a_)
while len(me.uv_layers) > 1:
    me.uv_layers.remove(me.uv_layers[-1])
me.update()
mats = list(qbody.data.materials)
O.remove(qbody, do_unlink=True)
O.remove(qarm, do_unlink=True)

body = bpy.data.objects.new("qbody", me)
bpy.context.scene.collection.objects.link(body)
body.vertex_groups.clear()
VG = {}
for i, ws in enumerate(wts):
    acc = {}
    for g, w in ws:
        g = RENAME.get(g, g)
        if g in BI:
            acc[g] = acc.get(g, 0) + w
    for g, w in acc.items():
        if g not in VG:
            VG[g] = body.vertex_groups.new(name=g)
        VG[g].add([i], w, "REPLACE")

# --- skin: lighter, warmer, the tone under the sculpt's chin -------------------------------------------------
TONE = np.array([0.85, 0.66, 0.55])          # sRGB, as tailor-human.py's neck
LINEN = np.array([0.88, 0.86, 0.81])
J = {n: np.array(BB[n][0][:]) for n in BN}
if SOURCE == "kit":
    img = bpy.data.images.load(skin_png)
    px = np.array(img.pixels[:], np.float32).reshape(-1, 4)
    # The kit paints shorts on the skin (white, with blue bands): they become plain white cloth, and only
    # the skin is warmed.
    c_ = px[:, :3]
    sat = c_.max(1) - c_.min(1)
    cloth = (c_[:, 2] >= c_[:, 0] - 0.02) | ((sat < 0.1) & (c_.mean(1) > 0.55))
    print("TEXTURE cloth share %.3f" % cloth.mean())
    med = np.median(c_[~cloth & (px[:, 3] > 0.5)], 0)
    c_[:] = np.clip(c_ * (TONE / np.maximum(med, 1e-3)), 0, 1)
    shade = np.clip(px[cloth, :3].mean(1, keepdims=True) / 0.9, 0.75, 1.0)
    c_[cloth] = LINEN * shade
    img.pixels[:] = px.ravel()
else:
    # Paint the skin's picture: every texel is found on the body (its triangle's corners blended), and
    # the underwear is drawn by height there: from a little below the navel to the upper thigh, the leg
    # openings rising toward the hips, never on the arms that hang beside it.
    R_ = 1024
    me.calc_loop_triangles()
    uvl = np.empty(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get("uv", uvl)
    uvl = uvl.reshape(-1, 2)
    tri_l = np.array([t.loops[:] for t in me.loop_triangles])
    tri_v = np.array([t.vertices[:] for t in me.loop_triangles])
    tri_m = np.array([t.material_index for t in me.loop_triangles])
    arm_n = [n for n in BN if n.startswith(("upperarm", "lowerarm", "hand_", "index", "middle", "ring", "pinky", "thumb"))]
    armw_v = np.zeros(len(Pn))
    for i, ws in enumerate(wts):
        for g_, w in ws:
            if RENAME.get(g_, g_) in arm_n:
                armw_v[i] += w
    POS = np.zeros((R_, R_, 3), np.float32)
    ARMW = np.zeros((R_, R_), np.float32)
    HIT = np.zeros((R_, R_), bool)
    for t in np.nonzero(tri_m == 0)[0]:
        uv = uvl[tri_l[t]] * R_ - 0.5
        x0, y0 = np.floor(uv.min(0)).astype(int)
        x1, y1 = np.ceil(uv.max(0)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0)
        x1, y1 = min(x1, R_ - 1), min(y1, R_ - 1)
        if x1 < x0 or y1 < y0:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        a_, b_, c_ = uv
        den = (b_[1] - c_[1]) * (a_[0] - c_[0]) + (c_[0] - b_[0]) * (a_[1] - c_[1])
        if abs(den) < 1e-12:
            continue
        l1 = ((b_[1] - c_[1]) * (xs - c_[0]) + (c_[0] - b_[0]) * (ys - c_[1])) / den
        l2 = ((c_[1] - a_[1]) * (xs - c_[0]) + (a_[0] - c_[0]) * (ys - c_[1])) / den
        l3 = 1 - l1 - l2
        inside = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
        if not inside.any():
            continue
        L = np.stack([l1, l2, l3], -1)[inside]
        vs = tri_v[t]
        POS[ys[inside], xs[inside]] = L @ Pn[vs]
        ARMW[ys[inside], xs[inside]] = L @ armw_v[vs]
        HIT[ys[inside], xs[inside]] = True
    z = POS[..., 2]
    side = np.clip(np.abs(POS[..., 0] - J["pelvis"][0]) / 0.13, 0, 1)
    low = J["pelvis"][2] - 0.13 + 0.05 * side ** 2
    top = J["pelvis"][2] + 0.06
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    wear = sm(low - 0.003, low + 0.003, z) * (1 - sm(top - 0.003, top + 0.003, z)) * (1 - sm(0.3, 0.6, ARMW)) * HIT
    col = TONE[None, None, :] * (1 - wear[..., None]) + LINEN[None, None, :] * wear[..., None]
    # spill each painted texel into the empty ones round it, so no seam shows the background
    filled = HIT.copy()
    for _ in range(6):
        acc = np.zeros_like(col)
        cnt = np.zeros(filled.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            acc += np.roll(np.roll(col * filled[..., None], dy, 0), dx, 1)
            cnt += np.roll(np.roll(filled, dy, 0), dx, 1)
        grow = ~filled & (cnt > 0)
        col[grow] = acc[grow] / cnt[grow][:, None]
        filled |= grow
    col[~filled] = TONE
    print("PAINTED texels %d, underwear %d" % (HIT.sum(), (wear > 0.5).sum()))
    img = bpy.data.images.new("hallakgungi-skin", R_, R_)
    px = np.ones((R_, R_, 4), np.float32)
    px[..., :3] = col     # image pixels are stored as the colour space says (sRGB for a new byte image)
    img.pixels[:] = px.ravel()
    mats[0].use_nodes = True
    nt = mats[0].node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.6
img.name = "hallakgungi-skin"
img.pack()
skin_mat = mats[0]
skin_mat.name = "skin-q" if SOURCE == "kit" else "skin-hall"
for nd in skin_mat.node_tree.nodes:
    if SOURCE == "kit" and nd.type == "TEX_IMAGE" and nd.image and "Dark" in nd.image.name:
        nd.image = img
    # the kit's normal map carves a grown hero's muscles: he is a boy, so it is kept faint
    if nd.type == "NORMAL_MAP":
        nd.inputs["Strength"].default_value = 0.35

if SOURCE == "kit":
    me.materials.clear()
    me.materials.append(skin_mat)

# --- cut into skin (head and hands) and body ----------------------------------------------------------------------
P = np.array([v.co[:] for v in me.vertices])
W = np.zeros((len(P), len(BN)))
for i, ws in enumerate(wts):
    for g, w in ws:
        g = RENAME.get(g, g)
        if g in BI:
            W[i, BI[g]] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
HAND = [n for n in BN if n.startswith(("hand_", "index", "middle", "ring", "pinky", "thumb"))]
handw = W[:, [BI[n] for n in HAND]].sum(1)
NECKZ = J["neck_01"][2]
headv = P[:, 2] > NECKZ + 0.025
handv = handw > 0.3
for p_ in me.polygons:
    p_.use_smooth = True


def split(src, fmask, name):
    o = src.copy()
    o.data = src.data.copy()
    o.name = o.data.name = name
    bpy.context.scene.collection.objects.link(o)
    b2 = bmesh.new()
    b2.from_mesh(o.data)
    b2.faces.ensure_lookup_table()
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if not fmask[f.index]], context="FACES")
    bmesh.ops.delete(b2, geom=[v for v in b2.verts if not v.link_faces], context="VERTS")
    b2.to_mesh(o.data)
    b2.free()
    return o


# the feet stay in his boots always, and the kit's are longer than the boots: they go
footw = W[:, [BI[n] for n in ("foot_l", "foot_r", "ball_l", "ball_r")]].sum(1)
boot_top = float(np.percentile(np.array([(O["shoes"].matrix_world @ v.co).z for v in O["shoes"].data.vertices]), 99))
foot_f = np.array([bool((footw[list(p_.vertices)] > 0.5).all() or (P[list(p_.vertices), 2] < boot_top - 0.035).all()) for p_ in me.polygons])
skin_f = np.array([bool((headv[list(p_.vertices)]).all() or (handv[list(p_.vertices)]).all()) for p_ in me.polygons])
for n in ("skin", "body"):
    O.remove(O[n], do_unlink=True)
skin = split(body, skin_f, "skin")
body2 = split(body, ~skin_f & ~foot_f, "body")
O.remove(body, do_unlink=True)
for o in (skin, body2):
    o.parent = rig
    o.matrix_parent_inverse = MW.inverted()
    o.modifiers.new("rig", "ARMATURE").object = rig
    print("PART", o.name, len(o.data.vertices), [m.name for m in o.data.materials])

keep = [skin, body2] + [O[n] for n in ("hair", "headband", "shoes", "flower", "po", "inner", "baji") if n in O]
for o in list(O):
    if o.type == "MESH" and o not in keep:
        O.remove(o, do_unlink=True)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in keep:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                          export_animations=False, export_morph=False, export_image_format="JPEG", export_jpeg_quality=92,
                          export_texcoords=True, export_normals=True, export_apply=False,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False)
print("WROTE", out)
