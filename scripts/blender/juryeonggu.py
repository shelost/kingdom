"""
Juryeonggu (주령구, 酒令具), Silla's fourteen-sided drinking die from Wolji, with its fourteen forfeits.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/juryeonggu.py -- \
        static/models/props/juryeonggu.glb [--preview <png>] [--quick]

RECORD: found in 1975 in the mud of Wolji (Anapji), the pond of the Silla palace at Gyeongju; a die of oak
with six square faces and eight six-sided faces, cut so that the faces are near equal in area and each
comes up about as often. On each face a forfeit for the drinker who broke the rules of the feast:
  禁聲作舞 dance without a sound          衆人打鼻 let everyone flick your nose
  飮盡大笑 drain the cup and laugh aloud  三盞一去 three cups at one go
  有犯空過 sit still whatever they do      自唱自飮 sing alone and drink alone
  曲臂則盡 arms linked, drain it           弄面孔過 sit still while your face is played with
  任意請歌 call on anyone to sing          月鏡一曲 sing "Wolgyeong", the moon mirror
  空詠詩過 recite a poem                   兩盞則放 two cups and you are let off
  醜物莫放 hold still under the dirty thing 自唱怪來晩 sing "Goeraeman" yourself
The original burned in a drying oven during conservation; it had been measured and photographed first,
and the copy in the Gyeongju National Museum was made from those records.
READING: its size (about 4.8 cm; to confirm against the report); which forfeit sits on which face and the
arrangement of the characters on each (here in two columns, read right to left); the oak shown new.
INVENTION: none intended.

Z is up; the die rests on a square face at z = 0, centred on the origin.
"""
import math
import os
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import link, math_node, ramp, noise, coord, mix_rgb  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()

FORFEITS = ['禁聲作舞', '衆人打鼻', '飮盡大笑', '三盞一去', '有犯空過', '自唱自飮', '曲臂則盡',
            '弄面孔過', '任意請歌', '月鏡一曲', '空詠詩過', '兩盞則放', '醜物莫放', '自唱怪來晩']
FONT = '/System/Library/Fonts/Supplemental/AppleMyungjo.ttf'
CELLS = 4              # the atlas is 4 x 4 cells; 14 used
# the lettering is set and rendered to a picture first, in the scratch folder (PROP_SCRATCH) or beside the output
ATLAS = os.path.join(os.environ.get('PROP_SCRATCH') or os.path.dirname(os.path.abspath(OUT)), 'juryeonggu-atlas.png')


def render_atlas(path, px=1024):
    """Set each forfeit in two vertical columns (right column first), one per cell, and render the sheet."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    font = bpy.data.fonts.load(FONT)
    mat = bpy.data.materials.new('ink')
    mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0, 0, 0, 1)
    mat.diffuse_color = (0, 0, 0, 1)
    for k, text in enumerate(FORFEITS):
        cx, cy = k % CELLS + 0.5, CELLS - 1 - k // CELLS + 0.5
        cols = [text[:2], text[2:]] if len(text) == 4 else [text[:3], text[3:]]
        for ci, col in enumerate(cols):
            for ri, ch in enumerate(col):
                cu = bpy.data.curves.new(f't{k}{ci}{ri}', 'FONT')
                cu.body = ch
                cu.font = font
                cu.size = 0.27
                cu.align_x = 'CENTER'
                cu.align_y = 'CENTER'
                ob = bpy.data.objects.new(cu.name, cu)
                n = len(col)
                ob.location = (cx + (0.15 if ci == 0 else -0.15), cy + (n - 1) / 2 * 0.29 - ri * 0.29, 0)
                ob.data.materials.append(mat)
                sc.collection.objects.link(ob)
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = CELLS
    co = bpy.data.objects.new('c', cam)
    co.location = (CELLS / 2, CELLS / 2, 5)
    sc.collection.objects.link(co)
    sc.camera = co
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'FLAT'
    sc.display.shading.color_type = 'MATERIAL'
    sc.world = bpy.data.worlds.new('w')
    sc.world.color = (1, 1, 1)
    sc.display.shading.background_type = 'WORLD' if hasattr(sc.display.shading, 'background_type') else 'THEME'
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = sc.render.resolution_y = px
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


render_atlas(ATLAS)
bkit.reset()

# --- the solid: an octahedron |x|+|y|+|z| <= C cut by the cube |x|,|y|,|z| <= A, sized so the squares and
# the hexagons have the same area
C = 1.0
D = math.sqrt(0.866 / (2 + 2.598))
A = C - D
S = 0.048 / (2 * A)             # 4.8 cm across the square faces
pts = []
for ax in range(3):
    for sa in (-1, 1):
        for sd in (-1, 1):
            for bx in range(3):
                if bx == ax:
                    continue
                p = [0.0, 0.0, 0.0]
                p[ax] = sa * A
                p[bx] = sd * D
                pts.append(tuple(p))
pts = sorted(set(pts))
p = bkit.part('die')
bm = p.bm
vs = [bm.verts.new(Vector(q) * S + Vector((0, 0, A * S))) for q in pts]
bmesh.ops.convex_hull(bm, input=vs)
bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts[:], edges=bm.edges[:])
bm.faces.ensure_lookup_table()
print('[juryeonggu] faces', len(bm.faces), [len(f.verts) for f in bm.faces])
# each face gets its own cell of the atlas: square faces read with a side level, hexagons with their top
# side level as the die is held
uv = p.uv
order = sorted(bm.faces, key=lambda f: (-f.normal.z, math.atan2(f.normal.y, f.normal.x)))
for k, f in enumerate(order):
    n = f.normal
    up = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((0, 1, 0))
    xa = up.cross(n).normalized()
    ya = n.cross(xa).normalized()
    if abs(n.z) > 0.9 and n.z < 0:
        xa = -xa
    cen = f.calc_center_median()
    loc = [((l.vert.co - cen).dot(xa), (l.vert.co - cen).dot(ya)) for l in f.loops]
    ext = max(max(abs(a), abs(b)) for a, b in loc) * 2.0
    cx, cy = k % CELLS + 0.5, CELLS - 1 - k // CELLS + 0.5
    for l, (a, b) in zip(f.loops, loc):
        l[uv].uv = ((cx + a / ext * 0.98) / CELLS, (cy + b / ext * 0.98) / CELLS)

M = {}
nt, b = bkit.make(M, 'die', 0.7)
c = coord(nt)
g = noise(nt, 2.0, 9, bkit.scaled(nt, c, 300, 300, 18), 0.62)
wood = ramp(nt, g, [(0.3, (0.24, 0.15, 0.08)), (0.7, (0.38, 0.26, 0.15))])
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(ATLAS)
tex.extension = 'EXTEND'
link(nt, bkit.piece_uv(nt, 'UVMap'), tex.inputs['Vector'])
sep = nt.nodes.new('ShaderNodeSeparateColor')
link(nt, tex.outputs['Color'], sep.inputs['Color'])
ink = math_node(nt, 'LESS_THAN', sep.outputs['Red'], 0.5)
col = mix_rgb(nt, math_node(nt, 'MULTIPLY', ink, 0.92), wood, (0.03, 0.02, 0.012))
col = mix_rgb(nt, math_node(nt, 'MULTIPLY', bkit.edge_mask(nt, 0.002), 0.4), col, (0.46, 0.33, 0.2))
link(nt, col, b.inputs['Base Color'])

VIEWS = (((0.09, -0.12, 0.1), (0, 0, 0.024), 50), ((-0.12, -0.06, 0.05), (0, 0, 0.024), 50), ((0.0, -0.02, 0.16), (0, 0, 0.024), 50))
bkit.finish(OUT, M, {'die': 1.0}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.004, ground=0.0,
            bevels={'die': 0.0012}, keep_uv=('die',))
