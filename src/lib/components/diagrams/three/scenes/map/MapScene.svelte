<script lang="ts">
	/**
	 * The whole map on its real ground. Every frame — the peninsula, the sphere, the
	 * world, the cosmos — is the same painted known world (CosmosLayer) raised on the
	 * same elevation (worldRelief.ts); the frames differ only in zoom. World is 이승's
	 * circle cylinder (cosmos living disc without the myth fringe); cosmos adds 저승
	 * and the myth stations. Realm and place labels ride the relief in the DOM. With
	 * `select`, it is the Stage's site picker: the same map, with only the built sites lit
	 * (the Stage passes the map page's look with Political and Elevation on: stage/stageMap.ts).
	 */
	import { CatmullRomCurve3, Vector3 } from 'three';
	import { buAt, districtsAt } from '$lib/districts';
	import { campaignsAt, firesAt } from '$lib/campaigns';
	import BattleFires from './BattleFires.svelte';
	import CampaignArrows from './CampaignArrows.svelte';
	import { useThrelte } from '@threlte/core';
	import { craftWiki, farmWiki, hubWiki, portWiki } from '$lib/economyProfiles';
	import { nomadCampsAt, peopleDrift, shadeHex, steppeSpotsAt } from '$lib/steppe';
	import NomadCamps from './NomadCamps.svelte';
	import RouteShips from './RouteShips.svelte';
	import type { MapShipKind } from '$lib/stage/build/boats';
	import { BORDER_SITES, GAYA_LEAGUES, borderWallsAt, wallGapsAt, holderOfPoint, holdingsAt, hojokBox, hojokMarks, mapColor, placeHolding, polityName, project, seatHojok, realmsAt, settledYear, tribesAt, type PolityId } from '$lib/borders';
	import HojokMark from '$lib/components/HojokMark.svelte';
	import { polityBanner } from '$lib/banners';
	import {
		SCOPE_VIEW,
		SKY_AT,
		SKY_HEIGHT,
		cameraBox,
		cosmosProject,
		cosmosUnbase,
		unfishFast,
		discsAt,
		fishEye,
		fishScale,
		lensPoint,
		lensTips,
		gazesFor,
		scopeFrame,
		type CosmosGaze,
		setCosmosSplit,
		setFishEye,
		type CosmosLayout,
		type CosmosScope,
		type FishEyeId
	} from '$lib/cosmos';
	import { loadCosmos, type CosmosData } from '$lib/cosmosLayer';
	import { detailAlpha, detailPatch, keepRoom, labelNudge, sceneSize, sceneSizeStep, showPill, showPlace, viewSheet } from '$lib/mapLod';
	import { onDestroy, untrack } from 'svelte';
	import { scrub } from '$lib/scrub.svelte';
	import { MAP_TERRAIN, fromMapWorld, toMapWorld } from '$lib/mapTerrain';
	import { MAP_MARKERS, PLACES, capitalIn, secondCapitalIn, mapLabel, standsIn, type Place, type PlaceKind } from '$lib/places';
	import { PLACE_STAGE, anchorsFor, pillLabel, stagePills, type StageAnchor } from '$lib/stage/placeStage';
	import { siteFlag, type StageSite, type StageSiteId } from '$lib/stage/sites';
	import { flatField, heightAt, loadTerrainTiles, metresAt, loadWorldDem, pangaeaField, reliefFor, reliefInset, reliefWindow, terrainTilesVersion, type Season, type WorldDem } from '$lib/worldRelief';
	/** Patches narrower than this (sheet units, ~280 km) fetch the tiled close relief. */
	const TILE_REACH = 200;
	import type { RoadPoint } from '$lib/kangrimRoad';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import CosmosGods, { GOD_REALMS, type GodSpot } from './CosmosGods.svelte';
	import CosmosHanul from './CosmosHanul.svelte';
	import HolyFlame from './HolyFlame.svelte';
	import MapLine from './MapLine.svelte';
	import MapForest from './MapForest.svelte';
	import { WOODS } from '$lib/woods';
	import PeakGlow from './PeakGlow.svelte';
	import MODERN from '$lib/data/modern-map.json';
	import { FORT_IDS, FORT_RANK, PASSES, PLACE_GEO, PORT_IDS, ROUTE_TINT, ROUTE_TRAFFIC, SHIP_SAIL, STRATEGIC_PLACE_IDS, SUB_SITE_IDS, TRADE_ROUTES, WESTERN_WALL } from '$lib/mapFeatures';
	import MapMinis from './MapMinis.svelte';
	import MapForts from './MapForts.svelte';
	import MapTombs from './MapTombs.svelte';
	import { footprint } from '$lib/stage/build/tombModels';
	import { TOMBS, tombKind, tombWiki } from '$lib/tombs';
	import { TOMB_TEXT } from '$lib/tombText';
	import CapitalBeams from './CapitalBeams.svelte';
	import ClanPlaques from './ClanPlaques.svelte';
	import PopulationFigures from './PopulationFigures.svelte';
	import { populationFigures } from '$lib/population';
	import { DEFENCE_COLOR, DEFENCE_LINES, defenceStateAt } from '$lib/defenceLines';
	import MapEconomy from './MapEconomy.svelte';
	import HoverMark from './HoverMark.svelte';
	import MapHoverCard, { type HoverCard } from './MapHoverCard.svelte';
	import { CRAFTS, FARMLANDS, HUBS, PORTS, PORT_BY_PLACE, RESOURCE, isSignature } from '$lib/economy';
	import MapAreas from './MapAreas.svelte';
	import BorderWalls from './BorderWalls.svelte';
	import SkyRope from './SkyRope.svelte';
	import CosmosLayer from './CosmosLayer.svelte';
	import ScrollLand from './scroll/ScrollLand.svelte';
	import Hearths from './scroll/Hearths.svelte';
	import { loadCalmLand, loadScrollLand, scrollField, scrollHeight, type MapLook, type ScrollLand as ScrollLandData } from '$lib/mapScroll';
	import CosmosSky from './CosmosSky.svelte';
	import RoadThread from './RoadThread.svelte';
	import StageSites from './StageSites.svelte';

	let {
		year,
		when = year,
		monthly = false,
		ko = false,
		rivers = true,
		detail = true,
		kinds = [],
		onpick,
		scope = 'samhan',
		layout = 'circles',
		select,
		onscope,
		rulers = false,
		labels = true,
		nations = true,
		showTribes = true,
		cities = true,
		fish = 'mid',
		terrain = true,
		washes = true,
		peoples = true,
		nature = true,
		season = 'summer',
		mythic = true,
		gaze = 'above',
		split = 1,
		view3d = true,
		gods = false,
		sites = false,
		military = null,
		economic = null,
		population = false,
		tombs = false,
		modern = false,
		beginning = false,
		onwiki,
		onzoomto: _onzoomto,
		seek = null,
		road,
		minis,
		look = null,
		fullLand = false
	}: {
		year: number;
		/** the exact moment on the timeline (a fractional year: in the story view, the start of a lunar month) */
		when?: number;
		/** the story view, stepping by month: campaigns grow along their roads and fights burn in their own months */
		monthly?: boolean;
		ko?: boolean;
		rivers?: boolean;
		/** Statelet shades and commanderies; off, one colour per kingdom. */
		detail?: boolean;
		/** Place kinds whose markers show (the page's layer chips). */
		kinds?: PlaceKind[];
		onpick?: (p: Place) => void;
		/** How far out the camera stands: the peninsula, the sphere, the world, or both worlds. */
		scope?: CosmosScope;
		/** Cosmos only: one split circle, or 이승 and 저승 as two circles. */
		layout?: CosmosLayout;
		/** The Stage's site picker: these sites lit and clickable, everything else quiet. */
		select?: { anchors: StageAnchor[]; active: StageSiteId; onselect: (s: StageSite) => void };
		/** A marker asks for another frame (the folded peninsula flies back to Samhan). */
		onscope?: (s: CosmosScope) => void;
		/** Each realm's ruler this year, in a pill under its name. */
		rulers?: boolean;
		/** Civilization and myth names on the wide frames. */
		labels?: boolean;
		/** Kingdom and realm names. */
		nations?: boolean;
		/** Northern peoples, as pills. */
		showTribes?: boolean;
		/** City pills and settlement names. */
		cities?: boolean;
		/** Fish-eye strength. */
		fish?: FishEyeId;
		/** The ground on its real relief; off, a flat painted sheet. */
		terrain?: boolean;
		/** Civilization / Ten Peoples / Ten Hells colour washes. */
		washes?: boolean;
		/** Cosmos sheets: the ten peoples, the biomes and rivers, the myth fringe. */
		peoples?: boolean;
		nature?: boolean;
		/** Natural's season: cover colours, the trees' leaves and the snow. */
		season?: Season;
		mythic?: boolean;
		/** Named 3D camera. Above keeps the scope's own tilt. */
		gaze?: CosmosGaze;
		/** 0 = Pangaea (one circle), 1 = the split cosmos. */
		split?: number;
		/** Overhead (2D) or the scope's angled orbit (3D). Same model either way. */
		view3d?: boolean;
		/** Cosmos, 3D: the gods stand in their realms, and only the realms keep their names. */
		gods?: boolean;
		/** The holy sites of the Mythical layer, on the earth frames (Heewon, 2026-12-11: Gods, Sites, Tombs each their own switch). */
		sites?: boolean;
		/** The Military layer's parts, on the 3D peninsula and the Ecumene; null where it does not act. */
		military?: { forts: boolean; walls: boolean; passes: boolean; lines?: boolean; campaigns?: boolean } | null;
		/** The Economic layer's parts. */
		economic?: { ports: boolean; routes: boolean; hubs?: boolean } | null;
		/** The Population layer: a figure for every 20,000 people, dropped onto where they lived. */
		population?: boolean;
		/** The Political layer's tombs: each notable tomb as a small model of its own kind (`src/lib/tombs.ts`). */
		tombs?: boolean;
		/** Today's borders and cities over the old map (the page's Modern toggle). */
		modern?: boolean;
		/** The Beginning circle is up: hide the present's names and places. */
		beginning?: boolean;
		/** A cosmos name opens the wiki. */
		onwiki?: (id: string) => void;
		/** Fly the camera toward a screen point (−1…1) at this zoom, keeping the spin. */
		onzoomto?: (u: number, v: number, k: number, center?: boolean) => void;
		/** The search's pick: bring this point to the middle of the view at zoom `k`. A survey point (lon/lat) or a sheet point (x/y). */
		seek?: { n: number; k: number; lon?: number; lat?: number; x?: number; y?: number } | null;
		/** A walked cord on the relief. `here` is the stop the frame is standing on. */
		road?: { here: number; points: RoadPoint[] };
		/** The Places home: the miniature cities stand even under `select`, `boost` times their usual size, and a click on one opens its 3D site. */
		minis?: { boost: number; onsite: (id: string) => boolean };
		/** The peninsula in one of the sculpted looks (`mapScroll.ts`), in 3D on Samhan only. */
		look?: MapLook | null;
		/** The mist's and the atlas's land in full detail; left off, it lies back behind the map's features. */
		fullLand?: boolean;
	} = $props();

	const kit = getKit();
	/** Repaint only when a site changes hands; the scrubber moves every frame. */
	const settled = $derived(settledYear(year));
	/**
	 * The year the slow layers follow: resources, farms, forts, routes, the crowd, the camps and the
	 * miniature cities barely change from year to year, so while the timeline is scrubbed or played they
	 * wait until it rests (Heewon, 2026-12-10: smooth scrubbing). The borders, the realms' names and the
	 * capitals follow the year at once.
	 */
	let slowYear = $state(untrack(() => year));
	$effect(() => {
		const y = year;
		if (!scrub.active) {
			slowYear = y;
			return;
		}
		const t = setTimeout(() => (slowYear = y), 450);
		return () => clearTimeout(t);
	});

	let data = $state.raw<CosmosData | null>(null);
	let dem = $state.raw<WorldDem | null>(null);
	$effect(() => {
		let gone = false;
		Promise.all([loadCosmos(), loadWorldDem()]).then(
			([d, e]) => {
				if (gone) return;
				data = d;
				dem = e;
			},
			() => {}
		);
		return () => {
			gone = true;
		};
	});

	/** The painted scroll stands in for the coloured relief: on Samhan, in 3D, with Elevation on. */
	const scrollOn = $derived(!!look && scope === 'samhan' && view3d && terrain && !beginning && !select && !modern);
	$effect(() => {
		kit.glide(scrollOn);
		return () => kit.glide(false);
	});
	const calmOn = $derived(scrollOn && look !== 'scroll' && !fullLand);
	let scrollLand = $state.raw<ScrollLandData | null>(null);
	$effect(() => {
		if (!scrollOn) return;
		let gone = false;
		void (calmOn ? loadCalmLand() : loadScrollLand()).then((l) => {
			if (l && !gone) scrollLand = l;
		});
		return () => {
			gone = true;
		};
	});
	/** Every scope stands on the cosmos model. The chips only move the camera. */
	const field = $derived.by(() => {
		setFishEye(fish);
		setCosmosSplit(1);
		if (!data || !dem) return null;
		/** One vertical scale for the whole frame: the wide ground and the close patch stand at the same height. */
		const f = reliefFor(data, dem, 'cosmos', layout, beginning ? 'cosmos' : scope);
		/* under the scroll the wide ground lies flat, so nothing stands on a relief that is not drawn; the frame keeps its heights */
		if (scrollOn) return { ...flatField(f), minH: f.minH, maxH: f.maxH };
		return terrain ? f : flatField(f);
	});
	const pangaea = $derived.by(() => (field ? pangaeaField(field, terrain) : null));
	/** Label lift and table thickness follow the model, not the camera, so a reframe does not rebuild the mesh. */
	const fitWidth = $derived.by(() => {
		setFishEye(fish);
		return scopeFrame(scope).fit.w / 50;
	});
	/** The table's thickness under the deepest sea; the group stands on the stage floor. */
	const lift = $derived(field ? -(Math.min(field.minH, pangaea?.minH ?? 0) - fitWidth * 0.03) : fitWidth * 0.03);

	/**
	 * 하늘: a sparse round of cloud over the Western Heavens, on the 3D cosmos only.
	 * Low enough that the frame still shows all the realms at once.
	 */
	const hanul = $derived.by(() => {
		if (scope !== 'cosmos' || beginning || !view3d || split < 0.5) return null;
		const { living, dead } = discsAt(split);
		const [lx, ly] = lensPoint(living, dead);
		const at = toMapWorld(lx, ly);
		const [ex] = toMapWorld(lx + living.r, ly);
		const radius = (ex - at[0]) * 0.58;
		return { at, radius, base: lift + radius * 0.76 };
	});

	const godsOn = $derived(gods && !!hanul);

	/** Tops of Tamla's beam and its mirror in 저승, from the layer that draws them. */
	let beamTops = $state.raw<{ living: Vec3; dead: Vec3 | null } | null>(null);
	/** With the gods shown, the beams climb to the sky and the star palaces stand at their tops, level with the sun. */
	const palaceUp = $derived(godsOn && hanul ? hanul.base + hanul.radius * 0.18 : null);
	/** A god's height on the cosmos: small enough that every realm's gods fit in it. */
	const godH = $derived(hanul ? hanul.radius * 0.24 : 0);
	/** The four who rule the four realms stand larger, so they are found first: Sobyul, Daebyul, Hallakgungi and Hannim. */
	const RULER = 1.45;
	/** The gods of one river, sea or mountain of the peninsula stand smaller, so they fit on it together. */
	const LOCAL = 0.68;

	/**
	 * The lights of the 3D cosmos, with Hanul: the sun and the moon, both over 이승 (the
	 * sun to the east, the moon to the west), at Hanul's height. With the gods shown, the
	 * star palaces at the tops of the beams and the arcs from Hanul down to Taebek.
	 */
	const sky = $derived.by(() => {
		if (!hanul) return null;
		setFishEye(fish);
		const { living, dead } = discsAt(split);
		const radius = godH * 0.42;
		const up = hanul.base + hanul.radius * 0.18;
		const [sx, sz] = toMapWorld(living.x + living.r * 0.56, living.y - living.r * 0.4);
		const [mx, mz] = toMapWorld(living.x + living.r * 0.12, living.y - living.r * 0.62);
		const size = godH * 0.95;
		const palaces =
			godsOn && beamTops
				? [
						{ key: 'sobyul', at: [beamTops.living[0], palaceUp ?? beamTops.living[1], beamTops.living[2]] as Vec3, size },
						...(beamTops.dead ? [{ key: 'daebyul', at: [beamTops.dead[0], palaceUp ?? beamTops.dead[1], beamTops.dead[2]] as Vec3, size, dark: true }] : [])
					]
				: [];
		/*
		 * Taebek, where Hwanung came down, and its mirror in 저승: one great arc of light from the one to the
		 * other, bowing up through the Western Heavens, and Hanul sits on top of it, the road the gods take down.
		 */
		const [tx, ty] = cosmosProject(...SKY_AT);
		const from = placed(tx, ty, 0);
		const to = placed(dead.x - (tx - living.x), dead.y + (ty - living.y), 0);
		const via: Vec3 = [hanul.at[0], hanul.base - hanul.radius * 0.06, hanul.at[1]];
		const arcs = godsOn ? [{ from, to, via, width: godH * 0.2 }] : [];
		return { sun: [sx, godsOn ? up - godH * 1.5 : up, sz] as Vec3, moon: [mx, up, mz] as Vec3, radius, palaces, arcs };
	});

	/**
	 * Where each god stands. The named ones keep their own places in the story:
	 * Haemosu on the sun and Ibiga in the sky over 이승, Haewonmek and Kangrim flying the
	 * same way over 저승; Mujangsung at the way from 이승 into the Western Heavens, and
	 * Hyuniong and Taripa at the way into 저승 with Yumla behind them; Hallakgungi on the
	 * flower field; Habek and Yuhwa on the Amnok; the Dragon King half in the East Sea and
	 * the Rabbit King half in the West Sea; Sulmun on Halla, the Lady of the Right View on
	 * Mount Gaya, the three mountain goddesses in Silla; Sobyul in his palace over Tamla
	 * and Daebyul in his, its mirror. In Hanul, Hannim at the middle, Hwanung and his
	 * three sages on the right as we look, the Heaven–Earth King and his three
	 * warriors on the left. The rest stand in rows in their realms.
	 */
	const godSpots = $derived.by((): { spots: GodSpot[]; height: number } | null => {
		if (!godsOn || !hanul || !sky) return null;
		setFishEye(fish);
		const { living, dead } = discsAt(split);
		const height = godH;
		/** World units per sheet unit (Hanul's radius is a share of a disc's). */
		const unit = hanul.radius / (0.58 * living.r);
		const sheet = (world: number) => world / unit;
		const mirror = (x: number, y: number): [number, number] => [dead.x - (x - living.x), dead.y + (y - living.y)];
		const spots: GodSpot[] = [];
		const named = new Set<string>();
		const put = (id: string, at: Vec3, o: { fly?: boolean; scale?: number } = {}) => {
			spots.push({ id, at, ...o });
			named.add(id);
		};
		/** On the ground at a sheet point, offset by world units east and south. */
		const ground = (x: number, y: number, east = 0, south = 0, up = 0) => placed(x + sheet(east), y + sheet(south), up);
		/** At a lon/lat on the living sheet, offset by world units east and south. */
		const at = (lon: number, lat: number, east = 0, south = 0) => ground(...cosmosProject(lon, lat), east, south);
		/** Half sunk in the sea at a lon/lat, as the sea kings stand. */
		const wading = (lon: number, lat: number, east: number, scale = LOCAL): Vec3 => {
			const [x, y] = cosmosProject(lon, lat);
			const [wx, wz] = toMapWorld(x + sheet(east), y);
			return [wx, lift - height * scale * 0.45, wz];
		};
		/** In the air over a sheet point. */
		const air = (x: number, y: number, alt: number): Vec3 => {
			const [wx, wz] = toMapWorld(x, y);
			return [wx, alt, wz];
		};
		const flyAt = lift + hanul.radius * 0.5;

		/* 이승's sky, and its mirror over 저승 */
		/* Haemosu is the sun: he rides it, and with the gods shown it hangs among the star's attendants */
		put('haemosu', [sky.sun[0], sky.sun[1] + sky.radius * 0.9, sky.sun[2]], { fly: true });
		const ibiga: [number, number] = [living.x + living.r * 0.08, living.y + living.r * 0.12];
		put('haewonmek', air(...mirror(...ibiga), lift + height * 0.9), { fly: true });
		const sunXY: [number, number] = [living.x + living.r * 0.56, living.y - living.r * 0.4];
		put('kangrim', air(...mirror(...sunXY), lift + height * 0.9), { fly: true });

		/* the ways between the realms, at the lens's height */
		const [lx, cy] = lensPoint(living, dead);
		const intoHeavens = dead.x + dead.r; // the lens's east lip: 이승 ends here
		const intoDead = living.x - living.r; // the lens's west lip: 저승 begins here
		put('mujangsung', ground(intoHeavens, cy, height * 0.32, height * 0.15));
		put('hyuniong', ground(intoDead, cy, -height * 0.3, -height * 0.22));
		put('taripa', ground(intoDead, cy, -height * 0.3, height * 0.32));
		/* the flower field, down the lens toward its south tip, clear of Hanul's cloud over its middle */
		const { south } = lensTips(living, dead);
		put('hallakgungi', ground(lx + (south[0] - lx) * 0.45, cy + (south[1] - cy) * 0.45), { scale: RULER });

		/* the Amnok, the two seas, and the mountains of the peninsula */
		const local = { scale: LOCAL };
		const h = height * LOCAL;
		put('habek', at(126.1, 41.0, -h * 0.2), local);
		put('yuhwa', at(126.1, 41.0, h * 0.2, h * 0.06), local);
		/*
		 * The sea kings, a little larger than a mountain's god: off the east coast in the East Sea and off the
		 * west coast in the West Sea. At this scale the whole peninsula is narrower than a god, so they stand
		 * off its coasts by a god's width, not at a real sea's middle.
		 */
		put('dragonking', wading(129.6, 37.6, height * 0.75, 0.9), { scale: 0.9 });
		put('rabbitking', wading(125.8, 35.4, -height * 0.55, 0.9), { scale: 0.9 });
		put('sulmun', at(126.53, 33.36, -h * 0.5, h * 0.05), local);
		put('jeonggyeon', at(128.12, 35.8, -h * 0.15), local);
		put('narim', at(129.22, 35.84, -h * 0.05, -h * 0.18), local);
		put('hyulle', at(129.22, 35.84, -h * 0.32, h * 0.16), local);
		put('golhwa', at(129.22, 35.84, h * 0.24, h * 0.16), local);

		/* the star palaces: on the terrace, before the hall's door */
		for (const p of sky.palaces) put(p.key, [p.at[0], p.at[1], p.at[2] + p.size * 0.3], { scale: RULER * 0.85 });

		/*
		 * Each star's three attendants float about his palace in the air: the highest first, then the one
		 * in a vehicle (Haemosu's sun-chariot, Bari's Soul Dragon Boat), then the lowest, nearest the people.
		 * Over 이승: Ibiga, Haemosu (who is the sun, hung among them), Samsin. Over 저승: Yumla, Bari, Gusamsin. They all hang below the star and bob.
		 */
		const attend = (palace: string, [high, mid, low]: (string | null)[]) => {
			const p = sky.palaces.find((q) => q.key === palace);
			if (!p) return;
			const [px, py, pz] = [p.at[0], p.at[1], p.at[2] + p.size * 0.3];
			put(high!, [px - height * 2.2, py - height * 0.8, pz - height * 0.4], { fly: true, scale: RULER * 0.8 });
			if (mid) put(mid, [px + height * 2.2, py - height * 1.5, pz + height * 0.2], { fly: true });
			put(low!, [px - height * 0.2, py - height * 2.6, pz + height * 1.9], { fly: true });
		};
		attend('sobyul', ['ibiga', null, 'samsin']);
		attend('daebyul', ['yumla', 'bari', 'gusamsin']);

		/* everyone else in rows */
		const rows = (ids: readonly string[], cx: number, cy: number, span: number, gap: number, perRow = 5) => {
			const left = ids.filter((id) => !named.has(id));
			const n = left.length;
			const lines = Math.ceil(n / perRow);
			left.forEach((id, i) => {
				const row = Math.floor(i / perRow);
				const inRow = Math.min(perRow, n - row * perRow);
				const col = i - row * perRow;
				const x = cx + (inRow > 1 ? (col / (inRow - 1) - 0.5) * span * (inRow / perRow) : 0);
				const y = cy + (row - (lines - 1) / 2) * gap;
				spots.push({ id, at: placed(x, y, 0) });
			});
		};
		rows(GOD_REALMS.living, living.x + living.r * 0.12, living.y + living.r * 0.35, living.r * 0.9, living.r * 0.32, 4);
		rows(GOD_REALMS.dead, dead.x - dead.r * 0.12, dead.y + dead.r * 0.35, dead.r * 0.9, dead.r * 0.3, 4);
		rows(GOD_REALMS.heavens, lx, cy + living.r * 0.12, 1000, 0, 3);

		/* Hanul: Hannim in the middle; Hwanung and his sages to our right, the Heaven–Earth King and his warriors to our left */
		const R = hanul.radius;
		// a little north of the middle and up on the cloud tops, so the near rim of cloud does not hide them
		const cloud = (dx: number, dz: number): Vec3 => [hanul.at[0] + dx * R, hanul.base + R * 0.05, hanul.at[1] + (dz - 0.14) * R];
		put('hwanin', cloud(0, -0.06), { scale: RULER });
		put('hwanung', cloud(0.27, 0.06));
		put('chunjiwang', cloud(-0.27, 0.06));
		const three = (side: 1 | -1, ids: string[]) =>
			ids.forEach((id, i) => put(id, cloud(side * (0.47 + i * 0.15), -0.1 + i * 0.1)));
		three(1, ['pungbaek', 'usa', 'unsa']);
		three(-1, ['byeorak', 'beongae', 'hwadeok']);
		return { spots, height };
	});

	/**
	 * The Gods view below the cosmos (Samhan, the Ecumene, the World): no Hanul or star
	 * palaces here, only the gods who keep a place on the earth, standing on the real
	 * ground: Habek up the Amnok toward Taebek and his three daughters (Yuhwa, Hwonhwa, Wihwa)
	 * downstream, Ungnyeo on Taebek, the sea kings off the two coasts, Sulmun wading off
	 * Jeju, the Lady of the Right View on Mount Gaya, the three mountain goddesses each
	 * on her own mountain, Talhae on Mt. Toham, and Haemosu flying
	 * in his Five-Dragon Chariot (over Heulseunggol in Samhan, over Buyeo in the wider frames). The wider the frame, the fewer stay, so they do not
	 * pile on one peninsula.
	 */
	const EARTH_GODS: Record<Exclude<CosmosScope, 'cosmos'>, string[]> = {
		samhan: ['haemosu', 'habek', 'yuhwa', 'hwahye', 'wihye', 'ungnyeo', 'dragonking', 'rabbitking', 'sulmun', 'jeonggyeon', 'narim', 'hyulle', 'golhwa', 'talhae'],
		sphere: ['haemosu', 'habek', 'yuhwa', 'ungnyeo', 'dragonking', 'rabbitking', 'sulmun', 'narim'],
		world: ['haemosu', 'dragonking', 'rabbitking', 'habek']
	};
	const earthGods = $derived.by((): { spots: GodSpot[]; height: number } | null => {
		if (!gods || beginning || scope === 'cosmos' || !field) return null;
		setFishEye(fish);
		const keep = new Set(EARTH_GODS[scope]);
		/**
		 * A figure is a share of the frame's width, so it reads the same at each scope; coming in close
		 * it shrinks on the ground (growing a little on screen), so the gods do not bury the sites.
		 */
		const near = (1 / Math.max(1, kit.zoom.k)) ** 0.8;
		const height = fitWidth * (scope === 'samhan' ? 0.075 : scope === 'sphere' ? 0.06 : 0.045) * near;
		/** Sheet units per world unit (`toMapWorld` is 50 to one). */
		const sheet = (world: number) => world * 50;
		const spots: GodSpot[] = [];
		const put = (id: string, at: Vec3 | null, o: { fly?: boolean; scale?: number; quiet?: boolean; exact?: boolean } = {}) => {
			/* a god never stands in a city's streets: on the city's rim instead (fliers keep their height) */
			if (at && keep.has(id)) {
				const { exact, ...rest } = o;
				/* (a god on its mountain's summit stays exactly there) */
				const out = o.fly || exact ? at : clearOfSites(at, height * 0.25);
				spots.push({ id, at: out, ...rest });
			}
		};
		const at = (lon: number, lat: number, east = 0, south = 0, up = 0) => {
			const [x, y] = cosmosProject(lon, lat);
			return placed(x + sheet(east), y + sheet(south), up);
		};
		/** At a place of the map (flat sheet units), offset by world units east and south. */
		const atPlace = (id: string, east = 0, south = 0) => {
			const pl = PLACES[id as keyof typeof PLACES] as Place | undefined;
			if (!pl) return null;
			const [fx, fy] = fishEye(pl.x, pl.y);
			return placed(fx + sheet(east), fy + sheet(south), 0);
		};
		const wading = (lon: number, lat: number, east: number): Vec3 => {
			const [x, y] = cosmosProject(lon, lat);
			const [wx, wz] = toMapWorld(x + sheet(east), y);
			return [wx, lift - height * 0.4, wz];
		};
		const h = height;
		/* the mountain's god emerges from its golden top: the figure's feet a little sunk in the summit (Heewon, 2026-12-10) */
		const top = (lon: number, lat: number): Vec3 => {
			const [sx, sy] = summitAt(lon, lat);
			return placed(sx, sy, 0);
		};
		/*
		 * Haemosu in the Five-Dragon Chariot. In Samhan, Buyeo lies at the frame's top and a god flying over
		 * it is cut off, chariot and all, so here he comes down where the record has the chariot come down:
		 * Heulseunggol (Samguk Yusa, Northern Buyeo: 天帝降于訖升骨城 乘五龍車), read as Jolbon, today's Huanren.
		 * In the wider frames he flies over Buyeo as before.
		 */
		put('haemosu', scope === 'samhan' ? at(125.35, 41.27, 0, 0, h * 1.7) : at(126.5, 43.6, 0, 0, h * 2.4), { fly: true });
		/* the river's father up the Amnok toward its spring on Taebek; his three daughters bathing downstream */
		put('habek', at(127.55, 41.62));
		put('hwahye', at(125.4, 40.4, -h * 0.34, -h * 0.04));
		put('yuhwa', at(125.4, 40.4, 0, h * 0.06));
		put('wihye', at(125.4, 40.4, h * 0.34, -h * 0.02));
		/* the bear woman on the mountain of the descent, a step down its south slope from the summit's name */
		put('ungnyeo', top(128.0775, 42.0063), { quiet: true, exact: true });
		/* in Samhan the seas are wide enough for the kings to stand out in them; farther out, a god's width off the coast */
		const off = scope === 'samhan' ? 0.25 : 0.7;
		put('dragonking', wading(129.9, 37.2, h * off));
		put('rabbitking', wading(125.6, 35.6, -h * off));
		/* the giant who made Jeju, wading off its south-west shore so the island itself stays in view */
		put('sulmun', wading(126.1, 33.22, 0));
		/* Jeonggyeon Moju on Gayasan's summit, Sangwangbong */
		put('jeonggyeon', top(128.1208, 35.8231), { quiet: true, exact: true });
		/*
		 * (Heewon, 2026-12-09: a god on a named mountain needs no name of its own; `quiet` drops it.)
		 * Each of the three goddesses on her own mountain (Samguk Sagi's three great rites: Narim in the
		 * capital, Golhwa at Yeongcheon, Hyeollye toward Cheongdo); on the Ecumene, Narim alone for the three.
		 */
		if (scope === 'samhan') {
			put('narim', top(129.2386, 35.8325), { scale: LOCAL, quiet: true, exact: true });
			put('golhwa', top(128.943, 35.958), { scale: LOCAL, quiet: true, exact: true });
			put('hyulle', top(128.78, 35.68), { scale: LOCAL, quiet: true, exact: true });
		} else put('narim', atPlace('steam_cavern'));
		/* Talhae on Mt. Toham: buried there, he became the mountain's god, the god of the Eastern Peak (Samguk Yusa) */
		put('talhae', top(129.3452, 35.8018), { scale: LOCAL, quiet: true, exact: true });
		return { spots, height };
	});
	const anyGods = $derived(godSpots ?? earthGods);

	/** The large islands that are not a realm of their own, named small in Samhan. */
	const ISLANDS = [
		{ id: 'geoje', en: 'Geoje', ko: '거제도', lon: 128.62, lat: 34.88 },
		{ id: 'jindo', en: 'Jindo', ko: '진도', lon: 126.26, lat: 34.46 },
		{ id: 'ganghwa', en: 'Ganghwa', ko: '강화도', lon: 126.46, lat: 37.7 },
		{ id: 'namhae', en: 'Namhae', ko: '남해도', lon: 127.93, lat: 34.8 },
		{ id: 'wando', en: 'Wando', ko: '완도', lon: 126.74, lat: 34.33 },
		{ id: 'anmyeon', en: 'Anmyeon', ko: '안면도', lon: 126.36, lat: 36.5 },
		{ id: 'dolsan', en: 'Dolsan', ko: '돌산도', lon: 127.77, lat: 34.66 },
		{ id: 'geogeum', en: 'Geogeum', ko: '거금도', lon: 127.18, lat: 34.45 },
		{ id: 'sinan', en: 'Bigeum', ko: '비금도', lon: 125.92, lat: 34.75 },
		{ id: 'tsushima', en: 'Tsushima', ko: '대마도', lon: 129.32, lat: 34.42 }
	];
	const islands = $derived.by(() => {
		if (scope !== 'samhan' || beginning || select || !labels || !nature) return [];
		setFishEye(fish);
		return ISLANDS.map((i) => ({ ...i, at: placed(...cosmosProject(i.lon, i.lat), 0) }));
	});

	/**
	 * The holy sites of the Gods view, at their real places (survey and heritage-register coordinates
	 * where they exist). `en` is the English sense of the name, `rom` the Korean name romanized (kept
	 * for reference; the map's gold pill shows one name, in the reader's language); `rank` 1 also stands on the Ecumene, and a lower rank gives way first when names
	 * would collide. `subs`: the lesser places of a site (a peak, a lake, the members of a group), each
	 * a link to its own page and, where it stands apart, a mark of its own.
	 * Record and legend: the three mountains are the Samguk Sagi's (Hyeollye's place, near Cheongdo, is
	 * the least sure); the wells, the forest, the peaks and the stone are real places with their legends.
	 * The Wood Island fire's exact rock is the chronicle's.
	 */
	type HolySub = { id: string; en: string; ko: string; lon: number; lat: number; mountain?: boolean; wiki?: string };
	type Holy = {
		id: string;
		en: string;
		rom: string;
		ko: string;
		lon: number;
		lat: number;
		icon: string;
		rank: 1 | 2 | 3;
		/** drawn as a peak, not a dot */
		mountain?: boolean;
		wiki?: string;
		flame?: boolean;
		subs?: HolySub[];
	};
	const HOLY: Holy[] = [
		{ id: 'paektu', en: 'Mt. Taebek', rom: 'Taebeksan', ko: '태백산', lon: 128.0775, lat: 42.0063, icon: 'landscape', rank: 1, mountain: true, wiki: 'paektu',
			subs: [{ id: 'heaven_lake', en: 'Heaven Lake', ko: '천지', lon: 128.0567, lat: 41.9917, wiki: 'paektu' }] },
		{ id: 'jolbon', en: 'Five Maidens Mountain', rom: 'Onyeosan', ko: '오녀산', lon: 125.4142, lat: 41.3268, icon: 'landscape', rank: 2, mountain: true, wiki: 'jolbon',
			subs: [{ id: 'holbon_fort', en: 'Jumong’s first fortress', ko: '홀본성', lon: 125.4142, lat: 41.3268, wiki: 'jolbon' }] },
		/* the three goddesses' own mountains, each named where it stands (no group label over them: Heewon, 2026-12-09) */
		{ id: 'mt_narim', en: 'Mt. Narim', rom: 'Narimsan', ko: '나림', lon: 129.2386, lat: 35.8325, icon: 'landscape', rank: 2, mountain: true, wiki: 'narim' },
		{ id: 'mt_golhwa', en: 'Mt. Golhwa', rom: 'Golhwasan', ko: '골화', lon: 128.943, lat: 35.958, icon: 'landscape', rank: 2, mountain: true, wiki: 'golhwa' },
		{ id: 'mt_hyulle', en: 'Mt. Hyullé', rom: 'Hyeollyesan', ko: '혈례', lon: 128.78, lat: 35.68, icon: 'landscape', rank: 2, mountain: true, wiki: 'hyulle' },
		{ id: 'gayasan', en: 'Mt. Gaya', rom: 'Gayasan', ko: '가야산', lon: 128.1208, lat: 35.8231, icon: 'landscape', rank: 2, mountain: true, wiki: 'jeonggyeon' },
		{ id: 'jirisan', en: 'Mt. Jiri', rom: 'Jirisan', ko: '지리산', lon: 127.7306, lat: 35.3369, icon: 'landscape', rank: 2, mountain: true, wiki: 'jirisan',
			subs: [{ id: 'cheonwangbong', en: 'Heavenly King Peak', ko: '천왕봉', lon: 127.7306, lat: 35.3369, mountain: true, wiki: 'cheonwangbong' }] },
		{ id: 'najeong', en: 'Vine Well', rom: 'Najeong', ko: '나정', lon: 129.2125, lat: 35.8158, icon: 'egg', rank: 3, wiki: 'hyukgose' },
		{ id: 'alyoung_well', en: 'Alyoung Well', rom: 'Aryeongjeong', ko: '알영정', lon: 129.213, lat: 35.824, icon: 'water_drop', rank: 3, wiki: 'alyoung_well' },
		{ id: 'gyerim', en: 'Rooster Forest', rom: 'Gyerim', ko: '계림', lon: 129.2192, lat: 35.834, icon: 'forest', rank: 3, wiki: 'alji' },
		{ id: 'tohamsan', en: 'Mt. Toham', rom: 'Tohamsan', ko: '토함산', lon: 129.3452, lat: 35.8018, icon: 'landscape', rank: 2, mountain: true, wiki: 'talhae' },
		{ id: 'yearning_stone', en: 'Yearning Stone', rom: 'Mangbuseok', ko: '망부석', lon: 129.326, lat: 35.659, icon: 'pentagon', rank: 2, wiki: 'yearning_stone' },
		{ id: 'gujibong', en: 'Turtle Peak', rom: 'Gujibong', ko: '구지봉', lon: 128.8771, lat: 35.2386, icon: 'egg', rank: 2, mountain: true, wiki: 'suro' },
		{ id: 'samseonghyeol', en: 'Three Princes’ Well', rom: 'Samseonghyeol', ko: '삼성혈', lon: 126.5293, lat: 33.5047, icon: 'water_drop', rank: 2, wiki: 'samseonghyeol' },
		{ id: 'halla', en: 'Mt. Halla', rom: 'Hallasan', ko: '한라산', lon: 126.5331, lat: 33.3617, icon: 'landscape', rank: 2, mountain: true, wiki: 'halla',
			subs: [{ id: 'baengnokdam', en: 'White Deer Lake', ko: '백록담', lon: 126.5331, lat: 33.3617, wiki: 'halla' }] },
		{ id: 'ilchulbong', en: 'Sunrise Peak', rom: 'Seongsan Ilchulbong', ko: '성산일출봉', lon: 126.9425, lat: 33.4581, icon: 'wb_twilight', rank: 2, mountain: true, wiki: 'ilchulbong' },
		/* Goguryeo's holy cave (Heewon, 2026-12-10): the Book of Wei and the Samguk Sagi place it east of the capital, Gungnae; the exact cave is not known, so the point is a reading */
		{ id: 'gukdong_cave', en: 'Gukdong Great Cave', rom: 'Gukdong Daehyeol', ko: '국동대혈', lon: 126.62, lat: 41.1, icon: 'landscape', rank: 2, wiki: 'gukdong_cave' },
		{ id: 'momal_fire', en: 'Sacred Flame of Momal', rom: 'Momal Seonghwa', ko: '모말성화', lon: 129.33, lat: 34.4, icon: 'local_fire_department', rank: 1, wiki: 'momal-fire', flame: true }
	];
	/** Today's names for the holy places the chronicle calls otherwise (the Modern map's). */
	const TODAY_NAMES: Record<string, { en: string; rom: string; ko: string }> = {
		/* none for the snow mountain: it is Taebek in every view (docs/brain/world/mount-taebek.md) */
	};
	/** Pages the holy sites open: their places' own map names step aside while the Gods view names them. */
	const HOLY_PAGES = new Set(HOLY.flatMap((h) => [h.id, h.wiki ?? '']));
	/** In close enough that a group's members stand apart from it. */
	const closeIn = $derived(kit.zoom.k > 4);
	const holy = $derived.by(() => {
		if (!(sites || modernOn) || beginning || (scope !== 'samhan' && scope !== 'sphere') || !field) return [];
		setFishEye(fish);
		/* the Modern map keeps only the holy places that stand today, under today's names */
		return HOLY.filter((h) => (scope === 'samhan' || h.rank === 1) && !(modernOn && h.flame)).map((h) => ({
			...h,
			...(modernOn ? TODAY_NAMES[h.id] : null),
			at: placed(...cosmosProject(h.lon, h.lat), 0)
		}));
	});
	/** Apart from the site's own point: a mark of its own on the ground, so the site's label leaves it out. */
	const standsApart = (h: { lon: number; lat: number }, s: { lon: number; lat: number }) => Math.hypot(s.lon - h.lon, s.lat - h.lat) > 0.02;
	/** The lesser places of a site that stand apart from its own point (Heaven Lake beside Mt. Taebek's summit), marked where they are; those on the point itself go unnamed, the pill keeps to one name. */
	const holyMarks = $derived.by(() => {
		if (scope !== 'samhan') return [];
		return holy.flatMap((h) =>
			(h.subs ?? [])
				.filter((s) => standsApart(h, s))
				.map((s) => ({ ...s, key: `${h.id}:${s.id}`, at: placed(...cosmosProject(s.lon, s.lat), 0) }))
		);
	});
	/**
	 * The land's own great forms, named on Samhan: the Great Spine (Baekdu-daegan, the range's real name,
	 * though the mountain itself is Mt. Taebek here), the one unbroken watershed from Mt. Taebek to Mt. Jiri,
	 * and the Gaema Plateau, the high cold tableland of the north, home ground of the armoured horse that
	 * took its name. No line is drawn along the Spine: the height wash shows the range itself.
	 */
	/**
	 * Projection for the name layouts (which side of its point a name takes, which names have room):
	 * while the camera moves they re-run at most every LAYOUT_MS, and once more the moment it stops,
	 * instead of on every frame. The names themselves still ride their points every frame; only the
	 * choice of slot lags a beat, which the eye does not catch mid-pan.
	 */
	const LAYOUT_MS = 110;
	let layoutClock = $state(0);
	let layoutAt = 0;
	let layoutTimer: ReturnType<typeof setTimeout> | null = null;
	$effect(() => {
		kit.project([0, 0, 0]);
		const now = performance.now();
		if (layoutTimer) clearTimeout(layoutTimer);
		if (now - layoutAt >= LAYOUT_MS) {
			layoutAt = now;
			untrack(() => layoutClock++);
		}
		/* the trailing run, so the layout matches the camera where it comes to rest */
		layoutTimer = setTimeout(() => {
			layoutTimer = null;
			layoutAt = performance.now();
			layoutClock++;
		}, LAYOUT_MS);
	});
	onDestroy(() => {
		if (layoutTimer) clearTimeout(layoutTimer);
	});
	function layoutProject(at: Vec3): { x: number; y: number; z: number } {
		void layoutClock;
		return untrack(() => kit.project(at));
	}

	/*
	 * Hover and click (Heewon, 2026-12-09): with Names off no label shows at all, but the pointer near any
	 * element names it, and a click opens its wiki profile in the side panel. The hovered element is the
	 * nearest one on screen within a finger's width; its label shows whatever the room and the zoom say.
	 */
	const { renderer, dpr } = useThrelte();
	/*
	 * Panning, turning and zooming (Heewon, 2026-12-10: improve 3D performance by a lot): while the camera
	 * is being moved the canvas draws at one pixel per CSS pixel, and sharpens again a moment after the
	 * hand lets go. On a high-density screen that is a third to a half of the pixels to fill.
	 */
	$effect(() => {
		const el = renderer.domElement;
		let base = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const soften = () => {
			if (!base) base = dpr.current;
			if (base > 1) dpr.set(1);
			clearTimeout(timer);
			timer = setTimeout(() => {
				if (base) dpr.set(base);
				base = 0;
			}, 280);
		};
		const drag = (e: PointerEvent) => {
			if (e.buttons) soften();
		};
		el.addEventListener('pointermove', drag);
		el.addEventListener('wheel', soften, { passive: true });
		return () => {
			clearTimeout(timer);
			if (base) dpr.set(base);
			el.removeEventListener('pointermove', drag);
			el.removeEventListener('wheel', soften);
		};
	});
	let hoverKey = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);
	/** The god under the pointer, from the gods' own layer (their figures are tall, so they test their own). */
	let godHover = $state<string | null>(null);
	let hovOpen: (() => void) | undefined;
	/** Where the hovered element stands (for the mark on the ground) and whether a click opens a wiki profile. */
	let hovAt = $state.raw<Vec3 | null>(null);
	let hovHas = $state(false);
	type Hov = { key: string; at: Vec3; open?: () => void };
	function hoverables(): Hov[] {
		const out: Hov[] = [];
		const wiki = (id: string | undefined | null) => (id && onwiki ? () => onwiki(id) : undefined);
		for (const { p, at } of places) if (p.kind !== 'river') out.push({ key: p.id, at, open: () => openPlace(p) });
		for (const h of hubs) out.push({ key: `hub:${h.id}`, at: over(h.at, 0.3), open: wiki(hubWiki(h.id)) });
		for (const c of crafts) out.push({ key: `craft:${c.id}`, at: over(c.at, 0.35), open: wiki(craftWiki(c.id)) });
		for (const f of farmNames) out.push({ key: `farm:${f.id}`, at: f.at, open: wiki(farmWiki(f.id)) });
		for (const q of ports) out.push({ key: `port:${q.id}`, at: over(q.at, 0.3), open: wiki(q.placeId ?? portWiki(q.id)) });
		for (const f of lineForts) out.push({ key: `lf:${f.id}`, at: f.at });
		for (const t of tombSigns) out.push({ key: `tomb:${t.id}`, at: [t.at[0], t.at[1] + t.r * 0.25, t.at[2]], open: wiki(tombWiki(t.id)) });
		for (const h of holy) out.push({ key: h.id, at: h.at, open: wiki(h.wiki) });
		for (const m of holyMarks) out.push({ key: m.key, at: m.at, open: wiki(m.wiki) });
		for (const q of passes) out.push({ key: `pass:${q.id}`, at: q.pos, open: wiki(q.wiki) });
		/* the clans' floating plaques: the pointer takes the plaque itself, which hangs above its seat */
		if (view3d)
			for (const c of clanPlaques) {
				const unit = fitWidth * 0.0085 * holdK;
				out.push({ key: `clan:${c.key}`, at: [c.at[0], c.at[1] + unit * (2.2 + ([...c.hanja].length + 0.2) / 2), c.at[2]], open: wiki(`seat-${c.key}`) });
			}
		return out;
	}
	function pick(x: number, y: number) {
		let best: Hov | null = null;
		let bd = 26;
		for (const h of hoverables()) {
			const q = kit.project(h.at);
			const d = Math.hypot(q.x - x, q.y - y);
			if (d < bd) (bd = d), (best = h);
		}
		hoverKey = best?.key ?? null;
		hovOpen = best?.open;
		hovHas = !!best?.open;
		hovAt = best?.at ?? null;
	}
	$effect(() => {
		const el = renderer.domElement;
		let raf = 0;
		let down: [number, number] | null = null;
		const move = (e: PointerEvent) => {
			const r = el.getBoundingClientRect();
			const x = e.clientX - r.left;
			const y = e.clientY - r.top;
			pointer = { x, y };
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => pick(x, y));
		};
		const leave = () => {
			pointer = null;
			hoverKey = null;
			hovOpen = undefined;
			hovHas = false;
			hovAt = null;
		};
		const press = (e: PointerEvent) => (down = [e.clientX, e.clientY]);
		const release = (e: PointerEvent) => {
			if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return void (down = null);
			down = null;
			if (godHover && onwiki) onwiki(godHover);
			else hovOpen?.();
		};
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerleave', leave);
		el.addEventListener('pointerdown', press);
		el.addEventListener('pointerup', release);
		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerleave', leave);
			el.removeEventListener('pointerdown', press);
			el.removeEventListener('pointerup', release);
		};
	});
	/* the cursor says what the element is: a hand where a click opens its profile, a question mark where it can only be read, the map's own where nothing is under it */
	$effect(() => {
		const c = godHover || (hoverKey && hovHas) ? 'pointer' : hoverKey ? 'help' : '';
		renderer.domElement.style.cursor = c;
	});
	onDestroy(() => {
		renderer.domElement.style.cursor = '';
	});

	/** The realm's name, for a card's small print. */
	const SIDE_NAME: Record<string, { en: string; ko: string }> = {
		silla: { en: 'Silla', ko: '신라' },
		baekje: { en: 'Baekje', ko: '백제' },
		goguryeo: { en: 'Goguryeo', ko: '고구려' },
		gaya: { en: 'Gaya', ko: '가야' },
		buyeo: { en: 'Buyeo', ko: '부여' },
		dongye: { en: 'Dongye', ko: '동예' },
		tamna: { en: 'Tamna', ko: '탐라' },
		tang: { en: 'Tang', ko: '당' },
		yamato: { en: 'Yamato', ko: '야마토' },
		south: { en: 'the south', ko: '남쪽' }
	};
	const sideName = (side: string) => (SIDE_NAME[side] ? (ko ? SIDE_NAME[side].ko : SIDE_NAME[side].en) : side);
	const yearFmt = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);
	const yearSpan = (a: number, b: number) => (b >= 900 ? `${ko ? '' : 'from '}${yearFmt(a)}${ko ? '부터' : ''}` : `${yearFmt(a)} – ${yearFmt(b)}`);
	/** A note cut at a sentence so it fits a card. */
	const brief = (t: string, n = 250) => {
		if (t.length <= n) return t;
		const cut = t.slice(0, n);
		const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf('” '));
		return dot > 110 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…';
	};
	const sureOf = (v: string | undefined): HoverCard['sure'] => (v === 'record' ? 'record' : v === 'approx' ? 'approx' : v === 'story' || v === 'invention' ? 'story' : undefined);
	const names = (en: string, kr?: string) => (ko ? { title: kr || en, alt: kr ? en : undefined } : { title: en, alt: kr });
	/** The holy sites' one-line stories (the legends are the Samguk Sagi's and Samguk Yusa's; the flame is the chronicle's own). */
	const HOLY_LINES: Record<string, { en: string; ko: string; sure: HoverCard['sure'] }> = {
		paektu: { en: 'The mountain of the descent: Hwanung came down beneath the sandalwood of Mt. Taebek, and from the bear-woman Dangun was born (Samguk Yusa). Heaven Lake fills its crater.', ko: '환웅이 태백산 신단수 아래로 내려왔고, 웅녀에게서 단군이 태어났다 (삼국유사). 천지가 분화구를 채운다.', sure: 'legend' },
		jolbon: { en: 'Jumong’s first fortress, Holbon, on a cliff above the Hun river (Samguk Sagi).', ko: '주몽이 혼강 위 절벽에 세운 첫 성, 홀본 (삼국사기).', sure: 'record' },
		mt_narim: { en: 'One of the three mountains whose goddesses guarded Silla; Narim’s rites were kept in the capital (Samguk Sagi).', ko: '신라를 지킨 세 산신의 산 가운데 하나, 나림 (삼국사기).', sure: 'record' },
		mt_golhwa: { en: 'The second of the three goddesses’ mountains, at Yeongcheon (Samguk Sagi).', ko: '세 여신의 산 가운데 둘째, 영천의 골화 (삼국사기).', sure: 'record' },
		mt_hyulle: { en: 'The third of the three goddesses’ mountains, toward Cheongdo; its place is the least sure.', ko: '세 여신의 산 가운데 셋째, 청도 쪽의 혈례. 위치는 가장 불확실하다.', sure: 'approx' },
		gayasan: { en: 'Jeonggyeon Moju, the mountain’s goddess, bore the founders of two Gaya kingdoms, as the legend goes.', ko: '산신 정견모주가 두 가야 시조를 낳았다는 전설.', sure: 'legend' },
		jirisan: { en: 'Silla’s Southern Peak in the state rites (Samguk Sagi); its top, Cheonwangbong, is 1,915 m.', ko: '국가 제사의 남악 (삼국사기). 최고봉 천왕봉은 1,915m.', sure: 'record' },
		cheonwangbong: { en: 'The Heavenly King Peak, Jirisan’s summit at 1,915 m: the highest ground of the mainland’s south.', ko: '지리산의 정상, 1,915m. 남한 본토에서 가장 높은 곳.', sure: 'standing' },
		najeong: { en: 'Where a white horse knelt over a great egg, and Hyeokgeose came out of it (Samguk Yusa).', ko: '흰 말이 큰 알 앞에 무릎 꿇고, 알에서 혁거세가 나왔다 (삼국유사).', sure: 'legend' },
		alyoung_well: { en: 'The well where a dragon was said to have borne the girl who became Hyeokgeose’s queen.', ko: '용이 왕비가 될 아이를 낳았다는 우물.', sure: 'legend' },
		gyerim: { en: 'The Rooster Forest, where Kim Alji was found in a golden box; Silla took its name for a time.', ko: '금궤에서 김알지가 나온 숲. 신라가 한때 이 이름을 썼다.', sure: 'legend' },
		tohamsan: { en: 'Silla’s Eastern Peak in the state rites, where Talhae is buried, and the hill of Seokguram.', ko: '국가 제사의 동악. 탈해가 묻힌 곳이며 석굴암이 있다.', sure: 'record' },
		yearning_stone: { en: 'The stone of the waiting wife, who watched the sea for her husband in Japan until she turned to stone (Samguk Yusa).', ko: '일본에 간 남편을 기다리다 돌이 된 아내의 돌 (삼국유사).', sure: 'legend' },
		gujibong: { en: 'Turtle Peak, where six golden eggs came down from heaven; the first became Suro, king of Geumgwan Gaya (Samguk Yusa).', ko: '하늘에서 금빛 알 여섯이 내려오고, 첫째가 금관가야의 수로왕이 되었다 (삼국유사).', sure: 'legend' },
		samseonghyeol: { en: 'The three pits from which Go, Yang and Bu rose out of the earth: the founders of Tamna.', ko: '고, 양, 부 세 사람이 솟아났다는 구멍, 탐라의 시조.', sure: 'legend' },
		halla: { en: 'Jeju’s mountain, with White Deer Lake in its crater; Sulmun, the giant who made the island, is its legend.', ko: '정상에 백록담이 있는 제주의 산. 섬을 만든 설문대의 전설이 있다.', sure: 'legend' },
		ilchulbong: { en: 'Sunrise Peak: a tuff cone left by an undersea eruption, rising straight from the sea on Jeju’s east shore.', ko: '제주 동쪽 바다에서 곧게 솟은 응회구, 일출봉.', sure: 'standing' },
		gukdong_cave: { en: 'The great cave east of the capital where Goguryeo brought out the Suhyeol god each tenth month, at the Dongmaeng feast (Book of Wei; Samguk Sagi). Where the cave lay is not known: this is a reading.', ko: '고구려가 매년 10월 동맹 제사에 수신을 맞이해 모신 도읍 동쪽의 큰 굴 (위서·삼국사기). 정확한 위치는 알려져 있지 않다. 이 자리는 하나의 해석이다.', sure: 'approx' },
		momal_fire: { en: 'The Sacred Flame of Momal, the chronicle’s own place; its rock is invented.', ko: '모말의 성화. 이야기가 만든 장소다.', sure: 'story' }
	};
	const hoverCard = $derived.by((): HoverCard | null => {
		const k = hoverKey;
		if (!k || godHover) return null;
		const opens = hovHas;
		const hub = k.startsWith('hub:') ? hubs.find((x) => `hub:${x.id}` === k) : undefined;
		if (hub) {
			const r = RESOURCE[hub.kind];
			return { ...names(hub.en, hub.ko), sub: `${ko ? r.ko : r.en} · ${ko ? '자원지' : 'resource source'}${hub.signature ? ' ★' : ''}`, sure: sureOf(hub.sure), color: r.color, body: brief(hub.note), foot: `${ko ? '산물' : 'Goods'}: ${ko ? r.goods.ko : r.goods.en} · ${sideName(hub.side)} · ${yearSpan(hub.from, hub.to)}`, opens };
		}
		const craft = k.startsWith('craft:') ? crafts.find((x) => `craft:${x.id}` === k) : undefined;
		if (craft) return { ...names(craft.en, craft.ko), sub: ko ? '공방 · 왕실 작업장' : 'Crafting hub · royal workshop', sure: sureOf(craft.sure), color: craft.color, body: brief(craft.note), foot: `${ko ? '만든 것' : 'Made here'}: ${ko ? craft.makes.ko : craft.makes.en} · ${yearSpan(craft.from, craft.to)}`, opens };
		const farm = k.startsWith('farm:') ? farmNames.find((x) => `farm:${x.id}` === k) : undefined;
		if (farm) return { ...names(farm.en, farm.ko), sub: farm.great ? (ko ? '큰 평야 · 농경지' : 'Great plain · farmland') : ko ? '농경지' : 'Farmland', color: '#8cb85c', body: brief(farm.note), foot: `${sideName(farm.side)} · ${yearSpan(farm.from, farm.to)}`, opens };
		const port = k.startsWith('port:') ? ports.find((x) => `port:${x.id}` === k) : undefined;
		if (port) return { ...names(port.en, port.ko), sub: port.rank === 1 ? (ko ? '큰 항구' : 'Great harbour') : port.rank === 2 ? (ko ? '항구' : 'Harbour') : ko ? '포구' : 'Landing', sure: sureOf(port.sure), color: port.color, body: brief(port.note), foot: `${sideName(port.side)} · ${yearSpan(port.from, port.to)}`, opens };
		const lf = k.startsWith('lf:') ? lineForts.find((x) => `lf:${x.id}` === k) : undefined;
		if (lf) return { ...names(lf.en, lf.ko), sub: ko ? '방어선의 성' : 'Fort on a defence line', sure: sureOf(lf.sure), color: lf.color, body: brief(lf.note), opens };
		const pass = k.startsWith('pass:') ? passes.find((x) => `pass:${x.id}` === k) : undefined;
		if (pass) return { ...names(pass.en, pass.ko), sub: ko ? '요충지' : 'Strategic ground', sure: sureOf(pass.sure), body: brief(pass.note), foot: pass.warned ? `${ko ? '경고' : 'Warned'}: ${pass.warned}` : undefined, opens };
		const clan = k.startsWith('clan:') ? clanPlaques.find((x) => `clan:${x.key}` === k) : undefined;
		if (clan) return { ...names(clan.en, clan.ko), sub: `${clan.hanja} · ${ko ? '큰 집안의 터' : 'Great house'} · ${ko ? polityName(clan.polity as PolityId, settled).korean : polityName(clan.polity as PolityId, settled).label}`, sure: sureOf(clan.sure), color: clan.color, body: brief(clan.title), opens };
		const mark = holyMarks.find((x) => x.key === k);
		if (mark) {
			const line = HOLY_LINES[mark.id] ?? HOLY_LINES[mark.wiki ?? ''];
			return { ...names(mark.en, mark.ko), sub: ko ? '성지의 한 곳' : 'Part of a holy site', color: '#f2b632', sure: line?.sure, body: line ? (ko ? line.ko : line.en) : undefined, opens };
		}
		const site = holy.find((x) => x.id === k);
		if (site) {
			const line = HOLY_LINES[site.id];
			return { ...names(site.en, site.ko), sub: site.mountain ? (ko ? '성스러운 산' : 'Holy mountain') : site.flame ? (ko ? '성화' : 'Sacred flame') : ko ? '성지' : 'Holy site', color: '#f2b632', sure: line?.sure, body: line ? (ko ? line.ko : line.en) : undefined, opens };
		}
		const pl = places.find((x) => x.p.id === k);
		if (pl) return { ...names(pl.p.name, pl.p.korean), sub: `${pl.p.kind} · ${sideName(pl.p.side)}`, body: brief(pl.p.blurb), opens };
		return null;
	});

	/* the search's pick: project the point as the view now stands and ask the stage to centre it, then once more when the camera has arrived (a tilted 3D view is not linear) */
	let seekDone = 0;
	$effect(() => {
		const q = seek;
		if (!q || q.n === seekDone || !_onzoomto) return;
		seekDone = q.n;
		const go = (k: number) =>
			untrack(() => {
				const at = q.lon != null && q.lat != null ? geoAt(q.lon, q.lat, 0) : lifted(q.x ?? 0, q.y ?? 0, 0);
				const p = kit.project(at);
				const { width, height } = kit.size;
				if (!width || !height) return;
				_onzoomto!((p.x / width) * 2 - 1, -((p.y / height) * 2 - 1), k, true);
			});
		go(q.k);
		/* once the camera has glided in (it lags the stage's target), measure again and correct the last of it */
		let tries = 0;
		let last = -1;
		const t = setInterval(() => {
			const k = untrack(() => kit.zoom.k);
			if ((Math.abs(k - q.k) < q.k * 0.004 && Math.abs(k - last) < q.k * 0.001) || ++tries > 25) {
				clearInterval(t);
				if (tries <= 25) go(q.k);
			}
			last = k;
		}, 160);
		return () => clearInterval(t);
	});

	const LANDFORMS = [
		{ id: 'great_spine', en: 'The Great Spine', rom: 'Baekdu-daegan', ko: '백두대간', lon: 128.62, lat: 37.62 },
		{ id: 'gaema_plateau', en: 'Gaema Plateau', rom: 'Gaema-gowon', ko: '개마고원', lon: 127.95, lat: 40.95 },
		/* the land's other great features, each where the survey puts it */
		{ id: 'heaven_lake', en: 'Heaven Lake', rom: 'Cheonji', ko: '천지', lon: 128.06, lat: 42.0 },
		{ id: 'sobaek_range', en: 'Sobaek Range', rom: 'Sobaek-sanmaek', ko: '소백산맥', lon: 128.05, lat: 36.55 },
		{ id: 'nangnim_range', en: 'Nangnim Range', rom: 'Nangnim-sanmaek', ko: '낭림산맥', lon: 126.85, lat: 40.25 },
		{ id: 'liaodong_plain', en: 'Liaodong Plain', rom: 'Yodong-pyeongya', ko: '요동평야', lon: 122.75, lat: 41.6 },
		{ id: 'honam_plain', en: 'Honam Plain', rom: 'Honam-pyeongya', ko: '호남평야', lon: 126.85, lat: 35.8 }
	];
	const landforms = $derived.by(() => {
		if (scope !== 'samhan' || !labels || !nature || beginning || select) return [];
		setFishEye(fish);
		return LANDFORMS.map((l) => ({ ...l, at: placed(...cosmosProject(l.lon, l.lat), fitWidth * 0.004) }));
	});

	/**
	 * Only the famous woods are named (Heewon, 2026-12-10: "no need to label all the woods, only the important
	 * ones and eliminate the title woods"): Gyerim, the grove of the Kim line's birth; Sinyurim; Taebek's Sea of
	 * Trees; Damyang's bamboo. The rest stand as trees with no name.
	 */
	const FAMOUS_WOODS = new Set(['gyerim', 'sinyurim', 'sea_of_trees', 'damyang_bamboo']);
	const plainWood = (n: string) => n.replace(/\s+(woods|forests?|pines)$/i, '').replace(/\s*숲$/, '');
	/** The named woods' names, with Natural on: Gyerim and the rest that stand as trees in 3D. */
	const woodNames = $derived.by(() => {
		if (scope !== 'samhan' || !labels || !nature || beginning || select) return [];
		setFishEye(fish);
		return WOODS.filter((w) => FAMOUS_WOODS.has(w.id)).map((w) => ({ ...w, en: plainWood(w.en), ko: plainWood(w.ko), at: placed(...cosmosProject(w.lon, w.lat), fitWidth * 0.004) }));
	});

	/** The fire's height: a little under a god's. */
	const flameH = $derived(anyGods ? anyGods.height * 0.8 : 0);

	/**
	 * Names that never sit on one another: each holy site's name tries above its point, then below,
	 * right, left and the corners, and takes the first spot clear of the names already set and of the
	 * gods' names; one with no clear spot waits until the view comes closer. Higher rank goes first,
	 * then the islands. Sizes are the labels' own, estimated from their text.
	 */
	type Slot = { dx: number; dy: number };
	/** Where the gods' names stand on screen, as their own layout set them. */
	let godNames = $state<{ x0: number; y0: number; x1: number; y1: number }[]>([]);
	/** Last frame's spots: a name keeps its side of its point while that side stays clear. */
	let lastSpots = new Map<string, Slot>();
	const nameSpots = $derived.by(() => {
		const out = new Map<string, Slot>();
		const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
		if (!holy.length && !islands.length && !landforms.length && !woodNames.length) {
			lastSpots = out;
			return { slots: out, boxes };
		}
		const W = kit.size.width;
		const H = kit.size.height;
		const clear = (b: (typeof boxes)[number]) => !boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
		/* each god's figure, foot to head, and the name over it */
		for (const g of earthGods?.spots ?? []) {
			const tall = earthGods!.height * (g.scale ?? 1) * 1.04;
			const foot = layoutProject(g.at);
			const head = layoutProject([g.at[0], g.at[1] + tall, g.at[2]]);
			const half = Math.max(8, Math.abs(foot.y - head.y) * 0.28);
			boxes.push({ x0: foot.x - half, y0: Math.min(foot.y, head.y), x1: foot.x + half, y1: Math.max(foot.y, head.y) });
		}
		/* the gods' names, where their own layout set them, and the nations' names, which go first */
		for (const b of godNames) boxes.push({ x0: b.x0 - 4, y0: b.y0 - 2, x1: b.x1 + 4, y1: b.y1 + 2 });
		for (const b of realmNudge.boxes) boxes.push(b);
		/*
		 * The towns' and peaks' names and the inner divisions' names hold their ground too: a range, a plateau
		 * or an island steps off them (Heaven Lake beside Mt. Taebek, the Nangnim Range clear of Central),
		 * and with no clear side it waits until the view comes closer.
		 */
		if (labels && (landforms.length || islands.length)) {
			for (const { p, at, name } of places) {
				if (p.kind === 'river' || !showPlace(scope, span, seatIn(p.id))) continue;
				const q = layoutProject(at);
				const w = name.length * 6.2 + 16;
				boxes.push({ x0: q.x - w / 2, y0: q.y - 18, x1: q.x + w / 2, y1: q.y + 4 });
			}
			if (districtsOn)
				for (const t of districts) {
					const q = layoutProject(t.at);
					const w = t.clan ? 16 : (ko ? t.ko : t.en).length * 6.4 + 8;
					const h = t.clan ? t.hanja.length * 15 + 6 : 16;
					boxes.push({ x0: q.x - w / 2, y0: q.y - h / 2, x1: q.x + w / 2, y1: q.y + h / 2 });
				}
		}
		const set =(id: string, x: number, y: number, w: number, h: number, lift: boolean, must = false) => {
			if (x < -w || y < -h || x > W + w || y > H + h) return;
			const gap = 5;
			const tries: Slot[] = [
				{ dx: 0, dy: -(h / 2 + gap) },
				{ dx: 0, dy: h / 2 + gap },
				{ dx: w / 2 + gap * 1.6, dy: 0 },
				{ dx: -(w / 2 + gap * 1.6), dy: 0 },
				{ dx: w / 2, dy: -(h / 2 + gap) },
				{ dx: -w / 2, dy: -(h / 2 + gap) },
				{ dx: w / 2, dy: h / 2 + gap },
				{ dx: -w / 2, dy: h / 2 + gap }
			];
			/*
			 * No step farther out: a pill pushed two widths off its point reads as the next mountain's
			 * (Heewon, 2026-12-09: the labels were a mess). With no clear side beside its point it waits for
			 * a closer view; only the great sites (must) are placed regardless.
			 */
			/* the spot it had last frame first, so a name holds still while the view moves */
			const prev = lastSpots.get(id);
			const order = lift ? tries : [{ dx: 0, dy: 0 }, ...tries];
			const boxAt = (t: Slot) => ({ x0: x + t.dx - w / 2, y0: y + t.dy - h / 2, x1: x + t.dx + w / 2, y1: y + t.dy + h / 2 });
			for (const t of prev ? [prev, ...order] : order) {
				const b = boxAt(t);
				if (!clear(b)) continue;
				boxes.push(b);
				out.set(id, t);
				return;
			}
			if (!must) return;
			/* the great sites always keep their name: on the spot that covers the least of the others, farther out too */
			const crowd = (b: (typeof boxes)[number]) =>
				boxes.reduce((n, o) => n + Math.max(0, Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0)) * Math.max(0, Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0)), 0);
			const far = tries.slice(0, 8).map((t) => ({ dx: t.dx * 1.8, dy: t.dy * 1.8 }));
			let best = tries[0];
			let least = Infinity;
			for (const t of [...tries, ...far]) {
				const c = crowd(boxAt(t)) + Math.hypot(t.dx, t.dy) * 2;
				if (c < least) {
					least = c;
					best = t;
				}
			}
			boxes.push(boxAt(best));
			out.set(id, best);
		};
		const em = 10;
		/* a holy place's gold pill: one line, its name in the reader's language and its mark */
		for (const h of [...holy].sort((a, b) => a.rank - b.rank)) {
			const p = layoutProject(h.at);
			set(h.id, p.x, p.y, (ko ? h.ko : h.en).length * em * 0.6 + em * 2.4, em * 1.7, true, h.rank === 1);
		}
		for (const m of holyMarks) {
			const p = layoutProject(m.at);
			set(m.key, p.x, p.y, (ko ? m.ko : m.en).length * em * 0.55 + 8, em * 1.4, true);
		}
		/* the land's great forms: a broad name that steps off its line rather than sit on a god */
		for (const l of landforms) {
			const p = layoutProject(l.at);
			set(l.id, p.x, p.y, (ko ? l.ko : l.en).length * em * 0.72 + 10, em * 1.5, false);
		}
		for (const w of woodNames) {
			const p = layoutProject(w.at);
			set(`wood:${w.id}`, p.x, p.y, (ko ? w.ko : w.en).length * em * 0.62 + 18, em * 1.5, false);
		}
		for (const i of islands) {
			const p = layoutProject(i.at);
			set(i.id, p.x, p.y, (ko ? i.ko : i.en).length * em * 0.6 + 8, em * 1.4, false);
		}
		lastSpots = out;
		return { slots: out, boxes };
	});

	/**
	 * Reframe when the scope, the relief, or the loaded ground changes.
	 * A fish-eye change warps the sheet under the camera and leaves the turn, tilt and zoom.
	 */
	let framed = '';
	$effect(() => {
		setFishEye(fish);
		const key = `${scope}|${terrain ? 1 : 0}|${field ? 1 : 0}|${gaze}|${view3d ? 1 : 0}|${beginning ? 1 : 0}`;
		if (framed === key) return;
		framed = key;
		const fit = cameraBox(scope, beginning);
		/**
		 * Samhan's window runs from Buyeo Fortress to Tamla. The nav sits on the
		 * top of that frame and the timeline on the bottom, so the camera keeps
		 * a clear band: a little north, more south.
		 */
		const viewFit =
			scope === 'samhan' && !beginning
				? (() => {
						const top = 0.09;
						const bottom = 0.2;
						const extraH = fit.h * ((top + bottom) / (1 - top - bottom));
						const extraW = fit.w * 0.04;
						return {
							x: fit.x - extraW / 2,
							y: fit.y - extraH * (top / (top + bottom)),
							w: fit.w + extraW,
							h: fit.h + extraH
						};
					})()
				: fit;
		const [x0, z0] = toMapWorld(viewFit.x, viewFit.y);
		const [x1, z1] = toMapWorld(viewFit.x + viewFit.w, viewFit.y + viewFit.h);
		const top = lift + Math.max(field?.maxH ?? 0, pangaea?.maxH ?? 0);
		const peak = scope === 'samhan' && !beginning ? top : Math.max(top, lift + SKY_HEIGHT[scope] * 0.6);
		const posed = view3d && !beginning && gaze !== 'above' ? (gazesFor(scope).find((g) => g.id === gaze) ?? null) : null;
		const overhead = { az: 0, el: 1.45 };
		const view = !view3d ? overhead : (posed ?? SCOPE_VIEW[scope]);
		/**
		 * Hanul floats over the lens. The fit box is a box, so its top runs over the
		 * whole sheet; lower it to the height whose far corner lands where the
		 * drum's crown does, so the frame grows only as much as Hanul needs.
		 */
		let roof = peak;
		if (hanul && !posed) {
			const crown = hanul.base + hanul.radius * 0.3;
			const back = Math.min(z0, z1);
			const tan = Math.tan(view.el);
			roof = Math.max(peak, crown - (hanul.at[1] - hanul.radius - back) * tan);
		}
		kit.fit({ min: [x0, lift, z0], max: [x1, roof, z1] }, view);
	});

	/* —————————————— labels —————————————— */

	const inSheet = (x: number, y: number) =>
		x >= MAP_TERRAIN.x && x <= MAP_TERRAIN.x + MAP_TERRAIN.w && y >= MAP_TERRAIN.y && y <= MAP_TERRAIN.y + MAP_TERRAIN.h;
	/** A fish-eyed sheet point on the ground, `up` above it. */
	const placed = (x: number, y: number, up: number): Vec3 => {
		const [wx, wz] = toMapWorld(x, y);
		return [wx, lift + groundAt(x, y) + up, wz];
	};
	/**
	 * Height of the ground drawn at a sheet point: the close patch where it covers (inside its eased rim,
	 * since a close view squashes its relief), else the wide field.
	 */
	function groundAt(x: number, y: number): number {
		const f = inset;
		if (f && scrollOn) {
			const on = scrollLand ? scrollHeight(scrollLand, ...unfishFast(x, y)) : null;
			if (on !== null) return on;
			const u = (x - f.box.x) / f.box.w;
			const v = (y - f.box.y) / f.box.h;
			return u > 0 && u < 1 && v > 0 && v < 1 ? heightAt(f, x, y) : 0;
		}
		if (f && closeAlpha > 0.5) {
			const u = (x - f.box.x) / f.box.w;
			const v = (y - f.box.y) / f.box.h;
			if (u > 0.2 && u < 0.8 && v > 0.2 && v < 0.8) return heightAt(f, x, y);
		}
		return field ? heightAt(field, x, y) : 0;
	}
	/** A flat sheet point (the peninsula's places and realms) on the ground. */
	const lifted = (x: number, y: number, up: number): Vec3 => {
		setFishEye(fish);
		const [fx, fy] = fishEye(x, y);
		return placed(fx, fy, up);
	};

	/** Dark or light letters, whichever reads on a nation's own colour. */
	function inkOn(hex: string): string {
		const m = /^#?([0-9a-f]{6})$/i.exec(hex);
		if (!m) return '#fff';
		const n = parseInt(m[1], 16);
		const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
		return l > 0.62 ? '#1a140c' : '#fffaf0';
	}
	const realms = $derived(
		realmsAt(settled, holdingsAt(settled), detail)
			.filter((r) => r.x >= 0 && r.x <= 1080 && r.y >= 80 && r.y <= 1020)
			.filter((r) => scope === 'samhan' || r.polity !== 'china' || r.minor)
			.map((r) => ({
				...r,
				at: lifted(r.x, r.y, fitWidth * 0.01),
				flag: r.minor ? null : polityBanner(r.polity, settled).src
			}))
	);
	/** A Gaya statelet named on the map as a nation: its seat's own name would only repeat it. */
	const stateletNames = $derived(new Set(realms.filter((r) => r.statelet).flatMap((r) => [r.label, r.korean])));
	/**
	 * A city's own sites (Sabi's cliff and landing, Surabol's palace and fortress) stand at their surveyed
	 * places and wait for a close view; from afar the city's one mark speaks for them.
	 */
	const SUB_K = 5;
	const subsOn = $derived(view3d && kit.zoom.k > SUB_K);
	/** The map's marks plus the places drawn only by a layer or a close view (Gudeurae, the Tang harbours). */
	/** A capital or one of late Goguryeo's second capitals (Gungnae, Hanseong): shown as early as the capitals. */
	const seatIn = (id: string) => capitalIn(id, year) || secondCapitalIn(id, year);
	const MARK_POOL = [...MAP_MARKERS, ...Object.values(PLACES).filter((p) => p.offMap && p.kind !== 'room' && p.id in PLACE_GEO && (SUB_SITE_IDS.has(p.id) || PORT_IDS.has(p.id) || FORT_IDS.has(p.id) || p.kind === 'river'))];
	/** What a place's mark looks like: a triangle for a mountain, a castle for a fortress, an anchor for a port. */
	type Mark = 'city' | 'mountain' | 'fort' | 'port' | 'site' | 'river';
	/** A fort's label drops the word: the icon already says it (Heewon, 2026-12-09). */
	const unFort = (n: string) => n.replace(/\s+(Fortress|Fort)$/i, '').replace(/^(Fortress|Fort) of\s+/i, '');
	function markOf(p: Place): Mark {
		if (p.kind === 'river') return 'river';
		if (FORT_IDS.has(p.id)) return 'fort';
		if (PORT_IDS.has(p.id) || p.kind === 'harbor') return 'port';
		if (p.kind === 'mountain') return 'mountain';
		if (p.kind === 'building' || p.kind === 'cave') return 'site';
		return 'city';
	}
	/** A surveyed point on the ground: places with a known site stand there, not on the hand-drawn sheet's dot. */
	const geoAt = (lon: number, lat: number, up: number): Vec3 => {
		setFishEye(fish);
		return placed(...cosmosProject(lon, lat), up);
	};
	const places = $derived(
		MARK_POOL.filter((p) => {
			const sub = SUB_SITE_IDS.has(p.id);
			if (sub && !subsOn) return false;
			/* the Military layer marks this one as a strategic place already */
			if (military?.passes && STRATEGIC_PLACE_IDS.has(p.id)) return false;
			const layered = (!!military?.forts && FORT_IDS.has(p.id)) || (!!economic?.ports && PORT_IDS.has(p.id));
			if (!layered && !kinds.includes(p.kind) && !(sub && (cities || nature))) return false;
			return (
				(p.offMap || inSheet(p.x, p.y)) &&
				standsIn(p, slowYear) &&
				!(select && p.id in PLACE_STAGE) &&
				!(nations && labels && stateletsOn && (stateletNames.has(p.name) || (p.korean != null && stateletNames.has(p.korean)))) &&
				!(holy.length > 0 && HOLY_PAGES.has(p.id)) &&
				/* the Economic layer's ports carry their own chip */
				!(economic?.ports && PORT_BY_PLACE.has(p.id))
			);
		}).map((p) => {
			const geo = PLACE_GEO[p.id];
			return {
				p,
				at: geo && !pillIds.has(p.id) ? geoAt(geo.at[0], geo.at[1], fitWidth * 0.002) : lifted(p.x, p.y, fitWidth * 0.002),
				name: ko ? (p.korean ?? p.name) : mapLabel(p),
				mark: markOf(p),
				rank: FORT_RANK[p.id]?.rank ?? 3,
				note: FORT_RANK[p.id]?.note ?? PLACE_GEO[p.id]?.note
			};
		})
	);

	/**
	 * Which names lead. With the Military, Economic or Mythical layer on, that layer's names come
	 * forward and the plain towns and peaks step back (smaller, fainter), so the eye goes first to
	 * what the reader asked to see. Capitals never step back.
	 */
	const focus = $derived(!!(military?.forts || military?.passes || economic?.ports || gods || sites));
	function stepsBack(mark: string, capital: boolean): boolean {
		if (!focus || capital) return false;
		if (mark === 'fort' && military?.forts) return false;
		if (mark === 'port' && economic?.ports) return false;
		return true;
	}

	/* —— the Military layer: the passes and the Western Wall; the Economic layer: the sea roads —— */
	const passes = $derived.by(() => {
		if (!military?.passes || beginning || select) return [];
		return PASSES.filter((q) => slowYear >= (q.from ?? -9999) && slowYear <= (q.to ?? 9999)).map((q) => ({
			...q,
			pos: geoAt(q.at[0], q.at[1], fitWidth * 0.002),
			title: [q.note, q.warned ? `Warned: ${q.warned}` : '', q.sure === 'approx' ? 'Where it stood is argued; this is the leading reading.' : ''].filter(Boolean).join('\n\n')
		}));
	});
	/** Points along a lon/lat line on the ground (or on the sea), every sheet unit or so. */
	function alongGround(line: [number, number][], up: number, sea: boolean): Vec3[] {
		setFishEye(fish);
		const out: Vec3[] = [];
		const pts = line.map(([lon, lat]) => cosmosProject(lon, lat));
		for (let i = 0; i < pts.length - 1; i++) {
			const [ax, ay] = pts[i];
			const [bx, by] = pts[i + 1];
			const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.2));
			for (let k = 0; k < n; k++) {
				const x = ax + ((bx - ax) * k) / n;
				const y = ay + ((by - ay) * k) / n;
				const [wx, wz] = toMapWorld(x, y);
				const g = groundAt(x, y);
				out.push([wx, lift + (sea ? Math.max(0, g) : g) + up, wz]);
			}
		}
		const [lx, ly] = pts[pts.length - 1];
		const [wx, wz] = toMapWorld(lx, ly);
		const g = groundAt(lx, ly);
		out.push([wx, lift + (sea ? Math.max(0, g) : g) + up, wz]);
		return out;
	}
	/** The wall stands from 631, when Yeongnyu ordered it, and falls with Goguryeo. */
	const wall = $derived.by(() => {
		if (!military?.walls || beginning || select || slowYear < 631 || slowYear > 668) return null;
		void closeOn;
		const pts = alongGround(WESTERN_WALL.line, fitWidth * 0.0016, false);
		return { pts, label: pts[Math.floor(pts.length * 0.42)] };
	});
	/** The ground under a thing that stands on it: the higher of the wide field and the close relief, never under the sea. */
	const standOn = (wx: number, wz: number) => {
		const [x, y] = fromMapWorld(wx, wz);
		return lift + Math.max(0, field ? heightAt(field, x, y) : 0, groundAt(x, y));
	};
	/** The 3D layers stand on the peninsula and the Ecumene in 3D, never under the stage picker or the beginning. */
	const layersOn = $derived(!beginning && !select && !!field && (scope === 'samhan' || scope === 'sphere'));
	/** A sign's size on the ground: a share of the frame, shrinking on the ground as the view comes in (growing a little on screen). */
	const nearK = $derived((1 / Math.max(1, kit.zoom.k)) ** 0.75);
	/**
	 * The things that stand on the map (ships, trees, towns, forts, ports and hubs, the clans' plaques,
	 * the population's figures) are sized to the land, not the screen (`sceneSize` in mapLod.ts): the
	 * whole peninsula shows them small, a close view large. `holdStep` moves in eighths of a doubling,
	 * for what is costly to lay again.
	 */
	const holdK = $derived(sceneSize(kit.zoom.k));
	const holdStep = $derived(sceneSizeStep(kit.zoom.k));

	/**
	 * The Military layer's fortresses as small castles, each flying its holder's colour this year,
	 * the forts a war turned on largest. Where the record has the site, on the site.
	 */
	const forts = $derived.by(() => {
		if (!layersOn || !military?.forts) return [];
		void closeOn;
		setFishEye(fish);
		return MARK_POOL.filter((p) => FORT_IDS.has(p.id) && standsIn(p, slowYear) && (p.offMap || inSheet(p.x, p.y))).map((p) => {
			const geo = PLACE_GEO[p.id];
			const [sx, sy] = geo ? cosmosProject(geo.at[0], geo.at[1]) : fishEye(p.x, p.y);
			const [wx, wz] = toMapWorld(sx, sy);
			const hold = placeHolding(p.x, p.y, settled);
			const color = hold?.polity ? mapColor(hold.polity, 'near') : '#d8d0c0';
			return { id: p.id, at: [wx, untrack(() => standOn(wx, wz)), wz] as Vec3, rank: FORT_RANK[p.id]?.rank ?? 3, color };
		});
	});
	/**
	 * The Military layer's lines of defence: each kingdom's fronts of forts, outer to inner, and the last
	 * ring round its capital, in the kingdom's colour, the outer lines boldest.
	 */
	const defences = $derived.by(() => {
		if (!layersOn || !military?.lines) return [];
		void closeOn;
		setFishEye(fish);
		return DEFENCE_LINES.filter((d) => slowYear >= d.from && slowYear <= d.to).map((d) => {
			const color = DEFENCE_COLOR[d.side];
			/*
			 * The line as the timeline has it: where its kingdom holds the ground, glass (lower over a range,
			 * where the range is the wall); where an enemy has taken it, or the kingdom never held it in this
			 * age, a gap: the breach shows as the line missing, with no sign to say so. A frontier line
			 * (drawn: false) is not drawn at all; the border walls stand there, and only its forts show.
			 */
			const state = defenceStateAt(d, slowYear);
			const runs: Vec3[][] = [];
			const range: boolean[][] = [];
			if (d.drawn !== false)
				for (const st of state.stretches) {
					if (st.lost) continue;
					const run: Vec3[] = [];
					const low: boolean[] = [];
					for (let i = 0; i < st.pts.length - 1; i++) {
						alongGround([st.pts[i], st.pts[i + 1]], 0, false).forEach((p, k) => {
							if (k === 0 && run.length) return;
							run.push(p);
							low.push(st.range[i]);
						});
					}
					if (run.length > 1) (runs.push(run), range.push(low));
				}
			const held = runs.flat();
			const at = held[Math.min(held.length - 1, Math.floor(held.length * (d.kind === 'ring' ? 0.25 : 0.5)))] ?? null;
			/* each fort flies its holder's colour: a fort the enemy took is his */
			const forts = (d.forts ?? []).map((f) => {
				const holder = holderOfPoint(...project(f.at[0], f.at[1]), slowYear);
				const color = holder && holder !== d.side ? lineColor(holder) : DEFENCE_COLOR[d.side];
				return { ...f, id: `${d.id}:${f.en}`, pos: geoAt(f.at[0], f.at[1], 0), color };
			});
			return { ...d, runs, range, forts, at: at ? ([at[0], at[1] + fitWidth * 0.004, at[2]] as Vec3) : null, color };
		});
	});
	/** A captor's colour on the lines: the three kingdoms' own, any other its map colour. */
	const lineColor = (p: string) => (p in DEFENCE_COLOR ? DEFENCE_COLOR[p as keyof typeof DEFENCE_COLOR] : mapColor(p as PolityId));
	/** The forts a defence line names that the place list does not carry: small castles in the line's colour. */
	const lineForts = $derived(
		military?.forts
			? defences.flatMap((d) =>
					d.forts.map((f) => {
						const [wx, , wz] = f.pos;
						return { id: f.id, at: [wx, untrack(() => standOn(wx, wz)), wz] as Vec3, rank: 3 as const, color: f.color, en: f.en, ko: f.ko, note: f.note, sure: f.sure };
					})
				)
			: []
	);
	/** Every fort's place this year, on the world plane: the glass round them stands stronger. */
	const fortSpots = $derived.by(() => {
		if (!layersOn) return [];
		setFishEye(fish);
		return MARK_POOL.filter((p) => FORT_IDS.has(p.id) && standsIn(p, slowYear)).map((p) => {
			const geo = PLACE_GEO[p.id];
			return toMapWorld(...(geo ? cosmosProject(geo.at[0], geo.at[1]) : fishEye(p.x, p.y)));
		});
	});
	const fortPull = (pts: Vec3[]) => {
		const R = fitWidth * 0.022;
		return pts.map((p) => {
			let best = 0;
			for (const [fx, fz] of fortSpots) {
				const d = Math.hypot(p[0] - fx, p[2] - fz);
				if (d < R) best = Math.max(best, (1 - d / R) ** 1.5);
			}
			return best;
		});
	};
	/** The defence lines and the Western Wall as low glass, in the holder's colour. */
	const defenceWalls = $derived.by(() => {
		const out: { pts: Vec3[]; left: string; right: string; strength: number[] }[] = [];
		for (const d of defences)
			d.runs.forEach((pts, i) => {
				const pull = fortPull(pts);
				/* over a range the mountains are the wall: the glass there stands at its lowest */
				out.push({ pts, left: d.color, right: d.color, strength: pull.map((v, k) => (d.range[i][k] ? Math.min(v, 0.05) * 0.4 : v)) });
			});
		if (wall) {
			const pts = wall.pts.map((p) => [p[0], p[1] - fitWidth * 0.0016, p[2]] as Vec3);
			out.push({ pts, left: DEFENCE_COLOR.goguryeo, right: DEFENCE_COLOR.goguryeo, strength: fortPull(pts) });
		}
		return out;
	});
	/** With the forts shown in 3D, a fort's diorama is its sign: its name waits for a close view (a capital's never does). */
	const fortQuiet = (id: string) => view3d && !closeLabels && !seatIn(id);
	/** Names for the signs that already speak in 3D (forts, ports, resources, roads, passes) only when the view is right in. */
	const closeLabels = $derived(kit.zoom.k > 5);
	const MINOR_CAPITALS = new Set(['mugun', 'buyeo_north', 'geumgwan', 'daegaya']);
	/** Population: one figure for every 20,000 people, standing where they lived, in their realm's colour. */
	/**
	 * The defence lines as world segments for the walkers (whether or not Military draws them: the lines
	 * stood all the same). A figure never walks across one.
	 */
	const lineSegs = $derived.by(() => {
		if (!layersOn || !population) return [];
		setFishEye(fish);
		const out: [number, number, number, number][] = [];
		for (const d of DEFENCE_LINES) {
			if (slowYear < d.from || slowYear > d.to) continue;
			for (const st of defenceStateAt(d, slowYear).stretches) {
				const w = st.pts.map(([lon, lat]) => toMapWorld(...cosmosProject(lon, lat)));
				for (let i = 0; i < w.length - 1; i++) out.push([w[i][0], w[i][1], w[i + 1][0], w[i + 1][1]]);
			}
		}
		return out;
	});
	const crosses = (ax: number, az: number, bx: number, bz: number) => {
		for (const [cx, cz, dx, dz] of lineSegs) {
			const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
			const d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
			if (d1 * d2 > 0) continue;
			const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
			const d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
			if (d3 * d4 <= 0) return true;
		}
		return false;
	};
	/**
	 * Where a walker may stand (Heewon, 2026-12-09: the layers must not walk through one another). Only the
	 * layers that are on keep ground for themselves:
	 *   - its own realm's land, never the sea or a neighbour's (Tang's and Yamato's people stay off the peninsula);
	 *   - low ground: under 350 m always, up to 700 m now and then (a pass, a ridge road), never higher;
	 *   - never inside a built city or holy site (Political/Mythical miniatures), a resource sign or a
	 *     workshop (Economic), a fort (Military), or a god's feet (Mythical): the crowd stands round them.
	 */
	/** A figure's height on the ground (Heewon, 2026-12-10: smaller people). */
	const peopleSize = $derived(fitWidth * 0.011 * holdK);
	/** Dry land with room round it: not the water, a river's mouth or a shore a figure's width away (nobody wades). */
	const dryLand = (wx: number, wz: number): boolean => {
		const f = field;
		if (!f) return false;
		const r = peopleSize * 0.9;
		for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
			const [sx, sy] = fromMapWorld(wx + dx, wz + dz);
			if (metresAt(f, sx, sy) < 14) return false;
		}
		return true;
	};
	const walkable = (polity: string, wx: number, wz: number): number | null =>
		untrack(() => {
			const [sx, sy] = fromMapWorld(wx, wz);
			const m = field ? metresAt(field, sx, sy) : 0;
			if (!dryLand(wx, wz)) return null;
			if (m > 700 || (m > 350 && Math.random() > 0.12)) return null;
			const [lon, lat] = cosmosUnbase(...unfishFast(sx, sy));
			if (polity === 'china' || polity === 'wa') {
				const [px, py] = project(lon, lat);
				const h = placeHolding(px, py, settled)?.polity;
				if (h && h !== polity) return null;
			} else {
				const [px, py] = project(lon, lat);
				if (placeHolding(px, py, settled)?.polity !== polity) return null;
			}
			/* the crowd keeps a figure's width off every city, holy site and miniature, so no model is covered */
			for (const f of siteFoot) if (Math.hypot(wx - f.c[0], wz - f.c[1]) < f.r + peopleSize * 1.5) return null;
			const sign = econSize * 1.3;
			for (const h of hubs) if (Math.hypot(wx - h.at[0], wz - h.at[2]) < sign) return null;
			for (const c of crafts) if (Math.hypot(wx - c.at[0], wz - c.at[2]) < sign * 1.3) return null;
			const fortR = fortSize * 0.9;
			for (const f of forts) if (Math.hypot(wx - f.at[0], wz - f.at[2]) < fortR) return null;
			for (const g of anyGods?.spots ?? []) if (Math.hypot(wx - g.at[0], wz - g.at[2]) < anyGods!.height * 0.3) return null;
			return standOn(wx, wz);
		});
	/** A walk that would cross a defence line is no walk at all. */
	const walkTo = (polity: string, ax: number, az: number, bx: number, bz: number): number | null => (crosses(ax, az, bx, bz) ? null : walkable(polity, bx, bz));

	const peopleFigures = $derived.by(() => {
		if (!layersOn || !population || beginning || select) return [];
		setFishEye(fish);
		const y = settledYear(slowYear);
		const holder = (lon: number, lat: number) => {
			const [x, yy] = project(lon, lat);
			const h = placeHolding(x, yy, y)?.polity;
			if (h) return h;
			if (lon < 122.5) return 'china';
			if (lon > 129.9 && lat < 37.5) return 'wa';
			return null;
		};
		/* the great farmlands hold a share of every realm's people */
		/* the cities drawn now keep their ground: when one comes into view its people step out to its edge */
		void siteFoot;
		const fields = FARMLANDS.filter((f) => y >= f.from && y <= f.to).flatMap((f) => f.discs.map(([lon, lat, km]) => ({ lon, lat, km, w: f.great ? 1.6 : 1 })));
		const { figures } = populationFigures(y, holder, fields);
		const out: { at: Vec3; color: string; polity: string; town: [number, number] }[] = [];
		for (const f of figures) {
			/* a Korean figure scattered into the sea or over a border stays home */
			if (f.polity !== 'china' && f.polity !== 'wa' && holder(f.lon, f.lat) !== f.polity) continue;
			if (scope === 'samhan' && !inSheet(...project(f.lon, f.lat))) continue;
			const [sx, sy] = cosmosProject(f.lon, f.lat);
			const [wx, wz] = toMapWorld(sx, sy);
			/*
			 * Nobody stands in a city's model, and nobody is pushed to its rim either: that drew a ring round
			 * every capital (Heewon, 2026-12-10). A figure whose spot falls inside a footprint, on water, or
			 * off a mountainside too steep to live on is left out, and the crowd thins toward the model
			 * the way a real crowd does round a wall.
			 */
			if (untrack(() => siteFoot.some((s2) => Math.hypot(wx - s2.c[0], wz - s2.c[1]) < s2.r + peopleSize * 1.5) || !dryLand(wx, wz) || (field ? metresAt(field, ...fromMapWorld(wx, wz)) : 0) > 600)) continue;
			const at: Vec3 = [wx, untrack(() => standOn(wx, wz)), wz];
			const town = toMapWorld(...cosmosProject(f.town[0], f.town[1]));
			/* a deeper shade of the realm's colour than its wash, so the figures stand out on their own land (Heewon, 2026-12-09) */
			out.push({ at, color: shadeHex(mapColor(f.polity as PolityId, 'near'), -0.38), polity: f.polity, town });
		}
		return out;
	});
	/** Political: a column of light in its realm's colour over each capital, fading into the sky. */
	const capitalBeams = $derived.by(() => {
		if (!layersOn || !nations || !cities) return [];
		void closeOn;
		setFishEye(fish);
		/* Gaya's seats come from its six statelets below, not the league's single court */
		const courts = MARK_POOL.filter((p) => p.id !== 'geumgwan' && p.id !== 'daegaya' && capitalIn(p.id, year) && standsIn(p, year) && (p.offMap || inSheet(p.x, p.y))).map((p) => {
			const geo = PLACE_GEO[p.id];
			const [sx, sy] = geo ? cosmosProject(geo.at[0], geo.at[1]) : fishEye(p.x, p.y);
			const [wx, wz] = toMapWorld(sx, sy);
			const hold = placeHolding(p.x, p.y, settled);
			/* the three kingdoms' capitals stand full height; a lesser court's (Tamla's Mugun, Buyeo's) at a third */
			const tall = MINOR_CAPITALS.has(p.id) ? 0.35 : 1;
			/* the ring stands round the built city where there is one */
			const foot = siteFoot.find((f) => f.id === p.id);
			const at: Vec3 = foot ? [foot.c[0], untrack(() => standOn(foot.c[0], foot.c[1])), foot.c[1]] : [wx, untrack(() => standOn(wx, wz)), wz];
			return { key: p.id, at, color: hold?.polity ? mapColor(hold.polity, 'near') : '#f2d28a', tall };
		});
		/*
		 * The six Gaya of the Samguk Yusa each keep a lesser court's light (Heewon, 2026-12-10), standing as
		 * long as their statelet does: Geumgwan at Gimhae, Ara at Haman, Little Gaya at Goseong, Great Gaya at
		 * Goryeong, Holy Gaya at Seongju, Goryeong Gaya at Hamchang.
		 */
		const holds = holdingsAt(settled);
		const gaya = BORDER_SITES.flatMap((site, i) => {
			if (!site.league || !GAYA_LEAGUES[site.league].six || holds[i].polity !== 'gaya' || !GAYA_SEATS.has(site.id)) return [];
			const [wx, wz] = toMapWorld(...fishEye(site.x, site.y));
			const foot = siteFoot.find((f) => f.id === (site.id === 'gimhae' ? 'geumgwan' : site.id === 'goryeong' ? 'daegaya' : site.id));
			const at: Vec3 = foot ? [foot.c[0], untrack(() => standOn(foot.c[0], foot.c[1])), foot.c[1]] : [wx, untrack(() => standOn(wx, wz)), wz];
			return [{ key: `gaya:${site.id}`, at, color: GAYA_LEAGUES[site.league].color, tall: 0.4 }];
		});
		return [...courts, ...gaya];
	});
	const GAYA_SEATS = new Set(['gimhae', 'haman', 'goseong', 'goryeong', 'seongju', 'hamchang']);
	/** Every other built city and fortress stands inside a low wall of glass (Heewon, 2026-12-10). */
	const cityWalls = $derived.by(() => {
		if (!layersOn || !nations || !cities) return [];
		return siteFoot
			.filter((f) => !capitalBeams.some((b) => b.key === f.id) && (PLACES[f.id]?.kind === 'city' || FORT_IDS.has(f.id)))
			.map((f) => ({ key: f.id, at: [f.c[0], untrack(() => standOn(f.c[0], f.c[1])), f.c[1]] as Vec3, r: f.r * 0.95 }));
	});
	/* a sign the size of a town's mark, not a walled city: it must never outsize the capitals */
	const fortSize = $derived(fitWidth * 0.014 * holdK);

	/** The Economic layer's resource hubs and ports, each on its surveyed or read point, standing on the ground (a port on the water). */
	const PORT_SAIL: Record<string, string> = {
		baekje: '#f2d43a',
		silla: '#4a8fe0',
		gaya: '#9b6bd6',
		goguryeo: '#e0574f',
		tang: '#e8892f',
		south: '#d9a441',
		yamato: '#e85aa8',
		tamna: '#3fb59a'
	};
	/**
	 * The cities and holy sites the 3D peninsula has built, each a disc on the world plane (from MapMinis).
	 * Layers yield to them (Heewon, 2026-12-09): a sign, a workshop or a god whose point falls inside a city
	 * stands just outside its edge instead, on the side it already leans to, so the city stays in view.
	 */
	let siteFoot = $state<{ id: string; c: [number, number]; r: number; capital: boolean }[]>([]);
	function clearOfSites(at: Vec3, margin = 0): Vec3 {
		let [x, , z] = at;
		let moved = false;
		for (const f of siteFoot) {
			const dx = x - f.c[0];
			const dz = z - f.c[1];
			const d = Math.hypot(dx, dz);
			const r = f.r + margin;
			if (d >= r) continue;
			/* straight out from the middle; a point dead on the middle goes south-east */
			const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [0.7071, 0.7071];
			x = f.c[0] + ux * r;
			z = f.c[1] + uz * r;
			moved = true;
		}
		return moved ? [x, untrack(() => standOn(x, z)), z] : at;
	}
	/** A sign never stands on a holy site (Heewon, 2026-12-10): pushed out, away from the site, to `margin` from it. */
	function clearOfHoly(at: Vec3, margin: number): Vec3 {
		let [x, , z] = at;
		let moved = false;
		for (const h of HOLY) {
			const [hx, hz] = toMapWorld(...cosmosProject(h.lon, h.lat));
			const dx = x - hx;
			const dz = z - hz;
			const d = Math.hypot(dx, dz);
			if (d >= margin) continue;
			const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [0.7071, 0.7071];
			x = hx + ux * margin;
			z = hz + uz * margin;
			moved = true;
		}
		return moved ? [x, untrack(() => standOn(x, z)), z] : at;
	}
	const econAt = (lon: number, lat: number): Vec3 => {
		const [sx, sy] = cosmosProject(lon, lat);
		const [wx, wz] = toMapWorld(sx, sy);
		return [wx, untrack(() => standOn(wx, wz)), wz];
	};
	/** Dry land at a world point (the sheet's own metres above the sea). */
	const landAt = (wx: number, wz: number): boolean => {
		const f = field;
		return f ? metresAt(f, ...fromMapWorld(wx, wz)) >= 4 : true;
	};
	/**
	 * A sign that the crowding pushed onto the water walks back to the nearest dry ground (Heewon,
	 * 2026-12-10: some iron sat in the sea). Rings outward from the point, twelve bearings each.
	 */
	function onLand(at: Vec3, step: number): Vec3 {
		if (untrack(() => landAt(at[0], at[2]))) return at;
		for (let k = 1; k <= 10; k++)
			for (let j = 0; j < 12; j++) {
				const t = (j / 12) * Math.PI * 2;
				const wx = at[0] + Math.cos(t) * step * k;
				const wz = at[2] + Math.sin(t) * step * k;
				if (untrack(() => landAt(wx, wz))) return [wx, untrack(() => standOn(wx, wz)), wz];
			}
		return at;
	}
	/**
	 * The campaigns in the field this year (Heewon, 2026-12-10; laid flat on the land 2026-12-10): each a
	 * broad arrow painted on the ground along its route, as in a strategy game. The route is one smooth
	 * curve through the places the record names (drawn in degrees, so it bends with the fish-eye like the
	 * land), draped over the hills and the sea. Its width grows with the host (the square root of the
	 * record's number).
	 */
	const campaignArcs = $derived.by(() => {
		if (!layersOn || !military?.campaigns || beginning || select) return [];
		void closeOn;
		setFishEye(fish);
		return campaignsAt(monthly ? when : year, monthly).map(({ c, reach, done }) => {
			const curve = new CatmullRomCurve3(c.route.map(([lo, la]) => new Vector3(lo, la, 0)), false, 'centripetal', 0.5);
			const deg = curve.getLength();
			const n = Math.max(24, Math.min(400, Math.round(deg * 60)));
			const lift = fitWidth * 0.0012;
			let all = curve.getSpacedPoints(n);
			const last = c.route.length - 1;
			if (reach < last - 1e-6) {
				/* how far along the road (by length) each stop sits, so a host part-way between two stops ends part-way */
				const per = 24;
				const lens = curve.getLengths(last * per);
				const total = lens[lens.length - 1] || 1;
				const i = Math.floor(reach);
				const u0 = lens[i * per] / total;
				const u1 = lens[Math.min(last, i + 1) * per] / total;
				const u = u0 + (u1 - u0) * (reach - i);
				all = all.slice(0, Math.max(2, Math.ceil(u * n) + 1));
			}
			const pts: Vec3[] = all.map((v) => {
				const [wx, wz] = toMapWorld(...cosmosProject(v.x, v.y));
				return [wx, untrack(() => standOn(wx, wz)) + lift, wz];
			});
			const w = lineW(0.0035 + 0.0065 * Math.sqrt(Math.min(c.troops ?? 12000, 600000) / 200000));
			const mid = pts[Math.round(pts.length * 0.45)];
			return {
				key: c.id,
				c,
				pts,
				tip: pts[pts.length - 1],
				mid: [mid[0], mid[1] + w * 2, mid[2]] as Vec3,
				color: mapColor(c.side, 'near'),
				w,
				naval: !!c.naval,
				lost: c.outcome === 'lost',
				done
			};
		});
	});
	/** Battles burning now: a tall fire on each field (Heewon, 2026-12-10). */
	const fires = $derived.by(() => {
		if (!layersOn || !military?.campaigns || beginning || select) return [];
		void closeOn;
		setFishEye(fish);
		return firesAt(monthly ? when : year, monthly).map((f) => {
			const [wx, wz] = toMapWorld(...cosmosProject(f.at[0], f.at[1]));
			return { key: f.key, at: [wx, untrack(() => standOn(wx, wz)), wz] as Vec3, en: f.en, ko: f.ko, color: mapColor(f.c.side, 'near') };
		});
	});
	const hubs = $derived.by(() => {
		if (!layersOn || !economic?.hubs) return [];
		void closeOn;
		setFishEye(fish);
		return HUBS.filter((h) => slowYear >= h.from && slowYear <= h.to).map((h) => ({ ...h, at: onLand(clearOfHoly(clearOfSites(econAt(h.lon, h.lat), econSize * 1.4), econSize * 1.7), econSize * 0.5), color: RESOURCE[h.kind].color, signature: isSignature(h) }));
	});
	/** Crafting hubs: the royal workshops the raw goods flow to. */
	const crafts = $derived.by(() => {
		if (!layersOn || !economic?.hubs) return [];
		void closeOn;
		setFishEye(fish);
		return CRAFTS.filter((c) => slowYear >= c.from && slowYear <= c.to).map((c) => ({ ...c, at: clearOfSites(econAt(c.lon, c.lat), econSize * 1.4), color: PORT_SAIL[c.side] }));
	});
	/** The great farmlands, tinted on the ground with Resources on: Baekje's south-western plains above all. */
	const farms = $derived.by(() => {
		if (!layersOn || !economic?.hubs) return [];
		setFishEye(fish);
		const km = Math.abs(cosmosProject(127.5, 36)[1] - cosmosProject(127.5, 37)[1]) / 111;
		return FARMLANDS.filter((f) => slowYear >= f.from && slowYear <= f.to).flatMap((f) =>
			f.discs.map(([lon, lat, r], i) => {
				const [wx, wz] = toMapWorld(...cosmosProject(lon, lat));
				const [ex] = toMapWorld(...cosmosProject(lon, lat).map((v, j) => (j ? v : v + r * km)) as [number, number]);
				return { key: `farm:${f.id}:${i}`, c: [wx, wz] as [number, number], r: Math.abs(ex - wx), tint: f.great ? ('farmgreat' as const) : ('farm' as const) };
			})
		);
	});
	/**
	 * The ground each resource stands on (Heewon, 2026-12-10: features of the landscape, not tokens): a
	 * stain round an ore outcrop, a pasture, a hemp field, a wood, drawn on the relief by MapAreas.
	 */
	const HUB_TINT = { iron: 'ore-iron', gold: 'ore-gold', bronze: 'ore-copper', horse: 'pasture', hemp: 'hempfield', clay: 'kilnground', stone: 'quarry', citrus: 'orchard', timber: 'woods', fur: 'tundra' } as const;
	const HUB_REACH = { iron: 3.2, gold: 3.2, bronze: 1.05, horse: 1.9, hemp: 1.5, clay: 1.2, stone: 1.1, citrus: 1.4, timber: 2.3, fur: 1.2 } as const;
	const hubAreas = $derived(hubs.map((h) => ({ key: `hubarea:${h.id}`, c: [h.at[0], h.at[2]] as [number, number], r: econSize * HUB_REACH[h.kind] * (h.signature ? 0.7 : 0.6) * 1.2, tint: HUB_TINT[h.kind] })));
	/** Each farmland's name, on its first disc: a wheat-gold pill. */
	const farmNames = $derived.by(() => {
		if (!farms.length) return [];
		setFishEye(fish);
		return FARMLANDS.filter((f) => slowYear >= f.from && slowYear <= f.to).map((f) => ({ ...f, at: clearOfSites(econAt(f.discs[0][0], f.discs[0][1])) }));
	});
	const ports = $derived.by(() => {
		if (!layersOn || !economic?.ports) return [];
		void closeOn;
		setFishEye(fish);
		return PORTS.filter((p) => slowYear >= p.from && slowYear <= p.to).map((p) => ({ ...p, at: econAt(p.lon, p.lat), color: PORT_SAIL[p.side] ?? '#d8d0c0' }));
	});
	const econSize = $derived(fitWidth * 0.032 * holdK);
	/**
	 * The notable tombs (Heewon, 2026-12-10), each a model of its own kind sized by its real footprint: a
	 * 50 m tomb stands `tombSize` across, a greater one more (by the square root, to at most 2.2 times), a
	 * lesser one a little less. A tomb crowded by a greater one nearby (Muyeol, Yushin and Seondeok round
	 * Daereungwon; the Great King's Tomb by the General's) waits for a close view. They keep clear of the
	 * cities and of each other.
	 */
	const tombSize = $derived(fitWidth * 0.03 * holdK);
	const tombsNear = $derived(kit.zoom.k > 4);
	const tombSigns = $derived.by(() => {
		if (!layersOn || !tombs) return [];
		void closeOn;
		setFishEye(fish);
		const list = TOMBS.filter((t) => slowYear >= t.from && (t.rank === 1 || tombsNear)).map((t) => {
			const fp = footprint(t.shape);
			const w = tombSize * Math.min(2.2, Math.max(0.8, Math.sqrt(fp / 50)));
			const at0 = econAt(t.lon, t.lat);
			const at = t.shape.kind === 'searock' ? at0 : onLand(clearOfSites(at0, w * 0.5), w * 0.3);
			return { t, id: t.id, at, r: w / 2, perMetre: w / fp };
		});
		/* a few rounds of pushing apart, so two tombs never stand in one another */
		for (let k = 0; k < 4; k++)
			for (let i = 0; i < list.length; i++)
				for (let j = i + 1; j < list.length; j++) {
					const a = list[i];
					const b = list[j];
					const dx = b.at[0] - a.at[0];
					const dz = b.at[2] - a.at[2];
					const d = Math.hypot(dx, dz);
					const min = (a.r + b.r) * 1.05;
					if (d >= min) continue;
					const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [0.7071, 0.7071];
					const push = (min - d) / 2;
					a.at = [a.at[0] - ux * push, a.at[1], a.at[2] - uz * push];
					b.at = [b.at[0] + ux * push, b.at[1], b.at[2] + uz * push];
				}
		return list.map((x) => ({ ...x, at: [x.at[0], untrack(() => standOn(x.at[0], x.at[2])), x.at[2]] as Vec3, turn: 0 }));
	});
	/** The resources speak by the outcrop, field or wood they stand in; their names come only once the view is close. */
	const hubNames = $derived(kit.zoom.k > 3.5);
	/** A label over its sign: the sign's height above the ground. */
	const over = (at: Vec3, k: number): Vec3 => [at[0], at[1] + econSize * k, at[2]];

	/** A strategic place's ground: a pass's road as a dark cut through the range, a battlefield or marsh tinted. */
	const corridors = $derived.by(() => {
		if (!layersOn || !military?.passes) return [];
		void closeOn;
		setFishEye(fish);
		/* points every half sheet unit along the road, on the world plane; the band is draped on the ground by MapAreas */
		return passes
			.filter((q) => q.corridor)
			.map((q) => {
				const pts: [number, number][] = [];
				const line = q.corridor!.map(([lon, lat]) => cosmosProject(lon, lat));
				for (let i = 0; i < line.length - 1; i++) {
					const [ax, ay] = line[i];
					const [bx, by] = line[i + 1];
					const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5));
					for (let k = 0; k < n; k++) pts.push(toMapWorld(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n));
				}
				pts.push(toMapWorld(...line[line.length - 1]));
				return { key: q.id, pts, w: Math.max(kmWorld * 1.4, fitWidth * 0.0022 * nearK), warned: !!q.warned };
			});
	});
	/** Sheet units per km near the peninsula: one degree of latitude is 111 km. */
	const kmSheet = $derived.by(() => {
		setFishEye(fish);
		const [, a] = cosmosProject(127.5, 36);
		const [, b] = cosmosProject(127.5, 37);
		return Math.abs(a - b) / 111;
	});
	/** World units per km (the sheet is fifty to one). */
	const kmWorld = $derived(kmSheet / 50);
	const areas = $derived.by(() => {
		if (!layersOn || !military?.passes) return [];
		setFishEye(fish);
		return passes
			.filter((q) => q.area)
			.map((q) => {
				const [x, y] = cosmosProject(q.at[0], q.at[1]);
				const c = toMapWorld(x, y);
				const [ex] = toMapWorld(x + q.area!.km * kmSheet, y);
				/* never smaller than a mark can find on the Samhan frame */
				return { key: q.id, c, r: Math.max(ex - c[0], fitWidth * 0.006), tint: q.area!.tint };
			});
	});
	const areaGround = $derived.by(() => {
		void closeOn;
		void inset;
		const f = field;
		return (wx: number, wz: number) =>
			untrack(() => {
				const [x, y] = fromMapWorld(wx, wz);
				/* the wide field still holds the depth under the see-through close relief, so lie on the higher of the two */
				return lift + Math.max(0, groundAt(x, y), f ? heightAt(f, x, y) : 0);
			});
	});

	/**
	 * Glass walls on the frontiers between kingdoms, each face its own side's colour. They stand with the
	 * nations' colours off too, so the bare relief still shows where one realm ends.
	 */
	const borderWalls = $derived.by(() => {
		if (!layersOn) return [];
		void closeOn;
		setFishEye(fish);
		const out: { pts: Vec3[]; left: string; right: string; strength: number[] }[] = [];
		const gaps = wallGapsAt(settled);
		for (const w of borderWallsAt(settled)) {
			if (!w.pts.some(([x, y]) => inSheet(x, y))) continue;
			/* an open pass an enemy forced: the wall is simply down there */
			const open = gaps.filter((g) => g.pair.includes(w.pair[0]) && g.pair.includes(w.pair[1]));
			/*
			 * A frontier runs on land: where the line crosses the sea (Silla and Wa across the strait), the
			 * wall breaks off. A river, a lake or a low marsh under the line is not the sea: the wall stands
			 * on through anything wet shorter than SEA_RUN sheet units, so it reads as one wall, not a dotted line.
			 */
			const SEA_RUN = 7;
			let pts: Vec3[] = [];
			let wet: Vec3[] = [];
			let wetLen = 0;
			let last: [number, number] | null = null;
			const flush = () => {
				if (pts.length > 1) out.push({ pts, left: w.left, right: w.right, strength: fortPull(pts) });
				pts = [];
			};
			const step = (x: number, y: number) => {
				if (open.some((g) => Math.hypot(x - g.x, y - g.y) < g.r)) {
					flush();
					wet = [];
					wetLen = 0;
					last = [x, y];
					return;
				}
				const [fx, fy] = fishEye(x, y);
				const g = groundAt(fx, fy);
				const [wx, wz] = toMapWorld(fx, fy);
				const p: Vec3 = [wx, lift + Math.max(g, 0, field ? heightAt(field, fx, fy) : 0), wz];
				const d = last ? Math.hypot(x - last[0], y - last[1]) : 0;
				last = [x, y];
				if (g <= 0) {
					wet.push(p);
					wetLen += d;
					if (wetLen > SEA_RUN) {
						flush();
						wet = [];
					}
					return;
				}
				if (wet.length && wetLen <= SEA_RUN && pts.length) pts.push(...wet);
				wet = [];
				wetLen = 0;
				pts.push(p);
			};
			for (let i = 0; i < w.pts.length - 1; i++) {
				const [ax, ay] = w.pts[i];
				const [bx, by] = w.pts[i + 1];
				const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5));
				for (let k = 0; k < n; k++) step(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
			}
			step(...w.pts[w.pts.length - 1]);
			flush();
		}
		return out;
	});
	/** A frontier is a low glass rim: it shrinks almost as fast as the camera closes in, so a close view never meets a cliff of glass. */
	const wallH = $derived(fitWidth * 0.026 * (1 / Math.max(1, kit.zoom.k)) ** 0.95);

	/** Over Turtle Peak, the purple rope that let down the golden box (the Gods view, Samhan). */
	const rope = $derived.by(() => {
		const g = holy.find((h) => h.id === 'gujibong');
		if (!g || !anyGods || scope !== 'samhan') return null;
		return { at: g.at, height: anyGods.height * 1.5 };
	});

	const routes = $derived.by(() => {
		if (!economic?.routes || beginning || select) return [];
		void closeOn;
		/* each name at its own share of its road, so names on roads that share a sea do not stack */
		const AT = [0.5, 0.7, 0.32, 0.6, 0.25, 0.42];
		return TRADE_ROUTES.filter((r) => slowYear >= r.from && slowYear <= r.to).map((r, i) => {
			const pts = alongGround(r.line, fitWidth * 0.0012, true);
			const at = r.at ?? AT[i % AT.length];
			const color = ROUTE_TINT[r.side];
			const traffic = ROUTE_TRAFFIC[r.id] ?? { ships: 1 };
			return {
				...r,
				pts,
				label: pts[Math.min(pts.length - 1, Math.floor(pts.length * at))],
				color,
				/* on the light map the thread and pulses go deeper, or a gold road on a pale sea is lost */
				thread: kit.palette.light ? shadeHex(color, -0.32) : color,
				pulse: color,
				ships: traffic.ships,
				crews: traffic.crews ?? [r.side]
			};
		});
	});
	/** The ships on the roads: as many as the road was busy, half outbound and half home, each flying its own court's sail. */
	/** Whose ship sails: each crew in its own kingdom's hull from the Vehicles hall (Gaya in Silla's, the courts in Tang's). */
	const SHIP_KIND: Record<string, MapShipKind> = { baekje: 'baekje', silla: 'silla', gaya: 'silla', goguryeo: 'goguryeo', wa: 'yamato', china: 'tang' };
	const shipRoads = $derived(
		routes.map((r) => ({
			id: r.id,
			pts: r.pts,
			ships: Array.from({ length: r.ships }, (_, i) => {
				const crew = r.crews[i % r.crews.length];
				return { kind: SHIP_KIND[crew] ?? 'silla', color: SHIP_SAIL[crew] ?? r.color, dir: (i % 2 ? -1 : 1) as 1 | -1, phase: (i / r.ships + r.id.length * 0.137) % 1 };
			})
		}))
	);

	/**
	 * Today's map over the old one: Natural Earth's country borders thin and grey along the ground, the
	 * countries' names, and the cities, the great ones from afar and the towns of the chronicle's sites
	 * (Buyeo, Gyeongju, Ji'an) as the view comes in. Only on the peninsula and the Ecumene.
	 */
	/**
	 * Lines on the ground are tubes in world units: thick enough to see from afar is fat up close. Their
	 * width follows the zoom in steps of two, so a tube is rebuilt a handful of times over a whole zoom.
	 */
	const lineK = $derived(2 ** Math.round(Math.log2(Math.max(1, kit.zoom.k))));
	const lineW = (base: number) => fitWidth * base * Math.max(0.3, lineK ** -0.65);
	const modernOn = $derived(modern && !beginning && (scope === 'samhan' || scope === 'sphere'));
	const modernLines = $derived.by(() => {
		if (!modernOn) return [];
		void closeOn;
		return (MODERN.borders as [number, number][][]).map((l) => alongGround(l, fitWidth * 0.0014, true));
	});
	const modernNames = $derived.by(() => {
		if (!modernOn) return { countries: [], cities: [] };
		const k = kit.zoom.k;
		const rankIn = scope === 'sphere' ? (k > 2.4 ? 3 : k > 1.3 ? 2 : 1) : k > 2.2 ? 3 : 2;
		return {
			countries: MODERN.countries.map((c) => ({ ...c, pos: geoAt(c.at[0], c.at[1], fitWidth * 0.003) })),
			cities: MODERN.cities.filter((c) => c.rank <= rankIn).map((c) => ({ ...c, pos: geoAt(c.at[0], c.at[1], fitWidth * 0.002) }))
		};
	});

	/**
	 * The gold crowns of the mountains where a god lives (Heewon, 2026-12-10: the golden tops more
	 * pronounced and glowing, the god emerging directly from the top). The crown sits on the relief's own
	 * highest ground near the listed summit, and the god stands in it (`earthGods`). The old gold ring on
	 * the slopes is gone: the summit itself is the mark.
	 */
	const GOD_PEAKS = new Set(['paektu', 'gayasan', 'halla', 'tohamsan', 'mt_narim', 'mt_golhwa', 'mt_hyulle']);
	/** The top of a mountain, in sheet units: the highest drawn ground within a few hundredths of a degree of its listed point (the survey summit and the relief's own are not always the same cell). */
	function summitAt(lon: number, lat: number, reach = 0.05): [number, number] {
		let best = cosmosProject(lon, lat);
		let bh = groundAt(best[0], best[1]);
		for (let i = -4; i <= 4; i++)
			for (let j = -4; j <= 4; j++) {
				const q = cosmosProject(lon + (i * reach) / 4, lat + (j * reach) / 4);
				const h = groundAt(q[0], q[1]);
				if (h > bh + 1e-6) (bh = h), (best = q);
			}
		return best;
	}
	/** A god's size on the ground, a share of the frame, coming in close shrinking as the gods do. */
	const godNear = $derived((1 / Math.max(1, kit.zoom.k)) ** 0.8);
	const peakCap = $derived(fitWidth * 0.008 * godNear);
	const godPeaks = $derived.by(() => {
		if (!holy.length || modernOn) return [];
		setFishEye(fish);
		const out: { key: string; at: Vec3 }[] = [];
		for (const h of holy) {
			if (!GOD_PEAKS.has(h.id)) continue;
			const [sx, sy] = summitAt(h.lon, h.lat);
			out.push({ key: h.id, at: placed(sx, sy, 0) });
		}
		return out;
	});

	/** The mark laid on the ground under a hovered element, for those that do not lift and glow on their own (the signs, workshops and harbours do). */
	const markAt = $derived.by((): Vec3 | null => {
		const k = hoverKey;
		if (!k || godHover || !hovAt || /^(hub|craft|port):/.test(k)) return null;
		return [hovAt[0], untrack(() => areaGround(hovAt![0], hovAt![2])) + econSize * 0.04, hovAt[2]];
	});
	const markR = $derived(hoverKey?.startsWith('farm:') ? econSize * 1.8 : hoverKey && GOD_PEAKS.has(hoverKey) ? peakCap * 3.2 : econSize * 0.8);

	/** Sheet units across the fitted frame. Smaller as the reader zooms in. */
	const span = $derived(cameraBox(scope, beginning).w / Math.max(kit.zoom.k, 0.001));
	/** Sheet size of the ground actually in the window, letterbox included. */
	const view = $derived.by(() => {
		const { width, height } = kit.size;
		return viewSheet(cameraBox(scope, beginning), kit.zoom.k, width, height);
	});
	/**
	 * Closer than the framed scope, a sharper patch of just the ground under the
	 * camera. Samhan at rest keeps the peninsula sheet; zooming further crops it.
	 */
	const patch = $derived.by(() => {
		setFishEye(fish);
		if (beginning) return null;
		const fit = cameraBox(scope, false);
		const { k, x, y, r, t } = kit.zoom;
		const base = detailPatch(fit, { k, x, y, r }, view, scope);
		if (!base || !view3d) return base;
		void t;
		return groundPatch(base, fit) ?? base;
	});

	/**
	 * The patch where the camera really looks. `detailPatch` reads the pan as if the camera looked straight
	 * down, but the 3D camera is tilted and spun, so its pan lands farther north and its view runs deeper
	 * than the flat frame: a tilted close-up of Jeju kept the sharp ground on the coast to its north. Here
	 * the screen's centre and corners are carried back onto the ground through the camera itself. The box
	 * runs well past the corners, so the rim where it eases into the wide field stays off screen.
	 */
	/**
	 * How far past its frame a tilted patch may run. Samhan's frame is the peninsula alone, so a tilt
	 * toward the horizon saw past 1.6× of it into the coarse wide sheet: a straight-edged slab of other
	 * paint at the screen's side. Its patch may reach over all of Samhan's painted window.
	 */
	const patchCap = () => (scope === 'samhan' ? 3.6 : 1.6);
	function groundPatch(base: NonNullable<ReturnType<typeof detailPatch>>, fit: { w: number; h: number }) {
		const { width, height } = kit.size;
		if (!width || !height) return null;
		const cx = base.box.x + base.box.w / 2;
		const cy = base.box.y + base.box.h / 2;
		const at = (sx: number, sy: number): Vec3 => {
			const [wx, wz] = toMapWorld(sx, sy);
			return [wx, lift, wz];
		};
		const d = Math.max(base.box.w, 1) * 0.25;
		const o = kit.project(at(cx, cy));
		const ex = kit.project(at(cx + d, cy));
		const ey = kit.project(at(cx, cy + d));
		const a = (ex.x - o.x) / d;
		const b = (ey.x - o.x) / d;
		const c = (ex.y - o.y) / d;
		const e = (ey.y - o.y) / d;
		const det = a * e - b * c;
		if (!Number.isFinite(det) || Math.abs(det) < 1e-9) return null;
		/** Screen pixel → sheet point on the ground plane (the camera is orthographic, so this is exact). */
		const back = (px: number, py: number): [number, number] => {
			const u = px - o.x;
			const v = py - o.y;
			return [cx + (e * u - b * v) / det, cy + (-c * u + a * v) / det];
		};
		const [gx, gy] = back(width / 2, height / 2);
		const pts = [back(0, 0), back(width, 0), back(0, height), back(width, height)];
		const xs = pts.map((p) => p[0]);
		const ys = pts.map((p) => p[1]);
		const cap = Math.max(fit.w, fit.h) * patchCap();
		const need = Math.min(cap, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 2.1);
		const quantum = 1.4;
		const side = quantum ** Math.ceil(Math.log(Math.max(need, 1)) / Math.log(quantum));
		const step = side * 0.22;
		const qx = Math.round(gx / step) * step;
		const qy = Math.round(gy / step) * step;
		return { ...base, box: { x: qx - side / 2, y: qy - side / 2, w: side, h: side } };
	}
	/**
	 * The close-up follows the gliding zoom, but the relief is rebuilt only when
	 * the quantized patch actually moves. Returning the same object while the
	 * key holds keeps the elevation mesh off the per-frame spring.
	 */
	let heldPatch: ReturnType<typeof detailPatch> = null;
	let heldKey = '';
	const movingPatch = $derived.by(() => {
		const p = patch;
		const key = p ? `${p.box.x}|${p.box.y}|${p.box.w}|${p.box.h}|${p.long}|${p.paint}` : '';
		if (key === heldKey) return heldPatch;
		heldKey = key;
		heldPatch = p;
		return p;
	});
	/**
	 * The close relief is rebuilt (its heights, mesh and painted sheet) only once the camera has come
	 * to rest. Rebuilding it on every step of a pan, spin or zoom stalled the frame each time the patch
	 * snapped to a new square; the patch already in place, and the wide ground under it, carry the
	 * view while it moves.
	 */
	const SETTLE_MS = 240;
	let stablePatch = $state.raw<ReturnType<typeof detailPatch>>(null);
	$effect(() => {
		const p = movingPatch;
		const first = untrack(() => stablePatch) === null || p === null || !view3d;
		if (first) {
			stablePatch = p;
			return;
		}
		const t = setTimeout(() => (stablePatch = p), SETTLE_MS);
		return () => clearTimeout(t);
	});
	/** Close in on the peninsula, the tiled relief (~280 m a sample) under the patch is fetched; its arrival rebuilds the patch. */
	let tilesIn = $state(0);
	$effect(() => {
		const p = stablePatch;
		if (!p || !view3d || scrollOn || (scope !== 'samhan' && scope !== 'sphere') || p.box.w > TILE_REACH) return;
		let gone = false;
		void loadTerrainTiles(p.box).then((fresh) => {
			if (fresh && !gone) tilesIn = terrainTilesVersion();
		});
		return () => {
			gone = true;
		};
	});
	/**
	 * Under the sculpted looks the ground is laid once for the whole frame and never again: rebuilding a close
	 * relief of three million samples each time the camera came to rest held the page still for seconds
	 * (Heewon, 2026-12-24: "the smoothness overall"). The land itself is the sculpted one; this is only what lies
	 * past it.
	 */
	const SCROLL_FRAME = 3200;
	const scrollGround = $derived.by(() => {
		setFishEye(fish);
		if (!data || !dem || !scrollOn) return null;
		const fit = cameraBox('samhan', false);
		const box = { x: fit.x + (fit.w - SCROLL_FRAME) / 2, y: fit.y + (fit.h - SCROLL_FRAME) / 2, w: SCROLL_FRAME, h: SCROLL_FRAME };
		return scrollField(reliefWindow(data, dem, 'sphere', box, 800, layout, scope), scrollLand);
	});
	const inset = $derived.by(() => {
		setFishEye(fish);
		if (scrollOn) return scrollGround;
		void tilesIn;
		if (!data || !dem || beginning) return null;
		if (stablePatch) {
			/**
			 * A cosmos window punches every cell outside the living disc. On a
			 * zoom that reaches China or Japan those holes read as torn land.
			 * Near scopes stay a full rectangle.
			 */
			const parent = scope === 'world' || scope === 'cosmos' ? scope : 'sphere';
			const f = reliefWindow(data, dem, parent, stablePatch.box, stablePatch.long, layout, scope, closeSquash(stablePatch.box.w));
			return terrain ? f : flatField(f);
		}
		if (scope !== 'samhan') return null;
		const f = reliefInset(data, dem, scope);
		return terrain ? f : flatField(f);
	});
	/**
	 * A frame's exaggeration is set for the whole frame. The close patch eases a little lower as it narrows
	 * (Jeju keeps its own shield damping in worldRelief), never below three-quarters, so the mountains read
	 * the same at every zoom. It is rebuilt only when its quantized box changes, so this costs nothing per frame.
	 */
	function closeSquash(side: number): number {
		if (scope === 'world' || scope === 'cosmos') return 1;
		const fit = cameraBox(scope, false);
		/* Heewon, 2026-12-09: "the mountains should also not change this much based on zoom level". The close
		   ground keeps at least nine-tenths of the wide one's height (asked again the same day); the ranges' raised body (worldRelief's
		   massif) keeps the close hills from standing as spikes instead. */
		return 0.9 + 0.1 * Math.min(1, (side / Math.max(fit.w, fit.h)) ** 0.5);
	}
	/**
	 * The land as a thin slab over the sea (Heewon, 2026-12-09: the close view's "thin slice of terrain above
	 * sea level… at every level of resolution, this exact width"): the sea sinks this far under the coast,
	 * a fixed share of the view, so the slab keeps one width on screen from the whole peninsula to one bay.
	 */
	const SHELF = 0.006;
	const shelf = $derived(view3d && (scope === 'samhan' || scope === 'sphere') ? (SHELF * fitWidth) / Math.max(1, kit.zoom.k) : 0);
	const closeAlpha = $derived.by(() => {
		if (!inset) return 0;
		return detailAlpha(view, cameraBox(scope, false), scope);
	});
	const insetPaint = $derived(stablePatch?.paint ?? 2048);
	/** A tilted view that sees past the patch's cap: its rim is on screen, so it melts wide instead of ending on a line. */
	const patchCapped = $derived.by(() => {
		if (!stablePatch || !view3d) return false;
		const fit = cameraBox(scope, false);
		return stablePatch.box.w >= Math.max(fit.w, fit.h) * patchCap() * 0.999;
	});

	/**
	 * The miniatures of the real cities and holy places stand on the peninsula's 3D relief. A solid thing
	 * stands on the higher of the wide field (the solid mesh) and the close relief (the see-through sheet
	 * over it, whose relief is squashed), so neither buries it; never under the sea. The function is new
	 * only when that ground changes (the close relief taking over or letting go, a new field), not on every
	 * step of the zoom.
	 */
	const minisOn = $derived(view3d && !beginning && (!select || !!minis) && !!field && (scope === 'samhan' || scope === 'sphere'));
	const closeOn = $derived(closeAlpha > 0.5);
	/** Natural's forests as trees: on the peninsula, once the view comes in. */
	/** Trees only at the named woods (`woods.ts`), in 3D on the peninsula with Natural on; the rest of the forest is the cover's paint. */
	const forestOn = $derived(view3d && nature && !beginning && !select && scope === 'samhan');
	const forestSize = $derived(fitWidth * 0.006 * holdStep);
	const forestMetres = $derived.by(() => {
		const f = field;
		return (x: number, y: number) => (f ? metresAt(f, x, y) : 1);
	});
	const minisGround = $derived.by(() => {
		void closeOn;
		void inset;
		const f = field;
		const sea = lift;
		return (wx: number, wz: number) =>
			untrack(() => {
				const [x, y] = fromMapWorld(wx, wz);
				return sea + Math.max(0, f ? heightAt(f, x, y) : 0, groundAt(x, y));
			});
	});

	const pills = $derived.by(() => {
		setFishEye(fish);
		if (select) return [];
		const list = stagePills().filter((p) => {
			const place = PLACES[p.placeId];
			if (place?.offMap || (place && !standsIn(place, year))) return false;
			return capitalIn(p.placeId, year);
		});
		const names = pillLabel(list, ko);
		return list.map((p) => {
			const place = PLACES[p.placeId];
			const flag = siteFlag(p.site, p.site.timeless ? undefined : year);
			/* the nudge clears a small island's dot on the flat map; on the relief it would carry the name off its island */
			const [dx, dy] = view3d ? [0, 0] : labelNudge(p.placeId);
			const at =
				p.where === 'sheet'
					? lifted(p.x + dx, p.y + dy, fitWidth * 0.004)
					: placed(p.x + dx, p.y + dy, fitWidth * 0.004);
			return { ...p, place, name: names.get(p.site.id) ?? p.site.en, color: flag.color, at };
		});
	});
	const pillIds = $derived(new Set(pills.map((p) => p.placeId)));
	const pillsOn = $derived(showPill(scope, span));
	/** The towns whose hearths show on the mist and the atlas: the capitals, and every city of the year. */
	const hearths = $derived([
		...pills.map((p) => ({ id: p.placeId, at: p.at, great: true })),
		...places.filter((s) => (s.p.kind === 'city' || s.p.kind === 'harbor') && !pillIds.has(s.p.id)).map((s) => ({ id: s.p.id, at: s.at, great: false }))
	]);
	/** Individual kingdoms on Samhan + Ecumene; World abstracts them away. */
	/**
	 * Nation names that would sit on one another (a wide realm's name pulled to its last western ground,
	 * a kingdom's beside it) step down, or up, a line at a time until clear; the larger realm keeps its spot.
	 */
	const realmNudge = $derived.by(() => {
		const out = new Map<string, number>();
		const placedBoxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
		if (!realmsOn) return { dy: out, boxes: placedBoxes };
		const boxes: { x0: number; y0: number; x1: number; y1: number }[] = godNames.map((b) => ({ ...b }));
		const shown = realms.filter((r) => !r.lesser || stateletsOn);
		for (const r of [...shown].sort((a, b) => Number(a.minor) - Number(b.minor))) {
			const p = layoutProject(r.at);
			const name = ko ? r.korean || r.label : r.label;
			const w = name.length * (r.lesser ? 4.2 : r.minor ? 7 : 12.5) + (r.flag || r.statelet ? 26 : 0) + 8;
			const h = r.lesser ? 11 : r.minor ? 16 : 26;
			for (const dy of [0, h, -h, 2 * h, -2 * h, 3 * h]) {
				const b = { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y + dy - h / 2, y1: p.y + dy + h / 2 };
				if (boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)) continue;
				boxes.push(b);
				placedBoxes.push(b);
				out.set(r.key, dy);
				break;
			}
		}
		return { dy: out, boxes: placedBoxes };
	});
	/** The lesser Gaya statelets' names wait for a closer view; the six are named at any distance. */
	const stateletsOn = $derived(kit.zoom.k > 1.8);
	const realmsOn = $derived(labels && nations && !beginning && (scope === 'samhan' || scope === 'sphere'));
	const tribesOn = $derived(labels && showTribes && !beginning && scope === 'samhan');
	const tribes = $derived.by(() => {
		setFishEye(fish);
		if (!tribesOn) return [];
		return tribesAt(slowYear)
			.map((t) => {
				/* the people's name walks with its camps; a kingdom's name stays put */
				const [dl, dp] = peopleDrift(t.id, slowYear, season);
				if (!dl && !dp) return t;
				const [x, y] = project(t.lon + dl, t.lat + dp);
				return { ...t, x, y };
			})
			.filter((t) => inSheet(t.x, t.y))
			.map((t) => ({ ...t, at: lifted(t.x, t.y, fitWidth * 0.006) }));
	});
	/** Each tribe's own camp up close (the Khitan's eight, the Malgal's seven, Taiwan's peoples), drifting with the years. */
	const campsOn = $derived(labels && showTribes && !beginning && stateletsOn && (scope === 'samhan' || scope === 'sphere'));
	const camps = $derived.by(() => {
		setFishEye(fish);
		if (!campsOn) return [];
		return steppeSpotsAt(slowYear, season)
			.filter((c) => (scope !== 'samhan' || inSheet(c.x, c.y)) && !holderOfPoint(c.x, c.y, slowYear))
			.map((c) => ({ ...c, at: lifted(c.x, c.y, fitWidth * 0.005) }));
	});
	/**
	 * The nomads' camps walking inside their grounds (the Khitan's, the Malgal's, the khagans' hordes),
	 * wherever the Political colours lie on the peninsula and the Ecumene. A camp under a kingdom's paint
	 * (the Malgal Goguryeo ruled) is that kingdom's and does not walk.
	 */
	const nomadsOn = $derived(!beginning && !!field && washes && !modernOn && peoples && (scope === 'samhan' || scope === 'sphere'));
	const nomads = $derived.by(() => {
		if (!nomadsOn) return [];
		void closeOn;
		setFishEye(fish);
		return nomadCampsAt(slowYear, season)
			.filter((c) => !holderOfPoint(c.x, c.y, slowYear))
			.map((c) => {
				const [fx, fy] = fishEye(c.x, c.y);
				const [ax, az] = toMapWorld(fx, fy);
				const [bx, bz] = toMapWorld(...fishEye(c.x + 1, c.y));
				const scale = Math.hypot(bx - ax, bz - az);
				/* above the highest ground it can walk over, so no hill cuts the camp */
				const reach = c.amp + c.rx;
				let top = 0;
				for (let i = 0; i < 9; i++) {
					const a = (i / 8) * Math.PI * 2;
					const [px, py] = i === 8 ? [fx, fy] : fishEye(c.x + Math.cos(a) * reach, c.y + Math.sin(a) * reach);
					top = Math.max(top, untrack(() => groundAt(px, py)));
				}
				return { c, at: [ax, lift + Math.max(0, top) + fitWidth * 0.0015, az] as Vec3, scale };
			});
	});
	/** The kingdoms' inner divisions in the story's years (five bu, clan seats, ju). Small, and only up close. */
	const districtsOn = $derived(realmsOn && scope === 'samhan' && stateletsOn);
	const districts = $derived.by(() => {
		setFishEye(fish);
		if (!districtsOn) return [];
		return districtsAt(settled)
			.filter((t) => inSheet(t.x, t.y))
			.map((t) => ({ ...t, at: lifted(t.x, t.y, fitWidth * 0.005) }));
	});
	/**
	 * Each bu's key fortress (Heewon, 2026-12-10: "clearly indicate the key fortress of each one"): a small
	 * castle chip in the bu's own red. The seats that are already the capital or a second capital (Pyongyang,
	 * Gungnae) carry the city's own mark instead.
	 */
	const buSeats = $derived.by(() => {
		setFishEye(fish);
		if (!districtsOn) return [];
		return buAt(settled)
			.filter((b) => b.seat.en !== 'Pyongyang' && b.seat.en !== 'Gungnae' && inSheet(b.seat.x, b.seat.y))
			.map((b) => ({ key: `${b.bu.id}:${b.seat.en}`, en: b.seat.en, ko: b.seat.ko, color: b.bu.color, reading: b.seat.sure === 'invention', at: lifted(b.seat.x, b.seat.y, fitWidth * 0.004) }));
	});
	/** In 3D the clans' seats float as plaques over their ground. */
	const clanPlaques = $derived(
		districts
			.filter((t) => t.clan)
			.map((t) => {
				const [wx, , wz] = t.at;
				return { key: t.id, at: [wx, untrack(() => standOn(wx, wz)), wz] as Vec3, hanja: t.hanja, color: mapColor(t.polity, 'near'), title: t.note, en: t.en, ko: t.ko, polity: t.polity, sure: t.sure };
			})
	);
	/** Castle lords still holding their own town. One name per lord, seated on his own land. */
	const hojok = $derived.by(() => {
		setFishEye(fish);
		if (!realmsOn) return [];
		const marks = hojokMarks(settled);
		const box = (h: (typeof marks)[number]) => hojokBox(ko ? h.ko : h.en, h.hanja, ko, ko ? h.epiKo : h.epi);
		const seated = seatHojok(
			marks,
			(x, y) => {
				const p = layoutProject(lifted(x, y, fitWidth * 0.008));
				return [p.x, p.y];
			},
			box
		);
		return marks.map((h, i) => ({
			...h,
			at: lifted(seated[i].x, seated[i].y, fitWidth * 0.008),
			box: box(h)
		}));
	});
	const hojokSites = $derived(new Set(hojok.flatMap((h) => h.sites)));

	const room = $derived.by(() => {
		const { width, height } = kit.size;
		const items: { key: string; at: [number, number] | null; w: number; h: number; rank: number }[] = [];
		const pin = (at: Vec3, key: string, w: number, h: number, rank: number) => {
			const p = layoutProject(at);
			const on = width > 0 && p.x > -80 && p.y > -40 && p.x < width + 80 && p.y < height + 40;
			items.push({ key, at: on ? [p.x, p.y] : null, w, h, rank });
		};
		if (pillsOn && labels && cities)
			for (const p of pills) {
				pin(p.at, `pill:${p.site.id}`, 108, 26, 0);
				const last = items.at(-1);
				if (last?.at) last.at = [last.at[0], last.at[1] - last.h / 2 - 8];
			}
		for (const { p, at } of places) {
			const cap = seatIn(p.id);
			if (!showPlace(scope, span, cap)) continue;
			const piled = pillsOn && pillIds.has(p.id);
			const lord = hojokSites.has(p.id);
			if (p.kind !== 'river' && !lord && (piled || !labels)) pin(at, `dot:${p.id}`, 12, 12, 0);
			if (!labels || piled || lord) continue;
			const fortRank = military?.forts && FORT_IDS.has(p.id) ? (FORT_RANK[p.id]?.rank ?? 3) : 0;
			if (fortRank && fortQuiet(p.id)) continue;
			if (fortRank) pin(at, p.id, fortRank === 1 ? 132 : 96, fortRank === 1 ? 24 : 20, fortRank === 1 ? 0 : 1);
			else pin(at, p.id, cap ? 84 : 68, 16, cap ? 1 : 2);
		}
		if (labels && realmsOn) for (const h of hojok) pin(h.at, `hojok:${h.id}`, h.box.w, h.box.h, -1);
		if (closeLabels) for (const q of passes) pin(q.pos, `pass:${q.id}`, (ko ? q.ko : q.en).length * 6 + 24, 16, 0);
		/* the Economic layer's own signs come before the towns: a reader who turned them on asked for them */
		if (closeLabels) for (const p of ports) pin(over(p.at, 1.15), `port:${p.id}`, (ko ? p.ko : p.en).length * 7 + 30, 22, p.rank === 1 ? -1 : 0);
		if (hubNames) for (const h of hubs) pin(over(h.at, -0.5), `hub:${h.id}`, (ko ? h.ko : h.en).length * 6.4 + 30, 20, h.signature ? 0 : 1);
		for (const f of farmNames) pin(f.at, `farm:${f.id}`, (ko ? f.ko : f.en).length * 6.4 + 26, 18, f.id === 'hanbat' ? 0 : f.great ? 2 : 3);
		for (const c of crafts) pin(over(c.at, -0.5), `craft:${c.id}`, (ko ? c.ko : c.en).length * 6.8 + 30, 20, -1);
		/* every tomb carries its name and who lies there (Heewon, 2026-12-11), as room allows */
		for (const t of tombSigns) {
			const lies = TOMB_TEXT[t.id]?.lies;
			const w = Math.max((ko ? t.t.ko : t.t.en).length * 6.6, (ko ? (lies?.ko ?? '') : (lies?.en ?? '')).length * 5.6) + 34;
			pin([t.at[0], t.at[1], t.at[2] + t.r], `tomb:${t.id}`, w, lies ? 32 : 20, t.t.rank - 1);
		}
		/* with the gods shown too, their figures and the holy sites' names come first; the map's names give way round them */
		if (labels && (gods || sites))
			nameSpots.boxes.forEach((b, i) =>
				items.push({ key: `holy#${i}`, at: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], w: b.x1 - b.x0, h: b.y1 - b.y0, rank: -2 })
			);
		return keepRoom(items);
	});

	function openPill(p: (typeof pills)[number]) {
		if (p.placeId && onwiki) onwiki(p.placeId);
	}

	function openPlace(p: Place) {
		if (p.kind === 'river') return;
		onwiki?.(p.id);
	}

	const hereMark = $derived.by(() => {
		const p = road?.points[road.here];
		if (!p) return null;
		const [wx, wz] = toMapWorld(p.x, p.y);
		const h = field ? Math.max(0, heightAt(field, p.x, p.y)) : 0;
		const up = scope === 'cosmos' ? 0.7 : scope === 'world' ? 0.34 : 0.18;
		return { at: [wx, lift + h + up, wz] as Vec3, name: ko ? '강림' : 'Kangrim' };
	});

	const skyBase = $derived.by(() => {
		setFishEye(fish);
		const [x, y] = cosmosProject(...SKY_AT);
		return placed(x, y, 0)[1];
	});
</script>

	<CosmosLayer
	{year}
	{ko}
	{scope}
	{layout}
	{data}
	{dem}
	{field}
	{lift}
	{skyBase}
	bind:beamTops
	beamTo={palaceUp}
	mythLabels={!select && labels && !modernOn}
	realmsOnly={godsOn && !labels}
	{rulers}
	labels={labels && !modernOn}
	{rivers}
	{fish}
	{terrain}
	washes={washes && !modernOn}
	modern={modernOn}
	{peoples}
	{nature}
	gold={(gods || sites) && !modernOn}
	{season}
	campsWalk={nomadsOn}
	{mythic}
	{split}
	{pangaea}
	{beginning}
	{onwiki}
	inset={scrollOn ? null : inset}
	bare={scrollOn}
	{shelf}
	insetAlpha={closeAlpha}
	{insetPaint}
	insetFeather={stablePatch ? (patchCapped || !(scope === 'samhan' || scope === 'sphere') ? 0.22 : 0.06) : 0}
/>

{#if scrollOn}
	<ScrollLand {year} {data} look={look ?? 'scroll'} calm={calmOn} inset={scrollGround} window={stablePatch?.box ?? null} land={scrollLand} {lift} {fish} {rivers} {washes} {peoples} trees={nature} {season} campsWalk={nomadsOn} />
{/if}

{#if sky}
	<CosmosSky sun={sky.sun} moon={sky.moon} radius={sky.radius} palaces={sky.palaces} arcs={sky.arcs} opacity={Math.max(0, (split - 0.6) / 0.4)} />
{/if}

{#if forestOn && !scrollOn}
	<MapForest woods={WOODS} {fish} {season} ground={minisGround} metres={forestMetres} size={forestSize} light={kit.palette.light} />
{/if}
<MapMinis active={minisOn && !modernOn} year={slowYear} {fish} ground={minisGround} {ko} {onwiki} boost={minis?.boost} onsite={minis?.onsite} bind:footprints={siteFoot} />

{#if borderWalls.length}
	<BorderWalls walls={borderWalls} height={scrollOn ? wallH * (look === 'scroll' ? 0.42 : 0.3) : wallH} brush={look === 'scroll' && scrollOn} opacity={!scrollOn || look === 'scroll' ? 1 : look === 'mist' ? 0.5 : 0} />
{/if}
{#if farms.length || hubAreas.length}
	<MapAreas areas={[...farms, ...hubAreas]} ground={areaGround} up={fitWidth * 0.0005} land={landAt} />
{/if}
{#if hubs.length || ports.length || crafts.length}
	<MapEconomy {hubs} {ports} {crafts} size={econSize} ground={areaGround} hover={hoverKey} light={kit.palette.light} />
{/if}
{#each farmNames as f (f.id)}
	<KitLabel at={f.at} tone="note" size="xs" moveDelay={0} show={(labels && (f.great || closeLabels) && room.has(`farm:${f.id}`)) || hoverKey === `farm:${f.id}`} title={`${ko ? f.ko : f.en}\n\n${f.note}`}>
		<span class="farm-name" class:great={f.great} class:hanbat={f.id === 'hanbat'} class:hot={hoverKey === `farm:${f.id}`}><span class="material-symbols-outlined" aria-hidden="true">grass</span>{ko ? f.ko : f.en}{#if f.id === 'hanbat'}<small>{ko ? '큰 밭' : 'the big field'}</small>{/if}</span>
	</KitLabel>
{/each}
{#each crafts as c (c.id)}
	<KitLabel at={c.at} drop tone="note" size="xs" moveDelay={0} show={(labels && room.has(`craft:${c.id}`)) || hoverKey === `craft:${c.id}`} title={`${ko ? c.ko : c.en}\n\n${ko ? c.makes.ko : c.makes.en}\n\n${c.note}`}>
		<span class="craft-chip" class:hot={hoverKey === `craft:${c.id}`} style:--hc={c.color}><span class="material-symbols-outlined" aria-hidden="true">construction</span>{ko ? c.ko : c.en}</span>
	</KitLabel>
{/each}
{#each ports as p (p.id)}
	<KitLabel
		at={over(p.at, 1.15)}
		tone="note"
		size="xs"
		moveDelay={0}
		show={(labels && closeLabels && room.has(`port:${p.id}`)) || hoverKey === `port:${p.id}`}
		title={`${ko ? p.ko : p.en}\n\n${p.note}`}
		onclick={p.placeId && onwiki ? () => onwiki(p.placeId!) : undefined}
	>
		<span class="port-chip rank{p.rank}" class:hot={hoverKey === `port:${p.id}`} style:--pc={p.color}><i></i>{ko ? p.ko : p.en}</span>
	</KitLabel>
{/each}
{#each hubs as h (h.id)}
	<!-- a pill under the sign, never over it: the source's name alone, in its resource's colour (Heewon, 2026-12-09) -->
	<KitLabel at={h.at} drop tone="note" size="xs" moveDelay={0} show={(labels && hubNames && room.has(`hub:${h.id}`)) || hoverKey === `hub:${h.id}`} title={`${ko ? h.ko : h.en} · ${ko ? RESOURCE[h.kind].ko : RESOURCE[h.kind].en}\n\n${h.note}`}>
		<span class="hub-chip" class:signature={h.signature} class:hot={hoverKey === `hub:${h.id}`} style:--hc={h.color}><i></i>{ko ? h.ko : h.en}{#if h.signature}<b class="star">★</b>{/if}</span>
	</KitLabel>
{/each}
{#if tombSigns.length}
	<MapTombs tombs={tombSigns} />
{/if}
{#each tombSigns as t (t.id)}
	<!-- a stone-grey pill just south of the tomb: its name alone; hovering tells its kind and story -->
	<KitLabel at={[t.at[0], t.at[1], t.at[2] + t.r]} drop tone="note" size="xs" moveDelay={0} show={(labels && room.has(`tomb:${t.id}`)) || hoverKey === `tomb:${t.id}`} title={`${ko ? t.t.ko : t.t.en} · ${tombKind(t.t)}\n\n${t.t.note}`} onclick={onwiki ? () => onwiki(tombWiki(t.id)) : undefined}>
		{@const lies = TOMB_TEXT[t.id]?.lies}
		<span class="tomb-chip" class:hot={hoverKey === `tomb:${t.id}`} class:legend={t.t.sure === 'story'}
			><span class="material-symbols-outlined" aria-hidden="true">deceased</span><span class="tomb-lines"
				><b>{ko ? t.t.ko : t.t.en}</b>{#if lies}<small>{ko ? lies.ko : lies.en}</small>{/if}</span
			></span
		>
	</KitLabel>
{/each}
{#if forts.length || lineForts.length}
	<MapForts forts={[...forts, ...lineForts]} size={fortSize} />
{/if}
{#each lineForts as f (f.id)}
	{#if labels || hoverKey === `lf:${f.id}`}
		<KitLabel at={[f.at[0], f.at[1] + fortSize * 0.9, f.at[2]]} tone="note" size="xs" moveDelay={0} show={(labels && closeLabels) || hoverKey === `lf:${f.id}`} title={`${ko ? f.ko : f.en}\n\n${f.note}${f.sure === 'invention' ? '\n\n(The name is later; the border is old.)' : ''}`}>
			<span class="line-fort" style:--dc={f.color}><i></i>{unFort(ko ? f.ko : f.en)}</span>
		</KitLabel>
	{/if}
{/each}
{#if peopleFigures.length}
	<!-- a toy the size of a fort's sign: smaller and the crowd reads as dust, not people -->
	<PopulationFigures figures={peopleFigures} size={peopleSize} walkable={walkTo} />
{/if}
{#if capitalBeams.length || cityWalls.length}
	<CapitalBeams beams={capitalBeams} walls={cityWalls} height={fitWidth * 0.26 * nearK ** 0.5} radius={fitWidth * 0.0048 * nearK} />
{/if}
{#if defenceWalls.length}
	<BorderWalls walls={defenceWalls} height={wallH * 0.5} brush={look === 'scroll' && scrollOn} />
{/if}
{#each defences as d (d.id)}
	<!-- a line's rank alone, in its kingdom's colour (its name on hover): the lines carry no names -->
	{#if labels && d.at}
		<KitLabel at={d.at} tone="note" size="xs" moveDelay={0} title={`${ko ? d.ko : d.en}\n\n${d.note}`}>
			<span class="defence-name badge" style:--dc={d.color}><b>{d.depth === 4 ? '◎' : d.depth}</b></span>
		</KitLabel>
	{/if}
{/each}
{#if campaignArcs.length}
	<CampaignArrows arrows={campaignArcs} light={kit.palette.light} />
	{#each campaignArcs as a (a.key)}
		<KitLabel at={a.mid} tone="note" size="xs" moveDelay={0} show={labels || hoverKey === `camp:${a.key}`} title={`${ko ? a.c.ko : a.c.en}\n\n${a.c.note}`}>
			<span class={['campaign', { naval: a.naval, lost: a.lost }]} style:--c={a.color}>
				<b>{a.c.from}{a.c.to && a.c.to !== a.c.from ? `–${String(a.c.to).slice(-2)}` : ''}</b>{ko ? a.c.ko : a.c.en}{#if a.c.troops}<small>{a.c.troops >= 1e6 ? `${(a.c.troops / 1e6).toFixed(1)}M` : `${Math.round(a.c.troops / 1000)}k`}</small>{/if}
			</span>
		</KitLabel>
		{#if a.c.battle && !monthly}
			<KitLabel at={a.tip} tone="note" size="xs" moveDelay={0} show={labels}>
				<span class="battle" style:--c={a.color}><i aria-hidden="true">⚔</i>{ko ? a.c.battle.ko : a.c.battle.en}</span>
			</KitLabel>
		{/if}
	{/each}
{/if}
{#if fires.length}
	<BattleFires {fires} size={fitWidth * 0.02 * nearK ** 0.6} />
	{#if monthly}
		{#each fires as f (f.key)}
			<KitLabel at={[f.at[0], f.at[1] + fitWidth * 0.042 * nearK ** 0.6, f.at[2]]} tone="note" size="xs" moveDelay={0} show={labels}>
				<span class="battle fire" style:--c={f.color}><i aria-hidden="true">🔥</i>{ko ? f.ko : f.en}</span>
			</KitLabel>
		{/each}
	{/if}
{/if}
{#if areas.length || corridors.length}
	<!-- a battlefield or marsh tinted on the ground; a pass's road a dark band through the range, the road dashed down it -->
	<MapAreas {areas} strips={corridors} ground={areaGround} up={fitWidth * 0.0006} />
{/if}
{#if rope}
	<SkyRope at={rope.at} height={rope.height} />
{/if}

{#if anyGods}
	<CosmosGods spots={anyGods.spots} height={anyGods.height} {ko} {onwiki} names={labels} {pointer} bind:hovered={godHover} bind:nameBoxes={godNames} />
{/if}


{#each landforms as l (l.id)}
	{@const slot = nameSpots.slots.get(l.id)}
	{#if slot}
		<KitLabel at={l.at} tone="note" size="xs" moveDelay={0}>
			<span class="landform" style:translate="{slot.dx}px {slot.dy}px">{ko ? l.ko : l.en}</span>
		</KitLabel>
	{/if}
{/each}

{#each woodNames as w (w.id)}
	{@const slot = nameSpots.slots.get(`wood:${w.id}`)}
	{#if slot}
		<KitLabel at={w.at} tone="note" size="xs" moveDelay={0} title={`${ko ? w.ko : w.en}\n\n${w.note}`}>
			<span class="wood-name" style:translate="{slot.dx}px {slot.dy}px"><i></i>{ko ? w.ko : w.en}</span>
		</KitLabel>
	{/if}
{/each}

{#each islands as i (i.id)}
	{@const slot = nameSpots.slots.get(i.id)}
	{#if slot}
		<KitLabel at={i.at} tone="note" size="xs" minor moveDelay={0}>
			<span class="island" style:translate="{slot.dx}px {slot.dy}px">{ko ? i.ko : i.en}</span>
		</KitLabel>
	{/if}
{/each}

{#each holy as h (h.id)}
	{@const slot = nameSpots.slots.get(h.id)}
	{@const open = (id?: string) => (id && onwiki ? () => onwiki(id) : undefined)}
	{#if h.flame && flameH > 0}
		<HolyFlame at={h.at} height={flameH} />
	{/if}
	{#if (slot && labels) || hoverKey === h.id}
		<!-- centred on its point: the mark is the place, the name sits off it where it is clear -->
		<KitLabel at={h.at} tone="note" size="xs" moveDelay={0}>
			<span class="holy-at">
				<i class={['holy-dot', { peak: h.mountain }]} aria-hidden="true"></i>
				<!-- Mythical: a gold pill with the name in the reader's language alone -->
				<button type="button" class="myth-pill" style:translate="{slot?.dx ?? 0}px {slot?.dy ?? 0}px" disabled={!open(h.wiki)} onclick={open(h.wiki)}>
					<span class="material-symbols-outlined" aria-hidden="true">{h.icon}</span>{ko ? h.ko : h.en}
				</button>
			</span>
		</KitLabel>
	{/if}
{/each}

{#each holyMarks as m (m.key)}
	{@const slot = nameSpots.slots.get(m.key)}
	<KitLabel at={m.at} tone="note" size="xs" moveDelay={0}>
		<span class="holy-at">
			<i class={['holy-dot', { peak: m.mountain }]} aria-hidden="true"></i>
			{#if (slot && closeIn && labels) || hoverKey === m.key}
				<button
					type="button"
					class="myth-pill small"
					style:translate="{slot?.dx ?? 0}px {slot?.dy ?? 0}px"
					disabled={!m.wiki || !onwiki}
					onclick={m.wiki && onwiki ? () => onwiki(m.wiki!) : undefined}>{ko ? m.ko : m.en}</button
				>
			{/if}
		</span>
	</KitLabel>
{/each}

{#if hanul}
	<CosmosHanul
		at={hanul.at}
		radius={hanul.radius}
		base={hanul.base}
		opacity={Math.max(0, (split - 0.6) / 0.4)}
		light={kit.palette.light}
		{ko}
		onopen={onwiki ? () => onwiki('heaven') : undefined}
	/>
{/if}

{#if road && road.points.length}
	<RoadThread points={road.points} here={road.here} {lift} {field} {scope} />
{/if}
{#if hereMark}
	<KitLabel at={hereMark.at} tone="accent" accent="#e23b3a" size="sm" round>
		{hereMark.name}
	</KitLabel>
{/if}

{#each places as { p, at, name, mark, rank, note } (p.id)}
	{#if select}
		<KitLabel {at} tone="note" size="xs" minor show={scope === 'samhan'}>
			<span class="place quiet" title={name}><i></i></span>
		</KitLabel>
	{:else}
		<KitLabel
			{at}
			lift={p.kind !== 'river'}
			aside={p.kind === 'river'}
			tone="note"
			size="xs"
			minor={!seatIn(p.id)}
			title={note ? `${name}\n\n${note}` : name}
			show={(labels && room.has(p.id) && !beginning && !(military?.forts && FORT_IDS.has(p.id) && fortQuiet(p.id))) || hoverKey === p.id}
			onclick={p.kind === 'river' ? undefined : () => openPlace(p)}
		>
			{#if p.kind === 'river'}
				<span class={['river-name', { back: focus }]}>{name}</span>
			{:else}
				{@const cap = capitalIn(p.id, year)}
				{@const second = !cap && secondCapitalIn(p.id, year)}
				<span class={['place', mark, mark === 'fort' && military?.forts ? `rank${rank}` : '', { capital: cap, second, back: stepsBack(mark, cap || second) }]}><i></i>{mark === 'fort' ? unFort(name) : name}</span>
			{/if}
		</KitLabel>
	{/if}
{/each}

{#each realms as r (r.key)}
	<KitLabel at={r.at} tone="note" size={r.minor ? 'sm' : 'lg'} moveDelay={0} show={labels && realmsOn && (!r.lesser || stateletsOn)}>
		{@const nm = ko ? r.korean || r.label : r.label}
		<span class={['realm', { small: r.minor, statelet: r.statelet, lesser: r.lesser, flagged: !!r.flag }]} style:--c={r.color} style:--ink={inkOn(r.color)} style:translate="0 {realmNudge.dy.get(r.key) ?? 0}px">
			{#if r.statelet}
				<!-- each Gaya statelet's round purple banner, waiting for its own device -->
				<span class="gaya-flag" aria-hidden="true"></span>
			{:else if r.flag}
				<img class="flag" src={r.flag} alt="" decoding="async" />
			{/if}
			{#if r.statelet && !ko && / /.test(nm)}
				<!-- "Great / Gaya": the statelet's word above the league's -->
				<span class="name">{nm.slice(0, nm.lastIndexOf(' '))}<br />{nm.slice(nm.lastIndexOf(' ') + 1)}</span>
			{:else}
				<span class="name">{nm}</span>
			{/if}
		</span>
	</KitLabel>
{/each}

<!-- the great realms of the sheet's two edges, in the characters of the records: the dynasty of the year over China, Wa (later Japan) over the islands -->
{#each realms as r (r.key)}
	{#if r.han && !r.minor}
		<KitLabel at={r.at} tone="note" size="lg" moveDelay={0} lift show={realmsOn && scope === 'samhan'}>
			<span class="realm-han" lang="zh-Hant" style:--c={r.color} style:translate="0 {realmNudge.dy.get(r.key) ?? 0}px" title="{r.label} · {r.korean}">{r.han}</span>
		</KitLabel>
	{/if}
{/each}

{#each tribes as t (t.id)}
	<KitLabel at={t.at} tone="note" size="sm" moveDelay={0} show={labels && tribesOn}>
		<span class={['tribe', { scripted: !!t.native }]} title={t.native ? `${t.native.latin}: ${t.culture}` : t.culture}>
			{#if t.native}
				<!-- the people's name in the script of their heirs' tongue, top to bottom -->
				<span class="script" lang={t.native.lang}>{t.native.text}</span>
			{/if}
			<span class="words">
				<span class="name">{ko ? t.ko : t.en}</span>
				<span class="epi">{ko ? t.epithet.ko : t.epithet.en}</span>
			</span>
		</span>
	</KitLabel>
{/each}

{#if view3d && clanPlaques.length}
	<ClanPlaques plaques={clanPlaques} size={fitWidth * 0.0085 * holdK} hover={hoverKey} />
{/if}
{#each buSeats as b (b.key)}
	<KitLabel at={b.at} tone="note" size="xs" moveDelay={0} show={labels && districtsOn}>
		<span class="bu-seat" style:--c={b.color} title={b.reading ? `${b.en}: the seat is a reading` : b.en}>
			<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 11V5h2V3h1.5v2h1V2h1v3h1V3H9v2h2v6H7V8.5a1 1 0 0 0-2 0V11Z" /></svg>{ko ? b.ko : b.en}
		</span>
	</KitLabel>
{/each}
{#each districts as t (t.id)}
	<KitLabel at={t.at} tone="note" size="sm" moveDelay={0} show={labels && districtsOn && !(view3d && t.clan)}>
		{#if t.clan}
			<!-- a great clan's home: its name in its own characters, written down, as on a seal -->
			<span class="clan-seat" title="{ko ? t.ko : t.en}: {t.note}">{t.hanja}</span>
		{:else}
			<span class="district" title={t.note}>{ko ? t.ko : t.en}</span>
		{/if}
	</KitLabel>
{/each}

{#if scrollOn && look !== 'scroll' && cities && !beginning && hearths.length}
	<Hearths towns={hearths} size={Math.max((fishScale() * 2.6) / 50, fitWidth * 0.0085 * holdK)} night={!kit.palette.light} />
{/if}
{#if nomads.length}
	<NomadCamps camps={nomads} light={kit.palette.light} drawn={scrollOn} />
{/if}
{#each camps as c (c.id)}
	<KitLabel at={c.at} tone="note" size="sm" moveDelay={0} show={labels && campsOn}>
		<span class="camp" title={c.note ?? ''} style:--camp={c.color}>{ko ? c.name.ko : c.name.en}<span class="han">{c.name.han}</span></span>
	</KitLabel>
{/each}

{#each hojok as h (h.id)}
	<KitLabel at={h.at} tone="note" size="sm" moveDelay={0} show={labels && realmsOn && room.has(`hojok:${h.id}`)}>
		<HojokMark hanja={h.hanja} name={ko ? h.ko : h.en} epithet={ko ? h.epiKo : h.epi} color={h.color} />
	</KitLabel>
{/each}

{#each places as { p, at, mark } (`dot:${p.id}`)}
	{#if !select && p.kind !== 'river' && room.has(`dot:${p.id}`) && !(labels && room.has(p.id))}
		<KitLabel {at} tone="note" size="xs" show={!beginning} onclick={() => openPlace(p)}>
			<span class={['place', 'dot-only', 'capital', mark]}><i></i></span>
		</KitLabel>
	{/if}
{/each}

{#each pills as p (p.site.id)}
	<KitLabel
		at={p.at}
		tone="accent"
		accent={p.color}
		size="sm"
		round
		moveDelay={0}
		lift
		show={labels && cities && room.has(`pill:${p.site.id}`) && !beginning}
		onclick={() => openPill(p)}
		title={p.name}
	>
		<span class="model-pill">{p.name}</span>
	</KitLabel>
{/each}

{#each passes as q (q.id)}
	<KitLabel at={q.pos} tone="note" size="xs" moveDelay={0} show={(labels && closeLabels && room.has(`pass:${q.id}`)) || hoverKey === `pass:${q.id}`} title={q.title} onclick={q.wiki && onwiki ? () => onwiki(q.wiki!) : undefined}>
		<span class="place pass {q.kind}" class:warned={!!q.warned}><i></i>{ko ? q.ko : q.en}</span>
	</KitLabel>
{/each}

{#if wall}
	{#if labels && closeLabels}
		<KitLabel at={wall.label} tone="note" size="xs" moveDelay={0} onclick={onwiki ? () => onwiki(WESTERN_WALL.wiki) : undefined}>
			<span class="wall-name"><i></i>{ko ? WESTERN_WALL.ko : WESTERN_WALL.en}</span>
		</KitLabel>
	{/if}
{/if}

{#if shipRoads.length}
	<RouteShips roads={shipRoads} size={fitWidth * 0.032 * holdK} pace={fitWidth * 0.022} />
{/if}
{#each routes as r (r.id)}
	<!-- a road of light, not a cord: a soft halo, a thin bright thread, and small pulses of its own colour running
	     the way the goods went, closer together on the busier roads -->
	{@const dash = lineW(0.17 / Math.sqrt(r.ships))}
	<MapLine points={r.pts} radius={lineW(r.river ? 0.004 : 0.0075)} color={r.color} opacity={kit.palette.light ? 0.5 : 0.24} glow smooth additive={!kit.palette.light} />
	<MapLine points={r.pts} radius={lineW(r.river ? 0.0014 : 0.0021)} color={r.thread} opacity={kit.palette.light ? 1 : 0.85} glow smooth />
	<MapLine points={r.pts} radius={lineW(r.river ? 0.0026 : 0.004)} color={r.pulse} dash={dash} duty={Math.min(0.55, lineW(0.034) / dash)} flow={lineW(0.07) / dash} glow smooth whiten={0} additive={!kit.palette.light} />
	{#if labels && closeLabels}
		<KitLabel at={r.label} tone="note" size="xs" moveDelay={0} title={r.goods ? `${r.note}\n\n${r.goods.en}` : r.note}>
			<span class="route-name" style:--rc={r.color}
				>{ko ? r.ko : r.en}</span
			>
		</KitLabel>
	{/if}
{/each}

{#each modernLines as pts, i (i)}
	<MapLine points={pts} radius={lineW(0.0017)} color={kit.palette.light ? '#4a4f57' : '#eef1f5'} edge={kit.palette.light ? '#1c1f24' : '#8a929c'} dash={lineW(0.011)} duty={0.7} />
{/each}
{#each modernNames.countries as c (c.id)}
	<KitLabel at={c.pos} tone="note" size="xs" moveDelay={0}>
		<span class="modern-country">{ko ? c.ko : c.en}</span>
	</KitLabel>
{/each}
{#each modernNames.cities as c (c.id)}
	<KitLabel at={c.pos} tone="note" size="xs" moveDelay={0}>
		<span class="modern-city" class:big={c.rank === 1}><i></i>{ko ? c.ko : c.en}</span>
	</KitLabel>
{/each}

{#if godPeaks.length}
	<PeakGlow peaks={godPeaks} size={0.075} cap={peakCap} />
{/if}
<HoverMark at={markAt} radius={markR} />
<MapHoverCard card={hoverCard} {pointer} {ko} />

{#if select}
	<StageSites
		anchors={anchorsFor(layout)}
		active={select.active}
		{year}
		{ko}
		{scope}
		{placed}
		{lifted}
		onselect={select.onselect}
		{onscope}
	/>
{/if}

<style lang="scss">
	/*
	 * A nation's name (Heewon, 2026-12-10): smaller and quieter, set on its own colour, the banner itself
	 * standing at the pill's head with no frame round it, larger than the letters.
	 */
	.realm {
		display: inline-flex;
		transition: translate 260ms ease;
		align-items: center;
		gap: 0;
		font-family: var(--serif);
		font-size: 0.86em;
		font-style: normal;
		font-weight: 650;
		letter-spacing: 0.14em;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
		& .name {
			padding: 0.34em 0.75em 0.32em 0.7em;
			border-radius: 999px;
			background: color-mix(in srgb, var(--c) 92%, #000 8%);
			color: var(--ink);
			box-shadow: 0 1px 5px rgb(0 0 0 / 0.35), inset 0 0 0 1px rgb(255 255 255 / 0.22);
			text-shadow: none;
		}
		&.flagged .name {
			margin-left: -0.55em;
			padding-left: 0.95em;
		}
		& .flag {
			position: relative;
			z-index: 1;
			height: 2.1em;
			width: auto;
			filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.5));
		}
		&.small {
			font-size: 0.74em;
			letter-spacing: 0.1em;
		}
		/* a Gaya statelet: its name in two lines on its purple, a round purple banner at its head */
		&.statelet {
			font-size: 0.7em;
			letter-spacing: 0.1em;
			& .name {
				padding: 0.38em 0.8em 0.36em 1.05em;
				margin-left: -0.7em;
				border-radius: 0.9em;
				line-height: 1.12;
				text-align: center;
			}
		}
		/* a lesser statelet: the same banner and name, much smaller, so the six lead */
		&.statelet.lesser {
			font-size: 0.42em;
			opacity: 0.92;
		}
		& .gaya-flag {
			position: relative;
			z-index: 1;
			width: 2.2em;
			height: 2.2em;
			flex: none;
			border-radius: 50%;
			background: radial-gradient(circle at 35% 30%, #c9a6ff 0 12%, #7c3aed 55%, #4c1d95 100%);
			box-shadow: 0 0 0 0.14em #f3e8ff, 0 1px 4px rgb(0 0 0 / 0.5);
		}
	}

	/* a realm's name in the records' own characters, set large over its land: pale fill, the realm's colour as a glow */
	.realm-han {
		display: block;
		margin-bottom: 0.7em;
		font-family: 'LXGW WenKai TC', 'Noto Serif TC', 'Noto Serif CJK TC', 'Songti TC', 'STSong', 'Batang', serif;
		font-size: 4.2em;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.02em;
		white-space: nowrap;
		color: #fff6e2;
		opacity: 0.94;
		text-shadow: 0 0 0.16em var(--c, #b45309), 0 0 0.5em var(--c, #b45309), 0 2px 6px rgb(0 0 0 / 0.85);
		pointer-events: none;
		transition: translate 260ms ease;
		:global(html[data-theme='light']) & {
			color: #1a140c;
			text-shadow: 0 0 0.12em #fff, 0 0 0.4em #fff;
		}
	}

	.tribe {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.05em;
		padding: 0.18em 0.6em 0.22em;
		border: none;
		border-radius: 0.55em;
		background: rgb(12 10 8 / 0.72);
		color: #fff;
		font-weight: 650;
		letter-spacing: -0.03em;
		text-shadow: none;
		& .name {
			line-height: 1.1;
		}
		& .epi {
			font-size: 0.72em;
			font-weight: 500;
			letter-spacing: 0.02em;
			opacity: 0.72;
			text-transform: lowercase;
		}
		& .words {
			display: inline-flex;
			flex-direction: column;
			align-items: center;
			gap: 0.05em;
		}
		&.scripted {
			flex-direction: row;
			gap: 0.4em;
			padding-left: 0.4em;
		}
		/* Mongolian and Manchu run top to bottom, columns left to right */
		& .script {
			writing-mode: vertical-lr;
			font-family: 'Noto Sans Mongolian', 'Mongolian Baiti', serif;
			font-size: 1.3em;
			font-weight: 400;
			line-height: 1;
			letter-spacing: 0;
		}
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.88);
			color: #1a140c;
		}
	}

	/* a great clan's seat: its surname in hanja, top to bottom, in Baekje's gold on a dark seal */
	.clan-seat {
		writing-mode: vertical-rl;
		text-orientation: upright;
		padding: 0.3em 0.12em;
		border-radius: 0.3em;
		background: rgb(20 14 8 / 0.72);
		color: #f2c14e;
		font-family: 'LXGW WenKai TC', 'Nanum Brush Script', serif;
		font-size: 1.05em;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.08em;
		text-shadow: none;
		box-shadow: 0 0 0 1px rgb(242 193 78 / 0.45);
	}

	/* a kingdom's inner division: faint italic, under the realm names and the lords */
	/* a campaign's name over its arc: the year in the side's colour, the host's size small after */
	.campaign {
		display: inline-flex;
		align-items: baseline;
		gap: 0.4em;
		padding: 0.2em 0.6em;
		border-radius: 0.45em;
		background: rgb(14 10 8 / 0.78);
		border-left: 0.3em solid var(--c);
		color: #fff4e6;
		font-size: 0.82em;
		font-weight: 600;
		white-space: nowrap;
		box-shadow: 0 1px 5px rgb(0 0 0 / 0.4);
		& b {
			color: var(--c);
			font-variant-numeric: tabular-nums;
			filter: brightness(1.35);
		}
		& small {
			font-size: 0.8em;
			opacity: 0.75;
		}
		&.naval {
			border-left-style: double;
			border-left-width: 0.42em;
		}
		&.lost {
			opacity: 0.88;
		}
	}
	/* where it struck: crossed swords and the battle's name */
	.battle {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.12em 0.5em 0.12em 0.35em;
		border-radius: 999px;
		background: color-mix(in srgb, var(--c) 82%, #000);
		color: #fff;
		font-size: 0.78em;
		font-weight: 650;
		white-space: nowrap;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.45);
		& i {
			font-style: normal;
		}
	}
	/* a bu's key fortress: a castle and its name in the bu's own red */
	.bu-seat {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.16em 0.5em 0.16em 0.35em;
		border-radius: 0.4em;
		background: color-mix(in srgb, var(--c) 88%, #000);
		color: #fff4ea;
		font-size: 0.8em;
		font-weight: 650;
		letter-spacing: 0.03em;
		white-space: nowrap;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.45), inset 0 0 0 1px rgb(255 255 255 / 0.2);
		& svg {
			width: 1em;
			height: 1em;
			fill: currentColor;
		}
	}
	.district {
		font-style: italic;
		font-size: 0.82em;
		font-weight: 550;
		letter-spacing: 0.02em;
		white-space: nowrap;
		color: color-mix(in srgb, var(--fg) 62%, transparent);
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
	}

	/* a tribe's camp: no realm, so no capitals, just its name in its own shade and the annals' characters */
	.camp {
		font-style: italic;
		font-size: 0.8em;
		font-weight: 600;
		white-space: nowrap;
		color: color-mix(in srgb, var(--camp) 55%, var(--fg));
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
		.han {
			margin-left: 0.3em;
			font-style: normal;
			font-weight: 500;
			opacity: 0.7;
		}
	}

	.river-name {
		font-style: italic;
		font-weight: 600;
		letter-spacing: 0.01em;
		color: #7eb6e0;
		text-shadow: 0 0 4px #0c1018, 0 1px 2px #0c1018;
		:global(html[data-theme='light']) & {
			color: #5a9fd4;
			text-shadow: 0 0 4px #f4f7fb, 0 1px 1px #f4f7fb;
		}
	}

	/* an island: upright spaced small capitals in sea blue with a ripple under, unlike the land's italic names */
	.island {
		display: inline-block;
		padding-bottom: 0.15em;
		font-family: var(--serif);
		font-size: 0.82em;
		font-variant: small-caps;
		letter-spacing: 0.12em;
		white-space: nowrap;
		color: #9fd6ef;
		background: radial-gradient(circle at 50% 100%, transparent 0.18em, currentColor 0.2em 0.26em, transparent 0.28em) 0 100% / 0.5em 0.3em repeat-x;
		text-shadow: 0 0 4px #06121c, 0 1px 2px #06121c;
		:global(html[data-theme='light']) & {
			color: #1f5f86;
			text-shadow: 0 0 4px #fff, 0 0 2px #fff;
		}
	}
	/* a range or a plateau: spaced small capitals, like a cartographer's name for the land itself */
	.landform {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		font-family: var(--serif);
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.22em;
		font-size: 0.95em;
		font-weight: 600;
		color: color-mix(in srgb, #6b4219 85%, transparent);
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
		:global(html[data-theme='dark']) & {
			color: #e0b778;
		}
	}
	.holy-at {
		position: relative;
		display: grid;
		place-items: center;
	}
	.holy-dot {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 5px;
		height: 5px;
		margin: -2.5px 0 0 -2.5px;
		border-radius: 50%;
		background: #c8961e;
		box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--bg) 80%, transparent);
		/* a mountain: a small gold peak, its foot on the summit's point */
		&.peak {
			width: 9px;
			height: 8px;
			margin: -7px 0 0 -4.5px;
			border-radius: 0;
			box-shadow: none;
			clip-path: polygon(50% 0, 100% 100%, 0 100%);
			filter: drop-shadow(0 0 1px var(--bg));
		}
		&.mini {
			position: static;
			flex-shrink: 0;
			margin: 0 0.25em 0 0;
			width: 4px;
			height: 4px;
			&.peak {
				width: 7px;
				height: 6px;
				margin: 0 0.25em 0 0;
			}
		}
	}
	/*
	 * Mythical: a gold pill, black text, one language (Heewon, 2026-12-09). No other layer uses gold
	 * pills, so a holy place or a god reads as myth before its name is read.
	 */
	.myth-pill {
		all: unset;
		display: inline-flex;
		align-items: center;
		gap: 0.2em;
		width: max-content;
		white-space: nowrap;
		padding: 0.14em 0.6em 0.18em 0.45em;
		border-radius: 999px;
		background: var(--myth-foil);
		color: #120c02;
		font-weight: 650;
		font-style: normal;
		letter-spacing: 0.01em;
		line-height: 1.15;
		box-shadow: 0 0 0 1px var(--myth-edge), inset 0 1px 0 rgb(255 255 255 / 0.55), var(--myth-glow), 0 1px 4px rgb(0 0 0 / 0.45);
		pointer-events: auto;
		cursor: pointer;
		& .material-symbols-outlined {
			font-size: 1.2em;
			vertical-align: -0.2em;
		}
		&.small {
			font-size: 0.86em;
			padding: 0.1em 0.5em 0.13em;
		}
		&:disabled {
			cursor: default;
		}
		&:not(:disabled):hover {
			background: var(--myth-foil-hot);
			filter: brightness(1.08);
		}
	}
	.place {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		white-space: nowrap;
		color: var(--fg);
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
		& i {
			width: 0.45em;
			height: 0.45em;
			border-radius: 50%;
			background: var(--fg);
			box-shadow: 0 0 0 1.5px var(--bg);
		}
		&.capital {
			font-weight: 700;
			& i {
				background: var(--gold);
				box-shadow: 0 0 0 1.5px var(--bg), 0 0 0 2.5px var(--gold);
			}
		}
		/* a second capital (Gungnae, Hanseong): the capital's ring, hollow */
		&.second {
			font-weight: 600;
			& i {
				background: var(--bg);
				box-shadow: 0 0 0 1.5px var(--gold), 0 0 0 2.5px var(--bg);
			}
		}
		&.quiet {
			/* The picker: places without a model stay on the map, small and quiet. */
			opacity: 0.38;
			& i {
				width: 0.35em;
				height: 0.35em;
				box-shadow: none;
			}
		}
	}

	.place.dot-only {
		padding: 0;
		gap: 0;
		text-shadow: none;
		& i {
			width: 7px;
			height: 7px;
		}
	}

	/*
	 * Each kind of place has its own mark, so a reader tells a peak from a fort from a harbour at a glance:
	 * a triangle for a mountain, a castle for a fortress, an anchor for a port, a saddle for a pass,
	 * a small diamond for a site inside a city. The mark is a mask, so it takes the text colour (gold on a capital).
	 */
	.place:is(.mountain, .fort, .port, .pass, .site) i {
		border-radius: 0;
		box-shadow: none;
		background: var(--fg);
		filter: drop-shadow(0 0 1.5px var(--bg)) drop-shadow(0 0 1px var(--bg));
		mask: var(--mark) center / contain no-repeat;
	}
	.place.mountain i {
		width: 0.7em;
		height: 0.62em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 10'%3E%3Cpath d='M6 0 12 10H0Z'/%3E%3C/svg%3E");
	}
	.place.fort i {
		width: 0.8em;
		height: 0.8em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M1 11V1.5h2.2v2h1.7v-2h2.2v2h1.7v-2H11V11H7.6V8.4a1.6 1.6 0 0 0-3.2 0V11Z'/%3E%3C/svg%3E");
	}
	.place.port i {
		width: 0.8em;
		height: 0.8em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M6 .4a1.5 1.5 0 0 1 .6 2.88V4.3h2v1.2h-2v4.9c1.5-.2 2.7-1.2 3-2.6l-.9.2L10.4 6l1 2.2-.8-.2C10.1 10.2 8.2 11.6 6 11.6S1.9 10.2 1.4 8l-.8.2L1.6 6l1.7 2-.9-.2c.3 1.4 1.5 2.4 3 2.6V5.5h-2V4.3h2V3.28A1.5 1.5 0 0 1 6 .4Zm0 1a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1Z'/%3E%3C/svg%3E");
	}
	.place.pass i {
		width: 0.85em;
		height: 0.6em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 10'%3E%3Cpath d='M0 10 4 1l3 5 3-5 4 9H11L10 6.5 8 10H6L4 6.5 3 10Z'/%3E%3C/svg%3E");
	}
	/* a ford: two wave strokes; a gorge or field of battle: crossed swords; a shore a fleet must take: an anchor's flukes on a line */
	.place.pass.ford i {
		width: 0.85em;
		height: 0.6em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 10'%3E%3Cpath d='M0 3.2c2.3-2 4.7-2 7 0s4.7 2 7 0v2c-2.3 2-4.7 2-7 0s-4.7-2-7 0Zm0 4.6c2.3-2 4.7-2 7 0s4.7 2 7 0V10c-2.3 1.5-4.7 1.5-7-.2s-4.7-1.7-7-.2Z'/%3E%3C/svg%3E");
	}
	.place.pass.gorge i {
		width: 0.75em;
		height: 0.75em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M1 0 7.4 6.4 6.4 7.4 0 1V0Zm10 0h1v1L5.6 7.4 4.6 6.4ZM2.6 8.4l1-1 1 1-1.8 1.8.8.8-.9.9-.8-.8L.9 12 0 11.1l.9-.9-.8-.8.9-.9.8.8Zm6.8 0 1.8 1.8.8-.8.9.9-.8.8.9.9-.9.9-.9-.9-.8.8-.9-.9.8-.8L7.4 8.4l1-1Z'/%3E%3C/svg%3E");
	}
	.place.pass.shore i {
		width: 0.85em;
		height: 0.7em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 11'%3E%3Cpath d='M6.3 0h1.4v6.2L10 4.4l.9 1L7 8.6 3.1 5.4l.9-1 2.3 1.8ZM0 9.2c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0V11c-2.3 1.4-4.7 1.4-7 0s-4.7-1.4-7 0Z'/%3E%3C/svg%3E");
	}
	/* a gate someone warned must be held: an alarm-red plaque (below) */
	.place.pass.warned {
		font-weight: 650;
	}
	.place.site i {
		width: 0.5em;
		height: 0.5em;
		--mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M5 0 10 5 5 10 0 5Z'/%3E%3C/svg%3E");
	}
	.place.capital:is(.fort, .port) i {
		background: var(--gold);
	}
	.place.pass {
		font-style: italic;
		font-size: 0.92em;
		letter-spacing: 0.02em;
	}

	/*
	 * One look per layer, so a reader tells the kinds apart before reading them:
	 * Political, a town upright in warm white (a capital bold, its dot gold-ringed);
	 * Natural, a peak in earth italic and a river in blue italic;
	 * Economic, a port in a sea-teal sans; Military, a fortress in small caps, on a red plaque by
	 * its weight in the wars, and a strategic place in ember italic; Mythical, the gold of the holy sites.
	 */
	.place.city {
		font-style: normal;
		letter-spacing: 0.01em;
		color: #f6ecdb;
		:global(html[data-theme='light']) & {
			color: #1f1810;
		}
	}
	.place.mountain {
		font-style: italic;
		color: #ecc995;
		:global(html[data-theme='light']) & {
			color: #6b4219;
		}
	}
	.place.site {
		font-style: normal;
		font-size: 0.88em;
	}
	.place.port {
		font-family: var(--ui, sans-serif);
		font-style: normal;
		font-weight: 600;
		font-size: 0.88em;
		letter-spacing: 0.02em;
		color: #7fe3d4;
		:global(html[data-theme='light']) & {
			color: #0d6457;
		}
	}
	.place.fort {
		font-family: var(--ui, sans-serif);
		font-style: normal;
		font-variant: small-caps;
		font-weight: 650;
		letter-spacing: 0.05em;
		color: #f3cdb9;
		:global(html[data-theme='light']) & {
			color: #7a2414;
		}
		/* with Military on, every fort is one small red pill with the fort icon (Heewon, 2026-12-09: the red, at the small size);
		   the forts a war turned on get a gilt rim */
		&.rank1,
		&.rank2,
		&.rank3,
		:global(html[data-theme='light']) &.rank1,
		:global(html[data-theme='light']) &.rank2,
		:global(html[data-theme='light']) &.rank3 {
			padding: 0.08em 0.48em 0.12em 0.36em;
			border-radius: 999px;
			background: rgb(122 33 20 / 0.92);
			color: #fff0e4;
			font-variant: normal;
			letter-spacing: 0.02em;
			text-shadow: none;
			box-shadow: 0 1px 3px rgb(0 0 0 / 0.5);
			& i {
				background: #ffd2a6;
				filter: none;
			}
		}
		&.rank1,
		:global(html[data-theme='light']) &.rank1 {
			font-weight: 750;
			box-shadow: 0 0 0 1px #d9a35a, 0 1px 4px rgb(0 0 0 / 0.55);
		}
		&.rank3 {
			opacity: 0.85;
		}
	}
	.place.pass {
		color: #ffb48f;
		:global(html[data-theme='light']) & {
			color: #8a2e12;
		}
		&.warned,
		:global(html[data-theme='light']) &.warned {
			padding: 0.1em 0.5em 0.14em 0.38em;
			border-radius: 3px;
			background: rgb(118 20 10 / 0.88);
			color: #fff;
			text-shadow: none;
			box-shadow: 0 0 0 1px #ff6a4a;
			& i {
				background: #ffb08a;
				filter: none;
			}
		}
	}
	/* the names of the layers not asked for step back */
	.place.back,
	.river-name.back {
		opacity: 0.5;
		font-size: 0.88em;
		font-weight: 500;
	}

	/* the Western Wall's name: small caps in stone colour, with the castle mark */
	.wall-name {
		display: inline-flex;
		align-items: center;
		gap: 0.35em;
		font-family: var(--serif);
		font-variant: small-caps;
		font-weight: 650;
		letter-spacing: 0.08em;
		white-space: nowrap;
		color: #e9dcc2;
		text-shadow: 0 0 5px #0c0a08, 0 0 2px #0c0a08;
		& i {
			width: 0.85em;
			height: 0.85em;
			background: currentColor;
			mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M1 11V1.5h2.2v2h1.7v-2h2.2v2h1.7v-2H11V11H7.6V8.4a1.6 1.6 0 0 0-3.2 0V11Z'/%3E%3C/svg%3E") center / contain no-repeat;
		}
		:global(html[data-theme='light']) & {
			color: #3a2c1e;
			text-shadow: 0 0 4px #fff, 0 0 2px #fff;
		}
	}

	/* a sea road's name, in its kingdom's colour, italic like a cartographer's */
	/* the Economic layer: a port as an anchored chip, the great harbours in gold; a resource hub as a hex-marked tag */
	.wood-name {
		display: inline-flex;
		align-items: center;
		gap: 0.25em;
		font-style: italic;
		font-weight: 600;
		font-size: 0.9em;
		white-space: nowrap;
		color: #9fd48a;
		text-shadow: 0 0 4px #0c1018, 0 1px 2px #0c1018;
		:global(html[data-theme='light']) & {
			color: #2f5e2a;
			text-shadow: 0 0 4px #fff, 0 0 2px #fff;
		}
		i {
			width: 0.75em;
			height: 0.85em;
			background: currentColor;
			clip-path: polygon(50% 0, 95% 72%, 58% 72%, 58% 100%, 42% 100%, 42% 72%, 5% 72%);
		}
	}
	.port-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.12em 0.5em 0.12em 0.35em;
		border-radius: 999px;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.86em;
		letter-spacing: 0.02em;
		white-space: nowrap;
		color: #eaf7f4;
		background: color-mix(in srgb, #0d3b44 82%, var(--pc));
		border: 1px solid color-mix(in srgb, var(--pc) 70%, #fff);
		box-shadow: 0 1px 3px #0008;
		i {
			width: 0.9em;
			height: 0.9em;
			background: currentColor;
			mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M6 .4a1.5 1.5 0 0 1 .6 2.88V4.3h2v1.2h-2v4.9c1.5-.2 2.7-1.2 3-2.6l-.9.2L10.4 6l1 2.2-.8-.2C10.1 10.2 8.2 11.6 6 11.6S1.9 10.2 1.4 8l-.8.2L1.6 6l1.7 2-.9-.2c.3 1.4 1.5 2.4 3 2.6V5.5h-2V4.3h2V3.28A1.5 1.5 0 0 1 6 .4Zm0 1a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1Z'/%3E%3C/svg%3E") center / contain no-repeat;
		}
	}
	/* a great harbour: white and glowing, like its sign on the water (gold is the Mythical layer's) */
	.port-chip.rank1 {
		font-size: 1em;
		padding: 0.18em 0.65em 0.18em 0.45em;
		color: #0d3b44;
		background: linear-gradient(#ffffff, #e4f4f2);
		border-color: #fff;
		box-shadow: 0 0 10px #ffffffaa, 0 0 0 2px color-mix(in srgb, var(--pc) 80%, transparent), 0 2px 6px #000a;
	}
	.port-chip.rank3 {
		font-size: 0.78em;
		font-weight: 600;
		opacity: 0.92;
	}
	/* a hovered sign's pill rises, brightens and glows in its own colour; the 3D mark under it does the same on the ground (Heewon, 2026-12-10) */
	.hub-chip,
	.craft-chip,
	.port-chip,
	.farm-name {
		transition:
			transform 160ms var(--ease, ease),
			box-shadow 160ms ease,
			filter 160ms ease;
	}
	.hub-chip.hot,
	.craft-chip.hot,
	.port-chip.hot,
	.farm-name.hot {
		transform: translateY(-2px) scale(1.12);
		filter: brightness(1.18) saturate(1.1);
		box-shadow: 0 0 0 2px #ffe08a, 0 0 14px #ffd76acc, 0 3px 8px #000a;
	}
	/* Economic, resources: a pill in the resource's own colour, its mark, the source's name */
	.hub-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.08em 0.55em 0.1em 0.38em;
		border-radius: 999px;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.82em;
		white-space: nowrap;
		color: #fff;
		background: color-mix(in srgb, var(--hc) 62%, #120d08);
		border: 1px solid color-mix(in srgb, var(--hc) 60%, #fff);
		box-shadow: 0 1px 3px #0009;
		text-shadow: 0 1px 1px #0006;
		i {
			width: 0.8em;
			height: 0.8em;
			background: color-mix(in srgb, var(--hc) 40%, #fff);
			clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
		}
	}
	.hub-chip.signature {
		box-shadow: 0 0 0 1.5px #f2c94c, 0 1px 4px #000a;
	}
	.star {
		color: #ffe08a;
		font-size: 0.9em;
	}
	/* Economic, farmland: paddy-green text on the field, the great plains in a pill; Hanbat with its meaning */
	.farm-name {
		display: inline-flex;
		align-items: center;
		gap: 0.25em;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.8em;
		white-space: nowrap;
		color: #dff5c4;
		text-shadow: 0 0 4px #0f2208, 0 1px 2px #0f2208;
		.material-symbols-outlined {
			font-size: 1em;
			color: #9be06a;
		}
		&.great {
			padding: 0.06em 0.5em 0.08em 0.36em;
			border-radius: 999px;
			color: #f4ffe8;
			text-shadow: none;
			background: #2f7a2aee;
			box-shadow: 0 1px 3px #0008;
			.material-symbols-outlined {
				color: #c8f59e;
			}
		}
		&.hanbat {
			font-size: 0.95em;
			font-weight: 750;
			box-shadow: 0 0 0 1.5px #e9ffd2, 0 0 10px #7cc243aa, 0 1px 4px #000a;
			small {
				font-size: 0.78em;
				font-weight: 600;
				font-style: italic;
				opacity: 0.75;
				margin-left: 0.3em;
			}
		}
	}
	/* Economic, crafting hubs: a dark walnut pill with the furnace-orange hammer */
	.craft-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.1em 0.6em 0.12em 0.4em;
		border-radius: 999px;
		font-family: var(--ui, sans-serif);
		font-weight: 700;
		font-size: 0.86em;
		white-space: nowrap;
		color: #ffe6c4;
		background: linear-gradient(#3a2614, #24170c);
		border: 1px solid #ffb347;
		box-shadow: 0 0 6px #ffb34766, 0 1px 3px #000a;
		.material-symbols-outlined {
			font-size: 1.05em;
			color: #ffb347;
		}
	}
	/* the tombs: weathered stone, the grass of the mound in the icon */
	.tomb-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.1em 0.6em 0.12em 0.4em;
		border-radius: 0.9em;
		font-family: var(--ui, sans-serif);
		font-weight: 700;
		font-size: 0.84em;
		white-space: nowrap;
		color: #ece6d8;
		background: linear-gradient(#4a4740, #2f2d29);
		border: 1px solid #a9a290;
		box-shadow: 0 1px 3px #000a;
		.material-symbols-outlined {
			font-size: 1.05em;
			color: #9cbf6a;
		}
		&.legend small {
			font-style: italic;
		}
		.tomb-lines {
			display: inline-flex;
			flex-direction: column;
			line-height: 1.12;
		}
		b {
			font-weight: 700;
			color: inherit;
		}
		small {
			font-weight: 500;
			font-size: 0.86em;
			color: #cfc6b0;
		}
		&.hot {
			border-color: #f4ecd6;
			box-shadow: 0 0 8px #f4ecd688, 0 1px 3px #000a;
		}
	}
	.route-goods {
		display: block;
		font-size: 0.78em;
		font-weight: 500;
		opacity: 0.85;
	}
	.route-name {
		font-style: italic;
		font-size: 0.9em;
		font-weight: 600;
		white-space: nowrap;
		color: var(--rc);
		text-shadow: 0 0 5px #0c1018, 0 1px 2px #0c1018;
		:global(html[data-theme='light']) & {
			color: color-mix(in srgb, var(--rc) 70%, #000);
			text-shadow: 0 0 4px #fff, 0 0 2px #fff;
		}
	}

	/* today's names: a plain sans in cool grey, so nobody mistakes them for the chronicle's */
	/* a fort a defence line names (not a chronicle place): small, in the line's colour */
	.line-fort {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		font-family: var(--ui, sans-serif);
		font-size: 0.8em;
		font-weight: 650;
		white-space: nowrap;
		padding: 0.05em 0.48em 0.05em 0.36em;
		border-radius: 999px;
		color: #fff0e4;
		/* every fort is red, like the Military layer's own plaques; the icon keeps the line's realm colour */
		background: rgb(122 33 20 / 0.92);
		box-shadow: 0 1px 3px #0008;
		& i {
			width: 0.85em;
			height: 0.85em;
			background: color-mix(in srgb, var(--dc) 45%, #fff);
			mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M1 11V1.5h2.2v2h1.7v-2h2.2v2h1.7v-2H11V11H7.6V8.4a1.6 1.6 0 0 0-3.2 0V11Z'/%3E%3C/svg%3E") center / contain no-repeat;
		}
	}
	.defence-name {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.1rem 0.45rem 0.1rem 0.15rem;
		border: 1px solid color-mix(in srgb, var(--dc) 70%, transparent);
		border-radius: 999px;
		background: rgb(14 12 10 / 0.78);
		color: #fff6e6;
		font-size: 0.66rem;
		font-weight: 650;
		white-space: nowrap;
		&.badge {
			padding: 0.1rem;
		}
		& b {
			display: grid;
			place-items: center;
			min-width: 1.15rem;
			height: 1.15rem;
			border-radius: 999px;
			background: var(--dc);
			color: #140e08;
			font-size: 0.58rem;
		}
	}
	.modern-country {
		font-family: var(--sans, system-ui, sans-serif);
		font-size: 0.95em;
		font-weight: 600;
		letter-spacing: 0.32em;
		text-transform: uppercase;
		white-space: nowrap;
		color: #e8edf3;
		opacity: 0.85;
		text-shadow: 0 0 6px #0b0e12, 0 0 2px #0b0e12;
		:global(html[data-theme='light']) & {
			color: #39404a;
			text-shadow: 0 0 5px #fff, 0 0 2px #fff;
		}
	}
	.modern-city {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		font-family: var(--sans, system-ui, sans-serif);
		font-size: 0.86em;
		font-weight: 500;
		white-space: nowrap;
		color: #eef1f5;
		text-shadow: 0 0 4px #0b0e12, 0 0 2px #0b0e12;
		& i {
			width: 0.42em;
			height: 0.42em;
			border-radius: 50%;
			background: currentColor;
			box-shadow: 0 0 0 1.5px #0b0e12;
		}
		&.big {
			font-weight: 650;
			& i {
				width: 0.52em;
				height: 0.52em;
				border-radius: 1px;
			}
		}
		:global(html[data-theme='light']) & {
			color: #2d333b;
			text-shadow: 0 0 4px #fff, 0 0 2px #fff;
			& i {
				box-shadow: 0 0 0 1.5px #fff;
			}
		}
	}

	.model-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.28em;
		font-style: normal;
		font-weight: 650;
		letter-spacing: 0.01em;
	}
	/* on the painted scroll a name stands on trees and ink, so it keeps a clear rim of the paper round every letter */
	:global(.map-page.scroll) :is(.place, .district, .landform, .river-name, .wood-name, .camp, .island, .route-name, .fort-name, .farm-name:not(.great)) {
		--p: var(--scroll-paper);
		text-shadow: 1px 0 1px var(--p), -1px 0 1px var(--p), 0 1px 1px var(--p), 0 -1px 1px var(--p), 0 0 3px var(--p), 0 0 6px var(--p), 0 0 9px var(--p);
	}
	:global(html[data-theme='light'] .map-page.scroll) :is(.landform, .district) {
		color: #4a2d10;
	}
	:global(html[data-theme='light'] .map-page.scroll) .river-name {
		color: #1d5f8e;
	}
	/* the light theme casts no text shadows (app.scss), so on the atlas's dark green country the rim is drawn as an outline */
	:global(html[data-theme='light'] .map-page.look-atlas) :is(.place:not(.fort, .port, .pass), .district, .landform, .river-name, .wood-name, .camp, .island, .route-name, .fort-name, .farm-name:not(.great)) {
		-webkit-text-stroke: 3px rgb(246 241 228 / 0.86);
		paint-order: stroke fill;
	}
</style>
