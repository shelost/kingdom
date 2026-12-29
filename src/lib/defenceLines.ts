/**
 * The kingdoms' lines of defence, drawn by the map's Military layer: as China's planners now speak of a
 * first and a second island chain, each kingdom here held rings of forts that an invader had to break
 * one after another before he reached the capital. A line is a front of forts; a ring is the last
 * perimeter round a capital. Each kingdom has its own system (Heewon, 2026-12-09):
 *
 * - Goguryeo: three lines one behind another against China and the steppe (the Liao, the Amnok, the
 *   Salsu), Pyongyang's walls at the bottom, and a southern line against Silla on the Imjin. From 631
 *   the Western Wall is itself the first line.
 * - Silla: a line against Baekje (Daeya its western gate), a line against Goguryeo (the Imjin and the
 *   Han), an inner line on the Sobaek passes (Bamboo, Gyerip, Autumn Wind) and down the Nakdong, and
 *   the ring of mountain forts round Gyeongju, with the Jade Gate Valley as its western door.
 * - Baekje: its eastern border (Tanhyeon) and the White River mouth, Hwangsanbeol behind them, and
 *   Sabi's outer wall.
 *
 * What is record and what is drawn:
 * - The Liao forts and the Western Wall (631–647, "from Buyeo Fortress to the sea") are Samguk Sagi;
 *   Tang took them in that order in 645 and 667. The Amnok forts are record as forts; calling them the
 *   second line is ours. The Salsu is where Eulji Mundeok broke Sui in 612 (record); as a third line,
 *   ours. Pyongyang's Jangan walls are record (552–586).
 * - The Imjin forts are archaeology: Goguryeo's Hororogoru, Dangpo and Eundae-ri stand on the north
 *   bank; Silla's Chiljung (Jeokseong) faces them on the south, attacked by Goguryeo in 638 (record),
 *   as Bukhansan was in 603 (record). Ondal fell under Acha in 590 (record).
 * - Daeya fell to Baekje in 642 (record). Gwansan (554), Samnyeon (Boeun) and Yangsan (Yeongdong, 655)
 *   are record on the Baekje border; Najae's gate is a later name.
 * - Silla cut Gyerip in 156 and Jungnyeong in 158 (record); the inner line through them is ours.
 * The exact courses between the named forts are the chronicle's placement.
 *
 * The frontier lines (the Liao forts, the Imjin, Silla's and Baekje's border lines) are not drawn as
 * lines: the border walls between the kingdoms are the first line, and only their forts stand on the
 * map. What the Military layer draws are the lines behind the frontier and the rings round the capitals.
 *
 * A line is unbroken from end to end (Heewon: no gaps). Where it runs along a mountain range (a point
 * marked 'r' begins such a stretch) the range is the wall and it is drawn lower; where a road crosses,
 * the pass's own mark stands on the line.
 */
import { BORDER_SITES, holderAt, project, type PolityId } from '$lib/borders';
import DATA from '$world/map/defence-lines';

export type DefenceFort = { en: string; ko: string; at: [number, number]; sure: 'record' | 'approx' | 'invention'; note: string };
export type DefenceLine = {
	id: string;
	side: 'goguryeo' | 'silla' | 'baekje';
	/** 1: the outer line; higher: further in. A ring is the last perimeter. */
	depth: 1 | 2 | 3 | 4;
	kind: 'line' | 'ring';
	en: string;
	ko: string;
	from: number;
	to: number;
	/** lon/lat; a point with 'r' begins a stretch where a mountain range is the wall. */
	line?: ([number, number] | [number, number, 'r'])[];
	/** Passes and fords the line is there to hold (named for the label; the line runs through them). */
	gates?: { en: string; ko: string; at: [number, number] }[];
	ring?: { at: [number, number]; r: number };
	/** Forts on the line that the map's place list does not already carry. */
	forts?: DefenceFort[];
	/**
	 * False where the line is the frontier itself: the border walls already stand there (Heewon,
	 * 2026-12-09: a border is not a defence line), so only its forts are drawn. The Western Wall is
	 * drawn by its own layer.
	 */
	drawn?: boolean;
	note: string;
};

/** Stone grey with the kingdom's tint (Heewon, 2026-12-10: the lines read greyer than the nations). */
export const DEFENCE_COLOR: Record<DefenceLine['side'], string> = DATA?.colors ?? {};

export const DEFENCE_LINES: DefenceLine[] = DATA?.lines ?? [];

/** A ring as a closed lon/lat line. */
export function ringLine(at: [number, number], r: number, n = 40): [number, number][] {
	const k = 1 / Math.cos((at[1] * Math.PI) / 180);
	return Array.from({ length: n + 1 }, (_, i) => {
		const t = (i / n) * Math.PI * 2;
		return [at[0] + Math.cos(t) * r * k, at[1] + Math.sin(t) * r] as [number, number];
	});
}

/* —— the lines on the timeline: what is still held, what an enemy has broken —— */

/** Each kingdom's capital in a year: where a broken line leaves the road open to. */
export function capitalOf(side: DefenceLine['side'], year: number): { at: [number, number]; en: string; ko: string } {
	if (side === 'silla') return { at: [129.22, 35.83], en: 'Gyeongju', ko: '경주' };
	if (side === 'baekje') {
		if (year < 475) return { at: [127.12, 37.52], en: 'Hanseong', ko: '한성' };
		if (year < 538) return { at: [127.12, 36.46], en: 'Ungjin', ko: '웅진' };
		return { at: [126.91, 36.28], en: 'Sabi', ko: '사비' };
	}
	if (year < 427) return { at: [126.19, 41.13], en: 'Gungnae', ko: '국내성' };
	return { at: [125.75, 39.02], en: 'Pyongyang', ko: '평양' };
}

/**
 * A stretch of a line in one state: held by its own side, or in an enemy's hands since `since`. Ground
 * the side never held while the line stood (beyond its frontier in that age) is not drawn at all, so a
 * line grows where its kingdom gains and breaks where it loses.
 */
export type LineStretch = { pts: [number, number][]; range: boolean[]; lost: PolityId | null; since: number };
export type LineBreach = { at: [number, number]; by: PolityId; since: number; km: number };
export type LineState = { stretches: LineStretch[]; breaches: LineBreach[] };

const KM = (() => {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	return Math.abs(a - b) / 111;
})();
/** Samples along a line, every few kilometres. */
const STEP_KM = 5;
/** The sites nearest each sample that decide who holds it. */
const NEAREST = 8;

type Sample = { p: [number, number]; r: boolean; near: { i: number; d: number }[] };
type LineCache = { samples: Sample[]; held: Map<number, (PolityId | null)[]> };
const lineCache = new Map<string, LineCache>();

function samplesOf(d: DefenceLine): LineCache {
	const hit = lineCache.get(d.id);
	if (hit) return hit;
	const line = d.kind === 'ring' && d.ring ? ringLine(d.ring.at, d.ring.r).map((p) => [...p] as [number, number]) : (d.line ?? []);
	const raw: { p: [number, number]; r: boolean }[] = [];
	for (let i = 0; i < line.length - 1; i++) {
		const a = line[i];
		const b = line[i + 1];
		const km = Math.hypot((b[0] - a[0]) * 111 * Math.cos((a[1] * Math.PI) / 180), (b[1] - a[1]) * 111);
		const n = Math.max(1, Math.ceil(km / STEP_KM));
		for (let k = 0; k < n; k++) raw.push({ p: [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], r: a[2] === 'r' });
	}
	const last = line[line.length - 1];
	if (last) raw.push({ p: [last[0], last[1]], r: false });
	const samples = raw.map(({ p, r }) => {
		const [x, y] = project(p[0], p[1]);
		const near = BORDER_SITES.map((s, i) => ({ i, d: Math.hypot(s.x - x, s.y - y) }))
			.sort((a, b) => a.d - b.d)
			.slice(0, NEAREST);
		return { p, r, near };
	});
	const out = { samples, held: new Map() };
	lineCache.set(d.id, out);
	return out;
}

/**
 * Who has the ground under a sample of `side`'s line in `year`: null while `side` holds it. A line runs
 * along a frontier, so its own side's nearest site may stand a little further off than the enemy's across
 * the border; it counts as held while its side's nearest site is no more than about a third further than
 * the nearest of all. Ground no site claims (a high range) stays with the line.
 */
function takenAt(s: Sample, side: PolityId, year: number): PolityId | null {
	const first = s.near[0];
	if (!first) return null;
	const site = BORDER_SITES[first.i];
	const holder = holderAt(site, year).polity;
	if (!holder || holder === side || first.d > site.r) return null;
	const own = s.near.find((n) => holderAt(BORDER_SITES[n.i], year).polity === side);
	if (own && own.d <= first.d * 1.35 + 6 * KM) return null;
	return holder;
}

/** Each sample's holder in `year`, cached per line and year. */
function heldAt(d: DefenceLine, c: LineCache, year: number): (PolityId | null)[] {
	const hit = c.held.get(year);
	if (hit) return hit;
	const v = c.samples.map((s) => takenAt(s, d.side as PolityId, year));
	c.held.set(year, v);
	return v;
}

const memo = new Map<string, LineState>();
/**
 * A line in `year`: its stretches, held or lost, and each breach with the year it was first broken.
 * Scrubbing the timeline shows a line give way where the border moved across it (Daeya in 642: Silla's
 * first line against Baekje broken, the road to Gyeongju open).
 */
export function defenceStateAt(d: DefenceLine, year: number): LineState {
	const key = `${d.id}|${year}`;
	const hit = memo.get(key);
	if (hit) return hit;
	const c = samplesOf(d);
	const now = heldAt(d, c, year);
	/* for each sample: the last year since the line stood that its side held it (or none) */
	const lastHeld = c.samples.map((_, i) => {
		if (!now[i]) return year;
		for (let y = year - 1; y >= d.from; y--) if (!heldAt(d, c, y)[i]) return y;
		return null;
	});
	type Tag = { lost: PolityId | null; since: number } | null;
	const tag: Tag[] = now.map((v, i) => (lastHeld[i] === null ? null : v ? { lost: v, since: lastHeld[i]! + 1 } : { lost: null, since: d.from }));
	/* a lone sample in other hands is the frontier's wobble, not a breach */
	const same = (a: Tag, b: Tag) => !!a && !!b && a.lost === b.lost && a.since === b.since;
	const clean: Tag[] = tag.map((t, i) => (t?.lost && !same(t, tag[i - 1]) && !same(t, tag[i + 1]) ? { lost: null, since: d.from } : t));
	/* a few held samples between two stretches lost to the same enemy (a ridge no site claims) fall with them */
	for (let i = 1; i < clean.length; i++) {
		if (!clean[i - 1]?.lost || clean[i]?.lost !== null || !clean[i]) continue;
		let j = i;
		while (j < clean.length && clean[j] && !clean[j]!.lost) j++;
		const after = clean[j];
		if (j - i <= 3 && after?.lost === clean[i - 1]!.lost) {
			const t = after.since >= clean[i - 1]!.since ? after : clean[i - 1];
			for (let k = i; k < j; k++) clean[k] = t;
			for (let k = j; k < clean.length && same(clean[k], after); k++) clean[k] = t;
		}
	}
	const stretches: LineStretch[] = [];
	let cur: LineStretch | null = null;
	clean.forEach((t, i) => {
		const s = c.samples[i];
		if (!t) {
			cur = null;
			return;
		}
		if (!cur || cur.lost !== t.lost || cur.since !== t.since) {
			if (cur) (cur.pts.push(s.p), cur.range.push(s.r));
			cur = { pts: [], range: [], lost: t.lost, since: t.since };
			stretches.push(cur);
		}
		cur.pts.push(s.p);
		cur.range.push(s.r);
	});
	const kept = stretches.filter((st) => st.pts.length > 1);
	const breaches: LineBreach[] = kept
		.filter((st) => st.lost)
		.map((st) => ({ at: st.pts[Math.floor(st.pts.length / 2)], by: st.lost!, since: st.since, km: (st.pts.length - 1) * STEP_KM }));
	const out = { stretches: kept, breaches };
	if (memo.size > 4000) memo.clear();
	memo.set(key, out);
	return out;
}
