import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { exploreCast, type ExploreInput, type ExploreState } from './explore';
import type { SiteBuild, StageDrive } from './build/types';

/** A bare yard: flat land at 0, a wall 4 m high and 1 m thick across x = 10..11, a pond east of x = 30. */
function yard(): SiteBuild {
	const root = new THREE.Group();
	const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 40), new THREE.MeshStandardMaterial());
	wall.position.set(10.5, 2, 0);
	wall.name = 'wallStone';
	root.add(wall);
	return {
		root,
		height: () => 0,
		water: (x: number) => (x > 30 ? 2 : null),
		center: [0, 0],
		activeViews: [],
		views: []
	} as unknown as SiteBuild;
}

function run(site: SiteBuild, input: ExploreInput, seconds: number, onState: (s: ExploreState) => void) {
	const drive: StageDrive = { on: false, pos: [0, 0, 0], target: [0, 0, 0], fov: 55 };
	const cast = exploreCast('yushin', input, drive, () => [0, 0], onState)(site);
	site.root.add(cast.group);
	for (let t = 0; t < seconds; t += 1 / 60) cast.tick!(t, 1 / 60, new THREE.Vector3());
	return { cast, drive };
}

const input = (keys: string[], yaw: number): ExploreInput => ({ keys: new Set(keys), stick: { x: 0, y: 0 }, yaw, pitch: 0.3, dist: 5, jump: false });

describe('explore', () => {
	it('stands on the ground and runs where the camera faces', () => {
		let last: ExploreState | null = null;
		// yaw -π/2: the camera looks toward +x
		const { drive } = run(yard(), input(['KeyW'], -Math.PI / 2), 1, (s) => (last = s));
		expect(last!.mode).toBe('ground');
		expect(last!.y).toBeCloseTo(0, 1);
		expect(last!.x).toBeGreaterThan(3);
		expect(Math.abs(last!.z)).toBeLessThan(0.5);
		expect(drive.on).toBe(true);
	});

	it('does not run through a wall, climbs it, and stands on its top', () => {
		const seen: ExploreState[] = [];
		run(yard(), input(['KeyW'], -Math.PI / 2), 6, (s) => seen.push(s));
		expect(seen.some((s) => s.mode === 'climb')).toBe(true);
		// never inside the wall's body below its top
		expect(seen.every((s) => !(s.x > 10.05 && s.x < 10.95 && s.y < 3.9))).toBe(true);
		const end = seen[seen.length - 1];
		// over the top and down the far side, or still on it
		expect(end.x).toBeGreaterThan(10);
	});

	it('swims in deep water', () => {
		let last: ExploreState | null = null;
		const site = yard();
		site.root.clear();
		(site as { height: (x: number, z: number) => number }).height = (x) => (x > 30 ? -3 : 0);
		run(site, input(['KeyW', 'ShiftLeft'], -Math.PI / 2), 5, (s) => (last = s));
		expect(last!.x).toBeGreaterThan(31);
		expect(last!.mode).toBe('swim');
	});
});
