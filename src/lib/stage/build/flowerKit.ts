import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The workshop for the flowers of the Western Field: petals, stems and leaves cut in code, hung on one
 * skeleton per plant, and moved by a small spring-and-damper model of a plant.
 *
 * Every part hangs from a joint. A joint bends two ways about its rest pose, like a stalk: it springs
 * back at its own natural frequency, loses energy to damping, is pushed by the air moving across it
 * (drag goes with the square of the speed) and lags behind its own base when that base is carried
 * (inertia). Stems are chains of joints, so a gust bends the foot a little and the tip a lot; a petal
 * is one stiff joint, so it flutters fast and small. Nothing is keyframed: the hall carrying a stand
 * forward, a picked flower turning, and the wind all reach the plant the same way, as forces.
 *
 * The geometry of each plant is merged into a few skinned meshes, one per material, so a flower of
 * sixty petals still draws in a handful of calls.
 */

export type RGBA = [number, number, number, number];
export type ColorFn = (u: number, v: number, out: RGBA) => void;

/* ------------------------------------------------------------------ small maths */

export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function rng(seed: number): () => number {
	let s = (seed * 2654435761) >>> 0 || 1;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

/** Linear-space colour from a hex, as vertex colours want it. */
export function lin(hex: string): [number, number, number] {
	const c = new THREE.Color(hex);
	return [c.r, c.g, c.b];
}

export function mixInto(out: RGBA, a: [number, number, number], b: [number, number, number], t: number, alpha = 1): RGBA {
	out[0] = lerp(a[0], b[0], t);
	out[1] = lerp(a[1], b[1], t);
	out[2] = lerp(a[2], b[2], t);
	out[3] = alpha;
	return out;
}

/** A petal's colour: base to tip, an edge colour toward the margins, veins and a vertex alpha. */
export function petalPaint(o: {
	base: string;
	tip: string;
	edge?: string;
	/** How hard the edge colour takes the margin (0 none, 1 all of it). */
	edgeK?: number;
	/** Exponent on the base-to-tip ramp. */
	pow?: number;
	veins?: number;
	veinK?: number;
	vein?: string;
	/** Fade to transparent over the tip (0..1 where the fade starts), for petals that go to smoke or air. */
	fadeFrom?: number;
	/** Base colour held at the very heart, for a throat of another colour. */
	throat?: string;
	throatTo?: number;
}): ColorFn {
	const a = lin(o.base);
	const b = lin(o.tip);
	const e = o.edge ? lin(o.edge) : b;
	const vn = o.vein ? lin(o.vein) : null;
	const th = o.throat ? lin(o.throat) : null;
	return (u, v, out) => {
		const t = Math.pow(u, o.pow ?? 1);
		mixInto(out, a, b, t);
		const m = smooth(0.45, 1, Math.abs(v)) * (o.edgeK ?? 0);
		if (m > 0) mixInto(out, [out[0], out[1], out[2]], e, m);
		if (th) {
			const k = 1 - smooth(0, o.throatTo ?? 0.25, u);
			mixInto(out, [out[0], out[1], out[2]], th, k);
		}
		if (vn && o.veins) {
			const line = Math.pow(Math.abs(Math.cos(v * o.veins * Math.PI * 0.5 + u * 0.8)), 18);
			mixInto(out, [out[0], out[1], out[2]], vn, line * (o.veinK ?? 0.35) * (1 - u * 0.5));
		}
		out[3] = o.fadeFrom != null ? 1 - smooth(o.fadeFrom, 1, u) : 1;
	};
}

/* ------------------------------------------------------------------ petals and leaves */

export type Shape = (u: number) => number;

export const SHAPES = {
	/** Widest above the middle, a soft point. */
	ovate: (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8),
	/** A narrow claw, then broad and rounded over the top: rose, peony, poppy. */
	round: (u: number) => {
		const b = Math.min(1, u / 0.38);
		const top = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.58) / 0.42), 2)));
		return (0.22 + 0.78 * Math.sin((b * Math.PI) / 2)) * top;
	},
	/** Long and pointed: sunflower rays. */
	lance: (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 1.15),
	/** Narrow at the foot, wide and blunt at the top: a fan. */
	fan: (u: number) => (0.12 + 0.88 * Math.pow(u, 0.55)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.72) / 0.28), 2))),
	/** A sword leaf: full width almost at once, tapering to a point. */
	strap: (u: number) => Math.min(1, u * 8) * Math.pow(1 - u, 0.45),
	/** A broad heart-based leaf: sunflower, camellia. */
	cordate: (u: number) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8)), 0.75) * (u < 0.12 ? 0.55 + u * 3.75 : 1),
	/** One lobe of a heart: round, widest a little above the middle. */
	lobe: (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.55),
	/** A thread that keeps its width to the end. */
	ribbon: (u: number) => Math.min(1, u * 10) * (1 - Math.pow(u, 6) * 0.6)
} satisfies Record<string, Shape>;

export type PetalOpts = {
	len: number;
	wid: number;
	shape?: Shape;
	/** Edges rise toward the front, as a fraction of the half width. */
	cup?: number;
	/** The midrib folds into a V (positive) or a ridge (negative). */
	keel?: number;
	/** The whole petal curves toward its front (+) or back (−), radians from foot to tip. */
	bend?: number;
	/** Extra roll over the last third. */
	curl?: number;
	/** The margins roll back, as rose petals do. */
	roll?: number;
	/** Wavy margins: depth in metres and how many waves. */
	ruffle?: number;
	ruffleN?: number;
	/** Fan ribs across the blade. */
	ribs?: number;
	ribN?: number;
	/** Turn about the midrib, radians foot to tip. */
	twist?: number;
	/** Torn margins, as a fraction of the width. */
	tear?: number;
	tearN?: number;
	seed?: number;
	nu?: number;
	nv?: number;
	paint: ColorFn;
};

/**
 * A petal or a leaf, foot at the origin, running up +Y, its face toward +Z.
 * A spine is bent along its length, the blade is laid across it, and the margins are cupped,
 * rolled, ruffled, ribbed and torn from there.
 */
export function petalGeo(o: PetalOpts): THREE.BufferGeometry {
	const nu = o.nu ?? 14;
	const nv = o.nv ?? 8;
	const r = rng(o.seed ?? 1);
	const ph = r() * 10;
	const ph2 = r() * 10;
	const shape = o.shape ?? SHAPES.ovate;
	const pos: number[] = [];
	const col: number[] = [];
	const uv: number[] = [];
	const c: RGBA = [1, 1, 1, 1];
	// the spine, bent in the petal's YZ plane
	const spine: { y: number; z: number; th: number }[] = [];
	let y = 0;
	let z = 0;
	let th = 0;
	for (let i = 0; i <= nu; i++) {
		const u = i / nu;
		spine.push({ y, z, th });
		const du = 1 / nu;
		th += (o.bend ?? 0) * du + (o.curl ?? 0) * (smooth(0.62, 1, u + du) - smooth(0.62, 1, u));
		y += Math.cos(th) * o.len * du;
		z += Math.sin(th) * o.len * du;
	}
	const tearN = o.tearN ?? 7;
	for (let i = 0; i <= nu; i++) {
		const u = i / nu;
		const s = spine[i];
		const ny = -Math.sin(s.th);
		const nz = Math.cos(s.th);
		for (let j = 0; j <= nv; j++) {
			const v = -1 + (2 * j) / nv;
			const av = Math.abs(v);
			let hw = (o.wid / 2) * shape(u);
			if (o.tear) {
				const jag = Math.pow(Math.max(0, Math.sin(u * tearN * Math.PI + ph + (v > 0 ? 0 : 2.1))), 3);
				hw *= 1 - o.tear * jag * smooth(0.25, 0.9, u) * smooth(0.4, 1, av);
			}
			let x = v * hw;
			let h = (o.cup ?? 0) * hw * v * v + (o.keel ?? 0) * hw * av;
			if (o.ruffle) h += o.ruffle * av * av * Math.sin(u * (o.ruffleN ?? 5) * Math.PI + ph2 + v * 1.7) * smooth(0.15, 0.8, u);
			if (o.ribs) h += o.ribs * Math.cos(v * (o.ribN ?? 7) * Math.PI) * smooth(0, 0.5, u) * (1 - av * 0.4);
			if (o.roll) {
				const k = smooth(0.5, 1, av) * smooth(0.25, 0.85, u);
				h -= o.roll * hw * k * 0.9;
				x *= 1 - o.roll * 0.22 * k;
			}
			const a = (o.twist ?? 0) * u;
			const ca = Math.cos(a);
			const sa = Math.sin(a);
			const xx = x * ca - h * sa;
			const hh = x * sa + h * ca;
			pos.push(xx, s.y + ny * hh, s.z + nz * hh);
			o.paint(u, v, c);
			col.push(c[0], c[1], c[2], c[3]);
			uv.push((v + 1) / 2, u);
		}
	}
	const idx: number[] = [];
	const row = nv + 1;
	for (let i = 0; i < nu; i++)
		for (let j = 0; j < nv; j++) {
			const a = i * row + j;
			idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** A tube along points, its radius and colour by arc length (0 at the first point). */
export function tubeGeo(
	pts: THREE.Vector3[],
	radius: (s: number) => number,
	paint: (s: number, a: number, out: RGBA) => void,
	o: { radial?: number; rings?: number; closed?: boolean; flat?: number } = {}
): { geo: THREE.BufferGeometry; s: Float32Array } {
	const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
	const rings = o.rings ?? Math.max(8, pts.length * 6);
	const radial = o.radial ?? 8;
	const frames = curve.computeFrenetFrames(rings, false);
	const pos: number[] = [];
	const col: number[] = [];
	const uv: number[] = [];
	const sArr: number[] = [];
	const c: RGBA = [1, 1, 1, 1];
	const p = new THREE.Vector3();
	for (let i = 0; i <= rings; i++) {
		const s = i / rings;
		curve.getPointAt(s, p);
		const N = frames.normals[i];
		const B = frames.binormals[i];
		const rr = radius(s);
		for (let j = 0; j <= radial; j++) {
			const a = (j / radial) * Math.PI * 2;
			const ca = Math.cos(a);
			const sa = Math.sin(a) * (o.flat ?? 1);
			pos.push(p.x + rr * (ca * N.x + sa * B.x), p.y + rr * (ca * N.y + sa * B.y), p.z + rr * (ca * N.z + sa * B.z));
			paint(s, j / radial, c);
			col.push(c[0], c[1], c[2], c[3]);
			uv.push(j / radial, s);
			sArr.push(s);
		}
	}
	const idx: number[] = [];
	const row = radial + 1;
	for (let i = 0; i < rings; i++)
		for (let j = 0; j < radial; j++) {
			const a = i * row + j;
			idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
		}
	// a cap on the far end, so a cut stem or a thread is not hollow
	if (o.closed !== false) {
		const end = new THREE.Vector3();
		curve.getPointAt(1, end);
		const ci = pos.length / 3;
		pos.push(end.x, end.y, end.z);
		paint(1, 0, c);
		col.push(c[0], c[1], c[2], c[3]);
		uv.push(0.5, 1);
		sArr.push(1);
		const last = rings * row;
		for (let j = 0; j < radial; j++) idx.push(last + j, ci, last + j + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return { geo: g, s: new Float32Array(sArr) };
}

/** A lumpy ball: the heart of a flower, a hip, an organ. */
export function blobGeo(
	r: number,
	scale: [number, number, number],
	o: { lumps?: number; lumpN?: number; seed?: number; w?: number; h?: number; paint?: (p: THREE.Vector3, n: THREE.Vector3, out: RGBA) => void; half?: boolean } = {}
): THREE.BufferGeometry {
	const g = new THREE.SphereGeometry(r, o.w ?? 20, o.h ?? 14, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI);
	const p = g.attributes.position as THREE.BufferAttribute;
	const ph = rng(o.seed ?? 3)() * 20;
	const n = o.lumpN ?? 5;
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const d = v.clone().normalize();
		const k = 1 + (o.lumps ?? 0) * Math.sin(d.x * n + ph) * Math.sin(d.y * n * 1.3 + ph * 0.7) * Math.sin(d.z * n * 0.9 + ph * 1.3);
		p.setXYZ(i, v.x * k * scale[0], v.y * k * scale[1], v.z * k * scale[2]);
	}
	g.computeVertexNormals();
	const col = new Float32Array(p.count * 4);
	const c: RGBA = [1, 1, 1, 1];
	const nrm = g.attributes.normal as THREE.BufferAttribute;
	const nn = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		nn.fromBufferAttribute(nrm, i);
		if (o.paint) o.paint(v, nn, c);
		col.set(c, i * 4);
	}
	g.setAttribute('color', new THREE.BufferAttribute(col, 4));
	return g;
}

/** Paint a plain geometry one colour (it needs the colour attribute to merge with the rest). */
export function solid(g: THREE.BufferGeometry, hex: string, alpha = 1): THREE.BufferGeometry {
	const [r, gg, b] = lin(hex);
	const n = g.attributes.position.count;
	const col = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) col.set([r, gg, b, alpha], i * 4);
	g.setAttribute('color', new THREE.BufferAttribute(col, 4));
	return g;
}

/* ------------------------------------------------------------------ joints */

export type Phys = {
	/** Natural frequency, radians a second. */
	w: number;
	/** Damping ratio. */
	zeta?: number;
	/** How far it bends, radians, in a steady 3 m/s air. */
	bend?: number;
	/** Lever length, metres: a carried base this far below the weight swings it 1 rad/s² per m/s². */
	lever?: number;
	/** Bend limit, radians. */
	max?: number;
};

type Joint = {
	bone: THREE.Bone;
	rest: THREE.Quaternion;
	ax: number;
	az: number;
	vx: number;
	vz: number;
	w: number;
	zeta: number;
	drag: number;
	inert: number;
	max: number;
	prev: THREE.Vector3;
	vel: THREE.Vector3;
	ready: boolean;
	/** A second of noise of its own, so neighbours do not move in step. */
	seed: number;
};

const V_REF = 3;

/**
 * A living stem is springy, not limp: it leans into a steady wind and trembles, but it does not
 * whip. Every stem joint is stiffened and damped here, so the whole garden is tuned in one place.
 */
function cane(p: Phys): Phys {
	return { w: p.w * 1.9, zeta: Math.max(0.42, p.zeta ?? 0), bend: (p.bend ?? 0.06) * 0.4, lever: (p.lever ?? 0.3) * 0.35, max: Math.min(p.max ?? 0.9, 0.3) };
}

/** The neck under the bloom carries the most weight and must hold it up: stiffest of all. */
function neck(p: Phys): Phys {
	return { w: p.w * 2.4, zeta: Math.max(0.55, p.zeta ?? 0), bend: (p.bend ?? 0.06) * 0.25, lever: (p.lever ?? 0.3) * 0.25, max: Math.min(p.max ?? 0.9, 0.18) };
}

/** Petals and leaves keep their flutter, but settle sooner. */
function leafy(p: Phys): Phys {
	return { ...p, zeta: Math.max(0.24, p.zeta ?? 0), bend: (p.bend ?? 0.06) * 0.6, lever: (p.lever ?? 0.3) * 0.5, max: Math.min(p.max ?? 0.9, 0.45) };
}

/* ------------------------------------------------------------------ wind */

/**
 * The air at a point: a steady drift, gusts that travel downwind as fronts, and fine turbulence that
 * differs from petal to petal. `k` is the wind switch, eased between 0 and 1 by whoever owns it.
 */
export type WindField = { dir: THREE.Vector3; speed: number; k: number };

export function windAt(w: WindField, p: THREE.Vector3, t: number, out: THREE.Vector3): THREE.Vector3 {
	if (w.k <= 0.001) return out.set(0, 0, 0);
	const along = p.x * w.dir.x + p.z * w.dir.z;
	const ph = t - along / 3.2;
	// one steady direction: soft swells that travel downwind, never a lull to nothing, never a reversal
	const swell = 0.75 + 0.15 * Math.sin(ph * 0.6) + 0.08 * Math.sin(ph * 1.37 + 1.3);
	// a faint flutter, mostly along the wind, so parts do not move in lockstep
	const f = 0.06 * (Math.sin(t * 4.1 + p.x * 21 + p.y * 13) + 0.5 * Math.sin(t * 7.3 + p.z * 29));
	const base = w.speed * (swell + f);
	const side = w.speed * 0.03 * Math.sin(t * 3.3 + p.y * 17 + p.z * 11);
	return out.set(w.dir.x * base - w.dir.z * side, 0, w.dir.z * base + w.dir.x * side).multiplyScalar(w.k);
}

/* ------------------------------------------------------------------ effects */

type TexKind = 'puff' | 'flame' | 'spark' | 'drop' | 'glow';
const texCache = new Map<TexKind, THREE.Texture>();

function effectTex(kind: TexKind): THREE.Texture {
	const hit = texCache.get(kind);
	if (hit) return hit;
	const s = 128;
	const cv = document.createElement('canvas');
	cv.width = cv.height = s;
	const g = cv.getContext('2d')!;
	const r = s / 2;
	if (kind === 'puff') {
		// a soft, uneven cloud
		for (let i = 0; i < 9; i++) {
			const a = (i / 9) * Math.PI * 2;
			const x = r + Math.cos(a) * r * 0.22;
			const y = r + Math.sin(a) * r * 0.22;
			const grad = g.createRadialGradient(x, y, 0, x, y, r * 0.7);
			grad.addColorStop(0, 'rgba(255,255,255,0.32)');
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = grad;
			g.fillRect(0, 0, s, s);
		}
	} else if (kind === 'flame') {
		const grad = g.createRadialGradient(r, r * 1.25, 0, r, r, r);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.beginPath();
		g.moveTo(r, 2);
		g.quadraticCurveTo(s - 14, r * 1.1, r, s - 4);
		g.quadraticCurveTo(14, r * 1.1, r, 2);
		g.fill();
	} else if (kind === 'spark') {
		const grad = g.createRadialGradient(r, r, 0, r, r, r);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.12, 'rgba(255,255,255,0.9)');
		grad.addColorStop(0.3, 'rgba(255,255,255,0.25)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
		g.fillStyle = 'rgba(255,255,255,0.7)';
		g.fillRect(r - 1, 8, 2, s - 16);
		g.fillRect(8, r - 1, s - 16, 2);
	} else if (kind === 'drop') {
		const grad = g.createRadialGradient(r * 0.85, r * 1.15, 0, r, r * 1.2, r * 0.55);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.7, 'rgba(255,255,255,0.95)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.beginPath();
		g.moveTo(r, r * 0.25);
		g.quadraticCurveTo(r + r * 0.5, r * 1.1, r, r * 1.7);
		g.quadraticCurveTo(r - r * 0.5, r * 1.1, r, r * 0.25);
		g.fill();
	} else {
		const grad = g.createRadialGradient(r, r, 0, r, r, r);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.3, 'rgba(255,255,255,0.45)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
	}
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	texCache.set(kind, t);
	return t;
}

const PARTICLE_VS = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
attribute float aSpin;
attribute vec3 color;
uniform float uH;
varying float vAlpha;
varying vec3 vColor;
varying float vSpin;
void main() {
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	gl_Position = projectionMatrix * mv;
	gl_PointSize = aSize * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uH * 0.5 / max(0.05, -mv.z);
	vAlpha = aAlpha;
	vColor = color;
	vSpin = aSpin;
}`;

const PARTICLE_FS = /* glsl */ `
uniform sampler2D uMap;
varying float vAlpha;
varying vec3 vColor;
varying float vSpin;
void main() {
	vec2 p = gl_PointCoord - 0.5;
	float c = cos(vSpin), s = sin(vSpin);
	p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
	vec4 t = texture2D(uMap, p);
	float a = t.a * vAlpha;
	if (a < 0.004) discard;
	gl_FragColor = vec4(vColor * t.rgb, a);
}`;

export type EmitterSpec = {
	tex: TexKind;
	add?: boolean;
	/** Most particles alive at once. */
	n: number;
	/** New particles a second while the effects are on. */
	rate: number;
	life: [number, number];
	/** Diameter, metres, at birth and at death. */
	size: [number, number];
	/** Colour at birth and at death. */
	color: [string, string];
	alpha: number;
	/** Where a particle is born, in the frame of `bone`. */
	from: THREE.Bone;
	at: (r: () => number, out: THREE.Vector3) => THREE.Vector3;
	/** Start velocity, metres a second, in the flower's frame. */
	vel?: (r: () => number, out: THREE.Vector3) => THREE.Vector3;
	/** Rises (+) or falls (−), m/s². */
	lift?: number;
	/** How quickly it takes up the wind's speed, 1/s. */
	drag?: number;
	/** Swirl, m/s, a curl that makes smoke roll. */
	swirl?: number;
	spin?: number;
	/** Fade in over this part of the life. */
	fadeIn?: number;
};

export class Emitter {
	readonly points: THREE.Points;
	private readonly spec: EmitterSpec;
	private readonly geo: THREE.BufferGeometry;
	private readonly p: Float32Array;
	private readonly v: Float32Array;
	private readonly age: Float32Array;
	private readonly life: Float32Array;
	private readonly seed: Float32Array;
	private readonly size: Float32Array;
	private readonly alpha: Float32Array;
	private readonly spin: Float32Array;
	private readonly col: Float32Array;
	private readonly c0: THREE.Color;
	private readonly c1: THREE.Color;
	private readonly r = rng(17);
	private debt = 0;
	private next = 0;
	private readonly mat: THREE.ShaderMaterial;

	constructor(spec: EmitterSpec) {
		this.spec = spec;
		const n = spec.n;
		this.p = new Float32Array(n * 3);
		this.v = new Float32Array(n * 3);
		this.age = new Float32Array(n).fill(1e9);
		this.life = new Float32Array(n).fill(1);
		this.seed = new Float32Array(n);
		this.size = new Float32Array(n);
		this.alpha = new Float32Array(n);
		this.spin = new Float32Array(n);
		this.col = new Float32Array(n * 3);
		this.c0 = new THREE.Color(spec.color[0]);
		this.c1 = new THREE.Color(spec.color[1]);
		this.geo = new THREE.BufferGeometry();
		this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
		this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
		this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
		this.geo.setAttribute('aSpin', new THREE.BufferAttribute(this.spin, 1));
		this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
		this.mat = new THREE.ShaderMaterial({
			uniforms: { uMap: { value: effectTex(spec.tex) }, uH: { value: 800 } },
			vertexShader: PARTICLE_VS,
			fragmentShader: PARTICLE_FS,
			transparent: true,
			depthWrite: false,
			blending: spec.add ? THREE.AdditiveBlending : THREE.NormalBlending
		});
		this.mat.userData.owned = true;
		this.points = new THREE.Points(this.geo, this.mat);
		this.points.frustumCulled = false;
		this.points.renderOrder = spec.add ? 8 : 7;
		this.points.raycast = () => {};
		const size = new THREE.Vector2();
		this.points.onBeforeRender = (renderer) => {
			renderer.getDrawingBufferSize(size);
			this.mat.uniforms.uH.value = size.y;
		};
	}

	/** Step every particle. `toLocal` takes world to the flower's frame; `air` is the wind there. */
	update(dt: number, on: boolean, toLocal: THREE.Matrix4, air: THREE.Vector3): void {
		const s = this.spec;
		const n = s.n;
		const r = this.r;
		if (on) this.debt += s.rate * dt;
		else this.debt = 0;
		const birth = new THREE.Vector3();
		const vel = new THREE.Vector3();
		while (this.debt >= 1) {
			this.debt -= 1;
			const i = this.next;
			this.next = (this.next + 1) % n;
			s.at(r, birth).applyMatrix4(s.from.matrixWorld).applyMatrix4(toLocal);
			this.p.set([birth.x, birth.y, birth.z], i * 3);
			if (s.vel) s.vel(r, vel);
			else vel.set(0, 0, 0);
			this.v.set([vel.x, vel.y, vel.z], i * 3);
			this.age[i] = 0;
			this.life[i] = lerp(s.life[0], s.life[1], r());
			this.seed[i] = r() * 100;
			this.spin[i] = r() * 6.28;
		}
		const drag = s.drag ?? 1;
		const lift = s.lift ?? 0;
		const swirl = s.swirl ?? 0;
		const fadeIn = s.fadeIn ?? 0.12;
		for (let i = 0; i < n; i++) {
			const a = (this.age[i] += dt);
			const L = this.life[i];
			if (a >= L) {
				this.alpha[i] = 0;
				this.size[i] = 0;
				continue;
			}
			const k = a / L;
			const j = i * 3;
			const sd = this.seed[i];
			const sw = swirl ? swirl : 0;
			const cx = sw * Math.sin(a * 2.3 + sd);
			const cz = sw * Math.cos(a * 1.9 + sd * 1.3);
			this.v[j] += ((air.x + cx - this.v[j]) * drag) * dt;
			this.v[j + 1] += (lift + (air.y - this.v[j + 1]) * drag * 0.3) * dt;
			this.v[j + 2] += ((air.z + cz - this.v[j + 2]) * drag) * dt;
			this.p[j] += this.v[j] * dt;
			this.p[j + 1] += this.v[j + 1] * dt;
			this.p[j + 2] += this.v[j + 2] * dt;
			this.size[i] = lerp(s.size[0], s.size[1], k);
			this.alpha[i] = s.alpha * smooth(0, fadeIn, k) * (1 - smooth(0.55, 1, k));
			this.spin[i] += (s.spin ?? 0.4) * dt * (sd % 2 > 1 ? 1 : -1);
			this.col[j] = lerp(this.c0.r, this.c1.r, k);
			this.col[j + 1] = lerp(this.c0.g, this.c1.g, k);
			this.col[j + 2] = lerp(this.c0.b, this.c1.b, k);
		}
		const g = this.geo.attributes;
		g.position.needsUpdate = true;
		g.aSize.needsUpdate = true;
		g.aAlpha.needsUpdate = true;
		g.aSpin.needsUpdate = true;
		g.color.needsUpdate = true;
	}
}

/* ------------------------------------------------------------------ the plant */

export type Stem = {
	bones: THREE.Bone[];
	/** The last joint: the flower's head, its +Y the bloom's axis. */
	tip: THREE.Bone;
	/** The joint nearest `s` of the way up, and the stem's centre there in that joint's frame. */
	at(s: number): { bone: THREE.Bone; pos: THREE.Vector3 };
};

/** What a running flower answers to, kept on its root as `userData.flower`. */
export type FlowerLive = {
	/** Advance the plant: `wind` is the field it stands in, `effects` the effects switch. */
	step(t: number, dt: number, wind: WindField, effects: boolean): void;
	/** Gently knock the bloom, as a hand brushing past it. */
	brush(strength: number): void;
};

export type Glow = { mat: THREE.MeshStandardMaterial; base: number; on: number; flicker?: number };

export class FlowerKit {
	readonly root = new THREE.Group();
	readonly bones: THREE.Bone[] = [];
	readonly rootBone: THREE.Bone;
	private readonly joints: Joint[] = [];
	private readonly parts = new Map<string, THREE.BufferGeometry[]>();
	readonly mats = new Map<string, THREE.Material>();
	readonly emitters: Emitter[] = [];
	readonly glows: Glow[] = [];
	readonly anims: ((t: number, dt: number, fx: number) => void)[] = [];
	private head: Joint | null = null;
	private fxK = 1;

	constructor(name: string) {
		this.root.name = name;
		this.rootBone = new THREE.Bone();
		this.root.add(this.rootBone);
		this.bones.push(this.rootBone);
	}

	material(key: string, m: THREE.Material): THREE.Material {
		m.userData.owned = true;
		this.mats.set(key, m);
		return m;
	}

	/** A new joint under `parent`, at `pos` in the parent's frame, turned by `quat`. */
	bone(parent: THREE.Bone, pos: THREE.Vector3, quat: THREE.Quaternion, phys?: Phys, isHead = false): THREE.Bone {
		const b = new THREE.Bone();
		b.position.copy(pos);
		b.quaternion.copy(quat);
		parent.add(b);
		b.updateWorldMatrix(true, false);
		this.bones.push(b);
		if (phys) {
			const w = phys.w;
			const j: Joint = {
				bone: b,
				rest: quat.clone(),
				ax: 0,
				az: 0,
				vx: 0,
				vz: 0,
				w,
				zeta: phys.zeta ?? 0.12,
				drag: ((phys.bend ?? 0.06) * w * w) / (V_REF * V_REF),
				inert: 1 / Math.max(0.01, phys.lever ?? 0.3),
				max: phys.max ?? 0.9,
				prev: new THREE.Vector3(),
				vel: new THREE.Vector3(),
				ready: false,
				seed: this.joints.length * 1.618
			};
			this.joints.push(j);
			if (isHead) this.head = j;
		}
		return b;
	}

	/** Lay a part, cut in `bone`'s own frame, onto the plant. */
	add(mat: string, geo: THREE.BufferGeometry, bone: THREE.Bone, local?: THREE.Matrix4): void {
		bone.updateWorldMatrix(true, false);
		const m = bone.matrixWorld.clone();
		if (local) m.multiply(local);
		geo.applyMatrix4(m);
		const n = geo.attributes.position.count;
		const bi = this.bones.indexOf(bone);
		const si = new Uint16Array(n * 4);
		const sw = new Float32Array(n * 4);
		for (let i = 0; i < n; i++) {
			si[i * 4] = bi;
			sw[i * 4] = 1;
		}
		geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
		geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
		this.push(mat, geo);
	}

	private push(mat: string, geo: THREE.BufferGeometry): void {
		if (!geo.attributes.color) solid(geo, '#ffffff');
		const list = this.parts.get(mat) ?? [];
		list.push(geo.index ? geo.toNonIndexed() : geo);
		if (geo.index) geo.dispose();
		this.parts.set(mat, list);
	}

	/**
	 * A stem: a chain of joints along a curve through `pts` (the plant's frame), with a tube skinned to it,
	 * each ring shared between the two joints either side of it. Returns the joints, foot first; the last
	 * is the tip, turned so its +Y runs along `head` if given.
	 */
	stem(
		pts: THREE.Vector3[],
		o: {
			n: number;
			radius: (s: number) => number;
			paint: (s: number, a: number, out: RGBA) => void;
			mat: string;
			phys: (i: number, n: number) => Phys;
			head?: THREE.Vector3;
			headPhys?: Phys;
			radial?: number;
			parent?: THREE.Bone;
			/** Extra strands laid round the same chain (vessels, a twin stem), offset from the axis. */
			strands?: { offset: (s: number) => [number, number]; radius: (s: number) => number; paint: (s: number, a: number, out: RGBA) => void; mat: string }[];
			/** Leave the main tube out and draw only the strands. */
			bare?: boolean;
		}
	): Stem {
		const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
		const P = curve.getSpacedPoints(o.n);
		const chain: THREE.Bone[] = [];
		let parent = o.parent ?? this.rootBone;
		const up = new THREE.Vector3(0, 1, 0);
		const q = new THREE.Quaternion();
		const pq = new THREE.Quaternion();
		for (let i = 0; i <= o.n; i++) {
			const at = P[i];
			const dir = i < o.n ? P[i + 1].clone().sub(at).normalize() : (o.head ?? P[i].clone().sub(P[i - 1])).clone().normalize();
			parent.updateWorldMatrix(true, false);
			parent.getWorldQuaternion(pq);
			const localDir = dir.clone().applyQuaternion(pq.clone().invert());
			q.setFromUnitVectors(up, localDir);
			const localPos = at.clone();
			parent.worldToLocal(localPos);
			const isTip = i === o.n;
			const b = this.bone(parent, localPos, q, isTip ? neck(o.headPhys ?? o.phys(i, o.n)) : cane(o.phys(i, o.n)), isTip);
			chain.push(b);
			parent = b;
		}
		// tubes, skinned along the chain
		const lens = P.map((p, i) => (i === 0 ? 0 : p.distanceTo(P[i - 1])));
		let tot = 0;
		const acc = lens.map((l) => (tot += l));
		const segOf = (s: number) => {
			const d = s * tot;
			let i = 0;
			while (i < o.n - 1 && acc[i + 1] < d) i++;
			const f = clamp((d - acc[i]) / Math.max(1e-6, acc[i + 1] - acc[i]), 0, 1);
			return { i, f };
		};
		const lay = (geo: THREE.BufferGeometry, sArr: Float32Array, mat: string) => {
			const n = geo.attributes.position.count;
			const si = new Uint16Array(n * 4);
			const sw = new Float32Array(n * 4);
			for (let k = 0; k < n; k++) {
				const { i, f } = segOf(sArr[k]);
				const me = this.bones.indexOf(chain[i]);
				let other = me;
				let wMe = 1;
				if (f < 0.3 && i > 0) {
					wMe = 0.5 + (0.5 * f) / 0.3;
					other = this.bones.indexOf(chain[i - 1]);
				} else if (f > 0.7 && i + 1 < o.n) {
					// never onto the tip: the head joint carries only the bloom, so it can be sized apart
					wMe = 0.5 + (0.5 * (1 - f)) / 0.3;
					other = this.bones.indexOf(chain[i + 1]);
				}
				si[k * 4] = me;
				si[k * 4 + 1] = other;
				sw[k * 4] = wMe;
				sw[k * 4 + 1] = 1 - wMe;
			}
			geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
			geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
			this.push(mat, geo);
		};
		if (!o.bare) {
			const { geo, s } = tubeGeo(P, o.radius, o.paint, { radial: o.radial ?? 10, rings: o.n * 8 });
			lay(geo, s, o.mat);
		}
		for (const st of o.strands ?? []) {
			// the strand follows the stem's own frames, offset sideways
			const frames = curve.computeFrenetFrames(o.n * 8, false);
			const pts2: THREE.Vector3[] = [];
			for (let i = 0; i <= o.n * 8; i++) {
				const s = i / (o.n * 8);
				const [a, b] = st.offset(s);
				const p = curve.getPointAt(s);
				pts2.push(p.addScaledVector(frames.normals[i], a).addScaledVector(frames.binormals[i], b));
			}
			const { geo, s } = tubeGeo(pts2, st.radius, st.paint, { radial: 6, rings: o.n * 10 });
			lay(geo, s, st.mat);
		}
		return {
			bones: chain,
			tip: chain[chain.length - 1],
			at: (s: number) => {
				const i = Math.min(o.n - 1, Math.max(0, Math.floor(s * o.n)));
				const b = chain[i];
				b.updateWorldMatrix(true, false);
				return { bone: b, pos: b.worldToLocal(curve.getPointAt(clamp(s, 0, 1))) };
			}
		};
	}

	/**
	 * A long blade (a sword leaf, a drooping fall, a ribbon) on a chain of `segs` joints laid along its own
	 * spine, so it bends along its length instead of swinging stiff from the foot.
	 */
	blade(parent: THREE.Bone, pos: THREE.Vector3, quat: THREE.Quaternion, o: PetalOpts, mat: string, phys: Phys, segs = 3): THREE.Bone[] {
		const nu = o.nu ?? 14;
		const spine: { y: number; z: number; th: number }[] = [];
		let y = 0;
		let z = 0;
		let th = 0;
		for (let i = 0; i <= nu; i++) {
			const u = i / nu;
			spine.push({ y, z, th });
			const du = 1 / nu;
			th += (o.bend ?? 0) * du + (o.curl ?? 0) * (smooth(0.62, 1, u + du) - smooth(0.62, 1, u));
			y += Math.cos(th) * o.len * du;
			z += Math.sin(th) * o.len * du;
		}
		const at = (u: number) => spine[Math.min(nu, Math.round(u * nu))];
		phys = leafy(phys);
		const bones: THREE.Bone[] = [this.bone(parent, pos, quat, phys)];
		for (let k = 1; k < segs; k++) {
			const a = at((k - 1) / segs);
			const b = at(k / segs);
			const dy = b.y - a.y;
			const dz = b.z - a.z;
			// the step from the last joint, in that joint's own frame
			const c = Math.cos(-a.th);
			const s = Math.sin(-a.th);
			const local = new THREE.Vector3(0, dy * c - dz * s, dy * s + dz * c);
			const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), b.th - a.th);
			bones.push(this.bone(bones[k - 1], local, q, { ...phys, lever: (phys.lever ?? 0.2) * (1 - k / (segs + 1)) }));
		}
		const geo = petalGeo(o);
		bones[0].updateWorldMatrix(true, false);
		geo.applyMatrix4(bones[0].matrixWorld);
		const uv = geo.attributes.uv as THREE.BufferAttribute;
		const n = uv.count;
		const si = new Uint16Array(n * 4);
		const sw = new Float32Array(n * 4);
		const idx = bones.map((b) => this.bones.indexOf(b));
		for (let i = 0; i < n; i++) {
			const f = uv.getY(i) * segs;
			const k = Math.min(segs - 1, Math.floor(f));
			const fr = f - k;
			let other = idx[k];
			let w = 1;
			if (fr < 0.3 && k > 0) {
				w = 0.5 + (0.5 * fr) / 0.3;
				other = idx[k - 1];
			} else if (fr > 0.7 && k < segs - 1) {
				w = 0.5 + (0.5 * (1 - fr)) / 0.3;
				other = idx[k + 1];
			}
			si[i * 4] = idx[k];
			si[i * 4 + 1] = other;
			sw[i * 4] = w;
			sw[i * 4 + 1] = 1 - w;
		}
		geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
		geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
		this.push(mat, geo);
		return bones;
	}

	/**
	 * Build the meshes. Call once every part is laid. `bloom` sizes everything on `head` about its
	 * foot after binding, so a bloom can be drawn at the size its board gives it without recutting it.
	 */
	finish(head?: THREE.Bone, bloom = 1): THREE.Group {
		this.root.updateMatrixWorld(true);
		const skeleton = new THREE.Skeleton(this.bones);
		const ident = new THREE.Matrix4();
		for (const [key, list] of this.parts) {
			const mat = this.mats.get(key);
			if (!mat || !list.length) continue;
			const geo = mergeGeometries(list, false);
			for (const g of list) g.dispose();
			if (!geo) continue;
			const mesh = new THREE.SkinnedMesh(geo, mat);
			mesh.name = key;
			const see = (mat as THREE.MeshStandardMaterial).transparent && !(mat as THREE.MeshStandardMaterial).depthWrite;
			mesh.castShadow = !see;
			mesh.receiveShadow = true;
			mesh.frustumCulled = false;
			this.root.add(mesh);
			mesh.bind(skeleton, ident);
		}
		for (const e of this.emitters) this.root.add(e.points);
		const live: FlowerLive = { step: (t, dt, w, fx) => this.step(t, dt, w, fx), brush: (s) => this.brush(s) };
		this.root.userData.flower = live;
		if (head && bloom !== 1) {
			head.scale.setScalar(bloom);
			this.root.updateMatrixWorld(true);
		}
		return this.root;
	}

	emit(spec: EmitterSpec): Emitter {
		const e = new Emitter(spec);
		this.emitters.push(e);
		return e;
	}

	private brush(strength: number): void {
		for (const j of this.joints) {
			j.vx += (Math.sin(j.seed * 3.1) + 0.4) * strength * j.w * 0.5;
			j.vz += Math.cos(j.seed * 2.3) * strength * j.w * 0.5;
		}
	}

	private readonly tmpP = new THREE.Vector3();
	private readonly tmpV = new THREE.Vector3();
	private readonly tmpA = new THREE.Vector3();
	private readonly tmpF = new THREE.Vector3();
	private readonly tmpM = new THREE.Matrix4();
	private readonly tmpQ = new THREE.Quaternion();
	private readonly tmpE = new THREE.Euler();
	private readonly toLocal = new THREE.Matrix4();
	private readonly airLocal = new THREE.Vector3();

	private step(t: number, dtIn: number, wind: WindField, effects: boolean): void {
		const dt = clamp(dtIn, 0, 0.05);
		if (dt <= 0) return;
		const subs = Math.max(1, Math.ceil(dt / (1 / 90)));
		const h = dt / subs;
		for (const j of this.joints) {
			const b = j.bone;
			const e = b.matrixWorld.elements;
			const p = this.tmpP.set(e[12], e[13], e[14]);
			if (!j.ready) {
				j.prev.copy(p);
				j.vel.set(0, 0, 0);
				j.ready = true;
			}
			const v = this.tmpV.copy(p).sub(j.prev).divideScalar(dt);
			const a = this.tmpA.copy(v).sub(j.vel).divideScalar(dt);
			if (a.lengthSq() > 64) a.setLength(8);
			j.prev.copy(p);
			j.vel.copy(v);
			// air across the part, and the part's own base being carried
			const air = windAt(wind, p, t + j.seed * 0.05, this.tmpF).sub(v);
			const speed = air.length();
			air.multiplyScalar(speed * j.drag).addScaledVector(a, -j.inert);
			// into the joint's rest frame
			if (b.parent) {
				this.tmpM.copy(b.parent.matrixWorld).invert();
				const len = air.length();
				if (len > 1e-6) air.transformDirection(this.tmpM).multiplyScalar(len);
			}
			air.applyQuaternion(this.tmpQ.copy(j.rest).invert());
			const tx = air.z;
			const tz = -air.x;
			const w2 = j.w * j.w;
			const c = 2 * j.zeta * j.w;
			for (let s = 0; s < subs; s++) {
				j.vx += (-w2 * j.ax - c * j.vx + tx) * h;
				j.vz += (-w2 * j.az - c * j.vz + tz) * h;
				j.ax += j.vx * h;
				j.az += j.vz * h;
			}
			if (Math.abs(j.ax) > j.max) {
				j.ax = Math.sign(j.ax) * j.max;
				j.vx *= -0.3;
			}
			if (Math.abs(j.az) > j.max) {
				j.az = Math.sign(j.az) * j.max;
				j.vz *= -0.3;
			}
			b.quaternion.copy(j.rest).multiply(this.tmpQ.setFromEuler(this.tmpE.set(j.ax, 0, j.az)));
		}
		// effects ease on and off, and live in the flower's own frame
		this.fxK += ((effects ? 1 : 0) - this.fxK) * Math.min(1, dt * 2.5);
		for (const g of this.glows) {
			const f = g.flicker ? 1 + g.flicker * (Math.sin(t * 13.1) * 0.5 + Math.sin(t * 7.3 + 1) * 0.5) : 1;
			g.mat.emissiveIntensity = g.base + (g.on - g.base) * this.fxK * f;
		}
		for (const fn of this.anims) fn(t, dt, this.fxK);
		if (this.emitters.length) {
			this.toLocal.copy(this.root.matrixWorld).invert();
			const e = this.root.matrixWorld.elements;
			windAt(wind, this.tmpP.set(e[12], e[13] + 1, e[14]), t, this.airLocal);
			const len = this.airLocal.length();
			if (len > 1e-6) this.airLocal.transformDirection(this.toLocal).multiplyScalar(len / Math.max(1e-3, this.root.scale.x));
			for (const em of this.emitters) em.update(dt, effects, this.toLocal, this.airLocal);
		}
	}
}

/* ------------------------------------------------------------------ placing parts */

const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/**
 * The turn that sets a petal at azimuth `phi` round the flower's axis, opened `alpha` from it
 * (0 straight up the axis, π/2 flat, beyond that reflexed), its face toward the axis and the light.
 */
export function petalTurn(phi: number, alpha: number, roll = 0): THREE.Quaternion {
	return new THREE.Quaternion()
		.setFromAxisAngle(Y, phi)
		.multiply(_qa.setFromAxisAngle(X, -alpha))
		.multiply(_qb.setFromAxisAngle(Y, roll));
}

/** Outward from the axis at azimuth `phi` (the direction a petal at `phi` leans). */
export function outward(phi: number, r: number, y = 0): THREE.Vector3 {
	return new THREE.Vector3(-Math.sin(phi) * r, y, -Math.cos(phi) * r);
}

/** A turn taking +Y onto `dir`. */
export function along(dir: THREE.Vector3): THREE.Quaternion {
	return new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize());
}

/** The turn about the front (Z) axis by `a`. */
export function tiltZ(a: number): THREE.Quaternion {
	return new THREE.Quaternion().setFromAxisAngle(Z, a);
}

/** The turn, in `bone`'s own frame, that gives a part the world turn `q` while the plant stands at rest. */
export function localTurn(bone: THREE.Bone, q: THREE.Quaternion): THREE.Quaternion {
	bone.updateWorldMatrix(true, false);
	return bone.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);
}

/** A world direction in `bone`'s own frame. */
export function localDir(bone: THREE.Bone, d: THREE.Vector3): THREE.Vector3 {
	bone.updateWorldMatrix(true, false);
	return d.clone().normalize().applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
}

/** A world direction for something at `bone`'s azimuth `phi`, `alpha` off its axis. */
export function worldOf(bone: THREE.Bone, local: THREE.Vector3): THREE.Vector3 {
	bone.updateWorldMatrix(true, false);
	return local.clone().applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()));
}

/** A turn whose +Y runs along `dir` and whose face (+Z) looks as near `face` as it can. */
export function frameTurn(dir: THREE.Vector3, face: THREE.Vector3): THREE.Quaternion {
	const y = dir.clone().normalize();
	const x = new THREE.Vector3().crossVectors(y, face).normalize();
	const z = new THREE.Vector3().crossVectors(x, y).normalize();
	return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

/** An emissive ramp for petals that burn or glow at their tips and margins (uv: across, along). */
export function edgeGlowTex(tip = 0.55, margin = 0.7): THREE.CanvasTexture {
	const s = 128;
	const cv = document.createElement('canvas');
	cv.width = cv.height = s;
	const g = cv.getContext('2d')!;
	const img = g.createImageData(s, s);
	for (let y = 0; y < s; y++)
		for (let x = 0; x < s; x++) {
			const u = 1 - y / (s - 1);
			const v = Math.abs((x / (s - 1)) * 2 - 1);
			const k = Math.max(smooth(tip, 1, u), smooth(margin, 1, v) * smooth(0.15, 0.6, u));
			const i = (y * s + x) * 4;
			img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(k * 255);
			img.data[i + 3] = 255;
		}
	g.putImageData(img, 0, 0);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.userData.owned = true;
	return t;
}
