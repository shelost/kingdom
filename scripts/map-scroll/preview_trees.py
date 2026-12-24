# run inside preview.py: the painted stands, as cards facing the camera
from scipy.ndimage import map_coordinates as _mc

rec = np.fromfile(os.path.join(ROOT, "static/map-scroll/silla/trees.bin"), dtype=[("x", "<u2"), ("y", "<u2"), ("k", "u1"), ("s", "u1")])
tx, ty = rec["x"] / 65535 * R["w"] + R["x"], rec["y"] / 65535 * R["h"] + R["y"]
tz = _mc(land, [(ty - R["y"]) / R["step"], (tx - R["x"]) / R["step"]], order=1) * LIFT
inst = np.stack([tx, ty, tz, rec["k"], rec["s"] / 255], -1).astype("f4")
tp = ctx.program(
    vertex_shader="#version 330\nin vec2 corner; in vec3 at; in vec2 ks; uniform mat4 vp; uniform vec2 per; out vec2 uv;\n" + G["SCROLL_TREE_UV"] + """
void main() {
	uv = scrollTreeUv(corner, ks.x);
	vec4 p = vp * vec4(at.x, at.z, at.y, 1.0);
	float s = ks.y * 0.92;
	p.xy += vec2((corner.x - 0.5) * s, (corner.y - 0.10) * s) * per;
	p.z -= 0.0012;
	gl_Position = p;
}""",
    fragment_shader="#version 330\nin vec2 uv; uniform sampler2D uTree; out vec4 o; void main() { vec4 t = texture(uTree, uv); if (t.a < 0.42) discard; o = vec4(t.rgb, 1.0); }",
)
tp["vp"].write(vp.tobytes())
tp["per"] = (1 / hw, 1 / hh)
timg = np.asarray(Image.open(os.path.join(ROOT, "static/map-scroll/silla/trees.webp")).convert("RGBA"))[::-1]
tt = tex(timg, 4)
tt.use(0)
tp["uTree"] = 0
quad = np.array([0, 0, 1, 0, 0, 1, 1, 1], "f4")
ctx.vertex_array(tp, [(ctx.buffer(quad.tobytes()), "2f", "corner"), (ctx.buffer(inst.tobytes()), "3f 2f/i", "at", "ks")]).render(moderngl.TRIANGLE_STRIP, instances=len(inst))
