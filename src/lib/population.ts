/**
 * Where the people lived: the population centres that deepen a nation's colour on the Political map.
 * Each centre is a soft spot, its weight how many people crowded round it, so Silla reads dark and
 * saturated round Surabol and pale on the empty Taebaek ridges, Tang dark on the Wei and the Yellow
 * River plain, Yamato dark in the Nara basin and on the Kawachi plain.
 *
 * What is real. The places are RECORD (capitals and great towns named in the Samguk Sagi, the Samguk
 * Yusa, the dynastic histories, the Nihon Shoki, or found by archaeology). The few household counts
 * that survive are RECORD:
 *   - Silla's capital at its height, 178,936 households (Samguk Yusa, 진한 조);
 *   - Sabi at its height, 152,300 households (Samguk Yusa, 남부여 조);
 *   - Baekje at its fall, 760,000 households, and Goguryeo at its fall, 697,000 (Old Book of Tang,
 *     Samguk Sagi);
 *   - Lelang commandery in 2 CE, 62,812 households (Han Shu, geography treatise);
 *   - Tang's census of 639, some three million households (Old Book of Tang, geography treatise).
 * Japan's numbers are modern estimates (some five million people in the 8th century). Each centre's
 * `weight` and reach are INVENTION: the chronicle's estimate, scaled from those figures and from the
 * size of the tombs, walls and temples, and only relative within a frame.
 */
import { cosmosProject } from '$lib/cosmos';
import DATA from '$world/map/population';

export type PopulationSure = 'record' | 'approx';

export interface PopulationCentre {
	id: string;
	en: string;
	lon: number;
	lat: number;
	/** How far its countryside reaches, in km. */
	km: number;
	/** Relative crowding, 0–1 (1: a great capital). Estimated. */
	weight: number;
	from: number;
	to: number;
	/** `record`: the place is named or dug where it stands; `approx`: the spot is placed for a region. */
	sure: PopulationSure;
	note?: string;
}

const END = 2100;
const c = (id: string, en: string, lon: number, lat: number, km: number, weight: number, from: number, to: number, sure: PopulationSure = 'record', note?: string): PopulationCentre => ({ id, en, lon, lat, km, weight, from, to, sure, note });

export const POPULATION_CENTRES: PopulationCentre[] = DATA?.centres ?? [];

/**
 * How many people each realm held, as far as the record lets us say, for the Population layer's
 * figures. RECORD: Goguryeo 697,000 households and Baekje 760,000 at their falls (Samguk Sagi, Old Book
 * of Tang), read at five to a household (a common reading; the count per household is itself an
 * estimate). Tang's registered count was some 12 million in 639 and 52.9 million in 755 (Old and New
 * Book of Tang); the true number in the 640s is put near 30 million by modern estimates. Silla left
 * no count: about a million before it took Baekje is the chronicle's estimate. Japan: some five to six
 * million in the 7th–8th centuries (modern estimates from the Nara registers). Outside these keys a
 * realm's people are not counted.
 */
const TOTALS: Partial<Record<string, [number, number][]>> = DATA?.totals ?? {};
/** One figure on the Population layer stands for this many people. */
export const PEOPLE_PER_FIGURE = 20_000;

export function populationTotal(polity: string, year: number): number | null {
	const keys = TOTALS[polity];
	if (!keys || year < keys[0][0] || year > keys[keys.length - 1][0]) return null;
	const i = keys.findIndex(([y]) => y >= year);
	if (keys[i][0] === year || i === 0) return keys[i][1];
	const [y0, a] = keys[i - 1];
	const [y1, b] = keys[i];
	return Math.round(a + ((b - a) * (year - y0)) / (y1 - y0));
}

/**
 * The figures for `year`: each realm's total, cut into figures, dealt out to its centres and scattered
 * round each centre within its reach. `holder` says which realm a point is in (the map's own borders);
 * `count` is the realms' tally for the legend.
 *
 * How they are dealt (Heewon, 2026-12-09: "more concentrated around major cities of the era"). The record
 * gives no 7th-century count for any city. The Samguk Yusa's 178,936 for Silla's capital is read by some as
 * households and by a 2008 study as the late-9th-century city's people; Silla's whole realm is put at
 * 850,000–1,000,000 before 660. So a capital is weighted far above a county town (a centre's pull goes
 * with the square of its weight), most of a centre's people stand close round it, and a share of every
 * realm (`RURAL`) lives out on its great farmlands instead (passed in as `fields`). All INVENTION in the
 * detail, only relative.
 */
const RURAL = 0.3;
export type FigureSpot = { lon: number; lat: number; polity: string; town: [number, number]; road?: boolean };
/** The share of a realm's town people who are out on the roads between its seats. */
const ROAD_SHARE = 0.14;
/** A realm's road links: the minimum spanning tree of its centres (Prim), each a pair of seats. */
function roadLinks(cs: PopulationCentre[]): [PopulationCentre, PopulationCentre][] {
	/* a centre standing on another's ground (the same town under two names) is one seat */
	const seats: PopulationCentre[] = [];
	for (const c of cs) if (!seats.some((s) => Math.hypot(s.lon - c.lon, s.lat - c.lat) < 0.12)) seats.push(c);
	if (seats.length < 2) return [];
	const out: [PopulationCentre, PopulationCentre][] = [];
	const inTree = new Set<number>([0]);
	while (inTree.size < seats.length) {
		let best: [number, number] | null = null;
		let bd = Infinity;
		for (const i of inTree)
			for (let j = 0; j < seats.length; j++) {
				if (inTree.has(j)) continue;
				const d = Math.hypot(seats[i].lon - seats[j].lon, seats[i].lat - seats[j].lat);
				if (d < bd) (bd = d), (best = [i, j]);
			}
		if (!best) break;
		inTree.add(best[1]);
		out.push([seats[best[0]], seats[best[1]]]);
	}
	return out;
}
export function populationFigures(
	year: number,
	holder: (lon: number, lat: number) => string | null,
	fields: { lon: number; lat: number; km: number; w: number }[] = []
): { figures: FigureSpot[]; count: { polity: string; people: number; figures: number }[] } {
	const live = populationAt(year).map((p) => ({ p, polity: holder(p.lon, p.lat) }));
	const by = new Map<string, typeof live>();
	for (const x of live) if (x.polity && TOTALS[x.polity]) by.set(x.polity, [...(by.get(x.polity) ?? []), x]);
	const figures: FigureSpot[] = [];
	const count: { polity: string; people: number; figures: number }[] = [];
	const fieldsBy = new Map<string, typeof fields>();
	for (const f of fields) {
		const h = holder(f.lon, f.lat);
		if (h) fieldsBy.set(h, [...(fieldsBy.get(h) ?? []), f]);
	}
	for (const [polity, list] of by) {
		const people = populationTotal(polity, year);
		if (!people) continue;
		const n = Math.round(people / PEOPLE_PER_FIGURE);
		const farms = fieldsBy.get(polity) ?? [];
		const rural = farms.length ? Math.round(n * RURAL) : 0;
		const urban = n - rural;
		const pull = (p: PopulationCentre) => p.weight * p.weight * Math.sqrt(p.km);
		const sum = list.reduce((a, x) => a + pull(x.p), 0);
		let seed = 7 + year;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
		/* a centre for each farmland's people to walk to: the nearest of the realm's own */
		const nearest = (lon: number, lat: number) => list.reduce((b, x) => (Math.hypot(x.p.lon - lon, x.p.lat - lat) < Math.hypot(b.p.lon - lon, b.p.lat - lat) ? x : b)).p;
		/*
		 * The roads (Heewon, 2026-12-10: "where the major routes of travel would be"): a share of every
		 * realm's people are on the road, strung along the links that join its centres, the way a realm's
		 * highways ran from its capital out to its provincial seats. The links are the minimum spanning tree
		 * of the realm's centres, so the capital's roads fan out and no town stands cut off. A reading, not a
		 * survey: the real roads (Silla's Five Small Capitals' roads, the Gungnae–Pyongyang road, Baekje's
		 * Sabi–Ungjin road) follow the valleys, and each link here is only the straight line between two seats.
		 */
		const onRoad = Math.round(urban * ROAD_SHARE);
		const links = roadLinks(list.map((x) => x.p));
		const linkPull = links.map(([a, b]) => (a.weight + b.weight) / Math.max(0.2, Math.hypot(a.lon - b.lon, a.lat - b.lat)));
		const linkSum = linkPull.reduce((a, b) => a + b, 0);
		if (links.length && onRoad > 0) {
			for (let i = 0; i < onRoad; i++) {
				let r = rnd() * linkSum;
				let k = 0;
				while (k < links.length - 1 && (r -= linkPull[k]) > 0) k++;
				const [a, b] = links[k];
				const t = rnd();
				const wob = (rnd() - 0.5) * 0.06;
				const lon = a.lon + (b.lon - a.lon) * t - (b.lat - a.lat) * wob;
				const lat = a.lat + (b.lat - a.lat) * t + (b.lon - a.lon) * wob;
				const home = t < 0.5 ? a : b;
				figures.push({ lon, lat, polity, town: [home.lon, home.lat], road: true });
			}
		}
		let made = 0;
		list.forEach(({ p }, k) => {
			const share = k === list.length - 1 ? urban - onRoad - made : Math.round(((urban - onRoad) * pull(p)) / sum);
			/* the greater the town, the closer its people crowd to it */
			const spread = 0.42 - 0.18 * p.weight;
			for (let i = 0; i < share; i++) {
				const a = rnd() * Math.PI * 2;
				const d = Math.sqrt(-2 * Math.log(1 - rnd() * 0.95)) * spread * (p.km / 111);
				figures.push({ lon: p.lon + (Math.cos(a) * d) / Math.cos((p.lat * Math.PI) / 180), lat: p.lat + Math.sin(a) * d, polity, town: [p.lon, p.lat] });
			}
			made += Math.max(0, share);
		});
		const fsum = farms.reduce((a, f) => a + f.w * f.km * f.km, 0);
		let fmade = 0;
		farms.forEach((f, k) => {
			const share = k === farms.length - 1 ? rural - fmade : Math.round((rural * f.w * f.km * f.km) / fsum);
			const town = nearest(f.lon, f.lat);
			for (let i = 0; i < share; i++) {
				const a = rnd() * Math.PI * 2;
				const d = Math.sqrt(rnd()) * 0.8 * (f.km / 111);
				figures.push({ lon: f.lon + (Math.cos(a) * d) / Math.cos((f.lat * Math.PI) / 180), lat: f.lat + Math.sin(a) * d, polity, town: [town.lon, town.lat] });
			}
			fmade += Math.max(0, share);
		});
		count.push({ polity, people, figures: n });
	}
	count.sort((a, b) => b.people - a.people);
	return { figures, count };
}

export function populationAt(year: number): PopulationCentre[] {
	return POPULATION_CENTRES.filter((p) => year >= p.from && year <= p.to);
}

export interface PopulationPaint {
	year: number;
	/** Canvas size in pixels, and pixels per sheet unit. */
	w: number;
	h: number;
	k: number;
	light: boolean;
	/** Sets a context to sheet units. */
	sheet: (ctx: CanvasRenderingContext2D) => void;
	scratch: (role: string, w: number, h: number) => HTMLCanvasElement;
}

/** Sheet units per km at a place, through the lens (the fish-eye swells the peninsula). */
function unitsPerKm(lon: number, lat: number): number {
	const [x0, y0] = cosmosProject(lon, lat - 0.25);
	const [x1, y1] = cosmosProject(lon, lat + 0.25);
	return Math.hypot(x1 - x0, y1 - y0) / 55.5;
}

/**
 * Deepen the nations' paint on `paint` (a canvas holding only the nations' fills) where people
 * crowded, and thin it where few lived. The colour deepens by multiplying with itself, so blue goes to
 * a saturated deep blue and yellow to gold, never to grey.
 */
export function paintPopulation(paint: HTMLCanvasElement, o: PopulationPaint): void {
	const live = populationAt(o.year);
	if (!live.length) return;
	const { w, h } = o;
	const dens = o.scratch('pop-density', w, h);
	const dc = dens.getContext('2d')!;
	dc.setTransform(1, 0, 0, 1, 0, 0);
	dc.globalCompositeOperation = 'source-over';
	dc.globalAlpha = 1;
	dc.clearRect(0, 0, w, h);
	o.sheet(dc);
	/* the spots add up: two towns side by side make one crowded plain */
	dc.globalCompositeOperation = 'lighter';
	for (const p of live) {
		const [x, y] = cosmosProject(p.lon, p.lat);
		/* the reach doubles as the bell's radius; China's plains were wider than a peninsula valley */
		const r = p.km * (p.lon < 122 ? 1.5 : 1.25) * unitsPerKm(p.lon, p.lat);
		if (!(r > 0)) continue;
		const a = p.weight;
		const g = dc.createRadialGradient(x, y, 0, x, y, r);
		/* a broad bell, not a dot: the town and the farmland that fed it */
		g.addColorStop(0, `rgba(255,255,255,${a})`);
		g.addColorStop(0.3, `rgba(255,255,255,${a * 0.72})`);
		g.addColorStop(0.6, `rgba(255,255,255,${a * 0.32})`);
		g.addColorStop(0.85, `rgba(255,255,255,${a * 0.08})`);
		g.addColorStop(1, 'rgba(255,255,255,0)');
		dc.fillStyle = g;
		dc.fillRect(x - r, y - r, r * 2, r * 2);
	}
	dc.setTransform(1, 0, 0, 1, 0, 0);
	dc.globalCompositeOperation = 'source-over';

	/* the paint where people were, to multiply back onto itself */
	const deep = o.scratch('pop-deep', w, h);
	const pc = deep.getContext('2d')!;
	pc.setTransform(1, 0, 0, 1, 0, 0);
	pc.globalCompositeOperation = 'source-over';
	pc.globalAlpha = 1;
	pc.clearRect(0, 0, w, h);
	pc.drawImage(paint, 0, 0);
	pc.globalCompositeOperation = 'destination-in';
	pc.drawImage(dens, 0, 0);
	pc.globalCompositeOperation = 'source-over';

	/* the empty land: everywhere, less what the spots cover */
	const thin = o.scratch('pop-thin', w, h);
	const tc = thin.getContext('2d')!;
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	tc.globalAlpha = 1;
	tc.fillStyle = '#000';
	tc.fillRect(0, 0, w, h);
	tc.globalCompositeOperation = 'destination-out';
	tc.drawImage(dens, 0, 0);
	tc.globalCompositeOperation = 'source-over';

	const ctx = paint.getContext('2d')!;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalCompositeOperation = 'multiply';
	ctx.globalAlpha = o.light ? 1 : 0.85;
	ctx.drawImage(deep, 0, 0);
	/* a second pass in the cores: a crowded capital reads as deep as the colour goes */
	ctx.globalAlpha = o.light ? 0.6 : 0.45;
	ctx.drawImage(deep, 0, 0);
	ctx.globalCompositeOperation = 'destination-out';
	ctx.globalAlpha = o.light ? 0.34 : 0.3;
	ctx.drawImage(thin, 0, 0);
	ctx.restore();
}
