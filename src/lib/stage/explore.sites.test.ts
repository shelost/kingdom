import { expect, it } from 'vitest';
import * as THREE from 'three';
import { exploreCast } from './explore';
import type { StageDrive } from './build/types';
import { loadBuilder, buildSite } from './build';

/* a stand-in canvas: the builders paint their textures on one; nothing here needs the pixels */
const ctx: unknown = new Proxy(
	{},
	{
		get: (_, k) =>
			k === 'getImageData' || k === 'createImageData'
				? (...a: number[]) => ({ data: new Uint8ClampedArray(Math.max(4, (a[2] ?? a[0] ?? 1) * (a[3] ?? a[1] ?? 1) * 4)), width: a[2] ?? a[0], height: a[3] ?? a[1] })
				: k === 'measureText'
					? () => ({ width: 10 })
					: k === 'canvas'
						? {}
						: typeof k === 'string' && /^create|^get/.test(k)
							? () => ({ addColorStop() {} })
							: () => {},
		set: () => true
	}
);
(globalThis as { document?: unknown }).document ??= {
	createElement: () => ({ width: 1, height: 1, getContext: () => ctx, toDataURL: () => '', style: {} })
};

/* the heaviest grounds and the heaviest hall: the grid stays small enough to cut at once and query every frame */
it.each(['ansi', 'moon', 'attire'] as const)('explore stays quick on %s', { timeout: 120_000 }, async (id) => {
	await loadBuilder(id);
	const t0 = performance.now();
	const site = buildSite(id, { year: 645, light: 'day', detail: 1 } as never)!;
	const t1 = performance.now();
	const drive: StageDrive = { on: false, pos: [0, 0, 0], target: [0, 0, 0], fov: 55 };
	const input = { keys: new Set(['KeyW']), stick: { x: 0, y: 0 }, yaw: 0, pitch: 0.3, dist: 5, jump: false };
	let last: { mode: string; x: number; y: number; z: number } | null = null;
	const cast = exploreCast('yushin', input, drive, (b) => b.center, (s) => (last = s))(site);
	site.root.add(cast.group);
	const logs: string[] = [];
	const info = console.info;
	console.info = (m: string) => logs.push(m);
	const t2 = performance.now();
	for (let t = 0; t < 3; t += 1 / 60) cast.tick!(t, 1 / 60, new THREE.Vector3());
	console.info = info;
	const play = performance.now() - t2;
	if (process.env.EXPLORE_LOG) process.stderr.write(`${id}: build ${(t1 - t0).toFixed(0)} ms; ${logs.join(' ')}; 3 s of play ${play.toFixed(0)} ms; ends ${JSON.stringify(last)}\n`);
	const tris = Number(/explore: (\d+) triangles/.exec(logs.join(' '))?.[1] ?? NaN);
	expect(tris).toBeLessThan(1_500_000);
	expect(play).toBeLessThan(3000);
	expect(last).not.toBeNull();
});
