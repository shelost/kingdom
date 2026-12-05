"""Measure a standing sculpt for rigging: cross-sections by height, and the head's landmarks.

    Blender -b --python scripts/blender/measure-sculpt.py -- <in.obj> <out-prefix>
"""
import bpy, sys, math, numpy as np
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=src)
o = [x for x in bpy.context.scene.objects if x.type == 'MESH'][0]
n = len(o.data.vertices)
co = np.empty(n * 3); o.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
co = co @ np.array(o.matrix_world)[:3, :3].T
# figure space: x his left, y up, z forward (he faces -Y in Blender)
P = np.stack([-co[:, 0], co[:, 2], -co[:, 1]], 1)
H = P[:, 1].max()
print("HEIGHT", H)
for y in np.arange(0.02, 1.0, 0.025) * H:
    s = P[np.abs(P[:, 1] - y) < 0.004]
    if len(s) == 0: continue
    xs = np.sort(s[:, 0])
    # gaps along x: separate limbs
    gaps = np.where(np.diff(xs) > 0.012)[0]
    runs = []; a = 0
    for g in list(gaps) + [len(xs) - 1]:
        runs.append((xs[a], xs[g])); a = g + 1
    print("y %.3f (%.2f) " % (y, y / H) + " ".join("[%.3f %.3f]" % r for r in runs) + "  z %.3f..%.3f" % (s[:, 2].min(), s[:, 2].max()))
# the face: the most forward point of the head (nose tip)
head = P[P[:, 1] > H * 0.8]
i = np.argmax(head[:, 2]); print("NOSE", head[i])
