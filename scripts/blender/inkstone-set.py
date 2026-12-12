"""
The scribe's things: a Baekje many-footed round inkstone (다족벼루, 多足硯) with ink in its moat, a
double-ended lacquered brush of the Daho-ri kind, an ink stick, and the scraping knife (書刀, 削刀) that
pared a written tablet clean to write it again.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/inkstone-set.py -- \
        static/models/props/inkstone-set.glb [--preview <png>] [--quick] [--size 1024]

RECORD:
- The inkstone: National Museum of Korea, Baekje lidded inkstone (본관 13298): hard-fired grey ware,
  the body 22.2 cm across and 7.1 cm high, thirteen feet. Many-footed, pedestal and footless inkstones
  are dug at Buyeo (Gungnamji, Gwanbuk-ri) and at Silla's Wolji (Anapji), some worn smooth and stained.
- The brush and the knife: Changwon Daho-ri tomb 1 (Byeonhan, 1st century BC; National Museum of
  Korea): five brushes alike, 23 cm, of carved and lacquered wood with bristles at both ends and holes
  through the shaft at both ends and the middle; a scraping knife with a ring pommel in a lacquered
  sheath, laid in a bamboo basket under the coffin with wuzhu coins and balance weights.
READING: the inkstone's grinding face, raised in the middle and ringed by a moat (the form of the
period's round inkstones, not confirmed for this one piece), its feet joined by a ring at the bottom;
the knife's length (21 cm) and blade; the ink stick (no ink is reported from Daho-ri; a stick of
pine soot and glue, about 8 cm, after Han and later examples).
INVENTION: none intended. The lid is left off to show the face.

Z is up; the inkstone stands at the back, the brush, stick and knife lie in front of it along X. The
front faces -Y (glTF +Z). The origin is on the floor at the group's middle.
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402
from bkit import make, coord, noise, ramp, link, rough_map, bump  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(13298)

IX, IY = 0.0, 0.06
R = 0.111            # 22.2 cm across
H = 0.071
# the body: a shallow round drum, the top a raised grinding disc ringed by a moat inside a rim
body = [(0.0, H - 0.008), (0.072, H - 0.006), (0.078, H - 0.011), (0.083, H - 0.02), (0.096, H - 0.021), (0.101, H - 0.012),
        (0.104, H - 0.002), (R, H), (R + 0.002, H - 0.006), (R, H - 0.03), (0.104, H - 0.034), (0.0, H - 0.034)]
rk.revolve('ware', body, seg=56, at=(IX, IY, 0), cap_bottom=True)
# the feet: thirteen, each a hoof that bulges out and steps in, standing on a ring
NF = 13
for k in range(NF):
    a = 2 * math.pi * (k + 0.5) / NF
    fx, fy = IX + math.cos(a) * 0.094, IY + math.sin(a) * 0.094
    prof = [(0.009, H - 0.034), (0.011, H - 0.042), (0.008, 0.02), (0.0105, 0.009), (0.009, 0.0)]
    pts = [Vector((fx + math.cos(a) * (0.004 * (1 - z / H)), fy + math.sin(a) * (0.004 * (1 - z / H)), z)) for (_, z) in prof]
    rk.tube('ware', pts, lambda t, p=prof: p[min(int(t * (len(p) - 1) + 0.5), len(p) - 1)][0], seg=8, flat=0.75, side=(-math.sin(a), math.cos(a), 0))
# the ring the feet stand on: a flat band, as on the excavated pieces
rk.revolve('ware', [(0.0865, 0.0), (0.0865, 0.0085), (0.0885, 0.0095), (0.0995, 0.0095), (0.1015, 0.0085), (0.1015, 0.0)], seg=56, at=(IX, IY, 0))
# ink lying in the moat
rk.revolve('ink', [(0.081, H - 0.0175), (0.099, H - 0.0175)], seg=56, at=(IX, IY, 0))

# the brush: 23 cm, lacquered black, a tuft of bristles at each end, holes through the shaft
BY = -0.075
bpts = [Vector((-0.115 + 0.23 * t, BY, 0.0055)) for t in (0, 0.1, 0.5, 0.9, 1)]
rk.tube('lacquer', bpts, lambda t: 0.0042 - 0.0012 * abs(t * 2 - 1), seg=10)
for s in (-1, 1):
    x0 = s * 0.115
    rk.tube('hair', [Vector((x0, BY, 0.0055)), Vector((x0 + s * 0.012, BY, 0.0052)), Vector((x0 + s * 0.024, BY, 0.0045)), Vector((x0 + s * 0.031, BY, 0.004))],
            lambda t: 0.0036 * (1 - t) ** 0.6 + 0.0003, seg=10)
for hx in (-0.1, 0.0, 0.1):
    bkit.cyl('hole', hx, BY, 0.0055 - 0.0001, 0.0055 + 0.0042, 0.0012, 0.0012, seg=8)

# the ink stick: a rounded oblong cake of pine soot, worn slanting at the grinding end
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((0.075, -0.035, 0.0075)) @ Matrix.Rotation(0.4, 4, 'Z') @ Matrix.Diagonal((0.08, 0.022, 0.015, 1)))
bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.003, segments=3, affect='EDGES')
pk.merge('inkstick', bm, smooth=True)

# the scraping knife: iron, a ring pommel, a slightly curved single-edged blade
KY = -0.125
ka = 0.05
MK = Matrix.Translation((0.0, KY, 0.0)) @ Matrix.Rotation(ka, 4, 'Z')
blade = [(-0.03, 0.0045), (0.09, 0.0055), (0.11, 0.004), (0.125, -0.0005), (0.11, -0.006), (0.09, -0.0075), (-0.03, -0.006)]
rk.plate('iron', blade, 0.0022, MK @ Matrix.Translation((0, 0, 0.0005)))
tang = [(-0.085, 0.004), (-0.03, 0.0045), (-0.03, -0.006), (-0.085, -0.004)]
rk.plate('iron', tang, 0.004, MK @ Matrix.Translation((0, 0, 0.0)))
rk.torus('iron', (-0.099, -0.001, 0.0024), 0.0145, 0.0028, MK, 24, 8)

M = {}
pk.stoneware(M, 'ware', lo=(0.075, 0.077, 0.08), hi=(0.15, 0.152, 0.155), rough=0.78, scale=60)
nt, b = make(M, 'ink', 0.08)
link(nt, ramp(nt, noise(nt, 80, 3, coord(nt)), [(0.4, (0.005, 0.005, 0.006)), (0.7, (0.015, 0.014, 0.016))]), b.inputs['Base Color'])
# black lacquer, plain: timber's worn-edge mask reads the whole thin shaft as edge and turns it pale
nt, b = make(M, 'lacquer', 0.32)
link(nt, ramp(nt, noise(nt, 60, 4, coord(nt)), [(0.4, (0.012, 0.009, 0.008)), (0.7, (0.03, 0.018, 0.012))]), b.inputs['Base Color'])
pk.fibre(M, 'hair', (0.08, 0.06, 0.04), (0.28, 0.22, 0.14), axis='X', scale=20, rough=0.7)
bkit.flat(M, 'hole', (0.02, 0.015, 0.012), 1.0)
nt, b = make(M, 'inkstick', 0.55)
link(nt, ramp(nt, noise(nt, 150, 4, coord(nt)), [(0.4, (0.02, 0.02, 0.022)), (0.7, (0.05, 0.048, 0.05))]), b.inputs['Base Color'])
pk.iron_rust(M, 'iron', rough=0.85, scale=150)

VIEWS = (((0.22, -0.36, 0.3), (0.0, 0.0, 0.03), 50), ((0.0, -0.42, 0.12), (0.0, 0.0, 0.03), 50), ((0.06, -0.08, 0.28), (0.0, 0.05, 0.05), 55))
objs = bkit.finish(OUT, M, {'ware': 0.5, 'ink': 0.0625, 'lacquer': 0.25, 'hair': 0.0625, 'hole': 0.03125, 'inkstick': 0.0625, 'iron': 0.25}, tex=TEX,
                   preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.01, ground=0.0, pbr=('ware', 'iron'), pbr_scale=0.5)
print('[inkstone] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
