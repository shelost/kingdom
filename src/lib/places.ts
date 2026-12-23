/**
 * Places on the Samhan map (three_kingdoms_map.svg, viewBox 0 0 595 842).
 *
 * Names and marker shapes follow the labelled map:
 *   ● fortress/city   ▲ mountain   ◆ river   ■ harbour   ◇ cavern
 * Coordinates are real longitude/latitude projected onto the sheet through the
 * map's three printed capital rings (Pyongyang, Sabi, Gyungju), so the
 * coastline and the markers agree. Identifications follow the
 * conventional ones (Samguk Sagi / namu.wiki): 대야성=합천, 황산벌=논산,
 * 안시성=요녕 해성, 살수=청천강, 백강·기벌포=금강 하구, 매소성=연천.
 *
 * Every place also doubles as a profile (entity: 'place') so the side panel,
 * prose links, and map can open the same record.
 */

import type { LifeEvent, Person } from '$lib/people';
import type { Pt } from '$lib/mapPaths';
import { project } from './borders.ts';
import { MAP_TERRAIN } from './mapTerrain.ts';
import riversNe from './data/rivers-ne.json' with { type: 'json' };
import riversTraced from './data/rivers-traced.json' with { type: 'json' };

export type PlaceKind = 'city' | 'building' | 'mountain' | 'river' | 'harbor' | 'cave' | 'realm' | 'room';

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
	city: 'City / Fortress',
	building: 'Building',
	mountain: 'Mountain',
	river: 'River',
	harbor: 'Harbour',
	cave: 'Cavern',
	realm: 'Realm',
	room: 'Room'
};

export const PLACE_KIND_LABEL_KO: Record<PlaceKind, string> = {
	city: '도성 · 성',
	building: '건물',
	mountain: '산',
	river: '강',
	harbor: '항구',
	cave: '동굴',
	realm: '세계',
	room: '방'
};

export interface Place {
	id: string;
	name: string;
	korean?: string;
	hanja?: string;
	x: number;
	y: number;
	kind: PlaceKind;
	/** whose land it is — drives the marker colour */
	side: Person['kingdom'];
	/**
	 * Parent city / fortress when `kind !== 'city'`.
	 * Wiki: Place or Room → City → Kingdom. Cities themselves omit this.
	 * Cosmological sites (저승, 하늘나라) leave it unset — no earthly city.
	 * A site inside a realm (Flower Cliff in 서천꽃밭) may point at that realm.
	 * Rooms (`kind: 'room'`) always sit inside a city and stay off the map.
	 */
	cityId?: string;
	/** first year the city stands (negative = BCE); unset = always on the map */
	founded?: number;
	/** last year it stands as a city */
	fell?: number;
	/** a royal capital: drawn with a gold ring and its Hangul name shown */
	capital?: boolean;
	/** one line for the hover explainer / profile tagline */
	blurb: string;
	/** longer profile copy */
	arc?: string;
	/** profile portrait / location art */
	avatar?: string;
	/** more location boards of the same place, after the avatar */
	gallery?: string[];
	title?: string;
	events?: LifeEvent[];
	aliases?: string[];
	/** Lived-in epithets — mirrored onto the place profile’s sobriquets. */
	sobriquets?: string[];
	/**
	 * Manual wiki relevance nudge (see `Person.weight`). Myth rivers and the
	 * ten hells that never speak in the chronicle get a large negative.
	 */
	weight?: number;
	/** sits outside the map frame; not drawn as a permanent marker */
	offMap?: boolean;
}

/**
 * A gold capital pill only while the city is actually the seat.
 * Pyongyang stops in 668, Sabi in 660. After that they are towns.
 */
const CAPITAL_YEARS: Record<string, [number, number]> = {
	/*
	 * Each kingdom's seat year by year (Heewon, 2026-12-10: the capitals always shown, the light moving when
	 * the court moves). RECORD, Samguk Sagi: Goguryeo at Jolbon from 37 BCE, at Gungnae from 3 CE (Yuri),
	 * at Pyongyang from 427 (Jangsu); Baekje at Wirye (Hanseong) from 18 BCE, at Ungjin from 475 after
	 * Hanseong fell, at Sabi from 538 (Seong); Silla at Surabol throughout. Gaya's league looked first to
	 * Geumgwan at Gimhae and, after Goguryeo's blow of 400, to Daegaya at Goryeong (archaeology; the
	 * hand-over year is a reading).
	 */
	jolbon: [-37, 2],
	gungnae: [3, 426],
	pyongyang: [427, 668],
	wirye: [-18, 474],
	ungjin: [475, 537],
	sabi: [538, 660],
	surabol: [-57, 935],
	geumgwan: [42, 399],
	daegaya: [400, 562],
	mugun: [-100, 1000],
	buyeo_north: [-200, 494]
};

export function capitalIn(id: string, year: number): boolean {
	const span = CAPITAL_YEARS[id];
	return !!span && year >= span[0] && year <= span[1];
}

/**
 * A second capital (別都): late Goguryeo kept three, Pyongyang with Gungnae and Hanseong, and "called
 * them the Three Capitals" (Book of Sui, RECORD). Gungnae is one from the move south in 427; when
 * Hanseong became one is not recorded, so its span here is a reading.
 */
const SECOND_CAPITAL_YEARS: Record<string, [number, number]> = {
	gungnae: [427, 668],
	hanseong_gg: [550, 668]
};

export function secondCapitalIn(id: string, year: number): boolean {
	const span = SECOND_CAPITAL_YEARS[id];
	return !!span && year >= span[0] && year <= span[1];
}

export const PLACES: Record<string, Place> = {
	// ————————————————————————— Goguryeo —————————————————————————
	pyongyang: {
		id: 'pyongyang',
		founded: -108,
		name: 'Pyongyang',
		korean: '평양성',
		hanja: '平壤城',
		x: 258,
		y: 456,
		kind: 'city',
		side: 'goguryeo',
		capital: true,
		avatar: '/pl_pyongyang_fortress.png',
		gallery: ['/pl_pyongyang_fortress.png', '/pl_taehak.png'],
		blurb:
			'Red Sun’s capital — Goguryeo’s seat. Yeon Gesomun butchers the court here in 642; the walls hold every siege until they are opened from inside in 668.',
		arc: 'Jangsu moved the court here from Gungnae in 427, to break the old northern houses and face the whole peninsula (record). Everything that governs moved with it: the king’s palace (first Anhak Palace, then from 586 the walled city of Jangan, begun in 552), the council of the great nobles and the chief minister, the Tehak, the state temples, the arsenals and granaries, and the halls where the envoys of Sui and Tang, Silla, Baekje and Yamato were received. The five bu, once five tribes, became the five quarters of the city where their nobles lived. Gungnae in the north and Hanseong in the south stayed as second capitals: Goguryeo called the three the Three Capitals (Book of Sui).',
		events: [
			{ year: 427, label: 'Jangsu moves the court from Gungnae to Pyongyang.' },
			{ year: 552, label: 'The walls of Jangan Fortress are begun.' },
			{ year: 586, label: 'The court moves inside Jangan Fortress.' }
		],
		sobriquets: ['City of the Red Sun'],
		aliases: ['Pyongyang', '평양성', 'City of the Red Sun']
	},
	taehak: {
		id: 'taehak',
		name: 'The Tehak',
		korean: '태학',
		hanja: '太學',
		x: 259,
		y: 452,
		kind: 'city',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		avatar: '/pl_taehak.png',
		blurb:
			'Goguryeo’s Grand Academy on its walled hill in Pyongyang, where the noble sons learn the Analects in the morning and, until Yeon pays its debts, the sutras after lunch.',
		arc: 'Founded at Gungnae in 372 by King Sosurim, the first state school on the peninsula (Samguk Sagi, record). It trains the state’s officers, so it went south with the court when Jangsu moved the capital to Pyongyang in 427. Where in Pyongyang it stood is not recorded; the chronicle walls it on a hill in the city. Private halls, the gyeongdang, taught archery and letters to the young in every ward.',
		aliases: ['The Tehak', 'Tehak', 'Taehak', '태학', 'Grand Academy']
	},
	yodong: {
		id: 'yodong',
		founded: -282,
		name: 'Yodong',
		korean: '요동성',
		hanja: '遼東城',
		x: 153,
		y: 342,
		kind: 'city',
		side: 'goguryeo',
		avatar: '/pl_yodong_fortress.png',
		blurb: 'The great western fortress guarding the Liao. Taizong storms it in the fifth month of 645.',
		aliases: ['Yodong', '요동성', 'Eastern Fortress']
	},
	buyeo_fort: {
		id: 'buyeo_fort',
		founded: 410,
		name: 'Buyeo Fortress',
		korean: '부여성',
		x: 239,
		y: 179,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'The northern end of the thousand-li wall, on the old Buyeo plain. The steppe is the next thing north. Xue Rengui takes it in the second month of 668.',
		aliases: ['Buyeo Fortress', '부여성']
	},
	chek_fort: {
		id: 'chek_fort',
		founded: 98,
		name: 'Chek Fortress',
		korean: '책성',
		hanja: '柵城',
		x: 452,
		y: 254,
		kind: 'city',
		side: 'goguryeo',
		avatar: '/pl_yeon_fortress.png',
		blurb:
			'The Yeon home fortress, seat of the Eastern Commandery, by the mouth of the Duman — snow, stone, one red munru above the cloud sea. As far from Pyongyang as an order can travel and still be obeyed. The Mohe are the next thing east.',
		aliases: ['Chek Fortress', '책성', 'Eastern Hall', 'Yeon fortress', '연씨 동부산성']
	},
	sinseong: {
		id: 'sinseong',
		founded: 276,
		name: 'New Fortress',
		korean: '신성 (무순)',
		x: 186,
		y: 310,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'The wall’s anchor on the northern road. In 645 the emperor’s cousin spends ten days under it and leaves with nothing.',
		aliases: ['New Fortress', '신성']
	},
	gaemo: {
		id: 'gaemo',
		founded: 404,
		name: 'Gemo',
		korean: '개모성',
		x: 164,
		y: 319,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'The next fort down the line. It lasts a little over ten days in 645, and the seven hundred men Yeon sent to hold it ask to serve the emperor instead.',
		aliases: ['Gaemo', '개모성']
	},
	baegam: {
		id: 'baegam',
		founded: 404,
		name: 'White Rock',
		korean: '백암성',
		x: 163,
		y: 336,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'A cliff fort east of Yodong. Yeon’s riders break out and put a spear in the Western general’s waist; the fort’s lord opens the gate anyway.',
		aliases: ['White Rock', 'White Rock Fortress', '백암성']
	},
	geonan: {
		id: 'geonan',
		founded: 404,
		name: 'Gunan',
		korean: '건안성',
		x: 118,
		y: 387,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'South of Ansi on the coast road. In 645 the emperor’s generals tell him to take it first. He goes to look at Ansi instead.',
		aliases: ['Geonan', '건안성']
	},
	bisa: {
		id: 'bisa',
		founded: 404,
		name: 'Bisa',
		korean: '비사성 (대련)',
		x: 93,
		y: 453,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'The last stone of the wall, on the cape where the land runs out. The Western fleet comes at it from the sea in 645 and takes it in a month.',
		aliases: ['Bisa Fortress', '비사성']
	},
	liao: {
		id: 'liao',
		name: 'Liao River',
		korean: '요하',
		x: 127,
		y: 349,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'yodong',
		blurb:
			'Two hundred li of marsh between the empire and the wall. The Western host once went in up to the knee and came out as a song. In 645 the West lay a road across it, then tear the road up behind them.',
		aliases: ['Liao River', 'Liao marsh', '요하']
	},
	amnok: {
		id: 'amnok',
		name: 'Amnok',
		korean: '압록',
		hanja: '鴨綠江',
		x: 214,
		y: 394,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'gungnae',
		avatar: '/pl_amnok_river.png',
		gallery: ['/pl_amnok_pavillion.png'],
		title: 'One of the Seven Great Rivers',
		blurb:
			'Habek’s river — duck-head green. Tang clerks wrote 鴨淥: the water takes the colour of a mallard’s neck.',
		arc: 'The northern wall of the peninsula, and Habek’s house. Three daughters in the current; the sun god crosses on the same hour every day until the day he looks down. Modern mouths say Amnok (압록강). The chronicle keeps Duck Green — 鴨綠, the colour Tang already named.',
		sobriquets: ['Duck Green', 'Habek’s river'],
		aliases: [
			'Duck Green',
			'Duck-Green River',
			'Amnok',
			'Amnok River',
			'the Amnok',
			'압록',
			'압록강',
			'鴨綠',
			'鴨綠江',
			'鴨淥',
			'Yalu'
		]
	},
	duman: {
		id: 'duman',
		name: 'Duman',
		korean: '두만',
		hanja: '豆滿江',
		x: 408,
		y: 273,
		kind: 'river',
		side: 'goguryeo',
		title: 'One of the Seven Great Rivers',
		blurb:
			'The north-east wall — beans-full by the hanja, a Manchu valley by older mouths.',
		arc: 'Out of Taebek’s east shoulder into the East Sea. The hanja 豆滿 reads Bean-Full; older Jurchen mouths kept a bird-valley name the clerks wrote as 圖們. Modern mouths say Duman. The chronicle keeps the reading on the page.',
		sobriquets: ['Bean-Full'],
		aliases: [
			'Bean-Full',
			'Bean-Full River',
			'Duman',
			'Duman River',
			'the Duman',
			'두만',
			'두만강',
			'豆滿',
			'豆滿江',
			'Tumen',
			'圖們'
		]
	},
	amur: {
		id: 'amur',
		name: 'Black Dragon River',
		korean: '흑룡강',
		hanja: '黑龍江',
		/* off the hand-drawn sheet: it stands at its surveyed place on the middle Amur (PLACE_GEO) */
		x: 442,
		y: -71,
		offMap: true,
		kind: 'river',
		side: 'other',
		blurb:
			'The great river north of the Malgal, the Amur. The age that fills this book called it the Black River (黑水, Heishui) and named its tribes after it; the Black Dragon is a later name.',
		arc: 'It rises where the Shilka and the Argun meet and runs two thousand li east and then north to the Okhotsk Sea, the wall of the Black River Malgal, who never bow to Balhae and send to the West over its head. RECORD: the Tang books call the people 黑水靺鞨 and the river 黑水. INVENTION for the age: the name Black Dragon River (黑龍江, Heilongjiang; Manchu Sahaliyan Ula, “the black river”) comes with the Qing, a thousand years on. It is set here as the one name a reader will know it by, and tagged so.',
		sobriquets: ['The Black River'],
		aliases: ['Black Dragon River', 'Black Dragon', 'Amur', 'Amur River', 'Heilong', 'Heilongjiang', 'Black River', '흑룡강', '흑수', '아무르', '黑龍江', '黑水', 'Sahaliyan Ula']
	},
	daedong: {
		id: 'daedong',
		name: 'Paesu',
		korean: '패수',
		hanja: '浿水',
		x: 282,
		y: 433,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'pyongyang',
		title: 'One of the Seven Great Rivers',
		blurb:
			'Pyongyang’s north-bank water — 패수 in the annals, Blaze Creek in English. Later ages call it the Daedong.',
		arc: 'The water under the Red Sun’s walls. Sui and Tang clerks write 浿水; the stage and the chronicle say Blaze Creek. The Botong meets it below the outer city. Modern mouths say Daedong (대동강). The house keeps the older name at the bank.',
		sobriquets: ['Blaze Creek'],
		aliases: [
			'Blaze Creek',
			'Paesu',
			'패수',
			'浿水',
			'패강',
			'浿江',
			'Daedong',
			'Daedong River',
			'대동강',
			'大同江'
		]
	},
	imjin: {
		id: 'imjin',
		name: 'Imjin',
		korean: '더덜나루',
		hanja: '臨津江',
		x: 317,
		y: 487,
		kind: 'river',
		side: 'goguryeo',
		title: 'One of the Seven Great Rivers',
		blurb:
			'The ford you face — 더덜나루 in the old tongue, 臨津 when the clerks write it.',
		arc: 'A long north-south water that joins the Great River before the Yellow Sea. Native mouths said 더덜나루 — the approaching ford. Hanja took that as 臨津. Modern mouths say Imjin. The chronicle keeps Facing Ford.',
		sobriquets: ['Facing Ford'],
		aliases: [
			'Facing Ford',
			'Imjin',
			'Imjin River',
			'the Imjin',
			'더덜나루',
			'다달나루',
			'임진',
			'임진강',
			'臨津',
			'臨津江'
		]
	},
	han: {
		id: 'han',
		name: 'Hangaram',
		korean: '한가람',
		hanja: '阿利水',
		x: 333,
		y: 548,
		kind: 'river',
		side: 'silla',
		title: 'One of the Seven Great Rivers',
		blurb:
			'Hangaram — the great water. Goguryeo said Arisu; later ages wrote Han.',
		arc: 'The waist of the peninsula. Pure Korean 한가람 is Great River; Goguryeo clerks wrote 阿利水 (Arisu); Baekje and Silla fought for its valley for three centuries. Modern mouths say Han (한강). The chronicle keeps Great River.',
		sobriquets: ['Great River', 'Hangaram', 'Arisu'],
		aliases: [
			'Great River',
			'Hangaram',
			'한가람',
			'Arisu',
			'아리수',
			'阿利水',
			'Han',
			'Han River',
			'the Han',
			'한강',
			'漢江',
			'한수',
			'漢水'
		]
	},
	hwando: {
		id: 'hwando',
		founded: 198,
		name: 'Hwando',
		korean: '환도산성',
		hanja: '丸都山城',
		x: 275,
		y: 346,
		kind: 'city',
		side: 'goguryeo',
		blurb:
			'The mountain fort above Gungnae. It burns in 244, after a king picks a fight on ground he had not looked at.',
		aliases: ['Hwando', '환도산성']
	},
	ansi: {
		id: 'ansi',
		founded: 404,
		name: 'Ansi',
		korean: '안시성',
		hanja: '安市城',
		x: 135,
		y: 364,
		kind: 'city',
		side: 'goguryeo',
		avatar: '/pl_ansi.png',
		blurb:
			'The wall that stopped an emperor. Its commander — unnamed in the histories — held out through the summer of 645 and handed Taizong the first defeat of his life.',
		sobriquets: ['Wall that Stopped an Emperor'],
		aliases: ['Ansi', '안시성']
	},
	central: {
		id: 'central',
		founded: -37,
		name: 'Central',
		korean: '중부',
		x: 257.5,
		y: 454.5,
		kind: 'city',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		blurb:
			'Seat of the Central Commandery, one of Goguryeo’s Five: the royal Gyeru lineage’s quarter of Pyongyang, the capital’s own ground since 427. Grand Commander Yeon Gusesa shouts Yeon down from that chair at the High Summit of 634.',
		arc: 'The five bu began as five tribes and, once the court came south in 427, were the five quarters of Pyongyang where their nobles lived (record). The Central or Inner bu is the palace quarter and the Daedong basin round the city, so its seat is the capital itself, not a town of its own. The chronicle’s commandery and its chair are a reading of the bu as five commands.'
	},
	paektu: {
		id: 'paektu',
		name: 'Mt. Taebek',
		korean: '태백산',
		x: 358,
		y: 302,
		kind: 'mountain',
		side: 'goguryeo',
		cityId: 'jolbon',
		avatar: '/pl_baekdu.png',
		blurb: 'The snow-crowned mountain at the roof of the peninsula — the sacred boundary of the northern world.'
	},
	jupil: {
		id: 'jupil',
		name: 'Stallion Mountain',
		korean: '주필산',
		hanja: '駐蹕山',
		x: 144,
		y: 355,
		kind: 'mountain',
		side: 'goguryeo',
		cityId: 'ansi',
		blurb:
			'Stallion Mountain. Taizong destroys a Goguryeo field army here in the sixth month of 645 — and rejoices at gaining a brave general rather than at the victory.'
	},
	salsu: {
		id: 'salsu',
		name: 'Salsu',
		korean: '살수 (청천강)',
		hanja: '薩水',
		aliases: ['Colossal River', 'Salsu', '살수', '살수대첩', '淸川江'],
		x: 251,
		y: 426,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'pyongyang',
		blurb: 'The Salsu. Ulchi Munduk drowned an entire Western host here in 612 — and sent its general a poem about it afterwards.'
	},
	sasu: {
		id: 'sasu',
		name: 'Snake River',
		korean: '사수',
		hanja: '蛇水',
		x: 267,
		y: 462,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'pyongyang',
		avatar: '/pl_snake_river.png',
		blurb:
			'Where Yeon Gesomun destroyed the White Tiger’s army in the second month of 662 — one of the great victories of Goguryeo’s last decade.'
	},
	seokmun: {
		id: 'seokmun',
		name: 'Stone Gate',
		korean: '석문',
		hanja: '石門',
		x: 275,
		y: 487,
		kind: 'river',
		side: 'goguryeo',
		cityId: 'pyongyang',
		avatar: '/pl_stone_gate.png',
		blurb: 'Sukmun. Silla’s costly defeat in the eighth month of 672, early in the war to expel the West.'
	},
	jolbon: {
		id: 'jolbon',
		founded: -37,
		name: 'Buyeo',
		korean: '졸본부여',
		hanja: '卒本扶餘',
		x: 244,
		y: 341,
		kind: 'cave',
		side: 'jolbon',
		avatar: '/pl_jumong_cave.png',
		title: 'Jumong Cavern — where the holy king prayed',
		blurb:
			'Every northern vow begins in the cave Jumong hollowed out — 국동대혈, where every Goguryeo heir renews the vow before blood.',
		arc: 'Before the tortoise-bridge and the founding, Jumong knelt in this hollow and asked heaven for a country that would outlast his brothers’ hatred. The cavern remembers the bow, the egg, the sun-line — and later kings come back not for scenery but for permission. Gesomun kneels here in the tenth month of 642, three nights after the banquet knives, and thanks the holy king for a direction; Yeon’s sons grow up hearing the story as weather you inherit. When Goguryeo falls, the cave does not. Later crowns still argue about who descended from the man who prayed here.',
		events: [
			{ year: -37, label: 'Jumong founds Goguryeo at Jolbon after the river gives way.' },
			{ year: -37, label: 'He prays in the cavern (국동대혈) for a kingdom of his own.' },
			{ year: 300, label: 'A salt seller kneels here. The first king answers.' },
			{ year: 642, label: 'Gesomun prays here after the Pyongyang massacre.' }
		],
		gallery: ['/pl_jolbon.png', '/temp/space-gesomun.jpg'],
		aliases: ['Jolbon', 'Jumong Cavern', '국동대혈', 'Jumong Cave', '졸본', 'Jumong’s cavern']
	},
	pine_kingdom: {
		id: 'pine_kingdom',
		founded: -100,
		fell: -36,
		name: 'Pine Kingdom',
		korean: '소나무 나라',
		hanja: '松國',
		x: 250,
		y: 324,
		kind: 'city',
		side: 'jolbon',
		title: 'Song Yang’s pine roof',
		blurb:
			'Song Yang’s timber country beside Jolbon — pines, packed earth, one giwa hall. Jumong annexed the roof to get Oi, Mari, and Hyupbo back.',
		arc: 'The ridge path after Jumong’s river split does not run to Tabal’s yard. It runs here. Song Yang holds the three as guests who do not leave until King Jumong — Queen Sosuno on the rail — takes a single shaft in this packed-earth yard and yields both the friends and the country. The ledgers may write 松國; mouths say 소나무 나라. The name is not the later son’s.',
		events: [{ year: -37, label: 'Song Yang yields the pine roof; Jumong’s three friends return to Jolbon.' }],
		aliases: [
			'Pine Kingdom',
			'소나무 나라',
			'松國',
			'Song Yang’s pine roof',
			'비류국',
			'沸流國',
			'Biryu-guk',
			'Biryuguk'
		]
	},
	gungnae: {
		id: 'gungnae',
		founded: 3,
		name: 'Gungnae Fortress',
		korean: '국내성 (집안)',
		hanja: '國內城',
		x: 279,
		y: 348,
		kind: 'city',
		side: 'goguryeo',
		title: 'One of the Three Capitals',
		blurb:
			'Goguryeo’s capital from the year 3 until 427, then its northern second capital. The old kings’ tombs and the Gwanggaeto Stele stand round it, so the ancestral rites are kept here; with Hwando above it, it commands the Yalu. Wei sacked it in 244.',
		arc: 'When Jangsu took the court to Pyongyang in 427, Gungnae was not abandoned. Goguryeo kept three capitals, Pyongyang, Gungnae and Hanseong, and called them the Three Capitals (Book of Sui, record). Gungnae kept what could not move: the tombs of centuries of kings round the plain, Gwanggaeto’s among them, and the rites at them. With Hwando’s mountain fort it stayed the great command on the Yalu, guarding the heartland and the road from Liaodong. Reading, not record: the chronicle seats the Northern bu here, and holds the harvest rites of the Dongmaeng here as well as at the capital.',
		events: [
			{ year: 3, label: 'Yuri moves the capital to Gungnae.' },
			{ year: 244, label: 'Wei troops sack Gungnae and Hwando.' },
			{ year: 414, label: 'Jangsu raises the Gwanggaeto Stele.' },
			{ year: 427, label: 'The court moves to Pyongyang; Gungnae stays a second capital.' }
		],
		aliases: ['Gungnae', 'Gungnae Fortress', '국내성', '國內城', 'Ji’an', 'Guonei']
	},
	suhyeol: {
		id: 'suhyeol',
		name: 'Gukdong Daehyeol',
		korean: '국동대혈',
		hanja: '國東大穴',
		x: 282,
		y: 347,
		kind: 'cave',
		side: 'goguryeo',
		cityId: 'gungnae',
		title: 'The cave of the god Su',
		blurb: 'The great caves east of Gungnae above the Yalu, where each tenth month Goguryeo fetched the god Su for the Dongmaeng and set a wooden su on the god’s seat.',
		arc: 'Record (Records of the Three Kingdoms 30): east of the country is a great cave called Suhyeol; in the tenth month, at the great gathering, they welcome the god Su, sacrifice to him east of the capital and set a wooden su on the god’s seat. Measured (1983): two caves above Shangjiefang, 17 km east of Ji’an, the great cave 25 m wide, 10 high and 20 deep, Tongcheondong above it open front and back. Which was the Suhyeol, and who the god Su was (most read Yuhwa), is argued; no finds have been made there.',
		aliases: ['Suhyeol', '수혈', '隧穴', 'Gukdong Daehyeol', '국동대혈', 'Tongcheondong', '통천동', '通天洞', 'Dongmaeng cave']
	},
	hanseong_gg: {
		id: 'hanseong_gg',
		name: 'Hanseong (Jaeryeong)',
		korean: '한성 (재령)',
		hanja: '漢城',
		x: 250.6,
		y: 487.4,
		kind: 'city',
		side: 'goguryeo',
		title: 'One of the Three Capitals',
		blurb:
			'Goguryeo’s own Hanseong, at Jaeryeong in Hwanghae, a hundred kilometres south of Pyongyang: the southern second capital and the seat of the march against Silla. Not Baekje’s Hanseong at Seoul.',
		arc: 'The Book of Sui names Hanseong with Gungnae as Goguryeo’s second capitals beside Pyongyang, the Three Capitals (record). It is placed at Jaeryeong, on the Sinwon Jangsusan fortress and the walled town below it, an identification most historians share but which no inscription proves. Baekje’s Hanseong (Seoul), which Goguryeo took in 475, is another city: Silla took the Han basin from Goguryeo in 553, and the southern march drew back behind the Yesong and the Imjin. This Hanseong was never lost until Goguryeo fell in 668.',
		aliases: ['Hanseong (Jaeryeong)', 'Goguryeo Hanseong', '한성', '漢城', 'Jaeryeong', 'Jangsusan']
	},
	hwangseong_ironworks: {
		id: 'hwangseong_ironworks',
		name: 'Hwangseong-dong Iron Works',
		korean: '황성동 제철 공방',
		hanja: '隍城洞',
		x: 389,
		y: 620,
		kind: 'building',
		side: 'silla',
		cityId: 'surabol',
		title: 'Where Silla made its iron',
		blurb: 'The iron works on the Hyeongsan River north-west of Wolseong: furnaces, smithies and the bundles of iron ingots that the south used as money.',
		arc: 'Record (excavation): at Hwangseong-dong a works in use from about the 1st century BCE into Silla, with at least 28 melting furnaces and 21 smithies, lay south-west of its settlement, the tombs north-east. Axe-heads were cast there in clay moulds. The Records of the Three Kingdoms say of the south that Han, Ye and Wa all came for its iron, and that iron passed in trade as coin did in China. The yard as shown, its sheds and bellows, is a reading.',
		aliases: ['Hwangseong-dong', '황성동', '황성동 유적', 'Silla iron works', '신라 제철', '제철 공방']
	},
	ara_kilns: {
		id: 'ara_kilns',
		name: 'The Kilns of Ara',
		korean: '아라가야 가마터',
		hanja: '阿羅加耶 窯址',
		x: 367,
		y: 645,
		kind: 'building',
		side: 'gaya',
		cityId: 'ara',
		title: 'Where Gaya fired its stoneware',
		blurb: 'Tunnel kilns climbing a hillside in Haman, where Ara Gaya fired the hard blue-grey jars and stemmed cups that went down the Nakdong by water.',
		arc: 'Record (excavation): at Haman Myosa-ri at least five kilns of the late 4th century were cut into the hill, and at Changnyeong Yeocho-ri a tunnel kiln 13 m long and 1.6 m wide climbs at about 18°, its ash and wasters spread 25 m below it. Gaya’s stoneware, fired reducing to blue-grey, went to Silla and across the sea to Yamato, where, on the usual view, potters from the peninsula began Sue ware. The yard as shown is a reading.',
		aliases: ['Myosa-ri', '묘사리', 'Gaya kiln', '가야 가마', 'Yeocho-ri', '여초리', 'Gaya stoneware', '가야 토기']
	},
	silla_post_station: {
		id: 'silla_post_station',
		name: 'A Silla Post Station',
		korean: '신라 우역',
		hanja: '郵驛',
		x: 384,
		y: 619,
		kind: 'building',
		side: 'silla',
		cityId: 'surabol',
		title: 'Where the king’s riders changed horses',
		blurb: 'A post station on the road out of the capital, one of those King Soji set up in the four directions in 487.',
		arc: 'Record (Samguk Sagi): in 487 Silla first set up post stations in the four directions and had the official roads repaired; in 584 the Seungbu took charge of carriages and horses; in 668 King Munmu was feasted at Yokdol station near Chungju. No Silla station has been found, so the station as shown is a reconstruction of our own.',
		aliases: ['Post station', '우역', '역참', '郵驛', 'Yeok', '역', 'Silla relay station']
	},
	anak_farmstead: {
		id: 'anak_farmstead',
		name: 'A Goguryeo Farmstead',
		korean: '고구려 농가',
		x: 243,
		y: 477,
		kind: 'building',
		side: 'goguryeo',
		title: 'The household of the Anak murals',
		blurb: 'A farm on the Anak plain whose yard follows the household painted in Anak Tomb no. 3: kitchen, meat store, well, mill, byre, stable and the raised store every house kept.',
		arc: 'Record: the east side chamber of Anak Tomb no. 3 (357) paints a household at work: a kitchen with its great steamer, a meat store of deer, pig and dog, ox-carts in their shed, a well with a sweep, a woman at the pestle, three cattle and the horses. The Records of the Three Kingdoms say each Goguryeo house had its own small store, the bugyeong. The farm as shown, its sizes and its plan, is ours.',
		aliases: ['Anak farmstead', 'Anak Tomb no. 3 household', '안악3호분', 'bugyeong', '부경', 'Goguryeo farm', '고구려 농가']
	},
	bonghwang_harbour: {
		id: 'bonghwang_harbour',
		name: 'The Harbour of Golden Gaya',
		korean: '봉황동 항구',
		x: 384,
		y: 652,
		kind: 'building',
		side: 'gaya',
		cityId: 'geumgwan',
		title: 'Where the iron went out to Wa',
		blurb: 'The harbour below Bonghwang hill at Gimhae: a stone-faced bank, a landing stage on posts, raised warehouses, and iron, jars, cloth and grain on the quay for the ships of Wa.',
		arc: 'Record: the Records of the Three Kingdoms say Han, Ye and Wa all came to Byeonjin for its iron, and its markets paid in iron. Measured: Bonghwang-dong has docking works, revetment stones, raised buildings in rows, a landing stage on plank footings (dug 2002), ship timbers of camphor and cedar, the Hoehyeon-ri shell midden and an earthen rampart. The harbour as shown, its sizes and its ships, is ours.',
		aliases: ['Bonghwang-dong', '봉황동 유적', 'Gimhae harbour', 'Gaya port', '가야 항구', 'Hoehyeon-ri shell midden', '회현리 패총', 'Bonghwang toseong', '봉황토성']
	},
	mahan_sodo: {
		id: 'mahan_sodo',
		name: 'A Mahan Sodo',
		korean: '마한의 소도',
		x: 311,
		y: 612,
		kind: 'building',
		side: 'baekje',
		title: 'The ground a chief may not enter',
		blurb: 'A sanctuary on the plain near Iksan: a low rise ringed by ditches, a great tree hung with bells and a drum, and the village of earth houses outside.',
		arc: 'Record: the Records of the Three Kingdoms say each Mahan country had a separate town called sodo, where a great tree hung with bells and a drum served the spirits, and fugitives who reached it were not given back. Reading: the rings of ditches round a tree pit at Iksan Yeongdeung-dong are taken as one. The sanctuary as shown is ours.',
		aliases: ['Sodo sanctuary', '소도', '蘇塗', 'Yeongdeung-dong', '영등동 유적', 'great tree', '입대목']
	},
	samyang_village: {
		id: 'samyang_village',
		name: 'Samyang-dong',
		korean: '삼양동 마을',
		x: 290.5,
		y: 741,
		kind: 'building',
		side: 'tamla',
		title: 'A shore village of the Juho',
		blurb: 'The village of round houses on Jeju’s north shore whose people kept cattle and pigs, shaved their heads, and sailed to trade with the Han.',
		arc: 'Measured: Samyang-dong has 236 round pit houses, raised stores, glass beads and graves kept apart. Record: the Records of the Three Kingdoms describe the islanders, the Juho, as short, shaven-headed, in leather, raising cattle and pigs and trading by boat. The village as shown is ours.',
		aliases: ['Samyang-dong site', '삼양동 유적', 'Juho', '주호', '州胡', 'Tamla village']
	},
	anhak_palace: {
		id: 'anhak_palace',
		name: 'Anhak Palace',
		korean: '안학궁',
		hanja: '安鶴宮',
		x: 260,
		y: 453,
		kind: 'building',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		blurb: 'The great square palace under Taesong Mountain in north-east Pyongyang, taken as the king’s palace after the move of 427, until the court went inside Jangan Fortress in 586.',
		arc: 'Its walls, some 620 m a side, and the bases of its halls were dug in the 1950s. That it is the palace of 427 is the usual reading; some date it later. Behind it, Taesong Mountain’s fortress was the refuge in war.',
		aliases: ['Anhak Palace', 'Anhakgung', '안학궁', '安鶴宮']
	},
	geumgangsa: {
		id: 'geumgangsa',
		name: 'Geumgang Temple',
		korean: '금강사',
		hanja: '金剛寺',
		x: 258.9,
		y: 453,
		kind: 'building',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		blurb: 'King Munja’s temple of 498 (Samguk Sagi): one of the great state temples of the capital, its octagonal pagoda between three halls.',
		arc: 'The site at Cheongam-ri in Pyongyang is taken as Geumgangsa: an octagonal wooden pagoda base with halls on three sides, the plan of Goguryeo’s great temples.',
		aliases: ['Geumgang Temple', 'Geumgangsa', '금강사', '金剛寺']
	},
	jeongneungsa: {
		id: 'jeongneungsa',
		name: 'Jeongneung Temple',
		korean: '정릉사',
		hanja: '定陵寺',
		x: 264.2,
		y: 458.1,
		kind: 'building',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		blurb: 'The temple beside the tomb held to be Dongmyeong’s (Jumong’s), moved south with the court: the founder kept near the new capital, and prayed for there.',
		arc: 'Dug in 1974 beside the tomb near Pyongyang that tradition gives to King Dongmyeong; pottery inscribed 定陵 and 陵寺 gave it its name. That the founder’s tomb was moved here from the north is a reading of the site, not a record.',
		aliases: ['Jeongneung Temple', 'Jeongneungsa', '정릉사', '定陵寺']
	},
	nakrang: {
		id: 'nakrang',
		founded: -108,
		fell: 32,
		name: 'Nakrang',
		korean: '낙랑',
		hanja: '樂浪',
		x: 257,
		y: 462,
		kind: 'city',
		side: 'goguryeo',
		title: 'The commandery Hodong unseats',
		blurb:
			'樂浪 — music and waves. A Han commandery on the Daedong that still had a king when Prince Hodong married its princess. She smashed the self-sounding drum. Goguryeo rode in.',
		arc: 'The name is two characters a reader can feel: 樂 joy/music, 浪 waves. The place is a roof between Han and Goguryeo. Hodong’s marriage opens it from inside. The princess dies for the drum. The country does not keep its name long after.',
		events: [{ year: 32, label: 'Hodong’s princess smashes the drum; Goguryeo takes Nakrang.' }],
		aliases: ['Nakrang', '낙랑', '樂浪', 'Lelang', 'Nangnang', 'Naklang']
	},
	okjeo: {
		id: 'okjeo',
		name: 'Wet Fields',
		korean: '옥저',
		hanja: '沃沮',
		x: 332,
		y: 409,
		kind: 'city',
		side: 'goguryeo',
		title: 'East-sea pantry of Goguryeo',
		blurb:
			'沃沮 — wet, fertile marsh. Villages, not a great king. Fish, salt, cloth. Hodong’s Nakrang story starts here as a pleasure trip. Wei later walks through it to the sea.',
		arc: 'Goguryeo treats the Wet Fields as a kitchen on the east sea. Headmen, not a throne. Girls sent young to the husband’s house. The dead sit in a hut until the bones can be boxed. When Wei chases King Dongcheon, the army walks this shore; the northern villages hide in caves.',
		aliases: ['Wet Fields', 'Okjeo', '옥저', '沃沮', 'East Okjeo']
	},

	// ————————————————————————— Silla —————————————————————————
	surabol: {
		id: 'surabol',
		founded: -57,
		name: 'Surabol',
		korean: '서라벌 (경주)',
		hanja: '徐羅伐',
		x: 400,
		y: 618,
		kind: 'city',
		side: 'silla',
		capital: true,
		avatar: '/pl_eastern_palace.png',
		gallery: ['/pl_silla_mansion.png', '/pl_yellow_dragon_pagoda.png'],
		blurb:
			'Capital of the Divine Country. Queen Sunduk is crowned here in 632, Bidam rebels at its Fortress of Radiance in 647, and Munmu is proclaimed King of Samhan here in 676.',
		sobriquets: ['Capital of the Divine Country'],
		aliases: ['Surabol', '서라벌', 'Capital of the Divine Country']
	},
	ajinpo: {
		id: 'ajinpo',
		name: 'Ajinpo',
		korean: '아진포',
		hanja: '阿珍浦',
		x: 418,
		y: 638,
		kind: 'harbor',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_ulsan_harbor.png',
		blurb:
			'The fishing cove east of Surabol. Grandma Ajin rows out here and hauls in a chest with a boy inside.',
		aliases: ['Ajinpo', '아진포', 'Ajin harbour', 'Ulsan harbour']
	},
	sound_kingdom: {
		id: 'sound_kingdom',
		founded: -50,
		fell: 102,
		name: 'Sound Kingdom',
		korean: '음즙벌',
		hanja: '音汁伐',
		x: 402,
		y: 609,
		kind: 'city',
		side: 'silla',
		title: '音 — the kingdom named for sound',
		blurb:
			'音汁伐. The first character is sound. A small Jinhan roof north of Surabol. It asks King Suro to judge a border, then Silla eats it anyway.',
		arc: 'Sound Kingdom and Straight Vale fight over a strip. They ask Gaya’s Suro to settle it. Silla attacks the Sound Kingdom regardless. Siljik and Held Watch surrender rather than be next. The hanja is why the English is Sound, not the unreadable Eumjeupbeol.',
		events: [{ year: 102, label: 'Asks Suro to judge; Silla takes the roof anyway.' }],
		aliases: ['Sound Kingdom', '음즙벌', '音汁伐', 'Eumjeupbeol', 'Eumjeup']
	},
	siljik: {
		id: 'siljik',
		founded: -50,
		fell: 104,
		name: 'Straight Vale',
		korean: '실직',
		hanja: '悉直',
		x: 398,
		y: 534,
		kind: 'city',
		side: 'silla',
		title: '悉直 — all-straight gorge, Gaya and Silla both',
		blurb:
			'悉直谷. 直 is straight. An east-coast vale that asks Suro to judge, then bows to Silla so it will not be next. Later a Silla district on the Samcheok shore.',
		arc: 'Straight Vale sits between Gaya’s judgement and Silla’s appetite. It fights Sound Kingdom over a border, takes Suro’s word, and surrenders to Pasa when the word does not hold. Both kingdoms can claim it. The book has claimed neither yet.',
		events: [{ year: 104, label: 'Surrenders to Silla after Sound Kingdom falls.' }],
		aliases: ['Straight Vale', '실직', '悉直', '실직곡', '悉直谷', 'Siljik', 'Siljikgok']
	},
	apdok: {
		id: 'apdok',
		founded: -50,
		fell: 146,
		name: 'Held Watch',
		korean: '압독',
		hanja: '押督',
		x: 380,
		y: 619,
		kind: 'city',
		side: 'silla',
		title: '押督 — a small roof Silla pins and keeps',
		blurb:
			'押 is to hold down, 督 to watch. A Jinhan roof west of Surabol that surrenders with Straight Vale, then rebels once as a county. Wonhyo is from here — Ilsim starts on this dirt. Yushin later holds it as a circuit.',
		arc: 'Held Watch surrenders so it will not be next after Sound Kingdom. Four years later Pasa rides out to feed the poor. Forty years after that it rebels. Silla puts it down and moves the survivors. After 146 it is a district that happens to produce a monk who will teach One Mind to a whole peninsula, and a marshal’s command.',
		events: [
			{ year: 102, label: 'Surrenders with Straight Vale rather than be next.' },
			{ year: 146, label: 'Rebels as a county; Silla puts it down.' },
			{ year: 617, label: 'Wonhyo born — Ilsim’s hometown.' }
		],
		aliases: ['Held Watch', '압독', '押督', 'Apdok', 'Apdok-ju', 'Amnyang', '압량']
	},
	dongye: {
		id: 'dongye',
		name: 'East Ye',
		korean: '동예',
		hanja: '東濊',
		x: 386,
		y: 519,
		kind: 'city',
		side: 'silla',
		title: 'East Ye — tiger, ridge-fine, tenth-month heaven',
		blurb:
			'東濊. Same stock as Goguryeo, they say. They sacrifice to heaven in the tenth month (Mucheon), and to the tiger. Cross another village’s ridge and you pay in people or cattle — chaekhwa.',
		arc: 'Not a kingdom with a king so much as a shore of villages that keep a fine for crossing a mountain. The Suro contest borrowed a sealskin and a tiger god from here. Yeono’s rock is this coast. The festival and the fine are not yet a scene.',
		aliases: ['East Ye', '동예', '東濊', 'Dongye']
	},
	usan: {
		id: 'usan',
		founded: -50,
		fell: 512,
		name: 'Usan',
		korean: '우산',
		hanja: '于山',
		x: 468,
		y: 528,
		kind: 'city',
		side: 'silla',
		offMap: true,
		title: 'The island that bowed to wooden lions',
		blurb:
			'于山. Ulleung, out past the east sea. Trusts its cliffs until Isa beaches wooden lions and says: surrender, or I set these loose.',
		arc: 'Usan will not bow. Isa says a siege will not work and a trick will. Wooden lions on the warships. Tribute every year after. The general is already in the book; the island is not.',
		events: [{ year: 512, label: 'Isa takes Usan with wooden lions.' }],
		aliases: ['Usan', '우산', '于山', 'Ulleung', 'Usan-guk']
	},
	chisullyeong: {
		id: 'chisullyeong',
		name: 'Chisullyeong',
		korean: '치술령',
		hanja: '鵄述嶺',
		x: 418,
		y: 642,
		kind: 'mountain',
		side: 'silla',
		title: 'The ridge that waited',
		blurb:
			'A shore ridge east of Surabol. Jesang’s wife climbs it looking toward Wa and does not come down.',
		arc: 'After Jesang stays on the island, his wife takes the daughters up this ridge. The story keeps a stone, then a bird. The stone has its own page: the Yearning Stone of Chisul. Centuries later Bupmin walks Jahee up the same path and tells her the waiting as if it were a joke he is brave enough to make. She does not laugh until the sums are right.',
		events: [{ year: 418, label: 'Lady Chisul dies waiting for Jesang.' }],
		aliases: ['Chisullyeong', '치술령', '鵄述嶺', 'Chisul ridge', 'Chisul']
	},
	yearning_stone: {
		id: 'yearning_stone',
		name: 'Yearning Stone of Chisul',
		korean: '망부석',
		hanja: '望夫石',
		// Chisullyeong, on the Gyeongju–Ulsan line (35.66 N, 129.33 E)
		x: 405,
		y: 627,
		kind: 'mountain',
		side: 'silla',
		cityId: 'chisullyeong',
		title: 'The wife who would not come down',
		blurb:
			'A standing rock on Chisul ridge, east of Surabol, facing the water. Jesang’s wife looked toward Wa until she was the stone.',
		arc: 'The ridge is Chisullyeong. The rock is this. She climbs with the daughters after Jesang stays on the island, and the chronicle cannot decide whether the bird came first or the stone did. Bupmin, still the junior at the quay, brings Jahee up here on the evenings the ledgers can spare them. He tells the story flirtatiously, as if a woman turned to stone were a reason to stay. She hears him out. Then she tells him which column is wrong.',
		events: [
			{ year: 418, label: 'Lady Chisul becomes the stone.' },
			{ year: 644, label: 'Bupmin and Jahee walk the ridge. He tells the story. She corrects the sums.' }
		],
		avatar: '/pl_yearning_stone.png',
		gallery: ['/temp/space-bupmin.jpg', '/research/silla-chisullyeong-mangbuseok.jpg', '/research/silla-chisul-lady-statue.jpg'],
		aliases: ['Yearning Stone', 'Mangbuseok', '망부석', '望夫石', 'Chisul stone', '치술망부석']
	},
	geumsansa: {
		id: 'geumsansa',
		name: 'Golden Mountain Temple',
		korean: '금산사',
		hanja: '金山寺',
		x: 318,
		y: 612,
		kind: 'building',
		side: 'laterbaekje',
		cityId: 'sabi',
		title: 'The temple that kept a king',
		blurb:
			'Geumsansa, south of Sabi. A mountain temple. Later, the room where a son locks his father.',
		arc: 'A temple in the hills south of the old Baekje capital. The chronicle does not give it a picture yet. What it is for, when the later war comes, is a door: Kyun Hwon on the inside, the eldest son on the bar, and three months of a hall that used to be a prayer.',
		events: [{ year: 935, label: 'Kyun Singum bars his father inside.' }],
		aliases: ['Geumsansa', '금산사', '金山寺', 'Golden Mountain Temple', 'Geumsan Temple']
	},
	jade_gate_valley: {
		id: 'jade_gate_valley',
		name: 'Jade Gate Valley',
		korean: '옥문곡 (여근곡)',
		hanja: '玉門谷',
		x: 388,
		y: 614,
		kind: 'mountain',
		side: 'silla',
		cityId: 'surabol',
		avatar: '/pl_jade_gate_valley.png',
		blurb:
			'A fold in the hills west of Surabol with a polite name. In the winter of 636 Baekje’s Uso hid five hundred armoured men here to take a hill fort from behind; Alchun and Bidam rode in first and brought him down off his rock.',
		aliases: ['Jade Gate Valley', '옥문곡', '여근곡', 'Okmun-gok', 'Yeogeun-gok']
	},
	radiance: {
		id: 'radiance',
		founded: 405,
		name: 'Radiance Fortress',
		korean: '명활성',
		hanja: '明活城',
		x: 404,
		y: 617,
		kind: 'city',
		side: 'silla',
		cityId: 'surabol',
		avatar: '/pl_radiance_fortress.png',
		blurb:
			'The mountain fort just east of Surabol, close enough to see the palace roofs. In 647 Bidam raises his banners on its wall, and the capital watches him do it.',
		aliases: ['Radiance Fortress', 'Fortress of Radiance', 'Myeonghwal Fortress', '명활성']
	},
	nangbi: {
		id: 'nangbi',
		founded: 450,
		name: 'Nangbi Fortress',
		korean: '낭비성',
		hanja: '娘臂城',
		x: 329,
		y: 577,
		kind: 'city',
		side: 'silla',
		blurb:
			'Where a young Kim Yushin rides into the Goguryeo line alone, three times, in 629. The horse under him that day carries him for eighteen years.',
		aliases: ['Nangbi Fortress', 'Nangbi', '낭비성']
	},
	steam_cavern: {
		id: 'steam_cavern',
		name: 'Steam Cavern',
		korean: '삼산굴',
		hanja: '三山窟',
		// between the three mountains: Narim (Nangsan, Gyeongju), Golhwa (Yeongcheon), Hyullé (Cheongdo); the cave itself is invented
		x: 391,
		y: 618,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		avatar: '/pl_cave.png',
		gallery: ['/temp/white-yushin.jpg'],
		title: 'The cave in the gorge of the three mountains',
		blurb:
			'Where the valleys of Mount Narim, Mount Hyullé and Mount Golhwa run together into one gorge, a cave opens in the rock, and in it a bowl of black water under stone — the only room in Silla where no one asks Kim Yushin for a victory, and where the dead Kims sometimes come back.',
		arc: 'Each of the three sisters keeps her own mountain; this cave, in the gorge where all three meet, is the one ground they share. 김 — steam and surname in the same breath. Kim Seohyun found it first: naked, clean-shaven, and only men surnamed Kim — 김, the same sound as steam. Narim, Golhwa and Hyullé loved him; every later Kim is heirloom. Between campaigns Yushin rides alone, strips at the rock lip, and bathes in cold steam while the three wait — mentors, tormentors, beautiful predators who give real counsel. But the lake is not only goddesses: when the steam thins, Muryuk and Seohyun stand on the shelf, and once even Dangun walked the water for a king who did not know his name. The lake does not require prayer. It requires honesty. The histories keep the fortresses. This place keeps the men.',
		events: [
			{ label: 'Seohyun finds the lake; the three goddesses love the first Kim.' },
			{ label: 'Yushin first finds the three in the steam; Narim sends the younger two away and is caught kissing him.' },
			{ year: 642, label: 'After Daeya he returns for quiet counsel before the road north.' },
			{ year: 647, label: 'Ninth morning of Radiance: King Suro’s ghost, then Muryuk, then Seohyun a few hours dead; “You are Kim Yushin.”' },
			{ year: 673, label: 'Old, between paperwork wars, his father and grandfather visit once more.' },
			{ year: 673, label: 'After Yushin’s death Munmu enters; Dangun names the wanggeom’s work.' }
		],
		aliases: [
			'Steam Cavern',
			'steam cavern',
			'cavern lake',
			'김 동굴',
			'동굴 호수',
			'Steam Cavern Lake',
			'Cave of the Three Mountains',
			'삼산굴',
			'Three Goddess Mountains',
			'the three goddess mountains',
			'삼산'
		]
	},
	maeso: {
		id: 'maeso',
		founded: 475,
		name: 'Maeso',
		korean: '매소성 (연천)',
		hanja: '買肖城',
		x: 313,
		y: 504,
		kind: 'city',
		side: 'silla',
		blurb: 'Maeso Fortress. In the ninth month of 675 Silla broke the Western army here and turned the Silla–Western war.'
	},
	wirye: {
		id: 'wirye',
		founded: -18,
		name: 'Wirye',
		korean: '위례성 (서울)',
		x: 313,
		y: 532,
		kind: 'city',
		side: 'silla',
		avatar: '/pl_wirye.png',
		blurb:
			'Baekje’s first capital, founded by Onjo — and by the 640s the contested Han valley that all three kingdoms had held in turn.'
	},
	danghang: {
		id: 'danghang',
		founded: 400,
		name: 'Danghang Fortress',
		korean: '당항성 (화성)',
		hanja: '党項城',
		x: 301,
		y: 549,
		kind: 'harbor',
		side: 'silla',
		cityId: 'wirye',
		blurb:
			'Silla’s only harbour to the West, Tianzhu and the western regions. Euija points at it on the map and tells Yeon exactly where to cut.'
	},
	daeya: {
		id: 'daeya',
		founded: 562,
		name: 'Daeya',
		korean: '대야성 (합천)',
		hanja: '大耶城',
		x: 356,
		y: 632,
		kind: 'city',
		side: 'silla',
		avatar: '/pl_daeya_fortress.png',
		blurb:
			'The border fortress lost in the eighth month of 642. Chunchu’s daughter Gotaso died here, and the war that ends three kingdoms starts from it.'
	},
	amak: {
		id: 'amak',
		name: 'Amak Fortress',
		korean: '아막성',
		hanja: '阿莫城',
		aliases: ['Amak', 'Amak Fortress', '아막성', '모산성', 'Mother Mountain', 'Unbong'],
		x: 328,
		y: 628,
		kind: 'city',
		side: 'silla',
		avatar: '/pl_mugun_fortress.png',
		blurb:
			'The pass-fort on the Unbong saddle. In 602 Silla thought it had won here, then the pines at Cheonsan pond shot back.'
	},
	gibeolpo: {
		id: 'gibeolpo',
		name: 'Final Ford',
		korean: '기벌포 (장항)',
		hanja: '伎伐浦',
		aliases: ['Final Ford', 'Gibeolpo', '기벌포', 'Strike Harbor'],
		x: 292,
		y: 610,
		kind: 'harbor',
		side: 'silla',
		cityId: 'sabi',
		avatar: '/pl_final_ford.png',
		blurb:
			'Final Ford, at the mouth of the Geum. Sunchung died in prison begging Euija to hold it; in the eleventh month of 676 Silla’s victory here ended the Western war.'
	},

	// ————————————————————————— Baekje —————————————————————————
	sabi: {
		id: 'sabi',
		founded: 538,
		name: 'Sabi',
		korean: '사비 (부여)',
		hanja: '泗沘',
		x: 305,
		y: 596,
		kind: 'city',
		side: 'baekje',
		capital: true,
		avatar: '/pl_sabi_palace.png',
		gallery: ['/pl_sabi_port.png', '/pl_baekje_satek_mansion.png', '/pl_baekje_yunbi_mansion.png'],
		blurb:
			'Capital of the Heavenly Deer. Euija seats forty-one of his own sons in the Assembly here in 655, and the city falls to the Silla–Western army in 660.',
		sobriquets: ['Capital of the Heavenly Deer'],
		aliases: ['Sabi', '사비', 'Capital of the Heavenly Deer']
	},
	iksan: {
		id: 'iksan',
		founded: 600,
		name: 'Iksan',
		korean: '익산 (금마저)',
		hanja: '益山',
		x: 309.7,
		y: 610.3,
		kind: 'city',
		side: 'baekje',
		title: 'The king’s second seat',
		blurb:
			'King Mu’s walled palace at Wanggung-ri and the three courts of Mireuksa beside it: the capital he meant to move to. In the chronicle it is Euija’s own ground, where he goes to get away from the feuding clans of Sabi, and where the Royal Guilds work inside the palace wall.',
		arc: 'RECORD: the palace at Wanggung-ri (about 240 by 490 m of stone wall, terraced halls, a rear garden, workshops for gold and glass) and Mireuksa, its west pagoda’s relic deposit dated 639, are dug and dated. The Gwanseeum Eunghyeongi (觀世音應驗記) says Mu moved his seat to Jimo-milji, which is Iksan; the Samguk Sagi says nothing of a move. INVENTION: Iksan as Euija’s refuge from the clans.',
		sobriquets: ['Geumma', 'Jimo-milji'],
		aliases: ['Iksan', '익산', 'Geumma', '금마', 'Jimo-milji', '지모밀지', 'Wanggung-ri', '왕궁리']
	},
	gongbang: {
		id: 'gongbang',
		name: 'The Royal Guilds',
		korean: '궁중공방',
		hanja: '宮中工房',
		x: 309.7,
		y: 610.3,
		kind: 'building',
		side: 'baekje',
		cityId: 'iksan',
		offMap: true,
		title: 'The workshops inside the palace wall at Iksan',
		blurb: 'Six walled guild yards down the west wall of Wanggung, where the digs found the gold and glass workshops: swords, bronze, tiles, temples, silk and paint, each under its guildmaster. The one estate the king holds without the Eight Clans, kept out of Sabi and away from them.',
		aliases: ['Royal Guilds quarter', 'guild quarter', '궁중공방', '공방', 'Gongbang']
	},
	gudeurae: {
		id: 'gudeurae',
		name: 'Gudeurae',
		korean: '구드래 나루',
		x: 302,
		y: 598,
		kind: 'harbor',
		side: 'baekje',
		cityId: 'sabi',
		offMap: true,
		title: 'The river gate of Sabi',
		blurb:
			'The landing on the Baengma under Sabi’s western walls, where the ships of Yamato, the West and the southern isles tie up, and the guild workshops ship out what Baekje makes.',
		arc: 'Everything Baekje sells leaves from here and everything it buys arrives here: tiles and gilt bronze going down the river, silk and books and Yamato silver coming up. The Assembly’s houses fight over its berths the way Silla’s fight over council chairs. Record and tradition: the riverside below Busosan at modern Buyeo is still called Gudeurae, and one old guess, never proved, says the Japanese name for Baekje, Kudara, comes from it. Invention: the chronicle makes it the busiest wharf in the Samhan.',
		aliases: ['Gudeurae', '구드래', '구드래 나루', 'Gudeurae landing', 'Kudara']
	},
	sabi_tourney: {
		id: 'sabi_tourney',
		name: 'Sabi tournament yard',
		korean: '사비 시합뜰',
		x: 305,
		y: 620,
		kind: 'city',
		side: 'baekje',
		cityId: 'sabi',
		offMap: true,
		avatar: '/pl_sabi_tourney.png',
		blurb:
			'Packed earth in front of the palace. Once a year the court chalks a white square; Euija’s five named sons step on in white, and the clans keep score from the hall bar.',
		aliases: ['Sabi tournament yard', '사비 시합뜰']
	},
	virtuous_flowers: {
		id: 'virtuous_flowers',
		name: 'Virtuous Flowers Cliff',
		korean: '낙화암',
		hanja: '落花巖',
		x: 308,
		y: 584,
		kind: 'mountain',
		side: 'baekje',
		cityId: 'sabi',
		avatar: '/temp/space-gyebek.jpg',
		title: 'Gyebek’s cliff — later, Falling Flowers',
		blurb:
			'The lip above the Baengma at Sabi. While Baekje stands it is Virtuous Flowers Cliff. After the fall a later age calls it Falling Flowers Cliff, Nakhwaam.',
		arc: 'Gyebek’s own ground, not the palace and not Yellow Mountain. He comes up here when the court is too loud. The flowers on the lip are the name. When Sabi falls, the cliff keeps the later name — Falling Flowers — for the women who go over it. The stone does not change. The worthy who kept it is already on the mountain.',
		events: [
			{ label: 'Gyebek keeps the cliff while the flowers are still virtuous.' },
			{ year: 660, label: 'After Sabi falls, the same lip is called Falling Flowers Cliff.' }
		],
		aliases: [
			'Virtuous Flowers Cliff',
			'Falling Flowers Cliff',
			'Nakhwaam',
			'낙화암',
			'落花巖',
			'Nakhwa-am'
		]
	},
	euija_garden: {
		id: 'euija_garden',
		name: 'Euija’s Garden',
		korean: '사비 후원',
		hanja: '泗沘後苑',
		x: 305,
		y: 596,
		kind: 'room',
		side: 'baekje',
		cityId: 'sabi',
		offMap: true,
		avatar: '/temp/space-euija.jpg',
		title: 'The pine, the board, the jar',
		blurb:
			'The walled rear garden of the Sabi palace. One old pine, a go board on a reed mat, a wine jar. Euija’s room before the throne is.',
		arc: 'Not Deer Rock and not the Assembly. This is the garden where the prince lies on one elbow and lets the elders come to him. King Mu finds him here. The lamp is the only light that belongs to him. When he seals the palace, the garden is inside the seal.',
		events: [
			{ year: 640, label: 'Still the prince’s garden: the board, the jar, the pine.' },
			{ year: 655, label: 'The palace closes. The garden closes with it.' }
		],
		aliases: ['Euija’s Garden', 'the rear garden', 'Sabi rear garden', '사비 후원', '泗沘後苑']
	},
	hwangsan: {
		id: 'hwangsan',
		name: 'Yellow Mountain',
		korean: '황산벌 (논산)',
		hanja: '黃山伐',
		x: 313,
		y: 600,
		kind: 'mountain',
		side: 'baekje',
		cityId: 'sabi',
		avatar: '/pl_yellow_mountain.png',
		blurb:
			'Field of the disputed blade — Yellow Mountain, where Hundred-Victories Gyebek met fifty thousand with five thousand in 660, having killed his own family first so nothing could be used against him.',
		sobriquets: ['Field of the Disputed Blade'],
		aliases: ['Yellow Mountain', 'Hwangsanbeol', '황산벌', 'Field of the Disputed Blade']
	},
	baekgang: {
		id: 'baekgang',
		name: 'White River',
		korean: '백강',
		hanja: '白江',
		x: 300,
		y: 614,
		kind: 'river',
		side: 'baekje',
		cityId: 'sabi',
		avatar: '/pl_white_river.png',
		title: 'One of the Seven Great Rivers',
		blurb:
			'Mouth where four fleets burned — pale water at the Geum’s mouth. Upstream at the palace it is still the Baengma.',
		arc: 'One of the Seven. At the mouth the chronicles write 白江 — White River — pale and wide. Upstream, past Sabi, the same water is the Baengma (백마강), the Geum (금강, Brocade). In the eighth month of 663 the West, Silla, Baekje and the East meet here; four hundred eastern ships burn. Modern mouths still say White River for the battle and Geum for the whole run.',
		sobriquets: ['Mouth Where Four Fleets Burned', 'White River'],
		aliases: [
			'White River',
			'Baekgang',
			'백강',
			'白江',
			'Baengma',
			'백마강',
			'白馬江',
			'Geum',
			'금강',
			'錦江',
			'Brocade River',
			'Mouth Where Four Fleets Burned'
		]
	},
	nakdong: {
		id: 'nakdong',
		name: 'Nakdong',
		korean: '낙동',
		hanja: '洛東江',
		x: 356,
		y: 613,
		kind: 'river',
		side: 'silla',
		cityId: 'geumgwan',
		title: 'One of the Seven Great Rivers',
		blurb:
			'East of the Garak — the long southern water the Gaya league grew beside.',
		arc: '洛東 means east of the Nak, and Nak is Garak — Golden Gaya’s old name. The iron harbours and hill courts of the confederacy sit on this run down to the South Sea. Modern mouths say Nakdong. The chronicle keeps East of Garak.',
		sobriquets: ['East of Garak'],
		aliases: [
			'East of Garak',
			'Nakdong',
			'Nakdong River',
			'the Nakdong',
			'낙동',
			'낙동강',
			'洛東',
			'洛東江',
			'Naktong'
		]
	},
	ungjin: {
		id: 'ungjin',
		founded: 475,
		name: 'Bear Fortress',
		korean: '웅진성 (공주)',
		hanja: '熊津城',
		x: 313,
		y: 587,
		kind: 'city',
		side: 'baekje',
		avatar: '/pl_bear_fortress.png',
		blurb: 'Ungjin. Euija fled here when Sabi fell, and its guardian Ye Sikjin handed him to the West.',
		aliases: ['Bear Fortress', 'Bear Ford', 'Ungjin', '웅진성']
	},
	chwiri: {
		id: 'chwiri',
		name: 'Prosperity Mountain',
		korean: '취리산',
		hanja: '就利山',
		x: 309,
		y: 601,
		kind: 'mountain',
		side: 'baekje',
		cityId: 'ungjin',
		offMap: true,
		blurb:
			'A hill outside Bear Ford. In 665 the empire makes the two men who rule the south swear to be brothers here. The clerks name it the Mountain Where One Goes for Gain.',
		aliases: ['Mount Gain', 'Mountain Where One Goes for Gain', '취리산']
	},
	juryu: {
		id: 'juryu',
		founded: 500,
		name: 'Juryu Fortress',
		korean: '주류성 (부안)',
		hanja: '周留城',
		x: 297,
		y: 626,
		kind: 'city',
		side: 'baekje',
		blurb: 'Base of the Baekje restoration. Prince Pung moved off it against advice, had to move back, and executed Boksin here.'
	},
	imjon: {
		id: 'imjon',
		founded: 500,
		name: 'Imjon Fortress',
		korean: '임존성 (예산)',
		x: 302,
		y: 576,
		kind: 'city',
		side: 'baekje',
		blurb: 'Where Hukchi Sangji rallied thirty thousand within ten days of Sabi’s fall.'
	},
	gwansan: {
		id: 'gwansan',
		founded: 500,
		name: 'Gwansan Fortress',
		korean: '관산성 (옥천)',
		hanja: '管山城',
		x: 332,
		y: 595,
		kind: 'city',
		side: 'baekje',
		blurb:
			'Where Jinhung’s betrayal ended: King Sung of Baekje was caught riding at night in 554, and a stable-slave named Dodo took his head.'
	},
	michuhol: {
		id: 'michuhol',
		founded: -18,
		fell: 10,
		name: 'Michuhol',
		korean: '미추홀 (인천)',
		hanja: '彌鄒忽',
		x: 295,
		y: 536,
		kind: 'city',
		side: 'baekje',
		blurb: 'The salt marshes Biryu chose over his brother’s ground — and regretted.'
	},

	// ————————————————————————— Gaya, Tamla, beyond —————————————————————————
	geumgwan: {
		id: 'geumgwan',
		founded: 42,
		fell: 532,
		name: 'Golden Gaya',
		korean: '금관가야 (김해)',
		hanja: '金官加耶',
		x: 386,
		y: 649,
		kind: 'city',
		side: 'gaya',
		avatar: '/pl_gaya_palace.png',
		gallery: ['/pl_gaya_huts.png'],
		blurb:
			'Founded in 42 by Suro, who hatched from one of six eggs. Its last prince surrendered to Silla in 532 — his grandson was Kim Yushin.'
	},
	daegaya: {
		id: 'daegaya',
		founded: 42,
		fell: 562,
		name: 'Great Gaya',
		korean: '대가야 (고령)',
		hanja: '大加耶',
		x: 360,
		y: 624,
		kind: 'city',
		side: 'gaya',
		blurb: 'The last Gaya kingdom, taken by Jinhung and the young Hwarang Sadaham in 562.'
	},
	ara: {
		id: 'ara',
		founded: 42,
		fell: 560,
		name: 'Water Gaya',
		korean: '아라가야 (함안)',
		hanja: '阿羅加耶',
		x: 366,
		y: 647,
		kind: 'city',
		side: 'gaya',
		blurb: 'Ara (아라) is the old word for water. The horse Gaya on the bend of the Nam River, whose riders armoured their horses before most of Samhan armoured its men.',
		aliases: ['Ara Gaya', 'Ara', 'Bright Gaya', '아라가야'],
	},
	goryeonggaya: {
		id: 'goryeonggaya',
		founded: 42,
		fell: 562,
		name: 'Old Peace Gaya',
		korean: '고령가야 (함창)',
		hanja: '古寧加耶',
		x: 356,
		y: 582,
		kind: 'city',
		side: 'gaya',
		blurb: 'Old Peace Gaya (古寧, Goryeong), the quiet Gaya far up the Nakdong. Not the town called Goryeong today; that one was Great Gaya’s.',
		aliases: ['Goryeong Gaya', 'Goryung Gaya', '고령가야'],
	},
	seongsan: {
		id: 'seongsan',
		founded: 42,
		fell: 562,
		name: 'Star Gaya',
		korean: '성산가야 (성주)',
		hanja: '星山加耶',
		x: 361,
		y: 614,
		kind: 'city',
		side: 'gaya',
		blurb: 'Star Gaya (星山, the Star Mountain), the Gaya nearest the eastern neighbours, and the first to watch them over the wall.',
		aliases: ['Seongsan Gaya', 'Seongsan', 'Holy Gaya', '성산가야'],
	},
	sogaya: {
		id: 'sogaya',
		founded: 42,
		fell: 562,
		name: 'Little Gaya',
		korean: '소가야 (고성)',
		hanja: '小加耶',
		x: 362,
		y: 662,
		kind: 'city',
		side: 'gaya',
		blurb: 'A bay full of boats on the southern sea, trading with the islands and the Easterners across the strait.',
		aliases: ['Sogaya', 'Little Gaya', '소가야'],
	},
	mugun: {
		id: 'mugun',
		name: 'Mugun',
		korean: '무근 (탐라)',
		hanja: '耽羅',
		// Jeju City's old town (33.51 N, 126.52 E)
		x: 288.2,
		y: 741.3,
		kind: 'city',
		side: 'tamla',
		capital: true,
		avatar: '/pl_mugun_fortress.png',
		blurb:
			'The seat of Tamla, the island of oranges. Gyebek spent five years exiled here learning its stories, and in 662 the island changed sides.'
	},
	ilchulbong: {
		id: 'ilchulbong',
		name: 'Sunrise Peak',
		korean: '성산일출봉',
		hanja: '城山日出峰',
		x: 306,
		y: 744,
		kind: 'mountain',
		side: 'tamla',
		cityId: 'mugun',
		avatar: '/pl_sunrise_peak.png',
		blurb: 'The volcanic crater at the east end of Tamla. The sun comes up out of the sea behind it.'
	},
	manchuria: {
		id: 'manchuria',
		name: 'The Eastern March',
		korean: '만주 동부',
		x: 330,
		y: 262,
		kind: 'mountain',
		side: 'goguryeo',
		cityId: 'central',
		blurb:
			'Yeon Gesomun’s frontier command — the snowbound outposts where he made the Eastern Commandery the safest in the kingdom, and the capital hated him for it.'
	},
	asadal: {
		id: 'asadal',
		founded: -400,
		fell: -108,
		name: 'Asadal',
		korean: '아사달',
		hanja: '阿斯達',
		x: 239,
		y: 477,
		kind: 'city',
		side: 'other',
		avatar: '/pl_rock_politics.png',
		blurb: 'Dangun’s city, and later Wanggum — the capital of Old Joseon, which fell to the Han in 108 BCE.'
	},
	buyeo_north: {
		id: 'buyeo_north',
		founded: -200,
		fell: 494,
		name: 'Northern Buyeo',
		korean: '북부여',
		hanja: '北夫餘',
		x: 295,
		y: 208,
		kind: 'city',
		side: 'buyeo',
		capital: true,
		avatar: '/pl_buyeo_yard.png',
		gallery: ['/pl_northern_buyeo.png', '/pl_buyeo_palace.png', '/pl_yuhwa_hut.png'],
		blurb: 'The northern kingdom Jumong fled, and where Lady Ye raised his heir alone.'
	},
	western_wall: {
		id: 'western_wall',
		name: 'The Western Wall',
		korean: '천리장성',
		hanja: '千里長城',
		x: 140,
		y: 360,
		kind: 'city',
		side: 'goguryeo',
		offMap: true,
		title: 'The Great Wall of Korea',
		blurb: 'A thousand li of forts from the northern marches to the sea, built so the West has to knock on every door.',
		arc: 'Three summers after the West flattened Goguryeo’s pile of enemy bones, Goguryeo got the message and started building. Sixteen years of it. Not one long rampart like the West’s own wall, but a chain: hill forts on every road east of the Liao, each one close enough to see the next one’s beacon. Yeon Gaesomun runs the works before he runs the country, and he walks it with a plumb line. When the Western emperor finally comes, he has to take the forts one at a time. He gets as far as Ansi.',
		aliases: ['Western Wall', 'Thousand-li Wall', 'Great Wall of Korea', '천리장성', '서쪽 장성'],
		sobriquets: ['The Great Wall of Korea']
	},
	changan: {
		id: 'changan',
		name: 'Chang’an',
		korean: '장안',
		hanja: '長安',
		x: 40,
		y: 470,
		kind: 'city',
		side: 'tang',
		avatar: '/pl_daming_palace.png',
		gallery: ['/pl_daming.png', '/pl_daming_night.png'],
		offMap: true,
		blurb:
			'the Western capital, largest city on earth. Chunchu wins his alliance here in 648; Euija dies here a prisoner in 660.'
	},

	// ———————— Roads in: invasion ports, fords and passes (route maps only) ————————
	yingzhou: {
		id: 'yingzhou',
		name: 'Yingzhou',
		korean: '영주 (유성)',
		hanja: '營州',
		x: 38,
		y: 323,
		kind: 'city',
		side: 'tang',
		offMap: true,
		blurb: 'The empire’s last walled town before the Liao — old Liucheng. Every army out of the West musters here, and every army that comes back limps through it.',
		aliases: ['Yingzhou', 'Liucheng', '영주', '유성', '營州']
	},
	tongding: {
		id: 'tongding',
		name: 'Tongding',
		korean: '통정진',
		hanja: '通定鎮',
		x: 141,
		y: 305,
		kind: 'river',
		side: 'tang',
		offMap: true,
		blurb: 'A garrison on the upper Liao with an unwatched ford. In the fourth month of 645 the Blue Dragon turns north in the night and crosses here.',
		aliases: ['Tongding', '통정진', '通定鎮']
	},
	huaiyuan: {
		id: 'huaiyuan',
		name: 'Huaiyuan',
		korean: '회원진',
		hanja: '懷遠鎮',
		x: 127,
		y: 329,
		kind: 'city',
		side: 'tang',
		offMap: true,
		blurb: 'The middle road over the Liao. The West show their banners here in 645 so Goguryeo will watch it; the emperor’s own column crosses the marsh beside it.',
		aliases: ['Huaiyuan', '회원진', '懷遠鎮']
	},
	ogol: {
		id: 'ogol',
		name: 'Ogol',
		korean: '오골성 (봉성)',
		hanja: '烏骨城',
		x: 189,
		y: 383,
		kind: 'city',
		side: 'goguryeo',
		offMap: true,
		blurb: 'Crow-Bone Fortress, on the mountain road from the Amnok to Ansi. Goguryeo’s relief armies come down this road in 645.',
		aliases: ['Ogol', 'Ogol Fortress', '오골성', '烏骨城']
	},
	laizhou: {
		id: 'laizhou',
		name: 'Laizhou',
		korean: '내주 (동래)',
		hanja: '萊州',
		x: 6,
		y: 545,
		kind: 'harbor',
		side: 'tang',
		offMap: true,
		blurb: 'Donglai, the Shandong port the fleets sail from. The West put to sea here in 612, the West with five hundred hulls in 645.',
		aliases: ['Laizhou', 'Donglai', '내주', '동래', '萊州']
	},
	dengzhou: {
		id: 'dengzhou',
		name: 'Dengzhou',
		korean: '등주',
		hanja: '登州',
		x: 42,
		y: 515,
		kind: 'harbor',
		side: 'tang',
		offMap: true,
		blurb: 'The harbour on the tip of Shandong where Silla envoys step ashore for the long road to Chang’an.',
		aliases: ['Dengzhou', '등주', '登州']
	},
	chengshan: {
		id: 'chengshan',
		name: 'Chengshan',
		korean: '성산',
		hanja: '成山',
		x: 121,
		y: 538,
		kind: 'harbor',
		side: 'tang',
		offMap: true,
		blurb: 'The easternmost cape of Shandong, where the land points at Samhan. Su Dingfang’s fleet pushes off from it in 660.',
		aliases: ['Chengshan', 'Cape Chengshan', '성산', '成山']
	},
	deokmul: {
		id: 'deokmul',
		name: 'Dukmul Island',
		korean: '덕물도 (덕적도)',
		hanja: '德物島',
		x: 272,
		y: 548,
		kind: 'harbor',
		side: 'silla',
		offMap: true,
		blurb: 'A small island off the Han estuary. In the sixth month of Western 68 fleet anchors here, and a Silla prince is rowed out to be told the date.',
		aliases: ['Deokmul Island', 'Deokmul', '덕물도', '德物島']
	},
	geumdol: {
		id: 'geumdol',
		name: 'Gumdol Fortress',
		korean: '금돌성 (상주)',
		hanja: '今突城',
		x: 351,
		y: 588,
		kind: 'city',
		side: 'silla',
		offMap: true,
		blurb: 'The hill fort where King Muyeol stops in 660 and hands the field to his son and Yushin.',
		aliases: ['Geumdol Fortress', 'Geumdol', '금돌성', '今突城']
	},
	usul: {
		id: 'usul',
		name: 'Usul (Hanbat)',
		korean: '우술 (한밭)',
		hanja: '雨述',
		x: 324,
		y: 593,
		kind: 'city',
		side: 'baekje',
		title: 'The county of the big field, on Baekje’s eastern road',
		blurb: 'Usul County, at the crossing of the roads from Sabi and Ungjin to the Charcoal Pass. The people call the plain Hanbat, the big field. Gyebek was born here; the Ahn have their seat here.',
		arc: 'Record: the Samguk Sagi’s geography lists Usul County (雨述郡) among Baekje’s lands, with Nosaji (奴斯只縣, Yuseong) and Jiljapo (Jinjam) round it; Silla renamed it Bipung (比豊郡). It lies under modern Daejeon, at Hoedeok in Daedeok-gu. Hanbat (한밭, “big field”) is the native name that Daejeon (大田) puts into characters; when it was first used is not recorded, and the chronicle lets the seventh century use it. Invention: Gyebek’s birth here, and the Ahn clan’s seat.',
		events: [
			{ year: 620, label: 'Gyebek is born at Hanbat, in a small house that keeps the hill fort above the field (the chronicle’s).' },
			{ year: 660, label: 'The Silla army comes over the Charcoal Pass and down past Usul toward Hwangsan.' },
			{ year: 661, label: 'Silla attacks the restoration armies at Usul fortress (雨述城) (Samguk Sagi).' }
		],
		aliases: ['Usul', '우술', '雨述', 'Usul County', '우술군', '雨述郡', 'Hanbat', '한밭', 'Daejeon', '대전', '大田', 'Hoedeok']
	},
	gyejoksan: {
		id: 'gyejoksan',
		name: 'Gyejoksan Fortress',
		korean: '계족산성',
		hanja: '鷄足山城',
		x: 325,
		y: 592,
		kind: 'mountain',
		side: 'baekje',
		cityId: 'usul',
		offMap: true,
		title: 'The stone fort on Cockspur Mountain above Hanbat',
		blurb: 'A ring of dressed stone on the ridge east of the big field, looking down the road to the Charcoal Pass. In the chronicle, the fort Gyebek’s house kept, until the clan war that ended it.',
		arc: 'Record: a stone fortress about 1 km round on Gyejoksan in Daedeok-gu, Daejeon, still standing in long stretches. Excavations date its walls to the Three Kingdoms; whether Baekje or Silla first built them is argued. It is the usual candidate for Usul fortress (雨述城), where the Samguk Sagi has Silla fight the Baekje restoration armies in 661. Invention: Gyebek’s house as its keepers.',
		aliases: ['Gyejoksan', '계족산', '계족산성', '鷄足山城', 'Cockspur Mountain', 'Usul fortress', '우술성', '雨述城']
	},
	yuseong: {
		id: 'yuseong',
		name: 'Yuseong Hot Spring',
		korean: '유성 온천',
		hanja: '儒城',
		x: 322,
		y: 593,
		kind: 'river',
		side: 'baekje',
		cityId: 'usul',
		offMap: true,
		title: 'Where the crane bathed its wing',
		blurb: 'A hot spring on the west of the big field. A mother whose son came home wounded from the Silla war saw a crane hold its hurt wing in the warm water, and bathed her son there until he healed.',
		arc: 'Record: Yuseong was Baekje’s Nosaji County (奴斯只縣) in the Samguk Sagi’s geography; its hot spring is still the best known in central Korea. Legend: the crane story above, told in Daejeon as a tale of the Baekje–Silla wars. Invention: its use in the chronicle.',
		aliases: ['Yuseong', '유성', '儒城', 'Yuseong hot spring', '유성온천', 'Nosaji', '노사지', '奴斯只', 'crane spring']
	},
	tanhyeon: {
		id: 'tanhyeon',
		name: 'Charcoal Pass',
		korean: '탄현',
		hanja: '炭峴',
		x: 328,
		y: 595,
		kind: 'mountain',
		side: 'baekje',
		offMap: true,
		blurb: 'The pass on Baekje’s eastern door. Sunchung begged from prison that it be held; in 660 the Silla army walks through it unopposed.',
		aliases: ['Charcoal Pass', 'Tanhyeon', '탄현', '炭峴']
	},
	cheonseong: {
		id: 'cheonseong',
		name: 'Chun Fortress',
		korean: '천성',
		hanja: '泉城',
		x: 295,
		y: 519,
		kind: 'harbor',
		side: 'silla',
		offMap: true,
		blurb: 'A beach where the Imjin meets the Han. Xue Rengui lands his horses here in the ninth month of 675, and Munhun waits until the boats are empty.',
		aliases: ['Cheonseong', '천성', '泉城']
	},
	tsukushi: {
		id: 'tsukushi',
		name: 'Tsukushi',
		korean: '쓰쿠시 (나노쓰)',
		hanja: '筑紫',
		x: 451,
		y: 733,
		kind: 'harbor',
		side: 'yamato',
		offMap: true,
		blurb: 'the East’s harbour on the strait, where the relief fleets for Baekje load in 661–663.',
		aliases: ['Tsukushi', 'Nanotsu', '쓰쿠시', '筑紫']
	},

	cheomseongdae: {
		id: 'cheomseongdae',
		name: 'Chumsungdae',
		korean: '첨성대',
		hanja: '瞻星臺',
		x: 392,
		y: 628,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_observatory.png',
		title: 'Observatory of Surabol',
		blurb: 'Queen Sunduk’s star tower — where the Divine Country reads the sky that argues with Bone Rank.'
	},
	halla: {
		id: 'halla',
		name: 'Mount Halla',
		korean: '한라산',
		hanja: '漢拏山',
		x: 290,
		y: 750,
		kind: 'mountain',
		side: 'tamla',
		cityId: 'mugun',
		offMap: true,
		avatar: '/pl_mount_halla.png',
		blurb: 'The island’s sacred peak — Sulmun’s apron-work; oreum holes still mark where earth spilled.'
	},
	alyoung_well: {
		id: 'alyoung_well',
		name: 'Alyoung Well',
		korean: '알영정',
		hanja: '閼英井',
		// east of the Five Tombs (오릉), Tap-dong, Gyeongju
		x: 399.8,
		y: 618.1,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		blurb: 'The well where Dakmir, the chicken dragon, left a girl in the earth: Alyoung, Hyukgosé’s queen. It still stands east of the Five Tombs.',
		aliases: ['Alyungjung', '알영정', '閼英井', 'Aryeongjeong', 'Aryeong Well']
	},
	samseonghyeol: {
		id: 'samseonghyeol',
		name: 'Three Princes’ Well',
		korean: '삼성혈',
		x: 289,
		y: 742,
		kind: 'cave',
		side: 'tamla',
		cityId: 'mugun',
		offMap: true,
		avatar: '/pl_three_princes_well.png',
		blurb: 'Where Go, Yang, and Bu rose from the ground — Tamla’s founding hole, not Gaya’s eggs.'
	},
	deer_rock: {
		id: 'deer_rock',
		name: 'Deer Rock',
		korean: '정사암',
		x: 307,
		y: 616,
		kind: 'cave',
		side: 'baekje',
		cityId: 'sabi',
		offMap: true,
		avatar: '/pl_deer_rock.png',
		title: 'Assembly stone of the Eight Clans',
		blurb: 'Where Baekje’s Great Clans sit and unseat kings — emptied when Euija seats his own sons over them.'
	},
	flower_cliff: {
		id: 'flower_cliff',
		name: 'Flower Cliff',
		korean: '꽃벼랑',
		x: 280,
		y: 400,
		kind: 'mountain',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		avatar: '/pl_flower_cliff.png',
		blurb: 'A cliff-edge inside the Western Flower Field — not the field itself; Hallakgungi’s rows fall away here in story art.'
	},
	moon_palace: {
		id: 'moon_palace',
		name: 'Moon Palace',
		korean: '월성',
		x: 395,
		y: 625,
		kind: 'building',
		side: 'silla',
		cityId: 'surabol',
		avatar: '/pl_moon_palace.png',
		blurb:
			'Surabol’s moonlit court rooms. Nulji names Jesang a traitor here, loud enough for the yard to hear.'
	},
	asuka: {
		id: 'asuka',
		name: 'Asuka',
		korean: '아스카 (왜)',
		hanja: '飛鳥',
		x: 500,
		y: 726,
		kind: 'city',
		side: 'yamato',
		offMap: true,
		avatar: '/pl_asuka.png',
		blurb:
			'the East’s court. Jesang walks into it as a traitor and asks for a fleet. Two centuries later Chunchu asks for troops and is refused.'
	},
	tsushima: {
		id: 'tsushima',
		name: 'Mountain Island',
		korean: '대마도',
		hanja: '對馬島',
		// the island itself (34.4 N, 129.3 E), between Busan and Kyushu
		x: 407,
		y: 690,
		kind: 'city',
		side: 'yamato',
		title: 'The island in the strait',
		blurb:
			'對馬. A mountain in the water between Silla and Wa. Jesang puts a prince on a Silla ship in its lee and stays. A rock off it is Wood Island, where they light him.',
		arc: 'Wa’s fleet stops here on the way to Surabol. A Silla hull is already waiting in the cove. The hostage leaves. The man who brought him does not. On a wood-island rock they pile the fire. The fire goes blue. Then they take the head.',
		events: [
			{ year: 418, label: 'Jesang sends Mihae home from the lee. Wa takes Jesang.' },
			{ year: 418, label: 'Park Jesang burned on Wood Island. The fire goes blue.' }
		],
		aliases: ['Mountain Island', 'Tsushima', '대마도', '對馬島', '對馬', 'Daemado', 'Mokdo', 'Wood Island', '목도', '木島']
	},
	realms_pavilion: {
		id: 'realms_pavilion',
		name: 'Three Realms Pavilion',
		korean: '삼계정자',
		hanja: '三界亭子',
		x: 298,
		y: 398,
		kind: 'cave',
		side: 'other',
		offMap: true,
		avatar: '/pl_three_realms_pavillion.png',
		title: 'The yearly 정자',
		blurb:
			'A small 정자 between 이승, 저승, and 서천꽃밭 — no larger than a fishing shelter, claimed by none of the three courts, where the Class I gods meet once a year.',
		arc: 'Not a palace and not a battlefield. Floorboards enough for gossip, tea, and the principals’ later seats. Servants arrive first. The Big Man Upstairs does not need to attend for the meeting to count.',
		aliases: ['Three Realms Pavilion', '삼계정자', 'Annual Meeting pavilion']
	},

	underworld: {
		id: 'underworld',
		name: 'Underworld',
		korean: '저승',
		hanja: '冥府',
		x: 298,
		y: 820,
		kind: 'realm',
		side: 'underworld',
		offMap: true,
		avatar: '/pl_underworld.png',
		title: 'Land of the Dead',
		blurb: 'Big Star’s realm — judgment, ledger, and borders no living map admits.',
		arc: 'Paradise, the Siwang court, and Hell sit inside Big Star’s orderly dark: Yumla judges; Kangrim and Haewonmek collect; a crow can scramble a list. Not a metaphor and not a Samhan kingdom — Little Star took the living side by cheat; Big Star kept the minutes. Heaven once tried to arrest Yumla the judge and left two escorts instead. While Surabol and Sabi burn, 저승 keeps time.',
		sobriquets: ['Land of the Dead', 'Yumla’s court'],
		aliases: [
			'Underworld',
			'the underworld',
			'저승',
			'Land of the Dead',
			'Jusung',
			'Yumla’s court',
			'Yumla\'s court'
		]
	},

	heaven: {
		id: 'heaven',
		name: 'Sky',
		korean: '하늘나라',
		hanja: '天界',
		x: 298,
		y: 36,
		kind: 'realm',
		side: 'other',
		offMap: true,
		avatar: '/pl_western.png',
		title: 'Court of the Creator',
		blurb: 'Hannim’s seat above 삼계 — not a peer of the three courts below.',
		arc: '하늘나라 is the Creator’s own court, not a fourth Samhan kingdom and not a fourth peer of 삼계. Sons and seals go down from here; Living, Dead, and Western Flower Field keep house below. The yearly 정자 does not need Hannim present for the meeting to count.',
		sobriquets: ['하늘나라', 'Sky’s Court', 'Court of the Creator'],
		aliases: [
			'Sky',
			'the sky',
			'Heaven',
			'the heavens',
			'하늘나라',
			'Sky’s Court',
			'Heaven’s Court',
			"Heaven's Court",
			'Court of Heaven',
			'Court of the Creator'
		]
	},

	living_world: {
		id: 'living_world',
		name: 'Living World',
		korean: '이승',
		x: 298,
		y: 420,
		kind: 'realm',
		side: 'other',
		offMap: true,
		title: 'Land of the Living',
		blurb: 'Little Star’s realm — warm, badly governed, and the side he cheated for.',
		arc: '이승 is one court of 삼계 under Hannim’s heaven. After Heaven–Earth King retired, the twins wagered flowers; Little Star swapped blooms and took the warm side — which is why thieves and bad hours live under his small law. Ibiga, Haemosu, and Samsin tend sky, sun, and birth here. Not Tamla the island and not a Samhan map.',
		sobriquets: ['Land of the Living', '이승'],
		aliases: [
			'Living World',
			'the living world',
			'Land of the Living',
			'이승',
			'Isung'
		]
	},

	western_flower_field: {
		id: 'western_flower_field',
		name: 'Western Flower Field',
		korean: '서천꽃밭',
		hanja: '西天花田',
		x: 48,
		y: 420,
		kind: 'realm',
		side: 'other',
		offMap: true,
		avatar: '/pl_western_flower_field.png',
		title: 'Hallakgungi’s rows',
		blurb: 'The Gardener’s realm — past the living map. Resurrection and extinction in the same western rows.',
		arc: '서천꽃밭 (서천서역국) is the third court of 삼계, and a place no ordinary living mountain person reaches while still alive. The advice that opens the road from Samhan is always the same: cross the Western Empire (Huaxia), around the Land of Air (Tobun) and the Land of Earth (Chunchuk), through the Land of Fire (Pasa) and the Land of Water (Bulim), until the three-way path. Right is paradise, left is hell, the middle road is Seocheon. On that middle road stands Mujangsung at the western spring; past him, three thousand li of the Ocean of Life, and the flower field opens. Children who die before fifteen tend the rows until they go on to the underworld. Hallakgungi (할락궁이) keeps the gate after Father Sara retired. Resurrection blooms sit beside the extinction flower; Jachungbi’s chain runs through this gate. Flower Cliff is a drop at the field’s edge, not the field itself. Not a kingdom — a court among the Three Realms under Hannim.',
		sobriquets: ['서천꽃밭', '서천서역국', 'Hallakgungi’s rows', 'the western field'],
		aliases: [
			'Western Flower Field',
			'the Western Flower Field',
			'서천꽃밭',
			'서천서역국',
			'Sucheon',
			'Suchun',
			'West Field',
			'western flower field',
			'Seocheon'
		]
	},

	western_palace: {
		id: 'western_palace',
		name: 'Western Sky Kingdom',
		korean: '서천명진국',
		x: 40,
		y: 390,
		kind: 'realm',
		side: 'other',
		offMap: true,
		cityId: 'heaven',
		avatar: '/pl_western_palace.png',
		title: 'The rabbit’s clouds',
		blurb: 'The Rabbit King’s palace, on the clouds, at the west end of the living world.',
		arc: 'A multi-tier palace on a sea of clouds, dark blue roofs, at the west end of 이승. The Rabbit King brushes a red rabbit here every morning. His daughter, the Sky Princess, takes the stair down to the beds. The other end of the living world is the Dragon King’s hall, under the eastern sea. The two houses do not visit.',
		aliases: ['Western Sky Kingdom', '서천명진국', 'Western Heaven Palace', '서쪽 하늘궁', 'the western palace', 'Rabbit Palace']
	},

	dragon_palace: {
		id: 'dragon_palace',
		name: 'Eastern Sea Kingdom',
		korean: '동해동진국',
		x: 560,
		y: 450,
		kind: 'realm',
		side: 'other',
		offMap: true,
		cityId: 'living_world',
		avatar: '/pl_dragon_palace.png',
		title: 'The dragon’s hall',
		blurb: 'The hall of Mirhan, the Dragon King, under the east sea, at the other end of the living world.',
		arc: 'An underwater palace in a cyan trench, orange lanterns in the windows, at the east end of 이승. Goldfish nose the table. The Dragon King’s daughter comes up the water-stair with empty hands. West of this hall is the whole of the living world, and then a rabbit.',
		aliases: ['Eastern Sea Kingdom', '동해동진국', 'East Sea Palace', '동해용궁', '東海龍宮', 'Dragon Palace', 'the underwater palace']
	},

	/**
	 * 세갈래길 — Bari’s fork (Kim Seok-chul’s Baridegi and kin): after high mountains,
	 * right 극락, left 지옥, middle 서천서역국. Living approach, before the Western Heavens.
	 */
	threefold_path: {
		id: 'threefold_path',
		avatar: '/pl_threefold_path.jpg',
		gallery: ['/pl_threefold_path_b.jpg'],
		name: 'Three Way Path',
		korean: '세갈래길',
		hanja: '三岐路',
		x: 90,
		y: 400,
		kind: 'realm',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -100,
		title: 'Right paradise · left hell · middle Seocheon',
		blurb: 'Past the Far Lands the road splits three ways. Only the middle goes to the flower field.',
		arc: 'The Bari songs put this fork after a living soul has climbed past high mountains on the west road. Kim Seok-chul’s East Coast Baridegi is the plainest: right is paradise (극락), left is hell (지옥), the middle road runs straight into 서천서역국 — the Western Flower Field. The three biomes of 이승 meet here in the map’s grammar: cold tundra toward Bliss, desert toward the fields, forest toward the gate of hell. Living mouths that know the west road name this fork before they name the flowers. After the middle path comes Mujangsung at the medicinal spring, then three thousand li more. Not the seventy-eight mouths — those open later, on the heavens’ dead lip.',
		sobriquets: ['the fork', '갈림길', '세 갈래 길'],
		aliases: [
			'Three Way Path',
			'Threefold Path',
			'the threefold path',
			'the three-way path',
			'세갈래길',
			'세 갈래 길',
			'三岐路',
			'the fork',
			'갈림길'
		]
	},

	/**
	 * 일흔여덟갈래길 — Chasa Bonpuri (Jeju): Gangnim at the 77/78 forking roads.
	 * Munjeon names every mouth; the last is “human Kangrim’s road.” Bifrost, not a hall inside hell.
	 */
	seventy_eight_paths: {
		id: 'seventy_eight_paths',
		avatar: '/pl_seventy_eight_paths.jpg',
		name: '78 Diverging Roads',
		korean: '일흔여덟갈래길',
		hanja: '七十八岐路',
		x: 50,
		y: 420,
		kind: 'realm',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -40,
		title: 'Seventy-eight mouths · one underworld',
		blurb: 'On the dead lip of the Western Heavens the road fans — not three ways. Seventy-eight. Only one leads into 저승.',
		arc: 'Jeju’s Chasa Bonpuri puts a living man here and lets him weep. Kangrim, sent to seize Yeomra, is led by the stove-god and the door-god to a mouth where the road splits seventy-seven or seventy-eight ways — the count wobbles by singer. Munjeon names them aloud: the road when heaven and earth were one, the road when they split, the road of kings, of money, of the dead, of the five dragons, and at the end “human Kangrim’s road.” Only that last mouth is the underworld road the gate-god named. The rest open other realms. On this map the mouth sits on the Western Heavens’ dead lip, before the Samdo — a Bifrost, not a corridor already inside hell. Kangrim takes his one way after the Western Empire, the Bukjeok steppe, Tobun’s air, Chunchuk’s earth, Pasa’s fire and Bulim’s water. Distance from the ancestral dirt is the fever that walked him here.',
		sobriquets: ['the seventy-eight paths', '78 paths', 'the diverging roads'],
		aliases: [
			'78 Diverging Roads',
			'Seventy-Eight Paths',
			'the seventy-eight paths',
			'일흔여덟갈래길',
			'七十八岐路',
			'78 paths',
			'seventy eight paths',
			'seventy-eight diverging roads'
		]
	},

	/**
	 * 열두고개 — Jinogi gut’s twelve gates / the mountain passes on Bari’s hard road.
	 * Mapped as the last climb on the road west, just before the Three Colored Rivers.
	 */
	twelve_passes: {
		id: 'twelve_passes',
		avatar: '/pl_twelve_passes.jpg',
		gallery: ['/pl_twelve_passes_b.jpg'],
		name: 'Twelve Mountain Passes',
		korean: '열두고개',
		hanja: '十二峠',
		x: 95,
		y: 390,
		kind: 'mountain',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -90,
		title: 'Twelve gates on the hard road west',
		blurb: 'Twelve mountain mouths at the end of the road west, just before the Three Colored Rivers. The dead and the living both climb them.',
		arc: 'Seoul’s Jinogi gut builds twelve gates (열두 대문) in the yard so the dead can pass under Bari’s escort. Andong’s ogu songs walk a soul through twelve doors into 저승. Bari’s own hard road names passes as she climbs — Knife Pass, Fire Pass, peaks stacked until the three-way fork opens. The chronicle keeps the count and the climb. On the living map the Twelve Mountain Passes are the last ridge on the road west: cross them and the White, Yellow and Red waters lie just below, with the three-way fork waiting past them. Not paradise yet. Not hell yet. Just the height that makes the rivers mean something.',
		sobriquets: ['the twelve passes', '열두 대문', 'the twelve gates'],
		aliases: [
			'Twelve Mountain Passes',
			'the Twelve Mountain Passes',
			'열두고개',
			'열두 고개',
			'十二峠',
			'twelve passes',
			'twelve gates',
			'열두 대문'
		]
	},

	/**
	 * 삼색천 — the White, Yellow and Red waters of the living approach as one station,
	 * named as the living side's answer to 삼도천.
	 * Map grammar for Bari’s west road; not China’s Huanghe, not the Yellow Springs of hell.
	 */
	three_colored_rivers: {
		id: 'three_colored_rivers',
		avatar: '/pl_three_colored_rivers.jpg',
		gallery: ['/pl_three_colored_rivers_b.jpg'],
		name: 'Three Colored Rivers',
		korean: '삼색천',
		hanja: '三色川',
		x: 85,
		y: 395,
		kind: 'river',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -85,
		title: 'White · yellow · red on the living lip',
		blurb: 'Three waters bow the living lip of the Western Heavens — white, then yellow, then red against the fields.',
		arc: 'The map’s three living waters — 백천, 황강, 적천 — stand here as one station. Outermost white, then yellow, then red hard against the flower fields. Living mouths barely name them; Bari’s songs keep the hard road and the medicinal spring, not a colour catalogue. The house keeps the colours so the walk from 이승 to 서천꽃밭 has a shore. 황강 is that yellow water on the living lip — not China’s Huanghe, and not 황천, the Yellow Springs deep in 저승. The Samdo bows the other side. Cross the three, and the Ocean of Life opens around the meadow.',
		sobriquets: ['the three waters', '백·황·적'],
		aliases: [
			'Three Colored Rivers',
			'the Three Colored Rivers',
			'삼색천',
			'三色川',
			'삼색강',
			'세색깔강',
			'세 색깔 강',
			'三色江',
			'three-coloured rivers',
			'the three waters'
		]
	},

	/**
	 * 약수 / 弱水三千里 — Bari’s three-thousand-li medicinal water and the classical weak water,
	 * painted as the whole Western Heavens lens except the flower-field meadow.
	 */
	yaksu: {
		id: 'yaksu',
		avatar: '/pl_yaksu.jpg',
		name: 'Ocean of Life',
		korean: '약수',
		hanja: '弱水三千里',
		x: 55,
		y: 430,
		kind: 'realm',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -70,
		title: 'Three thousand li of weak water',
		blurb: 'The Western Heavens as water — everything in the lens but the flower fields. Bari walked three thousand li of it.',
		arc: 'Bari’s songs say the medicinal water (약수, 약려수) lies three thousand li west, past land and sea, in 서천서역국. Chinese books keep a cousin name — 弱水, the weak water that will not float a boat — as the edge of the known world. This chronicle joins them. Ocean of Life in English; 약수 in Korean. The whole Western Heavens lens except Hallakgungi’s meadow: Bari’s counted distance, painted as a sea of weak cyan around the rows. Mujangsung still guards the spring itself; the ocean is the crossing. A living soul that takes the middle fork walks water before the flowers open. Not the Samdo. Not 삼색천 on the living lip. The water that is the heavens.',
		sobriquets: ['weak water', '약수 삼천리', 'the western water'],
		aliases: [
			'Ocean of Life',
			'the Ocean of Life',
			'약수',
			'생명의 바다',
			'弱水三千里',
			'弱水',
			'weak water',
			'약려수',
			'약수 삼천리',
			'yaksu'
		]
	},

	mujangsung: {
		id: 'mujangsung',
		avatar: '/pl_mujangsung.jpg',
		name: 'Mujangsung',
		korean: '무장승',
		hanja: '武裝僧',
		x: 70,
		y: 410,
		kind: 'realm',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -50,
		title: 'Keeper of the western spring',
		blurb: 'On the middle path: the armed monk who guards Seocheon’s medicinal spring. Three thousand li past him, the flower field.',
		arc: 'A living soul that takes the middle fork meets Mujangsung at the western spring (서천서역 약수). In the midland Bari songs he is the armed monk who asks three years of water, three of wood, three of fire — then marriage, then sons — before he yields the medicinal water and the life-flowers. East Coast singers call the same keeper Dongsuja. The road does not end at him. Past the spring, across the Ocean of Life’s three thousand li, Hallakgungi’s rows begin. He is a station, not a destination — the last named trial before the field.',
		aliases: [
			'Mujangsung',
			'무장승',
			'武裝僧',
			'the armed monk',
			'western spring',
			'서천서역 약수',
			'Dongsuja',
			'동수자'
		]
	},

	/* —— Mythical rivers on the road west (map labels; almost never spoken in the chronicle) —— */
	baek: {
		id: 'baek',
		avatar: '/pl_baek.jpg',
		name: 'White River',
		korean: '백천',
		hanja: '白川',
		x: 80,
		y: 380,
		kind: 'river',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -800,
		title: 'The first of the three',
		blurb: 'White water on the road west — the first river a living soul meets walking to the flower fields.',
		arc: 'Outermost of the Three Colored Rivers. White water on the living lip of the Western Heavens. Living books barely name it; the map keeps it so the road west is not empty.',
		aliases: ['White River', '백천', '白川']
	},
	'hwang-river': {
		id: 'hwang-river',
		avatar: '/pl_hwang-river.jpg',
		name: 'Yellow River',
		korean: '황강',
		hanja: '黃江',
		x: 60,
		y: 400,
		kind: 'river',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -800,
		title: 'The middle of the three',
		blurb: 'Yellow water between the White and the Red on the road west.',
		arc: 'Middle of the Three Colored Rivers. Not China’s Huanghe, and not 황천 — the Yellow Springs stay deep in 저승. A myth map-name on the walk to the flower fields.',
		aliases: ['Yellow River', '황강', '黃江', 'Hwang River']
	},
	jeok: {
		id: 'jeok',
		avatar: '/pl_jeok.jpg',
		name: 'Red River',
		korean: '적천',
		hanja: '赤川',
		x: 40,
		y: 420,
		kind: 'river',
		side: 'other',
		cityId: 'western_flower_field',
		offMap: true,
		weight: -800,
		title: 'The last of the three',
		blurb: 'Red water just before the flower fields — the last river a living soul crosses west.',
		arc: 'Innermost of the Three Colored Rivers. Past it the Ocean of Life and the Gardener’s gate. Almost never spoken in the chronicle; the map alone remembers.',
		aliases: ['Red River', '적천', '赤川']
	},
	samdo: {
		id: 'samdo',
		avatar: '/pl_samdo.jpg',
		gallery: ['/pl_samdo_b.jpg', '/pl_samdo_river.png'],
		name: 'Samdo River',
		korean: '삼도천',
		hanja: '三途川',
		x: 280,
		y: 780,
		kind: 'river',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -200,
		title: 'River of Three Crossings',
		blurb: 'Three ways over. The good take the Bridge. The middling wade the Crossing. The rest go into the Depths.',
		arc: '삼도천 is the water at the lip. The weighing tree stands on the near bank. Yunchu Gate is the far one. The dead do not share a crossing. 유교도, the Bridge, keeps a good hem dry. 산수뢰, the Crossing, holds the middling at the thigh. 강심연, the Depths, keeps the rest. A living man can still take the arch.',
		aliases: [
			'Samdo River',
			'삼도천',
			'三途川',
			'River of Three Crossings',
			'the three crossings',
			'Yugyodo',
			'유교도',
			'Sansuroe',
			'산수뢰',
			'Gangsimyeon',
			'강심연'
		]
	},

	/**
	 * 헹기못 — Infinite Pond, on an island where the western heavens step into the death realm.
	 */
	bottomless_lake: {
		id: 'bottomless_lake',
		avatar: '/pl_bottomless_lake.png',
		name: 'Infinite Pond',
		korean: '헹기못',
		hanja: '無底潭',
		x: 250,
		y: 740,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -190,
		title: 'The pond with no floor',
		blurb: 'On an island where the western heavens step into the death realm. No floor. Kangrim walked the rim.',
		arc: 'The island sits on the lip, where the western heavens open into the death realm. The water has no floor. A living man who has already spent one jump keeps his feet and walks the rim. The weighing tree is the next mark, just before the Samdo. The island still calls the water Haenggimot.',
		sobriquets: ['Haenggimot'],
		aliases: ['Infinite Pond', 'the infinite pond', 'Haenggimot', 'Bottomless Lake', 'the bottomless lake', '헹기못', '無底潭']
	},

	/**
	 * 연추문 — the entryway into the underworld.
	 */
	yunchu_gate: {
		id: 'yunchu_gate',
		avatar: '/pl_yunchu_gate.png',
		name: 'Yunchu Gate',
		korean: '연추문',
		hanja: '延秋門',
		x: 270,
		y: 760,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -180,
		title: 'The way in',
		blurb: 'Just past the Samdo. The island still says this gate has no sun.',
		arc: '연추문 stands on the far bank of the Samdo, the first door of the death realm. Kangrim stands up in it after the river. The island’s older name for it is only “a gate with no sun.”',
		sobriquets: ['the gate with no sun'],
		aliases: ['Yunchu Gate', '연추문', '延秋門', 'the underworld gate', 'the gate with no sun']
	},

	/**
	 * 의령수 — the clothes tree on the Samdo’s near bank, just before the crossing. Taripa tears. Hyuniong reads the branch.
	 */
	weighing_tree: {
		id: 'weighing_tree',
		avatar: '/pl_weighing_tree.png',
		name: 'Weighing Tree',
		korean: '의령수',
		hanja: '衣領樹',
		x: 300,
		y: 800,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -170,
		title: 'The tree that wears the dead',
		blurb: 'On the near bank of the Samdo, just before the crossing. Taripa tears the clothes. Hyuniong hangs them here and reads the life off the branch.',
		arc: '의령수 stands on the near bank of the Samdo, before the crossing and before Yumla’s bench. The dead arrive in costume. Taripa takes it off. Hyuniong hangs what she tears, and the branch tells the weight. A coat that still has a man in it, the tree leaves alone.',
		sobriquets: ['the clothes tree', '의수'],
		aliases: ['Weighing Tree', 'the weighing tree', '의령수', '衣領樹', 'the clothes tree', '의수']
	},

	/* —— The ten hells (저승). Map furniture; the chronicle never visits them. —— */
	'hell-jingwang': {
		id: 'hell-jingwang',
		avatar: '/pl_hell-jingwang.jpg',
		name: 'Mountain Knives',
		korean: '도산지옥',
		hanja: '刀山地獄',
		x: 200,
		y: 860,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'First hell · King Jingwang',
		blurb: 'A mountain of knives. First of the ten courts under Yumla — never walked in the chronicle.',
		arc: 'Mapped onto Wa’s living land in the underworld mirror. The chronicle does not go there.',
		aliases: ['Mountain Knives', '도산지옥', 'King Jingwang', '진광대왕']
	},
	'hell-chogang': {
		id: 'hell-chogang',
		avatar: '/pl_hell-chogang.jpg',
		name: 'Boiling Cauldrons',
		korean: '화탕지옥',
		hanja: '火湯地獄',
		x: 220,
		y: 870,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Second hell · King Chogang',
		blurb: 'Boiling cauldrons. Second of the ten — never walked in the chronicle.',
		arc: 'Mapped onto India’s living land. The chronicle does not go there.',
		aliases: ['Boiling Cauldrons', '화탕지옥', 'King Chogang', '초강대왕']
	},
	'hell-songje': {
		id: 'hell-songje',
		avatar: '/pl_hell-songje.jpg',
		name: 'Freezing Ice',
		korean: '한빙지옥',
		hanja: '寒冰地獄',
		x: 240,
		y: 880,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Third hell · King Songje',
		blurb: 'Freezing ice. Third of the ten — never walked in the chronicle.',
		arc: 'Mapped onto Tibet’s living land. The chronicle does not go there.',
		aliases: ['Freezing Ice', '한빙지옥', 'King Songje', '송제대왕']
	},
	'hell-ogwan': {
		id: 'hell-ogwan',
		avatar: '/pl_hell-ogwan.jpg',
		name: 'Blade Trees',
		korean: '검수지옥',
		hanja: '劍樹地獄',
		x: 260,
		y: 890,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Fourth hell · King Ogwan',
		blurb: 'Blade trees. Fourth of the ten — never walked in the chronicle.',
		arc: 'Mapped onto Daesik’s living land, the Land of Metal: a forest of swords for the people of the sword. The chronicle does not go there.',
		aliases: ['Blade Trees', '검수지옥', 'King Ogwan', '오관대왕']
	},
	'hell-yumla': {
		id: 'hell-yumla',
		avatar: '/pl_hell-yumla.jpg',
		name: 'Tongue Plowing',
		korean: '발설지옥',
		hanja: '拔舌地獄',
		x: 280,
		y: 900,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -500,
		title: 'Fifth hell · King Yumla',
		blurb: 'Yumla’s own pit — tongue plowing. The fifth court, brightest of the ten.',
		arc: 'Mapped onto Han. Yumla the judge is a real voice in the chronicle; this pit under him is map furniture the story never enters.',
		aliases: ['Tongue Plowing', '발설지옥', 'Yumla’s pit']
	},
	'hell-byeonseong': {
		id: 'hell-byeonseong',
		avatar: '/pl_hell-byeonseong.jpg',
		name: 'Venomous Snakes',
		korean: '독사지옥',
		hanja: '毒蛇地獄',
		x: 300,
		y: 890,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Sixth hell · King Byeonseong',
		blurb: 'Venomous snakes. Sixth of the ten — never walked in the chronicle.',
		arc: 'Mapped onto Persia. The chronicle does not go there.',
		aliases: ['Venomous Snakes', '독사지옥', 'King Byeonseong', '변성대왕']
	},
	'hell-taesan': {
		id: 'hell-taesan',
		avatar: '/pl_hell-taesan.jpg',
		name: 'Large Saws',
		korean: '거해지옥',
		hanja: '鋸解地獄',
		x: 320,
		y: 880,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Seventh hell · King Taesan',
		blurb: 'Large saws. Seventh of the ten — never walked in the chronicle.',
		arc: 'Mapped onto Hua. The chronicle does not go there.',
		aliases: ['Large Saws', '거해지옥', 'King Taesan', '태산대왕']
	},
	'hell-pyeongdeung': {
		id: 'hell-pyeongdeung',
		avatar: '/pl_hell-pyeongdeung.jpg',
		name: 'Scorching Iron Beds',
		korean: '철상지옥',
		hanja: '鐵床地獄',
		x: 340,
		y: 870,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Eighth hell · King Pyeongdeung',
		blurb: 'Scorching iron beds. Eighth of the ten — never walked in the chronicle.',
		arc: 'Mapped onto Rome. The chronicle does not go there.',
		aliases: ['Scorching Iron Beds', '철상지옥', 'King Pyeongdeung', '평등대왕']
	},
	'hell-dosi': {
		id: 'hell-dosi',
		avatar: '/pl_hell-dosi.jpg',
		name: 'Raging Winds',
		korean: '풍도지옥',
		hanja: '風刀地獄',
		x: 360,
		y: 860,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Ninth hell · King Dosi',
		blurb: 'Raging winds. Ninth of the ten — never walked in the chronicle.',
		arc: 'Mapped onto the Southern Seas. The chronicle does not go there.',
		aliases: ['Raging Winds', '풍도지옥', 'King Dosi', '도시대왕']
	},
	'hell-odo': {
		id: 'hell-odo',
		avatar: '/pl_hell-odo.jpg',
		name: 'Pitch Black Darkness',
		korean: '흑암지옥',
		hanja: '黑暗地獄',
		x: 380,
		y: 850,
		kind: 'realm',
		side: 'underworld',
		cityId: 'underworld',
		offMap: true,
		weight: -1000,
		title: 'Tenth hell · King Odo Jeonryun',
		blurb: 'Pitch black darkness. Last of the ten — never walked in the chronicle.',
		arc: 'Mapped onto the Northern Nomads. The chronicle does not go there.',
		aliases: ['Pitch Black Darkness', '흑암지옥', 'King Odo Jeonryun', '오도전륜대왕']
	},

	mannogun: {
		id: 'mannogun',
		name: 'Manno',
		korean: '만노',
		hanja: '萬弩',
		x: 348,
		y: 548,
		kind: 'city',
		side: 'silla',
		offMap: true,
		avatar: '/pl_mannogun.png',
		title: 'County of the first Kim house',
		blurb: 'A wooden wall, a granary, a leaking office — where Manmyung and Seohyun keep house, and Yushin is born.',
		arc: 'North of Surabol, a county that changes hands faster than the clerks can write. She learns the granary. He learns the hills. The one room with a door that shuts is theirs.',
		events: [
			{ year: 594, label: 'They ride north after the lightning.' },
			{ year: 595, label: 'Yushin born — seven stars on his back.' }
		],
		aliases: ['Manno', 'Mannogun', '만노', '만노군', '萬弩']
	},
	locked_room: {
		id: 'locked_room',
		name: 'The Locked Room',
		korean: '별채',
		x: 393,
		y: 627,
		kind: 'room',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_locked_room.png',
		title: 'Suul’s house apart',
		blurb: 'The room her father locked. Lightning takes the door. She crawls out through the drain.',
		arc: 'Prince Suul shuts his daughter in the house apart rather than see her marry a Gaya boy. On the last night the sky picks the door. The cousins run. Manmyung goes out on her elbows, in good silk, in the mud.',
		events: [{ label: 'Lightning hits the door; she walks out to the lane.' }],
		aliases: ['The Locked Room', 'the locked room', '별채', 'Suul’s house']
	},
	ghost_bridge: {
		id: 'ghost_bridge',
		name: 'Ghost Bridge',
		korean: '귀교',
		hanja: '鬼橋',
		x: 386,
		y: 626,
		kind: 'river',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_ghost_bridge.png',
		title: 'Stone bridge over Hwangcheon',
		blurb: 'West of the Moon Palace, over the Hwangcheon ditch — a bridge of dressed stones that nobody remembers ordering.',
		arc: 'Samguk Yusa: Jinpyung tells the boy who talks to the dark to put a bridge on the north ditch of Sinwonsa (or the deep channel east of Hwangcheon). The stones are dressed in one night. The capital calls it 귀교. Later ages look for it southwest of Oreung, in Sinwonpyeong. In this house Yongsu walks the same stream after midnight, and Chunmyung married into that weather.',
		events: [{ year: 612, label: 'By morning the stones are there. The servants say goblins.' }],
		aliases: ['Ghost Bridge', '귀교', '鬼橋', 'Gwigyo', 'Sinwon Bridge', '신원교']
	},
	eastern_harbor: {
		id: 'eastern_harbor',
		name: 'Eastern Harbour',
		korean: '동항',
		x: 418,
		y: 622,
		kind: 'harbor',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_eastern_harbor.png',
		title: 'Where the grass turns to sand',
		blurb: 'The east-sea quay beyond Surabol — Chunchu rides here with Bupmin; the ledgers later marry Bupmin to Jahee.',
		arc: 'An open field, then sand, then a flat silver sea. The boy on the lawyer’s horse recites pirate victories. Years on, ocean-trade sums are kept on this same quay.',
		events: [{ year: 632, label: 'Coronation morning: father and son ride until the grass gives out.' }],
		aliases: ['Eastern Harbour', 'Eastern Harbor', '동항', 'east harbour', 'Gampo']
	},
	jolbon_well: {
		id: 'jolbon_well',
		name: 'The Well',
		korean: '졸본 우물',
		x: 245,
		y: 342,
		kind: 'cave',
		side: 'jolbon',
		cityId: 'jolbon',
		offMap: true,
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/jumong-set-well-day-empty.jpg?v=1794202468704',
		title: 'Jumong and Sosuno’s yard',
		blurb: 'A packed-earth well-yard — the ledger and the longing start at the rim.',
		arc: 'They stand on the packed earth at the rim. Nobody stands in the shaft. She prices a kingdom. He cannot count grain for looking at her.',
		aliases: ['The Well', 'Jolbon well', '졸본 우물', 'the well']
	},
	wolji: {
		id: 'wolji',
		name: 'Wolji',
		korean: '월지',
		hanja: '月池',
		x: 394,
		y: 626,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_wolji.png',
		title: 'Moon pond of the palace',
		blurb: 'The pond by Wolseong — colonnades, still water, the one walk Yushin and Sunduk are allowed.',
		arc: 'Not the later banquet halls of Imhaejeon. The moon pond as a court already uses it: a sheet of water under giwa, a colonnade ranked by bone, a lantern he does not knock on.',
		aliases: ['Wolji', '월지', '月池', 'Anapji', '안압지', 'Moon Pond']
	},
	hwarang_yard: {
		id: 'hwarang_yard',
		name: 'Hwarang Yard',
		korean: '화랑 연무장',
		x: 390,
		y: 630,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_silla_mansion.png',
		gallery: ['/pl_moon_palace.png', '/pl_eastern_palace.png'],
		title: 'The bands’ training ground at the foot of Namsan',
		blurb: 'Packed earth, a painted wall, a gate nobody’s father should walk them to. Yushin and Bidam meet here. The count ends here.',
		arc: 'Class 51’s first morning starts at the gate. The yard keeps the score at 108–108 until Radiance makes it blood. Bidam’s head comes back to this dirt.',
		events: [
			{ year: 610, label: 'Class 51’s first morning. The count starts.' },
			{ year: 618, label: 'Class 59: a pear core, a millstone rope.' },
			{ year: 647, label: 'The score breaks.' }
		],
		aliases: ['Hwarang Yard', 'Hwarang yard', '화랑 연무장', '연무장', 'dueling grounds']
	},
	east_market: {
		id: 'east_market',
		// the ward, not the market: the names "East Market", 東市 and 동시(東市) belong to the wiki entry
		// `eastmarket` (culture.ts), which carries the record, so prose links there and not here
		name: 'East Market ward',
		korean: '동시 방',
		x: 391,
		y: 628,
		kind: 'building',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		founded: 509,
		avatar: '/pl_silla_mansion.png',
		title: 'The market ward east of the palace',
		blurb: 'The ward of the East Market, Surabol’s one great market in the chronicle’s years: a walled block of thatched rows where cloth, grain, salt, fish, stoneware, lacquer, iron and horse gear change hands by weight and measure. The annals give the market its year and its office; this ward, its place and everything in it are ours.',
		arc: 'Shops open in the capital in 490 (Samguk Sagi). In 509 the East Market is set up; its office, the Dongsijeon, is in the book of offices a year earlier. That the market grew from those shops, on this ground, is a reading. In 631 Chilsuk dies here (Samguk Sagi). In 651 the city laughs here at a prince in a foreign robe (the chronicle’s).',
		events: [
			{ year: 490, label: 'Shops first open in the capital (Samguk Sagi).' },
			{ year: 508, label: 'The Dongsijeon is set up (Samguk Sagi, book of offices).' },
			{ year: 509, label: 'The East Market is set up (Samguk Sagi).' },
			{ year: 631, label: 'Chilsuk is beheaded in the East Market (Samguk Sagi).' },
			{ year: 651, label: 'The storyteller’s joke (the chronicle’s).' }
		],
		aliases: ['the East Market ward', 'market ward of Surabol']
	},
	hwarang_gate: {
		id: 'hwarang_gate',
		name: 'Hwarang Gate',
		korean: '화랑 연무장 문',
		x: 389,
		y: 631,
		kind: 'cave',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/pl_hwarang_gate.png',
		title: 'The yard’s timber gate',
		blurb: 'Biryun walks Bidam this far and no further. Chunchu asks three times not to be walked. The gate lets them in.',
		aliases: ['Hwarang Gate', 'Hwarang yard gate', '화랑 연무장 문', '연무장 문']
	},

	// ————————————————————————— Rooms (interiors; off the map) —————————————————————————
	harmony_council: {
		id: 'harmony_council',
		name: 'Harmony Council Chamber',
		korean: '화백당',
		hanja: '和白堂',
		x: 395,
		y: 625,
		kind: 'room',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/rm_harmony_council.png',
		title: 'Six seats, one table, unanimity or nothing',
		blurb:
			'Silla’s council room: six Councillors around one round table. The good hall leaks in the early years, so they meet in a tent; this is the settled timber chamber.',
		arc: 'The org is the Harmony Council; this is the room. Six seats, a lamp or brazier at the centre, paper lattice. One withheld hand is a Harmony Veto. After the Chunchu Reforms the Council still sits here; nothing of consequence waits for it.',
		events: [
			{ year: 579, label: 'Deposes King Jinji in this chamber.' },
			{ year: 632, label: 'Initial 3:3 → final 6:0 — Dukman named queen.' },
			{ year: 645, label: 'Bidam’s lone veto of Sungman.' },
			{ year: 654, label: 'Enthrones Chunchu as Muyeol.' }
		],
		aliases: ['Harmony Council Chamber', 'Harmony Council room', '화백당', '和白堂']
	},
	chunchu_study: {
		id: 'chunchu_study',
		name: 'Chunchu’s Study',
		korean: '춘추의 서재',
		x: 395,
		y: 625,
		kind: 'room',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/rm_chunchu_study.png',
		title: 'One desk, magenta lamp, the kingdom in ledgers',
		blurb:
			'Kim Chunchu’s private study in Surabol — not the Revenue Office. A writing desk, a lattice, the work that later becomes the Secretariat.',
		arc: 'He drafts here what the Council will later be told it already voted. Munhee finds him at the desk. The magenta is the lamp, not a glow.',
		gallery: ['/temp/space-chunchu.jpg'],
		aliases: ['Chunchu’s Study', 'Chunchu’s study', '춘추의 서재']
	},
	revenue: {
		id: 'revenue',
		name: 'Revenue Office',
		korean: '품주',
		hanja: '稟主',
		x: 395,
		y: 625,
		kind: 'room',
		side: 'silla',
		cityId: 'surabol',
		offMap: true,
		avatar: '/rm_revenue.png',
		title: 'The clerk hall that becomes the Secretariat',
		blurb:
			'The Cloud King’s stipend-and-granary office (품주, 565). Chunchu takes it in 650; in 651 the same hall is renamed the Royal Secretariat (집사부). One room, two names.',
		arc: 'A long clerk-bar of desks, two facing rows, a raised seat at the head. Early: messy rice ledgers. After 651: the same timber, cleaner, fourteen ministry plaques under one Premier. The org page is the machine; this is the floor it occupies.',
		events: [
			{ year: 565, label: 'The Cloud King sets up the Revenue Office.' },
			{ year: 650, label: 'Chunchu takes the hall and staffs it from outside the great houses.' },
			{ year: 651, label: 'Renamed 집사부; rice books go to the Granary Board.' }
		],
		aliases: ['Revenue Office', '품주', '稟主', 'Secretariat hall', '집사부 청사']
	},
	ministers_assembly: {
		id: 'ministers_assembly',
		name: 'Ministers’ Assembly Hall',
		korean: '정사암당',
		hanja: '政事巖堂',
		x: 305,
		y: 596,
		kind: 'room',
		side: 'baekje',
		cityId: 'sabi',
		offMap: true,
		avatar: '/rm_ministers_assembly.png',
		title: 'King at the helm, rock at the aisle foot',
		blurb:
			'Baekje’s Commons hall at Sabi: the King on the dais, the Prime Minister on the aisle, eight 좌평 and eight 달솔 four-and-four. The sweating Rock of Politics sits at the foot of the aisle even indoors.',
		arc: 'The org is the Ministers’ Assembly; Deer Rock is the outdoor namesake. This is the indoor hall they keep when the rock is under weather or a purge. Euija later packs every seat with a son.',
		events: [
			{ year: 632, label: 'Minister Satek holds queen and Prime Minister.' },
			{ year: 655, label: 'Euija purges the hall and seats his sons.' }
		],
		aliases: ['Ministers’ Assembly Hall', 'Ministers’ Assembly room', '정사암당', '政事巖堂']
	},
	high_summit: {
		id: 'high_summit',
		name: 'High Summit Chamber',
		korean: '제가당',
		hanja: '諸加堂',
		x: 258,
		y: 456,
		kind: 'room',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		avatar: '/rm_high_summit.png',
		title: 'Five at a pentagon table; the king just outside',
		blurb:
			'Goguryeo’s council room in Pyongyang: a pentagon table inlaid with the three-legged crow, five sword-stands, crimson banners, red pillars. Not the banquet hall of the massacre.',
		arc: 'Commanders argue here. The Grand Commander holds the first sword; the king has the last word from a seat just off the table. After 642 the Supreme Commander makes that last word a formality.',
		events: [{ year: 642, label: 'The old chairs sit here the morning of the banquet. They do not sit again.' }],
		aliases: ['High Summit Chamber', 'High Summit room', '제가당', '諸加堂']
	},
	pyongyang_hall: {
		id: 'pyongyang_hall',
		name: 'Pyongyang Hall',
		korean: '평양 연회당',
		hanja: '平壤宴會堂',
		x: 258,
		y: 456,
		kind: 'room',
		side: 'goguryeo',
		cityId: 'pyongyang',
		offMap: true,
		avatar: '/rm_pyongyang_hall.png',
		title: 'The banquet hall Yeon clears in 642',
		blurb:
			'Goguryeo’s royal feast hall: red timber pillars, a long court, iron-bossed doors on the yard. Yeon Gesomun butchers the High Summit here at the banquet — not in the council chamber.',
		arc: 'Same capital, different room from the High Summit table. The massacre stills keep this doorway and this pillar rhythm. Jangsu received envoys in an earlier dressing of the same hall.',
		events: [{ year: 642, label: 'Yeon’s banquet. The court does not leave on its feet.' }],
		aliases: ['Pyongyang Hall', 'Pyongyang banquet hall', '평양 연회당']
	},
	manmyung_room: {
		id: 'manmyung_room',
		name: 'Manmyung’s Room',
		korean: '만명의 방',
		x: 348,
		y: 548,
		kind: 'room',
		side: 'silla',
		cityId: 'mannogun',
		offMap: true,
		avatar: '/pl_manmyung_room.png',
		title: 'The one room at Manno with a door that shuts',
		blurb: 'Manmyung and Seohyun’s room in the county — timber, one lamp, a door. Yushin is born here.',
		aliases: ['Manmyung’s Room', 'Manmyung’s room', '만명의 방']
	}
};

/** Markers drawn permanently on the map (off-map sites are omitted). */
/** Whether a place stands in `year` (always, for places without dates). */
export const standsIn = (p: Place, year: number) => (p.founded ?? -Infinity) <= year && year <= (p.fell ?? Infinity);

export const MAP_MARKERS = Object.values(PLACES).filter((p) => !p.offMap && p.kind !== 'room');

/** The whole sheet (`/map.svg`). */
export const MAP_VIEWBOX = { w: 595, h: 842 };

/**
 * The land around the sheet (`/map-outer.svg`, Natural Earth in the sheet's own
 * projection, built by scripts/build-outer-land.mjs): Chang'an to Nara, so a
 * wide frame never ends on the sheet's edge.
 */
export const MAP_OUTER = { x: -700, y: -250, w: 1700, h: 1400 };

/** The part of the sheet the map shows: every marker, without the empty steppe and sea. */
export const MAP_VIEW = { x: 45, y: 150, w: 460, h: 620 };

/** A box in sheet units, as % of the `MAP_VIEW` window it is laid out against. */
function boxInView(r: { x: number; y: number; w: number; h: number }) {
	return {
		left: ((r.x - MAP_VIEW.x) / MAP_VIEW.w) * 100,
		top: ((r.y - MAP_VIEW.y) / MAP_VIEW.h) * 100,
		width: (r.w / MAP_VIEW.w) * 100,
		height: (r.h / MAP_VIEW.h) * 100
	};
}

/** The whole sheet's box (in % of the visible window), scaled and shifted so only `MAP_VIEW` shows. */
export const MAP_SHEET_BOX = boxInView({ x: 0, y: 0, ...MAP_VIEWBOX });

/** `MAP_OUTER`'s box in the same frame. */
export const MAP_OUTER_BOX = boxInView(MAP_OUTER);

/** A walled site (…성) that is not a capital: drawn with the fortress glyph. */
export function isFortress(p: Place): boolean {
	return p.kind === 'city' && !p.capital && /성(?=$|[\s(])/.test(p.korean ?? '');
}

/** The map label: the glyph already says “fortress”. */
export function mapLabel(p: Place): string {
	return p.name.replace(/\s*\bFortress\b\s*/, ' ').trim();
}

/** Every location board of a place: its avatar, then its gallery. */
export function placeImages(p: Place): string[] {
	return [...(p.avatar ? [p.avatar] : []), ...(p.gallery ?? [])];
}

/** A line drawn through places on the map, in order. */
export interface MapLine {
	id: string;
	name: string;
	korean: string;
	side: Person['kingdom'];
	stops: string[];
	/** the place profile the line opens */
	place?: string;
	/** [begun, finished]: on a dated map the line grows stop by stop between these years */
	built?: [number, number];
}

export const MAP_LINES: MapLine[] = [
	{
		id: 'cheolli',
		name: 'The Western Wall',
		korean: '천리장성',
		side: 'goguryeo',
		place: 'western_wall',
		stops: ['buyeo_fort', 'sinseong', 'gaemo', 'yodong', 'ansi', 'geonan', 'bisa'],
		/* begun after the Sui wars; standing by the time Yeon takes power */
		built: [631, 641]
	}
];

/**
 * The great rivers, traced from real longitude/latitude (source to mouth) and
 * projected onto the sheet with the border fit, so each one ends where it
 * meets the sea. The Seven (Duck Green, Bean-Full, Great River, White River,
 * East of Garak, Blaze Creek, Facing Ford) keep their chronicle English and
 * historical Korean; modern names live on the place aliases.
 */
export interface RiverLine {
	id: string;
	name: string;
	korean: string;
	side: Person['kingdom'];
	/** sheet coordinates, source → mouth */
	points: Pt[];
	/** where the river's name sits (a quiet stretch, off the channel) */
	labelAt: Pt;
}

type LonLat = [number, number];

/** Natural Earth 1:10m centerlines (scripts/build-world-layer.mjs) where it has the river; the drawn course otherwise. */
const DETAILED = riversNe.book as unknown as Record<string, LonLat[]>;
/** Courses in sheet units, source → mouth, traced along the valley floors of the close relief bake. */
const TRACED = riversTraced as unknown as Record<string, [number, number][]>;

/** The detailed line, turned so it runs the same way as the drawn one (source → mouth). */
function detailedCourse(id: string, drawn: LonLat[]): LonLat[] {
	const line = DETAILED[id];
	if (!line?.length) return drawn;
	const mouth = drawn[drawn.length - 1];
	const gap = (p: LonLat) => Math.hypot(p[0] - mouth[0], p[1] - mouth[1]);
	return gap(line[0]) < gap(line[line.length - 1]) ? [...line].reverse() : line;
}

const river = (
	id: string,
	name: string,
	korean: string,
	side: Person['kingdom'],
	course: LonLat[],
	label: LonLat
): RiverLine => {
	/* the course traced down the real valleys (scripts/trace-rivers.mjs) where the close bake reaches; the line otherwise */
	const points = (TRACED[id] as Pt[] | undefined) ?? detailedCourse(id, course).map(([lon, lat]) => project(lon, lat));
	let labelAt = project(...label);
	/* a river of the far north is laid on the world bake's ground, which the fit has drifted from: its name rides the course itself, a little north of it */
	if (points.every(([, y]) => y < MAP_TERRAIN.y)) {
		const near = points.reduce((a, b) => (Math.hypot(b[0] - labelAt[0], b[1] - labelAt[1]) < Math.hypot(a[0] - labelAt[0], a[1] - labelAt[1]) ? b : a));
		labelAt = [near[0], near[1] - 2.5];
	}
	return { id, name, korean, side, points, labelAt };
};

export const RIVERS: RiverLine[] = [
	river('amnok', 'Amnok', '압록', 'goguryeo', [
		[128.06, 41.99], [127.95, 41.75], [128.1, 41.45], [127.75, 41.42], [127.35, 41.6], [127.0, 41.75],
		[126.85, 41.55], [126.6, 41.35], [126.3, 41.15], [126.0, 40.95], [125.7, 40.82], [125.4, 40.65],
		[125.1, 40.5], [124.8, 40.35], [124.55, 40.2], [124.4, 40.08], [124.32, 39.9]
	], [125.5, 41.0]),
	river('duman', 'Duman', '두만', 'goguryeo', [
		[128.1, 42.0], [128.45, 42.05], [128.85, 42.08], [129.1, 42.2], [129.35, 42.35], [129.6, 42.42],
		[129.75, 42.55], [129.82, 42.75], [129.9, 42.98], [130.1, 42.9], [130.25, 42.72], [130.4, 42.55],
		[130.58, 42.4], [130.7, 42.29]
	], [129.3, 42.55]),
	/* the river of the far north, off the peninsula's sheet: source to mouth along the real course, then smoothed and written to rivers-traced.json by scripts/trace-rivers.mjs so the relief carves it like the rest */
	river('amur', 'Black Dragon River', '흑룡강', 'other', [
		[121.5, 53.35], [122.6, 53.5], [123.6, 53.55], [124.6, 53.25], [125.2, 52.9], [126.0, 52.3],
		[126.65, 51.72], [127.1, 50.9], [127.5, 50.27], [128.1, 49.85], [129.0, 49.45], [129.7, 49.35],
		[130.4, 48.9], [131.2, 48.3], [132.0, 47.8], [132.5, 47.75], [133.4, 48.1], [134.3, 48.4],
		[135.05, 48.45], [135.8, 48.95], [136.5, 49.6], [137.0, 50.5], [137.6, 51.4], [138.5, 52.15],
		[139.6, 52.75], [140.7, 53.13], [141.25, 53.4]
	], [129.6, 49.45]),
	river('liao', 'Liao River', '요하', 'goguryeo', [
		[123.9, 43.0], [123.7, 42.6], [123.4, 42.2], [123.0, 41.9], [122.6, 41.6], [122.3, 41.25],
		[122.2, 40.95], [122.25, 40.7]
	], [122.55, 41.85]),
	river('chongchon', 'Salsu', '살수', 'goguryeo', [
		[127.0, 40.55], [126.75, 40.4], [126.45, 40.25], [126.2, 40.05], [125.95, 39.85], [125.75, 39.68],
		[125.55, 39.58], [125.4, 39.55]
	], [126.3, 40.0]),
	river('daedong', 'Paesu', '패수', 'goguryeo', [
		[127.05, 40.2], [126.85, 39.95], [126.6, 39.75], [126.35, 39.62], [126.1, 39.45], [125.95, 39.3],
		[125.85, 39.15], [125.75, 39.02], [125.6, 38.9], [125.45, 38.8], [125.3, 38.73], [125.15, 38.7]
	], [126.35, 39.45]),
	river('imjin', 'Imjin', '임진', 'goguryeo', [
		[127.45, 38.95], [127.3, 38.75], [127.15, 38.55], [127.05, 38.3], [126.95, 38.1], [126.9, 37.97],
		[126.75, 37.87], [126.68, 37.76]
	], [127.2, 38.4]),
	river('bukhan', 'North Han River', '북한강', 'silla', [
		[127.95, 38.55], [127.75, 38.3], [127.6, 38.1], [127.7, 37.9], [127.55, 37.75], [127.42, 37.6],
		[127.32, 37.53]
	], [127.75, 38.1]),
	river('han', 'Hangaram', '한가람', 'silla', [
		[128.95, 37.2], [128.75, 37.35], [128.6, 37.4], [128.47, 37.3], [128.46, 37.13], [128.3, 37.0],
		[128.15, 36.98], [127.93, 36.99], [127.82, 37.12], [127.7, 37.25], [127.55, 37.4], [127.32, 37.53],
		[127.15, 37.55], [126.98, 37.52], [126.85, 37.58], [126.72, 37.65], [126.62, 37.73]
	], [127.6, 37.2]),
	river('baekgang', 'White River', '백강', 'baekje', [
		[127.52, 35.65], [127.55, 35.85], [127.6, 36.0], [127.68, 36.15], [127.6, 36.3], [127.45, 36.45],
		[127.3, 36.5], [127.12, 36.46], [127.0, 36.37], [126.91, 36.28], [126.92, 36.15], [126.8, 36.05],
		[126.7, 36.02], [126.6, 36.0]
	], [127.3, 36.2]),
	river('nakdong', 'Nakdong', '낙동', 'silla', [
		[129.05, 37.15], [128.95, 36.95], [128.75, 36.6], [128.5, 36.55], [128.3, 36.48], [128.25, 36.35],
		[128.35, 36.15], [128.4, 35.95], [128.45, 35.8], [128.4, 35.6], [128.45, 35.45], [128.6, 35.38],
		[128.78, 35.38], [128.95, 35.25], [128.95, 35.08]
	], [128.15, 35.95]),
	river('yeongsan', 'Yeongsan', '영산', 'baekje', [
		[127.0, 35.35], [126.92, 35.25], [126.85, 35.15], [126.78, 35.07], [126.72, 35.02], [126.6, 34.92], [126.48, 34.82], [126.38, 34.78]
	], [126.8, 35.1]),
	river('seomjin', 'Seomjin', '섬진', 'baekje', [
		[127.35, 35.72], [127.27, 35.58], [127.25, 35.42], [127.28, 35.28], [127.35, 35.2], [127.48, 35.18], [127.62, 35.12], [127.75, 35.05], [127.77, 34.93]
	], [127.38, 35.27]),
	river('yeseong', 'Yeseong', '예성', 'goguryeo', [
		[126.85, 38.92], [126.72, 38.75], [126.6, 38.58], [126.5, 38.38], [126.47, 38.18], [126.5, 37.98], [126.55, 37.84]
	], [126.55, 38.42]),
	river('hyeongsan', 'Hyeongsan', '형산', 'silla', [
		[129.25, 35.62], [129.22, 35.74], [129.22, 35.84], [129.24, 35.93], [129.27, 35.99], [129.33, 36.02], [129.39, 36.04]
	], [129.2, 35.9]),
	river('namgang', 'Nam River', '남강', 'silla', [
		[127.7, 35.55], [127.8, 35.48], [127.87, 35.42], [127.98, 35.27], [128.08, 35.18], [128.2, 35.22], [128.32, 35.3], [128.42, 35.38]
	], [127.95, 35.28]),
	river('geumho', 'Geumho', '금호', 'silla', [
		[129.0, 36.08], [128.9, 36.0], [128.75, 35.95], [128.62, 35.9], [128.52, 35.87], [128.45, 35.85]
	], [128.72, 35.95])
];

/** The place an episode is pinned to (`entry.place`), if it names one on the map. */
export function entryPlace(entry: { place?: string }): Place | null {
	return entry.place ? (PLACES[entry.place] ?? null) : null;
}

/** Bridge: every map place is also a side-panel profile. */
export function toPlacePerson(p: Place): Person {
	const aliases = p.aliases?.length
		? p.aliases
		: [p.name, ...(p.korean ? [p.korean.split(/[\s(]/)[0]] : [])].filter(Boolean);

	return {
		id: p.id,
		name: p.name,
		korean: p.korean,
		hanja: p.hanja,
		title: p.title ?? PLACE_KIND_LABEL[p.kind],
		entity: 'place',
		placeKind: p.kind,
		cityId: p.cityId,
		kingdom: p.side,
		avatar: p.avatar,
		stills: p.gallery,
		tagline: p.blurb,
		arc: p.arc,
		events: p.events,
		aliases,
		sobriquets: p.sobriquets,
		weight: p.weight
	};
}

export const PLACE_PROFILES: Person[] = Object.values(PLACES).map(toPlacePerson);
