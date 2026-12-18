"""
The bricks of the Gongju royal tombs, two glbs named by the output:

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-gongju-bricks.py -- \
        static/models/props/<muryeong-bricks|gongju-inscribed-bricks>.glb [--preview <png>] [--quick]

muryeong-bricks: the patterned bricks of King Muryeong's tomb (buried 525, opened 1971; Gongju National
  Museum): a stack of three laid flat, their long faces out (a lotus in a diagonal lattice, the plain
  lattice); beside it two bricks of the upright course, whose ends each carry half a lotus with
  honeysuckle, so that the two side by side make one flower; and a wedge brick of the vault.
gongju-inscribed-bricks: the coin-pattern brick (전문전, wuzhu coins in a row), with which Songsan-ri tomb 6
  is built and part of Muryeong's sealing wall; the brick from the blocking of tomb 6 cut with 梁官瓦爲師矣
  (read "made after the tiles of the Liang official [workshop]"; the reading is disputed); the sealing
  brick of Muryeong's tomb incised ...士壬辰年作 ("made in the year imjin", 512), its front lost; and the
  vault bricks moulded on their ends with 中方 and 大方 (tomb 6 and Muryeong's; the same come from the
  Jeongdong-ri kiln in Buyeo).

RECORD: more than 28 kinds of brick in Muryeong's tomb; lotus or honeysuckle-lotus on the short faces,
  lotus in a diagonal lattice or the plain lattice on the long faces; the walls laid in courses of flat
  bricks with an upright course between; the words and where they were found (Encyclopedia of Korean
  Culture, E0077875, E0022822). Tomb 6's chamber 3.7 x 2.24 m, of coin-pattern bricks.
READING: the brick's size (taken as 33 x 16 x 4.5 cm; no measured figure was found published online; tomb
  6's bricks are said to match Muryeong's in size, clay and firing); the drawing of each pattern; how many
  coins to a face; the face that carries each inscription and its hand.
INVENTION: none intended.

Z is up; the bricks stand on z = 0, their patterned faces to -Y, in a row along X.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
WHICH = os.path.splitext(os.path.basename(OUT))[0]
bkit.reset()

L, Wb, T = 0.33, 0.16, 0.045
GREY = (0.24, 0.24, 0.23)
M = {}
J = 0.003     # the joint

if WHICH == 'muryeong-bricks':
    # the stack: lotus-lattice, lattice, lotus-lattice, each a little offset as laid
    for k, (pic, dx) in enumerate((('muryeong-long', 0.0), ('muryeong-lattice', 0.03), ('muryeong-long', -0.015))):
        nm = 'mr-' + pic.split('-')[1] + ('' if k != 2 else '-2')
        bt.brick(nm, (-0.24 + dx, Wb / 2, T / 2 + k * (T + J)), (L, Wb, T))
        bt.clay(M, nm, height=bt.image_of(nm, bt.load(pic), r=3), strength=0.8, base=GREY, dust=0.7)
    # the upright pair: each brick on its side, its end to the front; the second the first's mirror
    end = bt.load('muryeong-end')
    for k, sx in enumerate((-1, 1)):
        nm = f'mr-end-{k}'
        uvf = (lambda s, t: (s, t)) if sx < 0 else (lambda s, t: (1 - s, t))
        bt.brick(nm, (0.08 + sx * (T + J) / 2, L / 2, Wb / 2), (T, L, Wb), uvf=uvf)
        bt.clay(M, nm, height=bt.image_of(nm, end, r=3), strength=0.8, base=GREY, dust=0.7)
    # the wedge brick of the vault, lying, its end to the front: thicker on one long edge than the other
    import bmesh  # noqa: E402
    p = bkit.part('mr-wedge')
    bm = p.bm
    x0, t0, t1 = 0.3, 0.05, 0.035
    prof = [(-Wb / 2, 0), (Wb / 2, 0), (Wb / 2, t1), (-Wb / 2, t0)]
    fr = [bm.verts.new((x0 + x, 0.0, z)) for x, z in prof]
    bk = [bm.verts.new((x0 + x, L, z)) for x, z in prof]
    bm.faces.new(fr)
    bm.faces.new(list(reversed(bk)))
    for i in range(4):
        bm.faces.new((fr[i], bk[i], bk[(i + 1) % 4], fr[(i + 1) % 4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bt.clay(M, 'mr-wedge', base=GREY)
    cx = 0.03
else:
    def cut(nm, pic, centre, size, uvf=None, edges=None):
        bt.brick(nm, centre, size, uvf=uvf, edges=edges)
        bt.clay(M, nm, height=bt.image_of(nm, bt.load(pic), r=3), strength=0.9, base=GREY, dust=0.8)
    # coin-pattern brick lying, its long face out
    cut('gj-coin', 'coin-brick', (-0.42, Wb / 2, T / 2), (L, Wb, T))
    # 梁官瓦爲師矣: standing on its long edge, the broad face out; the words in a line along the middle
    band = lambda s, t: (s, (t - 0.5) * (Wb / L) * 4 + 0.5)
    cut('gj-liangguan', 'brick-liangguan', (-0.04, T / 2, Wb / 2), (L, T, Wb), uvf=band)
    # ...士壬辰年作: the same, its front (left) third broken away
    frag = 0.22
    band2 = lambda s, t: (1 - frag / L + s * frag / L, (t - 0.5) * (Wb / L) * 4 + 0.5)
    cut('gj-imjin', 'brick-imjin', (0.27, T / 2, Wb / 2), (frag, T, Wb), uvf=band2, edges={'l': (4.0, 0.12)})
    # 中方 and 大方 on the ends of two vault bricks lying with their length along Y
    cut('gj-jungbang', 'brick-jungbang', (0.47, L / 2, T / 2), (Wb, L, T))
    cut('gj-daebang', 'brick-daebang', (0.47, L / 2, T * 1.5 + J), (Wb, L, T))
    cx = 0.0

VIEWS = ((((cx + 0.35, -0.9, 0.45), (cx, 0.05, 0.06), 40)), ((cx, -0.75, 0.1), (cx, 0.05, 0.07), 45), ((cx + 0.25, -0.35, 0.12), (cx + 0.2, 0.05, 0.06), 45))
bkit.finish(OUT, M, {n: 0.5 for n in M}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0, pbr=True, pbr_scale=1.0)
