"""
Wolseong (월성), the Moon Palace of Silla: the ground of the whole site, at true scale and in place.

    node scripts/blender/dump-wolseong.mjs /tmp/scenes
    ~/blender/blender -b --python scripts/blender/wolseong-ground.py -- static/models/scenes/wolseong-ground.glb \
        --data /tmp/scenes [--preview /tmp/scenes/wolseong.png] [--quick]

What it is: the stage's core tile of the Moon Palace (1400 × 1080 m, `CORE` in moonGround.ts) as one model.
The heights are the stage's own (`makeMoonGround().height`, sampled every 2.5 m by the dump), so the walk's
feet, the halls and the trees the code still places stand exactly on it. The crescent rampart with its
level crest walk and its gate cuts, the pit moats' hollows and the later stone moat, the Southern Stream
(Namcheon) and its gravel banks, Wolji's hollow, the levelled courts, yards and the trodden ways inside,
the grove of Gyerim, the tombs and the wards' roads north of the palace. Nodes that change with the year
carry `extras.era` ({from, to}): the pit moats' water before 680, the stone moat, its revetment and
Wolji's water and islands from 680, the meadow over the pond's hollow before it.

RECORD (Gyeongju National Research Institute of Cultural Heritage, Wolseong excavations 2014–; the 1979–80 dig;
survey outline from OpenStreetMap as the stage has it):
- The crescent and its size: about 890 m east–west, 260 m north–south, the earthen rampart round it,
  the south side over the Namcheon, which serves as its moat. The rampart is heaped and rammed earth on a
  stone-filled footing (west wall, reported 2021: begun mid-4th century, finished early 5th).
- North of the wall a chain of dug pond-moats (수혈해자), 4th–7th century; their bed is mud (the tablets,
  figurines and shields were found in it). After unification they are replaced by stone-lined moats
  (석축해자) with walls of natural river stone and split granite laid in rough courses.
- Wolji (Anapji) is dug in 674 east of the crescent, with three islands; the stage dates the water to 680.
- Gyerim, the grove west of the wall; the Daereungwon tombs to the north-west.
READING:
- The colours: Gyeongju's decomposed-granite soil (pale buff, 마사토) on trodden ways and courts, the stream's
  pale granite gravel, summer turf on the rampart and the fields, darker leaf litter under the grove.
- That the rampart's faces were grassed and its top a trodden walk (true of the rampart today; for Silla a reading).
INVENTION:
- The fine pattern of the ground (procedural), and the shape of the stone moat's courses.
- Everything the stage's plan already marks as placed (the courts and offices inside the crescent).
"""
import json
import math
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenekit as sk  # noqa: E402

OUT, opt, ARGV = sk.args()
DATA = opt('--data', '/tmp/scenes')
PREVIEW = opt('--preview')
QUICK = '--quick' in ARGV
TEX_W = int(opt('--tex', 2048 if QUICK else 4096))
T0 = time.time()


def log(*a):
    print(f'[wolseong {time.time() - T0:6.1f}s]', *a, flush=True)


sk.reset()
P = json.load(open(os.path.join(DATA, 'wolseong-plan.json')))
CORE = P['core']
CELL = P['cell']
NX, NZ = P['nx'], P['nz']
L = P['levels']
G = np.fromfile(os.path.join(DATA, 'wolseong-grid.bin'), dtype=np.float32).reshape(NZ, NX, 6)
H = G[..., 0].astype(np.float64)
CODE = G[..., 1:4]
FN = P['fine']
KIND = np.fromfile(os.path.join(DATA, 'wolseong-kind.bin'), dtype=np.uint8).reshape(FN['nz'], FN['nx'])
X0, X1, Z0, Z1 = CORE['minX'], CORE['maxX'], CORE['minZ'], CORE['maxZ']
W_M, D_M = X1 - X0, Z1 - Z0
POND_YEAR = L['POND_YEAR']
log('data', H.shape, KIND.shape)

# ------------------------------------------------------------------ the picture laid over the ground

TW = TEX_W
TH = int(round(TW * D_M / W_M))
px = W_M / TW
# pixel centres in stage metres; row 0 is the north edge (top of the picture)
XS = X0 + (np.arange(TW) + 0.5) * px
ZS = Z0 + (np.arange(TH) + 0.5) * px
XX, ZZ = np.meshgrid(XS, ZS)

TURF, EARTH, GRAVEL, MUD, GROVE, RAMPART = range(6)
# sRGB albedo of each kind of ground (READING: Gyeongju soil and turf in summer)
PAL = {
    TURF: (0.34, 0.40, 0.19),
    EARTH: (0.61, 0.55, 0.43),
    GRAVEL: (0.60, 0.57, 0.50),
    MUD: (0.35, 0.35, 0.24),
    GROVE: (0.33, 0.33, 0.19),
    RAMPART: (0.37, 0.42, 0.21),
}


def paint():
    k = sk.nearest(KIND, TH, TW)
    hgt = sk.resize(H.astype(np.float32), TH, TW)
    # soft edges: blend one-hot kinds over ~0.7 m
    rgb = np.zeros((TH, TW, 3), np.float32)
    wsum = np.zeros((TH, TW), np.float32)
    rr = max(1, int(round(0.35 / px)))
    for kk, c in PAL.items():
        w = sk.blur((k == kk).astype(np.float32), rr)
        rgb += w[..., None] * np.array(c, np.float32)
        wsum += w
    rgb /= np.maximum(wsum, 1e-6)[..., None]
    wt = {kk: sk.blur((k == kk).astype(np.float32), rr) for kk in (TURF, RAMPART, GROVE, EARTH, GRAVEL)}
    greenness = wt[TURF] + wt[RAMPART]

    # the stage's own colours carry the fields' patchwork and the wards' plots: borrow their variation on turf
    code = sk.resize(CODE, TH, TW)
    ref = np.median(CODE[G[..., 5] == TURF], axis=0)
    ratio = np.clip(code / ref, 0.7, 1.35) ** 0.7
    rgb = rgb * (1 - greenness[..., None]) + rgb * ratio * greenness[..., None]

    # variation at several scales (tileable noise is fine here: the picture does not repeat)
    n_big = sk.fnoise(0, 2.2, 11, hi=0.02, shape=(TH, TW))
    n_mid = sk.fnoise(0, 1.6, 12, lo=0.004, hi=0.12, shape=(TH, TW))
    n_fine = sk.fnoise(0, 0.6, 13, lo=0.08, hi=0.5, shape=(TH, TW))
    lum = 1 + 0.06 * n_big + 0.05 * n_mid + 0.035 * n_fine
    rgb *= lum[..., None]
    # turf: dry, yellower patches and greener damp ones
    dry = sk.smooth(n_mid + 0.4 * n_big, 0.6, 1.8) * greenness
    rgb = rgb * (1 - 0.35 * dry[..., None]) + np.array((0.48, 0.47, 0.27), np.float32) * 0.35 * dry[..., None]
    # earth: pebbles and the wear of feet down the middle of a way
    peb = (sk.fnoise(0, 0.0, 14, lo=0.2, hi=0.5, shape=(TH, TW)) > 2.1).astype(np.float32) * wt[EARTH]
    rgb = rgb * (1 - 0.25 * peb[..., None]) + np.array((0.78, 0.74, 0.66), np.float32) * 0.25 * peb[..., None]
    # grove floor: leaf litter
    litter = sk.smooth(sk.fnoise(0, 1.0, 15, lo=0.02, hi=0.3, shape=(TH, TW)), 0.2, 1.2) * wt[GROVE]
    rgb = rgb * (1 - 0.25 * litter[..., None]) + np.array((0.42, 0.34, 0.21), np.float32) * 0.25 * litter[..., None]

    # fields on the flat land across the stream and east of the crescent: rice in squares between bunds,
    # some fallow or in dry crops (READING: the Namcheon floodplain was farmed; the layout is INVENTION)
    crest_far = sk.resize(np.minimum(sk.path_distance_grid(P['crest'], XS[::8], ZS[::8], 90.0, closed=True), 90), TH, TW)
    river_far = sk.resize(np.minimum(sk.path_distance_grid(P['river'], XS[::8], ZS[::8], 90.0), 90), TH, TW)
    slope = sk.resize(np.hypot(*np.gradient(H.astype(np.float32), CELL)), TH, TW)
    fieldy = (sk.smooth(crest_far, 60, 75) * sk.smooth(river_far, 45, 60) * (1 - sk.smooth(slope, 0.04, 0.08))
              * (1 - sk.smooth(hgt, 3.0, 4.5)) * (ZZ > -40) * wt[TURF])
    ang = 0.12
    u = XX * math.cos(ang) + ZZ * math.sin(ang)
    w = -XX * math.sin(ang) + ZZ * math.cos(ang)
    cu, cw = np.floor(u / 38.0), np.floor(w / 17.0)
    hsh = np.abs(np.sin(cu * 12.9898 + cw * 78.233) * 43758.5453) % 1
    # rice green in most plots, a few in millet or barley stubble, the odd one fallow
    rice = np.array((0.31, 0.41, 0.16), np.float32)
    millet = np.array((0.42, 0.43, 0.21), np.float32)
    stubble = np.array((0.47, 0.44, 0.30), np.float32)
    crop = np.where((hsh < 0.72)[..., None], rice, np.where((hsh < 0.92)[..., None], millet, stubble))
    crop = crop * (0.95 + 0.1 * (hsh * 7 % 1))[..., None]
    crop = crop * (1 + 0.05 * n_mid)[..., None]
    bund = 1 - sk.smooth(np.minimum(np.abs(u / 38.0 - np.round(u / 38.0)) * 38.0, np.abs(w / 17.0 - np.round(w / 17.0)) * 17.0), 0.3, 0.7)
    field = crop * (1 - 0.7 * bund[..., None]) + np.array((0.45, 0.44, 0.28), np.float32) * 0.7 * bund[..., None]
    rgb = rgb * (1 - fieldy[..., None]) + field * fieldy[..., None]
    # the hwarang drill yard across the stream (placed by the stage): bare beaten earth
    y = P['yard_drill']
    yard = (1 - sk.smooth(np.maximum(np.abs(XX - y['x']) - y['w'] / 2, np.abs(ZZ - y['z']) - y['d'] / 2), -0.5, 0.8))
    rgb = rgb * (1 - yard[..., None]) + np.array(PAL[EARTH], np.float32) * yard[..., None]

    # the walk along the top of the rampart, broken at the gates (the stage lays a path ribbon there too)
    crest = sk.resample(sk.chaikin(P['crest'], 2, True), 2.0, True)
    near = sk.path_distance_grid(crest, XS, ZS, 3.0, closed=True)
    walk = 1 - sk.smooth(near, 0.9, 1.6)
    for gt in P['gates']:
        walk *= sk.smooth(np.hypot(XX - gt['at'][0], ZZ - gt['at'][1]), 8.0, 11.0)
    rgb = rgb * (1 - walk[..., None] * 0.85) + np.array(PAL[EARTH], np.float32) * 0.92 * walk[..., None] * 0.85

    # the stream: wet gravel at the waterline, darker and greener under the water
    wl = L['RIVER_WATER']
    gv = wt[GRAVEL]
    wet = sk.smooth(wl + 0.5 - hgt, 0.0, 0.5) * gv
    rgb *= (1 - 0.28 * wet)[..., None]
    under = sk.smooth(wl - hgt, 0.0, 0.8) * gv
    rgb = rgb * (1 - 0.5 * under[..., None]) + np.array((0.28, 0.30, 0.24), np.float32) * 0.5 * under[..., None]
    # moat and pond beds darken to the middle
    mud = (k == MUD).astype(np.float32)
    rgb *= (1 - 0.12 * sk.blur(mud, int(3 / px)))[..., None]

    # sky occlusion from the heights (2.5 m posts), plus a little from the slope's foot
    ao = sk.horizon_ao(H, CELL, reach=36.0, dirs=16, steps=10).astype(np.float32)
    ao = sk.resize(ao, TH, TW)
    rgb *= (0.35 + 0.65 * ao ** 1.6)[..., None]
    return np.clip(rgb, 0, 1)


def detail_normal(n=1024, metres=4.0):
    """A tiling normal map for the close-up grain: clods, tufts and pebbles over 4 m."""
    clods = sk.fnoise(n, 1.4, 21, lo=0.004, hi=0.08)
    tuft = sk.fnoise(n, 0.4, 22, lo=0.06, hi=0.5)
    f1, f2, _ = sk.voronoi(n, 40, 23)
    peb = np.clip(0.35 - f1, 0, None) * 3
    h = clods * 1.6 + tuft * 0.5 + peb * 2.0
    return sk.normal_from_height(h, 0.9)


def turf_picture(n=1024):
    """A tiling turf picture for the lids (meadow and islands), which lie off the big picture's ground."""
    a = sk.fnoise(n, 1.2, 31, lo=0.01, hi=0.5)
    b = sk.fnoise(n, 0.4, 32, lo=0.1, hi=0.5)
    base = np.array(PAL[TURF], np.float32)
    rgb = base * (1 + 0.08 * a + 0.06 * b)[..., None]
    dry = sk.smooth(a, 0.8, 2.0)
    rgb = rgb * (1 - 0.3 * dry[..., None]) + np.array((0.48, 0.47, 0.27), np.float32) * 0.3 * dry[..., None]
    return np.clip(rgb, 0, 1)


def stone_course(n=1024):
    """River stones and split granite in rough courses, 2 × 2 m: albedo and normal (INVENTION of the pattern)."""
    rng = np.random.default_rng(41)
    f1, f2, idx = sk.voronoi(n, 9, 42, jitter=0.7, stretch=(1.0, 1.55))
    edge = f2 - f1
    shape = sk.smooth(edge, 0.0, 0.16)
    tone = rng.random(idx.max() + 1).astype(np.float32)
    t = tone[idx]
    base = np.stack([0.44 + 0.12 * t, 0.42 + 0.10 * t, 0.37 + 0.08 * t], -1)
    warm = (rng.random(idx.max() + 1) > 0.7)[idx][..., None]
    base = np.where(warm, base * np.array((1.08, 0.97, 0.85)), base)
    grain = sk.fnoise(n, 0.3, 43, lo=0.15, hi=0.5)
    rgb = base * (1 + 0.06 * grain)[..., None]
    joint = 1 - shape
    rgb = rgb * (1 - 0.75 * joint[..., None]) + np.array((0.12, 0.11, 0.09)) * 0.75 * joint[..., None]
    # damp and moss low down (v = 0 is the foot in the UVs below: the picture's bottom rows)
    v = np.linspace(1, 0, n)[:, None] * np.ones((1, n))
    damp = sk.smooth(0.45 - v, 0, 0.45) * (0.6 + 0.4 * sk.fnoise(n, 1.5, 44, hi=0.1))
    rgb = rgb * (1 - 0.45 * damp[..., None]) + np.array((0.17, 0.21, 0.12)) * 0.45 * damp[..., None]
    h = shape * 3.0 + grain * 0.25
    return np.clip(rgb, 0, 1).astype(np.float32), sk.normal_from_height(h, 2.2)


# ------------------------------------------------------------------ the ground mesh

def lip_heights(Hm):
    """The stage's posts slope down into the stone moat across the 2.5 m cell outside its outline; for a
    clean wall, lift the posts within that cell to the ground just beyond it (moat edge only)."""
    Hm = Hm.copy()
    pts = sk.resample(P['stoneMoat'], 1.0, True)
    p = np.asarray(pts)
    n = len(p)
    outs = []
    for i in range(n):
        t = p[(i + 2) % n] + p[(i + 1) % n] - p[(i - 1) % n] - p[(i - 2) % n]
        t /= np.hypot(*t)
        o = np.array([-t[1], t[0]])
        if sk.poly_mask(P['stoneMoat'], p[i][0] + o[0] * 1.5, p[i][1] + o[1] * 1.5):
            o = -o
        outs.append(o)
    outs = np.asarray(outs)
    mn, mx = p.min(0) - 6, p.max(0) + 6
    i0, i1 = int((mn[0] - X0) / CELL), int((mx[0] - X0) / CELL) + 2
    j0, j1 = int((mn[1] - Z0) / CELL), int((mx[1] - Z0) / CELL) + 2
    lifted = 0
    for j in range(j0, j1):
        for i in range(i0, i1):
            x, z = X0 + i * CELL, Z0 + j * CELL
            if sk.poly_mask(P['stoneMoat'], np.array(x), np.array(z)):
                continue
            d = np.hypot(p[:, 0] - x, p[:, 1] - z)
            k = int(np.argmin(d))
            if d[k] > 3.4:
                continue
            q = p[k] + outs[k] * 4.6
            lip = float(sk.sample_grid(H, X0, Z0, CELL, q[0], q[1]))
            if lip > Hm[j, i]:
                Hm[j, i] = lip
                lifted += 1
    log('lifted', lifted, 'posts at the stone moat\'s lip')
    return Hm


def ground():
    ob = sk.grid_mesh('wolseong-ground', lip_heights(H).astype(np.float32), X0, Z0, CELL)
    n0 = len(ob.data.polygons) * 2
    carve_stone_moat(ob)
    if not QUICK:
        sk.decimate(ob, ratio=None, planar_deg=0.4)
    sk.remove_loose(ob)
    sk.planar_uv(ob, X0, X1, Z0, Z1, layer='plan')
    sk.planar_uv(ob, X0, X1, Z0, Z1, layer='detail', tile=4.0)
    sk.shade_smooth(ob, angle=50)
    log('ground', n0, '→', sk.tri_count([ob]), 'triangles')
    # how far the thinned mesh strays from the stage's posts
    co = np.zeros(len(ob.data.vertices) * 3, np.float32)
    ob.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    err = np.abs(co[:, 2] - sk.sample_grid(H, X0, Z0, CELL, co[:, 0], -co[:, 1]))
    log('vertex height error max', float(err.max()))
    return ob


def lid_islands(mat):
    """Wolji's islands from 680: turf mounds 0.7 m over the water rising 0.35 per metre inland, to 4.7 m."""
    obs = []
    for k, pts in enumerate(P['islands']):
        p = np.asarray(pts)
        mnx, mnz = p.min(0) - 1
        mxx, mxz = p.max(0) + 1
        step = 1.0
        xs = np.arange(mnx, mxx + step, step)
        zs = np.arange(mnz, mxz + step, step)
        XI, ZI = np.meshgrid(xs, zs)
        inside = sk.poly_mask(pts, XI, ZI)
        d = sk.path_distance(pts, XI, ZI, closed=True)
        hh = np.where(inside, 0.7 + np.minimum(4, d * 0.35), L['POND_WATER'] - 0.3).astype(np.float32)
        keep = inside[:-1, :-1] | inside[1:, :-1] | inside[:-1, 1:] | inside[1:, 1:]
        ob = sk.grid_mesh(f'wolji-island-{k}', hh, mnx, mnz, step, keep=keep)
        sk.remove_loose(ob)
        sk.decimate(ob, ratio=0.5, planar_deg=0.5)
        sk.planar_uv(ob, 0, 1, 0, 1, layer='detail', tile=4.0)
        sk.shade_smooth(ob, angle=60)
        sk.assign(ob, mat)
        ob['era'] = {'from': POND_YEAR}
        obs.append(ob)
    return obs


def lid_meadow(mat):
    """Before 680: the meadow over the pond's hollow (the stage's `lidAt`), so the hollow is not seen."""
    m = P['meadow']
    rows = np.array([[np.nan if v is None else v for v in r] for r in m['rows']], np.float32)
    ok = ~np.isnan(rows)
    keep = ok[:-1, :-1] & ok[1:, :-1] & ok[:-1, 1:] & ok[1:, 1:]
    hh = np.where(ok, rows, 0).astype(np.float32)
    ob = sk.grid_mesh('wolji-meadow', hh, X0 + m['i0'] * CELL, Z0 + m['j0'] * CELL, CELL, keep=keep)
    sk.remove_loose(ob)
    sk.planar_uv(ob, X0, X1, Z0, Z1, layer='detail', tile=4.0)
    sk.shade_smooth(ob, angle=60)
    sk.assign(ob, mat)
    ob['era'] = {'to': POND_YEAR}
    return ob


SETBACK = 2.5


def stone_moat_outline():
    """The stone moat's outline pushed out by SETBACK (the wall's top line, and the water's edge under it)."""
    pts = sk.resample(P['stoneMoat'], 1.5, True)
    p = np.asarray(pts)
    n = len(p)
    out = []
    for i in range(n):
        t = p[(i + 2) % n] + p[(i + 1) % n] - p[(i - 1) % n] - p[(i - 2) % n]
        t /= np.hypot(*t)
        nrm = np.array([-t[1], t[0]])
        if sk.poly_mask(P['stoneMoat'], p[i][0] + nrm[0] * 2, p[i][1] + nrm[1] * 2):
            nrm = -nrm
        out.append(tuple(p[i] + nrm * (SETBACK + 0.4)))
    return out


MOAT_BED = -2.25


def carve_stone_moat(ob):
    """Cut the stone moat out of the ground along its true outline (the stage's posts only step round it):
    a boolean with a prism whose sides lean back 1 in 6 leaves clean walls from the bed to the lip."""
    import bpy
    import bmesh
    pts = sk.resample(P['stoneMoat'], 1.5, True)
    p = np.asarray(pts)
    ccw = sk.poly_area(P['stoneMoat']) > 0
    bm = bmesh.new()
    n = len(p)
    top = 40.0
    lo, hi = [], []
    for i in range(n):
        t = p[(i + 2) % n] + p[(i + 1) % n] - p[(i - 1) % n] - p[(i - 2) % n]
        t /= np.hypot(*t)
        out = np.array([-t[1], t[0]])
        if sk.poly_mask(P['stoneMoat'], p[i][0] + out[0] * 1.5, p[i][1] + out[1] * 1.5):
            out = -out
        lo.append(bm.verts.new(sk.stage_to_blender(p[i][0], MOAT_BED, p[i][1])))
        q = p[i] + out * (top - MOAT_BED) / 6.0
        hi.append(bm.verts.new(sk.stage_to_blender(q[0], top, q[1])))
    bm.faces.new(lo)
    bm.faces.new(hi[::-1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('cutter')
    bm.to_mesh(me)
    bm.free()
    cutter = bpy.data.objects.new('cutter', me)
    sk.scene.collection.objects.link(cutter)
    bpy.context.view_layer.objects.active = ob
    for o in sk.scene.objects:
        o.select_set(o is ob)
    mod = ob.modifiers.new('cut', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    mod.solver = 'EXACT'
    mod.use_hole_tolerant = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter)
    log('carved the stone moat', len(ob.data.polygons), 'faces')


def split_moat_walls(ob, stone_mat, bank_mat):
    """Take the carved walls off the ground as two nodes: stone from 680, bare earth before (the pit
    hollow is in the stage's ground in every year)."""
    import bpy
    import bmesh
    outline = sk.resample(P['stoneMoat'], 0.5, True)
    cum = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.vstack([outline, outline[:1]]), axis=0).T))])
    ol = np.asarray(outline)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    box = np.asarray(P['stoneMoat'])
    mn, mx = box.min(0) - 12, box.max(0) + 12
    walls = []
    for f in bm.faces:
        c = f.calc_center_median()
        if abs(f.normal.z) < 0.6 and mn[0] < c.x < mx[0] and mn[1] < -c.y < mx[1]:
            walls.append(f)
    wb = bmesh.new()
    uvl = wb.loops.layers.uv.new('stone')
    vmap = {}
    for f in walls:
        vs = []
        for v in f.verts:
            if v.index not in vmap:
                vmap[v.index] = wb.verts.new(v.co)
            vs.append(vmap[v.index])
        nf = wb.faces.new(vs)
        for loop in nf.loops:
            co = loop.vert.co
            d = np.hypot(ol[:, 0] - co.x, ol[:, 1] + co.y)
            k = int(np.argmin(d))
            loop[uvl].uv = (cum[k] / 2.0, (co.z - MOAT_BED) / 2.0)
    bmesh.ops.delete(bm, geom=walls, context='FACES')
    bm.to_mesh(ob.data)
    bm.free()
    sk.remove_loose(ob)
    me = bpy.data.meshes.new('stone-moat-wall')
    wb.normal_update()
    wb.to_mesh(me)
    wb.free()
    wall = bpy.data.objects.new('stone-moat-wall', me)
    sk.scene.collection.objects.link(wall)
    sk.assign(wall, stone_mat)
    wall['era'] = {'from': POND_YEAR}
    bank = bpy.data.objects.new('stone-moat-bank', me.copy())
    bank.data.name = 'stone-moat-bank'
    sk.scene.collection.objects.link(bank)
    sk.planar_uv(bank, X0, X1, Z0, Z1, layer='plan')
    sk.planar_uv(bank, X0, X1, Z0, Z1, layer='detail', tile=4.0)
    sk.assign(bank, bank_mat)
    bank['era'] = {'to': POND_YEAR}
    return [wall, bank]


def revetment(mat):
    """The stone moat's walls (from 680): a battered face of coursed stone round the outline, from the bed
    (-2.3 m) to the lip of the ground behind it, leaning back 1 in 5."""
    import bmesh
    pts = sk.resample(P['stoneMoat'], 1.5, True)
    p = np.asarray(pts)
    area = sk.poly_area(P['stoneMoat'])
    bed = -2.45
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('stone')
    cols = []
    run = 0.0
    n = len(p)
    for i in range(n + 1):
        a = p[i % n]
        nb = p[(i + 1) % n]
        pa = p[(i - 1) % n]
        t = p[(i + 2) % n] + nb - pa - p[(i - 2) % n]
        t /= np.hypot(*t)
        # inward normal of the outline (into the moat)
        inward = np.array([-t[1], t[0]]) * (1 if area > 0 else -1)
        if sk.poly_mask(P['stoneMoat'], a[0] + inward[0] * 2, a[1] + inward[1] * 2) == False:  # noqa: E712
            inward = -inward
        # set back past the stage's 2.5 m ground posts, which step along the outline
        a = a - inward * SETBACK
        # the lip: the highest ground just behind the face
        behind = [sk.sample_grid(H, X0, Z0, CELL, a[0] - inward[0] * s, a[1] - inward[1] * s) for s in (1.0, 2.5, 4.0)]
        top = float(max(behind)) + 0.1
        hgt = top - bed
        foot = a + inward * (hgt * 0.1)
        if i:
            run += float(np.hypot(*(p[i % n] - p[(i - 1) % n])))
        cols.append((bm.verts.new(sk.stage_to_blender(foot[0], bed, foot[1])), bm.verts.new(sk.stage_to_blender(a[0], top, a[1])), run, hgt, inward))
    for (a0, a1, r0, h0, ia), (b0, b1, r1, h1, ib) in zip(cols, cols[1:]):
        # wind each face so its normal points into the moat (Blender Y is -z)
        tx, ty = b0.co.x - a0.co.x, b0.co.y - a0.co.y
        inn = ia + ib
        if ty * inn[0] + (-tx) * (-inn[1]) < 0:
            f = bm.faces.new((b0, a0, a1, b1))
            uvs = [(r1 / 2, 0), (r0 / 2, 0), (r0 / 2, h0 / 2), (r1 / 2, h1 / 2)]
            for loop, uv in zip(f.loops, uvs):
                loop[uvl].uv = uv
            continue
        f = bm.faces.new((a0, b0, b1, a1))
        uvs = [(r0 / 2, 0), (r1 / 2, 0), (r1 / 2, h1 / 2), (r0 / 2, h0 / 2)]
        for loop, uv in zip(f.loops, uvs):
            loop[uvl].uv = uv
    bm.normal_update()
    me = __import__('bpy').data.meshes.new('stone-moat-wall')
    bm.to_mesh(me)
    bm.free()
    import bpy
    ob = bpy.data.objects.new('stone-moat-wall', me)
    sk.scene.collection.objects.link(ob)
    sk.assign(ob, mat)
    ob['era'] = {'from': POND_YEAR}
    return ob


def waters(mat):
    obs = []
    river = sk.resample(sk.chaikin(P['river'], 2), 8.0)
    r = sk.ribbon('water-namcheon', river, L['RIVER_HALF'] * 2, lambda x, z: L['RIVER_WATER'])
    sk.assign(r, mat)
    obs.append(r)
    for k, m in enumerate(P['moats']):
        o = sk.flat_poly(f'water-pit-moat-{k}', m, L['MOAT_WATER'])
        o['era'] = {'to': POND_YEAR}
        sk.assign(o, mat)
        obs.append(o)
    o = sk.flat_poly('water-stone-moat', P['stoneMoat'], L['STONE_MOAT_WATER'])
    o['era'] = {'from': POND_YEAR}
    sk.assign(o, mat)
    obs.append(o)
    o = sk.flat_poly('water-wolji', P['wolji'], L['POND_WATER'])
    o['era'] = {'from': POND_YEAR}
    sk.assign(o, mat)
    obs.append(o)
    for o in obs:
        o['water'] = True
    return obs


# ------------------------------------------------------------------ build

import bpy  # noqa: E402

log('painting', TW, '×', TH)
pic = paint()
macro = sk.image('wolseong-ground', pic)
dn = sk.image('wolseong-detail-n', detail_normal(512), colorspace='Non-Color')
log('painted')
ground_mat = sk.gltf_material('wolseong-ground', base_img=macro, base_uv='plan', rough=0.95, normal_img=dn, normal_uv='detail', normal_strength=0.6)
turf_mat = sk.gltf_material('wolseong-turf', base_img=sk.image('wolseong-turf', turf_picture(512)), base_uv='detail', rough=0.95,
                            normal_img=dn, normal_uv='detail', normal_strength=0.6)
st_rgb, st_n = stone_course(512)
stone_mat = sk.gltf_material('wolseong-moat-stone', base_img=sk.image('wolseong-moat-stone', st_rgb), base_uv='stone', rough=0.88,
                             normal_img=sk.image('wolseong-moat-stone-n', st_n, colorspace='Non-Color'), normal_uv='stone', normal_strength=1.0)
water_mat = sk.gltf_material('wolseong-water', base_color=(0.045, 0.075, 0.07), rough=0.06)

g = ground()
sk.assign(g, ground_mat)
g.data.uv_layers.active = g.data.uv_layers['plan']
parts = [g]
parts += lid_islands(turf_mat)
parts.append(lid_meadow(turf_mat))
parts += split_moat_walls(g, stone_mat, ground_mat)
parts += waters(water_mat)
# the turf lids and the walls carry only the detail / stone layers; the ground carries plan + detail
log('parts', [o.name for o in parts])

if OUT:
    kb = sk.export(OUT, parts, quality=80)
    tris = sk.tri_count(parts)
    json.dump({'triangles': tris, 'kb': kb}, open(os.path.join(DATA, 'wolseong-ground.stats.json'), 'w'))

if PREVIEW:
    # Blender axes: X east, Y north, Z up. The crescent's middle is near (0, 0).
    for o in parts:
        if o.get('era', {}).get('to') == POND_YEAR:
            o.hide_render = True
    views = [
        ((520, -820, 420), (-20, 20, 0), 32),   # from the south-east, high, the whole crescent
        ((-560, -330, 60), (-420, -120, 6), 30),  # the west gate and Woljeonggyo's crossing from the stream
        ((170, 330, 70), (300, 150, 4), 26),      # the stone moat and the east gate from the north
    ]
    if os.environ.get('SCENE_VIEWS'):
        views = json.loads(os.environ['SCENE_VIEWS'])
    sk.preview(PREVIEW, views, res=(1600, 900) if not QUICK else (960, 540), samples=24 if QUICK else 48)
log('done')
