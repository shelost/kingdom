/**
 * The peoples who held no line: the Khitan's eight tribes on the Shira Muren and the Laoha, the Malgal's
 * seven along the rivers of the north, the Emishi, Kumaso and Hayato beyond Yamato, Taiwan's island peoples, and the Turkic khaganates of the
 * Mongolian steppe. A kingdom stands still on the map; these move. Each group drifts year by year
 * around its home ground and, for the herders, between summer pastures to the north and winter camps
 * in the river valleys, so the timeline shows them wandering while the kingdoms' borders hold.
 *
 * What is real (marked per group in `sure`):
 *   - RECORD: the tribes' names and their order. The Khitan's eight ancient tribes are the Wei Shu's
 *     (悉萬丹 … 吐六于); the eight of the Dahe league are the New Book of Tang's, which also names the
 *     prefectures Tang made of them in 648 (羽陵州, 日連州, 萬丹州 …, reusing the old tribes' names, so
 *     each Dahe tribe sits on an old tribe's ground); the Yaonian eight are the Liao Shi's. The Malgal's
 *     seven and where each lay from the next (Baekdol north of Songmal, Angeogol northeast of Baekdol,
 *     Heuksu northwest of Angeogol, Baeksan southeast of Songmal …) are the Sui Shu's. Taiwan's peoples
 *     are named for their archaeological cultures (Shihsanhang, Fanzaiyuan, Niaosung, Jingpu).
 *     Xueyantuo ruled the Mongolian steppe 629–646, and Tang set the Eastern Turks under Ashina Simo north
 *     of the Yellow River 639–644 (Old Book of Tang).
 *   - APPROX: where each tribe camped. No source puts a Khitan tribe on a river; the spots are spread
 *     over the Khitan's known ground in the sources' order.
 *   - INVENTION: the drift itself, its reach and its rhythm.
 */
import { project } from '$lib/borders';
import type { Season } from '$lib/worldRelief';

export type SteppeSure = 'record' | 'approx' | 'invention';

export interface SteppeName {
	en: string;
	ko: string;
	han: string;
	from: number;
	to: number;
}

export interface SteppeGroup {
	id: string;
	lon: number;
	lat: number;
	/** The camp's reach, in km. */
	km: number;
	/** Lighter (+) or darker (−) than the people's colour, so neighbours part as Gaya's leagues do. */
	shade: number;
	from: number;
	to: number;
	/** The group's name through the ages (the Khitan's eight changed names twice). */
	names: SteppeName[];
	sure: SteppeSure;
	note?: string;
}

export interface SteppePeople {
	id: string;
	en: string;
	ko: string;
	color: string;
	/** How far it wanders, 0 (settled) to ~1.5 (the khagan's camp). */
	mobile: number;
	/** Herders who move to summer pastures in the north and winter in the valleys. */
	herders: boolean;
	groups?: SteppeGroup[];
	/** One people under one khagan: a single land, not spots. */
	ring?: [number, number][];
	from: number;
	to: number;
	sure: SteppeSure;
	note?: string;
}

const n = (en: string, ko: string, han: string, from: number, to: number): SteppeName => ({ en, ko, han, from, to });
const KHITAN_WEI = 388;
const KHITAN_DAHE = 600;
const KHITAN_YAONIAN = 730;
const KHITAN_END = 916;
/** One Khitan tribe's ground and its three names: the Wei Shu's, the Dahe league's, the Yaonian's. */
const khitan = (id: string, lon: number, lat: number, shade: number, wei: [string, string, string], dahe: [string, string, string], yaonian: [string, string, string], note?: string): SteppeGroup => ({
	id,
	lon,
	lat,
	km: 70,
	shade,
	from: KHITAN_WEI,
	to: KHITAN_END,
	names: [n(...wei, KHITAN_WEI, KHITAN_DAHE - 1), n(...dahe, KHITAN_DAHE, KHITAN_YAONIAN - 1), n(...yaonian, KHITAN_YAONIAN, KHITAN_END)],
	sure: 'approx',
	note
});
const malgal = (id: string, en: string, ko: string, han: string, lon: number, lat: number, km: number, shade: number, from: number, to: number, note: string): SteppeGroup => ({
	id,
	lon,
	lat,
	km,
	shade,
	from,
	to,
	names: [n(en, ko, han, from, to)],
	sure: 'approx',
	note
});

export const STEPPE: SteppePeople[] = [
	{
		id: 'khitan',
		en: 'Khitan',
		ko: '거란',
		color: '#b07a3c',
		mobile: 1,
		herders: true,
		from: KHITAN_WEI,
		to: KHITAN_END,
		sure: 'record',
		note: 'Eight tribes, each under its own chief, joined only in war or under a league chief.',
		groups: [
			khitan('k1', 119.6, 43.95, 0.16, ['Silmandan', '실만단', '悉萬丹'], ['Chugeun', '추근', '墜斤'], ['Danrigae', '단리개', '旦利皆'], 'Tang’s Mandan prefecture (萬丹州) was made of the Chugeun, on the old Silmandan ground.'),
			khitan('k2', 120.7, 44.35, -0.14, ['Hadaeha', '하대하', '何大何'], ['Dalgye', '달계', '達稽'], ['Eulsilhwal', '을실활', '乙室活']),
			khitan('k3', 121.75, 43.95, 0.08, ['Bokbuluk', '복불욱', '伏弗郁'], ['Heulpyeon', '흘편', '紇便'], ['Silhwal', '실활', '實活']),
			khitan('k4', 118.95, 42.95, -0.06, ['Ureung', '우릉', '羽陵'], ['Bunmun', '분문', '芬問'], ['Nammi', '납미', '納尾'], 'Tang’s Yuling prefecture (羽陵州) was made of the Bunmun.'),
			khitan('k5', 120.05, 42.75, 0.2, ['Illyeon', '일련', '日連'], ['Dolpyeon', '돌편', '突便'], ['Binmol', '빈몰', '頻沒'], 'Tang’s Illyeon prefecture (日連州) was made of the Dolpyeon.'),
			khitan('k6', 121.3, 42.85, -0.18, ['Pilhyeol', '필혈', '匹絜'], ['Bok', '복', '伏'], ['Naehoegye', '내회계', '內會雞']),
			khitan('k7', 122.4, 43.25, 0.12, ['Ryeo', '려', '黎'], ['Yehae', '예해', '芮奚'], ['Jiphae', '집해', '集解']),
			khitan('k8', 122.7, 44.45, -0.1, ['Toryugu', '토륙우', '吐六于'], ['Dokhwal', '독활', '獨活'], ['Haeol', '해올', '奚嗢'])
		]
	},
	{
		id: 'mohe',
		en: 'Malgal',
		ko: '말갈',
		color: '#4f7f99',
		mobile: 0.4,
		herders: false,
		from: 480,
		to: 1000,
		sure: 'record',
		note: 'Seven tribes of hunters, pig-keepers and millet farmers along the rivers, never one realm.',
		groups: [
			malgal('songmal', 'Songmal', '속말', '粟末', 126.9, 44.25, 80, 0.14, 480, 697, 'On the Songhua, nearest Goguryeo; their chiefs joined Dae Joyeong to found Balhae.'),
			malgal('baekdol', 'Baekdol', '백돌', '伯咄', 126.2, 45.35, 75, -0.12, 480, 720, 'North of the Songmal (Sui Shu).'),
			malgal('angeogol', 'Angeogol', '안거골', '安車骨', 127.6, 45.65, 75, 0.06, 480, 720, 'Northeast of the Baekdol (Sui Shu).'),
			malgal('buryeol', 'Buryeol', '불열', '拂涅', 129.7, 45.05, 80, -0.18, 480, 720, 'East of the Baekdol (Sui Shu); toward Lake Khanka.'),
			malgal('hosil', 'Hosil', '호실', '號室', 132.4, 45.6, 85, 0.18, 480, 720, 'East of the Buryeol (Sui Shu), on the Ussuri.'),
			malgal('heuksu', 'Heuksu', '흑수', '黑水', 131.4, 47.7, 95, -0.08, 480, 1000, 'The Black River (Amur) tribe, northwest of the Angeogol by the Sui Shu, the strongest and the last free; the Jurchen came of them.'),
			malgal('baeksan', 'Baeksan', '백산', '白山', 128.3, 42.65, 60, 0.1, 480, 668, 'Southeast of the Songmal, under Mt. Taebek; Goguryeo’s men in its wars.')
		]
	},
	{
		id: 'emishi',
		en: 'Emishi',
		ko: '에미시',
		color: '#6f8f4e',
		mobile: 0.45,
		herders: false,
		from: -400,
		to: 1100,
		sure: 'record',
		note: 'Hunters, fishers and millet farmers of the north, never one realm. Yamato calls them Emishi; the court’s line pushes into their hills fort by fort.',
		groups: [
			{ id: 'nigi', lon: 140.95, lat: 38.55, km: 55, shade: 0.12, from: -400, to: 767, names: [n('Nigi Emishi', '니기 에미시', '熟蝦夷', -400, 767)], sure: 'record', note: 'The “ripe” Emishi nearest the court, who traded and bowed (Iki no Hakatoko’s account, 659, in the Nihon shoki); placed on the Miyagi plain.' },
			{ id: 'isawa', lon: 141.1, lat: 39.15, km: 50, shade: -0.1, from: -400, to: 802, names: [n('Isawa', '이사와', '膽澤', -400, 802)], sure: 'record', note: 'The Kitakami basin, Aterui’s country; it held against the court until 802.' },
			{ id: 'shiwa', lon: 141.15, lat: 39.6, km: 45, shade: 0.08, from: -400, to: 811, names: [n('Shiwa', '시와', '志波', -400, 811)], sure: 'record', note: 'North of Isawa on the Kitakami; Shiwa castle went up in 803.' },
			{ id: 'agita', lon: 140.1, lat: 39.8, km: 50, shade: -0.14, from: -400, to: 878, names: [n('Agita', '아기타', '齶田', -400, 878)], sure: 'record', note: 'The Akita Emishi, who met Abe no Hirafu’s fleet in 658 (Nihon shoki).' },
			{ id: 'nushiro', lon: 140.2, lat: 40.25, km: 45, shade: 0.16, from: -400, to: 900, names: [n('Nushiro', '누시로', '渟代', -400, 900)], sure: 'record', note: 'Nushiro (Noshiro), named with Agita in 658.' },
			{ id: 'tsugaru', lon: 140.5, lat: 40.75, km: 55, shade: -0.06, from: -400, to: 1100, names: [n('Tsugaru', '쓰가루', '都加留', -400, 1100)], sure: 'record', note: 'The “far” Emishi, the most distant of Iki no Hakatoko’s three kinds (659).' },
			{ id: 'watari', lon: 140.7, lat: 42.15, km: 60, shade: 0.1, from: 600, to: 1500, names: [n('Watarishima', '와타리시마', '渡嶋', 600, 1500)], sure: 'approx', note: 'The Emishi across the strait (southern Hokkaido), met in 658.' },
		]
	},
	{
		id: 'kumaso',
		en: 'Kumaso',
		ko: '구마소',
		color: '#8c5a3c',
		mobile: 0.3,
		herders: false,
		from: -400,
		to: 702,
		sure: 'record',
		note: 'The bear people of southern Kyushu in the court’s legends (Yamato Takeru’s raid). Their two names are two lands, Kuma and Sō.',
		groups: [
			{ id: 'kuma', lon: 130.75, lat: 32.3, km: 40, shade: 0.12, from: -400, to: 702, names: [n('Kuma', '구마', '熊', -400, 702)], sure: 'approx', note: 'The Kuma river basin (Hitoyoshi).' },
			{ id: 'so', lon: 130.85, lat: 31.85, km: 38, shade: -0.12, from: -400, to: 702, names: [n('Sō', '소', '襲', -400, 702)], sure: 'approx', note: 'The Sō country toward Kirishima.' },
		]
	},
	{
		id: 'hayato',
		en: 'Hayato',
		ko: '하야토',
		color: '#3f7f8c',
		mobile: 0.3,
		herders: false,
		from: -200,
		to: 721,
		sure: 'record',
		note: 'The falcon people of Satsuma and Osumi: they came to court to wrestle and bark at the gates, and rose against it until 720.',
		groups: [
			{ id: 'satsuma_hayato', lon: 130.35, lat: 31.65, km: 40, shade: 0.1, from: -200, to: 702, names: [n('Satsuma Hayato', '사쓰마 하야토', '薩摩隼人', -200, 702)], sure: 'record', note: 'Named in the Nihon shoki; Satsuma became a province in 702.' },
			{ id: 'ata_hayato', lon: 130.3, lat: 31.35, km: 32, shade: -0.1, from: -200, to: 702, names: [n('Ata Hayato', '아타 하야토', '阿多隼人', -200, 702)], sure: 'record', note: 'On the Satsuma peninsula; they wrestled the Osumi Hayato before the court in 682 (Nihon shoki).' },
			{ id: 'osumi_hayato', lon: 130.95, lat: 31.4, km: 40, shade: -0.16, from: -200, to: 721, names: [n('Osumi Hayato', '오스미 하야토', '大隅隼人', -200, 721)], sure: 'record', note: 'Broken in the rising of 720–721.' },
		]
	},
	{
		id: 'taiwan',
		en: 'Island peoples of Taiwan',
		ko: '대만의 섬사람들',
		color: '#4f9a7a',
		mobile: 0.15,
		herders: false,
		from: 1,
		to: 1500,
		sure: 'record',
		note: 'Austronesian villages of rice, millet and the sea, known to us by what they left in the ground; Sui sent ships to Liuqiu in 607 and 610.',
		groups: [
			{ id: 'shihsanhang', lon: 121.4, lat: 25.1, km: 45, shade: 0.1, from: 200, to: 1500, names: [n('Shihsanhang', '스싼항', '十三行', 200, 1500)], sure: 'record', note: 'Iron smelters at the Tamsui’s mouth, trading for Chinese coins and glass beads.' },
			{ id: 'fanzaiyuan', lon: 120.6, lat: 24.25, km: 40, shade: -0.12, from: 200, to: 1500, names: [n('Fanzaiyuan', '판쯔위안', '番仔園', 200, 1500)], sure: 'record', note: 'Shell-mound villages on the Taichung coast.' },
			{ id: 'niaosung', lon: 120.3, lat: 23.0, km: 45, shade: 0.16, from: 1, to: 1400, names: [n('Niaosung', '냐오쑹', '蔦松', 1, 1400)], sure: 'record', note: 'Rice villages of the Tainan plain and its lagoons.' },
			{ id: 'jingpu', lon: 121.45, lat: 23.45, km: 35, shade: -0.06, from: 400, to: 1500, names: [n('Jingpu', '징푸', '靜浦', 400, 1500)], sure: 'approx', note: 'The east coast under the Coastal Range.' }
		]
	},
	{
		id: 'xueyantuo',
		en: 'Xueyantuo',
		ko: '설연타',
		color: '#24857f',
		mobile: 1.3,
		herders: true,
		from: 629,
		to: 646,
		sure: 'record',
		note: 'Tiele Turks who took the steppe when Tang broke the Eastern Turks: from the Altai to the Shiwei, the Gobi to the north (Old Book of Tang). One khagan, one camp on the Tola.',
		ring: [
			[90.5, 46.2],
			[92.5, 49.0],
			[97.0, 51.2],
			[103.5, 51.8],
			[110.0, 50.8],
			[116.5, 49.4],
			[119.0, 47.4],
			[116.5, 45.2],
			[111.5, 43.8],
			[105.5, 43.3],
			[99.5, 43.8],
			[94.0, 44.6]
		]
	},
	{
		id: 'simo',
		en: 'Turks under Ashina Simo',
		ko: '아사나사마의 돌궐',
		color: '#279a90',
		mobile: 0.8,
		herders: true,
		from: 639,
		to: 644,
		sure: 'record',
		note: 'Tang set the Eastern Turks back beyond the Great Wall under Ashina Simo, between the Gobi and the Yellow River, as a shield against Xueyantuo; they broke and came south again in 644.',
		ring: [
			[106.8, 40.6],
			[108.8, 41.8],
			[111.8, 42.3],
			[114.4, 41.9],
			[115.0, 40.9],
			[112.2, 40.3],
			[109.0, 40.0]
		]
	}
];

/** The Göktürks' own colour, for the khaganates the cosmos data draws (552–630, 682–744): the turquoise of the Kök Türk, the sky Turks. */
export const TURK_TURQUOISE = '#279a90';

const SEASON_LAT: Record<Season, number> = { spring: 0.12, summer: 0.32, autumn: 0.04, frost: -0.12, winter: -0.28 };

/**
 * How far a group has wandered from its home ground in `year` and `season`, in degrees: slow swings over
 * a generation, a jitter from year to year, and for herders the walk north to summer grass and back.
 */
export function drift(seed: string, mobile: number, herders: boolean, year: number, season: Season = 'summer'): [number, number] {
	if (!mobile) return [0, 0];
	let s = 0;
	for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) % 997;
	const p = s / 997;
	const dl = 0.5 * Math.sin(year / 23 + p * 11) + 0.3 * Math.sin(year / 61 + p * 23) + 0.16 * Math.sin(year * 1.1 + p * 7);
	const dp = 0.3 * Math.cos(year / 19 + p * 13) + 0.2 * Math.sin(year / 47 + p * 5) + 0.1 * Math.cos(year * 0.9 + p * 17);
	return [dl * mobile * 1.35, dp * mobile * 1.35 + (herders ? SEASON_LAT[season] * mobile : 0)];
}

const KM = (() => {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	return Math.abs(a - b) / 111;
})();

/** A colour lightened (+) or darkened (−). */
export function shadeHex(hex: string, k: number): string {
	const v = parseInt(hex.slice(1), 16);
	const ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
	return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const pathOf = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;

export interface SteppeSpot {
	people: string;
	id: string;
	name: SteppeName;
	color: string;
	/** Centre in sheet units (not fish-eyed), and the camp's reach. */
	x: number;
	y: number;
	r: number;
	/** The camp's ground as an SVG path (a soft-edged oval once blurred). */
	d: string;
	sure: SteppeSure;
	note?: string;
	/** The people's wandering, 0 (settled) up. */
	mobile: number;
	/** The ground the camp walks over (its oval half again as wide), for when the camps walk. */
	ground: string;
}

export interface SteppeLand {
	people: string;
	en: string;
	ko: string;
	color: string;
	d: string;
	x: number;
	y: number;
}

/** The scattered peoples' camps standing in `year`, each where its drift has taken it. */
export function steppeSpotsAt(year: number, season: Season = 'summer'): SteppeSpot[] {
	const out: SteppeSpot[] = [];
	for (const p of STEPPE) {
		if (!p.groups || year < p.from || year > p.to) continue;
		for (const g of p.groups) {
			if (year < g.from || year > g.to) continue;
			const name = g.names.find((m) => year >= m.from && year <= m.to) ?? g.names[g.names.length - 1];
			const [dl, dp] = drift(g.id, p.mobile, p.herders, year, season);
			const [x, y] = project(g.lon + dl, g.lat + dp);
			const r = g.km * KM;
			/* a little wider than tall, along the valleys, and turned by the drift so no two camps match */
			const turn = dl * 0.6;
			const oval = (k: number) => {
				const pts: [number, number][] = [];
				for (let i = 0; i < 28; i++) {
					const t = (i / 28) * Math.PI * 2;
					const ex = Math.cos(t) * r * 1.2 * k;
					const ey = Math.sin(t) * r * 0.85 * k;
					pts.push([x + ex * Math.cos(turn) - ey * Math.sin(turn), y + ex * Math.sin(turn) + ey * Math.cos(turn)]);
				}
				return pts;
			};
			const pts = oval(1);
			out.push({ people: p.id, id: g.id, name, color: shadeHex(p.color, g.shade), x, y, r, d: pathOf(pts), sure: g.sure, note: g.note, mobile: p.mobile, ground: pathOf(oval(1.5)) });
		}
	}
	return out;
}

/** The united peoples' lands standing in `year` (one khagan, one land), moved by the khagan's camp. */
export function steppeLandsAt(year: number, season: Season = 'summer'): SteppeLand[] {
	const out: SteppeLand[] = [];
	for (const p of STEPPE) {
		if (!p.ring || year < p.from || year > p.to) continue;
		const [dl, dp] = drift(p.id, p.mobile, p.herders, year, season);
		/* rounded twice (Chaikin), so a khaganate's edge is a sweep of grass, not a surveyor's line */
		let ring = p.ring.map(([lon, lat]) => [lon + dl, lat + dp] as [number, number]);
		for (let k = 0; k < 2; k++) {
			ring = ring.flatMap((a, i) => {
				const b = ring[(i + 1) % ring.length];
				return [
					[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
					[a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]
				] as [number, number][];
			});
		}
		const pts = ring.map(([lon, lat]) => project(lon, lat));
		const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
		const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
		out.push({ people: p.id, en: p.en, ko: p.ko, color: p.color, d: pathOf(pts), x: cx, y: cy });
	}
	return out;
}

/** The whole people's drift this year, for its broad ground and its name. */
export function peopleDrift(id: string, year: number, season: Season = 'summer'): [number, number] {
	const p = STEPPE.find((q) => q.id === id || (id === 'heishui' && q.id === 'mohe') || (id === 'emishi_watari' && q.id === 'emishi'));
	return p ? drift(p.id, p.mobile * 0.6, p.herders, year, season) : [0, 0];
}

/**
 * A camp that walks: the herds and tents of one tribe, wandering inside its own ground through the
 * year (the map's Motion). Sheet units, not fish-eyed. `amp` is how far it strays from the ground's
 * middle; the Khitan stray furthest, the Malgal (hunters and farmers on the rivers) less, the khagan's
 * hordes least, for one khagan held them to his pastures. INVENTION: the walk itself.
 */
export interface NomadCamp {
	id: string;
	people: string;
	color: string;
	x: number;
	y: number;
	/** half-length and half-width of the camp, and its turn (radians, sheet frame) */
	rx: number;
	ry: number;
	turn: number;
	amp: number;
	/** a seed in 0–1 for its own path */
	seed: number;
	/** how fast it walks: the Khitan 1, the Malgal less, the khagan's hordes least */
	pace: number;
}

const seedOf = (id: string) => {
	let s = 0;
	for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 997;
	return s / 997;
};

/** How far a people's camps stray inside their ground, as a share of the ground's reach. */
/* Heewon, 2026-12-09: every people's camps walk, and further than before */
const STRAY: Record<string, number> = { khitan: 0.95, mohe: 0.62, xueyantuo: 0.6, simo: 0.6, emishi: 0.6, kumaso: 0.55, hayato: 0.55, taiwan: 0.4 };
const PACE: Record<string, number> = { khitan: 1.5, mohe: 1.05, xueyantuo: 0.8, simo: 0.8, emishi: 1.05, kumaso: 0.95, hayato: 1, taiwan: 0.7 };

export function nomadCampsAt(year: number, season: Season = 'summer'): NomadCamp[] {
	const out: NomadCamp[] = [];
	for (const s of steppeSpotsAt(year, season)) {
		const stray = STRAY[s.people] ?? 0;
		if (!stray || !s.mobile) continue;
		const [dl] = drift(s.id, s.mobile, true, year, season);
		/* the camp itself a little smaller than its ground, so it has room to walk */
		out.push({ id: s.id, people: s.people, color: s.color, x: s.x, y: s.y, rx: s.r * 0.78, ry: s.r * 0.56, turn: dl * 0.6, amp: s.r * stray, seed: seedOf(s.id), pace: PACE[s.people] ?? 0.5 });
	}
	/* a khaganate's hordes: three camps round the khagan's, in his land's deeper shade */
	for (const p of STEPPE) {
		if (!p.ring || year < p.from || year > p.to) continue;
		const land = steppeLandsAt(year, season).find((l) => l.people === p.id);
		if (!land) continue;
		const ring = p.ring.map(([lon, lat]) => project(lon, lat));
		const span = Math.max(...ring.map((q) => q[0])) - Math.min(...ring.map((q) => q[0]));
		const tall = Math.max(...ring.map((q) => q[1])) - Math.min(...ring.map((q) => q[1]));
		const r = Math.min(span, tall) * 0.2;
		[
			[0, 0, -0.12],
			[-0.24, 0.12, 0.08],
			[0.24, -0.08, -0.05]
		].forEach(([fx, fy, sh], i) => {
			const id = `${p.id}-${i}`;
			out.push({ id, people: p.id, color: shadeHex(p.color, sh - 0.1), x: land.x + fx * span, y: land.y + fy * tall, rx: r, ry: r * 0.7, turn: (i - 1) * 0.4, amp: r * (STRAY[p.id] ?? 0.35), seed: seedOf(id), pace: PACE[p.id] ?? 0.45 });
		});
	}
	return out;
}

/**
 * Where a walking camp stands at time `t` (seconds): two slow swings that never quite repeat, inside
 * `amp` of the middle of its ground. Pure, so the 3D view and anything else agree.
 */
export function campWalk(c: NomadCamp, t: number): [number, number] {
	const a = (0.22 + c.seed * 0.14) * c.pace;
	const b = (0.17 + (1 - c.seed) * 0.12) * c.pace;
	const ph = c.seed * 40;
	const x = Math.sin(t * a + ph) * 0.72 + Math.sin(t * b * 2.3 + ph * 1.7) * 0.28;
	const y = Math.cos(t * b + ph * 0.6) * 0.72 + Math.sin(t * a * 1.9 + ph * 2.3) * 0.28;
	return [x * c.amp, y * c.amp * 0.8];
}
