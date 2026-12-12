"""
The Tang fighting ship (鬥艦) of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the
code-built ship (src/lib/stage/build/boats.ts, kind 'tang'): 32 m long, 8 m in the beam, draft 1.7 m.

    ~/blender/blender -b --python scripts/blender/tang-ship.py -- \
        static/models/vehicles/tang-ship.glb [--preview <png>] [--quick]

RECORD: Du You's Tongdian (801) describes the fighting ship: a parapet (女牆) three feet high on the
bulwark with the oar holes under it, and five feet inboard a raised deck (棚) level with that parapet,
carrying a second parapet, so the men fight in two ranks. The Tang ship dug up at Rugao (Jiangsu, 1973)
is flat-floored, transom-ended and divided by bulkheads. Su Dingfang's fleet crossed to Baekje in 660.
READING: the hull follows Rugao and the Korean flat-bottomed hulls (shipkit.py); the fighting deck is
built as one storey of plank wall with crossbow windows, as the code ship builds it.
INVENTION: the size (set between the tower ship and the Samhan hulls), the colours of the canon's board
(static/ship_tang.png): a dark hull, a vermilion top strake and rail, red battened sails, red flags; the
helmsman's small tiled house at the stern. No crew.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, the bow to +z, as the code ship).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import shipkit as sk  # noqa: E402
import vkit  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.Hull(L=32, B=8, D=3.1, draft=1.7, sheer_bow=1.2, sheer_stern=1.4, bow_w=0.6, stern_w=0.8, bow_rake=2.0, stern_rake=1.4, bulwark=1.1, strakes=9)
sk.hull_shell(h, beams=14)
sk.deck(h, planks=16)
sk.bulwark(h, band='hull', stanchions=32)
sk.bulwark_merlons(h, 0.06, 0.94, 30)
for zf in (0.3, 0.6, 0.86):
    sk.wale(h, zf)

# the fighting deck: one storey of plank wall amidships, its parapet the second rank; the drum on it
fu = 0.36
fz = h.deck_z(fu)
y1 = sk.fort_storey(0, h.y_of(fu, fz), fz, 4.8, 11, 2.2)
sk.drum(0, h.y_of(fu, fz) + 2.0, y1)
# a ladder up its fore wall
ly = h.y_of(fu, fz) - 5.5 - 0.9
for sx in (-1, 1):
    bkit.square_between('timber', (sx * 0.45, ly - 0.9, fz), (sx * 0.45, ly + 0.05, y1), 0.08, 0.12)
for i in range(1, 8):
    t = i / 8
    bkit.box('timber', 0, ly - 0.9 + 0.95 * t, fz + (y1 - fz) * t, 0.9, 0.08, 0.05)

# the helmsman's house at the stern under grey tile
hu = 0.075
sk.pavilion(0, h.y_of(hu, h.deck_z(hu)), h.deck_z(hu) + 0.05, 2.6, 2.8, 1.9, RO=0.55, RH=1.05, chimi=False, boards=True)
sk.hatch(0, h.y_of(0.63, h.deck_z(0.63)), h.deck_z(0.63), 1.6, 1.8)

# two masts of red battened lug sails, ten oars a side
my, mz, top = sk.mast(h, 0.69, 14, foot_h=1.6, r=0.24)
rows = sk.lug_sail(my, mz + 1.6, 14, 8, 8, peak=1.0)
sk.sheets(rows, h, 0.42, 1)
sk.pennant(0, my, top + 0.1, 4, name='banner', w=0.5)
my2, mz2, top2 = sk.mast(h, 0.875, 9.5, foot_h=1.3, r=0.18)
sk.lug_sail(my2, mz2 + 1.3, 9.5, 5, 6, peak=0.7)
sk.oars(h, 10, 0.2, 0.8, 5.0, port=False)
sk.rudder(h, blade=(1.9, 2.3, 2.9, 3.1), tiller=4.0)
# flags at the corners of the fighting deck and at the stern
fy = h.y_of(fu, fz)
for sx in (-1, 1):
    for sy in (-1, 1):
        sk.banner(sx * 2.3, fy + sy * 5.4, y1 + 0.6, 3.4)
sk.banner(0, h.y_of(0.02, h.sheer(0.02)) - 0.2, h.sheer(0.02) + h.BW, 3.6)
sk.anchor(h, 1)
sk.anchor(h, -1)

# ------------------------------------------------------------------ materials: the board's colours
M = sk.materials(colors={
    'hull': sk.pair('#5e3e28', 0.6, 0.9), 'hullDark': sk.pair('#3e2818', 0.6, 0.9), 'band': sk.pair('#7a1a14', 0.75, 1.0),
    'deck': sk.pair('#7a5a3e', 0.6, 0.9), 'rail': sk.pair('#7a1a14', 0.75, 1.0), 'lacquer': sk.pair('#7a1a14', 0.75, 1.0),
    'lintel': sk.pair('#2a1a10', 0.7, 1.0), 'panel': sk.pair('#6b4630', 0.6, 0.9), 'lattice': sk.pair('#1e130c', 0.7, 1.0),
    'timber': sk.pair('#4a3020', 0.6, 0.9), 'fortWall': sk.pair('#6b4630', 0.55, 0.85),
}, sail=sk.pair('#a8321f', 0.55, 0.75), banner_c=sk.pair('#d8452b', 0.6, 0.85), tile=sk.hx('#3e4248', 0.6))
sk.plain(M, 'hole', (0.006, 0.004, 0.003), (0.012, 0.008, 0.006), 0.9, 4)
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'fortWall': 0.5, 'hole': 0.06})
VIEWS = (((-27, -32, 11), (0, 0, 5), 35), ((-8, -18, 5.0), (0, -6, 4.5), 30), ((15, 22, 9), (0, 8, 4.5), 40))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck', 'fortWall'), pbr_scale=0.5, thin=('sail', 'banner'))
