<script lang="ts">
	/**
	 * The whole map on its real ground. Every frame — the peninsula, the sphere, the
	 * world, the cosmos — is the same painted known world (CosmosLayer) raised on the
	 * same elevation (worldRelief.ts); the frames differ only in zoom. World is 이승's
	 * circle cylinder (cosmos living disc without the myth fringe); cosmos adds 저승
	 * and the myth stations. Realm and place labels ride the relief in the DOM. With
	 * `select`, it is the Stage's site picker: only the built sites are lit.
	 */
	import { holdingsAt, hojokBox, hojokMarks, seatHojok, realmsAt, settledYear, tribesAt } from '$lib/borders';
	import HojokMark from '$lib/components/HojokMark.svelte';
	import { polityBanner } from '$lib/banners';
	import {
		SCOPE_VIEW,
		SKY_AT,
		SKY_HEIGHT,
		cameraBox,
		cosmosProject,
		discsAt,
		fishEye,
		lensPoint,
		lensTips,
		COSMOS_GAZES,
		scopeFrame,
		type CosmosGaze,
		setCosmosSplit,
		setFishEye,
		type CosmosLayout,
		type CosmosScope,
		type FishEyeId
	} from '$lib/cosmos';
	import { loadCosmos, type CosmosData } from '$lib/cosmosLayer';
	import { detailAlpha, detailPatch, keepRoom, labelNudge, showPill, showPlace, viewSheet } from '$lib/mapLod';
	import { MAP_TERRAIN, toMapWorld } from '$lib/mapTerrain';
	import { MAP_MARKERS, PLACES, capitalIn, mapLabel, standsIn, type Place, type PlaceKind } from '$lib/places';
	import { PLACE_STAGE, anchorsFor, pillLabel, stagePills, type StageAnchor } from '$lib/stage/placeStage';
	import { siteFlag, type StageSite, type StageSiteId } from '$lib/stage/sites';
	import { flatField, heightAt, loadWorldDem, pangaeaField, reliefFor, reliefInset, reliefWindow, type WorldDem } from '$lib/worldRelief';
	import type { RoadPoint } from '$lib/kangrimRoad';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import CosmosGods, { GOD_REALMS, type GodSpot } from './CosmosGods.svelte';
	import CosmosHanul from './CosmosHanul.svelte';
	import HolyFlame from './HolyFlame.svelte';
	import CosmosLayer from './CosmosLayer.svelte';
	import CosmosSky from './CosmosSky.svelte';
	import RoadThread from './RoadThread.svelte';
	import StageSites from './StageSites.svelte';

	let {
		year,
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
		mythic = true,
		gaze = 'above',
		split = 1,
		view3d = true,
		gods = false,
		beginning = false,
		onwiki,
		onzoomto: _onzoomto,
		road
	}: {
		year: number;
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
		mythic?: boolean;
		/** Named 3D camera. Above keeps the scope's own tilt. */
		gaze?: CosmosGaze;
		/** 0 = Pangaea (one circle), 1 = the split cosmos. */
		split?: number;
		/** Overhead (2D) or the scope's angled orbit (3D). Same model either way. */
		view3d?: boolean;
		/** Cosmos, 3D: the gods stand in their realms, and only the realms keep their names. */
		gods?: boolean;
		/** The Beginning circle is up: hide the present's names and places. */
		beginning?: boolean;
		/** A cosmos name opens the wiki. */
		onwiki?: (id: string) => void;
		/** Fly the camera toward a screen point (−1…1) at this zoom, keeping the spin. */
		onzoomto?: (u: number, v: number, k: number) => void;
		/** A walked cord on the relief. `here` is the stop the frame is standing on. */
		road?: { here: number; points: RoadPoint[] };
	} = $props();

	const kit = getKit();
	/** Repaint only when a site changes hands; the scrubber moves every frame. */
	const settled = $derived(settledYear(year));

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

	/** Every scope stands on the cosmos model. The chips only move the camera. */
	const field = $derived.by(() => {
		setFishEye(fish);
		setCosmosSplit(1);
		if (!data || !dem) return null;
		/** One vertical scale for the whole frame: the wide ground and the close patch stand at the same height. */
		const f = reliefFor(data, dem, 'cosmos', layout, beginning ? 'cosmos' : scope);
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
	 * three ministers on the right as we look, the Heaven–Earth King and his three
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

		/* Hanul: Hannim in the middle; Hwanung and his ministers to our right, the Heaven–Earth King and his warriors to our left */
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
	 * ground: Habek and Yuhwa on the Amnok, the sea kings off the two coasts, Sulmun on
	 * Halla, the Lady of the Right View on Mount Gaya, the three mountain goddesses at
	 * their cave in the gorge where their mountains' valleys meet, and Haemosu flying
	 * over Buyeo in his sun-chariot. The wider the frame, the fewer stay, so they do not
	 * pile on one peninsula.
	 */
	const EARTH_GODS: Record<Exclude<CosmosScope, 'cosmos'>, string[]> = {
		samhan: ['haemosu', 'habek', 'yuhwa', 'dragonking', 'rabbitking', 'sulmun', 'jeonggyeon', 'narim', 'hyulle', 'golhwa'],
		sphere: ['haemosu', 'habek', 'yuhwa', 'dragonking', 'rabbitking', 'sulmun', 'narim'],
		world: ['haemosu', 'dragonking', 'rabbitking', 'habek']
	};
	const earthGods = $derived.by((): { spots: GodSpot[]; height: number } | null => {
		if (!gods || !view3d || beginning || scope === 'cosmos' || !field) return null;
		setFishEye(fish);
		const keep = new Set(EARTH_GODS[scope]);
		/**
		 * A figure is a share of the frame's width, so it reads the same at each scope; coming in close
		 * it shrinks on the ground (growing a little on screen), so the gods do not bury the sites.
		 */
		const near = (1 / Math.max(1, kit.zoom.k)) ** 0.8;
		const height = fitWidth * (scope === 'samhan' ? 0.16 : scope === 'sphere' ? 0.12 : 0.09) * near;
		/** Sheet units per world unit (`toMapWorld` is 50 to one). */
		const sheet = (world: number) => world * 50;
		const spots: GodSpot[] = [];
		const put = (id: string, at: Vec3 | null, o: { fly?: boolean; scale?: number } = {}) => {
			if (at && keep.has(id)) spots.push({ id, at, ...o });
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
		put('haemosu', at(126.5, 43.6, 0, 0, h * 2.4), { fly: true });
		put('habek', at(125.4, 40.4, -h * 0.2));
		put('yuhwa', at(125.4, 40.4, h * 0.2, h * 0.06));
		/* in Samhan the seas are wide enough for the kings to stand out in them; farther out, a god's width off the coast */
		const off = scope === 'samhan' ? 0.25 : 0.7;
		put('dragonking', wading(129.9, 37.2, h * off));
		put('rabbitking', wading(125.6, 35.6, -h * off));
		put('sulmun', atPlace('halla'));
		put('jeonggyeon', at(128.12, 35.8));
		/* the cave where the three valleys meet: each sister stands toward her own mountain */
		const one = scope !== 'samhan';
		put('narim', atPlace('steam_cavern', one ? 0 : h * 0.24, one ? 0 : h * 0.1));
		put('golhwa', atPlace('steam_cavern', -h * 0.24, -h * 0.08));
		put('hyulle', atPlace('steam_cavern', -h * 0.04, h * 0.22));
		return { spots, height };
	});
	const anyGods = $derived(godSpots ?? earthGods);

	/** The large islands that are not a realm of their own, named small in Samhan. */
	const ISLANDS = [
		{ id: 'geoje', en: 'Geoje', ko: '거제도', lon: 128.62, lat: 34.88 },
		{ id: 'jindo', en: 'Jindo', ko: '진도', lon: 126.26, lat: 34.46 },
		{ id: 'ganghwa', en: 'Ganghwa', ko: '강화도', lon: 126.46, lat: 37.7 }
	];
	const islands = $derived.by(() => {
		if (scope !== 'samhan' || beginning || select || !(labels || gods)) return [];
		setFishEye(fish);
		return ISLANDS.map((i) => ({ ...i, at: placed(...cosmosProject(i.lon, i.lat), 0) }));
	});

	/**
	 * The holy sites of the Gods view: where the myths happened, at their real places.
	 * `near`: in the cluster around Surabol, shown only once the view comes in close.
	 * Record and legend: Nangsan, Golhwa (Yeongcheon) and Hyeollye (Cheongdo, the least sure)
	 * are the Samguk Sagi's three great mountains; the wells, the forest, Gujibong, Samseonghyeol,
	 * Chisullyeong and the Girin cave are real places with their legends. The cave in the gorge
	 * and the Wood Island fire's exact rock are the chronicle's.
	 */
	/** `hang`: where the name sits off its point, so the Surabol cluster's names do not stack (above by default). */
	type Holy = { id: string; en: string; ko: string; lon: number; lat: number; icon: string; wiki?: string; near?: boolean; flame?: boolean; hang?: 'right' | 'below' };
	const HOLY: Holy[] = [
		{ id: 'paektu', en: 'Mt. Taebek', ko: '태백산', lon: 128.0775, lat: 42.0063, icon: 'landscape', wiki: 'paektu' },
		{ id: 'jumong_cavern', en: 'Jumong Cavern', ko: '주몽굴 (기린굴)', lon: 125.755, lat: 39.035, icon: 'dark_mode' },
		{ id: 'mt_narim', en: 'Mt. Narim', ko: '나림산 (낭산)', lon: 129.232, lat: 35.829, icon: 'landscape', wiki: 'narim', hang: 'right' },
		{ id: 'mt_golhwa', en: 'Mt. Golhwa', ko: '골화산', lon: 128.943, lat: 35.958, icon: 'landscape', wiki: 'golhwa' },
		{ id: 'mt_hyulle', en: 'Mt. Hyullé', ko: '혈례산', lon: 128.78, lat: 35.68, icon: 'landscape', wiki: 'hyulle' },
		{ id: 'steam_cavern', en: 'Cave of the Three Mountains', ko: '삼산굴', lon: 128.985, lat: 35.826, icon: 'dark_mode', wiki: 'steam_cavern' },
		{ id: 'alyoung_well', en: 'Alyoung Well', ko: '알영정', lon: 129.2105, lat: 35.8233, icon: 'water_drop', wiki: 'alyoung_well', near: true },
		{ id: 'najeong', en: 'Najeong Well', ko: '나정', lon: 129.2146, lat: 35.8192, icon: 'egg', wiki: 'hyukgose', near: true, hang: 'below' },
		{ id: 'gyerim', en: 'Gyerim Forest', ko: '계림', lon: 129.2195, lat: 35.8378, icon: 'forest', wiki: 'alji', near: true },
		{ id: 'yearning_stone', en: 'Yearning Stone', ko: '망부석', lon: 129.326, lat: 35.659, icon: 'pentagon', wiki: 'yearning_stone' },
		{ id: 'gujibong', en: 'Gujibong', ko: '구지봉', lon: 128.8786, lat: 35.2387, icon: 'egg', wiki: 'suro' },
		{ id: 'samseonghyeol', en: 'Three Princes’ Well', ko: '삼성혈', lon: 126.5292, lat: 33.5045, icon: 'water_drop', wiki: 'samseonghyeol', near: true },
		{ id: 'momal_fire', en: 'Sacred Flame of Momal', ko: '모말성화', lon: 129.33, lat: 34.4, icon: 'local_fire_department', wiki: 'momal-fire', flame: true }
	];
	/** In close enough that the sites around Surabol stand apart. */
	const closeIn = $derived(kit.zoom.k > 4);
	const holy = $derived.by(() => {
		if (!gods || !view3d || beginning || (scope !== 'samhan' && scope !== 'sphere') || !field) return [];
		setFishEye(fish);
		return HOLY.filter((h) => (scope === 'samhan' ? !h.near || closeIn : !h.near && h.icon !== 'water_drop')).map((h) => ({
			...h,
			at: placed(...cosmosProject(h.lon, h.lat), 0)
		}));
	});
	/** The fire's height: a little under a god's. */
	const flameH = $derived(anyGods ? anyGods.height * 0.8 : 0);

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
		const posed = view3d && !beginning && scope === 'cosmos' && gaze !== 'above' ? COSMOS_GAZES.find((g) => g.id === gaze) : null;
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
	const places = $derived(
		MAP_MARKERS.filter(
			(p) => kinds.includes(p.kind) && inSheet(p.x, p.y) && standsIn(p, year) && !(select && p.id in PLACE_STAGE)
		).map((p) => ({
			p,
			at: lifted(p.x, p.y, fitWidth * 0.002),
			name: ko ? (p.korean ?? p.name) : mapLabel(p)
		}))
	);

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
		const cap = Math.max(fit.w, fit.h) * 1.6;
		const need = Math.min(cap, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.7);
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
	const stablePatch = $derived.by(() => {
		const p = patch;
		const key = p ? `${p.box.x}|${p.box.y}|${p.box.w}|${p.box.h}|${p.long}|${p.paint}` : '';
		if (key === heldKey) return heldPatch;
		heldKey = key;
		heldPatch = p;
		return p;
	});
	const inset = $derived.by(() => {
		setFishEye(fish);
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
	 * A frame's exaggeration is set for the whole frame; coming in close, the same 15× makes a small
	 * island a pillar. The close patch eases toward ~5× as it narrows (it is rebuilt only when its
	 * quantized box changes, so this costs nothing per frame).
	 */
	function closeSquash(side: number): number {
		if (scope === 'world' || scope === 'cosmos') return 1;
		const fit = cameraBox(scope, false);
		return Math.max(0.3, Math.min(1, Math.sqrt(side / Math.max(fit.w, fit.h))));
	}
	const closeAlpha = $derived.by(() => {
		if (!inset) return 0;
		return detailAlpha(view, cameraBox(scope, false), scope);
	});
	const insetPaint = $derived(stablePatch?.paint ?? 2048);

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
			const [dx, dy] = labelNudge(p.placeId);
			const at =
				p.where === 'sheet'
					? lifted(p.x + dx, p.y + dy, fitWidth * 0.004)
					: placed(p.x + dx, p.y + dy, fitWidth * 0.004);
			return { ...p, place, name: names.get(p.site.id) ?? p.site.en, color: flag.color, at };
		});
	});
	const pillIds = $derived(new Set(pills.map((p) => p.placeId)));
	const pillsOn = $derived(showPill(scope, span));
	/** Individual kingdoms on Samhan + Ecumene; World abstracts them away. */
	const realmsOn = $derived(labels && nations && !beginning && (scope === 'samhan' || scope === 'sphere'));
	const tribesOn = $derived(labels && showTribes && !beginning && scope === 'samhan');
	const tribes = $derived.by(() => {
		setFishEye(fish);
		if (!tribesOn) return [];
		return tribesAt(year)
			.filter((t) => inSheet(t.x, t.y))
			.map((t) => ({ ...t, at: lifted(t.x, t.y, fitWidth * 0.006) }));
	});
	/** Castle lords still holding their own town. One name per lord, seated on his own land. */
	const hojok = $derived.by(() => {
		setFishEye(fish);
		if (!realmsOn) return [];
		const marks = hojokMarks(settled);
		const box = (h: (typeof marks)[number]) => hojokBox(ko ? h.ko : h.en, h.hanja, ko, ko ? h.epiKo : h.epi);
		const seated = seatHojok(
			marks,
			(x, y) => {
				const p = kit.project(lifted(x, y, fitWidth * 0.008));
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
			const p = kit.project(at);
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
			const cap = capitalIn(p.id, year);
			if (!showPlace(scope, span, cap)) continue;
			const piled = pillsOn && pillIds.has(p.id);
			const lord = hojokSites.has(p.id);
			if (p.kind !== 'river' && !lord && (piled || !labels)) pin(at, `dot:${p.id}`, 12, 12, 0);
			if (!labels || piled || lord) continue;
			pin(at, p.id, cap ? 84 : 68, 16, cap ? 1 : 2);
		}
		if (labels && realmsOn) for (const h of hojok) pin(h.at, `hojok:${h.id}`, h.box.w, h.box.h, -1);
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
	mythLabels={!select && (labels || godsOn)}
	realmsOnly={godsOn}
	{rulers}
	labels={labels || godsOn}
	{rivers}
	quiet={!!select}
	{fish}
	{terrain}
	{washes}
	{peoples}
	{nature}
	{mythic}
	{split}
	{pangaea}
	{beginning}
	{onwiki}
	{inset}
	insetAlpha={closeAlpha}
	{insetPaint}
	insetFeather={!!stablePatch && scope !== 'samhan'}
/>

{#if sky}
	<CosmosSky sun={sky.sun} moon={sky.moon} radius={sky.radius} palaces={sky.palaces} arcs={sky.arcs} opacity={Math.max(0, (split - 0.6) / 0.4)} />
{/if}

{#if anyGods}
	<CosmosGods spots={anyGods.spots} height={anyGods.height} {ko} {onwiki} />
{/if}

{#each islands as i (i.id)}
	<KitLabel at={i.at} tone="note" size="xs" minor moveDelay={0}>
		<span class="island">{ko ? i.ko : i.en}</span>
	</KitLabel>
{/each}

{#each holy as h (h.id)}
	{#if h.flame && flameH > 0}
		<HolyFlame at={h.at} height={flameH} />
	{/if}
	<KitLabel at={h.at} lift={!h.hang} aside={h.hang === 'right'} tone="note" size="xs" moveDelay={0} onclick={h.wiki && onwiki ? () => onwiki(h.wiki!) : undefined}>
		<span class={['holy', { below: h.hang === 'below' }]}><span class="material-symbols-outlined" aria-hidden="true">{h.icon}</span>{ko ? h.ko : h.en}</span>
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

{#each places as { p, at, name } (p.id)}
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
			minor={!capitalIn(p.id, year)}
			title={name}
			show={labels && room.has(p.id) && !beginning}
			onclick={p.kind === 'river' ? undefined : () => openPlace(p)}
		>
			{#if p.kind === 'river'}
				<span class="river-name">{name}</span>
			{:else}
				<span class={['place', { capital: capitalIn(p.id, year) }]}><i></i>{name}</span>
			{/if}
		</KitLabel>
	{/if}
{/each}

{#each realms as r (r.key)}
	<KitLabel at={r.at} tone="note" size={r.minor ? 'sm' : 'lg'} moveDelay={0} show={realmsOn}>
		<span class={['realm', { small: r.minor, quiet: !!select }]}>
			{#if r.flag}<img class="flag" src={r.flag} alt="" decoding="async" />{/if}
			<span class="name">{ko ? r.korean || r.label : r.label}</span>
		</span>
	</KitLabel>
{/each}

{#each tribes as t (t.id)}
	<KitLabel at={t.at} tone="note" size="sm" moveDelay={0} show={tribesOn}>
		<span class="tribe">
			<span class="name">{ko ? t.ko : t.en}</span>
			<span class="epi">{ko ? t.epithet.ko : t.epithet.en}</span>
		</span>
	</KitLabel>
{/each}

{#each hojok as h (h.id)}
	<KitLabel at={h.at} tone="note" size="sm" moveDelay={0} show={realmsOn && room.has(`hojok:${h.id}`)}>
		<HojokMark hanja={h.hanja} name={ko ? h.ko : h.en} epithet={ko ? h.epiKo : h.epi} color={h.color} />
	</KitLabel>
{/each}

{#each places as { p, at } (`dot:${p.id}`)}
	{#if !select && p.kind !== 'river' && room.has(`dot:${p.id}`) && !(labels && room.has(p.id))}
		<KitLabel {at} tone="note" size="xs" show={!beginning} onclick={() => openPlace(p)}>
			<span class="place dot-only capital"><i></i></span>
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
	.realm {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		font-family: var(--serif);
		font-size: 1.2em;
		font-style: normal;
		font-weight: 700;
		letter-spacing: -0.03em;
		text-transform: uppercase;
		white-space: nowrap;
		color: #fff;
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.95), 0 0 2px rgb(0 0 0 / 0.8);
		& .name {
			opacity: 1;
		}
		& .flag {
			height: 0.85em;
			aspect-ratio: 3 / 2;
			border-radius: 1px;
			box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.4), 0 1px 4px rgb(0 0 0 / 0.55);
		}
		&.small {
			font-size: 0.9em;
			font-weight: 600;
			letter-spacing: -0.02em;
		}
		:global(html[data-theme='light']) & {
			color: #1a140c;
			text-shadow: 0 0 4px #fff, 0 1px 0 #fff;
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
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.88);
			color: #1a140c;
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

	.island {
		font-style: italic;
		font-size: 0.9em;
		letter-spacing: 0.04em;
		white-space: nowrap;
		color: color-mix(in srgb, var(--fg) 70%, transparent);
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
	}
	.holy {
		display: inline-flex;
		align-items: center;
		gap: 0.2em;
		white-space: nowrap;
		font-weight: 600;
		color: #8a5a00;
		padding: 0.1em 0.5em 0.1em 0.3em;
		border-radius: 999px;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		box-shadow: 0 0 0 1px color-mix(in srgb, #c8961e 55%, transparent);
		& .material-symbols-outlined {
			font-size: 1.25em;
		}
		/* centred on its point, then dropped a little more than half its height: top edge just under the point */
		&.below {
			translate: 0 1.1em;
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

	.model-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.28em;
		font-style: normal;
		font-weight: 650;
		letter-spacing: 0.01em;
	}

	.realm.quiet {
		opacity: 0.55;
		font-size: 1em;
	}
</style>
