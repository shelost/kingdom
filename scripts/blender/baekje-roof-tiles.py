"""
Baekje plain roof tiles: flat tiles (암키와) and round tiles (수키와), with the surfaces their making left.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-roof-tiles.py -- \
        static/models/props/baekje-roof-tiles.glb [--preview <png>] [--quick]

RECORD: both joints of round tile were made in Baekje: the round tile with a stepped lip (미구기와) that the
next one overlaps, and the tapered one without (토수기와). Tiles were thrown or slab-built over a wooden
drum (와통) wrapped in cloth, then cut in four (flat) or two (round): the cloth's weave is printed on every
tile's inside. The outside was beaten with a paddle: cord marks and lattice on the Hanseong tiles, lines or
smoothed plain on Sabi's. The Mireuksa round tile with its end-tile is 39.4 cm long and 14 cm across.
READING: the sizes (flat tile 42 cm long, 32-35 cm wide, 1.8 cm thick; round tile 36 cm, 15-17 cm across;
  from the ranges published for Sabi sites); the curves; which piece carries which paddle.
INVENTION: none intended.

Z is up, on z = 0, in a row along X, their fronts (the eave ends) to -Y: from the left a Sabi flat tile lying
inside up (the cloth print), a Hanseong flat tile lying back up (the lattice), a Sabi round tile with its
lip, and a Hanseong tapered round tile with cord marks.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
M = {}
GREY = (0.27, 0.27, 0.26)


def flat(nm, cx, L, w0, w1, R, T, up, pic, k, base, edges=None):
    """A flat tile, wider at its lower (front) end: up='inside' lies concave up, 'back' convex up."""
    def at(s, t):
        s2, t2 = bt.outline(s, t, edges or {})
        w = w0 + (w1 - w0) * t2
        th = 2 * math.asin(min(0.99, w / (2 * R)))
        a = (s2 - 0.5) * th
        y = (t2 - 0.5) * L
        if up == 'inside':
            return (cx + R * math.sin(a), y, T + R * (1 - math.cos(a))), (-math.sin(a), 0, math.cos(a))
        return (cx + R * math.sin(a), y, T + R * (math.cos(a) - math.cos(th / 2))), (math.sin(a), 0, math.cos(a))
    bt.sheet(nm, at, 24, 24, T, uvf=lambda s, t: (s * k[0], t * k[1]))
    bt.clay(M, nm, height=bt.pattern(pic), strength=0.8, base=base, repeat=True, dust=0.6)


def round_tile(nm, cx, L, r0, r1, T, pic, k, base, lip=0.0):
    """A round tile lying back up, its front at -Y; lip: the length of the stepped lip at the back."""
    def at(s, t):
        a = math.pi * s
        r = r0 + (r1 - r0) * t
        return (cx + r * math.cos(a), (t - 0.5) * L, r * math.sin(a)), (math.cos(a), 0, math.sin(a))
    bt.sheet(nm, at, 24, 12, T, uvf=lambda s, t: (s * k[0], t * k[1]))
    if lip:
        rl = r1 - T * 0.7

        def at2(s, t):
            a = math.pi * s
            return (cx + rl * math.cos(a), L / 2 + t * lip, rl * math.sin(a)), (math.cos(a), 0, math.sin(a))
        bt.sheet(nm, at2, 24, 2, T * 0.9, uvf=lambda s, t: (-1.0, -1.0))
        # the shoulder where the lip steps down
        def at3(s, t):
            a = math.pi * s
            r = rl + (r1 - rl) * t
            return (cx + r * math.cos(a), L / 2, r * math.sin(a)), (0, -1, 0)
        bt.sheet(nm, at3, 24, 1, 0.004, uvf=lambda s, t: (-1.0, -1.0))
    bt.clay(M, nm, height=bt.pattern(pic), strength=0.8, base=base, repeat=True, dust=0.6)


flat('flat-sabi', -0.6, 0.42, 0.35, 0.32, 0.32, 0.018, 'inside', 'pattern-cloth', (8, 10), GREY, {'r': (2.0, 0.03)})
flat('flat-hanseong', -0.18, 0.4, 0.33, 0.3, 0.3, 0.016, 'back', 'pattern-lattice', (5, 6), (0.16, 0.16, 0.155), {'t': (1.0, 0.12), 'l': (3.0, 0.05)})
round_tile('round-lipped', 0.15, 0.33, 0.08, 0.08, 0.017, 'pattern-lines', (1, 6), GREY, lip=0.055)
round_tile('round-tapered', 0.42, 0.38, 0.085, 0.07, 0.016, 'pattern-cord', (3, 8), (0.2, 0.19, 0.17))

VIEWS = (((0.3, -1.4, 0.9), (-0.1, 0, 0.05), 40), ((-0.4, -0.7, 0.35), (-0.4, 0, 0.05), 45), ((0.6, -0.55, 0.3), (0.3, 0, 0.06), 45))
bkit.finish(OUT, M, {n: 0.5 for n in M}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.05, ground=0.0, pbr=True, pbr_scale=1.0)
