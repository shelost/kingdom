import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { makeTable, type Spot } from './tabletop';

/**
 * The tabletop picking that yut and baduk share: which place a tap means. No game in it, so the
 * places here are a plain three-by-three grid, 0.3 apart, ids counting along x and then z.
 */
const grid = (): Spot[] => {
	const out: Spot[] = [];
	let id = 0;
	for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) out.push({ id: id++, x: x * 0.3, z: z * 0.3 });
	return out;
};
const down = (x: number, z: number, from = 5) => new THREE.Ray(new THREE.Vector3(x, from, z), new THREE.Vector3(0, -1, 0));
const toward = (from: THREE.Vector3, at: THREE.Vector3) => new THREE.Ray(from.clone(), at.clone().sub(from).normalize());

describe('which place a ray means', () => {
	it('straight down on a place means that place', () => {
		const table = makeTable(grid(), { reach: 0.1 });
		for (const s of table.spots) expect(table.pick(down(s.x, s.z))).toBe(s.id);
	});

	it('between two places it means the nearer', () => {
		const table = makeTable(grid(), { reach: 0.2 });
		expect(table.pick(down(0.14, 0))).toBe(0);
		expect(table.pick(down(0.16, 0))).toBe(1);
		expect(table.pick(down(0.3, 0.44))).toBe(4);
		expect(table.pick(down(0.3, 0.46))).toBe(7);
	});

	it('beyond reach it means nothing', () => {
		const table = makeTable(grid(), { reach: 0.1 });
		expect(table.pick(down(0.15, 0.15))).toBeNull();
		expect(table.pick(down(-0.11, 0))).toBeNull();
		expect(table.pick(down(-0.09, 0))).toBe(0);
	});

	it('considers only the places named', () => {
		const table = makeTable(grid(), { reach: 0.2 });
		// 0.12 along from place 0: nearer to it than to place 1, and within reach of both
		expect(table.pick(down(0.12, 0))).toBe(0);
		expect(table.pick(down(0.12, 0), [1, 2])).toBe(1);
		expect(table.pick(down(0.12, 0), [2])).toBeNull();
		expect(table.pick(down(0.12, 0), new Set([0, 1]))).toBe(0);
		expect(table.pick(down(0.12, 0), [])).toBeNull();
		// an id the table does not have is passed over, not an error
		expect(table.pick(down(0.12, 0), [99, 0])).toBe(0);
	});

	it('a slanting ray is judged by how near it passes, not by where the eye is', () => {
		const table = makeTable(grid(), { reach: 0.1 });
		const eye = new THREE.Vector3(2.4, 1.7, -1.1);
		for (const s of table.spots) expect(table.pick(toward(eye, new THREE.Vector3(s.x, 0, s.z)))).toBe(s.id);
		// aimed a little off a place, still that place
		expect(table.pick(toward(eye, new THREE.Vector3(0.33, 0, 0.32)))).toBe(4);
	});

	it('the surface may sit at a height of its own', () => {
		const table = makeTable(grid(), { y: 0.5, reach: 0.1 });
		const eye = new THREE.Vector3(0.3, 2, 3);
		expect(table.pick(toward(eye, new THREE.Vector3(0.3, 0.5, 0.3)))).toBe(4);
		// the same line of sight meets the floor far behind the board: it is the surface that counts
		expect(table.pick(toward(eye, new THREE.Vector3(0.3, 0, 0.3)))).not.toBe(4);
	});

	it('a place with something standing on it is judged against its top as well', () => {
		const table = makeTable(grid(), { reach: 0.1 });
		const eye = new THREE.Vector3(3, 1.2, 0);
		const top = new THREE.Vector3(0.3, 0.4, 0);
		expect(table.pick(toward(eye, top))).toBeNull();
		table.raise(1, 0.4);
		expect(table.pick(toward(eye, top))).toBe(1);
		// and still against its foot
		expect(table.pick(down(0.3, 0))).toBe(1);
		table.raise(1, 0);
		expect(table.pick(toward(eye, top))).toBeNull();
	});

	it('a wide place does not swallow a small one beside it', () => {
		const tray: Spot = { id: 50, x: 0, z: 0, reach: 0.5 };
		const station: Spot = { id: 7, x: 0.3, z: 0, reach: 0.1 };
		const table = makeTable([tray, station]);
		// inside both, a tap is judged by how deep it falls inside each one's own reach:
		// three hundredths from the station is deeper in it than 0.27 is in the tray
		expect(table.pick(down(0.27, 0))).toBe(7);
		expect(table.pick(down(0.36, 0))).toBe(7);
		// out at the station's rim the tray has it again
		expect(table.pick(down(0.22, 0))).toBe(50);
		// inside the tray alone
		expect(table.pick(down(0.1, 0))).toBe(50);
		expect(table.pick(down(-0.45, 0))).toBe(50);
		expect(table.pick(down(0.55, 0))).toBeNull();
	});

	it('follows the table wherever it is put and however it is turned', () => {
		const table = makeTable(grid(), { y: 0.02, reach: 0.1 });
		const parent = new THREE.Group();
		parent.position.set(4, 1, -2);
		parent.rotation.y = Math.PI / 2;
		parent.add(table.group);
		// a quarter turn about y carries (x, z) to (z, -x)
		const at = table.place(5);
		expect(at.x).toBeCloseTo(4 + 0.3, 6);
		expect(at.y).toBeCloseTo(1 + 0.02, 6);
		expect(at.z).toBeCloseTo(-2 - 0.6, 6);
		for (const s of table.spots) {
			const p = table.place(s.id);
			expect(table.pick(down(p.x, p.z, 9))).toBe(s.id);
			expect(table.pick(toward(new THREE.Vector3(7, 4, 1), p))).toBe(s.id);
		}
		expect(table.place(5, new THREE.Vector3(), 0.3).y).toBeCloseTo(1 + 0.02 + 0.3, 6);
	});

	it('says where a ray meets the surface', () => {
		const table = makeTable(grid(), { y: 0.25 });
		table.group.position.set(1, 2, 3);
		const hit = table.meet(down(1.4, 3.1, 9));
		expect(hit).not.toBeNull();
		expect(hit!.x).toBeCloseTo(1.4, 6);
		expect(hit!.y).toBeCloseTo(2.25, 6);
		expect(hit!.z).toBeCloseTo(3.1, 6);
		// a ray along the table, or away from it, never meets it
		expect(table.meet(new THREE.Ray(new THREE.Vector3(0, 9, 0), new THREE.Vector3(1, 0, 0)))).toBeNull();
		expect(table.meet(new THREE.Ray(new THREE.Vector3(0, 9, 0), new THREE.Vector3(0, 1, 0)))).toBeNull();
	});
});

describe('what the table shows', () => {
	it('lists the lit places, and leaves out the dots on the way to them', () => {
		const table = makeTable(grid());
		table.light([3, { id: 4, color: '#ff0000' }, { id: 5, kind: 'dot' }, { id: 99 }]);
		expect([...table.lit].sort()).toEqual([3, 4]);
		table.light([]);
		expect(table.lit.size).toBe(0);
	});

	it('draws one ring or dot for each mark, and none when nothing is lit', () => {
		const table = makeTable(grid());
		const [rings, dots] = table.group.children as THREE.InstancedMesh[];
		expect(rings.count).toBe(0);
		expect(dots.count).toBe(0);
		table.light([0, 1, { id: 2, kind: 'dot' }]);
		table.update(0.016);
		expect(rings.count).toBe(2);
		expect(dots.count).toBe(1);
		table.light([]);
		table.update(0.016);
		expect(rings.count).toBe(0);
		expect(dots.count).toBe(0);
	});

	it('rings the place under the pointer and the place chosen, and lets them go', () => {
		const table = makeTable(grid(), { y: 0.1 });
		const hover = table.group.children[2] as THREE.Mesh;
		const chosen = table.group.children[3] as THREE.Mesh;
		expect(hover.visible).toBe(false);
		table.hover(4);
		expect(hover.visible).toBe(true);
		expect(hover.position.x).toBeCloseTo(0.3, 6);
		expect(hover.position.z).toBeCloseTo(0.3, 6);
		table.choose(8, '#2a6fdb');
		expect(chosen.visible).toBe(true);
		expect(chosen.position.x).toBeCloseTo(0.6, 6);
		table.hover(null);
		table.choose(null);
		expect(hover.visible).toBe(false);
		expect(chosen.visible).toBe(false);
		// a place the table does not have rings nothing
		table.hover(99);
		expect(hover.visible).toBe(false);
	});
});
