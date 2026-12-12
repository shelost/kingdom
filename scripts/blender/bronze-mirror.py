"""
A bronze mirror on its stand: the beast-band mirror of King Muryeong's tomb (의자손수대경, 宜子孫獸帶鏡).

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/bronze-mirror.py -- \
        static/models/props/bronze-mirror.glb [--preview <png>] [--quick]

RECORD: King Muryeong's tomb (opened 1971; Gongju National Museum) held three bronze mirrors, among them
the beast-band mirror with the wish 宜子孫 ("may it profit sons and grandsons"), 23.2 cm across: a round
cast plate polished bright on its face, its back carrying a central knob for the cord, a ring of small
bosses (乳) round the knob, a band of beasts in low relief between them, and a broad rim with a
sawtooth band. Bronze mirrors come from the tombs of every kingdom.
READING: the profile and heights of the bands; the beasts as a relief texture, not modelled one by one;
the green-brown patina of the back with the face kept bright, as in use.
INVENTION: the stand. No stand of the period survives on the peninsula; this one, a black lacquer frame
with a crossbar and a red silk cord through the knob, is the chronicle's, after Han and Tang mirror stands.

Z is up; the stand's foot at z = 0. The mirror's back faces -Y (toward the viewer), its polished face +Y.
"""
import math
import os
import sys
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between, link, math_node, ramp, noise, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

R = 0.116
TILT = math.radians(12)
CZ = 0.25            # the mirror's centre height
# the mirror is made lying on its face (z = 0 the face, +z the back), then stood up and tilted
prof_back = [(R, 0.0), (R, 0.009), (R - 0.004, 0.011), (R - 0.022, 0.0095), (R - 0.024, 0.0055), (0.075, 0.0045), (0.073, 0.0065),
             (0.07, 0.0065), (0.068, 0.0042), (0.042, 0.004), (0.04, 0.006), (0.036, 0.006), (0.034, 0.004), (0.021, 0.0042),
             (0.02, 0.009), (0.017, 0.015), (0.011, 0.019), (0.0, 0.02)]
face = [(0.0, -0.0012), (R * 0.6, -0.0008), (R, 0.0)]
hk.revolve('face', face, 0, 0, 0, seg=72)
hk.revolve('mirror', [(R, 0.0)] + prof_back, 0, 0, 0, seg=72)
# nine bosses in the band round the knob
for k in range(9):
    a = 2 * math.pi * k / 9
    hk.revolve('mirror', [(0.0055, 0.004), (0.005, 0.0075), (0.003, 0.0095), (0.0, 0.01)], 0.05 * math.cos(a), 0.05 * math.sin(a), 0, seg=12)
m = Matrix.Translation((0, 0, CZ)) @ Matrix.Rotation(math.pi / 2 - TILT, 4, 'X')
for pn in ('mirror', 'face'):
    for v in bkit.part(pn).bm.verts:
        v.co = m @ v.co
# after the turn the back (local +z) faces -Y and a little up, the top leaning away
# the red silk cord through the knob, hanging in a loop
knob = m @ Vector((0, 0, 0.012))
hk.tube('cord', [knob + Vector((-0.022, 0, 0)), knob + Vector((0, -0.006, 0)), knob + Vector((0.022, 0, 0)), knob + Vector((0.03, -0.01, -0.05)),
                 knob + Vector((0.02, -0.014, -0.1)), knob + Vector((-0.01, -0.012, -0.11))], 0.003, 8)

# the stand: a lacquered base, two uprights with a rest, a crossbar behind
BW = 0.3
box('stand', 0, 0.02, 0.012, BW, 0.16, 0.024)
for sx in (-1, 1):
    box('stand', sx * (R + 0.012), 0.02, 0.024 + 0.12, 0.016, 0.022, 0.24)
    beam_between('stand', (sx * (R + 0.012), 0.065, 0.025), (sx * (R + 0.012), 0.032, 0.2), 0.007, 0.006, 8)
# the ledge the mirror's rim stands on, and a crossbar its back leans against at the top
box('stand', 0, -0.012, CZ - R * math.cos(TILT) - 0.008, 2 * (R + 0.02), 0.04, 0.012)
box('stand', 0, -0.04, CZ - R * math.cos(TILT) - 0.0, 2 * (R + 0.02), 0.008, 0.02)
box('stand', 0, -0.002, 0.2, 2 * (R + 0.012), 0.012, 0.012)
for sx in (-1, 1):
    hk.revolve('gilt', [(0.0, 0.0), (0.008, 0.0), (0.008, 0.004), (0.0, 0.008)], sx * (R + 0.012), 0.02, 0.264, seg=12)

M = {}
nt, b = hk.bronze(M, 'mirror', patina=0.85)
# the beasts' band between the bosses and the inner rim, read as a relief of dark hollows and worn highs
c = coord(nt)
tc = nt.nodes.new('ShaderNodeTexCoord')
d = nt.nodes.new('ShaderNodeVectorMath')
d.operation = 'DISTANCE'
link(nt, tc.outputs['Object'], d.inputs[0])
d.inputs[1].default_value = (0, 0, CZ)
rad = d.outputs['Value']
band = math_node(nt, 'MULTIPLY', math_node(nt, 'GREATER_THAN', rad, 0.043), math_node(nt, 'LESS_THAN', rad, 0.067))
saw = math_node(nt, 'MULTIPLY', math_node(nt, 'GREATER_THAN', rad, 0.075), math_node(nt, 'LESS_THAN', rad, 0.09))
beasts = ramp(nt, noise(nt, 160, 5, c, 0.6), [(0.48, (0, 0, 0)), (0.56, (1, 1, 1))])
teeth = ramp(nt, bkit.wave(nt, 260, 2, 0, c, direction='X'), [(0.45, (0, 0, 0)), (0.55, (1, 1, 1))])
mask = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', band, beasts), math_node(nt, 'MULTIPLY', saw, teeth))
hk.incise(nt, b, math_node(nt, 'MINIMUM', mask, 1.0), dark=(0.07, 0.1, 0.07), depth=0.0)
# the face, polished bright as in use
nt, b = hk.bronze(M, 'face', patina=0.0, bright=True)
hk.lacquer(M, 'stand', (0.018, 0.014, 0.012))
nt, b = bkit.make(M, 'cord', 0.8)
b.inputs['Base Color'].default_value = (0.42, 0.04, 0.03, 1)
hk.gilt(M, 'gilt', wear=0.2)

VIEWS = (((0.25, -0.65, 0.42), (0, 0, 0.2), 40), ((-0.15, 0.6, 0.35), (0, 0, 0.22), 40), ((0.08, -0.32, 0.3), (0, 0, 0.25), 45))
bkit.finish(OUT, M, {'mirror': 1.0, 'face': 0.25, 'stand': 0.25, 'cord': 0.06, 'gilt': 0.06}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.02, ground=0.0, bevels={'stand': 0.003})
