"""
The shipwright's kit shared by the ships of the vehicle hall (baekje-ship.py, silla-ship.py, tang-ship.py):
the hull, deck, bulwark, oars, deck-house, battened sails and rudder of goguryeo-ship.py made into
functions of one hull spec, so every kingdom's ship is cut to the measures of its code-built twin
(src/lib/stage/build/boats.ts, `buildBoat`).

READING shared by all of them: no hull of the Three Kingdoms survives. The oldest Korean sea-going hulls
dug up (Yeongheungdo, 8th century; Wando, Sibidongpado, Taean, 11th-12th century) are flat-bottomed, of
thick strakes stepped one over the next (clinker in rabbets), held by cross-beams (가룡목) whose squared
ends pass out through the sides, with flat transoms at bow and stern and a deep rudder hung through the
stern. The Tang ship found at Rugao (Jiangsu, 1973) is flat-floored and bulkheaded. All the hulls here
are built that way. Battened mat sails are those of every later East Asian ship; for the 7th century
they are a reading too.

Z is up, the bow to -Y, the waterline at z = 0 (three.js: y up, the bow to +z, as the code ships).
"""
import math
from mathutils import Vector
import bkit
from bkit import box, sweep, lathe, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, square_between, grid_surface, extrude_profile

NU = 48


class Hull:
    def __init__(self, L, B, D, draft, sheer_bow, sheer_stern, bow_w, stern_w, bow_rake, stern_rake, bulwark, strakes=7):
        self.L, self.B, self.D, self.draft = L, B, D, draft
        self.sheer_bow, self.sheer_stern, self.bow_w, self.stern_w = sheer_bow, sheer_stern, bow_w, stern_w
        self.bow_rake, self.stern_rake, self.BW, self.strakes = bow_rake, stern_rake, bulwark, strakes
        self.BOT = -draft
        self.mid = D - draft
        self.STERN_Y, self.BOW_Y = L / 2, -L / 2

    def sheer(self, u):
        """Height of the top of the hull side at u (0 the stern, 1 the bow)."""
        return self.mid + self.sheer_stern * (1 - u) ** 3 + self.sheer_bow * u ** 3

    def half_beam(self, u, z):
        """Half the beam at u and height z: a flat bottom flaring to the sheer, narrowing to the transoms."""
        end = min(1.0, (max(u, 0) / 0.18) ** 0.6, (max(1 - u, 0) / 0.22) ** 0.6)
        ends = (self.stern_w if u < 0.5 else self.bow_w) * self.B / 2
        hb = ends + (self.B / 2 - ends) * end
        t = max(0.0, min(1.0, (z - self.BOT) / (self.sheer(u) - self.BOT)))
        return hb * (0.62 + 0.38 * t ** 0.7)

    def y_of(self, u, z):
        """The transoms rake: the bow leans forward, the stern back, from bottom to sheer."""
        t = max(0.0, min(1.0, (z - self.BOT) / (self.sheer(u) - self.BOT)))
        y = self.STERN_Y - u * self.L
        if u > 0.999:
            y -= self.bow_rake * t
        if u < 0.001:
            y += self.stern_rake * t
        return y

    def deck_z(self, u):
        return self.mid - 0.15 + 0.5 * self.sheer_stern * (1 - u) ** 3 + 0.55 * self.sheer_bow * u ** 3

    def deck_pt(self, u, x=0.0, lift=0.0):
        z = self.deck_z(u)
        return Vector((x, self.y_of(u, z), z + lift))

    def rail_pt(self, u, side, out=0.04, lift=0.0):
        z0 = self.sheer(u)
        return Vector((side * (self.half_beam(u, z0) + out), self.y_of(u, z0), z0 + self.BW + lift))


class CodeHull(Hull):
    """The hull of a code-built twin cut to its measures in boats.ts (`HullSpec`, `sheer`, `deckAt`): the rail at
    the code's gunwale, the deck at the code's deck, so the code's crew stand on this deck when the hall swaps the
    model in. As there: the gunwale is D + sheer_stern (1-u)^2.5 + sheer_bow u^2.5 above the waterline, and the
    deck follows only `deck_rise` of that climb, so the sides sweep up high over a deck that rises far less
    (the museum models of the Hanseong Baekje Museum and of Jang Bogo's trade ships all have it)."""

    POW = 2.5

    def __init__(self, L, B, D, draft, sheer_bow, sheer_stern, bow_w, stern_w, bow_rake, stern_rake, bulwark, deck_rise=1.0, strakes=7):
        self.code_D, self.code_bw, self.rise = D, bulwark, deck_rise
        # the hull side stops a hand above the deck midships; the bulwark carries it on to the gunwale
        bw = bulwark - 0.15
        super().__init__(L, B, D - bw + draft, draft, sheer_bow, sheer_stern, bow_w, stern_w, bow_rake, stern_rake, bw, strakes)

    def gunwale(self, u):
        return self.code_D + self.sheer_stern * (1 - u) ** self.POW + self.sheer_bow * u ** self.POW

    def sheer(self, u):
        return self.gunwale(u) - self.BW

    def deck_z(self, u):
        return self.code_D - self.code_bw + self.rise * (self.gunwale(u) - self.code_D)


def hull_shell(h, beams=11, beam_levels=None, band_strakes=1, band='band'):
    """Strakes stepped one over the next, the flat bottom, planked transoms, through-beams."""
    S = h.strakes
    for k in range(S):
        rows = []
        for j in range(5):
            f = (k + j / 4) / S
            row = []
            for i in range(NU + 1):
                u = i / NU
                z = h.BOT + f * (h.sheer(u) - h.BOT)
                proud = 0.045 * (1 - j / 4)   # each strake's lower edge stands proud of the one below
                row.append((h.half_beam(u, z) + proud, h.y_of(u, z), z))
            rows.append(row)
        name = band if k >= S - band_strakes else ('hull' if k % 2 == 0 else 'hullDark')
        grid_surface(name, rows)
        grid_surface(name, [[(-x, y, z) for (x, y, z) in reversed(r)] for r in rows])
    bot = []
    for i in range(NU + 1):
        u = i / NU
        hb = h.half_beam(u, h.BOT)
        bot.append([(-hb, h.y_of(u, h.BOT), h.BOT), (hb, h.y_of(u, h.BOT), h.BOT)])
    grid_surface('hullDark', [[r[0] for r in bot], [r[1] for r in bot]])
    for u in (0.0, 1.0):
        rows = []
        for j in range(9):
            z = h.BOT + (h.sheer(u) - h.BOT) * j / 8
            hb = h.half_beam(u, z)
            rows.append([(-hb + 2 * hb * a / 10, h.y_of(u, z), z) for a in range(11)])
        grid_surface('hull', rows if u == 0 else [list(reversed(r)) for r in rows], smooth=False)
        for j in range(1, 8):
            z = h.BOT + (h.sheer(u) - h.BOT) * j / 8
            hb = h.half_beam(u, z)
            box('hullDark', 0, h.y_of(u, z) + (0.03 if u == 0 else -0.03), z, 2 * hb, 0.05, 0.06)
    for i in range(1, beams + 1):
        u = 0.08 + 0.84 * i / (beams + 1)
        for z in (beam_levels(u) if beam_levels else (0.15, h.sheer(u) - 0.55)):
            hb = h.half_beam(u, z)
            box('timber', 0, h.y_of(u, z), z, 2 * hb + 0.5, 0.2, 0.2)


def deck(h, planks=12):
    rows = []
    for i in range(NU + 1):
        u = i / NU
        z = h.deck_z(u)
        hb = h.half_beam(u, z) - 0.05
        rows.append([(-hb + 2 * hb * a / planks, h.y_of(u, z), z) for a in range(planks + 1)])
    grid_surface('deck', rows)
    for a in range(1, planks):
        pts = []
        for i in range(NU + 1):
            u = i / NU
            z = h.deck_z(u)
            hb = h.half_beam(u, z) - 0.05
            pts.append(Vector((-hb + 2 * hb * a / planks, h.y_of(u, z), z + 0.005)))
        sweep('deckDark', pts, (1, 0, 0), [(-0.012, 0), (0.012, 0)], smooth=False)


def bulwark(h, band='band', rail='rail', stanchions=24, close_ends=True):
    """The bulwark rising above the sheer and the rail on it."""
    BW = h.BW
    for side in (1, -1):
        low, high, rail_pts = [], [], []
        for i in range(NU + 1):
            u = i / NU   # end to end, so the bulwark rakes with the transoms
            z0 = h.sheer(u)
            hb = h.half_beam(u, z0)
            low.append((side * hb, h.y_of(u, z0), z0))
            high.append((side * (hb + 0.04), h.y_of(u, z0), z0 + BW))
            rail_pts.append(Vector((side * (hb + 0.04), h.y_of(u, z0), z0 + BW + 0.06)))
        grid_surface(band, [low, high] if side > 0 else [high, low])
        # the inside face, a hand's breadth in
        grid_surface(band, [[(x - side * 0.08, y, z) for (x, y, z) in high], [(x - side * 0.08, y, z) for (x, y, z) in low]] if side > 0
                     else [[(x - side * 0.08, y, z) for (x, y, z) in low], [(x - side * 0.08, y, z) for (x, y, z) in high]])
        sweep(rail, rail_pts, (1, 0, 0), [(-0.12, -0.08), (0.12, -0.08), (0.12, 0.08), (-0.12, 0.08), (-0.12, -0.08)], smooth=False, caps=True)
        for i in range(1, stanchions):
            u = i / stanchions
            z0 = h.sheer(u)
            hb = h.half_beam(u, z0)
            box('timber', side * (hb - 0.14), h.y_of(u, z0), z0 + BW / 2, 0.12, 0.14, BW - 0.05)
    if close_ends:
        for u in (0.0, 1.0):
            z0 = h.sheer(u)
            hb = h.half_beam(u, z0) + 0.04
            y = h.y_of(u, z0)
            box(band, 0, y, z0 + BW / 2, 2 * hb, 0.1, BW)
            box(rail, 0, y, z0 + BW + 0.06, 2 * hb + 0.24, 0.24, 0.16)
            foot = h.deck_z(u)
            if foot < z0 - 0.1:
                # where the deck lies below the side's top, a board inside the raked transom closes the end down to it
                yi = h.y_of(u, foot) + (0.12 if u > 0.5 else -0.12)
                box(band, 0, yi, (foot + z0) / 2, 2 * h.half_beam(u, foot), 0.1, z0 - foot)


def oars(h, n, u0, u1, reach, dz=0.25, port=True):
    for i in range(n):
        u = u0 + (u1 - u0) * i / max(1, n - 1)
        for side in (1, -1):
            z0 = h.sheer(u) + dz
            hb = h.half_beam(u, h.sheer(u))
            y = h.y_of(u, z0)
            inboard = Vector((side * (hb - 1.2), y + 0.5, z0 + 0.6))
            prt = Vector((side * (hb + 0.05), y, z0))
            d0 = (prt - inboard).normalized()
            # the blade ends in the water
            k = (z0 + 0.25) / max(0.05, -d0.z) if d0.z < 0 else reach
            k = min(k, reach * 1.2)
            blade = Vector((side * (hb + reach), y - 0.9, -0.25))
            beam_between('oar', inboard, blade, 0.055, 0.045, 8)
            d = (blade - prt).normalized()
            square_between('oar', blade - d * 1.1, blade + d * 0.15, 0.04, 0.28, up=(0, 1, 0.2))
            if port:
                box('hullDark', side * (hb + 0.02), y, z0, 0.08, 0.26, 0.22)


def tiled_roof(cx, cy, rz0, CW, CL, RO=0.8, RH=1.5, chimi=True, lift=0.35, rafters='lacquer', rafter_n=16):
    """A hipped roof of grey tile in rows, the eaves lifting at the corners; chimi on the ridge if asked."""
    rw, rl = CW / 2 + RO, CL / 2 + RO
    long_y = rl >= rw
    if not long_y:
        raise ValueError('the roof runs fore and aft: CL must not be less than CW')

    def croof(x, y, d):
        u = min(1.0, d / rw)
        c = (abs(x - cx) / rw) * (abs(y - cy) / rl)
        return rz0 + RH * u ** 1.2 + lift * c ** 3

    ridge_half = rl - rw
    bm = part('tileRoof').bm
    n0 = len(bm.faces)
    for sx in (-1, 1):
        rows = []
        for j in range(9):
            d = rw * j / 8
            x = cx + sx * (rw - d)
            rows.append([(x, cy - (rl - d) + 2 * (rl - d) * a / 16, croof(x, cy - (rl - d) + 2 * (rl - d) * a / 16, d)) for a in range(17)])
        grid_surface('tileRoof', rows if sx > 0 else [list(reversed(r)) for r in rows])
    for sy in (-1, 1):
        rows = []
        for j in range(9):
            d = rw * j / 8
            y = cy + sy * (rl - d)
            rows.append([(cx - (rw - d) + 2 * (rw - d) * a / 10, y, croof(cx - (rw - d) + 2 * (rw - d) * a / 10, y, d)) for a in range(11)])
        grid_surface('tileRoof', rows if sy < 0 else [list(reversed(r)) for r in rows])
    # the slopes face up and out, whichever way their rows ran
    bm.faces.ensure_lookup_table()
    for f in bm.faces[n0:]:
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
    # the soffit, so the eaves are not seen through from the deck
    grid_surface('tileRoof', [[(cx - rw, cy - rl, rz0 - 0.02), (cx - rw, cy + rl, rz0 - 0.02)], [(cx + rw, cy - rl, rz0 - 0.02), (cx + rw, cy + rl, rz0 - 0.02)]], smooth=False)
    half = [(math.cos(math.pi * q / 4) * 0.07, math.sin(math.pi * q / 4) * 0.065) for q in range(4, -1, -1)]  # wound so the tiles face up
    n = max(6, round(2 * rl / 0.34))
    for sx in (-1, 1):
        for i in range(n):
            y = cy - rl + (i + 0.5) * 2 * rl / n
            dmax = min(rw - 0.1, rl - abs(y - cy) - 0.05)
            if dmax < 0.2:
                continue
            pts = [Vector((cx + sx * (rw - dmax * t), y, croof(cx + sx * (rw - dmax * t), y, dmax * t))) for t in [q / 4 for q in range(5)]]
            sweep('tile', pts, (0, 1, 0), half)
    n = max(5, round(2 * rw / 0.34))
    for sy in (-1, 1):
        for i in range(n):
            x = cx - rw + (i + 0.5) * 2 * rw / n
            dmax = rw - abs(x - cx) - 0.05
            if dmax < 0.2:
                continue
            pts = [Vector((x, cy + sy * (rl - dmax * t), croof(x, cy + sy * (rl - dmax * t), dmax * t))) for t in [q / 4 for q in range(5)]]
            sweep('tile', pts, (1, 0, 0), half)
    rtop = rz0 + RH
    square_between('ridge', (cx, cy - ridge_half - 0.1, rtop + 0.12), (cx, cy + ridge_half + 0.1, rtop + 0.12), 0.36, 0.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            hip = [Vector((cx + sx * (rw - rw * t), cy + sy * (rl - rw * t), croof(cx + sx * (rw - rw * t), cy + sy * (rl - rw * t), rw * t) + 0.06)) for t in [q / 8 for q in range(9)]]
            sweep('ridge', hip, (sy, -sx, 0), [(-0.12, 0), (0.12, 0), (0.12, 0.2), (-0.12, 0.2), (-0.12, 0)], smooth=False, caps=True)
    if chimi:
        for sy in (-1, 1):
            pts = [(0, 0), (0.25, 0), (0.28, 0.35), (0.22, 0.8), (0.05, 0.95), (0.12, 0.6), (0.0, 0.45), (-0.1, 0.3), (-0.12, 0.12)]
            extrude_profile('gilt', [(sy * x * 0.7, z * 0.7) for (x, z) in (pts if sy > 0 else list(reversed(pts)))], 0.1, (cx, cy + sy * (ridge_half + 0.05), rtop + 0.25), math.pi / 2)
    if rafters:
        for sx in (-1, 1):
            for i in range(rafter_n):
                y = cy - CL / 2 + (i + 0.5) * CL / rafter_n
                z = croof(cx + sx * rw, y, 0)
                beam_between(rafters, (cx + sx * CW / 2, y, rz0 + 0.1), (cx + sx * (rw - 0.05), y, z - 0.12), 0.05, 0.05, 6)
    return rtop


def poop(h, u, CW, CL, name='deck'):
    """The level floor a stern house stands on, built up from the deck as it climbs aft (as `poop` in boats.ts).
    The house is centred at length fraction u; returns (y, floor height)."""
    cy = h.y_of(u, h.deck_z(u))
    u_aft = max(0.0, u - CL / 2 / h.L)
    u_fore = min(1.0, u + CL / 2 / h.L)
    top = h.deck_z(u_aft) + 0.06
    low = h.deck_z(u_fore) - 0.05
    box(name, 0, cy, (top + low) / 2, CW + 0.4, CL + 0.3, top - low)
    return cy, top


def pavilion(cx, cy, cz, CW, CL, CH, RO=0.8, RH=1.5, chimi=True, veranda=0.0, door='bow', boards=False, lantern=None):
    """One storey of deck-house: posts, panels below and lattice above (or plain boards), lintels, a tiled roof.
    The door (open lattice leaves) faces the bow unless `door` says otherwise."""
    for sx in (-1, 1):
        for sy in (-1, 0, 1):
            bkit.cyl('lacquer', cx + sx * CW / 2, cy + sy * CL / 2, cz, cz + CH, 0.12, 0.11, 12)
        for k in (-1, 1):
            yc = cy + k * CL / 4
            if boards:
                nb = max(3, round((CL / 2 - 0.26) / 0.3))
                for q in range(nb):
                    box('panel', cx + sx * CW / 2, yc - (CL / 2 - 0.26) / 2 + (q + 0.5) * (CL / 2 - 0.26) / nb, cz + CH / 2 - 0.1, 0.07, (CL / 2 - 0.26) / nb - 0.012, CH - 0.25)
                box('lattice', cx + sx * (CW / 2 + 0.02), yc, cz + CH * 0.62, 0.05, 0.7, 0.45)
            else:
                box('panel', cx + sx * CW / 2, yc, cz + 0.45, 0.08, CL / 2 - 0.26, 0.9)
                box('lacquer', cx + sx * CW / 2, yc, cz + 0.92, 0.14, CL / 2 - 0.2, 0.1)
                top = CH - 1.15
                for q in range(9):
                    box('lattice', cx + sx * CW / 2, yc - CL / 4 + 0.15 + q * (CL / 2 - 0.3) / 8, cz + 0.97 + top / 2, 0.05, 0.04, top)
                for q in range(4):
                    box('lattice', cx + sx * CW / 2, yc, cz + 1.05 + q * top / 3.2, 0.05, CL / 2 - 0.26, 0.04)
    back = cy + CL / 2 if door == 'bow' else cy - CL / 2
    front = cy - CL / 2 if door == 'bow' else cy + CL / 2
    box('panel', cx, back, cz + CH / 2, CW - 0.2, 0.08, CH)
    for k in (-1, 1):
        if boards:
            box('panel', cx + k * (CW / 4 + 0.25), front, cz + CH / 2, CW / 2 - 0.6, 0.07, CH)
        else:
            box('lattice', cx + k * CW / 4, front, cz + CH / 2 + 0.2, CW / 2 - 0.3, 0.06, CH - 0.6)
    for (bx, by, sx_, sy_) in ((cx, cy - CL / 2, CW + 0.25, 0.22), (cx, cy + CL / 2, CW + 0.25, 0.22), (cx + CW / 2, cy, 0.22, CL + 0.25), (cx - CW / 2, cy, 0.22, CL + 0.25)):
        box('lintel', bx, by, cz + CH - 0.1, sx_, sy_, 0.24)
    if veranda:
        # a walk round the house on brackets, a balustrade of posts and two rails
        v = veranda
        box('deck', cx, cy, cz + 0.02, CW + 2 * v, CL + 2 * v, 0.06)
        ring = [(cx - CW / 2 - v, cy - CL / 2 - v), (cx + CW / 2 + v, cy - CL / 2 - v), (cx + CW / 2 + v, cy + CL / 2 + v), (cx - CW / 2 - v, cy + CL / 2 + v)]
        for i in range(4):
            a, b = ring[i], ring[(i + 1) % 4]
            ln = math.hypot(b[0] - a[0], b[1] - a[1])
            n = max(2, round(ln / 0.6))
            for q in range(n):
                px, py = a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n
                box('rail', px, py, cz + 0.33, 0.06, 0.06, 0.6)
                bkit.lathe('gilt', [(0.0, 0.0), (0.045, 0.02), (0.05, 0.06), (0.03, 0.1), (0.0, 0.13)], px, py, cz + 0.63, 8)
            for zz in (0.3, 0.58):
                square_between('rail', (a[0], a[1], cz + zz), (b[0], b[1], cz + zz), 0.05, 0.05)
    rz0 = cz + CH + 0.1
    rtop = tiled_roof(cx, cy, rz0, CW, CL, RO, RH, chimi)
    if lantern:
        rw, rl = CW / 2 + RO, CL / 2 + RO
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = cx + sx * (rw - 0.12), cy + sy * (rl - 0.12)
                beam_between('rope', (x, y, rz0 + 0.3), (x, y, rz0 - 0.2), 0.008, 0.008, 4)
                bkit.lathe(lantern, [(0.001, 0), (0.14, 0.05), (0.2, 0.18), (0.15, 0.33), (0.05, 0.4), (0.001, 0.4)], x, y, rz0 - 0.6, 10)
    return rtop


def lug_sail(cy, foot, height, width, battens, peak=1.0, name='sail', taper=0.18, lean=0.3, x0=0.0, belly=0.35):
    """A battened mat sail across the ship: cloth bellied a little between the battens, a batten at each seam."""
    rows = []
    for j in range(battens + 1):
        t = j / battens
        z = foot + t * height
        w = width * (1 - taper * t)
        off = -0.3 * width * t * peak * lean
        row = []
        for a in range(13):
            s_ = a / 12
            x = x0 - w / 2 + w * s_ + off
            row.append((x, cy - 0.15 - 0.25 * math.sin(math.pi * s_) * belly / 0.35, z))
        rows.append(row)
        # the batten follows the cloth's curve on its fore face, a hand past each edge
        pts = [Vector(row[0]) + Vector((-0.12, 0, 0))] + [Vector(q) for q in row] + [Vector(row[-1]) + Vector((0.12, 0, 0))]
        sweep('batten', [q + Vector((0, -0.05, 0)) for q in pts], (0, 0, 1), [(-0.04, -0.035), (0.04, -0.035), (0.04, 0.035), (-0.04, 0.035), (-0.04, -0.035)], smooth=False, caps=True)
    # between the battens the cloth bags forward
    fine = []
    for j in range(battens):
        for q in range(4 if j < battens - 1 else 5):
            f = q / 4
            a, b = rows[j], rows[j + 1]
            fine.append([(pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f - 0.09 * belly / 0.35 * math.sin(math.pi * f) * math.sin(math.pi * i / 12), pa[2] + (pb[2] - pa[2]) * f)
                         for i, (pa, pb) in enumerate(zip(a, b))])
    grid_surface(name, fine)
    grid_surface(name, [list(reversed(r)) for r in fine])
    return rows


def mast(h, u, height, foot_h=1.2, r=0.2, shroud_n=3, stay=True, x=0.0):
    dz = h.deck_z(u)
    my = h.y_of(u, dz)
    top = dz + foot_h + height + 1.5
    bkit.cyl('mast', x, my, dz - 0.5, top, r, r * 0.65, 14)
    # a collar where the mast passes the partners
    box('timber', x, my, dz + 0.12, r * 2 + 0.5, r * 2 + 0.5, 0.24)
    for sx in (-1, 1):
        for k in range(shroud_n):
            kk = k - (shroud_n - 1) / 2
            beam_between('rope', (x, my, top - 0.6), (sx * (h.half_beam(u, h.sheer(u)) + 0.04), my + kk * 1.0, h.sheer(u) + h.BW), 0.018, 0.018, 4)
    if stay:
        beam_between('rope', (x, my, top - 0.2), (0, h.y_of(0.98, h.deck_z(0.98)), h.deck_z(0.98) + 0.4), 0.018, 0.018, 4)
    return my, dz, top


def sheets(rows, h, u_to, side=1):
    """Sheets from the leech's batten ends gathered to one fall, made fast on the rail aft."""
    to = h.rail_pt(u_to, side, out=-0.1)
    gather = Vector(rows[len(rows) // 2][-1 if side > 0 else 0]).lerp(to, 0.45)
    for r in rows[1:-1:2]:
        beam_between('rope', Vector(r[-1 if side > 0 else 0]), gather, 0.012, 0.012, 4)
    beam_between('rope', gather, to, 0.016, 0.016, 4)


def rudder(h, blade=(1.6, 1.9, 2.4, 2.6), tiller=3.2):
    SY = h.STERN_Y + h.stern_rake * 0.55
    top = h.sheer(0) + h.BW + 0.4
    square_between('timber', (0, SY, top), (0, SY + 0.6, h.BOT - 0.8), 0.25, 0.25)
    w0, w1, h1, h2 = blade
    extrude_profile('hullDark', [(0.0, 0), (w0, 0), (w1, h1 * 0.58), (w0, h1), (0, h2)], 0.14, (0, SY + 0.6, h.BOT - 0.9), math.pi / 2)
    square_between('timber', (0, SY + 0.1, top - 0.2), (0, SY - tiller, top + 0.1), 0.12, 0.12)


def banner(x, y, z0, hgt, name='banner', w=1.1, drop=1.8):
    bkit.cyl('mast', x, y, z0 - 0.5, z0 + hgt, 0.05, 0.04, 8)
    rows = []
    for j in range(7):
        z = z0 + hgt - 0.15 - drop * j / 6
        rows.append([(x + 0.04 + 0.08 * math.sin(a * 0.9 + j * 0.4), y + 0.05 + w * a / 8, z - 0.15 * math.sin(a / 8 * 2.5)) for a in range(9)])
    grid_surface(name, rows)
    grid_surface(name, [list(reversed(r)) for r in rows])


def pennant(x, y, z, length, name='banner', w=0.5):
    """A long tapering streamer flying aft from a masthead."""
    rows = []
    for j in range(3):
        row = []
        for a in range(15):
            t = a / 14
            ww = w * (1 - 0.85 * t) * (j / 2 - 0.5)
            row.append((x + 0.12 * math.sin(t * 7), y + 0.05 + length * t, z + ww - 0.5 * t * t * length * 0.25 + 0.1 * math.sin(t * 9)))
        rows.append(row)
    grid_surface(name, rows)
    grid_surface(name, [list(reversed(r)) for r in rows])


def drum(x, y, z):
    lathe('lacquer', [(0.0, 0.0), (0.42, 0.0), (0.5, 0.35), (0.42, 0.7), (0.0, 0.7)], x, y, z + 0.5, 20)
    lathe('drumHead', [(0.0, 0.0), (0.4, 0.0), (0.4, 0.02), (0.0, 0.02)], x, y, z + 1.2, 20)
    for sx in (-1, 1):
        square_between('timber', (x + sx * 0.55, y, z), (x + sx * 0.55, y, z + 0.9), 0.08, 0.08)
    square_between('timber', (x - 0.6, y, z + 0.45), (x + 0.6, y, z + 0.45), 0.07, 0.07)


def hatch(x, y, z, w, d):
    box('timber', x, y, z + 0.1, w + 0.2, d + 0.2, 0.2)
    for i in range(5):
        box('deckDark', x - w / 2 + (i + 0.5) * w / 5, y, z + 0.215, w / 5 - 0.02, d, 0.03)


def anchor(h, side=1):
    """A wooden killick: a stone lashed in a forked timber frame, hung at the bow rail (닻)."""
    u = 0.93
    p = h.rail_pt(u, side, out=0.25, lift=-0.5)
    square_between('timber', p + Vector((0, 0, 0.5)), p + Vector((0, 0, -1.3)), 0.14, 0.14)
    for a in (-1, 1):
        square_between('timber', p + Vector((0, 0, -1.2)), p + Vector((0, a * 0.55, -0.7)), 0.1, 0.1)
    box('stone', p.x, p.y, p.z - 0.5, 0.26, 0.5, 0.26)
    beam_between('rope', p + Vector((0, 0, 0.5)), h.rail_pt(u, side, out=-0.1), 0.02, 0.02, 4)


# ------------------------------------------------------------------ materials


def wood(M, name, lo, hi, rough=0.75, grime=True):
    nt, b = make(M, name, rough)
    c = coord(nt)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.6, 0.05, 6)
    link(nt, c, mp.inputs['Vector'])
    col = ramp(nt, noise(nt, 3, 8, mp.outputs['Vector']), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.05), col, tuple(min(1, x * 1.3) for x in hi))
    if grime:
        # weed and wet below the waterline, tar-dark at the turn of the bilge
        col = mix_rgb(nt, bkit.height_grime(nt, -0.2, 1.0), tuple(x * 0.45 for x in lo), col)
    link(nt, col, b.inputs['Base Color'])


def cloth(M, name, lo, hi, stain=(0.6, 0.55, 0.42), rough=0.9):
    nt, b = make(M, name, rough)
    c = coord(nt)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = 0.9
    wv.inputs['Distortion'].default_value = 0.5
    link(nt, c, wv.inputs['Vector'])
    weave = ramp(nt, wv.outputs['Fac'], [(0.0, lo), (0.5, hi), (1.0, tuple((a + b_) / 2 for a, b_ in zip(lo, hi)))])
    st = ramp(nt, noise(nt, 1.5, 6, c), [(0.4, (0, 0, 0)), (0.8, (0.7, 0.7, 0.7))])
    link(nt, mix_rgb(nt, st, weave, stain), b.inputs['Base Color'])


def mat_sail(M, name, base, rough=0.92):
    """A woven mat sail (돗자리 돛), ochre-dyed as the museum models' (황포돛): narrow upright mats laced edge to
    edge, each woven of reeds across, weathered darker in patches. `base` is the sRGB hex the code ship uses."""
    lo, hi = hx(base, 0.62), hx(base, 0.95)
    nt, b = make(M, name, rough)
    c = coord(nt)
    reeds = nt.nodes.new('ShaderNodeTexWave')
    reeds.bands_direction = 'Z'
    reeds.inputs['Scale'].default_value = 6.0
    reeds.inputs['Distortion'].default_value = 0.6
    link(nt, c, reeds.inputs['Vector'])
    col = ramp(nt, reeds.outputs['Fac'], [(0.15, lo), (0.85, hi)])
    mats = nt.nodes.new('ShaderNodeTexWave')
    mats.bands_direction = 'X'
    mats.wave_profile = 'SAW'
    mats.inputs['Scale'].default_value = 1.4
    link(nt, c, mats.inputs['Vector'])
    lace = ramp(nt, mats.outputs['Fac'], [(0.0, (1, 1, 1)), (0.1, (0, 0, 0))])
    col = mix_rgb(nt, lace, col, tuple(x * 0.45 for x in lo))
    st = ramp(nt, noise(nt, 1.2, 6, c), [(0.45, (0, 0, 0)), (0.85, (0.75, 0.75, 0.75))])
    link(nt, mix_rgb(nt, st, col, tuple(x * 0.6 for x in lo)), b.inputs['Base Color'])


def plain(M, name, lo, hi, rough=0.7, scale=4, metal=0.0, wear=None):
    nt, b = make(M, name, rough, metal)
    col = ramp(nt, noise(nt, scale, 5, coord(nt)), [(0.35, lo), (0.65, hi)])
    if wear:
        col = mix_rgb(nt, edge_mask(nt, 0.03), col, wear)
    link(nt, col, b.inputs['Base Color'])


DEFAULTS = {
    'hull': ((0.2, 0.1, 0.045), (0.3, 0.16, 0.08)), 'hullDark': ((0.11, 0.06, 0.03), (0.17, 0.09, 0.05)),
    'band': ((0.025, 0.02, 0.018), (0.045, 0.036, 0.03)), 'deck': ((0.3, 0.2, 0.11), (0.4, 0.28, 0.16)),
    'deckDark': ((0.12, 0.08, 0.05), (0.16, 0.11, 0.07)), 'timber': ((0.14, 0.08, 0.04), (0.22, 0.13, 0.07)),
    'oar': ((0.3, 0.2, 0.11), (0.42, 0.3, 0.17)), 'mast': ((0.2, 0.12, 0.06), (0.28, 0.17, 0.09)),
    'rail': ((0.18, 0.02, 0.015), (0.24, 0.035, 0.025)), 'lacquer': ((0.14, 0.015, 0.01), (0.2, 0.03, 0.02)),
    'lintel': ((0.012, 0.01, 0.01), (0.025, 0.02, 0.018)), 'panel': ((0.22, 0.1, 0.04), (0.3, 0.15, 0.07)),
    'lattice': ((0.01, 0.006, 0.004), (0.025, 0.015, 0.01)), 'batten': ((0.4, 0.3, 0.15), (0.5, 0.38, 0.2)),
}
ROUGH = {'band': 0.6, 'rail': 0.45, 'lacquer': 0.45, 'lintel': 0.5, 'panel': 0.7, 'lattice': 0.6, 'batten': 0.6}


# the bamboo battens and the timber of a mat sail, dark with tar (as the code ships' `MAT.batten`)
MAT_BATTEN = ((0.05, 0.03, 0.015), (0.09, 0.055, 0.028))


def materials(colors=None, sail=((0.72, 0.68, 0.58), (0.82, 0.79, 0.7)), banner_c=((0.42, 0.0, 0.0), (0.55, 0.02, 0.01)), tile=(0.08, 0.075, 0.07), sail_stain=None, mat=None):
    """The materials every ship shares; `colors` overrides a wood's (dark, light) pair by name. `mat`, an sRGB
    hex, makes the sail woven matting in that colour instead of cloth."""
    M = {}
    pal = dict(DEFAULTS)
    pal.update(colors or {})
    for name, (lo, hi) in pal.items():
        wood(M, name, lo, hi, ROUGH.get(name, 0.75), grime=name in ('hull', 'hullDark'))
    nt, b = make(M, 'gilt', 0.35, 1.0)
    link(nt, ramp(nt, noise(nt, 20, 4, coord(nt)), [(0.4, (0.75, 0.52, 0.2)), (0.6, (0.95, 0.72, 0.32))]), b.inputs['Base Color'])
    plain(M, 'rope', (0.25, 0.2, 0.13), (0.35, 0.28, 0.18), 0.9, 30)
    # weather stains: a darker shade of the cloth itself (pale stains on red cloth read pink)
    if mat:
        mat_sail(M, 'sail', mat)
    else:
        cloth(M, 'sail', sail[0], sail[1], stain=sail_stain or tuple(x * 0.72 for x in sail[0]))
    plain(M, 'banner', banner_c[0], banner_c[1], 0.7, 4)
    for nm, k in (('tile', 1.0), ('tileRoof', 0.75), ('ridge', 0.62)):
        base = tuple(x * k for x in tile)
        plain(M, nm, base, tuple(x * 1.5 for x in base), 0.7, 3)
    plain(M, 'drumHead', (0.5, 0.42, 0.28), (0.62, 0.54, 0.38), 0.6, 8)
    plain(M, 'stone', (0.2, 0.2, 0.19), (0.32, 0.31, 0.3), 0.9, 8)
    return M


SIZES = {'hull': 1, 'hullDark': 0.5, 'sail': 1, 'deck': 0.5, 'band': 0.5, 'tile': 0.5, 'tileRoof': 0.25, 'oar': 0.5, 'rope': 0.25, 'gilt': 0.25,
         'banner': 0.25, 'batten': 0.25, 'timber': 0.5, 'rail': 0.5, 'lacquer': 0.5, 'panel': 0.5, 'lattice': 0.25, 'lintel': 0.25, 'mast': 0.25,
         'deckDark': 0.125, 'ridge': 0.25, 'drumHead': 0.06, 'stone': 0.06}
BEVELS = {'timber': 0.02, 'rail': 0.02, 'lacquer': 0.015, 'lintel': 0.015}


def used(M):
    """Only the materials that have geometry (bkit.objects wants one per part and no more)."""
    missing = [k for k in bkit.PARTS if k not in M]
    if missing:
        raise KeyError(f'parts without a material: {missing}')
    return {k: v for k, v in M.items() if k in bkit.PARTS}


# ------------------------------------------------------------------ small shapes, colours


def hx(s, k=1.0):
    """An sRGB hex colour (as the code ships name theirs) as linear RGB, scaled by k."""
    s = s.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(s[i:i + 2], 16) / 255
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        out.append(min(1.0, c * k))
    return tuple(out)


def pair(s, lo=0.7, hi=1.05):
    return (hx(s, lo), hx(s, hi))


def ellipsoid(name, c, r, n=12, m=8):
    c = Vector(c)
    rows = []
    for j in range(m + 1):
        ph = math.pi * j / m
        rows.append([c + Vector((r[0] * math.sin(ph) * math.cos(2 * math.pi * k / n), r[1] * math.sin(ph) * math.sin(2 * math.pi * k / n), r[2] * math.cos(ph))) for k in range(n + 1)])
    grid_surface(name, [list(reversed(r_)) for r_ in rows])


def tube_path(name, pts, n=8, ref=(1, 0, 0)):
    """A round tube through [(point, radius)]."""
    rs = []
    for i, (c, r) in enumerate(pts):
        c = Vector(c)
        a = Vector(pts[max(i - 1, 0)][0])
        b = Vector(pts[min(i + 1, len(pts) - 1)][0])
        t = (b - a).normalized()
        u = t.cross(Vector(ref))
        if u.length < 1e-4:
            u = t.cross(Vector((0, 1, 0)))
        u.normalize()
        v = t.cross(u)
        rs.append([c + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r for k in range(n + 1)])
    grid_surface(name, rs)


def ribbon(name, pts, widths, side=(1, 0, 0), crown=0.0):
    """A flat blade (a feather, a streamer) along pts, both faces; `crown` lifts its midrib."""
    rows = [[], [], []]
    for i, p in enumerate(pts):
        p = Vector(p)
        a = Vector(pts[max(i - 1, 0)])
        b = Vector(pts[min(i + 1, len(pts) - 1)])
        t = (b - a).normalized()
        s = Vector(side)
        s = (s - t * s.dot(t)).normalized()
        nrm = t.cross(s)
        w = widths[i] if isinstance(widths, (list, tuple)) else widths
        rows[0].append(p - s * w)
        rows[1].append(p + nrm * crown * w)
        rows[2].append(p + s * w)
    grid_surface(name, rows)
    grid_surface(name, [list(reversed(r)) for r in rows])


def wale(h, zf, name='timber', w=0.12, t=0.1, u0=0.02, u1=0.98):
    """A rubbing strake along each side, at the fraction zf of the side's height."""
    for side in (1, -1):
        pts = []
        for i in range(NU + 1):
            u = u0 + (u1 - u0) * i / NU
            z = h.BOT + zf * (h.sheer(u) - h.BOT)
            pts.append(Vector((side * (h.half_beam(u, z) + 0.05), h.y_of(u, z), z)))
        sweep(name, pts, (1, 0, 0), [(-t, -w / 2), (t, -w / 2), (t, w / 2), (-t, w / 2), (-t, -w / 2)], smooth=False, caps=True)


def side_pt(h, u, zf, side, out=0.06):
    z = h.BOT + zf * (h.sheer(u) - h.BOT)
    return Vector((side * (h.half_beam(u, z) + out), h.y_of(u, z), z))


def side_normal(h, u, zf, side):
    a = side_pt(h, u - 0.01, zf, side)
    b = side_pt(h, u + 0.01, zf, side)
    c = side_pt(h, u, zf + 0.03, side)
    n = (b - a).cross(c - a).normalized()
    return n if n.x * side > 0 else -n


def lotus(h, u, zf, side, r=0.26, name='gilt'):
    """A lotus roundel as on Baekje's roof-end tiles: eight petals round a seed-pod boss."""
    p = side_pt(h, u, zf, side)
    n = side_normal(h, u, zf, side)
    beam_between(name, p, p + n * 0.03, r, r * 0.96, 16)
    beam_between(name, p + n * 0.03, p + n * 0.075, r * 0.3, r * 0.24, 10)
    t1 = n.cross(Vector((0, 0, 1))).normalized()
    t2 = n.cross(t1)
    for k in range(8):
        a = 2 * math.pi * k / 8
        d = t1 * math.cos(a) + t2 * math.sin(a)
        beam_between(name, p + n * 0.035 + d * r * 0.36, p + n * 0.05 + d * r * 0.9, r * 0.2, r * 0.07, 5)


# ------------------------------------------------------------------ the Tang fort: storeys of plank wall and parapets (tang-ship.py, tang-tower.py)


def merlons(a, b, z, ht=0.7, w=0.5, gap=0.35, t=0.14, name='fortWall', cap='lacquer'):
    """A crenellated parapet from a to b (points at its foot): a low wall, merlons standing on it."""
    a, b = Vector(a), Vector(b)
    d = b - a
    ln = d.length
    if ln < 0.2:
        return
    rz = math.atan2(d.y, d.x)
    mid = (a + b) / 2
    box(name, mid.x, mid.y, z + ht * 0.3, ln, t, ht * 0.6, rz=rz)
    box(cap, mid.x, mid.y, z + ht * 0.6 + 0.03, ln + 0.04, t + 0.06, 0.06, rz=rz)
    n = max(1, int((ln + gap) / (w + gap)))
    for i in range(n):
        p = a + d * ((i + 0.5) / n)
        box(name, p.x, p.y, z + ht * 0.6 + 0.06 + ht * 0.2, w, t, ht * 0.4, rz=rz)


def fort_storey(cx, cy, z, w, d, ht, door=True, parapet=0.75):
    """One storey of the Tang castle (樓): plank walls with wales and studs, crossbow windows under
    propped shutters, spear holes, a door in the fore wall, the deck over it with its joist ends showing,
    and a crenellated parapet round that deck. The fore wall faces -Y. Returns the deck's height."""
    faces = (  # (centre, along, outward normal, length)
        (Vector((cx, cy - d / 2, 0)), Vector((1, 0, 0)), Vector((0, -1, 0)), w),
        (Vector((cx, cy + d / 2, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), w),
        (Vector((cx + w / 2, cy, 0)), Vector((0, 1, 0)), Vector((1, 0, 0)), d),
        (Vector((cx - w / 2, cy, 0)), Vector((0, 1, 0)), Vector((-1, 0, 0)), d),
    )
    for fi, (c, al, nrm, ln) in enumerate(faces):
        rz = math.atan2(al.y, al.x)
        box('fortWall', c.x, c.y, z + ht / 2, ln, 0.14, ht, rz=rz)
        for zz in (0.14, ht - 0.14):
            q = c + nrm * 0.08
            box('lacquer', q.x, q.y, z + zz, ln + 0.16, 0.08, 0.16, rz=rz)
        studs = max(2, round(ln / 1.25))
        for i in range(studs + 1):
            q = c + al * (-ln / 2 + i * ln / studs) + nrm * 0.085
            box('lintel', q.x, q.y, z + ht / 2, 0.11, 0.05, ht - 0.3, rz=rz)
        n = max(1, round(ln / 2.5))
        for i in range(n):
            t = -ln / 2 + (i + 0.5) * ln / n
            q = c + al * t + nrm * 0.075
            if door and fi == 0 and i == n // 2:
                box('hole', q.x, q.y, z + 0.95, 0.9, 0.03, 1.75, rz=rz)
                for sg in (1, -1):
                    r = q + al * sg * 0.5 + nrm * 0.02
                    box('lacquer', r.x, r.y, z + 0.95, 0.1, 0.06, 1.85, rz=rz)
                box('lacquer', q.x + nrm.x * 0.02, q.y + nrm.y * 0.02, z + 1.88, 1.1, 0.06, 0.1, rz=rz)
                continue
            wz = z + ht * 0.6
            box('hole', q.x, q.y, wz, 0.62, 0.03, 0.4, rz=rz)
            box('lacquer', q.x + nrm.x * 0.02, q.y + nrm.y * 0.02, wz - 0.24, 0.78, 0.06, 0.07, rz=rz)
            for sg in (1, -1):
                r = q + al * sg * 0.35 + nrm * 0.02
                box('lacquer', r.x, r.y, wz, 0.07, 0.06, 0.48, rz=rz)
            # the shutter, hinged at its head and propped out
            ang = 0.55
            r0 = q + nrm * 0.03
            a0 = r0 - al * 0.35
            a1 = r0 + al * 0.35
            off = nrm * (0.46 * math.sin(ang))
            dz_ = 0.46 * math.cos(ang)
            grid_surface('fortWall', [[a0 + Vector((0, 0, wz + 0.26 - dz_)) + off, a1 + Vector((0, 0, wz + 0.26 - dz_)) + off],
                                      [a0 + Vector((0, 0, wz + 0.26)), a1 + Vector((0, 0, wz + 0.26))]], smooth=False)
            grid_surface('fortWall', [[a1 + Vector((0, 0, wz + 0.26 - dz_)) + off, a0 + Vector((0, 0, wz + 0.26 - dz_)) + off],
                                      [a1 + Vector((0, 0, wz + 0.26)), a0 + Vector((0, 0, wz + 0.26))]], smooth=False)
            sp = c + al * (t + ln / n / 2 - 0.1) + nrm * 0.075
            box('hole', sp.x, sp.y, z + ht * 0.34, 0.13, 0.03, 0.13, rz=rz)
    top = z + ht + 0.16
    box('deck', cx, cy, z + ht + 0.08, w + 0.5, d + 0.5, 0.16)
    for i in range(max(2, round(d / 0.8)) + 1):
        y = cy - d / 2 + i * d / max(2, round(d / 0.8))
        for sx in (-1, 1):
            box('timber', cx + sx * (w / 2 + 0.2), y, z + ht - 0.04, 0.3, 0.14, 0.14)
    if parapet:
        x0, x1, y0, y1 = cx - w / 2 - 0.18, cx + w / 2 + 0.18, cy - d / 2 - 0.18, cy + d / 2 + 0.18
        for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            merlons((a[0], a[1], 0), (b[0], b[1], 0), top, ht=parapet)
    return top


def bulwark_merlons(h, u0=0.06, u1=0.94, n=26, ht=0.6):
    """Merlons on the bulwark's rail all along the waist (the Tongdian's 女牆 on the fighting ship)."""
    for side in (1, -1):
        for i in range(n):
            u = u0 + (u1 - u0) * (i + 0.5) / n
            p = h.rail_pt(u, side, out=0.04, lift=0.08)
            q = h.rail_pt(u + 0.3 / h.L, side, out=0.04, lift=0.08)
            rz = math.atan2(q.y - p.y, q.x - p.x)
            box('fortWall', p.x, p.y, p.z + ht / 2, 0.55, 0.12, ht, rz=rz)
