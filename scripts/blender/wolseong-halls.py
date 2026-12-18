"""
Wolseong's palace halls: one glb per distinct hall the walk raises (src/lib/walk/layout.ts HALLS, officeHalls,
GUARDHOUSE), made with the walkhall kit at the code's exact measures. The specs come from
scripts/blender/dump-wolseong.mjs (plan.hallVariants), keyed by the id src/lib/walk/hallGlb.ts gives.

    node scripts/blender/dump-wolseong.mjs /tmp/scenes
    Blender -b --python scripts/blender/wolseong-halls.py -- static/models/scenes/<id>.glb --hall <id> \
        [--data /tmp/scenes] [--preview <png>] [--quick] [--size 1024]

RECORD / READING / INVENTION: see walkhall.py; per hall:
- Jowonjeon (조원전): recorded (Samguk Sagi, Jindeok 5, 651: the New Year greetings received in Jowonjeon); its
  site, plan and size are not known, so the nine-by-four plan is ours (the code's).
- The scribes' office: the plan of an excavated building in the middle of the crescent (12 × 2 bays, 28 × 7.1 m,
  8th century and later), set a century early.
- Every other hall (the inner palace, the side halls, storehouse, kitchen, offices, court gates, guard house,
  the pavilion at Ongmunji): placed and invented, Silla building language as in walkhall.py.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import walkhall as wh  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:]
opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d  # noqa: E731
HALL = opt('--hall')
DATA = opt('--data', '/tmp/scenes')
plan = json.load(open(os.path.join(DATA, 'wolseong-plan.json')))
spec = plan['hallVariants'][HALL]

bkit.reset()
dims = wh.hall(spec, detail=1.0 if spec.get('rank') == 'royal' else 0.8)
print(f'[wolseong-halls] {HALL}', {k: round(v, 3) for k, v in dims.items() if not callable(v)})
M = wh.materials()
print('[wolseong-halls] faces', {k: len(v.bm.faces) for k, v in bkit.PARTS.items()})
r = max(dims['pw'], dims['pd'])
h = dims['ridge']
views = (((-0.75 * r, -1.25 * r, 0.45 * r + 2), (0, 0, h * 0.45), 30),
         ((0.3 * r, -0.55 * r, 1.7), (0, 0, h * 0.5), 32),
         ((0.95 * r, 0.9 * r, 0.7 * r + 3), (0, 0, h * 0.4), 30))
if os.environ.get('HALL_VIEWS'):
    views = json.loads(os.environ['HALL_VIEWS'])
objs = bkit.finish(OUT, M, wh.SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=1.2, bevels=wh.BEVELS, views=views)
import bpy  # noqa: E402
dg = bpy.context.evaluated_depsgraph_get()
print('[wolseong-halls] triangles', sum(sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
