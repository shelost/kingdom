"""
Hallakgungi as a real figure: the MakeHuman boy, his own skeleton and face, dressed to look like the
Rodin sculpt.

    STYLE=rodin Blender -b --python scripts/blender/make-cast-human.py -- scripts/blender/hallakgungi-boy.glb
    Blender -b --python scripts/blender/dress-human.py -- \
        static/models/cast/hallakgungi-sculpt.glb scripts/blender/hallakgungi-boy.glb <out.glb> [--probe <png>]

The Rodin sculpt (rig-sculpt.py makes the rigged copy read here) is the measure of how he looks: his
height and build, his hair, the cut and colours of his clothes. It is not what moves. What moves is:

- the body: MakeHuman's (CC0), a Korean boy of fifteen with the sculpt's larger almond eyes and small
  nose and mouth (make-cast-human.py, STYLE=rodin). It keeps everything a body needs: its own
  skeleton with five three-jointed fingers on each hand, eyes on eye bones that can look, eyelids,
  teeth and tongue, and MakeHuman's 34 expression units as shape keys. The skeleton is set, joint
  by joint, onto the sculpt's (so he stands the sculpt's height, in its proportions), and the skin,
  every shape key with it, is carried along by its own weights. White underwear (속바지).
- the hair: the sculpt's own, cut from its head (topknot, fringe and the locks at the temples).
- the clothes: new meshes made on the body and laid onto the sculpt's surface, so each has the
  sculpt's cut and its painted colours (its texture, read where the garment touches it), and the
  clean, even mesh of a garment: the inner robe (속포, white), the trousers (baji), the po, and a
  cloth headband; the boots are the sculpt's.

Weights: a garment made from the body keeps the body's own weights, vertex for vertex, so it moves
exactly as the skin under it; the skirts hang from the hips and both thighs together.

Blender space: Z up, X his left, -Y forward (figure space x = X, y = Z, z = -Y).
"""
import bpy, bmesh, sys, math, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index("--") + 1:]
sculpt_glb, body_glb, out = argv[:3]
probe_png = argv[argv.index("--probe") + 1] if "--probe" in argv else None
PHASE = int(os.environ.get("PHASE", "9"))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sculpt_glb)
bpy.ops.import_scene.gltf(filepath=body_glb)
O = bpy.data.objects
srig = O["rig"]
shell = O["hallakgungi"]
flower = O.get("flower")
human = O["Human"]
rig = O["Human.rig"]
for o in list(O):
    if o.name.startswith("Icosphere") or o.name == "basket":
        O.remove(o, do_unlink=True)


def frames(arm):
    M = arm.matrix_world
    return {b.name: (np.array(M @ b.head_local), np.array(M @ b.tail_local), b.parent.name if b.parent else None) for b in arm.data.bones}


def verts_np(o):
    n = len(o.data.vertices)
    a = np.empty(n * 3)
    o.data.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def weights_np(o, names):
    idx = {o.vertex_groups[n].index: k for k, n in enumerate(names) if n in o.vertex_groups}
    W = np.zeros((len(o.data.vertices), len(names)))
    for v in o.data.vertices:
        for e in v.groups:
            if e.group in idx:
                W[v.index, idx[e.group]] = e.weight
    return W


S = frames(srig)
H = frames(rig)
TO_SCULPT = {"head": "Head"}

# --- the skeleton set onto the sculpt's, and the skin carried with it --------------------------------
# A bone the sculpt has: its joint onto the sculpt's joint, its line onto the sculpt's line, stretched
# along its length to the sculpt's (and in girth by the figure's own scale). A hand, a foot or the
# head keeps its own shape, only scaled; a finger goes with its hand.
def length(arm_frames, n):
    h, t, _ = arm_frames[n]
    return np.linalg.norm(t - h)


def seg(F, a, b):
    return np.linalg.norm(F[b][0] - F[a][0])


# the figure's scale: the sculpt's trunk and limbs against the body's
K_TRUNK = seg(S, "pelvis", "neck_01") / seg(H, "pelvis", "neck_01")
K_ARM = (length(S, "upperarm_l") + length(S, "lowerarm_l")) / (length(H, "upperarm_l") + length(H, "lowerarm_l"))
K_LEG = (length(S, "thigh_l") + length(S, "calf_l")) / (length(H, "thigh_l") + length(H, "calf_l"))
GIRTH = K_TRUNK
# the head: as large as the sculpt's (drawn a little larger than life, as the stills are), so that
# its skull fills the sculpt's hair: the top of the skull at the sculpt's skull top, under the hair
SKULL_TOP = 1.60 - 0.012
_hw = np.array([any(human.vertex_groups[g.group].name == "head" and g.weight > 0.5 for g in v.groups) for v in human.data.vertices])
_hz = (np.array([human.matrix_world @ v.co for v in human.data.vertices])[_hw][:, 2]).max()
# The sculpt's hair is fuller than a real boy's would be, so the head that fills it is drawn in a
# little (HEAD_FIT), and the hair with it.
HEAD_FIT = float(os.environ.get("HEAD_FIT", "0.86"))
K_HEAD = HEAD_FIT * (SKULL_TOP - S["Head"][0][2]) / (_hz - H["head"][0][2])
print("SCALE trunk %.3f arm %.3f leg %.3f head %.3f" % (K_TRUNK, K_ARM, K_LEG, K_HEAD))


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
        dm, ds = tm - hm, ts - hs
        lm, ls = np.linalg.norm(dm), np.linalg.norm(ds)
        dm, ds = dm / lm, ds / ls
        if s.startswith("hand_"):
            A = rot_between(dm, ds) * K_ARM
        elif s.startswith(("foot_", "ball_")):
            A = rot_between(dm, ds) * K_LEG
        elif s == "Head":
            A = rot_between(dm, ds) * K_HEAD
        else:
            r = ls / lm
            Sc = GIRTH * np.eye(3) + (r - GIRTH) * np.outer(dm, dm)
            A = rot_between(dm, ds) @ Sc
        aff[n] = (A, hs - A @ hm)
    elif parent:
        # a finger: with its hand, the whole of it (joint and all)
        aff[n] = affine(parent)
    else:
        aff[n] = (np.eye(3) * K_TRUNK, np.array(S["pelvis"][0]) - K_TRUNK * np.array(H["pelvis"][0]))
    return aff[n]


# the body: world space, no parent, no modifiers
bpy.context.view_layer.objects.active = human
mw = np.array(human.matrix_world)
human.parent = None
human.matrix_world = Matrix.Identity(4)
human.modifiers.clear()
me = human.data
names = [g.name for g in human.vertex_groups]
W = np.zeros((len(me.vertices), len(names)))
for v in me.vertices:
    for g in v.groups:
        W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
AFF = [affine(n) if n in H else (np.eye(3), np.zeros(3)) for n in names]


def carry(co):
    co = co @ mw[:3, :3].T + mw[:3, 3]
    new = np.zeros_like(co)
    for j, (A, t) in enumerate(AFF):
        if W[:, j].any():
            new += W[:, j:j + 1] * (co @ A.T + t)
    none = W.sum(1) < 1e-6
    new[none] = co[none]
    return new


if me.shape_keys:
    for kb in me.shape_keys.key_blocks:
        a = np.empty(len(me.vertices) * 3)
        kb.data.foreach_get("co", a)
        kb.data.foreach_set("co", carry(a.reshape(-1, 3)).ravel())
    basis = np.empty(len(me.vertices) * 3)
    me.shape_keys.key_blocks[0].data.foreach_get("co", basis)
    me.vertices.foreach_set("co", basis)
else:
    me.vertices.foreach_set("co", carry(verts_np(human)).ravel())
me.update()

# the skeleton: every bone moved the way its skin was, its roll turned with it
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
RW = np.array(rig.matrix_world)
bpy.ops.object.mode_set(mode="EDIT")
eb = rig.data.edit_bones
inv = np.linalg.inv(RW)
for b in eb:
    A, t = affine(b.name)
    U, _, Vt = np.linalg.svd(A)
    R = U @ Vt
    hw = RW[:3, :3] @ np.array(b.head) + RW[:3, 3]
    tw = RW[:3, :3] @ np.array(b.tail) + RW[:3, 3]
    zw = RW[:3, :3] @ np.array(b.z_axis)
    nh, nt, nz = A @ hw + t, A @ tw + t, R @ zw
    b.head = Vector(inv[:3, :3] @ nh + inv[:3, 3])
    b.tail = Vector(inv[:3, :3] @ nt + inv[:3, 3])
    b.align_roll(Vector(inv[:3, :3] @ nz))
eb["head"].name = "Head"
bpy.ops.object.mode_set(mode="OBJECT")
if "head" in human.vertex_groups:
    human.vertex_groups["head"].name = "Head"
human.parent = rig
human.matrix_parent_inverse = rig.matrix_world.inverted()
human.modifiers.new("rig", "ARMATURE").object = rig
B = frames(rig)
print("FIT head", B["Head"][0].round(3), "sculpt", S["Head"][0].round(3))

# the sculpt's own skeleton is only a measure now
shell.parent = None
shell.matrix_world = shell.matrix_world.copy()
shell.modifiers.clear()
if flower:
    fl_mw = flower.matrix_world.copy()
    flower.parent = None
    flower.matrix_world = fl_mw
    flower.modifiers.clear()
O.remove(srig, do_unlink=True)



def probe(stage):
    """For working on this script: PHASE=n PROBE=<renderer.py> stops after stage n and renders."""
    if PHASE <= stage and os.environ.get("PROBE"):
        exec(open(os.environ["PROBE"]).read(), globals())
        sys.exit(0)


probe(1)

# --- where things are, on the sculpt ----------------------------------------------------------------------
def head_of(n):
    return S[n][0]


NECK = head_of("neck_01")
CUT = NECK[2] + 0.035                      # the collar
ANKLE = head_of("foot_l")[2] + 0.04
CROTCH = head_of("thigh_l")[2] - 0.07
WAIST = head_of("spine_01")[2] + 0.02
KNEE = head_of("calf_l")[2]
PELVIS = head_of("pelvis")
ARM_BONES = ("clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r")
FINGERS = [b.name for b in rig.data.bones if b.name.split("_")[0] in ("thumb", "index", "middle", "ring", "pinky")]
HAND_BONES = ("hand_l", "hand_r", *FINGERS)


def hexcol(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def flat(name, rgb, rough=0.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*[c ** 2.2 for c in rgb], 1)
    p.inputs["Roughness"].default_value = rough
    m.diffuse_color = (*[c ** 2.2 for c in rgb], 1)
    return m


def dup(obj, name):
    o = obj.copy()
    o.data = obj.data.copy()
    o.name = name
    o.data.name = name
    bpy.context.scene.collection.objects.link(o)
    return o


def keep(o, mask):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not mask[v.index]], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()


def keep_faces(o, fmask):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not fmask[f.index]], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()


def on_rig(o, weights=None):
    """Parent to the skeleton; `weights` = {bone: 1} gives every vertex to one bone."""
    if weights:
        for vg in list(o.vertex_groups):
            o.vertex_groups.remove(vg)
        for n, w in weights.items():
            o.vertex_groups.new(name=n).add(list(range(len(o.data.vertices))), w, "REPLACE")
    o.parent = rig
    o.matrix_parent_inverse = rig.matrix_world.inverted()
    o.modifiers.clear()
    o.modifiers.new("rig", "ARMATURE").object = rig


def normals_np(o):
    me_ = o.data
    me_.update()
    n = np.empty(len(me_.vertices) * 3)
    me_.vertices.foreach_get("normal", n)
    return n.reshape(-1, 3)


def edges_np(o):
    ev = np.empty(len(o.data.edges) * 2, dtype=np.int64)
    o.data.edges.foreach_get("vertices", ev)
    return ev.reshape(-1, 2)


def laplace(o, F, iters, fixed=None):
    """Average a per-vertex field with its neighbours' along edges."""
    ev = edges_np(o)
    a, b = ev[:, 0], ev[:, 1]
    n = len(F)
    deg = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    for _ in range(iters):
        acc = np.zeros_like(F)
        np.add.at(acc, a, F[b])
        np.add.at(acc, b, F[a])
        new = np.where(deg[:, None] > 0, 0.5 * F + 0.5 * acc / np.maximum(deg, 1)[:, None], F) if F.ndim == 2 else \
            np.where(deg > 0, 0.5 * F + 0.5 * acc / np.maximum(deg, 1), F)
        if fixed is not None:
            new[fixed] = F[fixed]
        F = new
    return F


# --- the sculpt read by colour: which of its surfaces is which -----------------------------------------
def texture_of(obj):
    for mat in obj.data.materials:
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                return node.image


TEX = texture_of(shell)
TW, TH = TEX.size
PX = np.array(TEX.pixels[:]).reshape(TH, TW, 4)
sm = shell.data
sn = len(sm.vertices)
sco = verts_np(shell) @ np.array(shell.matrix_world)[:3, :3].T + np.array(shell.matrix_world)[:3, 3]
nl = len(sm.loops)
suv = np.zeros(nl * 2)
sm.uv_layers[0].data.foreach_get("uv", suv)
suv = suv.reshape(-1, 2)
slv = np.zeros(nl, dtype=np.int64)
sm.loops.foreach_get("vertex_index", slv)
lc = PX[np.clip((suv[:, 1] % 1) * TH, 0, TH - 1).astype(int), np.clip((suv[:, 0] % 1) * TW, 0, TW - 1).astype(int), :3]
col = np.zeros((sn, 3))
cnt = np.zeros(sn)
np.add.at(col, slv, lc)
np.add.at(cnt, slv, 1)
col /= np.maximum(cnt, 1)[:, None]
r, g, b = col.T
lum = 0.3 * r + 0.59 * g + 0.11 * b
mx = col.max(1)
sat = (mx - col.min(1)) / np.maximum(mx, 1e-6)
skin = (r > g * 1.12) & (r > b * 1.25) & (lum > 0.3)
X, Z = sco[:, 0], sco[:, 2]


def seg_dist(p, a, b_):
    ab = b_ - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)


hd = np.full(sn, 9.0)
for side in ("l", "r"):
    h0, h1 = S[f"hand_{side}"][0], S[f"hand_{side}"][1]
    hd = np.minimum(hd, seg_dist(sco, h0, h1 + (h1 - h0) * 0.4))
hands_s = (hd < 0.065) & skin
head_s = (Z > CUT) | ((Z > NECK[2] - 0.06) & skin & (np.abs(X) < 0.08))
teal = (g > r * 1.1) & (b > r * 1.02)
shoes_s = (Z < 0.3) & ~teal & (Z < ANKLE + 0.16)
trouser = (~head_s) & (~shoes_s) & (Z < KNEE + 0.2) & teal & (lum < 0.45)
PO, HEAD, BAJI, SHOE, HAND = 0, 1, 2, 3, 4
region = np.full(sn, PO)
region[trouser] = BAJI
region[shoes_s] = SHOE
region[head_s] = HEAD
region[hands_s] = HAND
ev = edges_np(shell)
for _ in range(8):
    votes = np.zeros((sn, 5))
    np.add.at(votes, (ev[:, 0], region[ev[:, 1]]), 1)
    np.add.at(votes, (ev[:, 1], region[ev[:, 0]]), 1)
    votes[np.arange(sn), region] += 1.5
    region = votes.argmax(1)
region[(Z > CUT + 0.04)] = HEAD
# a face's label: its first corner's
spoly = np.zeros(len(sm.polygons) * 3, dtype=np.int64)
sm.polygons.foreach_get("vertices", spoly)
spoly = spoly.reshape(-1, 3)
FACE_LABEL = region[spoly[:, 0]]
print("PIECES", {k: int((region == k).sum()) for k in range(5)})


class Surface:
    """Some of the sculpt's faces, to cast onto and to read colours from."""

    def __init__(self, labels):
        self.faces = np.where(np.isin(FACE_LABEL, labels))[0]
        verts = sco
        tris = spoly[self.faces]
        self.bvh = BVHTree.FromPolygons([tuple(v) for v in verts], [tuple(t) for t in tris])
        self.tris = tris
        # the loops of face f are 3f, 3f+1, 3f+2 (the sculpt is all triangles)
        self.uv = suv.reshape(-1, 3, 2)[self.faces]

    def uv_at(self, p, fi):
        a, b_, c = (sco[i] for i in self.tris[fi])
        v0, v1, v2 = b_ - a, c - a, p - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = d00 * d11 - d01 * d01
        if abs(den) < 1e-14:
            return self.uv[fi][0]
        v = (d11 * d20 - d01 * d21) / den
        w = (d00 * d21 - d01 * d20) / den
        bc = np.clip(np.array([1 - v - w, v, w]), 0, 1)
        bc /= bc.sum()
        return bc @ self.uv[fi]


def paint_from(o, surf):
    """Give `o` the sculpt's texture coordinates: each corner reads the sculpt where it lies. A face
    whose corners land in different islands of the sculpt's texture reads them all from one face."""
    me_ = o.data
    co = verts_np(o)
    near = [surf.bvh.find_nearest(Vector(p)) for p in co]
    if not me_.uv_layers:
        me_.uv_layers.new(name="UVMap")
    while len(me_.uv_layers) > 1:
        me_.uv_layers.remove(me_.uv_layers[1])
    uvl = me_.uv_layers[0].data
    for poly in me_.polygons:
        vs = list(poly.vertices)
        uvs = [surf.uv_at(co[v], near[v][2]) if near[v][2] is not None else np.zeros(2) for v in vs]
        if np.ptp(np.array(uvs), axis=0).max() > 0.03:
            c = co[vs].mean(0)
            hit = surf.bvh.find_nearest(Vector(c))
            if hit[2] is not None:
                uvs = [surf.uv_at(co[v], hit[2]) for v in vs]
        for li, uv in zip(poly.loop_indices, uvs):
            uvl[li].uv = uv
    me_.materials.clear()
    me_.materials.append(shell.data.materials[0])


# --- the hair: the sculpt's own -----------------------------------------------------------------------------
# Everything of the sculpt's head that is not skin: the topknot and its band, the fringe, the locks.
# (its face and ears are skin at the front and sides below the hairline; anything else of the head,
# however the light falls on it, is hair)
hx, hy = S["Head"][0][0], S["Head"][0][1]
Y_ = sco[:, 1]
face_skin = skin & (Z < 1.545) & (Y_ < hy - 0.01)
ear = skin & (Z > 1.40) & (Z < 1.51) & (np.abs(X - hx) > 0.06)
collar_bits = (Z < NECK[2] + 0.05) & (lum > 0.3)
hair_v = (region == HEAD) & (Z > NECK[2] - 0.05) & ~face_skin & ~ear & ~collar_bits
hair = dup(shell, "hair")
fmask = np.all(hair_v[spoly], axis=1)
keep_faces(hair, fmask)
# the sculpt's head is turned a little toward his left and down (rig-sculpt.py's FACE); his own looks
# straight ahead, so the hair is turned back about the top of the neck
TURN = (Matrix.Rotation(math.radians(11.0), 4, "Z") @ Matrix.Rotation(math.radians(10.0), 4, "X")).inverted()
pivot = Vector(S["Head"][0])
hair.data.transform(Matrix.Translation(pivot) @ Matrix.Scale(HEAD_FIT, 4) @ TURN @ Matrix.Translation(-pivot))
on_rig(hair, {"Head": 1.0})
print("HAIR", len(hair.data.vertices))

# his own scalp in under the hair: the skin of the skull top is moved inside it
dg = bpy.context.evaluated_depsgraph_get()
htree = BVHTree.FromObject(hair, dg)
bco = verts_np(human)
hw = weights_np(human, ["Head"])[:, 0]
scalp = (hw > 0.5) & (bco[:, 2] > S["Head"][0][2] + 0.1)
moved = 0
for i in np.where(scalp)[0]:
    p = Vector(bco[i])
    hit = htree.find_nearest(p, 0.05)
    if hit[0] is None:
        continue
    q, n = hit[0], hit[1]
    if (p - q).dot(n) > -0.003:
        bco[i] = np.array(q - n * 0.003)
        moved += 1
if human.data.shape_keys:
    for kb in human.data.shape_keys.key_blocks:
        a = np.empty(len(bco) * 3)
        kb.data.foreach_get("co", a)
        a = a.reshape(-1, 3)
        a[scalp] = bco[scalp]
        kb.data.foreach_set("co", a.ravel())
human.data.vertices.foreach_set("co", bco.ravel())
human.data.update()
print("SCALP in", moved)

probe(2)

# --- the clothes ----------------------------------------------------------------------------------------
bco = verts_np(human)
BW = {n: weights_np(human, [n])[:, 0] for n in ("Head", "neck_01")}
hand_w = weights_np(human, list(HAND_BONES)).sum(1)
arm_w = weights_np(human, list(ARM_BONES) + FINGERS).sum(1)
mat_names = [m.name for m in human.data.materials]
fmat = np.zeros(len(human.data.polygons), dtype=np.int64)
human.data.polygons.foreach_get("material_index", fmat)
hpoly = [list(p.vertices) for p in human.data.polygons]
is_skin_face = np.array([mat_names[m] == "skin" for m in fmat])


def drop_keys(o):
    if o.data.shape_keys:
        o.shape_key_clear()


def body_piece(name, vmask, fine=True):
    """A copy of the body's skin where `vmask` holds for every corner: its weights come with it."""
    o = dup(human, name)
    drop_keys(o)
    keep_faces(o, np.array([is_skin_face[i] and all(vmask[v] for v in hpoly[i]) for i in range(len(hpoly))]))
    o.modifiers.clear()
    if fine:
        # cloth wants a finer mesh than skin: every face in four (weights and UVs are carried along)
        bm_ = bmesh.new()
        bm_.from_mesh(o.data)
        bmesh.ops.subdivide_edges(bm_, edges=bm_.edges[:], cuts=1, use_grid_fill=True)
        bm_.to_mesh(o.data)
        bm_.free()
    return o


def ray_out(bvh, p, d, maxd):
    """The first place a ray from inside leaves the surface (not where it enters a fold of it)."""
    o = Vector(p)
    dv = Vector(d)
    gone = 0.0
    for _ in range(5):
        loc, n, _, dist = bvh.ray_cast(o, dv, maxd - gone)
        if loc is None:
            return None
        gone += dist
        if n.dot(dv) > 0:
            return np.array(loc), gone
        o = loc + dv * 1e-4
    return None


def cast_out(o, surf, maxd, min_off, smooth=6):
    co = verts_np(o)
    nr = normals_np(o)
    off = np.zeros_like(co)
    hit = np.zeros(len(co), bool)
    min_off = np.broadcast_to(np.asarray(min_off, float), (len(co),))
    for i in range(len(co)):
        h = ray_out(surf.bvh, co[i] + nr[i] * 0.002, nr[i], maxd[i] if np.ndim(maxd) else maxd)
        if h is not None:
            off[i] = h[0] - co[i]
            hit[i] = True
        else:
            off[i] = nr[i] * min_off[i]
    off = laplace(o, off, smooth)
    along = (off * nr).sum(1)
    off += nr * np.maximum(0, min_off - along)[:, None]
    o.data.vertices.foreach_set("co", (co + off).ravel())
    o.data.update()
    print("CAST", o.name, "%d of %d onto the sculpt" % (hit.sum(), len(co)))
    return hit


def push_under(o, over, gap, reach=0.08):
    """Wherever `o` comes within `gap` of the surface of `over` (or through it), move it to `gap` inside."""
    dg_ = bpy.context.evaluated_depsgraph_get()
    tree = BVHTree.FromObject(over, dg_)
    co = verts_np(o)
    moved_ = 0
    for i in range(len(co)):
        p = Vector(co[i])
        h = tree.find_nearest(p, reach)
        if h[0] is None or h[1].length < 1e-6:
            continue
        q, n = h[0], h[1]
        if (p - q).dot(n) > -gap:
            co[i] = np.array(q - n * gap)
            moved_ += 1
    o.data.vertices.foreach_set("co", co.ravel())
    o.data.update()
    return moved_


SURF_PO = Surface([PO])
SURF_BAJI = Surface([BAJI])

# the po's body and sleeves: the body from the hips to the collar and down the arms to the wrists,
# laid out onto the sculpt's po (rays from the skin outward, to where they leave the sculpt)
top_v = (bco[:, 2] > CROTCH - 0.01) & (bco[:, 2] < CUT - 0.004) & (hand_w < 0.3) & (BW["Head"] < 0.5)
po_top = body_piece("po", top_v)
tco = verts_np(po_top)
t_arm = weights_np(po_top, list(ARM_BONES)).sum(1)
cast_out(po_top, SURF_PO, 0.045 + 0.12 * np.clip(t_arm, 0, 1), 0.012)

# the po's skirt: a tube from the waist to the hem, its rings laid onto the sculpt's skirt from outside
cx, cy = PELVIS[0], PELVIS[1]
po_low = sco[(np.isin(region, [PO])) & (Z < KNEE + 0.2) & (np.hypot(X - cx, sco[:, 1] - cy) < 0.45)]
HEM = float(np.percentile(po_low[:, 2], 1)) if len(po_low) else KNEE - 0.15
TOP = CROTCH + 0.06
NA = 120
rings = np.arange(TOP, HEM - 0.001, -0.015)
NR = len(rings)
rad = np.full((NR, NA), np.nan)
for k, z in enumerate(rings):
    for j in range(NA):
        a = 2 * math.pi * j / NA
        d = Vector((math.cos(a), math.sin(a), 0))
        o3 = Vector((cx, cy, z)) + d * 0.8
        best = None
        p = o3
        for _ in range(8):
            loc, n, _, dist = SURF_PO.bvh.ray_cast(p, -d, 0.8)
            if loc is None:
                break
            rr = (Vector((loc.x - cx, loc.y - cy, 0))).length
            if n.dot(d) > 0 and rr > 0.06:
                best = rr
            p = loc - d * 1e-4
        if best is not None:
            rad[k, j] = best
# a column with no cloth below some ring ends there: its hem
hem_k = np.array([np.max(np.where(~np.isnan(rad[:, j]))[0]) if (~np.isnan(rad[:, j])).any() else 0 for j in range(NA)])
for j in range(NA):
    col_ = rad[:, j]
    good = ~np.isnan(col_)
    if good.any():
        rad[:, j] = np.interp(np.arange(NR), np.where(good)[0], col_[good])
    else:
        rad[:, j] = np.nan
for k in range(NR):
    row = rad[k]
    good = ~np.isnan(row)
    if not good.all() and good.any():
        idx = np.arange(NA)
        rad[k] = np.interp(idx, idx[good], row[good], period=NA)
# where a ring caught a hanging sleeve or hand instead of the skirt, it is drawn back to the skirt's
# own line: no more than a little wider than the ring's middling width, and never inside the legs
for k in range(NR):
    med = np.nanmedian(rad[k])
    rad[k] = np.minimum(rad[k], med * 1.18)
hem_k = np.round(np.convolve(np.r_[hem_k[-3:], hem_k, hem_k[:3]], np.ones(7) / 7, "valid")).astype(int)
for _ in range(3):
    rad = 0.5 * rad + 0.125 * (np.roll(rad, 1, 1) + np.roll(rad, -1, 1) + np.vstack([rad[:1], rad[:-1]]) + np.vstack([rad[1:], rad[-1:]]))
bm = bmesh.new()
grid = []
for k in range(NR):
    row = []
    for jj in range(NA + 1):
        j = jj % NA
        a = 2 * math.pi * jj / NA
        kk = min(k, hem_k[j])
        rr = rad[kk, j] + 0.002 - (0.006 if k == 0 else 0)
        row.append(bm.verts.new((cx + rr * math.cos(a), cy + rr * math.sin(a), rings[kk])))
    grid.append(row)
# the back seam is two columns of vertices (u = 0 and u = 1), so the cloth's texture can be laid flat
uv_layer = bm.loops.layers.uv.new("UVMap")
for k in range(NR - 1):
    for j in range(NA):
        j2 = j + 1
        if k >= max(hem_k[j % NA], hem_k[j2 % NA]):
            continue
        f = bm.faces.new((grid[k][j], grid[k][j2], grid[k + 1][j2], grid[k + 1][j]))
        for loop, (kk, jj) in zip(f.loops, ((k, j), (k, j2), (k + 1, j2), (k + 1, j))):
            loop[uv_layer].uv = (jj / NA, 1 - kk / (NR - 1))
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
skirt_me = bpy.data.meshes.new("po-skirt")
bm.to_mesh(skirt_me)
bm.free()
po_skirt = bpy.data.objects.new("po-skirt", skirt_me)
bpy.context.scene.collection.objects.link(po_skirt)
print("SKIRT rings %d hem %.3f faces %d" % (NR, HEM, len(skirt_me.polygons)))

BONES = [b.name for b in rig.data.bones if b.name != "Root"]


def skirt_weights(o):
    co = verts_np(o)
    W_ = np.zeros((len(co), len(BONES)))
    t = np.clip((CROTCH + 0.06 - co[:, 2]) / 0.16, 0, 1)
    s_ = np.clip((co[:, 0] - cx) / 0.16 + 0.5, 0, 1)
    s_ = s_ * s_ * (3 - 2 * s_)
    up = np.clip((co[:, 2] - (WAIST - 0.02)) / 0.06, 0, 1)
    W_[:, BONES.index("spine_01")] = (1 - t) * up * 0.5
    W_[:, BONES.index("pelvis")] = (1 - t) * (1 - up * 0.5) + 0.5 * t
    W_[:, BONES.index("thigh_l")] = 0.5 * t * s_
    W_[:, BONES.index("thigh_r")] = 0.5 * t * (1 - s_)
    W_ = laplace(o, W_, 6)
    W_ /= np.maximum(W_.sum(1, keepdims=True), 1e-9)
    for vg in list(o.vertex_groups):
        o.vertex_groups.remove(vg)
    groups = [o.vertex_groups.new(name=n) for n in BONES]
    for i in range(len(co)):
        for gi in np.where(W_[i] > 0.01)[0]:
            groups[gi].add([i], float(W_[i, gi]), "REPLACE")


skirt_weights(po_skirt)

# the white inner robe (속포): the body's cut a little off the skin, and the skirt a little inside the
# po's and a little shorter, so it never shows below it
inner = body_piece("inner", top_v)
ico = verts_np(inner)
inner.data.vertices.foreach_set("co", (ico + normals_np(inner) * 0.007).ravel())
inner.data.update()
inner_skirt = dup(po_skirt, "inner-skirt")
sk = verts_np(inner_skirt)
radial = sk[:, :2] - np.array([cx, cy])
rl = np.linalg.norm(radial, axis=1, keepdims=True)
sk[:, :2] -= radial / np.maximum(rl, 1e-6) * 0.009
low = np.clip((KNEE + 0.1 - sk[:, 2]) / 0.25, 0, 1)
sk[:, 2] += 0.03 * low   # its hem stays hidden just above the po's
inner_skirt.data.vertices.foreach_set("co", sk.ravel())
inner_skirt.data.update()

# the trousers: the legs from the waist to above the ankle, laid out onto the sculpt's trousers where
# they show below the po, full in the leg everywhere else
leg_v = (bco[:, 2] > ANKLE + 0.02) & (bco[:, 2] < WAIST + 0.04) & (arm_w < 0.2) & (hand_w < 0.1)
baji = body_piece("baji", leg_v)
lz = verts_np(baji)[:, 2]
full = 0.01 + 0.025 * np.clip((lz - ANKLE) / 0.12, 0, 1) * np.clip((CROTCH - lz) / 0.2, 0.3, 1)
cast_out(baji, SURF_BAJI, 0.12, full)

# the po and the inner robe go on over what is under them
cream = flat("inner-robe", hexcol("#ece6d8"))
for o in (inner, inner_skirt):
    o.data.materials.clear()
    o.data.materials.append(cream)
print("PUSH inner under the po", push_under(inner, po_top, 0.003), push_under(inner_skirt, po_skirt, 0.003))
print("PUSH baji under the skirts", push_under(baji, inner_skirt, 0.003), push_under(baji, inner, 0.003), push_under(baji, po_top, 0.008))

# the boots: the sculpt's, on the feet
boots = dup(shell, "shoes")
keep_faces(boots, FACE_LABEL == SHOE)
fam = weights_np(human, ["foot_l", "ball_l", "calf_l", "foot_r", "ball_r", "calf_r"])
legs_i = np.where(fam.sum(1) > 0.5)[0]
kd = KDTree(len(legs_i))
for j in legs_i:
    kd.insert(bco[j], int(j))
kd.balance()
bw = np.zeros((len(boots.data.vertices), 6))
for i, p in enumerate(verts_np(boots)):
    near = kd.find_n(p, 4)
    ws = np.array([1 / max(d, 1e-3) for _, _, d in near])
    bw[i] = (ws[:, None] * fam[[j for _, j, _ in near]]).sum(0) / ws.sum()
bw = laplace(boots, bw, 4)
for vg in list(boots.vertex_groups):
    boots.vertex_groups.remove(vg)
for k, n in enumerate(["foot_l", "ball_l", "calf_l", "foot_r", "ball_r", "calf_r"]):
    g_ = boots.vertex_groups.new(name=n)
    for i in np.where(bw[:, k] > 0.01)[0]:
        g_.add([int(i)], float(bw[i, k] / bw[i].sum()), "REPLACE")
on_rig(boots)
for o in (po_top, inner, baji):
    on_rig(o)
for o in (po_skirt, inner_skirt):
    on_rig(o)

# his feet: inside the boots, which he never takes off, so they are not there at all
foot_w = weights_np(human, ["foot_l", "ball_l", "foot_r", "ball_r"]).sum(1)
keep(human, ~((foot_w > 0.3) & (verts_np(human)[:, 2] < ANKLE + 0.05)))

# --- the clothes' colours: the sculpt's paint, baked onto each garment's own texture ---------------------
scn = bpy.context.scene
scn.render.engine = "CYCLES"
scn.cycles.device = "CPU"
scn.cycles.samples = 1
scn.render.bake.use_pass_direct = False
scn.render.bake.use_pass_indirect = False


# the sculpt's material multiplies its paint by a vertex colour (rig-sculpt.py's mask of the face
# skin); to be read from, it is only its paint
paint = bpy.data.materials.new("sculpt-paint")
paint.use_nodes = True
_t = paint.node_tree.nodes.new("ShaderNodeTexImage")
_t.image = TEX
paint.node_tree.links.new(_t.outputs["Color"], paint.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
shell.data.materials.clear()
shell.data.materials.append(paint)
# each garment reads only the sculpt's cloth of its own kind (not his hair down his back, his hands)
SOURCES = {}
for key, labels in (("po", [PO]), ("baji", [BAJI])):
    src = dup(shell, "src-" + key)
    keep_faces(src, np.isin(FACE_LABEL, labels))
    src.hide_render = True
    SOURCES[key] = src
shell.hide_render = True


# the colours each cloth is made of (the po: its green, the blue goreum and collar band, the cream cuff)
CLOTH = {"po": ["#7d9a6c", "#5f7d55", "#28485a", "#e6dcc6"], "baji": ["#2c4c45", "#21392f"]}


def bake_from_sculpt(o, size, name, source="po"):
    img = bpy.data.images.new(name, size, size)
    # where a ray finds none of the sculpt's cloth, the cloth's own colour (not black)
    base_rgb = {"po": hexcol("#7d9a6c"), "baji": hexcol("#2c4c45")}[source]
    img.pixels.foreach_set(np.tile(np.r_[base_rgb, 1.0], size * size).astype(np.float32))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.85
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    nt.nodes.active = t
    o.data.materials.clear()
    o.data.materials.append(m)
    bpy.ops.object.select_all(action="DESELECT")
    src = SOURCES[source]
    src.hide_render = False
    src.select_set(True)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, use_clear=False,
                        cage_extrusion=0.03, max_ray_distance=0.14, margin=8)
    src.hide_render = True
    px_ = np.array(img.pixels[:]).reshape(-1, 4)
    # The sculpt's paint carries its own lighting and whatever lay on the cloth (the basket's strap, the
    # hand, deep shadow), which read as stains on a cloth that moves. Each texel is taken to the nearest
    # of the cloth's own colours, keeping only a gentle share of its light and dark for the folds.
    pal = np.array([hexcol(c) for c in CLOTH[source]])
    rgb = px_[:, :3]
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    chroma = rgb / np.maximum(lum, 1e-3)[:, None]
    plum = pal @ np.array([0.3, 0.59, 0.11])
    pick = np.argmin(((chroma[:, None, :] - (pal / plum[:, None])[None]) ** 2).sum(2) + 0.6 * (lum[:, None] - plum[None]) ** 2, 1)
    shade = np.clip(lum / plum[pick], 0.82, 1.12) ** 0.6
    px_[:, :3] = pal[pick] * shade[:, None]
    img.pixels.foreach_set(px_.astype(np.float32).ravel())
    if os.environ.get("BAKEDIR"):
        img.filepath_raw = os.path.join(os.environ["BAKEDIR"], name + ".png")
        img.file_format = "PNG"
        img.save()
    img.pack()
    print("BAKED", o.name, size, "mean", px_[:, :3].mean(0).round(3), "lit", float((px_[:, :3].sum(1) > 0.02).mean()))


bake_from_sculpt(po_top, 2048, "po")
bake_from_sculpt(po_skirt, 1024, "po-skirt")
bake_from_sculpt(baji, 1024, "baji", "baji")

probe(3)

# --- his face and skin: painted in place ---------------------------------------------------------------
# Painted by where each point of skin is (at rest), so the paint rides the skin when the face moves:
# the hair at the scalp (combed up tight into the topknot), the brows, the lips, a little warmth at the
# cheeks. The colour of the skin is the sculpt's.
hm = human.data
bco = verts_np(human)
mat_names = [m.name for m in hm.materials]
fmat = np.zeros(len(hm.polygons), dtype=np.int64)
hm.polygons.foreach_get("material_index", fmat)
vmat = np.full(len(bco), -1)
for poly, mi in zip(hm.polygons, fmat):
    for v in poly.vertices:
        vmat[v] = mi
EYE_I = mat_names.index("eye")
eye_v = vmat == EYE_I
hxc = S["Head"][0][0]
EYES = {}
for side, sgn in (("l", 1), ("r", -1)):
    m_ = eye_v & ((bco[:, 0] - hxc) * sgn > 0)
    pts = bco[m_]
    EYES[side] = (pts.min(0) + pts.max(0)) / 2, (pts.max(0) - pts.min(0)).max() / 2
EYE_Z = (EYES["l"][0][2] + EYES["r"][0][2]) / 2
EYE_Y = (EYES["l"][0][1] + EYES["r"][0][1]) / 2
EYE_R = EYES["l"][1]
teeth_v = vmat == mat_names.index("teeth")
MOUTH = bco[teeth_v].mean(0) if teeth_v.any() else np.array([hxc, EYE_Y, EYE_Z - 0.065])
print("EYES", EYES["l"][0].round(3), EYES["r"][0].round(3), "r %.4f" % EYE_R, "MOUTH", MOUTH.round(3))

# (the sculpt's own face is lit and shaded in its paint; the even skin under that is this)
SKIN = np.array(hexcol("#e9c1a2"))
HAIR = np.array([0.018, 0.016, 0.02])
BROW = np.array([0.04, 0.03, 0.028])
LIP = np.array([0.80, 0.52, 0.48])
print("SKIN linear", SKIN.round(3))


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def skin_colour(P):
    """Linear RGB for skin points P (rest positions)."""
    out = np.tile(SKIN, (len(P), 1))
    rel = P - np.array([hxc, EYE_Y + 0.07, EYE_Z])
    phi = np.degrees(np.arctan2(rel[:, 0], -rel[:, 1]))           # 0 at his front, 90 at his sides
    a = np.abs(phi)
    line = np.where(a < 90, EYE_Z + 0.062 - 0.05 * smoothstep(25, 90, a), EYE_Z + 0.012 - 0.1 * smoothstep(90, 160, a))
    hair_k = smoothstep(line - 0.004, line + 0.006, P[:, 2]) * (P[:, 2] > EYE_Z - 0.2)
    # the brows: a soft, nearly straight stroke over each eye, thicker inside, thinning outward
    brow_k = np.zeros(len(P))
    front = P[:, 1] < EYE_Y + 0.02
    for side, sgn in (("l", 1), ("r", -1)):
        c, _ = EYES[side]
        u = (P[:, 0] - c[0]) * sgn                                  # outward from the nose
        y = P[:, 2] - (c[2] + EYE_R * 1.0 + 0.012)
        t = np.clip((u + 0.014) / 0.042, 0, 1)                      # 0 inner end, 1 outer end
        centre = 0.0035 * np.sin(math.pi * t) - 0.004 * t
        half = 0.0032 * (1 - 0.6 * t)
        k = (1 - smoothstep(half * 0.5, half * 1.3, np.abs(y - centre))) * smoothstep(-0.016, -0.012, u) * (1 - smoothstep(0.026, 0.03, u))
        brow_k = np.maximum(brow_k, k * front * 0.92)
    # the lips: soft rose over the mouth
    d = (P - MOUTH)
    lip_e = (d[:, 0] / 0.021) ** 2 + ((d[:, 2] + 0.001) / 0.0085) ** 2
    lip_k = (1 - smoothstep(0.5, 1.0, lip_e)) * (P[:, 1] < MOUTH[1] - 0.004) * 0.45
    # warmth at the cheeks
    cheek_k = np.zeros(len(P))
    for side, sgn in (("l", 1), ("r", -1)):
        c, _ = EYES[side]
        cc = c + np.array([sgn * 0.008, -0.01, -0.03])
        cheek_k = np.maximum(cheek_k, (1 - smoothstep(0.0, 0.024, np.linalg.norm(P - cc, axis=1))) * 0.18 * front)
    out = out * (1 - cheek_k[:, None]) + np.array([0.93, 0.62, 0.56]) * cheek_k[:, None]
    out = out * (1 - lip_k[:, None]) + LIP * lip_k[:, None]
    out = out * (1 - brow_k[:, None]) + BROW * brow_k[:, None]
    out = out * (1 - hair_k[:, None]) + HAIR * hair_k[:, None]
    return out


def raster(o, faces_mask, size, colour_fn, base):
    """Paint an image in `o`'s UV map: each texel takes the colour of the point of the surface it maps to."""
    me_ = o.data
    co = verts_np(o)
    uvd = np.zeros(len(me_.loops) * 2)
    me_.uv_layers[0].data.foreach_get("uv", uvd)
    uvd = uvd.reshape(-1, 2)
    img = np.tile(np.r_[base, 1.0], (size, size, 1)).astype(np.float32)
    P_all, T_all = [], []
    for poly in me_.polygons:
        if not faces_mask[poly.index]:
            continue
        li = list(poly.loop_indices)
        vi = list(poly.vertices)
        for k in range(1, len(li) - 1):
            tri = (0, k, k + 1)
            uv = uvd[[li[t] for t in tri]] * size
            P3 = co[[vi[t] for t in tri]]
            x0, y0 = np.floor(uv.min(0)).astype(int) - 1
            x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
            xs, ys = np.meshgrid(np.arange(max(x0, 0), min(x1, size)), np.arange(max(y0, 0), min(y1, size)))
            pt = np.stack([xs.ravel() + 0.5, ys.ravel() + 0.5], 1)
            v0, v1 = uv[1] - uv[0], uv[2] - uv[0]
            den = v0[0] * v1[1] - v1[0] * v0[1]
            if abs(den) < 1e-12:
                continue
            q = pt - uv[0]
            b1 = (q[:, 0] * v1[1] - v1[0] * q[:, 1]) / den
            b2 = (v0[0] * q[:, 1] - q[:, 0] * v0[1]) / den
            b0 = 1 - b1 - b2
            ok = (b0 > -0.02) & (b1 > -0.02) & (b2 > -0.02)
            if not ok.any():
                continue
            B = np.stack([b0, b1, b2], 1)[ok]
            P_all.append(B @ P3)
            T_all.append(np.stack([xs.ravel()[ok], ys.ravel()[ok]], 1))
    if P_all:
        P = np.concatenate(P_all)
        T = np.concatenate(T_all)
        C = colour_fn(P)
        img[T[:, 1], T[:, 0], :3] = C
    return img


def image_from(arr, name):
    size = arr.shape[0]
    im = bpy.data.images.new(name, size, size)
    im.pixels.foreach_set(arr.ravel())
    if os.environ.get("BAKEDIR"):
        im.filepath_raw = os.path.join(os.environ["BAKEDIR"], name + ".png")
        im.file_format = "PNG"
        im.save()
    im.pack()
    return im


def textured(name, im, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = im
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    return m


head_w = weights_np(human, ["Head", "neck_01"]).sum(1)
skin_faces = np.array([mat_names[m] == "skin" for m in fmat])
face_faces = skin_faces & np.array([head_w[list(p.vertices)].min() > 0.2 for p in hm.polygons])
skin_img = image_from(raster(human, face_faces, 2048, skin_colour, SKIN), "skin")
eye_faces = fmat == EYE_I


# each eye looks out through UVs of its own: a projection straight onto it from the front, so the
# iris is a circle in the middle of the eye's texture (MakeHuman's own eye UVs are a speck)
uvl = hm.uv_layers[0].data
for poly in hm.polygons:
    if fmat[poly.index] != EYE_I:
        continue
    for li, v in zip(poly.loop_indices, poly.vertices):
        side = "l" if bco[v, 0] > hxc else "r"
        c, rr = EYES[side]
        d = bco[v] - c
        d /= max(np.linalg.norm(d), 1e-9)
        uvl[li].uv = (0.5 + 0.5 * d[0], 0.5 + 0.5 * d[2])
ES = 512
yy, xx = np.mgrid[0:ES, 0:ES]
rr_ = np.hypot((xx + 0.5) / ES - 0.5, (yy + 0.5) / ES - 0.5) * 2          # 0 at the front of the eye, 1 at its side
ang = np.degrees(np.arcsin(np.clip(rr_, 0, 1)))
sclera = np.array([0.93, 0.91, 0.88])
t = smoothstep(8, 30, ang)[..., None]
iris = np.array([0.36, 0.2, 0.11]) * (1 - t) + np.array([0.16, 0.08, 0.04]) * t
k_iris = (1 - smoothstep(31, 34, ang))[..., None]
k_pupil = (1 - smoothstep(11, 13, ang))[..., None]
ec = sclera * (1 - k_iris) + iris * k_iris
ec = ec * (1 - k_pupil) + np.array([0.02, 0.015, 0.012]) * k_pupil
eye_img = image_from(np.concatenate([ec, np.ones((ES, ES, 1))], 2).astype(np.float32), "eyes")
underwear = flat("underwear", hexcol("#f2efe6"))
NEW = {"skin": textured("skin", skin_img, 0.62), "eye": textured("eye", eye_img, 0.15),
       "lash": flat("lash", (0.06, 0.045, 0.04), 0.8), "teeth": flat("teeth", (0.95, 0.93, 0.88), 0.4),
       "tongue": flat("tongue", (0.78, 0.45, 0.43), 0.5)}
for i, n in enumerate(mat_names):
    hm.materials[i] = NEW[n]
hm.materials.append(underwear)
UND = len(hm.materials) - 1
arm_w = weights_np(human, list(ARM_BONES) + FINGERS).sum(1)
fz = np.array([bco[list(p.vertices), 2].mean() for p in hm.polygons])
farm = np.array([arm_w[list(p.vertices)].max() for p in hm.polygons])
fmat[(fz > CROTCH - 0.14) & (fz < WAIST + 0.03) & (farm < 0.3) & skin_faces] = UND
hm.polygons.foreach_set("material_index", fmat)
hm.update()

# eye bones: each eye turns on a bone of its own, at its centre, so he can look at things
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
RWi = np.linalg.inv(np.array(rig.matrix_world))
for side in ("l", "r"):
    c, _ = EYES[side]
    e = rig.data.edit_bones.new(f"eye_{side}")
    e.head = Vector(RWi[:3, :3] @ c + RWi[:3, 3])
    e.tail = Vector(RWi[:3, :3] @ (c + np.array([0, -0.02, 0])) + RWi[:3, 3])
    e.parent = rig.data.edit_bones["Head"]
    e.use_deform = True
bpy.ops.object.mode_set(mode="OBJECT")
for side, sgn in (("l", 1), ("r", -1)):
    ids = [int(i) for i in np.where(eye_v & ((bco[:, 0] - hxc) * sgn > 0))[0]]
    for vg in human.vertex_groups:
        vg.remove(ids)
    human.vertex_groups.new(name=f"eye_{side}").add(ids, 1.0, "REPLACE")

# hair and boots wear the sculpt's paint alone (no vertex colour)
for o in (hair, boots) + ((flower,) if flower else ()):
    for c_ in list(o.data.color_attributes):
        o.data.color_attributes.remove(c_)
for o in (hair, boots):
    o.data.materials.clear()
    o.data.materials.append(paint)
if flower:
    on_rig(flower, {"hand_r": 1.0})

# --- the headband: black cloth round his brow, over the hair, tied at the back ------------------------
dg = bpy.context.evaluated_depsgraph_get()
tmp = bpy.data.objects.new("tmp-head", bpy.data.meshes.new("tmp-head"))
bm = bmesh.new()
for o in (human, hair):
    me_tmp = o.evaluated_get(dg).to_mesh()
    bm.from_mesh(me_tmp)
    o.evaluated_get(dg).to_mesh_clear()
hbvh = BVHTree.FromBMesh(bm)
bm.free()
BROW_Z = EYE_Z + 0.068
hc = Vector((hxc, EYE_Y + 0.075, 0))
band = bmesh.new()
rows = []
N = 72
for k, (dz, out_) in enumerate(((0.0, 0.002), (0.017, 0.002), (0.017, 0.0055), (0.0, 0.0055))):
    row = []
    for i in range(N):
        a = 2 * math.pi * i / N
        dirv = Vector((math.sin(a), -math.cos(a), 0))
        tilt = -0.03 * (1 - math.cos(a)) / 2
        z = BROW_Z + dz + tilt
        o3 = Vector((hc.x, hc.y, z)) + dirv * 0.3
        hit = hbvh.ray_cast(o3, -dirv, 0.3)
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
for side in (-1, 1):
    x0 = rows[3][N // 2].co.copy()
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
band_me.materials.append(flat("headband", hexcol("#151518"), 0.6))
on_rig(headband, {"Head": 1.0})


# --- the pieces as the stage takes them -----------------------------------------------------------------
def join(into, other):
    bpy.ops.object.select_all(action="DESELECT")
    other.select_set(True)
    into.select_set(True)
    bpy.context.view_layer.objects.active = into
    bpy.ops.object.join()


join(inner, inner_skirt)
inner.name = "inner"
join(po_top, po_skirt)
po_top.name = "po"
baji.name = "baji"
boots.name = "shoes"

# the skin that always shows (head, neck, hands, with the face's shapes) and the rest of the body,
# which the clothes cover and the stage hides while he is dressed
skin_part = dup(human, "skin")
hand_w = weights_np(human, list(HAND_BONES)).sum(1)
shows = (head_w > 0.5) & (bco[:, 2] > CUT - 0.03) | (hand_w > 0.3)
pf_show = np.array([(fmat[i] != mat_names.index("skin") and fmat[i] != UND) or bool(shows[list(p.vertices)].all())
                    for i, p in enumerate(hm.polygons)])
# MakeHuman's lashes are cards meant for an alpha texture; drawn solid, the lower ones read as a dark
# ring under each eye, so only the upper lashes are kept (as a fine dark line along the lid)
lower_lash = (fmat == mat_names.index("lash")) & (fz < EYE_Z)
keep_faces(skin_part, pf_show & ~lower_lash)
keep_faces(human, ~pf_show)
drop_keys(human)
human.name = "body"
on_rig(skin_part)
for o in (human, skin_part):
    for vg in o.vertex_groups:
        pass

PARTS = [human, skin_part, hair, inner, baji, po_top, boots, headband] + ([flower] if flower else [])
for o in PARTS:
    print("PART", o.name, len(o.data.vertices), [m.name for m in o.data.materials])
for o in list(O):
    if o.type == "MESH" and o not in PARTS:
        O.remove(o, do_unlink=True)

probe(4)

bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in PARTS:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                          export_animations=False, export_morph=True, export_morph_normal=False,
                          export_image_format="JPEG", export_jpeg_quality=88,
                          export_texcoords=True, export_normals=True, export_apply=False,
                          export_vertex_color="NONE")
print("WROTE", out)
