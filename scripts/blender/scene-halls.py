"""
The palace halls of a site, each made in Blender to the very spec the stage's hall() is called with, so the
stage can stand the model where the code would have built (src/lib/stage/build/kit.ts: hall() looks its
spec's key up in src/lib/stage/build/hallModels.json and, if listed, places /models/scenes/halls/<key>.glb
in the hall's own frame instead of pushing its boxes).

    node scripts/blender/dump-halls.cjs http://localhost:5199 /tmp/scenes/halls/specs.json moon sabi
    ~/blender/blender -b --python scripts/blender/scene-halls.py -- --specs /tmp/scenes/halls/specs.json \
        --key hall-3c81f015 [--preview <png>] [--quick] [--size 1024] [--list]

One hall a run (--key); --list prints the keys this script can make. The glb goes to
static/models/scenes/halls/<key>.glb and the key is added to hallModels.json once it is written.

The frame is the code hall's: origin at the middle of the platform's foot, the front toward the stage's +z
(Blender -Y), the platform W + 2 pad by D + 2 pad, the ridge at the code's height (labels stand on it).

RECORD / READING / INVENTION: as scripts/blender/scenehall.py (frame-type stone platforms, round foundation
stones, swelling red columns, one-step brackets with inverted-V struts, hip-and-gable tiled roofs, chimi on
the halls the code crowns with them). READING here: a hall the code gives doors across its whole front has
them in its middle bays and bar windows in the bays at either end when it is five bays or wider.
Not yet made (the code's version stays): upper storeys (base 0), roofless lower storeys, raised floors on
posts, and hip, gable, pyramid or thatched roofs.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit  # noqa: E402
import scenehall as hk  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d=None: ARGV[ARGV.index(k) + 1] if k in ARGV else d  # noqa: E731
SPECS = json.load(open(opt('--specs')))
ROOT = os.path.dirname(os.path.dirname(HERE))
INDEX = os.path.join(ROOT, 'src/lib/stage/build/hallModels.json')


def can_make(s):
    roof = s.get('roof', {})
    if roof is False or s.get('posts') or not s.get('base', 1):
        return False
    return roof.get('kind', 'hipgable') == 'hipgable' and 'tile' not in roof and 'tint' not in roof


if '--list' in ARGV:
    for k, v in SPECS.items():
        if can_make(v['spec']):
            print('KEY', k, ','.join(v['sites']))
    sys.exit(0)

KEY = opt('--key')
s = SPECS[KEY]['spec']
style = 'baekje' if SPECS[KEY]['sites'] == ['sabi'] else 'silla'
bays, depth = s['bays'], s['depth']
W, D = sum(bays), sum(depth)
r = s.get('r') or min(0.5, max(0.19, min(bays + depth) * 0.088))
base = s.get('base', 1)
pad = s.get('pad') or max(1.1, r * 4)
roof = s.get('roof', {})
bk = s.get('bracket') or min(1.8, max(0.55, s['colH'] * 0.2))
over = roof.get('over') or min(4.6, max(1.3, D * 0.2 + 0.7))
h = roof.get('h') or D * 0.4 + 1.3
kind = {'doors': 'doors', 'wall': 'wall', 'open': 'open', 'windows': 'window', 'red': 'wall'}
front, back, sides = kind[s.get('front', 'doors')], kind[s.get('back', 'wall')], kind[s.get('sides', 'wall')]


def row(k, n):
    if k == 'doors' and n >= 5:
        return ['window'] + ['doors'] * (n - 2) + ['window']
    return [k] * n


big = bool(roof.get('chimi'))
bkit.reset()
dims = hk.hall(bays, depth, colh=s['colH'], base=base, tiers=s.get('tiers', 1), platform='frame',
               steps_on=''.join(s.get('steps', ['s'])), margin=(pad + 0.12, pad + 0.12), col_r=r,
               inner_cols='open' in (front, back, sides) and 'gateLine' not in s, gate_line=s.get('gateLine'), rail=bool(s.get('rail')),
               faces={'s': row(front, len(bays)), 'n': row(back, len(bays)), 'e': row(sides, len(depth)), 'w': row(sides, len(depth))},
               roof_kw={'over': over, 'rh': h + 0.64 + bk - 1.18, 'chimi_h': (0.8 + 0.012 * W) if big else 0.28,
                        'tp': 0.3 if big else 0.36, 'seg': 0.9 if big else 1.3})
print('[scene-halls]', KEY, style, dims)
M = hk.materials(style)
out = os.path.join(ROOT, 'static/models/scenes/halls', KEY + '.glb')
os.makedirs(os.path.dirname(out), exist_ok=True)
far = max(W, D) * 1.25 + 14
bkit.finish(out, M, hk.SIZES, tex=int(opt('--size', 1024)), preview=opt('--preview'), quick='--quick' in ARGV, ao_distance=1.2, bevels=hk.BEVELS,
            views=(((-far * 0.7, -far, dims['ridge'] * 0.7), (0, 0, dims['ridge'] * 0.45), 30),))
if '--quick' not in ARGV and os.path.exists(out):
    keys = set(json.load(open(INDEX)))
    keys.add(KEY)
    json.dump(sorted(keys), open(INDEX, 'w'), indent='\t')
    open(INDEX, 'a').write('\n')
    print('[scene-halls] wrote', out, os.path.getsize(out) // 1024, 'KB')
