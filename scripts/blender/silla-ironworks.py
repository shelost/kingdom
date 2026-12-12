"""
A Silla iron works (제철 공방) of the 5th–6th century, after the excavated yards at Hwangseong-dong in
Gyeongju and Sachon in Miryang: one yard on the flat, everything in it, no ground.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/silla-ironworks.py -- \
        static/models/sites/silla-ironworks.glb [--preview <png>] [--quick]

RECORD (excavation):
- Gyeongju Hwangseong-dong (1st c. BCE to Silla): in eleven campaigns at least 28 melting furnaces, 21 smithy
  workshops, 8 refining hearths and 7 steelmaking furnaces, the works to the south-west of the settlement, the
  tombs to the north-east. Melting furnace no. 3 (886-1): a cylinder of straw-tempered clay, 55 cm across
  inside, the wall 8–10 cm. Iron axe-heads were cast there in two-part moulds with a core.
- Miryang Sachon (6th–7th c.): seven smelting furnaces, each round, about 1.2 m across, with an oval tapping
  pit about 2 m long stepping down once or twice; slag and furnace waste up to 2.45 m deep.
- Smelting furnaces of the period are 0.9–1.9 m across; curved clay nozzles into the furnace, straight clay
  tuyeres 13–18 cm across (Yangsan Mulgeum) to the bellows; the nozzle about 0.7 m above the furnace floor
  (Chungju Chilgeum-dong reconstruction). Forging hearths are round or oval pits with a bowl of slag on the
  floor and hammer-scale round them.
- Iron ingots (덩이쇠): waisted plates 21–25 cm long, 0.3–0.7 cm thick, found in bundles (40 at Tangeumdae);
  in the Samhan they were money (Records of the Three Kingdoms 30: "they use iron as the Chinese use coin").
- Smiths' tools from Silla and Gaya tombs: hammers, tongs, chisels, anvils.
READING: skin-bag bellows worked by hand (no bellows survives; the treadle bellows is later); charcoal from
  trench kilns with side holes (from about 250 CE); the stacks 1.9 m high (an experimental copy of a
  Seokjang-ri furnace stood 2.4 m); thatched open sheds over the furnaces (only post holes survive).
INVENTION: the layout and every measure not above, the sheds, the racks, the trough, the counts.

Z up. Origin at the middle of the yard on the ground; the furnace shed's long side faces -Y (south).
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between, sweep  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(487)
M = {}


def post(name, x, y, h, r=0.09):
    beam_between(name, (x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.02, 0.02), -0.3), (x, y, h), r, r * 0.85, 9)


def gable_shed(cx, cy, w, d, eave, ridge, posts_x, name='thatch', rz=0.0):
    """An open shed: posts in two rows along x, a ridge beam, a thatched gable roof overhanging 0.6 m."""
    c, s = math.cos(rz), math.sin(rz)
    R = lambda x, y, z: (cx + x * c - y * s, cy + x * s + y * c, z)
    for i in range(posts_x):
        x = -w / 2 + w * i / (posts_x - 1)
        for sy in (-1, 1):
            p = R(x, sy * d / 2, 0)
            post('post', p[0], p[1], eave)
        beam_between('post', R(x, -d / 2, eave - 0.05), R(x, d / 2, eave - 0.05), 0.07, 0.07, 8)
        beam_between('post', R(x, 0, eave - 0.05), R(x, 0, ridge - 0.1), 0.06, 0.06, 8)
    for sy in (-1, 1):
        beam_between('post', R(-w / 2 - 0.4, sy * d / 2, eave), R(w / 2 + 0.4, sy * d / 2, eave), 0.08, 0.08, 8)
    beam_between('post', R(-w / 2 - 0.5, 0, ridge - 0.05), R(w / 2 + 0.5, 0, ridge - 0.05), 0.09, 0.09, 8)
    o = 0.7
    run = d / 2 + o
    drop = (ridge - eave) / (d / 2) * o
    for sy in (-1, 1):
        a = R(-w / 2 - o, sy * run, eave - drop)
        b = R(w / 2 + o, sy * run, eave - drop)
        cc = R(w / 2 + o, 0, ridge)
        dd = R(-w / 2 - o, 0, ridge)
        if sy > 0:
            a, b = b, a
            cc, dd = dd, cc
        bkit.thatch_slope(name, a, b, cc, dd, layers=5, thick=0.2, seg=int(w * 2), rng=rng)
    # the ridge: a roll of straw bound with rope
    beam_between(name, R(-w / 2 - o, 0, ridge + 0.15), R(w / 2 + o, 0, ridge + 0.15), 0.2, 0.2, 10)


# ------------------------------------------------------------------ the furnace shed: two steel furnaces, one melting furnace
FY = 1.5                     # the furnace row's line
gable_shed(-3.0, FY, 13.0, 6.0, 2.7, 4.6, 5)
for k, fx in enumerate((-7.0, -2.6)):
    # a round furnace: 1.2 m inside, the wall 0.2 m, the stack 1.9 m tall narrowing to 0.9 m at the throat
    lathe('clay', [(0.0, -0.1), (0.85, -0.1), (0.82, 0.3), (0.78, 0.9), (0.66, 1.5), (0.55, 1.9), (0.42, 1.95), (0.38, 1.8), (0.0, 1.8)], fx, FY, 0, 20)
    lathe('glow', [(0.0, 0.0), (0.36, 0.0), (0.36, 0.01), (0.0, 0.01)], fx, FY, 1.83, 16)
    # the tapping pit on the south: an oval trough 2 m long, stepping down, a cake of slag in it
    for j, (dy, dz) in enumerate(((-1.2, -0.12), (-1.9, -0.3))):
        box('slagbed', fx, FY + dy, dz, 0.75, 0.8, 0.2)
    lathe('slag', [(0.0, 0.0), (0.32, 0.0), (0.36, 0.06), (0.28, 0.11), (0.0, 0.12)], fx, FY - 1.25, -0.02, 12)
    box('clay', fx, FY - 0.82, 0.18, 0.5, 0.18, 0.36)          # the clay stopper at the arch
    # two curved nozzles into the north side 0.7 m up, straight tuyeres back to a pair of skin bellows
    for side in (-1, 1):
        n0 = Vector((fx + side * 0.32, FY + 0.72, 0.7))
        n1 = Vector((fx + side * 0.55, FY + 1.3, 0.62))
        beam_between('tuyere', n0, n1, 0.075, 0.075, 10)
        bx, by = fx + side * 0.75, FY + 2.05
        beam_between('tuyere', n1, (bx, by - 0.3, 0.45), 0.07, 0.07, 10)
        # the bellows: a sewn hide bag between two boards, its handle up; a man kneels to work it
        lathe('hide', [(0.0, 0.0), (0.2, 0.02), (0.3, 0.15), (0.31, 0.3), (0.24, 0.42), (0.0, 0.45)], bx, by + 0.15, 0.0, 14)
        box('board', bx, by + 0.15, 0.47, 0.55, 0.42, 0.04)
        beam_between('board', (bx, by + 0.3, 0.49), (bx, by + 0.6, 0.9), 0.025, 0.025, 6)
# the melting furnace for casting: 55 cm inside, wall 10 cm, a short stack
MX = 2.4
lathe('clay', [(0.0, -0.05), (0.4, -0.05), (0.39, 0.4), (0.36, 0.9), (0.33, 1.15), (0.27, 1.2), (0.27, 1.05), (0.0, 1.05)], MX, FY, 0, 16)
lathe('glow', [(0.0, 0.0), (0.26, 0.0), (0.26, 0.01), (0.0, 0.01)], MX, FY, 1.08, 12)
beam_between('tuyere', (MX, FY + 0.38, 0.45), (MX, FY + 1.5, 0.4), 0.065, 0.065, 10)
lathe('hide', [(0.0, 0.0), (0.18, 0.02), (0.26, 0.14), (0.26, 0.27), (0.2, 0.37), (0.0, 0.4)], MX, FY + 1.85, 0.0, 14)
box('board', MX, FY + 1.85, 0.42, 0.48, 0.38, 0.04)
# the axe moulds: two-part clay moulds in a row before it, cast axe-heads cooling on the ground
for i in range(5):
    x = MX - 1.0 + i * 0.5
    box('mould', x, FY - 1.1, 0.06, 0.2, 0.34, 0.12, rz=rng.uniform(-0.1, 0.1))
    box('mould', x, FY - 1.1, 0.18, 0.2, 0.34, 0.1, rz=rng.uniform(-0.1, 0.1))
for i in range(7):
    x, y = MX - 1.0 + rng.uniform(0, 2.2), FY - 1.8 + rng.uniform(-0.2, 0.2)
    # a socketed axe-head, wider at the blade
    box('iron', x, y, 0.025, 0.09, 0.13, 0.04, rz=rng.uniform(0, math.pi))
# the charcoal heap at the shed's west end
lathe('charcoal', [(0.0, 0.0), (1.4, 0.0), (1.1, 0.35), (0.6, 0.7), (0.0, 0.85)], -9.6, FY + 0.5, 0, 16)

# ------------------------------------------------------------------ the forge sheds: a hearth pit, an anvil, a quench trough
for k, (sx, sy) in enumerate(((7.5, 3.0), (7.5, -4.0))):
    gable_shed(sx, sy, 4.6, 4.0, 2.3, 3.7, 3)
    # the hearth: an oval pit with a raised clay rim, a bowl of slag and coals, its own small bellows
    lathe('clay', [(0.0, -0.15), (0.5, -0.15), (0.55, 0.12), (0.45, 0.2), (0.38, 0.06), (0.0, 0.0)], sx - 0.9, sy + 0.6, 0, 14)
    lathe('glow', [(0.0, 0.0), (0.34, 0.0), (0.3, 0.05), (0.0, 0.06)], sx - 0.9, sy + 0.6, 0.02, 12)
    beam_between('tuyere', (sx - 0.9, sy + 1.05, 0.16), (sx - 0.9, sy + 1.7, 0.2), 0.05, 0.05, 8)
    lathe('hide', [(0.0, 0.0), (0.15, 0.02), (0.22, 0.12), (0.22, 0.24), (0.16, 0.32), (0.0, 0.34)], sx - 0.9, sy + 1.95, 0.0, 12)
    # the anvil: an iron block set in an oak stump; hammers and tongs on it
    cyl('stump', sx + 0.4, sy + 0.2, -0.1, 0.5, 0.3, 0.28, 12)
    box('iron', sx + 0.4, sy + 0.2, 0.58, 0.16, 0.12, 0.16)
    beam_between('stump', (sx + 0.25, sy - 0.15, 0.53), (sx + 0.65, sy - 0.25, 0.53), 0.014, 0.014, 6)
    box('iron', sx + 0.25, sy - 0.15, 0.55, 0.1, 0.045, 0.045)
    for t in (-1, 1):
        beam_between('iron', (sx + 0.15, sy + 0.45, 0.52), (sx + 0.55, sy + 0.5 + t * 0.03, 0.52), 0.009, 0.009, 5)
    # the quench trough, hollowed from a log
    box('stump', sx + 1.3, sy - 0.7, 0.18, 1.2, 0.4, 0.36)
    box('water', sx + 1.3, sy - 0.7, 0.33, 1.08, 0.3, 0.02)
    # bar stock and finished blades leaning on a post
    for i in range(4):
        beam_between('iron', (sx + 2.0 + i * 0.06, sy + 1.8, 0.0), (sx + 2.05 + i * 0.07, sy + 2.0, 0.9), 0.012, 0.01, 4)

# ------------------------------------------------------------------ the ingot store: bundles of waisted plates, tied in tens
IX, IY = 1.0, -6.0
gable_shed(IX, IY, 4.0, 2.6, 2.0, 3.0, 3)
ING = [(-0.12, -0.04), (0.12, -0.04), (0.09, 0.0), (0.12, 0.04), (-0.12, 0.04), (-0.09, 0.0)]  # waisted plate
for rowi in range(2):
    for b in range(6):
        bx = IX - 1.4 + b * 0.55
        by = IY - 0.35 + rowi * 0.7
        for k in range(10):
            z = 0.42 + k * 0.012
            p = part('ingot')
            vs = [p.bm.verts.new((bx + u * 1.85, by + v * 1.4, z)) for (u, v) in ING]
            vt = [p.bm.verts.new((bx + u * 1.85, by + v * 1.4, z + 0.007)) for (u, v) in ING]
            p.bm.faces.new(list(reversed(vs)))
            p.bm.faces.new(vt)
            for i in range(6):
                j = (i + 1) % 6
                p.bm.faces.new((vs[i], vs[j], vt[j], vt[i]))
        for dx in (-0.08, 0.08):
            box('rope', bx + dx, by, 0.48, 0.02, 0.16, 0.13)
    # the rack the bundles lie on
    box('board', IX, IY - 0.35 + rowi * 0.7, 0.38, 3.6, 0.5, 0.05)
for x in (-1.7, 0.0, 1.7):
    for y in (-0.35, 0.35):
        box('board', IX + x, IY + y, 0.18, 0.08, 0.08, 0.36)

# ------------------------------------------------------------------ the slag heap, the ore, the clay pit, the charcoal kiln
SX, SY = -4.0, -8.5
lathe('slag', [(0.0, 0.0), (5.0, 0.0), (4.0, 0.6), (2.6, 1.3), (1.0, 1.75), (0.0, 1.8)], SX, SY, -0.2, 24)
sp = part('slag')
sp.bm.verts.ensure_lookup_table()
for v in sp.bm.verts[-24 * 6:]:
    if v.co.z > -0.15:
        v.co.x = SX + (v.co.x - SX) * 1.6
        v.co.z += 0.18 * math.sin(v.co.x * 2.1) * math.cos(v.co.y * 1.7)
for i in range(14):
    a = rng.uniform(0, 6.28)
    r = rng.uniform(3, 6)
    beam_between('tuyere', (SX + math.cos(a) * r * 1.4, SY + math.sin(a) * r * 0.7, 0.05), (SX + math.cos(a) * r * 1.4 + 0.25, SY + math.sin(a) * r * 0.7 + 0.1, 0.08), 0.07, 0.07, 8)
# the ore: lumps broken to a fist's size on a beaten floor
for i in range(60):
    x, y = -12.0 + rng.uniform(-1.4, 1.4), -3.0 + rng.uniform(-1.2, 1.2)
    rr = rng.uniform(0.05, 0.1)
    lathe('ore', [(0.0, -rr * 0.5), (rr, -rr * 0.3), (rr * 1.05, rr * 0.2), (rr * 0.6, rr * 0.7), (0.0, rr * 0.8)], x, y, rr * 0.4 * min(1, 1.5 - math.hypot(x + 12, (y + 3) * 1.1) / 1.4), 6, a0=rng.random())
lathe('ore', [(0.0, 0.0), (1.1, 0.0), (0.8, 0.3), (0.3, 0.5), (0.0, 0.55)], -12.0, -3.0, 0, 12)
# the clay pit: a round hollow of wet grey clay, straw bundles beside it
lathe('wetclay', [(0.0, 0.05), (1.2, 0.05), (1.35, 0.2), (1.5, 0.22), (1.5, 0.0)], -11.5, 5.0, -0.2, 18)
for i in range(3):
    beam_between('straw', (-9.6 + i * 0.25, 5.5, 0.12), (-9.5 + i * 0.25, 4.4, 0.14), 0.13, 0.13, 9)
# the charcoal kiln: a long earth mound along the yard's north edge, its side holes on the south, two smoking
KX, KY = -2.0, 9.5
lathe('kiln', [(0.0, 0.0), (0.95, 0.0), (0.8, 0.5), (0.45, 0.85), (0.0, 0.95)], 0, 0, 0, 16)
kp = part('kiln')
kp.bm.verts.ensure_lookup_table()
for v in kp.bm.verts:
    if abs(v.co.x) > 1e-6 or abs(v.co.y) > 1e-6:
        v.co = Vector((KX + v.co.x * 4.6, KY + v.co.y, v.co.z))
    else:
        v.co = Vector((KX, KY, v.co.z))
for i in range(8):
    x = KX - 3.5 + i
    box('kilnhole', x, KY - 0.82, 0.22, 0.32, 0.3, 0.3)
    box('clay', x, KY - 1.0, 0.18, 0.4, 0.12, 0.36)

# ------------------------------------------------------------------ materials
nt, b = make(M, 'clay', 0.92)
c = coord(nt)
col = ramp(nt, noise(nt, 2.0, 6, c), [(0.3, (0.36, 0.26, 0.17)), (0.7, (0.48, 0.36, 0.24))])
# fired red near the top, sooted at the mouth
col = mix_rgb(nt, bkit.height_grime(nt, 0.9, 1.9), col, (0.42, 0.17, 0.08))
col = mix_rgb(nt, bkit.height_grime(nt, 1.6, 2.0), col, (0.06, 0.05, 0.045))
# a few hair cracks where the clay dried, not a pattern of stones
col = mix_rgb(nt, ramp(nt, bkit.voronoi(nt, 1.6, c, feature='DISTANCE_TO_EDGE'), [(0.0, (0.3, 0.3, 0.3)), (0.012, (0, 0, 0))]), col, (0.2, 0.13, 0.08))
link(nt, col, b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 9, 6, c, 0.7), 0.5, 0.02)
nt, b = make(M, 'glow', 0.9)
b.inputs['Base Color'].default_value = (1.0, 0.45, 0.1, 1)
nt, b = make(M, 'slag', 0.45)
c = coord(nt)
link(nt, mix_rgb(nt, ramp(nt, noise(nt, 6, 6, c, 0.7), [(0.5, (0, 0, 0)), (0.7, (0.7, 0.7, 0.7))]), ramp(nt, noise(nt, 20, 5, c), [(0.3, (0.025, 0.022, 0.022)), (0.7, (0.07, 0.06, 0.055))]), (0.22, 0.1, 0.04)), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 5, 6, c, 0.8), 0.6, 0.06)
nt, b = make(M, 'slagbed', 0.9)
link(nt, ramp(nt, noise(nt, 5, 5, coord(nt)), [(0.3, (0.1, 0.07, 0.05)), (0.7, (0.2, 0.13, 0.08))]), b.inputs['Base Color'])
nt, b = make(M, 'tuyere', 0.85)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 5, 5, c), [(0.3, (0.38, 0.25, 0.16)), (0.7, (0.55, 0.38, 0.25))]), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 20, 4, c), 0.3, 0.004)
nt, b = make(M, 'mould', 0.9)
link(nt, ramp(nt, noise(nt, 8, 5, coord(nt)), [(0.3, (0.34, 0.27, 0.2)), (0.7, (0.46, 0.37, 0.27))]), b.inputs['Base Color'])
nt, b = make(M, 'hide', 0.7)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 6, 6, c), [(0.3, (0.16, 0.09, 0.05)), (0.7, (0.27, 0.16, 0.08))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.voronoi(nt, 40, c), 0.3, 0.003)
bkit.timber(M, 'board', (0.16, 0.11, 0.07), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'stump', (0.14, 0.09, 0.055), (0.28, 0.19, 0.11), axis='Z', grain_scale=1.6)
bkit.thatch(M, 'thatch')
bkit.iron(M, 'iron', rust=0.5)
bkit.iron(M, 'ingot', rust=0.7)
nt, b = make(M, 'charcoal', 0.95)
c = coord(nt)
link(nt, ramp(nt, bkit.voronoi(nt, 12, c), [(0.1, (0.012, 0.011, 0.011)), (0.5, (0.04, 0.038, 0.036))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.voronoi(nt, 12, c), 1.0, 0.03)
nt, b = make(M, 'ore', 0.85)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 14, 5, c), [(0.3, (0.17, 0.09, 0.06)), (0.6, (0.3, 0.14, 0.08)), (0.8, (0.12, 0.11, 0.11))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.voronoi(nt, 30, c), 0.8, 0.01)
nt, b = make(M, 'wetclay', 0.4)
link(nt, ramp(nt, noise(nt, 4, 5, coord(nt)), [(0.3, (0.2, 0.2, 0.19)), (0.7, (0.3, 0.29, 0.27))]), b.inputs['Base Color'])
nt, b = make(M, 'straw', 0.95)
link(nt, ramp(nt, noise(nt, 50, 3, coord(nt)), [(0.3, (0.38, 0.3, 0.15)), (0.7, (0.55, 0.45, 0.25))]), b.inputs['Base Color'])
nt, b = make(M, 'rope', 0.95)
link(nt, ramp(nt, noise(nt, 60, 3, coord(nt)), [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'kiln', 0.95)
c = coord(nt)
link(nt, mix_rgb(nt, bkit.height_grime(nt, 0.5, 0.95), ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.13, 0.1, 0.07)), (0.7, (0.2, 0.15, 0.1))]), (0.05, 0.045, 0.04)), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 6, 6, c), 0.5, 0.03)
bkit.flat(M, 'kilnhole', (0.01, 0.01, 0.01))
nt, b = make(M, 'water', 0.08)
b.inputs['Base Color'].default_value = (0.02, 0.025, 0.025, 1)
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((14, -18, 9), (-1, 0, 0.8), 34), ((-2, -6.5, 2.2), (-4.5, 1.5, 1.0), 34), ((12, -1, 2.4), (7.5, 0.5, 0.6), 38))
SIZES = {'clay': 0.5, 'glow': 0.03125, 'slag': 0.5, 'slagbed': 0.125, 'tuyere': 0.25, 'mould': 0.125, 'hide': 0.25, 'board': 0.25,
         'post': 0.5, 'stump': 0.25, 'thatch': 1.0, 'iron': 0.25, 'ingot': 0.25, 'charcoal': 0.25, 'ore': 0.25, 'wetclay': 0.125,
         'straw': 0.125, 'rope': 0.0625, 'kiln': 0.25, 'kilnhole': 0.03125, 'water': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=0.0, pbr=True)
