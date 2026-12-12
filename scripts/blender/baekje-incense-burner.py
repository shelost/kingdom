"""
The Baekje gilt-bronze incense burner (백제 금동대향로, National Treasure 287), modelled in Blender.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-incense-burner.py -- \
        static/models/relics/baekje-incense-burner.glb [--preview <png>] [--quick]

RECORD (Buyeo National Museum; found in 1993 in a workshop tank at the Neungsan-ri temple site):
61.8 cm tall, the body 19 cm across, 11.8 kg, cast bronze gilded. Four parts: a dragon foot, one
foreleg raised, its body coiled on the ground and its head thrown straight up with the stem of the
bowl in its jaws; a bowl in the shape of a lotus bud, three rows of eight petals with small creatures
cast on them, the tips of the petals curling out; a lid that is the mountain of the immortals,
seventy-four peaks in five tiers, with hatched rims, five musicians seated among the highest and five
birds on the five summit peaks, smoke holes hidden behind the ridges; and a phoenix standing on a
pearl on the summit, a pearl under its beak, wings half raised and a long tail swept up behind.
A flat band of running cloud closes each of the bowl's and the lid's rims.
READING: the placing of each peak, the pose of each musician and the creatures on the petals are
simplified to their kinds; the dragon's coil is one turn here and its flame wisps are fewer. The lid is
one dome pushed out by the 74 peaks (five staggered tiers, each peak a rounded mountain with shoulders
and ridged contours, the nearer standing over the farther), not 74 separate castings. The trees and
waterfalls between the peaks are left out; a few beasts stand on ledges.
INVENTION: none intended. Shown with its gilding worn and bronze dark in the hollows, as in use in the
last years of Sabi, not as the green-brown it came out of the mud.

Z is up; the phoenix faces -X with its tail to +X, so from the front (-Y, glTF +Z) the burner reads
as in the museum's own photograph. The origin is the centre of the foot on the ground, as in the
code-built burner (src/lib/stage/build/relicBronze.ts, incenseBurner).
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rk.quick_on_cpu(QUICK)
rnd = random.Random(287)
G = 'gilt'

B0 = 0.215          # the bottom of the bowl
BH = 0.09          # the bowl's height
RIM = 0.095         # the rim's radius (19 cm across)
L0 = B0 + BH + 0.018   # where the lid's mountain begins, above the two rim bands
LH = 0.156
PEARL = L0 + LH + 0.013
PS = 0.84          # the phoenix's scale


def polar(r, a, z):
    return Vector((r * math.sin(a), -r * math.cos(a), z))


# ------------------------------------------------------------------ the bowl: a lotus bud
def bowl(t):
    t = min(1.0, max(0.0, t))
    return 0.016 + (RIM - 0.016) * math.sin(t * math.pi / 2) ** 0.78, B0 + BH * t


rk.revolve(G, [bowl(i / 14) for i in range(15)], 48, cap_bottom=True)


def surf_patch(surf, t0, t1, a_c, half, width, lift, nu, nv, back_from=None):
    """A leaf standing off a surface of revolution: surf(t) -> (r, z); the leaf runs t0..t1 up the
    surface, centred on angle a_c, `half` wide; lift(u, v) pushes it off the surface along the normal."""
    def nrm(t):
        r0, z0 = surf(t - 0.01)
        r1, z1 = surf(t + 0.01)
        d = math.hypot(r1 - r0, z1 - z0) or 1
        return (z1 - z0) / d, -(r1 - r0) / d      # outward (radial, vertical)

    def at(u, v, extra=0.0):
        t = t0 + (t1 - t0) * v
        r, z = surf(min(t, 1.0))
        if t > 1.0:
            r0, z0 = surf(0.98)
            z += (t - 1.0) * (z - z0) / 0.02
            r += (t - 1.0) * (r - r0) / 0.02
        nr, nz = nrm(min(t, 0.985))
        h = lift(u, v) + extra
        a = a_c + u * half * width(v)
        return polar(r + nr * h, a, z + nz * h)

    rk.patch(G, at, nu, nv, back=(lambda u, v: at(0, v, -0.004)) if back_from is not None else None)
    return at


def petal_w(v):
    return max(0.0, 1 - v ** 2.6) ** 0.6 * (0.7 + 0.3 * min(1.0, v * 3.5))


def petal_lift(u, v):
    # a full belly, a rib down the middle, a raised edge, the tip curled out
    return 0.0012 + 0.006 * (1 - u * u) * math.sin(min(1.0, v * 1.1) * math.pi) + 0.0012 * math.exp(-(u / 0.12) ** 2) \
        + 0.0014 * math.exp(-((abs(u) - 0.9) / 0.1) ** 2) + 0.016 * v ** 5


CREATURES = 0
for row, (t0, t1, turn) in enumerate(((0.06, 0.52, 0.0), (0.3, 0.8, math.pi / 8), (0.56, 1.03, 0.0))):
    for i in range(8):
        a_c = turn + i * math.pi / 4
        at = surf_patch(bowl, t0, t1, a_c, math.pi / 8 * 1.12, petal_w, petal_lift, 8, 9, back_from=0.6)
        # the small creature cast on the petal: a body, a head, a tail or a wing, each of its own kind
        kind = (i + row * 3) % 4
        c = at(0.0, 0.5, 0.0012)
        up = (at(0.0, 0.6) - at(0.0, 0.4)).normalized()
        side = (at(0.3, 0.5) - at(-0.3, 0.5)).normalized()
        s = 0.8 - row * 0.08
        if kind == 0:      # a fish
            rk.tube(G, [c - side * 0.011 * s, c - side * 0.004 * s + up * 0.001, c + side * 0.005 * s, c + side * 0.011 * s + up * 0.003 * s],
                    lambda t: 0.0032 * s * math.sin(t * math.pi * 0.85 + 0.25) + 0.0006, 6, 0.6, side=up)
        elif kind == 1:    # a bird
            rk.ball(G, c, 0.0042 * s, 8, 5)
            rk.ball(G, c + side * 0.005 * s + up * 0.004 * s, 0.0024 * s, 6, 4)
            rk.tube(G, [c - side * 0.003 * s, c - side * 0.011 * s + up * 0.006 * s], lambda t: 0.002 * s * (1 - t * 0.8), 5, 0.4, side=up)
        elif kind == 2:    # a four-footed beast
            rk.tube(G, [c - side * 0.009 * s, c, c + side * 0.008 * s + up * 0.003 * s], lambda t: 0.0034 * s * (0.6 + 0.4 * math.sin(t * math.pi)), 6, 0.7, side=up)
            rk.ball(G, c + side * 0.011 * s + up * 0.005 * s, 0.0028 * s, 6, 4)
        else:              # an immortal walking
            rk.tube(G, [c - up * 0.008 * s, c + up * 0.004 * s], lambda t: 0.0034 * s * (1 - t * 0.5), 6, 0.6, side=side)
            rk.ball(G, c + up * 0.0075 * s, 0.0026 * s, 6, 4)
        CREATURES += 1

# ------------------------------------------------------------------ the two rim bands, a running cloud on each
BAND_H = 0.0078
for z in (B0 + BH, B0 + BH + BAND_H + 0.0012):
    rk.revolve(G, [(RIM - 0.002, z), (RIM + 0.0026, z), (RIM + 0.0026, z + BAND_H), (RIM - 0.002, z + BAND_H)], 64)
    for i in range(16):
        a0 = i * math.pi / 8
        pts = []
        for k in range(9):
            t = k / 8
            # a scroll: it climbs, rolls over and tucks back under
            pts.append(polar(RIM + 0.0026, a0 + (t * 0.34 + 0.05 * math.sin(t * math.pi * 2)), z + BAND_H * (0.2 + 0.6 * math.sin(t * math.pi) ** 1.2)))
        rk.tube(G, pts, lambda t: 0.0011 * (1 - 0.5 * t), 4, 1.0, caps=False)
# the lip between them
rk.revolve(G, [(RIM + 0.001, B0 + BH + BAND_H), (RIM + 0.001, B0 + BH + BAND_H + 0.0012)], 64)


# ------------------------------------------------------------------ the lid: the mountain
# One dome pushed out by 74 peaks in five staggered tiers. Each peak is a rounded mountain drawn up to a
# soft point; where peaks overlap the nearer one wins, so the lid reads as ranges standing behind ranges,
# and each peak carries two or three ridged contours (the cast hatching of the real one's rims).
def lid(t):
    k = min(1.0, max(0.0, t))
    return 0.02 + (RIM - 0.001 - 0.02) * math.cos(k * math.pi / 2) ** 0.6, L0 + LH * k


TIERS = (16, 16, 15, 14, 13)
PK = []           # (angle, t of the foot, half width in radians, height in t, outward push)
for i, n in enumerate(TIERS):
    off = (i % 2) * (math.pi / n) + i * 0.21
    for k in range(n):
        a_c = off + k * 2 * math.pi / n + (rnd.random() - 0.5) * 0.45 * math.pi / n
        t0 = i * 0.165 - 0.02 + (rnd.random() - 0.5) * 0.03
        ht = (0.34 - i * 0.012) * (1 + (rnd.random() - 0.5) * 0.3)
        PK.append((a_c, t0, math.pi / n * (0.98 + rnd.random() * 0.22), ht, (0.017 - i * 0.0016) * (1 + (rnd.random() - 0.5) * 0.25)))
PEAKS = len(PK)


def peak_push(a, t):
    """How far the mountain stands out of the dome at angle a, height t; and which peak it is."""
    best, who = 0.0, -1
    for j, (a_c, t0, hw, ht, A) in enumerate(PK):
        x = (a - a_c + math.pi) % (2 * math.pi) - math.pi
        y = (t - t0) / ht
        if y < -0.25 or y > 1.05 or abs(x) > hw * 1.2:
            continue
        # the outline: a broad foot narrowing to a rounded point
        half = hw * max(0.0, 1 - max(y, 0.0)) ** 0.7 * (1 + 0.16 * math.sin(max(y, 0.0) * math.pi * 2.6))   # shoulders on the way up
        if half <= 0:
            continue
        rx = x / half
        ry = (y - 0.3) / (0.7 if y > 0.3 else 0.55)
        r2 = rx * rx + ry * ry
        if r2 >= 1:
            continue
        # steep at the outline, then a full rounded shoulder: a mountain, not a dimple
        m = A * (1 - r2 ** 1.6) ** 0.45
        m *= 1 + 0.13 * math.sin(math.sqrt(r2) * math.pi * 3.5)      # the ridged contours
        if m > best:
            best, who = m, j
    return best, who


NU, NV = 150, 52
grid = []
for j in range(NV + 1):
    t = j / NV
    r, z = lid(t)
    # the outward normal of the dome at this height
    r0, z0 = lid(t - 0.01)
    r1, z1 = lid(t + 0.01)
    d = math.hypot(r1 - r0, z1 - z0) or 1
    nr, nz = (z1 - z0) / d, -(r1 - r0) / d
    row = []
    for i in range(NU):
        a = 2 * math.pi * i / NU
        h, _ = peak_push(a, t) if t < 0.985 else (0.0, -1)
        row.append(polar(r + nr * h, a, z + nz * h))
    grid.append(row)
bm = bkit.part(G).bm
V = [[bm.verts.new(p) for p in row] for row in grid]
for j in range(NV):
    for i in range(NU):
        i2 = (i + 1) % NU
        f = bm.faces.new((V[j][i], V[j][i2], V[j + 1][i2], V[j + 1][i]))
        f.smooth = True
top = bm.verts.new(Vector((0, 0, L0 + LH)))
for i in range(NU):
    bm.faces.new((V[NV][i], V[NV][(i + 1) % NU], top)).smooth = True


def on_lid(a, t, lift=0.0):
    """A point on the mountain's face, `lift` out of it."""
    r, z = lid(t)
    h, _ = peak_push(a, t)
    return polar(r + h + lift, a, z)


# a low collar where the lid's own band meets the first peaks
rk.revolve(G, [(RIM + 0.0026, L0 - 0.0005), (RIM - 0.001, L0 + 0.004)], 64)
# trees and a few creatures in the valleys between the lower peaks: a trunk and a round crown
for k in range(9):
    a = rnd.random() * 2 * math.pi
    t = 0.08 + rnd.random() * 0.5
    base = on_lid(a, t, 0.001)
    out = polar(1, a, 0)
    upv = Vector((0, 0, 1))
    if False:
        pass
    else:
        # a beast on a ledge: body, head
        sd = polar(1, a + math.pi / 2, 0)
        rk.tube(G, [base + out * 0.002 - sd * 0.006, base + out * 0.003 + sd * 0.004 + upv * 0.002], lambda t_: 0.0028 * (0.6 + 0.4 * math.sin(t_ * math.pi)), 6, 0.8, side=upv)
        rk.ball(G, base + out * 0.003 + sd * 0.0065 + upv * 0.004, 0.0022, 6, 4)
SUMMITS = []
for j, (a_c, t0, hw, ht, A) in enumerate(PK[-13:]):
    SUMMITS.append((a_c, on_lid(a_c, min(t0 + ht * 0.85, 0.97))))
print(f'[burner] {PEAKS} peaks, {CREATURES} creatures')

# ------------------------------------------------------------------ five musicians and five birds
INSTR = ('pipe', 'lute', 'drum', 'zither', 'panpipes')
for i in range(5):
    a = i * 2 * math.pi / 5 + 0.2
    base = on_lid(a, 0.74, 0.004)
    out = polar(1, a, 0)
    sd = polar(1, a + math.pi / 2, 0)
    upv = Vector((0, 0, 1))
    # seated, robe spread at the knees, the head a little bowed
    rk.tube(G, [base, base + upv * 0.006 + out * 0.001, base + upv * 0.015, base + upv * 0.0195], lambda t: 0.0085 * (1 - t * 0.62), 8, 0.8, side=sd)
    head = base + upv * 0.023 + out * 0.0012
    rk.ball(G, head, 0.0045, 8, 6)
    rk.ball(G, head + sd * 0.0036 + upv * 0.0036, 0.002, 6, 4)       # the hair knot, worn to one side
    for s in (-1, 1):                                                  # the arms come forward to the instrument
        rk.tube(G, [base + upv * 0.016 + sd * s * 0.006, base + upv * 0.011 + sd * s * 0.007 + out * 0.004, base + upv * 0.0105 + sd * s * 0.003 + out * 0.008], 0.0017, 5)
    kind = INSTR[i]
    c = base + upv * 0.0105 + out * 0.0085
    if kind == 'pipe':
        rk.tube(G, [head + out * 0.004 - upv * 0.002, c + out * 0.004 - upv * 0.007], 0.0011, 5)
    elif kind == 'lute':
        rk.tube(G, [c - sd * 0.004 - upv * 0.002, c + sd * 0.002, c + sd * 0.011 + upv * 0.005], lambda t: 0.0042 * (1 - t) ** 0.6 + 0.0009, 6, 0.5, side=upv)
    elif kind == 'drum':
        rk.tube(G, [c - upv * 0.004, c + upv * 0.003], lambda t: 0.0048, 8)
    elif kind == 'zither':
        rk.tube(G, [c - sd * 0.011, c + sd * 0.011], 0.0026, 4, 0.4, side=out)
    else:
        for q in range(-2, 3):
            rk.wire(G, c + sd * q * 0.0018 - upv * 0.004, c + sd * q * 0.0018 + upv * (0.006 - abs(q) * 0.001), 0.0009)
for (a_c, tip) in SUMMITS[::max(1, len(SUMMITS) // 5)][:5]:
    out = polar(1, a_c, 0)
    sd = polar(1, a_c + math.pi / 2, 0)
    c = tip + Vector((0, 0, 0.006)) - out * 0.002
    rk.tube(G, [c - sd * 0.008 + Vector((0, 0, 0.004)), c - sd * 0.002, c + sd * 0.004 + Vector((0, 0, 0.001)), c + sd * 0.007 + Vector((0, 0, 0.005)), c + sd * 0.0105 + Vector((0, 0, 0.0045))],
            lambda t: 0.0036 * math.sin(min(t * 1.5, 1.0) * math.pi * 0.8 + 0.3) * (1 - 0.55 * max(0, t - 0.7) / 0.3) + 0.0005, 6, 0.8, side=(0, 0, 1))
    rk.wire(G, c - Vector((0, 0, 0.003)), c - Vector((0, 0, 0.0075)), 0.0008)

# ------------------------------------------------------------------ the phoenix on its pearl
rk.revolve(G, [(0.006, PEARL - 0.016), (0.019, PEARL - 0.008), (0.0215, PEARL), (0.019, PEARL + 0.008), (0.012, PEARL + 0.0125), (0.0001, PEARL + 0.0135)], 20)
rk.revolve(G, [(0.02, L0 + LH - 0.004), (0.016, PEARL - 0.016), (0.006, PEARL - 0.016)], 20)
Z = PEARL + 0.0125


def P(x, z, y=0.0):
    return Vector((x * PS, y * PS, Z + z * PS))


# body: from the rump, round the full breast, up the neck that bends back, to the head brought down on the breast
spine = rk.spline([P(0.02, 0.03), P(0.006, 0.032), P(-0.012, 0.043), P(-0.017, 0.06), P(-0.008, 0.078), P(-0.003, 0.092), P(-0.012, 0.101), P(-0.024, 0.097)], 26)


def body_r(t):
    if t < 0.5:
        return 0.008 + 0.014 * math.sin(t / 0.5 * math.pi * 0.62) ** 0.9
    if t < 0.82:
        return 0.0205 - 0.0135 * ((t - 0.5) / 0.32) ** 0.7
    return 0.007 + 0.0035 * math.sin((t - 0.82) / 0.18 * math.pi)


rk.tube(G, spine, body_r, 10, 0.85, side=(0, 1, 0))
# the beak, hooked down, and the pearl under it
rk.tube(G, [P(-0.024, 0.097), P(-0.031, 0.094), P(-0.0345, 0.0875)], lambda t: 0.0038 * (1 - t * 0.85), 6, 0.7, side=(0, 1, 0))
rk.ball(G, P(-0.0265, 0.083), 0.0058, 10, 6)
# the crest: three plumes swept back from the crown
for k, (dx, dz, ln) in enumerate(((0.0, 0.012, 0.016), (0.006, 0.011, 0.02), (0.012, 0.007, 0.018))):
    b = P(-0.014 + dx * 0.5, 0.104)
    rk.tube(G, [b, b + Vector((dx * 0.6 - 0.002, 0, dz)), b + Vector((dx + 0.006, 0, dz + ln * 0.6))], lambda t: 0.0045 * (1 - t * 0.7), 5, 0.3, side=(0.7, 0, -0.7))
for s in (-1, 1):
    rk.ball(G, P(-0.02, 0.1005, s * 0.0062), 0.0014, 6, 4)        # the eyes
    # legs: thigh under the body, a straight shank, toes gripping the pearl
    hip = P(0.002, 0.03, s * 0.008)
    foot = P(-0.004, 0.002, s * 0.007)
    rk.tube(G, [hip, P(0.004, 0.016, s * 0.008), foot], lambda t: 0.0042 * (1 - t * 0.55), 6)
    for (tx, ty) in ((-0.011, 0.0), (-0.006, s * 0.007), (0.007, 0.0)):
        rk.tube(G, [foot, foot + Vector((tx, ty, -0.0035))], lambda t: 0.0014 * (1 - t * 0.5), 4)
    # the wing: raised off the back and swept behind, its feathers a fan of three
    for q, (ex, ez, w) in enumerate(((0.038, 0.076, 0.012), (0.046, 0.062, 0.0105), (0.044, 0.047, 0.009))):
        rk.tube(G, rk.spline([P(-0.008, 0.062, s * 0.014), P(0.012, 0.064 - q * 0.006, s * 0.021), P(ex, ez, s * 0.017)], 8),
                lambda t, w=w: w * (0.55 + 0.45 * math.sin(t * math.pi * 0.8)) * (1 - 0.6 * max(0, t - 0.75) / 0.25), 6, 0.16, side=(0, 0, 1))
# the tail: one great plume swept up and back, split at its end, and a shorter one under it
tail = rk.spline([P(0.014, 0.034), P(0.034, 0.045), P(0.052, 0.07), P(0.066, 0.1), P(0.088, 0.128), P(0.104, 0.134)], 18)
rk.tube(G, tail, lambda t: 0.019 * (0.45 + 0.55 * math.sin(min(t * 1.5, 1.0) * math.pi * 0.5)) * (1 - 0.8 * max(0, t - 0.55) / 0.45), 8, 0.14, side=(0.7, 0, -0.7))
tail2 = rk.spline([P(0.03, 0.04), P(0.05, 0.052), P(0.07, 0.076), P(0.086, 0.094)], 10)
rk.tube(G, tail2, lambda t: 0.013 * (1 - t * 0.8), 6, 0.16, side=(0.7, 0, -0.7))
tail3 = rk.spline([P(0.05, 0.072), P(0.06, 0.1), P(0.064, 0.122)], 8)
rk.tube(G, tail3, lambda t: 0.011 * (1 - t * 0.8), 6, 0.16, side=(0.7, 0, -0.7))

# ------------------------------------------------------------------ the dragon foot
# The body lies in one coil on the ground, then climbs to the middle and throws its head straight up.
ctrl = []
for k in range(15):
    t = k / 14
    a = math.radians(205) - t * math.radians(330)
    r = 0.088 - 0.012 * t
    ctrl.append(polar(r, a, 0.013 + 0.012 * t + 0.006 * math.sin(t * math.pi * 3)))
a_end = math.radians(205 - 330)
ctrl += [polar(0.062, a_end - 0.45, 0.05), polar(0.046, a_end - 0.85, 0.09), polar(0.03, a_end - 1.2, 0.128), polar(0.012, a_end - 1.3, 0.13), Vector((0, 0, 0.142)), Vector((0, 0, 0.15))]
body = rk.spline(ctrl, 64)


def dragon_r(t):
    if t < 0.12:
        return 0.004 + 0.012 * (t / 0.12) ** 0.7
    if t < 0.9:
        return 0.016 + 0.004 * math.sin((t - 0.12) / 0.78 * math.pi)
    return 0.016 + 0.004 * math.sin((t - 0.9) / 0.1 * math.pi * 0.6)


rk.tube(G, body, dragon_r, 10, 1.0, side=(0, 0, 1))
# the back fin: a row of small flames along the spine of the coil
for k in range(4, 52, 3):
    p = body[k]
    tng = (body[k + 1] - body[k - 1]).normalized()
    upv = Vector((0, 0, 1)) - tng * tng.z
    upv.normalize()
    r = dragon_r(k / 64)
    rk.tube(G, [p + upv * r * 0.8, p + upv * (r + 0.007) - tng * 0.004, p + upv * (r + 0.012) - tng * 0.011], lambda t: 0.0055 * (1 - t * 0.85), 4, 0.3, side=tng)
# the head: thrown straight up, the jaws open round the stem of the bowl, horns swept back, a mane behind
rk.revolve(G, [(0.0085, 0.17), (0.0095, 0.19), (0.012, B0 - 0.002), (0.016, B0 + 0.001), (0.019, B0 + 0.006)], 16)   # the stem
fw = polar(1, a_end - 1.3, 0)          # the way the face looks before the head is thrown up
sdv = polar(1, a_end - 1.3 + math.pi / 2, 0)
UP = Vector((0, 0, 1))
hd = Vector((0, 0, 0.152))
HEAD_V0 = len(bkit.part(G).bm.verts)
# the skull, broad and heavy over the cheeks
rk.tube(G, [hd - UP * 0.016 - fw * 0.004, hd - fw * 0.002, hd + UP * 0.016 + fw * 0.002], lambda t: 0.0175 * math.sin(0.35 + t * 2.4) ** 0.6, 12, 0.78, side=sdv)
# upper jaw and snout, up and forward of the stem; the lower jaw behind it; the stem between
snout_tip = hd + fw * 0.024 + UP * 0.05
rk.tube(G, rk.spline([hd + fw * 0.008 + UP * 0.008, hd + fw * 0.016 + UP * 0.03, snout_tip], 8), lambda t: 0.0115 * (1 - 0.35 * t), 10, 0.75, side=sdv)
rk.ball(G, snout_tip + fw * 0.002, 0.0085, 10, 6)                      # the bulb of the nose
for q in (-1, 1):
    rk.ball(G, snout_tip + fw * 0.006 + sdv * q * 0.0045 + UP * 0.002, 0.003, 6, 4)   # nostrils
jaw_tip = hd - fw * 0.02 + UP * 0.046
rk.tube(G, rk.spline([hd - fw * 0.008 + UP * 0.004, hd - fw * 0.016 + UP * 0.026, jaw_tip], 8), lambda t: 0.009 * (1 - 0.45 * t), 9, 0.7, side=sdv)
for k in range(4):                      # fangs on both jaws, turned in toward the stem
    t = 0.45 + k * 0.17
    for (p0, p1, d) in ((hd + fw * 0.008 + UP * 0.008, snout_tip, -1), (hd - fw * 0.008 + UP * 0.004, jaw_tip, 1)):
        base = p0.lerp(p1, t)
        for q in (-1, 1):
            b_ = base + sdv * q * 0.006
            rk.tube(G, [b_, b_ + fw * d * 0.007 + UP * 0.002], lambda t_: 0.0018 * (1 - t_ * 0.9), 4)
for q in (-1, 1):
    eye = hd + sdv * q * 0.0135 + UP * 0.016 + fw * 0.004
    rk.ball(G, eye, 0.0046, 8, 6)                                      # the eye, bulging
    rk.tube(G, [eye - fw * 0.006 + UP * 0.002, eye + UP * 0.006, eye + fw * 0.006 + UP * 0.003], lambda t: 0.0024 * math.sin(t * math.pi) + 0.0008, 5)   # the brow
    # the two horns: back from the crown, up and curling over at the ends
    h0 = hd + sdv * q * 0.008 - fw * 0.008 + UP * 0.02
    rk.tube(G, rk.spline([h0, h0 - fw * 0.02 + UP * 0.016 + sdv * q * 0.006, h0 - fw * 0.042 + UP * 0.022 + sdv * q * 0.01, h0 - fw * 0.052 + UP * 0.012 + sdv * q * 0.011], 12),
            lambda t: 0.0048 * (1 - t * 0.7), 6)
    # the whiskers from the snout's sides, sweeping back
    w0 = hd + fw * 0.016 + UP * 0.034 + sdv * q * 0.007
    rk.tube(G, rk.spline([w0, w0 + sdv * q * 0.018 - fw * 0.006 - UP * 0.004, w0 + sdv * q * 0.026 - fw * 0.022 - UP * 0.016, w0 + sdv * q * 0.022 - fw * 0.03 - UP * 0.03], 12),
            lambda t: 0.0021 * (1 - t * 0.6), 4)
    # the jowl and the ear-fin
    rk.tube(G, [hd + sdv * q * 0.013 - fw * 0.004 - UP * 0.004, hd + sdv * q * 0.026 - fw * 0.014 + UP * 0.004, hd + sdv * q * 0.03 - fw * 0.024 + UP * 0.012], lambda t: 0.006 * (1 - t * 0.8), 5, 0.3, side=fw)
# the mane: flames of hair down the back of the neck
for k in range(6):
    p = hd - fw * 0.012 - UP * (0.004 + k * 0.012)
    rk.tube(G, rk.spline([p, p - fw * 0.016 + UP * 0.006, p - fw * 0.026 + UP * 0.016, p - fw * 0.022 + UP * 0.024], 8),
            lambda t: 0.007 * (1 - t * 0.85), 5, 0.35, side=sdv)
# the head is worked at a smaller size above; the real one is big for the body, so scale it up about its centre
_bm = bkit.part(G).bm
_bm.verts.ensure_lookup_table()
for v in _bm.verts[HEAD_V0:]:
    v.co = hd + (v.co - hd) * 1.45


def leg(k, reach, raise_=0.0, spread=0.0):
    """A leg from the body at station k: out and down to three claws on the ground, or raised."""
    p = body[k]
    a = math.atan2(p.x, -p.y) + spread
    r0 = math.hypot(p.x, p.y)
    knee = polar(r0 + reach * 0.5, a, p.z + 0.03 + raise_ * 0.5)
    foot = polar(r0 + reach, a + 0.12, 0.004 + raise_)
    rk.tube(G, rk.spline([p, knee, foot], 8), lambda t: 0.012 * (1 - t * 0.45), 8)
    rk.tube(G, [knee, knee + polar(0.012, a, 0.012), knee + polar(0.02, a, 0.008)], lambda t: 0.004 * (1 - t * 0.8), 4, 0.4)
    for q in (-1, 0, 1):
        tip = polar(r0 + reach + 0.016, a + 0.12 + q * 0.14, raise_ + (0.0 if raise_ == 0 else 0.012 + abs(q) * -0.004))
        mid = (foot + tip) / 2 + Vector((0, 0, 0.007))
        rk.tube(G, [foot, mid, tip], lambda t: 0.0045 * (1 - t * 0.85), 5)


leg(14, 0.03)
leg(30, 0.034)
leg(44, 0.036)
# the raised foreleg: it comes off the climbing neck and claws at the air
p = body[53]
a = math.atan2(p.x, -p.y)
sh = polar(0.082, a + 0.8, 0.1)
paw = polar(0.1, a + 1.0, 0.142)
rk.tube(G, rk.spline([p, sh, paw], 10), lambda t: 0.0125 * (1 - t * 0.4), 8)
for q in (-1, 0, 1):
    rk.tube(G, [paw, paw + polar(0.012, a + 1.05 + q * 0.5, 0.006), paw + polar(0.016, a + 1.05 + q * 0.7, -0.004)], lambda t: 0.003 * (1 - t * 0.8), 4)
# flame wisps (the dragon's breath of cloud) rising off the coil between the legs, each curled at its end
for (k, hgt, curl) in ((8, 0.08, 1), (20, 0.1, -1), (28, 0.07, 1), (38, 0.095, 1), (48, 0.075, -1)):
    p = body[k]
    a = math.atan2(p.x, -p.y)
    r0 = math.hypot(p.x, p.y)
    pts = [p, polar(r0 + 0.012, a + curl * 0.1, p.z + hgt * 0.4), polar(r0 + 0.004, a + curl * 0.22, p.z + hgt * 0.8), polar(r0 - 0.012, a + curl * 0.34, p.z + hgt),
           polar(r0 - 0.02, a + curl * 0.3, p.z + hgt * 0.86), polar(r0 - 0.014, a + curl * 0.24, p.z + hgt * 0.78)]
    rk.tube(G, rk.spline(pts, 14), lambda t: 0.008 * (0.5 + 0.5 * math.sin(t * math.pi)) * (1 - t * 0.5), 6, 0.3, side=polar(1, a + math.pi / 2, 0))
# the foot ring the coil lies on: waves cast in one piece with the dragon
rk.revolve(G, [(0.058, 0.0), (0.098, 0.0), (0.1, 0.004), (0.094, 0.009), (0.064, 0.009), (0.058, 0.004), (0.058, 0.0)], 40)

# ------------------------------------------------------------------ material
M_ = {}
rk.gilt_bronze(M_, G, 0.36)

VIEWS = (((0.0, -1.75, 0.34), (0, 0, 0.31), 50), ((0.5, -0.75, 0.66), (0, 0, 0.4), 50), ((-0.3, -0.55, 0.24), (0, 0, 0.13), 50), ((0.0, -0.5, 0.58), (0.02, 0, 0.56), 60))
objs = bkit.finish(OUT, M_, {G: 1}, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0)
print('[burner] triangles', rk.tri_count(objs))
