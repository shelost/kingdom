"""
Tailor Hallakgungi's clothes on his rigged body, as a tailor would: cut for the body, not peeled
off a statue.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/tailor-human.py -- \
        static/models/cast/hallakgungi-boy.glb static/models/cast/hallakgungi-dressed.glb <out.glb>

    HEAD=rodin (default)  the sculpt's own head, hair and headband (its painted face) on the body
    HEAD=human            the MakeHuman head with its expression shapes, under the sculpt's hair

Why: the sculpt (Rodin, image-to-3D) is one fused shell standing in a pose, with nothing under the
cloth. Cut apart it tears (dress-sculpt.py); shrink-wrapped onto a body it comes out lumpy
(dress-human.py). Here nothing of the clothes is taken from the sculpt but their measure and their
colours. Each garment is built clean, the way hanbok is cut (flat panels: a body, two sleeves, a
collar band, a sash), around the body standing in an A-pose:

- the trousers (baji): a tube for the hips and one for each leg, loose, gathered into the boots;
- the white inner robe (속포): body to below the knee, long sleeves full at the forearm (배래) and
  gathered into a black cuff, its own collar;
- the green po: body to mid-calf, flaring from the sash, with folds toward the hem; half sleeves
  open at the elbow; the dark collar band (깃) crossed left over right with its white edge
  (동정); the sash and its hanging ties.

Every piece is a regular grid, so it has no holes, tears or stray islands, and carries proper UVs
(in metres, for a woven cloth that tiles). Weights come from the body under the cloth, smoothed
over the grid; the skirts follow the hips and a share of each thigh; the sleeves are weighted
along their length. The garments are cut in the A-pose and then bound back to the skeleton's rest
(the stance the stage's moves are written for), so the stage needs no change.

Blender space: Z up, X his left, -Y forward.
"""
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index("--") + 1:]
boy_glb, dressed_glb, out = argv[:3]
HEAD = os.environ.get("HEAD", "rodin")
APOSE = math.radians(float(os.environ.get("APOSE", "32")))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=boy_glb)
O = bpy.data.objects
rig = O["Human.rig"]
for n in ("po", "inner", "baji", "Icosphere"):
    if n in O:
        O.remove(O[n], do_unlink=True)
MW = rig.matrix_world
BN = [b.name for b in rig.data.bones]
BI = {n: i for i, n in enumerate(BN)}
NB = len(BN)


def smooth01(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def weights_np(o):
    idx = {vg.index: BI[vg.name] for vg in o.vertex_groups if vg.name in BI}
    W = np.zeros((len(o.data.vertices), NB))
    for v in o.data.vertices:
        for e in v.groups:
            if e.group in idx:
                W[v.index, idx[e.group]] = e.weight
    s = W.sum(1, keepdims=True)
    return W / np.where(s > 0, s, 1)


def rest_np(o):
    a = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get("co", a)
    M = np.array(o.matrix_world)
    return a.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]


# --- the A-pose: both arms out from the sides, straight ------------------------------------------------
def aim(name, child, target):
    bpy.context.view_layer.update()
    pb, cb = rig.pose.bones[name], rig.pose.bones[child]
    head = MW @ pb.head
    cur = (MW @ cb.head) - head
    q = cur.rotation_difference(Vector(target).normalized())
    R = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head)
    pb.matrix = MW.inverted() @ R @ MW @ pb.matrix
    bpy.context.view_layer.update()


for sgn, s in ((1, "l"), (-1, "r")):
    t = (sgn * math.sin(APOSE), -0.03, -math.cos(APOSE))
    aim(f"upperarm_{s}", f"lowerarm_{s}", t)
    aim(f"lowerarm_{s}", f"hand_{s}", t)
    aim(f"hand_{s}", f"middle_01_{s}", t)
bpy.context.view_layer.update()

# what each bone does to a point of the rest pose, to carry it to the A-pose
A = np.stack([np.array(MW @ rig.pose.bones[n].matrix @ rig.data.bones[n].matrix_local.inverted() @ MW.inverted()) for n in BN])
J = {n: np.array(MW @ rig.pose.bones[n].head) for n in BN}

# the body under the cloth, as it stands in the A-pose
parts = [O["skin"], O["body"]]
W_body = np.concatenate([weights_np(o) for o in parts])
P_rest = np.concatenate([rest_np(o) for o in parts])
Mb = np.einsum("vb,bij->vij", W_body, A)
P = np.einsum("vij,vj->vi", Mb[:, :3, :3], P_rest) + Mb[:, :3, 3]


def wsum(names):
    return W_body[:, [BI[n] for n in names if n in BI]].sum(1)


ARM = {s: [n for n in BN if n.endswith("_" + s) and not n.startswith(("clavicle", "thigh", "calf", "foot", "ball", "eye"))] for s in "lr"}
LEG = {s: [f"thigh_{s}", f"calf_{s}", f"foot_{s}", f"ball_{s}"] for s in "lr"}
ARMW = wsum(ARM["l"] + ARM["r"])
HEADW = wsum(["Head"])
LEGW = {s: wsum(LEG[s]) for s in "lr"}
TORSO = (ARMW < 0.35) & (HEADW < 0.6)
# the caps of the shoulders are the robe's body too: the sleeve is sewn on below them
for s_ in "lr":
    TORSO |= (np.linalg.norm(P - J[f"upperarm_{s_}"], axis=1) < 0.08) & (P[:, 2] > J[f"upperarm_{s_}"][2] - 0.045)

NECKZ = J["neck_01"][2]
SHZ = J["upperarm_l"][2]
KNEE = (J["calf_l"][2] + J["calf_r"][2]) / 2
ANKLE = (J["foot_l"][2] + J["foot_r"][2]) / 2
mid = (np.abs(P[:, 0]) < 0.025) & (W_body[:, BI["pelvis"]] > 0.3) & (P[:, 2] < J["pelvis"][2])
CROTCH = float(P[mid, 2].min()) if mid.any() else J["thigh_l"][2] - 0.07
shoes_z = rest_np(O["shoes"])[:, 2]
BOOT_TOP = float(np.percentile(shoes_z, 99))
Z_TOP = NECKZ + 0.04
Z_SASH = J["spine_02"][2] + 0.03
HEM_PO = float(os.environ.get("HEM", "0.335"))
HEM_INNER = HEM_PO + 0.03
print("LEVELS neck %.3f shoulder %.3f sash %.3f crotch %.3f knee %.3f ankle %.3f boot %.3f" % (NECKZ, SHZ, Z_SASH, CROTCH, KNEE, ANKLE, BOOT_TOP))


# --- rings round the body ---------------------------------------------------------------------------------
def hull2d(pts):
    pts = sorted(map(tuple, pts))
    if len(pts) < 3:
        return np.array(pts)

    def half(seq):
        h = []
        for p in seq:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h

    lo, up = half(pts), half(reversed(pts))
    return np.array(lo[:-1] + up[:-1])


NA = 120
ANG = np.linspace(-math.pi, math.pi, NA, endpoint=False)   # 0 is his front, +90° his left; the seam is at the back
DIR = np.stack([np.sin(ANG), -np.cos(ANG)], 1)


def ring_radii(pts2, c):
    """How far the outline of `pts2` (their convex hull) lies from `c`, in each of the NA directions."""
    h = hull2d(pts2 - c)
    a, b = h, np.roll(h, -1, 0)
    e = b - a
    r = np.zeros(NA)
    for i in range(NA):
        d = DIR[i]
        den = d[0] * e[:, 1] - d[1] * e[:, 0]
        with np.errstate(divide="ignore", invalid="ignore"):
            t = (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / den
            s = (a[:, 0] * d[1] - a[:, 1] * d[0]) / den
        ok = (np.abs(den) > 1e-12) & (s >= -1e-6) & (s <= 1 + 1e-6) & (t > 0)
        r[i] = t[ok].max() if ok.any() else 0
    return r


def blur_ring(r, n=2):
    for _ in range(n):
        r = (np.roll(r, 1, -1) + r * 2 + np.roll(r, -1, -1)) / 4
    return r


def blur_z(a, n=1):
    for _ in range(n):
        b = a.copy()
        b[1:-1] = (a[:-2] + a[1:-1] * 2 + a[2:]) / 4
        a = b
    return a


def slab(mask, z, d=0.012):
    for _ in range(5):
        m = mask & (np.abs(P[:, 2] - z) < d)
        if m.sum() >= 14:
            return P[m]
        d *= 1.6
    return P[m]


def outline(zs, mask_fn):
    """Centres and outline radii of the body at each height: [NZ, 2], [NZ, NA]."""
    C = np.zeros((len(zs), 2))
    pts = []
    for k, z in enumerate(zs):
        p = slab(mask_fn(z), z)[:, :2]
        pts.append(p)
        C[k] = (p.min(0) + p.max(0)) / 2
    C = blur_z(C, 6)
    R = np.stack([ring_radii(p, C[k]) for k, p in enumerate(pts)])
    return C, R


def torso_mask(z):
    return TORSO if z > CROTCH + 0.01 else ((LEGW["l"] + LEGW["r"]) > 0.5)


class Sheet:
    """A grid of cloth: rows down, columns round. Positions are in the A-pose; weights per bone."""

    def __init__(self, pos, W, uv, mat):
        self.pos, self.W, self.uv, self.mat = pos, W, uv, mat
        self.hole = np.zeros((pos.shape[0] - 1, pos.shape[1] - 1), bool)


def close(a):
    """Repeat the first column at the end: the grid meets itself at the seam."""
    return np.concatenate([a, a[:, :1]], 1)


TILE = 16.0   # the weave repeats every 6 cm


def body_weights(pos, mask, k=8):
    """Weights for cloth lying on the body: those of the nearest skin, a few points blended."""
    idx = np.nonzero(mask)[0]
    kd = KDTree(len(idx))
    for i, j in enumerate(idx):
        kd.insert(P[j], i)
    kd.balance()
    out_w = np.zeros((*pos.shape[:-1], NB))
    for a in np.ndindex(*pos.shape[:-1]):
        acc = np.zeros(NB)
        for _, i, d in kd.find_n(pos[a], k):
            acc += W_body[idx[i]] / (d + 0.01)
        out_w[a] = acc / acc.sum()
    return out_w


def smooth_weights(W, n=4, ring=True):
    for _ in range(n):
        up = np.concatenate([W[:1], W[:-1]])
        dn = np.concatenate([W[1:], W[-1:]])
        if ring:
            lf, rt = np.roll(W, 1, 1), np.roll(W, -1, 1)
        else:
            lf = np.concatenate([W[:, :1], W[:, :-1]], 1)
            rt = np.concatenate([W[:, 1:], W[:, -1:]], 1)
        W = (W * 2 + up + dn + lf + rt) / 6
    return W / W.sum(-1, keepdims=True)


# a robe flares to the sides more than to the front and back
FLARE = 0.5 + 0.5 * np.abs(np.sin(ANG)) ** 1.4
FOLD = 0.55 * np.sin(9 * ANG + 0.7) + 0.4 * np.sin(14 * ANG + 2.1) + 0.3 * np.sin(5 * ANG + 4.0)


def robe(z_bot, ease, flare, mat, under=None):
    """
    A robe's body, collar to hem: on the shoulders and chest it lies on the body with a little ease;
    from the chest it hangs straight; the sash draws it in; below the sash it flares to the hem and
    falls into folds. `under`: a robe worn over this one, which this one must stay inside.
    """
    zs = np.concatenate([np.arange(Z_TOP, SHZ - 0.07, -0.006), np.arange(SHZ - 0.07, z_bot, -0.014), [z_bot]])
    C, R = outline(zs, torso_mask)
    m = np.interp(zs, [z_bot, SHZ - 0.07, SHZ + 0.03, Z_TOP], [0.024, 0.013, 0.012, 0.008]) * ease
    r = blur_ring(R + m[:, None], 3)
    hull = blur_ring(R, 2)
    ks = int(np.argmin(np.abs(zs - Z_SASH)))
    kc = int(np.argmin(np.abs(zs - (SHZ - 0.08))))
    # from the chest it hangs: never closer in than the row above, a little fuller
    for k in range(kc + 1, ks + 1):
        r[k] = np.maximum(r[k], r[k - 1] - 0.8 * (zs[k - 1] - zs[k]))
    # the sash draws it in
    g = 0.9 * np.exp(-((zs - Z_SASH) / 0.035) ** 2)[:, None]
    r = r * (1 - g) + (hull + 0.015 * ease) * g
    # below the sash it flares
    for k in range(ks + 1, len(zs)):
        r[k] = np.maximum(hull[k] + 0.026 * ease, r[k - 1] + flare * FLARE * (zs[k - 1] - zs[k]))
    r = blur_z(r, 2)
    # folds, deeper toward the hem; the body is never closer than a finger
    amp = 0.15 * smooth01(Z_SASH - 0.04, z_bot, zs) ** 1.3
    r = np.maximum(r * (1 + amp[:, None] * FOLD[None, :]), hull + 0.012)
    r = np.maximum(r, R + 0.006 * ease)
    if under is not None:
        n = min(len(zs), under.r.shape[0])
        r[:n] = np.minimum(r[:n], under.r[:n] - (0.007 + 0.012 * smooth01(Z_SASH, CROTCH, zs[:n]))[:, None])
        r = np.maximum(r, R + 0.004)
    pos = np.zeros((len(zs), NA, 3))
    pos[..., 0] = C[:, None, 0] + r * DIR[None, :, 0]
    pos[..., 1] = C[:, None, 1] + r * DIR[None, :, 1]
    pos[..., 2] = zs[:, None]
    # weights: the body's above the legs; below, the hips and a share of each thigh
    W = body_weights(pos, TORSO)
    for s in "lr":   # an arm lifting takes the shoulder seam with it, not the whole side of the robe
        for n in ARM[s]:
            W[..., BI[n]] *= 0.45
    W /= W.sum(-1, keepdims=True)
    f = 0.96 * (1 - smooth01(CROTCH - 0.14, CROTCH + 0.08, zs))[:, None]
    shin = 0.4 * (1 - smooth01(KNEE - 0.14, KNEE, zs))[:, None]
    sx = np.sin(ANG)[None, :]
    gl = smooth01(-0.18, 0.18, sx)
    gr = 1 - gl
    skirt = np.zeros_like(W)
    skirt[..., BI["thigh_l"]] = f * gl * (1 - shin)
    skirt[..., BI["thigh_r"]] = f * gr * (1 - shin)
    skirt[..., BI["calf_l"]] = f * gl * shin
    skirt[..., BI["calf_r"]] = f * gr * shin
    skirt[..., BI["pelvis"]] = 1 - f
    b = smooth01(CROTCH + 0.10, CROTCH - 0.02, zs)[:, None, None]
    W = smooth_weights(W * (1 - b) + skirt * b, 5)
    if under is not None:
        n = min(len(zs), under.W0.shape[0])
        W[:n] = under.W0[:n]
    u_m = np.cumsum(np.concatenate([[0], np.full(NA - 1, 2 * math.pi * float(r.mean()) / NA)]))
    uv = np.stack([np.broadcast_to(u_m[None, :], r.shape), np.broadcast_to(zs[:, None], r.shape)], -1) * TILE
    sh = Sheet(close(pos), close(W), np.concatenate([uv, uv[:, :1] + [[2 * math.pi * float(r.mean()) * TILE, 0]]], 1), mat)
    sh.zs, sh.r, sh.C, sh.W0 = zs, r, C, W
    return sh


def sample(sh, ang_deg, z):
    """A point of a robe's body by angle and height: position, outward normal, weights."""
    zs = sh.zs
    kf = float(np.interp(-z, -zs, np.arange(len(zs))))
    jf = ((ang_deg + 180.0) % 360.0) / 360.0 * NA
    k0, j0 = min(int(kf), len(zs) - 2), int(jf) % NA
    a, b = kf - k0, jf - int(jf)

    def lerp(F):
        return (F[k0, j0] * (1 - b) + F[k0, j0 + 1] * b) * (1 - a) + (F[k0 + 1, j0] * (1 - b) + F[k0 + 1, j0 + 1] * b) * a

    p, w = lerp(sh.pos), lerp(sh.W)
    du = sh.pos[k0, j0 + 1] - sh.pos[k0, j0]
    dv = sh.pos[k0 + 1, j0] - sh.pos[k0, j0]
    n = np.cross(dv, du)
    n /= np.linalg.norm(n) + 1e-12
    c = np.array([*sh.C[k0], p[2]])
    if np.dot(n, p - c) < 0:
        n = -n
    return p, n, w


def band(sh, path, width, lift, mat, toward=None, edge=0.0, edge_mat=None, step=0.008):
    """
    A strip of cloth laid along a path on a robe (angle in degrees, height), raised `lift` off it with
    its edges turned down. `edge`: a second colour along the side nearer `toward` (the white 동정).
    """
    pts = []
    for (a0, z0), (a1, z1) in zip(path[:-1], path[1:]):
        p0, p1 = sample(sh, a0, z0)[0], sample(sh, a1, z1)[0]
        n = max(2, int(np.linalg.norm(p1 - p0) / step) + int(abs(a1 - a0) / 6))
        for i in range(n):
            t = i / n
            pts.append((a0 + (a1 - a0) * t, z0 + (z1 - z0) * t))
    pts.append(path[-1])
    S = [sample(sh, a, z) for a, z in pts]
    Pp = np.array([s[0] for s in S])
    Nn = np.array([s[1] for s in S])
    Ww = np.array([s[2] for s in S])
    T = np.gradient(Pp, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    side = np.cross(Nn, T)
    side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-12
    if toward is not None:
        flip = np.einsum("ij,ij->i", side, np.asarray(toward)[None, :] - Pp) < 0
        # one side for the whole strip: whichever most of it agrees on
        if flip.mean() > 0.5:
            side = -side
    h = width / 2
    cols = [(-h - 0.004, 0.0), (-h, lift), (h - edge, lift), (h, lift), (h + 0.004, 0.0)] if edge else [(-h - 0.004, 0.0), (-h, lift), (h, lift), (h + 0.004, 0.0)]
    pos = np.stack([Pp + side * a + Nn * l for a, l in cols], 1)
    W = np.repeat(Ww[:, None, :], len(cols), 1)
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pp, axis=0), axis=1))])
    uv = np.stack([np.broadcast_to(along[:, None], pos.shape[:2]), np.broadcast_to(np.array([c[0] for c in cols])[None, :], pos.shape[:2])], -1) * TILE
    out_sheets = []
    if edge:
        a = Sheet(pos[:, :3], W[:, :3], uv[:, :3], mat)
        b = Sheet(pos[:, 2:], W[:, 2:], uv[:, 2:], edge_mat)
        out_sheets += [a, b]
    else:
        out_sheets.append(Sheet(pos, W, uv, mat))
    return out_sheets


def vee(sh, half_deg, cross):
    """Open the front of a robe above its collar line: from each side of the neck down to `cross` (angle, height)."""
    ca, cz = cross
    zt = Z_TOP - 0.012

    def line(a):
        if a >= ca:
            return cz + (zt - cz) * (a - ca) / (half_deg - ca)
        return cz + (zt - cz) * (ca - a) / (ca + half_deg)

    ang = np.degrees(ANG)
    for j in range(NA):
        a = (ang[j] + ang[(j + 1) % NA]) / 2 if j < NA - 1 else 180.0
        if abs(a) >= half_deg:
            continue
        for k in range(len(sh.zs) - 1):
            if (sh.zs[k] + sh.zs[k + 1]) / 2 > line(a):
                sh.hole[k, j] = True


# --- sleeves ---------------------------------------------------------------------------------------------------
def limb_radius(a, b, mask, at=0.5, span=0.15):
    d = b - a
    L = np.linalg.norm(d)
    d = d / L
    rel = P[mask] - a
    t = rel @ d
    m = (t > L * (at - span)) & (t < L * (at + span))
    if m.sum() < 6:
        return 0.045
    off = rel[m] - np.outer(t[m], d)
    return float(np.percentile(np.linalg.norm(off, axis=1), 85))


NS = 28


def sleeve(s, table, t_end, mat, cuff=None, bend=True, clear=0.013, t0=0.0):
    """
    A sleeve: rings along the arm from the armhole (a straight seam at the side of the body, as hanbok
    is cut) outward. `table`: (t, half-height, half-width) with t = 0 at the shoulder, 1 at the elbow,
    2 at the wrist. The cloth hangs from the top of the arm. `cuff`: (t, material) from where the
    cuff's colour starts.
    """
    sgn = 1 if s == "l" else -1
    Sh, El, Wr = J[f"upperarm_{s}"], J[f"lowerarm_{s}"], J[f"hand_{s}"]
    arm_mask = wsum(ARM[s]) > 0.5
    rad = [limb_radius(Sh, El, arm_mask, 0.5), limb_radius(El, Wr, arm_mask, 0.3), limb_radius(El, Wr, arm_mask, 0.9, 0.1)]
    ts = np.linspace(t0, t_end, int(26 * (t_end - t0)) + 2)
    tt, hv, hu = (np.array(c) for c in zip(*table))
    side = np.array([sgn, 0.0, 0.0])
    rows, Wrows, vs = [], [], []
    for t in ts:
        ax = (El - Sh) if t <= 1 else (Wr - El)
        ax = ax / np.linalg.norm(ax)
        q = Sh + (El - Sh) * t if t <= 1 else El + (Wr - El) * (t - 1)
        # the ring stands upright at the armhole and turns square to the arm a third of the way down
        k = float(smooth01(0, 0.35, t))
        n = side * (1 - k) + ax * k
        n /= np.linalg.norm(n)
        v = np.array([0, 0, -1.0]) - n * (-n[2])
        v /= np.linalg.norm(v)
        u = np.cross(n, v)
        rv, ru = float(np.interp(t, tt, hv)), float(np.interp(t, tt, hu))
        limb = float(np.interp(t, [0, 1, 1.3, 2], [rad[0], rad[0] * 0.92, rad[1], rad[2]]))
        droop = (rv - (limb + clear)) * k + 0.03 * (1 - k)
        c = q + v * droop - side * 0.012 * (1 - k)
        ph = np.linspace(0, 2 * math.pi, NS, endpoint=False)
        sv = np.sin(ph)
        ring = c[None, :] + u[None, :] * (np.cos(ph) * ru)[:, None] + v[None, :] * (sv * rv * np.where(sv > 0, 0.82, 1.0))[:, None]
        rows.append(ring)
        w = np.zeros(NB)
        a = min(1.0, t / 0.3)
        lo = float(smooth01(0.9, 1.2, t)) if bend else 0.0
        w[BI[f"upperarm_{s}"]] = (0.3 + 0.7 * a) * (1 - lo)
        w[BI[f"clavicle_{s}"]] = 0.3 * (1 - a)
        w[BI["spine_03"]] = 0.4 * (1 - a)
        w[BI[f"lowerarm_{s}"]] = lo
        Wrows.append(np.repeat(w[None, :] / w.sum(), NS, 0))
        vs.append(np.linalg.norm(q - Sh) if t <= 1 else np.linalg.norm(El - Sh) + np.linalg.norm(q - El))
    pos, W = np.array(rows), np.array(Wrows)
    girth = np.cumsum(np.concatenate([[0], np.linalg.norm(np.diff(close(pos), axis=1), axis=2).mean(0)]))
    uv = np.stack([np.broadcast_to(girth[None, :], (len(ts), NS + 1)), np.broadcast_to(np.array(vs)[:, None], (len(ts), NS + 1))], -1) * TILE
    pos, W = close(pos), close(W)
    if cuff:
        kc = int(np.searchsorted(ts, cuff[0]))
        return [Sheet(pos[:kc + 1], W[:kc + 1], uv[:kc + 1], mat), Sheet(pos[kc:], W[kc:], uv[kc:], cuff[1])]
    return [Sheet(pos, W, uv, mat)]


# --- trousers ------------------------------------------------------------------------------------------------
def leg(s, mat):
    zs = np.concatenate([np.arange(CROTCH + 0.05, BOOT_TOP - 0.05, -0.012), [BOOT_TOP - 0.05]])
    mask = LEGW[s] > 0.5
    C, R = outline(zs, lambda z: mask)
    full = 0.012 + 0.02 * smooth01(KNEE + 0.06, KNEE - 0.04, zs) + 0.03 * np.exp(-((zs - (BOOT_TOP + 0.13)) / 0.11) ** 2)
    ease = np.where(zs > BOOT_TOP + 0.01, full, np.interp(zs, [BOOT_TOP - 0.05, BOOT_TOP + 0.01], [0.004, 0.02]))
    gather = 0.006 * np.sin((zs - BOOT_TOP) * 2 * math.pi / 0.04) * smooth01(BOOT_TOP + 0.16, BOOT_TOP + 0.02, zs)
    r = blur_ring(R, 3) + (ease + gather)[:, None]
    r = r * (1 + 0.018 * np.sin(7 * ANG + (1.3 if s == "l" else 2.9))[None, :] * smooth01(CROTCH, KNEE, zs)[::-1][:, None] * 0 + 0)
    pos = np.zeros((len(zs), NA, 3))
    pos[..., 0] = C[:, None, 0] + r * DIR[None, :, 0]
    pos[..., 1] = C[:, None, 1] + r * DIR[None, :, 1]
    pos[..., 2] = zs[:, None]
    W = smooth_weights(body_weights(pos, mask | (W_body[:, BI["pelvis"]] > 0.5)), 3)
    u_m = np.arange(NA + 1) * (2 * math.pi * float(r.mean()) / NA)
    uv = np.stack([np.broadcast_to(u_m[None, :], (len(zs), NA + 1)), np.broadcast_to(zs[:, None], (len(zs), NA + 1))], -1) * TILE
    return Sheet(close(pos), close(W), uv, mat)


def hips(mat):
    zs = np.arange(Z_SASH + 0.03, CROTCH - 0.035, -0.012)
    C, R = outline(zs, torso_mask)
    r = blur_ring(R, 3) + 0.014
    pos = np.zeros((len(zs), NA, 3))
    pos[..., 0] = C[:, None, 0] + r * DIR[None, :, 0]
    pos[..., 1] = C[:, None, 1] + r * DIR[None, :, 1]
    pos[..., 2] = zs[:, None]
    W = body_weights(pos, TORSO)
    for s in "lr":
        for n in ARM[s]:
            W[..., BI[n]] = 0
    W = smooth_weights(W / W.sum(-1, keepdims=True), 3)
    u_m = np.arange(NA + 1) * (2 * math.pi * float(r.mean()) / NA)
    uv = np.stack([np.broadcast_to(u_m[None, :], (len(zs), NA + 1)), np.broadcast_to(zs[:, None], (len(zs), NA + 1))], -1) * TILE
    return Sheet(close(pos), close(W), uv, mat)


# --- cloth: a plain weave, as a colour and as a relief -----------------------------------------------
def hexcol(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def weave_height(size=256, threads=32, seed=3):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / size
    cx, cy = np.floor(x * threads), np.floor(y * threads)
    over = ((cx + cy) % 2) == 0
    warp = np.abs(np.sin(math.pi * threads * x)) ** 0.6
    weft = np.abs(np.sin(math.pi * threads * y)) ** 0.6
    h = np.where(over, warp * (0.7 + 0.3 * weft), weft * (0.7 + 0.3 * warp))
    # threads are not all alike
    h *= 1 + 0.12 * (rng.random(threads)[cx.astype(int)] - 0.5) + 0.12 * (rng.random(threads)[cy.astype(int)] - 0.5)
    return h / h.max()


HGT = weave_height()


def image_from(arr, name, data=False):
    size = arr.shape[0]
    im = bpy.data.images.new(name, size, size, alpha=False)
    if data:
        im.colorspace_settings.name = "Non-Color"
    px = np.ones((size, size, 4), np.float32)
    px[..., :3] = arr
    im.pixels.foreach_set(px.ravel())
    im.pack()
    return im


gy, gx = np.gradient(HGT)
gx = np.gradient(np.concatenate([HGT[:, -1:], HGT, HGT[:, :1]], 1), axis=1)[:, 1:-1]
gy = np.gradient(np.concatenate([HGT[-1:], HGT, HGT[:1]], 0), axis=0)[1:-1]
nrm = np.stack([-gx * 6, -gy * 6, np.ones_like(HGT)], -1)
nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
NORMAL = image_from(nrm * 0.5 + 0.5, "weave-normal", data=True)


def cloth(name, colour, rough=0.82, depth=0.1):
    """A woven cloth of one colour: the weave is in the colour (a little) and in the relief."""
    rgb = hexcol(colour)
    arr = rgb[None, None, :] * (1 - depth / 2 + depth * HGT)[..., None]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = image_from(np.clip(arr, 0, 1), name + "-weave")
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = NORMAL
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 0.45
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    m.diffuse_color = (*rgb ** 2.2, 1)
    return m


# the sculpt's own colours, read off its paint
MAT = {
    "po": cloth("cloth-po", "#5f7b50"),
    "git": cloth("cloth-git", "#1a3d5a"),
    "white": cloth("cloth-white", "#f4efe2", depth=0.07),
    "inner": cloth("cloth-inner", "#efe6d0", depth=0.08),
    "cuff": cloth("cloth-cuff", "#1d1d21"),
    "baji": cloth("cloth-baji", "#1f5749"),
}


# --- the pieces made into meshes, and bound to the skeleton at rest ----------------------------------------
def make(name, sheets):
    verts, faces, uvs, mats, Ws = [], [], [], [], []
    names = []
    base = 0
    for sh in sheets:
        nr, nc = sh.pos.shape[:2]
        verts.append(sh.pos.reshape(-1, 3))
        Ws.append(sh.W.reshape(-1, NB))
        uvs.append(sh.uv.reshape(-1, 2))
        if sh.mat.name not in names:
            names.append(sh.mat.name)
        mi = names.index(sh.mat.name)
        for k in range(nr - 1):
            for j in range(nc - 1):
                if sh.hole[k, j]:
                    continue
                a = base + k * nc + j
                faces.append((a, a + nc, a + nc + 1, a + 1))
                mats.append(mi)
        base += nr * nc
    V, W, UV = np.concatenate(verts), np.concatenate(Ws), np.concatenate(uvs)
    # four bones to a point at most
    drop = np.argsort(W, 1)[:, :-4]
    np.put_along_axis(W, drop, 0, 1)
    W /= W.sum(1, keepdims=True)
    # from the A-pose back to the skeleton's rest: undo what the bones did
    M = np.einsum("vb,bij->vij", W, A)
    V4 = np.concatenate([V, np.ones((len(V), 1))], 1)
    Vr = np.linalg.solve(M, V4[..., None])[:, :3, 0]
    me = bpy.data.meshes.new(name)
    me.from_pydata(Vr.tolist(), [], faces)
    me.update()
    uvl = me.uv_layers.new(name="UVMap")
    loops = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", loops)
    uvl.data.foreach_set("uv", UV[loops].ravel())
    for n in names:
        me.materials.append(bpy.data.materials[n])
    me.polygons.foreach_set("material_index", mats)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    used = np.nonzero(W.sum(0) > 0)[0]
    for b in used:
        vg = o.vertex_groups.new(name=BN[b])
        for i in np.nonzero(W[:, b] > 0)[0]:
            vg.add([int(i)], float(W[i, b]), "REPLACE")
    # the seam of each tube closes, and every face looks outward
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o.parent = rig
    o.matrix_parent_inverse = MW.inverted()
    o.modifiers.new("rig", "ARMATURE").object = rig
    print("MADE", name, len(me.vertices), "verts", len(me.polygons), "faces", names)
    return o


NECK_TOP = np.array([J["neck_01"][0], J["neck_01"][1], Z_TOP + 0.08])

# the po
po_body = robe(HEM_PO, 1.0, 0.36, MAT["po"])
CROSS = (-4.0, Z_TOP - 0.125)
vee(po_body, 40.0, CROSS)
zt = Z_TOP - 0.012
git = band(po_body, [(-56.0, Z_SASH + 0.012), CROSS, (40.0, zt), (110.0, zt), (180.0, zt), (250.0, zt), (320.0, zt), (356.0, CROSS[1])],
           0.036, 0.004, MAT["git"], toward=NECK_TOP, edge=0.011, edge_mat=MAT["white"])
sash = band(po_body, [(a, Z_SASH) for a in range(-180, 181, 12)], 0.05, 0.005, MAT["git"])
ties = band(po_body, [(12.0, Z_SASH - 0.01), (10.0, Z_SASH - 0.36)], 0.036, 0.008, MAT["git"]) + \
    band(po_body, [(17.0, Z_SASH - 0.01), (21.0, Z_SASH - 0.27)], 0.034, 0.011, MAT["git"]) + \
    band(po_body, [(10.0, Z_SASH + 0.004), (20.0, Z_SASH - 0.004)], 0.056, 0.015, MAT["git"])
po_sleeves = []
for s in "lr":
    po_sleeves += sleeve(s, [(0, 0.088, 0.068), (0.4, 0.094, 0.074), (0.97, 0.106, 0.084)], 0.97, MAT["po"], bend=False, clear=0.017)
po = make("po", [po_body] + git + sash + ties + po_sleeves)

# the inner robe
in_body = robe(HEM_INNER, 0.62, 0.33, MAT["inner"], under=po_body)
IN_CROSS = (-3.0, Z_TOP - 0.068)
vee(in_body, 31.0, IN_CROSS)
in_collar = band(in_body, [IN_CROSS, (31.0, zt), (105.0, zt), (180.0, zt), (255.0, zt), (329.0, zt), (357.0, IN_CROSS[1])], 0.026, 0.003, MAT["white"], toward=NECK_TOP)
in_sleeves = []
for s in "lr":
    in_sleeves += sleeve(s, [(0, 0.056, 0.042), (0.25, 0.06, 0.048), (0.5, 0.068, 0.054), (1.0, 0.076, 0.058), (1.45, 0.088, 0.062), (1.8, 0.058, 0.046), (1.9, 0.041, 0.037), (2.0, 0.041, 0.037)],
                         2.0, MAT["inner"], cuff=(1.88, MAT["cuff"]), clear=0.007, t0=0.1)
inner = make("inner", [in_body] + in_collar + in_sleeves)

# the trousers
baji = make("baji", [hips(MAT["baji"]), leg("l", MAT["baji"]), leg("r", MAT["baji"])])

for pb in rig.pose.bones:
    pb.matrix_basis = Matrix.Identity(4)
bpy.context.view_layer.update()


# --- the body the clothes leave bare ---------------------------------------------------------------------------
def keep_faces(o, fmask):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not fmask[f.index]], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()


def dup(obj, name):
    o = obj.copy()
    o.data = obj.data.copy()
    o.name = name
    o.data.name = name
    bpy.context.scene.collection.objects.link(o)
    return o


def drop_keys(o):
    if o.data.shape_keys:
        for kb in list(o.data.shape_keys.key_blocks)[::-1]:
            o.shape_key_remove(kb)


def face_all(o, vmask):
    return np.array([bool(vmask[list(p.vertices)].all()) for p in o.data.polygons])


body = O["body"]
parts_out = [body, po, inner, baji, O["shoes"]] + ([O["flower"]] if "flower" in O else [])
if HEAD == "rodin":
    for n in ("hair", "headband"):
        O.remove(O[n], do_unlink=True)
    before = set(O)
    bpy.ops.import_scene.gltf(filepath=dressed_glb)
    new = [o for o in O if o not in before]
    head = next(o for o in new if o.type == "MESH" and o.name.split(".")[0] == "head")
    hb = next(o for o in new if o.type == "MESH" and o.name.split(".")[0] == "headband")
    for o in (head, hb):
        o.parent = rig
        o.matrix_parent_inverse = MW.inverted()
        o.modifiers.clear()
        o.modifiers.new("rig", "ARMATURE").object = rig
    for o in new:
        if o not in (head, hb):
            O.remove(o, do_unlink=True)
    head.name, hb.name = "head", "headband"
    # The sculpt's head was cut out by colour and came with scraps of its collar round the neck (white
    # and blue). They go: below the chin, only skin and hair are kept.
    hm = head.data
    tex = next(n.image for n in hm.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and n.image)
    tw, th = tex.size
    px = np.array(tex.pixels[:], np.float32).reshape(th, tw, -1)[..., :3]
    hz = rest_np(head)[:, 2]
    uvs = np.empty(len(hm.loops) * 2)
    hm.uv_layers[0].data.foreach_get("uv", uvs)
    uvs = uvs.reshape(-1, 2)
    ok = np.ones(len(hm.polygons), bool)
    hco = rest_np(head)
    nx, ny = J["neck_01"][0], J["neck_01"][1]
    chin = []
    for f in hm.polygons:
        top = hz[list(f.vertices)].max()
        if top > NECKZ + 0.14:
            continue
        u, v = uvs[list(f.loop_indices)].mean(0)
        r_, g_, b_ = px[int((v % 1) * (th - 1)), int((u % 1) * (tw - 1))]
        lum = (r_ + g_ + b_) / 3
        skinlike = (r_ - b_ > 0.14) and (r_ - g_ > 0.07) and (g_ > b_)
        navy = b_ - r_ > 0.05
        pale = min(r_, g_, b_) > 0.42 and max(r_, g_, b_) - min(r_, g_, b_) < 0.2 and not skinlike
        cx_, cy_, cz_ = hco[list(f.vertices)].mean(0)
        if top > NECKZ + 0.085:
            # at the height of the chin: the collar stood up at the sides and the back
            ok[f.index] = not ((navy or pale) and math.hypot(cx_ - nx, cy_ - ny) < 0.14)
            if skinlike and top < NECKZ + 0.12:
                chin.append((r_, g_, b_))
            continue
        # under the chin only the hair that hangs beside and behind the neck stays: the neck is new
        tail = lum < 0.2 and not navy and (cy_ > ny + 0.04 or abs(cx_ - nx) > 0.085)
        ok[f.index] = bool(tail or (skinlike and cz_ > NECKZ + 0.066))
    print("HEAD scraps cut", int((~ok).sum()), "of", len(ok))
    keep_faces(head, ok)
    # A neck of its own, from inside the collars up into the head: a plain column in the colour under
    # the sculpt's chin, turning with the neck below and the head above.
    lin = lambda c: ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
    tone = np.median(np.array(chin), 0) if chin else np.array([0.85, 0.66, 0.55])
    nm_ = bpy.data.materials.new("neck")
    nm_.use_nodes = True
    bs = nm_.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = (lin(float(tone[0])), lin(float(tone[1])), lin(float(tone[2])), 1)
    bs.inputs["Roughness"].default_value = 0.6
    kb = int(np.argmin(np.abs(in_body.zs - (Z_TOP - 0.085))))
    a0 = np.array([in_body.C[kb][0], in_body.C[kb][1], in_body.zs[kb]])
    a1 = np.array(J["Head"]) + np.array([0, 0.006, 0.03])
    fit = float(in_body.r[:kb + 1].min()) - 0.006
    NR, NSEG = 16, 28
    nv, nf, nw = [], [], []
    for i in range(NR):
        t = i / (NR - 1)
        c = a0 + (a1 - a0) * t
        rx = min(0.043, fit)
        ry = min(0.047, fit)
        for k in range(NSEG):
            ph = 2 * math.pi * k / NSEG
            nv.append((c[0] + rx * math.sin(ph), c[1] - ry * math.cos(ph), c[2]))
            nw.append(float(smooth01(0.35, 0.9, t)))
    for i in range(NR - 1):
        for k in range(NSEG):
            k2 = (k + 1) % NSEG
            nf.append((i * NSEG + k, i * NSEG + k2, (i + 1) * NSEG + k2, (i + 1) * NSEG + k))
    me_ = bpy.data.meshes.new("neck")
    me_.from_pydata(nv, [], nf)
    me_.materials.append(nm_)
    for p_ in me_.polygons:
        p_.use_smooth = True
    neck = bpy.data.objects.new("neck", me_)
    bpy.context.scene.collection.objects.link(neck)
    for bone, sel in (("neck_01", lambda w: 1 - w), ("Head", lambda w: w)):
        vg = neck.vertex_groups.new(name=bone)
        for i, w in enumerate(nw):
            if sel(w) > 0:
                vg.add([i], sel(w), "REPLACE")
    bm = bmesh.new()
    bm.from_mesh(me_)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me_)
    bm.free()
    neck.parent = rig
    neck.matrix_parent_inverse = MW.inverted()
    neck.modifiers.new("rig", "ARMATURE").object = rig
    # of the body's own skin only the hands are wanted
    skin = O["skin"]
    sw = weights_np(skin)
    hands = sw[:, [BI[n] for n in ARM["l"] + ARM["r"] if not n.startswith(("upperarm", "lowerarm"))]].sum(1) > 0.3
    skin_only = np.array([p.material_index == 0 for p in skin.data.polygons])
    drop_keys(skin)
    keep_faces(skin, face_all(skin, hands) & skin_only)
    skin.name = "hands"
    parts_out += [neck]
    parts_out += [skin, head, hb]
else:
    parts_out += [O["skin"], O["hair"], O["headband"]]

for o in list(O):
    if o.type == "MESH" and o not in parts_out:
        O.remove(o, do_unlink=True)
for o in parts_out:
    print("PART", o.name, len(o.data.vertices), [m.name for m in o.data.materials])

bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in parts_out:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                          export_animations=False, export_morph=HEAD != "rodin", export_morph_normal=False,
                          export_image_format="JPEG", export_jpeg_quality=90,
                          export_texcoords=True, export_normals=True, export_apply=False,
                          export_vertex_color="ACTIVE" if HEAD == "rodin" else "NONE", export_all_vertex_colors=False)
print("WROTE", out)
