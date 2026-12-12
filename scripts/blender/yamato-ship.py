"""
The Yamato ship of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the code-built
ship (src/lib/stage/build/boats.ts, kind 'yamato'): 15 m long, 3 m in the beam, draft 0.6 m, the
gunwale low over the water.

    ~/blender/blender -b --python scripts/blender/yamato-ship.py -- \
        static/models/vehicles/yamato-ship.glb [--preview <png>] [--quick]

RECORD: Yamato sent its fleet to Baekje's aid and lost it at the White River in 663 (Nihon Shoki, Old
Book of Tang: four hundred ships burned). The ship-shaped haniwa of the Kofun age (Takamawari tomb 2,
Osaka; Saitobaru, Miyazaki) show Yamato hulls built up on a dugout base with tall boards rising off bow
and stern, and oar pins along the gunwale.
READING: the long low hull and the end boards follow the haniwa; the flat floor and stepped strakes are
the shipkit's hull, kept so the hall's hulls read as one family.
INVENTION: the canon's board (static/ship_yamato.png): painted white, a red band under the gunwale, one
pale-yellow battened sail and a bare mizzen pole, a low board hut aft under bark shingle. No crew.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, the bow to +z, as the code ship).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import shipkit as sk  # noqa: E402
import vkit  # noqa: E402
from bkit import box  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.Hull(L=15, B=3, D=0.95, draft=0.6, sheer_bow=0.8, sheer_stern=0.6, bow_w=0.38, stern_w=0.6, bow_rake=1.4, stern_rake=0.6, bulwark=0.35, strakes=5)
sk.hull_shell(h, beams=7, beam_levels=lambda u: (0.05,))
sk.deck(h, planks=8)
sk.bulwark(h, band='hull', stanchions=14)
sk.wale(h, 0.62, name='band', w=0.1, t=0.05)

# the tall end boards rising off bow and stern, white with a red band across their heads
for (u, lean) in ((1.0, 0.35), (0.0, -0.3)):
    # rx = lean tips the board's up direction to (0, -sin lean, cos lean): forward at the bow, aft at the stern
    z0 = h.sheer(u) - 0.4
    y0 = h.y_of(u, h.sheer(u)) + (0.25 if u > 0.5 else -0.25)
    up = (-math.sin(lean), math.cos(lean))
    at = lambda d: (y0 + up[0] * d, z0 + up[1] * d)
    y, z = at(0.75)
    box('hull', 0, y, z, h.B * 0.42, 0.09, 1.5, rx=lean)
    y, z = at(1.35)
    box('band', 0, y, z, h.B * 0.44, 0.11, 0.14, rx=lean)
    # the end board's notched crest
    y, z = at(1.6)
    for k in (-1, 1):
        box('hull', k * h.B * 0.15, y, z, 0.18, 0.08, 0.3, rx=lean)

# the hut aft under bark shingle
hu = 0.12
sk.pavilion(0, h.y_of(hu, h.deck_z(hu)), h.deck_z(hu) + 0.05, 2.0, 2.2, 1.2, RO=0.4, RH=0.7, chimi=False, boards=True, door='bow')
# one pale sail amidships-forward, a bare mizzen pole, six oars a side through pins on the gunwale
my, mz, top = sk.mast(h, 0.673, 6.4, foot_h=0.9, r=0.13, shroud_n=2)
rows = sk.lug_sail(my, mz + 0.9, 6.4, 4.6, 5, peak=0.6)
sk.sheets(rows, h, 0.3, 1)
bkit.cyl('mast', 0, h.y_of(0.26, h.deck_z(0.26)), h.deck_z(0.26) - 0.3, h.deck_z(0.26) + 6, 0.07, 0.05, 10)
sk.oars(h, 6, 0.3, 0.8, 2.4, dz=0.1, port=False)
for i in range(6):
    u = 0.3 + 0.5 * i / 5
    for side in (1, -1):
        p = h.rail_pt(u, side, out=0.0, lift=0.1)
        bkit.cyl('timber', p.x, p.y, p.z - 0.05, p.z + 0.18, 0.03, 0.025, 6)
sk.banner(0, h.y_of(0.05, h.sheer(0.05)) - 0.4, h.sheer(0.05) + h.BW + 0.6, 2.6)
# the steering oar over the quarter, as the haniwa boats have no stern rudder
bkit.square_between('oar', (0.9, h.y_of(0.04, h.sheer(0.04)), h.sheer(0.04) + 0.6), (1.4, h.y_of(0.0, 0) + 1.2, -0.7), 0.08, 0.08)
bkit.square_between('oar', (1.36, h.y_of(0.0, 0) + 1.0, -0.4), (1.46, h.y_of(0.0, 0) + 1.45, -1.0), 0.05, 0.36, up=(1, 0, 0))

# ------------------------------------------------------------------ materials: white paint, red band
M = sk.materials(colors={
    'hull': sk.pair('#efe9de', 0.62, 0.8), 'hullDark': sk.pair('#3a2a22', 0.7, 1.0), 'band': sk.pair('#b3262e', 0.7, 0.95),
    'deck': sk.pair('#c9a476', 0.6, 0.9), 'rail': sk.pair('#b3262e', 0.7, 0.95), 'lacquer': sk.pair('#8a5a3a', 0.6, 0.9),
    'lintel': sk.pair('#5a3b26', 0.7, 1.0), 'panel': sk.pair('#8a5a3a', 0.6, 0.9), 'lattice': sk.pair('#2a1a10', 0.7, 1.0),
    'timber': sk.pair('#8a5a3a', 0.6, 0.9), 'mast': sk.pair('#5a3b26', 0.6, 0.9),
}, sail=sk.pair('#ead79a', 0.6, 0.8), banner_c=sk.pair('#c8322e', 0.6, 0.85), tile=sk.hx('#6a4a30', 0.6))
M = sk.used(M)

VIEWS = (((-13, -15, 5), (0, 0, 2), 35), ((-4, -8, 1.8), (0, -2, 1.5), 32), ((7, 10, 4), (0, 3, 1.8), 40))
vkit.finish(OUT, M, dict(sk.SIZES), tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.5, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'deck'), pbr_scale=0.5, thin=('sail', 'banner'))
