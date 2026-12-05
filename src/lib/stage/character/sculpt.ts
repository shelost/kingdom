import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { facePainter, type FaceId, type FacePainter } from './sculptFace';
import { mover, type MoveId, type Mover } from './sculptMotion';

/**
 * Hallakgungi as the stage shows him: Heewon's sculpt of him (made from the chronicle's sheet with
 * an image-to-3D tool), cleaned, reduced and rigged by scripts/blender/rig-sculpt.py, with
 *
 * - a painted face that opens its eyes, blinks and takes expressions (sculptFace.ts);
 * - poses and loops made by hand on its skeleton (sculptMotion.ts);
 * - the gardener's basket filled with the flowers of the Western Flower Field: the five of the
 *   order that raise the dead (bone, flesh, blood, breath, soul) among pale luminous blooms like the
 *   one in his hand in the worm's-eye stills. They are lit from inside, so they read as flowers of
 *   the other world and not of a field.
 *
 * Figure space throughout: x his left, y up, z forward, metres, the soles at 0.
 */

const URL = '/models/cast/hallakgungi-sculpt.glb';
const FACE_REF = '/models/cast/hallakgungi-face.png';
const FACE_MASK = '/models/cast/hallakgungi-face-mask.png';

/** The basket's mouth, read off the rigged sculpt: its centre, its two half-widths, its height. */
const RIM = { at: new THREE.Vector3(-0.233, 1.212, -0.137), rx: 0.092, rz: 0.158 };

/** Where the head sits, for the glance toward the camera. */
const EYES_Y = 1.5;

export type Sculpt = {
	group: THREE.Group;
	readonly move: MoveId;
	readonly face: FaceId;
	play(id: MoveId): void;
	feel(id: FaceId): void;
	/** `camera` in the same space as the group's parent. */
	tick(t: number, dt: number, camera: THREE.Vector3): void;
	dispose(): void;
};

/** A soft painted look: the texture carries its own light and shade, so the stage's light only adds to it. */
function skinMaterial(old: THREE.MeshStandardMaterial, face: FacePainter | null): THREE.MeshStandardMaterial {
	const mat = new THREE.MeshStandardMaterial({
		map: old.map,
		roughness: 0.9,
		metalness: 0,
		emissive: '#ffffff',
		emissiveMap: old.map,
		emissiveIntensity: 0.22
	});
	mat.userData.owned = true;
	if (mat.map) mat.map.userData.owned = true;
	if (!face) return mat;
	const faceMap = { value: face.texture };
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.faceMap = faceMap;
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nattribute vec2 faceUv;\nattribute vec4 faceMask;\nvarying vec2 vFaceUv;\nvarying float vFaceMask;'
			)
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceUv = faceUv;\nvFaceMask = faceMask.r;');
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform sampler2D faceMap;\nvarying vec2 vFaceUv;\nvarying float vFaceMask;\nfloat faceK;\nvec4 facePx;')
			.replace(
				'#include <map_fragment>',
				[
					'#include <map_fragment>',
					'facePx = texture2D(faceMap, vFaceUv);',
					'vec2 faceIn = step(vec2(0.0), vFaceUv) * step(vFaceUv, vec2(1.0));',
					'faceK = facePx.a * smoothstep(0.55, 0.95, vFaceMask) * faceIn.x * faceIn.y;',
					'diffuseColor.rgb = mix(diffuseColor.rgb, facePx.rgb, faceK);'
				].join('\n')
			)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, facePx.rgb * emissive, faceK);');
	};
	mat.customProgramCacheKey = () => 'sculpt-face';
	return mat;
}

/** The flower in his hand, lit from inside: pale yellow-green, as in the worm's-eye stills. */
function bloomMaterial(old: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
	const mat = new THREE.MeshStandardMaterial({
		map: old.map,
		roughness: 0.6,
		metalness: 0,
		emissive: '#eaffc4',
		emissiveMap: old.map,
		emissiveIntensity: 0.95
	});
	mat.userData.owned = true;
	return mat;
}

// --- the basket's flowers -----------------------------------------------------------------------

/** One petal: a cupped blade, `len` long and `wid` wide, rising from the heart along +x and curling up. */
function petal(len: number, wid: number, cup: number, curl: number, heart: THREE.Color, tip: THREE.Color): THREE.BufferGeometry {
	const U = 7;
	const V = 4;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= U; i++) {
		const u = i / U;
		const w = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)), 0.7) * wid * (1 - 0.25 * u);
		// the petal leaves the heart at `cup` and bends further up (or back) toward its tip
		const ang = cup + curl * u * u;
		const r = len * u;
		const x = Math.cos(ang) * r;
		const y = Math.sin(ang) * r;
		const c = heart.clone().lerp(tip, Math.pow(u, 0.6));
		for (let j = 0; j <= V; j++) {
			const v = j / V - 0.5;
			// cupped across: the edges stand up a little
			pos.push(x, y + Math.abs(v) * w * 0.35, v * w);
			col.push(c.r, c.g, c.b);
		}
	}
	for (let i = 0; i < U; i++)
		for (let j = 0; j < V; j++) {
			const a = i * (V + 1) + j;
			const b = a + V + 1;
			idx.push(a, b, a + 1, b, b + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

type Bloom = { heart: string; tip: string; glow: string; r: number; petals: number; rings: number; name: string };

/**
 * The five of the order, in the order they are laid on the dead: bone, flesh, blood, breath, soul.
 * Their petals are pale like every flower of the field; each one's own colour is in its heart and
 * its light (the bone-grove still has them as coloured steam).
 */
const ORDER: Bloom[] = [
	{ name: 'bone', heart: '#fffdf2', tip: '#f2efe4', glow: '#fff8e0', r: 0.042, petals: 6, rings: 2 },
	{ name: 'flesh', heart: '#f7b9bf', tip: '#fbe9e6', glow: '#ffc8cc', r: 0.04, petals: 5, rings: 2 },
	{ name: 'blood', heart: '#b8344a', tip: '#f6dfe2', glow: '#e05a70', r: 0.036, petals: 5, rings: 1 },
	{ name: 'breath', heart: '#8fe9ee', tip: '#e6fbfa', glow: '#a6f4f7', r: 0.044, petals: 6, rings: 2 },
	{ name: 'soul', heart: '#f4c84a', tip: '#fbf1cf', glow: '#ffd970', r: 0.046, petals: 7, rings: 2 }
];
/** The common blooms of the field: pale jade with a light in them. */
const FIELD: Bloom = { name: 'field', heart: '#f8ffd8', tip: '#d9f2c4', glow: '#e9ffc0', r: 0.03, petals: 5, rings: 1 };

function flowers(): { group: THREE.Group; dispose(): void } {
	const group = new THREE.Group();
	group.name = 'basket-flowers';
	const owned: { dispose(): void }[] = [];
	const rnd = (() => {
		let s = 7;
		return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
	})();
	const bloomMats = new Map<string, THREE.MeshStandardMaterial>();
	const matFor = (b: Bloom) => {
		let m = bloomMats.get(b.name);
		if (!m) {
			m = new THREE.MeshStandardMaterial({
				vertexColors: true,
				roughness: 0.55,
				metalness: 0,
				side: THREE.DoubleSide,
				emissive: b.glow,
				emissiveIntensity: 0.85
			});
			m.userData.owned = true;
			bloomMats.set(b.name, m);
			owned.push(m);
		}
		return m;
	};
	const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: '#2f5a2a', emissiveIntensity: 0.25 });
	leafMat.userData.owned = true;
	owned.push(leafMat);

	// every petal is baked into one geometry per material, so the whole heap is a handful of draws
	const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
	const put = (geo: THREE.BufferGeometry, m: THREE.Material, mat: THREE.Matrix4) => {
		const g = geo.clone().applyMatrix4(mat);
		const list = parts.get(m) ?? [];
		list.push(g);
		parts.set(m, list);
	};
	const Y = new THREE.Vector3(0, 1, 0);
	const head = new THREE.Object3D();
	const part = new THREE.Object3D();
	head.add(part);
	const one = (b: Bloom, at: THREE.Vector3, normal: THREE.Vector3, scale: number) => {
		const heart = new THREE.Color(b.heart);
		const tip = new THREE.Color(b.tip);
		const m = matFor(b);
		head.position.copy(at);
		head.quaternion.setFromUnitVectors(Y, normal.clone().normalize());
		head.rotateY(rnd() * Math.PI * 2);
		for (let ring = 0; ring < b.rings; ring++) {
			const len = b.r * scale * (ring ? 0.68 : 1);
			const geo = petal(len, len * 0.62, ring ? 0.75 : 0.3, ring ? 0.25 : 0.4, heart, tip);
			for (let i = 0; i < b.petals; i++) {
				part.rotation.set(0, ((i + ring * 0.5) / b.petals) * Math.PI * 2 + rnd() * 0.2, 0);
				part.scale.set(1, 1, 1);
				head.updateMatrixWorld(true);
				put(geo, m, part.matrixWorld);
			}
			geo.dispose();
		}
		const ball = new THREE.SphereGeometry(b.r * scale * 0.2, 8, 6);
		const core = ball.toNonIndexed();
		ball.dispose();
		core.deleteAttribute('uv');
		const n = core.getAttribute('position').count;
		core.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(0).flatMap(() => [heart.r, heart.g, heart.b]), 3));
		part.rotation.set(0, 0, 0);
		part.scale.set(1, 0.6, 1);
		head.updateMatrixWorld(true);
		put(core, m, part.matrixWorld);
		core.dispose();
	};

	const rimPoint = (a: number, f: number, lift: number) =>
		new THREE.Vector3(RIM.at.x + Math.cos(a) * RIM.rx * f, RIM.at.y + lift, RIM.at.z + Math.sin(a) * RIM.rz * f);

	// leaves first: blades from inside the rim leaning out over it
	const leafGeo = (() => {
		const g = petal(0.085, 0.024, 0.55, -0.6, new THREE.Color('#3f7a3a'), new THREE.Color('#7fae63'));
		owned.push(g);
		return g;
	})();
	const leaf = new THREE.Object3D();
	for (let i = 0; i < 22; i++) {
		const a = (i / 22) * Math.PI * 2 + rnd() * 0.2;
		leaf.position.copy(rimPoint(a, 0.75, 0.0));
		leaf.rotation.set(0, -a, 0);
		leaf.scale.setScalar(0.8 + rnd() * 0.5);
		leaf.updateMatrixWorld(true);
		put(leafGeo, leafMat, leaf.matrixWorld);
	}
	// the heap: a domed bed of leaves filling the mouth, and the blooms set all over it
	const H = 0.05;
	const bedMat = new THREE.MeshStandardMaterial({ color: '#4d7d43', roughness: 0.8, emissive: '#2c5328', emissiveIntensity: 0.35 });
	bedMat.userData.owned = true;
	owned.push(bedMat);
	const bedGeo = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
	owned.push(bedGeo);
	const bed = new THREE.Mesh(bedGeo, bedMat);
	bed.scale.set(RIM.rx * 0.97, H, RIM.rz * 0.97);
	bed.position.set(RIM.at.x, RIM.at.y - 0.004, RIM.at.z);
	group.add(bed);
	/** A point on the bed, `u`, `v` across the mouth (−1…1), and the way the bed faces there. */
	const onBed = (u: number, v: number): [THREE.Vector3, THREE.Vector3] => {
		const r2 = Math.min(0.98, u * u + v * v);
		const h = Math.sqrt(1 - r2);
		const p = new THREE.Vector3(RIM.at.x + u * RIM.rx * 0.95, RIM.at.y - 0.004 + H * h, RIM.at.z + v * RIM.rz * 0.95);
		const n = new THREE.Vector3(u / RIM.rx, h / H, v / RIM.rz).normalize();
		// lean the blooms outward less than the bed does, so they face up and out
		n.y += 0.6;
		return [p, n.normalize()];
	};
	// the five of the order on the crown of the heap, in a ring as they are laid out on the dead
	ORDER.forEach((b, i) => {
		const a = (i / ORDER.length) * Math.PI * 2 + 0.4;
		const [p, n] = onBed(Math.cos(a) * 0.42, Math.sin(a) * 0.42);
		p.y += 0.012;
		one(b, p, n, 1.25);
	});
	// the field's blooms over the rest of it, thick toward the rim
	for (let i = 0; i < 30; i++) {
		const a = i * 2.39996 + rnd() * 0.3;
		const r = 0.55 + 0.45 * Math.sqrt((i + 0.5) / 30);
		const [p, n] = onBed(Math.cos(a) * r, Math.sin(a) * r);
		one(FIELD, p, n, 0.7 + rnd() * 0.45);
	}
	// and buds among them
	for (let i = 0; i < 10; i++) {
		const a = rnd() * Math.PI * 2;
		const r = 0.2 + rnd() * 0.75;
		const [p, n] = onBed(Math.cos(a) * r, Math.sin(a) * r);
		one({ ...FIELD, petals: 4, rings: 1, r: 0.016 }, p, n, 1);
	}
	for (const [m, list] of parts) {
		// petals are indexed, cores are not: merge them all as plain triangles
		const geo = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
		for (const g of list) g.dispose();
		owned.push(geo);
		group.add(new THREE.Mesh(geo, m));
	}
	return {
		group,
		dispose() {
			for (const o of owned) o.dispose();
		}
	};
}

// --- the figure ---------------------------------------------------------------------------------

export async function loadSculpt(): Promise<Sculpt> {
	const [gltf, face] = await Promise.all([
		new GLTFLoader().loadAsync(URL),
		facePainter(FACE_REF, FACE_MASK).catch((e) => {
			console.warn('stage: the face did not paint', e);
			return null;
		})
	]);
	const group = new THREE.Group();
	group.name = 'hallakgungi-sculpt';
	const body = gltf.scene;
	group.add(body);
	let skeleton: THREE.Skeleton | null = null;
	const olds: THREE.Material[] = [];
	body.traverse((o) => {
		const mesh = o as THREE.SkinnedMesh;
		if (!mesh.isMesh) return;
		const old = mesh.material as THREE.MeshStandardMaterial;
		olds.push(old);
		const g = mesh.geometry;
		const uv1 = g.getAttribute('uv1');
		const col = g.getAttribute('color');
		if (uv1 && col) {
			g.setAttribute('faceUv', uv1);
			g.setAttribute('faceMask', col);
			g.deleteAttribute('color');
		}
		mesh.material = old.name === 'bloom' ? bloomMaterial(old) : skinMaterial(old, face);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		if (mesh.isSkinnedMesh) skeleton = mesh.skeleton;
	});
	for (const m of olds) m.dispose();
	const sk = skeleton as THREE.Skeleton | null;
	if (!sk) throw new Error('the sculpt has no skeleton');

	// the flowers ride the bone the basket is bound to
	const bunch = flowers();
	body.add(bunch.group);
	body.updateWorldMatrix(true, true);
	const chest = sk.getBoneByName('spine_03');
	if (chest) chest.attach(bunch.group);

	const move: Mover = mover(sk, body);
	let yaw = 0;
	let nod = 0;
	let lookW = 1;
	const local = new THREE.Vector3();

	return {
		group,
		get move() {
			return move.id;
		},
		get face() {
			return face?.id ?? 'calm';
		},
		play: (id) => move.play(id),
		feel: (id) => face?.set(id),
		tick(t, dt, camera) {
			// where the camera is, as the figure sees it (its own space)
			group.updateWorldMatrix(true, false);
			local.copy(camera);
			group.worldToLocal(local);
			const dx = local.x;
			const dz = local.z;
			const want = Math.max(-0.75, Math.min(0.75, Math.atan2(dx, Math.max(0.2, dz)) * 0.75));
			const wantNod = Math.max(-0.25, Math.min(0.2, -Math.atan2(local.y - EYES_Y, Math.hypot(dx, dz)) * 0.5));
			const k = 1 - Math.exp(-dt * 2.5);
			// the glance goes on top of the clip, as far as the clip lets the head wander (last frame's say)
			yaw += (want * lookW - yaw) * k;
			nod += (wantNod * lookW - nod) * k;
			move.add('neck_01', nod * 0.4, yaw * 0.4, 0);
			move.add('Head', nod * 0.6, yaw * 0.6, 0);
			const root = move.tick(t, dt);
			lookW = root.look;
			body.position.set(0, root.y, root.z);
			body.rotation.y = root.yaw;
			// the eyes take what the head could not
			if (face) {
				const left = (want - yaw) * root.look;
				face.gaze(Math.max(-9, Math.min(9, left * 22)), Math.max(-4, Math.min(5, (wantNod - nod) * 18)));
				face.tick(t, dt);
			}
		},
		dispose() {
			bunch.dispose();
			face?.dispose();
			body.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (!mesh.isMesh) return;
				mesh.geometry.dispose();
				const m = mesh.material as THREE.MeshStandardMaterial;
				m.map?.dispose();
				m.dispose();
			});
		}
	};
}
