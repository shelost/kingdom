"""
Rigged people for the stage, made in Blender with MakeHuman's MPFB and dressed in Samhan clothes.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/mh-people.py -- \
        static/models/people [--only hwarang] [--preview <png>]

Needs MPFB (the MakeHuman plugin for Blender, extensions.blender.org, GPL-3) and MakeHuman's
"system assets" pack (CC0) in MPFB's user data folder. The bodies, skins, eyes, brows and hair are
MakeHuman's (CC0). The clothes are cut here from a copy of each body, so they carry the body's bone
weights and move with its rig; skirts and robes are turned shapes weighted to the hips and legs.

Each person is one .glb: a game-engine skeleton (pelvis, spine_01..03, neck_01, head, clavicle,
upperarm, lowerarm, hand and fingers, thigh, calf, foot, ball), the meshes skinned to it, and an
'idle' clip of four seconds that loops.

RECORD: Goguryeo tomb murals (Muyongchong, Susan-ri, Anak no. 3) dress men in a hip-length jacket
belted at the waist over wide trousers tied at the ankle, and women in a jacket over a long pleated
skirt, often striped; the jackets' collars, cuffs and hems carry a band of another colour. Men wear
the hair in a topknot.
INVENTION: every colour here, the cut of each garment beyond that outline, and the faces, which are
MakeHuman's East Asian phenotype, not any person's.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

from bl_ext.blender_org.mpfb.services.humanservice import HumanService

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'static/models/people'
opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
ONLY = opt('--only')
PREVIEW = opt('--preview')

def C(h):
    """A #rrggbb colour as linear RGBA, as Blender's Base Color wants it."""
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)

PEOPLE = {
    # a young man of the hwarang: blue-green jacket banded in red over white trousers, black boots
    'hwarang': dict(pheno=dict(gender=1.0, age=0.42, muscle=0.66, weight=0.42, height=0.62, proportions=0.7),
                    skin='young_asian_male', hair='short02.mhclo', brows='eyebrow001.mhclo', topknot=True,
                    jacket='#1f5a5c', trim='#b3262a', pants='#e9e3d4', belt='#2b1d14', robe=None, skirt=None, cap=None),
    # a lady of the court: yellow jacket banded in red over a long skirt striped red and white
    'lady': dict(pheno=dict(gender=0.0, age=0.4, muscle=0.4, weight=0.45, height=0.5, proportions=0.7),
                 skin='young_asian_female', hair='braid01.mhclo', brows='eyebrow010.mhclo', topknot=False, bun=True,
                 jacket='#d9a640', trim='#9e1f24', pants=None, belt='#9e1f24', robe=None, skirt=('#b5292c', '#efe6d2'), cap=None),
    # an elder of the council: a long dark red robe banded in black, a black cap
    'elder': dict(pheno=dict(gender=1.0, age=0.86, muscle=0.45, weight=0.55, height=0.5, proportions=0.6),
                  skin='old_asian_male', hair='short04.mhclo', brows='eyebrow002.mhclo', topknot=False,
                  jacket='#5a1c1f', trim='#141215', pants='#d8d1c2', belt='#141215', robe=True, skirt=None, cap='#141215'),
}


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures, bpy.data.actions):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)


def make_human(name, spec):
    info = HumanService._create_default_human_info_dict()
    info['phenotype'].update(spec['pheno'])
    info['phenotype']['race'] = {'asian': 1.0, 'caucasian': 0.0, 'african': 0.0}
    info.update({'name': name, 'rig': 'game_engine', 'eyes': 'high-poly.mhclo', 'eyebrows': spec['brows'], 'eyelashes': 'eyelashes01.mhclo',
                 'hair': spec['hair'] or '', 'skin_mhmat': f"{spec['skin']}.mhmat", 'skin_material_type': 'MAKESKIN', 'eyes_material_type': 'MAKESKIN'})
    st = HumanService.get_default_deserialization_settings()
    st['subdiv_levels'] = 0
    body = HumanService.deserialize_from_dict(info, st)
    rig = body.parent
    return rig, body


def activate(o):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
    for x in bpy.context.selected_objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


def clean_body(body):
    """Bake the phenotype's shape keys in and drop MakeHuman's helper geometry (eye spheres, tights, skirt, joint cubes)."""
    activate(body)
    if body.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for m in list(body.modifiers):
        if m.type == 'MASK':
            body.modifiers.remove(m)
    gi = body.vertex_groups['body'].index
    bm = bmesh.new()
    bm.from_mesh(body.data)
    dl = bm.verts.layers.deform.active
    gone = [v for v in bm.verts if v[dl].get(gi, 0.0) < 0.5]
    bmesh.ops.delete(bm, geom=gone, context='VERTS')
    bm.to_mesh(body.data)
    bm.free()
    # keep only the bones' groups: the helpers' groups would only weigh down the file
    bones = set(body.parent.data.bones.keys())
    for g in list(body.vertex_groups):
        if g.name not in bones:
            body.vertex_groups.remove(g)


def bone_weights(obj):
    """Per vertex: {bone: weight}."""
    names = {g.index: g.name for g in obj.vertex_groups}
    out = []
    for v in obj.data.vertices:
        out.append({names[g.group]: g.weight for g in v.groups if g.weight > 0.01})
    return out


def dominant(w):
    return max(w.items(), key=lambda kv: kv[1])[0] if w else ''


def new_mat(name, color, rough=0.85, sheen=0.4, double=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = sheen
    m.use_backface_culling = not double
    return m


def garment(body, name, keep, push, mats, pick=None):
    """A shell cut from a copy of the body: the faces whose vertices `keep(bone, w, co)` accepts, pushed out
    along the normal by `push(bone, w, co)`. `pick(face_centre, bones)` chooses a material index."""
    g = body.copy()
    g.data = body.data.copy()
    g.name = name
    for m in list(g.modifiers):
        if m.type != 'ARMATURE':
            g.modifiers.remove(m)
    body.users_collection[0].objects.link(g)
    W = bone_weights(g)
    bm = bmesh.new()
    bm.from_mesh(g.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    kept = set()
    moves = []
    for v in bm.verts:
        w = W[v.index]
        b = dominant(w)
        moves.append((v, v.normal * push(b, w, v.co)))
        if keep(b, w, v.co):
            kept.add(v.index)
    # every vertex is moved before anything is deleted: deleting renumbers them
    for v, d in moves:
        v.co += d
    drop = [f for f in bm.faces if sum(v.index in kept for v in f.verts) * 2 < len(f.verts)]
    dropped = set(drop)
    covered = {v.index for f in bm.faces if f not in dropped for v in f.verts}
    bmesh.ops.delete(bm, geom=drop, context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    g.data.materials.clear()
    for m in mats:
        g.data.materials.append(m)
    if pick:
        W2 = None
        for f in bm.faces:
            f.material_index = pick(f.calc_center_median(), f)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(g.data)
    bm.free()
    COVERED.update(covered)
    return g


COVERED = set()


def hide_covered(body):
    """Drop the skin under the clothes, a ring of faces in from each garment's edge, so it cannot show through."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.verts.ensure_lookup_table()
    inner = {v.index for v in bm.verts if v.index in COVERED and all(n.index in COVERED for e in v.link_edges for n in e.verts)}
    inner2 = {i for i in inner if all(n.index in inner for e in bm.verts[i].link_edges for n in e.verts)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.index in inner2 for v in f.verts)], context='FACES_ONLY')
    bm.to_mesh(body.data)
    bm.free()


def set_weights(obj, rows):
    """rows: per vertex a {bone: weight}."""
    groups = {}
    for i, w in enumerate(rows):
        for b, x in w.items():
            if x <= 0:
                continue
            if b not in groups:
                groups[b] = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            groups[b].add([i], x, 'REPLACE')


def turned(name, rig, rows, mats, weights, pick=None, seg=64, pleats=0, pleat_depth=0.0):
    """A skirt or robe turned round the body: rows are (z, rx, ry, cy) from the top down; weights(t, x) gives a
    vertex's {bone: w} from its height fraction t (0 top, 1 hem) and its side x."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    grid = []
    wrows = []
    for j, (z, rx, ry, cy) in enumerate(rows):
        t = j / (len(rows) - 1)
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            k = 1 + (pleat_depth * t * math.sin(a * pleats) if pleats else 0)
            x, y = math.cos(a) * rx * k, cy + math.sin(a) * ry * k
            ring.append(bm.verts.new((x, y, z)))
            wrows.append(weights(t, x))
        grid.append(ring)
    for j in range(len(grid) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]))
            f.smooth = True
            if pick:
                f.material_index = pick(i, j, seg, len(grid))
            for q, l in enumerate(f.loops):
                l[uv].uv = ((i + (1 if q in (1, 2) else 0)) / seg, 1 - (j + (1 if q >= 2 else 0)) / (len(grid) - 1))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    rig.users_collection[0].objects.link(o)
    for m in mats:
        me.materials.append(m)
    o.parent = rig
    set_weights(o, wrows)
    mod = o.modifiers.new('rig', 'ARMATURE')
    mod.object = rig
    return o


TRUNK = {'pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'}
_W = {}


def section(body, z, band=0.02, bones=None):
    """The trunk's and legs' extent round height z, arms left out: (rx, ry, cx, cy)."""
    if body.name not in _W:
        _W[body.name] = [dominant(w) for w in bone_weights(body)]
    D = _W[body.name]
    xs, ys = [], []
    for v in body.data.vertices:
        if abs(v.co.z - z) < band and D[v.index] in TRUNK:
            xs.append(v.co.x)
            ys.append(v.co.y)
    if not xs:
        return 0.15, 0.12, 0, 0
    return (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2, (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2


def bone_head(rig, b):
    return rig.matrix_world @ rig.data.bones[b].head_local


def bone_tail(rig, b):
    return rig.matrix_world @ rig.data.bones[b].tail_local


def lump(name, rig, bone, loc, radius, scale, mat, seg=20):
    """A rounded lump weighted wholly to one bone: a topknot, a bun, a cap."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=radius,
                              matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1)), calc_uvs=True)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    rig.users_collection[0].objects.link(o)
    me.materials.append(mat)
    o.parent = rig
    g = o.vertex_groups.new(name=bone)
    g.add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    o.modifiers.new('rig', 'ARMATURE').object = rig
    return o


def dress(rig, body, name, spec):
    jacket = new_mat(f'{name}.jacket', C(spec['jacket']))
    trim = new_mat(f'{name}.trim', C(spec['trim']), sheen=0.2)
    belt = new_mat(f'{name}.belt', C(spec['belt']), rough=0.6)
    boots = new_mat(f'{name}.boots', C('#1a1513'), rough=0.5, sheen=0.0, double=False)
    hand_l, hand_r = bone_head(rig, 'hand_l'), bone_head(rig, 'hand_r')
    neck = bone_head(rig, 'neck_01')
    waist_z = bone_head(rig, 'spine_02').z - 0.02
    hip_z = bone_head(rig, 'thigh_l').z
    knee_z = bone_head(rig, 'calf_l').z
    ankle_z = bone_head(rig, 'foot_l').z
    floor = 0.0
    TOP = {'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'pelvis'}
    long_robe = bool(spec.get('robe'))

    def keep_top(b, w, co):
        if b in TOP:
            return True
        # the jacket also takes the top of the thighs, down to its hem
        return b in ('thigh_l', 'thigh_r') and co.z > hip_z - 0.06

    def push_top(b, w, co):
        if b.startswith('lowerarm'):
            hand = hand_l if b.endswith('_l') else hand_r
            near = max(0.0, 1 - (co - hand).length / 0.28)
            return 0.024 + (0.05 if long_robe else 0.012) * near
        if b.startswith('upperarm'):
            return 0.022
        if co.z < waist_z:
            return 0.03 + 0.04 * min(1, (waist_z - co.z) / 0.2)
        return 0.016

    def pick_top(c, f):
        # bands at the cuffs, round the neck and down the front where the jacket crosses
        if (c - hand_l).length < 0.065 or (c - hand_r).length < 0.065:
            return 1
        if (c - neck).length < 0.085 and c.z > neck.z - 0.08:
            return 1
        if waist_z < c.z < neck.z - 0.02 and c.y < 0:
            k = (neck.z - 0.02 - c.z) / (neck.z - 0.02 - waist_z)
            if abs(c.x - (-0.06 + 0.17 * k)) < 0.02:
                return 1
        return 0

    garment(body, f'{name}.jacket', keep_top, push_top, [jacket, trim], pick_top)
    # the jacket's skirt, from the waist to the hem: mid-thigh, or the ankle for a robe
    hem = ankle_z + 0.04 if long_robe else (hip_z + knee_z) / 2 - 0.02
    rows = []
    n = 14
    for j in range(n + 1):
        z = waist_z - 0.01 - (waist_z - 0.01 - hem) * j / n
        rx, ry, cx, cy = section(body, max(z, hip_z - 0.12) if not long_robe else max(z, knee_z), 0.02)
        flare = 1 + (0.18 if long_robe else 0.12) * (j / n)
        rows.append((z, (rx + 0.055) * flare, (ry + 0.06) * flare, cy))

    def w_skirt(t, x):
        side = 'thigh_l' if x > 0 else 'thigh_r'
        k = min(1.0, t * (0.9 if long_robe else 1.2))
        return {'pelvis': 1 - k * 0.6, side: k * 0.6}

    turned(f'{name}.jacketSkirt', rig, rows, [jacket, trim], w_skirt, pick=lambda i, j, s, nrows: 1 if j >= nrows - 3 else 0)
    # the belt
    rx, ry, cx, cy = section(body, waist_z, 0.015)
    turned(f'{name}.belt', rig, [(waist_z + 0.025, rx + 0.07, ry + 0.075, cy), (waist_z - 0.025, rx + 0.072, ry + 0.077, cy)], [belt],
           lambda t, x: {'spine_01': 1.0})
    if spec.get('skirt'):
        a, b = spec['skirt']
        red, white = new_mat(f'{name}.skirtA', C(a)), new_mat(f'{name}.skirtB', C(b))
        rows = []
        n = 22
        for j in range(n + 1):
            z = waist_z - 0.03 - (waist_z - 0.03 - (floor + 0.01)) * j / n
            rx, ry, cx, cy = section(body, max(z, knee_z), 0.02)
            flare = 1 + 0.5 * (j / n) ** 1.4
            rows.append((z, (rx + 0.045) * flare, (ry + 0.05) * flare, cy))

        def w_long(t, x):
            side = 'thigh_l' if x > 0 else 'thigh_r'
            k = min(1.0, t) * 0.45
            return {'pelvis': 1 - k, side: k}

        turned(f'{name}.skirt', rig, rows, [red, white], w_long, pick=lambda i, j, s, nrows: (i // 3) % 2, seg=96, pleats=24, pleat_depth=0.035)
    if spec.get('pants'):
        pants = new_mat(f'{name}.pants', C(spec['pants']))

        def keep_leg(b, w, co):
            return b in ('thigh_l', 'thigh_r', 'calf_l', 'calf_r') or (b == 'pelvis' and co.z < hip_z)

        def push_leg(b, w, co):
            if co.z < ankle_z + 0.22:
                return 0.02
            return 0.03 + 0.03 * max(0.0, min(1.0, (knee_z - co.z) / (knee_z - ankle_z)))

        garment(body, f'{name}.pants', keep_leg, push_leg, [pants, trim])
    garment(body, f'{name}.boots', lambda b, w, co: b in ('foot_l', 'foot_r', 'ball_l', 'ball_r') or (b.startswith('calf') and co.z < ankle_z + 0.22),
            lambda b, w, co: 0.03 if co.z > ankle_z + 0.03 else (0.022 if b.startswith('ball') else 0.012), [boots])
    hair = new_mat(f'{name}.knot', C('#0f0c0b'), rough=0.45, sheen=0.0, double=False)
    top = bone_tail(rig, 'head')
    if spec.get('topknot'):
        lump(f'{name}.topknot', rig, 'head', top + Vector((0, 0.01, 0.015)), 0.035, (0.9, 0.9, 1.1), hair)
        lump(f'{name}.knotTie', rig, 'head', top + Vector((0, 0.01, -0.006)), 0.03, (1.05, 1.05, 0.28), trim)
    if spec.get('bun'):
        lump(f'{name}.bun', rig, 'head', top + Vector((0, 0.05, -0.02)), 0.05, (1.1, 0.8, 0.9), hair)
    if spec.get('cap'):
        cap = new_mat(f'{name}.cap', C(spec['cap']), rough=0.4, sheen=0.0, double=False)
        lump(f'{name}.cap', rig, 'head', top + Vector((0, 0.02, -0.005)), 0.1, (0.92, 1.02, 0.62), cap, seg=28)


def tidy_materials(objs):
    """Simple glTF-ready materials: each image straight into Base Color, its alpha into Alpha for hair and brows."""
    for o in objs:
        for s in o.material_slots:
            m = s.material
            if not m or not m.use_nodes:
                continue
            nt = m.node_tree
            b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image and 'diffuse' in n.image.name.lower()), None) \
                or next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image and 'normal' not in n.image.name.lower()), None)
            if not b or not img:
                continue
            for l in list(b.inputs['Base Color'].links):
                nt.links.remove(l)
            nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
            for l in list(b.inputs['Alpha'].links):
                nt.links.remove(l)
            b.inputs['Alpha'].default_value = 1.0
            if not o.name.endswith('.body'):
                # hair, brows, lashes and eyes: cut out by the picture's alpha. A Greater Than node between the
                # alpha and the shader is how the glTF exporter learns to write alphaMode MASK (sorted like
                # anything opaque), not BLEND, which three.js sorts badly.
                cut = nt.nodes.new('ShaderNodeMath')
                cut.operation = 'GREATER_THAN'
                cut.inputs[1].default_value = 0.5
                nt.links.new(img.outputs['Alpha'], cut.inputs[0])
                nt.links.new(cut.outputs[0], b.inputs['Alpha'])
                m.surface_render_method = 'DITHERED'
                m.use_backface_culling = False
            im = img.image
            if ('hair' in o.name.lower() or 'hair' in m.name.lower() or 'short0' in o.name.lower() or 'braid' in o.name.lower()) and 'brow' not in o.name.lower() and 'lash' not in o.name.lower() and not im.get('inked'):
                import numpy as np
                px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
                im.pixels.foreach_get(px)
                px = px.reshape(-1, 4)
                lum = px[:, :3].mean(axis=1, keepdims=True)
                px[:, :3] = 0.025 + lum * np.array([0.09, 0.08, 0.075])
                im.pixels.foreach_set(px.ravel())
                im['inked'] = True
            # shrink the big pictures
            cap = 2048 if 'skin' in m.name.lower() or o.name.endswith('.body') else 1024
            if im.size[0] > cap:
                im.scale(cap, cap * im.size[1] // im.size[0])
            b.inputs['Roughness'].default_value = 0.55 if o.name.endswith('.body') else b.inputs['Roughness'].default_value


def aim(pb, direction):
    """Turn a posed bone about its head so it points along `direction` (armature space)."""
    bpy.context.view_layer.update()
    head = pb.head.copy()
    cur = (pb.tail - pb.head).normalized()
    q = cur.rotation_difference(Vector(direction).normalized())
    pb.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
    bpy.context.view_layer.update()


def idle(rig, name):
    """Four seconds that loop: arms down from MakeHuman's A pose, a breath, the head turning a little."""
    scene = bpy.context.scene
    scene.render.fps = 24
    activate(rig)
    bpy.ops.object.mode_set(mode='POSE')
    P = rig.pose.bones
    for pb in P:
        pb.rotation_mode = 'QUATERNION'
    keys = [1, 25, 49, 73, 97]
    for k, f in enumerate(keys):
        ph = 2 * math.pi * k / 4
        breath = math.sin(ph)
        for pb in P:
            pb.rotation_quaternion = (1, 0, 0, 0)
        P['spine_03'].rotation_quaternion = Quaternion((1, 0, 0), math.radians(1.2 * breath))
        P['head'].rotation_quaternion = Quaternion((0, 0, 1), math.radians(6 * math.sin(ph / 2 + 0.6)))
        for side, sx in (('l', 1), ('r', -1)):
            out = 0.17 + 0.012 * breath
            aim(P[f'upperarm_{side}'], (sx * out, -0.02, -1))
            aim(P[f'lowerarm_{side}'], (sx * 0.1, -0.22, -1))
        for pb in P:
            pb.keyframe_insert('rotation_quaternion', frame=f)
    bpy.ops.object.mode_set(mode='OBJECT')
    if rig.animation_data and rig.animation_data.action:
        rig.animation_data.action.name = 'idle'
    scene.frame_start, scene.frame_end = 1, 96
    scene.frame_set(1)


def export(rig, path):
    activate(rig)
    for o in rig.children_recursive:
        o.select_set(True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_image_format='WEBP', export_image_quality=85, export_animations=True, export_skins=True,
                              export_morph=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                              export_draco_position_quantization=14, export_yup=True)
    print('[people] wrote', path, os.path.getsize(path) // 1024, 'KB')


def preview(path, rigs):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.8, 0.86, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(55), 0, math.radians(-30))
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    n = len(rigs)
    views = [((0, -4.6 - 0.6 * n, 1.1), (0, 0, 0.95), 50), ((0.25 - (n - 1) * 0.6, -0.8, 1.55), (-(n - 1) * 0.6, 0, 1.5), 50)]
    for k, (loc, tgt, lens) in enumerate(views):
        cam.location = loc
        cam.data.lens = lens
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        root, ext = os.path.splitext(os.path.abspath(path))
        scene.render.filepath = root + (f'-{k}' if k else '') + ext
        bpy.ops.render.render(write_still=True)
        print('[people] preview', scene.render.filepath)


clear()
made = []
names = [ONLY] if ONLY else list(PEOPLE)
for i, name in enumerate(names):
    spec = PEOPLE[name]
    rig, body = make_human(name, spec)
    clean_body(body)
    COVERED.clear()
    dress(rig, body, name, spec)
    hide_covered(body)
    tidy_materials(rig.children_recursive)
    if "--rest" not in argv:  # --rest leaves them in MakeHuman's A pose, to check the clothes
        idle(rig, name)
    export(rig, os.path.join(OUT, f'{name}.glb'))
    made.append(rig)
for i, rig in enumerate(made):
    rig.location.x = (i - (len(made) - 1) / 2) * 1.2
if PREVIEW:
    preview(PREVIEW, made)
