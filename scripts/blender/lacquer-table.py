"""
A low lacquered dining table laid for one, as the Goguryeo murals set them before their diners, with a round tray.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/lacquer-table.py -- \
        static/models/props/lacquer-table.glb [--preview <png>] [--quick]

RECORD: the Muyongchong mural shows the master receiving monks, each seated before his own small table on
legs, high-footed dishes on it; Gakjeochong shows the master on a platform bed with his wives, small tables
before them. Each diner has a table of his own. Lacquered wood, black outside and red inside, comes from
Silla tombs (Hwangnam Daechong) and from Wolji; King Muryeong's tomb held bronze spoons and chopsticks
(the oldest chopsticks dug in Korea).
READING: the table's measures (60 × 40 cm, 26 cm high) and its four splayed legs, after the murals; black
lacquer with a red rim; the round tray with a low wall. The dishes follow Silla stoneware: a lidded
footed bowl, a high-footed cup, and a lacquer bowl.
INVENTION: the arrangement; the food (rice in the lacquer bowl).

Z is up; the floor at z = 0. The table's long side along X, the diner's side toward -Y. The tray to +X.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

TW, TD, TH = 0.6, 0.4, 0.26
TT = 0.022
# the top, with a low raised rim (edge band) in red
box('black', 0, 0, TH - TT / 2, TW, TD, TT)
for sy in (-1, 1):
    box('red', 0, sy * (TD / 2 - 0.006), TH + 0.004, TW, 0.012, 0.008)
for sx in (-1, 1):
    box('red', sx * (TW / 2 - 0.006), 0, TH + 0.004, 0.012, TD - 0.024, 0.008)
# an apron under the top's long sides
for sy in (-1, 1):
    box('black', 0, sy * (TD / 2 - 0.03), TH - TT - 0.02, TW - 0.1, 0.014, 0.04)
# four legs splayed out a little, ending in small feet
for sx in (-1, 1):
    for sy in (-1, 1):
        a = (sx * (TW / 2 - 0.06), sy * (TD / 2 - 0.05), TH - TT)
        b = (sx * (TW / 2 - 0.035), sy * (TD / 2 - 0.03), 0.012)
        beam_between('black', a, b, 0.016, 0.012, 8)
        cyl('black', b[0], b[1], 0.0, 0.014, 0.018, 0.016, seg=10)

Z = TH + 0.0
# a lacquer bowl of rice: black outside, red inside
hk.vessel('bowlBlack', [(0.035, 0.0), (0.04, 0.006), (0.06, 0.03), (0.07, 0.06)], 0.004, -0.15, -0.04, Z, seg=36)
hk.revolve('rice', [(0.0, 0.058), (0.045, 0.054), (0.062, 0.05)], -0.15, -0.04, Z, seg=24)
# a footed bowl with its lid (Silla stoneware)
hk.vessel('ware', [(0.035, 0.0), (0.04, 0.003), (0.03, 0.02), (0.045, 0.026), (0.065, 0.045), (0.07, 0.065)], 0.004, 0.05, 0.07, Z, seg=36)
hk.vessel('ware', [(0.072, 0.064), (0.07, 0.075), (0.05, 0.095), (0.02, 0.102)], 0.004, 0.05, 0.07, Z, seg=36, closed=True)
hk.revolve('ware', [(0.0, 0.118), (0.012, 0.118), (0.014, 0.112), (0.01, 0.102)], 0.05, 0.07, Z, seg=16)
# a high-footed cup
hk.vessel('ware', [(0.035, 0.0), (0.037, 0.003), (0.016, 0.02), (0.012, 0.06), (0.03, 0.068), (0.05, 0.09), (0.055, 0.11)], 0.004, 0.17, -0.06, Z, seg=32)
# bronze spoon and chopsticks laid on the diner's side
hk.tube('bronze', [(-0.06, -0.16, Z + 0.004), (0.12, -0.15, Z + 0.004)], 0.0025, 6)
hk.tube('bronze', [(-0.06, -0.17, Z + 0.004), (0.12, -0.162, Z + 0.004)], 0.0025, 6)
hk.tube('bronze', [(-0.2, -0.13, Z + 0.004), (-0.07, -0.12, Z + 0.006), (-0.04, -0.118, Z + 0.012)], 0.003, 6)
import bmesh  # noqa: E402
from mathutils import Matrix  # noqa: E402
bmesh.ops.create_uvsphere(bkit.part('bronze').bm, u_segments=12, v_segments=6, radius=1.0, matrix=Matrix.Translation((-0.02, -0.117, Z + 0.012)) @ Matrix.Diagonal((0.024, 0.017, 0.005, 1)))

# the round tray on the floor beside it, red inside, black rim
RX = 0.62
hk.vessel('trayRed', [(0.2, 0.0), (0.205, 0.006), (0.21, 0.03)], 0.006, RX, 0.0, 0.0, seg=56)
hk.ring_band('black', 0.212, 0.01, 0.026, 0.002, RX, 0, seg=56)
hk.vessel('ware', [(0.04, 0.0), (0.06, 0.02), (0.08, 0.07), (0.07, 0.12), (0.045, 0.14), (0.04, 0.16), (0.048, 0.175)], 0.004, RX - 0.05, 0.02, 0.012, seg=36)
hk.vessel('bowlBlack', [(0.03, 0.0), (0.035, 0.005), (0.05, 0.025), (0.058, 0.05)], 0.004, RX + 0.09, -0.06, 0.012, seg=32)

M = {}
hk.lacquer(M, 'black', (0.018, 0.014, 0.012))
hk.lacquer(M, 'red', (0.36, 0.05, 0.025))
hk.lacquer(M, 'trayRed', (0.33, 0.045, 0.022))
nt, b = hk.lacquer(M, 'bowlBlack', (0.018, 0.014, 0.012))
# red inside: the inside faces point toward the bowl's axis
geo = nt.nodes.new('ShaderNodeNewGeometry')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
bkit.link(nt, geo.outputs['Normal'], sep.inputs[0])
up = bkit.math_node(nt, 'GREATER_THAN', sep.outputs['Z'], 0.35)
bkit.link(nt, bkit.mix_rgb(nt, up, b.inputs['Base Color'].links[0].from_socket, (0.36, 0.05, 0.025)), b.inputs['Base Color'])
hk.clay(M, 'ware', 'grey', ash=0.3)
hk.bronze(M, 'bronze', patina=0.25)
nt, b = bkit.make(M, 'rice', 0.85)
bkit.link(nt, bkit.ramp(nt, bkit.noise(nt, 300, 3, bkit.coord(nt)), [(0.4, (0.62, 0.6, 0.54)), (0.6, (0.8, 0.78, 0.72))]), b.inputs['Base Color'])

VIEWS = (((0.5, -1.15, 0.85), (0.2, 0, 0.18), 40), ((-0.25, -0.6, 0.55), (-0.05, 0, 0.28), 40), ((0.3, 0.0, 1.3), (0.25, 0, 0.2), 40))
bkit.finish(OUT, M, {'black': 0.5, 'red': 0.125, 'trayRed': 0.25, 'bowlBlack': 0.25, 'ware': 0.5, 'bronze': 0.125, 'rice': 0.06}, tex=1024, preview=PREVIEW,
            quick=QUICK, views=VIEWS, ao_distance=0.06, ground=0.0, bevels={'black': 0.003, 'red': 0.002})
