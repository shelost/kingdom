/**
 * Faint inner divisions of the three kingdoms in the story's years, painted as soft gradient spots
 * inside each kingdom's land: Goguryeo's five commanderies (five bu) dividing the kingdom into five
 * rough fifths, small spots on the home seats of Baekje's great clans with the king's provinces in
 * the south, and Silla's ju. No drawn borders: the divisions read as light and shadow in the nation's
 * colour, not as frontiers.
 *
 * Sources: Baekje clan seats after the Namu Wiki article 대성팔족 (the 673 계유명 stele at Yeongi for
 * the Jin, Mokji-guk at Jiksan for the Mok, Sabi for the Sa, Daedu/Tangjeong for the Yeon, Ungjin
 * for the Baek). Silla's ju after the Samguk Sagi (Sangju, Aryang-ju 642, Hansan-ju, Usu-ju 637,
 * Haseo-ju 639). Goguryeo's five bu are record as lineages and, after the court moved south in 427, as
 * the five quarters of Pyongyang where their nobles lived. Spreading them over the country as five
 * commanderies is the chronicle's shorthand. Each is seated on a great fortress city of its quarter of
 * the kingdom (a reading, not a record: the record names provinces under fortress governors, 褥薩, but
 * does not tie them to the bu): the Inner bu on Pyongyang itself, the North on the old capital Gungnae,
 * the West on Yodong, the South on Goguryeo's own Hanseong (Jaeryeong), the East on Chaekseong.
 */
import { fishEye } from '$lib/cosmos';
import { BORDER_SITES, project, STORY_SPAN, type Holding, type PolityId } from '$lib/borders';
import DATA from '$world/map/districts';

export type DistrictSure = 'record' | 'approx' | 'invention';

export interface District {
	id: string;
	polity: Extract<PolityId, 'goguryeo' | 'baekje' | 'silla'>;
	ko: string;
	en: string;
	hanja: string;
	lon: number;
	lat: number;
	/** the spot's reach, in km */
	km: number;
	/** last year the division stands (the kingdom's fall, or the end of the story) */
	until: number;
	sure: DistrictSure;
	note: string;
	/** a great clan's home: a small spot, and the clan's name in its own characters, written down */
	clan?: string;
}

export const DISTRICTS: District[] = DATA?.districts ?? [];

/** Sheet units per km near the peninsula (one degree of latitude is 111 km). */
const KM = (() => {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	return Math.abs(a - b) / 111;
})();

const seeds = DISTRICTS.map((d) => {
	const [x, y] = project(d.lon, d.lat);
	return { d, x, y, r: d.km * KM };
});

const live = (year: number) => year >= STORY_SPAN.from - 10 && year <= STORY_SPAN.to;

/** The divisions standing in `year`, only in the story's years. */

/**
 * Grounds Silla grew into, tinted inside Silla (Heewon, 2026-12-10): the Gaya lands from 532 in a blue with purple in it (Gaya's
 * own colour through Silla's), the Han basin Jinheung took from 551–553 (the middle strip of the peninsula he broke the
 * alliance with Baekje for) in a blue with green in it. A reading.
 */
const SILLA_ZONES: { id: string; from: number; color: string; ring: [number, number][] }[] = DATA?.zones ?? [];


type LL = [number, number];

/** One of Goguryeo's five bu over a span of years: its seat, where its name stands, and its ground. */
interface BuPhase {
	from: number;
	to: number;
	seat: { en: string; ko: string; lon: number; lat: number; sure: DistrictSure };
	label: LL;
	ring: LL[];
}
interface Bu {
	id: 'gg-nae' | 'gg-buk' | 'gg-dong' | 'gg-seo' | 'gg-nam';
	color: string;
	/** the old lineage's name (the five nabu, 那部, before the bu took the names of the directions) */
	tribe: { en: string; ko: string; hanja: string };
	/** the directional name, from about 180 */
	dir: { en: string; ko: string; hanja: string };
	note: string;
	phases: BuPhase[];
}

/*
 * Shared corners, so the five grounds meet along one line and never gap or overlap. Lines follow the land:
 * the Yalu, the Liaodong (Qian) hills, the Nangnim range and Taebek, the Myeolak hills south of the Taedong.
 * Early (to 426) the court sits at Gungnae and the Inner bu is the Yalu's middle basin round it; from 427
 * the court is at Pyongyang and the Inner bu is the Taedong basin.
 */
/* A1 and A4 stand west of Gungnae far enough (125.15°E) to take in Onyeosan, the Five Maidens Mountain (125.41°E), Jumong’s first fortress Holbon. */
/* the Gyeru bu's pentagon (427–668): its south-west corner in the Taedong's west sea, its north-west corner over the Hun */
const NW_CORNER: LL = [125.2, 41.7], SW_CORNER: LL = [123.8, 38.7], YALU_NOTCH: LL = [126.0, 41.0];
const A1: LL = [125.15, 41.9], A2: LL = [126.6, 41.9], A3: LL = [126.6, 40.95], A4: LL = [125.15, 40.95];
const YALU_MOUTH: LL = [124.5, 40.15], YALU_SUPUNG: LL = [125.3, 40.65], YALU_JIAN: LL = [126.2, 41.05], YALU_UPPER: LL = [127.2, 41.45], PAEKTU: LL = [128.1, 41.95];
const NANGNIM_N: LL = [127.25, 40.6], NANGNIM_S: LL = [127.15, 39.7], WONSAN: LL = [127.4, 39.15];
const TAEDONG_SEA: LL = [124.8, 38.7], MYEOLAK: LL = [126.3, 38.75], MYEOLAK_E: LL = [127.0, 39.0];
const QIAN_S: LL = [124.6, 40.9], QIAN_M: LL = [124.9, 41.7], QIAN_N: LL = [124.4, 42.5], QIAN_FAR: LL = [124.0, 43.5];
const CHANGBAI_N: LL = [128.6, 42.8], ZHANGGUANGCAI: LL = [128.4, 44.0], ZHANGGUANGCAI_N: LL = [128.8, 45.5];
const WEST_SEA: LL = [124.3, 39.6];

/** Goguryeo's five bu (五部) as five grounds. RECORD: the five lineages and the bu; INVENTION: every line between them. */
export const BU: Bu[] = DATA?.bu ?? [];

/** The bu took the names of the directions about Gogukcheon's reign (the annals use them from the 180s). */
const BU_DIRECTIONAL = 180;

/** Goguryeo's five bu standing in `year`: each with its seat, its label's place and its ground (flat sheet units). */
export function buAt(year: number) {
	const out: { bu: Bu; phase: BuPhase; name: { en: string; ko: string; hanja: string }; seat: BuPhase['seat'] & { x: number; y: number }; x: number; y: number; ring: [number, number][] }[] = [];
	for (const bu of BU) {
		const phase = bu.phases.find((ph) => year >= ph.from && year <= ph.to);
		if (!phase) continue;
		const [x, y] = project(...phase.label);
		const [sx, sy] = project(phase.seat.lon, phase.seat.lat);
		out.push({ bu, phase, name: year < BU_DIRECTIONAL ? bu.tribe : bu.dir, seat: { ...phase.seat, x: sx, y: sy }, x, y, ring: phase.ring.map(([lo, la]) => project(lo, la)) });
	}
	return out;
}

export function districtsAt(year: number): (District & { x: number; y: number })[] {
	const bus = buAt(year).map(({ bu, phase, name, x, y }) => ({
		id: bu.id,
		polity: 'goguryeo' as const,
		ko: name.ko,
		en: name.en,
		hanja: name.hanja,
		lon: phase.label[0],
		lat: phase.label[1],
		km: 0,
		until: phase.to,
		sure: 'approx' as DistrictSure,
		note: `${bu.note} Seat: ${phase.seat.en}${phase.seat.sure === 'invention' ? ' (a reading)' : ''}. The lines between the bu are the chronicle's, drawn along rivers and ranges.`,
		x,
		y
	}));
	if (!live(year)) return bus;
	return [...bus, ...seeds.filter(({ d }) => year <= d.until).map(({ d, x, y }) => ({ ...d, x, y }))];
}

/**
 * Paint the spots on a context already set to sheet units, each clipped to its own kingdom's land this
 * year. Big divisions alternate a light and a dark wash so neighbours part; a clan seat is a small warm
 * light. `path` turns a site's SVG path into a Path2D (the caller's cache).
 */
/** A closed ring in flat border units → a Path2D under the live fish-eye, edges cut short so they bend with the lens like the land does. */
function warpedRing(pts: [number, number][]): Path2D {
	const out = new Path2D();
	let first = true;
	pts.forEach((a, k) => {
		const b = pts[(k + 1) % pts.length];
		const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 30));
		for (let i = 0; i < steps; i++) {
			const [x, y] = fishEye(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
			if (first) out.moveTo(x, y);
			else out.lineTo(x, y);
			first = false;
		}
	});
	out.closePath();
	return out;
}

export function paintDistrictSpots(ctx: CanvasRenderingContext2D, holdings: Holding[], year: number, path: (d: string) => Path2D, light: boolean): void {
	if (year < BU[0].phases[0].from) return;
	const land = new Map<string, Path2D>();
	BORDER_SITES.forEach((site, i) => {
		const p = holdings[i]?.polity;
		if (!site.d || (p !== 'goguryeo' && p !== 'baekje' && p !== 'silla')) return;
		let all = land.get(p);
		if (!all) land.set(p, (all = new Path2D()));
		all.addPath(path(site.d));
	});
	/*
	 * Goguryeo's five bu as five grounds in five reds (Heewon, 2026-12-10: "all shades of red with the central
	 * commandery in the center"), each line along a river or a range, from Taejo's day (53) to the fall. Each
	 * ground is clipped to the land Goguryeo holds that year, so a bu whose ground is lost (the West before
	 * Liaodong is won in 404) shrinks to what is left.
	 */
	const goguryeoLand = land.get('goguryeo');
	if (goguryeoLand) {
		for (const { bu, ring } of buAt(year)) {
			const cell = warpedRing(ring);
			ctx.save();
			ctx.clip(goguryeoLand);
			ctx.globalAlpha = light ? 0.72 : 0.66;
			ctx.fillStyle = bu.color;
			ctx.fill(cell);
			ctx.globalAlpha = light ? 0.75 : 0.85;
			ctx.strokeStyle = light ? '#3a0a0a' : '#f3d9c8';
			ctx.lineWidth = Math.max(2.4, 4.5 * KM);
			ctx.setLineDash([16 * KM, 9 * KM]);
			ctx.stroke(cell);
			ctx.restore();
		}
	}
	/*
	 * Silla's two grown grounds, shown as tinted sections inside Silla with no label (Heewon, 2026-12-10):
	 * the old Gaya lands Silla took in 532-562 (the Nakdong's west bank and the Gimhae coast), and the Han
	 * river basin Jinheung won in 553. Both are still Silla; the sections only part them from its old core.
	 * Outlines are a reading, not a survey.
	 */
	const sillaLand = land.get('silla');
	if (sillaLand) {
		for (const z of SILLA_ZONES) {
			if (year < z.from) continue;
			const ring = warpedRing(z.ring.map(([lo, la]) => project(lo, la)));
			ctx.save();
			ctx.clip(sillaLand);
			ctx.globalAlpha = light ? 0.55 : 0.5;
			ctx.fillStyle = z.color;
			ctx.fill(ring);
			ctx.globalAlpha = light ? 0.85 : 0.9;
			ctx.strokeStyle = z.color;
			ctx.lineWidth = Math.max(2.4, 5 * KM);
			ctx.setLineDash([14 * KM, 8 * KM]);
			ctx.stroke(ring);
			ctx.restore();
		}
	}
	const turn = new Map<string, number>();
	for (const { d, x, y, r } of live(year) ? seeds : []) {
		if (year > d.until) continue;
		const clip = land.get(d.polity);
		if (!clip) continue;
		const n = turn.get(d.polity) ?? 0;
		if (!d.clan) turn.set(d.polity, n + 1);
		const [wx, wy] = fishEye(x, y);
		const [ex, ey] = fishEye(x + r, y);
		const wr = Math.hypot(ex - wx, ey - wy) || r;
		const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
		if (d.clan) {
			g.addColorStop(0, `rgba(255, 246, 222, ${light ? 0.5 : 0.36})`);
			g.addColorStop(0.45, `rgba(255, 246, 222, ${light ? 0.22 : 0.16})`);
			g.addColorStop(1, 'rgba(255, 246, 222, 0)');
		} else {
			const lighten = n % 2 === 0;
			const a = lighten ? (light ? 0.26 : 0.18) : light ? 0.16 : 0.24;
			const c = lighten ? '255, 255, 255' : '20, 12, 8';
			g.addColorStop(0, `rgba(${c}, ${a})`);
			g.addColorStop(0.55, `rgba(${c}, ${a * 0.65})`);
			g.addColorStop(1, `rgba(${c}, 0)`);
		}
		ctx.save();
		ctx.clip(clip);
		ctx.globalAlpha = 1;
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(wx, wy, wr, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}
