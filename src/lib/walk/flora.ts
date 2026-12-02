import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mats } from './mats';

/**
 * Trees, shrubs and stones. Gyeongju's two trees are here: the broad zelkova and pagoda trees of the
 * grove, and the red pine with its bare leaning trunk and flat pads of needles. Each tree is a
 * branching skeleton of tapered tubes with foliage as painted cards, lit as if they were one
 * rounded mass, and everything is instanced.
 */

export type Plant = { x: number; y: number; z: number; s: number };
export type Tree = Plant & { pine: boolean };

/** Seconds, set each frame by the game: the leaves move with it. */
export const wind = { value: 0 };

const lcg = (seed: number) => {
	let s = (seed * 9301 + 49297) % 233280;
	return () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const unit = (r: () => number) => {
	const a = r() * Math.PI * 2;
	const y = r() * 2 - 1;
	const s = Math.sqrt(1 - y * y);
	return V(Math.cos(a) * s, y, Math.sin(a) * s);
};

/** A tapered tube along a polyline, grain running its length. */
function tube(pts: THREE.Vector3[], r0: number, r1: number, sides = 6): THREE.BufferGeometry {
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const t = V();
	const n = V();
	const b = V();
	let len = 0;
	for (let j = 0; j < pts.length; j++) {
		t.copy(pts[Math.min(j + 1, pts.length - 1)]).sub(pts[Math.max(j - 1, 0)]).normalize();
		n.set(1, 0, 0);
		if (Math.abs(t.x) > 0.9) n.set(0, 0, 1);
		b.crossVectors(t, n).normalize();
		n.crossVectors(b, t).normalize();
		if (j) len += pts[j].distanceTo(pts[j - 1]);
		const r = r0 + (r1 - r0) * (j / (pts.length - 1));
		for (let i = 0; i <= sides; i++) {
			const a = (i / sides) * Math.PI * 2;
			const c = Math.cos(a) * r;
			const s = Math.sin(a) * r;
			pos.push(pts[j].x + n.x * c + b.x * s, pts[j].y + n.y * c + b.y * s, pts[j].z + n.z * c + b.z * s);
			uv.push(len / 1.4, (i / sides) * 2);
		}
		if (j < pts.length - 1)
			for (let i = 0; i < sides; i++) {
				const p = j * (sides + 1) + i;
				const q = p + sides + 1;
				idx.push(p, p + 1, q, p + 1, q + 1, q);
			}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** A limb from a to b that rises in the middle. */
const bough = (a: THREE.Vector3, b: THREE.Vector3, lift: number, r: () => number) => {
	const out: THREE.Vector3[] = [a.clone()];
	for (const k of [0.35, 0.7]) out.push(a.clone().lerp(b, k).add(V((r() - 0.5) * 0.25, Math.sin(k * Math.PI) * lift, (r() - 0.5) * 0.25)));
	out.push(b.clone());
	return out;
};

/** Foliage cards. Every card faces both ways but is lit by the normal of the mass it belongs to. */
class Cards {
	pos: number[] = [];
	nor: number[] = [];
	uv: number[] = [];
	col: number[] = [];
	idx: number[] = [];
	card(c: THREE.Vector3, size: number, facing: THREE.Vector3, mass: THREE.Vector3, massR: number, up: number) {
		const a = V(1, 0, 0);
		if (Math.abs(facing.x) > 0.9) a.set(0, 1, 0);
		const u = V().crossVectors(facing, a).normalize();
		const v = V().crossVectors(facing, u).normalize();
		const o = this.pos.length / 3;
		const p = V();
		const n = V();
		for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
			p.copy(c).addScaledVector(u, (su * size) / 2).addScaledVector(v, (sv * size) / 2);
			this.pos.push(p.x, p.y, p.z);
			n.copy(p).sub(mass).divideScalar(massR);
			const depth = Math.min(1, n.length());
			n.y += up;
			n.normalize();
			this.nor.push(n.x, n.y, n.z);
			this.uv.push(su * 0.5 + 0.5, sv * 0.5 + 0.5);
			// the inside of a crown is in its own shade
			const k = 0.5 + 0.5 * depth * depth;
			this.col.push(k, k, k);
		}
		this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2);
	}
	blob(c: THREE.Vector3, R: number, n: number, r: () => number, mass: THREE.Vector3, massR: number) {
		for (let i = 0; i < n; i++) this.card(c.clone().addScaledVector(unit(r), R * 0.45 * r()), R * 1.5 * (0.8 + r() * 0.4), unit(r), mass, massR, 0.35);
	}
	pad(c: THREE.Vector3, R: number, n: number, r: () => number) {
		const mass = c.clone().add(V(0, -R * 0.8, 0));
		for (let i = 0; i < n; i++) {
			const f = V((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize();
			this.card(c.clone().add(V((r() - 0.5) * R * 0.9, (r() - 0.5) * R * 0.3, (r() - 0.5) * R * 0.9)), R * 1.5 * (0.8 + r() * 0.4), f, mass, R * 1.3, 0.5);
		}
		for (let i = 0; i < 2; i++) this.card(c.clone().add(V(0, -R * 0.1, 0)), R * 1.5, V(Math.cos(i * 1.57 + r()), 0.15, Math.sin(i * 1.57 + r())).normalize(), mass, R * 1.3, 0.5);
	}
	build(): THREE.BufferGeometry {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
		g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
		g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
		g.setIndex(this.idx);
		return g;
	}
}

function broadleaf(seed: number): { wood: THREE.BufferGeometry; leaves: THREE.BufferGeometry } {
	const r = lcg(seed);
	const H = 3 + r() * 1.2;
	const top = V((r() - 0.5) * 0.5, H, (r() - 0.5) * 0.5);
	const wood: THREE.BufferGeometry[] = [tube([V(0, -0.4, 0), V(0.02, 0.3, 0), V((r() - 0.5) * 0.35, H * 0.5, (r() - 0.5) * 0.35), top], 0.3, 0.18, 8)];
	// the root flare
	wood.push(tube([V(0, -0.4, 0), V(0, 0.5, 0)], 0.44, 0.27, 8));
	const cards = new Cards();
	const mass = top.clone().add(V(0, 2.2, 0));
	const massR = 4.3;
	const k = 5;
	const dir = (az: number, el: number) => V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
	for (let i = 0; i < k; i++) {
		const az = (i / k) * Math.PI * 2 + r() * 0.8;
		const end = top.clone().addScaledVector(dir(az, 0.45 + r() * 0.5), 2.7 + r() * 1.2);
		const limb = bough(top, end, 0.5, r);
		wood.push(tube(limb, 0.15, 0.045, 5));
		cards.blob(end, 1.5 + r() * 0.4, 7, r, mass, massR);
		const end2 = limb[2].clone().addScaledVector(dir(az + (r() - 0.5) * 1.8, 0.7 + r() * 0.5), 1.7 + r());
		wood.push(tube(bough(limb[2], end2, 0.2, r), 0.075, 0.03, 4));
		cards.blob(end2, 1.4 + r() * 0.4, 7, r, mass, massR);
	}
	cards.blob(top.clone().add(V(0, 3.3, 0)), 1.8, 8, r, mass, massR);
	for (let i = 0; i < 3; i++) cards.blob(mass.clone().add(V((r() - 0.5) * 3, (r() - 0.3) * 2, (r() - 0.5) * 3)), 1.6, 6, r, mass, massR);
	return { wood: mergeGeometries(wood)!, leaves: cards.build() };
}

function pine(seed: number): { wood: THREE.BufferGeometry; leaves: THREE.BufferGeometry } {
	const r = lcg(seed);
	const H = 7 + r() * 2;
	const lean = r() * 6.28;
	const lx = Math.cos(lean);
	const lz = Math.sin(lean);
	const trunk = [V(0, -0.4, 0), V(lx * 0.45, H * 0.33, lz * 0.45), V(lx * 0.1 - lz * 0.3, H * 0.68, lz * 0.1 + lx * 0.3), V(lx * 0.7, H, lz * 0.7)];
	const curve = new THREE.CatmullRomCurve3(trunk);
	const wood: THREE.BufferGeometry[] = [tube(curve.getPoints(9), 0.3, 0.09, 7)];
	const cards = new Cards();
	const n = 6;
	for (let i = 0; i < n; i++) {
		const t = 0.56 + (i / (n - 1)) * 0.4;
		const p = curve.getPoint(t);
		const az = i * 2.4 + r();
		const L = 3.1 * (1.2 - t * 0.7) + r() * 0.6;
		const end = p.clone().add(V(Math.cos(az) * L, 0.2 + r() * 0.5, Math.sin(az) * L));
		wood.push(tube(bough(p, end, 0.35, r), 0.085, 0.03, 4));
		cards.pad(end, 1.5 + r() * 0.4, 5, r);
		if (i % 2 === 0) cards.pad(p.clone().lerp(end, 0.55).add(V(0, 0.35, 0)), 1.1, 3, r);
	}
	cards.pad(trunk[3].clone().add(V(0, 0.35, 0)), 1.7, 6, r);
	return { wood: mergeGeometries(wood)!, leaves: cards.build() };
}

/** A painted card of leaves or needles. Colour runs to the edges so no dark fringe shows at a distance. */
function cardTexture(kind: 'leaf' | 'needle'): THREE.DataTexture {
	const S = 256;
	const mk = () => {
		const c = document.createElement('canvas');
		c.width = c.height = S;
		return c.getContext('2d', { willReadFrequently: true })!;
	};
	const col = mk();
	const mask = mk();
	const r = lcg(kind === 'leaf' ? 5 : 9);
	col.fillStyle = kind === 'leaf' ? '#4a7a33' : '#2d4f2e';
	col.fillRect(0, 0, S, S);
	mask.fillStyle = '#000';
	mask.fillRect(0, 0, S, S);
	mask.fillStyle = mask.strokeStyle = '#fff';
	if (kind === 'leaf') {
		const greens = ['#3c6a28', '#4f7f34', '#659944', '#2f5621', '#77a651', '#456f2c'];
		for (let i = 0; i < 150; i++) {
			const a = r() * 6.28;
			const d = Math.pow(r(), 0.5) * S * 0.43;
			const x = S / 2 + Math.cos(a) * d;
			const y = S / 2 + Math.sin(a) * d;
			const rot = r() * 6.28;
			const w = 5 + r() * 4;
			const h = 9 + r() * 7;
			for (const g of [col, mask]) {
				if (g === col) g.fillStyle = greens[Math.floor(r() * greens.length)];
				g.beginPath();
				g.ellipse(x, y, w, h, rot, 0, 6.3);
				g.fill();
			}
			col.strokeStyle = 'rgba(20,40,10,0.35)';
			col.lineWidth = 1;
			col.beginPath();
			col.moveTo(x - Math.sin(rot) * -h, y + Math.cos(rot) * -h);
			col.lineTo(x - Math.sin(rot) * h, y + Math.cos(rot) * h);
			col.stroke();
		}
	} else {
		const greens = ['#1f3d22', '#2c5230', '#3a663a', '#17301b', '#48784a'];
		for (let i = 0; i < 34; i++) {
			const a = r() * 6.28;
			const d = Math.pow(r(), 0.6) * S * 0.36;
			const x = S / 2 + Math.cos(a) * d;
			const y = S / 2 + Math.sin(a) * d;
			for (let k = 0; k < 22; k++) {
				const b = r() * 6.28;
				const l = 16 + r() * 16;
				col.strokeStyle = greens[Math.floor(r() * greens.length)];
				for (const g of [col, mask]) {
					g.lineWidth = g === col ? 2.6 : 2;
					g.beginPath();
					g.moveTo(x, y);
					g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l);
					g.stroke();
				}
			}
		}
	}
	const c = col.getImageData(0, 0, S, S).data;
	const m = mask.getImageData(0, 0, S, S).data;
	const data = new Uint8Array(S * S * 4);
	for (let i = 0; i < S * S; i++) {
		data[i * 4] = c[i * 4];
		data[i * 4 + 1] = c[i * 4 + 1];
		data[i * 4 + 2] = c[i * 4 + 2];
		data[i * 4 + 3] = m[i * 4];
	}
	const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
	t.colorSpace = THREE.SRGBColorSpace;
	t.generateMipmaps = true;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	t.magFilter = THREE.LinearFilter;
	t.anisotropy = 4;
	t.needsUpdate = true;
	return t;
}

function foliage(map: THREE.Texture, color: string): { mat: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial } {
	const mat = new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.3, vertexColors: true, roughness: 0.85, emissive: '#16220d' });
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.uWind = wind;
		shader.vertexShader =
			'uniform float uWind;\n' +
			shader.vertexShader.replace(
				'#include <begin_vertex>',
				/* glsl */ `#include <begin_vertex>
				#ifdef USE_INSTANCING
					float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
				#else
					float ph = 0.0;
				#endif
				float sway = max(position.y - 1.5, 0.0);
				transformed.x += sin(uWind * 1.1 + ph + position.y * 0.6) * 0.03 * sway;
				transformed.z += cos(uWind * 0.9 + ph * 1.3 + position.x * 0.7) * 0.025 * sway;
				transformed.y += sin(uWind * 2.3 + ph + position.x * 1.9 + position.z * 1.7) * 0.035;`
			);
	};
	return { mat, depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.3 }) };
}

export function buildFlora(mats: Mats, trees: Tree[], shrubs: Plant[], rocks: Plant[]): { group: THREE.Group; dispose(): void } {
	const group = new THREE.Group();
	group.name = 'flora';
	const own: { dispose(): void }[] = [];
	const leafTex = cardTexture('leaf');
	const needleTex = cardTexture('needle');
	const leaf = foliage(leafTex, '#ffffff');
	const needle = foliage(needleTex, '#ffffff');
	const bark = mats.bark as THREE.MeshStandardMaterial;
	const redBark = new THREE.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, color: '#d08a66', roughness: 1 });
	own.push(leafTex, needleTex, leaf.mat, leaf.depth, needle.mat, needle.depth, redBark);

	const r = lcg(77);
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const c = new THREE.Color();
	const plant = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Plant[], opts: { depth?: THREE.Material; tilt?: number; tint?: boolean; sink?: number; squash?: number } = {}) => {
		if (!list.length) return;
		own.push(geo);
		const im = new THREE.InstancedMesh(geo, mat, list.length);
		const rr = lcg(list.length + 3);
		list.forEach((t, i) => {
			// turned by where it stands, so a crown and its trunk agree
			const h = (k: number) => {
				const v = Math.sin(t.x * 12.9898 + t.z * 78.233 + k) * 43758.5453;
				return v - Math.floor(v);
			};
			const tilt = opts.tilt ?? 0;
			q.setFromEuler(new THREE.Euler((h(1) - 0.5) * tilt, h(2) * 6.28, (h(3) - 0.5) * tilt));
			const sq = opts.squash ? 1 - rr() * opts.squash : 1;
			im.setMatrixAt(i, m.compose(V(t.x, t.y - (opts.sink ?? 0) * t.s, t.z), q, V(t.s, t.s * sq, t.s)));
			if (opts.tint) im.setColorAt(i, c.setRGB(0.8 + rr() * 0.2, 0.86 + rr() * 0.14, 0.72 + rr() * 0.22));
		});
		if (opts.depth) im.customDepthMaterial = opts.depth;
		im.castShadow = im.receiveShadow = true;
		im.instanceMatrix.needsUpdate = true;
		if (im.instanceColor) im.instanceColor.needsUpdate = true;
		im.computeBoundingSphere();
		group.add(im);
	};

	// a few individuals of each kind, shared out among the places
	const kinds = [
		{ pine: false, make: () => broadleaf(1) },
		{ pine: false, make: () => broadleaf(2) },
		{ pine: false, make: () => broadleaf(3) },
		{ pine: true, make: () => pine(1) },
		{ pine: true, make: () => pine(2) },
		{ pine: true, make: () => pine(3) }
	];
	const share: Tree[][] = kinds.map(() => []);
	for (const t of trees) share[(t.pine ? 3 : 0) + Math.floor(r() * 3)].push(t);
	kinds.forEach((k, i) => {
		if (!share[i].length) return;
		const g = k.make();
		// the same seed for both, so each crown sits on its own trunk
		plant(g.wood, k.pine ? redBark : mats.bark, share[i], { tilt: 0 });
		plant(g.leaves, k.pine ? needle.mat : leaf.mat, share[i], { depth: k.pine ? needle.depth : leaf.depth, tilt: 0, tint: true });
	});

	// low shrubs: one rounded clump of the same leaves
	{
		const cards = new Cards();
		const rr = lcg(41);
		const mass = V(0, 0.2, 0);
		cards.blob(V(0, 0.55, 0), 0.75, 9, rr, mass, 1.1);
		cards.blob(V(0.35, 0.4, 0.2), 0.55, 5, rr, mass, 1.1);
		plant(cards.build(), leaf.mat, shrubs, { depth: leaf.depth, tint: true, squash: 0.3 });
	}

	// field stones, half sunk
	{
		const g = new THREE.IcosahedronGeometry(1, 2);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i);
			const y = p.getY(i);
			const z = p.getZ(i);
			const k = 1 + 0.16 * Math.sin(x * 3.3 + y * 1.7) + 0.12 * Math.cos(z * 4.1 + x * 2.2) + 0.08 * Math.sin(y * 6.1 + z * 3.3);
			p.setXYZ(i, x * k, y * k * 0.62, z * k * 0.85);
		}
		g.computeVertexNormals();
		const uv = g.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 1.5);
		plant(g, mats.granite, rocks, { tilt: 0.5, sink: 0.25, squash: 0.35 });
	}

	return {
		group,
		dispose() {
			for (const o of own) o.dispose();
		}
	};
}
