import * as THREE from 'three';
import { glbHouses } from '../glbWall';
import { loadGlb } from '../glbSwap';
import { simpleBuild } from './detail';
import type { Palette, Town } from './kit';

/** The footprint and height the Blender houses were made at (scripts/blender/silla-house.py). */
const W = 11.5;
const H = 4.2;
const D = 6.5;
const fit = (w: number, h: number, d: number) => new THREE.Vector3(w / W, h / H, d / D);

const MODELS = {
	tile: '/models/scenes/silla-house-tile',
	thatch: '/models/scenes/silla-house-thatch'
} as const;

/** One instanced mesh per part of `model`, standing at every matrix in `at`. */
function instanced(model: THREE.Group, at: THREE.Matrix4[]): THREE.Group {
	const out = new THREE.Group();
	model.updateMatrixWorld(true);
	const m = new THREE.Matrix4();
	model.traverse((o) => {
		const part = o as THREE.Mesh;
		if (!part.isMesh) return;
		const mesh = new THREE.InstancedMesh(part.geometry, part.material, at.length);
		at.forEach((h, i) => mesh.setMatrixAt(i, m.multiplyMatrices(h, part.matrixWorld)));
		mesh.instanceMatrix.needsUpdate = true;
		mesh.receiveShadow = true;
		mesh.computeBoundingSphere();
		out.add(mesh);
	});
	return out;
}

/**
 * The town's tiled and thatched houses as Blender's models: the full ones near the camera (a tiled house
 * on a stone platform with bar windows and plank doors; a clay-walled house under coursed straw), and the
 * same houses in a few hundred triangles beyond (scripts/blender/silla-house.py --far). The town's plain
 * blocks stand only until the far models arrive, or on a simple build. Takes those houses out of `town`,
 * so call it once the town is laid out and add the group to the stage root before it is assembled.
 * Houses in era layers stay as they were.
 */
export function townHouses(town: Town, p: Palette, near = 120): THREE.Group {
	return glbHouses(
		town.takeOut(['tile', 'thatch']),
		{
			tile: { path: `${MODELS.tile}.glb`, scale: fit },
			thatch: { path: `${MODELS.thatch}.glb`, scale: fit }
		},
		(t) => {
			t.plain = true;
			const blocks = t.build(p);
			if (simpleBuild()) return blocks;
			const pos = new THREE.Vector3();
			const q = new THREE.Quaternion();
			const size = new THREE.Vector3();
			const sets: Record<'tile' | 'thatch', THREE.Matrix4[]> = { tile: [], thatch: [] };
			for (const it of t.takeOut(['tile', 'thatch'])) {
				it.m.decompose(pos, q, size);
				sets[it.kind as 'tile' | 'thatch'].push(new THREE.Matrix4().compose(pos, q, fit(size.x, size.y, size.z)));
			}
			const cell = new THREE.Group();
			cell.add(blocks);
			void Promise.all((['tile', 'thatch'] as const).map((k) => (sets[k].length ? loadGlb(`${MODELS[k]}-far.glb`) : null))).then((far) => {
				if (far.some((f, i) => !f && sets[i ? 'thatch' : 'tile'].length)) return;
				far.forEach((f, i) => f && cell.add(instanced(f, sets[i ? 'thatch' : 'tile'])));
				cell.remove(blocks);
			});
			return cell;
		},
		{ near }
	);
}
