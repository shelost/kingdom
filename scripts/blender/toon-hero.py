"""
A hero for the stage in the house's manhwa style: a MakeHuman body shaped toward the drawn face, the 52 ARKit
face shapes on it (so the face can blink, scowl, speak), solid toon hair, and his clothes from the canon. The
browser draws him with toon shading and an ink outline (src/lib/stage/toon.ts); here the materials are flat
colours and two small generated patterns.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/toon-hero.py -- \
        [static/models/people/gyebek.glb] [--preview <png>] [--rest]

Needs MPFB (extensions.blender.org, GPL-3), MakeHuman's system assets (CC0) and the faceunits01 pack
(ARKit-style face units by Mika Suominen, CC0) in MPFB's user data folder.

Gyebek, after visual-canon.json and /ch_gyebek.png: lean and hard, sun-dark, black hair in a high topknot with
loose strands over the brow, a heavy scowl, narrow dark eyes, clean-shaven; ochre jacket and trousers, a crimson
scarf knotted at the chest, a crimson sash, forearms wrapped in dark cloth, and over it the slate lamellar of
the portrait (cuirass, shoulder guards, a skirt of plates).

RECORD: lamellar (small iron plates laced in rows) is excavated across the Three Kingdoms, Baekje included;
the topknot is men's hair in the murals.
READING: the cut of the cuirass and its skirt follows the Goguryeo murals and Gaya finds, as no Baekje
suit survives whole.
INVENTION: the face, every colour, the scarf and sash, the wraps: the canon's, not the record's.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhkit import (C, clear, activate, bone_weights, dominant, new_mat, garment, COVERED, hide_covered,  # noqa: E402
                   set_weights, turned, section, bone_head, bone_tail, lump, aim, export)

from bl_ext.blender_org.mpfb.services.humanservice import HumanService  # noqa: E402
from bl_ext.blender_org.mpfb.services.faceservice import FaceService, ARKIT_FACEUNITS  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
pos = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or not argv[i - 1].startswith('--'))]
OUT = pos[0] if pos else 'static/models/people/gyebek.glb'
opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
PREVIEW = opt('--preview')

MPFB = os.path.dirname(sys.modules['bl_ext.blender_org.mpfb'].__file__)

HERO = dict(
    pheno=dict(gender=1.0, age=0.45, muscle=0.8, weight=0.4, height=0.72, proportions=1.0),
    # a manhwa hero's face: square jaw and strong chin, high cheekbones, narrow eyes under a low, heavy,
    # angled brow, a straight narrow nose, a firm mouth
    face={'head-square': 0.6, 'chin-bones-incr': 0.5, 'chin-prominent-incr': 0.3, 'chin-width-incr': 0.2,
          'chin-height-incr': 0.15, 'cheek-bones-incr': 0.5, 'cheek-volume-decr': 0.4,
          'eye-height2-decr': 0.55, 'eye-height1-decr': 0.3, 'eye-eyefold-angle-up': 0.4, 'eye-trans-down': 0.1,
          'eyebrows-trans-down': 0.45, 'eyebrows-angle-down': 0.5, 'eyebrows-trans-forward': 0.4,
          'nose-scale-horiz-decr': 0.25, 'nose-point-width-decr': 0.35, 'nose-greek-incr': 0.2,
          'mouth-scale-horiz-decr': 0.1, 'mouth-lowerlip-volume-decr': 0.3, 'mouth-upperlip-volume-decr': 0.3,
          'neck-scale-horiz-incr': 0.35, 'neck-scale-depth-incr': 0.2},
    skin='#bf8a5f', hair='#14151b', jacket='#b47a2e', trousers='#8c5d24', crimson='#a3241f',
    plate='#36424d', lace='#11161b', wrap='#4a3527', boots='#1b1714')


def resolve_targets(face):
    """Modifier names to MPFB target stack entries, splitting the sided ones into left and right."""
    import json
    groups = json.load(open(os.path.join(MPFB, 'data', 'targets', 'target.json')))
    names = {}
    for g in groups.values():
        for c in g['categories']:
            for t in c['targets']:
                names[t] = True
    out = []
    for k, v in face.items():
        if k in names:
            out.append({'target': k, 'value': v})
        elif f'l-{k}' in names:
            out += [{'target': f'l-{k}', 'value': v}, {'target': f'r-{k}', 'value': v}]
        else:
            print('[hero] no such target', k)
    return out


def make_human(name, spec):
    info = HumanService._create_default_human_info_dict()
    info['phenotype'].update(spec['pheno'])
    info['phenotype']['race'] = {'asian': 1.0, 'caucasian': 0.0, 'african': 0.0}
    info['targets'] = resolve_targets(spec['face'])
    info.update({'name': name, 'rig': 'game_engine', 'eyes': 'high-poly.mhclo', 'eyebrows': 'eyebrow001.mhclo',
                 'eyelashes': '', 'hair': '', 'skin_material_type': 'NONE', 'eyes_material_type': 'MAKESKIN',
                 'eyes_material_settings': {}})
    st = HumanService.get_default_deserialization_settings()
    st['subdiv_levels'] = 0
    body = HumanService.deserialize_from_dict(info, st)
    FaceService.load_targets(body, load_microsoft_visemes=False, load_meta_visemes=False, load_arkit_faceunits=True)
    FaceService.interpolate_targets(body)
    return body.parent, body


FACE_KEYS = set(ARKIT_FACEUNITS)


def bake_keep_face(obj):
    """Bake the body's shaping shape keys into its rest shape and keep the 52 face shapes, relative to it."""
    if not obj.data.shape_keys:
        return
    keys = obj.data.shape_keys.key_blocks
    n = len(obj.data.vertices)

    def co(kb):
        a = np.empty(n * 3, np.float32)
        kb.data.foreach_get('co', a)
        return a

    basis = co(keys[0])
    final = basis.copy()
    for kb in keys[1:]:
        if kb.name not in FACE_KEYS and kb.value:
            final += kb.value * (co(kb) - co(kb.relative_key))
    deltas = {kb.name: co(kb) - basis for kb in keys[1:] if kb.name in FACE_KEYS}
    for kb in list(keys)[1:]:
        if kb.name not in FACE_KEYS:
            obj.shape_key_remove(kb)
    keys = obj.data.shape_keys.key_blocks
    keys[0].data.foreach_set('co', final)
    obj.data.vertices.foreach_set('co', final)
    for name, d in deltas.items():
        keys[name].data.foreach_set('co', final + d)
        keys[name].value = 0.0
    obj.data.update()
    print(f'[hero] {obj.name}: {len(deltas)} face shapes kept')


def clean_body(body):
    """Drop MakeHuman's helper geometry; the face shapes survive (bmesh carries shape keys through)."""
    for m in list(body.modifiers):
        if m.type == 'MASK':
            body.modifiers.remove(m)
    gi = body.vertex_groups['body'].index
    bm = bmesh.new()
    bm.from_mesh(body.data)
    dl = bm.verts.layers.deform.active
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[dl].get(gi, 0.0) < 0.5], context='VERTS')
    bm.to_mesh(body.data)
    bm.free()
    bones = set(body.parent.data.bones.keys())
    for g in list(body.vertex_groups):
        if g.name not in bones:
            body.vertex_groups.remove(g)


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def pattern_image(name, kind, a, b, size=256):
    """Small generated pictures (sRGB): 'plates' is lamellar, rows of laced plates offset by half a plate."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    cols, rows = 8, 4
    pw, ph = size / cols, size / rows
    row = (y // ph).astype(int)
    u = ((x + (row % 2) * pw / 2) % pw) / pw
    v = (y % ph) / ph
    base, line = hexrgb(a), hexrgb(b)
    if kind == 'plates':
        # each plate rounded at its lower end, lit a little toward the bottom where it overlaps the next
        shade = 0.72 + 0.42 * v
        col = base[None, None, :] * shade[..., None]
        edge = (u < 0.07) | (u > 0.93) | (v < 0.06) | ((v > 0.8) & ((u - 0.5) ** 2 + (v - 0.8) ** 2 * 2 > 0.2))
        holes = ((u - 0.5) ** 2 * 3 + (v - 0.28) ** 2 * 12 < 0.012) | ((u - 0.5) ** 2 * 3 + (v - 0.55) ** 2 * 12 < 0.012)
        col[edge | holes] = line
        hi = (v > 0.12) & (v < 0.2) & (u > 0.15) & (u < 0.85)
        col[hi] = np.minimum(1, base * 1.35)
    else:  # 'wrap': bands of cloth wound round, each band's edge dark
        k = (y / (size / 10)) % 1
        col = np.where(((k < 0.12) | (k > 0.92))[..., None], line[None, None, :], base[None, None, :] * (0.85 + 0.25 * k[..., None]))
    img = bpy.data.images.new(name, size, size, alpha=False)
    px = np.concatenate([col.reshape(-1, 3), np.ones((size * size, 1), np.float32)], axis=1)
    img.pixels.foreach_set(px.ravel())
    img.pack()
    return img


def tex_mat(name, img, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = img
    t.interpolation = 'Closest' if img.size[0] <= 64 else 'Linear'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    return m


def cyl_uv(obj, centre, u_repeat, v_per_m, axis_from=None):
    """UVs wrapped round a vertical axis: u by angle (u_repeat times round), v by height."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    cx, cy = centre
    for f in bm.faces:
        us = []
        for l in f.loops:
            p = l.vert.co
            a = math.atan2(p.x - cx, -(p.y - cy))
            us.append((a / (2 * math.pi) + 0.5) * u_repeat)
        if max(us) - min(us) > u_repeat / 2:
            us = [x + u_repeat if x < u_repeat / 2 else x for x in us]
        for l, u in zip(f.loops, us):
            l[uv].uv = (u, l.vert.co.z * v_per_m)
    bm.to_mesh(me)
    bm.free()


def scale_uv(obj, su, sv):
    for l in obj.data.uv_layers.active.data:
        l.uv = (l.uv.x * su, l.uv.y * sv)


def tube(name, rig, bone_weights_fn, pts, r0, r1, mat, seg=8, flat=1.0):
    """A tapered tube along points (a strand of hair, a sash tail when flat < 1)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    rows = []
    n = len(pts)
    for i, p in enumerate(pts):
        p = Vector(p)
        d = (Vector(pts[min(i + 1, n - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        side = d.cross(Vector((0, 1, 0)))
        if side.length < 1e-4:
            side = d.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(d).normalized()
        r = r0 + (r1 - r0) * i / (n - 1)
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            ring.append(bm.verts.new(p + side * math.cos(a) * r + up * math.sin(a) * r * flat))
            rows.append(bone_weights_fn(i / (n - 1)))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.smooth = True
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    rig.users_collection[0].objects.link(o)
    me.materials.append(mat)
    o.parent = rig
    set_weights(o, rows)
    o.modifiers.new('rig', 'ARMATURE').object = rig
    return o


def ring_mesh(name, rig, rows, mats, weights, seg=48):
    return turned(name, rig, rows, mats, weights, seg=seg)


def dress(rig, body, eyes, spec, name='gyebek'):
    skin = new_mat(f'{name}.skin', C(spec['skin']), rough=0.6, sheen=0.0, double=False)
    body.data.materials.clear()
    body.data.materials.append(skin)
    jacket = new_mat(f'{name}.jacket', C(spec['jacket']))
    trousers = new_mat(f'{name}.trousers', C(spec['trousers']))
    crimson = new_mat(f'{name}.crimson', C(spec['crimson']), sheen=0.3)
    boots = new_mat(f'{name}.boots', C(spec['boots']), rough=0.5, sheen=0.0, double=False)
    hair = new_mat(f'{name}.hair', C(spec['hair']), rough=0.4, sheen=0.0)
    plates = tex_mat(f'{name}.lamellar', pattern_image(f'{name}-plates', 'plates', spec['plate'], spec['lace']), rough=0.45)
    wraps = tex_mat(f'{name}.wraps', pattern_image(f'{name}-wrap', 'wrap', spec['wrap'], '#1d140e', 128), rough=0.8)

    hand_l, hand_r = bone_head(rig, 'hand_l'), bone_head(rig, 'hand_r')
    elbow_l, elbow_r = bone_head(rig, 'lowerarm_l'), bone_head(rig, 'lowerarm_r')
    neck = bone_head(rig, 'neck_01')
    head = bone_head(rig, 'head')
    chest_z = bone_head(rig, 'spine_03').z
    waist_z = bone_head(rig, 'spine_02').z - 0.02
    hip_z = bone_head(rig, 'thigh_l').z
    knee_z = bone_head(rig, 'calf_l').z
    ankle_z = bone_head(rig, 'foot_l').z
    shoulder_z = bone_head(rig, 'upperarm_l').z
    TOP = {'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'pelvis'}

    # the ochre jacket: full sleeves gathered at the wrist
    def keep_top(b, w, co):
        return b in TOP or (b in ('thigh_l', 'thigh_r') and co.z > hip_z - 0.06)

    def push_top(b, w, co):
        if b.startswith('lowerarm'):
            return 0.03
        if b.startswith('upperarm'):
            return 0.032
        if co.z < waist_z:
            return 0.03 + 0.04 * min(1, (waist_z - co.z) / 0.2)
        return 0.018

    garment(body, f'{name}.jacket', keep_top, push_top, [jacket])

    # the cuirass: laced plates over the trunk, below the collar
    def keep_cuirass(b, w, co):
        return b in ('spine_01', 'spine_02', 'spine_03', 'pelvis') and hip_z - 0.02 < co.z < neck.z - 0.06

    cu = garment(body, f'{name}.cuirass', keep_cuirass, lambda b, w, co: 0.05, [plates])
    rx, ry, cx, cy = section(body, chest_z, 0.03)
    cyl_uv(cu, (cx, cy), 10, 7)

    # the shoulder guards: plates over the top of each arm
    def keep_pauldron(b, w, co):
        return (b.startswith('upperarm') and co.z > shoulder_z - 0.15) or (b.startswith('clavicle') and abs(co.x) > 0.13)

    pa = garment(body, f'{name}.pauldrons', keep_pauldron, lambda b, w, co: 0.068, [plates])
    cyl_uv(pa, (0, cy), 16, 9)

    # the robe's skirt under the plates, to mid-calf, and the skirt of plates over it, to the knee
    def w_skirt(t, x):
        side = 'thigh_l' if x > 0 else 'thigh_r'
        k = min(1.0, t * 1.1)
        return {'pelvis': 1 - k * 0.6, side: k * 0.6}

    for part, hem, extra, mats, flare in ((f'{name}.robeSkirt', (knee_z + ankle_z) / 2, 0.06, [jacket], 0.22),
                                          (f'{name}.plateSkirt', knee_z + 0.05, 0.085, [plates], 0.16)):
        rows = []
        n = 12
        for j in range(n + 1):
            z = waist_z - 0.01 - (waist_z - 0.01 - hem) * j / n
            rx, ry, cx, cy = section(body, max(z, hip_z - 0.12), 0.02)
            f = 1 + flare * (j / n)
            rows.append((z, (rx + extra) * f, (ry + extra) * f, cy))
        sk = turned(part, rig, rows, mats, w_skirt)
        if mats[0] is plates:
            scale_uv(sk, 22, 3)

    # the crimson sash, knotted on the left, its two tails hanging to the knee
    rx, ry, cx, cy = section(body, waist_z, 0.015)
    turned(f'{name}.sash', rig, [(waist_z + 0.035, rx + 0.095, ry + 0.1, cy), (waist_z - 0.035, rx + 0.098, ry + 0.103, cy)],
           [crimson], lambda t, x: {'spine_01': 1.0})
    knot = Vector((0.07, cy - ry - 0.1, waist_z))
    lump(f'{name}.sashKnot', rig, 'spine_01', knot, 0.04, (1.1, 0.8, 0.9), crimson)
    for k, dx in enumerate((-0.015, 0.03)):
        pts = [knot + Vector((dx, -0.01, -0.02 - 0.1 * i)) + Vector((0.01 * math.sin(i), -0.012 * i * i * 0.1, 0)) for i in range(6)]
        tube(f'{name}.sashTail{k}', rig, lambda t: {'pelvis': 1 - t * 0.7, 'thigh_l': t * 0.7}, pts, 0.032, 0.038, crimson, seg=10, flat=0.22)

    # the crimson scarf: a thick ring round the base of the neck, knotted at the chest, the ends hanging
    nrx, nry, ncx, ncy = section(body, neck.z - 0.04, 0.02, bones=None)
    sz = neck.z - 0.035
    lo = section(body, sz - 0.07, 0.02)
    turned(f'{name}.scarf', rig, [(sz + 0.035, 0.07, 0.068, ncy + 0.005), (sz + 0.005, 0.12, 0.11, ncy), (sz - 0.035, lo[0] + 0.07, lo[1] + 0.075, lo[3]),
                                  (sz - 0.075, lo[0] + 0.065, lo[1] + 0.072, lo[3])],
           [crimson], lambda t, x: {'spine_03': 0.6 + 0.4 * t, 'neck_01': 0.4 - 0.4 * t}, seg=40)
    rx, ry, cx, cy = section(body, chest_z + 0.04, 0.03)
    sknot = Vector((0.0, cy - ry - 0.075, chest_z + 0.07))
    lump(f'{name}.scarfKnot', rig, 'spine_03', sknot, 0.052, (1.05, 0.7, 1.0), crimson)
    for k, dx in enumerate((-0.022, 0.026)):
        pts = [sknot + Vector((dx + 0.014 * i * (1 if k else -1), -0.006 - 0.004 * i, -0.03 - 0.07 * i)) for i in range(6)]
        tube(f'{name}.scarfTail{k}', rig, lambda t: {'spine_03': 1 - t * 0.5, 'spine_02': t * 0.5}, pts, 0.034, 0.03, crimson, seg=10, flat=0.25)

    # trousers, the wraps on the forearms, boots
    def keep_leg(b, w, co):
        return b in ('thigh_l', 'thigh_r', 'calf_l', 'calf_r') or (b == 'pelvis' and co.z < hip_z)

    garment(body, f'{name}.trousers', keep_leg, lambda b, w, co: 0.02 if co.z < ankle_z + 0.22 else 0.035, [trousers])

    def keep_wrap(b, w, co):
        if not b.startswith('lowerarm'):
            return False
        hand, elbow = (hand_l, elbow_l) if b.endswith('_l') else (hand_r, elbow_r)
        return (co - hand).length > 0.03 and (co - elbow).length > 0.07

    wr = garment(body, f'{name}.wraps', keep_wrap, lambda b, w, co: 0.042, [wraps])
    for o in (wr,):
        me = o.data
        uvl = me.uv_layers.active
        for poly in me.polygons:
            for li in poly.loop_indices:
                vco = me.vertices[me.loops[li].vertex_index].co
                hand = hand_l if vco.x > 0 else hand_r
                uvl.data[li].uv = (0.5, (vco - hand).length * 6)
    garment(body, f'{name}.boots', lambda b, w, co: b in ('foot_l', 'foot_r', 'ball_l', 'ball_r') or (b.startswith('calf') and co.z < ankle_z + 0.24),
            lambda b, w, co: 0.03 if co.z > ankle_z + 0.03 else (0.022 if b.startswith('ball') else 0.012), [boots])

    # hair: a solid toon shell over the scalp, the high topknot and its tail, loose strands over the brow
    ez = sum((eyes.matrix_world @ Vector(c)).z for c in eyes.bound_box) / 8
    ey = min((eyes.matrix_world @ Vector(c)).y for c in eyes.bound_box)
    top = bone_tail(rig, 'head')

    def keep_scalp(b, w, co):
        if b != 'head':
            return False
        if co.z > ez + 0.05 + 0.012 * min(1.0, abs(co.x) / 0.05) - 0.006 * max(0.0, 1 - abs(co.x) / 0.015):
            return True
        if abs(co.x) > 0.066 and co.y < ey + 0.125 and co.z < ez + 0.035:
            return False  # the ears
        if co.y > ey + 0.085 and co.z > ez - 0.075:
            return True
        return abs(co.x) > 0.055 and co.y > ey + 0.035 and co.z > ez + 0.012

    def push_scalp(b, w, co):
        k = max(0.0, min(1.0, (co.z - ez) / (top.z - ez)))
        return 0.007 + 0.024 * k + 0.012 * max(0.0, min(1.0, (co.y - ey - 0.08) / 0.08))

    garment(body, f'{name}.hairShell', keep_scalp, push_scalp, [hair])
    knot_at = top + Vector((0, 0.035, 0.03))
    lump(f'{name}.topknot', rig, 'head', knot_at, 0.032, (0.85, 0.9, 1.35), hair)
    lump(f'{name}.knotTie', rig, 'head', knot_at + Vector((0, 0, -0.03)), 0.03, (1.05, 1.05, 0.3), crimson)
    # the knot's tail: up out of the knot, back, and down behind the head
    tail = [knot_at + Vector((0, 0.0, 0.04)), knot_at + Vector((0, 0.04, 0.06)), knot_at + Vector((0.005, 0.09, 0.04)),
            knot_at + Vector((0.012, 0.13, -0.02)), knot_at + Vector((0.02, 0.15, -0.1)), knot_at + Vector((0.03, 0.15, -0.17))]
    tube(f'{name}.knotTail', rig, lambda t: {'head': 1.0}, tail, 0.026, 0.004, hair, seg=10, flat=0.45)
    # loose locks from the hairline down over the brow: each a flat ribbon laid a few millimetres off the face,
    # found by projecting a path drawn in front of it onto the body
    bpy.context.view_layer.update()

    def on_face(x, z, off):
        ok, p, nrm, _ = body.closest_point_on_mesh(Vector((x, ey - 0.2, z)))
        hit = body.ray_cast(Vector((x, ey - 0.3, z)), Vector((0, 1, 0)))
        if hit[0]:
            p, nrm = hit[1], hit[2]
        return p + nrm * off

    for k, (sx, x0, x1, drop) in enumerate(((-1, 0.01, 0.03, 0.085), (-1, 0.03, 0.058, 0.11), (1, 0.014, 0.036, 0.1), (1, 0.036, 0.062, 0.075))):
        pts = []
        for i in range(6):
            t = i / 5
            pts.append(on_face(sx * (x0 + (x1 - x0) * t), ez + 0.075 - drop * t, 0.012 - 0.006 * t))
        tube(f'{name}.lock{k}', rig, lambda t: {'head': 1.0}, pts, 0.012, 0.002, hair, seg=8, flat=0.28)


def tidy_eyes_brows(objs):
    """Brows and eyes: their pictures straight into Base Color, cut out by alpha (glTF MASK)."""
    for o in objs:
        for s in o.material_slots:
            m = s.material
            if not m or not m.use_nodes:
                continue
            nt = m.node_tree
            b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image and 'normal' not in n.image.name.lower()), None)
            if not b or not img:
                continue
            for l in list(b.inputs['Base Color'].links):
                nt.links.remove(l)
            nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
            for l in list(b.inputs['Alpha'].links):
                nt.links.remove(l)
            cut = nt.nodes.new('ShaderNodeMath')
            cut.operation = 'GREATER_THAN'
            cut.inputs[1].default_value = 0.5
            nt.links.new(img.outputs['Alpha'], cut.inputs[0])
            nt.links.new(cut.outputs[0], b.inputs['Alpha'])
            m.surface_render_method = 'DITHERED'
            im = img.image
            if 'brow' in o.name.lower() and not im.get('inked'):
                px = np.empty(im.size[0] * im.size[1] * 4, np.float32)
                im.pixels.foreach_get(px)
                px = px.reshape(-1, 4)
                px[:, :3] = 0.03
                a = px[:, 3].reshape(im.size[1], im.size[0])
                for _ in range(5):  # thicken: a heavy brush stroke, not a pencilled line
                    a = np.maximum.reduce([a, np.roll(a, 1, 0), np.roll(a, -1, 0), np.roll(a, 1, 1), np.roll(a, -1, 1)])
                px[:, 3] = np.clip(a.ravel() * 1.8, 0, 1)
                im.pixels.foreach_set(px.ravel())
                im['inked'] = True
            if 'high-poly' in o.name and not im.get('inked'):
                px = np.empty(im.size[0] * im.size[1] * 4, np.float32)
                im.pixels.foreach_get(px)
                px = px.reshape(-1, 4)
                lum = px[:, :3].mean(axis=1)
                iris = lum < 0.75  # everything but the white: a near-black iris, as the drawings have
                px[iris, :3] = np.array([0.07, 0.05, 0.045]) + px[iris, :3] * 0.15
                im.pixels.foreach_set(px.ravel())
                im['inked'] = True
            if im.size[0] > 512:
                im.scale(512, 512 * im.size[1] // im.size[0])


def idle(rig):
    """Four seconds that loop: arms down past the plates, a breath, the head turning a little."""
    scene = bpy.context.scene
    scene.render.fps = 24
    activate(rig)
    bpy.ops.object.mode_set(mode='POSE')
    P = rig.pose.bones
    for pb in P:
        pb.rotation_mode = 'QUATERNION'
    for k, f in enumerate([1, 25, 49, 73, 97]):
        ph = 2 * math.pi * k / 4
        breath = math.sin(ph)
        for pb in P:
            pb.rotation_quaternion = (1, 0, 0, 0)
        P['spine_03'].rotation_quaternion = Quaternion((1, 0, 0), math.radians(1.2 * breath))
        P['head'].rotation_quaternion = Quaternion((0, 0, 1), math.radians(5 * math.sin(ph / 2 + 0.6))) @ Quaternion((1, 0, 0), math.radians(4))
        for side, sx in (('l', 1), ('r', -1)):
            aim(P[f'upperarm_{side}'], (sx * (0.3 + 0.012 * breath), -0.03, -1))
            aim(P[f'lowerarm_{side}'], (sx * 0.12, -0.25, -1))
        for pb in P:
            pb.keyframe_insert('rotation_quaternion', frame=f)
    bpy.ops.object.mode_set(mode='OBJECT')
    if rig.animation_data and rig.animation_data.action:
        rig.animation_data.action.name = 'idle'
    scene.frame_start, scene.frame_end = 1, 96
    scene.frame_set(1)


def preview(path, rig, faces):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.8, 0.8, 0.82, 1)
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(55), 0, math.radians(-30))
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 900, 1200
    h = bone_tail(rig, 'head')
    face_at = h - Vector((0, 0, 0.1))
    shots = [('full', (0.6, -4.2, 1.1), (0, 0, 0.92), 50, {}),
             ('face', (0.12, -0.75, face_at.z + 0.02), face_at, 60, {}),
             ('angry', (0.12, -0.75, face_at.z + 0.02), face_at, 60,
              {'browDownLeft': 1, 'browDownRight': 1, 'noseSneerLeft': 0.6, 'noseSneerRight': 0.6, 'jawOpen': 0.35,
               'mouthStretchLeft': 0.5, 'mouthStretchRight': 0.5, 'eyeSquintLeft': 0.5, 'eyeSquintRight': 0.5})]
    root, ext = os.path.splitext(os.path.abspath(path))
    for tag, loc, tgt, lens, expr in shots:
        for o in faces:
            for kb in o.data.shape_keys.key_blocks[1:]:
                kb.value = expr.get(kb.name, 0.0)
        cam.location = loc
        cam.data.lens = lens
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'{root}-{tag}{ext}'
        bpy.ops.render.render(write_still=True)
        print('[hero] preview', scene.render.filepath)
    for o in faces:
        for kb in o.data.shape_keys.key_blocks[1:]:
            kb.value = 0.0


clear()
rig, body = make_human('gyebek', HERO)
for o in [body] + [c for c in rig.children_recursive if c.type == 'MESH' and c is not body]:
    bake_keep_face(o)
clean_body(body)
eyes = next(o for o in rig.children_recursive if 'high-poly' in o.name or 'eye' in o.name.lower() and 'brow' not in o.name.lower())
COVERED.clear()
dress(rig, body, eyes, HERO)
hide_covered(body)
tidy_eyes_brows([o for o in rig.children_recursive if o is not body and o.data and o.data.shape_keys])
faces = [o for o in rig.children_recursive if o.type == 'MESH' and o.data.shape_keys]
print('[hero] meshes with face shapes:', [o.name for o in faces])
if '--rest' not in argv:
    idle(rig)
export(rig, OUT, morph=True)
if PREVIEW:
    preview(PREVIEW, rig, faces)
