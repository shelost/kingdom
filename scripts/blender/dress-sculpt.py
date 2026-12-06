"""
Dress the sculpt of Hallakgungi in layers: a body, and his clothes over it, each a mesh of its own.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/dress-sculpt.py -- \
        static/models/cast/hallakgungi-sculpt.glb scripts/blender/hallakgungi.glb <out.glb> [--probe <out.png>]

The sculpt (rig-sculpt.py) is one fused shell: skin, po, trousers and shoes are a single surface, so
a raised arm drags the side of the robe with it, and nothing is under the cloth. Here it becomes:

- the body: the MakeHuman boy made for him (make-cast-human.py, CC0 assets), fitted bone by bone to
  the sculpt's skeleton, with his own jointed hands, in white underwear (속바지): the skin the clothes
  cover is no longer the clothes;
- the head: the sculpt's own, face, hair and topknot, cut at the collar (it keeps the face the stage
  paints on);
- the white inner robe (속포): a new garment cut on the body, under the po, to below the knee;
- the po, the trousers (baji) and the shoes: the sculpt's own surfaces, cut apart by colour and
  place, so each keeps its painted look;
- the headband: a new band of black cloth over the painted one, with its ties at the back.

Every garment takes its weights from the body under it (nearest surface), the way clothing is rigged
for games; the skirts of the robes follow the hips more than the legs, so a step swings them. One
skeleton, the sculpt's, drives everything, so the stage's moves, clips, face and props are unchanged.

Blender space: Z up, X his left, -Y forward (figure space x = X, y = Z, z = -Y).
"""
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:]
sculpt_glb, body_glb, out = argv[:3]
probe_png = argv[argv.index("--probe") + 1] if "--probe" in argv else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sculpt_glb)
bpy.ops.import_scene.gltf(filepath=body_glb)
O = bpy.data.objects
rig = O["rig"]
shell = O["hallakgungi"]
flower = O.get("flower")
human = O["Human"]
hrig = O["Human.rig"]
for o in list(O):
    if o.name.startswith("Icosphere") or o.name == "basket":
        O.remove(o, do_unlink=True)


def frames(arm):
    M = arm.matrix_world
    return {b.name: (np.array(M @ b.head_local), np.array(M @ b.tail_local), b.parent.name if b.parent else None) for b in arm.data.bones}


S = frames(rig)
H = frames(hrig)
TO_SCULPT = {"head": "Head"}

# --- the body, fitted bone by bone ------------------------------------------------------------------
# Each of the body's bones is carried onto the sculpt's: its joint onto the sculpt's joint, its line
# onto the sculpt's line, stretched along its length to the sculpt's and a little in girth (the
# body must lie inside the sculpt's clothes, so it is kept a little slighter than the boy as made). A bone the sculpt lacks (a finger) goes with
# its parent. The skin follows its bones by its own weights.
GIRTH = 0.98


def rot_between(a, b):
    return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())


aff = {}


def affine(n):
    if n in aff:
        return aff[n]
    s = TO_SCULPT.get(n, n)
    hm, tm, parent = H[n]
    if s in S and s != "Root":
        hs, ts, _ = S[s]
        dm = tm - hm
        ds = ts - hs
        lm, ls = np.linalg.norm(dm), np.linalg.norm(ds)
        dm, ds = dm / lm, ds / ls
        r = ls / lm
        # a hand, a foot or the head keeps its shape: the sculpt's bone for it is not drawn to the same end
        if s.startswith(("hand_", "ball_", "foot_")) or s == "Head":
            r = GIRTH
        Sc = GIRTH * np.eye(3) + (r - GIRTH) * np.outer(dm, dm)
        A = rot_between(dm, ds) @ Sc
        aff[n] = (A, hs - A @ hm)
    elif parent:
        aff[n] = affine(parent)
    else:
        aff[n] = (np.eye(3), np.zeros(3))
    return aff[n]


bpy.context.view_layer.objects.active = human
human.modifiers.clear()
mw = np.array(human.matrix_world)
human.parent = None
human.matrix_world = Matrix.Identity(4)
me = human.data
if me.shape_keys:
    human.shape_key_clear()
nv = len(me.vertices)
co = np.empty(nv * 3)
me.vertices.foreach_get("co", co)
co = co.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]
names = [g.name for g in human.vertex_groups]
W = np.zeros((nv, len(names)))
for v in me.vertices:
    for g in v.groups:
        W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
new = np.zeros_like(co)
for j, n in enumerate(names):
    A, t = affine(n)
    new += W[:, j:j + 1] * (co @ A.T + t)
unweighted = W.sum(1) < 1e-6
new[unweighted] = co[unweighted]
me.vertices.foreach_set("co", new.ravel())
me.update()

# the weights: the sculpt's names, the fingers folded into the hand
groups = {g.name: g for g in human.vertex_groups}
if "head" in groups:
    groups["head"].name = "Head"
for side in ("l", "r"):
    hand = human.vertex_groups[f"hand_{side}"]
    for g in [g for g in human.vertex_groups if g.name.split("_")[0] in ("thumb", "index", "middle", "ring", "pinky") and g.name.endswith(side)]:
        for v in me.vertices:
            for e in v.groups:
                if e.group == g.index and e.weight > 0:
                    hand.add([v.index], e.weight, "ADD")
        human.vertex_groups.remove(g)
if "Root" in human.vertex_groups:
    human.vertex_groups.remove(human.vertex_groups["Root"])
bpy.data.objects.remove(hrig, do_unlink=True)

# --- where things are ---------------------------------------------------------------------------------
def head_of(n):
    return S[n][0]


NECK = head_of("neck_01")
CUT = NECK[2] + 0.035                      # the head is cut above the collar
ANKLE = head_of("foot_l")[2] + 0.04
CROTCH = head_of("thigh_l")[2] - 0.07
WAIST = head_of("spine_01")[2] + 0.02
KNEE = head_of("calf_l")[2]
PELVIS = head_of("pelvis")
ARM_BONES = ("clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r")


def hexcol(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def flat(name, rgb, rough=0.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*[c ** 2.2 for c in rgb], 1)
    p.inputs["Roughness"].default_value = rough
    m.use_backface_culling = False
    m.diffuse_color = (*[c ** 2.2 for c in rgb], 1)
    return m


def dup(obj, name):
    o = obj.copy()
    o.data = obj.data.copy()
    o.name = name
    o.data.name = name
    bpy.context.scene.collection.objects.link(o)
    return o


def verts_np(o):
    n = len(o.data.vertices)
    a = np.empty(n * 3)
    o.data.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def keep(o, mask):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not mask[v.index]], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()


def weights_np(o, names):
    idx = {o.vertex_groups[n].index: k for k, n in enumerate(names) if n in o.vertex_groups}
    W = np.zeros((len(o.data.vertices), len(names)))
    for v in o.data.vertices:
        for e in v.groups:
            if e.group in idx:
                W[v.index, idx[e.group]] = e.weight
    return W


def arm_weight(o):
    return weights_np(o, ARM_BONES).sum(1)


# the body under the sculpt, parented to its skeleton
human.parent = rig
human.matrix_parent_inverse = rig.matrix_world.inverted()
mod = human.modifiers.new("rig", "ARMATURE")
mod.object = rig

# --- the sculpt cut into pieces ---------------------------------------------------------------------------
def vertex_colours(obj):
    m = obj.data
    img = None
    for mat in m.materials:
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                img = node.image
    w, h = img.size
    px = np.array(img.pixels[:]).reshape(h, w, 4)
    nl = len(m.loops)
    uv = np.zeros(nl * 2)
    m.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    vi = np.zeros(nl, dtype=np.int64)
    m.loops.foreach_get("vertex_index", vi)
    xs = np.clip((uv[:, 0] % 1) * w, 0, w - 1).astype(int)
    ys = np.clip((uv[:, 1] % 1) * h, 0, h - 1).astype(int)
    lc = px[ys, xs, :3]
    out = np.zeros((len(m.vertices), 3))
    cnt = np.zeros(len(m.vertices))
    np.add.at(out, vi, lc)
    np.add.at(cnt, vi, 1)
    return out / np.maximum(cnt, 1)[:, None]


sm = shell.data
sn = len(sm.vertices)
sco = verts_np(shell) @ np.array(shell.matrix_world)[:3, :3].T + np.array(shell.matrix_world)[:3, 3]
col = vertex_colours(shell)
r, g, b = col[:, 0], col[:, 1], col[:, 2]
lum = 0.3 * r + 0.59 * g + 0.11 * b
mx = col.max(1)
sat = (mx - col.min(1)) / np.maximum(mx, 1e-6)
skin = (r > g * 1.12) & (r > b * 1.25) & (lum > 0.3)
X, Z = sco[:, 0], sco[:, 2]


def seg_dist(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)


def hand_dist(p):
    d = np.full(len(p), 9.0)
    for side in ("l", "r"):
        h0, h1 = S[f"hand_{side}"][0], S[f"hand_{side}"][1]
        a = h0
        bb = h1 + (h1 - h0) * 0.4
        d = np.minimum(d, seg_dist(p, a, bb))
    return d


hd = hand_dist(sco)
hands = (hd < 0.065) & skin
head = (Z > CUT) | ((Z > NECK[2] - 0.06) & skin & (np.abs(X) < 0.08))
teal = (g > r * 1.1) & (b > r * 1.02)
shoes = (Z < 0.3) & ~teal & (Z < ANKLE + 0.16)
trouser = (~head) & (~shoes) & (Z < KNEE + 0.2) & teal & (lum < 0.45)
arm_d = np.full(sn, 9.0)
for side in ("l", "r"):
    arm_d = np.minimum(arm_d, seg_dist(sco, S[f"lowerarm_{side}"][0], S[f"hand_{side}"][0]))
collar = (Z > NECK[2] - 0.13) & (np.abs(X) < 0.13)
cream = (lum > 0.55) & (sat < 0.24) & ~head & ~skin & ((arm_d < 0.13) | collar)
cuff = (hd < 0.12) & (lum < 0.3) & ~skin & ~head
PO, HEAD, BAJI, SHOE, HAND, INNER = 0, 1, 2, 3, 4, 5
region = np.full(sn, PO)
region[trouser] = BAJI
region[shoes] = SHOE
region[cream | cuff] = INNER
region[head] = HEAD
region[hands] = HAND

# a few passes of the commonest label among neighbours, so the cut follows seams and not specks
ev = np.empty(len(sm.edges) * 2, dtype=np.int64)
sm.edges.foreach_get("vertices", ev)
ev = ev.reshape(-1, 2)
for _ in range(8):
    votes = np.zeros((sn, 6))
    np.add.at(votes, (ev[:, 0], region[ev[:, 1]]), 1)
    np.add.at(votes, (ev[:, 1], region[ev[:, 0]]), 1)
    votes[np.arange(sn), region] += 1.5
    region = votes.argmax(1)
region[(Z > CUT + 0.04)] = HEAD
print("PIECES", {k: int((region == k).sum()) for k in range(6)})

# the chronicle's palette (hallakgungi.ts): skin, the white of the inner robe, the trousers' teal
skin_rgb = hexcol("#ebc3a2")
baji_rgb = hexcol("#2e5149")
cream_rgb = hexcol("#e6dfcf")


def sculpt_piece(label, name, face=False):
    o = dup(shell, name)
    keep(o, region == label)
    if not face:
        m = o.data
        while len(m.uv_layers) > 1:
            m.uv_layers.remove(m.uv_layers[1])
        for c in list(m.color_attributes):
            m.color_attributes.remove(c)
    if "piece" in o.data.attributes:
        o.data.attributes.remove(o.data.attributes["piece"])
    return o


head_o = sculpt_piece(HEAD, "head", face=True)
po_o = sculpt_piece(PO, "po")
baji_s = sculpt_piece(BAJI, "baji")
shoes_o = sculpt_piece(SHOE, "shoes")
inner_s = sculpt_piece(INNER, "inner-sleeves")

# --- garments cut on the body -----------------------------------------------------------------------------
def smooth_offsets(o, iters=3):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(iters):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data)
    bm.free()


def inflate(o, off):
    me = o.data
    me.update()
    n = len(me.vertices)
    nr = np.empty(n * 3)
    me.vertices.foreach_get("normal", nr)
    nr = nr.reshape(-1, 3)
    co = verts_np(o)
    me.vertices.foreach_set("co", (co + nr * off(co)[:, None]).ravel())
    me.update()


def loops_of(bm):
    edges = [e for e in bm.edges if e.is_boundary]
    left = set(edges)
    out = []
    while left:
        e = left.pop()
        loop = [e.verts[0], e.verts[1]]
        while True:
            nxt = [x for x in loop[-1].link_edges if x in left]
            if not nxt:
                break
            x = nxt[0]
            left.discard(x)
            v = x.other_vert(loop[-1])
            if v == loop[0]:
                break
            loop.append(v)
        out.append(loop)
    return out


def push_under(o, over, gap, reach=0.08):
    """Wherever `o` comes within `gap` of the surface of `over` (or through it), move it to `gap` inside."""
    dg = bpy.context.evaluated_depsgraph_get()
    tree = BVHTree.FromObject(over, dg)
    me_ = o.data
    co = verts_np(o)
    moved = 0
    for i in range(len(co)):
        p = Vector(co[i])
        hit = tree.find_nearest(p, reach)
        if hit[0] is None or hit[1].length < 1e-6:
            continue
        q, n = hit[0], hit[1]
        if (p - q).dot(n) > -gap:
            co[i] = np.array(q - n * gap)
            moved += 1
    me_.vertices.foreach_set("co", co.ravel())
    me_.update()
    return moved


def surface(objs, name):
    bm_ = bmesh.new()
    for o in objs:
        tmp = o.data.copy()
        bm_.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    m_ = bpy.data.meshes.new(name)
    bm_.to_mesh(m_)
    bm_.free()
    ob = bpy.data.objects.new(name, m_)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def relax(o, iters, mask=None):
    bm_ = bmesh.new()
    bm_.from_mesh(o.data)
    bm_.verts.ensure_lookup_table()
    vs = [v for v in bm_.verts if mask is None or mask[v.index]]
    for _ in range(iters):
        bmesh.ops.smooth_vert(bm_, verts=vs, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm_.to_mesh(o.data)
    bm_.free()


# the body inside every piece of the sculpt, with room between for the inner robe
outer = surface([po_o, inner_s, baji_s, shoes_o, head_o], "outer")
before = verts_np(human)
print("PUSH body under the clothes", push_under(human, outer, 0.016))
moved = np.linalg.norm(verts_np(human) - before, axis=1) > 1e-5
relax(human, 2, moved)
print("PUSH body again", push_under(human, outer, 0.014))
relax(human, 2, moved)
print("PUSH body last", push_under(human, outer, 0.012))

bco = verts_np(human)
barm = arm_weight(human)
bhand = weights_np(human, ("hand_l", "hand_r")).sum(1)

# white underwear: the body's own skin from the top of the thighs to the waist, in white cloth
under_m = flat("underwear", hexcol("#f2efe6"))
skin_m = flat("skin", skin_rgb, 0.7)
me = human.data
me.materials.clear()
me.materials.append(skin_m)
me.materials.append(under_m)
fz = np.array([sum(bco[i, 2] for i in f.vertices) / len(f.vertices) for f in me.polygons])
farm = np.array([max(barm[i] for i in f.vertices) for f in me.polygons])
fidx = ((fz > CROTCH - 0.14) & (fz < WAIST + 0.03) & (farm < 0.3)).astype(np.int64)
me.polygons.foreach_set("material_index", fidx)

# the white inner robe (속포): the po's own cut, a little inside it and a little longer, in white; its
# long sleeves are the sculpt's cream ones, which show below the po's half sleeves
# --- weights: the body's, chosen by the part each piece of cloth covers ---------------------------------
# A garment vertex takes the weights of the body under it. "Under it" is found within the same part
# of the body as the sculpt's own weights put it in (an arm, a leg, the trunk), so the hanging bottom
# of a wide sleeve follows the arm inside it and not the ribs it hangs beside. Below the crotch the
# robes' skirts lean on the hips, so a step swings them instead of tearing them along the legs.
from mathutils.kdtree import KDTree

FAMILIES = {
    "trunk": ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"),
    "arm_l": ("clavicle_l", "upperarm_l", "lowerarm_l", "hand_l"),
    "arm_r": ("clavicle_r", "upperarm_r", "lowerarm_r", "hand_r"),
    "leg_l": ("thigh_l", "calf_l", "foot_l", "ball_l"),
    "leg_r": ("thigh_r", "calf_r", "foot_r", "ball_r"),
}
FAM = list(FAMILIES)
BONE_NAMES = [n for f in FAM for n in FAMILIES[f]]


def family(Wm):
    sums = np.stack([Wm[:, [BONE_NAMES.index(n) for n in FAMILIES[f]]].sum(1) for f in FAM], 1)
    return sums.argmax(1), sums.sum(1) > 1e-6


BODY_W = weights_np(human, BONE_NAMES)
BODY_CO = verts_np(human)
BODY_F, _ = family(BODY_W)
TREES = {}
for k in range(len(FAM)):
    ids = np.where(BODY_F == k)[0]
    t = KDTree(len(ids))
    for j in ids:
        t.insert(BODY_CO[j], int(j))
    t.balance()
    TREES[k] = t
ALL = KDTree(len(BODY_CO))
for j in range(len(BODY_CO)):
    ALL.insert(BODY_CO[j], j)
ALL.balance()
PELVIS_I = BONE_NAMES.index("pelvis")


def smooth_weights(o, W, iters):
    """Average each vertex's weights with its neighbours' (along edges, and across seams where two
    vertices share a place), so no edge joins two vertices that go different ways: that is a tear."""
    co = verts_np(o)
    n = len(co)
    ev = np.zeros(len(o.data.edges) * 2, dtype=np.int64)
    o.data.edges.foreach_get("vertices", ev)
    ev = ev.reshape(-1, 2)
    key = np.round(co / 1e-4).astype(np.int64)
    _, grp = np.unique(key, axis=0, return_inverse=True)
    grp = grp.ravel()
    # seams: tie every vertex to the first of its place
    first = np.full(grp.max() + 1, -1)
    for i in range(n):
        if first[grp[i]] < 0:
            first[grp[i]] = i
    seam = np.stack([np.arange(n), first[grp]], 1)
    seam = seam[seam[:, 0] != seam[:, 1]]
    pairs = np.concatenate([ev, seam])
    a, b = pairs[:, 0], pairs[:, 1]
    deg = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    for _ in range(iters):
        acc = np.zeros_like(W)
        np.add.at(acc, a, W[b])
        np.add.at(acc, b, W[a])
        avg = acc / np.maximum(deg, 1)[:, None]
        W = np.where(deg[:, None] > 0, 0.5 * W + 0.5 * avg, W)
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)


def weigh_by_zone(o, skirt=False):
    co = verts_np(o)
    own = weights_np(o, BONE_NAMES)
    fam, has = family(own)
    # the chest and back are the trunk's, whatever the sculpt's weights say: only cloth out past the
    # shoulders belongs to an arm
    mid = S["pelvis"][0][0]
    half = abs(S["upperarm_l"][0][0] - mid)
    torso = (np.abs(co[:, 0] - mid) < 0.72 * half) & (co[:, 2] > CROTCH) & (co[:, 2] < CUT)
    fam = np.where(torso, FAM.index("trunk"), fam)
    has = has | torso
    W = np.zeros((len(co), len(BONE_NAMES)))
    for i in range(len(co)):
        tree = TREES[int(fam[i])] if has[i] else ALL
        near = tree.find_n(co[i], 4)
        if not near:
            near = ALL.find_n(co[i], 4)
        ws = np.array([1 / max(d, 1e-3) for _, _, d in near])
        W[i] = (ws[:, None] * BODY_W[[j for _, j, _ in near]]).sum(0) / ws.sum()
    if skirt:
        # below the crotch the skirt is one cloth over both legs: the hips carry part of it and the
        # two thighs the rest, blended smoothly across the middle so a step never splits it there
        notarm = np.isin(fam, [FAM.index("leg_l"), FAM.index("leg_r"), FAM.index("trunk")]) | ~has
        t = np.clip((CROTCH + 0.06 - co[:, 2]) / 0.16, 0, 1) * notarm
        mid = S["pelvis"][0][0]
        s = np.clip((co[:, 0] - mid) / 0.16 + 0.5, 0, 1)
        s = s * s * (3 - 2 * s)
        Ws = np.zeros_like(W)
        Ws[:, PELVIS_I] = 0.5
        Ws[:, BONE_NAMES.index("thigh_l")] = 0.5 * s
        Ws[:, BONE_NAMES.index("thigh_r")] = 0.5 * (1 - s)
        W = W * (1 - t)[:, None] + Ws * t[:, None]
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    W = smooth_weights(o, W, 12)
    for vg in list(o.vertex_groups):
        o.vertex_groups.remove(vg)
    groups = [o.vertex_groups.new(name=n) for n in BONE_NAMES]
    top = np.argsort(-W, 1)[:, :4]
    for i in range(len(co)):
        tw = W[i, top[i]]
        tw = tw / max(tw.sum(), 1e-9)
        for gi, w in zip(top[i], tw):
            if w > 0.01:
                groups[gi].add([i], float(w), "REPLACE")


weigh_by_zone(po_o, skirt=True)
for o in (baji_s, shoes_o, inner_s):
    weigh_by_zone(o)
print("WEIGHED by zone")

inner_g = dup(po_o, "inner-robe")
inflate(inner_g, lambda p: np.full(len(p), -0.008))
ico = verts_np(inner_g)
low = np.clip((KNEE + 0.15 - ico[:, 2]) / 0.3, 0, 1)
ico[:, 2] -= 0.035 * low
inner_g.data.vertices.foreach_set("co", ico.ravel())
inner_g.data.update()
inner_g.data.materials.clear()
inner_g.data.materials.append(flat("inner-robe", cream_rgb))

# the trousers under the po: from the waist to the ankle, full in the leg
baji_g = dup(human, "baji-under")
bw = arm_weight(human)
keep(baji_g, (bco[:, 2] > ANKLE + 0.02) & (bco[:, 2] < WAIST + 0.04) & (bw < 0.2))
inflate(baji_g, lambda p: 0.008 + 0.03 * np.clip((p[:, 2] - ANKLE) / (KNEE - ANKLE), 0, 1) - 0.012 * np.clip((p[:, 2] - CROTCH) / 0.15, 0, 1))
smooth_offsets(baji_g, 2)
baji_g.data.materials.clear()
baji_g.data.materials.append(flat("baji", baji_rgb))

# --- the headband: black cloth over the painted band, tied at the back ----------------------------------
hb = head_o.data
hco = verts_np(head_o)
hcol = col[region == HEAD]
hskin = (hcol[:, 0] > hcol[:, 1] * 1.12) & (hcol[:, 0] > hcol[:, 2] * 1.25) & ((0.3 * hcol[:, 0] + 0.59 * hcol[:, 1] + 0.11 * hcol[:, 2]) > 0.3)
HEAD_Y = S["Head"][0][1]
front = (np.abs(hco[:, 0] - S["Head"][0][0]) < 0.03) & hskin & (hco[:, 1] < HEAD_Y - 0.06) & (hco[:, 2] < S["Head"][0][2] + 0.2)
brow = hco[front, 2].max() if front.any() else S["Head"][0][2] + 0.12
bvh = BVHTree.FromObject(head_o, bpy.context.evaluated_depsgraph_get())
hc = Vector((S["Head"][0][0], S["Head"][0][1] + 0.01, 0))
band = bmesh.new()
rows = []
N = 72
for k, (dz, out_) in enumerate(((0.0, 0.004), (0.026, 0.004), (0.026, 0.009), (0.0, 0.009))):
    row = []
    for i in range(N):
        a = 2 * math.pi * i / N
        dirv = Vector((math.sin(a), -math.cos(a), 0))       # a = 0: his front (-Y)
        tilt = -0.022 * (1 - math.cos(a)) / 2               # lower at the back
        z = brow + 0.003 + dz + tilt
        o3 = Vector((hc.x, hc.y, z)) + dirv * 0.3
        hit = bvh.ray_cast(o3, -dirv, 0.3)
        row.append(((hit[0] - Vector((hc.x, hc.y, z))).length if hit[0] else None, dirv, z, out_))
    rr = np.array([x[0] if x[0] is not None else np.nan for x in row])
    rr = np.where(np.isnan(rr), np.nanmedian(rr), rr)
    for _ in range(6):
        rr = np.maximum(rr, (np.roll(rr, 1) + rr + np.roll(rr, -1)) / 3)
    rows.append([band.verts.new(Vector((hc.x, hc.y, z_)) + d_ * (float(rr[i]) + o_)) for i, (_, d_, z_, o_) in enumerate(row)])
for k in range(4):
    a_, b_ = rows[k], rows[(k + 1) % 4]
    for i in range(N):
        j = (i + 1) % N
        band.faces.new((a_[i], a_[j], b_[j], b_[i]))
# the two ties, hanging from the knot at the back
for side in (-1, 1):
    base = rows[3][N // 2]
    x0 = base.co.copy()
    prev = None
    for k in range(9):
        t = k / 8
        p = x0 + Vector((side * (0.012 + 0.02 * t), 0.012 + 0.03 * t, -0.13 * t))
        a1 = band.verts.new(p + Vector((-0.009, 0, 0)))
        a2 = band.verts.new(p + Vector((0.009, 0, 0)))
        if prev:
            band.faces.new((prev[0], prev[1], a2, a1))
        prev = (a1, a2)
bmesh.ops.recalc_face_normals(band, faces=band.faces)
band_me = bpy.data.meshes.new("headband")
band.to_mesh(band_me)
band.free()
headband = bpy.data.objects.new("headband", band_me)
bpy.context.scene.collection.objects.link(headband)
headband.vertex_groups.new(name="Head").add(list(range(len(band_me.vertices))), 1.0, "REPLACE")
headband.parent = rig
headband.matrix_parent_inverse = rig.matrix_world.inverted()
headband.modifiers.new("rig", "ARMATURE").object = rig
band_me.materials.append(flat("headband", hexcol("#151518"), 0.6))
print("HEADBAND brow", round(brow, 3))

# the body's feet go inside the boots: it ends a little under their tops
BOOT_TOP = float(np.percentile(sco[region == SHOE, 2], 97)) - 0.03 if (region == SHOE).any() else ANKLE

# the body's own head is gone now that the garments are cut from it
bm = bmesh.new()
bm.from_mesh(me)
bm.verts.ensure_lookup_table()
mat_names = [m.name if m else "" for m in me.materials]
cut_v = [v for v in bm.verts if v.co.z > CUT + 0.005 or v.co.z < BOOT_TOP]
bmesh.ops.delete(bm, geom=cut_v, context="VERTS")
bm.to_mesh(me)
bm.free()


# join the sculpt's visible parts with the garments cut under them
def join(into, other):
    bpy.ops.object.select_all(action="DESELECT")
    other.select_set(True)
    into.select_set(True)
    bpy.context.view_layer.objects.active = into
    bpy.ops.object.join()


print("PUSH baji under the po", push_under(baji_g, outer, 0.005))
bpy.data.objects.remove(outer, do_unlink=True)

join(inner_g, inner_s)
inner_g.name = "inner"
join(baji_g, baji_s)
baji_g.name = "baji"
human.name = "body"
shell.hide_render = True

# his hands, a copy of the body's own: while he is dressed the rest of the body is hidden (the robes
# cover it, and a bare shoulder must never poke through a sleeve); in his underwear the whole body shows
hands = dup(human, "hands")
keep(hands, weights_np(hands, ["hand_l", "hand_r"]).sum(1) > 0.05)

PARTS = [human, hands, head_o, inner_g, baji_g, po_o, shoes_o, headband] + ([flower] if flower else [])
for o in PARTS:
    print("PART", o.name, len(o.data.vertices))

if probe_png:
    import os
    base, ext = os.path.splitext(probe_png)
    bpy.data.objects.remove(shell, do_unlink=True)
    scn = bpy.context.scene
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "TEXTURE"
    scn.render.resolution_x = 1600
    scn.render.resolution_y = 900
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    scn.collection.objects.link(cam)
    scn.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 3.1
    LAYERS = {
        "under": [human, head_o, headband],
        "inner": [human, head_o, headband, inner_g, baji_g, shoes_o],
        "full": [human, head_o, headband, inner_g, baji_g, shoes_o, po_o],
    }
    for label, show in LAYERS.items():
        for o in PARTS:
            o.hide_render = o not in show
        for view, loc in (("front", (0, -4, 0.82)), ("side", (4, 0, 0.82)), ("back", (0, 4, 0.82))):
            cam.location = Vector(loc)
            cam.rotation_euler = (Vector((0, 0, 0.82)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
            scn.render.filepath = f"{base}-{label}-{view}{ext}"
            bpy.ops.render.render(write_still=True)
    print("PROBED")
    sys.exit(0)

bpy.data.objects.remove(shell, do_unlink=True)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in PARTS:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                          export_animations=False, export_morph=False, export_image_format="JPEG", export_jpeg_quality=88,
                          export_texcoords=True, export_normals=True, export_apply=False,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False)
print("WROTE", out)
