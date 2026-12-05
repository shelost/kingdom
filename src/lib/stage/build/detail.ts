/**
 * How much of a site is modelled.
 *
 * `simple` is the site for a weak connection or a weak device: the same place with less
 * in it, so there is less to compute and less to draw. What it leaves out is what a map
 * can do without: fine relief in the land, ripples on the water. Clothes, crowns and relics
 * are looked at up close and are never simplified.
 *
 * A build reads this while it runs. `buildSite` sets it from `BuildOptions.detail`, on the
 * page and in the ground workers alike, so both lay out the same lattice.
 */
export type BuildDetail = 'full' | 'simple';

let current: BuildDetail = 'full';

/** Run a build at `detail`. */
export function withBuildDetail<T>(detail: BuildDetail, run: () => T): T {
	const before = current;
	current = detail;
	try {
		return run();
	} finally {
		current = before;
	}
}

/** True while a simple site is being built. */
export function simpleBuild(): boolean {
	return current === 'simple';
}

/**
 * How many times wider a ground cell is than the builder asked for. Twice as wide is a
 * quarter of the posts to sample and a quarter of the triangles to draw.
 */
export function groundCoarse(): number {
	return current === 'simple' ? 2 : 1;
}
