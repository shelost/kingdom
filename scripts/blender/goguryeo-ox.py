"""
The native ox (한우) on its own, for byres and fields: the ox of scripts/blender/ox-cart.py without the cart,
the yoke or the ropes. It runs that script unchanged and keeps only the ox's own parts, so the two never
drift apart.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-ox.py -- \
        static/models/sites/goguryeo-ox.glb [--preview <png>] [--quick]

RECORD: the byre of Anak Tomb no. 3 (357) holds three cattle, black, yellow and brindled, at a trough.
The coat here is the ox-cart's yellow-brown. Z up, the ox faces -Y; origin on the ground under its middle.
"""
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit  # noqa: E402
import vkit  # noqa: E402

KEEP = ('ox', 'horn', 'eye')
_finish = vkit.finish


def finish(out, M, sizes, thin=(), solid=(), shells=(), **kw):
    for k in list(bkit.PARTS):
        if k not in KEEP:
            bkit.PARTS[k].bm.free()
            del bkit.PARTS[k]
    for k in list(M):
        if k not in KEEP:
            del M[k]
    # bring the ox to the origin: the middle of its footprint
    vs = [v for k in KEEP if k in bkit.PARTS for v in bkit.PARTS[k].bm.verts]
    cx = (min(v.co.x for v in vs) + max(v.co.x for v in vs)) / 2
    cy = (min(v.co.y for v in vs) + max(v.co.y for v in vs)) / 2
    z0 = min(v.co.z for v in vs)
    for v in vs:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= z0
    kw['views'] = (((2.6, -3.4, 1.6), (0, 0, 0.8), 40), ((-3.0, 1.2, 1.3), (0, 0, 0.8), 40))
    kw.pop('bevels', None)
    return _finish(out, M, {k: v for k, v in sizes.items() if k in KEEP}, thin=tuple(t for t in thin if t in KEEP), **kw)


vkit.finish = finish
runpy.run_path(os.path.join(HERE, 'ox-cart.py'), run_name='__main__')
