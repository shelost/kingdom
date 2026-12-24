"""
Draws the painted-scroll look off the site, with the site's own GLSL and the map's own camera.

    python3 scripts/map-scroll/preview.py <work dir with h.npy> <out.png> <sheet x> <sheet y> <sheet units across> [el]

An offscreen OpenGL picture (moderngl, EGL), so a look can be judged without a browser or a dev server.
"""
import gzip
import json
import os
import re
import sys

import moderngl
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

from common import NTX, NTY, PAD, PER, R, ROOT, STEP, TH, TW

GL = os.path.join(ROOT, "src/lib/components/diagrams/three/scenes/map/scroll")
DATA = os.path.join(ROOT, "static/map-scroll")
W, OUT, CX, CY, SPAN = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6])
EL = float(sys.argv[6]) if len(sys.argv) > 6 else 0.64
LIFT = R["lift"]
SW, SH, SS = 1440, 900, 2


def glsl():
    out = {}
    for f in ("glsl.ts", "ground.glsl.ts", "mist.glsl.ts", "atlas.glsl.ts"):
        for name, body in re.findall(r"export const (\w+) = /\* glsl \*/ `(.*?)`;", open(os.path.join(GL, f)).read(), re.S):
            out[name] = body
    return out


G = glsl()
ctx = moderngl.create_standalone_context(backend="egl")


def binary(path, nx, ny):
    """pack.py's heights and trees back."""
    b = open(path, "rb").read()
    n = int.from_bytes(b[:4], "little")
    d = np.frombuffer(gzip.decompress(b[4 : 4 + n]), "u1").reshape(2, -1)
    z = np.cumsum((d[0].astype("i4") | (d[1].astype("i4") << 8)).astype("u2").astype("i2").reshape(ny, nx).astype("i4"), axis=1) * 2
    return z.astype("f4"), np.frombuffer(b[4 + n :], dtype=[("x", "<u2"), ("y", "<u2"), ("k", "u1"), ("s", "u1")])


# the window's cells: the near tiles close in, the far sheet from afar, as the site chooses
CALM = bool(os.environ.get("CALM"))
NEAR = SW / SPAN > 9 / 1.25 and not CALM
hh = SPAN * SH / SW / 2 / np.sin(EL)
i0, i1 = max(0, int((CX - SPAN / 2 - R["x"]) // TW)), min(NTX, int((CX + SPAN / 2 - R["x"]) // TW) + 1)
j0, j1 = max(0, int((CY - hh - R["y"]) // TH)), min(NTY, int((CY + hh - R["y"]) // TH) + 2)
BX, BY, BW_, BH_ = R["x"] + i0 * TW, R["y"] + j0 * TH, (i1 - i0) * TW, (j1 - j0) * TH
stands = []
if NEAR:
    K, KM, L = R["ink"], 8, round(1 / R["landStep"])
    ink = np.zeros((BH_ * K, BW_ * K), "u1")
    masks = np.zeros((BH_ * KM, BW_ * KM, 3), "u1")
    z = np.zeros((BH_ * L + 1, BW_ * L + 1), "f4")
    for j in range(j0, j1):
        for i in range(i0, i1):
            f = f"{DATA}/t/{i}-{j}"
            if not os.path.exists(f + ".bin"):
                continue
            y, x = (j - j0) * TH, (i - i0) * TW
            ink[y * K : (y + TH) * K, x * K : (x + TW) * K] = np.asarray(Image.open(f + ".webp"))[..., 0]
            masks[y * KM : (y + TH) * KM, x * KM : (x + TW) * KM] = np.asarray(Image.open(f + "m.webp"))[..., :3]
            zz, t = binary(f + ".bin", TW * L + 1, TH * L + 1)
            z[y * L : (y + TH) * L + 1, x * L : (x + TW) * L + 1] = zz
            stands.append(np.stack([BX + x + t["x"] / 65535 * TW, BY + y + t["y"] / 65535 * TH, t["k"], t["s"] / 255], -1))
else:
    K, KM, L = R["baseInk"], R["baseMask"], 1
    c = lambda a, k: a[(BY - R["y"]) * k : (BY - R["y"] + BH_) * k, (BX - R["x"]) * k : (BX - R["x"] + BW_) * k]
    ink = c(np.asarray(Image.open(f"{DATA}/ink.webp"))[..., 0], K)
    masks = c(np.asarray(Image.open(f"{DATA}/masks.webp"))[..., :3], KM)
    zz, t = binary(f"{DATA}/base.bin", R["w"] + 1, R["h"] + 1)
    z = zz[BY - R["y"] : BY - R["y"] + BH_ + 1, BX - R["x"] : BX - R["x"] + BW_ + 1]
    stands.append(np.stack([R["x"] + t["x"] / 65535 * R["w"], R["y"] + t["y"] / 65535 * R["h"], t["k"], t["s"] / 255], -1))
stands = np.concatenate(stands)
if CALM:
    z = binary(f"{DATA}/calm.bin", R["w"] + 1, R["h"] + 1)[0][BY - R["y"] : BY - R["y"] + BH_ + 1, BX - R["x"] : BX - R["x"] + BW_ + 1] * 0.9
    stands = stands[:0]
every = 1 if NEAR else 4
h = np.load(f"{W}/h.npy", mmap_mode="r")[PAD + (BY - R["y"]) * PER : PAD + (BY - R["y"] + BH_) * PER : every, PAD + (BX - R["x"]) * PER : PAD + (BX - R["x"] + BW_) * PER : every]
ny, nx = z.shape
x, y = np.meshgrid(BX + np.arange(nx) / L, BY + np.arange(ny) / L)
gzy, gzx = np.gradient(z * LIFT, 1 / L)
nrm = np.stack([-gzx, np.ones_like(z), -gzy], -1)
nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
v = np.concatenate([np.stack([x, y, z * LIFT], -1), nrm], -1).astype("f4").reshape(-1, 6)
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


sea = (h <= 0.5).astype("f4")
near = gaussian_filter(1 - sea, 2.2 / STEP / every)
K = 16 if NEAR else 6
riv = Image.new("L", (BW_ * K, BH_ * K), 0)
d = ImageDraw.Draw(riv)
for name, pts in json.load(open(os.path.join(ROOT, "src/lib/data/rivers-traced.json"))).items():
    n = len(pts)
    for i in range(n - 1):
        w = max(0.75 * 2 * (0.1 + 0.42 * (i / n) ** 2) * K, 1.4 * SPAN / SW * K)
        p = [((q[0] - BX) * K, (q[1] - BY) * K) for q in pts[i : i + 2]]
        d.line(p, fill=255, width=max(2, round(w)))
        d.ellipse([p[1][0] - w / 2, p[1][1] - w / 2, p[1][0] + w / 2, p[1][1] + w / 2], fill=255)
rivers = gaussian_filter(np.asarray(riv, dtype="f4"), 1.0).astype("u1")
coast = np.stack([sea, near], -1)

vs = """
#version 330
in vec3 at; in vec3 nn; uniform mat4 vp; out vec2 s; out float hgt; out vec3 nrm;
void main() { nrm = nn; s = at.xy; hgt = at.z; gl_Position = vp * vec4(at.x, at.z, at.y, 1.0); }
"""
fs = (
    "#version 330\n#define texture2D texture\n#define TIME " + os.environ.get("T", "20.0") + "\n#define WIDE " + f"{np.log2(KM * 7):.2f}" + "\n#define NIGHT " + os.environ.get("NIGHT", "0.0") + "\nin vec2 s; in float hgt; in vec3 nrm; out vec4 o;\nuniform sampler2D uInk, uMasks, uCoast, uRiver; uniform vec4 box; uniform vec3 paper;\n"
    + G["SCROLL_NOISE"] + G["SCROLL_PAPER"] + G["SCROLL_FIELDS"] + G["SCROLL_INK"] + G["SCROLL_SEA"] + G["SCROLL_NIGHT"] + G["SCROLL_GROUND"] + G["MIST"] + G["ATLAS"]
    + "".join(f"#define {k}\n" for k in ("DREAM", "ATLAS") if os.environ.get(k))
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
#ifdef DREAM
	float near = smoothstep(0.03, 0.60, textureLod(uMasks, uv, WIDE).b * 0.6 + textureLod(uMasks, uv, WIDE + 1.3).b * 0.6);
	float soft = texture(uInk, uv, 1.2).r;
	wash.a = 0.30 + 0.35 * (1.0 - smoothstep(0.0, 5.0, abs(edge)));
	c = mistLand(s, px, TIME, hgt, normalize(nrm), soft, k.r, k.g, k.b, near, wash, NIGHT);
	c = mix(c, mistRiver(s, TIME, NIGHT), smoothstep(0.15, 0.65, r));
	float off = (0.5 - co.g) * 5.5;
	c = mix(c, mistSea(s, px, TIME, max(off, 0.0), NIGHT), smoothstep(0.25, 0.75, co.r));
	o = vec4(c, 1.0);
	return;
#endif
#ifdef ATLAS
	float far = aFar(min(length(dFdx(s)), length(dFdy(s))) * 2.0);
	float soft = texture(uInk, uv, 0.6).r;
	float off = max((0.5 - co.g) * 5.5, 0.0);
	float border = max(1.0 - smoothstep(0.0, mix(1.2, 5.0, far), abs(edge)), (1.0 - smoothstep(0.0, 2.2, (co.g - 0.5) * 5.5)) * 0.6 * far);
	wash.a = 1.0;
	c = atlasLand(s, px, far, hgt, normalize(nrm), soft, k.r, k.g, k.b, border, wash, NIGHT);
	c = mix(c, atlasRiver(far, NIGHT), smoothstep(0.25, 0.6, r));
	c = mix(c, atlasSea(s, px, far, TIME, off, NIGHT), smoothstep(0.35, 0.65, co.r));
	c = mix(c, atlasLine(far, NIGHT), max((1.0 - smoothstep(0.0, 0.3, abs(co.r - 0.5))) * 0.7 * far, 1.0 - smoothstep(0.0, 1.6, abs(edge) / px)) * step(co.r, 0.8));
	o = vec4(c, 1.0);
	return;
#endif
	float open = smoothstep(0.35, 0.65, co.r);
	float wet = max(open, smoothstep(0.35, 0.6, r));
	c = mix(c, vec3(0.20, 0.25, 0.27), (smoothstep(0.12, 0.35, r) - smoothstep(0.35, 0.6, r)) * 0.55 * (1.0 - open));
	vec3 w = scrollSea(s, px, 0.0, smoothstep(0.02, 0.55, co.g), paper, NIGHT);
	c = mix(c, w, wet);
	/* the shore, one dark brushed line */
	float shore = (1.0 - smoothstep(0.0, 0.32, abs(co.r - 0.5))) * (0.45 + 0.55 * sNoise(s * 1.7));
	c = mix(c, vec3(0.16, 0.21, 0.24), shore * 0.75);
	o = vec4(c, 1.0);
}
"""
)
prog = ctx.program(vertex_shader=vs, fragment_shader=fs)
fbo = ctx.framebuffer([ctx.texture((SW * SS, SH * SS), 4)], ctx.depth_renderbuffer((SW * SS, SH * SS)))
fbo.use()
paper = (0.090, 0.106, 0.165) if os.environ.get("NIGHT") else (0.957, 0.930, 0.862)
if os.environ.get("DREAM"):
    paper = (0.075, 0.095, 0.155) if os.environ.get("NIGHT") else (0.925, 0.940, 0.945)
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
prog["box"] = (BX, BY, BW_, BH_)
if "paper" in prog:
    prog["paper"] = paper
for i, (n, t) in enumerate([("uInk", tex(ink, 1)), ("uMasks", tex(masks, 3)), ("uCoast", tex((coast.clip(0, 1) * 255).astype("u1"), 2)), ("uRiver", tex(rivers, 1))]):
    t.use(i)
    if n in prog:
        prog[n] = i
noise.use(5)
if "uCalm" in prog:
    prog["uCalm"] = float(CALM)
prog["uNoise"] = 5
vao = ctx.vertex_array(prog, [(ctx.buffer(v.tobytes()), "3f 3f", "at", "nn")], ctx.buffer(idx.tobytes()))
vao.render()
extra = os.path.join(ROOT, "scripts/map-scroll/preview_trees.py")
if len(stands):
    exec(open(extra).read())
im = Image.frombytes("RGB", (SW * SS, SH * SS), fbo.read(components=3)).transpose(Image.FLIP_TOP_BOTTOM).resize((SW, SH), Image.LANCZOS)
im.save(OUT)
