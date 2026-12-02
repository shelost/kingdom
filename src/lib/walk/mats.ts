import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Surfaces for the walk mode. Everything is seen from a metre or two, so each material carries a
 * painted texture: grain on timber, courses on stone, joints on tile. Textures are drawn once on a canvas.
 */

function hash(i: number): number {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

function canvasTexture(w: number, h: number, draw: Draw, repeat: [number, number] = [1, 1], srgb = true): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	draw(g, w, h);
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(repeat[0], repeat[1]);
	t.anisotropy = 8;
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

/**
 * Relief from a painted texture: brightness read as height (joints and grain are dark, so they sink),
 * softened once, and turned into a normal map that tiles with its source.
 */
function normalFrom(src: THREE.CanvasTexture, strength: number): THREE.CanvasTexture {
	const c = src.image as HTMLCanvasElement;
	const w = c.width;
	const h = c.height;
	const d = c.getContext('2d')!.getImageData(0, 0, w, h).data;
	const raw = new Float32Array(w * h);
	for (let i = 0; i < w * h; i++) raw[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
	const at = (a: Float32Array, x: number, y: number) => a[((y + h) % h) * w + ((x + w) % w)];
	const H = new Float32Array(w * h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = (at(raw, x, y) * 4 + at(raw, x - 1, y) + at(raw, x + 1, y) + at(raw, x, y - 1) + at(raw, x, y + 1)) / 8;
	const out = document.createElement('canvas');
	out.width = w;
	out.height = h;
	const g = out.getContext('2d')!;
	const img = g.createImageData(w, h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const nx = (at(H, x - 1, y) - at(H, x + 1, y)) * strength * 2;
			const ny = (at(H, x, y + 1) - at(H, x, y - 1)) * strength * 2;
			const l = Math.hypot(nx, ny, 1);
			const o = (y * w + x) * 4;
			img.data[o] = (nx / l) * 127.5 + 127.5;
			img.data[o + 1] = (ny / l) * 127.5 + 127.5;
			img.data[o + 2] = (1 / l) * 127.5 + 127.5;
			img.data[o + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	const t = new THREE.CanvasTexture(out);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.copy(src.repeat);
	t.anisotropy = 8;
	return t;
}

/** Speckle a canvas: `n` soft dots between two tones. */
function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, light: string, dark: string, size = 2, seed = 1): void {
	for (let i = 0; i < n; i++) {
		g.fillStyle = hash(i * 3 + seed) > 0.5 ? light : dark;
		g.globalAlpha = 0.05 + hash(i * 7 + seed) * 0.14;
		const s = 0.5 + hash(i * 11 + seed) * size;
		g.fillRect(hash(i * 13 + seed) * w, hash(i * 17 + seed) * h, s, s);
	}
	g.globalAlpha = 1;
}

/** Long wood grain running along x. */
function grain(base: string, light: string, dark: string, seed: number): Draw {
	return (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 150; i++) {
			const y = hash(i + seed) * h;
			g.strokeStyle = hash(i * 5 + seed) > 0.5 ? light : dark;
			g.globalAlpha = 0.08 + hash(i * 9 + seed) * 0.2;
			g.lineWidth = 0.5 + hash(i * 3 + seed) * 1.6;
			g.beginPath();
			g.moveTo(0, y);
			const k = (hash(i * 21 + seed) - 0.5) * 8;
			g.bezierCurveTo(w * 0.3, y + k, w * 0.7, y - k, w, y);
			g.stroke();
		}
		g.globalAlpha = 1;
		speckle(g, w, h, 500, light, dark, 1.5, seed);
	};
}

const granite: Draw = (g, w, h) => {
	g.fillStyle = '#a9a69c';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 5000, '#d6d3c8', '#63615a', 2.2, 3);
	speckle(g, w, h, 500, '#8f8a78', '#3f3e3a', 3, 9);
};

/** Dressed granite in courses with dark joints. */
const courses: Draw = (g, w, h) => {
	granite(g, w, h);
	const rows = 4;
	for (let r = 0; r < rows; r++) {
		const y = (r * h) / rows;
		g.fillStyle = 'rgba(40,38,34,0.75)';
		g.fillRect(0, y, w, 2);
		const n = 3;
		const off = (r % 2) * (w / n / 2) + hash(r) * 14;
		for (let k = 0; k < n; k++) g.fillRect((off + (k * w) / n) % w, y, 2, h / rows);
		g.fillStyle = 'rgba(255,255,255,0.10)';
		g.fillRect(0, y + 2, w, 2);
	}
};

/** Square grey floor bricks. */
const brick: Draw = (g, w, h) => {
	g.fillStyle = '#7d7b74';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 2600, '#a09d94', '#55534e', 2, 5);
	const n = 4;
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			g.fillStyle = `rgba(${hash(i * 9 + j) > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + hash(i + j * 7) * 0.07})`;
			g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
		}
		g.fillStyle = 'rgba(30,28,26,0.8)';
		g.fillRect((i * w) / n, 0, 2, h);
		g.fillRect(0, (i * h) / n, w, 2);
	}
};

const plaster: Draw = (g, w, h) => {
	g.fillStyle = '#e4dccb';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 2400, '#f5f0e2', '#b9ae97', 3, 7);
	// rain streaks under the eaves
	for (let i = 0; i < 30; i++) {
		g.fillStyle = `rgba(120,105,80,${0.03 + hash(i) * 0.05})`;
		g.fillRect(hash(i * 3) * w, 0, 1 + hash(i * 5) * 3, h * (0.3 + hash(i * 7) * 0.7));
	}
};

const earth: Draw = (g, w, h) => {
	g.fillStyle = '#b9a47c';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 6000, '#d6c39c', '#7d6a48', 2.4, 11);
	speckle(g, w, h, 240, '#8d8573', '#5c5444', 4, 19);
};

/** Ground detail: neutral, multiplies the vertex colour. */
const turf: Draw = (g, w, h) => {
	g.fillStyle = '#c9c9c9';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 9000, '#ffffff', '#6d6d6d', 2, 23);
	for (let i = 0; i < 1400; i++) {
		g.strokeStyle = hash(i) > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(40,40,40,0.16)';
		const x = hash(i * 3) * w;
		const y = hash(i * 5) * h;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + (hash(i * 7) - 0.5) * 5, y - 3 - hash(i * 9) * 5);
		g.stroke();
	}
};

/** Grey roof tile seen along a row: a lap joint every tile length. */
const tile: Draw = (g, w, h) => {
	g.fillStyle = '#55585a';
	g.fillRect(0, 0, w, h);
	speckle(g, w, h, 1800, '#7c8082', '#2f3133', 2, 29);
	for (let k = 0; k < 4; k++) {
		const y = (k * h) / 4;
		g.fillStyle = 'rgba(15,16,18,0.7)';
		g.fillRect(0, y, w, 3);
		g.fillStyle = 'rgba(255,255,255,0.12)';
		g.fillRect(0, y + 3, w, 2);
		g.fillStyle = `rgba(110,125,90,${0.06 + hash(k) * 0.1})`;
		g.fillRect(0, y + 5, w, h / 8);
	}
};

/** The round end tile: an eight-petal lotus with a seeded centre, after the Wolseong and Hwangnyongsa finds. */
const lotus: Draw = (g, w, h) => {
	g.fillStyle = '#4d5052';
	g.fillRect(0, 0, w, h);
	const cx = w / 2;
	const cy = h / 2;
	const R = w * 0.47;
	g.fillStyle = '#6c7072';
	g.beginPath();
	g.arc(cx, cy, R, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = '#2c2e30';
	g.lineWidth = w * 0.035;
	g.stroke();
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		g.save();
		g.translate(cx, cy);
		g.rotate(a);
		g.fillStyle = '#8b9092';
		g.beginPath();
		g.moveTo(0, -R * 0.26);
		g.bezierCurveTo(R * 0.3, -R * 0.42, R * 0.26, -R * 0.78, 0, -R * 0.86);
		g.bezierCurveTo(-R * 0.26, -R * 0.78, -R * 0.3, -R * 0.42, 0, -R * 0.26);
		g.fill();
		g.strokeStyle = '#35383a';
		g.lineWidth = w * 0.015;
		g.stroke();
		g.beginPath();
		g.moveTo(0, -R * 0.3);
		g.lineTo(0, -R * 0.8);
		g.stroke();
		g.restore();
	}
	g.fillStyle = '#7b8082';
	g.beginPath();
	g.arc(cx, cy, R * 0.24, 0, Math.PI * 2);
	g.fill();
	g.stroke();
	g.fillStyle = '#2f3234';
	for (let i = 0; i < 7; i++) {
		const a = (i / 6) * Math.PI * 2;
		const r = i === 6 ? 0 : R * 0.13;
		g.beginPath();
		g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, R * 0.035, 0, Math.PI * 2);
		g.fill();
	}
};

/** Plank door: vertical boards, cross battens, rows of dome-headed nails. */
const door: Draw = (g, w, h) => {
	g.fillStyle = '#7a2f22';
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < 260; i++) {
		g.strokeStyle = hash(i) > 0.5 ? '#9a4a34' : '#4a1a12';
		g.globalAlpha = 0.1 + hash(i * 3) * 0.2;
		const x = hash(i * 7) * w;
		g.beginPath();
		g.moveTo(x, 0);
		g.lineTo(x + (hash(i * 9) - 0.5) * 6, h);
		g.stroke();
	}
	g.globalAlpha = 1;
	for (let k = 1; k < 4; k++) {
		g.fillStyle = 'rgba(20,8,6,0.8)';
		g.fillRect((k * w) / 4, 0, 2, h);
	}
	for (let r = 0; r < 5; r++) {
		const y = h * (0.1 + r * 0.2);
		g.fillStyle = 'rgba(30,12,8,0.5)';
		g.fillRect(0, y - 9, w, 18);
		for (let k = 0; k < 4; k++) {
			const x = w * (0.125 + k * 0.25);
			g.fillStyle = '#3a3226';
			g.beginPath();
			g.arc(x, y, 6, 0, Math.PI * 2);
			g.fill();
			g.fillStyle = '#b08d4a';
			g.beginPath();
			g.arc(x - 1.5, y - 1.5, 3.4, 0, Math.PI * 2);
			g.fill();
		}
	}
};

/** Silk damask: small roundels on a satin ground. Neutral, tinted by the material colour. */
const damask: Draw = (g, w, h) => {
	g.fillStyle = '#d8d8d8';
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < 4; i++) {
		for (let j = 0; j < 4; j++) {
			const x = ((i + (j % 2) * 0.5) * w) / 4;
			const y = (j * h) / 4 + h / 8;
			g.strokeStyle = 'rgba(255,255,255,0.75)';
			g.lineWidth = 1.5;
			g.beginPath();
			g.arc(x, y, w / 14, 0, Math.PI * 2);
			g.stroke();
			g.fillStyle = 'rgba(255,255,255,0.5)';
			g.beginPath();
			g.arc(x, y, w / 40, 0, Math.PI * 2);
			g.fill();
		}
	}
	for (let y = 0; y < h; y += 2) {
		g.fillStyle = `rgba(0,0,0,${0.03 + hash(y) * 0.04})`;
		g.fillRect(0, y, w, 1);
	}
};

/** Painted beam band: green and cinnabar lotus-petal border, the "five colours" the housing law keeps for the crown. */
const band: Draw = (g, w, h) => {
	g.fillStyle = '#7b2a1e';
	g.fillRect(0, 0, w, h);
	g.fillStyle = '#2f6b55';
	g.fillRect(0, h * 0.18, w, h * 0.64);
	const n = 6;
	for (let i = 0; i < n; i++) {
		const x = ((i + 0.5) * w) / n;
		g.fillStyle = i % 2 ? '#d9b24a' : '#e9e0c8';
		g.beginPath();
		g.ellipse(x, h / 2, w / n / 3.2, h * 0.24, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#9c2f22';
		g.beginPath();
		g.arc(x, h / 2, h * 0.07, 0, Math.PI * 2);
		g.fill();
	}
	g.fillStyle = '#1d1a16';
	g.fillRect(0, h * 0.16, w, 2);
	g.fillRect(0, h * 0.82, w, 2);
};

/** Thatch and straw. */
const straw: Draw = (g, w, h) => {
	g.fillStyle = '#b89a5a';
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < 2600; i++) {
		g.strokeStyle = hash(i) > 0.5 ? '#d9c184' : '#7d6532';
		g.globalAlpha = 0.25 + hash(i * 3) * 0.3;
		const x = hash(i * 5) * w;
		const y = hash(i * 7) * h;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + (hash(i * 9) - 0.5) * 4, y + 8 + hash(i * 11) * 16);
		g.stroke();
	}
	g.globalAlpha = 1;
};

/** A tangent-space normal map from ripple noise, for water. */
function rippleNormals(): THREE.CanvasTexture {
	return canvasTexture(
		256,
		256,
		(g, w, h) => {
			const img = g.createImageData(w, h);
			const f = (x: number, y: number) => {
				let v = 0;
				for (let k = 1; k <= 4; k++) {
					const a = k * 1.7;
					v += Math.sin(((x * Math.cos(a) + y * Math.sin(a)) / w) * Math.PI * 2 * (k * 2 + 1) + k * 3) / k;
				}
				return v;
			};
			for (let y = 0; y < h; y++) {
				for (let x = 0; x < w; x++) {
					const dx = f(x + 1, y) - f(x - 1, y);
					const dy = f(x, y + 1) - f(x, y - 1);
					const i = (y * w + x) * 4;
					img.data[i] = 128 + dx * 220;
					img.data[i + 1] = 128 + dy * 220;
					img.data[i + 2] = 255;
					img.data[i + 3] = 255;
				}
			}
			g.putImageData(img, 0, 0);
		},
		[1, 1],
		false
	);
}

export type MatKey =
	| 'timber'
	| 'timberDark'
	| 'wood'
	| 'bracket'
	| 'band'
	| 'plaster'
	| 'granite'
	| 'courses'
	| 'brick'
	| 'earth'
	| 'tile'
	| 'tilePan'
	| 'board'
	| 'lotus'
	| 'door'
	| 'bronze'
	| 'gilt'
	| 'iron'
	| 'straw'
	| 'clay'
	| 'stoneware'
	| 'lacquer'
	| 'ivory'
	| 'silkRed'
	| 'silkBlue'
	| 'silkPurple'
	| 'silkYellow'
	| 'silkWhite'
	| 'hemp'
	| 'flame'
	| 'leaf'
	| 'bark'
	| 'black';

export type Mats = Record<MatKey, THREE.Material> & { water: THREE.MeshStandardMaterial; ground: THREE.MeshStandardMaterial; ripple: THREE.Texture; dispose(): void };

export function makeMats(): Mats {
	const tex: THREE.Texture[] = [];
	const T = (w: number, h: number, d: Draw, rep: [number, number] = [1, 1]) => {
		const t = canvasTexture(w, h, d, rep);
		tex.push(t);
		return t;
	};
	const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
	/** A painted texture with its relief. */
	const R = (w: number, h: number, d: Draw, relief: number, rep: [number, number] = [1, 1]) => {
		const map = T(w, h, d, rep);
		const normalMap = normalFrom(map, relief);
		tex.push(normalMap);
		return { map, normalMap };
	};
	const silk = (color: string) => new THREE.MeshPhysicalMaterial({ color, map: T(128, 128, damask, [3, 3]), roughness: 0.55, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5), side: THREE.DoubleSide });
	const ripple = rippleNormals();
	tex.push(ripple);
	const m = {
		// cinnabar-brown timber of the columns and beams; the weathered brown of plain work
		timber: std({ ...R(256, 256, grain('#7c3323', '#9c4d37', '#4d1c12', 1), 1.6), roughness: 0.62 }),
		timberDark: std({ ...R(256, 256, grain('#4b2c1c', '#6d4630', '#2a160c', 2), 1.6), roughness: 0.7 }),
		wood: std({ ...R(256, 256, grain('#9a7a52', '#bb9a6c', '#5e4528', 3), 1.6), roughness: 0.75 }),
		bracket: std({ ...R(256, 256, grain('#2f5f4c', '#4b806a', '#173a2c', 4), 1.2), roughness: 0.6 }),
		band: std({ ...R(256, 64, band, 0.8), roughness: 0.55 }),
		plaster: std({ ...R(256, 256, plaster, 1.1), color: '#d6cfc0', roughness: 0.95 }),
		granite: std({ ...R(256, 256, granite, 1.2), roughness: 0.85 }),
		courses: std({ ...R(256, 256, courses, 2.2), roughness: 0.88 }),
		brick: std({ ...R(256, 256, brick, 2.2), roughness: 0.9 }),
		earth: std({ ...R(256, 256, earth, 1.4), roughness: 0.97 }),
		tile: std({ ...R(64, 256, tile, 2.6), roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide }),
		board: std({ ...R(256, 256, grain('#6b4a34', '#8a6648', '#3d2618', 8), 1.4), roughness: 0.85, side: THREE.DoubleSide }),
		tilePan: std({ color: '#3d4042', roughness: 0.8, side: THREE.DoubleSide }),
		lotus: std({ ...R(128, 128, lotus, 1.6), roughness: 0.7 }),
		door: std({ ...R(256, 512, door, 2.0), roughness: 0.6 }),
		bronze: std({ color: '#7a6a3c', roughness: 0.42, metalness: 0.9 }),
		gilt: std({ color: '#e2b64a', roughness: 0.28, metalness: 1 }),
		iron: std({ color: '#3a3836', roughness: 0.55, metalness: 0.85 }),
		straw: std({ ...R(256, 256, straw, 2.0), roughness: 1 }),
		clay: std({ color: '#b5775a', roughness: 0.9 }),
		stoneware: std({ color: '#6f7273', roughness: 0.6 }),
		lacquer: std({ color: '#3a0f0c', roughness: 0.18, metalness: 0.1 }),
		ivory: std({ color: '#efe6cf', roughness: 0.4 }),
		silkRed: silk('#a3202a'),
		silkBlue: silk('#24509a'),
		silkPurple: silk('#8a1f6b'),
		silkYellow: silk('#d0a42e'),
		silkWhite: silk('#e9e4d6'),
		hemp: std({ color: '#d9d0b8', roughness: 1, side: THREE.DoubleSide }),
		flame: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8f2e').multiplyScalar(2.2), toneMapped: false }),
		leaf: std({ color: '#4f7a3a', roughness: 0.9, side: THREE.DoubleSide }),
		bark: std({ ...R(256, 256, grain('#5a4a3a', '#77654f', '#2f251b', 6), 3.0), roughness: 1 }),
		black: std({ color: '#141312', roughness: 0.6 }),
		water: new THREE.MeshStandardMaterial({ color: '#4f7f73', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.86, normalMap: ripple, normalScale: new THREE.Vector2(0.35, 0.35) }),
		ground: new THREE.MeshStandardMaterial({ vertexColors: true, ...R(512, 512, turf, 1.6), roughness: 1 })
	};
	return {
		...m,
		ripple,
		dispose() {
			for (const t of tex) t.dispose();
			for (const v of Object.values(m)) v.dispose();
		}
	};
}

/* ------------------------------------------------------------------ batching */

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3(1, 1, 1);
const _e = new THREE.Euler();

/** Position, yaw (about y), then optional pitch and roll, as a matrix. */
export function xf(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): THREE.Matrix4 {
	_e.set(pitch, yaw, roll, 'YXZ');
	_q.setFromEuler(_e);
	return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q, _s);
}

/** Collects geometry per material and bakes each pile into one mesh. */
export class Batch {
	private piles = new Map<MatKey, THREE.BufferGeometry[]>();
	/** Applied to everything added, so a building is modelled about its own origin. */
	base = new THREE.Matrix4();

	add(mat: MatKey, geo: THREE.BufferGeometry, m?: THREE.Matrix4): void {
		let g = geo.index ? geo.toNonIndexed() : geo;
		if (g !== geo) geo.dispose();
		for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
		if (!g.attributes.normal) g.computeVertexNormals();
		if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.attributes.position.count * 2) | 0), 2));
		g.clearGroups();
		_m.copy(this.base);
		if (m) _m.multiply(m);
		g = g.applyMatrix4(_m);
		let pile = this.piles.get(mat);
		if (!pile) this.piles.set(mat, (pile = []));
		pile.push(g);
	}

	/** A box by size, centred on x and z, standing on `y`. UVs tile at `uv` metres per repeat. */
	box(mat: MatKey, w: number, h: number, d: number, m: THREE.Matrix4, uv = 1.2): void {
		const g = new THREE.BoxGeometry(w, h, d);
		g.translate(0, h / 2, 0);
		tileUV(g, uv);
		this.add(mat, g, m);
	}

	/** A cylinder standing on `y`; `r1` is the top radius. */
	cyl(mat: MatKey, r0: number, r1: number, h: number, m: THREE.Matrix4, seg = 12, open = false): void {
		const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open);
		g.translate(0, h / 2, 0);
		this.add(mat, g, m);
	}

	/** A square or round bar from `a` to `b`. */
	bar(mat: MatKey, a: THREE.Vector3, b: THREE.Vector3, w: number, h = w, round = false, band = 0): void {
		const len = a.distanceTo(b);
		if (len < 1e-4) return;
		const g = round ? new THREE.CylinderGeometry(w / 2, w / 2, len, 7, 1, false).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(len, h, w);
		if (band > 0) {
			// a painted band runs once across the face and repeats along the length
			const uv = g.attributes.uv;
			for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / band);
		} else if (!round) tileUV(g, 1.4);
		const dir = b.clone().sub(a).normalize();
		const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
		// keep the bar's top face up: roll about its own axis so local y stays as vertical as it can
		const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
		const want = new THREE.Vector3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
		if (want.lengthSq() > 0.5) {
			const roll = Math.atan2(new THREE.Vector3().crossVectors(up, want).dot(dir), up.dot(want));
			q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, roll));
		}
		const mid = a.clone().add(b).multiplyScalar(0.5);
		this.add(mat, g, new THREE.Matrix4().compose(mid, q, _s));
	}

	build(mats: Mats, name: string): THREE.Group {
		const group = new THREE.Group();
		group.name = name;
		for (const [key, pile] of this.piles) {
			const geo = mergeGeometries(pile, false);
			for (const g of pile) g.dispose();
			if (!geo) continue;
			geo.computeBoundingSphere();
			const mesh = new THREE.Mesh(geo, mats[key]);
			mesh.castShadow = key !== 'flame';
			mesh.receiveShadow = true;
			mesh.name = `${name}:${key}`;
			group.add(mesh);
		}
		this.piles.clear();
		return group;
	}
}

/** Rewrite a box's UVs so the texture tiles by world size rather than stretching per face. */
export function tileUV(g: THREE.BufferGeometry, metres: number): void {
	const pos = g.attributes.position;
	const nor = g.attributes.normal;
	const uv = g.attributes.uv;
	for (let i = 0; i < pos.count; i++) {
		const ax = Math.abs(nor.getX(i));
		const ay = Math.abs(nor.getY(i));
		if (ay > 0.7) uv.setXY(i, pos.getX(i) / metres, pos.getZ(i) / metres);
		else if (ax > 0.7) uv.setXY(i, pos.getZ(i) / metres, pos.getY(i) / metres);
		else uv.setXY(i, pos.getX(i) / metres, pos.getY(i) / metres);
	}
}
