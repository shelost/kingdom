"""
Heo Hwang-ok's Ayuta ship of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the
code-built ship (src/lib/stage/build/boats.ts, kind 'ayuta'): 18 m long, 4.4 m in the beam, draft 1 m.

    ~/blender/blender -b --python scripts/blender/ayuta-ship.py -- \
        static/models/vehicles/ayuta-ship.glb [--preview <png>] [--quick]

RECORD (of the legend): Samguk Yusa, Garakguk-gi: the princess of Ayuta came over the sea to King Suro
under a red sail (緋帆) with a red flag (茜旗) flying, and Suro's men saw it from Mangsan island.
READING: the hull is the flat-bottomed, transom-ended type of every Korean hull dug up (shipkit.py).
INVENTION: everything else, after the canon's board (static/ship_ayuta.png) and the hall's note: a hull
lacquered red with a gold band and gilt lotus roundels, a red-posted cabin aft under red tile, a red silk
canopy on gilt posts over the princess's seat with lanterns at its corners, one great crimson battened
sail. No crew; the princess is the stage's to seat.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, the bow to +z, as the code ship).
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import shipkit as sk  # noqa: E402
import vkit  # noqa: E402
from bkit import box, lathe, grid_surface, make, link, noise, ramp, coord  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.Hull(L=18, B=4.4, D=1.9, draft=1.0, sheer_bow=1.2, sheer_stern=1.4, bow_w=0.45, stern_w=0.7, bow_rake=1.6, stern_rake=1.0, bulwark=0.8, strakes=7)
sk.hull_shell(h, beams=8)
sk.deck(h, planks=10)
sk.bulwark(h, band='hull', stanchions=18)
sk.wale(h, 0.5, name='gilt', w=0.08, t=0.05)
for i in range(8):
    u = 0.25 + 0.55 * (i + 0.5) / 8
    for side in (1, -1):
        sk.lotus(h, u, 0.7, side, r=0.2)

# the cabin aft: red posts, gold lintels, red tile
cu = 0.19
sk.pavilion(0, h.y_of(cu, h.deck_z(cu)), h.deck_z(cu) + 0.05, 2.8, 3.2, 1.8, RO=0.6, RH=1.1, chimi=False, lantern='lantern')

# the princess's canopy amidships: four gilt posts, red silk sagging between them, a deep valance, lanterns
du = 0.4
dz = h.deck_z(du)
cy = h.y_of(du, dz)
W, D_, H = 2.9, 2.7, 2.2
box('lacquer', 0, cy, dz + 0.12, 2.4, 2.2, 0.24)
box('mat', 0, cy, dz + 0.25, 2.2, 2.0, 0.03)
for sx in (-1, 1):
    for sy in (-1, 1):
        bkit.cyl('gilt', sx * 1.3, cy + sy * 1.2, dz, dz + H + 0.1, 0.05, 0.045, 10)
        lathe('gilt', [(0.0, 0.0), (0.07, 0.0), (0.09, 0.06), (0.05, 0.14), (0.0, 0.2)], sx * 1.3, cy + sy * 1.2, dz + H + 0.1, 10)
N = 12
rows = []
for j in range(N + 1):
    y = cy - D_ / 2 + D_ * j / N
    rows.append([(-W / 2 + W * i / N, y, dz + H + 0.14 - 0.16 * math.cos((-0.5 + i / N) * math.pi) * math.cos((-0.5 + j / N) * math.pi)) for i in range(N + 1)])
grid_surface('silk', rows)
grid_surface('silk', [list(reversed(r)) for r in rows])
corners = [(-W / 2, cy - D_ / 2), (W / 2, cy - D_ / 2), (W / 2, cy + D_ / 2), (-W / 2, cy + D_ / 2)]
for k in range(4):
    a, b = corners[k], corners[(k + 1) % 4]
    top, low = [], []
    for i in range(13):
        t = i / 12
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        # the valance hangs in scallops
        top.append((x, y, dz + H + 0.14))
        low.append((x, y, dz + H - 0.22 + 0.05 * abs(math.sin(t * math.pi * 3))))
    grid_surface('silk', [low, top])
    grid_surface('silk', [top, low])
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * 1.45, cy + sy * 1.35
        bkit.beam_between('rope', (x, y, dz + H + 0.1), (x, y, dz + H - 0.25), 0.008, 0.008, 4)
        lathe('lanternGold', [(0.001, 0), (0.12, 0.05), (0.17, 0.18), (0.13, 0.32), (0.04, 0.38), (0.001, 0.38)], x, y, dz + H - 0.65, 10)

# one great crimson sail; a red flag at the stern
my, mz, top = sk.mast(h, 0.7, 9.4, foot_h=1.1, r=0.2)
rows = sk.lug_sail(my, mz + 1.1, 9.4, 6, 7, peak=0.9)
sk.sheets(rows, h, 0.3, 1)
sk.pennant(0, my, top + 0.1, 3, w=0.4)
sk.banner(0, h.y_of(0.02, h.sheer(0.02)) - 0.3, h.sheer(0.02) + h.BW, 3.2)
sk.rudder(h, blade=(1.2, 1.5, 1.9, 2.1), tiller=2.4)
sk.anchor(h, 1)

# ------------------------------------------------------------------ materials
M = sk.materials(colors={
    'hull': sk.pair('#a3231e', 0.7, 0.95), 'hullDark': sk.pair('#6e1612', 0.7, 0.95), 'band': sk.pair('#d4a640', 0.6, 0.85),
    'deck': sk.pair('#8a5a3a', 0.6, 0.9), 'rail': sk.pair('#d4a640', 0.6, 0.85), 'lacquer': sk.pair('#a3231e', 0.7, 0.95),
    'lintel': sk.pair('#d4a640', 0.6, 0.85), 'panel': sk.pair('#7a1a16', 0.7, 0.95), 'lattice': sk.pair('#2a1210', 0.7, 1.0),
    'timber': sk.pair('#5a2a1a', 0.6, 0.9),
}, sail=sk.pair('#b01e1e', 0.6, 0.8), banner_c=sk.pair('#c01818', 0.6, 0.85), tile=sk.hx('#7a1a16', 0.7))
sk.cloth(M, 'silk', sk.hx('#b01e1e', 0.6), sk.hx('#b01e1e', 0.85), stain=(0.25, 0.03, 0.02), rough=0.55)
sk.plain(M, 'mat', (0.32, 0.25, 0.12), (0.42, 0.34, 0.18), 0.95, 60)
for nm, colr in (('lantern', '#f0b040'), ('lanternGold', '#f0b040')):
    nt, b = make(M, nm, 0.6)
    link(nt, ramp(nt, noise(nt, 6, 4, coord(nt)), [(0.4, sk.hx(colr, 0.75)), (0.6, sk.hx(colr, 0.95))]), b.inputs['Base Color'])
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'silk': 0.25, 'mat': 0.06, 'lantern': 0.06, 'lanternGold': 0.06})
VIEWS = (((-16, -19, 6.5), (0, 0, 3.2), 35), ((-5, -9, 3.2), (0, 1, 2.6), 32), ((9, 12, 5.5), (0, 4, 2.8), 40))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck'), pbr_scale=0.5, thin=('sail', 'banner', 'silk'))
