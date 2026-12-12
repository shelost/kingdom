"""
The Goguryeo warship of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the code-built
ship (src/lib/stage/build/boats.ts, kind 'goguryeo'): 25 m long, 6 m in the beam, draft 1.3 m.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-ship.py -- \
        static/models/vehicles/goguryeo-ship.glb [--preview <png>] [--quick]

RECORD: Goguryeo had a navy (Gwanggaeto's stele: a fleet against Baekje in 396); no Goguryeo hull
survives.
READING: the hull follows the Korean hulls that do survive (flat bottom, thick strakes stepped one over
the next, cross-beams whose ends pass through the sides, square transoms at bow and stern, a deep rudder).
From the museum models of the Samhan's ships (Heewon, 2026-12-12): the sides swept up high to the stern over
a deck that climbs far less, tall sails of woven mat with many battens, dark oiled timber.
INVENTION: the stern castle on its raised after deck, the shields, the brown mat of the sails and the
colours, as the canon's board draws them.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, bow to +z, as the code ship).
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import shipkit as sk  # noqa: E402
import vkit  # noqa: E402
from bkit import beam_between, sweep, make, link, noise, ramp, coord, mix_rgb, edge_mask  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.CodeHull(L=25, B=6, D=2.6, draft=1.3, sheer_bow=1.7, sheer_stern=2.9, bow_w=0.48, stern_w=0.8, bow_rake=2.0, stern_rake=1.7, bulwark=0.95, deck_rise=0.4, strakes=8)
sk.hull_shell(h, beams=11)
sk.deck(h, planks=12)
sk.bulwark(h, band='band', stanchions=24)
sk.wale(h, 0.45)

# shields along the bulwark of the waist, red and black by turns, each with a gilt boss and a rawhide rim
shield_n = round(h.L * 0.5 / 1.1)
for i in range(shield_n):
    u = 0.3 + 0.5 * (i + 0.5) / shield_n
    for side in (1, -1):
        z0 = h.sheer(u) + h.BW * 0.5
        hb = h.half_beam(u, h.sheer(u)) + 0.1
        y = h.y_of(u, z0)
        nm = 'shieldRed' if i % 2 == 0 else 'shieldBlack'
        beam_between(nm, (side * hb, y, z0), (side * (hb + 0.07), y, z0), 0.42, 0.42, 22)
        beam_between('gilt', (side * (hb + 0.07), y, z0), (side * (hb + 0.16), y, z0), 0.09, 0.05, 12)
        ring = [Vector((side * (hb + 0.075), y + 0.4 * math.cos(a * math.pi / 12), z0 + 0.4 * math.sin(a * math.pi / 12))) for a in range(25)]
        sweep('rope', ring, (1, 0, 0), [(math.cos(q * math.pi / 3) * 0.02, math.sin(q * math.pi / 3) * 0.02) for q in range(7)])

sk.oars(h, 10, 0.34, 0.84, 4.6)

# the stern castle: one storey of dark red posts, lattice and grey tile with chimi, on a raised after deck
cy, cz = sk.poop(h, 0.148, 4.0, 5.2)
sk.pavilion(0, cy, cz, 4.0, 5.2, 2.3, RO=0.8, RH=1.5, chimi=True)

# two masts of brown mat sails; a red pennant at the main masthead
my, mz, top = sk.mast(h, 0.532, 10.5, foot_h=1.2, r=0.2)
rows = sk.lug_sail(my, mz + 1.2, 10.5, 7.0, 12, peak=1.0)
sk.sheets(rows, h, 0.3, 1)
sk.pennant(0, my, top + 0.1, 3.4)
my2, mz2, top2 = sk.mast(h, 0.8, 7.5, foot_h=1.1, r=0.16)
sk.lug_sail(my2, mz2 + 1.1, 7.5, 5.2, 9, peak=0.7)
sk.rudder(h, blade=(1.6, 1.9, 2.4, 2.6), tiller=3.2)
for x, ht in ((1.5, 5.2), (-1.5, 4.6)):
    sk.banner(x, h.y_of(0.02, h.sheer(0.02)) - 0.3, h.sheer(0.02) + h.BW, ht)
sk.drum(0, h.y_of(0.36, h.deck_z(0.36)), h.deck_z(0.36))
sk.anchor(h, 1)
sk.hatch(0, h.y_of(0.67, h.deck_z(0.67)), h.deck_z(0.67), 1.4, 1.5)

# ------------------------------------------------------------------ materials: dark timber, black band, red lacquer
M = sk.materials(colors={
    'hull': sk.pair('#7a4e2e', 0.55, 0.85), 'hullDark': sk.pair('#4e301c', 0.55, 0.85), 'deck': sk.pair('#8e6a44', 0.6, 0.9),
    'timber': sk.pair('#5a3820', 0.6, 0.9), 'batten': sk.MAT_BATTEN,
}, mat='#9a7650')
for nm, lo, hi in (('shieldRed', (0.18, 0.02, 0.015), (0.26, 0.04, 0.03)), ('shieldBlack', (0.02, 0.018, 0.016), (0.04, 0.035, 0.03))):
    nt, b = make(M, nm, 0.65)
    c = coord(nt)
    col = ramp(nt, noise(nt, 7, 6, c), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.03), col, (0.35, 0.25, 0.15))
    link(nt, col, b.inputs['Base Color'])
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'shieldRed': 0.5, 'shieldBlack': 0.5})
VIEWS = (((-22, -26, 9), (0, 0, 4), 35), ((-7, -14, 3.0), (0, -2, 3), 30), ((12, 16, 7), (0, 8, 3.5), 40))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck'), pbr_scale=0.5, thin=('sail', 'banner'))
