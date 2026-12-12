"""
Sabi (Buyeo), the royal palace's great hall: the hall the stage raises in code at the head of the front court
(src/lib/stage/build/sabi.ts, palace(): hall(b, at(x, yf, -30), { bays: [4.6, 4.8, 5, 5.6, 5, 4.8, 4.6],
depth: [4.2, 5, 5, 4.2], colH: 5.8, base: 2, tiers: 2, steps: ['s', 'e', 'w'], roof: { chimi: true } })),
made in Blender at the same footprint so it can stand in for the code's box.

    ~/blender/blender -b --python scripts/blender/sabi-hall.py -- static/models/scenes/sabi-hall.glb \
        [--preview <png>] [--quick] [--size 2048]

RECORD
- Gwanbuk-ri, Buyeo (부여 관북리 유적), the palace site below Busosan: a large building of seven bays by four,
  about 35 × 18.5 m, raised on a two-tier platform; in the same palace quarter and at Baekje temples of
  Sabi (Gunsu-ri, Jeongnimsa) platforms faced with roof tiles laid flat in courses (와적기단), a Baekje form.
- Baekje lotus end tiles of eight broad petals; grey tiles; chimi (the Wanggungni chimi is about 1 m tall).
READING
- Lower tier faced with stacked tiles, upper tier frame-type dressed stone (the two Baekje facings in one);
  round foundation stones; swelling red columns; one-step bracket sets with inverted-V struts (as Goguryeo
  murals and the Japanese halls built by Baekje carpenters); a hip-and-gable roof; three doors in the middle
  bays of the front, bar-lattice windows in the bays either side, a door in each end wall for the side stairs.
INVENTION
- The roof's height and overhang, the timber sizes, the colours.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import scenehall as hk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

BAYS = [4.6, 4.8, 5, 5.6, 5, 4.8, 4.6]
DEPTH = [4.2, 5, 5, 4.2]
front = ['window', 'window', 'doors', 'doors', 'doors', 'window', 'window']
side = ['wall', 'doors', 'doors', 'wall']
dims = hk.hall(BAYS, DEPTH, colh=5.8, base=2.0, tiers=2, platform=('tile', 'frame'), steps_on='sew',
               faces={'s': front, 'n': ['wall', 'wall', 'wall', 'doors', 'wall', 'wall', 'wall'], 'e': side, 'w': side},
               col_r=0.37, inner_cols=False, roof_kw={'over': 2.4, 'chimi_h': 1.3, 'rh': 6.4})
print('[sabi-hall]', dims)
M = hk.materials('baekje')
bkit.finish(OUT, M, hk.SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=1.2, bevels=hk.BEVELS,
            views=(((-34, -44, 9), (0, 0, 7), 30), ((-9, -26, 3.2), (0, -8, 5), 24), ((40, 34, 22), (0, 0, 7), 32)))
