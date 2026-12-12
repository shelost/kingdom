import type { HallEntry } from './hall';
import type { StageSiteId } from '../sites';
import type { BuildOptions, SiteBuild } from './types';
import { withBuildDetail } from './detail';

type Builder = (opts: BuildOptions) => SiteBuild;

/**
 * Each site's builder in its own file, fetched when that site is first opened: a reader who
 * visits the Moon Palace downloads the Moon Palace, not the hall of dress and every other
 * site with it. `prepareSite(id)` fetches it; `buildSite(id)` is then immediate.
 */
const LOADERS: Record<StageSiteId, () => Promise<Builder>> = {
	moon: () => import('./moon').then((m) => m.buildMoon),
	sabi: () => import('./sabi').then((m) => m.buildSabi),
	daeya: () => import('./daeya').then((m) => m.buildDaeya),
	pyongyang: () => import('./pyongyang').then((m) => m.buildPyongyang),
	taehak: () => import('./taehak').then((m) => m.buildTaehak),
	suhyeol: () => import('./suhyeol').then((m) => m.buildSuhyeol),
	ironworks: () => import('./ironworks').then((m) => m.buildIronworks),
	kiln: () => import('./kiln').then((m) => m.buildKiln),
	yeok: () => import('./yeok').then((m) => m.buildYeok),
	farmstead: () => import('./farmstead').then((m) => m.buildFarmstead),
	harbour: () => import('./harbour').then((m) => m.buildHarbour),
	sodo: () => import('./sodo').then((m) => m.buildSodo),
	tamla: () => import('./tamla').then((m) => m.buildTamla),
	gongbang: () => import('./gongbang').then((m) => m.buildGongbang),
	hwarang: () => import('./hwarang').then((m) => m.buildHwarang),
	ansi: () => import('./ansi').then((m) => m.buildAnsi),
	chek: () => import('./chek').then((m) => m.buildChek),
	wirye: () => import('./wirye').then((m) => m.buildWirye),
	mugun: () => import('./mugun').then((m) => m.buildMugun),
	daming: () => import('./daming').then((m) => m.buildDaming),
	asuka: () => import('./asuka').then((m) => m.buildAsuka),
	yodong: () => import('./corners').then((m) => m.buildYodong),
	geumgwan: () => import('./kingdoms').then((m) => m.buildGeumgwan),
	buyeo: () => import('./kingdoms').then((m) => m.buildBuyeo),
	jolbon: () => import('./kingdoms').then((m) => m.buildJolbon),
	threerealms: () => import('./realms').then((m) => m.buildThreeRealms),
	flowerfield: () => import('./realms').then((m) => m.buildFlowerField),
	flowers: () => import('./flowerHall').then((m) => m.buildFlowers),
	underworld: () => import('./realms').then((m) => m.buildUnderworld),
	skypalace: () => import('./realms').then((m) => m.buildSkyPalace),
	threefold: () => import('./west').then((m) => m.buildThreefold),
	paektu: () => import('./paektu').then((m) => m.buildPaektu),
	crowns: () => import('./crownHall').then((m) => m.buildCrowns),
	vehicles: () => import('./vehicleHall').then((m) => m.buildVehicles),
	tombs: () => import('./tombHall').then((m) => m.buildTombs),
	materials: () => import('./materialHall').then((m) => m.buildMaterials),
	attire: () => import('./attireHall').then((m) => m.buildAttire),
	bodies: () => import('./bodyHall').then((m) => m.buildBodies),
	hallakgungi: () => import('./cast').then((m) => m.buildHallakgungi),
	museum: () => import('./museum').then((m) => m.buildMuseum)
};

const READY = new Map<StageSiteId, Builder>();
const loading = new Map<StageSiteId, Promise<void>>();

/** Fetch a site's builder. Resolves at once when it is already here; a failed fetch can be asked again. */
export function loadBuilder(id: StageSiteId): Promise<void> {
	if (READY.has(id)) return Promise.resolve();
	let run = loading.get(id);
	if (!run) {
		const load = LOADERS[id];
		if (!load) return Promise.resolve();
		run = load()
			.then((build) => void READY.set(id, build))
			.finally(() => loading.delete(id));
		loading.set(id, run);
	}
	return run;
}

/**
 * Whatever a site must fetch before it can be built: its builder, and for some sites models
 * too. The hall of dress stands its clothes on modelled bodies, and the hall of bodies shows them bare; a cast figure has fitted arms and hands.
 */
export function prepareSite(id: StageSiteId): Promise<unknown> {
	const assets =
		id === 'hallakgungi' || id === 'paektu'
			? import('../character/rig').then((m) => m.loadSkin())
			: id === 'attire' || id === 'bodies'
				? import('./attireBody').then((m) => m.loadBodies())
				: null;
	return Promise.all([loadBuilder(id), assets]);
}

/** Every hall's pieces by name and row, for the stage's index and its one search box. Nothing is modelled. The server reads it for the page. */
export async function hallIndex(): Promise<({ site: StageSiteId } & HallEntry)[]> {
	const halls: [StageSiteId, { exhibitNames: () => HallEntry[] }][] = [
		['attire', await import('./attireHall')],
		['crowns', await import('./crownHall')],
		['vehicles', await import('./vehicleHall')],
		['tombs', await import('./tombHall')],
		['materials', await import('./materialHall')],
		['flowers', await import('./flowerHall')],
		['bodies', await import('./bodyHall')]
	];
	return halls.flatMap(([site, hall]) => hall.exhibitNames().map((x) => ({ site, ...x })));
}

/** Build a site whose builder `prepareSite` (or `loadBuilder`) has fetched. Null before that, or for an unknown site. */
export function buildSite(id: StageSiteId, opts: BuildOptions): SiteBuild | null {
	const build = READY.get(id);
	return build ? withBuildDetail(opts.detail ?? 'full', () => build(opts)) : null;
}

export type { SiteBuild, Label, View, LightPreset, LightMix, Realm, Weather, LabelStatus, StageApi, StageDrive, StageCast, CastFactory, Layers, Gallery, GalleryGroup, GalleryItem, GallerySort, HallLayout, HallPlan, StageBuilt, StageInset, FigureControls } from './types';
export { DEFAULT_LAYERS, LIGHT_MARKS, blend, weight, blendColor, lightBucket } from './types';
