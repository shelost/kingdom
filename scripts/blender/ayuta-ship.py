"""
Heo Hwang-ok's Ayuta ship of the vehicle hall: an Indian sea-going ship of the first century, modelled in
Blender. Same measure as the code-built ship (src/lib/stage/build/boats.ts, kind 'ayuta'): 18 m long,
4.4 m in the beam, draft 1 m.

    ~/blender/blender -b --python scripts/blender/ayuta-ship.py -- \
        static/models/vehicles/ayuta-ship.glb [--preview <png>] [--quick]

CANON (Heewon, 2026-12-12): "the heo ayuta ship should have indian designs from that time period and
region". She comes from Ayuta, read as Ayodhya, in the year 48 by the Garakguk-gi's count; so the ship is
India's of the Satavahana and Kushan age, not a Korean hull painted red.

RECORD (of the legend): Samguk Yusa, Garakguk-gi: the princess of Ayuta came over the sea to King Suro
under a red sail (緋帆) with a red flag (茜旗) flying. Samguk Yusa 3, 金官城婆娑石塔: she brought a
four-sided, five-storey pagoda of a faintly red stone on the ship to still the waves; it rides the foredeck.

RECORD (of Indian ships):
  - Sewn planks. The Periplus of the Erythraean Sea (1st century) knows the sewn boats of the Indian
    coast; the planks are laid edge to edge and stitched with coir, no nail in them. Every seam here
    carries its cord and its stitches.
  - Two masts. The ship coins of the Satavahana kings (Vasishthiputra Pulumavi, Yajna Sri Satakarni,
    2nd century) show a hull rising at both ends under two masts with their stays.
  - High stem and stern, tall oblong sails, steering oars at the quarters, jars on deck: the ship of
    Ajanta cave 2 (5th-6th century, later than her, but the oldest full picture).
READING: the hull is double-ended and round-bilged, as those pictures draw it; no Indian hull of the age
has been dug up. The lime wash below the water is the later practice of the same coast.
INVENTION, after the art of her age (Sanchi, Bharhut, Amaravati, the rock halls of Karle and Nasik):
  - a gilt makara, the sea-beast of the gateways, for the stem, and a gilt scroll for the stern;
  - the sheer strakes vermilion with gilt lotus medallions, and a painted eye at each bow;
  - a railing in the form of the stupa's vedika (posts, three lens bars, a coping);
  - the cabin aft as a barrel-vaulted hall with horseshoe (chaitya) gables on pot-and-bell pillars;
  - the white parasol (chhatra), the Indian sign of a royal person, over her seat;
  - a pair of gilt fish at each quarter: the twin fish of Gaya, which some scholars trace to Ayodhya
    (a disputed reading; here only an echo).
No crew; the princess is the stage's to seat (on the dais amidships, where the code ship seats her).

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
from bkit import box, lathe, grid_surface, sweep, beam_between, square_between, make, link, noise, ramp, coord  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

NU = sk.NU


class SewnHull(sk.Hull):
    """A double-ended, round-bilged hull: the sides close to a stem and a stern post, and the keel is
    shorter than the sheer, so both posts rake outward as they rise."""
    KEEL = 0.74   # the keel's length over the ship's
    POST = 0.07   # half the width the planking closes to at the posts

    def deck_z(self, u):
        # the code ship's own deck (boats.ts: deckAt, with D 1.9, bulwark 0.8, sheerStern 1.6, sheerBow 1.5):
        # its crew, the princess and the hands who walk stay when this model is swapped in, and stand on this
        u = max(0.0, min(1.0, u))
        return 1.1 + 1.6 * (1 - u) ** 2.5 + 1.5 * u ** 2.5

    def sheer(self, u):
        # a low gunwale amidships (the railing stands on it), rising to the posts
        return self.deck_z(u) + 0.22 + 0.9 * abs(2 * max(0.0, min(1.0, u)) - 1) ** 5

    def t_of(self, u, z):
        return max(0.0, min(1.0, (z - self.BOT) / (self.sheer(u) - self.BOT)))

    def half_beam(self, u, z):
        full = max(0.0, 1 - abs(2 * u - 1) ** 2.4) ** 0.7
        hb = self.POST + (self.B / 2 - self.POST) * full
        return hb * (0.1 + 0.9 * self.t_of(u, z) ** 0.5)

    def y_of(self, u, z):
        return -(u - 0.5) * self.L * (self.KEEL + (1 - self.KEEL) * self.t_of(u, z) ** 0.75)


h = SewnHull(L=18, B=4.4, D=1.9, draft=1.0, sheer_bow=1.5, sheer_stern=1.6, bow_w=0, stern_w=0, bow_rake=0, stern_rake=0, bulwark=0.7, strakes=9)
S = h.strakes


def sheet(name, rows):
    """A two-sided cloth: the front and the back in one place (vkit parts them), both cut into triangles on the
    same diagonal. Left as quads, Blender cuts the front and the back on opposite diagonals; where the cloth
    twists, one side then stands through the other and bakes black there."""
    p = bkit.part(name)
    bm, uv = p.bm, p.uv
    for flip in (False, True):
        vs = [[bm.verts.new(Vector(q)) for q in row] for row in rows]
        for j in range(len(vs) - 1):
            for i in range(len(vs[j]) - 1):
                a, b, c, d = vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]
                for tri in ((a, b, c), (a, c, d)):
                    f = bm.faces.new(tuple(reversed(tri)) if flip else tri)
                    f.smooth = True
                    for l in f.loops:
                        co = l.vert.co
                        l[uv].uv = (co.x, co.y + co.z)
    return rows


def side(u, f, sx=1, out=0.0):
    """A point on the planking at u, the fraction f of the way up the side."""
    z = h.BOT + f * (h.sheer(u) - h.BOT)
    return Vector((sx * (h.half_beam(u, z) + out), h.y_of(u, z), z))


# ------------------------------------------------------------------ the hull: flush planks, sewn
for k in range(S):
    rows = [[tuple(side(i / NU, (k + j / 3) / S)) for i in range(NU + 1)] for j in range(4)]
    name = 'band' if k >= S - 2 else 'lime' if k < 3 else ('hull' if k % 2 == 0 else 'hullDark')
    grid_surface(name, rows)
    grid_surface(name, [[(-x, y, z) for (x, y, z) in reversed(r)] for r in rows])
bot = [[tuple(side(i / NU, 0, -1)), tuple(side(i / NU, 0, 1))] for i in range(NU + 1)]
grid_surface('lime', [[r[0] for r in bot], [r[1] for r in bot]])
# the seams: a coir cord laid along each, and the stitches over it
for k in range(3, S - 1):   # (the lime is laid over the seams below the water, as it is on the coast)
    f = k / S
    for sx in (1, -1):
        sk.tube_path('rope', [(side(0.03 + 0.94 * i / 24, f, sx, 0.012), 0.016) for i in range(25)], 4)
        n = 40
        for i in range(n):
            u = 0.05 + 0.9 * (i + 0.5) / n
            beam_between('rope', side(u - 0.006, f - 0.035, sx, 0.012), side(u + 0.006, f + 0.035, sx, 0.012), 0.012, 0.012, 3)
# the keel, and the posts the planking is sewn to
yk0, yk1 = h.y_of(0, h.BOT), h.y_of(1, h.BOT)
square_between('timber', (0, yk0 + 0.2, h.BOT - 0.08), (0, yk1 - 0.2, h.BOT - 0.08), 0.22, 0.26)
for u in (0.0, 1.0):
    top = h.sheer(u) + h.BW
    pts = []
    for j in range(13):
        z = h.BOT - 0.1 + (top - h.BOT + 0.1) * j / 12
        pts.append((Vector((0, h.y_of(u, min(z, h.sheer(u))) + (0.06 if u == 0 else -0.06), z)), 0.13))
    sk.tube_path('timber', pts, 8)
sk.deck(h, planks=10)
sk.wale(h, (S - 2) / S, name='gilt', w=0.06, t=0.045, u0=0.03, u1=0.97)

# the sheer strakes: lotus medallions down the side, the twin fish at the quarter, an eye at the bow
for i in range(9):
    u = 0.24 + 0.52 * (i + 0.5) / 9
    for sx in (1, -1):
        sk.lotus(h, u, (S - 1) / S, sx, r=0.17)
for sx in (1, -1):
    for d in (-1, 1):
        c = side(0.135 + d * 0.016, (S - 1) / S, sx, 0.05)
        sk.ellipsoid('gilt', c, (0.035, 0.2, 0.075), 10, 6)
        tail = c + Vector((0, -d * 0.2, 0))
        for q in (-1, 1):
            sk.ribbon('gilt', [tail, tail + Vector((0, -d * 0.1, q * 0.09))], [0.012, 0.012], side=(0, 0, 1))
    c = side(0.9, 0.9, sx, 0.02)
    nrm = sk.side_normal(h, 0.9, 0.9, sx)
    beam_between('gilt', c, c + nrm * 0.02, 0.24, 0.23, 18)
    beam_between('eyeW', c + nrm * 0.02, c + nrm * 0.035, 0.2, 0.19, 18)
    beam_between('eyeB', c + nrm * 0.035, c + nrm * 0.05, 0.09, 0.085, 14)

# ------------------------------------------------------------------ the railing: a vedika
LENS = [(-0.03, -0.065), (0.0, -0.085), (0.03, -0.065), (0.03, 0.065), (0.0, 0.085), (-0.03, 0.065), (-0.03, -0.065)]
COPE = [(-0.09, -0.05), (0.09, -0.05), (0.09, 0.03), (0.05, 0.07), (-0.05, 0.07), (-0.09, 0.03), (-0.09, -0.05)]
U0, U1 = 0.05, 0.95


def rail(u, sx, lift):
    z0 = h.sheer(u)
    return Vector((sx * (h.half_beam(u, z0) - 0.02), h.y_of(u, z0), z0 + lift))


for sx in (1, -1):
    for lift in (0.17, 0.35, 0.53):
        sweep('rail', [rail(U0 + (U1 - U0) * i / 26, sx, lift) for i in range(27)], (1, 0, 0), LENS, smooth=False, caps=True)
    sweep('rail', [rail(U0 + (U1 - U0) * i / 26, sx, h.BW) for i in range(27)], (1, 0, 0), COPE, smooth=False, caps=True)
    n = 26
    for i in range(n + 1):
        u = U0 + (U1 - U0) * i / n
        p = rail(u, sx, 0)
        box('rail', p.x, p.y, p.z + h.BW / 2 - 0.04, 0.12, 0.13, h.BW - 0.02)
        # a half lotus on every post, as on the stupa's railing
        beam_between('gilt', (p.x + sx * 0.06, p.y, p.z + 0.35), (p.x + sx * 0.085, p.y, p.z + 0.35), 0.075, 0.06, 8)

# ------------------------------------------------------------------ stem and stern
P0 = Vector((0, h.y_of(1, h.sheer(1)) - 0.06, h.sheer(1) + h.BW))
neck = [(P0 + Vector((0, 0, -0.3)), 0.14), (P0 + Vector((0, -0.1, 0.35)), 0.15), (P0 + Vector((0, -0.3, 0.8)), 0.17), (P0 + Vector((0, -0.6, 1.1)), 0.2)]
sk.tube_path('gilt', neck, 10)
C = P0 + Vector((0, -0.85, 1.2))
sk.ellipsoid('gilt', C, (0.23, 0.46, 0.26), 14, 8)
# the makara's snout rolls up and back like an elephant's trunk; the lower jaw hangs open under it
sk.tube_path('gilt', [(C + Vector((0, y, z)), r) for (y, z, r) in ((-0.3, 0.06, 0.15), (-0.56, 0.1, 0.12), (-0.74, 0.26, 0.095), (-0.76, 0.48, 0.075), (-0.64, 0.62, 0.06), (-0.5, 0.58, 0.045), (-0.46, 0.47, 0.03))], 10)
sk.tube_path('gilt', [(C + Vector((0, y, z)), r) for (y, z, r) in ((-0.1, -0.16, 0.13), (-0.36, -0.26, 0.1), (-0.58, -0.3, 0.06), (-0.7, -0.26, 0.025))], 8)
for sx in (1, -1):
    sk.ellipsoid('eyeW', C + Vector((sx * 0.19, -0.14, 0.1)), (0.05, 0.07, 0.06), 8, 6)
    sk.ellipsoid('eyeB', C + Vector((sx * 0.225, -0.15, 0.1)), (0.025, 0.035, 0.035), 6, 4)
    # the ear, a leaf laid back along the head, and the teeth
    sk.ribbon('gilt', [C + Vector((sx * 0.2, 0.1, 0.12)), C + Vector((sx * 0.3, 0.36, 0.3)), C + Vector((sx * 0.26, 0.62, 0.34))], [0.03, 0.12, 0.01], side=(0, 0, 1), crown=0.3)
    for k in range(4):
        y = -0.3 - 0.09 * k
        beam_between('eyeW', C + Vector((sx * 0.08, y, -0.03 - 0.02 * k)), C + Vector((sx * 0.08, y - 0.02, -0.12 - 0.02 * k)), 0.025, 0.004, 5)
# a crest of leaves down the neck
for k, (y, z) in enumerate(((0.3, 0.2), (0.18, -0.1), (0.0, -0.42))):
    a = C + Vector((0, y, z))
    sk.ribbon('gilt', [a, a + Vector((0, 0.22, 0.2)), a + Vector((0, 0.5, 0.22))], [0.04, 0.1, 0.01], side=(1, 0, 0), crown=0.2)

Q0 = Vector((0, h.y_of(0, h.sheer(0)) + 0.06, h.sheer(0) + h.BW))
cen = Q0 + Vector((0, -0.42, 1.5))
scroll = [(Q0 + Vector((0, 0, -0.3)), 0.14), (Q0 + Vector((0, 0.04, 0.5)), 0.14), (Q0 + Vector((0, 0.06, 1.0)), 0.13)]
for k in range(30):
    ang = -0.25 + k * (2.9 * math.pi / 29)
    r = 0.5 - 0.4 * k / 29
    scroll.append((cen + Vector((0, r * math.cos(ang), r * math.sin(ang))), 0.12 - 0.085 * k / 29))
sk.tube_path('gilt', scroll, 10)
for k in range(3):
    a = Q0 + Vector((0, 0.1, 0.5 + 0.35 * k))
    sk.ribbon('gilt', [a, a + Vector((0, 0.3, 0.22)), a + Vector((0, 0.52, 0.5))], [0.04, 0.11, 0.01], side=(1, 0, 0), crown=0.2)

# ------------------------------------------------------------------ the steering oars at the quarters
for sx in (1, -1):
    top = rail(0.085, sx, h.BW + 0.75) + Vector((-sx * 0.55, -0.5, 0))
    piv = rail(0.07, sx, h.BW + 0.02) + Vector((sx * 0.14, 0, 0))
    foot = Vector((piv.x + sx * 0.45, piv.y + 1.5, -1.25))
    beam_between('oar', top, foot, 0.07, 0.06, 8)
    blade0 = piv.lerp(foot, 0.5)
    square_between('oar', blade0, foot + (foot - piv).normalized() * 0.25, 0.62, 0.06, up=(1, 0, 0))
    box('timber', piv.x - sx * 0.1, piv.y, piv.z - 0.02, 0.5, 0.3, 0.14)
    for dy in (-0.09, 0.09):
        beam_between('rope', (piv.x + sx * 0.1, piv.y + dy, piv.z - 0.08), (piv.x + sx * 0.1, piv.y + dy, piv.z + 0.1), 0.085, 0.085, 8)

# ------------------------------------------------------------------ the cabin aft: a vaulted hall
cu = 0.235
CW, CL, CH, RISE = 2.2, 2.8, 1.55, 0.95
cy = h.y_of(cu, h.deck_z(cu))
cz = h.deck_z(cu - CL / 2 / h.L) + 0.06          # the floor is level with the deck at its after end
box('lacquer', 0, cy, cz - 0.3, CW + 0.2, CL + 0.2, 0.6)
box('gilt', 0, cy, cz - 0.02, CW + 0.26, CL + 0.26, 0.05)
box('mat', 0, cy, cz + 0.015, CW - 0.3, CL - 0.3, 0.03)
POT = [(0.0, 0.0), (0.13, 0.0), (0.17, 0.08), (0.16, 0.17), (0.1, 0.24), (0.085, 0.3), (0.0, 0.3)]
BELL = [(0.0, 0.0), (0.075, 0.0), (0.1, 0.05), (0.15, 0.16), (0.17, 0.2), (0.12, 0.22), (0.12, 0.27), (0.19, 0.3), (0.19, 0.34), (0.0, 0.34)]
for sx in (-1, 1):
    for k in range(4):
        y = cy - CL / 2 + CL * k / 3
        x = sx * CW / 2
        lathe('gilt', POT, x, y, cz, 8)
        bkit.cyl('pillar', x, y, cz + 0.28, cz + CH - 0.32, 0.075, 0.07, 8)
        lathe('gilt', BELL, x, y, cz + CH - 0.34, 8)
    box('pillar', sx * CW / 2, cy, cz + CH + 0.07, 0.2, CL + 0.5, 0.14)


def arch(s, grow=0.0):
    """The vault's section: a horseshoe that draws to a point at the crown."""
    a = math.pi * s
    x = (CW / 2 + 0.28 + grow) * math.cos(a)
    z = cz + CH + 0.1 + (RISE + grow) * math.sin(a) ** 0.8 + 0.2 * max(0.0, 1 - abs(s - 0.5) * 7) ** 2
    return x, z


NA = 28
ya, yb = cy - CL / 2 - 0.35, cy + CL / 2 + 0.35
roof = [[(arch(i / NA)[0], ya + (yb - ya) * j / 10, arch(i / NA)[1]) for i in range(NA + 1)] for j in range(11)]
grid_surface('thatch', roof)
grid_surface('thatch', [list(reversed(r)) for r in roof])
for j in range(8):
    y = ya + 0.05 + (yb - ya - 0.1) * j / 7
    sk.tube_path('timber', [((arch(i / 14, 0.03)[0], y, arch(i / 14, 0.03)[1]), 0.035) for i in range(15)], 4, ref=(0, 1, 0))
for y, face in ((ya + 0.02, -1), (yb - 0.02, 1)):
    # the gable: a horseshoe window with its sun of spokes, in a gilt frame
    arc = [(arch(i / NA, -0.05)[0], y, arch(i / NA, -0.05)[1]) for i in range(NA + 1)]
    base = [(x, y, cz + CH + 0.1) for (x, _, _) in arc]
    grid_surface('panel', [base, arc])
    grid_surface('panel', [arc, base])
    sk.tube_path('gilt', [((arch(i / NA, 0.02)[0], y + face * 0.03, arch(i / NA, 0.02)[1]), 0.06) for i in range(NA + 1)], 8, ref=(0, 1, 0))
    hub = Vector((0, y + face * 0.03, cz + CH + 0.16))
    for k in range(1, 8):
        tip = Vector((arch(k / 8, -0.1)[0], y + face * 0.03, arch(k / 8, -0.1)[1]))
        beam_between('lattice', hub, tip, 0.03, 0.022, 5)
    lathe('gilt', [(0.0, 0.0), (0.14, 0.0), (0.16, 0.05), (0.0, 0.1)], 0, y + face * 0.06, cz + CH + 0.08, 12)
    box('pillar', 0, y, cz + CH + 0.07, CW + 0.5, 0.14, 0.14)
for k in range(5):
    y = ya + 0.25 + (yb - ya - 0.5) * k / 4
    lathe('gilt', [(0.0, 0.0), (0.07, 0.0), (0.11, 0.07), (0.09, 0.15), (0.035, 0.2), (0.05, 0.25), (0.0, 0.36)], 0, y, arch(0.5)[1] - 0.03, 10)
# red cloth hung under the eaves, looped back at each pillar
for sx in (-1, 1):
    top, low = [], []
    for i in range(25):
        t = i / 24
        y = cy - CL / 2 + CL * t
        top.append((sx * (CW / 2 + 0.02), y, cz + CH))
        low.append((sx * (CW / 2 + 0.02), y, cz + CH - 0.3 - 0.22 * abs(math.sin(t * math.pi * 3))))
    sheet('curtain', [low, top])

# ------------------------------------------------------------------ her seat amidships, under the white parasol
du = 0.4
dz = h.deck_z(du)
sy = h.y_of(du, dz)
box('lacquer', 0, sy, dz + 0.12, 2.4, 2.2, 0.24)
box('gilt', 0, sy, dz + 0.235, 2.46, 2.26, 0.03)
box('mat', 0, sy, dz + 0.255, 2.2, 2.0, 0.03)
foot, head = Vector((0, sy + 1.0, dz + 0.24)), Vector((0, sy + 0.1, dz + 3.35))
beam_between('gilt', foot, head, 0.045, 0.035, 10)
lathe('gilt', [(0.0, 0.0), (0.16, 0.0), (0.12, 0.06), (0.06, 0.1), (0.0, 0.1)], foot.x, foot.y, foot.z, 12)
for R, z, tier in ((1.4, head.z, 0), (0.62, head.z + 0.55, 1)):
    prof = [(0.02, 0.3), (0.45 * R, 0.27), (0.8 * R, 0.14), (R, 0.0)]
    prof = [(r, zz * (1 if tier == 0 else 0.6)) for (r, zz) in prof]
    # an open canopy, two-sided (bkit's lathe would close it underneath with a disc)
    sheet('parasol', [[(head.x + r * math.cos(2 * math.pi * i / 24), head.y + r * math.sin(2 * math.pi * i / 24), z + zz) for i in range(25)] for (r, zz) in prof])
    lathe('gilt', [(R - 0.01, -0.05), (R + 0.015, -0.05), (R + 0.015, 0.012), (R - 0.01, 0.012), (R - 0.01, -0.05)], head.x, head.y, z, 24)
    n = 16 if tier == 0 else 8
    for k in range(n):
        a = 2 * math.pi * k / n
        px, py = head.x + R * math.cos(a), head.y + R * math.sin(a)
        beam_between('rope', (px, py, z - 0.05), (px, py, z - 0.2), 0.006, 0.006, 4)
        sk.ellipsoid('gilt', (px, py, z - 0.23), (0.03, 0.03, 0.045), 5, 3)
beam_between('gilt', head, head + Vector((0, 0, 0.55)), 0.03, 0.025, 8)
lathe('gilt', [(0.0, 0.0), (0.05, 0.0), (0.09, 0.07), (0.06, 0.15), (0.025, 0.2), (0.0, 0.34)], head.x, head.y, head.z + 0.72, 10)
# two standards beside the seat, a red pennon on each


def pennon(x, y, z, length, w):
    """A long tapering streamer. The wind is astern (it fills the square sails), so it streams toward the bow."""
    rows = []
    for j in range(3):
        row = []
        for a in range(15):
            t = a / 14
            ww = w * (1 - 0.85 * t) * (j / 2 - 0.5)
            row.append((x + 0.12 * math.sin(t * 7), y - 0.12 - length * t, z + ww - 0.5 * t * t * length * 0.25 + 0.1 * math.sin(t * 9)))
        rows.append(row)
    sheet('banner', rows)
    beam_between('rope', rows[1][0], (x, y, z), 0.01, 0.01, 4)


for sx in (-1, 1):
    x, y = sx * 1.45, sy + 0.9
    bkit.cyl('gilt', x, y, dz, dz + 3.0, 0.035, 0.03, 8)
    lathe('gilt', [(0.0, 0.0), (0.05, 0.0), (0.08, 0.06), (0.0, 0.2)], x, y, dz + 3.0, 8)
    pennon(x, y, dz + 2.8, 1.5, 0.45)
# her dowry, on the middle line between the masts (the hands walk a round outside it): lacquered chests
# bound in gilt, and the tall jars of the coast
cu2 = 0.725
cz2 = h.deck_z(cu2 - 0.02)
cy2 = h.y_of(cu2, cz2)
for (x, y, zz, w, d, ht) in ((0, cy2, cz2, 0.8, 0.6, 0.5), (0.05, cy2 + 0.03, cz2 + 0.5, 0.5, 0.4, 0.3)):
    box('lacquer', x, y, zz + ht / 2, w, d, ht)
    for q in (-0.3, 0.3):
        box('gilt', x + q * w, y, zz + ht / 2, 0.05, d + 0.02, ht + 0.02)
JAR = [(0.0, 0.0), (0.13, 0.0), (0.26, 0.26), (0.29, 0.5), (0.21, 0.76), (0.12, 0.86), (0.15, 0.93), (0.0, 0.95)]
for k in range(6):
    u = 0.625 + 0.033 * (k // 2)
    zz = h.deck_z(u)
    x = (-1 if k % 2 else 1) * 0.3
    lathe('jar', JAR, x, h.y_of(u, zz), zz, 14)
    beam_between('rope', (x, h.y_of(u, zz), zz + 0.82), (x, h.y_of(u, zz), zz + 0.88), 0.14, 0.14, 10)

# ------------------------------------------------------------------ the Pasa stone pagoda on the foredeck
pu = 0.9
pz = h.deck_z(pu)
py = h.y_of(pu, pz)
box('timber', 0, py, pz + 0.06, 1.05, 1.05, 0.12)
z = pz + 0.12
for i in range(5):
    w = 0.66 - 0.085 * i
    box('pasa', 0, py, z + 0.1, w, w, 0.2, rz=0.04 * (i % 2))
    box('pasa', 0, py, z + 0.235, w + 0.2, w + 0.2, 0.07, rz=0.04 * (i % 2))
    z += 0.27
lathe('pasa', [(0.0, 0.0), (0.1, 0.0), (0.13, 0.08), (0.06, 0.16), (0.0, 0.24)], 0, py, z, 8)
for sx in (-1, 1):
    for q in (-1, 1):
        beam_between('rope', (sx * 0.28, py + q * 0.28, pz + 1.0), (sx * 0.62, py + q * 0.62, pz + 0.02), 0.012, 0.012, 4)

# ------------------------------------------------------------------ two masts, two red sails, the red flag


def square_sail(my, foot, height, width, belly=0.6):
    """A tall oblong sail of cotton strips, hung from a yard, its foot free."""
    yard = foot + height
    beam_between('mast', (-width / 2 - 0.35, my - 0.22, yard), (0, my - 0.22, yard + 0.05), 0.06, 0.09, 8)
    beam_between('mast', (0, my - 0.22, yard + 0.05), (width / 2 + 0.35, my - 0.22, yard), 0.09, 0.06, 8)
    rows = []
    for j in range(13):
        t = j / 12
        g = 0.85 * math.sin(math.pi * (1 - t) ** 0.7) + 0.2 * (1 - t)
        row = []
        for a in range(25):
            s_ = a / 24
            seam = 0.035 * abs(math.sin(math.pi * s_ * 6))
            row.append(((s_ - 0.5) * width * (1 - 0.04 * (1 - t)), my - 0.34 - (belly * g) * math.sin(math.pi * s_) - seam * (1 - t) ** 0.3, foot + t * (height - 0.22)))
        rows.append(row)
    sheet('sail', rows)
    for a in range(0, 25, 3):
        beam_between('rope', rows[-1][a], (rows[-1][a][0], my - 0.22, yard), 0.012, 0.012, 4)
    return rows, yard


def rig(u, height, width, foot_h, sheet_u):
    my, mz, top = sk.mast(h, u, height, foot_h=foot_h, r=0.19)
    rows, yard = square_sail(my, mz + foot_h, height, width)
    for sx in (1, -1):
        clew = Vector(rows[0][-1 if sx > 0 else 0])
        beam_between('rope', clew, h.rail_pt(sheet_u, sx, out=-0.1), 0.014, 0.014, 4)
        beam_between('rope', (sx * (width / 2 + 0.3), my - 0.22, yard), h.rail_pt(sheet_u - 0.12, sx, out=-0.1), 0.012, 0.012, 4)
    lathe('gilt', [(0.0, 0.0), (0.1, 0.0), (0.14, 0.08), (0.08, 0.18), (0.0, 0.34)], 0, my, top, 10)
    pennon(0, my, top + 0.1, 2.6, 0.42)


# the feet of the sails clear the heads of the hands who walk under them
rig(0.57, 6.9, 5.4, 2.1, 0.36)
rig(0.79, 5.0, 3.9, 2.1, 0.66)
fy, fz, fh = Q0.y - 1.3, h.deck_z(0.07), 5.4
bkit.cyl('mast', 0, fy, fz - 0.3, fz + fh, 0.05, 0.04, 8)
lathe('gilt', [(0.0, 0.0), (0.05, 0.0), (0.08, 0.06), (0.0, 0.2)], 0, fy, fz + fh, 8)
rows = []
for j in range(7):
    z = fz + fh - 0.2 - 1.25 * j / 6
    rows.append([(0.08 * math.sin(a * 0.9 + j * 0.4), fy - 0.14 - 2.0 * a / 8, z - 0.15 * math.sin(a / 8 * 2.5)) for a in range(9)])
sheet('banner', rows)
for j in (0, 3, 6):
    beam_between('rope', rows[j][0], (0, fy, rows[j][0][2]), 0.01, 0.01, 4)

# a stone anchor of the Indian kind, a pierced slab, slung at the bow
ap = h.rail_pt(0.86, 1, out=0.22, lift=-0.75)
box('stone', ap.x, ap.y, ap.z, 0.2, 0.34, 0.8)
beam_between('rope', ap + Vector((0, 0, 0.3)), h.rail_pt(0.86, 1, out=-0.05), 0.022, 0.022, 5)

# ------------------------------------------------------------------ materials
M = sk.materials(colors={
    'hull': sk.pair('#6b4426', 0.7, 1.0), 'hullDark': sk.pair('#4e3019', 0.7, 1.0), 'band': sk.pair('#a8261c', 0.7, 0.98),
    'deck': sk.pair('#8a5a3a', 0.6, 0.9), 'rail': sk.pair('#8e2a1e', 0.65, 0.95), 'lacquer': sk.pair('#8a1d18', 0.7, 0.95),
    'panel': sk.pair('#7a1a16', 0.7, 0.95), 'lattice': sk.pair('#d4a640', 0.55, 0.8), 'timber': sk.pair('#4a2c18', 0.7, 1.0),
    'pillar': sk.pair('#96261c', 0.7, 0.98), 'mast': sk.pair('#5e3a20', 0.7, 1.0), 'oar': sk.pair('#6a4526', 0.7, 1.0),
    'lime': ((0.56, 0.54, 0.47), (0.74, 0.72, 0.64)),
}, sail=sk.pair('#b01e1e', 0.6, 0.8), banner_c=sk.pair('#c01818', 0.6, 0.85))
sk.wood(M, 'lime', (0.56, 0.54, 0.47), (0.74, 0.72, 0.64), 0.85, grime=True)
sk.cloth(M, 'curtain', sk.hx('#b01e1e', 0.6), sk.hx('#b01e1e', 0.85), stain=(0.25, 0.03, 0.02), rough=0.55)
sk.cloth(M, 'parasol', (0.72, 0.7, 0.64), (0.9, 0.88, 0.82), stain=(0.6, 0.56, 0.46), rough=0.6)
sk.plain(M, 'mat', (0.32, 0.25, 0.12), (0.42, 0.34, 0.18), 0.95, 60)
sk.plain(M, 'thatch', (0.36, 0.26, 0.11), (0.55, 0.42, 0.2), 0.95, 40)
sk.plain(M, 'pasa', (0.36, 0.17, 0.13), (0.6, 0.36, 0.3), 0.9, 30)
sk.plain(M, 'jar', (0.38, 0.17, 0.09), (0.55, 0.28, 0.15), 0.75, 12)
sk.plain(M, 'eyeW', (0.8, 0.78, 0.72), (0.92, 0.9, 0.85), 0.6, 8)
sk.plain(M, 'eyeB', (0.012, 0.01, 0.01), (0.03, 0.025, 0.02), 0.5, 8)
M = sk.used(M)

sizes = dict(sk.SIZES)
sizes.update({'sail': 0.5, 'lime': 0.5, 'curtain': 0.25, 'parasol': 0.25, 'mat': 0.06, 'thatch': 0.5, 'pasa': 0.125, 'jar': 0.125, 'eyeW': 0.06, 'eyeB': 0.06, 'pillar': 0.125})
VIEWS = (((-17, -20, 7), (0, 0, 3.4), 35), ((-6, 3, 4.2), (0, 3.4, 2.6), 32), ((9, 14, 6.5), (0, 4, 3), 40), ((-4, -15, 6.5), (0, -7.5, 2.6), 30))
vkit.finish(OUT, M, sizes, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.6, ground=-0.02, bevels=sk.BEVELS,
            pbr=('hull', 'hullDark', 'deck', 'lime'), pbr_scale=0.5, thin=('sail', 'banner', 'curtain', 'thatch', 'panel', 'parasol'),
            shells=('gilt', 'rope', 'timber', 'eyeW', 'eyeB', 'oar'))
