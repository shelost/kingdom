"""
Kit for the Baekje tiles and bricks (scripts/blender/baekje-*.py, manifest props-baekje-tiles.json,
brain note docs/brain/world/baekje-tiles.md). Sits on bkit.py and housekit.py and changes nothing in them.

Every relief is a height field (0 the ground of the face, 1 its highest point), either computed here (the
lotus end-tiles, from a handful of numbers per type) or drawn by baekje_tile_art.py (the pictures, the
faces, the words). The field does two things: it pushes the face's grid out (the silhouette and the big
forms), and its fine part (the field less a blurred copy) drives a bump that the bake turns into a normal
map (the lines, the seeds, the beads). Breaks are a ragged edge pulled in over part of the outline.

Pieces are made at true size in metres, Z up, standing on z = 0, their faces to -Y (glTF +Z).
"""
import math
import os
import subprocess
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit  # noqa: E402,F401  (bakes on the CPU, as the other props do)

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.environ.get('BAEKJE_ART', '/tmp/baekje-art')


# ------------------------------------------------------------------ height fields


def art(*names):
    """Draw the named pictures (baekje_tile_art.py, under the system Python with Pillow) if not yet drawn."""
    want = [n for n in names if not os.path.exists(os.path.join(ART, n + '.png'))]
    groups = {'stamp-': 'stamps', 'brick-': 'incised', 'pattern-': 'patterns', 'chimi-': 'chimi'}
    todo = sorted({next((g for p, g in groups.items() if n.startswith(p)), n) for n in want})
    if todo:
        subprocess.run(['python3', os.path.join(HERE, 'baekje_tile_art.py'), ART, *todo], check=True)


def load(name):
    """A drawn picture as an array, row 0 at the bottom (v up, as UVs run), values 0..1."""
    art(name)
    im = bpy.data.images.load(os.path.join(ART, name + '.png'), check_existing=True)
    w, h = im.size
    px = np.empty(w * h * im.channels, dtype=np.float32)
    im.pixels.foreach_get(px)
    return px.reshape(h, w, im.channels)[:, :, 0].copy()


def sampler(arr):
    """Bilinear lookup into arr at u, v in 0..1 (arrays)."""
    h, w = arr.shape

    def f(u, v):
        x = np.clip(np.asarray(u, dtype=np.float64), 0, 1) * (w - 1)
        y = np.clip(np.asarray(v, dtype=np.float64), 0, 1) * (h - 1)
        x0 = np.floor(x).astype(int)
        y0 = np.floor(y).astype(int)
        x1 = np.minimum(x0 + 1, w - 1)
        y1 = np.minimum(y0 + 1, h - 1)
        fx, fy = x - x0, y - y0
        return (arr[y0, x0] * (1 - fx) * (1 - fy) + arr[y0, x1] * fx * (1 - fy) + arr[y1, x0] * (1 - fx) * fy + arr[y1, x1] * fx * fy)
    return f


def box_blur(a, r):
    if r < 1:
        return a
    k = 2 * r + 1
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(2)], mode='edge')
        c = np.cumsum(p, axis=ax)
        c = np.concatenate([np.zeros_like(np.take(c, [0], axis=ax)), c], axis=ax)
        a = (np.take(c, range(k, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - k), axis=ax)) / k
    return a


def disc_field(fn, n=640):
    """An analytic face fn(x, y) over the unit disc (x right, y up) as an array, v up, softened by a
    pixel's blur so that its hard edges are moulded, not cut. A picture's name may stand for fn."""
    if isinstance(fn, str):
        a = load(fn)
        return a.astype(np.float32)
    t = (np.arange(n) + 0.5) / n * 2 - 1
    x, y = np.meshgrid(t, t)
    a = fn(x, y).astype(np.float64)
    return box_blur(a, 1).astype(np.float32)


def pattern(name):
    """A drawn tiling pattern (mid-grey ground) as a non-colour image, for clay(repeat=True)."""
    art(name)
    im = bpy.data.images.load(os.path.join(ART, name + '.png'), check_existing=True)
    im.colorspace_settings.is_data = True
    im.pack()
    return im


def image_of(name, arr, hi=True, r=None):
    """The field as a non-colour image for the material; hi=True keeps only the fine part (the field
    less its blur), since the grid carries the broad forms."""
    a = arr.astype(np.float64)
    if hi:
        r = r or max(2, a.shape[0] // 90)
        a = a - box_blur(box_blur(a, r), r)
        a = 0.5 + a / max(1e-6, np.abs(a).max()) * 0.5
    else:
        a = a / max(1e-6, a.max())
    h, w = a.shape
    rgba = np.ones((h * w, 4), dtype=np.float32)
    rgba[:, 0] = rgba[:, 1] = rgba[:, 2] = a.ravel()
    im = bpy.data.images.new(name + '_h', w, h, alpha=False, is_data=True)
    im.pixels.foreach_set(rgba.ravel())
    im.pack()
    return im


# ------------------------------------------------------------------ lotus end-tile faces (numbers per type)


def _petal_frame(x, y, n, a0=0.0):
    r = np.hypot(x, y)
    a = np.arctan2(y, x) - a0
    step = 2 * np.pi / n
    d = (a + step / 2) % step - step / 2          # angle from the nearest petal's midline
    return r, d, r * np.cos(d), r * np.sin(d), step


def lotus(n=8, pod=0.24, seeds=(1, 8), r_in=0.27, r_out=0.8, width=0.75, tip='nub', ridge=False, split=False,
          sprout=False, between='line', rim=(0.85, 0.55), ring=None, beads=None, stamen=0, outline=False, a0=math.pi / 2,
          petal_h=0.6, pod_h=0.62):
    """A Baekje-type lotus end-tile face, as a function of x, y on the unit disc (1 = the rim's edge).
    tip: 'round' (원판), 'nub' (a little round knob at the tip, 원형돌기식), 'tri' (a small raised point,
    삼각돌기식), 'pointed' (첨형, willow-leaf), 'upturn' (the point lifted, 반전). ridge: a raised line down
    the petal (능선). split: each petal two lobes (복판). sprout: a smaller leaf inside each petal (자엽).
    between: what lies between petals ('line' a thin raised line with a small wedge, 'dot', None).
    rim: (inner radius, height). ring: a raised line at this radius. beads: (radius, count) a bead ring.
    stamen: a ring of this many stamen dots round the pod. outline: petals drawn as raised outlines
    (Hanseong) instead of cushions."""
    def fn(x, y):
        r, d, u, v, step = _petal_frame(x, y, n, a0)
        h = np.zeros_like(x)
        t = (u - r_in) / (r_out - r_in)
        W = width * (r_in + (r_out - r_in) * 0.62) * math.sin(step / 2)
        w = np.where(t < 0.62, W * (0.45 + 0.55 * np.sin(np.clip(t, 0, 0.62) / 0.62 * np.pi / 2)), 0)
        if tip in ('round', 'nub', 'tri'):
            w = np.where(t >= 0.62, W * np.sqrt(np.clip(1 - ((t - 0.62) / 0.38) ** 2, 0, 1)), w)
        else:
            w = np.where(t >= 0.62, W * np.clip(1 - (t - 0.62) / 0.38, 0, 1) ** 0.85, w)
        inside = (t > 0) & (t < 1) & (np.abs(v) < w)
        q = np.clip(np.abs(v) / np.maximum(w, 1e-4), 0, 1)
        env = 0.65 + 0.35 * np.sin(np.clip(t, 0, 1) * np.pi * 0.85)
        if tip == 'upturn':
            env = env + 0.55 * np.clip((t - 0.6) / 0.4, 0, 1) ** 1.5
        if outline:
            ph = np.where(inside & (q > 0.72), petal_h * 0.8, 0) + np.where(inside & (np.abs(v) < 0.012), petal_h * 0.6, 0)
        else:
            ph = np.where(inside, petal_h * np.sqrt(1 - q ** 2) ** 0.7 * env, 0)
            if split:
                ph = ph * np.where(inside, np.clip(np.abs(v) / 0.035, 0, 1) ** 0.6, 1)
        if ridge:
            ph = ph + np.where(inside, 0.14 * np.clip(1 - np.abs(v) / 0.018, 0, 1) * np.clip(t * 3, 0, 1), 0)
        if sprout:
            ti = (u - (r_in + 0.12)) / ((r_out - 0.12) - (r_in + 0.12))
            wi = W * 0.42 * np.sin(np.clip(ti, 0, 1) * np.pi) ** 0.8
            ins = (ti > 0) & (ti < 1) & (np.abs(v) < wi)
            ph = ph + np.where(ins, 0.12 * np.sqrt(np.clip(1 - (np.abs(v) / np.maximum(wi, 1e-4)) ** 2, 0, 1)), 0)
        if tip == 'nub':
            un = r_in + (r_out - r_in) * 0.9
            ph = ph + 0.22 * np.exp(-((u - un) ** 2 + v ** 2) / 0.0011)
        if tip == 'tri':
            un = r_in + (r_out - r_in) * 0.88
            ph = ph + np.where((np.abs(v) < 0.045 - (u - un) * 0.6) & (u > un - 0.07) & (u < un + 0.06), 0.2, 0)
        h = np.maximum(h, ph)
        # between the petals
        dd = np.abs(np.abs(d) - step / 2) * r
        if between == 'line':
            h = np.maximum(h, np.where((dd < 0.012) & (r > r_in) & (r < r_out * 0.94), 0.3, 0))
            h = np.maximum(h, np.where((dd < 0.035 - (r_out * 0.94 - r) * 0.25) & (r > r_out * 0.8) & (r < r_out * 0.97), 0.3, 0))
        elif between == 'dot':
            h = np.maximum(h, 0.3 * np.exp(-(dd ** 2 + (r - r_out * 0.93) ** 2) / 0.0006))
        # the pod and its seeds
        if pod:
            h = np.where(r < pod, pod_h + 0.18 * np.sqrt(np.clip(1 - (r / pod) ** 2, 0, 1)), h)
            h = np.maximum(h, np.where(np.abs(r - pod) < 0.015, pod_h + 0.06, 0))
            c, k = seeds
            sd = np.zeros_like(x)
            if c:
                sd = np.maximum(sd, np.exp(-(x ** 2 + y ** 2) / 0.0012))
            for i in range(k):
                aa = 2 * math.pi * i / k + a0
                px, py = pod * 0.6 * math.cos(aa), pod * 0.6 * math.sin(aa)
                sd = np.maximum(sd, np.exp(-((x - px) ** 2 + (y - py) ** 2) / 0.0009))
            h = h + np.where(r < pod, 0.16 * sd, 0)
        if stamen:
            _, ds, _, _, st = _petal_frame(x, y, stamen, a0)
            h = np.maximum(h, 0.42 * np.exp(-((ds * r) ** 2 + (r - pod - 0.04) ** 2) / 0.00035))
        if ring:
            h = np.maximum(h, np.where(np.abs(r - ring) < 0.012, 0.42, 0))
        if beads:
            rb, nb = beads
            _, db, _, _, _ = _petal_frame(x, y, nb, a0)
            bd = np.hypot(db * r, r - rb)
            h = np.maximum(h, np.where(bd < 0.032, 0.5 * np.sqrt(np.clip(1 - (bd / 0.032) ** 2, 0, 1)) + 0.12, 0))
        # the rim
        ri, rh = rim
        h = np.where(r > ri, rh * np.clip((r - ri) / 0.025, 0, 1) ** 0.5, h)
        return h
    return fn


def coin_face(x, y):
    """전문 수막새 (錢文), Hanseong: a cross of doubled raised lines, a boss at the crossing, and in each of
    the four fields a coin (a ring round a square hole) with dots."""
    r = np.hypot(x, y)
    h = np.zeros_like(x)
    for off in (-0.05, 0.05):
        h = np.maximum(h, np.where((np.abs(x - off) < 0.017) & (r < 0.8), 0.45, 0))
        h = np.maximum(h, np.where((np.abs(y - off) < 0.017) & (r < 0.8), 0.45, 0))
    for (sx, sy) in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        cx, cy = sx * 0.37, sy * 0.37
        rc = np.hypot(x - cx, y - cy)
        h = np.maximum(h, np.where(np.abs(rc - 0.15) < 0.022, 0.5, 0))
        h = np.maximum(h, np.where((np.maximum(np.abs(x - cx), np.abs(y - cy)) < 0.065) & (np.maximum(np.abs(x - cx), np.abs(y - cy)) > 0.035), 0.42, 0))
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            h = np.maximum(h, 0.42 * np.exp(-((x - cx - 0.1 * math.cos(a)) ** 2 + (y - cy - 0.1 * math.sin(a)) ** 2) / 0.0006))
    h = np.where(r < 0.12, 0.55 + 0.15 * np.sqrt(np.clip(1 - (r / 0.12) ** 2, 0, 1)), h)
    h = np.maximum(h, np.where(np.abs(r - 0.8) < 0.016, 0.45, 0))
    h = np.where(r > 0.84, 0.5 * np.clip((r - 0.84) / 0.025, 0, 1) ** 0.5, h)
    return h


def whorl_face(n=8, twist=2.4, r0=0.16, r1=0.78):
    """파문 (巴文) end-tile: blades whirling out from a boss, as on the Sabi whorl tiles."""
    def fn(x, y):
        r = np.hypot(x, y)
        a = np.arctan2(y, x)
        s = np.sin(n * (a - twist * r)) * 0.5 + 0.5
        blade = np.where((r > r0) & (r < r1), np.clip((s - 0.42) / 0.3, 0, 1) ** 0.6 * 0.5 * np.sin(np.clip((r - r0) / (r1 - r0), 0, 1) * np.pi) ** 0.4, 0)
        h = blade
        h = np.where(r < r0, 0.58 + 0.12 * np.sqrt(np.clip(1 - (r / r0) ** 2, 0, 1)), h)
        h = np.maximum(h, np.where(np.abs(r - 0.81) < 0.014, 0.4, 0))
        h = np.where(r > 0.85, 0.55 * np.clip((r - 0.85) / 0.025, 0, 1) ** 0.5, h)
        return h
    return fn


def hanseong_lotus(x, y):
    """Early lotus of Pungnap-toseong: the face quartered by doubled raised lines, two outlined petals in
    each quarter, a boss with a ring at the centre."""
    h = lotus(n=8, pod=0.14, seeds=(1, 0), r_in=0.17, r_out=0.76, width=0.7, tip='round', outline=True, between=None,
              rim=(0.85, 0.5), ring=0.79, a0=math.pi / 8, petal_h=0.5)(x, y)
    r = np.hypot(x, y)
    for off in (-0.03, 0.03):
        h = np.maximum(h, np.where((np.abs(x - off) < 0.013) & (r > 0.15) & (r < 0.8), 0.42, 0))
        h = np.maximum(h, np.where((np.abs(y - off) < 0.013) & (r > 0.15) & (r < 0.8), 0.42, 0))
    return h


# ------------------------------------------------------------------ geometry


def ragged(seed, amp, waves=((3, 0.5), (7, 0.3), (17, 0.2))):
    """A ragged-break function of one parameter (0..2pi or 0..1 scaled), for edges that broke."""
    rnd = np.random.RandomState(seed)
    ph = rnd.uniform(0, 2 * math.pi, len(waves))

    def f(t):
        return amp * sum(w * math.sin(k * t + p) for (k, w), p in zip(waves, ph))
    return f


def disc(name, arr, cx, R, relief, thick=0.022, cz=None, breaks=(), stub=0.0, stub_full=False, NR=20, NA=68, seed=1, chip=0.0):
    """An end-tile disc standing on its edge, face to -Y. arr: the face's height field over the unit disc
    (disc_field); the grid samples a softened copy, so its coarse steps do not stair-step the edges. breaks: (angle centre, half-width, depth as a fraction of R) where the rim is lost.
    stub: the length of the round tile behind (0 for none); stub_full gives it its whole length and a
    ragged break otherwise. chip: small losses all round the rim."""
    p = bkit.part(name)
    bm, uv = p.bm, p.uv
    cz = R if cz is None else cz
    smp = sampler(box_blur(box_blur(arr, arr.shape[0] // 64), arr.shape[0] // 64))
    field = lambda x, y: smp((x + 1) / 2, (y + 1) / 2)
    rg = ragged(seed, 0.04)
    ch = ragged(seed + 7, chip, ((11, 0.5), (23, 0.5)))

    def edge_r(a):
        lim = 1.0 - abs(ch(a))
        for (ac, hw, dep) in breaks:
            dd = (a - ac + math.pi) % (2 * math.pi) - math.pi
            if abs(dd) < hw:
                lim = min(lim, 1.0 - dep * (math.cos(dd / hw * math.pi / 2) ** 0.6) + rg(a) * dep)
        return lim
    rows = []
    for i in range(NR + 1):
        row = []
        for j in range(NA):
            a = 2 * math.pi * j / NA
            rr = i / NR * edge_r(a)
            x, y = rr * math.cos(a), rr * math.sin(a)
            hgt = float(field(np.array(x), np.array(y)))
            row.append(bm.verts.new(Vector((cx + x * R, -hgt * relief, cz + y * R))))
        rows.append(row)
    centre = bm.verts.new(Vector((cx, -float(field(np.array(0.0), np.array(0.0))) * relief, cz)))

    def setuv(f, back=False):
        for l in f.loops:
            c = l.vert.co
            l[uv].uv = (-1.0, -1.0) if back else ((c.x - cx) / (2 * R) + 0.5, (c.z - cz) / (2 * R) + 0.5)
    for j in range(NA):
        j2 = (j + 1) % NA
        f = bm.faces.new((centre, rows[1][j2], rows[1][j]))
        f.smooth = True
        setuv(f)
    for i in range(1, NR):
        for j in range(NA):
            j2 = (j + 1) % NA
            f = bm.faces.new((rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]))
            f.smooth = True
            setuv(f)
    back = [bm.verts.new(Vector((v.co.x, thick, v.co.z))) for v in rows[-1]]
    for j in range(NA):
        j2 = (j + 1) % NA
        f = bm.faces.new((rows[-1][j], rows[-1][j2], back[j2], back[j]))
        setuv(f, True)
    f = bm.faces.new(back)
    setuv(f, True)
    if stub > 0:
        _round_tile_behind(bm, uv, cx, cz, R, thick, stub, stub_full, seed)
    return rows


def _round_tile_behind(bm, uv, cx, cz, R, y0, L, full, seed):
    """The round tile (수키와) the disc was joined to: a half pipe over the disc's upper half, running back.
    Unless full, its end is a ragged break."""
    rg = ragged(seed + 3, 0.25 * L)
    ro, ri = R * 0.92, R * 0.92 - 0.016
    na = 20
    outer, inner = [], []
    for k in range(na + 1):
        a = math.pi * k / na
        l = L if full else L * 0.8 + rg(a * 2)
        for lst, rr in ((outer, ro), (inner, ri)):
            lst.append([bm.verts.new(Vector((cx + rr * math.cos(a), y0 + s * l, cz + rr * math.sin(a) - 0.02 * s))) for s in (0.0, 0.5, 1.0)])
    faces = []
    for k in range(na):
        for s in range(2):
            faces.append(bm.faces.new((outer[k][s], outer[k][s + 1], outer[k + 1][s + 1], outer[k + 1][s])))
            faces.append(bm.faces.new((inner[k][s], inner[k + 1][s], inner[k + 1][s + 1], inner[k][s + 1])))
        faces.append(bm.faces.new((outer[k][2], inner[k][2], inner[k + 1][2], outer[k + 1][2])))
    for k in (0, na):
        for s in range(2):
            faces.append(bm.faces.new((outer[k][s], inner[k][s], inner[k][s + 1], outer[k][s + 1])))
    for f in faces:
        f.smooth = True
        for l in f.loops:
            l[uv].uv = (-1.0, -1.0)


def sheet(name, at, ns, nt, thick, field=None, relief=0.0, uvf=None, front_uv=True, smooth=True, back_flat=False):
    """A plate over a parameter square: at(s, t) -> (point, outward normal) for s, t in 0..1; the front
    pushed out along the normal by field(u, v) * relief (u, v from uvf(s, t), default s, t), the back
    `thick` behind, and walls round the edge. Returns the front's vertex rows."""
    p = bkit.part(name)
    bm, uv = p.bm, p.uv
    uvf = uvf or (lambda s, t: (s, t))
    front, back = [], []
    for j in range(nt + 1):
        fr, bk = [], []
        for i in range(ns + 1):
            s, t = i / ns, j / nt
            P, N = at(s, t)
            P, N = Vector(P), Vector(N).normalized()
            h = float(field(*uvf(s, t))) * relief if field is not None else 0.0
            fr.append(bm.verts.new(P + N * h))
            edge = i in (0, ns) or j in (0, nt)
            bk.append(bm.verts.new(P - N * thick) if (edge or not back_flat) else None)
        front.append(fr)
        back.append(bk)

    def setuv(f, i, j, di, dj, on):
        for l, (a, b) in zip(f.loops, ((i, j), (i + di, j), (i + di, j + dj), (i, j + dj))):
            l[uv].uv = uvf(a / ns, b / nt) if on else (-1.0, -1.0)
    for j in range(nt):
        for i in range(ns):
            f = bm.faces.new((front[j][i], front[j][i + 1], front[j + 1][i + 1], front[j + 1][i]))
            f.smooth = smooth
            setuv(f, i, j, 1, 1, front_uv)
            if back_flat:
                continue
            g = bm.faces.new((back[j][i], back[j + 1][i], back[j + 1][i + 1], back[j][i + 1]))
            g.smooth = smooth
            for l in g.loops:
                l[uv].uv = (-1.0, -1.0)
    ring = [(0, j) for j in range(nt + 1)] + [(i, nt) for i in range(1, ns + 1)] + [(ns, j) for j in range(nt - 1, -1, -1)] + [(i, 0) for i in range(ns - 1, 0, -1)]
    if back_flat:
        g = bm.faces.new([back[j][i] for (i, j) in ring])
        for l in g.loops:
            l[uv].uv = (-1.0, -1.0)
    for k in range(len(ring)):
        (i, j), (i2, j2) = ring[k], ring[(k + 1) % len(ring)]
        f = bm.faces.new((front[j][i], back[j][i], back[j2][i2], front[j2][i2]))
        for l in f.loops:
            l[uv].uv = (-1.0, -1.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return front


def outline(s, t, edges):
    """Ragged edges for a broken plate: edges maps 'l', 'r', 'b', 't' to (seed, depth); the parameter
    square is pulled in along those sides. Returns the new s, t."""
    def pull(side, q):
        if side not in edges:
            return 0.0
        seed, dep = edges[side]
        # a break: a slant across the side, a couple of bites, and a fine jag
        slant = 0.5 + 0.5 * math.sin(seed * 1.7) * (q - 0.5) * 2
        bite = max(0.0, math.sin(q * 3.1 + seed * 2.3)) ** 3 * 0.6
        jag = 0.12 * math.sin(q * 37.0 + seed * 5.1) + 0.08 * math.sin(q * 71.0 + seed)
        return dep * max(0.0, min(1.4, 0.35 + 0.5 * slant + bite + jag))
    s0, s1 = pull('l', t), 1 - pull('r', t)
    t0, t1 = pull('b', s), 1 - pull('t', s)
    return s0 + (s1 - s0) * s, t0 + (t1 - t0) * t


# ------------------------------------------------------------------ materials


def clay(M, name, height=None, strength=0.6, base=(0.2, 0.2, 0.19), soft=False, glaze=None, red_paint=0.0, dust=0.5,
         fine=1.0, burnt=0.0, repeat=False):
    """Fired Baekje earthenware: a soft, even grey (reduction-fired), sometimes yellowish where under-fired,
    grey-black where smoked; dust settled in the hollows of the relief. height: the face's fine relief
    image (read through 'UVMap', clipped off the face). glaze: an RGB for a green lead glaze (녹유).
    red_paint: traces of vermilion left on the face (Mireuksa)."""
    rough = 0.42 if glaze else (0.9 if soft else 0.82)
    nt, b = bkit.make(M, name, rough)
    c = bkit.coord(nt)
    lo = tuple(x * 0.78 for x in base)
    hi = tuple(min(1, x * 1.25) for x in base)
    col = bkit.ramp(nt, bkit.noise(nt, 18, 6, c), [(0.3, lo), (0.7, hi)])
    grit = bkit.ramp(nt, bkit.noise(nt, 900, 3, c, 0.5), [(0.66, (0, 0, 0)), (0.74, (1, 1, 1))])
    col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', grit, 0.3), col, tuple(min(1, x * 1.45) for x in base))
    col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 40, 5, c), [(0.58, (0, 0, 0)), (0.78, (0.55, 0.55, 0.55))]), col, tuple(x * 0.55 for x in base))
    if burnt:
        col = bkit.mix_rgb(nt, bkit.ramp(nt, bkit.noise(nt, 9, 5, c), [(0.45, (0, 0, 0)), (0.7, (burnt, burnt, burnt))]), col, (0.05, 0.048, 0.045))
    if glaze:
        g = bkit.ramp(nt, bkit.noise(nt, 30, 6, c, 0.7), [(0.28, (0, 0, 0)), (0.36, (1, 1, 1))])     # where the glaze has flaked off
        col = bkit.mix_rgb(nt, g, col, glaze)
        bkit.rough_map(nt, b, g, 0.88, 0.3)
    else:
        bkit.rough_map(nt, b, bkit.noise(nt, 25, 5, c), rough - 0.1, min(1, rough + 0.1))
    tex = None
    if height is not None:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = height
        tex.extension = 'REPEAT' if repeat else 'CLIP'
        tex.interpolation = 'Cubic'
        bkit.link(nt, bkit.piece_uv(nt, 'UVMap'), tex.inputs['Vector'])
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        bkit.link(nt, tex.outputs['Color'], sep.inputs['Color'])
        hv = sep.outputs['Red']
        on = bkit.math_node(nt, 'GREATER_THAN', tex.outputs['Alpha'], 0.5)
        hc = bkit.math_node(nt, 'MULTIPLY', bkit.math_node(nt, 'SUBTRACT', hv, 0.5), on)
        # dust in the hollows, the high points rubbed paler
        low = bkit.math_node(nt, 'MULTIPLY', bkit.math_node(nt, 'MAXIMUM', bkit.math_node(nt, 'MULTIPLY', hc, -3.0), 0.0), dust)
        col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MINIMUM', low, 0.8), col, (0.36, 0.34, 0.3))
        high = bkit.math_node(nt, 'MAXIMUM', bkit.math_node(nt, 'MULTIPLY', hc, 1.6), 0.0)
        col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MINIMUM', high, 0.5), col, tuple(min(1, x * 1.5) for x in base))
        if red_paint:
            pm = bkit.math_node(nt, 'MULTIPLY', bkit.ramp(nt, bkit.noise(nt, 14, 6, c, 0.7), [(0.5, (0, 0, 0)), (0.6, (1, 1, 1))]), on)
            col = bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', pm, red_paint), col, (0.3, 0.075, 0.045))
        bkit.bump(nt, b, hc, strength, 0.003)
    bkit.link(nt, col, b.inputs['Base Color'])
    bkit.bump(nt, b, bkit.noise(nt, 220, 5, c, 0.6), 0.22 * fine, 0.0006)
    return nt, b


def brick(name, centre, size, face='-y', uvf=None, image=True, edges=None):
    """A brick (a box of size x, y, z centred on centre, its bottom at centre z - z/2) whose one face, `face`
    ('-y' the front, or 'end' for its -Y face when it lies with its length along Y), carries the picture
    through 'UVMap'. uvf maps the face's s, t (0..1 across, up) into the picture."""
    cx, cy, cz = centre
    sx, sy, sz = size
    uvf = uvf or (lambda s, t: (s, t))

    def at(s, t):
        if edges:
            s, t = outline(s, t, edges)
        return (cx + (s - 0.5) * sx, cy - sy / 2, cz - sz / 2 + t * sz), (0, -1, 0)
    uv2 = (lambda s, t: uvf(*outline(s, t, edges))) if edges else uvf
    n = 10 if edges else 1
    sheet(name, at, n, n, sy, uvf=uv2 if image else (lambda s, t: (-1.0, -1.0)), back_flat=True, smooth=False)


def views_front(cx, cz, w, dist=None, h=0.0, lens=55, side=0.35):
    """Three preview cameras: three-quarter, straight on, and raking light from the side."""
    dist = dist or w * 1.6
    return (((cx + dist * side, -dist, cz + dist * 0.35 + h), (cx, 0, cz), lens),
            ((cx, -dist * 1.05, cz + h), (cx, 0, cz), lens),
            ((cx - dist * 0.7, -dist * 0.6, cz + dist * 0.15 + h), (cx, 0, cz), lens))
