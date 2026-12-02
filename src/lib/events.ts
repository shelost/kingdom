/**
 * Military offensives. The wiki Events shelf and `/events` both read this list,
 * so a change to a battle shows up in both places.
 */
import type { Person } from '$lib/people';
export type SideId =
	| 'silla'
	| 'baekje'
	| 'goguryeo'
	| 'tang'
	| 'yamato'
	| 'malgal'
	| 'baekje-rebels'
	| 'goguryeo-rebels';

export type WarId = 'three-kingdoms' | 'goguryeo-tang' | 'go-baek' | 'alliance' | 'silla-tang';

export type SideMeta = { id: SideId; label: string; wikiId: string };

export const SIDES: Record<SideId, SideMeta> = {
	silla: { id: 'silla', label: 'Silla', wikiId: 'nation-silla' },
	baekje: { id: 'baekje', label: 'Baekje', wikiId: 'nation-baekje' },
	goguryeo: { id: 'goguryeo', label: 'Goguryeo', wikiId: 'nation-goguryeo' },
	tang: { id: 'tang', label: 'Tang China', wikiId: 'nation-tang' },
	yamato: { id: 'yamato', label: 'Yamato Japan', wikiId: 'nation-yamato' },
	malgal: { id: 'malgal', label: 'Malgal', wikiId: 'mohe' },
	'baekje-rebels': { id: 'baekje-rebels', label: 'Baekje Restoration Army', wikiId: 'restorationarmy' },
	'goguryeo-rebels': { id: 'goguryeo-rebels', label: 'Goryeo Royal Legion', wikiId: 'goryeolegion' }
};

export type War = { id: WarId; phase: number; title: string; ko: string; years: string };

export const WARS: War[] = [
	{ id: 'three-kingdoms', phase: 1, title: 'Three Kingdoms Wars', ko: '삼국 전쟁', years: '632–644' },
	{ id: 'goguryeo-tang', phase: 2, title: 'Goguryeo–Tang War', ko: '고구려·당 전쟁', years: '645' },
	{ id: 'go-baek', phase: 3, title: 'Go–Baek Alliance War', ko: '고·백 동맹', years: '645–659' },
	{ id: 'alliance', phase: 4, title: 'Silla–Tang Alliance War', ko: '나당 동맹 전쟁', years: '660–668' },
	{ id: 'silla-tang', phase: 5, title: 'Silla–Tang War', ko: '나당전쟁', years: '670–676' }
];

export type Commander = { name: string; side: SideId; personId?: string };

export type Force = { side: SideId; count: string; countKo?: string };

export type Battle = {
	id: string;
	war: WarId;
	/** Order inside the war, as the record numbers them. */
	n: number;
	title: string;
	when: string;
	year: number;
	/** 1–12. Spring is 3. */
	month: number;
	/** Korean date when `when` is not a single month. */
	whenKo?: string;
	/** Weight out of 5. */
	scale: 1 | 2 | 3 | 4 | 5;
	attackers: SideId[];
	defenders: SideId[];
	/** Absent when the record does not name a winner. */
	victor: SideId[] | null;
	matchup: string;
	summary: string;
	beats: string[];
	commanders: Commander[];
	numbers: Force[];
};

export const BATTLES: Battle[] = [
	{
		id: 'doksan',
		war: 'three-kingdoms',
		n: 1,
		title: 'Siege of Doksan Fortress',
		when: '636 May',
		year: 636,
		month: 5,
		scale: 2,
		attackers: ['baekje'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Baekje vs. Silla.',
		summary: 'Uso hits the western border. Alchun brings the relief and throws him off the walls.',
		beats: ['First clash of the era', 'Alchun leads the relief', 'Baekje routed from the walls'],
		commanders: [
			{ name: 'Uso', side: 'baekje' },
			{ name: 'Alchun', side: 'silla', personId: 'alchun' }
		],
		numbers: []
	},
	{
		id: 'yeogeun',
		war: 'three-kingdoms',
		n: 2,
		title: 'Ambush at Jade Gate Valley',
		when: '636 May',
		year: 636,
		month: 5,
		scale: 3,
		attackers: ['baekje'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Baekje vs. Silla.',
		summary: 'Uso hides 500 men in the valley to take a hill fort from behind. Alchun and Bidam ride in first.',
		beats: [
			'Five hundred armoured men in the fog-bowl',
			'Alchun and Bidam counter-ambush the valley',
			'Uso is carried down off the rock'
		],
		commanders: [
			{ name: 'Uso', side: 'baekje' },
			{ name: 'Alchun', side: 'silla', personId: 'alchun' },
			{ name: 'Bidam', side: 'silla', personId: 'bidam' }
		],
		numbers: [{ side: 'baekje', count: '500', countKo: '500' }]
	},
	{
		id: 'chiljung',
		war: 'three-kingdoms',
		n: 3,
		title: 'Siege of Chiljung',
		when: '638 October',
		year: 638,
		month: 10,
		scale: 2,
		attackers: ['goguryeo'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Goguryeo vs. Silla.',
		summary: 'Goguryeo invades Silla’s northern Imjin River frontier to test its defenses.',
		beats: ['Fierce snowy border clash', 'Alchun holds the defensive line', 'Goguryeo pushed back north'],
		commanders: [{ name: 'Alchun', side: 'silla', personId: 'alchun' }],
		numbers: []
	},
	{
		id: 'daeya',
		war: 'three-kingdoms',
		n: 4,
		title: 'Siege of Daeya Fortress',
		when: '642 August',
		year: 642,
		month: 8,
		scale: 5,
		attackers: ['baekje'],
		defenders: ['silla'],
		victor: ['baekje'],
		matchup: 'Baekje vs. Silla.',
		summary: 'Yunchung storms Daeya with 10,000 men. Kim Pumsuk surrenders the wall.',
		beats: [
			'Kim Pumsuk surrenders and is executed',
			'Kim Chunchu’s daughter is killed',
			'The blood feud that ends three kingdoms starts here'
		],
		commanders: [
			{ name: 'Yunchung', side: 'baekje', personId: 'yunchung' },
			{ name: 'Kim Pumsuk', side: 'silla', personId: 'pumsuk' }
		],
		numbers: [{ side: 'baekje', count: '10,000', countKo: '1만' }]
	},
	{
		id: 'danghang',
		war: 'three-kingdoms',
		n: 5,
		title: 'Siege of Danghang Fortress',
		when: '643 November',
		year: 643,
		month: 11,
		scale: 4,
		attackers: ['goguryeo', 'baekje'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Goguryeo & Baekje vs. Silla.',
		summary: 'Goguryeo and Baekje shut Silla’s only harbour toward the West. A relief arrives and the siege breaks.',
		beats: ['The sea road to the West is cut', 'A relief army arrives', 'The coalition breaks off the siege'],
		commanders: [],
		numbers: []
	},
	{
		id: 'gaemo',
		war: 'goguryeo-tang',
		n: 1,
		title: 'Siege of Gaemo Fortress',
		when: '645 April',
		year: 645,
		month: 4,
		scale: 2,
		attackers: ['tang'],
		defenders: ['goguryeo'],
		victor: ['tang'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'The Blue Dragon crosses the Liao and takes Gemo in eleven days.',
		beats: ['First clash of the Tang invasion', 'Falls in eleven days', 'Seven hundred of the garrison ask to serve the emperor'],
		commanders: [{ name: 'Blue Dragon', side: 'tang', personId: 'lishiji' }],
		numbers: [
			{ side: 'tang', count: '60,000', countKo: '6만' },
			{ side: 'goguryeo', count: '700', countKo: '700' }
		]
	},
	{
		id: 'bisa',
		war: 'goguryeo-tang',
		n: 2,
		title: 'Siege of Bisa Fortress',
		when: '645 May',
		year: 645,
		month: 5,
		scale: 3,
		attackers: ['tang'],
		defenders: ['goguryeo'],
		victor: ['tang'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'Zhang Liang brings the sea column onto the coastal cliffs and takes Bisa.',
		beats: ['Tang marines scale the cliffs', 'The coastal fort falls', 'Goguryeo’s rear is open'],
		commanders: [{ name: 'Zhang Liang', side: 'tang' }],
		numbers: [{ side: 'tang', count: '40,000 · 500 ships', countKo: '4만 · 배 500' }]
	},
	{
		id: 'yodong',
		war: 'goguryeo-tang',
		n: 3,
		title: 'Siege of Yodong Fortress',
		when: '645 May',
		year: 645,
		month: 5,
		scale: 4,
		attackers: ['tang'],
		defenders: ['goguryeo'],
		victor: ['tang'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'The Blue Dragon burns Yodong’s wooden ramparts when the wind turns.',
		beats: ['A windstorm carries the fire', 'The wooden ramparts go down', 'Tens of thousands are killed or taken'],
		commanders: [{ name: 'Blue Dragon', side: 'tang', personId: 'lishiji' }],
		numbers: [{ side: 'goguryeo', count: 'tens of thousands lost', countKo: '수만 전사·포로' }]
	},
	{
		id: 'jupil',
		war: 'goguryeo-tang',
		n: 4,
		title: 'Battle of Mount Jupil',
		when: '645 July',
		year: 645,
		month: 7,
		scale: 4,
		attackers: ['goguryeo'],
		defenders: ['tang'],
		victor: ['tang'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'Go Yunsu brings 150,000 to break the siege. The Black Dragon comes out of the gorge behind him.',
		beats: [
			'Zhangsun Wuji’s eleven thousand come out of the gorge',
			'Xue Rengui charges in white',
			'The relief army is crushed in the open'
		],
		commanders: [
			{ name: 'Go Yunsu', side: 'goguryeo', personId: 'goyeonsu' },
			{ name: 'Blue Dragon', side: 'tang', personId: 'lishiji' },
			{ name: 'Black Dragon', side: 'tang', personId: 'zhangsunwuji' },
			{ name: 'Xue Rengui', side: 'tang', personId: 'xuerengui' },
			{ name: 'Red Dragon', side: 'tang', personId: 'ashinasheer' }
		],
		numbers: [{ side: 'goguryeo', count: '150,000', countKo: '15만' }]
	},
	{
		id: 'ansi',
		war: 'goguryeo-tang',
		n: 5,
		title: 'Siege of Ansi Fortress',
		when: '645 June–September',
		whenKo: '645년 6월–9월',
		year: 645,
		month: 6,
		scale: 5,
		attackers: ['tang'],
		defenders: ['goguryeo'],
		victor: ['goguryeo'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'The Blue Dragon sits under Ansi for three months. The Guardian keeps the wall.',
		beats: [
			'The Guardian throws back towers and catapults',
			'Goguryeo takes the earthen ramp',
			'Winter sends the expedition home'
		],
		commanders: [
			{ name: 'Blue Dragon', side: 'tang', personId: 'lishiji' },
			{ name: 'The Guardian', side: 'goguryeo', personId: 'yangmanchun' }
		],
		numbers: []
	},
	{
		id: 'maeri',
		war: 'go-baek',
		n: 1,
		title: 'Battle of Maeri Fortress',
		when: '647 October',
		year: 647,
		month: 10,
		scale: 2,
		attackers: ['baekje'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Baekje vs. Silla.',
		summary: 'Baekje’s Uijik raids Silla’s western border while Goguryeo ties up Tang in the north.',
		beats: ['First clash of the coalition era', 'Kim Yushin launches rapid counter-ambush', 'Baekje army routed'],
		commanders: [
			{ name: 'Uijik', side: 'baekje' },
			{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' }
		],
		numbers: []
	},
	{
		id: 'jade-648',
		war: 'go-baek',
		n: 2,
		title: 'Second Battle of Jade Gate Valley',
		when: '648 March',
		year: 648,
		month: 3,
		scale: 4,
		attackers: ['silla'],
		defenders: ['baekje'],
		victor: ['silla'],
		matchup: 'Silla vs. Baekje.',
		summary: 'Kim Yushin comes back to Jade Gate Valley and breaks Baekje’s hold on the western road.',
		beats: ['The same valley, twelve years later', 'Silla takes the throat', 'A dozen Baekje forts fall after it'],
		commanders: [{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' }],
		numbers: [{ side: 'silla', count: '12 forts', countKo: '성 12' }]
	},
	{
		id: 'dosal',
		war: 'go-baek',
		n: 3,
		title: 'Battle of Dosal Fortress',
		when: '649 August',
		year: 649,
		month: 8,
		scale: 3,
		attackers: ['baekje'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Baekje vs. Silla.',
		summary: 'Baekje’s Unsang invades Silla and quickly seizes seven border castles.',
		beats: [
			'Kim Yushin intercepts Baekje main force',
			'Grueling three-day open-field slugfest',
			'Unsang captured and Baekje army shattered'
		],
		commanders: [
			{ name: 'Unsang', side: 'baekje', personId: 'unsang' },
			{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' }
		],
		numbers: [{ side: 'baekje', count: '7 castles taken, then lost' }]
	},
	{
		id: 'northern-33',
		war: 'go-baek',
		n: 4,
		title: 'Siege of 33 Northern Fortresses',
		when: '655 January',
		year: 655,
		month: 1,
		scale: 5,
		attackers: ['goguryeo', 'baekje', 'malgal'],
		defenders: ['silla'],
		victor: ['goguryeo', 'baekje', 'malgal'],
		matchup: 'Goguryeo, Baekje & Malgal vs. Silla.',
		summary: 'Yeon Gesomun forms a three-way coalition to blitz Silla’s northern frontier.',
		beats: [
			'33 Silla fortresses fall in a single campaign',
			'Silla pushed to the brink of collapse',
			'Forces King Muyeol to form Silla–Tang alliance'
		],
		commanders: [{ name: 'Yeon Gesomun', side: 'goguryeo', personId: 'gesomun' }],
		numbers: [{ side: 'silla', count: '33 fortresses', countKo: '성 33' }]
	},
	{
		id: 'josan',
		war: 'go-baek',
		n: 5,
		title: 'Battle of Josan',
		when: '659 April',
		year: 659,
		month: 4,
		scale: 2,
		attackers: ['silla'],
		defenders: ['baekje'],
		victor: null,
		matchup: 'Silla vs. Baekje.',
		summary: 'Kim Yushin clashes with Baekje border guards along the western frontier.',
		beats: ['Sharp preliminary border skirmish', 'Tests Baekje defensive readiness', 'Final spark before the full-scale alliance invasion'],
		commanders: [{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' }],
		numbers: []
	},
	{
		id: 'gibeolpo-660',
		war: 'alliance',
		n: 1,
		title: 'Battle of Gibeolpo (Geum River Mouth)',
		when: '660 July',
		year: 660,
		month: 7,
		scale: 4,
		attackers: ['tang'],
		defenders: ['baekje'],
		victor: ['tang'],
		matchup: 'Tang China vs. Baekje.',
		summary: 'The Red Fowl crosses the Yellow Sea and lands 130,000 men at Final Ford.',
		beats: ['First clash of the alliance war', 'The landing comes in through the mud', 'Baekje’s coast is broken'],
		commanders: [{ name: 'Red Fowl', side: 'tang', personId: 'sudingfang' }],
		numbers: [{ side: 'tang', count: '130,000', countKo: '13만' }]
	},
	{
		id: 'hwangsanbeol',
		war: 'alliance',
		n: 2,
		title: 'Battle of Hwangsanbeol',
		when: '660 July',
		year: 660,
		month: 7,
		scale: 5,
		attackers: ['silla'],
		defenders: ['baekje'],
		victor: ['silla'],
		matchup: 'Silla vs. Baekje.',
		summary: 'Baekje’s Gyebek executes his own family and leads 5,000 suicide-pact men against Kim Yushin’s 50,000.',
		beats: ['First 4 clashes defended', 'Gwanchang sacrifices himself', 'Victory on 5th clash'],
		commanders: [
			{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' },
			{ name: 'Kim Pumil', side: 'silla', personId: 'pumil' },
			{ name: 'Gwanchang', side: 'silla', personId: 'gwanchang' },
			{ name: 'Gyebek', side: 'baekje', personId: 'gyebek' }
		],
		numbers: [
			{ side: 'baekje', count: '5,000', countKo: '5천' },
			{ side: 'silla', count: '50,000', countKo: '5만' }
		]
	},
	{
		id: 'sasu',
		war: 'alliance',
		n: 3,
		title: 'Battle of Sasu River',
		when: '662 February',
		year: 662,
		month: 2,
		scale: 5,
		attackers: ['tang'],
		defenders: ['goguryeo'],
		victor: ['goguryeo'],
		matchup: 'Tang China vs. Goguryeo.',
		summary: 'The White Tiger drives a column into the Snake River. Yeon Gesomun kills him there with all thirteen sons.',
		beats: [
			'Yeon Gesomun springs the ambush',
			'The White Tiger and his thirteen sons die',
			'The Red Fowl, snowed in outside Pyongyang, withdraws'
		],
		commanders: [
			{ name: 'White Tiger', side: 'tang', personId: 'pangxiaotai' },
			{ name: 'Yeon Gesomun', side: 'goguryeo', personId: 'gesomun' }
		],
		numbers: [{ side: 'tang', count: '13 sons', countKo: '아들 13' }]
	},
	{
		id: 'baekgang',
		war: 'alliance',
		n: 4,
		title: 'Battle of Baekgang River',
		when: '663 August',
		year: 663,
		month: 8,
		scale: 5,
		attackers: ['yamato', 'baekje-rebels'],
		defenders: ['silla', 'tang'],
		victor: ['silla', 'tang'],
		matchup: 'Yamato & the Baekje Restoration Army vs. Silla–Tang.',
		summary:
			'The Black Tortoise anchors 170 ships in the White River mouth. Four hundred eastern ships burn. The restoration ends.',
		beats: [
			'Abe no Hirafu and Echi no Takutsu come up the river',
			'The Black Tortoise holds the mouth and burns the fleet',
			'Sangji and Sangya break. The restoration is over'
		],
		commanders: [
			{ name: 'Echi no Takutsu', side: 'yamato', personId: 'takutsu' },
			{ name: 'Abe no Hirafu', side: 'yamato', personId: 'abe' },
			{ name: 'Hukchi Sangji', side: 'baekje-rebels', personId: 'sangji' },
			{ name: 'Satek Sangya', side: 'baekje-rebels', personId: 'sateksangya' },
			{ name: 'Black Tortoise', side: 'tang', personId: 'liurengui' }
		],
		numbers: [
			{ side: 'yamato', count: '40,000 · 400 ships', countKo: '4만 · 배 400' },
			{ side: 'tang', count: '7,000 · 170 ships', countKo: '7천 · 배 170' }
		]
	},
	{
		id: 'pyongyang',
		war: 'alliance',
		n: 5,
		title: 'Second Siege of Pyongyang',
		when: '668 June–October',
		whenKo: '668년 6월–10월',
		year: 668,
		month: 6,
		scale: 5,
		attackers: ['silla', 'tang'],
		defenders: ['goguryeo'],
		victor: ['silla', 'tang'],
		matchup: 'Silla–Tang Alliance vs. Goguryeo.',
		summary:
			'The Blue Dragon, Xue Rengui, and the Black Tortoise sit down around Pyongyang. Yushin comes up from the south. Namgun holds the wall until it opens.',
		beats: [
			'Yeon Namsaeng, already gone over, shows the roads',
			'Yushin rides north with the Silla column',
			'Namgun holds. A monk opens the gate'
		],
		commanders: [
			{ name: 'Blue Dragon', side: 'tang', personId: 'lishiji' },
			{ name: 'Xue Rengui', side: 'tang', personId: 'xuerengui' },
			{ name: 'Black Tortoise', side: 'tang', personId: 'liurengui' },
			{ name: 'Kim Yushin', side: 'silla', personId: 'yushin' },
			{ name: 'Yeon Namgun', side: 'goguryeo', personId: 'namgun' }
		],
		numbers: []
	},
	{
		id: 'ogol',
		war: 'silla-tang',
		n: 1,
		title: 'Raid on Ogol Fortress',
		when: '670 Spring',
		whenKo: '670년 봄',
		year: 670,
		month: 3,
		scale: 3,
		attackers: ['silla', 'goguryeo-rebels'],
		defenders: ['tang'],
		victor: ['silla', 'goguryeo-rebels'],
		matchup: 'Silla & the Goryeo Royal Legion vs. Tang.',
		summary: 'Seol Oyu and Go Yunmu take 20,000 across the Amnok and hit the Tang border.',
		beats: [
			'First clash of the Silla–Tang War',
			'The legion crosses with Silla',
			'Tang–Malgal border troops are beaten'
		],
		commanders: [
			{ name: 'Seol Oyu', side: 'silla' },
			{ name: 'Go Yunmu', side: 'goguryeo-rebels', personId: 'goyunmu' }
		],
		numbers: [{ side: 'silla', count: '20,000', countKo: '2만' }]
	},
	{
		id: 'seokmun',
		war: 'silla-tang',
		n: 2,
		title: 'Battle of Seokmun',
		when: '672 August',
		year: 672,
		month: 8,
		scale: 4,
		attackers: ['tang'],
		defenders: ['silla', 'goguryeo-rebels'],
		victor: ['tang'],
		matchup: 'Tang vs. Silla & the Goryeo Royal Legion.',
		summary: 'Gao Kan ambushes the Silla column under Kim Wonsul at Stone Gate. Yushin is not on the field.',
		beats: [
			'Silla commanders die in the rout',
			'Kim Wonsul gets out alive',
			'His father asks the king to have him killed'
		],
		commanders: [
			{ name: 'Gao Kan', side: 'tang' },
			{ name: 'Kim Wonsul', side: 'silla', personId: 'wonsul' }
		],
		numbers: []
	},
	{
		id: 'adal',
		war: 'silla-tang',
		n: 3,
		title: 'Battle of Adal Fortress',
		when: '675 Spring',
		whenKo: '675년 봄',
		year: 675,
		month: 3,
		scale: 2,
		attackers: ['tang', 'malgal'],
		defenders: ['silla'],
		victor: null,
		matchup: 'Tang–Malgal Forces vs. Silla.',
		summary: 'Malgal raiders launch a surprise assault on a depleted Silla frontier fortress.',
		beats: ['Sona charges out solo to defend the gates', 'Fights alone for 10 hours', 'Dies standing up, bristling with arrows like a hedgehog'],
		commanders: [{ name: 'Sona', side: 'silla', personId: 'sona' }],
		numbers: []
	},
	{
		id: 'maeso',
		war: 'silla-tang',
		n: 4,
		title: 'Battle of Maeso Fortress',
		when: '675 September',
		year: 675,
		month: 9,
		scale: 5,
		attackers: ['tang'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Tang China vs. Silla.',
		summary: 'Xue Rengui comes south for the last time. Silla takes the horses.',
		beats: [
			'Wonsul fights the field without his name',
			'Silla breaks the vanguard',
			'Thirty thousand Tang horses are taken'
		],
		commanders: [
			{ name: 'Xue Rengui', side: 'tang', personId: 'xuerengui' },
			{ name: 'Kim Wonsul', side: 'silla', personId: 'wonsul' }
		],
		numbers: [{ side: 'tang', count: '30,000 horses', countKo: '말 3만 필' }]
	},
	{
		id: 'gibeolpo-676',
		war: 'silla-tang',
		n: 5,
		title: 'Battle of Gibeolpo (Geum River Estuary)',
		when: '676 November',
		year: 676,
		month: 11,
		scale: 5,
		attackers: ['tang'],
		defenders: ['silla'],
		victor: ['silla'],
		matchup: 'Tang China vs. Silla.',
		summary: 'Xue Rengui brings a fleet into Final Ford. Sideuk sinks twenty-two ships and the West leaves the river.',
		beats: ['Sideuk meets the fleet in the estuary', 'Twenty-two Tang ships burn', 'The West gives up the peninsula'],
		commanders: [
			{ name: 'Xue Rengui', side: 'tang', personId: 'xuerengui' },
			{ name: 'Sideuk', side: 'silla' }
		],
		numbers: [{ side: 'tang', count: '22 ships', countKo: '배 22' }]
	}
];

const WAR_BY_ID = new Map(WARS.map((war) => [war.id, war]));

export function warOf(id: WarId): War {
	const war = WAR_BY_ID.get(id);
	if (!war) throw new Error(`unknown war ${id}`);
	return war;
}

const SIDE_SHORT: Record<SideId, string> = {
	silla: 'Silla',
	baekje: 'Baekje',
	goguryeo: 'Goguryeo',
	tang: 'Tang',
	yamato: 'Yamato',
	malgal: 'Malgal',
	'baekje-rebels': 'Baekje Restoration Army',
	'goguryeo-rebels': 'Goryeo Royal Legion'
};

export function sideLabel(id: SideId, lang: 'en' | 'ko' = 'en'): string {
	if (lang === 'ko') return SIDE_KO[id];
	return SIDE_SHORT[id];
}

export function victorLabel(battle: Battle): string {
	if (!battle.victor?.length) return 'Unsettled';
	return battle.victor.map((s) => sideLabel(s)).join(' & ');
}

export function involves(battle: Battle, side: SideId): boolean {
	return battle.attackers.includes(side) || battle.defenders.includes(side) || battle.victor?.includes(side) === true;
}

const HAY = (battle: Battle) =>
	[
		battle.title,
		battle.when,
		battle.matchup,
		battle.summary,
		...battle.beats,
		...battle.commanders.map((c) => c.name),
		warOf(battle.war).title
	]
		.join(' ')
		.toLowerCase();

export function filterBattles(opts: { war?: WarId | 'all'; side?: SideId | 'all'; q?: string }): Battle[] {
	const q = opts.q?.trim().toLowerCase() ?? '';
	return BATTLES.filter((battle) => {
		if (opts.war && opts.war !== 'all' && battle.war !== opts.war) return false;
		if (opts.side && opts.side !== 'all' && !involves(battle, opts.side)) return false;
		if (q && !HAY(battle).includes(q)) return false;
		return true;
	});
}

export type EventSection = { key: string; title: string; years: string; battles: Battle[] };

/** Category keeps each war together, in the record’s own order. Chronological is one dated list. */
export function eventSections(
	battles: Battle[],
	sort: 'category' | 'year'
): EventSection[] {
	if (sort === 'year') {
		const ordered = [...battles].sort((a, b) => a.year - b.year || a.month - b.month || a.n - b.n);
		return ordered.length ? [{ key: 'year', title: 'Chronological', years: '', battles: ordered }] : [];
	}
	return WARS.map((war) => ({
		key: war.id,
		title: `Phase ${war.phase}: ${war.title}`,
		years: war.years,
		battles: battles.filter((battle) => battle.war === war.id).sort((a, b) => a.n - b.n)
	})).filter((section) => section.battles.length > 0);
}

export type TextRun = { text: string; href?: string; personId?: string };

function personFromHref(href: string | undefined): string | undefined {
	if (!href) return undefined;
	const id = href.split('id=')[1];
	if (!id || id.startsWith('nation-') || id.startsWith('event') || id === 'mohe') return undefined;
	return id;
}

const LINK_TOKENS: { text: string; href: string }[] = [
	{ text: 'Silla–Tang Alliance', href: '/wiki?type=event&sub=alliance' },
	{ text: 'Silla–Tang', href: '/wiki?type=event&sub=silla-tang' },
	{ text: 'Queen Sunduk', href: '/wiki?id=sunduk' },
	{ text: 'Kim Pumsuk', href: '/wiki?id=pumsuk' },
	{ text: 'Kim Chunchu', href: '/wiki?id=chunchu' },
	{ text: 'Kim Yushin', href: '/wiki?id=yushin' },
	{ text: 'King Muyeol', href: '/wiki?id=chunchu' },
	{ text: 'Yeon Gesomun', href: '/wiki?id=gesomun' },
	{ text: 'Emperor Taizong', href: '/wiki?id=taizong' },
	{ text: 'The Guardian', href: '/wiki?id=yangmanchun' },
	{ text: 'Go Yunsu', href: '/wiki?id=goyeonsu' },
	{ text: 'Su Dingfang', href: '/wiki?id=sudingfang' },
	{ text: 'Pang Xiaotai', href: '/wiki?id=pangxiaotai' },
	{ text: 'Xue Rengui', href: '/wiki?id=xuerengui' },
	{ text: 'Kim Wonsul', href: '/wiki?id=wonsul' },
	{ text: 'Kim Pumil', href: '/wiki?id=pumil' },
	{ text: 'Li Shiji', href: '/wiki?id=lishiji' },
	{ text: 'Yunchung', href: '/wiki?id=yunchung' },
	{ text: 'Bidam', href: '/wiki?id=bidam' },
	{ text: 'Go Yunmu', href: '/wiki?id=goyunmu' },
	{ text: 'Hukchi Sangji', href: '/wiki?id=sangji' },
	{ text: 'Satek Sangya', href: '/wiki?id=sateksangya' },
	{ text: 'Abe no Hirafu', href: '/wiki?id=abe' },
	{ text: 'Echi no Takutsu', href: '/wiki?id=takutsu' },
	{ text: 'Black Tortoise', href: '/wiki?id=liurengui' },
	{ text: 'Blue Dragon', href: '/wiki?id=lishiji' },
	{ text: 'White Tiger', href: '/wiki?id=pangxiaotai' },
	{ text: 'Red Fowl', href: '/wiki?id=sudingfang' },
	{ text: 'Black Dragon', href: '/wiki?id=zhangsunwuji' },
	{ text: 'Red Dragon', href: '/wiki?id=ashinasheer' },
	{ text: 'Baekje Restoration Army', href: '/wiki?id=restorationarmy' },
	{ text: 'Goryeo Royal Legion', href: '/wiki?id=goryeolegion' },
	{ text: 'Tang China', href: '/wiki?id=nation-tang' },
	{ text: 'Yamato Japan', href: '/wiki?id=nation-yamato' },
	{ text: 'Goguryeo Rebels', href: '/wiki?id=goryeolegion' },
	{ text: 'Baekje Rebels', href: '/wiki?id=restorationarmy' },
	{ text: 'Goguryeo', href: '/wiki?id=nation-goguryeo' },
	{ text: 'Baekje', href: '/wiki?id=nation-baekje' },
	{ text: 'Silla', href: '/wiki?id=nation-silla' },
	{ text: 'Malgal', href: '/wiki?id=mohe' },
	{ text: 'Yamato', href: '/wiki?id=nation-yamato' },
	{ text: 'Tang', href: '/wiki?id=nation-tang' },
	{ text: 'Alchun', href: '/wiki?id=alchun' },
	{ text: 'Gyebek', href: '/wiki?id=gyebek' },
	{ text: 'Gwanchang', href: '/wiki?id=gwanchang' },
	{ text: 'Unsang', href: '/wiki?id=unsang' },
	{ text: 'Sona', href: '/wiki?id=sona' },
	{ text: 'Wonsul', href: '/wiki?id=wonsul' }
].sort((a, b) => b.text.length - a.text.length);

function boundary(text: string, index: number): boolean {
	if (index === 0) return true;
	return !/[\p{L}\p{N}]/u.test(text[index - 1] ?? '');
}

/** Split prose so nation and character names become wiki links. */
export function linkRuns(text: string): TextRun[] {
	const runs: TextRun[] = [];
	let i = 0;
	let plain = '';
	const flush = () => {
		if (!plain) return;
		runs.push({ text: plain });
		plain = '';
	};
	while (i < text.length) {
		const hit = boundary(text, i) ? LINK_TOKENS.find((token) => text.startsWith(token.text, i)) : undefined;
		if (!hit) {
			plain += text[i];
			i += 1;
			continue;
		}
		flush();
		runs.push({ text: hit.text, href: hit.href, personId: personFromHref(hit.href) });
		i += hit.text.length;
	}
	flush();
	return runs;
}

/** Light prefix, heavy place, native line, and the episodes that stage it. */
export function battleFace(battle: Battle): {
	prefix: string;
	prefixKo: string;
	place: string;
	placeKo?: string;
	episodes: { title: string; ko: string }[];
} {
	const parts = eventNameParts(battle.title);
	const face = PLACE_FACE[battle.id];
	return {
		prefix: parts.prefix,
		prefixKo: prefixKoOf(parts.prefix),
		place: face?.en ?? parts.place,
		placeKo: face?.ko,
		episodes: EPISODES[battle.id] ?? []
	};
}

/** “Siege of” stays light. The place is the name. */
export function eventNameParts(title: string): { prefix: string; place: string } {
	const led = title.match(/^(.*?\b(?:of|at|on)\s+)(.+)$/i);
	if (led) return { prefix: led[1].trim(), place: led[2].trim() };
	const ordinal = title.match(/^(First|Second|Third)\s+(.+)$/);
	if (ordinal) return { prefix: ordinal[1], place: ordinal[2] };
	return { prefix: '', place: title };
}

const PLACE_IDS: Record<string, string> = {
	yeogeun: 'jade_gate_valley',
	'jade-648': 'jade_gate_valley',
	daeya: 'daeya',
	danghang: 'danghang',
	gaemo: 'gaemo',
	bisa: 'bisa',
	yodong: 'yodong',
	ansi: 'ansi',
	hwangsanbeol: 'hwangsan',
	sasu: 'sasu',
	baekgang: 'baekgang',
	pyongyang: 'pyongyang'
};

/** English gloss over the native name, only where the chronicle already translated the place. */
const PLACE_FACE: Record<string, { en: string; ko: string; thumb?: string }> = {
	yeogeun: { en: 'Jade Gate Valley', ko: '옥문곡', thumb: '/pl_jade_gate_valley.png' },
	'jade-648': { en: 'Jade Gate Valley', ko: '옥문곡', thumb: '/pl_jade_gate_valley.png' },
	dosal: { en: 'Dosal', ko: '도살' },
	daeya: { en: 'Daeya', ko: '대야성', thumb: '/pl_daeya_fortress.png' },
	danghang: { en: 'Danghang', ko: '당항성' },
	gaemo: { en: 'Gemo', ko: '개모성' },
	bisa: { en: 'Bisa', ko: '비사성' },
	yodong: { en: 'Yodong', ko: '요동성', thumb: '/pl_yodong_fortress.png' },
	jupil: { en: 'Stallion Mountain', ko: '주필산' },
	ansi: { en: 'Ansi', ko: '안시성', thumb: '/pl_ansi.png' },
	hwangsanbeol: { en: 'Yellow Mountain', ko: '황산벌', thumb: '/pl_yellow_mountain.png' },
	sasu: { en: 'Snake River', ko: '사수' },
	baekgang: { en: 'White River', ko: '백강', thumb: '/pl_white_river.png' },
	pyongyang: { en: 'Pyongyang', ko: '평양성' },
	seokmun: { en: 'Stone Gate', ko: '석문', thumb: '/pl_stone_gate.png' },
	maeso: { en: 'Maeso', ko: '매소성' },
	'gibeolpo-660': { en: 'Final Ford', ko: '기벌포' },
	'gibeolpo-676': { en: 'Final Ford', ko: '기벌포' }
};

/** Episodes that actually stage the clash. Titles match `story.json`. */
const EPISODES: Record<string, { title: string; ko: string }[]> = {
	yeogeun: [{ title: 'Jade Gate Valley', ko: '옥문곡' }],
	daeya: [{ title: 'Jukjuk', ko: '죽죽' }],
	yodong: [{ title: 'Yodong', ko: '요동성' }],
	jupil: [{ title: 'Stallion Mountain', ko: '주필산' }],
	ansi: [{ title: 'Lord of Ansi', ko: '안시성주' }],
	hwangsanbeol: [{ title: 'Hwangsan Field', ko: '황산벌 전투' }],
	sasu: [{ title: 'Snake River', ko: '사수 전투' }],
	baekgang: [{ title: 'White River', ko: '백강' }],
	pyongyang: [{ title: 'Yeon Namsan', ko: '연남산' }],
	seokmun: [{ title: 'Stone Gate', ko: '석문' }],
	maeso: [{ title: 'Maeso', ko: '매소성' }],
	'gibeolpo-676': [{ title: 'Gibulpo', ko: '기벌포' }]
};

function prefixKoOf(prefix: string): string {
	if (/second battle/i.test(prefix)) return '2차 전투';
	if (/second siege/i.test(prefix)) return '2차 공성';
	if (/first/i.test(prefix)) return '1차';
	if (/siege/i.test(prefix)) return '공성';
	if (/ambush/i.test(prefix)) return '매복';
	if (/raid/i.test(prefix)) return '습격';
	if (/battle/i.test(prefix)) return '전투';
	return '';
}

function markOf(battle: Battle): NonNullable<Person['event']>['mark'] {
	if (battle.id === 'baekgang' || battle.id.startsWith('gibeolpo')) return 'naval';
	if (/^ambush/i.test(battle.title)) return 'ambush';
	if (/^raid/i.test(battle.title)) return 'raid';
	if (/^siege/i.test(battle.title)) return 'siege';
	return 'field';
}

function sideKingdom(id: SideId): Person['kingdom'] {
	if (id === 'baekje-rebels') return 'baekje';
	if (id === 'goguryeo-rebels') return 'goguryeo';
	if (id === 'malgal') return 'other';
	return id;
}

const SIDE_KO: Record<SideId, string> = {
	silla: '신라',
	baekje: '백제',
	goguryeo: '고구려',
	tang: '당',
	yamato: '왜',
	malgal: '말갈',
	'baekje-rebels': '백제 부흥군',
	'goguryeo-rebels': '고려 왕실군'
};

function nationsOf(ids: SideId[]): NonNullable<Person['event']>['nations'] {
	const seen = new Set<string>();
	const out: NonNullable<Person['event']>['nations'] = [];
	for (const id of ids) {
		const meta = SIDES[id];
		const key = `${sideKingdom(id)}:${meta.label}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({
			kingdom: sideKingdom(id),
			label: sideLabel(id),
			labelKo: SIDE_KO[id],
			wikiId: meta.wikiId
		});
	}
	return out;
}

function sideChips(
	ids: SideId[],
	battle: Battle
): NonNullable<Person['event']>['attackers'] {
	return ids.map((id) => {
		const meta = SIDES[id];
		const lead = battle.commanders.find((c) => c.side === id);
		return {
			side: id,
			kingdom: sideKingdom(id),
			label: sideLabel(id),
			labelKo: SIDE_KO[id],
			wikiId: meta.wikiId,
			won: battle.victor?.includes(id) === true,
			lead: lead ? { name: lead.name, personId: lead.personId } : undefined
		};
	});
}

function battlePerson(battle: Battle): Person {
	const parts = eventNameParts(battle.title);
	const face = PLACE_FACE[battle.id];
	const place = face?.en ?? parts.place;
	const home = sideKingdom(battle.defenders[0] ?? battle.attackers[0] ?? 'silla');
	return {
		id: `event-${battle.id}`,
		name: face ? `${parts.prefix ? parts.prefix + ' ' : ''}${place}`.trim() : battle.title,
		korean: face?.ko,
		entity: 'event',
		kingdom: home,
		title: battle.when,
		tagline: battle.summary,
		arc: battle.beats.join(' '),
		born: battle.year,
		aliases: [battle.title, parts.place, place, face?.ko ?? '', ...battle.commanders.map((c) => c.name)].filter(Boolean),
		event: {
			kind: 'battle',
			prefix: parts.prefix,
			place,
			prefixKo: prefixKoOf(parts.prefix),
			placeKo: face?.ko,
			war: battle.war,
			when: battle.when,
			whenKo: whenLabel(battle, 'ko'),
			scale: battle.scale,
			placeId: PLACE_IDS[battle.id],
			thumb: face?.thumb,
			mark: markOf(battle),
			nations: nationsOf([...battle.attackers, ...battle.defenders]),
			attackers: sideChips(battle.attackers, battle),
			defenders: sideChips(battle.defenders, battle),
			episodes: EPISODES[battle.id],
			numbers: battle.numbers,
			commanders: battle.commanders
		}
	};
}

function commandersOf(battles: Battle[]): NonNullable<Person['event']>['commanders'] {
	const seen = new Set<string>();
	const out: NonNullable<Person['event']>['commanders'] = [];
	const ranked = [...battles.flatMap((b) => b.commanders)].sort((a, b) => (a.personId ? 0 : 1) - (b.personId ? 0 : 1));
	for (const commander of ranked) {
		const key = commander.personId ?? commander.name;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(commander);
		if (out.length >= 8) break;
	}
	return out;
}

function phasePerson(war: War): Person {
	const battles = BATTLES.filter((b) => b.war === war.id);
	const years = battles.map((b) => b.year);
	return {
		id: `event-${war.id}`,
		name: war.title,
		korean: war.ko,
		entity: 'event',
		kingdom: sideKingdom(battles[0]?.defenders[0] ?? battles[0]?.attackers[0] ?? 'silla'),
		title: `Phase ${war.phase}`,
		tagline: war.years,
		born: years.length ? Math.min(...years) : undefined,
		died: years.length ? Math.max(...years) : undefined,
		aliases: [war.title, war.ko, `Phase ${war.phase}`],
		event: {
			kind: 'phase',
			prefix: `Phase ${war.phase}`,
			place: war.title,
			prefixKo: `${war.phase}단계`,
			placeKo: war.ko,
			war: war.id,
			when: war.years,
			nations: nationsOf(battles.flatMap((b) => [...b.attackers, ...b.defenders])),
			commanders: commandersOf(battles)
		}
	};
}

const BATTLE_BY_ID = new Map(BATTLES.map((battle) => [battle.id, battle]));

const KO_MONTH = ['', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

/** English date, or the Korean month. Ranges use `whenKo`. */
export function whenLabel(battle: Battle, lang: 'en' | 'ko'): string {
	if (lang === 'en') return battle.when;
	if (battle.whenKo) return battle.whenKo;
	const month = KO_MONTH[battle.month];
	return month ? `${battle.year}년 ${month}` : String(battle.year);
}

/** Phase cards first, then year, month, and the record’s own order. */
export function compareEventProfiles(
	a: { id: string; born?: number; event?: { kind?: string } },
	b: { id: string; born?: number; event?: { kind?: string } }
): number {
	const aPhase = a.event?.kind !== 'battle';
	const bPhase = b.event?.kind !== 'battle';
	if (aPhase !== bPhase) return aPhase ? -1 : 1;
	const ba = BATTLE_BY_ID.get(a.id.replace(/^event-/, ''));
	const bb = BATTLE_BY_ID.get(b.id.replace(/^event-/, ''));
	return (
		(ba?.year ?? a.born ?? 0) - (bb?.year ?? b.born ?? 0) ||
		(ba?.month ?? 0) - (bb?.month ?? 0) ||
		(ba?.n ?? 0) - (bb?.n ?? 0)
	);
}

const fiveSides = nationsOf(BATTLES.flatMap((b) => [...b.attackers, ...b.defenders]));

/** Wiki shelf: the five phases as one profile, then each front with its battles. */
export function eventShelf(
	entries: Person[],
	ko: boolean
): { key: string; title: string; subtitle: string; items: Person[] }[] {
	const out: { key: string; title: string; subtitle: string; items: Person[] }[] = [];
	const umbrella = entries.filter((p) => p.event?.kind === 'phases');
	if (umbrella.length) {
		out.push({
			key: 'five',
			title: ko ? '다섯 단계' : 'The Five Phases',
			subtitle: '632–676',
			items: umbrella
		});
	}
	for (const war of WARS) {
		const items = entries.filter((p) => p.event?.war === war.id);
		items.sort(compareEventProfiles);
		if (!items.length) continue;
		out.push({
			key: war.id,
			title: ko ? `${war.phase}단계 · ${war.ko}` : `Phase ${war.phase} · ${war.title}`,
			subtitle: war.years,
			items
		});
	}
	return out;
}

/** One profile per battle, one per phase, and the war as five phases. */
export const EVENT_PROFILES: Person[] = [
	{
		id: 'event-five-phases',
		name: 'The Five Phases',
		korean: '다섯 단계',
		entity: 'event',
		kingdom: 'silla',
		title: 'The war, told as five fronts',
		tagline: '632–676',
		born: 632,
		died: 676,
		aliases: ['The Five Phases', '다섯 단계', '오단계'],
		event: {
			kind: 'phases',
			prefix: 'The',
			place: 'Five Phases',
			prefixKo: '',
			placeKo: '다섯 단계',
			when: '632–676',
			nations: fiveSides,
			commanders: commandersOf(BATTLES).slice(0, 6)
		}
	},
	...WARS.map(phasePerson),
	...BATTLES.map(battlePerson)
];
