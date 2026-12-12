"""
Sabi (사비, Buyeo), Baekje's last capital, 538–660: the ground of the whole site, at true scale and in place.

    node scripts/blender/dump-sabi.mjs /tmp/scenes/sabi
    ~/blender/blender -b --python scripts/blender/sabi-ground.py -- static/models/scenes/sabi-ground.glb \
        --data /tmp/scenes/sabi [--preview /tmp/scenes/sabi.png] [--quick]

What it is: the stage's near tile of Sabi (NEAR in sabi.ts: x −1500…1600, z −1350…2300, 3.1 × 3.65 km) as
one model, heights from the stage's own `makeGround().height` every 3.5 m, so whatever the code still places
on the ground stands on it. Busosan with its two summits and the cliff over the river on the north
(Nakhwaam), the Baengma (Geum) wrapping the hill and running down the west of the city with its pale sand
bars, the palace terraces at Gwanbuk-ri stepping up toward the hill, the royal way south to Jeongnimsa,
the city's ward roads, Gungnamji's hollow, Naseong's ridge on the east, the paddies on the flats.

RECORD:
- Sabi is the capital from 538 to 660. Busosan is the fortified height on the north of the plain, the river
  curls round it, and the Gwanbuk-ri palace site lies on the flat at its southern foot (excavations of the
  Buyeo National Research Institute of Cultural Heritage: a large hall platform, roads, stone drains, a
  square lotus pond, timber storage pits). Naseong, the earthen outer wall, runs along the eastern hills.
- Gungnamji: King Mu digs a pond south of the palace in 634, with an island in it (Samguk Sagi).
- Jeongnimsa's stone pagoda stands in the city, south of the palace on the main axis.
READING:
- The river's wide pale sand and gravel bars (the Geum through Buyeo today, and the "White River" of the
  stage's name); paddies on the floodplain; buff decomposed-granite soil on the ways and the palace terraces;
  bare rock on the cliff faces; woodland floor on the hills.
INVENTION:
- The fine pattern of the ground and the layout of the fields; the city's ward grid (the stage's: 110 m
  blocks, 7 m roads). The palace's layout over the excavated finds is the stage's own placing.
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
DATA = opt('--data', '/tmp/scenes/sabi')
PREVIEW = opt('--preview')
QUICK = '--quick' in ARGV
T0 = time.time()


def log(*a):
    print(f'[sabi {time.time() - T0:6.1f}s]', *a, flush=True)


sk.reset()
P = json.load(open(os.path.join(DATA, 'sabi-plan.json')))
NEAR = P['near']
CELL = P['cell']
NX, NZ = P['nx'], P['nz']
L = P['levels']
G = np.fromfile(os.path.join(DATA, 'sabi-grid.bin'), dtype=np.float32).reshape(NZ, NX, 5)
H = G[..., 0].astype(np.float64)
CODE = G[..., 1:4]
FN = P['fine']
KIND = np.fromfile(os.path.join(DATA, 'sabi-kind.bin'), dtype=np.uint8).reshape(FN['nz'], FN['nx'])
X0, X1, Z0, Z1 = NEAR['minX'], NEAR['maxX'], NEAR['minZ'], NEAR['maxZ']
W_M, D_M = X1 - X0, Z1 - Z0
log('data', H.shape, KIND.shape)

TURF, EARTH, SAND, MUD, WOOD, ROCK, TERRACE, FIELD = range(8)
PAL = {
    TURF: (0.35, 0.41, 0.20),
    EARTH: (0.61, 0.55, 0.43),
    SAND: (0.72, 0.68, 0.58),
    MUD: (0.33, 0.33, 0.24),
    WOOD: (0.21, 0.27, 0.13),
    ROCK: (0.46, 0.44, 0.40),
    TERRACE: (0.58, 0.53, 0.42),
    FIELD: (0.33, 0.42, 0.17),
}
TH = 4096 if not QUICK else 2048
TW = int(round(TH * W_M / D_M))
px = D_M / TH
XS = X0 + (np.arange(TW) + 0.5) * px
ZS = Z0 + (np.arange(TH) + 0.5) * px
XX, ZZ = np.meshgrid(XS, ZS)


def paint():
    k = sk.nearest(KIND, TH, TW)
    hgt = sk.resize(H.astype(np.float32), TH, TW)
    rr = max(1, int(round(0.8 / px)))
    wt = {kk: sk.blur((k == kk).astype(np.float32), rr) for kk in PAL}
    wsum = sum(wt.values())
    rgb = sum(wt[kk][..., None] * np.array(c, np.float32) for kk, c in PAL.items()) / np.maximum(wsum, 1e-6)[..., None]

    n_big = sk.fnoise(0, 2.2, 51, hi=0.02, shape=(TH, TW))
    n_mid = sk.fnoise(0, 1.6, 52, lo=0.004, hi=0.12, shape=(TH, TW))
    n_fine = sk.fnoise(0, 0.6, 53, lo=0.08, hi=0.5, shape=(TH, TW))
    rgb *= (1 + 0.06 * n_big + 0.05 * n_mid + 0.035 * n_fine)[..., None]
    green = wt[TURF]
    dry = sk.smooth(n_mid + 0.4 * n_big, 0.6, 1.8) * green
    rgb = rgb * (1 - 0.35 * dry[..., None]) + np.array((0.48, 0.47, 0.27), np.float32) * 0.35 * dry[..., None]
    # the wooded hills: crowns are the stage's trees; under them a mottle of moss, litter and shade
    wood = wt[WOOD]
    mott = sk.smooth(sk.fnoise(0, 1.2, 54, lo=0.01, hi=0.3, shape=(TH, TW)), -0.3, 1.0)
    rgb = rgb * (1 - 0.3 * (mott * wood)[..., None]) + np.array((0.36, 0.30, 0.18), np.float32) * 0.3 * (mott * wood)[..., None]
    # rock: streaks down the slope
    rock = wt[ROCK]
    rgb *= (1 + 0.12 * rock * sk.fnoise(0, 0.8, 55, lo=0.02, hi=0.4, shape=(TH, TW)))[..., None]

    # paddies between bunds on the flats, a few in millet or fallow (layout INVENTION). Rows of uneven depth,
    # plots of uneven length staggered row to row, the lines a little bent, as fields follow the old ground
    ang = -0.08
    warp_u = sk.fnoise(0, 2.0, 57, hi=0.01, shape=(TH, TW)) * 9.0
    warp_w = sk.fnoise(0, 2.0, 58, hi=0.01, shape=(TH, TW)) * 6.0
    u = XX * math.cos(ang) + ZZ * math.sin(ang) + warp_u
    w = -XX * math.sin(ang) + ZZ * math.cos(ang) + warp_w

    def hash2(a_, b_, k_=0.0):
        return np.abs(np.sin(a_ * 12.9898 + b_ * 78.233 + k_ * 37.719) * 43758.5453) % 1
    # rows: a 23 m pitch cut at a jittered line, so depths run 14-32 m
    rw = np.floor(w / 23.0)
    cut = 23.0 * (0.2 + 0.6 * hash2(rw, 0.5, 1))
    wrow = np.where(w - rw * 23.0 < cut, rw * 2, rw * 2 + 1)
    wlo = np.where(w - rw * 23.0 < cut, rw * 23.0, rw * 23.0 + cut)
    whi = np.where(w - rw * 23.0 < cut, rw * 23.0 + cut, rw * 23.0 + 23.0)
    # plots along each row: a length from 28 to 70 m and an offset of its own
    plen = 28.0 + 42.0 * hash2(wrow, 3.1, 2)
    uu = u + plen * hash2(wrow, 7.7, 3)
    cu = np.floor(uu / plen)
    hsh = hash2(cu, wrow, 4)
    rice = np.array((0.31, 0.40, 0.16), np.float32)
    rice2 = np.array((0.27, 0.37, 0.15), np.float32)
    millet = np.array((0.40, 0.42, 0.21), np.float32)
    stubble = np.array((0.44, 0.42, 0.29), np.float32)
    crop = np.where((hsh < 0.42)[..., None], rice, np.where((hsh < 0.8)[..., None], rice2, np.where((hsh < 0.94)[..., None], millet, stubble)))
    crop = crop * (0.96 + 0.08 * hash2(cu, wrow, 5))[..., None] * (1 + 0.07 * n_mid + 0.04 * n_fine)[..., None]
    du = np.minimum(uu - cu * plen, (cu + 1) * plen - uu)
    dw = np.minimum(w - wlo, whi - w)
    bund = 1 - sk.smooth(np.minimum(du, dw), 0.25, 0.85)
    field = crop * (1 - 0.45 * bund[..., None]) + np.array((0.43, 0.43, 0.27), np.float32) * 0.45 * bund[..., None]
    fw = wt[FIELD]
    rgb = rgb * (1 - fw[..., None]) + field * fw[..., None]

    # the city's ward roads (the stage's grid: 110 m blocks from x −820, z 170; 7 m roads), and the royal way
    city = (XX > -820) & (XX < 980) & (ZZ > 170) & (ZZ < 1650) & (k == TURF)
    gx = np.abs(((XX + 820) % 110) - 55)
    gz = np.abs(((ZZ - 170) % 110) - 55)
    road = (1 - sk.smooth(110 / 2 - np.maximum(gx, gz), 3.0, 4.2)) * city
    fc = P['forecourt']
    road *= ~((XX > fc['minX']) & (XX < fc['maxX']) & (ZZ < fc['maxZ']))
    way = (1 - sk.smooth(np.abs(XX), 5.6, 6.6)) * (ZZ > P['front'] + 20) * (ZZ < 1300)
    road = np.maximum(road, way)
    # worn earth, wheel ruts and grass creeping in at the verges
    fray = sk.smooth(sk.fnoise(0, 0.9, 59, lo=0.05, hi=0.5, shape=(TH, TW)), -0.6, 0.9)
    road = road * (0.55 + 0.45 * fray) * (0.85 + 0.15 * way)
    tone = np.array((0.53, 0.49, 0.38), np.float32) * (1 + 0.08 * n_fine + 0.05 * n_mid)[..., None]
    rgb = rgb * (1 - road[..., None]) + tone * road[..., None]
    # house plots in the wards: trodden earth round where the stage's houses stand, kitchen gardens
    plot = city * (1 - road) * sk.smooth(sk.fnoise(0, 1.0, 56, lo=0.01, hi=0.2, shape=(TH, TW)), 0.3, 1.4)
    rgb = rgb * (1 - 0.35 * plot[..., None]) + np.array((0.50, 0.46, 0.33), np.float32) * 0.35 * plot[..., None]

    # the river: wet sand at the waterline, darker below it
    wl = L['WATER']
    sand = wt[SAND]
    wet = sk.smooth(wl + 0.8 - hgt, 0.0, 0.8) * sand
    rgb *= (1 - 0.3 * wet)[..., None]
    under = sk.smooth(wl - hgt, 0.0, 1.5) * sand
    rgb = rgb * (1 - 0.5 * under[..., None]) + np.array((0.36, 0.36, 0.30), np.float32) * 0.5 * under[..., None]

    ao = sk.horizon_ao(H, CELL, reach=60.0, dirs=16, steps=10).astype(np.float32)
    rgb *= (0.4 + 0.6 * sk.resize(ao, TH, TW) ** 1.5)[..., None]
    return np.clip(rgb, 0, 1)


def detail_normal(n=512):
    clods = sk.fnoise(n, 1.4, 21, lo=0.004, hi=0.08)
    tuft = sk.fnoise(n, 0.4, 22, lo=0.06, hi=0.5)
    f1, f2, _ = sk.voronoi(n, 30, 23)
    peb = np.clip(0.35 - f1, 0, None) * 3
    return sk.normal_from_height(clods * 1.6 + tuft * 0.5 + peb * 2.0, 0.9)


def ground():
    ob = sk.grid_mesh('sabi-ground', H.astype(np.float32), X0, Z0, CELL)
    n0 = len(ob.data.polygons) * 2
    if not QUICK:
        # straight to a quadric collapse: a planar dissolve over ~900k quads stalls for half an hour,
        # and the collapse keeps the flats (river, plain, terraces) exact anyway
        tris = n0
        target = 178000   # the site budget is 300k: this and the great hall (~118k)
        if tris > target:
            sk.decimate(ob, ratio=target / tris)
    sk.remove_loose(ob)
    sk.planar_uv(ob, X0, X1, Z0, Z1, layer='plan')
    sk.planar_uv(ob, X0, X1, Z0, Z1, layer='detail', tile=4.0)
    sk.shade_smooth(ob, angle=50)
    log('ground', n0, '→', sk.tri_count([ob]), 'triangles')
    co = np.zeros(len(ob.data.vertices) * 3, np.float32)
    ob.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    err = np.abs(co[:, 2] - sk.sample_grid(H, X0, Z0, CELL, co[:, 0], -co[:, 1]))
    log('vertex height error: max', float(err.max()), 'mean', float(err.mean()))
    return ob


def waters(mat):
    obs = []
    river = sk.chaikin(P['river'], 2)
    r = sk.ribbon('water-baengma', river, L['RIVER_HALF'] * 2 + 60, lambda x, z: L['WATER'])
    obs.append(r)
    obs.append(sk.flat_poly('water-gungnamji', P['gungnamOutline'], L['PLAIN'] - 1.1))
    for o in obs:
        sk.assign(o, mat)
        o['water'] = True
    return obs


import bpy  # noqa: E402

log('painting', TW, '×', TH)
macro = sk.image('sabi-ground', paint())
dn = sk.image('sabi-detail-n', detail_normal(), colorspace='Non-Color')
log('painted')
ground_mat = sk.gltf_material('sabi-ground', base_img=macro, base_uv='plan', rough=0.95, normal_img=dn, normal_uv='detail', normal_strength=0.6)
water_mat = sk.gltf_material('sabi-water', base_color=(0.06, 0.085, 0.085), rough=0.06)
g = ground()
sk.assign(g, ground_mat)
parts = [g] + waters(water_mat)

if OUT:
    sk.export(OUT, parts, quality=80)

if PREVIEW:
    views = [
        ((1400, -2600, 1100), (0, -300, 20), 30),    # from the south-east, high: the river's bend, the hill, the city
        ((60, 700, 190), (0, -40, 8), 30),            # from over Busosan, south over the palace terraces
        ((150, 1300, 70), (150, 620, 40), 28),       # Nakhwaam and the hill from across the river
    ]
    if os.environ.get('SCENE_VIEWS'):
        views = json.loads(os.environ['SCENE_VIEWS'])
    sk.preview(PREVIEW, views, res=(1600, 900) if not QUICK else (960, 540), samples=24 if QUICK else 48)
log('done')
