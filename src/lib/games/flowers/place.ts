import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLOWER_DEFS } from '$lib/flowers';
import { groundMaterial, painted, rng, speckle } from '../world/kit';
import { HOLD, type Field } from './beds';
import { LOOK, bladesGeometry, budGeometry, headGeometry, moundGeometry, stalkGeometry } from './blooms';
import { BED, BEDS, GATE_POSTS, KIND, PITCH, RUIN, SPRING } from './layout';
import { FIVE, type Seed } from './beds';

/**
 * The place, built in code: a long-grassed island in the Ocean of Life, nine beds kerbed in dark
 * basalt (Jeju's field stone), the spring at the west edge, the gate at the east where Bari waits,
 * and at the far end the walled bed of the flower that ends a family. `beds.update` draws the field's
 * state into the beds each frame: soil, seed mounds, stalks, buds, blooms and weeds.
 */

/** Height of a bed's soil above the paths. */
export const SOIL = 0.08;

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export type Place = {
	root: THREE.Group;
	/** Where the boy stands: on a bed he is a little higher than on the path. */
	floor(x: number, z: number): number;
	/** Each frame: draw the field into the beds, ring the bed before him, ripple the spring. */
	update(t: number, dt: number, f: Field, ring: number): void;
	dispose(): void;
};

export function buildPlace(seed = 7): Place {
	const root = new THREE.Group();
	root.name = 'flower-field';
	const rand = rng(seed);
	const textures: THREE.Texture[] = [];
	const tex = <T extends THREE.Texture>(t: T) => (textures.push(t), t);

	/* ---------------------------------------------------------------- island and sea */
	const disc = (r: number, mat: THREE.Material, y: number, seg = 80) => {
		const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2), mat);
		m.position.y = y;
		m.receiveShadow = true;
		root.add(m);
		return m;
	};
	const sea = new THREE.MeshStandardMaterial({ color: '#6fb3cf', roughness: 0.18, metalness: 0.12 });
	disc(900, sea, -0.32, 48);
	disc(26.5, groundMaterial('sand', 53, 5), -0.06);
	disc(23.6, groundMaterial('grass', 47, 5), 0);

	// the trodden earth of the field and the paths out to the spring, the gate and the last row
	const earth = groundMaterial('earth', 14, 4);
	const strip = (x: number, z: number, w: number, d: number) => {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), earth);
		m.position.set(x, 0.006, z);
		m.receiveShadow = true;
		root.add(m);
	};
	const half = PITCH + BED / 2 + 0.9;
	strip(0, 0, half * 2, half * 2);
	strip((half + 9.4) / 2, 0.4, 9.4 - half, 1.7);
	strip(-(half + 7.2) / 2, SPRING.z, 7.2 - half, 1.6);
	strip(0, -(half + 8.3) / 2, 1.5, 8.3 - half);

	/* ---------------------------------------------------------------- stone: kerbs, the spring's rim, shore rocks */
	const basalt = new THREE.MeshStandardMaterial({ color: '#4a4643', roughness: 0.92 });
	const stones: THREE.BufferGeometry[] = [];
	const stone = (x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) =>
		stones.push(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z));
	const kerb = (cx: number, cz: number, hw: number, hd: number, h: number, size: number) => {
		for (const s of [-1, 1]) {
			for (let x = -hw; x < hw - 0.01; x += size) stone(cx + x + size / 2, h / 2, cz + s * hd, size * 0.94, h * (0.85 + rand() * 0.3), 0.16, (rand() - 0.5) * 0.12);
			for (let z = -hd; z < hd - 0.01; z += size) stone(cx + s * hw, h / 2, cz + z + size / 2, 0.16, h * (0.85 + rand() * 0.3), size * 0.94, (rand() - 0.5) * 0.12);
		}
	};
	for (const b of BEDS) kerb(b.x, b.z, BED / 2 + 0.08, BED / 2 + 0.08, 0.16, 0.66);
	kerb(RUIN.x, RUIN.z, RUIN.w / 2 + 0.1, RUIN.d / 2 + 0.1, 0.5, 0.42);
	const kerbs = new THREE.Mesh(mergeGeometries(stones.map((g) => g.toNonIndexed()))!, basalt);
	for (const g of stones) g.dispose();
	kerbs.castShadow = kerbs.receiveShadow = true;
	root.add(kerbs);

	const rim = new THREE.Mesh(new THREE.TorusGeometry(SPRING.r + 0.06, 0.2, 7, 40).rotateX(Math.PI / 2), basalt);
	rim.position.set(SPRING.x, 0.08, SPRING.z);
	rim.castShadow = rim.receiveShadow = true;
	root.add(rim);
	const waterMat = new THREE.MeshStandardMaterial({ color: '#a6dcec', roughness: 0.06, metalness: 0.1, emissive: '#3f8fa8', emissiveIntensity: 0.3 });
	const pool = new THREE.Mesh(new THREE.CircleGeometry(SPRING.r, 40).rotateX(-Math.PI / 2), waterMat);
	pool.position.set(SPRING.x, 0.07, SPRING.z);
	root.add(pool);

	const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), basalt, 46);
	const m4 = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const e = new THREE.Euler();
	const v = new THREE.Vector3();
	const s3 = new THREE.Vector3();
	for (let i = 0; i < rocks.count; i++) {
		const a = rand() * Math.PI * 2;
		const r = 23.2 + rand() * 2.6;
		const s = 0.35 + rand() * 0.9;
		m4.compose(v.set(Math.cos(a) * r, -0.15, Math.sin(a) * r), q.setFromEuler(e.set(rand() * 3, rand() * 3, rand() * 3)), s3.set(s * 1.3, s * 0.7, s));
		rocks.setMatrixAt(i, m4);
	}
	rocks.castShadow = rocks.receiveShadow = true;
	root.add(rocks);

	/* ---------------------------------------------------------------- the gate */
	const wood = new THREE.MeshStandardMaterial({ color: '#6e3f27', roughness: 0.7 });
	const tile = new THREE.MeshStandardMaterial({ color: '#3d4148', roughness: 0.75 });
	const gate = new THREE.Group();
	for (const p of GATE_POSTS) {
		const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.3, 10).translate(0, 1.15, 0), wood);
		post.position.set(p.x, 0, p.z);
		gate.add(post);
	}
	const span = GATE_POSTS[1].z - GATE_POSTS[0].z;
	const mid = (GATE_POSTS[0].z + GATE_POSTS[1].z) / 2;
	const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, span + 0.5), wood);
	lintel.position.set(GATE_POSTS[0].x, 2.18, mid);
	gate.add(lintel);
	for (const s of [-1, 1]) {
		const slope = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, span + 1.1), tile);
		slope.position.set(GATE_POSTS[0].x + s * 0.27, 2.42, mid);
		slope.rotation.z = -s * 0.42;
		gate.add(slope);
	}
	const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, span + 1.2), tile);
	ridge.position.set(GATE_POSTS[0].x, 2.55, mid);
	gate.add(ridge);
	gate.traverse((o) => ((o as THREE.Mesh).castShadow = true));
	root.add(gate);

	/* ---------------------------------------------------------------- flowers: the meadow, the walled bed, Kind-Mind */
	const stalkGeo = stalkGeometry();
	const stalkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
	const plainMat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
	const headMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
	const col = new THREE.Color();

	// the meadow round the field: every bloom of the field's list, small and wild
	const meadowColors = [...FLOWER_DEFS.map((f) => f.color), '#ffffff', '#f7d6e4', '#fff1b8'];
	const nMeadow = 340;
	const mStalks = new THREE.InstancedMesh(stalkGeo, stalkMat, nMeadow);
	const mHeadGeo = new THREE.SphereGeometry(0.06, 7, 5).scale(1, 0.75, 1);
	const mHeads = new THREE.InstancedMesh(mHeadGeo, plainMat, nMeadow);
	for (let i = 0, n = 0; n < nMeadow && i < 4000; i++) {
		const a = rand() * Math.PI * 2;
		const r = 11 + Math.sqrt(rand()) * 11.8;
		const x = Math.cos(a) * r;
		const z = Math.sin(a) * r;
		// not on the paths, the spring or the gate's way
		if (Math.abs(z - 0.4) < 1.4 && x > 6) continue;
		if (Math.abs(z - SPRING.z) < 1.4 && x < -6) continue;
		if (Math.abs(x) < 1.2 && z < -6) continue;
		if (Math.hypot(x - SPRING.x, z - SPRING.z) < 2.2) continue;
		const h = 0.18 + rand() * 0.24;
		m4.compose(v.set(x, 0, z), q.setFromEuler(e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3)), s3.set(1, h, 1));
		mStalks.setMatrixAt(n, m4);
		mStalks.setColorAt(n, col.set('#5d9446'));
		const top = v.set(0, h, 0).applyQuaternion(q).add(s3.set(x, 0, z));
		m4.compose(top, q, s3.set(1, 1, 1).multiplyScalar(0.8 + rand() * 0.7));
		mHeads.setMatrixAt(n, m4);
		mHeads.setColorAt(n, col.set(meadowColors[Math.floor(rand() * meadowColors.length)]));
		n++;
	}
	for (const m of [mStalks, mHeads]) {
		m.castShadow = false;
		m.receiveShadow = true;
		root.add(m);
	}

	// the walled bed at the far end: Ruin-Human, magenta thorns on black stems
	const ruinSoil = new THREE.Mesh(new THREE.BoxGeometry(RUIN.w, 0.3, RUIN.d), new THREE.MeshStandardMaterial({ color: '#2e2424', roughness: 0.95 }));
	ruinSoil.position.set(RUIN.x, 0.15, RUIN.z);
	ruinSoil.receiveShadow = true;
	root.add(ruinSoil);
	const ruinHeadGeo = headGeometry('ruin');
	const nRuin = 10;
	const rStalks = new THREE.InstancedMesh(stalkGeo, stalkMat, nRuin);
	const rHeads = new THREE.InstancedMesh(ruinHeadGeo, headMat, nRuin);
	for (let i = 0; i < nRuin; i++) {
		const x = RUIN.x - RUIN.w / 2 + 0.3 + (i % 5) * ((RUIN.w - 0.6) / 4) + (rand() - 0.5) * 0.12;
		const z = RUIN.z + (i < 5 ? -0.32 : 0.32) + (rand() - 0.5) * 0.1;
		const h = LOOK.ruin.stemH * (0.9 + rand() * 0.25);
		m4.compose(v.set(x, 0.3, z), q.setFromEuler(e.set((rand() - 0.5) * 0.16, rand() * 6, (rand() - 0.5) * 0.16)), s3.set(1.4, h, 1.4));
		rStalks.setMatrixAt(i, m4);
		rStalks.setColorAt(i, col.set(LOOK.ruin.stem));
		const top = v.set(0, h, 0).applyQuaternion(q).add(s3.set(x, 0.3, z));
		m4.compose(top, q, s3.setScalar(0.9 + rand() * 0.2));
		rHeads.setMatrixAt(i, m4);
	}
	// and the one that came up facing it
	const kindStalk = new THREE.Mesh(stalkGeo, new THREE.MeshStandardMaterial({ color: LOOK.kind.stem, roughness: 0.8 }));
	kindStalk.position.set(KIND.x, 0, KIND.z);
	kindStalk.scale.set(1.5, LOOK.kind.stemH * 1.2, 1.5);
	const kindHead = new THREE.Mesh(headGeometry('kind'), headMat);
	kindHead.position.set(KIND.x, LOOK.kind.stemH * 1.2, KIND.z);
	kindHead.rotation.x = -0.25;
	for (const m of [rStalks, rHeads, kindStalk, kindHead]) {
		m.castShadow = true;
		root.add(m);
	}

	/* ---------------------------------------------------------------- the nine beds */
	const grassTex = tex(
		painted(256, (g, s) => {
			g.fillStyle = '#6f9a4c';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 1800, '#9cc46c', '#41702f', 2.4, 3);
		})
	);
	const earthTex = tex(
		painted(256, (g, s) => {
			g.fillStyle = '#e2d4bf';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 2200, '#f3e8d6', '#a8937a', 2.2, 5);
		})
	);
	const furrowTex = tex(
		painted(256, (g, s) => {
			g.fillStyle = '#e6d8c4';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 1600, '#f6ecdc', '#b09a80', 2, 9);
			// six ridges with dark furrows between, running north and south
			for (let i = 0; i < 6; i++) {
				const x = ((i + 0.5) / 6) * s;
				const grad = g.createLinearGradient(x - s / 12, 0, x + s / 12, 0);
				grad.addColorStop(0, 'rgba(90,66,44,0.55)');
				grad.addColorStop(0.5, 'rgba(255,248,236,0.25)');
				grad.addColorStop(1, 'rgba(90,66,44,0.55)');
				g.fillStyle = grad;
				g.fillRect(x - s / 12, 0, s / 6, s);
			}
		})
	);
	const soilGeo = new THREE.BoxGeometry(BED, SOIL + 0.02, BED).translate(0, (SOIL + 0.02) / 2 - 0.02, 0);
	const soils = BEDS.map((b) => {
		const mat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
		const m = new THREE.Mesh(soilGeo, mat);
		m.position.set(b.x, 0, b.z);
		m.receiveShadow = true;
		root.add(m);
		return { mat, wet: 0, droop: 0, weeds: 0 };
	});

	// each bed's nine plants, its weeds and its grass, laid out once
	const plants = BEDS.map(() =>
		Array.from({ length: 9 }, (_, k) => ({
			ox: ((k % 3) - 1) * 0.72 + (rand() - 0.5) * 0.14,
			oz: (Math.floor(k / 3) - 1) * 0.72 + (rand() - 0.5) * 0.14,
			yaw: rand() * Math.PI * 2,
			phase: rand() * Math.PI * 2,
			size: 0.9 + rand() * 0.22
		}))
	);
	const spots = (n: number) =>
		BEDS.map(() => Array.from({ length: n }, () => ({ ox: (rand() - 0.5) * (BED - 0.4), oz: (rand() - 0.5) * (BED - 0.4), yaw: rand() * 6, s: 0.8 + rand() * 0.5 })));
	const weedSpots = spots(5);
	const tuftSpots = spots(7);

	const N = BEDS.length * 9;
	const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, N);
	const buds = new THREE.InstancedMesh(budGeometry(), plainMat, N);
	const mounds = new THREE.InstancedMesh(moundGeometry(), plainMat, N);
	const weeds = new THREE.InstancedMesh(bladesGeometry(6, 0.3, 2), plainMat, BEDS.length * 5);
	const tufts = new THREE.InstancedMesh(bladesGeometry(7, 0.22, 5), plainMat, BEDS.length * 7);
	const heads = {} as Record<Seed, THREE.InstancedMesh>;
	for (const s of FIVE) heads[s] = new THREE.InstancedMesh(headGeometry(s), headMat, N);
	const dynamic = [stalks, buds, mounds, weeds, tufts, ...Object.values(heads)];
	for (const m of dynamic) {
		m.frustumCulled = false;
		m.castShadow = m !== mounds && m !== tufts;
		m.receiveShadow = true;
		m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		m.count = 0;
		root.add(m);
	}
	// make the colour buffers now, so they are there from the first frame
	for (const m of [stalks, buds, mounds, weeds, tufts]) m.setColorAt(0, col.set('#ffffff'));

	// the ring round the bed he faces
	const ringGeo = (() => {
		const w = BED + 0.42;
		const t = 0.06;
		const parts = [
			new THREE.BoxGeometry(w, 0.02, t).translate(0, 0, -w / 2),
			new THREE.BoxGeometry(w, 0.02, t).translate(0, 0, w / 2),
			new THREE.BoxGeometry(t, 0.02, w).translate(-w / 2, 0, 0),
			new THREE.BoxGeometry(t, 0.02, w).translate(w / 2, 0, 0)
		].map((g) => {
			const n = g.toNonIndexed();
			g.dispose();
			return n;
		});
		const g = mergeGeometries(parts)!;
		for (const p of parts) p.dispose();
		return g;
	})();
	const ringMat = new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.8, depthWrite: false });
	const ringMesh = new THREE.Mesh(ringGeo, ringMat);
	ringMesh.visible = false;
	root.add(ringMesh);

	const STEM = new THREE.Color();
	const PETAL = new THREE.Color();
	const SOIL_COLOR = {
		grass: new THREE.Color('#ffffff'),
		fallow: new THREE.Color('#d7bd98'),
		dry: new THREE.Color('#e0bd92'),
		wet: new THREE.Color('#77583f'),
		bloom: new THREE.Color('#a78462')
	};
	const want = new THREE.Color();
	const base = new THREE.Vector3();
	const top = new THREE.Vector3();
	const up = new THREE.Vector3();

	return {
		root,
		floor(x, z) {
			for (const b of BEDS) if (Math.abs(x - b.x) < BED / 2 && Math.abs(z - b.z) < BED / 2) return SOIL;
			return 0;
		},
		update(t, dt, f, ring) {
			let nS = 0;
			let nB = 0;
			let nM = 0;
			let nW = 0;
			let nT = 0;
			const nH: Record<Seed, number> = { bone: 0, flesh: 0, blood: 0, breath: 0, soul: 0 };
			const ease = Math.min(1, dt * 3);
			f.beds.forEach((b, i) => {
				const bx = BEDS[i].x;
				const bz = BEDS[i].z;
				const s = soils[i];
				const growing = b.stage === 'growing';
				s.wet += ((growing && b.water > 0 ? 1 : 0) - s.wet) * ease;
				s.droop += ((growing && b.water <= 0 && !b.weeds && b.growth > 0.03 ? 1 : 0) - s.droop) * ease;
				s.weeds += ((b.weeds ? 1 : 0) - s.weeds) * Math.min(1, dt * 4);

				// the soil: grass never worked, bare earth, dry furrows, dark where it is wet
				const map = b.stage === 'wild' ? (b.fallow ? earthTex : grassTex) : furrowTex;
				if (s.mat.map !== map) s.mat.map = map;
				if (b.stage === 'wild') want.copy(b.fallow ? SOIL_COLOR.fallow : SOIL_COLOR.grass);
				else if (b.stage === 'bloom') want.copy(SOIL_COLOR.bloom);
				else want.copy(SOIL_COLOR.dry).lerp(SOIL_COLOR.wet, s.wet);
				s.mat.color.lerp(want, Math.min(1, dt * 6));
				s.mat.roughness = 0.95 - s.wet * 0.4;

				// grass on a bed never worked; a little stubble on one gone back to earth
				if (b.stage === 'wild') {
					const n = b.fallow ? 3 : 7;
					for (let k = 0; k < n; k++) {
						const p = tuftSpots[i][k];
						const sc = p.s * (b.fallow ? 0.55 : 1);
						m4.compose(v.set(bx + p.ox, SOIL - 0.01, bz + p.oz), q.setFromEuler(e.set(0, p.yaw, Math.sin(t * 1.3 + k) * 0.05)), s3.set(sc, sc, sc));
						tufts.setMatrixAt(nT, m4);
						tufts.setColorAt(nT, col.set(b.fallow ? '#b8a272' : '#86b862'));
						nT++;
					}
				}
				if (s.weeds > 0.01) {
					for (let k = 0; k < 5; k++) {
						const p = weedSpots[i][k];
						const sc = p.s * s.weeds;
						m4.compose(v.set(bx + p.ox, SOIL - 0.01, bz + p.oz), q.setFromEuler(e.set(0, p.yaw, Math.sin(t * 1.7 + k) * 0.06)), s3.set(sc, sc * 1.2, sc));
						weeds.setMatrixAt(nW, m4);
						weeds.setColorAt(nW, col.set('#2f5626'));
						nW++;
					}
				}
				if (!b.seed || (b.stage !== 'growing' && b.stage !== 'bloom')) return;

				const look = LOOK[b.seed];
				const g = b.stage === 'bloom' ? 1 : b.growth;
				const over = b.stage === 'bloom' ? smooth(HOLD * 0.55, HOLD, b.age) : 0;
				STEM.set(look.stem);
				PETAL.set(look.petal);
				for (let k = 0; k < 9; k++) {
					const p = plants[i][k];
					base.set(bx + p.ox, SOIL - 0.01, bz + p.oz);
					if (g < 0.1) {
						const sc = 1 - smooth(0.05, 0.1, g);
						m4.compose(base, q.identity(), s3.set(sc, sc, sc));
						mounds.setMatrixAt(nM, m4);
						mounds.setColorAt(nM, col.set(s.wet > 0.5 ? '#5a412e' : '#8a6a4d'));
						nM++;
					}
					if (g < 0.02) continue;
					const h = look.stemH * p.size * (0.1 + 0.9 * smooth(0.02, 0.85, g));
					const thick = 0.7 + 0.5 * smooth(0, 0.6, g);
					const sway = Math.sin(t * 1.5 + p.phase) * 0.05 * (1 - s.droop * 0.6);
					const tilt = s.droop * 0.75 + over * 0.6 + sway * 0.4;
					q.setFromEuler(e.set(tilt, p.yaw, sway, 'YXZ'));
					m4.compose(base, q, s3.set(thick, h, thick));
					stalks.setMatrixAt(nS, m4);
					stalks.setColorAt(nS, STEM);
					nS++;
					top.copy(up.set(0, h, 0).applyQuaternion(q)).add(base);
					if (g >= 0.42 && g < 1) {
						const sc = smooth(0.42, 0.66, g) * (1 - smooth(0.92, 1, g) * 0.7) * p.size;
						m4.compose(top, q, s3.set(sc, sc, sc));
						buds.setMatrixAt(nB, m4);
						buds.setColorAt(nB, col.set('#5d9446').lerp(PETAL, 0.2 + 0.55 * smooth(0.6, 0.95, g)));
						nB++;
					}
					if (g >= 0.88) {
						const sc = smooth(0.88, 1, g) * p.size * (1 - over * 0.3);
						m4.compose(top, q, s3.set(sc, sc, sc));
						heads[b.seed].setMatrixAt(nH[b.seed]++, m4);
					}
				}
			});
			stalks.count = nS;
			buds.count = nB;
			mounds.count = nM;
			weeds.count = nW;
			tufts.count = nT;
			for (const m of [stalks, buds, mounds, weeds, tufts]) {
				m.instanceMatrix.needsUpdate = true;
				if (m.instanceColor) m.instanceColor.needsUpdate = true;
			}
			for (const s of FIVE) {
				heads[s].count = nH[s];
				heads[s].instanceMatrix.needsUpdate = true;
			}

			// the bed he faces
			if (ring >= 0 && ring < BEDS.length) {
				ringMesh.visible = true;
				ringMesh.position.set(BEDS[ring].x, SOIL + 0.02, BEDS[ring].z);
				ringMat.opacity = 0.55 + Math.sin(t * 4) * 0.2;
			} else ringMesh.visible = false;

			waterMat.emissiveIntensity = 0.28 + Math.sin(t * 1.3) * 0.06;
		},
		dispose() {
			const geos = new Set<THREE.BufferGeometry>();
			const mats = new Set<THREE.Material>();
			root.traverse((o) => {
				const m = o as THREE.Mesh;
				if (m.geometry) geos.add(m.geometry);
				if (m.material) mats.add(m.material as THREE.Material);
				if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
			});
			for (const g of geos) g.dispose();
			for (const m of mats) {
				(m as THREE.MeshStandardMaterial).map?.dispose();
				m.dispose();
			}
			for (const t of textures) t.dispose();
			root.removeFromParent();
		}
	};
}
