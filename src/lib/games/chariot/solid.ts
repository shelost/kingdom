import * as THREE from 'three';
import { BRIDGES, DECK_W, ISLE_LIST, YARD } from './sky';
import type { Sky } from './air';

/**
 * What the chariot cannot fly through, read off the stage's Sky Palace once it is raised: the rock
 * from the site's own height, and the palaces as a grid of roof heights sampled from their meshes.
 * The decks are not in the grid (a car may pass under them); `sky.ts` knows those as curves.
 */

/** The stage's builder names each merged mesh by its material. These are the built ones. */
const BUILT = new Set(['stone', 'plaster', 'door', 'tile', 'ridge', 'dark', 'wood', 'gold', 'vermilion', 'white', 'brick']);
const CELL = 3;

type Grid = { x0: number; z0: number; n: number; data: Float32Array };

export type Solid = Sky & {
	/** Rock alone, without what is built on it. */
	land(x: number, z: number): number;
	/** Cells of the grid that hold a roof, for a check. */
	roofed: number;
};

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const C = new THREE.Vector3();

/** Call `each` with every triangle of the built meshes, in the world's own space. */
function triangles(root: THREE.Object3D, each: (mesh: THREE.Mesh, i: number, pos: THREE.BufferAttribute) => void): void {
	root.updateMatrixWorld(true);
	root.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || !BUILT.has(mesh.name)) return;
		const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
		if (!pos || mesh.geometry.index) return;
		for (let i = 0; i + 2 < pos.count; i += 3) each(mesh, i, pos);
	});
}

/**
 * The stage keeps a first sketch of the chariot (a box and five rows of gold beads) in the yard
 * before Haemosu's gate. This game flies the real one from that yard, so the sketch is folded away:
 * every triangle of it is drawn down to a point. Returns how many were.
 */
export function hideSketch(root: THREE.Object3D): number {
	const lo = new THREE.Vector3(YARD.x - 13, YARD.y + 0.45, YARD.z - 4.5);
	const hi = new THREE.Vector3(YARD.x + 13, YARD.y + 26, YARD.z + 23);
	const box = new THREE.Box3(lo, hi);
	let n = 0;
	const touched = new Set<THREE.BufferAttribute>();
	triangles(root, (mesh, i, pos) => {
		A.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
		B.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
		C.fromBufferAttribute(pos, i + 2).applyMatrix4(mesh.matrixWorld);
		if (!box.containsPoint(A) || !box.containsPoint(B) || !box.containsPoint(C)) return;
		pos.setXYZ(i + 1, pos.getX(i), pos.getY(i), pos.getZ(i));
		pos.setXYZ(i + 2, pos.getX(i), pos.getY(i), pos.getZ(i));
		touched.add(pos);
		n++;
	});
	for (const pos of touched) pos.needsUpdate = true;
	return n;
}

/** Is a point on the plan under one of the decks? */
function onDeck(x: number, z: number): boolean {
	for (const b of BRIDGES) {
		const along = (x - b.ax) * b.ux + (z - b.az) * b.uz;
		if (along < -1.5 || along > b.len + 1.5) continue;
		if (Math.abs((x - b.ax) * b.uz - (z - b.az) * b.ux) < DECK_W / 2 + 1.2) return true;
	}
	return false;
}

export function makeSolid(root: THREE.Object3D, land: (x: number, z: number) => number): Solid {
	// one grid over the level top of each isle, where everything built stands
	const grids: Grid[] = ISLE_LIST.map((s) => {
		const half = Math.ceil((s.r * 0.66) / CELL) * CELL;
		const n = (half * 2) / CELL;
		return { x0: s.x - half, z0: s.z - half, n, data: new Float32Array(n * n) };
	});
	const gridAt = (x: number, z: number): Grid | null => {
		for (const g of grids) if (x >= g.x0 && z >= g.z0 && x < g.x0 + g.n * CELL && z < g.z0 + g.n * CELL) return g;
		return null;
	};
	const raise = (g: Grid, cx: number, cz: number, y: number): void => {
		if (cx < 0 || cz < 0 || cx >= g.n || cz >= g.n) return;
		const k = cz * g.n + cx;
		if (y > g.data[k]) g.data[k] = y;
	};

	triangles(root, (mesh, i, pos) => {
		A.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
		B.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
		C.fromBufferAttribute(pos, i + 2).applyMatrix4(mesh.matrixWorld);
		// a triangle folded to a point is something hidden
		if (A.distanceToSquared(B) < 1e-8 && A.distanceToSquared(C) < 1e-8) return;
		const mx = (A.x + B.x + C.x) / 3;
		const mz = (A.z + B.z + C.z) / 3;
		const g = gridAt(mx, mz);
		if (!g || onDeck(mx, mz)) return;
		// its corners, and every cell whose middle it covers
		raise(g, Math.floor((A.x - g.x0) / CELL), Math.floor((A.z - g.z0) / CELL), A.y);
		raise(g, Math.floor((B.x - g.x0) / CELL), Math.floor((B.z - g.z0) / CELL), B.y);
		raise(g, Math.floor((C.x - g.x0) / CELL), Math.floor((C.z - g.z0) / CELL), C.y);
		const det = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
		if (Math.abs(det) < 1e-6) return;
		const x0 = Math.floor((Math.min(A.x, B.x, C.x) - g.x0) / CELL);
		const x1 = Math.floor((Math.max(A.x, B.x, C.x) - g.x0) / CELL);
		const z0 = Math.floor((Math.min(A.z, B.z, C.z) - g.z0) / CELL);
		const z1 = Math.floor((Math.max(A.z, B.z, C.z) - g.z0) / CELL);
		for (let cz = z0; cz <= z1; cz++) {
			for (let cx = x0; cx <= x1; cx++) {
				const px = g.x0 + (cx + 0.5) * CELL;
				const pz = g.z0 + (cz + 0.5) * CELL;
				const wa = ((B.z - C.z) * (px - C.x) + (C.x - B.x) * (pz - C.z)) / det;
				const wb = ((C.z - A.z) * (px - C.x) + (A.x - C.x) * (pz - C.z)) / det;
				const wc = 1 - wa - wb;
				if (wa < 0 || wb < 0 || wc < 0) continue;
				raise(g, cx, cz, wa * A.y + wb * B.y + wc * C.y);
			}
		}
	});

	// a wall is as wide as the car is: spread each roof one cell every way
	let roofed = 0;
	for (const g of grids) {
		const src = g.data.slice();
		for (let cz = 0; cz < g.n; cz++) {
			for (let cx = 0; cx < g.n; cx++) {
				let y = 0;
				for (let dz = -1; dz <= 1; dz++) {
					const zz = cz + dz;
					if (zz < 0 || zz >= g.n) continue;
					for (let dx = -1; dx <= 1; dx++) {
						const xx = cx + dx;
						if (xx < 0 || xx >= g.n) continue;
						const v = src[zz * g.n + xx];
						if (v > y) y = v;
					}
				}
				g.data[cz * g.n + cx] = y;
				if (y > 0) roofed++;
			}
		}
	}

	const roof = (x: number, z: number): number => {
		const g = gridAt(x, z);
		return g ? g.data[Math.floor((z - g.z0) / CELL) * g.n + Math.floor((x - g.x0) / CELL)] : 0;
	};

	return {
		land,
		roofed,
		ground(x, z) {
			const y = land(x, z);
			const r = roof(x, z);
			return r > y ? r : y;
		}
	};
}
