/**
 * The five courts of the age at a great audience: who sits where, and in what colour.
 * Drawn by `components/diagrams/CourtLayout.svelte` and explained in
 * `docs/brain/world/court-colours.md`, which quotes the sources line by line.
 *
 * Every row carries a `tag`: `R` the record says it (the colour, the rank), `L` a reading
 * (a reconstruction scholars make, or the usual reading of a thin text), `I` the chronicle's
 * own invention (Heewon's choices for what the record leaves out, and all seating, which no
 * Samhan source describes).
 */

export type Tag = 'R' | 'L' | 'I';

export type CourtSeat = {
	en: string;
	ko: string;
	/** The robe. */
	color: string;
	/** A second colour shown on the seat: the white overcoat, the trousers, the cap. */
	over?: string;
	/** Several colours in stripes (Goguryeo's five-coloured king). */
	stripes?: string[];
	note: string;
	tag: Tag;
};

export type CourtRow = CourtSeat & { count: number };

export type Court = {
	id: 'silla' | 'baekje' | 'goguryeo' | 'tang' | 'yamato';
	en: string;
	ko: string;
	hall: { en: string; ko: string; han: string; note: string; tag: Tag };
	ruler: CourtSeat;
	/** The seat beside the throne: an heir, or the first minister. */
	second?: CourtSeat;
	/** A gate between the throne hall and the officials' yard (Yamato's inner gate). */
	gate?: { en: string; ko: string };
	sides: { east: string; west: string; tag: Tag };
	rows: CourtRow[];
	south?: CourtSeat;
	record: string[];
	reading: string[];
	invention: string[];
};

const PURPLE = '#5b2a86';
const DEEP_PURPLE = '#3d1e5c';
const SCARLET = '#b3282d';
const BLUE = '#1f4e8c';
const YELLOW = '#d4a017';
const GREEN = '#2e7d4f';
const WHITE = '#f3efe6';

export const COURTS: Court[] = [
	{
		id: 'silla',
		en: 'Silla',
		ko: '신라',
		hall: {
			en: 'Joweon Hall, Wolseong',
			ko: '조원전',
			han: '朝元殿',
			note: 'New Year audience. In 651 Queen Jindeok first receives the officials’ New Year greetings here (Samguk Sagi).',
			tag: 'R'
		},
		ruler: { en: 'The king', ko: '왕', color: '#c8102e', note: 'Red', tag: 'I' },
		second: { en: 'High Councillor', ko: '상대등', color: DEEP_PURPLE, over: WHITE, note: 'Deep purple, white overcoat', tag: 'I' },
		sides: { east: 'Civil', west: 'Military', tag: 'I' },
		rows: [
			{ en: 'Harmony Council', ko: '화백 · 대등', color: DEEP_PURPLE, over: WHITE, count: 3, note: 'deep purple under a white overcoat', tag: 'I' },
			{ en: 'Ranks 1–5 · True Bone only', ko: '이벌찬–대아찬 · 진골', color: PURPLE, count: 4, note: 'purple (紫衣); brocade caps for 2–3, scarlet caps for 4–5', tag: 'R' },
			{ en: 'Ranks 6–9 · Head Rank Six at most', ko: '아찬–급찬 · 6두품', color: SCARLET, count: 5, note: 'scarlet (緋衣) and ivory tablets (牙笏)', tag: 'R' },
			{ en: 'Ranks 10–11 · Head Rank Five at most', ko: '대나마·나마 · 5두품', color: BLUE, count: 5, note: 'blue (靑衣)', tag: 'R' },
			{ en: 'Ranks 12–17 · Head Rank Four at most', ko: '대사–선저지 · 4두품', color: YELLOW, count: 6, note: 'yellow (黃衣)', tag: 'R' }
		],
		record: [
			'Beopheung’s rule (520): purple for ranks 1–5, scarlet with ivory tablets for 6–9, blue for 10–11, yellow for 12–17; brocade caps for ranks 2–3, scarlet caps for 4–5, silk cords below (Samguk Sagi 33).',
			'Silla’s court dress “favours white” (朝服尚白, Old Book of Tang 199); its people’s colour is “the undyed” (服色尚素, Book of Sui 81).',
			'In Jindeok’s second year Chunchu asks Taizong for Tang dress and brings robes and belts home; from Munmu’s fourth year the women’s dress follows (Samguk Sagi 33).',
			'The colour follows the bone: True Bone alone reaches purple, Head Rank Six stops at scarlet, Five at blue, Four at yellow.'
		],
		reading: [],
		invention: [
			'The king in red: the record gives Silla’s king no colour (Heewon, 2026-12-07).',
			'The Harmony Council in deep purple under a white overcoat: purple is their rank’s colour by record and white is Silla’s court colour by record; the two together are ours (Heewon, 2026-12-07).',
			'All seating, and civil to the east and military to the west, after Tang’s order once Silla takes its dress.'
		]
	},
	{
		id: 'baekje',
		en: 'Baekje',
		ko: '백제',
		hall: {
			en: 'South Hall, Sabi',
			ko: '남당',
			han: '南堂',
			note: 'In Goi’s 28th year “the king sat in the South Hall to hear business” (Samguk Sagi).',
			tag: 'R'
		},
		ruler: { en: 'The king', ko: '왕', color: PURPLE, over: '#1f6f8b', note: 'Purple, blue brocade trousers, black cap with gold flowers', tag: 'R' },
		second: { en: 'First Minister', ko: '상좌평', color: PURPLE, over: '#c9ced6', note: 'Purple, silver flowers', tag: 'I' },
		sides: { east: 'Civil', west: 'Military', tag: 'I' },
		rows: [
			{ en: 'Jwapyeong, rank 1', ko: '좌평', color: PURPLE, over: '#c9ced6', count: 3, note: 'purple, silver flowers on the cap', tag: 'R' },
			{ en: 'Ranks 2–6 · Dalsol to Naesol', ko: '달솔–나솔', color: PURPLE, over: '#c9ced6', count: 4, note: 'purple, silver flowers (rank six and above)', tag: 'R' },
			{ en: 'Ranks 7–11 · Jangdeok to Daedeok', ko: '장덕–대덕', color: SCARLET, count: 5, note: 'scarlet; belts purple, black, red, blue, yellow', tag: 'R' },
			{ en: 'Ranks 12–16 · Mundok to Geugu', ko: '문독–극우', color: BLUE, count: 5, note: 'blue; yellow belt at 12, white below', tag: 'R' }
		],
		record: [
			'The king: a wide-sleeved purple robe, blue brocade trousers, a black gauze cap with gold flowers, a plain leather belt, black leather shoes (其王服大袖紫袍，青錦褲，烏羅冠，金花為飾, Old Book of Tang 199).',
			'Sixteen ranks; rank six and above wear silver flowers on the cap; belts: rank 7 purple, 8 black, 9 red, 10 blue, 11–12 yellow, 13–16 white (Zhou Shu 49).',
			'Robes: purple for ranks 1–6, scarlet for 7–11, blue for 12–16 (Samguk Sagi, Goi 27, a date historians think too early).',
			'Commoners may not wear scarlet or purple (庶人不得衣緋紫, Old Book of Tang 199). The same book says officials “all wear scarlet”; the chronicle follows the scale.',
			'The ministers chose the chief minister at a rock, Jeongsaam, by a name in a sealed box (Samguk Yusa).'
		],
		reading: ['The Zhou Shu counts five jwapyeong; the Samguk Sagi names six offices.'],
		invention: ['All seating, and the First Minister’s place at the king’s left.']
	},
	{
		id: 'goguryeo',
		en: 'Goguryeo',
		ko: '고구려',
		hall: {
			en: 'Audience hall, Jangan Fortress, Pyongyang',
			ko: '장안성 정전',
			han: '長安城',
			note: 'Goguryeo’s throne hall in Pyongyang is not known in plan.',
			tag: 'L'
		},
		ruler: {
			en: 'The king',
			ko: '왕',
			color: '#d4a017',
			stripes: ['#b3282d', '#d4a017', '#1f4e8c', '#f3efe6', '#1b1b1b'],
			over: '#ffffff',
			note: 'Five colours, white gauze cap, gold',
			tag: 'R'
		},
		second: { en: 'Grand Commander', ko: '막리지', color: '#5c5248', over: BLUE, note: 'Blue gauze cap', tag: 'I' },
		sides: { east: 'Ministers', west: 'Commanders', tag: 'I' },
		rows: [
			{ en: 'The great ministers', ko: '대신 · 대대로', color: '#5c5248', over: BLUE, count: 3, note: 'caps of blue gauze (靑羅冠)', tag: 'R' },
			{ en: 'The next ranks', ko: '다음 관등', color: '#5c5248', over: SCARLET, count: 4, note: 'caps of scarlet gauze, two feathers (緋羅冠, 二鳥羽)', tag: 'R' },
			{ en: 'Nobles of the great houses', ko: '제가', color: '#5c5248', over: PURPLE, count: 4, note: 'the soggol cap of purple gauze, gold and silver (骨蘇)', tag: 'R' },
			{ en: 'Lesser officials', ko: '소가', color: '#5c5248', over: '#8a7a5a', count: 5, note: 'the jeolpung cap, two feathers for the ranked', tag: 'R' }
		],
		record: [
			'Only the king wears five colours, with a cap of white gauze and a small white leather belt, both gold-fitted (唯王五彩，以白羅爲冠，白皮小帶, Old Book of Tang 199).',
			'The highest officials wear caps of blue gauze, the next of scarlet gauze with two bird feathers, gold and silver (官之貴者，則青羅爲冠，次以緋羅，插二鳥羽, same).',
			'Nobles wear the soggol cap, mostly of purple gauze; anyone with rank adds two feathers (Zhou Shu 49). Tube sleeves, wide trousers, white leather belts, yellow leather shoes. The people wear coarse brown (國人衣褐).'
		],
		reading: ['No source gives Goguryeo’s officials a robe colour: the cap is the code. The robes here are a plain dark brown.'],
		invention: ['All seating, and the Grand Commander’s place beside the throne (Yeon Gesomun’s, after 642).']
	},
	{
		id: 'tang',
		en: 'Tang',
		ko: '당',
		hall: {
			en: 'Hall of the Supreme Ultimate, Chang’an',
			ko: '태극전',
			han: '太極殿',
			note: 'The great audiences of New Year and the winter solstice. From 663 the court moves to the Hanyuan Hall of the Daming Palace.',
			tag: 'R'
		},
		ruler: { en: 'The emperor', ko: '황제', color: '#d98a1a', note: 'Red-yellow robe (赤黃); black and crimson at the great rites', tag: 'R' },
		second: { en: 'Crown prince', ko: '황태자', color: '#a8202a', note: 'Crimson gauze (絳紗袍); purple day to day', tag: 'R' },
		sides: { east: 'Civil', west: 'Military', tag: 'L' },
		rows: [
			{ en: 'Rank 3 and above', ko: '3품 이상', color: PURPLE, count: 4, note: 'purple, gold or jade belt', tag: 'R' },
			{ en: 'Ranks 4–5', ko: '4·5품', color: '#c0392b', count: 5, note: 'scarlet (674: deep for 4, light for 5)', tag: 'R' },
			{ en: 'Ranks 6–7', ko: '6·7품', color: GREEN, count: 5, note: 'green (674: deep, light)', tag: 'R' },
			{ en: 'Ranks 8–9', ko: '8·9품', color: '#3b6fb6', count: 6, note: 'blue (靑); blue-green (碧) from 662', tag: 'R' }
		],
		south: { en: 'Envoys of the tributary countries', ko: '사신', color: '#8a7a5a', note: 'At the south of the yard, by country', tag: 'L' },
		record: [
			'Early in Wude the emperor’s everyday robe is yellow; then red-yellow (赤黃), which officials and commoners are forbidden to use. Taizong wears a red-yellow robe day to day; only at New Year, the winter solstice and the great sacrifices does he put on ceremonial dress (Old Book of Tang 45).',
			'The great ceremonial dress (袞冕): a black upper robe over a crimson skirt, twelve emblems, twelve strings of white jade (玄衣纁裳, same).',
			'The crown prince: a crimson gauze robe (絳紗袍) for full dress, renamed the vermilion-bright robe in 738; purple for banquets and every day, like the princes (same).',
			'630: rank three and above purple, four and five scarlet, six and seven green, eight and nine blue; wives follow their husbands’ colour. 674: deep and light scarlet, green and blue for alternate ranks. Commoners wear yellow until 668 bans it to all (same).'
		],
		reading: ['Civil officials stand on the east and military on the west, as Tang court ritual is usually described.', 'The envoys’ place at the south end follows the tribute paintings.'],
		invention: ['The crown prince’s seat east of the throne in this drawing.']
	},
	{
		id: 'yamato',
		en: 'Yamato',
		ko: '왜',
		hall: {
			en: 'Oharida Palace, Asuka',
			ko: '오하리다궁',
			han: '小墾田宮',
			note: 'The sovereign’s hall behind an inner gate, and a courtyard with halls on either side where the officials sit: the plan scholars read from the Nihon Shoki’s accounts of the Sui envoy (608) and the Silla envoys (610).',
			tag: 'L'
		},
		ruler: { en: 'The sovereign', ko: '대왕', color: DEEP_PURPLE, note: 'Deep purple', tag: 'I' },
		second: { en: 'Crown prince', ko: '태자', color: '#e8742a', note: 'Yellow-red (黄丹)', tag: 'I' },
		gate: { en: 'Inner gate', ko: '합문' },
		sides: { east: 'East court hall', west: 'West court hall', tag: 'L' },
		rows: [
			{ en: 'Weave and embroidery caps', ko: '직관·수관', color: DEEP_PURPLE, count: 2, note: 'deep purple (深紫)', tag: 'R' },
			{ en: 'Purple caps', ko: '자관', color: '#8e6bb0', count: 3, note: 'light purple (淺紫)', tag: 'R' },
			{ en: 'Brocade caps', ko: '금관', color: '#c8102e', count: 4, note: 'true scarlet (眞緋)', tag: 'R' },
			{ en: 'Blue caps', ko: '청관', color: '#1c2a5a', count: 4, note: 'dark blue (紺)', tag: 'R' },
			{ en: 'Black caps', ko: '흑관', color: GREEN, count: 5, note: 'green (綠)', tag: 'R' },
			{ en: 'Kenbu', ko: '건무', color: '#26242a', count: 5, note: 'black silk cap, dark blue edge', tag: 'R' }
		],
		record: [
			'603: twelve cap ranks, Greater and Lesser Virtue, Benevolence, Propriety, Faith, Righteousness and Wisdom, each “sewn of silk in its own colour” (並以當色絁縫之, Nihon Shoki); the colours are not named. 611: dress follows the cap’s colour.',
			'647: seven colours, thirteen grades. Weave and embroidery caps wear deep purple, purple caps light purple, brocade caps true scarlet, blue caps dark blue, black caps green; the Kenbu is black silk edged in dark blue (Nihon Shoki).',
			'690: black-purple for the princely ranks, red-purple, scarlet, deep and light green, deep and light pale blue down the ranks (Nihon Shoki).'
		],
		reading: [
			'The colours often given for the twelve caps of 603 (Virtue purple, Benevolence blue, Propriety red, Faith yellow, Righteousness white, Wisdom black) are a later reconstruction from the five phases, not the Nihon Shoki’s.',
			'The crown prince’s yellow-red (黄丹) is written in the Yōrō code of 718; the sovereign’s own colour is not recorded for the seventh century, and the emperor’s yellow-brown (黄櫨染) is Heian.'
		],
		invention: ['The sovereign in deep purple and the crown prince in yellow-red, carried back into the seventh century (Heewon, 2026-12-07).', 'The 647 scale is the one shown, because Chunchu comes to Asuka that year.']
	}
];

export const courtById = (id: string): Court | undefined => COURTS.find((c) => c.id === id);
