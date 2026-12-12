/**
 * Border timeline: who held which ground, year by year, 400 BCE – 1000 CE.
 *
 * Borders here are not drawn. They are *derived*: every site below is a real
 * fortress, capital or valley with a dated list of holders, and each year the
 * map gives every site the land nearest to it (a Voronoi cell, capped at the
 * site's reach) in its holder's colour. A border only moves when a site
 * changes hands, so every change traces back to one dated row.
 *
 * Dates follow the Samguk Sagi with the conventional modern readings
 * (Korean textbook / 한국민족문화대백과): traditional founding dates are kept
 * as the chronicle tells them; early Silla annexation dates are the annals'
 * own and run early. A third `'?'` field marks a holding historians dispute
 * (drawn fainter). Negative years are BCE.
 */

import { Delaunay } from 'd3-delaunay';
import riversNe from './data/rivers-ne.json' with { type: 'json' };
import borderCurves from './data/border-curves.json' with { type: 'json' };
import { MAP_TERRAIN } from './mapTerrain';

export type PolityId =
	| 'gojoseon'
	| 'jin'
	| 'china'
	| 'buyeo'
	| 'jolbon'
	| 'dongbuyeo'
	| 'galsa'
	| 'goguryeo'
	| 'baekje'
	| 'silla'
	| 'gaya'
	| 'mahan'
	| 'jinhan'
	| 'byeonhan'
	| 'okjeo'
	| 'dongye'
	| 'tamla'
	| 'usan'
	| 'wa'
	| 'emishi'
	| 'kumaso'
	| 'hayato'
	| 'balhae'
	| 'local'
	| 'ajagae'
	| 'yanggil'
	| 'gihwon'
	| 'myeongju'
	| 'yihwon'
	| 'gungye'
	| 'nungchang'
	| 'liao'
	| 'laterbaekje'
	| 'taebong'
	| 'goryeo';

export const POLITIES: Record<PolityId, { label: string; korean: string; color: string }> = {
	gojoseon: { label: 'Old Joseon', korean: '고조선', color: '#2f7f8f' },
	jin: { label: 'Jin', korean: '진국', color: '#c9a25f' },
	china: { label: 'the West', korean: '서국', color: '#b45309' },
	buyeo: { label: 'Buyeo', korean: '부여', color: '#9b4a5a' },
	jolbon: { label: 'Buyeo', korean: '졸본부여', color: '#4a6741' },
	dongbuyeo: { label: 'Eastern Buyeo', korean: '동부여', color: '#5f7d4f' },
	galsa: { label: 'Galsa Buyeo', korean: '갈사부여', color: '#7a9363' },
	goguryeo: { label: 'Goguryeo', korean: '고구려', color: '#e94949' },
	baekje: { label: 'Baekje', korean: '백제', color: '#ffb900' },
	silla: { label: 'Silla', korean: '신라', color: '#3e79e4' },
	gaya: { label: 'Gaya', korean: '가야', color: '#8b5cf6' },
	mahan: { label: 'Mahan', korean: '마한', color: '#c9a66b' },
	jinhan: { label: 'Jinhan', korean: '진한', color: '#7fa7c9' },
	byeonhan: { label: 'Byunhan', korean: '변한', color: '#b9a3e8' },
	okjeo: { label: 'Okjeo', korean: '옥저', color: '#6e9f6a' },
	dongye: { label: 'Dongye', korean: '동예', color: '#4e9e8e' },
	tamla: { label: 'Tamla', korean: '탐라', color: '#f97316' },
	usan: { label: 'Usan', korean: '우산국', color: '#5fa8a0' },
	/** Yamato kingship — shades of this pink mark Emishi / Kumaso / Hayato beside it. */
	wa: { label: 'Yamato', korean: '야마토', color: '#ec4899' },
	emishi: { label: 'Emishi', korean: '에미시', color: '#f9a8d4' },
	kumaso: { label: 'Kumaso', korean: '구마소', color: '#9d174d' },
	hayato: { label: 'Hayato', korean: '하야토', color: '#db2777' },
	balhae: { label: 'Balhae', korean: '발해', color: '#6b8e23' },
	/** 889: Silla's countryside keeps its own grain. Each site paints its own earth tone. */
	local: { label: 'Local lords', korean: '호족', color: '#c4a574' },
	ajagae: { label: 'Yi Ajagé', korean: '이아자개', color: '#e0a04a' },
	yanggil: { label: 'Yang Gil', korean: '양길', color: '#c4563a' },
	gihwon: { label: 'Gi Hwon', korean: '기훤', color: '#8d6b4a' },
	myeongju: { label: 'Myeongju', korean: '명주', color: '#2f8f7a' },
	/** Kyun Hwon from the day Mujinju is his. Yi is only the Sangju house he left. */
	yihwon: { label: 'Kyun Hwon', korean: '견훤', color: '#e6b325' },
	/** A warlord until the north is already called Later Goguryeo, in 900. */
	gungye: { label: 'Gung Ye', korean: '궁예', color: '#4a3d7a' },
	/** Southwest-island pirate, taken alive in 910. */
	nungchang: { label: 'Nungchang', korean: '능창', color: '#4a8a8c' },
	/** Khitan, then the Liao dynasty. The steppe brown, not the Chinese orange. */
	liao: { label: 'Khitan', korean: '거란', color: '#5e5240' },
	laterbaekje: { label: 'Later Baekje', korean: '후백제', color: '#e6b325' },
	taebong: { label: 'Taebong', korean: '태봉', color: '#4a3d7a' },
	goryeo: { label: 'Goryeo', korean: '고려', color: '#9b2c2c' }
};

/** The Chinese frontier changes dynasty, not colour. */
const CHINA_ERAS: [number, string, string, string][] = [
	[-999, 'Yan', '연', '燕'],
	[-222, 'Qin', '진', '秦'],
	[-206, 'Han', '한', '漢'],
	[220, 'Wei', '위', '魏'],
	[266, 'Jin', '진', '晉'],
	[337, 'Former Yan', '전연', '前燕'],
	[370, 'Former Qin', '전진', '前秦'],
	[384, 'Later Yan', '후연', '後燕'],
	[409, 'Northern Yan', '북연', '北燕'],
	[436, 'Northern Wei', '북위', '北魏'],
	[534, 'Eastern Wei', '동위', '東魏'],
	[550, 'Northern Qi', '북제', '北齊'],
	[577, 'Northern Zhou', '북주', '北周'],
	[581, 'Sui', '수', '隋'],
	[618, 'Tang', '당', '唐'],
	[907, 'Later Liang', '후량', '後梁'],
	[923, 'Later Tang', '후당', '後唐'],
	[936, 'Later Jin', '후진', '後晉'],
	[947, 'Later Han', '후한', '後漢'],
	[951, 'Later Zhou', '후주', '後周'],
	[960, 'Song', '송', '宋']
];

/**
 * Wa writes its own name as Japan from 670, the year the Tang record the change.
 * Before that the map says Yamato kingship. `han` is the name in the characters the Chinese records
 * wrote it in, which the Samhan map sets large over China (the dynasty of the year) and over Japan:
 * 倭 (Wa) until 670, 日本 after.
 */
export function polityName(id: PolityId, year: number): { label: string; korean: string; han?: string } {
	if (id === 'wa') {
		if (year >= 670) return { label: 'Japan', korean: '일본', han: '日本' };
		return { label: 'Yamato kingship', korean: '야마토 왕권', han: '倭' };
	}
	/** The 900 plate already calls the north Later Goguryeo. Taebong is 904. */
	if (id === 'taebong') {
		if (year < 900) return { label: 'Gung Ye', korean: '궁예' };
		if (year < 904) return { label: 'Later Goguryeo', korean: '후고구려' };
		if (year < 911) return { label: 'Majin', korean: '마진' };
		return { label: 'Taebong', korean: '태봉' };
	}
	if (id === 'liao') {
		if (year < 916) return { label: 'Khitan', korean: '거란' };
		return { label: 'Liao', korean: '요' };
	}
	if (id !== 'china') return POLITIES[id];
	const era = CHINA_ERAS.findLast(([from]) => from <= year) ?? CHINA_ERAS[0];
	return { label: era[1], korean: era[2], han: era[3] };
}

/** The earliest record: the Guanzi names Joseon as a trading partner of Qi. */
export const YEAR_MIN = -400;
/** The bar runs to the year 1000 (Heewon, 2026-12-11); after 943, when Wang Geon dies, the map holds Goryeo's borders. */
export const YEAR_MAX = 1000;

/** The Later Three Kingdoms: Silla cracks, three crowns, then one. */
export const LATER_SPAN = { from: 889, to: 938 };

/** The span the chronicle itself covers, from Queen Sunduk's crowning to Final Ford. */
export const STORY_SPAN = { from: 632, to: 676 };

/**
 * The story's five phases, as the wiki's events name them (`WARS` in `src/lib/events.ts`),
 * laid end to end for the timeline's "The story" view. Each takes the same width there.
 */
export const STORY_PHASES: BorderEra[] = [
	{ from: 632, to: 645, en: 'Three Kingdoms Wars', ko: '삼국 전쟁', color: '#d4a24a' },
	{ from: 645, to: 646, en: 'Goguryeo–Tang War', ko: '고구려·당 전쟁', color: '#e94949' },
	{ from: 646, to: 660, en: 'Go–Baek Alliance War', ko: '고·백 동맹', color: '#e07a2f' },
	{ from: 660, to: 669, en: 'Silla–Tang Alliance War', ko: '나당 동맹 전쟁', color: '#6a5fd0' },
	{ from: 669, to: 676, en: 'Silla–Tang War', ko: '나당전쟁', color: '#c41e3a' }
];

/** The story phase a year falls in; the last phase keeps its closing year. */
export function storyPhaseAt(year: number): BorderEra | null {
	const last = STORY_PHASES[STORY_PHASES.length - 1];
	return STORY_PHASES.find((p) => year >= p.from && (year < p.to || (p === last && year <= p.to))) ?? null;
}

/**
 * The Later Three Kingdoms split into the same kind of phases as the story (Heewon, 2026-12-11: "add more
 * detail to the later 3 kingdoms period like we did for the 3 kingdoms unification wars"). Each takes the
 * same width on the bar in that view. They run Hojok, Later 3 Kingdoms, Reunification, Goryeo (Heewon,
 * 2026-12-11); the Hojok age shows only here, and is part of the Later 3 Kingdoms on the whole bar.
 */
export const LATER_PHASES: BorderEra[] = [
	{ from: 889, to: 900, en: 'Hojok', ko: '호족', color: '#c4a574' },
	{ from: 900, to: 918, en: 'Later 3 Kingdoms', ko: '후삼국', color: '#e6b325' },
	{ from: 918, to: 936, en: 'Reunification', ko: '후삼국 통일', color: '#9b2c2c' },
	{ from: 936, to: 943, en: 'Goryeo', ko: '고려', color: '#7a2222' }
];

/** The later phase a year falls in; the last keeps its closing year. */
export function laterPhaseAt(year: number): BorderEra | null {
	const last = LATER_PHASES[LATER_PHASES.length - 1];
	return LATER_PHASES.find((p) => year >= p.from && (year < p.to || (p === last && year <= p.to))) ?? null;
}

export function formatYear(year: number, ko = false): string {
	if (ko) return year < 0 ? `기원전 ${-year}년` : `${year}년`;
	return year < 0 ? `${-year} BCE` : `${year} CE`;
}

/**
 * Han commanderies, then the two Tang seats on former Samhan ground.
 * Each is its own shade of the Chinese orange so Lelang, Daifang and Xuantu
 * read as territories. A dark edge of that same shade marks the border.
 */
export const COMMANDERIES: Record<string, { korean: string; color: string }> = {
	Lelang: { korean: '낙랑군', color: '#c2410c' },
	Zhenfan: { korean: '진번군', color: '#9a3412' },
	Lintun: { korean: '임둔군', color: '#d97706' },
	Xuantu: { korean: '현도군', color: '#a16207' },
	Daifang: { korean: '대방군', color: '#ea580c' },
	Ungjin: { korean: '웅진도독부', color: '#c2410c' },
	Andong: { korean: '안동도호부', color: '#9a3412' }
};

/**
 * Peoples without a drawn border: northern band of Korea, and the Yamato fringe.
 * Labels only — each carries an animal / ground epithet and a culture line for the wiki.
 */
export interface MapTribe {
	id: string;
	en: string;
	ko: string;
	han?: string;
	/** Short epithet under the name: "stag tribes", "river tribes", … */
	epithet: { en: string; ko: string };
	/** One-line culture for the map hover / wiki tagline seed. */
	culture: string;
	/**
	 * The people's name in the script of the tongue their heirs speak, written top to bottom:
	 * the Khitan in Mongolian script (a Mongolic people), the Malgal in Manchu (the Jurchen and the
	 * Manchu are their heirs). INVENTION for the age: neither script existed yet (Mongolian 1204,
	 * Manchu 1599), and the Khitan's own scripts came in 920 and 925. A sign of who they are, not a record.
	 */
	native?: { text: string; lang: string; latin: string };
	lon: number;
	lat: number;
	from: number;
	to: number;
	/** `north` = Korea's northern fringe; `wa` = islands beyond Yamato. */
	band: 'north' | 'wa';
}

export const NORTHERN_TRIBES: MapTribe[] = [
	{
		id: 'xianbei',
		en: 'Xianbei',
		ko: '선비',
		han: '鮮卑',
		epithet: { en: 'horse tribes', ko: '말 부족' },
		culture: 'Felt tents and left-closing robes on the grass north of the Liao — the steppe roof before the Turks.',
		lon: 121.4,
		lat: 44.6,
		from: -220,
		to: 400,
		band: 'north'
	},
	{
		id: 'khitan',
		en: 'Khitan',
		ko: '거란',
		han: '契丹',
		epithet: { en: 'steppe tribes', ko: '초원 부족' },
		culture: 'Riders of the Shira Muren. Steal horses, sell them back, and keep the northern marches of Goguryeo awake.',
		native: { text: '\u182c\u1822\u1832\u1820\u1828', lang: 'mn-Mong', latin: 'Kitan' },
		/* north of Goguryeo, on the Xar Moron and the upper Liao (Heewon, 2026-12-10: "khitans in the north") */
		lon: 123.8,
		lat: 44.25,
		from: 388,
		to: YEAR_MAX + 1,
		band: 'north'
	},
	{
		id: 'turk',
		en: 'Turks',
		ko: '돌궐',
		han: '突厥',
		epithet: { en: 'sky khaganate', ko: '하늘의 카간국' },
		culture:
			'The Kök Türk, the sky Turks, khagans of the steppe from the Altai to the Khingan. Goguryeo kept an envoy at their khagan’s tent while it armed against Sui (Sui Shu, 607). Their own ground lies far to the west, off this sheet; the name stands at its north-west corner, past the Khitan.',
		/* the sheet's north-west corner: the nearest the khagan's reach comes to Goguryeo's marches */
		lon: 121.5,
		lat: 44.3,
		from: 552,
		to: 630,
		band: 'north'
	},
	{
		id: 'turk2',
		en: 'Turks',
		ko: '돌궐',
		han: '後突厥',
		epithet: { en: 'second khaganate', ko: '제2 카간국' },
		culture:
			'The Second Turkic Khaganate of the Orkhon, risen in 682 out of Tang’s shadow. It reaches east to the Khingan and the Khitan, whom the Orkhon inscriptions name among the khagans’ enemies. Their own ground lies far to the west, off this sheet.',
		lon: 121.5,
		lat: 44.3,
		from: 682,
		to: 744,
		band: 'north'
	},
	{
		id: 'suksin',
		en: 'Sukshin',
		ko: '숙신',
		han: '肅慎',
		epithet: { en: 'forest tribes', ko: '숲 부족' },
		culture: 'Arrow-poison hunters of the northeastern timber — earth-roofed houses, pigs where the steppe counts horses.',
		lon: 130.6,
		lat: 44.2,
		from: -300,
		to: 480,
		band: 'north'
	},
	{
		id: 'mohe',
		en: 'Malgal',
		ko: '말갈',
		han: '靺鞨',
		epithet: { en: 'river tribes', ko: '강 부족' },
		culture: 'Seven rivers of the northeast forest. The name the Sui books keep; later mouths say Mohe. Gulgul’s people.',
		native: { text: '\u182e\u1823\u1865\u185d', lang: 'mnc', latin: 'Mohe' },
		/* inside the 3D terrain's north edge (about 44.9°N), on the forest past Goguryeo's line */
		lon: 130.1,
		lat: 44.45,
		from: 480,
		to: 698,
		band: 'north'
	},
	{
		id: 'heishui',
		en: 'Black River Malgal',
		ko: '흑수말갈',
		han: '黑水靺鞨',
		epithet: { en: 'river tribes', ko: '강 부족' },
		culture: 'The Malgal of the Amur, who never bow to Balhae. They send to the West over its head, and King Mu goes to war for it.',
		/* Sahaliyan Ula, the Manchu name of the Amur: "the Black River" */
		native: { text: '\u1830\u1820\u1865\u1820\u182f\u1873\u1836\u1820\u1828 \u1860\u182f\u1820', lang: 'mnc', latin: 'Sahaliyan Ula' },
		lon: 132.6,
		lat: 47.7,
		from: 698,
		to: 926,
		band: 'north'
	},
	{
		id: 'emishi',
		en: 'Emishi',
		ko: '에미시',
		han: '蝦夷',
		epithet: { en: 'stag tribes', ko: '사슴 부족' },
		culture: 'Deer hunters of the northern islands. Yamato calls them Emishi; the wash covers their hills long before any court line does.',
		lon: 140.8,
		lat: 39.6,
		from: -400,
		to: YEAR_MAX + 1,
		band: 'wa'
	},
	{
		id: 'kumaso',
		en: 'Kumaso',
		ko: '구마소',
		han: '熊襲',
		epithet: { en: 'bear tribes', ko: '곰 부족' },
		culture: 'Bear people of southern Kyushu. An older roof than Yamato’s; the chronicles write them down as they are driven in.',
		lon: 130.7,
		lat: 32.1,
		from: -400,
		to: 702,
		band: 'wa'
	},
	{
		id: 'hayato',
		en: 'Hayato',
		ko: '하야토',
		han: '隼人',
		epithet: { en: 'falcon tribes', ko: '매 부족' },
		culture: 'Falcon people of Osumi and Satsuma. Serve, rebel, and keep a southern tongue under Yamato’s rising sun.',
		lon: 130.9,
		lat: 31.4,
		from: -200,
		to: 721,
		band: 'wa'
	}
];

/** The Chinese frontier and the islands: dimmed on the Samhan frame, full on Ecumene+. */
const FOREIGN = new Set<PolityId>(['china', 'wa', 'emishi', 'kumaso', 'hayato']);

/** Mix a hex colour toward black (k < 0) or white (k > 0). */
export function shadeColor(hex: string, k: number): string {
	const n = parseInt(hex.slice(1), 16);
	const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k));
	return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** `near` = Samhan (foreign much darker); `wide` = Ecumene and out (full nation colour). */
export type MapColorMode = 'near' | 'wide';

/**
 * The colour a polity paints. On the Samhan frame China and Wa sit far back
 * (darker, so the peninsula's own states read first). On Ecumene and wider they
 * keep the nation colour. Rivals inside one nation (Wei / Shu / Wu, etc.) take
 * nearby shades via `rivalShade`, the same way Gaya statelets share purple.
 */
export function mapColor(id: PolityId, mode: MapColorMode = 'near'): string {
	const base = POLITIES[id].color;
	/** China stays the wash colour. A darker pass was painting Northern Yan as a second country. */
	if (id === 'china') return base;
	/* one map at every frame: foreign courts keep their own colour close in as they do from afar */
	void mode;
	if (FOREIGN.has(id)) return base;
	return shadeColor(base, 0.08);
}

/**
 * Gaya-like shade ladder for concurrent courts of one nation (Wei / Shu / Wu,
 * Northern Wei / Later Qin / Western Jin…). Index 0 = largest; keeps the base.
 * Steps are wide on purpose — a soft hash was reading as one orange block.
 */
const PEER_LADDER = [0, -0.4, 0.34, -0.58, 0.18, -0.28, 0.48, -0.48, 0.08, -0.2];

export function peerShade(base: string, index: number): string {
	return shadeColor(base, PEER_LADDER[((index % PEER_LADDER.length) + PEER_LADDER.length) % PEER_LADDER.length]!);
}

/** @deprecated use peerShade — kept for worldLayer's old tint path */
export function rivalShade(base: string, n: number): string {
	return peerShade(base, Math.abs(n) % PEER_LADDER.length);
}

/** [from year, holder (null = nobody's), '?' when disputed] */
type Hold = [number, PolityId | null, '?'?];

/** Gaya was a league of statelets, never one kingdom: each paints its own shade of purple. */
export type GayaLeague = 'gumgwan' | 'takgisun' | 'ara' | 'sogaya' | 'bihwa' | 'degaya' | 'sungsan' | 'goryung' | 'dara' | 'jolma' | 'gimun' | 'daesa' | 'sanbanha' | 'imnye' | 'geolchan' | 'takguk' | 'jatagan';

/** Neighbours alternate light and dark so the seams between statelets read. */
/**
 * `six`: the six Gaya of the Samguk Yusa (Geumgwan, Ara, Goryeong, Daegaya, Seongsan, Sogaya), named large on
 * the map and at any distance; the rest are the lesser statelets, named small and only in a close view
 * (Heewon, 2026-12-10).
 */
export const GAYA_LEAGUES: Record<GayaLeague, { label: string; korean: string; color: string; six?: boolean }> = {
	gumgwan: { label: 'Golden Gaya', korean: '금관가야', color: '#8b5cf6', six: true },
	takgisun: { label: 'Taksun', korean: '탁순국', color: '#c4b5fd' },
	ara: { label: 'Water Gaya', korean: '아라가야', color: '#6d28d9', six: true },
	sogaya: { label: 'Little Gaya', korean: '소가야', color: '#d8b4fe', six: true },
	bihwa: { label: 'Bihwa Gaya', korean: '비화가야', color: '#a78bfa' },
	degaya: { label: 'Great Gaya', korean: '대가야', color: '#5b21b6', six: true },
	sungsan: { label: 'Star Gaya', korean: '성산가야', color: '#c084fc', six: true },
	goryung: { label: 'Old Peace Gaya', korean: '고령가야', color: '#9333ea', six: true },
	/*
	 * The lesser statelets (Heewon, 2026-12-10: "the 6 main ones and all the smaller ones"). The Nihon shoki
	 * names them among the ten Gaya states Silla ended in 562 and in the talks of 541–544 (RECORD for the
	 * names); where each stood is the usual reading of the tombs (approx): Dara at Okjeon (Hapcheon), Jolma
	 * at Hamyang, Sanbanha at Chogye, Imnye at Uiryeong, Geolchan at Sancheong, Jatagan at Jinju, and Gimun
	 * and Daesa, which Baekje took in 513 and 529, at Namwon and Hadong. Takguk, which Silla took in the 530s,
	 * is placed at Miryang; others read Gyeongsan.
	 */
	dara: { label: 'Dara', korean: '다라국', color: '#7e3fd8' },
	jolma: { label: 'Jolma', korean: '졸마국', color: '#b892f2' },
	gimun: { label: 'Gimun', korean: '기문국', color: '#9a6ae8' },
	daesa: { label: 'Daesa', korean: '대사', color: '#cdb3fb' },
	sanbanha: { label: 'Sanbanha', korean: '산반하국', color: '#a57bf0' },
	imnye: { label: 'Imnye', korean: '임례국', color: '#c9a8f8' },
	geolchan: { label: 'Geolchan', korean: '걸찬국', color: '#8550e0' },
	takguk: { label: 'Takguk', korean: '탁국', color: '#b088f0' },
	jatagan: { label: 'Jatagan', korean: '자타국', color: '#7445d0' }
};

interface SiteDef {
	id: string;
	name: string;
	lon: number;
	lat: number;
	/** reach in map units (~2 km each); default 44 */
	r?: number;
	/** dated commandery names while held by China ([from year, name or null]) */
	groups?: [number, string | null][];
	/** the Gaya statelet this ground belongs to while Gaya holds it */
	league?: GayaLeague;
	/** sheet position, for generated sites placed in sheet units rather than lon/lat */
	at?: Pt;
	h: Hold[];
}

/** The settlement of 676 leaves the north to nobody the annals name until Balhae. */
const SITE_DEFS: SiteDef[] = [
	// ——— Liaoxi: always the Chinese side ———
	{ id: 'liucheng', name: 'Liucheng', lon: 120.45, lat: 41.57, r: 81, h: [[-999, null], [-282, 'china']] },
	{ id: 'jinzhou', name: 'Jinzhou', lon: 121.13, lat: 41.1, r: 62, h: [[-999, null], [-282, 'china']] },

	// ——— Liaodong: Chinese commanderies until Gwanggeto, Goguryeo to 668, Tang after ———
	{
		id: 'xiangping',
		name: 'Yodong (Liaoyang)',
		lon: 123.17,
		lat: 41.27,
		r: 59,
		h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [645.3778, 'china'], [645.7139, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']]
	},
	{ id: 'ansi', name: 'Ansi', lon: 122.69, lat: 40.82, h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']] },
	{ id: 'geonan', name: 'Gunan', lon: 122.35, lat: 40.4, h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']] },
	{
		id: 'bisa',
		name: 'Bisa',
		lon: 121.88,
		lat: 39.05,
		h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo', '?'], [645.3361, 'china'], [645.7139, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']]
	},
	{ id: 'zhuanghe', name: 'Zhuanghe', lon: 122.96, lat: 39.7, h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo', '?'], [668, 'china'], [761, null], [818, 'balhae', '?']] },
	{ id: 'gaemo', name: 'Gemo', lon: 123.4, lat: 41.6, h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [645.3194, 'china'], [645.7139, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']] },
	{
		id: 'sinseong',
		name: 'New Fortress (Fushun)',
		lon: 123.95,
		lat: 41.88,
		groups: [[-75, 'Xuantu']], h: [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [667.7028, 'china'], [761, null], [818, 'balhae', '?']]
	},
	{
		id: 'xianping',
		name: 'Xi’anping (Amnok mouth)',
		lon: 124.38,
		lat: 40.12,
		h: [[-999, 'gojoseon', '?'], [-282, 'china'], [311, 'goguryeo'], [668, 'china'], [676, null], [762, 'balhae', '?']]
	},
	{
		id: 'kaiyuan',
		name: 'Kaiyuan',
		lon: 124.0,
		lat: 42.55,
		r: 59,
		h: [[-999, null], [-200, 'buyeo', '?'], [346, 'china', '?'], [404, 'goguryeo'], [668, 'china'], [676, null], [720, 'balhae', '?']]
	},

	/*
	 * ——— Buyeo and the northern plain ———
	 * Goguryeo's north stops on the Songhua plain, not beyond it. The widest reading (Im Gi-hwan) takes in
	 * Nong'an and Changchun once Buyeo surrendered in 494; the Northeast Asian History Foundation's map
	 * (Song Ki-ho) stops nearer Jilin, where Goguryeo's Longtanshan fort stands. Neither carries it to
	 * Harbin or the Amur, as some later maps do. So the Jilin basin is drawn as held, the Nong'an plain
	 * as disputed, and north of them the upper Songhua and the Lalin river stay Buyeo’s, then the Mulgil’s: the line tops out near 45°N.
	 */
	{
		id: 'buyeo_fort',
		name: 'Buyeo Fortress (Nong’an)',
		lon: 125.17,
		lat: 44.43,
		r: 22,
		h: [[-999, null], [-200, 'buyeo'], [494, 'goguryeo', '?'], [668, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'buyeo_jilin',
		name: 'Buyeo (Jilin)',
		lon: 126.55,
		lat: 43.85,
		r: 40,
		h: [[-999, null], [-200, 'buyeo'], [494, 'goguryeo'], [668, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	/* North of Goguryeo's line: Buyeo's own until 494, the Mulgil's (Wuji) after, Balhae's Buyeo province later. */
	{
		id: 'songyuan',
		name: 'The upper Songhua (Songyuan)',
		lon: 124.83,
		lat: 45.15,
		r: 52,
		h: [[-999, null], [-200, 'buyeo', '?'], [494, null], [720, 'balhae', '?']]
	},
	{
		id: 'yushu',
		name: 'The Lalin river (Yushu)',
		lon: 126.53,
		lat: 44.83,
		r: 44,
		h: [[-999, null], [-200, 'buyeo', '?'], [494, null], [762, 'balhae', '?']]
	},
	{
		id: 'liuhe',
		name: 'Liuhe',
		lon: 125.6,
		lat: 42.5,
		r: 59,
		h: [[-999, null], [-200, 'buyeo', '?'], [300, 'goguryeo', '?'], [668, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'dunhua',
		name: 'Dongmo Mountain (Dunhua)',
		lon: 128.23,
		lat: 43.37,
		r: 40,
		h: [[-999, null], [-59, 'dongbuyeo', '?'], [410, 'goguryeo', '?'], [668, null], [698, 'balhae']]
	},
	{
		id: 'yanji',
		name: 'North Okjeo (Yanji)',
		lon: 129.5,
		lat: 42.9,
		r: 40,
		h: [[-999, null], [-200, 'okjeo'], [56, 'goguryeo'], [668, null], [698, 'balhae', '?'], [720, 'balhae']]
	},
	{
		id: 'hunchun',
		name: 'Chek Fortress (Hunchun)',
		lon: 130.36,
		lat: 42.86,
		r: 16,
		h: [[-999, null], [-200, 'okjeo'], [56, 'goguryeo'], [668, null], [698, 'balhae', '?'], [720, 'balhae']]
	},

	/**
	 * Balhae past the old Goguryeo line, by its capitals and provinces (Xin Tangshu,
	 * Bohai zhuan). Upper Capital on the Holhan river; Donggyeong's port at Yeomju,
	 * where the ships for Japan left; Solbin's horses; the Khanka lake and the
	 * Songhua taken under Seon (818–830), the Flourishing Land East of the Sea.
	 * The Black River Malgal on the Amur never come in. Where a province sat is
	 * argued over; the later ones are drawn as disputed.
	 */
	{ id: 'sanggyeong', name: 'Upper Capital (Ning’an)', lon: 129.18, lat: 44.0, r: 72, h: [[-999, null], [698, 'balhae', '?'], [720, 'balhae']] },
	{ id: 'yeomju', name: 'Yeomju (Kraskino)', lon: 130.78, lat: 42.72, r: 28, h: [[-999, null], [720, 'balhae', '?'], [762, 'balhae']] },
	{ id: 'solbin', name: 'Solbin (Ussuriysk)', lon: 131.95, lat: 43.8, r: 64, h: [[-999, null], [726, 'balhae', '?'], [762, 'balhae']] },
	{ id: 'jeongni', name: 'Jeongni (Partizansk)', lon: 133.1, lat: 43.15, r: 56, h: [[-999, null], [762, 'balhae', '?'], [818, 'balhae']] },
	{ id: 'annwon', name: 'Annwon (the Olga coast)', lon: 134.9, lat: 44.1, r: 62, h: [[-999, null], [818, 'balhae', '?']] },
	{ id: 'dongpyeong', name: 'Dongpyeong (Lake Khanka)', lon: 131.9, lat: 45.3, r: 64, h: [[-999, null], [762, 'balhae', '?'], [818, 'balhae']] },
	{ id: 'mudan', name: 'The lower Mudan', lon: 129.9, lat: 45.2, r: 56, h: [[-999, null], [726, 'balhae', '?'], [762, 'balhae']] },
	{ id: 'cheolli', name: 'Cheolli (Yilan)', lon: 129.6, lat: 46.3, r: 64, h: [[-999, null], [818, 'balhae', '?']] },
	{ id: 'makhil', name: 'Makhil (Acheng)', lon: 126.95, lat: 45.5, r: 62, h: [[-999, null], [818, 'balhae', '?']] },

	// ——— the Goguryeo heartland ———
	{
		id: 'jolbon',
		name: 'Buyeo (Jolbon / Huanren)',
		lon: 125.36,
		lat: 41.27,
		groups: [[-75, 'Xuantu']], h: [[-999, null], [-100, 'jolbon', '?'], [-75, 'china', '?'], [-37, 'goguryeo'], [668, 'china'], [676, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'gungnae',
		name: 'Gungnae (Ji’an)',
		lon: 126.19,
		lat: 41.13,
		h: [[-999, null], [-100, 'jolbon', '?'], [-37, 'goguryeo'], [668, 'china'], [676, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'tonghua',
		name: 'Tonghua',
		lon: 125.94,
		lat: 41.72,
		groups: [[-75, 'Xuantu']], h: [[-999, null], [-100, 'jolbon', '?'], [-75, 'china', '?'], [-37, 'goguryeo'], [668, null], [720, 'balhae', '?'], [762, 'balhae']]
	},
	{ id: 'kanggye', name: 'Kanggye', lon: 126.6, lat: 40.97, h: [[-999, null], [-100, 'jolbon', '?'], [-37, 'goguryeo'], [668, null], [720, 'balhae', '?'], [762, 'balhae']] },
	{
		id: 'changbai',
		name: 'Under Mount Taebek',
		lon: 128.2,
		lat: 41.4,
		r: 59,
		h: [[-999, null], [100, 'goguryeo', '?'], [668, null], [720, 'balhae', '?'], [762, 'balhae']]
	},

	// ——— the northwest: Old Joseon, then Lelang, then Goguryeo ———
	{
		id: 'pyongyang',
		name: 'Pyongyang',
		lon: 125.75,
		lat: 39.02,
		groups: [[-108, 'Lelang']], h: [[-999, 'gojoseon'], [-108, 'china'], [313, 'goguryeo'], [668.7222, 'china'], [676, null, '?'], [735, 'silla']]
	},
	{
		id: 'anju',
		name: 'Anju (Salsu)',
		lon: 125.66,
		lat: 39.6,
		groups: [[-108, 'Lelang']], h: [[-999, 'gojoseon'], [-108, 'china'], [313, 'goguryeo'], [668, 'china'], [670, null], [818, 'balhae', '?']]
	},
	{
		id: 'uiju',
		name: 'Uiju',
		lon: 124.6,
		lat: 40.2,
		h: [[-999, 'gojoseon', '?'], [-108, 'china'], [311, 'goguryeo'], [668, 'china'], [676, null], [762, 'balhae', '?']]
	},
	{
		id: 'sariwon',
		name: 'Daifang (Sariwon)',
		lon: 125.76,
		lat: 38.5,
		groups: [[-108, 'Lelang'], [204, 'Daifang']], h: [[-999, 'gojoseon'], [-108, 'china'], [314, 'goguryeo'], [371, 'baekje', '?'], [392, 'goguryeo'], [668, 'china'], [670, 'silla', '?'], [735, 'silla']]
	},
	{
		id: 'haeju',
		name: 'Haeju',
		lon: 125.7,
		lat: 38.04,
		groups: [[-108, 'Zhenfan'], [-82, 'Lelang'], [204, 'Daifang']], h: [[-999, 'gojoseon', '?'], [-108, 'china'], [314, 'goguryeo'], [369, 'baekje'], [392, 'goguryeo'], [668, 'china'], [670, 'silla', '?'], [735, 'silla']]
	},
	{
		id: 'kaesong',
		name: 'Kesong',
		lon: 126.55,
		lat: 37.97,
		groups: [[-108, 'Zhenfan']], h: [[-999, 'gojoseon', '?'], [-108, 'china', '?'], [-82, null], [250, 'baekje'], [396, 'goguryeo'], [668, 'silla']]
	},

	// ——— the east coast: Okjeo and Dongye ———
	{
		id: 'hamhung',
		name: 'Okjeo (Hamhung)',
		lon: 127.53,
		lat: 39.92,
		r: 54,
		groups: [[-107, 'Xuantu']], h: [[-999, null], [-200, 'okjeo'], [-107, 'china'], [-75, 'okjeo'], [56, 'goguryeo'], [568, 'silla', '?'], [603, 'goguryeo'], [668, null], [730, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'bukcheong',
		name: 'Bukchung',
		lon: 128.33,
		lat: 40.4,
		r: 54,
		groups: [[-107, 'Xuantu']], h: [[-999, null], [-200, 'okjeo'], [-107, 'china'], [-75, 'okjeo'], [56, 'goguryeo'], [568, 'silla', '?'], [603, 'goguryeo'], [668, null], [730, 'balhae', '?'], [762, 'balhae']]
	},
	{
		id: 'anbyeon',
		name: 'Biyulhol (Anbyun)',
		lon: 127.55,
		lat: 39.03,
		groups: [[-108, 'Lintun']], h: [[-999, null], [-200, 'dongye'], [-108, 'china', '?'], [-82, 'dongye'], [100, 'goguryeo', '?'], [556, 'silla'], [603, 'goguryeo'], [668, null], [721, 'silla', '?']]
	},
	{
		id: 'chuncheon',
		name: 'Chunchun',
		lon: 127.73,
		lat: 37.88,
		h: [[-999, null], [-200, 'dongye', '?'], [400, 'goguryeo', '?'], [551, 'silla']]
	},
	{
		id: 'gangneung',
		name: 'Hasla (Gangnung)',
		lon: 128.9,
		lat: 37.75,
		groups: [[-108, 'Lintun']], h: [[-999, null], [-200, 'dongye'], [-108, 'china', '?'], [-82, 'dongye'], [400, 'goguryeo', '?'], [505, 'silla']]
	},
	{
		id: 'samcheok',
		name: 'Siljik (Samchuk)',
		lon: 129.17,
		lat: 37.45,
		h: [[-999, null], [-200, 'dongye'], [400, 'silla', '?'], [468, 'goguryeo'], [505, 'silla']]
	},
	/* Goguryeo's Ujinya county in the Samguk Sagi's geography: held with Siljik from 468 until Silla's Jijeung took the coast back */
	{ id: 'uljin', name: 'Uljin', lon: 129.4, lat: 36.99, h: [[-999, null], [-200, 'dongye', '?'], [400, 'silla', '?'], [468, 'goguryeo'], [505, 'silla']] },
	{ id: 'ulleung', name: 'Usan (Ullung)', lon: 130.86, lat: 37.5, r: 12, h: [[-999, null], [-100, 'usan', '?'], [512, 'silla']] },

	// ——— the Han river: Baekje’s cradle, everyone’s prize ———
	{
		id: 'wirye',
		name: 'Wirye / River Palace',
		lon: 127.12,
		lat: 37.52,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [-18, 'baekje'], [475, 'goguryeo'], [551, 'baekje'], [553, 'silla']]
	},
	{
		id: 'michuhol',
		name: 'Michuhol',
		lon: 126.7,
		lat: 37.45,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [-18, 'baekje'], [475, 'goguryeo'], [551, 'baekje'], [553, 'silla']]
	},
	{
		id: 'paju',
		name: 'Chiljung (Paju)',
		lon: 126.78,
		lat: 37.76,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'mahan', '?'], [-18, 'baekje'], [396, 'goguryeo'], [553, 'silla']]
	},
	{
		id: 'maeso',
		name: 'Maeso (Yunchun)',
		lon: 127.07,
		lat: 38.1,
		/* north of the Imjin and the Hantan: Goguryeo's river forts (Hororogoru, Dangpo, Eundae-ri) held this bank until 668 */
		h: [[-999, null], [250, 'baekje', '?'], [396, 'goguryeo'], [668, 'silla']]
	},
	{
		id: 'danghang',
		name: 'Danghang Fortress (Hwasung)',
		lon: 126.8,
		lat: 37.2,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [250, 'baekje'], [475, 'goguryeo', '?'], [551, 'baekje'], [553, 'silla']]
	},
	{
		id: 'wonju',
		name: 'Wonju',
		lon: 127.95,
		lat: 37.34,
		h: [[-999, null], [250, 'baekje', '?'], [475, 'goguryeo'], [551, 'silla']]
	},
	{
		id: 'chungju',
		name: 'Gugwon (Chungju)',
		lon: 127.93,
		lat: 36.97,
		h: [[-999, null], [250, 'baekje', '?'], [470, 'goguryeo'], [550, 'silla']]
	},
	{
		id: 'danyang',
		name: 'Juk Fortress (Danyang)',
		lon: 128.37,
		lat: 36.98,
		h: [[-999, null], [470, 'goguryeo'], [550, 'silla']]
	},

	// ——— Mahan’s heartland, absorbed by Baekje ———
	{
		id: 'cheonan',
		name: 'Mokji (Chunan)',
		lon: 127.15,
		lat: 36.8,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [250, 'baekje', '?'], [660, 'china'], [671, 'silla']]
	},
	/*
	 * The Naepo country west of Mokji, Baekje's to the end. Without these the Danghang cell ran south over
	 * the Taean peninsula and gave Silla half the Yellow Sea coast; Silla's own coast in the wars ran only
	 * from the Han's mouth to Danghang (RECORD: Samguk Sagi, the 643 attack on Danghang to cut Silla's road to Tang).
	 */
	{
		id: 'asan',
		name: 'Tangjung (Asan)',
		lon: 127.0,
		lat: 36.79,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [250, 'baekje', '?'], [660, 'china'], [671, 'silla']]
	},
	{
		id: 'dangjin',
		name: 'Dangjin',
		lon: 126.63,
		lat: 36.89,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [250, 'baekje', '?'], [660, 'china'], [671, 'silla']]
	},
	{
		id: 'seosan',
		name: 'Susan',
		lon: 126.45,
		lat: 36.78,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje', '?'], [660, 'china'], [671, 'silla']]
	},
	{
		id: 'hongseong',
		name: 'Gyulgi (Hongsung)',
		lon: 126.66,
		lat: 36.6,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje', '?'], [660.5472, 'china'], [660.6528, 'baekje', '?'], [663.8333, 'china'], [671, 'silla']]
	},
	{
		id: 'cheongju',
		name: 'Nangbi (Chungju)',
		lon: 127.49,
		lat: 36.64,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje', '?'], [475, 'goguryeo', '?'], [629, 'silla']]
	},
	{
		id: 'ungjin',
		name: 'Ungjin (Gongju)',
		lon: 127.12,
		lat: 36.46,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje'], [660.5472, 'china'], [671, 'silla']]
	},
	{
		id: 'sabi',
		name: 'Sabi (Buyeo)',
		lon: 126.91,
		lat: 36.28,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje'], [660.5333, 'china'], [671, 'silla']]
	},
	{
		id: 'juryu',
		name: 'Juryu',
		lon: 126.7,
		lat: 36.1,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje'], [663.6833, 'china'], [671, 'silla']]
	},
	{
		id: 'daejeon',
		name: 'Dejun',
		lon: 127.38,
		lat: 36.35,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [300, 'baekje'], [663.6833, 'china'], [671, 'silla']]
	},
	{
		id: 'iksan',
		name: 'Iksan',
		lon: 126.95,
		lat: 35.95,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [369, 'baekje'], [663.6833, 'china'], [671, 'silla']]
	},
	{
		id: 'jeonju',
		name: 'Wansan (Junju)',
		lon: 127.15,
		lat: 35.82,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [369, 'baekje'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'gochang',
		name: 'Gochang',
		lon: 126.7,
		lat: 35.43,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [369, 'baekje'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'gwangju',
		name: 'Gwangju',
		lon: 126.85,
		lat: 35.15,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [369, 'baekje'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'naju',
		name: 'Yungsan river (Naju)',
		lon: 126.7,
		lat: 34.95,
		/* the Yeongsan basin keeps its own Mahan lords (jar coffins, keyhole tombs) until Baekje rules it directly, early in the 6th century */
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [500, 'baekje', '?'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'haenam',
		name: 'Haenam',
		lon: 126.6,
		lat: 34.57,
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [500, 'baekje', '?'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'suncheon',
		name: 'Sunchun',
		lon: 127.48,
		lat: 34.95,
		league: 'degaya',
		/* the four counties of Imna (Yeosu, Suncheon, Gwangyang): Daegaya's ground in the late 5th century, ceded to Baekje in 512 */
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [470, 'gaya', '?'], [512, 'baekje'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'namwon',
		name: 'Gimun (Namwon)',
		lon: 127.39,
		lat: 35.41,
		league: 'gimun',
		/* Gimun: Daegaya-style tombs from the mid 5th century (Unbong, Wolsan-ri); Baekje's from 513 */
		h: [[-999, null], [-300, 'jin'], [-100, 'mahan'], [450, 'gaya', '?'], [513, 'baekje'], [663, 'china'], [671, 'silla']]
	},

	// ——— the Sobek line: where Silla climbs west ———
	{
		id: 'boeun',
		name: 'Samnyun (Boeun)',
		lon: 127.73,
		lat: 36.49,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'mahan', '?'], [300, 'baekje', '?'], [470, 'silla']]
	},
	{
		id: 'okcheon',
		name: 'Gwansan (Okchun)',
		lon: 127.57,
		lat: 36.3,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'mahan', '?'], [300, 'baekje', '?'], [500, 'silla', '?']]
	},

	// ——— Byunhan, then the Gaya leagues ———
	{
		id: 'gimhae',
		league: 'gumgwan',
		name: 'Gumgwan Gaya (Gimhae)',
		lon: 128.88,
		lat: 35.23,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [532, 'silla']]
	},
	{
		id: 'changwon',
		league: 'takgisun',
		name: 'Takgisun (Changwon)',
		lon: 128.68,
		lat: 35.23,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [532, 'silla', '?']]
	},
	{
		id: 'busan',
		league: 'gumgwan',
		name: 'Guchilsan (Busan)',
		lon: 129.08,
		lat: 35.2,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'byeonhan', '?'], [42, 'gaya', '?'], [400, 'silla', '?']]
	},
	{
		id: 'haman',
		league: 'ara',
		name: 'Ara Gaya (Haman)',
		lon: 128.41,
		lat: 35.27,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [561, 'silla', '?']]
	},
	{
		id: 'goseong',
		league: 'sogaya',
		name: 'Sogaya (Gosung)',
		lon: 128.32,
		lat: 34.97,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [562, 'silla']]
	},
	{
		id: 'changnyeong',
		league: 'bihwa',
		name: 'Bihwa (Changnyung)',
		lon: 128.49,
		lat: 35.54,
		/* Bihwa, east of the Nakdong, buried its kings in Silla's way from the later 5th century (Gyodong and
		   Songhyeon-dong tombs) and was Silla's Bisabeol by 555 (the 561 Jinheung stele stands there): Silla's
		   from about 480, the year a reading (Heewon, 2026-12-10: "gaya seems too large"). */
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [480, 'silla', '?']]
	},
	{
		id: 'goryeong',
		league: 'degaya',
		name: 'Degaya (Goryung)',
		lon: 128.26,
		lat: 35.73,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [562, 'silla']]
	},
	{
		id: 'hapcheon',
		league: 'dara',
		name: 'Dara · Daeya (Hapchun)',
		lon: 128.17,
		lat: 35.57,
		/* Baekje's from Yunchung's siege of 642. Whether Yushin's raids of 648 won it back or it stayed Baekje's until 660 is disputed; the annals name no recapture */
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [562, 'silla'], [642.5833, 'baekje'], [660.5333, 'silla']]
	},
	{
		id: 'geochang',
		league: 'degaya',
		name: 'Guchang',
		lon: 127.91,
		lat: 35.69,
		/* Baekje's 624 campaign took Sokham and five castles round it (Samguk Sagi); their sites are disputed, most placed in the Hamyang–Geochang hills */
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'byeonhan', '?'], [42, 'gaya'], [562, 'silla'], [624, 'baekje', '?'], [660, 'silla']]
	},
	{
		id: 'hamyang',
		league: 'jolma',
		name: 'Sokham (Hamyang)',
		lon: 127.72,
		lat: 35.52,
		/* Sokham fortress, taken by Baekje in 624 (Samguk Sagi). Baekje stood here on Daeya's western edge until 642 */
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'byeonhan', '?'], [42, 'gaya'], [562, 'silla'], [624, 'baekje'], [660, 'silla']]
	},
	{
		id: 'jinju',
		league: 'jatagan',
		name: 'Jinju',
		lon: 128.08,
		lat: 35.18,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [562, 'silla'], [642, 'baekje', '?'], [660, 'silla']]
	},
	{
		id: 'hadong',
		league: 'daesa',
		name: 'Daesa (Hadong)',
		lon: 127.75,
		lat: 35.07,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'byeonhan', '?'], [42, 'gaya'], [529, 'baekje'], [663, 'china'], [671, 'silla']]
	},
	{
		id: 'seongju',
		league: 'sungsan',
		name: 'Sungsan Gaya (Sungju)',
		lon: 128.28,
		lat: 35.92,
		/* Byeokjin: its 5th-century tombs are Silla's in style, and it stood with Silla against Daegaya */
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [450, 'silla', '?']]
	},
	{
		id: 'hamchang',
		league: 'goryung',
		name: 'Goryung Gaya (Hamchang)',
		lon: 128.18,
		lat: 36.57,
		/* a Goryeo-era tradition; the ground goes with Sabeol (Sangju), Silla's from the 3rd century */
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'jinhan', '?'], [42, 'gaya', '?'], [250, 'silla', '?']]
	},

	{
		id: 'chogye',
		league: 'sanbanha',
		name: 'Sanbanha (Chogye)',
		lon: 128.27,
		lat: 35.55,
		r: 30,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [562, 'silla'], [642, 'baekje', '?'], [660, 'silla']]
	},
	{
		id: 'uiryeong',
		league: 'imnye',
		name: 'Imnye (Uiryung)',
		lon: 128.26,
		lat: 35.32,
		r: 30,
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya'], [561, 'silla', '?']]
	},
	{
		id: 'sancheong',
		league: 'geolchan',
		name: 'Geolchan (Sanchung)',
		lon: 127.88,
		lat: 35.38,
		r: 34,
		h: [[-999, null], [-300, 'jin', '?'], [-100, 'byeonhan', '?'], [42, 'gaya'], [562, 'silla'], [642, 'baekje', '?'], [660, 'silla']]
	},
	{
		id: 'miryang',
		league: 'takguk',
		name: 'Takguk (Miryang)',
		lon: 128.75,
		lat: 35.49,
		r: 34,
		/* Silla took Takguk in the 530s (Nihon shoki); placed at Miryang, a reading */
		h: [[-999, null], [-300, 'jin'], [-100, 'byeonhan'], [42, 'gaya', '?'], [532, 'silla']]
	},

	// ——— Jinhan: the twelve statelets Saro swallows ———
	{ id: 'gyeongju', name: 'Saro (Gyungju)', lon: 129.21, lat: 35.84, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [-57, 'silla']] },
	{ id: 'pohang', name: 'Umjupbul (Pohang)', lon: 129.35, lat: 36.02, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [102, 'silla']] },
	{ id: 'ulsan', name: 'Ulsan', lon: 129.31, lat: 35.54, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [100, 'silla', '?']] },
	{ id: 'gyeongsan', name: 'Apdok (Gyungsan)', lon: 128.74, lat: 35.82, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [102, 'silla']] },
	{ id: 'uiseong', name: 'Jomun (Uisung)', lon: 128.7, lat: 36.35, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [185, 'silla']] },
	{ id: 'yeongcheon', name: 'Golbul (Yungchun)', lon: 128.94, lat: 35.97, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [236, 'silla']] },
	{ id: 'sangju', name: 'Sabul (Sangju)', lon: 128.16, lat: 36.41, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [249, 'silla']] },
	{ id: 'daegu', name: 'Dalgubul (Degu)', lon: 128.6, lat: 35.87, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [261, 'silla']] },
	{ id: 'cheongdo', name: 'Isu (Chungdo)', lon: 128.73, lat: 35.65, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [297, 'silla']] },
	{ id: 'andong', name: 'Andong', lon: 128.73, lat: 36.57, h: [[-999, null], [-300, 'jin'], [-100, 'jinhan'], [300, 'silla', '?']] },
	{ id: 'yeongju', name: 'Yungju', lon: 128.6, lat: 36.82, h: [[-999, null], [-300, 'jin', '?'], [-100, 'jinhan', '?'], [400, 'silla', '?']] },

	// ——— the islands ———
	{ id: 'jeju', name: 'Tamla (Jeju)', lon: 126.53, lat: 33.4, r: 26, h: [[-999, 'tamla']] },
	/**
	 * The islands off the southwest, far enough from Haenam that the reach stays
	 * a sea holding. Nungchang, the Sea Otter, holds them until Wang Geon takes him.
	 */
	{ id: 'nungchang', name: 'Nungchang', lon: 124.88, lat: 34.38, r: 15, h: [[-999, null], [903, 'nungchang'], [910, null]] },
	{ id: 'galsa', name: 'Galsa', lon: 130.0, lat: 43.3, r: 18, h: [[-999, null], [-59, 'dongbuyeo', '?'], [22, 'galsa', '?'], [68, 'goguryeo', '?'], [668, null], [720, 'balhae', '?']] },
	{ id: 'tsushima', name: 'Tsushima', lon: 129.3, lat: 34.4, r: 28, h: [[-999, null], [-300, 'wa']] },
	/**
	 * Yamato's reach, province by province (reaches are in sheet units, ~50 per degree), so the court's
	 * colour grows west to east and the tribes keep their own ground until the record takes it.
	 * Record: the Wei zhi's Wa of the 3rd century and Na's gold seal (57); the keyhole tombs of Makimuku
	 * (from c. 250, read here as Yamato from 200); the Eta Funayama and Inariyama swords naming one great
	 * king, Wakatakeru, in Higo and Musashi (c. 471); the Kibi rising put down (c. 470s, in the Nihon
	 * shoki); Nutari fort in Echigo (647); Satsuma province (702), Dewa (712), the Hayato broken in Osumi
	 * (721), Taga castle (724), Akita fort (733), Momonoo (759–767), and Aterui's surrender, with Isawa
	 * (802) and Shiwa (803) castles. Legend: the Kumaso and the eastern Emishi of Yamato Takeru's
	 * campaigns; the Kumaso's end at 528 follows their last place in the story, not a dated record.
	 * '?' marks a year read from tombs and later chronicles, not a court act. Northern Mutsu and Tsugaru
	 * stay Emishi to the end of the map.
	 */
	// Kyushu
	{ id: 'kyushu', name: 'Tsukushi (northern Kyushu)', lon: 130.5, lat: 33.5, r: 55, h: [[-999, null], [-100, 'wa']] },
	{ id: 'hizen', name: 'Hizen', lon: 129.9, lat: 33.1, r: 40, h: [[-999, null], [0, 'wa', '?']] },
	{ id: 'bungo', name: 'Toyo (Buzen and Bungo)', lon: 131.4, lat: 33.3, r: 50, h: [[-999, null], [200, 'wa', '?']] },
	{ id: 'higo', name: 'Hi (northern Higo)', lon: 130.75, lat: 32.85, r: 45, h: [[-999, null], [450, 'wa']] },
	{ id: 'kumaso_land', name: 'Kumaso (Kuma and Sō)', lon: 130.75, lat: 32.2, r: 38, h: [[-999, null], [702, 'wa', '?']] },
	{ id: 'hyuga', name: 'Hyuga', lon: 131.4, lat: 32.2, r: 45, h: [[-999, null], [400, 'wa']] },
	{ id: 'satsuma', name: 'Hayato (Satsuma)', lon: 130.35, lat: 31.6, r: 38, h: [[-999, null], [702, 'wa']] },
	{ id: 'hayato_land', name: 'Hayato (Osumi)', lon: 130.95, lat: 31.4, r: 38, h: [[-999, null], [721, 'wa']] },
	// western Honshu and the Inland Sea
	{ id: 'nagato', name: 'Nagato and Suo', lon: 131.6, lat: 34.15, r: 50, h: [[-999, null], [200, 'wa']] },
	{ id: 'aki', name: 'Aki', lon: 132.5, lat: 34.45, r: 45, h: [[-999, null], [250, 'wa', '?']] },
	{ id: 'kibi', name: 'Kibi', lon: 133.6, lat: 34.75, r: 55, h: [[-999, null], [250, 'wa', '?'], [470, 'wa']] },
	{ id: 'izumo', name: 'Izumo', lon: 132.75, lat: 35.35, r: 50, h: [[-999, null], [350, 'wa', '?']] },
	{ id: 'inaba', name: 'Inaba and Tajima', lon: 134.4, lat: 35.4, r: 50, h: [[-999, null], [250, 'wa', '?']] },
	{ id: 'harima', name: 'Harima', lon: 134.7, lat: 34.85, r: 45, h: [[-999, null], [250, 'wa']] },
	{ id: 'yamato_kinai', name: 'Yamato (Kinai)', lon: 135.8, lat: 34.6, r: 60, h: [[-999, null], [200, 'wa']] },
	{ id: 'kii', name: 'Kii', lon: 135.5, lat: 33.95, r: 45, h: [[-999, null], [250, 'wa']] },
	{ id: 'ise', name: 'Ise and Owari', lon: 136.6, lat: 34.8, r: 50, h: [[-999, null], [300, 'wa']] },
	// Shikoku
	{ id: 'shikoku', name: 'Sanuki and Iyo (northern Shikoku)', lon: 133.3, lat: 34.0, r: 55, h: [[-999, null], [250, 'wa']] },
	{ id: 'awa', name: 'Awa', lon: 134.4, lat: 33.9, r: 40, h: [[-999, null], [250, 'wa']] },
	{ id: 'tosa', name: 'Tosa', lon: 133.3, lat: 33.4, r: 50, h: [[-999, null], [400, 'wa', '?']] },
	// the middle of Honshu
	{ id: 'mino', name: 'Mino', lon: 136.8, lat: 35.5, r: 40, h: [[-999, null], [350, 'wa']] },
	{ id: 'koshi', name: 'Koshi (Hokuriku)', lon: 136.6, lat: 36.4, r: 50, h: [[-999, null], [400, 'wa']] },
	{ id: 'shinano', name: 'Shinano', lon: 138.1, lat: 36.2, r: 50, h: [[-999, null], [450, 'wa']] },
	{ id: 'suruga', name: 'Suruga and Totomi', lon: 138.2, lat: 34.95, r: 50, h: [[-999, null], [400, 'wa']] },
	{ id: 'echigo', name: 'Echigo', lon: 138.9, lat: 37.6, r: 55, h: [[-999, null], [647, 'wa', '?']] },
	// the Kanto
	{ id: 'kamitsukeno', name: 'Kamitsukeno', lon: 139.05, lat: 36.4, r: 45, h: [[-999, null], [400, 'wa']] },
	{ id: 'musashi', name: 'Musashi', lon: 139.5, lat: 35.85, r: 45, h: [[-999, null], [400, 'wa']] },
	{ id: 'kazusa', name: 'Fusa (Kazusa and Shimosa)', lon: 140.2, lat: 35.4, r: 45, h: [[-999, null], [400, 'wa']] },
	{ id: 'shimotsuke', name: 'Shimotsuke', lon: 139.85, lat: 36.6, r: 40, h: [[-999, null], [450, 'wa']] },
	{ id: 'hitachi', name: 'Hitachi', lon: 140.3, lat: 36.35, r: 45, h: [[-999, null], [450, 'wa']] },
	// the north: the Emishi frontier, fort by fort
	{ id: 'iwaki', name: 'Iwaki and Aizu', lon: 140.4, lat: 37.3, r: 50, h: [[-999, null], [450, 'wa', '?']] },
	{ id: 'sendai', name: 'Miyagi plain', lon: 140.85, lat: 38.25, r: 45, h: [[-999, null], [650, 'wa', '?'], [724, 'wa']] },
	{ id: 'mogami', name: 'Mogami (Yamagata basin)', lon: 140.3, lat: 38.3, r: 40, h: [[-999, null], [712, 'wa', '?']] },
	{ id: 'dewa', name: 'Dewa (Shonai)', lon: 139.85, lat: 38.85, r: 45, h: [[-999, null], [712, 'wa']] },
	{ id: 'osaki', name: 'Osaki and Momonoo', lon: 141.0, lat: 38.65, r: 40, h: [[-999, null], [737, 'wa', '?'], [767, 'wa']] },
	{ id: 'akita', name: 'Akita', lon: 140.15, lat: 39.75, r: 45, h: [[-999, null], [733, 'wa', '?']] },
	{ id: 'isawa', name: 'Isawa', lon: 141.1, lat: 39.15, r: 40, h: [[-999, null], [802, 'wa']] },
	{ id: 'shiwa', name: 'Shiwa', lon: 141.15, lat: 39.55, r: 40, h: [[-999, null], [803, 'wa']] },
	{ id: 'mutsu_north', name: 'Emishi (northern Mutsu)', lon: 141.2, lat: 40.3, r: 60, h: [[-999, null]] },
	{ id: 'tsugaru', name: 'Emishi (Tsugaru)', lon: 140.5, lat: 40.7, r: 45, h: [[-999, null]] },
];

/** One dated change on the slider. */
export interface BorderEvent {
	year: number;
	en: string;
	ko: string;
}

export const BORDER_EVENTS: BorderEvent[] = [
	{ year: -700, en: 'The first record: the Guanzi names Joseon, trading furs with Qi.', ko: '《관자》에 조선이 처음 기록된다. 제나라와 모피를 교역한다.' },
	{ year: -300, en: 'Jin holds the south of the peninsula; Old Joseon the north.', ko: '진국이 한반도 남부를, 고조선이 북부를 차지한다.' },
	{ year: -282, en: 'Yan’s general Qin Kai drives Old Joseon east across the Liao.', ko: '연나라 장수 진개가 고조선을 요하 동쪽으로 밀어낸다.' },
	{ year: -222, en: 'Qin swallows Yan. The frontier changes masters.', ko: '진이 연을 멸한다.' },
	{ year: -194, en: 'Wiman, an exile from Yan, takes the throne of Old Joseon.', ko: '위만이 고조선의 왕위를 차지한다.' },
	{
		year: -108,
		en: 'The Han take Old Joseon: Lelang, Zhenfan, Lintun and Xuantu.',
		ko: '한이 고조선을 무너뜨리고 낙랑·진번·임둔·현도를 둔다.'
	},
	{ year: -100, en: 'Jin gives way to the three Han: Mahan, Jinhan and Byunhan.', ko: '진국이 마한·진한·변한의 삼한으로 나뉜다.' },
	{ year: -82, en: 'The Han give up Zhenfan and Lintun.', ko: '한이 진번군과 임둔군을 폐지한다.' },
	{ year: -75, en: 'Xuantu is pushed out of Okjeo, west over the mountains.', ko: '현도군이 옥저에서 서쪽으로 밀려난다.' },
	{ year: -59, en: 'Haeburu moves his court east to Gaseopwon: Eastern Buyeo.', ko: '해부루가 가섭원으로 옮겨 동부여를 세운다.' },
	{ year: -57, en: 'Saro, the later Silla, is founded (by its own count).', ko: '사로국, 훗날의 신라가 선다.' },
	{ year: -37, en: 'Jumong founds Goguryeo at Buyeo.', ko: '주몽이 졸본부여에서 고구려를 세운다.' },
	{ year: -18, en: 'Onjo founds Baekje at Wirye.', ko: '온조가 위례에서 백제를 세운다.' },
	{ year: 22, en: 'Goguryeo kills King Daeso. His brother founds Galsa Buyeo.', ko: '고구려가 대소왕을 죽이고, 그 아우가 갈사부여를 세운다.' },
	{ year: 42, en: 'Suro founds Gumgwan Gaya; Byunhan becomes the Gaya league.', ko: '수로가 금관가야를 세운다.' },
	{ year: 56, en: 'Goguryeo swallows East Okjeo.', ko: '고구려가 동옥저를 병합한다.' },
	{ year: 68, en: 'Galsa Buyeo surrenders to Goguryeo.', ko: '갈사부여가 고구려에 항복한다.' },
	{ year: 249, en: 'Silla takes Sabul; Jinhan is nearly gone.', ko: '신라가 사벌국을 병합한다.' },
	{ year: 311, en: 'Goguryeo takes the Amnok mouth.', ko: '고구려가 서안평을 차지한다.' },
	{ year: 313, en: 'Goguryeo ends Lelang. Daifang falls a year later.', ko: '고구려가 낙랑을 몰아낸다.' },
	{ year: 346, en: 'Former Yan sacks Buyeo.', ko: '전연이 부여를 친다.' },
	{ year: 369, en: 'Baekje subdues the last Mahan statelets.', ko: '백제가 마한의 남은 나라들을 복속한다.' },
	{ year: 396, en: 'Gwanggeto takes fifty-eight Baekje fortresses.', ko: '광개토왕이 백제의 58성을 빼앗는다.' },
	{ year: 404, en: 'Goguryeo seizes Liaodong.', ko: '고구려가 요동을 차지한다.' },
	{ year: 410, en: 'Gwanggeto takes Eastern Buyeo.', ko: '광개토왕이 동부여를 정벌한다.' },
	{ year: 475, en: 'The River Palace falls. Baekje flees south to Ungjin.', ko: '한성 함락. 백제가 웅진으로 옮긴다.' },
	{ year: 494, en: 'Buyeo submits to Goguryeo.', ko: '부여가 고구려에 항복한다.' },
	{ year: 512, en: 'Silla takes Usan.', ko: '신라가 우산국을 복속한다.' },
	{ year: 200, en: 'Yamato stands in the Kinai, the kingship that will take the islands; the great tombs of Makimuku follow.', ko: '야마토가 기내에 선다. 섬들을 차지할 왕권이다. 마키무쿠의 큰 무덤들이 뒤따른다.' },
	{ year: 400, en: 'Yamato’s tombs reach the Kanto, Hyuga and Koshi; the Emishi frontier moves north.', ko: '야마토의 무덤이 간토와 휴가, 고시에 이른다. 에미시 변경이 북으로 밀린다.' },
	{ year: 450, en: 'One great king’s name, Wakatakeru, is cut on swords in Higo and in Musashi: Yamato from Kyushu to the Kanto.', ko: '와카타케루라는 한 대왕의 이름이 히고와 무사시의 칼에 새겨진다. 규슈에서 간토까지 야마토다.' },
	{ year: 528, en: 'Yamato takes the last Kumaso roofs in southern Kyushu.', ko: '야마토가 규슈 남쪽의 구마소를 평정한다.' },
	{ year: 532, en: 'Gumgwan Gaya surrenders to Silla.', ko: '금관가야가 신라에 항복한다.' },
	{ year: 647, en: 'Nutari fort rises in Echigo: the court’s first wall against the Emishi.', ko: '에치고에 누타리 책이 선다. 에미시를 막는 조정의 첫 성벽이다.' },
	{ year: 658, en: 'Abe no Hirafu sails north along the Sea of Japan coast with a hundred and eighty ships.', ko: '아베노 히라후가 배 백팔십 척으로 동해 연안을 따라 북으로 간다.' },
	{ year: 702, en: 'Satsuma becomes a province; the Hayato hold on in Osumi.', ko: '사쓰마가 국이 된다. 하야토는 오스미에서 버틴다.' },
	{ year: 712, en: 'Dewa becomes a province on the Emishi coast.', ko: '에미시 해안에 데와국이 선다.' },
	{ year: 721, en: 'Yamato breaks the Hayato; Osumi takes the court colour.', ko: '야마토가 하야토를 평정하고 오스미가 조정 색을 입는다.' },
	{ year: 724, en: 'Taga castle rises over the Miyagi plain: the court’s seat in the north.', ko: '미야기 평야에 다가성이 선다. 북쪽의 조정 거점이다.' },
	{ year: 733, en: 'Akita fort on the northern coast of Dewa.', ko: '데와 북쪽 해안에 아키타 책이 선다.' },
	{ year: 802, en: 'Aterui of the Isawa Emishi surrenders to Sakanoue no Tamuramaro; Isawa castle rises.', ko: '이사와 에미시의 아테루이가 사카노우에노 다무라마로에게 항복한다. 이사와성이 선다.' },
	{ year: 551, en: 'Baekje and Silla take back the Han river.', ko: '백제와 신라가 한강을 되찾는다.' },
	{ year: 553, en: 'Silla turns on Baekje and keeps the Han river.', ko: '신라가 백제의 한강 하류를 빼앗는다.' },
	{ year: 562, en: 'Degaya falls. Gaya is gone.', ko: '대가야 멸망.' },
	{ year: 568, en: 'Jinhung raises his steles at Hwangcho and Maun passes.', ko: '진흥왕이 황초령비와 마운령비를 세운다.' },
	{ year: 603, en: 'Goguryeo takes back the northeast coast.', ko: '고구려가 동북 해안을 되찾는다.' },
	{ year: 629, en: 'Silla takes Nangbi.', ko: '신라가 낭비성을 빼앗는다.' },
	{ year: 631, en: 'Goguryeo begins the Western Wall after the Sui wars.', ko: '고구려가 천리장성을 쌓기 시작한다.' },
	{ year: 641, en: 'The Western Wall stands, a thousand li from Buyeo Fortress to the sea.', ko: '천리장성이 부여성에서 바다까지 완성된다.' },
	{ year: 642, en: 'Daeya falls to Baekje.', ko: '대야성이 백제에 떨어진다.' },
	{ year: 660, en: 'Sabi falls. Baekje is gone; the West holds its ground.', ko: '사비 함락. 백제 멸망.' },
	{ year: 663, en: 'White River. The restoration ends.', ko: '백강 전투. 부흥군이 무너진다.' },
	{ year: 668, en: 'Pyongyang falls. Goguryeo is gone.', ko: '평양 함락. 고구려 멸망.' },
	{ year: 670, en: 'The court takes a new name in its letter to Chang’an: Japan.', ko: '조정이 장안에 보내는 글에서 새 이름을 쓴다. 일본.' },
	{ year: 671, en: 'Silla takes Sabi from the West.', ko: '신라가 사비를 차지한다.' },
	{ year: 676, en: 'Final Ford. The West pulls back to Liaodong.', ko: '기벌포 전투. 서국이 요동으로 물러난다.' },
	{ year: 698, en: 'Dae Jo-yeong founds Balhae.', ko: '대조영이 발해를 세운다.' },
	{ year: 720, en: 'Balhae takes the old Goguryeo north and Buyeo’s plain.', ko: '발해가 옛 고구려 북방과 부여 땅을 차지한다.' },
	{ year: 726, en: 'King Mu turns on the Black River Malgal. Solbin and the lower Mudan come in.', ko: '무왕이 흑수말갈을 친다. 솔빈과 목단강 아래가 들어온다.' },
	{ year: 735, en: 'The West grants Silla everything south of the Daedong.', ko: '서국이 대동강 이남을 신라 땅으로 인정한다.' },
	{ year: 761, en: 'The West gives up Andong. Liaodong is nobody’s.', ko: '서국이 안동도호부를 거둔다. 요동은 주인이 없다.' },
	{ year: 762, en: 'The West names Balhae a kingdom. Its capitals hold the Amnok, the Buyeo plain and the coast to Namgyeong.', ko: '서국이 발해를 나라로 부른다. 그 서울들이 압록강과 부여 들판, 남경까지의 해안을 쥔다.' },
	{ year: 818, en: 'King Seon takes the Malgal of the north, to the Songhua and the sea, and Liaodong with them.', ko: '선왕이 북쪽 말갈을 송화강과 바다까지 거두고, 요동도 함께 차지한다.' },
	{ year: 889, en: 'Silla cracks. The capital keeps the southeast. The rest of the country keeps itself.', ko: '신라가 갈라진다. 서울은 동남을 지키고, 나머지 고을은 스스로를 지킨다.' },
	{ year: 891, en: 'Yang Gil holds Bukwon. Gi Hwon holds Jukju. Myeongju is still its own coast.', ko: '양길이 북원을 쥔다. 기훤이 죽주를 쥔다. 명주는 아직 제 해안이다.' },
	{ year: 892, en: 'Kyun Hwon takes Mujinju. The counties come in behind him. The west already uses his name.', ko: '견훤이 무진주를 잡는다. 고을이 그 뒤를 따른다. 서쪽은 이미 그 이름을 쓴다.' },
	{ year: 894, en: 'Gung Ye takes Myeongju, and does not bring it back.', ko: '궁예가 명주를 잡는다. 돌려주지 않는다.' },
	{ year: 896, en: 'Songak opens its gate. The north of the Han starts to follow.', ko: '송악이 문을 연다. 한강 이북이 따르기 시작한다.' },
	{ year: 899, en: 'Yang Gil brings his thirty forts down and loses them.', ko: '양길이 서른 성을 끌고 내려왔다가 잃는다.' },
	{ year: 900, en: 'A king at Wansan. The north is already called Later Goguryeo.', ko: '완산에 왕이 선다. 북쪽은 이미 후고구려라 불린다.' },
	{ year: 901, en: 'He proclaims it. The name was already in use.', ko: '그가 선포한다. 이름은 이미 쓰이고 있었다.' },
	{ year: 903, en: 'The Sea Otter takes the islands. Wang Geon takes Naju.', ko: '수달이 섬을 쥔다. 왕건이 나주를 잡는다.' },
	{ year: 904, en: 'He changes the name to Majin.', ko: '국호를 마진으로 바꾼다.' },
	{ year: 911, en: 'He changes it again. Taebong, the Great Peace.', ko: '다시 바꾼다. 태봉, 큰 평화.' },
	{ year: 910, en: 'Wang Geon takes the Sea Otter alive. Gung Ye does not spare him.', ko: '왕건이 수달을 산 채로 잡는다. 궁예는 살려 두지 않는다.' },
	{ year: 916, en: 'The Khitan take a dynasty name. Liaoxi leaves the Chinese frontier.', ko: '거란이 나라 이름을 갖는다. 요서는 중국 국경에서 빠진다.' },
	{ year: 918, en: 'The gate at Cheorwon opens from the inside. Gongju goes to Later Baekje. Myeongju does not come in.', ko: '철원 문이 안에서 열린다. 공주는 후백제로 간다. 명주는 들어오지 않는다.' },
	{ year: 919, en: 'Pyongyang becomes the western capital. Little Goguryeo’s colour comes off.', ko: '평양이 서경이 된다. 소고구려의 색이 걷힌다.' },
	{ year: 920, en: 'The forts step past Pyongyang to the Salsu.', ko: '요새가 평양을 지나 살수까지 올라간다.' },
	{ year: 922, en: 'Kim Sun-sik comes in off the east coast. Unseon with him.', ko: '김순식이 동해안에서 들어온다. 운선도 함께.' },
	{ year: 926, en: 'Balhae falls. Liaodong goes to Liao. The coast above Anbyeon comes to Goryeo.', ko: '발해가 무너진다. 요동은 요나라로 간다. 안변 위쪽 해안은 고려로 온다.' },
	{ year: 927, en: 'The king of the old capital rides out and does not ride back. Sangju and Chungcheong go to Later Baekje.', ko: '옛 서울의 왕이 말을 타고 나갔다가 돌아오지 않는다. 상주와 충청이 후백제로 간다.' },
	{ year: 929, en: 'Later Baekje takes Naju back. This is as wide as it gets.', ko: '후백제가 나주를 되찾는다. 여기가 가장 넓다.' },
	{ year: 930, en: 'Gochang. The lords along the Nakdong change sides.', ko: '고창. 낙동강의 성주들이 편을 바꾼다.' },
	{ year: 934, en: 'Unju. Chungcheong comes back.', ko: '운주. 충청이 돌아온다.' },
	{ year: 935, en: 'The last Silla king walks out with the seals.', ko: '신라의 마지막 왕이 도장을 들고 걸어 나온다.' },
	{ year: 936, en: 'The morning of Illicheon. Later Baekje still holds the southwest.', ko: '일리천 아침. 후백제는 아직 서남을 쥐고 있다.' },
	{ year: 937, en: 'The river is over. One crown.', ko: '강이 끝났다. 왕관은 하나.' },
	{ year: 938, en: 'Tamla’s prince comes to court. The island takes the colour.', ko: '탐라의 태자가 입조한다. 섬이 색을 입는다.' },
	/* after the story: Goryeo's early kings (Goryeosa); no border moves on this map until the year 1000 */
	{ year: 956, en: 'Gwangjong frees the people the great houses held as slaves, and the hojok lose their hands.', ko: '광종이 호족이 거느린 노비를 풀어 주고, 호족은 손발을 잃는다.' },
	{ year: 958, en: 'The first civil-service examination: the court starts choosing men by what they know, not by whose son they are.', ko: '첫 과거 시험: 조정이 누구의 아들인지가 아니라 무엇을 아는지로 사람을 뽑기 시작한다.' },
	{ year: 993, en: 'Liao’s army comes down. Seo Hui talks it back across the river, and Goryeo wins the land up to the Amnok.', ko: '거란이 내려온다. 서희가 담판으로 돌려보내고, 고려는 압록강까지의 땅을 얻는다.' }
];

/** A kingdom at its height: drawn as a coloured mark under the slider. */
export interface BorderPeak {
	polity: PolityId;
	year: number;
	en: string;
	ko: string;
}

export const BORDER_PEAKS: BorderPeak[] = [
	{ polity: 'gojoseon', year: -120, en: 'Old Joseon at its height: Ugu bars the southern states from the Han.', ko: '고조선의 전성기: 우거왕이 남쪽 나라들과 한의 길을 막는다.' },
	{ polity: 'buyeo', year: 49, en: 'Buyeo at its height: the Han’s favoured ally in the north.', ko: '부여의 전성기: 한의 총애를 받는 북방의 동맹.' },
	{ polity: 'baekje', year: 371, en: 'Baekje at its height: at Pyongyang, Goguryeo’s king dies by a stray arrow.', ko: '백제의 전성기: 평양에서 고구려 왕이 흐르는 화살에 맞는다.' },
	/* the widest Goguryeo: the Han and the upper Nakdong held since 475, the east coast to Uljin, and in 494 the last Buyeo court comes over (Samguk Sagi, Munja 3) */
	{ polity: 'goguryeo', year: 494, en: 'Goguryeo at its height: the Han river held since Jangsu took the River Palace, the east coast down to Uljin, and the last Buyeo court comes over.', ko: '고구려의 전성기: 장수왕이 한성을 빼앗은 뒤로 한강을 쥐고, 동해안은 울진까지, 마지막 부여 왕실이 투항한다.' },
	/* the widest Gaya: Daegaya's league over the Sobaek into Gimun (Namwon) and down to the southern sea, before Baekje takes the four counties (512) and Gimun (513) (Nihon shoki) */
	{ polity: 'gaya', year: 510, en: 'Gaya at its height: Great Gaya’s league reaches over the Sobaek to Gimun and down to the southern sea, two years before Baekje begins to take it back.', ko: '가야의 전성기: 대가야 연맹이 소백산맥 너머 기문과 남해안까지 닿는다. 두 해 뒤 백제가 되찾기 시작한다.' },
	{ polity: 'silla', year: 568, en: 'Silla at its height under Jinhung: the Han river and the east coast to Maun Pass.', ko: '신라의 전성기: 진흥왕이 한강 유역과 마운령까지의 동해안을 차지한다.' },
	{ polity: 'china', year: 661, en: 'Tang’s farthest west: for a few years the roads past the Pamirs answer to Anxi. The steppe is already Anbei’s. Goguryeo is still standing.', ko: '당의 가장 먼 서쪽. 몇 해 동안 파미르 너머의 길이 안서에 대답한다. 초원은 이미 안북 것이고, 고구려는 아직 서 있다.' },
	/* Unified Silla's widest: Tang grants the land south of the Paesu (the Taedong) in 735 (Samguk Sagi, Seongdeok 34) */
	{ polity: 'silla', year: 735, en: 'Unified Silla at its height: Tang grants it the land south of the Taedong.', ko: '통일신라의 전성기: 당이 패강 이남의 땅을 내어 준다.' },
	{ polity: 'wa', year: 803, en: 'Japan at its height: Aterui has surrendered and Shiwa castle stands. Only the far north is still Emishi.', ko: '일본의 전성기: 아테루이가 항복하고 시와성이 선다. 북쪽 끝만 아직 에미시 땅이다.' },
	{ polity: 'balhae', year: 830, en: 'Balhae at its height under Seon: the Flourishing Land East of the Sea, five capitals from the Songhua to the Amnok.', ko: '선왕 때 발해의 전성기: 해동성국. 송화강에서 압록강까지 다섯 서울.' },
	{ polity: 'goryeo', year: 938, en: 'Goryeo after Tamla: one crown, the island, and the line past the Daedong.', ko: '탐라 이후의 고려: 왕관은 하나, 섬도, 대동강 너머의 선도.' }
];

/**
 * Hegemonies, in the Chinese sense of 패권: one senior state among equals, for a
 * reign or two. The living war is not one of them.
 * 576–632 is the Three Kingdoms period. 632–676 (the story) is the Unification Wars.
 */
export interface BorderEra {
	from: number;
	to: number;
	en: string;
	ko: string;
	/** Chip colour on the timeline. */
	color: string;
	/** During a hegemony, this crown is the senior and may glow. */
	senior?: PolityId;
	/** A band painted as a gradient across its years (the peer ages: the three crowns, the two states). */
	grad?: string[];
	/** The main event of the chronicle, highlighted on the bar. */
	hot?: boolean;
}

export const BORDER_ERAS: BorderEra[] = [
	/** Gojoseon on this map, until the Han take it in 108 BCE. */
	{ from: -400, to: -108, en: 'Early Age', ko: '상고', color: '#2f7f8f' },
	/** Lelang’s founding through the proto kingdoms, up to Geunchogo’s hegemony. */
	{ from: -108, to: 346, en: 'Proto-Samhan', ko: '원삼국', color: '#c9a25f' },
	/**
	 * The ages of the three crowns are cut at turning points so each runs fifty years or so, and none towers
	 * on the bar (Heewon, 2026-12-11: the Goguryeo and Gaya ages were too long, the Silla one too short).
	 * Geunchogo 346–375; the chip runs to 396, when Gwanggaeto takes fifty-eight walled towns and Asin kneels
	 * (the Gwanggaeto Stele), so the bar has no hole.
	 */
	{ from: 346, to: 396, en: 'Baekje hegemony', ko: '백제 패권', color: '#ffb900', senior: 'baekje' },
	/** Gwanggaeto’s conquests and Jangsu’s reign, to 475, when Jangsu takes Hanseong and Baekje flees to Ungjin. */
	{ from: 396, to: 475, en: 'Goguryeo hegemony', ko: '고구려 패권', color: '#e94949', senior: 'goguryeo' },
	/**
	 * Between the two hegemonies, from the fall of Hanseong (475) until Geumgwan Gaya yields to Silla (532),
	 * Gaya flowers a second time round Daegaya at Goryeong (Heewon, 2026-12-10). The name is ours (INVENTION); historians speak
	 * of the late Gaya league (후기 가야 연맹) and Daegaya’s height. RECORD for what fills it: Haji of Gara’s
	 * embassy to Southern Qi and its title in 479 (Nan Qi shu); Gaya troops beside Baekje’s against Goguryeo
	 * in 481 (Samguk Sagi); the marriage with Silla in 522 (Samguk Sagi, Beopheung 9); King Gasil’s gayageum
	 * and Ureuk’s twelve songs (Samguk Sagi, Music). Archaeology: Daegaya pottery and crowns across the
	 * west of the Nakdong and over the Sobaek into Namwon and Jangsu; the great mounds of Jisan-dong (Tomb 44
	 * and its thirty-odd sacrificial burials), one of the Gaya Tumuli inscribed by UNESCO in 2023.
	 */
	{ from: 475, to: 532, en: 'Gaya Renaissance', ko: '가야 중흥', color: '#8b5cf6' },
	/** Silla’s rise: Geumgwan Gaya yields (532), Jinheung crowned (540), the Han river (551), to his death in 576. */
	{ from: 532, to: 576, en: 'Silla hegemony', ko: '신라 패권', color: '#3e79e4', senior: 'silla' },
	/** Peers again, until Queen Seondeok takes the throne and the story opens. */
	{ from: 576, to: 632, en: 'Three Kingdoms', ko: '삼국 시대', color: '#d4a24a', grad: ['#e94949', '#ffb900', '#3e79e4'] },
	/** The whole of the story (Heewon, 2026-12-10): from Seondeok’s accession in 632, through Daeya, the Tang wars and the fall of two kingdoms, to Gibeolpo in 676. */
	{ from: 632, to: 676, en: 'Unification Wars', ko: '통일 전쟁', color: '#c41e3a', hot: true },
	/** After the war. Balhae is founded in 698, inside this age. */
	{ from: 676, to: 889, en: 'Northern and Southern', ko: '남북국', color: '#4f8a7e', grad: ['#3e79e4', '#6b8e23'] },
	/**
	 * Silla cracks (889: Wonjong and Aeno, then a countryside of local lords, the hojok), then Later Baekje,
	 * Taebong (Gung Ye's Later Goguryeo, Majin, Taebong) and the Silla remnant, until Goryeo takes the north
	 * at Cheorwon, the seals and the river at Illicheon (936) (Heewon, 2026-12-11: the Hojok age is part of
	 * this one and shows by itself only in the Later 3 Kingdoms view, `LATER_PHASES`).
	 */
	{ from: 889, to: 936, en: 'Later Three Kingdoms', ko: '후삼국', color: '#d4a24a', grad: ['#e6b325', '#4a3d7a', '#9b2c2c'] },
	/** Wang Geon’s Goryeo, to the end of the bar in the year 1000. */
	{ from: 936, to: YEAR_MAX, en: 'Goryeo', ko: '고려', color: '#9b2c2c', senior: 'goryeo' }
];

/** Hegemonies and the peer ages after them share one visual width on the timeline. */
export const EQUAL_ERAS = new Set([
	'Baekje hegemony',
	'Goguryeo hegemony',
	'Silla hegemony',
	'Gaya Renaissance',
	'Three Kingdoms',
	'Unification Wars',
	'Northern and Southern',
	'Later Three Kingdoms',
	'Goryeo'
]);

/** The senior crown during a hegemony, or null in a peer age. */
export function hegemonAt(year: number): PolityId | null {
	return eraAt(year)?.senior ?? null;
}

/** The era a year falls in. The boundary year belongs to the era that starts there. */
export function eraAt(year: number): BorderEra | null {
	let hit: BorderEra | null = null;
	for (const e of BORDER_ERAS) {
		const end = e.to === BORDER_ERAS[BORDER_ERAS.length - 1].to ? e.to + 1 : e.to;
		if (year >= e.from && year < end) hit = e;
	}
	return hit;
}

/** The latest event at or before `year`. */
export function eventAt(year: number): BorderEvent | null {
	return BORDER_EVENTS.findLast((e) => e.year <= year) ?? null;
}

/* ——————————————————————— geometry ——————————————————————— */

type Pt = [number, number];

/**
 * Real lon/lat → sheet units. A quadratic fit through 22 places whose real
 * positions are known (the sheet's projection bends in the north, which an
 * affine fit misses by ~13 units); residuals are under 5 units everywhere.
 */
const PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738];
const PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223];

export function project(lon: number, lat: number): Pt {
	const u = lon - 127;
	const v = lat - 38;
	const f = [1, u, v, u * u, u * v, v * v];
	return [f.reduce((s, t, i) => s + t * PX[i], 0), f.reduce((s, t, i) => s + t * PY[i], 0)];
}

/** Northern tribes standing in `year`, as label points. No land, no border. */
export function tribesAt(year: number) {
	return NORTHERN_TRIBES.filter((t) => year >= t.from && year < t.to).map((t) => {
		const [x, y] = project(t.lon, t.lat);
		if (t.id === 'khitan' && year >= 916) {
			return { ...t, en: 'Liao', ko: '요', han: '遼', x, y };
		}
		return { ...t, x, y };
	});
}

/**
 * The northern peoples' own ground, as a soft wash: no border, no fort line, a colour that thins out
 * toward its edge. Only where no kingdom paints the land (the kingdoms' fills cut it back).
 * The Khitan (steppe ochre) on the Shira Muren and the Laoha, out to the west bank of the Liao; the Malgal (river slate) in the
 * forests of the seven rivers, north and east of Goguryeo; after 698, with Balhae on the Mudan, only
 * the Black River Malgal on the Amur. Rings are broad on purpose (approx): the tribes held no line.
 */
export interface TribeLand {
	id: string;
	en: string;
	ko: string;
	color: string;
	from: number;
	to: number;
	ring: [number, number][];
}

export const TRIBE_LANDS: TribeLand[] = [
	{
		id: 'khitan',
		en: 'Khitan',
		ko: '거란',
		/* steppe ochre: the Liao brown would sink into the forest green of the relief */
		color: '#b07a3c',
		from: 388,
		to: 916,
		ring: [
			[118.6, 42.6],
			[119.8, 41.9],
			[121.2, 42.0],
			[122.6, 42.3],
			[123.6, 42.1],
			[124.3, 42.8],
			[124.8, 43.6],
			[124.9, 44.5],
			[124.3, 45.3],
			[122.6, 45.7],
			[120.6, 45.5],
			[119.2, 44.6]
		]
	},
	{
		id: 'mohe',
		en: 'Malgal',
		ko: '말갈',
		color: '#4f7f99',
		from: 480,
		to: 698,
		ring: [
			[125.5, 45.4],
			[125.9, 44.4],
			[126.8, 43.6],
			[128.2, 43.0],
			[129.6, 42.6],
			[130.8, 42.7],
			[131.6, 43.3],
			[133.2, 44.2],
			[134.6, 45.6],
			[134.8, 47.4],
			[133.2, 48.4],
			[130.6, 48.3],
			[128.0, 47.6],
			[126.4, 46.6]
		]
	},
	{
		id: 'emishi',
		en: 'Emishi',
		ko: '에미시',
		/* the deer hunters' hills: a moss green apart from Yamato's rose */
		color: '#6f8f4e',
		from: -400,
		to: 1100,
		ring: [
			[138.3, 36.0],
			[139.3, 37.2],
			[139.7, 38.3],
			[139.8, 39.4],
			[139.9, 40.6],
			[140.3, 41.5],
			[141.0, 41.6],
			[141.6, 41.3],
			[141.9, 40.3],
			[142.0, 39.3],
			[141.6, 38.4],
			[141.0, 37.6],
			[140.9, 36.6],
			[140.2, 35.8],
			[139.2, 35.4]
		]
	},
	{
		id: 'emishi_watari',
		en: 'Watarishima Emishi',
		ko: '와타리시마 에미시',
		color: '#6f8f4e',
		from: 600,
		to: 1500,
		ring: [
			[139.9, 41.7],
			[140.4, 41.4],
			[141.3, 41.8],
			[141.8, 42.5],
			[141.2, 43.2],
			[140.3, 43.1],
			[139.8, 42.5]
		]
	},
	{
		id: 'kumaso',
		en: 'Kumaso',
		ko: '구마소',
		/* bear brown */
		color: '#8c5a3c',
		from: -400,
		to: 702,
		ring: [
			[130.15, 32.55],
			[130.8, 32.7],
			[131.25, 32.4],
			[131.15, 31.85],
			[130.6, 31.8],
			[130.15, 32.0]
		]
	},
	{
		id: 'hayato',
		en: 'Hayato',
		ko: '하야토',
		/* falcon sea-teal */
		color: '#3f7f8c',
		from: -200,
		to: 721,
		ring: [
			[130.1, 31.95],
			[130.7, 32.0],
			[131.35, 31.75],
			[131.3, 31.1],
			[130.75, 30.95],
			[130.15, 31.2]
		]
	},
	{
		id: 'heishui',
		en: 'Black River Malgal',
		ko: '흑수말갈',
		color: '#4f7f99',
		from: 698,
		to: 926,
		ring: [
			[128.8, 47.0],
			[131.0, 46.4],
			[133.6, 46.4],
			[135.4, 47.6],
			[135.0, 49.2],
			[131.8, 49.8],
			[129.0, 49.0]
		]
	}
];

/** The tribes' grounds standing in `year`, each ring in sheet units and as an SVG path. */
export function tribeLandsAt(year: number) {
	return TRIBE_LANDS.filter((t) => year >= t.from && year < t.to).map((t) => {
		const pts = t.ring.map(([lon, lat]) => project(lon, lat));
		const d = `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
		return { ...t, pts, d };
	});
}

function insideRing(pts: Pt[], x: number, y: number): boolean {
	let hit = false;
	for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
		const [xi, yi] = pts[i];
		const [xj, yj] = pts[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
	}
	return hit;
}

const DEFAULT_REACH = 44;
/** How softly neighbouring reaches fuse: frontiers melt into one line instead of meeting in notches. */
const FRONTIER_BLEND = 9;
/** The frontier's wander in sheet units: a drawn edge, not a compass arc. */
const FRONTIER_WOBBLE = 3.5;
/** Sample spacing along a cell edge while tracing the frontier. */
const FRONTIER_STEP = 2;

/** A smooth, deterministic wobble in −1…1 (skewed sines). */
function wobble(x: number, y: number): number {
	return (
		Math.sin(x * 0.083 + Math.sin(y * 0.051) * 1.7) * 0.55 +
		Math.sin(y * 0.097 - x * 0.041 + 1.3) * 0.3 +
		Math.sin((x + y) * 0.173 + 2.1) * 0.15
	);
}

/**
 * Negative on a realm's land, positive beyond it: a soft union (log-sum-exp) of the
 * nearby sites' reach circles, so overlapping reaches fuse into one smooth frontier.
 */
function landField(p: Pt, pts: Pt[], reach: number[], near: number[]): number {
	let sum = 0;
	for (const j of near) {
		const d = Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]) - reach[j];
		if (d < FRONTIER_BLEND * 6) sum += Math.exp(-d / FRONTIER_BLEND);
	}
	const soft = sum > 0 ? -FRONTIER_BLEND * Math.log(sum) : FRONTIER_BLEND * 6;
	return soft + FRONTIER_WOBBLE * wobble(p[0], p[1]);
}

/** Where the field crosses zero between a and b (one inside, one outside). */
function crossing(a: Pt, b: Pt, field: (p: Pt) => number): Pt {
	let lo = a;
	let hi = b;
	const loIn = field(a) <= 0;
	for (let k = 0; k < 9; k++) {
		const m: Pt = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
		if (field(m) <= 0 === loIn) lo = m;
		else hi = m;
	}
	return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
}

/** A point of a cut cell: `e` is the Voronoi edge it lies on, −1 on the frontier. */
type CutPoint = { p: Pt; e: number };

/**
 * A Voronoi cell cut to the land field. Each side runs along `side(e)` (its two corners and, for a
 * frontier baked to the ground, the bends between); stretches inside stay as drawn, the rest
 * follows the frontier.
 */
function cutCell(site: Pt, ring: Pt[], reach: number, field: (p: Pt) => number, side: (e: number) => Pt[]): CutPoint[] {
	const out: CutPoint[] = [];
	/** Inside this radius the site's own reach already holds the land, wobble and all. */
	const sure = reach - FRONTIER_WOBBLE - 0.5;
	const held = (p: Pt) => Math.hypot(p[0] - site[0], p[1] - site[1]) < sure;
	ring.forEach((_, e) => {
		const path = side(e);
		for (let s = 0; s < path.length - 1; s++) {
			const a = path[s];
			const b = path[s + 1];
			if (held(a) && held(b)) {
				out.push({ p: a, e });
				continue;
			}
			const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / FRONTIER_STEP));
			const at = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / m, a[1] + ((b[1] - a[1]) * t) / m];
			let p = a;
			let pIn = field(a) <= 0;
			if (pIn) out.push({ p: a, e });
			for (let t = 1; t <= m; t++) {
				const q = at(t);
				const qIn = field(q) <= 0;
				if (pIn !== qIn) out.push({ p: crossing(p, q, field), e });
				if (!qIn) out.push({ p: crossing(site, q, field), e: -1 });
				else if (t < m) out.push({ p: q, e });
				p = q;
				pIn = qIn;
			}
		}
	});
	return out;
}

/** A cut cell's sides: each run along one neighbour with the site across it, each frontier run as one polyline (−1). */
function cellEdges(cell: CutPoint[], across: number[], fmt: (p: Pt) => string): { seg: string; across: number }[] {
	const out: { seg: string; across: number }[] = [];
	let run: Pt[] = [];
	let runAcross = -2;
	const flush = () => {
		if (run.length > 1) out.push({ seg: `M${run.map(fmt).join('L')}`, across: runAcross });
		run = [];
		runAcross = -2;
	};
	cell.forEach((x, k) => {
		const y = cell[(k + 1) % cell.length];
		const a = x.e >= 0 && y.e >= 0 && x.e === y.e ? across[x.e] : -1;
		if (a !== runAcross) {
			flush();
			runAcross = a;
		}
		if (!run.length) run.push(x.p);
		run.push(y.p);
	});
	flush();
	return out;
}

export interface BorderSite {
	id: string;
	name: string;
	x: number;
	y: number;
	groups?: [number, string | null][];
	league?: GayaLeague;
	h: Hold[];
	/** how far the site's land reaches from it, in sheet units */
	r: number;
	/** the site's land: its Voronoi cell inside its reach, as an SVG path */
	d: string;
	/** Delaunay neighbours whose reaches overlap this one */
	near: number[];
	/** the cell's edges, each with the site across it (−1 along the frontier) */
	edges: { seg: string; across: number }[];
}

/** The neighbour whose bisector the segment a–b lies on, or −1 off every neighbour (the frontier). */
function acrossEdge(i: number, a: Pt, b: Pt, pts: Pt[], neighbours: number[]): number {
	const gap = (p: Pt, j: number) =>
		Math.abs(Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) - Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]));
	return neighbours.find((j) => gap(a, j) < 0.5 && gap(b, j) < 0.5) ?? -1;
}

/** Sheet-unit spacing, bank offset and reach of the paired sites that pin a frontier to a river. */
const BANK_STEP = 10;
const BANK_OFFSET = 9;
const BANK_REACH = 18;

/**
 * Mirrored site pairs along a river's course (south of `north`): the west bank takes one
 * holder history, the east bank another, so the Voronoi seam between them is the river.
 */
function riverBanks(river: string, [south, north]: [number, number], west: Hold[], east: Hold[]): SiteDef[] {
	const course = (riversNe.book as unknown as Record<string, [number, number][]>)[river]
		.filter(([, lat]) => lat > south && lat <= north)
		.map(([lon, lat]) => project(lon, lat));
	const samples: Pt[] = [course[0]];
	let run = 0;
	for (let k = 1; k < course.length; k++) {
		run += Math.hypot(course[k][0] - course[k - 1][0], course[k][1] - course[k - 1][1]);
		if (run >= BANK_STEP) {
			samples.push(course[k]);
			run = 0;
		}
	}
	return samples.flatMap((p, k) => {
		const a = samples[Math.max(0, k - 1)];
		const b = samples[Math.min(samples.length - 1, k + 1)];
		const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		let n: Pt = [(a[1] - b[1]) / len, (b[0] - a[0]) / len];
		if (n[0] > 0) n = [-n[0], -n[1]];
		const side = (s: number, h: Hold[], tag: string) => ({
			id: `${river}_${south}_${tag}_${k}`,
			name: `${river[0].toUpperCase()}${river.slice(1)} River`,
			lon: 0,
			lat: 0,
			at: [p[0] + n[0] * BANK_OFFSET * s, p[1] + n[1] * BANK_OFFSET * s] as Pt,
			r: BANK_REACH,
			h
		});
		return [side(1, west, 'w'), side(-1, east, 'e')];
	});
}

/** The lower Liao, Tieling to the sea: the line Tang and Goguryeo glare across. */
const LIAODONG_HOLD: Hold[] = [[-999, 'gojoseon', '?'], [-282, 'china'], [404, 'goguryeo'], [668, 'china'], [761, null], [818, 'balhae', '?']];
/** The upper Liao, Tieling to its head: Goguryeo's Western Wall faces the Khitan steppe, which no realm paints. */
const UPPER_LIAO_HOLD: Hold[] = [[-999, null], [-200, 'buyeo', '?'], [346, 'china', '?'], [404, 'goguryeo'], [668, 'china'], [676, null], [720, 'balhae', '?']];

/**
 * Plates, matched to the korsica year-maps:
 * 900 Later Goguryeo in the north, Later Baekje in Jeolla, Silla in the southeast,
 *     pockets at Pyongyang (Little Goguryeo), Haeju, Ungju, Sangju, the southwest tip.
 * 918 Goryeo takes the old north. Gongju goes to Later Baekje. Myeongju and Unseon stay out.
 * 927 After Gongsan: Sangju and Chungcheong go to Later Baekje. Naju is still Goryeo.
 * 929 Later Baekje at its widest, Naju included, and the west of Gyeongsang.
 * 936 The morning of Illicheon: Baekje still holds that southwest. The crown lands in 937.
 * 938 Tamla comes in.
 * Balhae’s land passes to Liao in 926, except the coast just north of Silla’s old line.
 */
function holdIn(s: SiteDef, year: number): PolityId | null {
	let hit: PolityId | null = null;
	for (const [from, pol] of s.h) if (from <= year) hit = pol;
	return hit;
}

function give(id: string, hold: Hold) {
	const s = SITE_DEFS.find((d) => d.id === id);
	if (!s) throw new Error(`later hold: no site ${id}`);
	const last = s.h[s.h.length - 1];
	if (last && last[0] >= hold[0]) throw new Error(`later hold: ${id} already has ${last[0]}`);
	s.h.push(hold);
}

/**
 * Later Three Kingdoms, dated from Samguk Sagi (Silla annals + the Gung Ye and
 * Kyun Hwon lives) and the encyclopedia articles that follow them.
 * A town changes only in a year the annals name it, or the year a named
 * campaign makes the hold unmistakable. Undated countryside stays `local`.
 *
 * 887 Ajagae at Sangju. He submits in 918. Gyeon Hwon takes the town in 927. Gochang returns it in 930.
 * 889 The capital circuit, Yangju, Gangju and Geumgwan stay Silla. The rest becomes castle lords.
 * 892 Kyun Hwon takes Wansan and Muju. Naju and the tip are not his.
 * 894 Gung Ye enters Myeongju.
 * 895 Hanju and Sakju.
 * 896 Songak, and Sariwon with it. Haeju (Myeong-gwi) stays his own colour through 900.
 * 899 Yang Gil loses Bukwon, Gukwon and Jukju.
 * 900 The north is Later Goguryeo. Cheongju goes over. Wansan becomes Later Baekje.
 * 903 Wang Geon takes Naju. The Sea Otter holds the islands until 910.
 * 918 Goryeo. Ajagae submits. Gongju and Ungju go to Later Baekje.
 *     Myeongju and Unseon stay out. Pyongyang is still Little Goguryeo.
 * 919 Seogyeong. Pyongyang joins.
 * 920 Gangju surrenders. Anju, on the Salsu, steps the border past Silla’s Daedong line.
 * 922 Kim Sun-sik and Unseon come in.
 * 926 Liao takes Liaodong and the old Balhae land. Hamhung, just north of Anbyeon, comes to Goryeo.
 * 927 Sangju and the Chungcheong towns go to Later Baekje.
 * 929 Naju, the tip, and the west of Gyeongsang. Later Baekje at its widest.
 * 930 Gochang. The Nakdong lords, and Sangju, come to Goryeo.
 * 934 Unju. Chungcheong comes back.
 * 935 The seals. What is still Silla comes in.
 * 936 Morning of Illicheon. Later Baekje still holds the southwest.
 * 937 The crown. 938 Tamla.
 */
const BREAK_889 = [
	'pyongyang', 'sariwon', 'haeju', 'kaesong', 'anbyeon', 'chuncheon',
	'gangneung', 'samcheok', 'uljin',
	'wirye', 'michuhol', 'paju', 'maeso', 'danghang', 'wonju', 'chungju', 'danyang',
	'cheonan', 'asan', 'dangjin', 'seosan', 'hongseong', 'cheongju', 'ungjin', 'sabi', 'juryu', 'daejeon',
	'iksan', 'jeonju', 'gochang', 'gwangju', 'naju', 'haenam', 'suncheon', 'namwon',
	'boeun', 'okcheon', 'hamchang'
];
/** Wansan and Muju. Naju waits until 903. The tip waits until 929. */
const BAEGJE_900 = ['jeonju', 'iksan', 'gochang', 'gwangju', 'namwon', 'suncheon'];
const UNGJU = ['ungjin', 'sabi', 'juryu', 'daejeon'];
const GANGJU = ['jinju', 'hadong', 'geochang', 'hamyang', 'hapcheon'];
const CHUNGCHEONG = ['cheongju', 'danyang', 'cheonan', 'asan', 'dangjin', 'seosan', 'hongseong', 'chungju'];
const EAST_HOLD = ['gangneung', 'samcheok', 'uljin'];
const NAKDONG_930 = ['daegu', 'andong', 'uiseong', 'yeongju', 'goryeong', 'changnyeong', 'boeun', 'okcheon'];
const LIAODONG_926 = ['xiangping', 'ansi', 'geonan', 'bisa', 'zhuanghe', 'gaemo', 'sinseong', 'xianping'];

const giveMany = (year: number, pol: PolityId, ids: string[]) => {
	for (const id of ids) give(id, [year, pol]);
};

give('sangju', [887, 'ajagae']);
giveMany(889, 'local', BREAK_889);
give('wonju', [891, 'yanggil']);
give('cheonan', [891, 'gihwon']);
giveMany(891, 'myeongju', ['gangneung', 'samcheok']);
giveMany(892, 'yihwon', BAEGJE_900);
giveMany(894, 'gungye', EAST_HOLD);
giveMany(895, 'gungye', ['wirye', 'michuhol', 'danghang', 'paju', 'chuncheon', 'anbyeon']);
giveMany(896, 'gungye', ['kaesong', 'maeso', 'sariwon']);
give('chungju', [897, 'yanggil']);
giveMany(899, 'gungye', ['wonju', 'chungju', 'cheonan', 'asan', 'dangjin', 'seosan', 'hongseong']);
giveMany(900, 'laterbaekje', BAEGJE_900);
giveMany(900, 'gungye', ['cheongju', 'danyang', 'okcheon']);
give('boeun', [900, 'silla']);
for (const s of SITE_DEFS) {
	if (holdIn(s, 900) === 'gungye') s.h.push([901, 'taebong']);
}
give('naju', [903, 'taebong']);
giveMany(916, 'liao', ['liucheng', 'jinzhou']);

for (const s of SITE_DEFS) {
	const at917 = holdIn(s, 917);
	if (at917 === 'taebong' && (EAST_HOLD.includes(s.id) || s.id === 'anbyeon')) {
		s.h.push([918, s.id === 'anbyeon' ? 'local' : 'myeongju']);
	} else if (at917 === 'taebong' || at917 === 'ajagae') s.h.push([918, 'goryeo']);
}
give('haeju', [918, 'goryeo']);
giveMany(918, 'laterbaekje', UNGJU);
give('pyongyang', [919, 'goryeo']);
give('anju', [920, 'goryeo']);
giveMany(922, 'goryeo', [...EAST_HOLD, 'anbyeon']);
giveMany(926, 'liao', LIAODONG_926);
giveMany(927, 'laterbaekje', [...UNGJU, ...CHUNGCHEONG, 'okcheon', 'sangju', 'hamchang']);
giveMany(929, 'laterbaekje', ['naju', 'haenam', 'boeun', ...GANGJU, 'seongju']);
giveMany(930, 'goryeo', [...NAKDONG_930, 'sangju', 'hamchang']);
giveMany(934, 'goryeo', [...UNGJU, ...CHUNGCHEONG, 'okcheon']);

for (const s of SITE_DEFS) {
	if (holdIn(s, 934) === 'silla') s.h.push([935, 'goryeo']);
	if (holdIn(s, 935) === 'local') s.h.push([936, 'goryeo']);
	if (holdIn(s, 936) === 'laterbaekje') s.h.push([937, 'goryeo']);
	if (s.h[s.h.length - 1]?.[1] === 'balhae') s.h.push([926, s.id === 'hamhung' ? 'goryeo' : 'liao']);
}
give('jeju', [938, 'goryeo']);
UPPER_LIAO_HOLD.push([926, 'liao']);
LIAODONG_HOLD.push([926, 'liao']);

const ALL_SITES: SiteDef[] = [
	...SITE_DEFS,
	...riverBanks('liao', [0, 42.35], [[-999, null], [-282, 'china']], LIAODONG_HOLD),
	...riverBanks('liao', [42.35, 90], [[-999, null]], UPPER_LIAO_HOLD)
];

/** Every site's sheet point, its reach, and every Voronoi side two sites share (for the frontier bake). */
export function borderGeometry() {
	const pts = ALL_SITES.map((s) => s.at ?? project(s.lon, s.lat));
	const delaunay = Delaunay.from(pts);
	const voronoi = delaunay.voronoi([-200, -200, 1100, 1100]);
	const sides: { i: number; j: number; a: Pt; b: Pt }[] = [];
	ALL_SITES.forEach((_, i) => {
		const ring = (voronoi.cellPolygon(i) as Pt[]).slice(0, -1);
		const neighbours = [...delaunay.neighbors(i)];
		ring.forEach((a, k) => {
			const b = ring[(k + 1) % ring.length];
			const j = acrossEdge(i, a, b, pts, neighbours);
			if (j > i) sides.push({ i, j, a, b });
		});
	});
	return { ids: ALL_SITES.map((s) => s.id), pts, reach: ALL_SITES.map((s) => s.r ?? DEFAULT_REACH), sides };
}

/**
 * Frontiers baked to the ground (scripts/bake-border-curves.mjs): between two sites the line runs where
 * the way from each costs the same, over ridges, high ground and the great rivers, so a border lies
 * along the watershed or the river the way real ones did, not on a ruler's bisector. Keyed by the two
 * site ids; each holds its side's two corners, so a moved site falls back to the straight side.
 */
type Curve = { a: Pt; b: Pt; p: Pt[] };
const CURVES = borderCurves as unknown as Record<string, Curve>;
const close = (p: Pt, q: Pt) => Math.abs(p[0] - q[0]) < 0.15 && Math.abs(p[1] - q[1]) < 0.15;
function sidePath(idI: string, idJ: string, a: Pt, b: Pt): Pt[] {
	const c = CURVES[idI < idJ ? `${idI}|${idJ}` : `${idJ}|${idI}`];
	if (!c) return [a, b];
	if (close(c.a, a) && close(c.b, b)) return [a, ...c.p, b];
	if (close(c.a, b) && close(c.b, a)) return [a, ...[...c.p].reverse(), b];
	return [a, b];
}

function buildSites(): BorderSite[] {
	const pts = ALL_SITES.map((s) => s.at ?? project(s.lon, s.lat));
	const delaunay = Delaunay.from(pts);
	/** East edge clears northern Honshu; the old 795 cut Kanto and Mutsu off the map. */
	const voronoi = delaunay.voronoi([-200, -200, 1100, 1100]);
	const reach = ALL_SITES.map((s) => s.r ?? DEFAULT_REACH);
	const fmt = ([x, y]: Pt) => `${x.toFixed(1)},${y.toFixed(1)}`;
	/** The sites whose reach can still shape the frontier around each site. */
	const shaping = pts.map((p, i) =>
		pts.flatMap((q, j) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < reach[i] + reach[j] + FRONTIER_BLEND * 8 ? [j] : []))
	);
	return ALL_SITES.map((s, i) => {
		const ring = (voronoi.cellPolygon(i) as Pt[]).slice(0, -1);
		const neighbours = [...delaunay.neighbors(i)];
		const across = ring.map((a, k) => acrossEdge(i, a, ring[(k + 1) % ring.length], pts, neighbours));
		const side = (e: number) => {
			const a = ring[e];
			const b = ring[(e + 1) % ring.length];
			return across[e] >= 0 ? sidePath(s.id, ALL_SITES[across[e]].id, a, b) : [a, b];
		};
		const cell = cutCell(pts[i], ring, reach[i], (p) => landField(p, pts, reach, shaping[i]), side);
		const d = cell.length ? `M${cell.map((c) => fmt(c.p)).join('L')}Z` : '';
		const near = neighbours.filter(
			(j) => Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < reach[i] + reach[j]
		);
		const edges = cellEdges(cell, across, fmt);
		return { id: s.id, name: s.name, x: pts[i][0], y: pts[i][1], groups: s.groups, league: s.league, h: s.h, r: reach[i], d, near, edges };
	});
}

export const BORDER_SITES: BorderSite[] = buildSites();

export interface Holding {
	polity: PolityId | null;
	disputed: boolean;
}

export function holderAt(site: BorderSite, year: number): Holding {
	const row = site.h.findLast(([from]) => from <= year);
	return { polity: row?.[1] ?? null, disputed: row?.[2] === '?' };
}

/**
 * Who held the ground at a sheet point (project units, not fish-eyed) in `year`: the nearest site's
 * holder, if the point lies within that site's reach; null on open ground no site claims.
 */
export function holderOfPoint(x: number, y: number, year: number): PolityId | null {
	let best = -1;
	let bd = Infinity;
	for (let i = 0; i < BORDER_SITES.length; i++) {
		const s = BORDER_SITES[i];
		const d = (s.x - x) ** 2 + (s.y - y) ** 2;
		if (d < bd) (bd = d), (best = i);
	}
	if (best < 0 || Math.sqrt(bd) > BORDER_SITES[best].r) return null;
	return holderAt(BORDER_SITES[best], year).polity;
}

export interface HojokMark {
	id: string;
	x: number;
	y: number;
	ko: string;
	en: string;
	/** Surname in hanja. Empty for a place-name holding. May be more than one character (皇甫). */
	hanja: string;
	/** A short recorded nickname. Empty when the annals do not give one. */
	epi: string;
	epiKo: string;
	color: string;
	sites: string[];
}

/** A square name for every castle lord still holding his own town. One name per lord, on the middle of his land. */
export function hojokMarks(year: number): HojokMark[] {
	const out: HojokMark[] = [];
	for (const s of BORDER_SITES) {
		const hold = holderAt(s, year);
		if (!hold.polity || !LORD_POLITY.has(hold.polity)) continue;
		if (hold.polity !== 'local') {
			const p = POLITIES[hold.polity];
			const epi = LORD_EPI[hold.polity];
			out.push({
				id: s.id,
				x: s.x,
				y: s.y,
				ko: p.korean,
				en: p.label,
				hanja: LORD_HANJA[hold.polity] ?? '',
				epi: epi?.en ?? '',
				epiKo: epi?.ko ?? '',
				color: p.color,
				sites: [s.id]
			});
			continue;
		}
		const named = HOJOK[s.id];
		if (!named) continue;
		out.push({
			id: s.id,
			x: s.x,
			y: s.y,
			ko: named.ko,
			en: named.en,
			hanja: named.hanja ?? '',
			epi: named.epi ?? '',
			epiKo: named.epiKo ?? '',
			color: named.color,
			sites: [s.id]
		});
	}
	const byName = new Map<string, HojokMark[]>();
	for (const mark of out) {
		const list = byName.get(mark.ko) ?? [];
		list.push(mark);
		byName.set(mark.ko, list);
	}
	const picked: HojokMark[] = [];
	for (const list of byName.values()) {
		const sites = list.map((m) => BORDER_SITES.find((s) => s.id === m.id)!);
		const at = lordCenter(sites);
		const best = list.reduce((a, b) => (Math.hypot(a.x - at.x, a.y - at.y) <= Math.hypot(b.x - at.x, b.y - at.y) ? a : b));
		picked.push({ ...best, x: at.x, y: at.y, sites: list.map((m) => m.id) });
	}
	return picked;
}

/** Pixel box for a castle-lord label, so seating and collision use the same size. */
export function hojokBox(name: string, hanja: string, ko: boolean, epithet = ''): { w: number; h: number } {
	const text = ko ? name.length * 13 : name.length * 6.8;
	const epi = epithet ? (ko ? epithet.length * 11 : epithet.length * 5.4) : 0;
	const card = Math.max(52, text, epi) + 16;
	const badge = !hanja ? 0 : hanja.length > 1 ? hanja.length * 16 + 14 : 28;
	const h = (hanja ? 30 : 0) + 18 + (epithet ? 12 : 0);
	return { w: Math.max(card, badge), h };
}

const siteRings = new Map<string, Pt[]>();

function ringOf(id: string): Pt[] {
	let ring = siteRings.get(id);
	if (!ring) {
		const d = BORDER_SITES.find((s) => s.id === id)?.d ?? '';
		const nums = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
		ring = [];
		for (let i = 0; i + 1 < nums.length; i += 2) ring.push([+nums[i], +nums[i + 1]]);
		siteRings.set(id, ring);
	}
	return ring;
}

function ringCentroid(ring: Pt[]): { x: number; y: number; a: number } | null {
	if (ring.length < 3) return null;
	let acc = 0;
	let cx = 0;
	let cy = 0;
	for (let i = 0; i < ring.length; i++) {
		const [x0, y0] = ring[i];
		const [x1, y1] = ring[(i + 1) % ring.length];
		const cross = x0 * y1 - x1 * y0;
		acc += cross;
		cx += (x0 + x1) * cross;
		cy += (y0 + y1) * cross;
	}
	if (Math.abs(acc) < 1e-4) {
		return {
			x: ring.reduce((s, p) => s + p[0], 0) / ring.length,
			y: ring.reduce((s, p) => s + p[1], 0) / ring.length,
			a: 0
		};
	}
	return { x: cx / (3 * acc), y: cy / (3 * acc), a: Math.abs(acc) / 2 };
}

function inRing(x: number, y: number, ring: Pt[]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
	}
	return inside;
}

function holdsLand(x: number, y: number, sites: string[]): boolean {
	return sites.some((id) => inRing(x, y, ringOf(id)));
}

/** Area centre of the lord's cells. Falls back to the largest cell, then to the town, so the point stays on his land. */
function lordCenter(sites: BorderSite[]): { x: number; y: number } {
	let area = 0;
	let x = 0;
	let y = 0;
	let best: { x: number; y: number; a: number } | null = null;
	const ids = sites.map((s) => s.id);
	for (const s of sites) {
		const c = ringCentroid(ringOf(s.id));
		if (!c) continue;
		area += c.a;
		x += c.x * c.a;
		y += c.y * c.a;
		if (!best || c.a > best.a) best = c;
	}
	const cx = area > 0 ? x / area : sites.reduce((s, p) => s + p.x, 0) / sites.length;
	const cy = area > 0 ? y / area : sites.reduce((s, p) => s + p.y, 0) / sites.length;
	if (holdsLand(cx, cy, ids)) return { x: cx, y: cy };
	if (best && holdsLand(best.x, best.y, ids)) return { x: best.x, y: best.y };
	return { x: sites[0].x, y: sites[0].y };
}

/**
 * Slide labels apart in screen space until their boxes clear, without letting an
 * anchor leave its own land. `project` maps a flat sheet point to pixels.
 */
export function seatHojok(
	marks: HojokMark[],
	project: (x: number, y: number) => [number, number],
	box: (mark: HojokMark) => { w: number; h: number }
): { x: number; y: number }[] {
	const pos = marks.map((m) => ({ x: m.x, y: m.y }));
	if (marks.length < 2) return pos;
	const sheetDelta = (x: number, y: number, dsx: number, dsy: number): [number, number] => {
		const [sx, sy] = project(x, y);
		const [sx1, sy1] = project(x + 1, y);
		const [sx2, sy2] = project(x, y + 1);
		const a = sx1 - sx;
		const b = sx2 - sx;
		const c = sy1 - sy;
		const d = sy2 - sy;
		const det = a * d - b * c;
		if (!Number.isFinite(det) || Math.abs(det) < 1e-4) return [0, 0];
		return [(d * dsx - b * dsy) / det, (-c * dsx + a * dsy) / det];
	};
	const nudge = (i: number, dsx: number, dsy: number) => {
		let scale = 1;
		for (let k = 0; k < 5; k++) {
			const [dx, dy] = sheetDelta(pos[i].x, pos[i].y, dsx * scale, dsy * scale);
			const nx = pos[i].x + dx;
			const ny = pos[i].y + dy;
			if (holdsLand(nx, ny, marks[i].sites)) {
				pos[i] = { x: nx, y: ny };
				return;
			}
			scale *= 0.5;
		}
	};
	for (let n = 0; n < 28; n++) {
		let hit = false;
		for (let i = 0; i < marks.length; i++) {
			for (let j = i + 1; j < marks.length; j++) {
				const [ax, ay] = project(pos[i].x, pos[i].y);
				const [bx, by] = project(pos[j].x, pos[j].y);
				if (![ax, ay, bx, by].every(Number.isFinite)) continue;
				const ai = box(marks[i]);
				const bj = box(marks[j]);
				const gapX = (ai.w + bj.w) / 2 + 6 - Math.abs(ax - bx);
				const gapY = (ai.h + bj.h) / 2 + 4 - Math.abs(ay - by);
				if (gapX <= 0 || gapY <= 0) continue;
				hit = true;
				const alongX = gapX < gapY;
				const push = (alongX ? gapX : gapY) / 2 + 0.5;
				const sx = alongX ? Math.sign(ax - bx) || 1 : 0;
				const sy = alongX ? 0 : Math.sign(ay - by) || -1;
				nudge(i, sx * push, sy * push);
				nudge(j, -sx * push, -sy * push);
			}
		}
		if (!hit) break;
	}
	return pos;
}

/**
 * The 891 castle lords, one name to a town, from the warlord map and the
 * annals. A town keeps the name only while it is still a lord. Once a kingdom
 * takes it, the kingdom's label replaces the square.
 * Colours are the lord's own, so neighbours do not wash into one tan.
 */
const HOJOK: Record<string, { ko: string; en: string; color: string; hanja?: string; epi?: string; epiKo?: string }> = {
	pyongyang: { ko: '금용', en: 'Geumyong', hanja: '金', epi: 'little goguryeo', epiKo: '소고구려', color: '#b07cc4' },
	anbyeon: { ko: '운선', en: 'Unseon', color: '#7eb8c9' },
	sariwon: { ko: '황보제공', en: 'Hwangbo Jegong', hanja: '皇甫', epi: 'the loyal', epiKo: '충의', color: '#6fbf8a' },
	haeju: { ko: '명귀', en: 'Myeong-Gwi', hanja: '明', epi: 'red and yellow', epiKo: '적황의', color: '#d0a0c0' },
	kaesong: { ko: '왕릉', en: 'Wang Ryung', hanja: '王', epi: 'pine peak', epiKo: '송악', color: '#e07a5f' },
	paju: { ko: '강연창', en: 'Kang Yeon-Chang', hanja: '康', color: '#c4b48a' },
	michuhol: { ko: '류금순', en: 'Ryu Gumsun', hanja: '柳', epi: 'the salt coast', epiKo: '염주', color: '#8fb86a' },
	wirye: { ko: '박지윤', en: 'Pak Ji-Yun', hanja: '朴', epi: 'Pyeongju', epiKo: '평주', color: '#5aa0c8' },
	maeso: { ko: '최준웅', en: 'Choe Jun-Ung', hanja: '崔', color: '#d4c06a' },
	danghang: { ko: '유천궁', en: 'Yoo Chun-Gung', hanja: '柳', epi: 'river mouth', epiKo: '예성', color: '#c9844a' },
	chuncheon: { ko: '김순식', en: 'Kim Sun-Sik', hanja: '金', epi: 'east of the ridge', epiKo: '영동', color: '#7a8fd4' },
	uljin: { ko: '울진', en: 'Uljin', color: '#6a9a8a' },
	chungju: { ko: '중원경', en: 'Jungwon', color: '#d07070' },
	danyang: { ko: '유긍달', en: 'Yuh Gung-Dal', hanja: '劉', epi: 'middle plain', epiKo: '중원', color: '#c45a8a' },
	cheongju: { ko: '서원경', en: 'Seowon', color: '#3d9a6a' },
	ungjin: { ko: '웅주', en: 'Ungju', color: '#e0a060' },
	daejeon: { ko: '홍기', en: 'Hoong-Gi', hanja: '弘', epi: 'bear ferry', epiKo: '곰나루', color: '#c46a4a' },
	sabi: { ko: '웅주', en: 'Ungju', color: '#e0a060' },
	juryu: { ko: '웅주', en: 'Ungju', color: '#e0a060' },
	boeun: { ko: '이총언', en: 'Lee Chong-Eon', hanja: '李', epi: 'green ford', epiKo: '벽진', color: '#80a060' },
	okcheon: { ko: '이의', en: 'Rhee Ui', hanja: '李', color: '#d0b070' },
	hamchang: { ko: '아지태', en: 'Aji-Tae', hanja: '阿', epi: 'the accuser', epiKo: '참소', color: '#4e9a78' },
	jeonju: { ko: '견훤', en: 'Kyun Hwon', hanja: '甄', epi: 'Dragon of the West', epiKo: '서룡', color: '#e6b325' },
	iksan: { ko: '견훤', en: 'Kyun Hwon', hanja: '甄', epi: 'Dragon of the West', epiKo: '서룡', color: '#e6b325' },
	namwon: { ko: '남원경', en: 'Namwon', color: '#d05050' },
	gochang: { ko: '지훤', en: 'Ji-Hwon', hanja: '池', epi: 'martial plain', epiKo: '무주', color: '#8a8a8a' },
	gwangju: { ko: '무주', en: 'Muju', color: '#c08090' },
	naju: { ko: '오다련', en: 'Oh Daryeon', hanja: '吳', epi: 'gold castle', epiKo: '금성', color: '#3a8a6a' },
	haenam: { ko: '다련군', en: 'Daryeon', epi: 'the tip', epiKo: '해남', color: '#3a8a6a' },
	suncheon: { ko: '박영규', en: 'Park Young-Gyu', hanja: '朴', epi: 'risen peace', epiKo: '승평', color: '#e090b0' },
	jinju: { ko: '차운웅', en: 'Cha Un-Ung', hanja: '車', epi: 'south river', epiKo: '남강', color: '#c47840' },
	hadong: { ko: '차운웅', en: 'Cha Un-Ung', hanja: '車', epi: 'south river', epiKo: '남강', color: '#c47840' },
	geochang: { ko: '차운웅', en: 'Cha Un-Ung', hanja: '車', epi: 'south river', epiKo: '남강', color: '#c47840' },
	hapcheon: { ko: '차운웅', en: 'Cha Un-Ung', hanja: '車', epi: 'south river', epiKo: '남강', color: '#c47840' },
	gimhae: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	busan: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	changwon: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	haman: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	goseong: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	changnyeong: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' },
	goryeong: { ko: '김인광', en: 'Kim In-Gwang', hanja: '金', epi: 'gold crown', epiKo: '금관', color: '#d06060' }
};

const LORD_POLITY = new Set<PolityId>(['local', 'ajagae', 'yanggil', 'gihwon', 'myeongju', 'yihwon', 'gungye', 'nungchang']);

/** Surname hanja for a lord who is his own polity. Myeongju is a coast, not a clan. */
const LORD_HANJA: Partial<Record<PolityId, string>> = {
	ajagae: '李',
	yanggil: '梁',
	gihwon: '箕',
	yihwon: '甄',
	gungye: '弓',
	nungchang: '能'
};

/** Recorded nicknames for those same lords. */
const LORD_EPI: Partial<Record<PolityId, { en: string; ko: string }>> = {
	ajagae: { en: 'bird pass', ko: '조령' },
	yanggil: { en: 'pheasant mountain', ko: '치악' },
	gihwon: { en: 'bamboo gate', ko: '죽주' },
	yihwon: { en: 'Dragon of the West', ko: '서룡' },
	gungye: { en: 'iron plain', ko: '철원' },
	nungchang: { en: 'sea otter', ko: '수달' }
};

/** The colour a site's land paints: its holder's, its Gaya statelet's, or its Han commandery's. */
export function siteColor(
	site: BorderSite,
	hold: Holding,
	year: number,
	detail = true,
	mode: MapColorMode = 'near'
): string {
	if (!hold.polity) return 'transparent';
	if (!detail) return mapColor(hold.polity, mode);
	if (hold.polity === 'gaya' && site.league) return GAYA_LEAGUES[site.league].color;
	if (hold.polity === 'local') {
		const named = HOJOK[site.id];
		if (named) return named.color;
		let n = 0;
		for (let i = 0; i < site.id.length; i++) n = (n + site.id.charCodeAt(i) * (i + 1)) % PEER_LADDER.length;
		return peerShade(POLITIES.local.color, n);
	}
	if (hold.polity === 'china') {
		const cmd = commanderyOf(site, year);
		if (cmd && COMMANDERIES[cmd]) return COMMANDERIES[cmd].color;
		return mapColor('china', mode);
	}
	return mapColor(hold.polity, mode);
}

/**
 * Years a holding actually changes. The timeline scrubs every frame, but the
 * wash only needs a new paint when one of these is crossed.
 */
const CHANGE_YEARS = [
	...new Set([
		...SITE_DEFS.flatMap((s) => s.h.map(([from]) => from)),
		...SITE_DEFS.flatMap((s) => (s.groups ?? []).map(([from]) => from)),
		404,
		/* the Chinese frontier changes dynasty, so its name must settle on that year (the bar runs on past 943, where no border moves) */
		...CHINA_ERAS.map(([from]) => from)
	])
].sort(
	(a, b) => a - b
);

/** The latest holding-change year at or before `year`. */
export function settledYear(year: number): number {
	let lo = 0;
	let hi = CHANGE_YEARS.length - 1;
	let ans = CHANGE_YEARS[0];
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		if (CHANGE_YEARS[mid] <= year) {
			ans = CHANGE_YEARS[mid];
			lo = mid + 1;
		} else hi = mid - 1;
	}
	return ans;
}

const holdingsCache = new Map<number, Holding[]>();

/** Who holds each site, cached by the settled year so a scrub does not rebuild it. */
export function holdingsAt(year: number): Holding[] {
	const settled = settledYear(year);
	let hit = holdingsCache.get(settled);
	if (!hit) {
		hit = BORDER_SITES.map((s) => holderAt(s, settled));
		holdingsCache.set(settled, hit);
	}
	return hit;
}

/** Leagues of statelets rather than one crown: their members keep a seam between them. */
const CONFEDERACIES = new Set<PolityId>(['gaya', 'mahan', 'jinhan', 'byeonhan', 'jin']);

export interface BorderLines {
	/** where the holder changes: every realm's outline, one path per colour, tinted like the realm */
	borders: { color: string; d: string; heavy?: boolean; thick?: boolean }[];
	/** between members of one confederacy (Gaya statelets, the Samhan leagues) */
	seams: string;
	/** a hairline wherever two territories meet, including castle lords who share a polity */
	cuts: string;
}

/** Who the label names: one key per castle lord, one key per kingdom. */
function lordKey(site: BorderSite, hold: Holding): string | null {
	if (!hold.polity) return null;
	if (hold.polity === 'local') {
		const named = HOJOK[site.id];
		return named ? named.ko : `local:${site.id}`;
	}
	return hold.polity;
}

const linesCache = new Map<string, BorderLines>();

/**
 * Realm outlines and league seams for `year`. Every realm draws its own outline in its
 * own colour, so a shared border shows both neighbours' tints side by side; a Han
 * commandery counts as a realm of its own. With `detail` off, each kingdom is one colour
 * and the statelet seams go away. On the Samhan frame (`near`), China and Wa get a
 * thicker outline so the dimmed foreign wash still reads as a border.
 */
export function borderLinesAt(year: number, detail = true, mode: MapColorMode = 'near'): BorderLines {
	const settled = settledYear(year);
	const key = `cut|${settled}:${detail ? 1 : 0}:${mode}`;
	const cached = linesCache.get(key);
	if (cached) return cached;
	const holdings = holdingsAt(settled);
	const realm = (i: number) => {
		const p = holdings[i].polity;
		if (!p) return null;
		if (!detail) return p;
		return p === 'china' ? `china:${commanderyAt(BORDER_SITES[i], settled) ?? ''}` : p;
	};
	const byColor = new Map<string, { color: string; heavy: boolean; thick: boolean; segs: string[] }>();
	const seams: string[] = [];
	const cuts: string[] = [];
	BORDER_SITES.forEach((site, i) => {
		const own = realm(i);
		if (!own) return;
		const polity = holdings[i].polity!;
		const cmd = detail && polity === 'china' ? commanderyOf(site, settled) : null;
		const color = siteColor(site, holdings[i], settled, detail, mode);
		const outline = cmd ? shadeColor(color, -0.48) : detail && site.league && polity === 'gaya' ? mapColor('gaya', mode) : color;
		const thick = mode === 'near' && FOREIGN.has(polity) && !cmd;
		const mine = lordKey(site, holdings[i]);
		for (const { seg, across } of site.edges) {
			const other = across < 0 ? null : realm(across);
			/** The reach-cap of ordinary Chinese ground is a circle on the wash, not a frontier. */
			if (!cmd && polity === 'china' && across < 0) continue;
			if (other !== own) {
				const key = `${cmd ? 1 : 0}:${thick ? 1 : 0}:${outline}`;
				const row = byColor.get(key) ?? { color: outline, heavy: !!cmd, thick, segs: [] };
				row.segs.push(seg);
				byColor.set(key, row);
			} else if (detail && i < across && CONFEDERACIES.has(polity)) {
				const sameLeague = polity === 'gaya' && site.league === BORDER_SITES[across].league;
				if (!sameLeague) seams.push(seg);
			}
			if (across > i && mine) {
				const theirs = lordKey(BORDER_SITES[across], holdings[across]);
				if (theirs && theirs !== mine) cuts.push(seg);
			}
		}
	});
	const hit: BorderLines = {
		borders: [...byColor.values()].map((b) => ({
			color: b.color,
			d: b.segs.join(''),
			heavy: b.heavy || undefined,
			thick: b.thick || undefined
		})),
		seams: seams.join(''),
		cuts: cuts.join('')
	};
	linesCache.set(key, hit);
	return hit;
}

/** One run of frontier between two kingdoms: sheet points, and each side's colour. `a` is the side of the run's left hand. */
export interface BorderWall {
	pts: Pt[];
	/** Colour of the kingdom on the left of the run, walking from its first point to its last. */
	left: string;
	right: string;
	key: string;
	/** The two realms (or a realm and a steppe people) the run divides. */
	pair: [string, string];
}

/**
 * Where a frontier wall is down: an open pass an enemy forced, shown by the wall simply missing there
 * (Heewon, 2026-12-09: no "broken" signs, just the gap). Each is a circle on the ground, in force for
 * its years, on the frontier between `pair`.
 */
export interface WallGap {
	id: string;
	pair: [string, string];
	at: [number, number];
	/** Reach of the gap, in km. */
	km: number;
	from: number;
	to: number;
	sure: 'record' | 'approx' | 'invention';
	note: string;
}
export const WALL_GAPS: WallGap[] = [
	{
		id: 'daeya-642',
		pair: ['silla', 'baekje'],
		at: [128.0, 35.3],
		km: 48,
		from: 642,
		to: 660,
		sure: 'approx',
		note: 'Baekje took Daeya and some forty forts west of the Nakdong in 642 (record): the southern corridor of the Silla–Baekje frontier lay open toward Gyeongju until Kim Yushin held at Apryang. The extent of the gap is the chronicle’s reading.'
	}
];
/** The wall gaps in force in `year`, on the sheet: centre and radius in sheet units. */
export function wallGapsAt(year: number): { pair: [string, string]; x: number; y: number; r: number }[] {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	const km = Math.abs(a - b) / 111;
	return WALL_GAPS.filter((g) => year >= g.from && year <= g.to).map((g) => {
		const [x, y] = project(g.at[0], g.at[1]);
		return { pair: g.pair, x, y, r: g.km * km };
	});
}

const wallsCache = new Map<number, BorderWall[]>();

/**
 * Where one kingdom meets another on land, as runs of points with each side's colour, for the glass
 * walls the 3D map stands on its frontiers. Kingdom against kingdom, and a kingdom against a northern
 * people's ground (TRIBE_LANDS): no seams inside a league or between castle lords, no coast, and China
 * against China is one wash, not a wall.
 */
const WALLED_TRIBES = new Set(['xianbei', 'khitan']);

export function borderWallsAt(year: number): BorderWall[] {
	const settled = settledYear(year);
	const hit = wallsCache.get(settled);
	if (hit) return hit;
	const holdings = holdingsAt(settled);
	const lands = tribeLandsAt(settled);
	const g = cellGrid();
	const { nx, ny, x0, y0 } = g;
	/* who holds each grid point this year: a kingdom, or a walled steppe people's ground, or no one */
	const owner: (string | null)[] = new Array(nx * ny).fill(null);
	const tribeAt = (k: number) => {
		const x = x0 + (k % nx) * WALL_GRID;
		const y = y0 + Math.floor(k / nx) * WALL_GRID;
		return lands.find((t) => WALLED_TRIBES.has(t.id) && insideRing(t.pts, x, y))?.id ?? null;
	};
	for (let k = 0; k < owner.length; k++) {
		const i = g.cell[k];
		if (i < 0) continue;
		const p = holdings[i].polity;
		if (p && p !== 'local') owner[k] = p;
	}
	/* a steppe people's ground counts only where it meets a kingdom (the Liao, against Xianbei and Khitan) */
	for (let k = 0; k < owner.length; k++) {
		if (owner[k]) continue;
		const ix = k % nx;
		const near = (ix > 0 && owner[k - 1]) || (ix < nx - 1 && owner[k + 1]) || owner[k - nx] || owner[k + nx];
		if (near && near !== 'china' && !WALLED_TRIBES.has(near)) {
			const t = tribeAt(k);
			if (t) owner[k] = t;
		}
	}
	/* the frontier as edges between grid cells, each facing so the first realm of its pair (by id) is on its left */
	type Seg = { a: number; b: number; key: string; l: string; r: string };
	const segs: Seg[] = [];
	const W = 2 * nx + 2;
	const corner = (cx: number, cy: number) => cy * W + cx;
	const edge = (pa: string, pb: string, ka: number, a: number, b: number) => {
		if (pa === pb) return;
		if (WALLED_TRIBES.has(pa) && WALLED_TRIBES.has(pb)) return;
		const first = pa < pb ? pa : pb;
		const second = first === pa ? pb : pa;
		/* the segment a→b with cell `ka` (pa's) on one hand: on the sheet y runs down, so a positive cross is the right hand */
		const ax = (a % W) / 2, ay = Math.floor(a / W) / 2;
		const bx = (b % W) / 2, by = Math.floor(b / W) / 2;
		const cx = ka % nx + 0.5, cy = Math.floor(ka / nx) + 0.5;
		const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		const paRight = cross > 0;
		const firstRight = first === pa ? paRight : !paRight;
		segs.push(firstRight ? { a: b, b: a, key: `${first}|${second}`, l: first, r: second } : { a, b, key: `${first}|${second}`, l: first, r: second });
	};
	for (let iy = 0; iy < ny; iy++)
		for (let ix = 0; ix < nx; ix++) {
			const k = iy * nx + ix;
			const p = owner[k];
			if (!p) continue;
			/* corners on a doubled lattice: cell (ix, iy) spans 2ix..2ix+2 */
			if (ix < nx - 1 && owner[k + 1]) edge(p, owner[k + 1]!, k, corner(2 * ix + 2, 2 * iy), corner(2 * ix + 2, 2 * iy + 2));
			if (iy < ny - 1 && owner[k + nx]) edge(p, owner[k + nx]!, k, corner(2 * ix, 2 * iy + 2), corner(2 * ix + 2, 2 * iy + 2));
		}
	/* chain the edges of each frontier end to end */
	const from = new Map<string, Seg[]>();
	const into = new Set<string>();
	for (const sg of segs) {
		const k = `${sg.key}@${sg.a}`;
		from.set(k, [...(from.get(k) ?? []), sg]);
		into.add(`${sg.key}@${sg.b}`);
	}
	const used = new Set<Seg>();
	const out: BorderWall[] = [];
	const walk = (sg: Seg) => {
		const chain = [sg.a, sg.b];
		used.add(sg);
		for (;;) {
			const next = from.get(`${sg.key}@${chain[chain.length - 1]}`)?.find((n) => !used.has(n));
			if (!next) break;
			used.add(next);
			chain.push(next.b);
		}
		if (chain.length < 4) return;
		const pts = chain.map((c) => [x0 + ((c % W) / 2 - 0.5) * WALL_GRID, y0 + (Math.floor(c / W) / 2 - 0.5) * WALL_GRID] as Pt);
		const colour = (p: string) => lands.find((t) => t.id === p)?.color ?? mapColor(p as PolityId, 'near');
		out.push({ pts: smoothRun(pts), left: colour(sg.l), right: colour(sg.r), key: `${sg.key}#${out.length}`, pair: [sg.l, sg.r] });
	};
	/* open runs from their start first, then what is left (closed rings round an enclave) */
	for (const sg of segs) if (!used.has(sg) && !into.has(`${sg.key}@${sg.a}`)) walk(sg);
	for (const sg of segs) if (!used.has(sg)) walk(sg);
	wallsCache.set(settled, out);
	return out;
}

/** The grid the frontiers are traced on, in sheet units: fine enough that a river bend still shows. */
const WALL_GRID = 2;
let gridCache: { nx: number; ny: number; x0: number; y0: number; cell: Int16Array } | null = null;
/**
 * Which site's painted cell covers each grid point (−1: none). The cells are the very shapes the map
 * paints, bent along ridges and rivers, so a wall traced on them stands exactly on the painted frontier.
 * Filled once by scanlines; the sites never move, only who holds them.
 */
function cellGrid() {
	if (gridCache) return gridCache;
	const xs = BORDER_SITES.map((s) => s.x);
	const ys = BORDER_SITES.map((s) => s.y);
	const pad = 90;
	const x0 = Math.floor(Math.min(...xs) - pad);
	const y0 = Math.floor(Math.min(...ys) - pad);
	const nx = Math.ceil((Math.max(...xs) + pad - x0) / WALL_GRID) + 1;
	const ny = Math.ceil((Math.max(...ys) + pad - y0) / WALL_GRID) + 1;
	const cell = new Int16Array(nx * ny).fill(-1);
	BORDER_SITES.forEach((site, i) => {
		if (!site.d) return;
		const ring = site.d
			.replace(/^M|Z$/g, '')
			.split('L')
			.map((t) => t.split(',').map(Number) as Pt);
		let lo = Infinity;
		let hi = -Infinity;
		for (const [, y] of ring) (lo = Math.min(lo, y)), (hi = Math.max(hi, y));
		for (let iy = Math.max(0, Math.ceil((lo - y0) / WALL_GRID)); iy <= Math.min(ny - 1, Math.floor((hi - y0) / WALL_GRID)); iy++) {
			const y = y0 + iy * WALL_GRID;
			const cut: number[] = [];
			for (let k = 0; k < ring.length; k++) {
				const [ax, ay] = ring[k];
				const [bx, by] = ring[(k + 1) % ring.length];
				if (ay <= y !== by <= y) cut.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
			}
			cut.sort((a, b) => a - b);
			for (let k = 0; k + 1 < cut.length; k += 2)
				for (let ix = Math.max(0, Math.ceil((cut[k] - x0) / WALL_GRID)); ix <= Math.min(nx - 1, Math.floor((cut[k + 1] - x0) / WALL_GRID)); ix++) cell[iy * nx + ix] = i;
		}
	});
	gridCache = { nx, ny, x0, y0, cell };
	return gridCache;
}

/**
 * A traced frontier steps from cell to cell; a running mean over a few grid steps, then a pass of corner
 * cutting, lays it along its course as one smooth wall (Heewon, 2026-12-09: continuous). The ends stay put,
 * so a wall still meets the coast or the next realm where it did.
 */
function smoothRun(pts: Pt[]): Pt[] {
	const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
	const n = pts.length;
	const R = 3;
	const avg = pts.map((p, i) => {
		if (!closed && (i < 1 || i > n - 2)) return p;
		let sx = 0;
		let sy = 0;
		let c = 0;
		for (let d = -R; d <= R; d++) {
			let j = i + d;
			if (closed) j = ((j % (n - 1)) + (n - 1)) % (n - 1);
			else j = Math.min(n - 1, Math.max(0, j));
			sx += pts[j][0];
			sy += pts[j][1];
			c++;
		}
		return [sx / c, sy / c] as Pt;
	});
	if (closed) avg[n - 1] = avg[0];
	return roundCorners(avg);
}

/** One pass of Chaikin's corner cutting, keeping the two ends where they are. */
function roundCorners(pts: Pt[]): Pt[] {
	if (pts.length < 3) return pts;
	const out: Pt[] = [pts[0]];
	for (let i = 0; i < pts.length - 1; i++) {
		const [ax, ay] = pts[i];
		const [bx, by] = pts[i + 1];
		if (i > 0) out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]);
		if (i < pts.length - 2) out.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
	}
	out.push(pts[pts.length - 1]);
	return out;
}

const siteCache = new Map<string, number>();

/** The site whose land covers sheet point (x, y): its nearest site, if within that site's reach; −1 on open ground. */
function siteAt(x: number, y: number): number {
	const key = `${x},${y}`;
	let hit = siteCache.get(key);
	if (hit === undefined) {
		let best = -1;
		let bd = Infinity;
		BORDER_SITES.forEach((s, i) => {
			const d = Math.hypot(s.x - x, s.y - y);
			if (d < bd) {
				bd = d;
				best = i;
			}
		});
		hit = best >= 0 && bd <= BORDER_SITES[best].r ? best : -1;
		siteCache.set(key, hit);
	}
	return hit;
}

/** Who holds the ground at sheet point (x, y) in `year`; null off every site's land. */
export function placeHolding(x: number, y: number, year: number): Holding | null {
	const i = siteAt(x, y);
	return i < 0 ? null : holdingsAt(year)[i];
}

/** After Liaodong falls the Han commandery names are history. Ungjin and Andong come later. */
const COMMANDERY_END = 404;

/**
 * The commandery a site belongs to in `year`, if China holds it.
 * The four Han commanderies (and Daifang) come from each site's `groups`.
 * Ungjin (660–671) and Andong (668–755) are the Tang seats: a site that
 * *becomes* Chinese in those years, not land China already held.
 */
export function commanderyOf(site: BorderSite, year: number): string | null {
	const named = site.groups?.findLast(([from]) => from <= year)?.[1] ?? null;
	if (named && year < COMMANDERY_END && COMMANDERIES[named] && named !== 'Ungjin' && named !== 'Andong') return named;
	const row = site.h.findLast(([from]) => from <= year);
	if (row?.[1] !== 'china') return null;
	if (row[0] >= 660 && row[0] < 668 && year < 672) return 'Ungjin';
	if (row[0] >= 668 && row[0] < 756 && year < 756) return 'Andong';
	return null;
}

/** @deprecated use commanderyOf */
function commanderyAt(site: BorderSite, year: number): string | null {
	return commanderyOf(site, year);
}

export interface BorderRealm {
	key: string;
	polity: PolityId;
	/** paint colour of the label (the commandery's own shade inside the Han frontier) */
	color: string;
	label: string;
	korean: string;
	/** the realm's name in the characters of the records (唐, 倭): only China's dynasty and Japan carry one */
	han?: string;
	x: number;
	y: number;
	size: number;
	/** a commandery inside the Chinese frontier, or a small outlier: drawn smaller */
	minor: boolean;
	/** one of the Gaya statelets, named under the league's own name */
	statelet?: boolean;
	/** a lesser Gaya statelet, not one of the Samguk Yusa's six: named small */
	lesser?: boolean;
}

/** Taksun (Changwon) and Golden Gaya (Gimhae) sit a day's walk apart: their names step aside. */
const STATELET_NUDGE: Partial<Record<GayaLeague, Pt>> = { takgisun: [-4, 7], gumgwan: [4, -2] };

/** A run this small only gets a label when it is the polity's only ground. */
const MINOR_RUN = 3;

/**
 * Where a Chinese dynasty's name stands: on the Shandong peninsula, level with Wa's name across the sea
 * (Heewon, 2026-12-10: "add the tang to the shandong peninsula area so it is roughly on the same level
 * as wa"). Not on the frontier run's middle, which sits over Manchuria and Goguryeo.
 */
const [CHINA_SEAT_X, CHINA_SEAT_Y] = project(121.2, 36.7);

const centre = (sites: number[]) => ({
	x: sites.reduce((s, i) => s + BORDER_SITES[i].x, 0) / sites.length,
	y: sites.reduce((s, i) => s + BORDER_SITES[i].y, 0) / sites.length
});

/**
 * Each connected run of same-holder sites is one realm, labelled at its centre.
 * A polity's small detached runs (an island, a lone fort) stay unlabelled, and
 * commanderies inside the Han frontier get their own small names.
 */
export function realmsAt(year: number, holdings: Holding[], detail = true): BorderRealm[] {
	const runs: { polity: PolityId; sites: number[] }[] = [];
	const seen = new Set<number>();
	BORDER_SITES.forEach((_, start) => {
		const polity = holdings[start].polity;
		if (!polity || seen.has(start)) return;
		const run: number[] = [];
		const queue = [start];
		seen.add(start);
		while (queue.length) {
			const i = queue.pop()!;
			run.push(i);
			for (const j of BORDER_SITES[i].near) {
				if (!seen.has(j) && holdings[j].polity === polity) {
					seen.add(j);
					queue.push(j);
				}
			}
		}
		runs.push({ polity, sites: run });
	});

	const largest = new Map<PolityId, number>();
	for (const r of runs) largest.set(r.polity, Math.max(largest.get(r.polity) ?? 0, r.sites.length));

	const realms: BorderRealm[] = [];
	const named = new Set<PolityId>();
	for (const { polity, sites } of runs) {
		const isLargest = sites.length === largest.get(polity) && !named.has(polity);
		if (sites.length < MINOR_RUN && !isLargest) continue;
		/** One name for the kingship. The island tribes keep their epithet pills. */
		if ((polity === 'wa' || polity === 'emishi' || polity === 'kumaso' || polity === 'hayato') && !isLargest) continue;
		if (polity === 'emishi' || polity === 'kumaso' || polity === 'hayato') continue;
		/** Castle lords wear a square name each. One "local lords" title would hide them. */
		if (LORD_POLITY.has(polity)) continue;
		named.add(polity);
		const name = polityName(polity, year);
		/** A commandery already has its own name. The country label sits on the ground that is not one. */
		const plain = sites.filter((i) => holdings[i].polity !== 'china' || !commanderyOf(BORDER_SITES[i], year));
		if (!plain.length) continue;
		/**
		 * When a commandery shares the run, put the country name on the western
		 * ground it still holds, and keep that name on the sheet.
		 */
		const onSheet = (i: number) => {
			const s = BORDER_SITES[i];
			return s.x >= MAP_TERRAIN.x && s.x <= MAP_TERRAIN.x + MAP_TERRAIN.w && s.y >= MAP_TERRAIN.y && s.y <= MAP_TERRAIN.y + MAP_TERRAIN.h;
		};
		const pool = plain.filter(onSheet);
		const pick = pool.length ? pool : plain;
		const kinai = polity === 'wa' ? plain.find((i) => BORDER_SITES[i].id === 'yamato_kinai') : undefined;
		const anchor = kinai != null
			? [kinai]
			: plain.length < sites.length
				? [pick.reduce((a, b) => (BORDER_SITES[a].x <= BORDER_SITES[b].x ? a : b))]
				: plain;
		realms.push({
			key: `${polity}:${BORDER_SITES[anchor[0]].id}`,
			polity,
			color: mapColor(polity),
			...name,
			...(polity === 'china' ? { x: CHINA_SEAT_X, y: CHINA_SEAT_Y } : centre(anchor)),
			size: plain.length,
			minor: plain.length < MINOR_RUN
		});
	}

	if (!detail) return realms;

	/* Commanderies are named wherever they sit, even cut off from the frontier (Xuantu in Okjeo). */
	const commanderies = new Map<string, number[]>();
	BORDER_SITES.forEach((site, i) => {
		const name = holdings[i].polity === 'china' ? commanderyAt(site, year) : null;
		if (name) commanderies.set(name, [...(commanderies.get(name) ?? []), i]);
	});
	for (const [name, members] of commanderies) {
		realms.push({
			key: `china:${name}`,
			polity: 'china',
			color: COMMANDERIES[name]?.color ?? mapColor('china'),
			label: name,
			korean: COMMANDERIES[name]?.korean ?? name,
			...centre(members),
			size: members.length,
			minor: true
		});
	}
	/* Gaya was a league, not a crown: each statelet still standing wears its own small name. */
	const statelets = new Map<GayaLeague, number[]>();
	BORDER_SITES.forEach((site, i) => {
		if (holdings[i].polity === 'gaya' && site.league) statelets.set(site.league, [...(statelets.get(site.league) ?? []), i]);
	});
	if (statelets.size > 1) {
		/* the league's one big name would sit on top of its members' */
		const league = realms.findIndex((r) => r.polity === 'gaya');
		if (league >= 0) realms.splice(league, 1);
		for (const [league, members] of statelets) {
			const g = GAYA_LEAGUES[league];
			const c = centre(members);
			const [dx, dy] = STATELET_NUDGE[league] ?? [0, 0];
			realms.push({ key: `gaya:${league}`, polity: 'gaya', color: g.color, label: g.label, korean: g.korean, x: c.x + dx, y: c.y + dy, size: members.length, minor: true, statelet: true, lesser: !g.six });
		}
	}
	return realms;
}
