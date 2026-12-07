import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { normalFromHeight, paintCanvas } from './relicSurface';
import { cached } from './attireCloth';
import type { Sec } from './attireShape';

/**
 * Hair for dressed figures: a surface that reads as combed strands, and the cap of hair on the skull
 * with its hairline.
 *
 * One rule carries it: on every piece of hair, **V runs along the strands and U across them**, both in
 * metres. The strand picture, its relief and the stretched highlight all follow from that, so a piece
 * only has to say which way its hair is combed (`comb`).
 */

/** One tile of combed hair, metres: across the strands, and along them. */
const TILE_U = 0.032;
const TILE_V = 0.128;
/** How far in from the hairline the hair is still thin, metres. */
const FRAY = 0.007;

/** A seeded run of numbers in 0..1, so every hall draws the same hair. */
function rng(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Strands drawn down a square: locks first, wide and soft, then the single hairs over them. Each wanders
 * a whole number of times down the tile, so the tile repeats along the strand as well as across.
 */
function strands(size: number, seed: number, o: { locks: number; hairs: number; contrast: number }): HTMLCanvasElement {
	const [c, g] = paintCanvas(size, size);
	const r = rng(seed);
	g.fillStyle = '#808080';
	g.fillRect(0, 0, size, size);
	g.lineCap = 'round';
	const line = (x0: number, w: number, shade: number, alpha: number, wander: number) => {
		const k = 1 + Math.floor(r() * 2);
		const ph = r() * Math.PI * 2;
		const amp = wander * (0.4 + r() * 0.6);
		g.strokeStyle = `rgba(${shade},${shade},${shade},${alpha})`;
		g.lineWidth = w;
		for (const dx of [-size, 0, size]) {
			g.beginPath();
			for (let y = -4; y <= size + 4; y += 4) {
				const x = x0 + dx + Math.sin((y / size) * Math.PI * 2 * k + ph) * amp;
				if (y === -4) g.moveTo(x, y);
				else g.lineTo(x, y);
			}
			g.stroke();
		}
	};
	for (let i = 0; i < o.locks; i++) line(r() * size, size * (0.035 + r() * 0.06), r() < 0.5 ? 30 : 225, 0.16 * o.contrast, size * 0.012);
	for (let i = 0; i < o.hairs; i++) {
		const light = r() < 0.5;
		line(r() * size, 0.8 + r() * 1.9, light ? 170 + r() * 85 : r() * 80, (0.22 + r() * 0.4) * o.contrast, size * 0.006);
	}
	return c;
}

/** Where hair thins out at a hairline: bottom of the picture is the skin, top the full head of hair. */
function frayed(seed: number): HTMLCanvasElement {
	const w = 256;
	const h = 64;
	const [c, g] = paintCanvas(w, h);
	const r = rng(seed);
	g.fillStyle = '#ffffff';
	g.fillRect(0, 0, w, h);
	g.fillStyle = '#000000';
	// gaps between hairs, each reaching a different way up from the skin
	for (let i = 0; i < 240; i++) {
		const x = r() * w;
		const wd = 0.6 + r() * 1.8;
		const up = h * (0.12 + r() * r() * 0.86);
		for (const dx of [-w, 0, w]) {
			g.beginPath();
			g.moveTo(x + dx - wd, h);
			g.lineTo(x + dx + (r() - 0.5) * 3, h - up);
			g.lineTo(x + dx + wd, h);
			g.fill();
		}
	}
	return c;
}

type Maps = { map: THREE.Texture; normal: THREE.Texture; fray: THREE.Texture };
const MAPS = new WeakMap<RelicMats, Maps>();

function maps(m: RelicMats): Maps {
	const have = MAPS.get(m);
	if (have) return have;
	const tex = (c: HTMLCanvasElement, srgb: boolean) => {
		const t = m.kit.own(new THREE.CanvasTexture(c));
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(1 / TILE_U, 1 / TILE_V);
		t.anisotropy = 8;
		return t;
	};
	const fray = tex(frayed(11), false);
	fray.wrapT = THREE.ClampToEdgeWrapping;
	fray.repeat.set(1 / TILE_U, 1 / FRAY);
	fray.channel = 1;
	const out = { map: tex(strands(512, 3, { locks: 26, hairs: 520, contrast: 1 }), true), normal: tex(normalFromHeight(strands(512, 3, { locks: 26, hairs: 520, contrast: 1.5 }), 2.6, true), false), fray };
	MAPS.set(m, out);
	return out;
}

export type HairMats = {
	/** Any piece of hair. */
	hair: THREE.MeshPhysicalMaterial;
	/** The cap on the skull: the same hair, thinning out at its hairline (needs `uv1`, see `hairCap`). */
	edge: THREE.MeshPhysicalMaterial;
};

/**
 * Hair in one colour. The picture is grey and the colour multiplies it, so black, brown and white hair
 * share one set of pictures. The highlight is stretched across the strands, as light is on combed hair.
 */
export function hairMaterials(m: RelicMats, color = '#0d0c0e'): HairMats {
	const make = (edge: boolean) =>
		cached(m, `hair2:${color}:${edge ? 'e' : ''}`, () => {
			const t = maps(m);
			const base = new THREE.Color(color);
			const hsl = { h: 0, s: 0, l: 0 };
			base.getHSL(hsl);
			// the strand picture averages about half: the colour is carried up to meet it, and pure black is let breathe
			// black hair is a warm black, never blue
			const dark = hsl.l < 0.12;
			const hue = dark ? 0.07 : hsl.h;
			const sat = dark ? 0.16 : hsl.s;
			const tint = new THREE.Color().setHSL(hue, sat, Math.min(0.92, Math.max(0.03, hsl.l) * 1.9));
			const mat = new THREE.MeshPhysicalMaterial({
				color: tint,
				map: t.map,
				normalMap: t.normal,
				normalScale: new THREE.Vector2(0.85, 0.85),
				roughness: 0.4,
				metalness: 0,
				anisotropy: 0.8,
				specularIntensity: 0.6,
				specularColor: new THREE.Color().setHSL(hue, Math.min(0.3, sat + 0.08), 0.72),
				sheen: 0.08,
				sheenColor: new THREE.Color().setHSL(hue, 0.25, Math.min(0.5, hsl.l + 0.16)),
				sheenRoughness: 0.5,
				side: THREE.DoubleSide
			});
			if (edge) {
				mat.alphaMap = t.fray;
				mat.alphaTest = 0.5;
				mat.userData.hairEdge = true;
			}
			mat.userData.owned = true;
			return mat;
		});
	return { hair: make(false), edge: make(true) };
}

/**
 * Say which way a ball, a ring or a tube of hair is combed, by rewriting its texture coordinates so V
 * runs along the strands, in metres. `round` is hair wound about a knot's own axis (or along a ring);
 * `down` is hair running pole to pole, as in a turn of a braid.
 */
export function comb<T extends THREE.Mesh>(mesh: T, way: 'round' | 'down', about: number, along: number): T {
	const uv = mesh.geometry.getAttribute('uv') as THREE.BufferAttribute | undefined;
	if (!uv) return mesh;
	// a whole number of tiles round, so the piece has no seam where its ends meet
	const tile = way === 'round' ? TILE_V : TILE_U;
	about = Math.max(1, Math.round(about / tile)) * tile;
	for (let i = 0; i < uv.count; i++) {
		const u = uv.getX(i);
		const v = uv.getY(i);
		if (way === 'round') uv.setXY(i, v * along, u * about);
		else uv.setXY(i, u * about, v * along);
	}
	uv.needsUpdate = true;
	return mesh;
}

export type Hairline = 'peak' | 'round' | 'straight';

/**
 * The hairline, as a height above the chin on a head 23 cm tall, at an angle round the head from
 * straight ahead. It runs from the brow, back at the temples, down before the ear to a sideburn's
 * point, and round under the ear to the nape. A widow's peak brings it down to a point in the middle.
 */
function hairlineAt(angle: number, line: Hairline): number {
	const a = Math.abs(angle);
	const pts: [number, number][] =
		line === 'straight'
			? [[0, 0.166], [1.1, 0.166], [1.24, 0.105], [1.5, 0.082], [1.85, 0.058], [Math.PI, 0.05]]
			: [[0, line === 'peak' ? 0.16 : 0.1695], [0.14, 0.171], [0.56, 0.1765], [0.95, 0.171], [1.12, 0.15], [1.24, 0.105], [1.5, 0.082], [1.85, 0.058], [Math.PI, 0.05]];
	for (let i = 1; i < pts.length; i++) {
		if (a > pts[i][0]) continue;
		const [a0, h0] = pts[i - 1];
		const [a1, h1] = pts[i];
		const k = (a - a0) / (a1 - a0);
		// the peak comes to a point; everywhere else the line turns smoothly
		const e = i === 1 && line === 'peak' ? k * k * (2 - k) : k * k * (3 - 2 * k);
		return h0 + (h1 - h0) * e;
	}
	return 0.05;
}

/**
 * The cap of hair on the skull, from the crown down to the hairline, round the whole head or over the
 * angles of `arc` (radians from straight ahead). `side` is hair lying from a parting down the middle, to
 * either side and back; `up` is hair combed straight between the hairline and the crown, as for a topknot.
 */
export function hairCap(headAt: (h: number, e?: number) => Sec, mat: THREE.Material, o: { line: Hairline; flow: 'up' | 'side'; arc?: [number, number] }): THREE.Mesh {
	const TOP = 0.2315;
	const [a0, a1] = o.arc ?? [-Math.PI, Math.PI];
	const angles: number[] = [];
	const seg = Math.max(8, Math.round(((a1 - a0) / (Math.PI * 2)) * 72));
	for (let i = 0; i <= seg; i++) angles.push(a0 + (i / seg) * (a1 - a0));
	// closer columns at the middle of the brow, for the peak and the parting
	for (const a of [0.03, 0.065, 0.13]) for (const b of [a, -a]) if (b > a0 && b < a1) angles.push(b);
	angles.sort((x, y) => x - y);
	const ROWS = 24;
	// the widest the skull gets, to tell its side from its top
	let wide = 0;
	for (let h = 0.1; h <= 0.2; h += 0.01) wide = Math.max(wide, headAt(h, 0).rx);
	// where the dome over the crown begins, its foot there, and its top
	const DOME = 0.205;
	const foot = headAt(DOME, 0);
	const fc = Math.min(1, foot.rx / wide);
	const base = { rx: foot.rx + 0.0065 * fc, y: foot.y + 0.0065 * Math.sqrt(1 - fc * fc) };
	const apex = headAt(TOP, 0).y + 0.004;
	// the strand tile goes a whole number of times round the head, so there is no seam behind
	const round = (Math.round((Math.PI * 2 * 0.087) / TILE_U) * TILE_U) / (Math.PI * 2);
	const pos: number[] = [];
	const uv: number[] = [];
	const uv1: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= ROWS; j++) {
		// rows crowd toward the crown, where the skull turns fastest
		const t = Math.pow(j / ROWS, 1.6);
		for (const a of angles) {
			// the angle as the hairline counts it, from straight ahead either way
			const front = Math.atan2(Math.sin(a), Math.cos(a));
			const low = hairlineAt(front, o.line);
			const h = TOP + (low - TOP) * t;
			// the hair is 6 mm thick and comes down onto the skin at its edge
			const e = 0.0065 - 0.004 * THREE.MathUtils.smoothstep(t, 0.7, 1);
			// a parting is a furrow down the middle, from the brow to the crown
			const dent = o.flow === 'side' && Math.abs(a) < 1e-6 ? Math.min(e - 0.0006, 0.0032 * THREE.MathUtils.smoothstep(t, 0.04, 0.3)) : 0;
			// the hair stands off the skull along the skull's own slope: sideways at the temples, upward on the crown
			const bare = headAt(h, 0);
			const c = Math.min(1, bare.rx / wide);
			const up = Math.sqrt(1 - c * c);
			let s: Sec = { ...bare, rx: bare.rx + e * c, rz: bare.rz + e * c, y: bare.y + e * up };
			let k = 1;
			if (h > DOME) {
				// over the crown the hair is a low dome: the skull's own table comes to a point there
				const r = Math.min(1, s.rx / base.rx);
				s = { ...s, y: base.y + (apex - base.y) * Math.sqrt(1 - r * r) };
			}
			// the furrow sinks toward the skull, wherever on it
			s = { ...s, rx: s.rx - dent * c, rz: s.rz - dent * c, y: s.y - dent * Math.max(up, h > DOME ? 0.8 : 0) };
			if (j === 0) k = 0;
			pos.push((s.cx ?? 0) + s.rx * k * Math.sin(a), s.y, (s.cz ?? 0) + s.rz * k * Math.cos(a));
			const run = (TOP - low) * 1.3;
			if (o.flow === 'side') uv.push(t * run, Math.abs(front) * round);
			else uv.push(a * round, (1 - t) * run);
			uv1.push(a * round, (1 - t) * run);
		}
	}
	const n = angles.length;
	for (let j = 0; j < ROWS; j++)
		for (let i = 0; i < n - 1; i++) {
			const a = j * n + i;
			const b = a + n;
			idx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}
