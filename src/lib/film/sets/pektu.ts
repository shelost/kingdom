/**
 * The first morning on the white mountain, as a set for the film.
 *
 * The chariot has come down on the crater rim, on the saddle between the white head and its western
 * shoulder, where the low sun stands straight across Heaven Lake. Its rider lies thrown clear in a
 * hollow of snow on the bank above the lake; the car is a wreck of red lacquer and gold behind him,
 * at the end of the furrow it ploughed. A boy with a flower has walked up to him.
 *
 * The site gives the mountain. The set lays its own snow over the rim (the site's ground is a grid
 * of four metres, far too coarse to lie down in), and brings the rocks, the wreck, the footprints,
 * the flower and the two figures. Set space: the origin on the crest, +z toward the middle of the
 * lake, +x to the left of someone looking that way, metres.
 *
 * The film tells the waking itself in the story's painted stills and comes onto this set as the
 * last of them ends: the man at the lip, the flower left in the snow behind him, and the mountain.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, noise, rng, smoothstep } from '$lib/stage/build/geo';
import { PEKTU } from '$lib/stage/build/paektu';
import type { SiteBuild, View } from '$lib/stage/build/types';
import { CEL, brushTexture, celMaterial, type CelOpts, type Tones } from '$lib/stage/character/cel';
import { noise3 } from '$lib/stage/character/field';
import { hallakgungi, type Figure } from '$lib/stage/character/hallakgungi';
import { hwanung, type Fallen } from '$lib/stage/character/hwanung';

type V3 = [number, number, number];

/** Where on the rim, as an angle round the caldera: the low point between the north peak and the north-west one. */
const SADDLE = 3.578;
const [OX, OZ] = PEKTU.crest(SADDLE);
/** Set +z runs to the middle of the lake. */
const YAW = Math.atan2(-OX, -OZ);
const COS = Math.cos(YAW);
const SIN = Math.sin(YAW);
const worldX = (x: number, z: number) => OX + x * COS + z * SIN;
const worldZ = (x: number, z: number) => OZ - x * SIN + z * COS;

/**
 * The hour the film comes here: the sun a little right of the set's +z and well up, so the lake is
 * blue under it and the light falls across the far wall as it does in the painted stills.
 * (At 6.9 it stands straight down +z, a hand above the far rim, which is the light the close
 * shots of the two were made for.)
 */
export const WAKE_HOUR = 7.8;
/** A year before the chronicle's own: the rim is bare of everything the later mountain keeps. */
export const WAKE_YEAR = -2400;

/** Half the side of the square of snow the set lays. */
const HALF = 24;
/** The fall of the bank toward the lake, as a tangent. */
const SLOPE = 0.3;
const TILT = Math.atan(SLOPE);

/** max(u, 0), rounded over `k`. */
const soft = (u: number, k: number) => 0.5 * (u + Math.sqrt(u * u + k * k));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x: number) => {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
};

/** Distance from a point to a segment, and how far along it the nearest point lies. */
function toSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): [number, number] {
	const dx = bx - ax;
	const dz = bz - az;
	const t = clamp01(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
	return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t];
}

/* ------------------------------------------------------------------ the lie of the snow */

/** Where the car struck, and where it stopped. */
const STRUCK: [number, number] = [5.0, -11.5];
const WRECK: [number, number] = [3.3, -3.0];
/** The head of the hollow he was thrown into. */
const THROWN: [number, number] = [0.5, -1.95];

/** The bank as it would lie untouched: level on the crest, tipping toward the lake, breaking off at a lip. */
function bank(x: number, z: number): number {
	const lip = 3.75 + 0.45 * noise(x / 2.3, 3.1) + 0.22 * Math.sin(x * 0.9 + 1);
	let h = 1.3;
	h -= SLOPE * soft(z + 1.5, 0.6);
	h -= 0.95 * soft(z - lip, 0.35);
	h -= 0.32 * soft(-z - 6.5, 1.2);
	// the wind has combed it into long low ridges
	h += 0.075 * fbm(x / 4.6 + 3, z / 1.4 + 7, 3) + 0.016 * noise(x / 0.9, z / 0.33);
	return h;
}

/** What the fall did to it. Negative digs. The second number is how hard the snow was scraped (0…1). */
function scar(x: number, z: number): [number, number] {
	let d = 0;
	// the hollow he lies in: a scoop open toward the lake, snow thrown up at its head and along its sides
	const open = smoothstep(-1.85, -0.95, z) * (1 - 0.7 * smoothstep(0.7, 2.6, z));
	d -= 0.44 * Math.exp(-((x / 0.62) ** 2)) * open;
	d += 0.26 * Math.exp(-(((Math.abs(x) - 1.0) / 0.34) ** 2)) * smoothstep(-2.1, -1.2, z) * (1 - smoothstep(0.5, 1.9, z));
	d += 0.32 * Math.exp(-((x / 1.0) ** 2)) * Math.exp(-(((z + 2.1) / 0.5) ** 2));
	// the furrow the car ploughed, deeper as it went, with banks either side
	const [far, along] = toSegment(x, z, STRUCK[0], STRUCK[1], WRECK[0], WRECK[1]);
	const deep = 0.2 + 0.4 * Math.pow(along, 0.7);
	const rag = 1 + 0.25 * noise(x * 1.7, z * 1.7);
	const trench = Math.exp(-((far / (0.85 * rag)) ** 2));
	d -= deep * trench;
	d += 0.26 * (0.3 + 0.7 * along) * Math.exp(-(((far - 1.35) / 0.42) ** 2));
	// the pit it stopped in
	const pit = Math.hypot(x - WRECK[0], z - WRECK[1]);
	d -= 0.22 * Math.exp(-((pit / 1.5) ** 2));
	// and the skid of a body thrown on from there
	const [skid] = toSegment(x, z, WRECK[0] - 0.4, WRECK[1] + 0.5, THROWN[0], THROWN[1]);
	d -= 0.15 * Math.exp(-((skid / 0.42) ** 2));
	return [d, clamp01(trench * (0.4 + 0.9 * along) + 0.5 * Math.exp(-((pit / 1.2) ** 2)))];
}

type Lie = {
	/** World height of set y = 0. */
	y0: number;
	/** Height of the snow in set space. */
	at(x: number, z: number): number;
	mesh: THREE.Mesh;
	dispose(): void;
};

/** A tileable relief of wind ripples, as a normal map. */
function rippleMap(): THREE.CanvasTexture {
	const S = 256;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const g = c.getContext('2d') as CanvasRenderingContext2D;
	const img = g.createImageData(S, S);
	const r = rng(41);
	const waves = Array.from({ length: 9 }, (_, i) => ({ fx: Math.round(r() * 3), fz: 3 + Math.round(r() * 9) + i, a: 0.5 + r(), p: r() * 6.28 }));
	const h = (u: number, v: number) => {
		let s = 0;
		for (const w of waves) s += (w.a * Math.sin(6.2832 * (w.fx * u + w.fz * v) + w.p + 1.4 * Math.sin(6.2832 * (u * 2 + w.fx * v)))) / w.fz;
		return s;
	};
	for (let j = 0; j < S; j++) {
		for (let i = 0; i < S; i++) {
			const u = i / S;
			const v = j / S;
			const e = 1 / S;
			const dx = (h(u + e, v) - h(u - e, v)) * 5;
			const dz = (h(u, v + e) - h(u, v - e)) * 5;
			const n = 1 / Math.hypot(dx, dz, 1);
			const k = (j * S + i) * 4;
			img.data[k] = Math.round((-dx * n * 0.5 + 0.5) * 255);
			img.data[k + 1] = Math.round((-dz * n * 0.5 + 0.5) * 255);
			img.data[k + 2] = Math.round((n * 0.5 + 0.5) * 255);
			img.data[k + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	const tex = new THREE.CanvasTexture(c);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	return tex;
}

/** The snow the set lays over the rim: a sheet fine under the figures and coarse at its hem, which dips under the site's own ground. */
function layLie(site: SiteBuild): Lie {
	// set y = 0 is the highest rock under the bench, so nothing of the site stands through the bank
	let y0 = -Infinity;
	for (let x = -8; x <= 8; x += 1) for (let z = -7; z <= 7; z += 1) y0 = Math.max(y0, site.height(worldX(x, z), worldZ(x, z)));
	const rock = (x: number, z: number) => site.height(worldX(x, z), worldZ(x, z)) - y0;

	const field = (x: number, z: number) => {
		const t = rock(x, z);
		const w = 1 - smoothstep(10, 19, Math.hypot(x, z * 0.85));
		// snow lies on the rock: a crust where the wind has stripped it, the full bank where the set is
		const crust = t + 0.12 + 0.05 * (noise(x / 3, z / 3) + 1);
		const want = bank(x, z) + scar(x, z)[0] * w;
		const lie = crust + Math.max(0, want - crust) * w;
		// where the set's snow thins to a crust it goes under the site's own ground, before the site's
		// coarse ridges can stand through it
		const hem = Math.max(smoothstep(HALF - 6, HALF - 1.5, Math.max(Math.abs(x), Math.abs(z))), 1 - smoothstep(0, 0.28, w));
		return lie * (1 - hem) + (t - 1.1) * hem;
	};

	// a grid drawn in toward the middle: four centimetres under the figures, a metre at the hem
	const N = 220;
	const K = 4;
	const line = Float32Array.from({ length: N + 1 }, (_, i) => (HALF * Math.sinh(K * ((i / N) * 2 - 1))) / Math.sinh(K));
	const count = (N + 1) * (N + 1);
	const pos = new Float32Array(count * 3);
	const col = new Float32Array(count * 3);
	const uv = new Float32Array(count * 2);
	const white = new THREE.Color('#f6f8fc');
	const hollow = new THREE.Color('#d3def0');
	const scree = new THREE.Color('#5d5852');
	const c = new THREE.Color();
	for (let j = 0; j <= N; j++) {
		for (let i = 0; i <= N; i++) {
			const x = line[i];
			const z = line[j];
			const k = j * (N + 1) + i;
			const y = field(x, z);
			pos[k * 3] = x;
			pos[k * 3 + 1] = y;
			pos[k * 3 + 2] = z;
			uv[k * 2] = x / 2.6;
			uv[k * 2 + 1] = z / 2.6;
			const [dig, scrape] = scar(x, z);
			c.copy(white).lerp(hollow, clamp01(-dig * 1.6));
			// in the furrow the car went through the snow to the scree, and threw it about
			const bare = clamp01((scrape - 0.55) * 2.6 + 0.5 * noise(x * 2.3, z * 2.3));
			const thrown = scrape > 0.08 && noise(x * 6.1, z * 6.1) > 0.62 - scrape * 0.5 ? 0.55 : 0;
			c.lerp(scree, Math.max(bare * 0.85, thrown));
			col[k * 3] = c.r;
			col[k * 3 + 1] = c.g;
			col[k * 3 + 2] = c.b;
		}
	}
	const index = new Uint32Array(N * N * 6);
	let o = 0;
	for (let j = 0; j < N; j++) {
		for (let i = 0; i < N; i++) {
			const a = j * (N + 1) + i;
			const b = a + 1;
			const d = a + N + 1;
			const e = d + 1;
			index[o++] = a;
			index[o++] = d;
			index[o++] = b;
			index[o++] = b;
			index[o++] = d;
			index[o++] = e;
		}
	}
	// the height of the sheet itself, triangle for triangle, so whatever is set on the snow touches it
	const cellOf = (v: number) => Math.min(N - 1e-6, Math.max(0, ((Math.asinh((v * Math.sinh(K)) / HALF) / K + 1) / 2) * N));
	const at = (x: number, z: number) => {
		const fi = cellOf(x);
		const fj = cellOf(z);
		const i = Math.floor(fi);
		const j = Math.floor(fj);
		const u = (x - line[i]) / (line[i + 1] - line[i]);
		const v = (z - line[j]) / (line[j + 1] - line[j]);
		const a = pos[(j * (N + 1) + i) * 3 + 1];
		const b = pos[(j * (N + 1) + i + 1) * 3 + 1];
		const d = pos[((j + 1) * (N + 1) + i) * 3 + 1];
		const e = pos[((j + 1) * (N + 1) + i + 1) * 3 + 1];
		return u + v <= 1 ? a + u * (b - a) + v * (d - a) : e + (1 - u) * (d - e) + (1 - v) * (b - e);
	};
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	geo.setIndex(new THREE.BufferAttribute(index, 1));
	geo.computeVertexNormals();
	const ripple = rippleMap();
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, normalMap: ripple, normalScale: new THREE.Vector2(0.26, 0.26) });
	const mesh = new THREE.Mesh(geo, mat);
	mesh.receiveShadow = true;
	mesh.castShadow = true;
	mesh.name = 'snow';
	return {
		y0,
		at,
		mesh,
		dispose() {
			geo.dispose();
			mat.dispose();
			ripple.dispose();
		}
	};
}

/* ------------------------------------------------------------------ rock */

/**
 * A block of the rim's black rock, broken off along its own planes, with snow lying on whatever of
 * it faces up. Flat-bottomed, about `rx` × `ry` × `rz` in radius. `detail` is how finely it is cut:
 * 5 for the ones the camera stands beside, 2 for the stones in the furrow.
 */
function boulder(seed: number, rx: number, ry: number, rz: number, snowLine = 0.42, detail = 4): THREE.BufferGeometry {
	const ball = new THREE.IcosahedronGeometry(1, detail);
	ball.deleteAttribute('uv');
	ball.deleteAttribute('normal');
	const g = mergeVertices(ball, 1e-4);
	ball.dispose();
	const p = g.attributes.position as THREE.BufferAttribute;
	// the planes it broke along: a dozen, each at its own distance from the middle
	const rand = rng(Math.floor(Math.abs(seed) * 131) + 7);
	const planes: [number, number, number, number][] = [];
	for (let k = 0; k < 12; k++) {
		const u = rand() * 2 - 1;
		const a = rand() * Math.PI * 2;
		const w = Math.sqrt(1 - u * u);
		planes.push([w * Math.cos(a), u, w * Math.sin(a), 0.6 + rand() * 0.36]);
	}
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i);
		const y = p.getY(i);
		const z = p.getZ(i);
		let r = 1.22;
		for (const [nx, ny, nz, d] of planes) {
			const c = x * nx + y * ny + z * nz;
			if (c > 0.08) r = Math.min(r, d / c);
		}
		// the broken faces are rough, and frost has opened them along their grain
		r *= 1 + (noise3(x * 2.6 + seed, y * 2.6 - seed, z * 2.6 + seed * 0.3) - 0.5) * 0.17 + (noise3(x * 7.3 - seed, y * 7.3 + seed, z * 7.3) - 0.5) * 0.07;
		p.setXYZ(i, x * r * rx, Math.max(-0.4, y * r) * ry, z * r * rz);
	}
	g.computeVertexNormals();
	const n = g.attributes.normal as THREE.BufferAttribute;
	const col = new Float32Array(p.count * 3);
	const dark = new THREE.Color('#201f21');
	const pale = new THREE.Color('#45403c');
	const snow = new THREE.Color('#f4f7fb');
	const c = new THREE.Color();
	const size = (rx + rz) / 2;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i) / size;
		const y = p.getY(i) / size;
		const z = p.getZ(i) / size;
		const up = n.getY(i);
		c.copy(dark).lerp(pale, noise3(x * 2.1 + seed, y * 4.4, z * 2.1) * 0.9);
		// snow on whatever faces up, with a ragged edge; rime in the lee of the edges below it
		const lie = smoothstep(snowLine - 0.1, snowLine + 0.14, up + (noise3(x * 3 + 5, y * 3, z * 3 + seed) - 0.5) * 0.36);
		const rime = 0.16 * smoothstep(0.1, snowLine, up) * noise3(x * 9, y * 9 + seed, z * 9);
		c.lerp(snow, Math.max(lie * (0.94 + 0.06 * up), rime));
		col.set([c.r, c.g, c.b], i * 3);
		// and the snow has a depth of its own
		p.setY(i, p.getY(i) + lie * Math.min(0.07, size * 0.08));
	}
	g.computeVertexNormals();
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	return g;
}

/** Many geometries with position, normal and colour, as one. */
function fuse(list: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[]): THREE.BufferGeometry {
	let total = 0;
	let corners = 0;
	for (const { geo } of list) {
		total += geo.attributes.position.count;
		corners += geo.index ? geo.index.count : geo.attributes.position.count;
	}
	const pos = new Float32Array(total * 3);
	const nor = new Float32Array(total * 3);
	const col = new Float32Array(total * 3);
	const idx = new Uint32Array(corners);
	const v = new THREE.Vector3();
	const nm = new THREE.Matrix3();
	let o = 0;
	let f = 0;
	for (const { geo, m } of list) {
		const p = geo.attributes.position;
		const n = geo.attributes.normal;
		const c = geo.attributes.color;
		const base = o;
		nm.getNormalMatrix(m);
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i).applyMatrix4(m);
			pos.set([v.x, v.y, v.z], o * 3);
			v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
			nor.set([v.x, v.y, v.z], o * 3);
			col.set([c.getX(i), c.getY(i), c.getZ(i)], o * 3);
			o++;
		}
		if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[f++] = base + geo.index.getX(i);
		else for (let i = 0; i < p.count; i++) idx[f++] = base + i;
		geo.dispose();
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	out.setAttribute('color', new THREE.BufferAttribute(col, 3));
	out.setIndex(new THREE.BufferAttribute(idx, 1));
	return out;
}

/** [x, z, radius, how squat, turn] for every rock that stands out of the snow. */
const ROCKS: [number, number, number, number, number][] = [
	// the four that frame the hollow from where he lies
	[1.42, -1.25, 0.56, 0.8, 0.4],
	[-1.78, -1.4, 0.5, 0.85, 2.1],
	[1.68, 0.78, 0.4, 0.7, 4.4],
	[-2.75, -0.35, 0.45, 0.75, 5.5],
	// the lip, left and right of the open middle
	[-3.0, 3.9, 1.15, 0.62, 1.2],
	[-4.6, 4.5, 0.8, 0.7, 3.3],
	[2.6, 4.2, 1.3, 0.58, 0.2],
	[4.4, 3.4, 0.7, 0.8, 2.6],
	[-1.9, 4.7, 0.55, 0.7, 4.9],
	// behind his head, on the crest
	[-3.7, -4.6, 1.25, 0.7, 0.9],
	[-0.9, -3.5, 0.5, 0.8, 3.9],
	[6.9, -4.6, 1.5, 0.66, 5.1],
	[1.0, -6.6, 0.7, 0.75, 2.2],
	// along the bench
	[9.2, -0.9, 1.7, 0.6, 1.7],
	[-7.4, 2.3, 1.55, 0.62, 4.1],
	[-9.6, -3.2, 1.1, 0.7, 0.3],
	[10.4, -7.4, 1.3, 0.66, 2.9],
	[-6.0, -8.0, 0.9, 0.72, 5.8],
	[12.5, 3.0, 2.1, 0.55, 3.6],
	[-12.0, 4.6, 1.9, 0.6, 1.1]
];

/* ------------------------------------------------------------------ the wreck */

type Made = { group: THREE.Group; owned: { dispose(): void }[]; tick(t: number, wind: number): void };

const std = (color: string, rough: number, metal = 0, side: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side });

/** A strip of silk pinned at one end, lying along +z, that lifts and runs in the wind. */
function ribbon(width: number, length: number, mat: THREE.Material): { mesh: THREE.Mesh; wave(t: number, wind: number, lie: (s: number) => number): void } {
	const SEG = 28;
	const geo = new THREE.PlaneGeometry(width, length, 1, SEG);
	const mesh = new THREE.Mesh(geo, mat);
	mesh.castShadow = true;
	mesh.frustumCulled = false;
	const pos = geo.attributes.position as THREE.BufferAttribute;
	return {
		mesh,
		wave(t, wind, lie) {
			for (let j = 0; j <= SEG; j++) {
				const s = j / SEG;
				const free = s * s;
				// the pinned end lies on the snow; the free end is in the air
				const y = lie(s) + free * wind * (0.22 + 0.16 * Math.sin(t * 5.1 - s * 9)) + 0.012;
				const x = Math.sin(t * 3.3 - s * 6) * 0.1 * free * wind;
				const twist = Math.sin(t * 2.7 - s * 5 + 1) * 0.5 * free * wind;
				pos.setXYZ(j * 2, x - (width / 2) * Math.cos(twist), y - (width / 2) * Math.sin(twist), s * length);
				pos.setXYZ(j * 2 + 1, x + (width / 2) * Math.cos(twist), y + (width / 2) * Math.sin(twist), s * length);
			}
			pos.needsUpdate = true;
			geo.computeVertexNormals();
		}
	};
}

/**
 * Heaven's car after the mountain: the lacquered box on its side in the pit, one gold-rimmed wheel
 * still on its axle and up in the air, the other thrown clear, the pole snapped off with its dragon's
 * head, the red parasol torn and lying behind. Twice the size of the model that falls in the film
 * (that one is a unit long), which makes it a car a tall man stands in.
 */
function wreck(lie: (x: number, z: number) => number): Made {
	const group = new THREE.Group();
	group.name = 'wreck';
	const lacquer = std('#9e2a22', 0.32, 0.05);
	const lacquerIn = std('#5e1712', 0.5, 0, THREE.DoubleSide);
	const gold = std('#d9a84a', 0.28, 0.9);
	const wood = std('#4a2e1e', 0.7);
	const split = std('#b08a5c', 0.85);
	const silk = std('#b3271f', 0.55, 0, THREE.DoubleSide);
	const owned: { dispose(): void }[] = [lacquer, lacquerIn, gold, wood, split, silk];
	const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, at: V3, turn: V3 = [0, 0, 0], order: THREE.EulerOrder = 'XYZ') => {
		const m = new THREE.Mesh(geo, mat);
		m.position.set(...at);
		m.rotation.set(turn[0], turn[1], turn[2], order);
		m.castShadow = true;
		m.receiveShadow = true;
		parent.add(m);
		owned.push(geo);
		return m;
	};

	const wheel = (broken: boolean) => {
		const w = new THREE.Group();
		const arc = broken ? Math.PI * 1.55 : Math.PI * 2;
		add(w, new THREE.TorusGeometry(0.66, 0.06, 10, 44, arc), gold, [0, 0, 0], [0, Math.PI / 2, 0]);
		add(w, new THREE.TorusGeometry(0.6, 0.038, 8, 44, arc), wood, [0, 0, 0], [0, Math.PI / 2, 0]);
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * Math.PI;
			// a broken wheel has lost the spokes of its missing quarter, and two of them stand as stumps
			if (broken && (i === 4 || i === 5)) {
				add(w, new THREE.CylinderGeometry(0.02, 0.024, 0.42, 5), split, [0, Math.cos(a) * 0.21, Math.sin(a) * 0.21], [a, 0, 0]);
				continue;
			}
			add(w, new THREE.CylinderGeometry(0.02, 0.024, 1.2, 5), wood, [0, 0, 0], [a, 0, 0]);
		}
		add(w, new THREE.CylinderGeometry(0.12, 0.14, 0.22, 14), gold, [0, 0, 0], [0, 0, Math.PI / 2]);
		add(w, new THREE.SphereGeometry(0.075, 10, 8), gold, [0.13, 0, 0]);
		return w;
	};

	// the car: floor, three sides whole, the fourth stove in
	const car = new THREE.Group();
	add(car, new THREE.BoxGeometry(1.6, 0.08, 1.88), wood, [0, 0.4, 0]);
	add(car, new THREE.BoxGeometry(0.06, 0.6, 1.72), lacquer, [-0.69, 0.74, 0]);
	add(car, new THREE.BoxGeometry(1.44, 0.6, 0.06), lacquer, [0, 0.74, 0.83]);
	add(car, new THREE.BoxGeometry(1.44, 0.6, 0.06), lacquer, [0, 0.74, -0.83]);
	// the stove-in side: two leaves of it still hang
	add(car, new THREE.BoxGeometry(0.06, 0.6, 0.62), lacquer, [0.72, 0.72, -0.5], [0, 0, -0.5]);
	add(car, new THREE.BoxGeometry(0.06, 0.42, 0.4), lacquer, [0.78, 0.6, 0.55], [0.2, 0.3, -0.9]);
	add(car, new THREE.PlaneGeometry(1.4, 1.68), lacquerIn, [0, 0.445, 0], [-Math.PI / 2, 0, 0]);
	for (const x of [-0.72, 0.72]) add(car, new THREE.BoxGeometry(0.1, 0.12, x < 0 ? 1.8 : 0.7), gold, [x, 1.08, x < 0 ? 0 : -0.55]);
	add(car, new THREE.BoxGeometry(1.56, 0.12, 0.1), gold, [0, 1.08, 0.88]);
	for (const x of [-0.72, 0, 0.72]) add(car, new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), gold, [x, 1.2, 0.88]);
	// corner fittings and a row of studs
	for (const x of [-0.72, 0.72]) for (const z of [-0.86, 0.86]) add(car, new THREE.BoxGeometry(0.13, 0.66, 0.13), gold, [x, 0.74, z]);
	for (let i = 0; i < 7; i++) add(car, new THREE.SphereGeometry(0.028, 8, 6), gold, [-0.725, 0.74, -0.66 + i * 0.22]);
	// the axle and the wheel still on it
	add(car, new THREE.CylinderGeometry(0.07, 0.07, 2.05, 8), wood, [0, 0.34, -0.1], [0, 0, Math.PI / 2]);
	const up = wheel(false);
	up.position.set(-0.98, 0.34, -0.1);
	up.rotation.x = 0.7;
	car.add(up);
	// the stump of the pole, and of the parasol's shaft
	add(car, new THREE.CylinderGeometry(0.06, 0.07, 0.55, 8), wood, [0, 0.42, 1.2], [Math.PI / 2 - 0.1, 0, 0]);
	add(car, new THREE.CylinderGeometry(0.02, 0.03, 0.12, 6), split, [0, 0.43, 1.5], [Math.PI / 2 - 0.5, 0, 0.3]);
	add(car, new THREE.CylinderGeometry(0.032, 0.034, 0.85, 6), wood, [0.08, 0.85, -0.6], [0.3, 0, -0.42]);
	// thrown on its right side, nose down in the pit
	car.rotation.set(0.3, -0.34, 0.62, 'YXZ');
	car.position.set(WRECK[0], lie(WRECK[0], WRECK[1]) - 0.26, WRECK[1]);
	group.add(car);

	// the other wheel, thrown clear and half under
	const lost = wheel(true);
	lost.position.set(6.0, lie(6.0, -1.3) + 0.13, -1.3);
	lost.rotation.set(0.5, 0.9, 1.25);
	group.add(lost);

	// the pole with the dragon's head, ahead of the car where it flew
	const pole = new THREE.Group();
	add(pole, new THREE.CylinderGeometry(0.06, 0.07, 1.5, 8), wood, [0, 0, 0], [Math.PI / 2, 0, 0]);
	add(pole, new THREE.SphereGeometry(0.11, 12, 10), gold, [0, 0.02, 0.8]);
	add(pole, new THREE.ConeGeometry(0.1, 0.34, 8), gold, [0, 0.0, 1.0], [Math.PI / 2, 0, 0]);
	for (const s of [-1, 1]) add(pole, new THREE.ConeGeometry(0.03, 0.2, 5), gold, [s * 0.07, 0.12, 0.78], [-0.9, 0, s * 0.4]);
	add(pole, new THREE.CylinderGeometry(0.025, 0.04, 0.16, 6), split, [0, 0, -0.8], [Math.PI / 2 + 0.3, 0, 0.2]);
	pole.position.set(5.0, lie(5.0, 0.9) + 0.07, 0.9);
	pole.rotation.set(-0.2, -0.9, 0.1, 'YXZ');
	group.add(pole);

	// the parasol: three quarters of its silk, its gold rim, the snapped shaft, lying on its edge up the furrow
	const parasol = new THREE.Group();
	add(parasol, new THREE.ConeGeometry(1.28, 0.48, 26, 1, true, 0, Math.PI * 1.5), silk, [0, 0, 0]);
	add(parasol, new THREE.TorusGeometry(1.28, 0.024, 6, 40, Math.PI * 1.5), gold, [0, -0.24, 0], [Math.PI / 2, 0, -Math.PI / 2]);
	for (let i = 0; i <= 8; i++) {
		const a = (i / 8) * Math.PI * 1.5;
		add(parasol, new THREE.SphereGeometry(0.044, 8, 6), gold, [Math.sin(a) * 1.28, -0.3, Math.cos(a) * 1.28]);
		add(parasol, new THREE.CylinderGeometry(0.012, 0.012, 1.31, 4), wood, [Math.sin(a) * 0.64, -0.005, Math.cos(a) * 0.64], [Math.atan2(1.28, 0.48), a, 0], 'YXZ');
	}
	add(parasol, new THREE.SphereGeometry(0.09, 10, 8), gold, [0, 0.28, 0]);
	add(parasol, new THREE.CylinderGeometry(0.032, 0.032, 1.5, 6), wood, [0, -0.72, 0]);
	parasol.position.set(5.3, lie(5.3, -5.6) + 0.72, -5.6);
	parasol.rotation.set(1.02, 0.5, 0.36);
	group.add(parasol);
	// torn silk off the parasol, and the two sashes that streamed from his shoulders, pinned under the wreck
	const strips = [
		{ r: ribbon(0.34, 1.5, silk), at: [5.0, -5.0] as [number, number], turn: -1.9, lift: 0.5 },
		{ r: ribbon(0.24, 1.1, silk), at: [5.9, -6.2] as [number, number], turn: -1.5, lift: 0.9 },
		{ r: ribbon(0.14, 3.0, silk), at: [2.85, -2.45] as [number, number], turn: -1.35, lift: 0 },
		{ r: ribbon(0.14, 2.5, silk), at: [3.05, -2.0] as [number, number], turn: -0.75, lift: 0 }
	];
	for (const s of strips) {
		s.r.mesh.position.set(s.at[0], 0, s.at[1]);
		s.r.mesh.rotation.y = s.turn;
		group.add(s.r.mesh);
		owned.push(s.r.mesh.geometry);
	}

	// what came off on the way: boards, splinters, fittings
	const r = rng(97);
	for (let i = 0; i < 26; i++) {
		const t = r();
		const x = lerp(STRUCK[0], WRECK[0], t) + (r() - 0.5) * (2.2 + 3 * t);
		const z = lerp(STRUCK[1], WRECK[1], t) + (r() - 0.5) * 2 + (i > 20 ? 3 : 0);
		const kind = r();
		const y = lie(x, z);
		if (kind < 0.45) add(group, new THREE.BoxGeometry(0.1 + r() * 0.16, 0.035, 0.3 + r() * 0.7), kind < 0.2 ? lacquer : wood, [x, y + 0.03, z], [r() * 0.5 - 0.25, r() * 6.28, r() * 0.6 - 0.3]);
		else if (kind < 0.8) add(group, new THREE.CylinderGeometry(0.012, 0.02, 0.25 + r() * 0.5, 5), split, [x, y + 0.03, z], [1.2 + r() * 0.6, r() * 6.28, 0]);
		else add(group, new THREE.TorusGeometry(0.05 + r() * 0.05, 0.014, 6, 14), gold, [x, y + 0.025, z], [1.3 + r() * 0.4, r() * 6.28, 0]);
	}

	return {
		group,
		owned,
		tick(t, wind) {
			for (const s of strips) {
				const sin = Math.sin(s.turn);
				const cos = Math.cos(s.turn);
				s.r.wave(t + s.turn, 0.25 + wind * 0.75, (u) => {
					const d = u * (s.r.mesh.geometry as THREE.PlaneGeometry).parameters.height;
					return lie(s.at[0] + sin * d, s.at[1] + cos * d) + s.lift * (1 - u * 0.6);
				});
			}
		}
	};
}

/* ------------------------------------------------------------------ the flower, the footprints */

/** Soul-Whole: six white petals round a yellow eye, on a green stem with two leaves. The stem's foot is the origin. */
/** How far the bloom nods off its stem when no one is turning it. */
const BLOOM_TILT = 0.38;

function soulWhole(brush: THREE.Texture): { group: THREE.Group; head: THREE.Group; owned: { dispose(): void }[] } {
	const group = new THREE.Group();
	// painted like the figures, but it never goes dark against the sun: it is the one thing in the picture with its own light
	const paint = (tones: Tones, o: Partial<CelOpts> = {}) => {
		const m = celMaterial({ ...tones, brush, brushAmt: 0.04, edge: 0.1, ...o });
		m.uniforms.uAgainst = { value: 0 };
		return m;
	};
	const white = paint({ hi: '#eeede8', lit: '#e2e1dc', shade: '#d6d9e4', deep: '#b0b7cc' }, { side: THREE.DoubleSide, inner: 0.9, turn: [-0.1, -0.7, 0.6], hiAmt: 0.9 });
	const eye = paint({ hi: '#ffe27a', lit: '#f6c53a', shade: '#cf8f1c', deep: '#96600f' });
	const green = paint({ hi: '#7fae5a', lit: '#4f8440', shade: '#2f5a30', deep: '#1c3a22' }, { side: THREE.DoubleSide });
	const petal = new THREE.SphereGeometry(1, 14, 8);
	petal.scale(0.0165, 0.003, 0.033);
	petal.translate(0, 0, 0.035);
	const leaf = new THREE.SphereGeometry(1, 10, 6);
	leaf.scale(0.008, 0.0015, 0.024);
	leaf.translate(0, 0, 0.024);
	const stem = new THREE.CylinderGeometry(0.0014, 0.0019, 0.15, 6);
	stem.translate(0, 0.075, 0);
	const centre = new THREE.SphereGeometry(0.0085, 12, 8);
	for (const g of [petal, leaf, stem, centre]) g.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
	const head = new THREE.Group();
	head.position.y = 0.15;
	head.rotation.x = BLOOM_TILT;
	for (let i = 0; i < 6; i++) {
		const p = new THREE.Group();
		p.rotation.y = (i / 6) * Math.PI * 2;
		const m = new THREE.Mesh(petal, white);
		m.rotation.x = -0.42 - 0.08 * (i % 2);
		p.add(m);
		head.add(p);
	}
	const c = new THREE.Mesh(centre, eye);
	c.position.y = 0.0055;
	c.scale.y = 0.62;
	head.add(c);
	group.add(head, new THREE.Mesh(stem, green));
	for (const [y, a] of [[0.05, 0.6], [0.085, 3.6]] as const) {
		const l = new THREE.Mesh(leaf, green);
		l.position.y = y;
		l.rotation.set(-0.7, a, 0, 'YXZ');
		group.add(l);
	}
	group.traverse((o) => {
		if ((o as THREE.Mesh).isMesh) o.castShadow = true;
	});
	return { group, head, owned: [white, eye, green, petal, leaf, stem, centre] };
}

/** One soft blue hollow the size of a small foot. */
function printTexture(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 64;
	c.height = 128;
	const g = c.getContext('2d') as CanvasRenderingContext2D;
	g.fillStyle = '#000';
	g.fillRect(0, 0, 64, 128);
	g.globalCompositeOperation = 'lighten';
	const blob = (cx: number, cy: number, rx: number, ry: number, a: number) => {
		g.save();
		g.translate(cx, cy);
		g.scale(rx, ry);
		const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
		// the alpha is read from the green channel, so the falloff is painted as grey on black
		const v = Math.round(255 * a);
		grad.addColorStop(0, `rgb(${v},${v},${v})`);
		grad.addColorStop(0.55, `rgb(${Math.round(v * 0.9)},${Math.round(v * 0.9)},${Math.round(v * 0.9)})`);
		grad.addColorStop(1, 'rgb(0,0,0)');
		g.fillStyle = grad;
		g.fillRect(-1, -1, 2, 2);
		g.restore();
	};
	// ball of the foot, then the heel
	blob(32, 44, 24, 36, 1);
	blob(32, 96, 19, 24, 0.95);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.NoColorSpace;
	return tex;
}

/** A walk through the snow as a row of prints: a path of [x, z] points, a stride apart, left and right. */
function trail(path: [number, number][], lie: (x: number, z: number) => number, mat: THREE.Material, stride = 0.4): THREE.Mesh {
	const quads: number[] = [];
	const uvs: number[] = [];
	const n = new THREE.Vector3();
	const fwd = new THREE.Vector3();
	const right = new THREE.Vector3();
	let left = true;
	const stamp = (x: number, z: number, dx: number, dz: number) => {
		const off = left ? 0.065 : -0.065;
		left = !left;
		const px = x + dz * off;
		const pz = z - dx * off;
		const e = 0.06;
		n.set(lie(px - e, pz) - lie(px + e, pz), 2 * e, lie(px, pz - e) - lie(px, pz + e)).normalize();
		fwd.set(dx, 0, dz).addScaledVector(n, -n.x * dx - n.z * dz).normalize();
		right.crossVectors(fwd, n);
		const y = lie(px, pz) + 0.02;
		const L = 0.12;
		const W = 0.055;
		const corner = (a: number, b: number, u: number, v: number) => {
			quads.push(px + fwd.x * a * L + right.x * b * W + n.x * 0.004, y + fwd.y * a * L + right.y * b * W, pz + fwd.z * a * L + right.z * b * W + n.z * 0.004);
			uvs.push(u, v);
		};
		corner(1, -1, 0, 1);
		corner(1, 1, 1, 1);
		corner(-1, 1, 1, 0);
		corner(1, -1, 0, 1);
		corner(-1, 1, 1, 0);
		corner(-1, -1, 0, 0);
	};
	let carry = 0;
	for (let i = 0; i + 1 < path.length; i++) {
		const [ax, az] = path[i];
		const [bx, bz] = path[i + 1];
		const len = Math.hypot(bx - ax, bz - az);
		const dx = (bx - ax) / len;
		const dz = (bz - az) / len;
		let s = carry;
		for (; s <= len; s += stride) stamp(ax + dx * s, az + dz * s, dx, dz);
		carry = s - len;
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(quads), 3));
	geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
	const m = new THREE.Mesh(geo, mat);
	m.renderOrder = 2;
	return m;
}

/* ------------------------------------------------------------------ the two of them */

/** The figures are slow to sculpt, so they are made once and stand in every build of the set after that. */
let pair: { boy: Figure; man: Fallen } | null = null;
function figures(): { boy: Figure; man: Fallen } {
	pair ??= { boy: hallakgungi(), man: hwanung() };
	return pair;
}

/** Let the figures go, when no film is going to ask for them again. */
export function releaseWake(): void {
	pair?.boy.dispose();
	pair?.man.dispose();
	pair = null;
}

/* Where people stand, in set space [x, z]. */
/** His feet, as he lies: the body runs from here up the bank, away from the lake. */
const FEET: [number, number] = [0, 1.02];
/** The boy, when he is first seen against the sun. */
const B_FAR: [number, number] = [0.08, 2.05];
/** Standing over the man, at his side. */
const B_OVER: [number, number] = [0.64, 0.12];
/** Down in the snow at his side, holding out the flower. */
const B_KNEEL: [number, number] = [0.5, 0.36];
/** How far the boy goes down when he kneels: the figure has no knees to bend, so the snow takes his legs. */
const KNEEL = 0.7;
/** At his other side, with the flower under his nose. */
const B_SMELL: [number, number] = [-0.66, -0.6];
/** Stood back a step, the two of them face to face. */
const B_PAIR: [number, number] = [-1.0, 0.6];
/** Behind the man at the lip: where he was standing a moment ago. */
const B_BEHIND: [number, number] = [-0.35, 2.2];
/** The man on his feet. */
const M_UP: [number, number] = [0.1, 0.95];
/** At the lip, over the lake. */
const M_LIP: [number, number] = [1.15, 3.25];

export type WakeSet = {
	group: THREE.Group;
	views: View[];
	close: { at: V3; radius: number };
	/** A point of the set in the world. */
	place(x: number, y: number, z: number): V3;
	/** Pose everything for an action, `k` of the way through its shot. `cut` is true on the first frame of a new action. */
	pose(id: string, k: number, cut: boolean): boolean;
	tick(t: number, dt: number, camera: THREE.Vector3): void;
	dispose(): void;
};

export const WAKE_ACTS = ['fallen', 'see', 'near', 'there', 'offer', 'smell', 'rise', 'pair', 'look', 'gone', 'turn', 'alone', 'after'] as const;

export function wakeSet(site: SiteBuild): WakeSet {
	const group = new THREE.Group();
	group.name = 'wake';
	const lie = layLie(site);
	group.position.set(OX, lie.y0, OZ);
	group.rotation.y = YAW;
	group.updateMatrixWorld(true);
	const place = (x: number, y: number, z: number): V3 => [worldX(x, z), lie.y0 + y, worldZ(x, z)];
	const owned: { dispose(): void }[] = [];
	group.add(lie.mesh);

	// rock
	const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
	owned.push(rockMat);
	const rr = rng(311);
	const lumps: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[] = [];
	const q = new THREE.Quaternion();
	const UP = new THREE.Vector3(0, 1, 0);
	for (const [x, z, r, squat, turn] of ROCKS) {
		// the wind keeps their sides bare: the snow lies only where they are nearly level
		const geo = boulder(x * 7.3 + z, r, r * squat, r * (0.75 + rr() * 0.5), 0.66, r >= 1 ? 5 : 4);
		lumps.push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(x, lie.at(x, z) + r * squat * 0.12, z), q.setFromAxisAngle(UP, turn).clone(), new THREE.Vector3(1, 1, 1)) });
	}
	// stones the car threw out of the furrow
	for (let i = 0; i < 34; i++) {
		const t = rr();
		const x = lerp(STRUCK[0], WRECK[0], t) + (rr() - 0.5) * 5;
		const z = lerp(STRUCK[1], WRECK[1], t) + (rr() - 0.5) * 3 + (i > 26 ? 3.5 : 0);
		const r = 0.07 + rr() * 0.2;
		lumps.push({ geo: boulder(i * 3.1, r, r * 0.8, r, 0.75, 2), m: new THREE.Matrix4().compose(new THREE.Vector3(x, lie.at(x, z) + r * 0.1, z), q.setFromAxisAngle(UP, rr() * 6.28).clone(), new THREE.Vector3(1, 1, 1)) });
	}
	const rocks = new THREE.Mesh(fuse(lumps), rockMat);
	rocks.castShadow = true;
	rocks.receiveShadow = true;
	rocks.name = 'rocks';
	owned.push(rocks.geometry);
	group.add(rocks);

	const car = wreck(lie.at);
	owned.push(...car.owned);
	group.add(car.group);

	// footprints: the way he came, the steps he took round the man, and the way he went
	const printTex = printTexture();
	const printMat = new THREE.MeshBasicMaterial({ color: '#4c6ea8', alphaMap: printTex, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
	owned.push(printTex, printMat);
	const cameIn = trail(
		[
			[17, 2.2],
			[11, 2.5],
			[6.4, 1.95],
			[3.3, 2.0],
			[B_FAR[0] + 0.35, B_FAR[1] + 0.05]
		],
		lie.at,
		printMat
	);
	// round the man's feet to his other side, then back a step
	const about = trail([B_FAR, [0.85, 1.25], [B_OVER[0] + 0.12, B_OVER[1] + 0.2], [0.9, 1.5], [0.1, 1.72], [-0.82, 1.0], [B_SMELL[0] - 0.1, B_SMELL[1] + 0.3], B_PAIR], lie.at, printMat, 0.34);
	// after the man to the lip, and no further
	const wentOut = trail([B_PAIR, [-0.78, 1.5], B_BEHIND], lie.at, printMat, 0.36);
	const manOut = trail([M_UP, [0.62, 2.15], M_LIP], lie.at, printMat, 0.5);
	owned.push(cameIn.geometry, about.geometry, wentOut.geometry, manOut.geometry);
	group.add(cameIn, about, wentOut, manOut);

	// the flower: one in his hand, one where it is left
	const brush = brushTexture(5);
	const held = soulWhole(brush);
	const left = soulWhole(brush);
	owned.push(brush, ...held.owned, ...left.owned);
	// left standing in the snow where he stood, its face to the man
	left.group.position.set(B_BEHIND[0], lie.at(B_BEHIND[0], B_BEHIND[1]) - 0.025, B_BEHIND[1]);
	left.group.rotation.set(0.3, 1.26, 0, 'YXZ');
	group.add(left.group);

	const { boy, man } = figures();
	// the stem stands in his fist, the flower clear above it
	held.group.position.set(0, -0.055, 0);
	boy.hold(held.group);
	group.add(boy.group, man.group);

	/* ---- the man, lying: his body runs up the bank from his feet, face to the sky */
	const feetY = lie.at(FEET[0], FEET[1]);
	const lieDown = (sit: number) => {
		man.group.rotation.set(-Math.PI / 2 + TILT, 0, 0);
		// his back sinks a hand into the snow
		man.group.position.set(FEET[0], feetY + 0.13, FEET[1]);
		man.lower.scale.set(1, 1, 0.62);
		man.upper.rotation.set(sit, 0, 0);
		man.armL.rotation.set(0.1, 0, 0.3);
		man.armR.rotation.set(0.05, 0, -0.42);
		man.head.rotation.set(0.1, 0, 0);
		man.cape.visible = false;
	};
	const standUp = (p: [number, number], yaw: number) => {
		man.group.rotation.set(0, yaw, 0);
		man.group.position.set(p[0], lie.at(p[0], p[1]) - 0.03, p[1]);
		man.lower.scale.set(1, 1, 1);
		man.upper.rotation.set(0, 0, 0);
		man.armL.rotation.set(0, 0, 0.05);
		man.armR.rotation.set(0, 0, -0.05);
		man.head.rotation.set(0, 0, 0);
		man.cape.visible = true;
	};
	lieDown(0);
	group.updateMatrixWorld(true);
	const eyeW = man.eye.getWorldPosition(new THREE.Vector3());
	const eye = group.worldToLocal(eyeW.clone());
	const E: V3 = [eye.x, eye.y, eye.z];
	// the tip of his nose, for the flower
	const noseW = man.eye.localToWorld(new THREE.Vector3(0, -0.045, 0.11));
	const nose = group.worldToLocal(noseW.clone());

	const boyAt = (p: [number, number], yaw: number, sink = 0) => {
		boy.group.position.set(p[0], lie.at(p[0], p[1]) - 0.02 - sink, p[1]);
		boy.group.rotation.set(0, yaw, 0);
	};
	const facing = (from: [number, number], to: [number, number]) => Math.atan2(to[0] - from[0], to[1] - from[1]);
	const reachFor = (x: number, y: number, z: number) => boy.stance.reachAt.set(...place(x, y, z));

	/* ---- cameras, in set space */
	const view = (id: string, en: string, ko: string, pos: V3, target: V3, fov: number): View => ({ id, en, ko, pos: place(...pos), target: place(...target), fov });
	const groundAt = (p: [number, number]) => lie.at(p[0], p[1]);
	const lipY = groundAt(M_LIP);
	const overYaw = facing(B_OVER, [0, -0.62]);
	// where his head comes to when he bends over the man
	const overHead: V3 = [B_OVER[0] + Math.sin(overYaw) * 0.36, groundAt(B_OVER) + 1.36, B_OVER[1] + Math.cos(overYaw) * 0.36];
	// the lens for the flower: a little above his eyes, as he lifts his head
	const crouch: V3 = [E[0], E[1] + 0.2, E[2] + 0.12];
	const kneelY = groundAt(B_KNEEL) - KNEEL;
	// from the lens to the boy's belt: the fist comes up along this line, so the bloom stands against his chest
	const belt = new THREE.Vector3(B_KNEEL[0] - 0.1 - crouch[0], kneelY + 0.98 - crouch[1], B_KNEEL[1] - 0.16 - crouch[2]).normalize();
	// over the man's shoulder at the lip, when he turns and finds the flower
	const goneYaw = facing(M_LIP, B_BEHIND);
	const views: View[] = [
		view('wake-pov', 'First sight', '첫눈', E, [B_FAR[0] + 0.02, groundAt(B_FAR) + 1.2, B_FAR[1]], 40),
		view('wake-face', 'A face', '얼굴', E, [overHead[0] - 0.02, overHead[1] - 0.02, overHead[2]], 27),
		view('wake-below', 'From the snow', '눈 속에서', [E[0] - 0.05, E[1] - 0.18, E[2] - 0.1], [overHead[0] - 0.03, overHead[1] - 0.2, overHead[2]], 44),
		view('wake-crouch', 'The flower', '혼살이꽃', crouch, [B_KNEEL[0] - 0.14, kneelY + 1.33, B_KNEEL[1] - 0.22], 48),
		view('wake-smell', 'Breath', '숨', [nose.x - 0.16, nose.y + 0.86, nose.z + 0.6], [nose.x - 0.08, nose.y - 0.02, nose.z + 0.0], 30),
		view('wake-rise', 'Awake', '깨어남', [-1.9, groundAt([-1.9, 3.5]) + 1.15, 3.5], [0.0, groundAt(FEET) + 1.3, -0.3], 42),
		view('wake-pair', 'The two', '두 사람', [1.25, groundAt(M_UP) + 1.62, 3.75], [-0.39, groundAt(M_UP) + 1.5, 0.86], 34),
		// from behind his shoulder: the whole of him against the lake, as the painted picture has it
		view('wake-look', 'The lake', '천지', [M_LIP[0] + 1.5, lipY + 1.75, M_LIP[1] - 5.4], [M_LIP[0] - 2.2, lipY - 5, M_LIP[1] + 30], 38),
		view('wake-gone', 'Gone', '사라짐', [2.03, lipY + 2.3, 2.95], [-0.5, groundAt(B_BEHIND) + 0.12, 2.8], 36),
		view('wake-top', 'The wreck', '부서진 수레', [-7.5, 7.2, 9.5], [1.8, 0.2, -2.2], 36),
		// down in the snow behind the flower: the footprints stop at it, and he stands beyond it over the lake
		view('wake-flower', 'What he left', '남긴 꽃', [B_BEHIND[0] - 0.62, groundAt(B_BEHIND) + 0.13, B_BEHIND[1] - 0.86], [B_BEHIND[0] + 0.55, groundAt(B_BEHIND) + 0.52, B_BEHIND[1] + 1.1], 38),
		// behind him and above, the whole bowl of the mountain opening under his feet
		view('wake-over', 'The white mountain', '흰 산', [M_LIP[0] - 2.2, lipY + 5.2, M_LIP[1] - 9.5], [M_LIP[0] + 4, lipY - 34, M_LIP[1] + 150], 44)
	];
	// turning the bloom to whoever is looking
	let faceBloom = false;
	const UPRIGHT = new THREE.Vector3(0, 1, 0);
	const restBloom = new THREE.Quaternion().setFromEuler(new THREE.Euler(BLOOM_TILT, 0, 0));
	const handTurn = new THREE.Quaternion();
	const bloomTurn = new THREE.Quaternion();
	const bloomAt = new THREE.Vector3();
	const toLens = new THREE.Vector3();
	const stemUp = new THREE.Vector3();

	/* ---- the action */
	let wind = 0.4;
	let lookAt: 'camera' | 'man' = 'camera';
	const manHead = new THREE.Vector3();
	// which way the wind blows, in the world: along the rim, toward the western shoulder
	const blowing = new THREE.Vector3(-0.96, 0.07, -0.12).applyAxisAngle(UP, YAW).normalize();

	const pose = (id: string, k: number, cut: boolean): boolean => {
		const s = boy.stance;
		boy.group.visible = true;
		man.group.visible = true;
		man.head.visible = true;
		held.group.visible = true;
		left.group.visible = false;
		wentOut.visible = false;
		cameIn.visible = true;
		about.visible = true;
		lookAt = 'camera';
		faceBloom = false;
		manOut.visible = false;
		let against = 0;
		switch (id) {
			case 'fallen': {
				// thrown clear of the car, and nobody has come yet
				lieDown(0);
				boy.group.visible = false;
				held.group.visible = false;
				cameIn.visible = false;
				about.visible = false;
				wind = 0.9;
				break;
			}
			case 'after': {
				// long after: the car, the tracks, and one flower standing in the snow
				man.group.visible = false;
				boy.group.visible = false;
				held.group.visible = false;
				left.group.visible = true;
				wentOut.visible = true;
				manOut.visible = true;
				wind = 0.8;
				break;
			}
			case 'see': {
				// the first thing he sees: someone standing between him and the sun
				lieDown(0);
				man.head.visible = false;
				boyAt(B_FAR, Math.PI + 0.06);
				s.lean = 0.04;
				s.nod = 0.1;
				s.reach = 0.42;
				reachFor(B_FAR[0] + 0.3, groundAt(B_FAR) + 1.02, B_FAR[1] - 0.42);
				faceBloom = true;
				against = lerp(0.97, 0.88, ease(k));
				wind = 0.5;
				break;
			}
			case 'near': {
				// he comes round to the man's side and bends over him
				lieDown(0);
				man.head.visible = false;
				const step = ease(k * 1.2);
				const x = lerp(0.85, B_OVER[0], step);
				const z = lerp(1.25, B_OVER[1], step);
				boyAt([x, z], overYaw);
				boy.group.position.y += Math.abs(Math.sin(step * Math.PI * 3)) * 0.02 * (1 - step);
				s.lean = lerp(0.12, 0.46, ease(k * 1.5 - 0.3));
				s.nod = lerp(0.1, 0.3, ease(k * 1.3));
				s.reach = 0.3;
				reachFor(x + 0.15, lie.at(x, z) + 1.0, z - 0.42);
				faceBloom = true;
				against = lerp(0.82, 0.5, ease(k));
				wind = 0.45;
				break;
			}
			case 'there': {
				lieDown(0);
				man.head.visible = false;
				boyAt(B_OVER, overYaw);
				s.lean = 0.46 + 0.02 * Math.sin(k * 5);
				s.nod = 0.3;
				s.reach = lerp(0.3, 0.7, ease(k * 1.5));
				reachFor(B_OVER[0] - 0.18, groundAt(B_OVER) + 1.0, B_OVER[1] - 0.5);
				faceBloom = true;
				against = 0.42;
				wind = 0.4;
				break;
			}
			case 'offer': {
				// down in the snow beside him, the flower held out to be smelled
				lieDown(0);
				man.head.visible = false;
				boyAt(B_KNEEL, facing(B_KNEEL, [crouch[0], crouch[2]]), KNEEL);
				s.lean = 0.3;
				s.nod = 0.1;
				s.reach = 1;
				// the fist comes up between his chest and the lens
				const d = lerp(0.66, 0.5, ease(k * 1.4));
				reachFor(crouch[0] + belt.x * d, crouch[1] + belt.y * d, crouch[2] + belt.z * d);
				faceBloom = true;
				against = lerp(0.24, 0.12, ease(k));
				wind = 0.35;
				break;
			}
			case 'smell': {
				// his face, eyes shut, and the flower under his nose
				lieDown(0);
				const breath = Math.sin(clamp01((k - 0.25) / 0.6) * Math.PI);
				man.head.rotation.set(0.1 - 0.09 * breath, 0.08, 0);
				man.upper.rotation.x = 0.03 * breath;
				boyAt(B_SMELL, Math.PI / 2 - 0.2, KNEEL + 0.08);
				s.lean = 0.22;
				s.nod = 0.2;
				s.reach = 1;
				reachFor(nose.x - 0.13, nose.y + 0.05 - 0.012 * breath, nose.z + 0.09);
				wind = 0.25;
				break;
			}
			case 'rise': {
				// he gets his hands under him and sits up out of the hollow
				const up = ease(k * 1.25 - 0.08);
				const sit = up * 1.02;
				lieDown(sit);
				man.armL.rotation.set(0.1 + sit * 0.72, 0, 0.3 - 0.1 * up);
				man.armR.rotation.set(0.05 + sit * 0.74, 0, -0.42 + 0.14 * up);
				man.head.rotation.set(0.1 + 0.3 * Math.sin(up * Math.PI) - 0.12 * up, -0.25 * up, 0);
				// the boy is on his feet again where he knelt, at the man's shoulder
				boyAt(B_SMELL, facing(B_SMELL, [0.1, -0.1]));
				s.lean = 0.05;
				s.nod = 0.08;
				s.reach = 0.25;
				reachFor(B_SMELL[0] + 0.25, groundAt(B_SMELL) + 1.0, B_SMELL[1] + 0.3);
				lookAt = 'man';
				wind = 0.6;
				break;
			}
			case 'pair': {
				standUp(M_UP, facing(M_UP, B_PAIR));
				man.head.rotation.set(0.14, 0, 0);
				boyAt(B_PAIR, facing(B_PAIR, M_UP));
				s.lean = -0.02;
				s.nod = -0.16;
				s.reach = lerp(0.2, 0.5, ease(k * 1.4));
				reachFor(lerp(B_PAIR[0], M_UP[0], 0.3), groundAt(B_PAIR) + 1.08, lerp(B_PAIR[1], M_UP[1], 0.3));
				lookAt = 'man';
				wind = 0.6;
				break;
			}
			case 'look': {
				// on the lip, his back to us, the lake under him
				standUp(M_LIP, -0.08);
				man.head.rotation.set(0.06, 0.1, 0);
				boyAt(B_BEHIND, facing(B_BEHIND, M_LIP));
				s.lean = 0;
				s.nod = -0.06;
				s.reach = 0.2;
				reachFor(B_BEHIND[0] + 0.2, groundAt(B_BEHIND) + 1.0, B_BEHIND[1] + 0.3);
				lookAt = 'man';
				wentOut.visible = true;
				manOut.visible = true;
				wind = 1;
				break;
			}
			case 'gone': {
				// he turns to say it again, and there is no one: the footprints stop
				// he comes round over his right shoulder, body first and then his eyes, down to the snow
				const turn = lerp(0.5, 1, ease(k * 1.5));
				standUp(M_LIP, lerp(-0.08, goneYaw + 0.62, turn));
				man.head.rotation.set(0.32 * turn, -0.8 * turn, 0);
				boy.group.visible = false;
				held.group.visible = false;
				left.group.visible = true;
				wentOut.visible = true;
				manOut.visible = true;
				wind = 1;
				break;
			}
			case 'turn': {
				// nobody. He looks at the flower a breath longer, and turns back to the lake
				const back = ease(k * 1.7 - 0.25);
				standUp(M_LIP, lerp(goneYaw + 0.62, -0.08, back));
				man.head.rotation.set(lerp(0.32, 0.04, back), lerp(-0.8, 0.08, back), 0);
				boy.group.visible = false;
				held.group.visible = false;
				left.group.visible = true;
				wentOut.visible = true;
				manOut.visible = true;
				wind = 1;
				break;
			}
			case 'alone': {
				// on the lip with the mountain under him, and the flower standing in the snow at his back
				standUp(M_LIP, -0.08);
				man.head.rotation.set(0.04, 0.08, 0);
				boy.group.visible = false;
				held.group.visible = false;
				left.group.visible = true;
				wentOut.visible = true;
				manOut.visible = true;
				wind = 1;
				break;
			}
			default:
				return false;
		}
		CEL.against.value = against;
		if (cut) boy.settle();
		return true;
	};

	return {
		group,
		views,
		close: { at: place(0, 0.8, 0), radius: 26 },
		place,
		pose,
		tick(t, dt, camera) {
			const step = Math.max(0, Math.min(0.1, dt));
			if (boy.group.visible) {
				if (lookAt === 'man') boy.watch(man.eye.getWorldPosition(manHead));
				else boy.watch(camera);
				boy.tick(t, step, wind);
				if (faceBloom) {
					// not flat to the lens: the petals keep some of their spread
					held.group.updateWorldMatrix(true, true);
					held.group.getWorldQuaternion(handTurn);
					held.head.getWorldPosition(bloomAt);
					stemUp.copy(UPRIGHT).applyQuaternion(handTurn);
					toLens.copy(camera).sub(bloomAt).normalize().lerp(stemUp, 0.2).normalize();
					bloomTurn.setFromUnitVectors(UPRIGHT, toLens);
					held.head.quaternion.copy(handTurn.invert()).multiply(bloomTurn);
				} else held.head.quaternion.copy(restBloom);
			}
			if (man.group.visible) man.tick(t, step, wind, blowing);
			car.tick(t, wind);
		},
		dispose() {
			CEL.against.value = 0;
			// the figures outlive the set: only take them out of it
			group.remove(boy.group, man.group);
			lie.dispose();
			for (const o of owned) o.dispose();
		}
	};
}

