"""
The tomb sites' surface pictures: tileable albedo and normal maps for grass, soil, granite, rubble, brick,
bark, pine needles, wood, roof tile and water. Made with numpy inside Blender (no photographs, no downloads):
every picture is built from filtered noise (tileable by construction, since it is filtered in the frequency
domain), Voronoi cells (stones, bark plates, pebbles), and the colours of the real materials.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/tomb-textures.py -- static/models/tombs/tex [--size 1024]

Each name writes `<name>.webp` (sRGB albedo) and `<name>_n.webp` (tangent-space normal, +Y up as glTF wants it).
`tomb-sites.py` gives every face a UV in metres divided by the tile size in `TILE` below; the web side
(`src/lib/stage/build/tombSites.ts`) repeats the pictures at the same sizes, so the two lists must agree.

What is real and what is ours (docs/brain/world/tombs.md): the colours follow the materials (Gyeongju's mown
turf, pale grey-pink Korean granite with biotite specks and lichen, the grey fired brick of the Baekje tombs,
Korean red pine bark in orange plates, grey roof tiles). The pictures themselves are procedural, so none is a
photograph of any one site.
"""
import bpy
import numpy as np
import os
import sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'tex'
N = int(argv[argv.index('--size') + 1]) if '--size' in argv else 1024
os.makedirs(OUT, exist_ok=True)
RNG = np.random.default_rng(20261211)


# ------------------------------------------------------------------ noise
def fnoise(n, beta, seed, aniso=(1.0, 1.0), lo=0.0, hi=0.5):
    """Tileable noise with a 1/f^beta spectrum, band-limited to [lo, hi] cycles per pixel, unit variance."""
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f * aniso[0], f * aniso[1])
    r = np.sqrt(fx ** 2 + fy ** 2)
    r[0, 0] = 1.0
    spec = rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))
    spec = spec / r ** (beta / 2.0)
    rr = np.sqrt(np.fft.fftfreq(n)[None, :] ** 2 + np.fft.fftfreq(n)[:, None] ** 2)
    spec[(rr < lo) | (rr > hi)] = 0
    spec[0, 0] = 0
    out = np.fft.ifft2(spec).real
    return (out - out.mean()) / (out.std() + 1e-9)


def hash01(x):
    """A cheap per-integer hash in 0…1 (int64 safe)."""
    x = np.asarray(x, dtype=np.int64)
    x = (x * 2654435761) % 4294967296
    x = ((x ^ (x >> 15)) * 2246822519) % 4294967296
    return (x % 100003) / 100003.0


def lerp(a, b, t):
    return a + (b - a) * t[..., None] if np.ndim(t) == 2 else a + (b - a) * t


def col(*rgb):
    return np.array(rgb, dtype=np.float32)


def smooth(t, a, b):
    x = np.clip((t - a) / (b - a + 1e-9), 0, 1)
    return x * x * (3 - 2 * x)


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def voronoi(n, cells, seed, stretch=(1.0, 1.0)):
    """Tileable Voronoi: (F1, F2, id, cell centres) on an n×n grid; `cells` points per side."""
    rng = np.random.default_rng(seed)
    pts = (np.stack(np.meshgrid(np.arange(cells), np.arange(cells)), -1).reshape(-1, 2) + rng.random((cells * cells, 2))) / cells
    ys, xs = np.mgrid[0:n, 0:n] / n
    best1 = np.full((n, n), 9.0)
    best2 = np.full((n, n), 9.0)
    idx = np.zeros((n, n), dtype=np.int32)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(xs - px)
        dy = np.abs(ys - py)
        dx = np.minimum(dx, 1 - dx) * stretch[0]
        dy = np.minimum(dy, 1 - dy) * stretch[1]
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < best1
        best2 = np.where(closer, best1, np.minimum(best2, d))
        idx = np.where(closer, i, idx)
        best1 = np.where(closer, d, best1)
    return best1 * cells, best2 * cells, idx, pts


def normal_map(h, strength):
    """Tangent-space normal from a height field, tileable; green up."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    nx, ny, nz = -dx * strength, dy * strength, np.ones_like(h)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5


def save(name, rgb, nrm):
    print('[tex] stats', name, float(np.nanmin(rgb)), float(np.nanmax(rgb)), float(np.nanmean(rgb)), rgb.shape, rgb.dtype)
    for suffix, arr, lin in (('', rgb, False), ('_n', nrm, True)):
        img = bpy.data.images.new(name + suffix, arr.shape[1], arr.shape[0], alpha=True)
        img.colorspace_settings.name = 'Non-Color' if lin else 'sRGB'
        a = np.clip(arr, 0, 1).astype(np.float32)
        px = np.ascontiguousarray(np.concatenate([a, np.ones(a.shape[:2] + (1,), np.float32)], -1)[::-1])  # origin is bottom-left
        img.pixels.foreach_set(px.ravel())
        img.update()
        img.file_format = 'WEBP'
        img.filepath_raw = os.path.join(OUT, name + suffix + '.webp')
        bpy.context.scene.render.image_settings.quality = 72
        img.save()
        bpy.data.images.remove(img)
    print('[tex]', name)


# ------------------------------------------------------------------ the materials
def grass():
    """Mown turf, as on Gyeongju's tombs: fine upright blades, yellow-green and deeper green patches, a few thin spots."""
    n = N
    macro = fnoise(n, 2.2, 1, hi=0.015)
    patch = fnoise(n, 1.4, 2, hi=0.05)
    blade = fnoise(n, 0.2, 3, aniso=(1.0, 0.3), lo=0.1, hi=0.5)
    blade2 = fnoise(n, 0.2, 5, aniso=(0.4, 1.0), lo=0.1, hi=0.5)
    fine = fnoise(n, 0.0, 4, lo=0.2, hi=0.5)
    dark = col(0.11, 0.2, 0.045)
    mid = col(0.27, 0.4, 0.09)
    light = col(0.45, 0.55, 0.17)
    dry = col(0.55, 0.52, 0.22)
    t = smooth(0.35 * macro + 0.3 * patch, -1.5, 1.6)
    c = lerp(dark, mid, 0.35 + 0.65 * t)
    c = lerp(c, light, smooth(0.6 * blade + 0.5 * blade2 + 0.2 * patch, 0.3, 2.6))
    c = lerp(c, dry, smooth(macro * 0.6 - patch * 0.2, 1.1, 2.6) * 0.5)
    c = c * (1 + fine[..., None] * 0.10) * (1 + blade[..., None] * 0.06)
    h = blade * 0.7 + blade2 * 0.5 + fine * 0.5
    save('grass', c, normal_map(h, 0.9))


def soil():
    """Packed earth path with small pebbles."""
    n = N
    m1 = fnoise(n, 2.0, 11, hi=0.04)
    m2 = fnoise(n, 1.0, 12, lo=0.03, hi=0.4)
    f1, f2, idx, pts = voronoi(n, 28, 13)
    peb = smooth(f2 - f1, 0.0, 0.18)  # 0 at the edge of a pebble
    rid = hash01(idx)
    base = lerp(col(0.33, 0.25, 0.16), col(0.5, 0.4, 0.27), smooth(m1 * 0.5 + m2 * 0.3, -1, 1.6))
    pebc = lerp(col(0.42, 0.38, 0.33), col(0.62, 0.56, 0.48), rid)
    on = (smooth(f1, 0.55, 0.38) * (rid > 0.55))[..., None]
    c = base * (1 + m2[..., None] * 0.08)
    c = c * (1 - on) + pebc * on * (0.8 + 0.2 * peb[..., None])
    h = m2 * 0.2 + on[..., 0] * (0.8 - f1 * 0.9) * 1.2
    save('soil', c, normal_map(h, 1.6))


def granite():
    """Pale grey-pink Korean granite: feldspar, quartz and biotite specks, vertical rain stains, crustose lichen."""
    n = N
    base = fnoise(n, 1.4, 21, lo=0.005, hi=0.3)
    spk1 = fnoise(n, 0.0, 22, lo=0.1, hi=0.5)
    spk2 = fnoise(n, 0.0, 23, lo=0.14, hi=0.5)
    spk3 = fnoise(n, 0.0, 24, lo=0.2, hi=0.5)
    stain = fnoise(n, 2.2, 25, aniso=(1.0, 0.18), hi=0.08)
    lich = fnoise(n, 1.6, 26, lo=0.01, hi=0.16)
    grey = col(0.5, 0.49, 0.47)
    pink = col(0.68, 0.57, 0.5)
    quartz = col(0.86, 0.85, 0.82)
    biotite = col(0.07, 0.07, 0.07)
    c = lerp(grey, pink, smooth(base, -0.6, 1.4) * 0.7)
    c = lerp(c, quartz, smooth(spk1, 0.5, 1.6) * 0.8)
    c = lerp(c, biotite, smooth(spk2, 1.1, 1.9) * 0.9)
    c = c * (1 + spk3[..., None] * 0.1) * (1 + base[..., None] * 0.1)
    c = lerp(c, col(0.2, 0.16, 0.12), smooth(stain, 0.3, 1.9) * 0.55)
    crust = smooth(lich + 0.5 * spk3, 1.0, 1.9)
    c = lerp(c, lerp(col(0.62, 0.62, 0.4), col(0.78, 0.7, 0.38), smooth(spk3, -0.5, 1.5)), crust * 0.7)
    c = lerp(c, col(0.33, 0.4, 0.18), smooth(lich - base * 0.3, 2.0, 3.0) * 0.6)
    h = base * 0.4 + spk1 * 0.5 + spk3 * 0.45 + spk2 * 0.2
    save('granite', c, normal_map(h, 1.3))


def rubble():
    """Rough fieldstones laid dry or in earth mortar: rounded stones of several greys, dark joints, lichen."""
    n = N
    f1, f2, idx, pts = voronoi(n, 9, 31, stretch=(1.0, 1.25))
    rid = hash01(idx)
    fn = fnoise(n, 1.4, 32, lo=0.02, hi=0.45)
    spk = fnoise(n, 0.0, 33, lo=0.15, hi=0.5)
    lich = fnoise(n, 1.8, 34, lo=0.01, hi=0.2)
    edge = smooth(f2 - f1, 0.0, 0.22 + 0.08 * fn)
    stone = lerp(col(0.35, 0.34, 0.32), col(0.68, 0.64, 0.58), rid)
    stone = lerp(stone, col(0.55, 0.5, 0.4), smooth(fn, 0.4, 1.5) * 0.35)
    stone = stone * (1 + spk[..., None] * 0.1)
    stone = lerp(stone, col(0.5, 0.55, 0.3), smooth(lich + fn * 0.3, 1.2, 2.3) * 0.5)
    mortar = lerp(col(0.2, 0.17, 0.13), col(0.36, 0.31, 0.24), smooth(fn, -1, 1))
    c = lerp(mortar, stone, edge)
    h = edge * (0.8 - f1 * 0.5) + fn * 0.12 + spk * 0.05
    save('rubble', c, normal_map(h, 3.0))


def brick():
    """Fired grey brick, laid in the Liang way: three courses of long sides, then one of ends with a lotus."""
    n = N
    # 1 m tile: bricks 0.30 × 0.045 (rows 22 per metre, rounded to 20 for a clean tile): 5 courses × 4 rows = 20 rows
    rows = 20
    rh = n // rows
    ys, xs = np.mgrid[0:n, 0:n]
    row = ys // rh
    inrow = (ys % rh) / rh
    # long-side courses: bricks 0.30 m long (3 per tile + a little), end courses: 0.15 m
    kind = (row % 4 == 3)  # every fourth course shows the ends
    length = np.where(kind, n // 7, n // 3)  # ends are narrower to the eye
    off = (row // 2 % 2) * length // 2
    xo = (xs + off) % n
    bx = xo // np.maximum(length, 1)
    inx = (xo % np.maximum(length, 1)) / np.maximum(length, 1)
    rid = hash01(row * 131 + bx * 733)
    fn = fnoise(n, 1.0, 41, lo=0.02, hi=0.4)
    fine = fnoise(n, 0.0, 42, lo=0.15, hi=0.5)
    base = lerp(col(0.3, 0.3, 0.3), col(0.52, 0.5, 0.47), rid)
    base = lerp(base, col(0.46, 0.4, 0.34), smooth(fn, 0.5, 1.8) * 0.4)
    base = base * (1 + fine[..., None] * 0.08)
    mortar_w = 0.1
    joint = (inrow < mortar_w * 0.6) | (inrow > 1 - mortar_w * 0.6) | (inx < 0.012) | (inx > 0.988)
    # a lotus on the end bricks: eight petals as a function of angle, drawn in the brick's middle
    cx, cy = 0.5, 0.5
    u = (inx - cx) * length / rh  # in row-height units
    v = inrow - cy
    ang = np.arctan2(v, u)
    rad = np.sqrt(u * u + v * v)
    petal = (np.abs(np.cos(ang * 4)) * 0.28 + 0.12)
    lotus = kind & (rad < petal) & (rad > 0.06)
    c = np.where(joint[..., None], col(0.2, 0.19, 0.18) * (0.9 + 0.1 * fine[..., None]), base)
    c = np.where(lotus[..., None], c * 0.72, c)
    # the side bricks carry a net of fine lines
    net = (~kind) & (((xo + ys) % (rh // 2 + 1) < 2) | ((xo - ys) % (rh // 2 + 1) < 2))
    c = np.where((net & ~joint)[..., None], c * 0.88, c)
    h = np.where(joint, -1.0, 0.0) + fn * 0.12 + fine * 0.06 - lotus * 0.4 - net * 0.15
    save('brick', c, normal_map(h.astype(np.float64), 2.2))


def bark():
    """Korean red pine: orange-brown plates, dark fissures, grey lichen."""
    n = N
    f1, f2, idx, pts = voronoi(n, 10, 51, stretch=(1.0, 0.33))
    rid = hash01(idx)
    fn = fnoise(n, 1.2, 52, aniso=(1.0, 0.3), lo=0.02, hi=0.45)
    fine = fnoise(n, 0.0, 53, aniso=(1.0, 0.3), lo=0.1, hi=0.5)
    edge = smooth(f2 - f1, 0.0, 0.16)
    plate = lerp(col(0.4, 0.2, 0.11), col(0.74, 0.38, 0.18), rid)
    plate = lerp(plate, col(0.38, 0.3, 0.26), smooth(fn, 0.0, 1.4) * 0.55)
    plate = plate * (1 + fine[..., None] * 0.1)
    c = lerp(col(0.09, 0.05, 0.035), plate, edge)
    c = lerp(c, col(0.55, 0.56, 0.5), smooth(fn * 0.8 + 0.5 * fine, 1.8, 2.8) * 0.35)
    h = edge * 0.9 + fn * 0.1 + fine * 0.08
    save('bark', c, normal_map(h, 3.0))


def needle():
    """Pine foliage seen as a mass: dark green with short light needle streaks; used on clumps of leaves."""
    n = N // 2
    a = fnoise(n, 0.6, 61, aniso=(1.0, 0.18), lo=0.08, hi=0.5)
    b = fnoise(n, 0.6, 62, aniso=(0.2, 1.0), lo=0.08, hi=0.5)
    m = fnoise(n, 2.0, 63, hi=0.1)
    c = lerp(col(0.05, 0.11, 0.04), col(0.2, 0.34, 0.1), smooth(0.5 * a + 0.5 * b + 0.3 * m, -1.4, 1.8))
    c = lerp(c, col(0.42, 0.52, 0.2), smooth(a * b, 0.6, 2.6) * 0.55)
    save('needle', c, normal_map(a * 0.5 + b * 0.5, 1.2))


def wood():
    """Weathered timber: long grain with growth rings, fine fibres, darker checks."""
    n = N
    w = fnoise(n, 1.6, 71, aniso=(0.1, 1.0), lo=0.0, hi=0.3)
    ys, xs = np.mgrid[0:n, 0:n] / n
    ring = np.sin((xs * 16 + w * 1.1) * np.pi * 2) * 0.5 + 0.5
    ring = ring ** 1.6
    fine = fnoise(n, 0.3, 72, aniso=(0.06, 1.0), lo=0.06, hi=0.5)
    fib = fnoise(n, 0.0, 74, aniso=(0.03, 1.0), lo=0.15, hi=0.5)
    chk = smooth(fnoise(n, 0.2, 73, aniso=(0.04, 1.0), lo=0.1, hi=0.5), 1.8, 2.6)
    c = lerp(col(0.2, 0.14, 0.09), col(0.58, 0.44, 0.3), ring * 0.8 + 0.1)
    c = c * (1 + fine[..., None] * 0.12 + fib[..., None] * 0.1)
    c = lerp(c, col(0.04, 0.03, 0.02), chk * 0.85)
    c = lerp(c, col(0.5, 0.48, 0.44), smooth(w, 1.2, 2.4) * 0.3)
    h = ring * 0.4 + fine * 0.2 + fib * 0.15 - chk * 0.9
    save('wood', c, normal_map(h, 1.6))


def tile():
    """Grey roof tiles: alternating convex and concave columns, lap lines, soot and moss."""
    n = N
    ys, xs = np.mgrid[0:n, 0:n] / n
    cols = 12
    cell = xs * cols
    phase = cell % 1.0
    curve = np.sin(phase * np.pi)  # a half-round per column
    rows = 9
    ry = (ys * rows) % 1.0
    odd = (np.floor(cell) % 2 == 0)
    lap = smooth(ry, 0.0, 0.14) * (1 - 0.25 * ry)
    rid = hash01(np.floor(cell) * 7 + np.floor(ys * rows) * 31)
    fn = fnoise(n, 1.4, 81, lo=0.01, hi=0.4)
    fine = fnoise(n, 0.0, 82, lo=0.15, hi=0.5)
    base = lerp(col(0.16, 0.17, 0.18), col(0.33, 0.34, 0.34), rid)
    base = base * (0.6 + 0.4 * curve[..., None] * np.where(odd, 1.0, 0.6)[..., None] + 0.0)
    base = lerp(base, col(0.15, 0.22, 0.1), smooth(fn, 1.0, 2.2) * 0.45)
    base = base * (1 + fine[..., None] * 0.08) * (0.7 + 0.3 * lap[..., None])
    c = base
    h = curve * np.where(odd, 1.0, -0.6) + lap * 0.4 + fn * 0.08
    save('tile', c, normal_map(h, 2.2))


def water():
    """Sea water: deep teal, ripples; foam is painted on the vertices, not here."""
    n = N // 2
    r1 = fnoise(n, 1.8, 91, lo=0.01, hi=0.2)
    r2 = fnoise(n, 1.0, 92, lo=0.03, hi=0.4)
    c = lerp(col(0.02, 0.12, 0.16), col(0.09, 0.3, 0.34), smooth(r1 * 0.5 + r2 * 0.3, -1.5, 1.8))
    c = lerp(c, col(0.5, 0.7, 0.72), smooth(r2, 1.8, 3.0) * 0.25)
    save('water', c, normal_map(r1 * 0.7 + r2 * 0.5, 1.8))


for fn_ in (grass, soil, granite, rubble, brick, bark, needle, wood, tile, water):
    fn_()
print('[tex] done', OUT)
