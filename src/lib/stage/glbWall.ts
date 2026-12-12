import * as THREE from 'three';
import { loadGlb } from './glbSwap';
import type { DistanceDetail } from './build/terrain';
import { Town, type HouseKind } from './build/kit';

/**
 * A long built line (a fortress wall and its bastions) with Blender pieces up close and the code version
 * far off. The code line is built into its own group, cut here into square cells; each Blender piece is
 * laid as instances, one set per cell. Near the camera a cell shows the pieces and hides its code; far off
 * it shows the code. Until the glbs arrive, and if they never do, the code shows everywhere.
 *
 * The pieces are the stages builder's (scripts/blender/manifest/stages.json): a 12 m stretch of wall and
 * the square bastion (치), both with their origin on the wall's centre line at ground height and their
 * outer face toward +Z.
 */

export type PieceSet = { path: string; at: THREE.Matrix4[] };

type Cell = { key: string; x: number; z: number; code: THREE.Group; near: THREE.Group };

const keyOf = (x: number, z: number, cell: number) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;

/** Cut every mesh under `code` into square cells of `cell` metres, by each triangle's middle. */
function cutIntoCells(code: THREE.Object3D, cell: number): Map<string, THREE.Group> {
	const out = new Map<string, THREE.Group>();
	const meshes: THREE.Mesh[] = [];
	code.updateMatrixWorld(true);
	code.traverse((o) => {
		if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) meshes.push(o as THREE.Mesh);
	});
	const v = new THREE.Vector3();
	for (const mesh of meshes) {
		const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
		const pos = src.getAttribute('position');
		const tris = pos.count / 3;
		const buckets = new Map<string, number[]>();
		for (let t = 0; t < tris; t++) {
			let cx = 0;
			let cz = 0;
			for (let k = 0; k < 3; k++) {
				v.fromBufferAttribute(pos, t * 3 + k).applyMatrix4(mesh.matrixWorld);
				cx += v.x / 3;
				cz += v.z / 3;
			}
			const key = keyOf(cx, cz, cell);
			let list = buckets.get(key);
			if (!list) buckets.set(key, (list = []));
			list.push(t);
		}
		for (const [key, list] of buckets) {
			const geo = new THREE.BufferGeometry();
			for (const name of Object.keys(src.attributes)) {
				const a = src.getAttribute(name) as THREE.BufferAttribute;
				const n = a.itemSize;
				const arr = new (a.array.constructor as Float32ArrayConstructor)(list.length * 3 * n);
				list.forEach((t, i) => arr.set((a.array as Float32Array).subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n));
				geo.setAttribute(name, new THREE.BufferAttribute(arr, n, a.normalized));
			}
			geo.computeBoundingSphere();
			const part = new THREE.Mesh(geo, mesh.material);
			part.matrix.copy(mesh.matrixWorld);
			part.matrixAutoUpdate = false;
			part.castShadow = mesh.castShadow;
			part.receiveShadow = mesh.receiveShadow;
			part.name = mesh.name;
			let g = out.get(key);
			if (!g) out.set(key, (g = new THREE.Group()));
			g.add(part);
		}
		if (src !== mesh.geometry) src.dispose();
		mesh.geometry.dispose();
	}
	return out;
}

/**
 * The line `code` (already built, in world metres) shown as code far off and as the Blender `pieces` within
 * `near` metres (times the stage's detail). Returns the group to add to the stage root before it is assembled.
 */
export function glbLine(code: THREE.Group, pieces: PieceSet[], o: { cell?: number; near?: number } = {}): THREE.Group {
	const cellSize = o.cell ?? 160;
	return glbCells(cutIntoCells(code, cellSize), pieces, { ...o, cell: cellSize });
}

/** The cell of `cell` metres that the point (x, z) falls in, as `glbCells` keys them. */
export const cellKey = keyOf;

/**
 * Code already cut into cells (`codeCells`, keyed by `cellKey`), and Blender pieces to stand in for it near
 * the camera: each cell shows its pieces within `near` metres (times the stage's detail) and its code beyond.
 */
export function glbCells(codeCells: Map<string, THREE.Group>, pieces: PieceSet[], o: { cell?: number; near?: number } = {}): THREE.Group {
	const cellSize = o.cell ?? 160;
	const nearAt = o.near ?? 420;
	const root = new THREE.Group();
	root.name = 'glb-cells';
	const cells = new Map<string, Cell>();
	const cellFor = (key: string): Cell => {
		let c = cells.get(key);
		if (!c) {
			const [i, j] = key.split(',').map(Number);
			c = { key, x: (i + 0.5) * cellSize, z: (j + 0.5) * cellSize, code: codeCells.get(key) ?? new THREE.Group(), near: new THREE.Group() };
			c.near.visible = false;
			root.add(c.code, c.near);
			cells.set(key, c);
		}
		return c;
	};
	for (const key of codeCells.keys()) cellFor(key);

	let ready = false;
	const pending = pieces.map((set) =>
		loadGlb(set.path).then((scene) => {
			if (!scene) return false;
			scene.updateMatrixWorld(true);
			const parts: THREE.Mesh[] = [];
			scene.traverse((n) => {
				if ((n as THREE.Mesh).isMesh) parts.push(n as THREE.Mesh);
			});
			const byCell = new Map<string, THREE.Matrix4[]>();
			const p = new THREE.Vector3();
			for (const m of set.at) {
				p.setFromMatrixPosition(m);
				const key = keyOf(p.x, p.z, cellSize);
				let list = byCell.get(key);
				if (!list) byCell.set(key, (list = []));
				list.push(m);
			}
			const tmp = new THREE.Matrix4();
			for (const [key, list] of byCell) {
				const c = cellFor(key);
				for (const part of parts) {
					const inst = new THREE.InstancedMesh(part.geometry, part.material, list.length);
					list.forEach((m, i) => inst.setMatrixAt(i, tmp.multiplyMatrices(m, part.matrixWorld)));
					inst.castShadow = true;
					inst.receiveShadow = true;
					inst.computeBoundingSphere();
					inst.name = `glb:${set.path}`;
					c.near.add(inst);
				}
			}
			return true;
		})
	);
	void Promise.all(pending).then((ok) => {
		ready = ok.every(Boolean);
		if (ready) last.set(Infinity, 0, 0);
	});

	const last = new THREE.Vector3(Infinity, 0, 0);
	let lastDetail = 0;
	const lod: DistanceDetail = (camera, detail) => {
		if (!ready) return;
		const reach = nearAt * detail;
		if (detail === lastDetail && last.distanceToSquared(camera) < (reach * 0.08) ** 2) return;
		last.copy(camera);
		lastDetail = detail;
		const r2 = (reach + cellSize * 0.7) ** 2;
		for (const c of cells.values()) {
			const dx = c.x - camera.x;
			const dz = c.z - camera.z;
			const close = dx * dx + dz * dz + camera.y * camera.y * 0.25 < r2;
			c.near.visible = close;
			c.code.visible = !close;
		}
	};
	root.userData.lod = lod;
	return root;
}

/** One 12 m wall piece per stretch of each run, its +Z the run's outward side, stepped to the ground at its middle. */
export function wallPieces(
	runs: { x: number; z: number; nx: number; nz: number }[][],
	ground: (x: number, z: number) => number,
	o: { outward: 1 | -1; length?: number; scaleY?: number; scaleZ?: number }
): THREE.Matrix4[] {
	const L = o.length ?? 12;
	const out: THREE.Matrix4[] = [];
	const q = new THREE.Quaternion();
	const up = new THREE.Vector3(0, 1, 0);
	for (const run of runs) {
		// arc length along the run, then whole pieces end to end, each stretched to fit
		const s: number[] = [0];
		for (let i = 1; i < run.length; i++) s.push(s[i - 1] + Math.hypot(run[i].x - run[i - 1].x, run[i].z - run[i - 1].z));
		const total = s[s.length - 1];
		const n = Math.max(1, Math.round(total / L));
		const at = (d: number) => {
			let i = 1;
			while (i < s.length - 1 && s[i] < d) i++;
			const t = (d - s[i - 1]) / (s[i] - s[i - 1] || 1);
			const a = run[i - 1];
			const b = run[i];
			return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t };
		};
		for (let k = 0; k < n; k++) {
			const a = at((k / n) * total);
			const b = at(((k + 1) / n) * total);
			const m = at(((k + 0.5) / n) * total);
			const dx = b.x - a.x;
			const dz = b.z - a.z;
			const len = Math.hypot(dx, dz) || 1;
			let yaw = Math.atan2(-dz, dx);
			// local +Z is (-dz, dx) / len after the turn: make it the outward side
			if ((-dz * m.nx + dx * m.nz) * o.outward < 0) yaw += Math.PI;
			q.setFromAxisAngle(up, yaw);
			const mx = new THREE.Matrix4().compose(new THREE.Vector3((a.x + b.x) / 2, ground(m.x, m.z), (a.z + b.z) / 2), q, new THREE.Vector3((len / L) * 1.01, o.scaleY ?? 1, o.scaleZ ?? 1));
			out.push(mx);
		}
	}
	return out;
}

/** One bastion per wall station, its +Z out along the station's outward normal. */
export function chiPieces(stations: { x: number; z: number; nx: number; nz: number }[], ground: (x: number, z: number) => number, o: { scaleXZ?: number; scaleY?: number } = {}): THREE.Matrix4[] {
	const q = new THREE.Quaternion();
	const up = new THREE.Vector3(0, 1, 0);
	const k = o.scaleXZ ?? 1;
	return stations.map((s) => new THREE.Matrix4().compose(new THREE.Vector3(s.x, ground(s.x, s.z), s.z), q.setFromAxisAngle(up, Math.atan2(s.nx, s.nz)).clone(), new THREE.Vector3(k, o.scaleY ?? 1, k)));
}

/** How a Blender house stands in for a town house of footprint w × d and height h: its scale. */
export type HouseFit = { path: string; scale: (w: number, h: number, d: number) => THREE.Vector3 };

/**
 * Town houses (as `Town.takeOut` hands them back) drawn by the town far off and as Blender models up close.
 * Returns the group to add to the stage root before it is assembled.
 */
export function glbHouses(
	taken: { kind: HouseKind; m: THREE.Matrix4 }[],
	fits: Partial<Record<HouseKind, HouseFit>>,
	build: (town: Town) => THREE.Group,
	o: { cell?: number; near?: number } = {}
): THREE.Group {
	const cellSize = o.cell ?? 120;
	const towns = new Map<string, Town>();
	const sets = new Map<string, THREE.Matrix4[]>();
	const pos = new THREE.Vector3();
	const q = new THREE.Quaternion();
	const size = new THREE.Vector3();
	for (const it of taken) {
		it.m.decompose(pos, q, size);
		const key = keyOf(pos.x, pos.z, cellSize);
		let town = towns.get(key);
		if (!town) towns.set(key, (town = new Town()));
		const rot = 2 * Math.atan2(q.y, q.w);
		town.put(it.kind, pos.x, pos.y, pos.z, rot, size.x, size.z, size.y);
		const fit = fits[it.kind];
		if (!fit) continue;
		let list = sets.get(fit.path);
		if (!list) sets.set(fit.path, (list = []));
		list.push(new THREE.Matrix4().compose(pos.clone(), q.clone(), fit.scale(size.x, size.y, size.z)));
	}
	const codeCells = new Map<string, THREE.Group>();
	for (const [key, town] of towns) codeCells.set(key, build(town));
	return glbCells(
		codeCells,
		[...sets].map(([path, at]) => ({ path, at })),
		{ cell: cellSize, near: o.near ?? 300 }
	);
}
