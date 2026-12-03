import * as THREE from 'three';
import { buildSite, prepareSite, DEFAULT_LAYERS, type LightPreset, type SiteBuild } from '$lib/stage/build';
import { prepareGround } from '$lib/stage/build/groundPool';
import { withGrids } from '$lib/stage/build/terrain';
import type { StageSiteId } from '$lib/stage/sites';
import type { GameContext } from '../core/types';

/**
 * Stand a game on one of the stage's own sites (Ansi, the Three Realms pavilion, the Flower Field,
 * the Moon Palace…): the same model the 3D page shows, already risen, with its ground to walk on.
 * A site is large and takes a few seconds to raise, so call this once, at the start.
 */

export type GameSite = {
	site: SiteBuild;
	/** Land height at a point. */
	height(x: number, z: number): number;
	/** Water surface at a point, or null on land. */
	water(x: number, z: number): number | null;
	/** Each frame: wind, water and the near and far detail. */
	tick(t: number, dt: number, camera: THREE.Camera): void;
	dispose(): void;
};

export type SiteOpts = {
	year: number;
	light?: LightPreset;
	/** The site's own crowd and boats. Off by default: a game brings its own cast. */
	people?: boolean;
	boats?: boolean;
};

export async function loadSite(ctx: GameContext, id: StageSiteId, o: SiteOpts): Promise<GameSite> {
	const light = o.light ?? 'day';
	const opts = { year: o.year, light };
	// the ground is sampled off the main thread; if the workers are slow the builder samples it itself
	const wait = new Promise<null>((r) => setTimeout(() => r(null), 8000));
	const [grids] = await Promise.all([Promise.race([prepareGround(id, opts), wait]), prepareSite(id)]);
	const site = grids ? withGrids(grids, () => buildSite(id, opts)) : buildSite(id, opts);
	if (!site) throw new Error(`No such site: ${id}`);
	site.setLayers(DEFAULT_LAYERS);
	site.setLife({ people: !!o.people, boats: !!o.boats });
	site.setLight({ a: light, b: light, t: 0 });
	site.setEnv(ctx.scene.environment);
	site.riseTo(1);
	ctx.scene.add(site.root);
	return {
		site,
		height: site.height,
		water: site.water,
		tick(t, dt, camera) {
			site.tick(t, dt);
			site.view?.(camera.position, 1);
		},
		dispose() {
			site.root.removeFromParent();
			site.dispose();
		}
	};
}
