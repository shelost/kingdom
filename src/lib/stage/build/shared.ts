import * as THREE from 'three';
import { buildHall } from '../../walk/hall';
import { World } from '../../walk/physics';
import type { Mats } from '../../walk/mats';
import type { Placed } from '../../walk/layout';
import type { Builder, Mat } from './kit';

/**
 * The walk's halls, built into the stage diorama. One timber kit raises the building for both
 * views: the walk gives it its own close-range surfaces, the stage takes the same geometry into its
 * palette so looks, eras and the baked ground shadow still apply.
 */

/** The walk's surfaces, by the stage material that stands in for each. */
const AS: Record<string, Mat> = {
	timber: 'timber',
	timberDark: 'wood',
	wood: 'wood',
	bracket: 'bracket',
	band: 'green',
	plaster: 'plaster',
	granite: 'stone',
	courses: 'courses',
	brick: 'paving',
	earth: 'earth',
	tile: 'tile',
	tilePan: 'tile',
	board: 'soffit',
	lotus: 'ridge',
	door: 'door',
	bronze: 'dark',
	gilt: 'gold',
	iron: 'dark',
	straw: 'thatch'
};

// the kit only needs to tell its materials apart: stand-ins that carry their names
const named = new Map<string, THREE.Material>();
const stand = new Proxy({} as Mats, {
	get(_, key: string) {
		let m = named.get(key);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ name: key });
			named.set(key, m);
		}
		return m;
	}
});

export function sharedHall(b: Builder, h: Placed, y: number): { ridge: number; top: number } {
	const world = new World(
		() => 0,
		() => -Infinity
	);
	const out = buildHall(stand, world, h.x, y, h.z, h.yaw, h.spec, h.name);
	out.group.updateMatrixWorld(true);
	out.group.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh) return;
		const mat = AS[(mesh.material as THREE.Material).name] ?? 'wood';
		const g = mesh.geometry.clone();
		g.applyMatrix4(mesh.matrixWorld);
		b.push(mat, g);
		mesh.geometry.dispose();
	});
	return { ridge: out.ridge - y, top: out.ridge };
}
