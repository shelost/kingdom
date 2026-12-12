/**
 * Sites on the 3D stage. Geometry lives in `$lib/stage/build/*` (metres, +x east, +z south).
 * Outlines come from survey where we have it (Wolseong: OpenStreetMap); halls whose sites
 * are only recorded in the annals are placed, and each label says which is which.
 */

import { KINGDOMS } from '$lib/people';
import type { LabelStatus, LightPreset } from './build/types';

export type StageSiteId =
	| 'moon'
	| 'sabi'
	| 'pyongyang'
	| 'ansi'
	| 'daeya'
	| 'chek'
	| 'wirye'
	| 'mugun'
	| 'daming'
	| 'asuka'
	| 'yodong'
	| 'geumgwan'
	| 'buyeo'
	| 'jolbon'
	| 'threerealms'
	| 'flowerfield'
	| 'flowers'
	| 'underworld'
	| 'skypalace'
	| 'threefold'
	| 'paektu'
	| 'crowns'
	| 'vehicles'
	| 'tombs'
	| 'materials'
	| 'attire'
	| 'bodies'
	| 'hallakgungi'
	| 'museum'
	| 'taehak'
	| 'suhyeol'
	| 'ironworks'
	| 'kiln'
	| 'yeok'
	| 'farmstead'
	| 'harbour'
	| 'sodo'
	| 'tamla'
	| 'gongbang'
	| 'hwarang';

export type StageSite = {
	id: StageSiteId;
	/** Built enough to orbit. */
	ready: boolean;
	en: string;
	ko: string;
	/** Whose banner flies over it in the site's year: a KINGDOMS key, or a realm. */
	flag: SiteFlagId;
	/** Sidebar group: grounds by where they stand, or a hall of exhibits, or one figure's studio. */
	group: 'goguryeo' | 'kingdoms' | 'abroad' | 'realms' | 'halls' | 'cast';
	/** Which of the stage's three categories it is browsed under, where `group` does not say: see `categoryOf`. */
	category?: StageCategory;
	/** A Culture scene's subject, which groups it in the panel. */
	topic?: CultureTopic;
	/** A studio for one figure: no townsfolk, boats or lamps to switch, and its own light. */
	studio?: boolean;
	/** A myth place with no hour: the time-of-day slider is off and the scene keeps the realm's own light. */
	timeless?: boolean;
	place: string;
	years: string;
	refs: { src: string; caption: string }[];
	/** Short lines under the view. */
	facts: string[];
	/** Moments the model can show; the last is the default unless `defaultYear` names one. `flag` overrides the site's banner in that era. */
	eras: { year: number; en: string; ko: string; flag?: SiteFlagId }[];
	defaultYear?: number;
	/** Credit line for survey data drawn into the model. */
	credit?: string;
	/** The light the board was painted in, set when the site opens. */
	light?: LightPreset;
	/** How much of the model stands on evidence, in one line. */
	basis: { kind: 'historical' | 'mixed' | 'fictional'; note: string };
	/** The museum's name for the hall this site is, and its gallery number, where it differs from the site's own (a figure's studio is the Characters hall). */
	hall?: { en: string; ko: string; no: string };
};

export const STATUS_LEGEND: { id: LabelStatus; en: string; ko: string }[] = [
	{ id: 'survey', en: 'Outline from survey', ko: '측량' },
	{ id: 'standing', en: 'Still standing', ko: '현존' },
	{ id: 'excavated', en: 'Excavated', ko: '발굴' },
	{ id: 'recorded', en: 'In the annals; site placed', ko: '기록' },
	{ id: 'placed', en: 'Placed by us', ko: '추정' },
	{ id: 'fictional', en: 'Invented for the chronicle', ko: '창작' }
];

/** Realm banners, which no kingdom table holds. */
const REALM_COLORS = {
	underworld: { color: '#c7b4dc', en: 'The Gateway' },
	gallery: { color: '#d4a640', en: 'The Museum' },
	realms: { color: '#7d6bd6', en: 'The Three Realms' },
	heaven: { color: '#f2c14e', en: 'Sky' },
	flowers: { color: '#8fbf8a', en: 'The Western Flower Field' },
	west: { color: '#bff0ff', en: 'The road west' },
	han: { color: '#6b5a3a', en: 'Han commandery' }
} satisfies Record<string, { color: string; en: string }>;

export type SiteFlagId = keyof typeof KINGDOMS | keyof typeof REALM_COLORS;

const isRealmFlag = (f: SiteFlagId): f is keyof typeof REALM_COLORS => f in REALM_COLORS;

/** The era a year falls in: the latest era at or before it, else the first. */
export function eraOf(s: StageSite, year: number): StageSite['eras'][number] {
	let best = s.eras[0];
	for (const e of s.eras) if (e.year <= year && e.year >= best.year) best = e;
	return best;
}

/** The banner a site flies in the sidebar: a flag board where one exists, else a colour swatch. An era may fly another kingdom's. */
export function siteFlag(s: StageSite, year?: number): { src?: string; color: string; name: string } {
	const flag = (year === undefined ? undefined : eraOf(s, year).flag) ?? s.flag;
	if (isRealmFlag(flag)) return { color: REALM_COLORS[flag].color, name: REALM_COLORS[flag].en };
	const k = KINGDOMS[flag];
	return { src: k.flag, color: k.color, name: k.label };
}

/** The sidebar thumbnail: the site's first board. */
export function siteThumb(s: StageSite): string | undefined {
	return s.refs[0]?.src;
}

export const SITE_GROUPS: { id: StageSite['group']; en: string; ko: string }[] = [
	{ id: 'goguryeo', en: 'Goguryeo’s fortresses', ko: '고구려 성' },
	{ id: 'kingdoms', en: 'Kingdoms', ko: '나라' },
	{ id: 'abroad', en: 'Abroad', ko: '바다 건너' },
	{ id: 'realms', en: 'Realms', ko: '신화' },
	{ id: 'halls', en: 'Halls', ko: '전시관' },
	{ id: 'cast', en: 'Characters', ko: '인물' }
];

/** The stage's three categories (CANON, Heewon 2026-12-12): places to stand in, things in halls, and how people lived. */
export type StageCategory = 'places' | 'things' | 'culture';
export const STAGE_CATEGORIES: { id: StageCategory; en: string; ko: string; icon: string }[] = [
	{ id: 'places', en: 'Places', ko: '장소', icon: 'castle' },
	{ id: 'things', en: 'Things', ko: '물건', icon: 'museum' },
	{ id: 'culture', en: 'Culture', ko: '문화', icon: 'diversity_3' }
];

/** What a Culture scene is about, in the order the panel lists them. A topic not named here still shows, under Other. */
export type CultureTopic = 'food' | 'faith' | 'work' | 'trade' | 'travel' | 'tamla' | 'stores';
export const CULTURE_TOPICS: { id: CultureTopic; en: string; ko: string }[] = [
	{ id: 'food', en: 'Food and the kitchen', ko: '음식·부엌' },
	{ id: 'faith', en: 'Rites and sacred places', ko: '제사·신성한 곳' },
	{ id: 'work', en: 'Crafts and work', ko: '공방·일' },
	{ id: 'trade', en: 'Markets, money and the port', ko: '시장·돈·항구' },
	{ id: 'stores', en: 'Granaries and stores', ko: '창고·곡식' },
	{ id: 'travel', en: 'Roads and the post', ko: '길·역참' },
	{ id: 'tamla', en: 'Tamla’s own ways', ko: '탐라의 풍속' }
];

/** The category a site is browsed under: its own, else the halls and studios are Things and every other ground a Place. */
export const categoryOf = (s: StageSite): StageCategory => s.category ?? (s.group === 'halls' || s.group === 'cast' ? 'things' : 'places');

/** The stage's two shelves: grounds you can stand on, and halls of things to look at. */
export const SITE_SHELVES: { id: 'places' | 'halls'; en: string; ko: string; icon: string; groups: StageSite['group'][] }[] = [
	{ id: 'places', en: 'Places', ko: '장소', icon: 'castle', groups: ['kingdoms', 'goguryeo', 'abroad', 'realms'] },
	{ id: 'halls', en: 'Halls', ko: '전시관', icon: 'museum', groups: ['halls', 'cast'] }
];

/** The shelf a site sits on. */
export const shelfOf = (s: StageSite) => (SITE_SHELVES.find((x) => x.groups.includes(s.group)) ?? SITE_SHELVES[0]).id;

export const BASIS_LABEL: Record<StageSite['basis']['kind'], { en: string; ko: string }> = {
	historical: { en: 'Historical', ko: '사실' },
	mixed: { en: 'Historical frame, placed halls', ko: '사실 + 추정' },
	fictional: { en: 'Mostly invented', ko: '대부분 창작' }
};

export const STAGE_SITES: StageSite[] = [
	{
		id: 'moon',
		ready: true,
		flag: 'silla',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'Rampart, moats, Wolji, bridges and tombs follow survey and excavation; the halls inside the crescent are placed.' },
		en: 'Moon Palace',
		ko: '월성',
		place: 'Wolseong, Gyeongju — crescent earthen palace-fortress',
		years: 'Wall of the 4th–5th century; halls named through Unified Silla',
		refs: [
			{ src: '/pl_moon_palace.png', caption: 'Chronicle board — moonlit court' },
			{ src: '/pl_wolji.png', caption: 'Wolji, east of the crescent' },
			{ src: '/pl_radiance_fortress.png', caption: 'Radiance Fortress (Myeonghwalseong) on the hill east of the city' },
			{ src: '/pl_ghost_bridge.png', caption: 'The Ghost Bridge (귀교) west of the crescent' }
		],
		facts: [
			'The crescent is real: an earthen rampart, longer east–west than north–south, south wall against the bend of the Southern Stream (Namcheon, 남천). The stream is the natural moat. North, west, and east had dug moats.',
			'Samguk Sagi gives the wall to Pasa in 101. Excavation of the west wall (reported 2021) dates the start of building to the middle of the 4th century and the finish to the early 5th, some 250 years after the annals’ date. Under its base lay people given to the wall: a pair found in 2017 and a woman of about twenty in 2021. Soji moves the court inside in 488.',
			'Outside the north wall a chain of dug pond-moats was in use from the 4th to the 7th century; their mud held wooden tablets, clay figurines, two wooden shields and a model boat. The stone-lined moats came in the 8th century, after unification. The 1979 dig of the east gate found one bay across the front and two bays deep, with that stone moat outside.',
			'Jowonjeon is the main hall from Queen Jindeok’s 5th year (651), named in the manner of a Tang audience hall. Gangmujeon (677) and Sungnyejeon (698) are also in the middle-period notices. Their stones are not found. The dig in the middle of the crescent uncovered seventeen Unified Silla office buildings and more than fifty inkstones, but no audience hall, so the model places the named halls as walled courts inside the surveyed rampart and marks them “placed”.',
			'Munmu, 674: a pond and hills inside the palace. 679: the East Palace by Wolji (Anapji), three islands, Imhaejeon on the bank. Tiles from the pond carry 679 and 680. That water sits east of the crescent, not inside it. In 2025 the heritage service announced that the crown prince’s palace proper lies east of the pond; the halls on the west bank, long shown as Donggung, are now read as the king’s own.',
			'Woljeonggyo and Iljeonggyo cross Namcheon in Gyeongdeok’s reign (760) — later than the wall. The Joseon ice house on the modern park is not Silla and is left out.',
			'Timber language: packed-earth yard, low stone stylobate, wooden columns, grey giwa. Not yellow-glazed roofs, not a Joseon palace copy. Early buildings here were post-in-ground and raised storehouses; foundation-stone halls spread from the 6th century.',
			'Myeonghwalseong, the Radiance Fortress, rings the hill about 3.5 km east of the crescent: an earthen fort of 405, walled in stone in the 550s (a building stele of 551 was found on the wall). In 647 Bidam camps there and Yushin holds Wolseong across the field. The gate pavilion and torches follow the board.',
			'The Ghost Bridge (귀교) is a story: Samguk Yusa has Bihyung’s goblins lay it in one night in Jinpyeong’s reign, over the north ditch of Sinwonsa. Its site is not found; the model sets the board’s three-arched stone bridge on Namcheon west of the crescent.',
			'The East Market (동시) is in the annals: shops first open in the capital in 490, the market is set up in 509, and its office, the Dongsijeon, is entered under 508 with ten men. In 631 the rebel Chilsuk is beheaded there. No text says where it stood and no dig has found it. The model sets it in one ward east of the crescent, on the road from the east gate, after Kim Chang-seok’s reading; the ward wall follows the one excavated ward, and the gates, the thatched sheds, the awnings and the drum are invented. No coin is shown: Silla struck none, and the stalls trade in cloth, grain and iron.'
		],
		eras: [
			{ year: 500, en: 'c. 500 · Soji', ko: '500년경 · 소지왕' },
			{ year: 651, en: '651 · Jindeok', ko: '651 · 진덕왕' },
			{ year: 680, en: '680 · Munmu', ko: '680 · 문무왕' },
			{ year: 760, en: '760 · Gyeongdeok', ko: '760 · 경덕왕' }
		],
		defaultYear: 680,
		credit: 'Rampart, moats, Wolji, tombs, river: © OpenStreetMap contributors (ODbL)'
	},
	{
		id: 'sabi',
		ready: true,
		flag: 'baekje',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'River, Busosan and the Gwanbuk-ri finds are real; the palace layout over them is ours.' },
		en: 'Sabi',
		ko: '사비',
		place: 'Buyeo — Busosanseong on the hill, Gwanbuk-ri palace on the flat',
		years: 'Capital 538–660',
		refs: [{ src: '/pl_sabi_palace.png', caption: 'Chronicle board — Sabi palace' }],
		facts: [
			'King Seong moves the Baekje capital from Ungjin to Sabi in 538. The city falls in 660.',
			'The defended height is Busosanseong, a mountain fortress on the north side of the plain. The palace buildings archaeologists can point to are at Gwanbuk-ri, on the flat ground south of that hill: corridors, large halls, stone drains. Timber is gone.',
			'The White River (백강) is this water at the mouth, pale and wide. At the palace it is still the Baengma (Geum), running south and west. Jeongnimsa’s stone pagoda is the survivor in the city. At Gwanbuk-ri the dig found a big hall platform, a square lotus pond and timber storage pits; the courts, gates and gardens around them are placed.',
			'Naseong, the outer earthen wall around the capital, is not modelled yet.'
		],
		eras: [{ year: 640, en: '640 · Mu', ko: '640 · 무왕' }]
	},
	{
		id: 'gongbang',
		ready: true,
		flag: 'baekje',
		group: 'kingdoms',
		category: 'culture',
		topic: 'work',
		basis: { kind: 'mixed', note: 'The plan is the Wanggung-ri palace at Iksan as excavated: its wall, terraces, great hall, pagoda, rear garden and the workshops by the west wall. That those workshops are six Royal Guilds, and every building in their yards, are ours.' },
		en: 'The Royal Guilds',
		ko: '궁중공방',
		place: 'Inside the palace wall at Wanggung-ri, Iksan: King Mu’s second seat, Euija’s refuge from the clans of Sabi',
		years: 'The 650s, under Euija',
		refs: [],
		facts: [
			'Record: the Zhou Shu lists among Baekje’s twenty-two offices departments of wood (木部), of blades (刀部), of silk (綢部) and of works (司空部). The Nihon Shoki says that in 588 Baekje sent Yamato temple carpenters, the master founder Baek Maesun, four tile masters and the painter Baekga; the Samguk Yusa that Abiji raised Silla’s nine-storey pagoda in 645.',
			'Record (excavation): the Wanggung-ri palace at Iksan, a stone wall about 240 by 490 m. Its southern half is cut into four terraces with a great hall on the top one, its plan like Gwanbuk-ri’s at Sabi; a kitchen building; a garden of strange rocks and running water across the northern third (some 39,100 m²); and along the west wall a long building, a stone drain and the workshops where gold, glass and bronze were worked. The five-storey stone pagoda on the axis still stands; its date (late Baekje or early Unified Silla) is argued.',
			'Record: the Gwanseeum Eunghyeongi says King Mu moved his seat to Jimo-milji (Iksan); Mireuksa beside it has a relic deposit dated 639. Finds at Buyeo (the incense burner in the mud of a workshop tank at Neungsan-ri, kilns and crucibles at Gwanbuk-ri) show the same crafts at Sabi.',
			'Invention: six guilds down the west wall, each yard with its master’s hall and its own workshop: forges for the Sword Guild, a casting pit and bell for the Founders, a climbing kiln for the Tile Masters, a pagoda in scaffolding for the Builders, dye vats and racks of silk for the Silk Guild, and a painting pavilion for the Painters. The Overseer’s Hall on the great hall platform is the crown’s, not the clans’, and Iksan is Euija’s refuge from them.',
			'In the chronicle the guilds are Baekje’s chaebol: an oligopoly of craft with royal backing, and the one estate the Buyeo house holds without the Eight Clans.'
		],
		eras: [{ year: 655, en: '655 · Euija', ko: '655 · 의자왕' }]
	},
	{
		id: 'pyongyang',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'mixed', note: 'The four-city circuit and the rivers are real but drawn schematically; the palace and the board’s munru are placed or invented.' },
		en: 'Pyongyang',
		ko: '평양',
		place: 'Jangan Fortress — four walls on the north bank of Blaze Creek',
		years: 'Capital from 427; Jangan walled from 552, the court inside from 586',
		refs: [{ src: '/pl_pyongyang_fortress.png', caption: 'Chronicle board — red munru fortress' }],
		facts: [
			'Before any of that, the same ground is Nakrang: a Han earthen city on the flats, a commandery hall and the drum that beats by itself. The hills behind it are still empty. Goguryeo builds the fortress over that city.',
			'Jangsu moves the Goguryeo capital from Gungnae to Pyongyang in 427. Jangan Fortress is begun in 552 and the court moves inside in 586; inscribed wall stones record the work in between.',
			'One long circuit holds four cities: the north citadel on Moranbong, the inner city with the palace, and the middle and outer cities on the flats down to where the Botong meets Blaze Creek (패수, the Daedong at this bank). The outer city was laid out on a street grid.',
			'The wall lines here are schematic and the palace inside the inner city is placed, after the walled compound and axis of Anhak. The board’s red two-tier munru is set on the inner city’s south gate, on the street up to the palace; the north citadel is its own enclosure with its own gate.',
			'In the chronicle the city stands on conquered Nakrang: the old earthen wall still runs, slumped and breached, through the middle city, and Nakrang’s drum stands slit and unroofed in the palace front yard.',
			'In the ninth month of 668 Pyongyang falls to Li Ji and the Silla army. The Tang seat the Protectorate General to Pacify the East (안동도호부) here under Xue Rengui. In that era a Chinese-style compound stands in front of the old castle: red rammed-earth terrace, que towers, white walls, grey tiles with owl-tail ridges.'
		],
		eras: [
			{ year: 32, en: '32 · Nakrang', ko: '32 · 낙랑', flag: 'han' },
			{ year: 640, en: '640 · Yeongnyu', ko: '640 · 영류왕' },
			{ year: 668, en: '668 · the Tang protectorate', ko: '668 · 안동도호부', flag: 'tang' }
		],
		defaultYear: 640
	},
	{
		id: 'hwarang',
		ready: true,
		flag: 'silla',
		group: 'kingdoms',
		basis: { kind: 'fictional', note: 'The hwarang and Seochulji are record; no training ground of theirs is known. The plan follows the Hwarang Educational Institute at the east foot of Namsan, Gyeongju, in outline.' },
		en: 'The Hwarang Yard',
		ko: '화랑 연무장',
		place: 'The flat at the east foot of Namsan, Gyeongju, beside the pond of Seochulji',
		years: 'The 610s–640s, Classes 51 to the break of the score',
		refs: [],
		facts: [
			'Record: Silla’s hwarang (花郞) and their bands from King Jinheung’s reign; the Samguk Sagi says they trained by going out among the mountains and rivers, and that Kim Yushin at seventeen prayed alone in a cave on the Middle Peak. Namsan, south of the capital, is full of the Silla dead and of Buddhas cut into its rock.',
			'Record: Seochulji (書出池), the pond on Namsan’s east foot where a letter rose out of the water to King Soji in 488 and saved his life (Samguk Yusa). It is still there.',
			'Placed: no training ground of the hwarang has been found or recorded. The chronicle puts it on the flat between Seochulji and the hill, where the Hwarang Educational Institute (화랑교육원) has taught young people in the hwarang’s name since 1973.',
			'Invention: the plan follows that institute in outline, as the Tehak follows the Minjok Leadership Academy: the halls up the slope against Namsan, the field in front of them, the archery range along the south. The painted wall, the timber gate, the tally board of 108 to 108 and the dueling square are ours.'
		],
		eras: [{ year: 640, en: '640 · Seondeok', ko: '640 · 선덕여왕' }]
	},
	{
		id: 'taehak',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'fictional', note: 'The Taehak’s founding in 372 is recorded; its site and buildings are not. The plan follows the Korean Minjok Leadership Academy at Hoengseong, the style the chronicle’s board.' },
		en: 'The Tehak',
		ko: '태학',
		place: 'Goguryeo’s Grand Academy, walled on a hill in Pyongyang, the capital from 427',
		years: 'Founded 372 by King Sosurim',
		refs: [{ src: '/pl_taehak.png', caption: 'Chronicle board — the Tehak on its walled hill' }],
		facts: [
			'Record: in 372, the second year of King Sosurim, Goguryeo sets up the Taehak (太學) to teach the sons of the nobility (Samguk Sagi). It is the first state school on the peninsula. The capital then is Gungnae (국내성), on the north bank of the Amnok at modern Ji’an in Jilin, China, so the school is founded there. Its exact site and its buildings are not recorded.',
			'Placed: the Tehak trains the state’s officers, so it moves south with the court when Jangsu takes the capital to Pyongyang in 427, as the court’s other institutions do. Where in Pyongyang it stood is not recorded; the chronicle walls it on a hill in the city. Gungnae stays a second capital, with the old kings’ tombs and the Gwanggaeto Stele (414).',
			'Invention: the plan is the Korean Minjok Leadership Academy (민족사관고등학교), a boarding school in hanbok at the foot of Deokgo-san in Hoengseong, almost building for building from its survey. The twin halls face the training yard across a stream, the tall dormitory stands uphill to the south-east, the ninety-nine-bay hanok, the gym and the archery range stand where they do there.',
			'What it became: the running track is gone. The pitch is a plain training yard of packed earth, with cutting posts, wooden horses, a lance run down its west side and, in the middle, the dueling square (비무대): a raised square of stone flags with a post at each corner, where whoever leaves the square has lost. The ball field by the gate is a polo ground, the tennis courts are ssireum rings, the golf range is the stables, and the grandstand is a commanders’ terrace. The archery pavilion keeps its real name, Sacheonjeong (思天亭), and its 145 m range.',
			'Style: the chronicle’s board walls the academy like a fortress. Grey dressed stone, battered terraces, red block towers at the corners and a red two-storey gate; red-walled halls under dark tiles with a slate-blue cast.'
		],
		eras: [{ year: 640, en: '640 · Yeongnyu', ko: '640 · 영류왕' }]
	},
	{
		id: 'suhyeol',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		category: 'culture',
		topic: 'faith',
		light: 'golden',
		basis: { kind: 'mixed', note: 'The two caves are measured (Ji’an County survey, 1983) and the rite is in the record; the heights, the path, the riverside seat and how the rite is set out are ours.' },
		en: 'Gukdong Daehyeol',
		ko: '국동대혈',
		place: 'The great caves east of Gungnae, above the Yalu at Shangjiefang, 17 km east of Ji’an',
		years: 'The Dongmaeng, in the tenth month',
		refs: [],
		facts: [
			'Record, Records of the Three Kingdoms 30: “East of the country is a great cave called Suhyeol (隧穴). In the tenth month, at the great gathering of the realm, they welcome the god Su (隧神) and return to the east of the capital to sacrifice to him, and set a wooden su (木隧) on the god’s seat.” The Hanyuan, quoting the Weilüe, puts the sacrifice “on the water” (水上). The festival is the Dongmaeng (東盟), Goguryeo’s offering to Heaven after the harvest.',
			'Measured (Ji’an County survey, May 1983): two caves on the mountainside above Shangjiefang village, the Yalu about 400 m below. The lower, great cave is 25 m wide, 10 m high and 20 m deep, its mouth to the south-east over a terrace of about 600 m² that ends at a cliff. Tongcheondong (通天洞), up the path to the west, is 20 m wide, 6 m high and 16 m deep, flat-floored, its mouth at 216° and a second opening through to the north-east; inside, in the south-east, a natural stone platform about 2 m square.',
			'Argued: no finds have been made at either cave, and scholars differ on which was the Suhyeol. Who the god Su was is argued too: most read Yuhwa, the founder’s mother (a water god for No Tae-don, an earth mother for Seo Yeong-dae); Mishina Akihide read a grain mother. The wooden su may have been an image of the god, a sheaf of grain on a post, or a sacred pole.',
			'Record, Book of Zhou 49: Goguryeo kept a shrine to the god of Buyeo, “carved of wood in the image of a woman”, said to be the founder’s mother. Samguk Sagi: the pig kept for the suburban sacrifice (郊豕) runs off and is chased (Yuri 19 and 21).',
			'Reading and invention here: the wooden su as a carved woman riding a litter down to the river, the seat as an earth platform under a white awning at the water’s edge, the offerings, the pine-knot torches, the path and its line, the village. The heights of the caves above the river (84 and 118 m) and the lean of the slope are not recorded.'
		],
		eras: [{ year: 640, en: '640 · the tenth month', ko: '640 · 시월 동맹' }]
	},
	{
		id: 'ironworks',
		ready: true,
		flag: 'silla',
		group: 'kingdoms',
		category: 'culture',
		topic: 'work',
		light: 'golden',
		basis: { kind: 'mixed', note: 'The furnaces, the melting furnace, the smithies, the ingots and the layout of works, settlement and tombs follow the digs at Hwangseong-dong and Miryang Sachon; the sheds, the bellows, the charcoal kiln and the yard’s plan are ours.' },
		en: 'A Silla iron works',
		ko: '신라 제철 공방',
		place: 'Hwangseong-dong, on the east bank of the Hyeongsan River north-west of Wolseong, Gyeongju',
		years: 'The 6th century',
		refs: [],
		facts: [
			'Record (excavation, Gyeongju Hwangseong-dong, eleven campaigns): a works in use from about the 1st century BCE into Silla, south-west of its settlement, the tombs north-east of it. At least 28 melting furnaces, 21 smithies, 8 refining hearths and 7 steelmaking furnaces were found.',
			'Record: melting furnace no. 3 at Hwangseong-dong is a cylinder of straw-tempered clay 55 cm across inside, the wall 8–10 cm; iron axe-heads were cast there in two-part moulds with a core. At Miryang Sachon (6th–7th c.) seven round smelting furnaces about 1.2 m across stand over oval tapping pits about 2 m long, the waste up to 2.45 m deep.',
			'Record: iron ingots (덩이쇠), waisted plates 21–25 cm long, turn up in bundles in Silla and Gaya tombs (forty at Tangeumdae). Records of the Three Kingdoms 30, of the Byeonjin: “the country makes iron, and Han, Ye and Wa all come to take it; in trade they use iron as the Chinese use coin.”',
			'Reading: skin-bag bellows worked by hand (no bellows survives), curved clay nozzles into the furnace and straight tuyeres 13–18 cm across back to the bellows (Yangsan Mulgeum), the stacks about 1.9 m high, charcoal from trench kilns with side holes, open thatched sheds over the furnaces where only post holes survive.',
			'Invention: the plan of the yard, the sheds, the racks and the trough, the counts of things, where the river runs, the roads, the village’s houses and the people at work.'
		],
		eras: [{ year: 560, en: '560 · the works at Hwangseong', ko: '560 · 황성동 제철' }]
	},
	{
		id: 'kiln',
		ready: true,
		flag: 'gaya',
		group: 'kingdoms',
		category: 'culture',
		topic: 'work',
		light: 'day',
		basis: { kind: 'mixed', note: 'The kilns’ length, width, height and slope, the ash dump and the wares follow the digs at Changnyeong Yeocho-ri and Haman Myosa-ri; the shelters, the workshop’s size, the racks, the woodpiles and the yard’s plan are ours.' },
		en: 'A Gaya kiln yard',
		ko: '가야 가마터',
		place: 'A hillside above a stream to the Nam River, in Ara Gaya (Haman), as at Myosa-ri',
		years: 'About 400',
		refs: [],
		facts: [
			'Record (excavation, Changnyeong Yeocho-ri A, late 4th c.): a tunnel kiln surviving 13.0 m long, 1.6 m wide and 1.2 m high, without steps, a sharp drop at the firebox, the chamber floor at about 18°, narrowing and rising to the flue; the walls mended at least three times. The ash dump begins about 5 m from the firebox and spreads 25 by 10 m. Found with it: a potter’s anvil, kiln stands, big jars, steamers, stemmed cups and lids.',
			'Record (Haman Myosa-ri, Ara Gaya, late 4th c.): at least five kilns cut into the weathered shale; kiln 2’s chamber 6.5 by 1.55 m at about 15°, some 16 m long with its dump. The excavators read the group as linked to the Nakdong by water. The largest Gaya kiln, at Changnyeong Toecheon-ri, is 15.7 m long under a roof of clay 1.3 m thick.',
			'Record (Jincheon Samnyong-ri, Baekje): thirteen kilns and six workshop pit-houses together, so the potters worked beside their kilns.',
			'Reading: the pots were coiled, beaten with anvil and paddle and finished on a turntable, then fired reducing to the hard blue-grey of Gaya stoneware, the kiln’s ash falling as a green glaze on the shoulders. The long-necked jar on its tall stand and the stemmed cup with windows cut in the foot are Gaya’s own forms.',
			'Invention: the stoke-pad shelters, the flue, the workshop’s size, the drying racks, the woodpiles, the clay pit, the stream and its landing, and the people at work.'
		],
		eras: [{ year: 400, en: '400 · the kilns of Ara', ko: '400 · 아라가야 가마' }]
	},
	{
		id: 'yeok',
		ready: true,
		flag: 'silla',
		group: 'kingdoms',
		category: 'culture',
		topic: 'travel',
		light: 'day',
		basis: { kind: 'fictional', note: 'The founding of the post stations in 487 is record; no Silla station has been dug, so the compound, its buildings and its horses are ours, after the period’s building and the later road at Bongmu-dong.' },
		en: 'A Silla post station',
		ko: '신라 우역',
		place: 'On an official road in the hills west of the capital',
		years: 'The 6th century',
		refs: [],
		facts: [
			'Record, Samguk Sagi 3, King Soji 9 (487): “for the first time post stations were set up in the four directions, and the office in charge was ordered to repair the official roads” (始置四方郵驛 命所司修理官道). The same year a shrine was raised at Naeul; in 490 the capital’s first markets opened.',
			'Record: in 584 King Jinpyeong set up the Seungbu (乘府), the office of carriages and horses. In 668 King Munmu halted at Yokdol station (褥突驛) near Chungju and was feasted there. Under King Gyeongdeok (742–765) a capital station office had its own staff; the five great routes and their gate stations are Unified Silla, later than this.',
			'Unknown: no Silla station building has been dug or identified, and the number of horses a station kept is not recorded. Later convention put a station every 30 li; that is not Silla’s own record.',
			'Measured, later: a road of late Silla to Goryeo at Daegu Bongmu-dong, 143 m dug, 3.0–5.2 m wide, with two cart ruts about 2.0 m apart. The road here follows it.',
			'Record of the material: Silla wrote on wooden slips (목간), as in the mid-6th-century tablets of Haman Seongsan Sanseong, some 20 cm long. The mapae, the horse tally, is Joseon (1414) and is not shown. Invention: the palisade, the hall, the stable and its six stalls, the raised store, the well, the drum, the hamlet and the people.'
		],
		eras: [{ year: 520, en: '520 · a station on the west road', ko: '520 · 서쪽 길의 우역' }]
	},
	{
		id: 'farmstead',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		category: 'culture',
		topic: 'food',
		light: 'day',
		basis: { kind: 'mixed', note: 'What the yard holds (kitchen, meat store, carriage shed, well, mill, byre, stable) is painted in Anak Tomb no. 3, and the bugyeong is in the Records of the Three Kingdoms; every size, the plan and the thatch are ours.' },
		en: 'A Goguryeo farmstead',
		ko: '고구려 농가',
		place: 'The Anak plain, Hwanghae, after the household murals of Anak Tomb no. 3',
		years: 'The 4th century',
		refs: [],
		facts: [
			'Record (Anak Tomb no. 3, 357, the east side chamber): a kitchen where one woman works at a great steamer set on a cauldron over the stove, another feeds the fire and a third sets out dishes; a meat store where the carcasses of a roe deer, a pig and a dog hang from a beam; a carriage shed with ox-carts; a well with a sweep, water jars and troughs; a mill where a woman treads a pestle and another winnows; a byre of three cattle, black, yellow and brindled, at a trough; a stable.',
			'Record, Records of the Three Kingdoms 30: Goguryeo “has no great storehouses; each house has its own small store, called bugyeong (桴京)”. Its raised form here is the usual reading, after the raised buildings of the Deokheung-ri and Maseon-gu murals and the corn stores of Ji’an farms today.',
			'Measured (excavation): commoners’ houses heated by a one- or L-shaped flue along one or two walls (쪽구들), fired at one end with a chimney at the other, as at Ji’an Dongdaezi and Omae-ri; it warmed part of the floor only.',
			'Reading: the treadle pestle (디딜방아) in the mill, which some read as a hand pestle; the kitchen’s flue run sideways to its chimney. The tomb’s owner was a great lord with tiled roofs; this farm is a lesser household’s, thatched.',
			'Invention: every size (the murals draw at the scale of rank, not of life), the plan of the yard, the wattle fence, the hooks, the counts of jars, the fields and the people at work.'
		],
		eras: [{ year: 357, en: '357 · the year of the Anak tomb', ko: '357 · 안악3호분의 해' }]
	},
	{
		id: 'harbour',
		ready: true,
		flag: 'gaya',
		group: 'kingdoms',
		category: 'culture',
		topic: 'trade',
		light: 'day',
		basis: { kind: 'mixed', note: 'The landing stage on plank footings, the revetment, the raised buildings in rows, the shell midden, the rampart and the ironworking are dug at Bonghwang-dong; every size, the plan and the tide are ours, and the Gaya ship is the Silla hull standing in.' },
		en: 'The harbour of Golden Gaya',
		ko: '금관가야의 항구',
		place: 'Bonghwang-dong, Gimhae, on the old shore of Gimhae Bay',
		years: 'The 5th century',
		refs: [],
		facts: [
			'Record, Records of the Three Kingdoms 30 (Byeonjin): “the country produces iron; Han, Ye and Wa all come to take it; in all their markets they buy with iron, as China uses coin, and they supply it to the two commanderies.”',
			'Measured (Bonghwang-dong, some seventy seasons of digging): docking works, revetment stones along the old shore, raised buildings in rows, a rampart about 1.5 km round, ironworking, and the Hoehyeon-ri shell midden, 130 by 30 m and 6–7 m high. The landing stage dug in 2002 set its posts on wooden planks as footings.',
			'Measured and read: a hull plank of camphor and a fitting of Japanese cedar, read as from a ship built in Japan (Lee and Kim 2015). Gaya stoneware is found across Japan, and Wa pottery at Bonghwang-dong.',
			'Reading: the bay came up to the foot of the hill; flat-bottomed hulls took the ground on the mud at low water and floated off on the flood.',
			'Invention: the stage’s 36 m and its posts every 2 m, the bank’s height, the five stores and their size, the cargo’s arrangement, the weighing mat, the ships’ places, the tide. The modern reconstruction on the site is not followed.'
		],
		eras: [{ year: 450, en: '450 · Golden Gaya trading with Wa', ko: '450 · 왜와 교역하는 금관가야' }]
	},
	{
		id: 'sodo',
		ready: true,
		flag: 'baekje',
		group: 'kingdoms',
		category: 'culture',
		topic: 'faith',
		light: 'day',
		basis: { kind: 'mixed', note: 'The great tree with bells and a drum, the refuge, the Heaven Lord and the mound houses are in the Records of the Three Kingdoms; the rings of ditches follow Iksan Yeongdeung-dong as Lee Jong-cheol reads it; the bronzes and the instrument are dug; the sizes and the plan are ours.' },
		en: 'A Mahan sodo',
		ko: '마한의 소도',
		place: 'The plain near Iksan, after the Yeongdeung-dong rings',
		years: 'The 3rd century',
		refs: [],
		facts: [
			'Record, Records of the Three Kingdoms 30 (Han): “Each country has a separate town, called a sodo. They set up a great tree, hang bells and a drum on it, and serve the spirits. All who flee into it are not returned.” In each capital one person, the Heaven Lord (天君), presides over the offerings to the god of Heaven.',
			'Record, the same chapter: they live in thatched earth houses “shaped like grave mounds, with the door at the top”, and value beads, not gold or silver.',
			'Measured: an eight-bell rattle 14.3 cm across and a pole-top bell 14.9 cm (Yesan Deoksan); a rattle 12.3 cm and a fine-line mirror 14.6 cm (Hwasun Daegok-ri); a ten-string instrument 77.2 × 28.2 cm, a willow drum, bells, lacquered vessels and wooden birds in the Gwangju Sinchang-dong wetland (1st c. BCE).',
			'Reading: the rings of ditches round a pit where a great tree stood at Iksan Yeongdeung-dong (2nd–3rd c.) and the ringed post at Hongseong Seoktaek-ri are sodo (Lee Jong-cheol 2023); the forked pole with birds follows the Daejeon bronze.',
			'Invention: the ring’s size, the pole’s 9 m, the crossbar and the bells’ hanging, the bird poles, the mat, the village. Left out as later or unsourced: a stone cairn, a straw rope round the tree, Joseon duck poles, a shrine.'
		],
		eras: [{ year: 250, en: '250 · the Mahan countries', ko: '250 · 마한 소국' }]
	},
	{
		id: 'tamla',
		ready: true,
		flag: 'tamla',
		group: 'kingdoms',
		category: 'culture',
		topic: 'tamla',
		light: 'day',
		basis: { kind: 'mixed', note: 'Round pit houses, raised stores and graves apart are dug at Samyang-dong and Yongdam-dong; the cattle, pigs, leather and boats are in the Records of the Three Kingdoms; every size and the plan are ours, and the later Jeju of stone walls, rafts and divers is left out.' },
		en: 'A Tamla shore village',
		ko: '탐라의 바닷가 마을',
		place: 'Samyang-dong, on Jeju’s north shore east of Jeju City',
		years: 'The 2nd–3rd century',
		refs: [],
		facts: [
			'Record, Records of the Three Kingdoms 30, on Juho (州胡), the island off Mahan: small people who shave their heads, dress in leather, a top and nothing below, raise cattle and pigs, and come and go by boat to trade in the Han markets.',
			'Measured: Samyang-dong, 236 round pit houses (10th c. BCE–2nd c. CE) over 18,363 m², raised stores, glass beads and a glass ring, charred grain, graves apart; Yongdam-dong, 52 more houses, raised stores, graves with iron long swords; Sanjihang, Han wuzhu and eleven Wang Mang coins.',
			'Record, later: the Book of Sui (many deer; a dependency of Baekje) and the New Book of Tang (pigskin, hide houses in summer, caves in winter, iron-toothed rakes, no ox plough) describe the Tamla of the 600s.',
			'Later, left out: the stone-walled house with roped thatch, the batdam field walls (about 1234), the teu raft (1530), the divers (1629), the Mongol horse ranches (1276), the stone grandfathers, the orange groves.',
			'Invention: the houses’ size, the yards, the stores, the boat’s form (a dugout with added side planks), the nets, the pens and the counts.'
		],
		eras: [{ year: 220, en: '220 · Juho trading with the Han', ko: '220 · 한과 교역하는 주호' }]
	},
	{
		id: 'ansi',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'mixed', note: 'A horseshoe of walled ridges in the Qianshan foothills, as at Yingchengzi; the summit halls are the board’s invention.' },
		en: 'Ansi',
		ko: '안시성',
		place: 'Mountain fortress — Yingchengzi, Haicheng, in the usual identification',
		years: 'Siege 645',
		refs: [{ src: '/pl_ansi.png', caption: 'Chronicle board — Ansi' }],
		facts: [
			'In 645 Taizong’s army sits under Ansi for some three months and leaves without it. The commander is unnamed in the histories this chronicle uses.',
			'The usual identification is the Yingchengzi fortress at Haicheng: stone walls along a horseshoe of ridges round a valley, a gate where the valley opens.',
			'For sixty days the Tang heap an earthen mound against the south-east wall. It slumps onto the wall, the defenders take it, and the Tang never win it back.',
			'The usual identification puts Ansi in the Qianshan foothills, ridges on every side but the valley mouth. The red command halls on the summit, above a sea of cloud, are the board’s invention.',
			'Taizong turns back in the ninth month: the Liaodong cold came early, the grass withered and the water froze (Zizhi Tongjian). The stage shows that autumn.',
			'The ring is drawn a couple of kilometres round, with low battered walls and bastions without towers, as Goguryeo built in Liaodong; the exact measure is ours.'
		],
		eras: [{ year: 645, en: '645 · the siege', ko: '645 · 안시성 싸움' }]
	},
	{
		id: 'daeya',
		ready: true,
		flag: 'silla',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'The fortress, its hill and the siege of 642 are real; the gate follows the board and the halls are placed.' },
		en: 'Daeya Fortress',
		ko: '대야성',
		place: 'Hapcheon — a stone ring on the hill above the Hwanggang',
		years: 'Province seat from 565; lost to Baekje 642',
		refs: [{ src: '/pl_daeya_fortress.png', caption: 'Chronicle board — the south gate' }],
		facts: [
			'Daegaya falls in 562. In 565 the annals have Silla set up Daeya province at Hapcheon, and the walled hill becomes the western door of the kingdom.',
			'In the eighth month of 642 Baekje’s general Yunchung lays siege. Inside, the clerk Geomil, whose wife the commander Kim Pumseok had taken, burns the granary. The fortress opens; Pumseok and his wife Gotaso, Kim Chunchu’s daughter, die.',
			'The ring here follows the hilltop contour. The south gate is the board’s: an ochre dressed-stone block with one round arch, blue leaves and a single-storey pavilion, with Silla’s blue banners along the wall. The halls inside are placed.'
		],
		eras: [{ year: 642, en: '642 · the siege', ko: '642 · 대야성 함락' }]
	},
	{
		id: 'chek',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'fictional', note: 'Chekseong is real, but this pinnacle, keep and causeway are invented from the boards.' },
		en: 'Yeon Fortress',
		ko: '책성',
		place: 'Chek Fortress — the Yeon home in the snow country of the east',
		years: 'Named in 98; the Yeon seat in the 640s',
		refs: [
			{ src: '/pl_yeon_fortress.png', caption: 'Chronicle board — the summit above the clouds' },
			{ src: '/pl_chek_fortress.png', caption: 'Chronicle board — the causeway gate' }
		],
		facts: [
			'Chekseong is Goguryeo’s eastern seat; King Taejo tours it in 98. It is usually placed near Hunchun on the lower Tumen.',
			'In the chronicle it is the Yeon clan’s home fortress, where Gesomun grows up.',
			'The model follows the two boards, not a survey: a walled summit with a red two-storey keep on a granite pinnacle above a sea of cloud, and a walled causeway climbing the ridge to a red two-tier gate.'
		],
		eras: [{ year: 642, en: '642 · the Yeon', ko: '642 · 연씨 가문' }]
	},
	{
		id: 'wirye',
		ready: true,
		flag: 'baekje',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'Both excavated walls are real; the red gate is the board’s and the halls are placed.' },
		en: 'Han Fortress',
		ko: '한성',
		place: 'The Han — an oval earthen city on the flat, a fort on the hill, held by three kingdoms in turn',
		years: 'Baekje’s Wirye to 475; Goguryeo’s Hanseong to 551; Silla’s from 553',
		refs: [{ src: '/pl_wirye.png', caption: 'Chronicle board — Wirye above the river' }],
		facts: [
			'Onjo founds Baekje at Wirye in the annals’ count. The Han-river capital stands until 475, when Goguryeo takes it and King Gaero dies.',
			'Two excavated walls answer to the name: Pungnap, an oval of rammed earth some 3.5 km round on the flat bank, and Mongchon, an earthen fort on the hills to the south-east.',
			'Goguryeo keeps the Han as its southern seat. Its pottery is dug up in Mongchon, and its small stone redoubts ring the Achasan ridge across the river.',
			'In 551 Silla and Baekje take the river back together; two years later Silla turns on Baekje and keeps all of it. Jinheung tours the new land and sets a stele on Bukhansan.',
			'The bluff fort carries the board’s tan wall and two-tier gate; the banners change with the holder: Baekje yellow, Goguryeo red, Silla blue. The halls inside both walls are placed.'
		],
		eras: [
			{ year: 470, en: '470 · Baekje’s Wirye', ko: '470 · 백제 위례성', flag: 'baekje' },
			{ year: 500, en: '500 · Goguryeo’s Hanseong', ko: '500 · 고구려 한성', flag: 'goguryeo' },
			{ year: 640, en: '640 · Silla’s Han', ko: '640 · 신라의 한강', flag: 'silla' }
		],
		defaultYear: 470,
		light: 'golden'
	},
	{
		id: 'mugun',
		ready: true,
		flag: 'tamla',
		group: 'kingdoms',
		basis: { kind: 'fictional', note: 'Tamla’s seat on the north shore is real; this fortress, its layout and the lord’s hall are invented.' },
		en: 'Mugun',
		ko: '무근성',
		place: 'Tamla — the island seat on the north shore',
		years: 'Tamla submits to Silla 662',
		refs: [{ src: '/pl_mugun_fortress.png', caption: 'Chronicle board — Mugun by the sea' }],
		facts: [
			'Mugunseong, “the old fortress”, is the name that survives in Jeju’s old town for Tamla’s first wall.',
			'Tamla sends envoys to Baekje; after Baekje falls, its lord submits to Silla in 662. In the chronicle Gyebek spends five years here in exile.',
			'Black basalt laid dry, thatched houses, orange groves behind windbreak walls, Hallasan inland. The ring, its layout and the lord’s hall follow the board and are invented.',
			'The myths sit on the same shore: the three princes’ well inland of the ring, the star brothers’ two flowers, Kangrim’s old house, the magistrate’s yard, and a port where the boats leave.'
		],
		eras: [{ year: 655, en: '655 · Tamla', ko: '655 · 탐라' }]
	},
	{
		id: 'daming',
		ready: true,
		flag: 'tang',
		group: 'abroad',
		basis: { kind: 'historical', note: 'Walls, gates, terraces and halls follow the excavation reports in round numbers.' },
		en: 'Daming Palace',
		ko: '대명궁',
		place: 'Chang’an — on Longshou plateau at the north-east edge of the city',
		years: 'Begun 634; the Tang court from 663',
		refs: [
			{ src: '/pl_daming.png', caption: 'Chronicle board — Hanyuan Hall and its towers' },
			{ src: '/pl_daming_night.png', caption: 'Chronicle board — Hanyuan by night' },
			{ src: '/pl_daming_palace.png', caption: 'Chronicle board — the approach' }
		],
		facts: [
			'Taizong begins a summer palace for his father in 634. Gaozong rebuilds it as the main court, and from 663 he and Empress Wu rule from here rather than from Taiji Palace in the city.',
			'Excavation fixes the frame: the south wall is the city’s north wall, Danfeng Gate has five passages, and Hanyuan Hall stands about 610 m north of it on red rammed-earth terraces about 76 × 42 m, with the Dragon Tail Way climbing to it and three-stepped que towers on brick-faced piers to either side.',
			'Xuanzheng Hall (the regular audience) and Zichen Hall (the inner audience) follow on the axis; Taiye Pond, with Penglai island, fills the rear court, and Linde Hall stands to its west.',
			'Chunchu’s audience in 648 and Euija’s death in 660 come before Hanyuan is finished; those scenes belong to Taiji Palace. Grey tiles with owl-tail ridges, vermilion columns, white walls: no yellow glaze, no Forbidden City.'
		],
		eras: [{ year: 663, en: '663 · Gaozong and Empress Wu', ko: '663 · 고종과 측천무후' }],
		light: 'night'
	},
	{
		id: 'asuka',
		ready: true,
		flag: 'yamato',
		group: 'abroad',
		basis: { kind: 'historical', note: 'Palace, temple and the Soga hill follow the excavations; Asuka-dera’s cloister colours follow the board.' },
		en: 'Asuka',
		ko: '아스카',
		place: 'Yamato — the small basin of the Asuka river, south of the three hills',
		years: 'The court’s home through most of the 7th century',
		refs: [{ src: '/pl_asuka.png', caption: 'Chronicle board — the Asuka court' }],
		facts: [
			'The palaces of Asuka stack on one site: Okamoto, then Itabuki (643), then Kiyomihara. They are post-in-ground halls under cypress bark inside roofed fences, with a stone-paved yard and a stone-lined well.',
			'In the sixth month of 645, while a memorial from the three Korean kingdoms is read in Itabuki’s main hall, Prince Naka no Ōe and Nakatomi no Kamatari cut down Soga no Iruka. His father Emishi burns his house on Amakashi hill the next day, and the court moves to Naniwa.',
			'Asuka-dera, the Soga temple, is the tiled exception: Baekje sent its temple builders, tile makers and pagoda master in 588. One pagoda, three golden halls round it, a cloister, and the Great Buddha that still sits in place.',
			'The board’s red-and-white cloister is read here as Asuka-dera’s; the palace keeps its excavated bark roofs.'
		],
		eras: [{ year: 645, en: '645 · the Isshi incident', ko: '645 · 을사의 변' }]
	},
	{
		id: 'yodong',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'mixed', note: 'A walled plain city on the Taizi, laid out after the Yodong Fortress tomb mural; the cliff munru follows the board.' },
		en: 'Yodong',
		ko: '요동성',
		place: 'Liaoyang — the walled city on the Taizi, guarding the crossing of the Liao',
		years: 'Goguryeo from 404; falls to Taizong 645',
		refs: [{ src: '/pl_yodong_fortress.png', caption: 'Chronicle board — the red munru above the braided river' }],
		facts: [
			'Yodong is the great fortress that faces west across the Liao, the first wall any army out of China has to break. The Sui break on it three times.',
			'It stands where Liaoyang stands now: flat ground on the Taizi, a braided river of sandbars and channels, the mountains of the east behind.',
			'The plan follows the Yodong Fortress mural in the Yodongseong tomb (요동성총) and its museum model: a rectangular outer wall with single-storey corner towers, two-storey gate towers east and west, an inner walled city in the south-west corner, bastions with lookouts, a small walled ward clinging to the south-east and a storeyed tower outside the east gate.',
			'Inside the inner city the mural shows a two-storey tiled hall and a three-storey timber tower. The Tang annals of 645 record a shrine to Jumong in the city, keeping a coat of mail said to have fallen from heaven; the model reads the tower as that shrine.',
			'The Tang count 10,000 soldiers, 40,000 people and 500,000 sacks of grain when the city falls, so a granary ward of raised storehouses (부경) fills the north. Households are walled compounds: tiled main houses for the well-off, thatch for the rest, each yard with its storehouse, jar terrace and a gap to the lane.',
			'In 645 Taizong fills its moat, rams the walls and fires the town in a south wind. The red two-tier munru on the bluff is the board’s.'
		],
		eras: [{ year: 645, en: '645 · the siege', ko: '645 · 요동성 전투' }]
	},
	{
		id: 'geumgwan',
		ready: true,
		flag: 'gaya',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'Gimhae, Gujibong and the old bay are real; the palace follows the board.' },
		en: 'Golden Gaya',
		ko: '금관가야',
		place: 'Gimhae — the palace by the bay under Gujibong',
		years: 'Suro’s line to 532',
		refs: [{ src: '/pl_gaya_palace.png', caption: 'Chronicle board — the Gaya palace' }],
		facts: [
			'Suro comes down on Gujibong in a golden box, and Heo Hwang-ok sails in under a red sail. Golden Gaya is the iron kingdom of the south coast.',
			'Its last king, Guhae, surrenders to Silla in 532. His great-grandson is Kim Yushin.',
			'The bay reached far inland then. Walled courts, corner towers and the mist off the water follow the board.'
		],
		eras: [{ year: 530, en: '530 · Guhae', ko: '530 · 구해왕' }]
	},
	{
		id: 'buyeo',
		ready: true,
		flag: 'buyeo',
		group: 'kingdoms',
		basis: { kind: 'fictional', note: 'Buyeo’s plain is real; the rock and the hill palace follow the boards.' },
		en: 'Buyeo',
		ko: '부여',
		place: 'The northern kingdom — a city on a mountain above a winding river; later Goguryeo’s walled Buyeo Fortress, in the snow',
		years: 'The age of Geumwa and Daeso; Goguryeo’s northern seat from 494, the wall begun 631',
		refs: [
			{ src: '/pl_northern_buyeo.png', caption: 'Chronicle board — the rock town' },
			{ src: '/pl_buyeo_palace.png', caption: 'Chronicle board — the palace on the hill' }
		],
		facts: [
			'Buyeo is the old kingdom of the north plain, older than Goguryeo and proud of it. Its lords wear white at home.',
			'Geumwa finds Yuhwa by the river here, and Jumong grows up in his yard.',
			'Geumwa’s Buyeo is a city on the slopes, with Yuhwa’s house by the river. No fortress ring yet.',
			'Goguryeo takes the last of Buyeo in 494 and walls the mountain as Buyeo Fortress, a northern commandery in the snow: stone ring, red gate towers, an earthen outer ring, and the thousand-li wall from 631.',
			'In that era the rock gets a stone ring under red banners, an earthen outer ring at its foot, and the long wall leaving east and south with a beacon every half kilometre. Its line is schematic.'
		],
		eras: [
			{ year: -40, en: 'Geumwa’s court', ko: '금와왕' },
			{ year: 640, en: '640 · Buyeo Fortress', ko: '640 · 고구려 부여성', flag: 'goguryeo' }
		],
		defaultYear: -40
	},
	{
		id: 'jolbon',
		ready: true,
		flag: 'jolbon',
		group: 'kingdoms',
		basis: { kind: 'mixed', note: 'Onyeosan above the Hun river is the usual site. Tabal’s four quarters and Jumong’s palace on the mesa are placed.' },
		en: 'Jolbon',
		ko: '졸본',
		place: 'Onyeosan — the flat-topped cliff above the Hun river',
		years: 'Tabal’s village, then Jumong’s first seat',
		refs: [{ src: '/pl_jolbon.png', caption: 'Chronicle board — the cliff mesa' }],
		facts: [
			'Before Jumong, Yeon Tabal holds the crow, the largest roof. The four ka — horse, cow, pig and dog — each keep a quarter of thatched houses around the mountain.',
			'Jumong rides south out of Buyeo and stops where Sosuno’s people already live. The five roofs vote him king.',
			'The usual site is Onyeosan at Huanren: a flat-topped mountain ringed by cliffs, with the Hun river below.',
			'In that later state he builds a tiled palace on the mesa and walls the rim. The quarters around the mountain take tile roofs and climb the apron under the cliffs.'
		],
		eras: [
			{ year: -50, en: 'Tabal’s Jolbon', ko: '연타발의 졸본' },
			{ year: -37, en: '−37 · Jumong', ko: '동명성왕', flag: 'goguryeo' }
		],
		defaultYear: -37
	},
	{
		id: 'threerealms',
		ready: true,
		flag: 'realms',
		group: 'realms',
		timeless: true,
		basis: { kind: 'fictional', note: 'A myth place: the pavilion where the three realms meet.' },
		en: 'Three Realms Pavilion',
		ko: '삼계정자',
		place: 'An islet where three waters meet: the living, the dead and the flower field',
		years: 'Once a year',
		refs: [{ src: '/pl_three_realms_pavillion.png', caption: 'Chronicle board — the yearly pavilion' }],
		facts: [
			'A small pavilion that belongs to none of the three courts. The gods meet here once a year.',
			'Three rivers run into one pool around it, each its own colour. The servants arrive first.'
		],
		eras: [{ year: 600, en: 'The yearly meeting', ko: '연례 회의' }]
	},
	{
		id: 'flowerfield',
		ready: true,
		flag: 'flowers',
		group: 'realms',
		timeless: true,
		basis: { kind: 'fictional', note: 'A myth place: Hallakgungi’s rows on their island.' },
		en: 'Western Flower Field',
		ko: '서천꽃밭',
		place: 'A long oval island in the middle of the Ocean of Life, where Hallakgungi keeps his rows',
		years: 'Always in bloom',
		refs: [{ src: '/pl_western_flower_field.png', caption: 'Chronicle board — the flower field' }],
		facts: [
			'No ordinary living person reaches this court while still alive. The road-advice from Samhan is: cross the Western Empire, around the Land of Air and the Land of Earth, through the Land of Fire and the Land of Water, until the three-way path; take the middle; confront Mujangsung; then three thousand li further.',
			'At the fork: right is paradise, left is hell, the middle is Seocheon. Mujangsung keeps the western spring on that middle road.',
			'The Gardener’s realm. Flowers that raise the dead grow in the same rows as the flower that ends a family. Children who die before fifteen tend the beds until they go on.',
			'The beds follow the Jeju song of Hallakgungi (이공본풀이): bone-, flesh-, blood-, breath- and soul-reviving flowers, the laughing, fighting and weeping flowers, the flower of ruin, and the flower of rebirth.',
			'The field is the one dry ground in the Western Heavens: an oval island, and all round it the Ocean of Life, weak water that will not float a feather. The ferry from Mujangsung’s spring ties up at the east landing, and the cherry road runs from it to Hallakgungi’s gate.'
		],
		eras: [{ year: 600, en: 'Hallakgungi’s rows', ko: '할락궁이의 꽃밭' }],
		light: 'day'
	},
	{
		id: 'museum',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'fictional',
			note: 'The Halls’ home: a walled court with a hall on each side, one for each of the stage’s halls. No such museum stands anywhere; the buildings are the stage’s own kit of tiled halls. Click a hall, or its name, to go in.'
		},
		en: 'The Museum',
		ko: '박물관',
		place: 'A walled court of five halls: Relics, Flowers, Objects, Characters and Vehicles',
		years: 'Open every day',
		refs: [],
		facts: [
			'Five halls stand round a paved yard inside a tiled wall, the gate on the south, the way a palace or a county school is laid out: Relics on the north, the largest, under a double roof; Flowers on the east; Objects on the west; Characters and Vehicles either side of the gate.',
			'Each hall carries its name in gold on a black lacquered board under the eaves, framed in painted bands of red, green and gold, as a palace hall does. A hall’s number is the museum’s own: I to V.',
			'Click a hall or its name to go in. Every hall has its own way back to the court on the Halls shelf.'
		],
		eras: [{ year: 600, en: 'The museum', ko: '박물관' }],
		light: 'day'
	},
	{
		id: 'vehicles',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'mixed',
			note: 'The ships are the chronicle’s boards at the real sizes of 7th-century hulls; their flat bottoms and transoms follow every excavated Korean hull; their high-swept sides, dark oiled timber and ochre mat sails follow the museum reconstructions of Baekje, Silla and Goguryeo ships, under the boards’ paint. The Jeju teu is the log raft the island still builds. Shown alone they carry their fittings: rudder and tiller, the crossbeams through the hull, windlass and wooden anchor, the sheets of the battened mat sails. The gods’ chariot and dragon boat are the chronicle’s own. Click one to bring it forward.'
		},
		en: 'Vehicles',
		ko: '탈것',
		hall: { en: 'Vehicles', ko: '탈것', no: 'V' },
		place: 'A broad river under open sky: every kingdom’s ships afloat at true size, the gods’ vehicles at the far side',
		years: 'The founding myths through 676',
		refs: [
			{ src: '/obj_haemosu_chariot.png', caption: 'Haemosu’s Five-Dragon Chariot (오룡거)' },
			{ src: '/ship_tang.png', caption: 'Tang tower ship' },
			{ src: '/ship_goguryeo.png', caption: 'Goguryeo warship' },
			{ src: '/ship_baekje.png', caption: 'Baekje ship' },
			{ src: '/ship_silla.png', caption: 'Silla ship' },
			{ src: '/ship_yamato.png', caption: 'Yamato ship' },
			{ src: '/ship_ayuta.png', caption: 'Heo Hwang-ok’s Ayuta ship' },
			{ src: '/ship_tamla.png', caption: 'Tamla boat' }
		],
		facts: [
			'Everything here stands at true size, so the sizes argue with each other: the Tang tower ship is 35 m and its castle rises 12 m over the deck; the Yamato boat beside it is 15 m with a rail at a rower’s knee. That difference is the battle of the White River in 663.',
			'The ships of Samhan are flat-bottomed: no keel, a broad floor that sits upright on a tidal flat when the sea goes out, the ends cut square. Every Korean hull ever dug up is built so, from the 8th-century Yeongheungdo wreck to the Goryeo cargo ships.',
			'Across the river ride the gods’ vehicles: Haemosu’s gold chariot, the car alone, in the air over the water, and Bari’s dragon boat, which turns land and sky to water under it.'
		],
		eras: [{ year: 600, en: 'The river', ko: '강' }]
	},
	{
		id: 'tombs',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'historical',
			note: 'Every tomb of the wiki at true size on one open lawn: the measures are the surveys’, and each card says whether who lies there is confirmed, a speculation, a legend or unknown. The ground, pines, gates and halls round each tomb are the bake’s invention. Click a tomb to go to it.'
		},
		en: 'Tombs',
		ko: '무덤',
		hall: { en: 'Tombs', ko: '무덤', no: 'VI' },
		place: 'An open lawn under the sky: the tombs of Goguryeo, Baekje and Mahan, Silla, Gaya and the dolmen age, each on its own ground at true size',
		years: 'The dolmen age through the Unification',
		refs: [],
		facts: [
			'Everything stands at true size, so the sizes argue: the Tomb of the General is 31.6 m a side in dressed granite, the Great King’s Tomb twice that; Hwangnam Daechong’s double mound runs some 120 m, and a dolmen beside them is a few metres of stone.',
			'Sort by kingdom or by kind: Goguryeo’s stepped stone pyramids, the square earth mounds over painted chambers, the round mounds of Silla and Gaya, the double and keyhole mounds, the dolmens, and Munmu’s rock in the sea.',
			'Each tomb is the whole site baked in Blender: the mound and its kerb, the stele, the offering table and lanterns, the gate, the hall and the pines. A tomb shows its plain mound until its site has loaded.'
		],
		eras: [{ year: 600, en: 'The tombs', ko: '무덤' }]
	},
	{
		id: 'materials',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'fictional',
			note: 'A working hall, not a museum of the past: every material the stage is made of, one ball each. The baked ones are cut from the Blender models’ own maps; the rest are the materials the hand-built relics share. Click a ball to see which models use it.'
		},
		en: 'Materials',
		ko: '재질',
		hall: { en: 'Materials', ko: '재질', no: 'VII' },
		place: 'Every surface of the stage side by side: metals, lacquer and paint, timber, stone and tile, silk and hemp, skin and hair',
		years: 'The whole chronicle',
		refs: [],
		facts: [
			'Each ball is one material. Those baked in Blender carry the colour and normal maps of the bake they come from, and the card lists every model that uses them.',
			'Sort by family (metal, paint, timber, stone, cloth, body) or by how each was made: baked in Blender, or built in code for the relics, crowns and swords.'
		],
		eras: [{ year: 600, en: 'Materials', ko: '재질' }]
	},
	{
		id: 'flowers',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'fictional',
			note: 'The blooms of the song of Hallakgungi, one of each, modelled from the chronicle’s own boards. The flowers are inventions on the song’s names; the song gives what each one does, not how it looks. Click a flower to bring it forward.'
		},
		en: 'Flowers',
		ko: '꽃',
		hall: { en: 'Flowers', ko: '꽃', no: 'II' },
		place: 'Open hall of the Western Field’s flowers, each in its own bed',
		years: 'Always in bloom',
		refs: [
			{ src: '/flower_bone.png', caption: 'Bone-Hone (뼈살이꽃)' },
			{ src: '/flower_flesh.png', caption: 'Flesh-Refresh (살살이꽃)' },
			{ src: '/flower_blood.png', caption: 'Blood-Flood (피살이꽃)' },
			{ src: '/flower_organ.png', caption: 'Internal-Vernal (오장육부살이꽃)' },
			{ src: '/flower_air.png', caption: 'Breath-Undeath (숨살이꽃)' },
			{ src: '/flower_soul.png', caption: 'Soul-Whole (혼살이꽃)' },
			{ src: '/flower_laughing.png', caption: 'Laughing-Baffling (웃음웃을꽃)' },
			{ src: '/flower_crying.png', caption: 'Crying-Dying (울음울꽃)' },
			{ src: '/flower_fighting.png', caption: 'Fighting-Inciting (싸움싸울꽃)' },
			{ src: '/flower_burning.png', caption: 'Burning-Yearning (불붙을꽃)' },
			{ src: '/flower_wealthy.png', caption: 'Wealthy-Healthy (부자될꽃)' },
			{ src: '/flower_good.png', caption: 'Kind-Mind (선심꽃)' },
			{ src: '/flower_evil.png', caption: 'Ruin-Human (수레멸망악심꽃)' }
		],
		facts: [
			'Fourteen flowers stand in three rows. At the back are the six that raise the dead, in the order they are laid on a body: bone, flesh, blood, organs, breath, soul. In the middle are the flowers Sara gives his son to use on the living: laughing, crying, fighting, burning, wealth, Kind-Mind, and Ruin-Human at the end of the row. At the front is Samsin’s Life Flower, which is a different thing: one bloom for one person.',
			'Each model is cut in code from its board. Look for the knee in Bone-Hone’s stem, the heart beating inside Internal-Vernal, the Tang coins in Wealthy-Healthy, and the side of the sunflower that is on fire. The Life Flower has no board yet, so it follows the wiki’s words: white petals blushed pink, and five leaves in the five colours.',
			'They are plants, so they move like plants. Every stem is a chain of joints with a spring and damping of its own, and every petal and leaf is a stiffer joint on top of that. The air pushes on them harder the faster it moves. Turn the Wind on and gusts cross the hall from the left: the stems lean, the heads nod late, and the petals flutter. A stand carried to the front swings its flower, and a flower turning on its stand feels the air it turns through.',
			'Effects are on their own switch. With it on, the fire, smoke, mist, falling blood, tears, sparks and glints come out of each flower and drift with the same wind that moves it.'
		],
		eras: [{ year: 600, en: 'The rows', ko: '꽃밭' }]
	},
	{
		id: 'underworld',
		ready: true,
		flag: 'underworld',
		group: 'realms',
		timeless: true,
		basis: { kind: 'fictional', note: 'A myth place: the entrance to Big Star’s court, built as a Korean temple-palace in the dark, after the Ten Kings paintings.' },
		en: 'The Gateway',
		ko: '명부',
		place: 'The way into the land of the dead — ten colossal kings over the road to Big Star’s court',
		years: 'Keeps its own time',
		refs: [{ src: '/pl_underworld.png', caption: 'Chronicle board — the land of the dead' }],
		facts: [
			'The Gateway is the door of Big Star’s realm: judgment, the ledger, and borders no living map admits. Dusk lies on pale ground. The river still glows.',
			'On the south bank the road fans into seventy-eight mouths. Guardian posts stand between them. Only Kangrim’s road turns back, through a red arrow gate, and joins the bridge.',
			'The Infinite Pond sits on an island where the western heavens step into the death realm. The weighing tree stands just before the Samdo. Just past the river is Yunchu Gate. The Samdo runs three ways: the Bridge (유교도) for the good, the Crossing (산수뢰) for the middling, the Depths (강심연) for the rest. On the near bank Taripa tears the clothes, and Hyuniong hangs them on the weighing tree.',
			'Past the one-pillar gate the road runs between the Ten Kings (시왕), five a side, each a colossus in his court’s colour, tablet out, bead-curtained crown, a gold mandorla behind the head. Yumla stands tallest. A brazier burns at every plinth.',
			'Inside the wall: the Ten Kings’ halls, the three-storey Hall of Judgment in black glaze and oxblood, Jijang’s ledger hall for those still waiting, the karma mirror and the scales.',
			'Look for the envoy’s rice table at the gate: three bowls and three pairs of straw shoes, laid out so the messengers go easy on whoever they came for.',
			'A navy valley lit from below by a lake that glows, and by lotus lanterns down every path. Yumla judges; Kangrim collects.'
		],
		eras: [{ year: 600, en: 'Big Star’s court', ko: '대별왕의 저승' }],
		light: 'night'
	},
	{
		id: 'skypalace',
		ready: true,
		flag: 'heaven',
		group: 'realms',
		timeless: true,
		basis: { kind: 'fictional', note: 'A myth place: the courts of the sky gods, each on its own floating isle.' },
		en: 'Sky Palace',
		ko: '하늘궁',
		place: 'The sky gods’ palaces on islands of rock above a sea of cloud, joined by sky bridges',
		years: 'After the flower wager',
		refs: [{ src: '/pl_western.png', caption: 'Chronicle board — the court in the sky' }],
		facts: [
			'Little Star won the living world by swapping flowers, and keeps his house above it in the clouds: a cloistered palace with a two-storey gate, corner pavilions and a two-storey hall on a stepped terrace, celadon tile over vermilion.',
			'His neighbours each keep their own isle and their own colours: Haemosu’s gold tile on crimson with the five-dragon chariot at the gate, Ibiga’s indigo and cloud-white, Samsin Halmi’s peach-pink inside a ring of birth flowers, and the Sky Lord’s white glaze and gilt, three storeys, above them all.',
			'Sky bridges join the isles in a ring and to the centre; the cloud sea lies below.'
		],
		eras: [{ year: 600, en: 'Little Star’s court', ko: '소별왕의 하늘궁' }],
		light: 'golden'
	},
	{
		id: 'threefold',
		ready: true,
		flag: 'west',
		group: 'realms',
		timeless: true,
		basis: { kind: 'fictional', note: 'A myth place: the end of the road west, after the Bari songs.' },
		en: 'Three Way Path',
		ko: '세갈래길',
		place: 'The end of the road west — twelve passes, three coloured waters, and the fork',
		years: 'For the living who walk west',
		refs: [],
		facts: [
			'The road west climbs twelve passes, a gate at each, the way the Jinogi gut builds twelve gates in the yard for the dead to walk under.',
			'Below the last pass run the three living waters: white, then yellow, then red against the fields. A plank bridge crosses each.',
			'Then the fork. Right is paradise, over cold pale ground to a white-and-gilt gate. Left is hell, into the forest to a black gate behind a red arrow gate. The middle runs through desert to the shore.',
			'On that shore Mujangsung keeps the western spring: a thatched hut, a stone-rimmed spring, water jars, a woodpile and a fire. Three years of each, and then marriage, before he gives it up. Past him, three thousand li of the Ocean of Life.'
		],
		eras: [{ year: 600, en: 'The road west', ko: '서쪽 길' }],
		light: 'golden'
	},
	{
		id: 'paektu',
		ready: true,
		flag: 'goguryeo',
		group: 'goguryeo',
		basis: { kind: 'mixed', note: 'The caldera, Heaven Lake and the ring of peaks are the mountain. The sandalwood on the south rim, and the chariot on the line down to it, are the chronicle’s.' },
		en: 'Mt. Taebek',
		ko: '태백산',
		place: 'The snow-crowned mountain — Heaven Lake in a ring of peaks, a sandalwood on the south rim, and a chariot coming down out of the sky',
		years: 'The roof of the north',
		refs: [{ src: '/pl_baekdu.png', caption: 'Chronicle board — Mount Taebek' }],
		facts: [
			'A volcanic massif, not a single cone. Heaven Lake sits in an oval caldera. The north rim is the high peak, and lesser mountains stand on the plateau all around it. Pines thin out below the snow and stop at the rim.',
			'One sandalwood stands on the south rim, a ring of stones at its roots. The fall camera looks down that line: a red chariot under a red parasol sits on it, nose toward the tree, and the shot rushes past the car onto the rim.'
		],
		eras: [{ year: 600, en: 'Mount Taebek', ko: '태백산' }],
		light: 'day'
	},
	{
		id: 'crowns',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'historical',
			note: 'An open museum hall. Every piece is modelled at true size from published measurements of the excavated originals, or from the chronicle’s own boards where no original survives. Click a piece to bring it forward.'
		},
		en: 'Relics',
		ko: '유물',
		hall: { en: 'Relics', ko: '유물', no: 'I' },
		place: 'Museum hall of crowns, caps, helmets, gold work, ritual bronze, clay and arms',
		years: 'Old Joseon through the Three Kingdoms',
		refs: [
			{ src: '/ref_crown_silla.jpg', caption: 'Silla: Cheonmachong gold crown (National Treasure 188)' },
			{ src: '/crown_baekje.jpeg', caption: 'Baekje: King Muryeong’s gold flame ornaments (National Treasure 154) on a black silk cap' },
			{ src: '/research/silla-cheonmachong-butterfly-ornament.jpg', caption: 'Silla: Cheonmachong butterfly cap ornament (Treasure 618)' },
			{ src: '/crown_baekje_noble.jpeg', caption: 'Baekje: Hanseong gilt-bronze openwork cap' },
			{ src: '/research/abroad-afrasiyab-envoys.jpg', caption: 'The envoys with feather caps at Afrasiyab, Samarkand' },
			{ src: '/hat_jougwan_types.png', caption: 'The jougwan feather cap and its types' },
			{ src: '/obj_crow_cap.png', caption: 'Buyeo: Haemosu’s crow-feather cap' },
			{ src: '/obj_chiljido.png', caption: 'Baekje: the Seven-Branched Sword, dated 369' },
			{ src: '/sw_bidam.png', caption: 'All Samhan: the ring-pommel sword' },
			{ src: '/obj_jumong_bow.png', caption: 'Goguryeo: Jumong’s horn bow' },
			{ src: '/obj_octogonal_bell.png', caption: 'Old Joseon: the eight-branched bronze bell' },
			{ src: '/obj_chunji_band.png', caption: 'Tamla: the Iron Headband of Chunji' },
			{ src: '/research/gaya-rider-horn-cup.webp', caption: 'Gaya: the horse-rider horn cup (National Treasure 275)' }
		],
		facts: [
			'Some ninety pieces stand at true size, so they can be compared. The Silla earrings are 8.7 cm and the eight-branched bell 12.3 cm; the Silla crown is 32.5 cm, the Baekje incense burner 61.8 cm and the Seven-Branched Sword 74.9 cm. Xue Rengui’s halberd is 2.34 m and stands taller than a man; the serpent spear is 2.83 m, and the great tree of a sodo is taller still.',
			'The hall has three shelves. A Relic (유물, vermilion 寶 seal) is one named thing of history or myth with its own page among the wiki’s relics: the Treasure Sword of Yushin, the Seven-Branched Sword, Jumong’s bow. An Item (소지품, indigo 持 seal) is a thing that belongs to one person of the story: Gyebek’s helmet and sword, the five swords of Yeon Gesomun, Bari’s hat. An Object (기물, no seal) is everything else: a find from a tomb, a thing from a painting or a record, a kind of cap or helmet many people wore. The Relics & items button sinks the objects under the floor.',
			'Each stand is white marble with a brass caption let into its front. The piece rests on a silk cushion in its nation’s colour: Silla blue, Baekje gold, Goguryeo red, Gaya purple, Buyeo white, Old Joseon teal, the three Han hemp brown, Tamla orange, Tang vermilion, Yamato plum. What all of Samhan shared, the ring-pommel sword, lies on black. What belongs to no kingdom but to the myths (Haemosu’s crow cap and dragon sword, Jumong’s bow, the Iron Headband of Chunji) lies on sky celadon.',
			'Sort the hall five ways: by category, by nation with the myths as a row of their own, by shelf (Relics, Items and Objects each in their own section), by person, where everything that is one person’s own stands together under their name with that person’s mannequin from the hall of dress at its head, or by fact, which parts what was dug up or written down from what is a real kind of thing given its owner by the chronicle, and from what the chronicle made up. In the museum view each group stands in its own rectangle of stone on one open floor, with no walls between, and some sections have their own stone. The swords have a section of their own, every blade standing point down beside its scabbard so they can be compared at a glance; the Sheaths switch puts each one in its scabbard. Helmets have a row to themselves: Silla’s riveted cone, Goguryeo’s wing plates swung up from the brow (red for Yeon Gesomun, silver for the guard, iron for the ranks) and Eulji Mundeok’s great horns, Baekje’s round bowl, Gaya’s tall cone, Tang’s spiked and gilt-ribbed bowl with its curled ear flaps, and Yamato’s prow over a flaring skirt of plate. Click any piece to bring its stand to the front; the camera goes to it, it lifts off its mount and turns, and the panel opens with what it is, what to look for, whose it is in the chronicle and what else its nation has in the hall. The arrow keys walk the hall, and Esc sets the piece down. The camera stays inside the room.',
			'Tang’s banner generals’ arms are all the chronicle’s invention; their swords stand with the swords and the rest with the other weapons. Taizong’s Four Dragons carry the Four Great Weapons (四大兵器) of the later Chinese tradition, each in its dragon’s colour and worked with gold dragons, and no Chinese sword in the hall ends in a ring, only a gilt cloud: the White Dragon the spear, the Red Dragon the sabre, the Black Dragon the straight sword, the Blue Dragon the staff. Gaozong’s Four Beasts carry arms out of the Romance of the Three Kingdoms: the White Tiger an iron mace, the Red Fowl Liu Bei’s paired swords, the Blue Dragon Guan Yu’s crescent blade, the Black Tortoise Zhang Fei’s serpent spear. With Xue Rengui’s halberd, which the storytellers give Lü Bu, the four generals who win the war carry the arms of the three sworn brothers and of the man they fought.',
			'The row called Sodo is the south before the kingdoms: Mahan, Jinhan and Byeonhan, as one chapter of the Chinese Records of the Three Kingdoms describes them. The great tree of a sodo with its bells and drum follows that record, and its two birds follow a bronze found at Daejeon. The pole-top bells are the gear of the one who served Heaven, whom the record calls the Cheongun (天君). The duck vessel, the bundle of iron plates that was their money and the beads they prized over gold are after finds from the graves. Beside the Gaya cups stands the horse-rider horn cup (National Treasure 275), an armoured rider on an armoured horse in fired clay.',
			'Gold is modelled as beaten sheet: fully metallic, faintly hammered, with wear in the hollows. Feathers are cut-out vanes on a quill, and the silk is a satin weave with a damask figure. Cast bronze carries its own chased relief and green patina, and pierced sheets are cut through. Flat pieces stand on a brass rail with nothing behind them. Turn the Wind on and it crosses the hall one way, in gusts: spangles, feathers, the futou’s tails and the cloth hems move with it.',
			'The Seven-Branched Sword keeps the measured outline of the blade at Isonokami Shrine, six branches leaving the blade in turn and gold characters on both faces (34 on the front, 27 on the back), but is shown as it was made in 369: bright iron, with the black lacquer hilt the chronicle gives it. The blade at the shrine has no hilt and is rusted dark.',
			'Every ring pommel is sculpted, not drawn: the three-legged crow, the phoenix, the dragon, the heavenly horse, the lotus and Gaya’s twin fish each stand in the round inside a ring of two rolled rims with beads between. The three-ring sword carries its single ring outermost and the pair against the grip.',
			'Whatever is worn or carried in the hall of armour and dress is one of these pieces, the same model and not a copy: the crown on Queen Sunduk, the crow cap and dragon sword on Haemosu, the twelve-string crown on Emperor Taizong, the five swords on Yeon Gesomun’s back. Each figure’s panel there links back to its pieces here.',
			'Baekje ranks can be read off the caps. The king’s black silk cap carried gold flowers. Officials of the sixth rank and above wore a silver flower; the one shown has five buds, the most. Before Sabi, the Hanseong kings sent peaked gilt-bronze openwork caps to the chiefs who held the provinces, and Geunchogo’s crown is made after them.'
		],
		eras: [{ year: 500, en: 'Crowns, caps & relics', ko: '관·관모·유물' }],
		credit: 'Measures: Gyeongju National Museum (National Treasures 188 and 189, Treasures 617 and 618); Gongju National Museum (National Treasure 154); Buyeo National Museum (Neungsan-ri silver cap ornament, 20.3 cm); Leeum Museum of Art (National Treasure 138); Isonokami Shrine (Seven-Branched Sword, 74.9 cm); National Museum of Korea (National Treasures 143 and 146); Gyeongju National Museum (National Treasure 275, horse-rider horn cup, 23.2 cm). The account of the Han: Records of the Three Kingdoms 30 (三國志 魏書 東夷傳).'
	},
	{
		id: 'attire',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'mixed',
			note: 'An open hall of mannequins at true height. The types follow tomb murals, clay figures, excavated armour and the dress notices in the Chinese and Korean histories; the named characters wear the chronicle’s own designs, and each caption says which is which. Click a figure to bring it forward.'
		},
		en: 'Objects',
		ko: '기물',
		hall: { en: 'Objects', ko: '기물', no: 'III' },
		place: 'Open museum hall of dress and armour on mannequins, by nation and by character',
		years: 'Old Joseon through the Three Kingdoms',
		refs: [
			{ src: '/ref_hanbok_goguryeo.png', caption: 'Goguryeo dress by rank and trade' },
			{ src: '/ref_hanbok_silla.png', caption: 'Silla dress before and after 649' },
			{ src: '/ref_hanbok_baekje_gaya.png', caption: 'Baekje and Gaya dress' },
			{ src: '/ref_armor.png', caption: 'Armour of Gaya, Silla, Baekje and Goguryeo' },
			{ src: '/ref_gaemamusa.png', caption: 'Goguryeo: the armoured horseman' },
			{ src: '/research/goguryeo-susan-ri-lady.jpg', caption: 'Goguryeo: the lady of the Susan-ri mural' },
			{ src: '/research/goguryeo-muyongchong-hunting.jpg', caption: 'Goguryeo: the Muyongchong hunt' },
			{ src: '/research/gaya-iron-armor-helmet.jpg', caption: 'Gaya: plate cuirass and helmet' },
			{ src: '/research/still-baekje-lacquer.jpg', caption: 'Baekje: the lacquered armour of 645' },
			{ src: '/research/silla-yonggang-dong-attendant.jpg', caption: 'Silla: clay official in Tang dress, Yonggang-dong' },
			{ src: '/research/abroad-yongtai-court-ladies.jpg', caption: 'Tang: court ladies, tomb of Princess Yongtai' },
			{ src: '/research/abroad-takamatsuzuka-women.jpg', caption: 'Yamato: the women of Takamatsuzuka' }
		],
		facts: [
			'A hundred and forty-four figures stand at true height, from Kim Alji, the boy out of the gold box, at 1.02 m to Seolmundae Halmang, the giant grandmother of Jeju, at 2.10 m. Each stands on a modelled human body, a man’s, a woman’s, a boy’s or a girl’s, at MakeHuman’s own body for that height (the hall of bodies shows them bare), and the body is built for the person: the old and the young are shorter and slighter, Queen Sunduk is a small woman, women stand shorter than men, the generals are broad, and Habek, the Dragon King and the Rabbit King are larger than anyone. Skin, hair and eyes follow the character where the chronicle says anything: the dead are ashen, the fury of fire has white eyes, Gusamsin green ones. The clothes are measured from the body and cut round it in layers the way they go on: trousers or skirt, the coat with its collar band, the belt, armour laced over that, a monk’s kasaya over the left shoulder, and the cap, crown or helmet last. After they are cut, every piece is checked against the body and let out wherever it would pass through it. Court dress stands with the hands joined before the belt; soldiers and travellers stand with their arms down.',
			'Nothing on a head or in a hand is modelled twice. Every crown, cap, helmet, sword, bow and halberd that is a relic is the piece from the hall of crowns and relics, and the panel of each figure links to it: Haemosu wears the crow-feather cap and carries the dragon sword at his belt, Kim Yushin the Treasure Sword, King Gunchogo holds the Seven-Branched Sword, and the Heaven–Earth King wears the iron band on his brow.',
			'Emperor Taizong stands twice: in the ochre-yellow robe and soft cap of every day, the colour no one else may wear, and in the gunmian of the Tang statute, the black robe and crimson skirt carrying the Twelve Ornaments under a crown of twelve bead strings. Wu Zetian stands as she was before she was empress, a consort of the second rank, red within and green over, with eight gold flower plaques in her hair. Gaozong, Taizong’s son, wears the same everyday robe a shade more orange. Across the sea stand the sovereigns of Yamato in the story: Prince Naka no Ōe, later Tenji, in the orange of his princely years and the small black cap of the Asuka court, Kōtoku, and Empress Saimei, who died in 661 at Tsukushi sending the fleet for Baekje. Her captains stand with them: Echi no Takutsu, his hair looped at the ears, who fell at Baekgang in 663, and the bearded Abe no Hirafu in his red cape, who had sailed against the Emishi in the north. Beyond the court stand two peoples Yamato fought and ruled: the Hayato of southern Kyushu with the scroll shields that were found at the Heijō palace, and an Emishi hunter of the north.',
			'Envoys stand as the scrolls painted them. The Tang scroll of envoys sets Silla, Baekje and Goguryeo side by side: Silla’s man with long loose hair under a small black cap, Baekje’s in green banded red, Goguryeo’s in red with two feathers in his cap. The Liang scroll adds the barefoot envoy of Wa. The Samarkand mural’s two men with feathered caps and ring swords are usually read as Goguryeo’s and sometimes as Silla’s, so they stand in the row of Other, with the man of Old Joseon and the chronicle’s Tibetan and Persian envoys, who talk to Kim Chunchu in Chang’an in 648: the figures no one kingdom can claim.',
			'Buyeo, Tamla and Gaya share a row: Gaya’s plate armour and Kim Muryuk; King Gumwa in red brocade and sable, as the record says Buyeo’s great men dressed abroad, his sons Deso in blue and Galsa in green, Lady Ye; the man of Juho in leather, an island woman in persimmon-dyed garot, and the Tamla shaman with her drum. Behind them stands the North, each people known by its hair: the Malgal chief in white fur and his warrior, whom the chronicle draws like their Khitan neighbours, the head shaved but for a plait at each temple; the Sushen hunter in pigskin with a spear of stone, as the Records of the Three Kingdoms describe the Yilou, and the long queue of the Jurchen who came of them; and the Khitan chief in his white fur cap beside a warrior shaved but for two plaits at the temples.',
			'Monks wear the kasaya, the patched outer robe, over the left shoulder: Wonhyo in red with his staff, Uisang in green under a blue kasaya, King Jinheung as the monk Beopun, and Dochim, who raised Baekje again in 660. The Goguryeo state shaman stands veiled in white with fan and bells.',
			'The gods stand by realm, four rows of them, and the realms have colours. The Sky wears white, and whatever colour a god of the Sky adds is laid over it: the Heaven–Earth King beside the Lady of Wisdom, Hwanung beside the Bear Woman, Haemosu in white and gold with one shoulder and his breast bare under the crow-feather cap, Gaya’s sky god Ibiga in soft blue-violet worn open over white, Samsin, the grandmother of births, in blue and red with white at the collar, the cuffs and the hem, and the Three Divine Warriors, each in a white robe with an open sleeveless coat of one colour over it, gold for lightning, blue for thunder, red for fire. The Founders stand in the order of their kingdoms: Dangun, Jumong and Sosuno, her son Biryu and Onjo, Hyukgose and Lady Alyoung, Suro and Heo Hwangok, and the three divine men of Tamla in orange, yellow and red with Seolmundae Halmang, who made their island, in a yellow jacket over an orange skirt. The Living World and the Founders are every colour, all round, with Dangun alone in white. Its gods stand with their own: Sobyul in his twin’s robe turned crimson and gold beside the rich man Sumyung in wine red; Habek in aquamarine with his three daughters, Yuhwa in river blue, Hwonhwa in violet and Wihwa in violet pink; the three mountain goddesses, each jacket a paler shade of her skirt; the Dragon King and the Rabbit King; and the goddess of Mount Gaya. A border round a god’s stand is the colour of the nation the god belongs to: the Buyeo of Habek’s house in white, Silla’s mountains and sea in blue, Gaya’s mountain in purple. The Land of the Dead and the Flower Field wear black: Daebyul and Yumla with the two messengers, Kangrim with a black band over his eyes and Haewonmek with a black cloth over his mouth; Princess Bari; Gusamsin, the most beautiful of the dead; the old pair at the river; and, in a corner of their own, the Western Flower Field: Mujangsung, whose tattooed left arm is bare and whose one sleeve and sash are green, Sara in turquoise beside his son Hallakgungi in the field’s green. No record describes how any of them dressed, so their dress is the chronicle’s, and each caption says so. In every row the chronicle’s present stands first, the most important nearest the banner, kin and company side by side, then its flashbacks, then the types.',
			'The common cut of all Samhan is a jacket or long coat closed across the front with a band of a second colour at collar, cuff and hem, over wide trousers for men and a pleated skirt for women. The murals show it closing to the left as often as to the right. Rank shows in the colour, the width of the sleeve and what is on the head.',
			'Colour is rank. Silla’s law of 520: purple for ranks one to five, crimson six to nine, blue ten and eleven, yellow below. Baekje: purple with a silver flower for the first six ranks, crimson for seven to eleven, blue for twelve to sixteen. Goguryeo: a blue gauze cap for the highest, crimson next, two feathers in it. Tang: purple, crimson, green, blue.',
			'Silla changes its dress inside the story. The men put on the Tang round-collared coat and futou in 649, a year after Kim Chunchu’s embassy; the women follow by royal order in 664. Both are here beside the older dress.',
			'Armour is of two kinds. Lamellar is hundreds of small plates, round at the head and square at the foot, laced in rows with each row hanging outside the one above; long plates draw it in at the waist and a skirt of plates flares below. Here every plate is its own piece of metal, lapped on its neighbour; come close and the rows have edges. Goguryeo’s horsemen wear it from collar to ankle, and Silla, Baekje, Tang and Yamato all wear versions of it. Goguryeo’s soldiers in the murals mostly wear a peaked helmet with a red wing at each temple, and a neck guard of long upright plates standing round the neck and tied at the throat (경갑); the horned helmet is rarer, and here only King Gwanggeto wears it. Plate is a rigid shell of long riveted strips, and it is Gaya’s. Baekje’s armour from Gongsanseong is lamellar in lacquered hide, dated 645 in red characters on the plates.',
			'A vermilion 人 seal on a caption marks a named person of the chronicle wearing the chronicle’s own design; captions without a seal are types reconstructed from murals, finds and the histories. Sort by category, by nation, by gender, or with the characters apart from the types, or show the characters alone; a tall banner at the end of each row names it, with a band of colour for each nation in the row and the number of figures standing there. By nation, each family stands together in its row with its name on a plaque before it: the royal Kim of Surabol from Jinpyung to Munmu, the Kim of Gaya with Yushin and his sister Munhee, the Buyeo, the Go, the Yeon, the houses of Li and of Yamato. Type a name in Find to bring anyone forward.',
			'Turn the Wind on: hems, great sleeves, sash ends, headbands, capes, shawls and helmet plumes move, all one way. Yeon Gesomun carries his five swords fanned across his back; walk round him.'
		],
		eras: [{ year: 600, en: 'Armour & dress', ko: '갑옷·복식' }],
		credit: 'Sources: Samguk Sagi (Treatise on Dress; annals of Jindeok 3 and Munmu 4); Samguk Yusa 1–2; Book of Zhou 49; Book of Sui 81; Old Book of Tang 45 (carriages and dress), 83 and 199; Tang Huiyao 31; Records of the Three Kingdoms 30; Book of Jin 97; Tang Liu Dian 16; Nihon Shoki 7, 22 and 26–27; Yi Gyubo, Lay of King Dongmyeong. Murals: Anak 3, Deokheung-ri, Muyongchong, Ssangyeongchong, Susan-ri; Qianling tombs; Takamatsuzuka. Finds: Jjoksaem C10 and Yonggang-dong (Gyeongju), the Hayato shields of the Heijō palace (Nara), Gongsanseong (Gongju), Toerae-ri and Yangdong-ri (Gimhae), Jisan-dong 32 (Goryeong), the Ōta haniwa warrior (Tokyo National Museum). Body forms: MakeHuman (CC0), made with MPFB in Blender and reshaped for each figure.'
	},
	{
		id: 'bodies',
		ready: true,
		flag: 'gallery',
		group: 'halls',
		timeless: true,
		basis: {
			kind: 'fictional',
			note: 'The bodies under the clothes of the hall of dress, shown bare: a man, a woman, a boy and a girl from MakeHuman, a present-day open model of the human figure, set to its East Asian measure, with their builds, a range of skins, the same bodies made again as the seven other peoples of the story’s ten (a Turk, a Tibetan, a man of the southern seas, an Indian, an Arab, a Persian and a Westerner), and the cuts of eye and of face a figure may be given. They are a tool for cutting clothes on, not a reconstruction: nothing here claims how tall, how built or what colour the people of the Three Kingdoms or their neighbours were. Click a figure to bring it forward.'
		},
		en: 'Bodies',
		ko: '몸',
		hall: { en: 'Bodies', ko: '몸', no: 'V' },
		place: 'Open hall of the four bare bodies every dressed figure stands on: their heights, poses, builds and skins, seven other peoples, cuts of eye and face, nineteen heads of hair and expressions as busts, and a trial of a painted look',
		years: 'A present-day model',
		refs: [],
		facts: [
			'Four bodies stand at the back: a man and a woman of twenty-five, a boy and a girl of ten. Every dressed figure in the hall of dress stands on one of them. They are MakeHuman’s, made with its broad measures (sex, age, muscle, weight, proportion, height) and none of its fine body shapes; only the face is taken further. They share one mesh of 13,774 points and one skeleton.',
			'Height is MakeHuman’s own. Each body comes with MakeHuman’s shortest and tallest of itself, and a figure of any height between is the blend of the two that MakeHuman would make, in the mesh and in the joints of the skeleton. A tall body is longer in the leg and smaller in the head against its height; a short one is the other way. The row of heights shows each body from one end of the measure to the other. Past either end there is no more of the measure: the two figures of the hall of dress taller than MakeHuman’s tallest are that body made larger.',
			'A figure’s clothes are still cut at one size. Each body is brought to 1.72 m to be measured and dressed, and the finished figure is then set to its own height, so the body that comes out is MakeHuman’s at that height. What is worn on the head is sized to the head: a child’s head is wider against its body than a grown man’s, and a cap made for one would not sit on the other.',
			'They are rigged. The skeleton is MakeHuman’s game skeleton: 53 bones, a pelvis, three joints of spine, neck and head, collarbone, upper arm, forearm and hand each side with three joints to every finger, thigh, calf, foot and toes. The row of poses turns those bones: walking, kneeling, drawing a bow, a guard, a bow, both arms raised, running, waving. In the halls the poses are held still; the skin follows the bones by its weights and is then fixed. The same skeleton, bone for bone, is the one Hallakgungi moves on in the Characters hall.',
			'The builds are MakeHuman’s too, and they stand as two rows from thin to heavy: for a man skinny, average, fit, heroic, mighty, soft, large and stout, then old and young; for a woman skinny, average, fit, heroic, curvy, a mother’s build, soft, large and stout, then old and young. Each is the same man or woman made again with other measures of muscle, weight and age (the curvy and the mother’s with the breast measure too), kept in the body’s file as a shape the body moves to, with that body’s own joints. Three are not shapes of their own but part of the way along one: fit is six tenths of the heroic change, soft four tenths of the stout, and mighty goes half as far again past the heroic, beyond MakeHuman’s own most muscle. The heavy ones are carried past MakeHuman as well: its heaviest body is solid and not round, so the stout build takes its change seven tenths further and the large build a third. The file holds each build at the middle height only; on a taller or shorter figure the change is made larger or smaller with the body, which is close to what MakeHuman would make and not exactly it. The children have no builds.',
			'Flat skin hides muscle, so a body’s trunk takes a second shade where a drawing would put one: under a surface that faces down (the chest of a strong man, a breast), and in the hollows between muscles, which are found by smoothing the trunk over a few centimetres and marking where the skin lies under the smoothed one. A thin body shows a breastbone and a navel; a mighty one its chest, the line down its belly and the muscles beside it. Nothing is drawn by hand, and the arms, legs and face take no such shade.',
			'Four Korean skins stand in a row, on a man and on a woman: fair, average, tanned and sun-dark. No record says what colour the people of the Three Kingdoms were; the four are the present-day range, there so a court lady can be told from a soldier after a summer in the field. Any figure in the hall of dress can be given one.',
			'The story counts ten peoples. Three of them, Samhan, Hwa and Wa, share the one body and face here, and the other seven each have a man and a woman, standing from the nearest neighbour to the far west: a Turk of the steppe (the Göktürks of the sixth and seventh centuries, on the Mongolian steppe, not the people of present-day Turkey: drawn between a Korean and a Westerner, with a nose a little larger), a Tibetan, a man of the southern seas, an Indian, an Arab, a Persian and a Westerner. Three have a shape of their own: an Indian (the Samguk Yusa brings Queen Heo Hwangok from Ayuta, which tradition places in India), a Persian (a Sasanian envoy is in the cast, and western glass lies in Silla’s tombs) and a Westerner (the Tang knew the Eastern Roman empire as Fulin, and a mural of 706 in the tomb of the Tang prince Li Xian shows an envoy scholars read as one beside a man of Silla). MakeHuman has only three broad measures of a people, East Asian, European and African, so each of those three is a mix we chose with its own face in place of the Korean one, and the drawn face is measured on that body. The other four are part of the way along those shapes (the Turk four tenths of the way to the Westerner, the Arab between the Persian and the Indian, the man of the southern seas four tenths of the way to the Indian, the Tibetan a little toward the Westerner), each with a cut of nose and a drawing of its own. They are drawn to be told at a glance: the Persian by a large hooked nose, deep-set eyes with a fold in the lid and a long head; the Westerner by the long head again, a long straight nose, a brown brow, a grey-blue eye and a skin pinker than any Korean one; the Indian by a straight full nose, a fuller lip and an eye lined all round. A high nose shows from the front as a drawing shows it, by the shaded plane of its far side and the line under its tip, and from the side by an outline that runs the whole nose. Nose and long head are carried a little past life for the Persian and the Westerner, as a drawing does. They are approximations to cut clothes on, in one middle skin each of a wide range, and no measurement of anyone. A people and a build can be taken together.',
			'From the side a face is cut as a drawing cuts it. The modelled nose, with its wings and nostrils, is melted away with the rest of the face, and a wedge is cut in its place: one ridge from between the eyes out to a point, two flat sides, a short plane back under the tip; a little of the lips and the chin is put back on the face’s middle line. The eyes, made so large, would stand out of the head and show on its outline; they are set back into it as they are grown. The Korean nose is small, scooped and a little upturned.',
			'One face can be told from the next by its cut of eye and of face. Four cuts of eye stand in a row: the fox’s (Hallakgungi’s: long and narrow, the lower edge nearly straight, the upper an arch, the outer corner lifted), round, sleepy and the hawk’s. Each is the plain eye with its lids turned about the eyeball. Four cuts of face stand beside them: round, long, square and sharp, each MakeHuman’s own shape of the head and chin. They are ours, a drawing’s shorthand for a temper, and say nothing of anyone’s real face.',
			'The peoples, the cuts of eye and face and the expressions stand as busts: head and shoulders, cut in a curve across the chest as the author’s concept art cuts its portraits, 1.7 times life on a turned socle, so a face can be read from the floor. A bust is the same body with what lies under the cut left out.',
			'Each people is marked by more than the shape of its face, as a drawing marks it: a man’s beard or moustache laid on as one flat shape (a drooping moustache for the Turk, an upturned one for the Indian, full beards for the Arab, the Persian and the Westerner), a red mark on an Indian brow, the red-painted face of Tibet, and skins set further apart. Each bust’s own note says which of these is record and which is ours; most are ours.',
			'Twenty-five heads of hair stand as busts in a plain white collar, in four rows by nation, each with a sign a reader should know it by from across a courtyard. The Samhan: a tall bare topknot bound at its foot with white cloth, a boy’s or a girl’s braid, a wife’s braid wound round the head or a knot on the nape with a binyeo through it; no rings. Tang: a fuller knot never tied with cloth, under a small crown with a pin through it or hidden under the black futou; children in twin knots and twin loops; ladies in high knots and standing rings, and a consort’s rank counted in gold flower plaques. Yamato: a loop bound at each ear, a small lacquered cap, a lady’s hair let down. The north: shaven heads with a braid or temple locks, and the Turks’ curtain of plaits. Each note says whether it rests on a record, on writing about the murals, or on us.',
			'The hair is lit as hair is in film and games: a hair shines along its own length, so the light lies in bands across the strands, a narrow white one and a broad one in the hair’s colour, broken up lock by lock. Knots are the hair twisted into a rope and wound; braids and locks grow from the scalp and lie on the neck and the back; a few locks a comb never catches hang before the ear and at the nape; and whatever hangs moves in the hall’s wind, more toward its end. It is still a combed surface with a strand picture on it, not single hairs. The same busts are the pictures of the wiki’s entries on hair.',
			'Six expressions stand as busts, a man and a woman each: calm, a smile, laughter, anger, sorrow and surprise. Each is lids turned about the eyeball, brows set and a mouth drawn, and nothing under the skin moves.',
			'A last row is a trial of a second look, after the Hallakgungi that Rodin made from the story’s own stills: no ink, skin shaded softly from the light through a warm band into terracotta, and the features brushed on, with a brown eye and a closed smile. It is the same body, profile and skeleton as the drawn look, and it is ours. It has the Rodin’s colours and softness and not its sculpted face or hair; the hair and the clothes are not painted yet. Any hall opened with ?look=painted in its address shows every figure this way.',
			'The faces are drawn, not likenesses, and the look is the author’s own concept art for the comic, in the manner of a shonen manga: ours, and no record of any face. Four things make it. The shape is MakeHuman’s, moved with its own face measures toward a Korean head: a skull short from front to back and flat behind, a full upright forehead with no ridge over the eyes, high broad cheekbones, a short nose with a low bridge and a rounded tip; then large open eyes, a small mouth, a broad square jaw for a man and a pointed oval for a woman or a child. Then the face is made simple, as a drawing is: the nose, the modelling of the lips and the hollows of the sockets are melted into one smooth surface, each eye is made larger still, lids and lashes with it, and a drawing’s profile is cut into it. The skin is paint: one flat peach after the concept art, one warmer tone where the form turns away, no shadow cast on it, and it keeps that colour whatever the hall’s light. Round every body runs an inked outline. The rest is ink laid on the head from the front: a man’s brow is a heavy black wedge standing on the eye, low beside the nose and climbing outward, and it cuts the top of his eye straight across; a woman’s is a thin arch over a heavy lash line with a flick; the nose is one bold angular stroke down its side and hooked under the tip, since so low a nose would not show from the front without it; the mouth is one line. The eyes are one picture drawn on that face’s own openings: clean white, and a tall dark oval hung from the upper lid with a paler crescent below and one small catchlight. Three earlier tries are worth knowing. Lines over a head modelled true to life read as a likeness gone wrong; large round eyes with a wide pupil on a child’s head read as a doll; and long narrow eyes on softly lit skin, after the painted stills, were still not the fun of a drawing. The dressed figures in the hall of dress wear the same faces, their brows in the colour of their hair. What it is not: only the skin is drawn, so the hair is still a plain lit cap and the clothes are lit like the hall; a man’s face and a woman’s are each one face unless a figure is given another cut of eye or of face, and no character’s own features are drawn yet; and the paint does not darken at night as a lit thing would.'
		],
		eras: [{ year: 600, en: 'The four bodies', ko: '네 몸' }],
		credit: 'Body forms: MakeHuman (CC0), made with MPFB in Blender (scripts/blender/make-hall-human.py).'
	},
	{
		id: 'hallakgungi',
		ready: true,
		flag: 'flowers',
		group: 'cast',
		timeless: true,
		studio: true,
		basis: {
			kind: 'fictional',
			note: 'A character model of a god in the chronicle. The figure is a sculpt Heewon made from the chronicle’s own sheet with an image-to-3D tool, then rigged for the stage: the red flowers and the hairpin were cut from it, its sculpted-shut eyes painted over with open ones, and a skeleton bound under it. The painted face, the moves, the dress and the basket of flowers are all the chronicle’s invention; no record says how a god of the flower field looked or dressed. The sheet is the first board below; turn the model to compare.'
		},
		hall: { en: 'Characters', ko: '인물', no: 'IV' },
		en: 'Hallakgungi',
		ko: '할락궁이',
		place: 'The Gardener of the Western Flower Field, always young',
		years: 'God · the Western Flower Field',
		refs: [
			{ src: '/ch_gardener.png', caption: 'The canon sheet the model follows' },
			{ src: '/temp/tr-comic-hallak-laugh.jpg', caption: 'In the flower field' },
			{ src: '/temp/worm-hallak.jpg', caption: 'The basket and a flower from the rows' }
		],
		facts: [
			'An oval Korean face, fair and softly shaded, dark brown eyes and a small smile. Black hair in a small topknot under a black cloth headband, loose strands at the temples. He is about fifteen and 1.60 m tall.',
			'A sage-green po over a white inner collar, a dark teal git and goreum, dark trousers bound above the ankle, and straw shoes. On his back is the gardener’s basket, the relic of his office: a 구덕, the low oval bamboo basket of Jeju, slung on a braided rope, since the song of Hallakgungi (이공본풀이) is a Jeju song. In it are the flowers of the Western Field from the Flowers hall. The 구덕 itself stands in the Relics hall among the things of daily life.',
			'Seven figures of him stand in a row, so the ways of building him can be compared; the Compare view shows them all. In the middle is Heewon’s sculpt (made from the chronicle’s sheet with the image-to-3D tool Rodin), cut into layers and rigged. On its left is the sculpt as Rodin made it, uncut and unrigged, in its own painted colours: the measure the others are made to. On its right is the first figure built for the stage, a MakeHuman body with hair and cloth cut in code. Beyond those stand the tailored figures, two on each side. The moves, faces and dress buttons work the five that share his skeleton: the middle one and the four tailored ones.',
			'Ten faces can be chosen below the view (calm, smile, laugh, wink, shy, surprised, sad, crying, angry, asleep). On the sculpt’s head the face is painted and repainted; on the MakeHuman head it is set from expression units, and the eyes turn on bones of their own. He blinks, and looks at the camera.',
			'He stands on a skeleton with the bone names animation tools expect (pelvis, spine, clavicle, upperarm, lowerarm, hand, thigh, calf, foot). Eleven moves can be chosen, each a loop or a pose he eases into. Standing, talking, walking, a stately walk, running and dancing are clips from Quaternius’s Universal Animation Library (CC0), fitted to his skeleton; the wave, the bow, the jump, kneeling and kneeling to plant a flower were made by hand. The run is held a little nearer the body than the library’s. Set down lays the basket on the ground with the flower in it and frees his right arm; Pick up puts them back.',
			'The middle figure is the sculpt dressed in layers, each a mesh of its own on the one skeleton: a body in white underwear (속바지), the sculpt’s head, a white inner robe (속포), the teal trousers, the green po, the boots and a black cloth headband. The robes are the sculpt’s own surface cut apart by colour, so they keep its look, and they are torn where the basket and the arms hid the cloth from the tool that made it. The Dress buttons beside the faces take the layers off: Dressed, Inner robe, Underwear.',
			'The two tailored figures are made the other way round, the way a studio builds a character. The public-domain MakeHuman body (CC0), a Korean boy of fifteen at the sculpt’s height, stands with his arms out, and each garment is cut for him as a clean sheet: the po with its crossed git, white 동정 and sash, an inner robe with long sleeves and black cuffs, and trousers gathered into the boots. The cloth carries a plain-weave texture and is bound to the bones under it, and the skirt swings from the thighs. The one at the left end wears the sculpt’s head and painted face on a neck of its own; the one at the right end wears the MakeHuman head. Both have five jointed fingers: the hands rest a little curled, and the right closes round the flower he carries.',
			'The figure at the far left wears the same garments and the sculpt’s head on another body: Quaternius’s Universal Base Character (public domain, CC0), a stylized game body with its own hands, moved onto his skeleton bone by bone, stretched to his limbs’ lengths and thinned to his girth, its painted shorts turned white as his underwear. Its robe falls straighter than the MakeHuman one’s. The free kit has only grown, heroically muscled bodies, so under the clothes he is a man’s build made slight, not a boy of fifteen; the kit’s teen bodies are in its paid edition.',
			'The figure at the far right wears them on the body of the hall of bodies: MakeHuman’s grown man as that hall makes him young (about sixteen), brought to 1.60 m, with the joints MakeHuman gives that height. It is the slightest of the bodies here and the only one built as a boy of his age, and its white underwear is painted on the skin with a soft edge. Its head and face stay the sculpt’s: the hall’s drawn and painted faces are made for figures that stand still, and are not yet carried on a moving one.'
		],
		eras: [{ year: 600, en: 'The Gardener', ko: '꽃감관' }],
		light: 'day'
	}
];

/** Old site ids that now open an era of a merged site. `view` is the camera to frame. */
export const SITE_ALIASES: Record<string, { site: StageSiteId; year: number; view?: string }> = {
	buyeofort: { site: 'buyeo', year: 640 },
	hansung: { site: 'wirye', year: 640 },
	nakrang: { site: 'pyongyang', year: 32 },
	seventyeight: { site: 'underworld', year: 600, view: 'roads' }
};
