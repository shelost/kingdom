"""
The Baekje sea-going ship of the vehicle hall, modelled in Blender on shipkit.py. Same measure as the
code-built ship (src/lib/stage/build/boats.ts, kind 'baekje'): 28 m long, 6.8 m in the beam, draft 1.3 m,
the prow swept high.

    ~/blender/blender -b --python scripts/blender/baekje-ship.py -- \
        static/models/vehicles/baekje-ship.glb [--preview <png>] [--quick]

RECORD: Baekje kept the sea lane to the Southern Dynasties and to Yamato open for two centuries; its ships
carried monks, builders, scribes and the Seven-Branched Sword to Yamato (Nihon Shoki). No Baekje hull
survives. The phoenix is the one that crowns the Gilt-bronze Incense Burner of Baekje (Neungsan-ri, 1993):
a long-necked bird standing tall, wings half raised, tail sweeping up behind, a pearl under its chin. The
eight-petalled lotus roundels are those of Baekje's roof-end tiles (Buyeo, Gongju).
READING (Heewon, 2026-12-12, from the Hanseong Baekje Museum's model of a Baekje trade ship): a deep hull of
warm oiled timber, the sides swept up to a high stern over a deck that climbs far less, tall sails of
ochre-dyed woven mat (황포돛) with many battens. The hull is the flat-bottomed Korean type that does survive (Yeongheungdo, 8th century; Wando and
Taean, 11th-12th): thick strakes stepped one over the next, through-beams, flat transoms, a deep rudder.
Battened mat sails as on every later East Asian ship.
INVENTION: the canon's board (static/ship_baekje.png) and the hall's note: a
vermilion band of gilt lotus roundels, a red rail on gilt posts, a one-storey stern pavilion (red posts,
green lintels, grey tile, gilt chimi, a balustraded veranda, lotus lanterns) on a raised after deck, a gilt
parasol over the envoys' dais, a yellow foresail, yellow pennants and banners. No crew.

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
from bkit import box, lathe, beam_between, square_between, make, link, noise, ramp, coord, mix_rgb, edge_mask, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

h = sk.CodeHull(L=28, B=6.8, D=2.6, draft=1.3, sheer_bow=2.4, sheer_stern=3.1, bow_w=0.42, stern_w=0.86, bow_rake=2.8, stern_rake=1.9, bulwark=0.9, deck_rise=0.4, strakes=9)
sk.hull_shell(h, beams=12, band_strakes=2)
sk.deck(h, planks=14)
sk.bulwark(h, band='hull', stanchions=28)
sk.wale(h, 0.42)
sk.wale(h, 0.74, w=0.1, t=0.08)

# gilt lotus roundels down the vermilion band, and gilt posts with lotus-bud finials along the rail of the waist
BAND = 0.87
for i in range(12):
    u = 0.22 + 0.64 * (i + 0.5) / 12
    for side in (1, -1):
        sk.lotus(h, u, BAND, side, r=0.27)
for i in range(25):
    u = 0.3 + 0.56 * i / 24
    for side in (1, -1):
        p = h.rail_pt(u, side, out=0.04, lift=0.14)
        lathe('gilt', [(0.0, 0.0), (0.06, 0.0), (0.075, 0.05), (0.06, 0.12), (0.03, 0.17), (0.0, 0.2)], p.x, p.y, p.z, 10)

# the stern pavilion: one storey, the finest on the sea
py, pz = sk.poop(h, 0.143, 4.6, 6.0)
sk.pavilion(0, py, pz, 4.6, 6.0, 2.6, RO=0.95, RH=1.55, chimi=True, veranda=0.4, lantern='lantern')

# the envoys' dais forward of it under a gilt parasol of yellow silk
du = 0.36
dz = h.deck_z(du)
dy = h.y_of(du, dz)
box('lacquer', 0, dy, dz + 0.15, 3.0, 2.6, 0.3)
box('mat', 0, dy, dz + 0.31, 2.7, 2.3, 0.03)
pole_top = dz + 0.3 + 2.9
bkit.cyl('gilt', 0, dy, dz + 0.3, pole_top + 0.2, 0.045, 0.04, 10)
CAN = [(0.0, 0.42), (0.25, 0.4), (0.7, 0.3), (1.2, 0.14), (1.5, 0.0), (1.5, -0.02), (1.2, 0.12), (0.7, 0.27), (0.25, 0.37), (0.0, 0.39)]
lathe('parasol', CAN, 0, dy, pole_top - 0.25, 24)
# the ribs under the canopy, and a gilt fringe of hanging plaques round its rim
for k in range(16):
    a = 2 * math.pi * k / 16
    beam_between('gilt', Vector((0, dy, pole_top - 0.55)), Vector((1.45 * math.cos(a), dy + 1.45 * math.sin(a), pole_top - 0.28)), 0.012, 0.012, 4)
for k in range(32):
    a = 2 * math.pi * (k + 0.5) / 32
    c = Vector((1.5 * math.cos(a), dy + 1.5 * math.sin(a), pole_top - 0.36))
    square_between('gilt', c, c + Vector((0, 0, -0.16)), 0.09, 0.012, up=(math.cos(a), math.sin(a), 0))
lathe('gilt', [(0.0, 0.0), (0.09, 0.0), (0.12, 0.1), (0.08, 0.2), (0.0, 0.32)], 0, dy, pole_top + 0.12, 12)

# masts: two great cream sails and a yellow foresail; yellow pennants at the mastheads
my, mz, top = sk.mast(h, 0.64, 13, foot_h=1.3, r=0.22)
rows = sk.lug_sail(my, mz + 1.3, 13, 9.5, 15, peak=1.1)
sk.sheets(rows, h, 0.34, 1)
sk.pennant(0, my, top + 0.1, 5, name='pennant', w=0.6)
my2, mz2, top2 = sk.mast(h, 0.87, 8, foot_h=1.1, r=0.17)
rows2 = sk.lug_sail(my2, mz2 + 1.1, 8, 5.6, 9, peak=0.7)
sk.pennant(0, my2, top2 + 0.1, 3.6, name='pennant', w=0.45)
my3, mz3, top3 = sk.mast(h, 0.955, 5.2, foot_h=0.9, r=0.1, shroud_n=1, stay=False)
sk.lug_sail(my3, mz3 + 0.9, 5.2, 1.9, 4, peak=0.2, name='sailYellow', taper=0.05, lean=0.1, belly=0.2)
sk.rudder(h, blade=(1.6, 1.9, 2.4, 2.6), tiller=3.6)
for x in (1.3, -1.3):
    sk.banner(x, h.y_of(0.0, h.sheer(0.0)) - 0.4, h.sheer(0.0) + h.BW, 6.4, name='pennant', w=1.2, drop=2.2)
sk.oars(h, 9, 0.36, 0.8, 4.2)
sk.anchor(h, 1)
sk.anchor(h, -1)
sk.hatch(0, h.y_of(0.78, h.deck_z(0.78)), h.deck_z(0.78), 1.5, 1.6)

# ------------------------------------------------------------------ the phoenix on its carved stem post over the bow
bz0 = h.sheer(1.0) + h.BW
by0 = h.y_of(1.0, h.sheer(1.0)) - 0.25
post_a = Vector((0, by0 + 0.55, bz0 - 0.9))
post_b = Vector((0, by0 - 0.05, bz0 + 1.0))
beam_between('lacquer', post_a, post_b, 0.16, 0.13, 12)
for t in (0.28, 0.58, 0.9):
    p = post_a.lerp(post_b, t)
    beam_between('gilt', p - (post_b - post_a).normalized() * 0.04, p + (post_b - post_a).normalized() * 0.04, 0.19, 0.19, 14)
# the bird: everything in gilt bronze, about 1.6 m from feet to crest
S = 1.0
base = post_b + Vector((0, 0, 0.02))
lathe('gilt', [(0.0, 0.0), (0.2, 0.0), (0.22, 0.05), (0.14, 0.1), (0.0, 0.1)], base.x, base.y, base.z, 14)
F = lambda f, z, x=0.0: base + Vector((x, -f, z)) * S   # forward, up, right
for sx in (-1, 1):
    sk.tube_path('gilt', [(F(0.02, 0.1, sx * 0.07), 0.025), (F(0.0, 0.3, sx * 0.08), 0.03), (F(0.04, 0.42, sx * 0.08), 0.05)], 6)
# the body, breast thrust forward
sk.tube_path('gilt', [(F(-0.42, 0.62), 0.03), (F(-0.3, 0.6), 0.12), (F(-0.1, 0.55), 0.19), (F(0.1, 0.58), 0.2), (F(0.24, 0.68), 0.16), (F(0.3, 0.8), 0.1)], 14, ref=(1, 0, 0))
# the long neck rising in an S, the head and beak, the pearl under the chin
neck = [(F(0.3, 0.8), 0.1), (F(0.36, 0.95), 0.075), (F(0.33, 1.12), 0.06), (F(0.36, 1.27), 0.055), (F(0.44, 1.36), 0.06)]
sk.tube_path('gilt', neck, 10, ref=(1, 0, 0))
sk.ellipsoid('gilt', F(0.47, 1.38), (0.055, 0.09, 0.06), 12, 8)
sk.tube_path('gilt', [(F(0.53, 1.38), 0.03), (F(0.62, 1.35), 0.014), (F(0.67, 1.31), 0.002)], 8, ref=(1, 0, 0))
sk.ellipsoid('pearl', F(0.56, 1.22), (0.045, 0.045, 0.045), 12, 8)
# the crest: three flame plumes swept back off the crown
for k, (dx, ln) in enumerate(((0.0, 0.26), (-0.04, 0.2), (0.04, 0.2))):
    pts = [F(0.45 - 0.01 * k, 1.44, dx), F(0.38, 1.56, dx * 1.5), F(0.26, 1.6, dx * 2), F(0.45 - ln - 0.1, 1.52, dx * 2.2)]
    sk.ribbon('gilt', pts, [0.02, 0.035, 0.03, 0.004], side=(0, 1, 0))
# wings: half raised, the long primaries in ribbons fanned back and up
for sx in (-1, 1):
    for k in range(7):
        a = k / 6
        root = F(0.12 - 0.12 * a, 0.68 + 0.04 * a, sx * 0.17)
        mid = F(-0.05 - 0.15 * a, 0.92 + 0.12 * a, sx * (0.36 + 0.04 * a))
        tip = F(-0.25 - 0.25 * a, 1.12 + 0.1 * a - 0.12 * a * a, sx * (0.42 + 0.03 * a))
        sk.ribbon('gilt', [root, root.lerp(mid, 0.5), mid, mid.lerp(tip, 0.5), tip], [0.05, 0.07, 0.07, 0.05, 0.01], side=(0, 1, -0.4), crown=0.3)
# the tail: five long plumes sweeping down and back, then curling up at their ends
for k in range(5):
    x = (k - 2) * 0.07
    spread = (k - 2) * 0.05
    pts = [F(-0.36, 0.62, x), F(-0.6, 0.55, x + spread), F(-0.85, 0.6, x + spread * 1.6), F(-1.05, 0.8 - 0.04 * abs(k - 2), x + spread * 2), F(-1.08, 1.02 - 0.06 * abs(k - 2), x + spread * 2.2),
           F(-0.96, 1.12 - 0.06 * abs(k - 2), x + spread * 2.3)]
    sk.ribbon('gilt', pts, [0.05, 0.08, 0.09, 0.08, 0.05, 0.015], side=(1, 0, 0), crown=0.25)

# ------------------------------------------------------------------ materials: the board's colours
M = sk.materials(colors={
    'hull': sk.pair('#9a6a38', 0.5, 0.78), 'hullDark': sk.pair('#6e4824', 0.5, 0.78), 'band': sk.pair('#8e2a1c', 0.7, 0.95),
    'deck': sk.pair('#b88f5a', 0.55, 0.85), 'rail': sk.pair('#7a1a14', 0.8, 1.05), 'lacquer': sk.pair('#a3231e', 0.65, 0.9),
    'lintel': sk.pair('#2f6a58', 0.7, 1.0), 'panel': sk.pair('#b08850', 0.6, 0.85), 'lattice': sk.pair('#3a2418', 0.7, 1.0),
    'timber': sk.pair('#6e4824', 0.6, 0.9), 'batten': sk.MAT_BATTEN,
}, tile=sk.hx('#5e6066', 0.5), mat='#c08a3c')
sk.cloth(M, 'sailYellow', sk.hx('#e2bd4e', 0.7), sk.hx('#e2bd4e', 0.9), stain=(0.45, 0.35, 0.15))
sk.cloth(M, 'parasol', sk.hx('#e2bd4e', 0.7), sk.hx('#e2bd4e', 0.95), stain=(0.5, 0.38, 0.15), rough=0.75)
sk.plain(M, 'pennant', sk.hx('#d9b13a', 0.7), sk.hx('#d9b13a', 0.95), 0.75, 4)
sk.plain(M, 'mat', (0.32, 0.25, 0.12), (0.42, 0.34, 0.18), 0.95, 60)
nt, b = make(M, 'lantern', 0.6)
link(nt, ramp(nt, noise(nt, 6, 4, coord(nt)), [(0.4, sk.hx('#f3b8c4', 0.8)), (0.6, sk.hx('#f3b8c4', 1.0))]), b.inputs['Base Color'])
nt, b = make(M, 'pearl', 0.2)
b.inputs['Base Color'].default_value = (*sk.hx('#efe7d6'), 1)
# gilt bronze: gold worn to bronze in the hollows, darker and rougher where the gilding has gone
nt, b = make(M, 'gilt', 0.3, 1.0)
c = coord(nt)
worn = ramp(nt, noise(nt, 14, 6, c), [(0.58, (0, 0, 0)), (0.72, (1, 1, 1))])
col = mix_rgb(nt, worn, ramp(nt, noise(nt, 40, 3, c), [(0.4, (0.78, 0.55, 0.22)), (0.6, (0.95, 0.74, 0.34))]), (0.42, 0.28, 0.14))
link(nt, col, b.inputs['Base Color'])
bkit.rough_map(nt, b, worn, 0.25, 0.55)
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'sailYellow': 0.25, 'parasol': 0.25, 'pennant': 0.25, 'mat': 0.06, 'lantern': 0.06, 'pearl': 0.03, 'gilt': 0.5})
VIEWS = (((-24, -28, 9), (0, 0, 4.5), 35), ((-5, -19, 5.0), (0, -13, 4.5), 32), ((13, 19, 8), (0, 8, 4), 40), ((-9, -3, 5), (0, 4, 3.5), 32))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck', 'gilt'), pbr_scale=0.5, thin=('sail', 'sailYellow', 'pennant', 'banner'))
