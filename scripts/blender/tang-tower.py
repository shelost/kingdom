"""
The Tang tower ship (樓船, louchuan) of the vehicle hall, modelled in Blender on shipkit.py. Same measure as
the code-built ship (src/lib/stage/build/boats.ts, kind 'tangTower'): 54 m long, 13 m in the beam, draft
2.6 m, three fighting storeys, the top deck about 12 m over the water.

    ~/blender/blender -b --python scripts/blender/tang-tower.py -- \
        static/models/vehicles/tang-tower.glb [--preview <png>] [--quick]

RECORD: Du You's Tongdian (801) lists the tower ship first among Tang warships: three storeys built on
the deck (樓三重), with parapets (女牆) and fighting screens, flags set up (樹旗幟), crossbow windows and
spear holes cut, stone-throwers (拋車), stones and molten iron carried, "in form like a walled fort". The
Book of Sui gives Yang Su's great ships of the 580s five decks and 800 men. Su Dingfang's fleet of 660
crossed to Baekje.
READING: the hull is flat-floored and transom-ended after the Rugao ship and the Korean hulls
(shipkit.py); each storey set in from the one below; the stone-thrower is the traction kind (a beam on
an A-frame, a sling at the long arm, ropes at the short) of Chinese manuals.
INVENTION: no hull survives and no text gives a length; 54 m is the chronicle's reading of what three
storeys and several hundred men need. Colours after the canon's board (static/ship_tang.png). No crew.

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
from bkit import box, beam_between, square_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.Hull(L=54, B=13, D=4.4, draft=2.6, sheer_bow=1.6, sheer_stern=1.2, bow_w=0.78, stern_w=0.86, bow_rake=3.0, stern_rake=2.0, bulwark=1.2, strakes=11)
sk.hull_shell(h, beams=20, beam_levels=lambda u: (0.3, h.sheer(u) - 0.7))
sk.deck(h, planks=22)
sk.bulwark(h, band='hull', stanchions=44)
sk.bulwark_merlons(h, 0.05, 0.95, 44, ht=0.65)
for zf in (0.25, 0.5, 0.72, 0.88):
    sk.wale(h, zf, w=0.16, t=0.12)

# three storeys of castle, each set in from the one below
du = 0.45
d0 = h.deck_z(du)
yc = h.y_of(du, d0)
y1 = sk.fort_storey(0, yc + 1.0, d0, 9.6, 28, 3.2)
y2 = sk.fort_storey(0, yc + 2.5, y1, 7.6, 21, 2.7)
y3 = sk.fort_storey(0, yc + 4.0, y2, 5.6, 14, 2.5)
# ladders between the decks
for (x, z0, z1, yy) in ((3.2, d0, y1, yc - 13.6), (-2.4, y1, y2, yc - 8.6), (1.8, y2, y3, yc - 3.6)):
    for sx in (-1, 1):
        square_between('timber', (x + sx * 0.5, yy - 1.2, z0), (x + sx * 0.5, yy + 0.05, z1), 0.09, 0.14)
    n = int((z1 - z0) / 0.32)
    for i in range(1, n):
        t = i / n
        box('timber', x, yy - 1.2 + 1.25 * t, z0 + (z1 - z0) * t, 1.0, 0.09, 0.05)
# on the top deck: the commander's hall, the drum and the stone-thrower with its pile of shot
sk.pavilion(0, yc + 8.2, y3 + 0.02, 3.4, 4.0, 2.3, RO=0.7, RH=1.3, chimi=False)
sk.drum(0, yc + 4.6, y3)
tx, ty, tz = 0, yc - 0.2, y3
for sx in (-1, 1):
    for sy in (-1, 1):
        beam_between('timber', (tx + sx * 0.9, ty + sy * 1.1, tz), (tx + sx * 0.35, ty, tz + 3.0), 0.1, 0.08, 8)
    box('timber', tx + sx * 0.9, ty, tz + 0.1, 0.2, 2.6, 0.2)
beam_between('iron', (tx - 0.5, ty, tz + 3.0), (tx + 0.5, ty, tz + 3.0), 0.07, 0.07, 8)
# the throwing beam: the long arm aft-up, the short arm forward with its pulling ropes
piv = Vector((tx, ty, tz + 3.0))
long_end = piv + Vector((0, 4.2, 2.0))
short_end = piv + Vector((0, -1.6, -0.7))
beam_between('mast', short_end, long_end, 0.13, 0.08, 10)
for k in range(8):
    a = (k - 3.5) * 0.12
    beam_between('rope', short_end, Vector((tx + a * 3, short_end.y - 0.6, tz + 0.3)), 0.012, 0.012, 4)
beam_between('rope', long_end, long_end + Vector((0, 0.3, -1.6)), 0.014, 0.014, 4)
bkit.lathe('rope', [(0.0, 0.0), (0.16, 0.04), (0.2, 0.16), (0.0, 0.24)], long_end.x, long_end.y + 0.3, long_end.z - 1.85, 10)
for i in range(14):
    a = i * 2.4
    r = 0.25 + 0.06 * (i % 3)
    sk.ellipsoid('stone', (tx + 1.6 + 0.35 * math.cos(a) * (1 + i // 6), ty + 0.9 + 0.35 * math.sin(a) * (1 + i // 6), tz + 0.2 + 0.32 * (i // 6)), (r * 0.8, r * 0.8, r * 0.7), 8, 6)

# masts and red sails, eighteen oars a side
my, mz, top = sk.mast(h, 0.87, 19, foot_h=2.2, r=0.38, shroud_n=5)
rows = sk.lug_sail(my, mz + 2.2, 19, 10, 10, peak=1.4)
sk.sheets(rows, h, 0.6, 1)
sk.pennant(0, my, top + 0.1, 6, w=0.7)
my2, mz2, top2 = sk.mast(h, 0.98, 10, foot_h=1.6, r=0.2, shroud_n=2, stay=False)
sk.lug_sail(my2, mz2 + 1.6, 10, 3.6, 6, peak=0.5)
my3, mz3, top3 = sk.mast(h, 0.102, 11, foot_h=2.0, r=0.24, shroud_n=3, stay=False)
sk.lug_sail(my3, mz3 + 2.0, 11, 6.5, 7, peak=0.8)
sk.oars(h, 18, 0.14, 0.84, 7.5, dz=-0.9, port=True)
sk.rudder(h, blade=(3.0, 3.6, 4.4, 4.8), tiller=6.0)
# flags on every storey's corners, and at the bow
for (w, d, y, yy) in ((9.6, 28, y1, yc + 1.0), (7.6, 21, y2, yc + 2.5), (5.6, 14, y3, yc + 4.0)):
    for sx in (-1, 1):
        for sy in (-1, 1):
            sk.banner(sx * (w / 2 - 0.1), yy + sy * (d / 2 - 0.1), y + 0.6, 3.6)
sk.banner(0, h.y_of(0.97, h.sheer(0.97)) + 0.6, h.sheer(0.97) + h.BW, 5)
sk.anchor(h, 1)
sk.anchor(h, -1)
sk.hatch(0, h.y_of(0.8, h.deck_z(0.8)), h.deck_z(0.8), 2.2, 2.6)

# ------------------------------------------------------------------ materials
M = sk.materials(colors={
    'hull': sk.pair('#5e3e28', 0.6, 0.9), 'hullDark': sk.pair('#3e2818', 0.6, 0.9), 'band': sk.pair('#7a1a14', 0.75, 1.0),
    'deck': sk.pair('#7a5a3e', 0.6, 0.9), 'rail': sk.pair('#7a1a14', 0.75, 1.0), 'lacquer': sk.pair('#7a1a14', 0.75, 1.0),
    'lintel': sk.pair('#2a1a10', 0.7, 1.0), 'panel': sk.pair('#6b4630', 0.6, 0.9), 'lattice': sk.pair('#1e130c', 0.7, 1.0),
    'timber': sk.pair('#4a3020', 0.6, 0.9), 'fortWall': sk.pair('#6b4630', 0.55, 0.85),
}, sail=sk.pair('#a8321f', 0.55, 0.75), banner_c=sk.pair('#d8452b', 0.6, 0.85), tile=sk.hx('#3e4248', 0.6))
sk.plain(M, 'hole', (0.006, 0.004, 0.003), (0.012, 0.008, 0.006), 0.9, 4)
sk.plain(M, 'iron', (0.06, 0.06, 0.062), (0.12, 0.12, 0.125), 0.55, 20, metal=1.0)
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'fortWall': 1, 'hole': 0.06, 'iron': 0.03, 'stone': 0.125})
# a 54 m hull: its small trim is never seen close enough to want bevels, so only the rail has them
VIEWS = (((-46, -54, 18), (0, 0, 8), 35), ((-14, -30, 9), (0, -10, 7), 30), ((26, 36, 16), (0, 10, 8), 40), ((-9, -8, 15), (0, 2, 12), 40))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.8, ground=-0.02, bevels={'rail': 0.02},
            pbr=('hull', 'hullDark', 'deck', 'fortWall'), pbr_scale=0.5, thin=('sail', 'banner'))
