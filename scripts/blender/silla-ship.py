"""
The Silla ship of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the code-built
ship (src/lib/stage/build/boats.ts, kind 'silla'): 20 m long, 5 m in the beam, draft 1.1 m.

    ~/blender/blender -b --python scripts/blender/silla-ship.py -- \
        static/models/vehicles/silla-ship.glb [--preview <png>] [--quick]

RECORD: Silla's envoys and merchants sailed for Tang from Danghang-seong on the west coast (Samguk Sagi);
Silla's grey stoneware (long-necked jars, footed cups) went abroad by sea. No Silla hull survives.
READING: the hull is the flat-bottomed Korean type that does survive (Yeongheungdo, 8th century; Wando and
Taean, 11th-12th): thick strakes stepped one over the next, cross-beams whose squared ends come through
the sides, flat transoms at bow and stern, a deep rudder through the stern. Battened mat sails as on every
later East Asian ship.
READING (Heewon, 2026-12-12, from the museum models of Jang Bogo's trade ships): oiled dark timber, the sides
swept up high to the stern over a deck that climbs far less, tall sails of woven mat with many battens.
INVENTION: the canon's board (static/ship_silla.png): a plain broad hull under a blue rail, a low board
cabin under grey tile between two masts, bales and stoneware jars
on the foredeck, a blue Silla pennant and banner. No crew: the stage puts its own on board.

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
from bkit import box, lathe, beam_between, make, link, noise, ramp, coord, mix_rgb, edge_mask  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.CodeHull(L=20, B=5, D=2.2, draft=1.1, sheer_bow=1.4, sheer_stern=2.3, bow_w=0.5, stern_w=0.72, bow_rake=1.7, stern_rake=1.4, bulwark=0.8, deck_rise=0.45, strakes=7)
sk.hull_shell(h, beams=9)
sk.deck(h, planks=10)
sk.bulwark(h, band='hull', stanchions=20)
sk.wale(h, 0.55)
sk.wale(h, 0.86)

# the low cabin amidships-aft on its raised floor: board walls, a small lattice window each side, grey tile, no chimi
cy, cz = sk.poop(h, 0.33, 3.0, 3.6)
sk.pavilion(0, cy, cz, 3.0, 3.6, 1.75, RO=0.5, RH=0.95, chimi=False, boards=True)

# two masts of cream battened sails, the main forward of the cabin, the mizzen aft
my, dz, top = sk.mast(h, 0.67, 8.6, foot_h=1.2, r=0.18)
rows = sk.lug_sail(my, dz + 1.2, 8.6, 6.4, 11, peak=0.3, lean=0.15, taper=0.08)
sk.sheets(rows, h, 0.3, 1)
sk.pennant(0, my, top + 0.1, 2.6)
my2, dz2, top2 = sk.mast(h, 0.12, 5.8, foot_h=1.0, r=0.14, shroud_n=2, stay=False)
sk.lug_sail(my2, dz2 + 1.0, 5.8, 4.2, 7, peak=0.3, lean=0.15, taper=0.08)
sk.rudder(h, blade=(1.3, 1.6, 2.0, 2.2), tiller=2.6)
sk.banner(0, h.y_of(0.02, h.sheer(0.02)) - 0.3, h.sheer(0.02) + h.BW, 3.4)
sk.anchor(h, 1)
sk.hatch(0, h.y_of(0.5, h.deck_z(0.5)), h.deck_z(0.5), 1.6, 1.4)

# cargo on the foredeck: straw-wrapped bales roped down, and Silla's grey stoneware jars in a rack
fu = 0.8
fz = h.deck_z(fu)
fy = h.y_of(fu, fz)
for i, (x, y, z, w, d, ht) in enumerate(((-0.7, 0.2, 0, 1.1, 0.8, 0.6), (0.55, 0.3, 0, 1.1, 0.8, 0.6), (-0.1, 0.25, 0.6, 1.0, 0.75, 0.55),
                                          (-0.6, -0.8, 0, 1.0, 0.75, 0.55), (0.6, -0.75, 0, 1.0, 0.75, 0.55))):
    box('bale', x, fy + y, fz + z + ht / 2, w, d, ht, rz=0.05 * (i - 2))
    for q in (-0.3, 0.3):
        beam_between('rope', Vector((x - w / 2 - 0.01, fy + y + q * d, fz + z + ht + 0.01)), Vector((x + w / 2 + 0.01, fy + y + q * d, fz + z + ht + 0.01)), 0.02, 0.02, 5)
JAR = [(0.0, 0.0), (0.12, 0.0), (0.2, 0.08), (0.27, 0.25), (0.26, 0.4), (0.16, 0.52), (0.08, 0.56), (0.075, 0.7), (0.1, 0.74), (0.08, 0.75), (0.0, 0.73)]
for k in range(4):
    x = -0.9 + 0.6 * k
    y = fy - 1.7
    lathe('stoneware', JAR, x, y, fz, 14)
    box('timber', x, y, fz + 0.3, 0.06, 0.62, 0.06)
box('timber', 0, fy - 1.7 - 0.3, fz + 0.3, 2.6, 0.06, 0.06)
box('timber', 0, fy - 1.7 + 0.3, fz + 0.3, 2.6, 0.06, 0.06)

# ------------------------------------------------------------------ materials: the board's colours
M = sk.materials(colors={
    'hull': sk.pair('#6e4b2e', 0.55, 0.85), 'hullDark': sk.pair('#4a3220', 0.55, 0.85), 'band': sk.pair('#5e4630', 0.6, 0.85),
    'deck': sk.pair('#a08058', 0.6, 0.9), 'rail': sk.pair('#24477f', 0.7, 1.0), 'lacquer': sk.pair('#6a4a2c', 0.6, 0.9),
    'lintel': sk.pair('#24477f', 0.7, 1.0), 'panel': sk.pair('#8a6844', 0.6, 0.9), 'lattice': sk.pair('#3a2a1e', 0.7, 1.0),
    'batten': sk.MAT_BATTEN,
}, banner_c=sk.pair('#2A5FB8', 0.6, 0.85), tile=sk.hx('#6c6a64', 0.55), mat='#a8916a')
sk.cloth(M, 'bale', (0.36, 0.29, 0.15), (0.5, 0.42, 0.24), stain=(0.25, 0.2, 0.12), rough=0.95)
nt, b = make(M, 'stoneware', 0.45)
c = coord(nt)
col = ramp(nt, noise(nt, 9, 5, c), [(0.35, (0.07, 0.072, 0.075)), (0.65, (0.13, 0.135, 0.14))])
# a natural ash glaze runs olive down the shoulders
ash = bkit.height_grime(nt, h.deck_z(fu) + 0.45, h.deck_z(fu) + 0.25)
col = mix_rgb(nt, ash, col, (0.12, 0.13, 0.07))
link(nt, col, b.inputs['Base Color'])
bkit.rough_map(nt, b, ash, 0.75, 0.3)
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'bale': 0.25, 'stoneware': 0.125})
VIEWS = (((-18, -21, 7.5), (0, 0, 3.5), 35), ((-6, -12, 2.6), (0, -3, 2.5), 30), ((10, 13, 6), (0, 6, 3), 40))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck', 'stoneware'), pbr_scale=0.5, thin=('sail', 'banner'))
