/**
 * The Stage's maps (the site picker and the Places home) are the map page's 3D map, not a look of
 * their own: the same scene, the same paint and the same season, with only two of its types on and
 * none of its settings. Political: the realms' colours and names, the tribes, the peoples and their
 * walking camps, the cities. Elevation: the relief's heights, tint and hillshade. The rivers stay as
 * the land's thin lines to find a site by, and the myth sheet stays on the Cosmos frame, where the
 * Stage's myth realms stand. Natural (woods, fields, landform names), Military, Economic, Population
 * and the gods stay off.
 *
 * Keep these in step with the map page's defaults in `MapApp.svelte` when those change.
 */
export const STAGE_MAP_LAYERS = {
	detail: true,
	rivers: true,
	/* Political */
	nations: true,
	showTribes: true,
	cities: true,
	peoples: true,
	washes: true,
	kinds: ['city', 'harbor'],
	labels: true,
	rulers: false,
	/* Elevation */
	terrain: true,
	season: 'frost',
	/* off */
	nature: false,
	gods: false,
	military: null,
	economic: null,
	population: false,
	modern: false,
	/* the Cosmos frame's myth sheet, where the myth realms' sites stand */
	mythic: true,
	fish: 'mid',
	gaze: 'above',
	view3d: true
} as const;
