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

export const DISTRICTS: District[] = [
	// Goguryeo: five commanderies, one for each of the five bu (五部) and the old lineage that held it. Late Goguryeo:
	// Pyongyang is the capital from 427, and Gungnae and Hanseong are its second capitals (the Three Capitals, Book of Sui).

	// Baekje: the great clans’ home seats (small), and the king’s governors over the south (wide)
	{ id: 'bj-sa', polity: 'baekje', ko: '사택', en: 'Satek', hanja: '沙宅', lon: 126.9, lat: 36.27, km: 22, until: 660, sure: 'record', note: 'House Satek held the ground round the capital itself after the move to Sabi in 538. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-satek' },
	{ id: 'bj-baek', polity: 'baekje', ko: '백', en: 'Bek', hanja: '苩', lon: 127.12, lat: 36.46, km: 22, until: 660, sure: 'record', note: 'House Bek rose at Ungjin (Gongju) after the move south in 475; Baek Ga held Garim Fortress and rose there in 501 (record). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-baek' },
	{ id: 'bj-jin', polity: 'baekje', ko: '진모', en: 'Jinmo', hanja: '眞牟', lon: 127.29, lat: 36.6, km: 20, until: 660, sure: 'record', note: 'The 673 stele of Yeongi (계유명 불비상) carries the Jin name; their seat is placed here (Sejong today). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-jinmo' },
	{ id: 'bj-mok', polity: 'baekje', ko: '목리', en: 'Mokli', hanja: '木刕', lon: 127.16, lat: 36.88, km: 22, until: 660, sure: 'approx', note: 'Of old Mokji-guk, the Mahan headship; placed at Jiksan (Cheonan). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-mokli' },
	{ id: 'bj-yeon', polity: 'baekje', ko: '연비', en: 'Yunbi', hanja: '燕比', lon: 126.93, lat: 36.77, km: 20, until: 660, sure: 'approx', note: 'Placed at Daedu fortress (Tangjeong, Asan), where the Yeon once commanded. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-yunbi' },
	{ id: 'bj-ahn', polity: 'baekje', ko: '안', en: 'Ahn', hanja: '安', lon: 127.43, lat: 36.35, km: 22, until: 660, sure: 'invention', note: 'The chronicle’s Ahn seat at Usul, the big field of Hanbat (Daejeon). Invention. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-ahn' },
	{ id: 'bj-hae', polity: 'baekje', ko: '해', en: 'Hae', hanja: '解', lon: 126.84, lat: 36.68, km: 20, until: 660, sure: 'invention', note: 'One of the eight great clans (record), the queens’ house of the Hanseong years; Hae Gu rose against the throne in 478. Their seat after the move south is not recorded: placed at Yesan. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-hae' },
	{ id: 'bj-guk', polity: 'baekje', ko: '국', en: 'Guk', hanja: '國', lon: 126.66, lat: 36.6, km: 18, until: 660, sure: 'invention', note: 'One of the eight great clans (record; Guk Jimo went to Wa in 642). Their seat is not recorded: placed at Hongseong. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-guk' },
	// Baekje's south: the old Mahan lords on the Yeongsan and the coast, under the king but their own
	{ id: 'bj-bannam', polity: 'baekje', ko: '반남', en: 'Bannam', hanja: '潘南', lon: 126.63, lat: 34.91, km: 20, until: 660, sure: 'approx', note: 'The great jar-coffin mounds of Bannam (Naju): the Yeongsan River lords, the last Mahan power, folded into Baekje in the 6th century (archaeology).', clan: 'clan-bannam' },
	{ id: 'bj-sinmi', polity: 'baekje', ko: '신미', en: 'Sinmi', hanja: '新彌', lon: 126.6, lat: 34.57, km: 18, until: 660, sure: 'approx', note: 'The Jin Shu names Sinmi and twenty Mahan states sending envoys in 282 (record); placed at Haenam, at the peninsula’s tip.', clan: 'clan-sinmi' },
	{ id: 'bj-gil', polity: 'baekje', ko: '길두리', en: 'Gilduri', hanja: '吉', lon: 127.27, lat: 34.6, km: 16, until: 600, sure: 'approx', note: 'The Andong tomb at Gilduri, Goheung: a coast lord buried in iron armour and a gilt-bronze cap, with goods from Wa and Baekje both (archaeology). Their name is ours.', clan: 'clan-gilduri' },
	{ id: 'bj-jung', polity: 'baekje', ko: '중방 · 고사성', en: 'Middle Province', hanja: '中方', lon: 126.85, lat: 35.7, km: 70, until: 660, sure: 'record', note: 'One of the five provinces (方) under a royal governor (방령), at Gosa fortress (Gobu, Jeongeup). The south was the king’s, not the clans’.' },
	{ id: 'bj-nam', polity: 'baekje', ko: '남방 · 구지하성', en: 'Southern Province', hanja: '南方', lon: 126.85, lat: 34.95, km: 75, until: 660, sure: 'approx', note: 'The southern province (方); the seat of Gujiha fortress is disputed, placed toward Naju and the Yeongsan.' },

	// Silla and Goguryeo: the great houses away from the capitals
	{ id: 'sl-geumgwan', polity: 'silla', ko: '금관 김씨', en: 'Geumgwan Kim', hanja: '金官', lon: 128.88, lat: 35.23, km: 18, until: 676, sure: 'record', note: 'Gaya’s royal house, made true-bone when Geumgwan gave itself to Silla in 532 (record): Kim Yushin’s family, its old seat at Gimhae.', clan: 'clan-geumgwan' },
	{ id: 'gg-yeon', polity: 'goguryeo', ko: '연', en: 'Yeon', hanja: '淵', lon: 125.86, lat: 39.07, km: 16, until: 668, sure: 'approx', note: 'Yeon Gesomun’s house, great men of the Eastern Bu (Old Book of Tang); placed in Pyongyang’s eastern quarter.', clan: 'clan-yeon' },

	// Silla: the provinces (州) under their military governors (군주)
	{ id: 'sl-wang', polity: 'silla', ko: '왕경', en: 'The Royal City', hanja: '王京', lon: 129.21, lat: 35.84, km: 45, until: 676, sure: 'record', note: 'Surabol and its six districts, the true-bone houses’ home.' },
	{ id: 'sl-sang', polity: 'silla', ko: '상주', en: 'Sang-ju', hanja: '上州', lon: 128.16, lat: 36.41, km: 80, until: 676, sure: 'record', note: 'The upper province, on the road to the Sobaek passes.' },
	{ id: 'sl-ha', polity: 'silla', ko: '압량주', en: 'Aryang-ju', hanja: '押梁州', lon: 128.6, lat: 35.55, km: 70, until: 676, sure: 'record', note: 'The lower province moved to Aryang (Gyeongsan) in 642, with Kim Yushin as its governor.' },
	{ id: 'sl-han', polity: 'silla', ko: '한산주', en: 'Hansan-ju', hanja: '漢山州', lon: 127.2, lat: 37.4, km: 75, until: 676, sure: 'record', note: 'The Han basin, taken in 553: Silla’s window on the Yellow Sea and the road to Tang.' },
	{ id: 'sl-usu', polity: 'silla', ko: '우수주', en: 'Usu-ju', hanja: '牛首州', lon: 127.85, lat: 37.85, km: 65, until: 676, sure: 'record', note: 'Set up at Chuncheon in 637.' },
	{ id: 'sl-haseo', polity: 'silla', ko: '하서주', en: 'Haseo-ju', hanja: '河西州', lon: 128.85, lat: 37.6, km: 65, until: 676, sure: 'record', note: 'The east coast at Gangneung, set up in 639.' }
];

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
const SILLA_ZONES: { id: string; from: number; color: string; ring: [number, number][] }[] = [
	{ id: 'gaya', from: 532, color: '#6656d8', ring: [[128.0, 35.0], [128.55, 34.9], [129.1, 35.1], [129.1, 35.5], [128.85, 35.8], [128.4, 36.05], [127.95, 36.0], [127.7, 35.6]] },
	{ id: 'han', from: 551, color: '#22a59a', ring: [[126.5, 37.0], [127.4, 36.85], [128.0, 36.85], [128.6, 37.05], [128.55, 37.55], [128.1, 38.0], [127.3, 38.1], [126.6, 37.85]] }
];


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
export const BU: Bu[] = [
	{
		id: 'gg-nae',
		color: '#8a1218',
		tribe: { en: 'Gyeru Bu', ko: '계루부', hanja: '桂婁部' },
		dir: { en: 'Inner Commandery', ko: '내부', hanja: '內部' },
		note: 'The royal Gyeru lineage’s bu, the Yellow or Central bu (Sanguo zhi: the kingship passed from the Sono to the Gyeru). Its ground is the court’s own: the Yalu’s middle basin round Gungnae while the court sat there, reaching west over the Hun river to take in Onyeosan (오녀산, Five Maidens Mountain), where Jumong built the first fortress, Holbon (record: Samguk Sagi; INVENTION: where the line runs); then a rough pentagon round Pyongyang after Jangsu moved south in 427 (record): the Taedong basin, the Yalu’s middle land and the Western commandery’s east, reaching north-west over the Hun to Onyeosan, the royal house’s first seat (INVENTION: the pentagon’s lines).',
		phases: [
			{ from: 53, to: 426, seat: { en: 'Gungnae', ko: '국내성', lon: 126.18, lat: 41.12, sure: 'record' }, label: [126.1, 41.5], ring: [A1, A2, A3, A4] },
			{ from: 427, to: 668, seat: { en: 'Pyongyang', ko: '평양성', lon: 125.75, lat: 39.02, sure: 'record' }, label: [125.95, 39.55], ring: [SW_CORNER, QIAN_S, NW_CORNER, YALU_NOTCH, YALU_UPPER, NANGNIM_N, NANGNIM_S, WONSAN] }
		]
	},
	{
		id: 'gg-seo',
		color: '#e0717c',
		tribe: { en: 'Sono Bu', ko: '소노부', hanja: '消奴部' },
		dir: { en: 'Western Commandery', ko: '서부', hanja: '西部' },
		note: 'The old royal line before the Gyeru (Sanguo zhi), placed on the upper Hun river, west of Holbon (the first capital on Onyeosan, which the Inner bu holds), and from 404, when Gwanggaeto took Liaodong, out to the Liao: Yodong and Ansi, the fortresses that face China.',
		phases: [
			{ from: 53, to: 403, seat: { en: 'Upper Hun river', ko: '혼강 상류', lon: 124.85, lat: 41.5, sure: 'invention' }, label: [124.9, 41.6], ring: [[116, 47], [125.0, 47], [125.0, 42.4], A1, A4, [124.6, 40.3], WEST_SEA, [116, 37]] },
			{ from: 404, to: 668, seat: { en: 'Yodong', ko: '요동성', lon: 123.17, lat: 41.27, sure: 'record' }, label: [123.0, 40.85], ring: [[116, 37], [116, 47], [124.0, 47], QIAN_FAR, QIAN_N, QIAN_M, QIAN_S, YALU_MOUTH, WEST_SEA] }
		]
	},
	{
		id: 'gg-buk',
		color: '#4e0c18',
		tribe: { en: 'Jeollo Bu', ko: '절노부', hanja: '絶奴部' },
		dir: { en: 'Northern Commandery', ko: '북부', hanja: '北部' },
		note: 'The queens’ lineage (Sanguo zhi: the kings took their wives from the Jeollo). Placed north of the Yalu: Sinseong guarding the Hun valley while the court sat at Gungnae, then Gungnae itself, the old capital and a second capital, with the Buyeo plain behind it after 494.',
		phases: [
			{ from: 53, to: 426, seat: { en: 'Sinseong', ko: '신성', lon: 123.9, lat: 41.9, sure: 'approx' }, label: [126.2, 42.7], ring: [[125.0, 47], [128.8, 47], [127.6, 43.5], A2, A1, [125.0, 42.4]] },
			{ from: 427, to: 668, seat: { en: 'Gungnae', ko: '국내성', lon: 126.18, lat: 41.12, sure: 'record' }, label: [126.0, 42.55], ring: [QIAN_S, QIAN_M, QIAN_N, QIAN_FAR, [124.0, 47], [129.2, 47], ZHANGGUANGCAI_N, ZHANGGUANGCAI, CHANGBAI_N, PAEKTU, YALU_UPPER, YALU_NOTCH, NW_CORNER] }
		]
	},
	{
		id: 'gg-dong',
		color: '#d4472a',
		tribe: { en: 'Sunno Bu', ko: '순노부', hanja: '順奴部' },
		dir: { en: 'Eastern Commandery', ko: '동부', hanja: '東部' },
		note: 'The Old Book of Tang makes Yeon Gesomun’s house great men of the Eastern Bu. Placed east of the Nangnim range and Taebek: the old Okjeo coast and the Tumen, seated on Chaekseong (柵城, by Hunchun), which Taejo visited in 98 (record).',
		phases: [
			{ from: 53, to: 426, seat: { en: 'Chaekseong', ko: '책성', lon: 130.37, lat: 42.87, sure: 'approx' }, label: [129.3, 42.0], ring: [A2, [127.6, 43.5], [128.8, 47], [135, 47], [135, 38.5], [128.0, 38.6], [127.4, 40.4], A3] },
			{ from: 427, to: 668, seat: { en: 'Chaekseong', ko: '책성', lon: 130.37, lat: 42.87, sure: 'approx' }, label: [129.5, 42.1], ring: [PAEKTU, CHANGBAI_N, ZHANGGUANGCAI, ZHANGGUANGCAI_N, [129.2, 47], [135, 47], [135, 38.5], [128.0, 38.6], WONSAN, NANGNIM_S, NANGNIM_N, YALU_UPPER] }
		]
	},
	{
		id: 'gg-nam',
		color: '#b81e30',
		tribe: { en: 'Gwanno Bu', ko: '관노부', hanja: '灌奴部' },
		dir: { en: 'Southern Commandery', ko: '남부', hanja: '南部' },
		note: 'Placed south of the Yalu: the Jagang hills while the court sat at Gungnae, the old Lelang ground round Pyongyang once Micheon took it in 313, and after 427 Hwanghae, seated on Goguryeo’s own Hanseong (漢城, Jaeryeong, not Baekje’s at Seoul), the third of the Three Capitals. It held the Han basin from 475 until 551–553.',
		phases: [
			{ from: 53, to: 312, seat: { en: 'Ganggye (reading)', ko: '강계', lon: 126.6, lat: 40.97, sure: 'invention' }, label: [126.2, 40.5], ring: [WEST_SEA, [124.6, 40.3], A4, A3, [127.4, 40.4], [128.0, 38.6], [131, 35.0], [124, 35.0], [123.5, 38.5]] },
			{ from: 313, to: 426, seat: { en: 'Pyongyang', ko: '평양', lon: 125.75, lat: 39.02, sure: 'approx' }, label: [125.9, 39.5], ring: [WEST_SEA, [124.6, 40.3], A4, A3, [127.4, 40.4], [128.0, 38.6], [131, 35.0], [124, 35.0], [123.5, 38.5]] },
			{ from: 427, to: 668, seat: { en: 'Hanseong', ko: '한성', lon: 125.55, lat: 38.4, sure: 'approx' }, label: [126.4, 38.25], ring: [SW_CORNER, WONSAN, [128.0, 38.6], [131, 35.0], [124, 35.0]] }
		]
	}
];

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
