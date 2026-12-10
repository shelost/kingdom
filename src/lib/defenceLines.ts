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
export const DEFENCE_COLOR: Record<DefenceLine['side'], string> = {
	goguryeo: '#c17772',
	silla: '#7294c1',
	baekje: '#c1ad69'
};

export const DEFENCE_LINES: DefenceLine[] = [
	{
		id: 'gog-liao',
		drawn: false,
		side: 'goguryeo',
		depth: 1,
		kind: 'line',
		en: 'First line · the Liao forts',
		ko: '제1선 · 요하의 성들',
		from: 404,
		to: 630,
		line: [
			[125.18, 44.43],
			[124.4, 43.3],
			[123.9, 41.9],
			[123.6, 41.75],
			[123.17, 41.27],
			[122.78, 40.9, 'r'],
			[122.36, 40.4, 'r'],
			[121.95, 39.6, 'r'],
			[121.9, 39.25]
		],
		gates: [{ en: 'Yodong crossing', ko: '요동 나루', at: [123.0, 41.15] }],
		note: 'Buyeo Fortress to Bisa (south of Ansi the Qianshan range is the wall): the forts Sui came against in 612 (record).'
	},
	{
		id: 'gog-wall',
		side: 'goguryeo',
		depth: 1,
		kind: 'line',
		en: 'First line · the Western Wall',
		ko: '제1선 · 천리장성',
		from: 631,
		to: 668,
		drawn: false,
		line: [
			[124.82, 43.48],
			[124.02, 42.45],
			[123.62, 41.72],
			[123.17, 41.27],
			[122.43, 40.38],
			[121.98, 39.1]
		],
		note: 'From 631 the Thousand-li Wall is the first line itself: Buyeo Fortress to the sea, the Liao forts joined by earthworks (record; the course is a reading). Taizong broke it in 645, Li Ji in 667.'
	},
	{
		id: 'gog-amnok',
		side: 'goguryeo',
		depth: 2,
		kind: 'line',
		en: 'Second line · the Amnok',
		ko: '제2선 · 압록',
		from: 404,
		to: 668,
		line: [
			[127.6, 41.9, 'r'],
			[126.6, 41.5],
			[126.19, 41.12],
			[125.4, 40.75],
			[124.9, 40.5],
			[124.5, 40.2],
			[124.3, 39.88]
		],
		gates: [{ en: 'Amnok crossing', ko: '압록 나루', at: [124.45, 40.15] }],
		note: 'Gungnae, Ogol and Bakjak, the forts on the Amnok road, with the Gaema heights as the wall to the east (record as forts; the line is ours).'
	},
	{
		id: 'gog-salsu',
		side: 'goguryeo',
		depth: 3,
		kind: 'line',
		en: 'Third line · the Salsu',
		ko: '제3선 · 살수',
		from: 404,
		to: 668,
		line: [
			[125.15, 39.55],
			[125.6, 39.62],
			[126.1, 39.75],
			[126.7, 39.95, 'r'],
			[127.2, 40.0, 'r'],
			[127.58, 39.85]
		],
		gates: [{ en: 'Salsu crossing', ko: '살수 나루', at: [125.7, 39.65] }],
		note: 'The Cheongcheon, then the Myohyang range across to the east sea: the last line before Pyongyang. Eulji Mundeok destroyed Sui’s army here in 612 (record).'
	},
	{
		id: 'gog-pyongyang',
		side: 'goguryeo',
		depth: 4,
		kind: 'ring',
		en: 'Pyongyang’s walls',
		ko: '평양성',
		from: 427,
		to: 668,
		ring: { at: [125.75, 39.03], r: 0.2 },
		note: 'The Jangan Fortress, inner, middle and outer walls (record).'
	},
	{
		id: 'gog-imjin',
		drawn: false,
		side: 'goguryeo',
		depth: 1,
		kind: 'line',
		en: 'Southern line · the Imjin',
		ko: '남방선 · 임진강',
		from: 553,
		to: 668,
		line: [
			[126.66, 37.79],
			[126.82, 37.9],
			[126.937, 37.993],
			[127.01, 38.04],
			[127.07, 38.025],
			[127.3, 38.25, 'r'],
			[127.75, 38.5, 'r'],
			[128.35, 38.62]
		],
		forts: [
			{ en: 'Hororogoru', ko: '호로고루', at: [126.937, 37.993], sure: 'record', note: 'A Goguryeo fort on a cliff over the Imjin’s ford, with a stone wall across its neck (excavated). It watched the crossing to Silla’s Chiljung.' },
			{ en: 'Dangpo Fortress', ko: '당포성', at: [127.01, 38.04], sure: 'record', note: 'Goguryeo’s fort at the meeting of the Imjin and a side stream (excavated): one of the river forts of its southern line.' },
			{ en: 'Eundae-ri Fortress', ko: '은대리성', at: [127.07, 38.025], sure: 'record', note: 'Goguryeo’s fort on the Hantan at Jeongok (excavated), the eastern end of the Imjin forts.' }
		],
		note: 'Goguryeo’s line against Silla after the Han was lost in 553: river forts on the Imjin’s north bank, then the mountains across to the east sea (forts are archaeology; the line is ours).'
	},
	{
		id: 'silla-west',
		drawn: false,
		side: 'silla',
		depth: 1,
		kind: 'line',
		en: 'First line · against Baekje',
		ko: '제1선 · 대백제',
		from: 554,
		to: 660,
		line: [
			[126.86, 37.0],
			[127.25, 36.88],
			[127.6, 36.66],
			[127.72, 36.49],
			[127.6, 36.3],
			[127.67, 36.1],
			[127.8, 35.95],
			[127.92, 35.72],
			[128.16, 35.57],
			[128.05, 35.42, 'r'],
			[127.95, 35.22],
			[127.93, 34.97]
		],
		gates: [{ en: 'Daeya gate', ko: '대야 관문', at: [128.16, 35.57] }],
		forts: [
			{ en: 'Samnyeon Fortress', ko: '삼년산성', at: [127.72, 36.49], sure: 'record', note: 'Boeun’s stone fort, built in 470 and three years in the building (record): the hinge of the Baekje border.' },
			{ en: 'Yangsan', ko: '양산', at: [127.67, 36.1], sure: 'approx', note: 'Yeongdong, where Silla’s Jocheon fort stood and Baekje struck in 655 (record); the site is a reading.' },
			{ en: 'Najae gate', ko: '라제통문', at: [127.8, 35.95], sure: 'invention', note: 'Muju’s pass between the two kingdoms. The rock gate there is modern; the border it remembers is old.' }
		],
		note: 'Silla’s border with Baekje, from the Asan bay south past Gwansan and Daeya to the Jiri range and the sea. Daeya was its western gate until Baekje took it in 642 (record); then Silla held on the inner line, Apryang under Yushin.'
	},
	{
		id: 'silla-north',
		drawn: false,
		side: 'silla',
		depth: 1,
		kind: 'line',
		en: 'First line · against Goguryeo',
		ko: '제1선 · 대고구려',
		from: 553,
		to: 668,
		line: [
			[126.6, 37.72],
			[126.76, 37.8],
			[126.92, 37.945],
			[127.04, 37.87],
			[127.21, 37.84],
			[127.8, 37.98, 'r'],
			[128.3, 38.0, 'r'],
			[128.6, 38.05]
		],
		forts: [
			{ en: 'Chiljung Fortress', ko: '칠중성', at: [126.92, 37.945], sure: 'record', note: 'Jeokseong on the Imjin’s south bank, facing Goguryeo’s river forts. Goguryeo attacked it in 638 and it held (record); taken in 660 and 675.' },
			{ en: 'Bukhansan Fortress', ko: '북한산성', at: [126.98, 37.66], sure: 'approx', note: 'Silla’s fort over the Han, behind the Imjin; Goguryeo besieged it in 603 and again in 661 (record).' },
			{ en: 'Acha Fortress', ko: '아차산성', at: [127.1, 37.56], sure: 'approx', note: 'Over the Han’s ford; Ondal died beneath it in 590, fighting to win back the land Silla took (record).' }
		],
		note: 'Silla’s line against Goguryeo after it took the Han in 553: the Imjin’s south bank, then the mountains to the east sea (forts record; the line is ours).'
	},
	{
		id: 'silla-inner',
		side: 'silla',
		depth: 2,
		kind: 'line',
		en: 'Second line · the Sobaek passes',
		ko: '제2선 · 소백의 고개들',
		from: 554,
		to: 668,
		line: [
			[129.4, 36.98],
			[129.05, 37.05, 'r'],
			[128.43, 36.865, 'r'],
			[128.095, 36.785, 'r'],
			[127.87, 36.55, 'r'],
			[127.997, 36.217],
			[128.1, 36.12],
			[128.3, 35.92],
			[128.74, 35.83],
			[128.78, 35.5],
			[128.9, 35.15]
		],
		gates: [
			{ en: 'Bamboo Pass', ko: '죽령', at: [128.43, 36.865] },
			{ en: 'Gyerip Pass', ko: '계립령', at: [128.095, 36.785] },
			{ en: 'Autumn Wind Pass', ko: '추풍령', at: [127.997, 36.217] }
		],
		forts: [{ en: 'Apryang', ko: '압량', at: [128.74, 35.83], sure: 'record', note: 'Gyeongsan, Kim Yushin’s command after Daeya fell in 642 (record): the inner line’s anchor before the capital.' }],
		note: 'The inner line that keeps the Silla heartland: the three Sobaek passes, Bamboo, Gyerip and Autumn Wind, then down the Nakdong past Apryang to the sea (passes record; the line is ours).'
	},
	{
		id: 'silla-gyeongju',
		side: 'silla',
		depth: 4,
		kind: 'ring',
		en: 'Gyeongju’s mountain forts',
		ko: '경주의 산성들',
		from: 400,
		to: 935,
		ring: { at: [129.22, 35.83], r: 0.11 },
		gates: [{ en: 'Jade Gate Valley', ko: '여근곡', at: [129.087, 35.8705] }],
		note: 'Myeonghwal, Namsan and Seohyeong forts round the capital (record). Its western door is the Jade Gate Valley, where Seondeok caught Baekje’s ambush in 636.'
	},
	{
		id: 'baekje-east',
		drawn: false,
		side: 'baekje',
		depth: 1,
		kind: 'line',
		en: 'First line · Tanhyeon',
		ko: '제1선 · 탄현',
		from: 554,
		to: 660,
		line: [
			[126.84, 36.95],
			[127.2, 36.83],
			[127.33, 36.6],
			[127.43, 36.3],
			[127.52, 36.08],
			[127.58, 35.88],
			[127.5, 35.6],
			[127.6, 35.4, 'r'],
			[127.7, 35.25, 'r'],
			[127.72, 34.98]
		],
		gates: [{ en: 'Tanhyeon', ko: '탄현', at: [127.43, 36.3] }],
		note: 'Baekje’s eastern border, facing Silla’s across the same hills, with the Charcoal Pass as its door. Seongchung in 656: by land, let them not pass Tanhyeon (record).'
	},
	{
		id: 'baekje-sea',
		side: 'baekje',
		depth: 1,
		kind: 'line',
		en: 'First line · the White River mouth',
		ko: '제1선 · 백강',
		from: 538,
		to: 660,
		line: [
			[126.56, 36.18],
			[126.66, 36.02],
			[126.7, 35.9]
		],
		gates: [{ en: 'Baekgang', ko: '백강', at: [126.66, 36.02] }],
		note: 'The Geum’s mouth, the sea door to Sabi. Seongchung in 656: by water, let their ships not reach the shore at Gibeolpo (record). In 660 Su Dingfang landed here.'
	},
	{
		id: 'baekje-hwangsan',
		side: 'baekje',
		depth: 2,
		kind: 'line',
		en: 'Second line · Hwangsanbeol',
		ko: '제2선 · 황산벌',
		from: 538,
		to: 660,
		line: [
			[127.18, 36.55],
			[127.25, 36.4],
			[127.2, 36.2],
			[127.1, 36.08],
			[127.02, 35.95]
		],
		note: 'Between the pass and the capital: the plain where Gyebaek’s five thousand stood in 660 (record).'
	},
	{
		id: 'baekje-sabi',
		side: 'baekje',
		depth: 4,
		kind: 'ring',
		en: 'Sabi’s outer wall',
		ko: '사비 나성',
		from: 538,
		to: 660,
		ring: { at: [126.91, 36.28], r: 0.06 },
		note: 'The Naseong round Sabi, with Busosan Fortress at its heart (record).'
	}
];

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
