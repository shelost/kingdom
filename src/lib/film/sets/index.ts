/**
 * The sets a film brings onto the stage's sites: figures, props and cameras of its own, posed from
 * the film clock. Each is also offered to the stage page by name (`/stage?set=pektu`), where it
 * stands in a still tableau and can be walked round.
 */
import * as THREE from 'three';
import type { CastFactory } from '$lib/stage/build/types';
import type { StageSiteId } from '$lib/stage/sites';
import { WAKE_HOUR, WAKE_YEAR, wakeSet } from './pektu';

/** Everything the prologue stages on the white mountain. */
export const pektuCast: CastFactory = (site) => {
	const group = new THREE.Group();
	group.name = 'pektu-cast';
	const wake = wakeSet(site);
	group.add(wake.group);
	// with no film running, the set holds the moment he sits up
	let now = { id: 'rise', k: 0.7 };
	let shown = '';
	return {
		group,
		views: wake.views,
		close: wake.close,
		act(id, k) {
			now = { id, k };
		},
		tick(t, dt, camera) {
			const cut = now.id !== shown;
			shown = now.id;
			wake.pose(now.id, now.k, cut);
			wake.tick(t, dt, camera);
		},
		dispose() {
			wake.dispose();
		}
	};
};

export type StageSet = { site: StageSiteId; year: number; hour: number; cast: CastFactory };

export const SETS: Record<string, StageSet> = {
	pektu: { site: 'paektu', year: WAKE_YEAR, hour: WAKE_HOUR, cast: pektuCast }
};
