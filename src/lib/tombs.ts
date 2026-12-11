/**
 * The notable tombs on the map (Heewon, 2026-12-10: "add notable tomb sites, researching the shape of
 * the tombs"). Each stands as a small model of its own kind of tomb, the way the forts stand as castles:
 * Goguryeo's stepped stone pyramids, the square and round earth mounds over painted chambers, Silla's
 * great round and double mounds, the late Silla kerbs of zodiac stones, Gaya's ridges of mounds, the
 * keyhole tombs of the Yeongsan and of Yamato, Baekje's brick vault, the dolmens, and Munmu's rock in
 * the sea.
 *
 * Measures are metres from the surveys (the note says where they disagree). The map draws each tomb far
 * larger than life, as a sign, but keeps its proportions; heights are raised a little so a mound reads.
 * `sure`: `record` (dug or standing, and who lies there is written), `approx` (the site is sure but
 * whose it is, or its exact measure, is a reading), `story` (legend).
 */
import type { Person } from '$lib/people';
import { TOMB_TEXT, type Buried } from '$lib/tombText';
export type TombSide = 'goguryeo' | 'baekje' | 'silla' | 'gaya' | 'mahan' | 'yamato' | 'gojoseon' | 'tang';

/** A mound's place in a group, in metres from the group's middle (+x east, +z south), with its diameter and height. */
export type Mound = [x: number, z: number, d: number, h: number];

export type TombShape =
	/** Stepped stone pyramid (계단식 돌무지무덤): square tiers of dressed or rough stone. */
	| { kind: 'stepped'; side: number; h: number; tiers: number; stone: 'dressed' | 'rubble'; buttress?: boolean; chamber?: boolean; stele?: [x: number, z: number]; companion?: [x: number, z: number] }
	/** A truncated square earth mound (방대형 봉토), over a stone chamber; `kerb` a dressed stone foot. */
	| { kind: 'square'; side: number; h: number; top: number; kerb?: boolean }
	/** Round earth mounds, one or a group. `kerb`: the stone foot; `rail` a stone railing; `stele` a turtle-borne stele in front; `door` the opened passage. */
	| { kind: 'round'; mounds: Mound[]; kerb?: 'natural' | 'zodiac' | 'two-tier'; rail?: boolean; stele?: [x: number, z: number]; door?: 'brick'; wall?: number; ridge?: boolean }
	/** Two round mounds joined back to back (표형분, the gourd), north and south. */
	| { kind: 'gourd'; length: number; width: number; h: number; others?: Mound[] }
	/** Keyhole (전방후원형): a round mound behind, a square front, terraced; `moats` rings of water. */
	| { kind: 'keyhole'; length: number; d: number; front: number; h: number; tiers: number; moats: number }
	/** A great stone chamber laid bare (Ishibutai), its earth long gone. */
	| { kind: 'chamber'; side: number }
	/** Dolmens: `table` (northern, four walls under a cap) or `board` (southern, a cap on low stones), `n` of them. */
	| { kind: 'dolmen'; style: 'table' | 'board'; n: number; spread: number }
	/** Munmu's rock in the East Sea: a ring of rocks round a pool cut in a cross, a slab under the water. */
	| { kind: 'searock'; d: number }
	/** Octagonal (팔각분), Yamato's royal shape of the 7th century: `tiers` of eight sides, `across` flat to flat, on a square `base` if any; `stone` a facing of cut tuff. */
	| { kind: 'octagon'; across: number; h: number; tiers: number; base?: number; stone?: boolean }
	/** A mountain made the tomb (因山爲陵), as Tang buried its emperors: the peak, a spirit road of stone figures (`road` pairs, to the south or north), `que` the twin hills at its gate. */
	| { kind: 'peak'; d: number; h: number; road: number; north?: boolean; que?: boolean };

export type Tomb = {
	id: string;
	en: string;
	ko: string;
	hanja?: string;
	lon: number;
	lat: number;
	/** The year it was raised (a reading where the record gives none). It stands from then on. */
	from: number;
	side: TombSide;
	sure: 'record' | 'approx' | 'story';
	/** 1: drawn at every distance. 2: only once the view comes close (a tomb crowded by a greater one nearby). */
	rank: 1 | 2;
	/** Who lies there, if the chronicle has a page for them. */
	who?: string;
	/** Other names a reader may search by. */
	aliases?: string[];
	shape: TombShape;
	/** What it looks like and how we know; record, reading and invention marked. */
	note: string;
};

/** A ridge of mounds, biggest at the crest, as Gaya laid its kings along the hilltops. Seeded, so it never shifts. */
function ridge(n: number, len: number, big: number, seed: number, bend = 0.2): Mound[] {
	let s = seed;
	const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	const out: Mound[] = [];
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1) - 0.5;
		const crest = 1 - Math.abs(t) * 1.3;
		const d = big * (0.35 + 0.65 * crest) * (0.75 + rnd() * 0.4);
		out.push([t * len, Math.sin(t * Math.PI) * len * bend + (rnd() - 0.5) * big * 0.5, d, d * (0.2 + rnd() * 0.05)]);
	}
	return out;
}

export const TOMBS: Tomb[] = [
	/* ── Goguryeo ── */
	{
		id: 'janggunchong',
		en: 'Tomb of the General',
		ko: '장군총',
		hanja: '將軍塚',
		lon: 126.2096,
		lat: 41.1566,
		from: 491,
		side: 'goguryeo',
		sure: 'approx',
		rank: 1,
		who: 'jangsu',
		shape: { kind: 'stepped', side: 31.6, h: 12.4, tiers: 7, stone: 'dressed', buttress: true, chamber: true, companion: [32, -36] },
		note: 'A pyramid of seven steps in dressed granite, 31.6 m a side and about 12.4 m high, on the hill above Gungnae (Ji’an). The burial chamber opens on the fifth step; great uncut stones lean against each face to hold the steps in (three a side, eleven still standing), and a small dolmen-like tomb stands to the north-east. RECORD: the tomb, its measure and its build (surveyed since 1905). A READING: whose it is. Most give it to King Jangsu (d. 491), some to Gwanggaeto.'
	},
	{
		id: 'taewangneung',
		en: 'Tomb of the Great King',
		ko: '태왕릉',
		hanja: '太王陵',
		lon: 126.1945,
		lat: 41.1385,
		from: 414,
		side: 'goguryeo',
		sure: 'approx',
		rank: 2,
		who: 'gwanggaeto',
		shape: { kind: 'stepped', side: 64, h: 14, tiers: 7, stone: 'rubble', buttress: true, stele: [95, -60] },
		note: 'The greatest of the Gungnae pyramids, some 63–66 m a side and 14 m high, now a slumped hill of stone. Its tiles carry the prayer “May the Great King’s tomb be as safe as a mountain, as firm as a peak” (願太王陵安如山固如岳), and the Gwanggaeto Stele (414, 6.39 m) stands a few hundred metres off (drawn closer). RECORD: the tomb, the tiles and the stele. A READING: that it is Gwanggaeto’s.'
	},
	{
		id: 'dongmyeongneung',
		en: 'Tomb of King Dongmyeong',
		ko: '동명왕릉',
		hanja: '東明王陵',
		lon: 125.9108,
		lat: 38.9506,
		from: 430,
		side: 'goguryeo',
		sure: 'approx',
		rank: 1,
		who: 'jumong',
		shape: { kind: 'square', side: 22, h: 8.2, top: 0.3, kerb: true },
		note: 'A truncated square mound of earth on a dressed stone foot, south-east of Pyongyang, over a stone chamber painted with lotus flowers. RECORD: a royal tomb of the 5th century, beside the temple of Jeongneung. LEGEND: that it holds Jumong, the founder, moved here when the court came to Pyongyang (427). North Korea rebuilt the precinct in 1993; the measures are approximate.'
	},
	{
		id: 'gangseodaemyo',
		en: 'Gangseo Great Tomb',
		ko: '강서대묘',
		hanja: '江西大墓',
		lon: 125.4296,
		lat: 38.9802,
		from: 600,
		side: 'goguryeo',
		sure: 'record',
		rank: 1,
		shape: { kind: 'round', mounds: [[0, 0, 51.6, 8.86], [52, -38, 32, 5.2], [-50, -34, 40.9, 6.81]] },
		note: 'The greatest of the three Gangseo tombs: a round earth mound 51.6 m across and 8.9 m high (the Small Tomb beside it 40.9 m), over a granite chamber where the Four Guardians (the Blue Dragon, White Tiger, Red Bird and the Black Warrior) are painted on the walls. RECORD: the tombs and the paintings, late 6th or early 7th century. Whose they are (King Pyeongwon or Yeongyang have been named) is unknown.'
	},
	{
		id: 'anak3',
		en: 'Anak Tomb No. 3',
		ko: '안악 3호분',
		hanja: '安岳三號墳',
		lon: 125.4669,
		lat: 38.4921,
		from: 357,
		side: 'goguryeo',
		sure: 'record',
		rank: 1,
		shape: { kind: 'square', side: 33, h: 6, top: 0.32 },
		note: 'A square earth mound in Hwanghae over a stone chamber of many rooms, painted with a lord and his lady, a procession of some 250 figures, a kitchen, a well and a stable. An ink line dates it to 357 and names Dong Shou (冬壽), a refugee from the Former Yan. RECORD: the date and the paintings. A READING: whether it is Dong Shou’s own or King Gogugwon’s. The measure is approximate.'
	},
	/* ── Baekje and Mahan ── */
	{
		id: 'seokchon3',
		en: 'Seokchon-dong Tomb No. 3',
		ko: '석촌동 3호분',
		hanja: '石村洞三號墳',
		lon: 127.1033,
		lat: 37.5027,
		from: 375,
		side: 'baekje',
		sure: 'approx',
		rank: 1,
		shape: { kind: 'stepped', side: 50.8, h: 4.5, tiers: 3, stone: 'rubble' },
		note: 'A stepped stone pyramid in the Goguryeo manner, 50.8 × 48.4 m, three steps left of more, in Seoul by Wiryeseong: the founders of Baekje came out of Goguryeo and buried their kings as Goguryeo did. RECORD: the tomb (4th–5th century). A READING: that it is King Geunchogo’s (d. 375).'
	},
	{
		id: 'muryeongneung',
		en: 'Tomb of King Muryeong',
		ko: '무령왕릉',
		hanja: '武寧王陵',
		lon: 127.1123,
		lat: 36.4614,
		from: 525,
		side: 'baekje',
		sure: 'record',
		rank: 1,
		shape: { kind: 'round', mounds: [[0, 0, 20, 7.7], [-26, -4, 18, 5.5], [22, -16, 16, 5]], door: 'brick' },
		note: 'A low round mound on the Songsan-ri hill at Gongju over a vaulted chamber of lotus-patterned bricks, built in the manner of Liang in southern China. Found unopened in 1971: a stone guardian beast stood in the passage, and two stones gave the king’s death (523) and burial (525), and the queen’s (529). RECORD: one of the very few Three Kingdoms royal tombs whose owner is written.'
	},
	{
		id: 'neungsanri',
		en: 'Neungsan-ri Royal Tombs',
		ko: '능산리 고분군',
		hanja: '陵山里古墳群',
		lon: 126.9365,
		lat: 36.2775,
		from: 560,
		side: 'baekje',
		sure: 'approx',
		rank: 1,
		shape: {
			kind: 'round',
			mounds: [[-36, -18, 22, 4.5], [-12, -22, 24, 5], [12, -22, 23, 4.8], [36, -18, 21, 4.4], [-24, 12, 20, 4], [0, 10, 22, 4.6], [24, 12, 20, 4]]
		},
		note: 'Seven low round mounds in two rows on a south-facing slope east of Sabi, each over a stone chamber with a door; the East Lower Tomb is painted with the Four Guardians and lotus. Beside them stood the temple where the Gilt-bronze Incense Burner was found. RECORD: the royal tombs of the Sabi age (538–660). A READING: which king lies in which.'
	},
	{
		id: 'ssangneung',
		en: 'Iksan Twin Tombs',
		ko: '익산 쌍릉',
		hanja: '益山雙陵',
		lon: 127.0108,
		lat: 35.9706,
		from: 641,
		side: 'baekje',
		sure: 'approx',
		rank: 1,
		who: 'kingmu',
		shape: { kind: 'round', mounds: [[0, 0, 30, 5], [6, -44, 24, 3.5]] },
		note: 'Two round mounds some 200 m apart (drawn closer), the Great King’s Tomb (about 30 m across) and the Small King’s (24 m). The bones found in the Great Tomb in 2018 are of an older man who died between 620 and 659. A READING: King Mu (d. 641) and his queen, Seonhwa of the Seodong song.'
	},
	{
		id: 'bannam',
		en: 'Bannam Tombs (Sinchon-ri No. 9)',
		ko: '반남 고분군',
		hanja: '潘南古墳群',
		lon: 126.6424,
		lat: 34.9922,
		from: 450,
		side: 'mahan',
		sure: 'record',
		rank: 1,
		shape: { kind: 'square', side: 30, h: 4.2, top: 0.6 },
		note: 'Broad flat-topped mounds on the Yeongsan, each holding many great jar coffins (옹관) laid in it one after another; Sinchon-ri No. 9 held a gilt-bronze crown. RECORD: the jar-coffin mounds of the last Mahan lords of the Yeongsan basin (5th century), before Baekje took the river.'
	},
	{
		id: 'janggobong',
		en: 'Janggobong Keyhole Tomb',
		ko: '방산리 장고봉 고분',
		lon: 126.6216,
		lat: 34.5213,
		from: 510,
		side: 'mahan',
		sure: 'approx',
		rank: 1,
		shape: { kind: 'keyhole', length: 76, d: 44, front: 40, h: 9, tiers: 1, moats: 0 },
		note: 'The largest of the dozen-odd keyhole-shaped tombs (장고분, “drum tombs”) on the south-west coast and the Yeongsan, 76 m long (the smallest, Myeonghwa-dong at Gwangju, 33 m). RECORD: keyhole tombs of the early 6th century, the shape of Yamato’s kofun. A READING, and much argued: who lies in them (Wa men in Baekje’s service, or local lords allied across the sea). The site’s position here is approximate.'
	},
	/* ── Silla ── */
	{
		id: 'daereungwon',
		en: 'Daereungwon: Hwangnam Great Tomb',
		ko: '대릉원 황남대총',
		hanja: '大陵苑 皇南大塚',
		lon: 129.2119,
		lat: 35.8381,
		from: 450,
		side: 'silla',
		sure: 'record',
		rank: 1,
		shape: {
			kind: 'gourd',
			length: 120,
			width: 80,
			h: 22.6,
			others: [[-110, -70, 47, 12.7], [-40, -120, 30, 7], [95, -60, 34, 8], [80, 60, 26, 6], [-95, 55, 28, 6.5], [150, -10, 22, 5]]
		},
		note: 'The heart of Silla’s royal cemetery in Gyeongju: grass hills over cairns of river stones over wooden chambers (돌무지덧널무덤), a build no robber could open. The Hwangnam Great Tomb is two mounds back to back, 120 m long, 80 m wide and about 23 m high: the king’s to the south, raised first, and the queen’s to the north, whose belt is inscribed “the lady’s belt” (夫人帶). To the north-west stands Cheonmachong (47 m, 12.7 m), named for the flying horse painted on a birch-bark saddle flap. RECORD: dug 1973–75; the gold crowns came out of these mounds.'
	},
	{
		id: 'muyeolneung',
		en: 'Tomb of King Muyeol',
		aliases: ['Tomb of Kim Chunchu', 'Chunchu'],
		ko: '무열왕릉',
		hanja: '武烈王陵',
		lon: 129.1919,
		lat: 35.8369,
		from: 661,
		side: 'silla',
		sure: 'record',
		rank: 2,
		who: 'chunchu',
		shape: { kind: 'round', mounds: [[0, 0, 36.6, 9], [-34, -42, 34, 8.5], [-58, -78, 32, 8], [-76, -112, 29, 7.5], [-88, -144, 26, 7]], kerb: 'natural', stele: [26, 24] },
		note: 'Kim Chunchu’s tomb at the foot of Mount Seondo: a round mound about 36.6 m across (112 m round), its foot held by a ring of natural boulders. In front stands his stele’s turtle, its head raised, with the capstone of six dragons twined round each other on its back; the stone between is lost. Up the ridge behind it rise four great mounds in a line (drawn closer together than they stand), read as his forebears’ tombs. RECORD: the only Silla king’s tomb whose owner is beyond doubt, by the stele’s head (太宗武烈大王之碑). Its height is given as 8.7 m or 13 m.'
	},
	{
		id: 'kimyushinmyo',
		en: 'Tomb of Kim Yushin',
		ko: '김유신 묘',
		hanja: '金庾信墓',
		lon: 129.1997,
		lat: 35.8467,
		from: 673,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'yushin',
		shape: { kind: 'round', mounds: [[0, 0, 30, 5.3]], kerb: 'zodiac', rail: true },
		note: 'A round mound 30 m across on the eastern slope of Songhwa Hill, its foot faced with carved stone panels: the twelve animals of the zodiac in armour, holding weapons, stand guard round it in relief, and a stone railing runs outside them. RECORD: the tomb has been honoured as Yushin’s since Goryeo (he died in 673 and was buried with royal honours, Samguk Sagi). A READING: some argue so rich a kerb fits a king of the 8th century better, and the tomb’s true owner is argued.'
	},
	{
		id: 'seondeokneung',
		en: 'Tomb of Queen Sunduk',
		aliases: ['Tomb of Queen Seondeok', 'Seondeok'],
		ko: '선덕여왕릉',
		hanja: '善德女王陵',
		lon: 129.2391,
		lat: 35.8241,
		from: 647,
		side: 'silla',
		sure: 'record',
		rank: 2,
		who: 'sunduk',
		shape: { kind: 'round', mounds: [[0, 0, 23.6, 6.8]], kerb: 'two-tier' },
		note: 'A round mound 23.6 m across and 6.8 m high on the southern ridge of Nangsan, in a wood of crooked red pines, its foot built up in two courses of natural stone. RECORD (Samguk Yusa): she asked to be buried in the Tushita Heaven (忉利天), and named the place as south of Nangsan; thirty years later Munmu built the Temple of the Four Heavenly Kings below her tomb, and the monks said the prophecy was kept, Tushita standing above the Four Kings’ heaven.'
	},
	{
		id: 'daewangam',
		en: 'Daewangam: King Munmu’s Underwater Tomb',
		ko: '대왕암 (문무대왕릉)',
		hanja: '大王巖',
		lon: 129.4877,
		lat: 35.7375,
		from: 681,
		side: 'silla',
		sure: 'approx',
		rank: 1,
		who: 'munmu',
		shape: { kind: 'searock', d: 36 },
		note: 'A rock islet some 200 m off the East Sea shore at Bonggil, ringed by jagged stone, with a pool in the middle cut through by water channels in the shape of a cross, and a great flat stone lying under the water. RECORD (Samguk Sagi): King Munmu, who finished the wars, asked to be cremated and laid on the great rock at the East Sea’s mouth, to become a dragon of the sea and guard Silla from the Wa. A READING: whether his ashes lie under the slab or were scattered there.'
	},
	/* ── Gaya ── */
	{
		id: 'jisandong',
		en: 'Jisan-dong Tombs (Daegaya)',
		ko: '지산동 고분군',
		hanja: '池山洞古墳群',
		lon: 128.2612,
		lat: 35.7286,
		from: 420,
		side: 'gaya',
		sure: 'record',
		rank: 1,
		shape: { kind: 'round', mounds: ridge(13, 300, 46, 7, 0.16), ridge: true },
		note: 'Over seven hundred mounds strung along the ridge above Goryeong, the great ones on the crest (No. 47 about 49 m across): the kings of Daegaya. Tomb 44 held the lord and some forty men, women and children buried with him (순장). RECORD: dug since 1977; on the World Heritage list since 2023 with the other Gaya tumuli.'
	},
	{
		id: 'malisan',
		en: 'Malisan Tombs (Ara Gaya)',
		ko: '말이산 고분군',
		hanja: '末伊山古墳群',
		lon: 128.4072,
		lat: 35.2702,
		from: 420,
		side: 'gaya',
		sure: 'record',
		rank: 1,
		shape: { kind: 'round', mounds: ridge(11, 260, 40, 31, 0.1), ridge: true },
		note: 'Ara Gaya’s kings on the long ridge running through Haman, a line of round mounds from the north end to the south; Tomb 13’s capstone is cut with a map of the stars. RECORD: dug since 1917; World Heritage (2023). Ara Gaya made the horse armour found here.'
	},
	{
		id: 'daeseongdong',
		en: 'Daeseong-dong Tombs (Geumgwan Gaya)',
		ko: '대성동 고분군',
		hanja: '大成洞古墳群',
		lon: 128.8725,
		lat: 35.2387,
		from: 150,
		side: 'gaya',
		sure: 'record',
		rank: 1,
		shape: { kind: 'round', mounds: ridge(8, 150, 22, 5, 0.12), ridge: true },
		note: 'The low hill in Gimhae where Geumgwan Gaya buried its kings from the 2nd to the 5th century, in wooden chambers with iron ingots laid as a floor, horse gear and northern bronze cauldrons. The mounds are low; the wealth was underground. RECORD: dug since 1990.'
	},
	{
		id: 'suroneung',
		en: 'Tomb of King Suro',
		ko: '수로왕릉',
		hanja: '首露王陵',
		lon: 128.8778,
		lat: 35.2318,
		from: 199,
		side: 'gaya',
		sure: 'story',
		rank: 2,
		who: 'suro',
		shape: { kind: 'round', mounds: [[0, 0, 22, 6]], wall: 70 },
		note: 'A round mound in a walled precinct in Gimhae. LEGEND (Samguk Yusa, Garakguk-gi): Suro, born from a golden egg on Gujibong, reigned 158 years and was buried here in 199. RECORD: the precinct as it stands was rebuilt under Joseon (1580 on); the mound has never been dug.'
	},
	/* ── Yamato ── */
	{
		id: 'daisen',
		en: 'Daisen Kofun',
		ko: '다이센 고분',
		hanja: '大仙古墳',
		lon: 135.4874,
		lat: 34.564,
		from: 450,
		side: 'yamato',
		sure: 'approx',
		rank: 1,
		shape: { kind: 'keyhole', length: 486, d: 249, front: 307, h: 35, tiers: 3, moats: 3 },
		note: 'The greatest of Japan’s keyhole tombs, 486 m long (the round part 249 m across and 35 m high, the front 307 m wide), in three terraces, inside three moats, on the plain above Naniwa. RECORD: 5th century. A READING: the Imperial Household calls it Emperor Nintoku’s, and does not let it be dug.'
	},
	{
		id: 'ishibutai',
		en: 'Ishibutai Kofun',
		ko: '이시부타이 고분',
		hanja: '石舞台古墳',
		lon: 135.8263,
		lat: 34.4666,
		from: 626,
		side: 'yamato',
		sure: 'approx',
		rank: 1,
		shape: { kind: 'chamber', side: 50 },
		note: 'At Asuka: some thirty great boulders, the roof stone about 77 tonnes, a chamber 7.7 m long laid bare when its earth was stripped away; the square mound it stood in was about 50 m a side, with a stone-lined moat. RECORD: early 7th century. A READING: that it is Soga no Umako’s (d. 626), the minister who brought Baekje’s Buddhism and builders into Yamato.'
	},
	/* ── The old age ── */
	{
		id: 'ganghwadolmen',
		en: 'Ganghwa Dolmens',
		ko: '강화 고인돌',
		hanja: '江華支石墓',
		lon: 126.4383,
		lat: 37.7743,
		from: -1000,
		side: 'gojoseon',
		sure: 'record',
		rank: 1,
		shape: { kind: 'dolmen', style: 'table', n: 5, spread: 40 },
		note: 'Table dolmens of the northern kind: walls of stone slabs under one great capstone. Bugeun-ri’s cap is 6.5 m by 5.2 m, standing 2.45 m high. RECORD: Bronze Age graves (first millennium BCE); the peninsula holds more dolmens than anywhere on earth, and these, with Gochang and Hwasun, are World Heritage. They were old already when the Samhan began.'
	},
	{
		id: 'gochangdolmen',
		en: 'Gochang Dolmens',
		ko: '고창 고인돌',
		hanja: '高敞支石墓',
		lon: 126.6489,
		lat: 35.4452,
		from: -1000,
		side: 'gojoseon',
		sure: 'record',
		rank: 1,
		shape: { kind: 'dolmen', style: 'board', n: 14, spread: 80 },
		note: 'Some 440 dolmens along the foot of the hills at Jungnim-ri, most of the southern kind: a heavy capstone resting low on small stones, like a go board. RECORD: Bronze Age (first millennium BCE); World Heritage.'
	},
	/* ── The tombs of the story's own people (Heewon, 2026-12-11: "look for all tombs of people from this story period") ── */
	{
		id: 'jinpyeongneung',
		en: 'Tomb of King Jinpyung',
		ko: '진평왕릉',
		hanja: '眞平王陵',
		aliases: ['Tomb of King Jinpyeong', 'Jinpyeong'],
		lon: 129.2489,
		lat: 35.8431,
		from: 632,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'jinpyung',
		shape: { kind: 'round', mounds: [[0, 0, 38, 7.9]] },
		note: 'A plain round mound about 38 m across in the fields of Bomun-dong, east of Nangsan, with no stone kerb. RECORD: King Jinpyeong, Sunduk’s father, died in 632 and was buried at Hanji (Samguk Sagi). READING: that Hanji is this field; the naming is old but unproven. The point is approximate.'
	},
	{
		id: 'jindeokneung',
		en: 'Tomb of Queen Jinduk',
		ko: '진덕여왕릉',
		hanja: '眞德女王陵',
		aliases: ['Tomb of Queen Jindeok', 'Jindeok'],
		lon: 129.1745,
		lat: 35.8967,
		from: 654,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'jinduk',
		shape: { kind: 'round', mounds: [[0, 0, 14.4, 4]], kerb: 'zodiac' },
		note: 'A small round mound on a hillside in Hyeongok-myeon, north-west of Gyeongju, its foot faced with stone panels carved with the twelve zodiac guardians. RECORD: Queen Jindeok, the last of the sacred-bone line, died in 654 and was buried at Saryang-bu (Samguk Sagi). READING: the tomb so named stands far from Saryang-bu, and its zodiac kerb looks a century later, so many doubt it. The point is approximate.'
	},
	{
		id: 'jinheungneung',
		en: 'Tomb of King Jinheung',
		ko: '진흥왕릉',
		hanja: '眞興王陵',
		lon: 129.1878,
		lat: 35.8386,
		from: 576,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'jinheung',
		shape: { kind: 'round', mounds: [[0, 0, 20.4, 5.6]], kerb: 'natural' },
		note: 'A round mound about 20 m across on the slope of Mount Seondo above Seoak-dong, a few natural stones at its foot. RECORD: King Jinheung died in 576 and was buried on the Aegong-sa peak (Samguk Sagi). READING: the naming of this mound is Joseon’s; others give him one of the four great mounds above Muyeol’s tomb.'
	},
	{
		id: 'jinjineung',
		en: 'Tomb of King Jinji',
		ko: '진지왕릉',
		hanja: '眞智王陵',
		lon: 129.1871,
		lat: 35.8372,
		from: 579,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'jinji',
		shape: { kind: 'round', mounds: [[0, 0, 20.7, 5.2]], kerb: 'natural' },
		note: 'A round mound about 21 m across just below Jinheung’s on the same slope. RECORD: King Jinji, Chunchu’s grandfather, was deposed in 579 and buried north of Yeonggyeong-sa (Samguk Sagi). READING: the naming is Joseon’s.'
	},
	{
		id: 'beopheungneung',
		en: 'Tomb of King Buphung',
		ko: '법흥왕릉',
		hanja: '法興王陵',
		aliases: ['Tomb of King Beopheung', 'Beopheung'],
		lon: 129.1822,
		lat: 35.8258,
		from: 540,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'beopheung',
		shape: { kind: 'round', mounds: [[0, 0, 13.3, 3]], kerb: 'natural' },
		note: 'A small round mound in the pines of Hyohyeon-dong, a few stones of its kerb showing. RECORD: King Beopheung, who made Buddhism Silla’s faith, died in 540 and was buried on the peak north of Aegong-sa (Samguk Sagi). READING: the naming of this mound; some put him in the Seoak-dong mounds instead.'
	},
	{
		id: 'kiminmunmyo',
		en: 'Tomb of Kim Inmun',
		ko: '김인문 묘',
		hanja: '金仁問墓',
		lon: 129.1957,
		lat: 35.8372,
		from: 695,
		side: 'silla',
		sure: 'approx',
		rank: 2,
		who: 'inmun',
		shape: { kind: 'round', mounds: [[0, 0, 30, 7.5]], stele: [0, 26] },
		note: 'A round mound across the road from Muyeol’s tomb, with a stone turtle that once bore a stele in front of it. RECORD: Kim Inmun, Chunchu’s son and Silla’s envoy at the Tang court, died in Chang’an in 694 and was brought home and buried west of the capital in 695 (Samguk Sagi). READING: this mound and the turtle beside it are his by tradition. The stele’s place is drawn.'
	},
	{
		id: 'gyebaekmyo',
		en: 'Tomb of Gyebek',
		ko: '계백 장군 묘',
		hanja: '階伯將軍墓',
		aliases: ['Tomb of General Gyebaek', 'Gyebaek'],
		lon: 127.1748,
		lat: 36.2131,
		from: 660,
		side: 'baekje',
		sure: 'story',
		rank: 1,
		who: 'gyebek',
		shape: { kind: 'round', mounds: [[0, 0, 9, 2.6]], kerb: 'natural', stele: [0, 10] },
		note: 'A small round mound on a hill at Sinpung-ri in Nonsan, near the field of Hwangsanbeol, rebuilt with a stone kerb in 1976 and a shrine below. RECORD: Gyebaek fell at Hwangsanbeol in 660 with his five thousand. LEGEND: the villagers kept this grave as his (the “head grave”) and it was named so in 1966; no burial has been proved. The point is approximate.'
	},
	{
		id: 'beimang',
		en: 'Beimang Hill, the exiles’ graves',
		ko: '북망산 (망국 유민의 무덤)',
		hanja: '北邙山',
		aliases: ['Mangshan', 'Beimang', 'Bukmangsan', '북망산'],
		lon: 112.4762,
		lat: 34.7451,
		from: 660,
		side: 'tang',
		sure: 'approx',
		rank: 1,
		shape: {
			kind: 'round',
			mounds: [
				[0, 0, 16, 4.5],
				[34, 12, 13, 3.6],
				[-30, 16, 12, 3.2],
				[14, -30, 13, 3.6],
				[-14, 34, 11, 3],
				[40, -24, 10, 2.8]
			]
		},
		note: 'The low hills north of Luoyang, the great burial ground of the Han and Tang capitals. RECORD: King Euija died a captive in 660 and was buried beside the last kings of Wu and Chen (Samguk Sagi); the epitaphs of Prince Yung (d. 682), Yeon Namseng (d. 679) and Hukchi Sangji (d. 689) were dug up here in the 1920s. Where each grave lies is lost, so the mounds are drawn, not surveyed.'
	},
	{
		id: 'shinagaryo',
		en: 'Tomb of Prince Shōtoku',
		ko: '쇼토쿠 태자묘',
		hanja: '聖徳太子墓',
		aliases: ['Shinaga', 'Eifuku-ji', 'Shotoku'],
		lon: 135.6481,
		lat: 34.5226,
		from: 622,
		side: 'yamato',
		sure: 'approx',
		rank: 1,
		who: 'shotoku',
		shape: { kind: 'round', mounds: [[0, 0, 54, 7.2]], kerb: 'two-tier' },
		note: 'A round mound about 54 m across behind the temple of Eifuku-ji at Shinaga, south-east of Osaka, its foot ringed in stone. RECORD: the Nihon Shoki says the prince was buried at Shinaga in 621/622. READING: the Imperial Household’s naming of this mound, with his mother and his consort beside him by tradition; it has never been dug.'
	},
	{
		id: 'yamadatakatsuka',
		en: 'Tomb of Empress Suiko',
		ko: '스이코 천황릉',
		hanja: '推古天皇陵',
		aliases: ['Yamada Takatsuka', 'Suiko'],
		lon: 135.6431,
		lat: 34.5194,
		from: 628,
		side: 'yamato',
		sure: 'approx',
		rank: 2,
		who: 'suiko',
		shape: { kind: 'square', side: 60, h: 10, top: 0.45 },
		note: 'A square mound of three terraces, about 63 × 56 m, at Yamada in the same valley as Shōtoku’s. RECORD: Suiko asked to be buried with her son Takeda, and the Kojiki gives her tomb at Shinaga. READING: the Imperial Household’s naming; the square shape and the date fit, and a twin-chamber burial has been suggested from surveys. Never dug.'
	},
	{
		id: 'kengoshizuka',
		en: 'Kengoshizuka, tomb of the Eastern Empress',
		ko: '겐고시즈카 (사이메이 천황릉)',
		hanja: '牽牛子塚古墳',
		aliases: ['Kengoshizuka', 'Tomb of Empress Saimei', 'Saimei'],
		lon: 135.7766,
		lat: 34.4618,
		from: 667,
		side: 'yamato',
		sure: 'approx',
		rank: 2,
		who: 'saimei',
		shape: { kind: 'octagon', across: 22, h: 4.5, tiers: 3, stone: true },
		note: 'An octagonal mound some 22 m across in the hills west of Asuka, its terraces faced with slabs of white tuff, over a chamber cut from one great rock and split in two by a wall. RECORD: Saimei died at Asakura in 661 while the fleet gathered for Baekje, and the Nihon Shoki says that in 667 she was buried with her daughter Hashihito, her granddaughter Ōta in a small tomb before it. READING: the excavations of 2009–10 found the twin chamber and Ōta’s tomb beside it (Koshitsuka-gomon), so most now accept the naming.'
	},
	{
		id: 'dannozuka',
		en: 'Tomb of King Jomei',
		ko: '조메이 천황릉',
		hanja: '舒明天皇陵',
		aliases: ['Dannozuka', 'Oshisaka', 'Jomei'],
		lon: 135.8846,
		lat: 34.5329,
		from: 643,
		side: 'yamato',
		sure: 'approx',
		rank: 2,
		who: 'jomei',
		shape: { kind: 'octagon', across: 42, h: 12, tiers: 3, base: 105 },
		note: 'The first of the octagonal royal tombs: an eight-sided mound about 42 m across on a broad square terrace, at Oshisaka east of Asuka. RECORD: King Jomei, Tenji’s father, died in 641 and was moved to Oshisaka in 643 (Nihon Shoki). READING: the Imperial Household’s naming, which the shape and date support. The terrace’s measure is approximate.'
	},
	{
		id: 'yamashinaryo',
		en: 'Tomb of the Eastern Prince (Tenji)',
		ko: '덴지 천황릉',
		hanja: '天智天皇陵',
		aliases: ['Yamashina', 'Tomb of Emperor Tenji', 'Tenji', 'Naka no Ōe'],
		lon: 135.8172,
		lat: 34.9979,
		from: 672,
		side: 'yamato',
		sure: 'approx',
		rank: 1,
		who: 'tenji',
		shape: { kind: 'octagon', across: 42, h: 8, tiers: 2, base: 70 },
		note: 'An octagonal mound about 42 m across on a square terrace 70 m wide, in the woods of Yamashina east of Kyoto. RECORD: Tenji died in 672 at Ōmi; the Nihon Shoki says the tomb at Yamashina was being finished in 699. READING: one of the few imperial namings scholars broadly accept. Never dug.'
	},
	{
		id: 'zhaoling',
		en: 'Zhaoling, tomb of the Second Emperor',
		ko: '소릉 (당 태종릉)',
		hanja: '昭陵',
		aliases: ['Zhaoling', 'Tomb of Taizong', 'Jiuzong', '소릉'],
		lon: 108.5352,
		lat: 34.6381,
		from: 636,
		side: 'tang',
		sure: 'record',
		rank: 1,
		who: 'taizong',
		shape: { kind: 'peak', d: 1800, h: 380, road: 7, north: true },
		note: 'Mount Jiuzong north-west of Chang’an, the whole peak taken as the tomb, the chamber cut into it. RECORD: Taizong buried his empress here in 636 and was laid beside her in 649. On the north altar stood the fourteen stone statues of the rulers who submitted to him and the six stone reliefs of his war horses (two of them now in Philadelphia). He invaded Goguryeo in 645 and was turned back at Ansi.'
	},
	{
		id: 'qianling',
		en: 'Qianling, tomb of the Third Emperor and Wu Zetian',
		ko: '건릉 (당 고종과 측천무후의 능)',
		hanja: '乾陵',
		aliases: ['Qianling', 'Tomb of Gaozong', 'Tomb of Wu Zetian', '건릉'],
		lon: 108.2161,
		lat: 34.5797,
		from: 684,
		side: 'tang',
		sure: 'record',
		rank: 1,
		who: 'gaozong',
		shape: { kind: 'peak', d: 1500, h: 300, road: 10, que: true },
		note: 'Mount Liang north-west of Chang’an: the north peak is the tomb, and the spirit road climbs to it between the two lower southern peaks, each crowned with a watchtower. RECORD: Gaozong, under whom Baekje (660) and Goguryeo (668) fell, was buried here in 684, and Wu Zetian beside him in 706, the only tomb to hold two Tang sovereigns. Along the road stand winged horses, ostriches, generals and the sixty-one headless statues of foreign envoys; the tomb has never been opened.'
	}
];


const KIND_EN: Record<TombShape['kind'], string> = {
	stepped: 'Stepped stone pyramid',
	square: 'Square earth mound',
	round: 'Round earth mound',
	gourd: 'Double round mound',
	keyhole: 'Keyhole tomb',
	chamber: 'Stone chamber tomb',
	dolmen: 'Dolmens',
	searock: 'Tomb in the sea',
	octagon: 'Octagonal tomb',
	peak: 'Mountain tomb'
};
export const tombKind = (t: Tomb) => KIND_EN[t.shape.kind];
export const tombWiki = (id: string) => `tomb-${id}`;

const KINGDOM: Record<Tomb['side'], Person['kingdom']> = { goguryeo: 'goguryeo', baekje: 'baekje', silla: 'silla', gaya: 'gaya', mahan: 'baekje', yamato: 'yamato', gojoseon: 'other', tang: 'tang' };
const SURE: Record<Tomb['sure'], string> = { record: 'Record', approx: 'Record, with a reading', story: 'Legend' };
const when = (y: number) => (y < 0 ? `c. ${-y} BCE` : `c. ${y}`);

/** The tombs a person lies in (or is said to), for the backlink on their own page. */
export const TOMBS_OF = new Map<string, { tomb: Tomb; b: Buried }[]>();
for (const t of TOMBS)
	for (const b of TOMB_TEXT[t.id]?.buried ?? [])
		if (b.id) TOMBS_OF.set(b.id, [...(TOMBS_OF.get(b.id) ?? []), { tomb: t, b }]);

/** A wiki article for every tomb: its 3D model as the picture, the tomb, who lies there, how sure we are, and its timeline. */
export const TOMB_PROFILES: Person[] = TOMBS.map((t) => {
	const x = TOMB_TEXT[t.id];
	return {
		id: tombWiki(t.id),
		name: t.en,
		korean: t.ko,
		hanja: t.hanja,
		title: `${tombKind(t)} · tomb`,
		entity: 'place',
		kingdom: KINGDOM[t.side],
		model: `tomb:${t.id}`,
		summary: x?.summary,
		tagline: `${tombKind(t)}, ${when(t.from)}. ${x ? x.lies.en + '. ' : ''}${SURE[t.sure]}.`,
		arc: x?.story ?? t.note,
		events: x?.events,
		tags: ['tomb'],
		aliases: [t.en, t.ko, ...(t.hanja ? [t.hanja] : []), ...(t.aliases ?? [])]
	};
});
