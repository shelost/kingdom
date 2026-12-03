import * as THREE from 'three';
import { painted } from '../world/kit';

/**
 * The things on the floor between the two men: a low lacquered table, a thick board of golden wood
 * with its lines in ink, two bowls of stones, the stones themselves, and the tint that shows each
 * side's area at the count. No rules here: the game says where stones are, this draws them.
 *
 * The board's centre is at x = 0, z = 0. Row 0 of the board is the far side (the emperor's, −z);
 * the player sits at +z.
 */

/** Metres between two lines. A little wider than a real board's, so a stone reads on a phone. */
export const LINE = 0.04;
export const STONE_R = 0.0186;
export const STONE_H = 0.0104;
/** The board block's thickness, and the table under it. */
export const BOARD_H = 0.1;
export const TABLE_TOP = 0.27;
/** The playing surface. */
export const SURFACE = TABLE_TOP + BOARD_H;
const MARGIN = 0.036;
/** Where each man's bowl stands, on the table at his right hand. */
export const BOWL = { black: new THREE.Vector3(0.39, TABLE_TOP, 0.1), white: new THREE.Vector3(-0.39, TABLE_TOP, -0.1) };

export const half = (n: number) => ((n - 1) / 2) * LINE + MARGIN;

/** A point's place on the table, from its column and row. */
export function pointXZ(n: number, x: number, y: number): [number, number] {
	const o = ((n - 1) / 2) * LINE;
	return [x * LINE - o, y * LINE - o];
}

/** The star points of a board: where the eye rests. */
function stars(n: number): [number, number][] {
	if (n === 9) return [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]];
	if (n === 13) return [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]];
	const s = [3, 9, 15];
	return s.flatMap((x) => s.map((y) => [x, y] as [number, number]));
}

export type Board = {
	group: THREE.Group;
	/** Show these stones: one entry a point, in the board's reading order (0 empty, 1 black, 2 white). */
	show(stones: ArrayLike<number>, n: number): void;
	/** Ring the stone at this point as the last played; null for none. */
	mark(x: number, y: number, on: boolean): void;
	/** A stone not yet set: where the pointer is, or where a first tap put it. Colour 0 hides it. */
	ghost(x: number, y: number, colour: number, solid?: boolean): void;
	/** A stone in flight (from a hand to the board): colour 0 hides it. */
	flier(colour: number): THREE.Mesh | null;
	/** Stones taken: they lift and are gone. */
	lift(points: [number, number][], colour: number): void;
	/** At the count: tint each point by who holds it (0 none, 1 black, 2 white), `upto` of them in reading order. */
	tint(owner: ArrayLike<number> | null, upto?: number): void;
	update(dt: number): void;
	dispose(): void;
};

export function makeBoard(n = 9): Board {
	const group = new THREE.Group();
	group.name = 'baduk-board';
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const H = half(n);

	/* ---------------------------------------------------------- the low table */

	const lacquer = keep(new THREE.MeshStandardMaterial({ color: '#3a1410', roughness: 0.34, metalness: 0.05 }));
	const gilt = keep(new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: 0.32, metalness: 0.85 }));
	const table = new THREE.Group();
	const top = new THREE.Mesh(keep(new THREE.BoxGeometry(1.02, 0.036, 0.56)), lacquer);
	top.position.y = TABLE_TOP - 0.018;
	const band = new THREE.Mesh(keep(new THREE.BoxGeometry(1.03, 0.008, 0.57)), gilt);
	band.position.y = TABLE_TOP - 0.03;
	table.add(top, band);
	const legGeo = keep(new THREE.BoxGeometry(0.05, TABLE_TOP - 0.03, 0.05));
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const leg = new THREE.Mesh(legGeo, lacquer);
			leg.position.set(sx * 0.45, (TABLE_TOP - 0.03) / 2, sz * 0.23);
			table.add(leg);
		}
	// a low apron between the legs, as Tang tables have
	const apronGeo = keep(new THREE.BoxGeometry(0.86, 0.05, 0.02));
	for (const sz of [-1, 1]) {
		const apron = new THREE.Mesh(apronGeo, lacquer);
		apron.position.set(0, TABLE_TOP - 0.06, sz * 0.25);
		table.add(apron);
	}
	table.traverse((o) => {
		o.castShadow = true;
		o.receiveShadow = true;
	});
	group.add(table);

	/* ---------------------------------------------------------- the board */

	const px = 1024;
	const face = keep(
		painted(px, (g, s) => {
			// golden wood, its grain running across the player's view
			g.fillStyle = '#d6a45a';
			g.fillRect(0, 0, s, s);
			for (let i = 0; i < 140; i++) {
				const y = (i / 140) * s + Math.sin(i * 1.7) * 6;
				g.strokeStyle = i % 3 ? 'rgba(150, 92, 38, 0.10)' : 'rgba(240, 196, 120, 0.16)';
				g.lineWidth = 1 + (i % 5);
				g.beginPath();
				for (let x = 0; x <= s; x += 16) {
					const yy = y + Math.sin(x * 0.006 + i) * 5 + Math.sin(x * 0.021 + i * 0.3) * 2;
					if (x === 0) g.moveTo(x, yy);
					else g.lineTo(x, yy);
				}
				g.stroke();
			}
			// the lines, in ink
			const scale = s / (2 * H);
			const o = MARGIN * scale;
			const step = LINE * scale;
			g.strokeStyle = '#1e130b';
			g.lineWidth = Math.max(2, s / 380);
			g.lineCap = 'square';
			for (let i = 0; i < n; i++) {
				const p = o + i * step;
				g.beginPath();
				g.moveTo(o, p);
				g.lineTo(s - o, p);
				g.stroke();
				g.beginPath();
				g.moveTo(p, o);
				g.lineTo(p, s - o);
				g.stroke();
			}
			// the outer line is drawn a little heavier
			g.lineWidth = Math.max(3, s / 260);
			g.strokeRect(o, o, s - 2 * o, s - 2 * o);
			g.fillStyle = '#1e130b';
			for (const [x, y] of stars(n)) {
				g.beginPath();
				g.arc(o + x * step, o + y * step, Math.max(5, s / 150), 0, Math.PI * 2);
				g.fill();
			}
		})
	);
	face.wrapS = face.wrapT = THREE.ClampToEdgeWrapping;
	const side = keep(
		painted(256, (g, s) => {
			// red lacquer with a gold line round the top edge and a lighter one at the foot
			g.fillStyle = '#6d1d14';
			g.fillRect(0, 0, s, s);
			g.fillStyle = 'rgba(255, 210, 150, 0.06)';
			for (let i = 0; i < 40; i++) g.fillRect(0, (i / 40) * s, s, 1);
			g.fillStyle = '#d2a54c';
			g.fillRect(0, s * 0.08, s, s * 0.05);
			g.fillRect(0, s * 0.86, s, s * 0.03);
			// a running pattern of gold lozenges between them
			g.strokeStyle = 'rgba(214, 170, 80, 0.75)';
			g.lineWidth = 3;
			for (let x = -32; x < s + 32; x += 64) {
				g.beginPath();
				g.moveTo(x, s * 0.5);
				g.lineTo(x + 32, s * 0.32);
				g.lineTo(x + 64, s * 0.5);
				g.lineTo(x + 32, s * 0.68);
				g.closePath();
				g.stroke();
			}
		})
	);
	const faceMat = keep(new THREE.MeshStandardMaterial({ map: face, roughness: 0.48, metalness: 0 }));
	const sideMat = keep(new THREE.MeshStandardMaterial({ map: side, roughness: 0.38, metalness: 0.05 }));
	const block = new THREE.Mesh(keep(new THREE.BoxGeometry(2 * H, BOARD_H, 2 * H)), [sideMat, sideMat, faceMat, lacquer, sideMat, sideMat]);
	block.position.y = TABLE_TOP + BOARD_H / 2;
	block.castShadow = true;
	block.receiveShadow = true;
	group.add(block);

	/* ---------------------------------------------------------- stones */

	const stoneGeo = keep(new THREE.SphereGeometry(1, 28, 14));
	stoneGeo.applyMatrix4(new THREE.Matrix4().makeScale(STONE_R, STONE_H / 2, STONE_R));
	const blackMat = keep(new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.3, metalness: 0.02 }));
	const whiteMat = keep(new THREE.MeshStandardMaterial({ color: '#eeeae0', roughness: 0.26, metalness: 0 }));
	const mats = [null, blackMat, whiteMat] as const;
	const cap = n * n;
	const sets = [null, new THREE.InstancedMesh(stoneGeo, blackMat, cap), new THREE.InstancedMesh(stoneGeo, whiteMat, cap)] as const;
	for (const m of [sets[1], sets[2]]) {
		m.count = 0;
		m.castShadow = true;
		m.receiveShadow = true;
		// stones sit all over the board: test the whole board, not the first stone's bounds
		m.frustumCulled = false;
		group.add(m);
	}
	const m4 = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const one = new THREE.Vector3(1, 1, 1);
	const p = new THREE.Vector3();
	const yAxis = new THREE.Vector3(0, 1, 0);
	// a stone is never set down quite on the crossing: a small offset each, the same every time
	const jitter = (i: number, k: number) => {
		const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
		return (s - Math.floor(s) - 0.5) * 0.0024;
	};

	/* ---------------------------------------------------------- the bowls */

	const wood = keep(new THREE.MeshStandardMaterial({ color: '#7a4a24', roughness: 0.5 }));
	const bowlGeo = keep(
		new THREE.LatheGeometry(
			[
				[0.0, 0.0],
				[0.044, 0.0],
				[0.06, 0.016],
				[0.068, 0.04],
				[0.064, 0.062],
				[0.056, 0.074],
				[0.052, 0.072],
				[0.058, 0.058],
				[0.06, 0.04],
				[0.052, 0.022],
				[0.0, 0.016]
			].map(([x, y]) => new THREE.Vector2(x, y)),
			28
		)
	);
	const heapGeo = keep(new THREE.SphereGeometry(1, 12, 6));
	heapGeo.applyMatrix4(new THREE.Matrix4().makeScale(STONE_R * 0.92, STONE_H * 0.46, STONE_R * 0.92));
	const heaps: THREE.InstancedMesh[] = [];
	for (const [colour, at] of [
		[1, BOWL.black],
		[2, BOWL.white]
	] as const) {
		const bowl = new THREE.Mesh(bowlGeo, wood);
		bowl.position.copy(at);
		bowl.castShadow = true;
		bowl.receiveShadow = true;
		group.add(bowl);
		// a heap of stones inside, highest in the middle
		const heap = new THREE.InstancedMesh(heapGeo, mats[colour], 22);
		let k = 0;
		for (let ring = 0; ring < 3; ring++) {
			const count = ring === 0 ? 1 : ring === 1 ? 7 : 14;
			const r = ring * 0.017;
			for (let j = 0; j < count && k < 22; j++) {
				const a = (j / count) * Math.PI * 2 + ring;
				q.setFromEuler(new THREE.Euler(jitter(k, 1) * 120, jitter(k, 2) * 300, jitter(k, 3) * 120));
				p.set(at.x + Math.cos(a) * r, at.y + 0.066 - ring * 0.007, at.z + Math.sin(a) * r);
				heap.setMatrixAt(k++, m4.compose(p, q, one));
			}
		}
		heap.count = k;
		heap.castShadow = true;
		group.add(heap);
		heaps.push(heap);
	}

	/* ---------------------------------------------------------- marks: the last stone, the ghost, the flier, the taken */

	const ringMat = keep(new THREE.MeshBasicMaterial({ color: '#e2452f', depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
	const last = new THREE.Mesh(keep(new THREE.RingGeometry(STONE_R * 0.3, STONE_R * 0.48, 24).rotateX(-Math.PI / 2)), ringMat);
	last.visible = false;
	last.renderOrder = 2;
	group.add(last);

	const ghostMats = [
		null,
		keep(new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false })),
		keep(new THREE.MeshStandardMaterial({ color: '#eeeae0', roughness: 0.3, transparent: true, opacity: 0.6, depthWrite: false }))
	] as const;
	const ghostMesh = new THREE.Mesh(stoneGeo, ghostMats[1]!);
	ghostMesh.visible = false;
	ghostMesh.renderOrder = 1;
	group.add(ghostMesh);

	const fliers = [null, new THREE.Mesh(stoneGeo, blackMat), new THREE.Mesh(stoneGeo, whiteMat)] as const;
	for (const f of [fliers[1], fliers[2]]) {
		f.visible = false;
		f.castShadow = true;
		group.add(f);
	}

	type Lifted = { mesh: THREE.Mesh; t: number; delay: number; x: number; z: number };
	const pool: THREE.Mesh[][] = [[], [], []];
	let lifted: Lifted[] = [];
	const takeMesh = (colour: number) => {
		const m = pool[colour].pop() ?? new THREE.Mesh(stoneGeo, mats[colour]!);
		m.visible = true;
		group.add(m);
		return m;
	};

	/* ---------------------------------------------------------- the area at the count */

	const tintGeo = keep(new THREE.PlaneGeometry(LINE * 0.64, LINE * 0.64).rotateX(-Math.PI / 2));
	const tintMat = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
	const tints = new THREE.InstancedMesh(tintGeo, tintMat, cap);
	tints.count = 0;
	tints.frustumCulled = false;
	tints.renderOrder = 2;
	tints.setColorAt(0, new THREE.Color('#ffffff'));
	group.add(tints);
	const inkCol = new THREE.Color('#0e0d0c');
	const shellCol = new THREE.Color('#fbf8ef');

	return {
		group,
		show(stones, size) {
			let b = 0;
			let w = 0;
			const black = sets[1];
			const white = sets[2];
			for (let i = 0; i < stones.length; i++) {
				const v = stones[i];
				if (v !== 1 && v !== 2) continue;
				const x = i % size;
				const y = Math.floor(i / size);
				const [px, pz] = pointXZ(size, x, y);
				q.setFromAxisAngle(yAxis, jitter(i, 9) * 900);
				p.set(px + jitter(i, 4), SURFACE + STONE_H / 2, pz + jitter(i, 5));
				m4.compose(p, q, one);
				if (v === 1) black.setMatrixAt(b++, m4);
				else white.setMatrixAt(w++, m4);
			}
			black.count = b;
			white.count = w;
			black.instanceMatrix.needsUpdate = true;
			white.instanceMatrix.needsUpdate = true;
		},
		mark(x, y, on) {
			last.visible = on;
			if (!on) return;
			const [px, pz] = pointXZ(n, x, y);
			last.position.set(px, SURFACE + STONE_H + 0.0006, pz);
		},
		ghost(x, y, colour, solid = false) {
			ghostMesh.visible = colour === 1 || colour === 2;
			if (!ghostMesh.visible) return;
			const m = ghostMats[colour as 1 | 2]!;
			m.opacity = solid ? 0.86 : colour === 1 ? 0.5 : 0.58;
			ghostMesh.material = m;
			const [px, pz] = pointXZ(n, x, y);
			ghostMesh.position.set(px, SURFACE + STONE_H / 2 + 0.0004, pz);
		},
		flier(colour) {
			for (const c of [1, 2] as const) fliers[c].visible = c === colour;
			return colour === 1 || colour === 2 ? fliers[colour] : null;
		},
		lift(points, colour) {
			points.forEach(([x, y], k) => {
				const mesh = takeMesh(colour);
				const [px, pz] = pointXZ(n, x, y);
				mesh.position.set(px, SURFACE + STONE_H / 2, pz);
				mesh.scale.setScalar(1);
				lifted.push({ mesh, t: 0, delay: k * 0.035, x: px, z: pz });
			});
		},
		tint(owner, upto = Infinity) {
			if (!owner) {
				tints.count = 0;
				return;
			}
			let k = 0;
			for (let i = 0; i < owner.length && i < upto; i++) {
				const v = owner[i];
				if (v !== 1 && v !== 2) continue;
				const [px, pz] = pointXZ(n, i % n, Math.floor(i / n));
				p.set(px, SURFACE + 0.0012, pz);
				tints.setMatrixAt(k, m4.compose(p, q.identity(), one));
				tints.setColorAt(k++, v === 1 ? inkCol : shellCol);
			}
			tints.count = k;
			tints.instanceMatrix.needsUpdate = true;
			if (tints.instanceColor) tints.instanceColor.needsUpdate = true;
		},
		update(dt) {
			if (!lifted.length) return;
			let done = false;
			for (const l of lifted) {
				l.t += dt;
				const k = Math.max(0, (l.t - l.delay) / 0.42);
				if (k <= 0) continue;
				const e = Math.min(1, k);
				l.mesh.position.y = SURFACE + STONE_H / 2 + Math.sin(e * Math.PI * 0.5) * 0.05;
				l.mesh.scale.setScalar(Math.max(0.001, 1 - e * e));
				if (e >= 1) done = true;
			}
			if (done) {
				lifted = lifted.filter((l) => {
					if (Math.max(0, (l.t - l.delay) / 0.42) < 1) return true;
					l.mesh.visible = false;
					l.mesh.removeFromParent();
					pool[l.mesh.material === blackMat ? 1 : 2].push(l.mesh);
					return false;
				});
			}
		},
		dispose() {
			for (const x of own) x.dispose();
			for (const m of [sets[1], sets[2], tints, ...heaps]) m.dispose();
			group.removeFromParent();
			lifted = [];
		}
	};
}
