import { mount, unmount } from 'svelte';
import CosmosFlat from '$lib/components/CosmosFlat.svelte';
import { setFishEye } from '$lib/cosmos';
import { kangrimStop } from '$lib/kangrimRoad';
import { CHAPTERS } from './road';

/**
 * The cosmos map of the maps page, live in a corner: the same painted world, with the red cord drawn along
 * his road and a pin where he stands now. It is the real `CosmosFlat`, mounted into a box the game gives it.
 */

type Pt = { x: number; y: number; en: string; ko: string };

/** Where each stop of the game lies on the cosmos sheet (the Infinite Pond before the Edge sits at the first pass). */
export function routePoints(): Pt[] {
	setFishEye('mid');
	return CHAPTERS.map((ch) => {
		const stop = kangrimStop(ch.id === 'pond1' ? 'passes' : ch.id) ?? kangrimStop('samhan')!;
		const [x, y] = stop.at();
		return { x, y, en: ch.en, ko: ch.ko };
	});
}

export type Minimap = {
	/** `at` is the index of the stop he is in, `k` how far along toward the next (0..1). */
	set(at: number, k: number): void;
	destroy(): void;
};

export function mountMinimap(target: HTMLElement, ko: boolean): Minimap {
	const pts = routePoints();
	const st = $state({ road: { here: 0, points: pts as Pt[] } });
	let lastKey = '';
	const app = mount(CosmosFlat, {
		target,
		props: {
			year: 642,
			ko,
			scope: 'cosmos',
			layout: 'circles',
			fish: 'mid',
			terrain: true,
			labels: false,
			rivers: false,
			nations: false,
			tribes: false,
			cities: false,
			detail: false,
			kinds: [],
			get road() {
				return st.road;
			}
		}
	});
	return {
		set(at, k) {
			const i = Math.max(0, Math.min(pts.length - 1, at));
			const key = `${i}|${Math.round(k * 40)}`;
			if (key === lastKey) return;
			lastKey = key;
			const a = pts[i];
			const b = pts[Math.min(pts.length - 1, i + 1)];
			const live: Pt = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, en: a.en, ko: a.ko };
			st.road = { here: i + 1, points: [...pts.slice(0, i + 1), live, ...pts.slice(i + 1)] };
		},
		destroy() {
			void unmount(app);
		}
	};
}
