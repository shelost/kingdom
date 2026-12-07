import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { normalFromHeight, paintCanvas, windify } from './relicSurface';
import { cached } from './attireCloth';
import type { Sec } from './attireShape';

/**
 * Hair for dressed figures: a surface that reads as combed strands, and the cap of hair on the skull
 * with its hairline.
 *
 * One rule carries it: on every piece of hair, **V runs along the strands and U across them**, both in
 * metres. The strand picture, its relief and the highlights all follow from that, so a piece only has to
 * say which way its hair is combed (`comb`).
 *
 * The light on it is the one film and game hair has used since Kajiya and Kay (1989) and Scheuermann's
 * talk for ATI (2004): a hair shines along a cone about its own length, not about the surface it lies
 * on, so the highlight is a band across the strands. There are two of them: a narrow white one off the
 * hair's surface, moved toward the tip, and a broad one in the hair's own colour from light that went
 * through the strand, moved toward the root. Each lock moves both a little, which breaks the bands up.
 */

/** The two highlights, added for each of the hall's directional lights after the ordinary lighting. */
const HAIR_LIGHT = /* glsl */ `
#if NUM_DIR_LIGHTS > 0 && defined( USE_NORMALMAP_TANGENTSPACE ) && defined( USE_MAP )
{
	vec3 hairT = normalize( tbn[1] );
	vec3 hairV = normalize( vViewPosition );
	// each lock sets its highlights a little up or down its length
	float hairLock = texture2D( map, vMapUv * vec2( 0.31, 0.07 ) ).g - 0.5;
	float hairFine = texture2D( map, vMapUv ).g;
	vec3 hairOwn = diffuseColor.rgb / max( 0.02, max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ) );
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		vec3 hairL = directionalLights[ i ].direction;
		vec3 hairH = normalize( hairL + hairV );
		// light from behind the head still catches the edge of the hair
		float lit = smoothstep( -0.2, 0.5, dot( normal, hairL ) );
		vec3 t1 = normalize( hairT + normal * ( 0.1 + hairLock * 0.55 ) );
		vec3 t2 = normalize( hairT - normal * ( 0.22 - hairLock * 0.9 ) );
		float d1 = dot( t1, hairH );
		float d2 = dot( t2, hairH );
		float s1 = pow( sqrt( max( 0.0, 1.0 - d1 * d1 ) ), 170.0 );
		float s2 = pow( sqrt( max( 0.0, 1.0 - d2 * d2 ) ), 40.0 );
		vec3 shine = vec3( 0.062 ) * s1 * ( 0.4 + 1.2 * hairFine ) + mix( vec3( 0.5 ), hairOwn, 0.85 ) * 0.021 * s2 * ( 0.3 + 1.4 * hairFine );
		reflectedLight.directSpecular += directionalLights[ i ].color * lit * shine;
	}
}
#endif
`;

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
	hair: THREE.MeshStandardMaterial;
	/** The cap on the skull: the same hair, thinning out at its hairline (needs `uv1`, see `hairCap`). */
	edge: THREE.MeshStandardMaterial;
};

/**
 * Hair in one colour. The picture is grey and the colour multiplies it, so black, brown and white hair
 * share one set of pictures. The highlight is stretched across the strands, as light is on combed hair.
 */
export function hairMaterials(m: RelicMats, color = '#0d0c0e'): HairMats {
	const make = (edge: boolean) =>
		cached(m, `hair3:${color}:${edge ? 'e' : ''}`, () => {
			const t = maps(m);
			const base = new THREE.Color(color);
			const hsl = { h: 0, s: 0, l: 0 };
			base.getHSL(hsl);
			// black hair is a warm black, never blue
			const dark = hsl.l < 0.12;
			const hue = dark ? 0.07 : hsl.h;
			const sat = dark ? 0.16 : hsl.s;
			// the strand picture averages about half: the colour is carried up to meet it, and pure black is let breathe
			const tint = new THREE.Color().setHSL(hue, sat, Math.min(0.92, Math.max(0.026, hsl.l) * 1.9));
			const mat = new THREE.MeshStandardMaterial({
				color: tint,
				map: t.map,
				normalMap: t.normal,
				normalScale: new THREE.Vector2(0.9, 0.9),
				// the surface's own shine is all but put out: the two highlights of hair are added in its place
				roughness: 0.82,
				metalness: 0,
				side: THREE.DoubleSide
			});
			if (edge) {
				mat.alphaMap = t.fray;
				mat.alphaTest = 0.5;
				mat.userData.hairEdge = true;
			}
			mat.userData.owned = true;
			// hair that hangs is moved by the hall's wind (`blow`), and all of it is lit as hair
			windify(mat);
			const wind = mat.onBeforeCompile;
			mat.onBeforeCompile = (shader, renderer) => {
				wind.call(mat, shader, renderer);
				shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${HAIR_LIGHT}`);
			};
			mat.customProgramCacheKey = () => 'relic-wind-hair';
			return mat;
		});
	return { hair: make(false), edge: make(true) };
}

/**
 * Let a hanging piece of hair be moved by the wind: `amp` is how far it travels at full gust, metres.
 * A braid gives its root none and its end the most.
 */
export function blow<T extends THREE.Mesh>(mesh: T, amp: number): T {
	const n = mesh.geometry.getAttribute('position').count;
	const sway = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) sway[i * 3] = amp;
	mesh.geometry.setAttribute('sway', new THREE.BufferAttribute(sway, 3));
	return mesh;
}

/**
 * A plait, laid along a path from its root: turns that lean one way and then the other, as two strands
 * cross. `out` is the way the plait faces (away from what it lies on). It tapers from `r0` to `r1`, and the
 * wind moves it more the further from the root, up to `sway` metres at its end.
 */
export function tress(mat: THREE.Material, path: THREE.Vector3[], r0: number, r1: number, o: { out?: THREE.Vector3; sway?: number; rooted?: boolean } = {}): { group: THREE.Group; end: THREE.Vector3 } {
	const group = new THREE.Group();
	const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
	const length = curve.getLength();
	const out = (o.out ?? new THREE.Vector3(0, 0, -1)).clone().normalize();
	const up = new THREE.Vector3(0, 1, 0);
	const fine = Math.max(r0, r1) < 0.013;
	let d = 0;
	let i = 0;
	while (d <= length) {
		const k = d / length;
		const r = (r0 + (r1 - r0) * k) * (o.rooted === false ? 1 : 0.55 + 0.45 * THREE.MathUtils.smoothstep(d, 0, 0.03));
		const p = curve.getPointAt(Math.min(1, k));
		const t = curve.getTangentAt(Math.min(1, k)).normalize();
		const side = new THREE.Vector3().crossVectors(t, out).normalize();
		const s = i % 2 ? 1 : -1;
		const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, fine ? 9 : 14, fine ? 6 : 9), mat);
		mesh.scale.set(r * 0.7, r * 1.3, r * 0.8);
		mesh.quaternion.setFromUnitVectors(up, t);
		mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(side, t).normalize(), s * 0.6));
		mesh.position.copy(p).addScaledVector(side, s * r * 0.4);
		mesh.castShadow = true;
		comb(mesh, 'down', Math.PI * r * 1.5, Math.PI * r * 1.3);
		if (o.sway) blow(mesh, o.sway * Math.pow(k, 1.6));
		group.add(mesh);
		d += r * 0.85;
		i++;
	}
	return { group, end: curve.getPointAt(1) };
}

/**
 * A rope of hair along a path: hair gathered and twisted into a tail, a lock or the winding of a knot. It
 * is rounded off at its root and drawn to a point at its end. `flat` presses it (1 is round), and the wind
 * moves it more the further from the root, up to `sway` metres at its end.
 */
export function rope(mat: THREE.Material, path: THREE.Vector3[], r0: number, r1: number, o: { sway?: number; flat?: number; around?: number; blunt?: boolean } = {}): THREE.Mesh {
	const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
	const length = curve.getLength();
	const N = Math.max(6, Math.ceil(length / 0.007));
	const M = o.around ?? 10;
	const frames = curve.computeFrenetFrames(N, false);
	// a whole number of strand tiles round it, so it has no seam
	const about = Math.max(1, Math.round((Math.PI * (r0 + r1)) / TILE_U)) * TILE_U;
	const flat = o.flat ?? 1;
	const pos: number[] = [];
	const nor: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= N; j++) {
		const t = j / N;
		const p = curve.getPointAt(t);
		const tip = t > 0.88 && !o.blunt ? Math.sqrt(Math.max(0, 1 - ((t - 0.88) / 0.12) ** 2)) : t > 0.96 ? Math.sqrt(Math.max(0, 1 - ((t - 0.96) / 0.04) ** 2)) : 1;
		const root = t < 0.05 ? Math.sqrt(1 - ((0.05 - t) / 0.05) ** 2) : 1;
		const r = (r0 + (r1 - r0) * t) * Math.max(0.03, tip * root);
		const n = frames.normals[j];
		const b = frames.binormals[j];
		const k = (o.sway ?? 0) * Math.pow(t, 1.6);
		for (let i = 0; i <= M; i++) {
			const a = (i / M) * Math.PI * 2;
			const c = Math.cos(a);
			const d = Math.sin(a);
			pos.push(p.x + (n.x * c + b.x * d * flat) * r, p.y + (n.y * c + b.y * d * flat) * r, p.z + (n.z * c + b.z * d * flat) * r);
			const out = new THREE.Vector3(n.x * c * flat + b.x * d, n.y * c * flat + b.y * d, n.z * c * flat + b.z * d).normalize();
			nor.push(out.x, out.y, out.z);
			uv.push((i / M) * about, t * length);
			sway.push(k, 0, 0);
		}
	}
	for (let j = 0; j < N; j++)
		for (let i = 0; i < M; i++) {
			const a = j * (M + 1) + i;
			const b = a + M + 1;
			idx.push(a, a + 1, b, a + 1, b + 1, b);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	if (o.sway) g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	g.setIndex(idx);
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	return mesh;
}

/**
 * A knot of hair: the hair twisted into a rope and wound up on itself, about the knot's own upright axis.
 * The winding is what shows; a core fills it. Its centre is the group's origin.
 */
export function knot(mat: THREE.Material, rx: number, ry: number, rz: number, o: { turns?: number; thick?: number } = {}): THREE.Group {
	const g = new THREE.Group();
	const core = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), mat);
	core.scale.set(rx * 0.86, ry * 0.86, rz * 0.86);
	core.castShadow = true;
	g.add(comb(core, 'round', Math.PI * (rx + rz), Math.PI * ry));
	const turns = o.turns ?? 2.3;
	const thick = (o.thick ?? 0.3) * Math.min(rx, rz);
	const n = Math.round(turns * 14);
	const pts: THREE.Vector3[] = [];
	for (let i = 0; i <= n; i++) {
		const k = i / n;
		// from under the knot's waist up to its top, where the end is tucked in
		const lat = -0.95 + 2.4 * k;
		const lon = Math.PI * 2 * turns * k;
		const c = Math.cos(lat) * 0.8;
		pts.push(new THREE.Vector3(rx * c * Math.cos(lon), ry * Math.sin(lat) * 0.8, rz * c * Math.sin(lon)));
	}
	g.add(rope(mat, pts, thick, thick * 0.7, { around: 8 }));
	return g;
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
 * point, up over the ear and down behind it to the nape. A widow's peak brings it down to a point in the middle.
 */
function hairlineAt(angle: number, line: Hairline): number {
	const a = Math.abs(angle);
	const pts: [number, number][] =
		line === 'straight'
			? [[0, 0.166], [1.1, 0.166], [1.24, 0.105], [1.37, 0.084], [1.47, 0.102], [1.62, 0.127], [1.8, 0.116], [1.98, 0.094], [2.3, 0.074], [Math.PI, 0.066]]
			: [[0, line === 'peak' ? 0.16 : 0.1695], [0.14, 0.171], [0.56, 0.1765], [0.95, 0.171], [1.12, 0.15], [1.24, 0.105], [1.37, 0.084], [1.47, 0.102], [1.62, 0.127], [1.8, 0.116], [1.98, 0.094], [2.3, 0.074], [Math.PI, 0.066]];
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
	const seg = Math.max(8, Math.round(((a1 - a0) / (Math.PI * 2)) * 108));
	for (let i = 0; i <= seg; i++) angles.push(a0 + (i / seg) * (a1 - a0));
	// closer columns at the middle of the brow, for the peak and the parting
	for (const a of [0.03, 0.065, 0.13]) for (const b of [a, -a]) if (b > a0 && b < a1) angles.push(b);
	angles.sort((x, y) => x - y);
	const ROWS = 26;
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
			const e = 0.0065 - 0.0052 * THREE.MathUtils.smoothstep(t, 0.62, 1);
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
			// locks: the hair lies in ridges along its strands, lowest where two locks meet
			const across = o.flow === 'side' ? t * (TOP - low) * 1.3 : a * round;
			const drift = o.flow === 'side' ? Math.abs(front) : t;
			const lock = 0.5 * Math.sin(across * 520 + Math.sin(drift * 5.3) * 1.4) + 0.3 * Math.sin(across * 857 + 1.7 + drift * 3.1) + 0.2 * Math.sin(across * 1310 + 4.1);
			const rise = 0.0011 * lock * THREE.MathUtils.smoothstep(t, 0.06, 0.2) * (1 - THREE.MathUtils.smoothstep(t, 0.8, 1));
			s = { ...s, rx: s.rx + rise * c, rz: s.rz + rise * c, y: s.y + rise * Math.max(up, h > DOME ? 0.8 : 0) };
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
