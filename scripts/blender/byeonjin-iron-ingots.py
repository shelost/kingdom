"""
Byeonjin iron money: three bundles of iron ingots (덩이쇠, 鐵鋌), large, middle and small, ten plates
to a bundle, for the relic hall's Money and Measures row and for market stalls.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/byeonjin-iron-ingots.py -- \
        static/models/props/byeonjin-iron-ingots.glb [--preview <png>] [--quick] [--size 1024]

RECORD: Records of the Three Kingdoms 30 (Byeonjin): 國出鐵 韓濊倭皆從取之 諸市買皆用鐵 如中國用錢
(the land makes iron; Han, Ye and Wa all come to take it; every market buys with iron as China uses
coin). The ingots themselves are dug from Gaya and Silla tombs, above all the Daeseong-dong mounds of
Gimhae and Bokcheon-dong of Busan (Gimhae and Bokcheon Museums), and by the hundred in Hwangnam
Daechong, Gyeongju: flat plates of forged iron, waisted in the middle and flared to both ends like a
double axe blade, in graded sizes, laid in fives and tens. The Dictionary of Korean Archaeology
(portal.nrich.go.kr) sorts them as large (31-60 cm), middle (11-30 cm) and small (7-11 cm); Gyeongju's
are 3 to 7 mm thick (encykorea). Hwangnam Daechong's south mound held 86 large (50-60 cm) and 1,246
middle (24-32 cm); Bokcheon-dong 38 two bundles of ten, 33.5-36.6 cm; at Bokcheon-dong 22 twenty large
plates lay in two rows on the floor with the coffin set on them.
READING: one bundle of each grade (36, 25 and 10 cm long) and their thickness (5, 4 and 3 mm); the
waist at about half the end's width (no source gives it); that the ends thin a little like a blade;
the slight warp of each plate.
INVENTION: the hemp cords round each bundle (none survive; the plates are found stacked).

The plates are shown as they come from the ground, under brown and orange rust: forged iron was
blue-grey when it changed hands.

Z is up; the bundles lie side by side, their length along X: large at the back, small in front; the front faces
-Y (glTF +Z). The origin is on the floor at the middle bundle's centre.
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(30)


def ingot(cx, cy, cz, L, end_w, waist_w, t, yaw, bend, nu=16, nv=4):
    """One plate: L long on X, `end_w` wide at the ends and `waist_w` at the waist, `t` thick in the middle."""
    bm = bmesh.new()
    top, bot = [], []
    ca, sa = math.cos(yaw), math.sin(yaw)
    for i in range(nu + 1):
        u = i / nu * 2 - 1                       # -1..1 along the plate
        half = (waist_w + (end_w - waist_w) * abs(u) ** 1.8) / 2
        th = t * (1 - 0.4 * abs(u) ** 3)
        rt, rb = [], []
        for j in range(nv + 1):
            v = j / nv * 2 - 1
            x = u * L / 2
            if i in (0, nu):
                # the ends bulge out a little, like an axe's edge
                x += math.copysign(1, u) * 0.06 * end_w * (1 - v * v)
            y = v * half
            # hammer unevenness
            z = bend * u * u + rnd.uniform(-0.15, 0.15) * t * 0.25
            px, py = cx + x * ca - y * sa, cy + x * sa + y * ca
            hz = th * (0.5 - 0.12 * v * v)
            rt.append(bm.verts.new((px, py, cz + z + hz)))
            rb.append(bm.verts.new((px, py, cz + z - hz)))
        top.append(rt)
        bot.append(rb)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]))
            bm.faces.new((bot[i][j], bot[i][j + 1], bot[i + 1][j + 1], bot[i + 1][j]))
    for i in range(nu):
        bm.faces.new((top[i][0], bot[i][0], bot[i + 1][0], top[i + 1][0]))
        bm.faces.new((top[i][nv], top[i + 1][nv], bot[i + 1][nv], bot[i][nv]))
    for j in range(nv):
        bm.faces.new((top[0][j], top[0][j + 1], bot[0][j + 1], bot[0][j]))
        bm.faces.new((top[nu][j], bot[nu][j], bot[nu][j + 1], top[nu][j + 1]))
    pk.merge('iron', bm, smooth=False)


# (length, end width, waist, thickness), true metres; the bundles' centres along X
SIZES = (
    (0.36, 0.105, 0.05, 0.005, 0.0, 0.1),
    (0.25, 0.075, 0.036, 0.004, -0.02, 0.0),
    (0.10, 0.042, 0.02, 0.003, 0.03, -0.075),
)
for (L, ew, ww, t, x0, y0) in SIZES:
    # the bundle lies at a small angle, as if set down by hand
    yaw0 = rnd.uniform(-0.06, 0.06)
    z = 0.0
    for k in range(10):
        bend = rnd.uniform(-0.12, 0.12) * t
        ingot(x0 + rnd.uniform(-0.004, 0.004) * L / 0.2, y0 + rnd.uniform(-0.003, 0.003), z + t * 0.5 + abs(bend),
              L, ew * rnd.uniform(0.95, 1.04), ww * rnd.uniform(0.95, 1.05), t * rnd.uniform(0.9, 1.1),
              yaw0 + rnd.uniform(-0.035, 0.035), bend)
        z += t * 1.02 + abs(bend) * 0.6
    H = z
    # two ties of hemp round the stack, a quarter of the way in from each end
    r = 0.0016 if L > 0.2 else 0.0012
    for s in (-1, 1):
        xc = x0 + s * L * 0.26
        w = ww + (ew - ww) * 0.52 ** 1.8 + 0.006
        for turn in range(2):
            loop = pk.rect_loop(0.0, H / 2, w + r * 2, H + r * 2.4, min(w, H) * 0.25)
            ca, sa = math.cos(yaw0), math.sin(yaw0)
            pts = []
            for q, (yy, zz) in enumerate(loop + loop[:1]):
                dx = (turn - 0.5) * r * 2.3 + math.sin(q) * 0.0003
                pts.append((xc + dx * ca - (y0 + yy) * sa * 0 - yy * sa, y0 + dx * sa + yy * ca, zz))
            rk.tube('cord', [Vector(p) for p in pts], r, seg=6)
        # the knot on top, and two short ends
        kx, ky = xc - (y0 + 0) * 0, y0 + 0.0
        rk.ball('cord', (xc, y0 + w * 0.2, H + r * 2.2), r * 2.0, seg=8, rings=5)
        for e in (-1, 1):
            rk.tube('cord', [Vector((xc, y0 + w * 0.2, H + r * 2.2)), Vector((xc + e * 0.012, y0 + w * 0.2 - 0.018, H + r * 1.2)),
                             Vector((xc + e * 0.02, y0 + w * 0.2 - 0.03, H + r))], r * 0.9, seg=5)

M = {}
pk.iron_rust(M, 'iron', rough=0.88, scale=110)
pk.fibre(M, 'cord', (0.2, 0.14, 0.08), (0.38, 0.29, 0.17), axis='X', scale=4)

VIEWS = pk.views_round((0.0, 0.01, 0.02), 0.75, 0.42, lens=50)
objs = bkit.finish(OUT, M, {'iron': 0.5, 'cord': 0.125}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS,
                   ao_distance=0.02, ground=0.0, pbr=('iron',), pbr_scale=0.5, sun=(math.radians(55), 0, math.radians(-30)))
print('[ingots] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
