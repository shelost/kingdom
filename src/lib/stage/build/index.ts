import { buildMuseum } from './museum';
import type { StageSiteId } from '../sites';
import type { BuildOptions, SiteBuild } from './types';
import { buildMoon } from './moon';
import { buildSabi } from './sabi';
import { buildDaeya } from './daeya';
import { buildPyongyang } from './pyongyang';
import { buildTaehak } from './taehak';
import { buildAnsi } from './ansi';
import { buildChek } from './chek';
import { buildWirye } from './wirye';
import { buildMugun } from './mugun';
import { buildDaming } from './daming';
import { buildAsuka } from './asuka';
import { buildYodong } from './corners';
import { buildGeumgwan, buildBuyeo, buildJolbon } from './kingdoms';
import { buildThreeRealms, buildFlowerField, buildUnderworld, buildSkyPalace } from './realms';
import { buildThreefold } from './west';
import { buildPaektu } from './paektu';
import { buildCrowns, exhibitNames as crownNames } from './crownHall';
import { buildAttire, exhibitNames as attireNames } from './attireHall';
import { buildFlowers, exhibitNames as flowerNames } from './flowerHall';
import { buildHallakgungi } from './cast';
import { loadBodies } from './attireBody';
import { loadSkin } from '../character/rig';
import { withBuildDetail } from './detail';

const BUILDERS: Record<StageSiteId, (opts: BuildOptions) => SiteBuild> = {
	moon: buildMoon,
	sabi: buildSabi,
	daeya: buildDaeya,
	pyongyang: buildPyongyang,
	taehak: buildTaehak,
	ansi: buildAnsi,
	chek: buildChek,
	wirye: buildWirye,
	mugun: buildMugun,
	daming: buildDaming,
	asuka: buildAsuka,
	yodong: buildYodong,
	geumgwan: buildGeumgwan,
	buyeo: buildBuyeo,
	jolbon: buildJolbon,
	threerealms: buildThreeRealms,
	flowerfield: buildFlowerField,
	flowers: buildFlowers,
	underworld: buildUnderworld,
	skypalace: buildSkyPalace,
	threefold: buildThreefold,
	paektu: buildPaektu,
	crowns: buildCrowns,
	attire: buildAttire,
	hallakgungi: buildHallakgungi,
	museum: buildMuseum
};

/** Whatever a site must fetch before it can be built. The hall of dress stands its clothes on modelled bodies; a cast figure has fitted arms and hands. */
export function prepareSite(id: StageSiteId): Promise<unknown> | null {
	if (id === 'hallakgungi' || id === 'paektu') return loadSkin();
	return id === 'attire' ? loadBodies() : null;
}

/** Every hall's pieces by name, for the stage's one search box. Nothing is modelled. */
export function hallIndex(): { site: StageSiteId; id: string; en: string; ko: string }[] {
	const halls: [StageSiteId, () => { id: string; en: string; ko: string }[]][] = [
		['attire', attireNames],
		['crowns', crownNames],
		['flowers', flowerNames]
	];
	return halls.flatMap(([site, names]) => names().map((x) => ({ site, ...x })));
}

export function buildSite(id: StageSiteId, opts: BuildOptions): SiteBuild | null {
	const build = BUILDERS[id];
	return build ? withBuildDetail(opts.detail ?? 'full', () => build(opts)) : null;
}

export type { SiteBuild, Label, View, LightPreset, LightMix, Realm, Weather, LabelStatus, StageApi, StageDrive, StageCast, CastFactory, Layers, Gallery, GalleryItem, GallerySort, HallLayout, HallPlan, StageBuilt, StageInset, FigureControls } from './types';
export { DEFAULT_LAYERS, LIGHT_MARKS, blend, weight, blendColor, lightBucket } from './types';
