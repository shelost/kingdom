import * as THREE from 'three';
import { swapGlb } from '../glbSwap';

/**
 * The everyday props of money, measures and writing, modelled in Blender (scripts/blender/<id>.py,
 * manifest scripts/blender/manifest/props-money.json, catalogue sections 1 and 2), for the relic hall's
 * Money and Measures and Writing rows, and later for stalls, offices and storerooms.
 *
 * Like the Daily life row (dailyLife.ts), a prop with no code version stands in as a faint box of its
 * true bounds until its glb arrives: the hall measures and places the box, and `swapGlb` hides it once
 * the model is in. Where a code version exists (the ingots, the kaiyuan string) it stands in instead,
 * inside the same bounds, so the stand is built for the model and not for the sketch.
 */

/**
 * Each model's bounds in its glTF frame (metres, Y up, front +Z): min x, max x, min y, max y, min z, max z,
 * measured from the baked glbs (min y floored at 0). Measure again after a rebake that changes the shape.
 */
const BOUNDS = {
	'byeonjin-iron-ingots': [-0.193, 0.192, 0, 0.059, -0.159, 0.102],
	'wuzhu-coins': [-0.082, 0.082, 0, 0.026, -0.049, 0.057],
	'kaiyuan-tongbao': [-0.082, 0.082, 0, 0.025, -0.046, 0.05],
	'muryeong-land-tablet': [-0.207, 0.207, 0, 0.072, -0.176, 0.176],
	'hemp-bolt': [-0.17, 0.214, 0, 0.064, -0.137, 0.136],
	'ramie-bolt': [-0.169, 0.242, 0, 0.046, -0.137, 0.136],
	'grain-measures': [-0.367, 0.333, 0, 0.7, -0.381, 0.299],
	'balance-and-weights': [-0.181, 0.181, 0, 0.37, -0.09, 0.109],
	'tally-and-tags': [-0.12, 0.12, 0, 0.009, -0.123, 0.107],
	'mokgan-bundle': [-0.13, 0.13, 0, 0.031, -0.129, 0.066],
	'inkstone-set': [-0.146, 0.146, 0, 0.071, -0.173, 0.148]
} satisfies Record<string, [number, number, number, number, number, number]>;

export type PropId = keyof typeof BOUNDS;

let standIn: THREE.MeshStandardMaterial | null = null;

/**
 * The glb of a prop, standing in as a faint box of its bounds (or as `code`, a code-built version,
 * with the box hidden) until it loads.
 */
export function prop(id: PropId, code?: THREE.Group): THREE.Group {
	const g = code ?? new THREE.Group();
	g.name ||= `prop-${id}`;
	const [x0, x1, y0, y1, z0, z1] = BOUNDS[id];
	let mat: THREE.Material;
	if (code) {
		// the code version shows; the box only gives the hall the model's bounds
		mat = new THREE.MeshBasicMaterial({ visible: false });
		mat.userData.owned = true;
	} else {
		standIn ??= Object.assign(new THREE.MeshStandardMaterial({ color: '#6b6258', roughness: 0.9, transparent: true, opacity: 0.25 }), {
			userData: { shared: true }
		});
		mat = standIn;
	}
	const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
	box.name = 'prop-bounds';
	box.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	g.add(box);
	return swapGlb(g, `/models/props/${id}.glb`);
}
