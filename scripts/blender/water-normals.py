"""
The river's surface, from Blender's Ocean modifier: a tileable normal map of wind waves on open water,
for the hall of vehicles' river (src/lib/stage/build/hall.ts, layRiver) and any stage water after it.

Blender's Ocean is a Tessendorf FFT ocean: its height field repeats exactly every `spatial_size`
metres, so the tile has no seam. We read the generated heights (choppiness 0, a pure height field),
upsample them by Fourier interpolation to the image size, take the slopes spectrally (exact and
seamless), and write the slopes as an OpenGL-style normal map's red and green. The blue channel holds the crest
mask (where the surface is highest and sharpest), for glints and white water; it rides in blue, and
the shader rebuilds the normal's z from red and green.

    ~/blender/blender -b --python scripts/blender/water-normals.py -- static/models/halls/water-normal.webp [--size 1024]

INVENTION: the sea state (a light breeze over a broad river); RECORD: none needed, this is water.
"""
import sys
import numpy as np
import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = argv[0] if argv else 'static/models/halls/water-normal.webp'
N = int(argv[argv.index('--size') + 1]) if '--size' in argv else 1024

SPATIAL = 24.0  # metres the tile spans in the world
bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('ocean')
ob = bpy.data.objects.new('ocean', me)
bpy.context.scene.collection.objects.link(ob)
m = ob.modifiers.new('Ocean', 'OCEAN')
m.geometry_mode = 'GENERATE'
m.resolution = m.viewport_resolution = 32
m.spatial_size = int(SPATIAL)
m.size = 1
m.repeat_x = m.repeat_y = 1
m.choppiness = 0.0
m.wave_scale = 1.0
m.wind_velocity = 4.0  # a light breeze, m/s
m.wave_alignment = 0.35
m.wave_direction = 0.6
m.damping = 0.5
m.depth = 20
m.random_seed = 7
m.time = 3.0

dg = bpy.context.evaluated_depsgraph_get()
mesh = ob.evaluated_get(dg).to_mesh()
co = np.empty(len(mesh.vertices) * 3)
mesh.vertices.foreach_get('co', co)
co = co.reshape(-1, 3)
xs = np.unique(np.round(co[:, 0], 5))
ys = np.unique(np.round(co[:, 1], 5))
n = len(xs)
H = np.zeros((len(ys), n))
ix = np.searchsorted(xs, np.round(co[:, 0], 5))
iy = np.searchsorted(ys, np.round(co[:, 1], 5))
H[iy, ix] = co[:, 2]
# the grid includes both edges of one period: they are the same samples, so drop the last row and column
if np.allclose(H[:, 0], H[:, -1], atol=1e-4) and np.allclose(H[0], H[-1], atol=1e-4):
	H = H[:-1, :-1]
else:
	print('[water] warning: the edges differ; the tile may show a seam', np.abs(H[:, 0] - H[:, -1]).max())
k = H.shape[0]
print(f'[water] ocean grid {k}x{H.shape[1]}, height {H.min():.3f}..{H.max():.3f} m')

# Fourier upsample to N x N, and slopes from the spectrum (seamless, exact for a periodic field)
F = np.fft.fft2(H)
P = np.zeros((N, N), complex)
h = min(k, N) // 2
P[:h, :h] = F[:h, :h]
P[:h, -h:] = F[:h, -h:]
P[-h:, :h] = F[-h:, :h]
P[-h:, -h:] = F[-h:, -h:]
P *= (N * N) / (k * k)
f = np.fft.fftfreq(N, d=SPATIAL / N)  # cycles per metre
FX, FY = np.meshgrid(f, f)
hi = np.real(np.fft.ifft2(P))
dx = np.real(np.fft.ifft2(P * 2j * np.pi * FX))
dy = np.real(np.fft.ifft2(P * 2j * np.pi * FY))
lap = np.real(np.fft.ifft2(P * -(2 * np.pi) ** 2 * (FX ** 2 + FY ** 2)))

# the slopes scaled to a calm surface: their spread is set, whatever the sea state gave
S = 0.22 / max(1e-6, float(np.sqrt((dx * dx + dy * dy).mean())))
nx, ny = -dx * S, -dy * S
nz = np.ones_like(nx)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nx, ny, nz = nx / ln, ny / ln, nz / ln
crest = np.clip((hi - hi.mean()) / (hi.std() * 2.2), 0, 1) * np.clip(-lap / (np.abs(lap).std() * 2.5), 0, 1)
crest = np.clip(crest * 3.0, 0, 1)

# R and G are the slopes (the normal's x and y, OpenGL convention); B is the crest mask, not the normal's
# z, which the shader rebuilds: a WebP drops the colour wherever alpha is 0, so nothing rides in alpha
rgba = np.stack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, crest, np.ones_like(nx)], -1).astype(np.float32)
img = bpy.data.images.new('water-normal', N, N, alpha=False, float_buffer=False)
img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(rgba.ravel())
img.filepath_raw = out
ext = out.rsplit('.', 1)[-1].lower()
img.file_format = {'webp': 'WEBP', 'png': 'PNG', 'jpg': 'JPEG'}[ext]
sc = bpy.context.scene
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = img.file_format
sc.render.image_settings.color_mode = 'RGB'
if ext == 'webp':
	sc.render.image_settings.quality = 92
img.save_render(out, scene=sc)
print(f'[water] wrote {out} {N}x{N}, tile {SPATIAL} m')
