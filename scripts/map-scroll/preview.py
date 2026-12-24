"""
Draws the painted-scroll look off the site, with the site's own GLSL and the map's own camera.

    python3 scripts/map-scroll/preview.py <work dir> <out.png> <sheet x> <sheet y> <sheet units across> [el]

An offscreen OpenGL picture (moderngl, EGL), so a look can be judged without a browser or a dev server.
"""
import json
import os
import re
import sys

import moderngl
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../..")
GL = os.path.join(ROOT, "src/lib/components/diagrams/three/scenes/map/scroll")
R = json.load(open(os.path.join(HERE, "region.json")))
W, OUT, CX, CY, SPAN = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6])
EL = float(sys.argv[6]) if len(sys.argv) > 6 else 0.64
LIFT = 0.0036
SW, SH, SS = 1440, 900, 2


def glsl():
    out = {}
    for f in ("glsl.ts", "ground.glsl.ts"):
        for name, body in re.findall(r"export const (\w+) = /\* glsl \*/ `(.*?)`;", open(os.path.join(GL, f)).read(), re.S):
            out[name] = body
    return out


G = glsl()
ctx = moderngl.create_standalone_context(backend="egl")
land = np.load(f"{W}/land.npy")
h = np.load(f"{W}/h.npy")
S = 2
z = land[::S, ::S]
ny, nx = z.shape
st = R["step"] * S
x, y = np.meshgrid(R["x"] + np.arange(nx) * st, R["y"] + np.arange(ny) * st)
v = np.stack([x, y, z * LIFT], -1).astype("f4").reshape(-1, 3)
a = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
idx = np.stack([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], -1).astype("i4").ravel()


def tex(arr, comps, mip=True):
    arr = np.ascontiguousarray(arr)
    t = ctx.texture((arr.shape[1], arr.shape[0]), comps, arr.tobytes())
    if mip:
        t.build_mipmaps()
        t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
        t.anisotropy = 8
    t.repeat_x = t.repeat_y = False
    return t


# the brush's noise tile, as materials.ts makes it
tile, seed = np.zeros(65536, dtype="u1"), 1751
for i in range(65536):
    seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
    tile[i] = seed >> 24
noise = ctx.texture((256, 256), 1, tile.tobytes())
noise.filter = (moderngl.LINEAR, moderngl.LINEAR)


ink = np.load(f"{W}/ink_final.npy")
m = np.load(f"{W}/masks.npz")
masks = (np.stack([m["field"], m["wood"], m["mass"]], -1).astype("f4").clip(0, 1) * 255).astype("u1")
sea = (h <= 0.5).astype("f4")
near = gaussian_filter(1 - sea, 2.2 / R["step"])
K = 16
riv = Image.new("L", (R["w"] * K, R["h"] * K), 0)
d = ImageDraw.Draw(riv)
for name, pts in json.load(open(os.path.join(ROOT, "src/lib/data/rivers-traced.json"))).items():
    n = len(pts)
    for i in range(n - 1):
        w = 2 * (0.1 + 0.42 * (i / n) ** 2) * K
        p = [((q[0] - R["x"]) * K, (q[1] - R["y"]) * K) for q in pts[i : i + 2]]
        d.line(p, fill=255, width=max(2, round(w)))
        d.ellipse([p[1][0] - w / 2, p[1][1] - w / 2, p[1][0] + w / 2, p[1][1] + w / 2], fill=255)
rivers = gaussian_filter(np.asarray(riv, dtype="f4"), 1.0).astype("u1")
coast = np.stack([sea, near], -1)

vs = """
#version 330
in vec3 at; uniform mat4 vp; out vec2 s; out float hgt;
void main() { s = at.xy; hgt = at.z; gl_Position = vp * vec4(at.x, at.z, at.y, 1.0); }
"""
fs = (
    "#version 330\n#define texture2D texture\n#define NIGHT " + os.environ.get("NIGHT", "0.0") + "\nin vec2 s; in float hgt; out vec4 o;\nuniform sampler2D uInk, uMasks, uCoast, uRiver; uniform vec4 box; uniform vec3 paper;\n"
    + G["SCROLL_NOISE"] + G["SCROLL_PAPER"] + G["SCROLL_FIELDS"] + G["SCROLL_INK"] + G["SCROLL_SEA"] + G["SCROLL_NIGHT"] + G["SCROLL_GROUND"]
    + """
void main() {
	vec2 uv = (s - box.xy) / box.zw;
	float px = max(length(dFdx(s)), length(dFdy(s)));
	float ink = texture(uInk, uv).r;
	vec3 k = texture(uMasks, uv).rgb;
	vec2 co = texture(uCoast, uv).rg;
	/* a stand-in for the painted borders: Silla east of a line, Baekje west */
	float edge = s.x - (346.0 + 6.0 * sin(s.y * 0.09) + (sNoise(s * 0.6) - 0.5) * 2.0 + (s.y - 610.0) * 0.05);
	vec3 silla = vec3(0.45, 0.60, 0.88), baekje = vec3(0.95, 0.80, 0.42);
	float aa = max(px, 0.05);
	vec4 wash = vec4(mix(baekje, silla, smoothstep(-aa, aa, edge)), 0.20);
	wash.a += 0.45 * (1.0 - smoothstep(0.0, 1.6, abs(edge)));
	vec3 c = scrollGround(s, px, ink, k.r, k.g, k.b, wash, paper, NIGHT);
	float r = texture(uRiver, uv).r;
	float open = smoothstep(0.35, 0.65, co.r);
	float wet = max(open, smoothstep(0.35, 0.6, r));
	c = mix(c, vec3(0.20, 0.25, 0.27), (smoothstep(0.12, 0.35, r) - smoothstep(0.35, 0.6, r)) * 0.55 * (1.0 - open));
	vec3 w = scrollSea(s, px, 0.0, smoothstep(0.02, 0.55, co.g), paper, NIGHT);
	c = mix(c, w, wet);
	/* the shore, one dark brushed line */
	float shore = (1.0 - smoothstep(0.0, 0.32, abs(co.r - 0.5))) * (0.45 + 0.55 * sNoise(s * 1.7));
	c = mix(c, vec3(0.16, 0.21, 0.24), shore * 0.75);
	/* the scroll's edge */
	vec2 e = min(uv, 1.0 - uv) * box.zw;
	float rim = min(e.x, e.y) + (sFbm(s * 0.35) - 0.5) * 9.0;
	c = mix(scrollPaper(s, px, paper), c, smoothstep(0.5, 6.0, rim));
	o = vec4(c, 1.0);
}
"""
)
prog = ctx.program(vertex_shader=vs, fragment_shader=fs)
fbo = ctx.framebuffer([ctx.texture((SW * SS, SH * SS), 4)], ctx.depth_renderbuffer((SW * SS, SH * SS)))
fbo.use()
paper = (0.090, 0.106, 0.165) if os.environ.get("NIGHT") else (0.957, 0.930, 0.862)
ctx.clear(*paper)
ctx.enable(moderngl.DEPTH_TEST)
hw = SPAN / 2
hh = hw * SH / SW
f = np.array([0, -np.sin(EL), -np.cos(EL)])
r = np.array([1.0, 0, 0])
u = np.cross(r, f)
c = np.array([CX, 0, CY])
eye = c - f * 300
view = np.eye(4)
view[0, :3], view[1, :3], view[2, :3] = r, u, -f
view[:3, 3] = -view[:3, :3] @ eye
proj = np.diag([1 / hw, 1 / hh, -2 / 599.9, 1.0])
proj[2, 3] = -600.1 / 599.9
vp = (proj @ view).T.astype("f4")
prog["vp"].write(vp.tobytes())
prog["box"] = (R["x"], R["y"], R["w"], R["h"])
prog["paper"] = paper
for i, (n, t) in enumerate([("uInk", tex(ink, 1)), ("uMasks", tex(masks, 3)), ("uCoast", tex((coast.clip(0, 1) * 255).astype("u1"), 2)), ("uRiver", tex(rivers, 1))]):
    t.use(i)
    if n in prog:
        prog[n] = i
noise.use(5)
prog["uNoise"] = 5
vao = ctx.vertex_array(prog, [(ctx.buffer(v.tobytes()), "3f", "at")], ctx.buffer(idx.tobytes()))
vao.render()
extra = os.path.join(HERE, "preview_trees.py")
if os.path.exists(extra):
    exec(open(extra).read())
im = Image.frombytes("RGB", (SW * SS, SH * SS), fbo.read(components=3)).transpose(Image.FLIP_TOP_BOTTOM).resize((SW, SH), Image.LANCZOS)
im.save(OUT)
