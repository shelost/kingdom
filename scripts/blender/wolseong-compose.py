"""
Wolseong put together the way the manifest tells the stage to: the ground glb at the origin, the gate
pavilions on the three gate floors, turned to face out. Renders the site previews and checks the
placement instructions in scripts/blender/manifest/scenes.json are the ones that work.

    ~/blender/blender -b --python scripts/blender/wolseong-compose.py -- --data /tmp/scenes --preview /tmp/scenes/wolseong.png [--year 680]
"""
import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenekit as sk  # noqa: E402

OUT, opt, ARGV = sk.args()
DATA = opt('--data', '/tmp/scenes')
PREVIEW = opt('--preview', '/tmp/scenes/wolseong.png')
YEAR = int(opt('--year', '680'))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MAN = json.load(open(os.path.join(ROOT, 'scripts/blender/manifest/scenes.json')))

sk.reset()


def load(glb):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'static', glb.lstrip('/')))
    return [o for o in bpy.data.objects if o not in before]


def in_year(o):
    era = o.get('era')
    if not era:
        return True
    era = dict(era)
    return (era.get('from') is None or YEAR >= era['from']) and (era.get('to') is None or YEAR < era['to'])


for entry in MAN:
    if entry.get('site') != 'moon':
        continue
    for place in entry.get('place', [{'at': [0, 0, 0], 'yaw': 0}]):
        objs = load(entry['glb'])
        tops = [o for o in objs if o.parent is None]
        x, y, z = place['at']
        for o in tops:
            # the stage's (x, y, z) with +z south is Blender (x, -z, y); a turn about the stage's +y is one about Blender's +Z
            o.location = (x, -z, y)
            o.rotation_mode = 'XYZ'
            o.rotation_euler = (0, 0, place.get('yaw', 0))  # the importer already turns glTF's Y-up into Z-up
        for o in objs:
            if not in_year(o):
                o.hide_render = True

views = [
    ((560, -900, 470), (-10, 10, 0), 32),
    ((-480, -260, 26), (-438, -128, 8), 30),   # the west gate from outside, across the river flat
    ((332, 175, 14), (290, 153, 8), 28),       # the east gate from the stone moat side
    ((-140, 40, 60), (120, -40, 6), 26),       # inside the crescent, looking east along the spine
]
if os.environ.get('SCENE_VIEWS'):
    views = json.loads(os.environ['SCENE_VIEWS'])
sk.preview(PREVIEW, views, res=(1600, 900), samples=40)
