# run inside preview.py: the painted stands, as cards facing the camera
from scipy.ndimage import map_coordinates as _mc

tx, ty = stands[:, 0], stands[:, 1]
tz = _mc(z, [(ty - BY) * L, (tx - BX) * L], order=1, mode="nearest") * LIFT
few = 1.0 if NEAR else float(np.clip(11 / (0.62 * 1.25 * SW / SPAN), 1, 3.6))
if not NEAR:  # the site's own thinning
    share = np.clip((0.62 * 1.25 * SW / SPAN - 2.8) / 2.7, 0, 1)
    few *= np.random.default_rng(1).uniform(0, 1, len(tx)) < share
inst = np.stack([tx, ty, tz, stands[:, 2], stands[:, 3] * few], -1).astype("f4")
tp = ctx.program(
    vertex_shader="#version 330\nin vec2 corner; in vec3 at; in vec2 ks; uniform mat4 vp; uniform vec2 per; out vec2 uv;\n#define SIZE " + ("0.72" if os.environ.get("DREAM") else "0.92") + "\n" + G["SCROLL_TREE_UV"] + """
void main() {
	uv = scrollTreeUv(corner, ks.x);
	vec4 p = vp * vec4(at.x, at.z, at.y, 1.0);
	float s = ks.y * SIZE;
	p.xy += vec2((corner.x - 0.5) * s, (corner.y - 0.10) * s) * per;
	p.z -= 0.0012;
	gl_Position = p;
}""",
    fragment_shader="#version 330\n#define texture2D texture\n#define NIGHT " + os.environ.get("NIGHT", "0.0") + "\nin vec2 uv; uniform sampler2D uTree; out vec4 o;\n" + G["SCROLL_NOISE"] + G["MIST"] + G["ATLAS"] + "void main() { vec4 t = texture(uTree, uv); if (t.a < 0.42) discard; o = vec4("
    + ("mistTree(t.rgb, fract(uv.y * 4.0), NIGHT)" if os.environ.get("DREAM") else "atlasTree(t.rgb, fract(uv.y * 4.0), NIGHT)" if os.environ.get("ATLAS") else "t.rgb") + ", 1.0); }",
)
tp["vp"].write(vp.tobytes())
tp["per"] = (1 / hw, 1 / hh)
timg = np.asarray(Image.open(os.path.join(ROOT, "static/map-scroll/trees.webp")).convert("RGBA"))[::-1]
tt = tex(timg, 4)
tt.use(0)
tp["uTree"] = 0
if "uNoise" in tp:
    tp["uNoise"] = 5
quad = np.array([0, 0, 1, 0, 0, 1, 1, 1], "f4")
ctx.vertex_array(tp, [(ctx.buffer(quad.tobytes()), "2f", "corner"), (ctx.buffer(inst.tobytes()), "3f 2f/i", "at", "ks")]).render(moderngl.TRIANGLE_STRIP, instances=len(inst))
