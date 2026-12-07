/**
 * The five courts of the age: who stands or sits where at an audience, in what robe and under
 * what hat, and how each government is built. Drawn by `components/diagrams/CourtLayout.svelte`
 * (the floor) and `CourtGovernment.svelte` (the chart), and explained in
 * `docs/brain/world/court-colours.md`, which quotes the sources line by line.
 *
 * Every item carries a `tag`: `R` the record says it, `L` a reading (a reconstruction scholars
 * make, a find, or the usual reading of a thin text), `I` the chronicle's own invention
 * (Heewon's choices for what the record leaves out).
 *
 * What the research of 2026-12-07 settled:
 *  - No source seats anyone beside any of the five rulers. Tang's emperor has guards and fan
 *    bearers at his sides; the Yamato sovereign is not in the yard at all.
 *  - Tang's officials stand; Yamato's sit in side halls; the Samhan record names only the hall.
 *  - Hat shapes come from finds, murals and envoy paintings. The texts give colour and cloth.
 */

export type Tag = 'R' | 'L' | 'I';

/** Hat outlines the floor plan can draw. */
export type HatKind =
	| 'peak' // a small peaked cap (弁, the jeolpung)
	| 'gauze' // a rounded gauze cap
	| 'flower' // a black gauze cap with a flower ornament standing at the front
	| 'wing' // a black cap with a wing at each side
	| 'futou' // Tang's black wrapped cap with two tails
	| 'mian' // the board crown with strings of beads
	| 'bag' // Yamato's 603 cap: a cloth bag gathered at the top, with a border
	| 'point' // Yamato's 647 cap: pointed, with a border and a metal ornament
	| 'crown'; // a gold cap with wing ornaments

export type Hat = {
	kind: HatKind;
	color: string;
	/** The ornament, border or feather colour. */
	accent?: string;
	/** Two bird feathers standing in it. */
	feathers?: boolean;
	en: string;
	ko: string;
	tag: Tag;
};

export type CourtSeat = {
	en: string;
	ko: string;
	/** The robe. */
	color: string;
	/** An overcoat, drawn as a border round the robe. */
	over?: string;
	/** Several colours in stripes (Goguryeo's five-coloured king). */
	stripes?: string[];
	/** The belt, where the record ranks by it. */
	belt?: string;
	hat?: Hat;
	note: string;
	tag: Tag;
};

export type CourtRow = CourtSeat & { count: number };

export type GovNode = { en: string; ko: string; han?: string; note: string; tag: Tag; strong?: boolean };

export type Court = {
	id: 'silla' | 'baekje' | 'goguryeo' | 'tang' | 'yamato';
	en: string;
	ko: string;
	/** The moment drawn. */
	year: string;
	hall: { en: string; ko: string; han: string; note: string; tag: Tag };
	/**
	 * `rows`: the ruler in the hall with the officials in rows before him (the plan is ours).
	 * `yard`: the ruler up in the hall, the officials standing in the courtyard below (Tang).
	 * `gate`: the ruler behind a gate, the officials seated in halls east and west (Yamato).
	 */
	plan: 'rows' | 'yard' | 'gate';
	posture: { en: string; ko: string; tag: Tag };
	ruler: CourtSeat;
	/** Who is at the ruler's sides. Empty where the record has no one. */
	beside: (CourtSeat & { count: number })[];
	besideNote: { en: string; tag: Tag };
	sides: { east: string; west: string; tag: Tag };
	rows: CourtRow[];
	guests?: CourtSeat & { at: 'flank' | 'centre' | 'south' };
	/** The largest hall known for this court, in metres, for the common scale. */
	size?: { w: number; d: number; of: string; tag: Tag };
	sizeNote?: string;
	gov: {
		/** 0: the ruler alone decides. 1: the nobles' council decides. */
		balance: number;
		verdict: { en: string; ko: string };
		tiers: GovNode[][];
		notes: string[];
	};
	record: string[];
	reading: string[];
	invention: string[];
};

const PURPLE = '#5b2a86';
const DEEP_PURPLE = '#3d1e5c';
const SCARLET = '#b3282d';
const CRIMSON = '#8f1d2c';
const BLUE = '#1f4e8c';
const YELLOW = '#d4a017';
const GREEN = '#2e7d4f';
const WHITE = '#f3efe6';
const BLACK = '#1b1b1b';
const GOLD = '#d9a520';
const SILVER = '#c9ced6';
const BROCADE = '#b5762a';

export const COURTS: Court[] = [
	{
		id: 'silla',
		en: 'Silla',
		ko: '신라',
		year: 'before 649, by Beopheung’s scale',
		hall: {
			en: 'Joweon Hall, Wolseong',
			ko: '조원전',
			han: '朝元殿',
			note: 'On New Year’s Day 651 Queen Jindeok sits here and takes the officials’ greetings, “and the New Year rite began from this” (Samguk Sagi 5).',
			tag: 'R'
		},
		plan: 'rows',
		posture: { en: 'Not recorded', ko: '기록 없음', tag: 'I' },
		ruler: {
			en: 'The king',
			ko: '왕',
			color: '#c8102e',
			hat: { kind: 'crown', color: GOLD, en: 'Gold cap', ko: '금관모', tag: 'I' },
			note: 'Red. The record gives Silla’s king no colour and no hat.',
			tag: 'I'
		},
		beside: [],
		besideNote: {
			en: 'No one is recorded beside the throne. The High Councillor’s seat is at the head of the Council, which meets away from the king.',
			tag: 'R'
		},
		sides: { east: 'East', west: 'West', tag: 'I' },
		rows: [
			{
				en: 'Harmony Council',
				ko: '화백 · 대등',
				color: DEEP_PURPLE,
				over: WHITE,
				hat: { kind: 'peak', color: BROCADE, accent: GOLD, en: 'Brocade cap', ko: '금관(錦冠)', tag: 'R' },
				count: 3,
				note: 'deep purple under a white overcoat; True Bone only',
				tag: 'I'
			},
			{
				en: 'Ranks 1–3 · Ibeolchan to Japchan',
				ko: '이벌찬–잡찬',
				color: PURPLE,
				hat: { kind: 'peak', color: BROCADE, accent: GOLD, en: 'Brocade cap', ko: '금관(錦冠)', tag: 'R' },
				count: 3,
				note: 'purple; brocade caps for ranks 2 and 3 (伊湌迊湌錦冠)',
				tag: 'R'
			},
			{
				en: 'Ranks 4–5 · Pajinchan, Daeachan',
				ko: '파진찬·대아찬',
				color: PURPLE,
				hat: { kind: 'peak', color: SCARLET, en: 'Scarlet cap', ko: '비관(緋冠)', tag: 'R' },
				count: 4,
				note: 'purple; scarlet caps. The last rank a True Bone alone can hold',
				tag: 'R'
			},
			{
				en: 'Ranks 6–9 · Head Rank Six at most',
				ko: '아찬–급찬 · 6두품',
				color: SCARLET,
				hat: { kind: 'peak', color: BLACK, en: 'Corded cap', ko: '조영(組纓)', tag: 'L' },
				count: 5,
				note: 'scarlet, with an ivory tablet (緋衣並牙笏)',
				tag: 'R'
			},
			{
				en: 'Ranks 10–11 · Head Rank Five at most',
				ko: '대나마·나마 · 5두품',
				color: BLUE,
				hat: { kind: 'peak', color: BLACK, en: 'Corded cap', ko: '조영(組纓)', tag: 'L' },
				count: 5,
				note: 'blue (靑衣)',
				tag: 'R'
			},
			{
				en: 'Ranks 12–17 · Head Rank Four at most',
				ko: '대사–조위 · 4두품',
				color: YELLOW,
				hat: { kind: 'peak', color: BLACK, en: 'Plain cap', ko: '관', tag: 'L' },
				count: 6,
				note: 'yellow (黃衣): a tier no other court has',
				tag: 'R'
			}
		],
		sizeNote: 'No hall of Wolseong is known in plan.',
		gov: {
			balance: 0.72,
			verdict: { en: 'The council checks the king', ko: '귀족 회의가 왕을 견제' },
			tiers: [
				[
					{ en: 'King', ko: '왕', note: 'Hallowed Bone to 654, then True Bone', tag: 'R' },
					{ en: 'Harmony Council', ko: '화백', han: '和白', note: 'True Bone lords. One dissent stops a matter (一人異則罷)', tag: 'R', strong: true }
				],
				[
					{ en: 'High Councillor', ko: '상대등', han: '上大等', note: 'From 531. Chairs the Council, takes the head seat', tag: 'R', strong: true },
					{ en: 'Chancellery · Jungsi', ko: '집사부 · 중시', han: '執事部', note: '651. The king’s own office, “for confidential affairs”', tag: 'R' }
				],
				[
					{ en: 'War', ko: '병부', han: '兵部', note: '516', tag: 'R' },
					{ en: 'Personnel', ko: '위화부', han: '位和府', note: '581', tag: 'R' },
					{ en: 'Tribute', ko: '조부', han: '調府', note: '584', tag: 'R' },
					{ en: 'Rites', ko: '예부', han: '禮部', note: '586', tag: 'R' },
					{ en: 'Granary', ko: '창부', han: '倉部', note: '651', tag: 'R' }
				]
			],
			notes: [
				'RECORD: “every matter is discussed with the many; it is called hwabaek; if one man differs it is dropped” (New Book of Tang 220).',
				'RECORD: the great ministers meet at four sacred places, Cheongsong Mountain, Uji Rock on Namsan, Pijeon and Geumgang Mountain; Alcheon “took the head seat” (Samguk Yusa 1).',
				'RECORD: the head of every ministry must be of rank 5 or above, so every ministry is True Bone’s.',
				'READING: the Council deposed Jinji and chose Chunchu. The Chancellery of 651 is the throne’s answer to it, and under Muyeol and Munmu the balance moves to the king.'
			]
		},
		record: [
			'Beopheung’s rule (520): purple from the highest rank to Daeachan (5), scarlet with ivory tablets from Achan to Geupchan (6–9), blue for Daenama and Nama (10–11), yellow below (Samguk Sagi 33).',
			'Caps: brocade for Ichan and Japchan (2–3), scarlet for Pajinchan and Daeachan (4–5), corded caps below (Samguk Sagi 33).',
			'“From Daeachan up to Ibeolchan only True Bone receives it” (Samguk Sagi 38). So purple is True Bone’s alone.',
			'Court dress “favours white” (朝服尚白, New Book of Tang 220).',
			'649: “first wore the robes and caps of the central court”. 650: True Bone in office carry ivory tablets. 651: the first New Year audience, in the Joweon Hall (Samguk Sagi 5).',
			'By bone rank the futou’s cloth is fixed: any for True Bone, down to plain silk and hemp for commoners (Samguk Sagi 33).'
		],
		reading: [
			'The cap shapes: Silla’s finds are small peaked caps (birch bark, gilt bronze, gold), not the tall tree crowns, which are of the fifth and sixth centuries.',
			'From 649 the hall would have looked like Tang’s: round collars and black futou. The drawing shows the older scale so the two can be told apart.'
		],
		invention: [
			'The king in red, and his gold cap (Heewon, 2026-12-07).',
			'The Harmony Council in deep purple under a white overcoat: purple is their rank’s colour by record and white is Silla’s court colour by record; the two together are ours (Heewon, 2026-12-07).',
			'The rows, and their order from north to south.'
		]
	},
	{
		id: 'baekje',
		en: 'Baekje',
		ko: '백제',
		year: 'the seventh century, at Sabi',
		hall: {
			en: 'South Hall',
			ko: '남당',
			han: '南堂',
			note: '“The king, in a purple wide-sleeved robe … sat in the South Hall to hear business” (Samguk Sagi 24, Goi 28). King Dongseong feasts his ministers there in 489.',
			tag: 'R'
		},
		plan: 'rows',
		posture: { en: 'The king sits; the rest is not recorded', ko: '왕은 앉는다', tag: 'R' },
		ruler: {
			en: 'The king',
			ko: '왕',
			color: PURPLE,
			belt: WHITE,
			hat: { kind: 'flower', color: BLACK, accent: GOLD, en: 'Black gauze cap, gold flowers', ko: '오라관 · 금꽃', tag: 'R' },
			note: 'Wide-sleeved purple robe, blue brocade trousers, plain leather belt, black shoes',
			tag: 'R'
		},
		beside: [],
		besideNote: { en: 'No one is recorded beside the throne.', tag: 'R' },
		sides: { east: 'East', west: 'West', tag: 'I' },
		rows: [
			{
				en: 'Ranks 1–6 · Jwapyeong to Nasol',
				ko: '좌평–나솔',
				color: PURPLE,
				belt: PURPLE,
				hat: { kind: 'flower', color: BLACK, accent: SILVER, en: 'Silver flower', ko: '은꽃 관식', tag: 'R' },
				count: 5,
				note: 'purple robe, purple belt, a silver flower on the cap',
				tag: 'R'
			},
			{
				en: 'Rank 7 · Jangdeok',
				ko: '장덕',
				color: SCARLET,
				belt: PURPLE,
				hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' },
				count: 2,
				note: 'scarlet robe, purple belt',
				tag: 'R'
			},
			{ en: 'Rank 8 · Sideok', ko: '시덕', color: SCARLET, belt: BLACK, hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' }, count: 2, note: 'scarlet robe, black belt', tag: 'R' },
			{ en: 'Rank 9 · Godeok', ko: '고덕', color: SCARLET, belt: '#e2463a', hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' }, count: 3, note: 'scarlet robe, red belt', tag: 'R' },
			{ en: 'Rank 10 · Gyedeok', ko: '계덕', color: SCARLET, belt: '#3b6fb6', hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' }, count: 3, note: 'scarlet robe, blue belt', tag: 'R' },
			{ en: 'Rank 11 · Daedeok', ko: '대덕', color: SCARLET, belt: YELLOW, hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' }, count: 3, note: 'scarlet robe, yellow belt', tag: 'R' },
			{
				en: 'Ranks 12–16 · Mundok to Geugu',
				ko: '문독–극우',
				color: BLUE,
				belt: WHITE,
				hat: { kind: 'wing', color: BLACK, en: 'Winged cap', ko: '날개 단 관', tag: 'R' },
				count: 5,
				note: 'blue robe, white belt',
				tag: 'R'
			}
		],
		size: { w: 35, d: 19, of: 'the great hall at Gwanbuk-ri, Buyeo', tag: 'L' },
		gov: {
			balance: 0.5,
			verdict: { en: 'King and six ministers', ko: '왕과 여섯 좌평' },
			tiers: [
				[{ en: 'King', ko: '왕', note: 'Sits in the South Hall to hear business', tag: 'R', strong: true }],
				[
					{ en: 'Naesin', ko: '내신좌평', han: '內臣', note: 'the king’s word, in and out', tag: 'R', strong: true },
					{ en: 'Naedu', ko: '내두좌평', han: '內頭', note: 'treasury', tag: 'R' },
					{ en: 'Naebeop', ko: '내법좌평', han: '內法', note: 'rites', tag: 'R' },
					{ en: 'Wisa', ko: '위사좌평', han: '衛士', note: 'the guard', tag: 'R' },
					{ en: 'Jojeong', ko: '조정좌평', han: '朝廷', note: 'justice', tag: 'R' },
					{ en: 'Byeonggwan', ko: '병관좌평', han: '兵官', note: 'the armies', tag: 'R' }
				],
				[
					{ en: 'Inner offices', ko: '내관', han: '內官', note: 'the palace: grain, horses, swords, medicine, the temple works', tag: 'R' },
					{ en: 'Outer offices', ko: '외관', han: '外官', note: 'the state: army, works, justice, census, markets', tag: 'R' },
					{ en: 'Five provinces', ko: '오방', han: '五方', note: 'each under a commander of the second rank', tag: 'R' }
				]
			],
			notes: [
				'RECORD: six jwapyeong, each with a charge (Old Book of Tang, in Samguk Sagi 40). The Zhou Shu counts five men of the first rank and thirty Dalsol.',
				'LEGEND: the chief minister is chosen at the Rock of State (政事嵒) at Hoam Temple: three or four names sealed in a box on the rock, and the one found marked becomes minister (Samguk Yusa 2).',
				'READING: eight great houses hold the ranks between them, and the king rules by balancing them. Uija ends by ruling without them.'
			]
		},
		record: [
			'The king: “a wide-sleeved purple robe, blue brocade trousers, a black gauze cap with gold flowers, a plain leather belt, black leather shoes” (Old Book of Tang 199; Samguk Sagi 24).',
			'“Rank six and above wear purple and silver flowers on the cap; rank eleven and above scarlet; rank sixteen and above blue” (Samguk Sagi 24, Goi 27, a date historians think too early).',
			'Belts: Jwapyeong to Jangdeok purple, Sideok black, Godeok red, Gyedeok blue, Daedeok and below yellow, Mundok to Geugu white (Book of Sui, in Samguk Sagi 33).',
			'“At court and at the sacrifices the cap has a wing at each side; in war it does not” (Beishi, in Samguk Sagi 33).',
			'Commoners may not wear scarlet or purple (Old Book of Tang 199).'
		],
		reading: [
			'Not clean: the two Tang histories say the officials all wear scarlet (官人盡緋為衣; 群臣絳衣). The chronicle follows the three-step scale.',
			'Not clean: the Zhou Shu gives yellow belts to ranks 11 and 12 and white from 13.',
			'The silver flower is real: ornaments of one stem with budded side branches have come from Baekje tombs and from Mireuksa, and the king’s gold pair from Muryeong’s tomb stand 30.7 and 29.2 cm high.'
		],
		invention: ['The rows, and their order from north to south.']
	},
	{
		id: 'goguryeo',
		en: 'Goguryeo',
		ko: '고구려',
		year: 'the seventh century, at Pyongyang',
		hall: {
			en: 'The palace of Jangan Fortress',
			ko: '장안성 궁',
			han: '長安城',
			note: 'The capital from 586. Its throne hall is not known. The Anhak Palace nearby (walls 622 m a side) is the earlier palace, and its date is disputed.',
			tag: 'L'
		},
		plan: 'rows',
		posture: { en: 'Not recorded', ko: '기록 없음', tag: 'I' },
		ruler: {
			en: 'The king',
			ko: '왕',
			color: YELLOW,
			stripes: [SCARLET, YELLOW, BLUE, WHITE, BLACK],
			belt: WHITE,
			hat: { kind: 'gauze', color: '#ffffff', accent: GOLD, en: 'White gauze cap, gold', ko: '백라관 · 금', tag: 'R' },
			note: 'Five colours, which only he may wear; white gauze cap and leather belt, gold-fitted',
			tag: 'R'
		},
		beside: [
			{
				en: 'Yeon Gesomun, after 642',
				ko: '연개소문 (642년 이후)',
				color: '#3a3a3a',
				hat: { kind: 'gauze', color: BLUE, en: 'Blue gauze cap', ko: '청라관', tag: 'R' },
				count: 1,
				note: 'five swords at his belt',
				tag: 'I'
			}
		],
		besideNote: {
			en: 'No one is recorded beside the throne. After 642 the chronicle stands Yeon Gesomun there, armed.',
			tag: 'I'
		},
		sides: { east: 'East', west: 'West', tag: 'I' },
		rows: [
			{
				en: 'The great ministers · the five top ranks',
				ko: '대신 · 대대로 이하 다섯 관등',
				color: '#8c6f4e',
				belt: WHITE,
				hat: { kind: 'gauze', color: BLUE, en: 'Blue gauze cap', ko: '청라관', tag: 'R' },
				count: 3,
				note: 'blue gauze caps (大臣靑羅冠)',
				tag: 'R'
			},
			{
				en: 'The next ranks',
				ko: '그다음 관등',
				color: '#8c6f4e',
				belt: WHITE,
				hat: { kind: 'gauze', color: CRIMSON, accent: GOLD, feathers: true, en: 'Crimson gauze, two feathers', ko: '강라관 · 깃 둘', tag: 'R' },
				count: 4,
				note: 'crimson gauze caps with two bird feathers, gold and silver',
				tag: 'R'
			},
			{
				en: 'Nobles of the great houses',
				ko: '귀족',
				color: '#8c6f4e',
				belt: WHITE,
				hat: { kind: 'gauze', color: PURPLE, accent: SILVER, en: 'Soggol, purple gauze', ko: '소골 · 자라', tag: 'R' },
				count: 4,
				note: 'the soggol cap, mostly of purple gauze, with gold and silver',
				tag: 'R'
			},
			{
				en: 'Men of rank',
				ko: '사인',
				color: '#8c6f4e',
				belt: WHITE,
				hat: { kind: 'peak', color: '#3a3a3a', feathers: true, en: 'Jeolpung, two feathers', ko: '절풍 · 깃 둘', tag: 'R' },
				count: 5,
				note: 'the jeolpung, “shaped like a peaked cap”, with two feathers',
				tag: 'R'
			},
			{
				en: 'The people',
				ko: '백성',
				color: '#7a5a3a',
				hat: { kind: 'peak', color: '#3a3a3a', en: 'Jeolpung', ko: '절풍', tag: 'R' },
				count: 5,
				note: 'coarse brown, a plain peaked cap (庶人衣褐戴弁)',
				tag: 'R'
			}
		],
		sizeNote: 'No Goguryeo throne hall of the seventh century is known in plan.',
		gov: {
			balance: 0.88,
			verdict: { en: 'The strongest lord rules', ko: '가장 센 귀족이 다스린다' },
			tiers: [
				[
					{ en: 'King', ko: '왕', note: 'When the first minister changes “the king shuts the palace and guards it”', tag: 'R' },
					{ en: 'Daedaero', ko: '대대로', han: '大對盧', note: 'Rank 1, “knows all the affairs of state”. Three years, or as long as he can hold it', tag: 'R', strong: true }
				],
				[
					{ en: 'The five top ranks', ko: '상위 다섯 관등', note: 'secrets of state, the levy of troops, the giving of rank', tag: 'R', strong: true },
					{ en: 'Mangniji', ko: '막리지', han: '莫離支', note: 'Yeon Gesomun’s title after 642: army and chancery in one hand', tag: 'L', strong: true }
				],
				[
					{ en: 'Twelve ranks', ko: '십이 관등', note: 'the “elder brothers” and “envoys”', tag: 'R' },
					{ en: 'Five districts', ko: '오부', han: '五部', note: 'each under a yoksal', tag: 'R' }
				]
			],
			notes: [
				'RECORD: the Daedaero “holds the state for three years and is then changed; if he does well he is not. On the day of change, if one will not yield they fight; the king shuts the palace and guards it, and the winner is allowed the post” (New Book of Tang, in Samguk Sagi 40).',
				'RECORD: “the first five offices hold the secrets, plan the government, levy the troops and give out rank” (Gaoli ji, in the Hanyuan, 660).',
				'READING: in 642 Yeon Gesomun kills the king and the ministers, sets up Bojang, and rules as Mangniji.'
			]
		},
		record: [
			'“The king wears five colours, with a cap of white gauze, and his leather belt is gold-clasped. The great ministers wear caps of blue gauze, the next of crimson gauze, with two bird feathers and gold and silver. Tube sleeves, wide trousers, white leather belts, yellow leather shoes. The people wear coarse brown and peaked caps” (New Book of Tang 220).',
			'“All wear the jeolpung on the head, shaped like a peaked cap; men of rank add two bird feathers. The nobles’ cap is called soggol, mostly of purple gauze, with gold and silver” (Beishi, in Samguk Sagi 33).',
			'“At their public gatherings all wear brocade and embroidery, and gold and silver” (Cefu Yuangui, in Samguk Sagi 33).'
		],
		reading: [
			'No source gives Goguryeo’s officials a robe colour. The cap is the whole code, which is why this court looks least like the others. The robes are drawn in one plain colour.',
			'Yeon Gesomun “wore five swords, and none about him dared look up” (Old Book of Tang 199).'
		],
		invention: ['The rows and their order, and Yeon Gesomun’s place beside the throne.']
	},
	{
		id: 'tang',
		en: 'Tang',
		ko: '당',
		year: 'an ordinary audience under Taizong, after 630',
		hall: {
			en: 'Hall of the Supreme Ultimate, Chang’an',
			ko: '태극전',
			han: '太極殿',
			note: 'The imperial seat is set “under the north wall of the hall, facing south”. From 663 the great audiences move to the Hanyuan Hall of the Daming Palace.',
			tag: 'R'
		},
		plan: 'yard',
		posture: { en: 'Everyone stands. Only at the feast after are seats laid', ko: '모두 선다', tag: 'R' },
		ruler: {
			en: 'The emperor',
			ko: '황제',
			color: '#d98a1a',
			hat: { kind: 'futou', color: BLACK, en: 'Folded cap', ko: '절상건', tag: 'R' },
			note: 'Red-yellow robe (赤黃), forbidden to all others. At New Year: the board crown, black over crimson',
			tag: 'R'
		},
		beside: [
			{
				en: 'Sword guards',
				ko: '천우비신',
				color: '#6b5a3a',
				hat: { kind: 'gauze', color: BLACK, en: 'Guard’s cap', ko: '진덕관', tag: 'R' },
				count: 2,
				note: 'with the imperial sword and bow, “ranged left and right of the seat”',
				tag: 'R'
			},
			{ en: 'Fan bearers', ko: '부채', color: '#c8b28a', count: 1, note: 'three fans stay at each side when the fans open', tag: 'R' }
		],
		besideNote: {
			en: 'No one sits beside the emperor. Guards with his sword and bow stand left and right, and three fans a side. The chancellors come up into the hall and face each other before the incense table.',
			tag: 'R'
		},
		sides: { east: 'Civil', west: 'Military', tag: 'R' },
		rows: [
			{
				en: 'Rank 3 and above',
				ko: '3품 이상',
				color: PURPLE,
				belt: GOLD,
				hat: { kind: 'futou', color: BLACK, en: 'Futou', ko: '복두', tag: 'R' },
				count: 5,
				note: 'purple, thirteen belt plaques of gold and jade',
				tag: 'R'
			},
			{ en: 'Ranks 4–5', ko: '4·5품', color: '#c0392b', belt: GOLD, hat: { kind: 'futou', color: BLACK, en: 'Futou', ko: '복두', tag: 'R' }, count: 6, note: 'scarlet, gold belt (674: deep for 4, light for 5)', tag: 'R' },
			{ en: 'Ranks 6–7', ko: '6·7품', color: GREEN, belt: SILVER, hat: { kind: 'futou', color: BLACK, en: 'Futou', ko: '복두', tag: 'R' }, count: 7, note: 'green, silver belt: a tier only Tang has', tag: 'R' },
			{ en: 'Ranks 8–9', ko: '8·9품', color: '#3b6fb6', belt: '#b08d57', hat: { kind: 'futou', color: BLACK, en: 'Futou', ko: '복두', tag: 'R' }, count: 8, note: 'blue, brass belt; blue-green (碧) from 662', tag: 'R' }
		],
		guests: {
			en: 'Envoys of the eastern countries',
			ko: '동방의 사신',
			color: '#8a7a5a',
			note: 'east and south stand at the east edge, west and north at the west. Silla, Baekje, Goguryeo and Wa stand east',
			tag: 'R',
			at: 'flank'
		},
		size: { w: 75.9, d: 41.3, of: 'the Hanyuan Hall platform (663)', tag: 'R' },
		gov: {
			balance: 0.08,
			verdict: { en: 'The emperor alone decides', ko: '황제 홀로 정한다' },
			tiers: [
				[{ en: 'Emperor', ko: '황제', note: 'Son of Heaven. Every edict is his', tag: 'R', strong: true }],
				[
					{ en: 'Secretariat', ko: '중서성', han: '中書省', note: 'drafts the edict', tag: 'R' },
					{ en: 'Chancellery', ko: '문하성', han: '門下省', note: 'reviews it, and may send it back', tag: 'R' },
					{ en: 'State Affairs', ko: '상서성', han: '尙書省', note: 'carries it out', tag: 'R' },
					{ en: 'Censorate', ko: '어사대', han: '御史臺', note: 'watches them all', tag: 'R' }
				],
				[
					{ en: 'Personnel', ko: '이부', han: '吏', note: '', tag: 'R' },
					{ en: 'Revenue', ko: '호부', han: '戶', note: '', tag: 'R' },
					{ en: 'Rites', ko: '예부', han: '禮', note: '', tag: 'R' },
					{ en: 'War', ko: '병부', han: '兵', note: '', tag: 'R' },
					{ en: 'Justice', ko: '형부', han: '刑', note: '', tag: 'R' },
					{ en: 'Works', ko: '공부', han: '工', note: '', tag: 'R' }
				]
			],
			notes: [
				'RECORD: three departments and six ministries. The heads of the three sit together as chancellors in the Hall of State Affairs (政事堂).',
				'READING: the chancellors advise and the Chancellery can return a draft, but nothing checks the emperor the way Silla’s Council checks its king. Office comes by his appointment and, more and more, by examination, not by blood.'
			]
		},
		record: [
			'The emperor’s everyday robe is red-yellow, which “officials and commoners are forbidden to use”. Taizong wears it day to day (Old Book of Tang 45).',
			'At New Year he wears the board crown and at the winter solstice the Tongtian cap with a crimson gauze robe (Kaiyuan ritual, in Tongdian 123). Under Taizong, at audiences: the Yishan cap and white silk (New Book of Tang 24).',
			'630: rank three and above purple, four and five scarlet, six and seven green, eight and nine blue. 674: deep and light shades (Old Book of Tang 45).',
			'Positions: “civil officials of rank three and above south of the cross street, east of the road … military officials … west”. Lower ranks behind. Envoys of the east and south stand east of the eastern provincial delegates, those of the west and north to the west (Tongdian 123).',
			'The crown prince is not in the ranks. He comes first, makes his own obeisance and leaves; he goes up by the west stair and kneels before the seat, facing north (Tongdian 123).',
			'The guards “go up into the hall and range left and right of the imperial seat”; “the fans open; three are kept at each side” (New Book of Tang 23).',
			'At the feast after the congratulations seats are laid: civil rank three and above south-east of the seat facing west, the military behind the two dukes at the south-west (Tongdian 123).'
		],
		reading: [
			'At the great New Year audience itself officials wear full court dress, the beamed Jinxian cap (three beams for rank three and above, two to rank five, one below) over crimson gauze. The colours of rank are the everyday robe of the ordinary audience, which is what is drawn.',
			'The Kaiyuan ritual was written down in 732; it is read back to Taizong’s court.',
			'The Taiji Hall’s own size is not known. The Hanyuan platform, 75.9 by 41.3 m with a 78 m ramp, is the excavated figure.'
		],
		invention: []
	},
	{
		id: 'yamato',
		en: 'Yamato',
		ko: '왜',
		year: '647, the year Chunchu comes',
		hall: {
			en: 'Oharida Palace, Asuka',
			ko: '오하리다궁',
			han: '小墾田宮',
			note: 'South gate, a courtyard with the ministers’ halls on each side, then the great gate, and the sovereign’s hall behind it: read from the Nihon Shoki’s envoys of 608 and 610. No remains of the halls have been found.',
			tag: 'L'
		},
		plan: 'gate',
		posture: { en: 'The ministers sit in their halls, and rise and kneel in the yard', ko: '대부는 청에 앉는다', tag: 'R' },
		ruler: {
			en: 'The sovereign',
			ko: '대왕',
			color: DEEP_PURPLE,
			note: 'Behind the great gate, unseen. Deep purple is ours; the record gives no colour',
			tag: 'I'
		},
		beside: [],
		besideNote: {
			en: 'No one is beside the sovereign, and the envoys never see her. The letter is laid on a table before the great gate and reported inward.',
			tag: 'R'
		},
		sides: { east: 'East hall', west: 'West hall', tag: 'L' },
		rows: [
			{
				en: 'The Great Minister',
				ko: '대신',
				color: DEEP_PURPLE,
				hat: { kind: 'point', color: PURPLE, accent: GOLD, en: 'Purple cap', ko: '자관', tag: 'R' },
				count: 1,
				note: 'the purple cap, above and outside the ranks',
				tag: 'R'
			},
			{
				en: 'Weave and embroidery caps',
				ko: '직관·수관',
				color: DEEP_PURPLE,
				hat: { kind: 'point', color: BROCADE, accent: GOLD, en: 'Woven cap', ko: '직관', tag: 'R' },
				count: 1,
				note: 'deep purple (深紫)',
				tag: 'R'
			},
			{ en: 'Purple caps', ko: '자관', color: '#8e6bb0', hat: { kind: 'point', color: PURPLE, accent: BROCADE, en: 'Purple cap', ko: '자관', tag: 'R' }, count: 2, note: 'light purple (淺紫)', tag: 'R' },
			{ en: 'Brocade caps', ko: '금관', color: '#c8102e', hat: { kind: 'point', color: '#a8452a', accent: GOLD, en: 'Brocade cap', ko: '금관(錦冠)', tag: 'R' }, count: 3, note: 'true scarlet (眞緋)', tag: 'R' },
			{ en: 'Blue caps', ko: '청관', color: '#1c2a5a', hat: { kind: 'point', color: '#3b6fb6', accent: BROCADE, en: 'Blue cap', ko: '청관', tag: 'R' }, count: 3, note: 'dark blue (紺)', tag: 'R' },
			{ en: 'Black caps', ko: '흑관', color: GREEN, hat: { kind: 'point', color: BLACK, accent: '#7a8a99', en: 'Black cap', ko: '흑관', tag: 'R' }, count: 4, note: 'green (綠) under a black cap', tag: 'R' },
			{ en: 'Kenbu', ko: '건무', color: '#4a4a4a', hat: { kind: 'point', color: BLACK, accent: '#1c2a5a', en: 'Kenbu cap', ko: '건무관', tag: 'R' }, count: 4, note: 'black silk cap edged dark blue; robe not recorded', tag: 'L' }
		],
		guests: {
			en: 'Envoys',
			ko: '사신',
			color: '#8a7a5a',
			note: 'led in by the south gate to stand in the middle of the yard, and bow twice',
			tag: 'R',
			at: 'centre'
		},
		size: { w: 36, d: 19, of: 'the front hall of the Naniwa palace (652)', tag: 'R' },
		gov: {
			balance: 0.66,
			verdict: { en: 'The great house rules for the throne', ko: '큰 가문이 왕을 대신한다' },
			tiers: [
				[
					{ en: 'Sovereign', ko: '대왕', note: 'Priest-king: hears reports, unseen', tag: 'L' },
					{ en: 'Great Minister', ko: '대신', han: '大臣', note: 'The Soga, to 645. Gives the cap ranks and holds none', tag: 'R', strong: true }
				],
				[
					{ en: 'Prince regent', ko: '섭정 황자', note: 'Prince Umayado under Suiko', tag: 'R' },
					{ en: 'Council of Maetsukimi', ko: '대부', han: '大夫', note: 'one man from each great house; they carry the envoys’ words to the minister', tag: 'R', strong: true }
				],
				[
					{ en: 'Cap ranks', ko: '관위', note: 'twelve in 603, thirteen in 647, nineteen in 649', tag: 'R' },
					{ en: 'After 645', ko: '645년 이후', note: 'Ministers of the Left and Right; they keep the old purple caps until 649', tag: 'R' }
				]
			],
			notes: [
				'RECORD, 610: the Silla envoys stand in the yard; four ministers rise from their seats and kneel; the envoys speak; the four go and tell the Great Minister, who “rose from his seat and stood before the hall and listened” (Nihon Shoki 22).',
				'READING: the Great Minister chairs the council of the great houses. The coup of 645 kills the Soga and begins to build an emperor on Tang’s model.'
			]
		},
		record: [
			'603: twelve cap ranks, each cap “sewn of silk in its own colour, the top gathered like a bag, with a border”; gold hair-flowers on New Year’s Day only. The colours are not named (Nihon Shoki 22).',
			'608: the princes and ministers “all wore gold hair-flowers, and robes of brocade, purple, embroidery and five-coloured gauze”. 611: gold flowers for the Virtue ranks, leopard tail for Benevolence, bird tail below.',
			'647: seven colours, thirteen grades. Robes: deep purple, light purple, true scarlet, dark blue, green by cap; the Kenbu cap is black silk edged in dark blue. “These caps are worn at the great assemblies, at feasts for guests, and at the fasts of the fourth and seventh months” (Nihon Shoki 25).',
			'647: Silla sends Kim Chunchu, “handsome of face, and good at talk and laughter”. 651: Silla’s envoys arrive in Tang dress and are turned back at Tsukushi.',
			'604: on passing the palace gate, press both hands to the ground and go on the knees; past the threshold, stand and walk.'
		],
		reading: [
			'The colours often given for the caps of 603 (purple, blue, red, yellow, white, black) are a later guess from the five phases.',
			'The crown prince’s yellow-red (黄丹) is in the Yōrō code of 718, which names no colour for the sovereign; the emperor’s yellow-brown is fixed in 820.',
			'The court of 647 sat at Naniwa. Oharida’s plan is used because it is the one the envoys describe.'
		],
		invention: ['The sovereign in deep purple and the crown prince in yellow-red, carried back into the seventh century (Heewon, 2026-12-07).']
	}
];

export const courtById = (id: string): Court | undefined => COURTS.find((c) => c.id === id);
