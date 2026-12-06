/**
 * Ring-pommel blades of the chronicle — each sword is a wiki profile (entity: 'sword')
 * linked to the character(s) who wield it. Only explicitly named blades from the
 * chronicle appear here; generic `blade:` prose on minor characters stays on person records.
 *
 * Stills: blade body is always `SWORD_BLADE_REF` (`/sw_bidam.png`). Handle:blade is 1:3.
 * `swordImage` (`/sword_*.png`) is the small pommel motif only — never a mid-blade tsuba.
 * Xue’s fangtian ji and wooden mokgeom are the exceptions.
 */

import type { LifeEvent, Person } from '$lib/people';

/** Full-blade DNA for GenerateImage — length, edge, grip, collar. Pommel motif from `swordImage`. */
export const SWORD_BLADE_REF = '/sw_bidam.png';

/**
 * Anatomy measured off `sw_bidam.png`. Bake into every still that shows steel.
 * Handle (ring + grip + collars) ≈ 1/4 of total; blade ≈ 3/4. Always 1:3.
 */
export const SWORD_STILL_ANATOMY =
	'Copy attached sw_bidam.png. The ONLY circle on the sword is the small hollow RING at the pommel. When the blade hangs down: RING is UP (heel of the fist, little-finger side) → short gold band → palm-length diamond GRIP (one fist, not two-handed) → thin gold BAND (a collar, never a round tsuba, never a second ring) → long steel BLADE down toward the ankle → point. Handle:blade = 1:3 locked (handle = one quarter of the whole; blade = three quarters). Hip scale: hilt at hip, tip near ankle — never taller than the person, never a polearm. NEVER put the ring between the hand and the steel. NEVER point a giant blade at the camera as a graphic. sword_*.png is a pommel ECU only.';

export interface SwordDef {
	id: string;
	name: string;
	korean?: string;
	hanja?: string;
	/** Person ids — most recent / primary wielder first. */
	owners: string[];
	kingdom: Person['kingdom'];
	swordImage?: string;
	/** The plate under the name, when the weapon is not a ring-pommel blade. */
	title?: string;
	/** Mirrors the wielder’s `blade` line when singular; lineage blades use shared copy. */
	tagline: string;
	arc?: string;
	events?: LifeEvent[];
	aliases?: string[];
}

export const SWORD_DEFS: SwordDef[] = [
	{
		id: 'sword-fish',
		name: 'Fish sword',
		korean: '어검',
		owners: ['yushin', 'seohyeon', 'muryuk'],
		kingdom: 'silla',
		swordImage: '/sword_fish.png',
		tagline: 'Ring-pommel fish sword — Gaya fish on the pommel, Silla blue in the fuller.',
		arc: 'Gumgwan Gaya’s ring-pommel — fish on the pommel, blue in the fuller. Kim Muryuk traded a kingdom so the line could keep it; Kim Seohyun made the surrender a household; Kim Yushin made it the Sword of Silla. Three generations, one blade.',
		aliases: ['Fish sword', '어검', 'Sword of Silla']
	},
	{
		id: 'sword-chunchu',
		name: 'Imugi court sword',
		korean: '이무기검',
		owners: ['chunchu'],
		kingdom: 'silla',
		swordImage: '/sword_dragon.png',
		tagline: 'Ring-pommel court sword — imugi coiled on the grip; drawn rarely, remembered always.',
		arc: 'Kim Chunchu’s court sword — an imugi on the grip, not a finished dragon. The same dragon-steel illustration as Munmu’s sea-dragon sword; a different blade. Drawn rarely, remembered always.',
		aliases: ['Imugi court sword', '이무기검']
	},
	{
		id: 'sword-munmu',
		name: 'Sea-dragon sword',
		korean: '해룡검',
		hanja: '海龍劍',
		owners: ['munmu'],
		kingdom: 'silla',
		swordImage: '/sword_dragon.png',
		tagline: 'Ring-pommel sea-dragon sword — forged for a king who asked to become a dragon in the strait.',
		arc: 'Munmu’s 해룡검 — the chronicle’s dragon sword (용검). Not Yushin’s fish, not Tang’s Blue Dragon banner, not a Goguryeo crow. Forged for the king who asked to become a dragon in the East Sea strait.',
		aliases: ['Sea-dragon sword', '해룡검', '海龍劍', 'Dragon Sword', '용검', 'dragon sword']
	},
	{
		id: 'sword-gesomun',
		name: 'Eastern Crow Blade',
		korean: '동방 오도',
		hanja: '東方烏刀',
		owners: ['gesomun'],
		kingdom: 'goguryeo',
		swordImage: '/sword_crow.png',
		tagline: 'Ring-pommel Eastern Crow Blade — three-legged crow on the stamp; the march sword of the Eastern Commander.',
		arc: 'Yeon Gesomun’s own blade from the eastern marches — 동방 오도, the first of the four cardinal crow blades. He wears it into the banquet of 642; after the massacre it stays first on the spine, beside the Grand Commander Blade he takes from his uncle.',
		events: [
			{ year: 634, label: 'Worn as Eastern Commander (대가) of the eastern marches.' },
			{ year: 642, label: 'Carried into Yeon’s Banquet; remains his first sword after he takes the Grand Commander Blade.' }
		],
		aliases: ['Eastern Crow Blade', '동방 오도', '東方烏刀', 'Eastern Crow Sword', 'Eastern crow sword']
	},
	{
		id: 'sword-gusesa',
		name: 'Grand Commander Blade',
		korean: '막리지검',
		hanja: '莫離支劍',
		owners: ['gesomun', 'gusesa'],
		kingdom: 'goguryeo',
		swordImage: '/sword_crow.png',
		tagline: 'Ring-pommel Grand Commander Blade — haetae carved beneath the crow stamp; the 막리지검 of the Summit’s first chair.',
		arc: 'Yeon Gusesa’s 막리지검 — haetae beneath the three-legged crow, the Grand Commander’s sword, not a sixth “five blades” kit. Taken at the banquet of 642; Gesomun wears it thereafter as the office-blade of the new Supreme Commander (대막리지).',
		events: [{ year: 642, label: 'Taken by Yeon Gesomun from Grand Commander Yeon Gusesa.' }],
		aliases: [
			'Grand Commander Blade',
			'막리지검',
			'莫離支劍',
			'Central crow sword',
			'중앙 오검'
		]
	},
	{
		id: 'sword-northcmd',
		name: 'Northern Crow Blade',
		korean: '북방 오도',
		hanja: '北方烏刀',
		owners: ['gesomun', 'northcmd'],
		kingdom: 'goguryeo',
		swordImage: '/sword_crow.png',
		tagline: 'Ring-pommel Northern Crow Blade — nicks in the edge from Khitan bridles; 북방 오도 of the northern 대가.',
		arc: 'Go Ul’s Northern Crow Blade — nicks in the edge from Khitan bridles. Taken at Yeon’s Banquet; worn on Gesomun’s back with the other cardinal crows.',
		events: [{ year: 642, label: 'Taken by Yeon Gesomun — Northern Crow Blade.' }],
		aliases: ['Northern Crow Blade', '북방 오도', '北方烏刀', 'Northern crow sabre', '북검']
	},
	{
		id: 'sword-southcmd',
		name: 'Southern Crow Blade',
		korean: '남방 오도',
		hanja: '南方烏刀',
		owners: ['gesomun', 'southcmd'],
		kingdom: 'goguryeo',
		swordImage: '/sword_crow.png',
		tagline: 'Ring-pommel Southern Crow Blade — grip worn smooth against Yushin’s passes; 남방 오도 of the southern 대가.',
		arc: 'Son Deha’s Southern Crow Blade — grip worn smooth against Yushin’s passes. Taken at the banquet; the blade Yushin would have known from the marches.',
		events: [{ year: 642, label: 'Taken by Yeon Gesomun — Southern Crow Blade.' }],
		aliases: ['Southern Crow Blade', '남방 오도', '南方烏刀', 'Southern crow sword', '남검']
	},
	{
		id: 'sword-westcmd',
		name: 'Western Crow Blade',
		korean: '서방 오도',
		hanja: '西方烏刀',
		owners: ['gesomun', 'westcmd'],
		kingdom: 'goguryeo',
		swordImage: '/sword_crow.png',
		tagline: 'Ring-pommel Western Crow Blade — Liao timber-oil in the scabbard; 서방 오도 of the western 대가.',
		arc: 'Go Humsong’s Western Crow Blade — Liao timber-oil in the scabbard. The western commandery’s stamp, strapped to Gesomun after 642.',
		events: [{ year: 642, label: 'Taken by Yeon Gesomun — Western Crow Blade.' }],
		aliases: ['Western Crow Blade', '서방 오도', '西方烏刀', 'Western crow sword', '서검']
	},
	{
		id: 'sword-bidam',
		name: 'Heavenly-horse sword',
		korean: '천마검',
		owners: ['bidam'],
		kingdom: 'silla',
		swordImage: '/sword_horse.png',
		tagline: 'Ring-pommel heavenly-horse sword — white horse rearing on the pommel, old-hall steel.',
		arc: 'Bidam’s heavenly-horse pommel — white horse rearing, old-hall steel. At Radiance’s tenth day it crosses the yard’s other best; the blade drops when the scoreboard becomes blood.'
	},
	{
		id: 'sword-gyebek',
		name: 'Phoenix blade',
		korean: '봉검',
		owners: ['gyebek'],
		kingdom: 'baekje',
		swordImage: '/sword_lotus.png',
		tagline: 'Single-edged phoenix blade — straight, held backwards along the forearm, phoenix on the ring pommel; one side only, as he is.',
		arc: 'Gyebek’s phoenix blade — single-edged, one side only as he is. The five thousand at Yellow Mountain carry the type into later ages. INVENTION: no sword of Gyebek survives. In the relic hall it is modelled on the dragon-and-phoenix ring sword buried with King Muryeong in 525, a royal blade of the old kings handed down to the last general.',
		aliases: ['Gyebek’s sword', '계백의 검']
	},
	{
		id: 'sword-seongchung',
		name: 'Tide-table ring',
		korean: '물때환두',
		owners: ['seongchung'],
		kingdom: 'baekje',
		swordImage: '/sword_lotus.png',
		tagline: 'Baekje court 환두대도 — hollow ring that hangs on a prison post after the belt is taken.',
		arc: 'Sunchung’s office blade. In the hall it catches the lamp at his hip while he remonstrates the wine. In the cell it hangs on timber; the memorial is written underneath it.'
	},
	{
		id: 'sword-heungsu',
		name: 'Posting ring',
		korean: '유배환두',
		owners: ['heungsu'],
		kingdom: 'baekje',
		swordImage: '/sword_lotus.png',
		tagline: 'Baekje court 환두대도 — hollow ring worn smooth on a posting road.',
		arc: 'Hungsu’s belt-ring at Gomamiji. The courier sees it before he hears the answer. Same hollow circle Sunchung wore; a different road.'
	},
	{
		id: 'sword-xuerengui',
		name: 'Fangtian ji',
		korean: '방천화극',
		hanja: '方天畫戟',
		owners: ['xuerengui'],
		kingdom: 'tang',
		title: 'Lü Bu’s halberd · 方天畫戟',
		tagline: 'No ring pommel at all — the fangtian ji, the storytellers’ heaven-halberd; the white coat is his crest.',
		arc: 'Xue Rengui’s fangtian ji — no ring pommel, only the heaven-halberd and the white coat Taizong chose at Stallion Mountain. Tang’s unsung eastern blade.'
	},
	{
		id: 'sword-qibiheli',
		name: 'Spear of the White Dragon',
		korean: '백룡창',
		hanja: '白龍槍',
		owners: ['qibiheli'],
		kingdom: 'tang',
		title: 'Four Great Weapons · 槍',
		tagline: 'The spear, king of the hundred weapons — white lacquer, a gold dragon wound up the shaft, white ribbons under the head.',
		arc: 'The first of the Four Great Weapons (四大兵器: 槍 刀 劍 棍), one to each of the Second Emperor’s Four Dragons. Qibi Heli takes a Goguryeo spear in the waist at Begam and rides out again with his own. INVENTION: the four great weapons are a saying of the later Chinese martial tradition, and giving them to the Four Dragons is the chronicle’s.',
		aliases: ['White Dragon spear', 'Four Great Weapons', '사대병기', '四大兵器']
	},
	{
		id: 'sword-ashinasheer',
		name: 'Sabre of the Red Dragon',
		korean: '적룡도',
		hanja: '赤龍刀',
		owners: ['ashinasheer'],
		kingdom: 'tang',
		title: 'Four Great Weapons · 刀',
		tagline: 'The sabre, marshal of the hundred weapons — one curved edge, a gold dragon in the flat, red ribbons through the ring.',
		arc: 'The second of the Four Great Weapons. A steppe prince’s blade for the Turk who rides under the red dragon banner. INVENTION: the curved sabre came into China after the Second Emperor’s time; in 645 a Western officer wore a straight one.',
		aliases: ['Red Dragon sabre']
	},
	{
		id: 'sword-zhangsunwuji',
		name: 'Straight sword of the Black Dragon',
		korean: '흑룡검',
		hanja: '黑龍劍',
		owners: ['zhangsunwuji'],
		kingdom: 'tang',
		title: 'Four Great Weapons · 劍',
		tagline: 'The straight sword, gentleman of the hundred weapons — two edges, a gold dragon down each flat, a long black tassel.',
		arc: 'The third of the Four Great Weapons, and the only one with two edges: a courtier’s sword for the empress’s brother, who argued against the war and then came out of the gorge behind Stallion Mountain. INVENTION.',
		aliases: ['Black Dragon sword']
	},
	{
		id: 'sword-lishiji-staff',
		name: 'Staff of the Blue Dragon',
		korean: '청룡곤',
		hanja: '靑龍棍',
		owners: ['lishiji'],
		kingdom: 'tang',
		title: 'Four Great Weapons · 棍',
		tagline: 'The staff, forefather of the hundred weapons — blue lacquer, a gold dragon the whole length, no edge and no point.',
		arc: 'The fourth of the Four Great Weapons. The oldest general carries the oldest weapon. Under the Third Emperor he trades it for the Green Dragon crescent blade. INVENTION.',
		aliases: ['Blue Dragon staff']
	},
	{
		id: 'sword-pangxiaotai',
		name: 'Iron mace of the White Tiger',
		korean: '백호철편',
		hanja: '白虎鐵鞭',
		owners: ['pangxiaotai'],
		kingdom: 'tang',
		title: 'Four Beast Weapons · 鐵鞭',
		tagline: 'The iron mace — eleven joints like a bamboo cane, no edge at all, a grip in white with tiger stripes.',
		arc: 'The first of the four weapons of the Third Emperor’s Four Beasts. It breaks what armour turns. It goes into the Snake River with Pang Xiaotai and his thirteen sons in 662, and is the one weapon of the four that does not go home. INVENTION: the storytellers give the iron mace to Huang Gai of the Three Kingdoms and to the door-god general Yuchi Gong.',
		aliases: ['White Tiger mace', 'Iron mace', '철편', 'Four Beast Weapons', '사신병기']
	},
	{
		id: 'sword-sudingfang',
		name: 'Paired swords of the Red Fowl',
		korean: '주작쌍고검',
		hanja: '朱雀雙股劍',
		owners: ['sudingfang'],
		kingdom: 'tang',
		title: 'Four Beast Weapons · 雙股劍',
		tagline: 'Two slender swords made as one — half a guard each, one scabbard, red ribbons.',
		arc: 'Liu Bei’s paired swords from the Romance of the Three Kingdoms, in the hands of the general who ends Baekje in one season. With the crescent blade, the serpent spear and Xue Rengui’s halberd, the four generals who win the war carry the arms of the three sworn brothers and of Lü Bu. INVENTION.',
		aliases: ['Red Fowl swords', 'Paired swords', '쌍고검']
	},
	{
		id: 'sword-lishiji',
		name: 'Green Dragon crescent blade',
		korean: '청룡언월도',
		hanja: '靑龍偃月刀',
		owners: ['lishiji'],
		kingdom: 'tang',
		title: 'Four Beast Weapons · 偃月刀',
		tagline: 'A great curved blade out of a gilt dragon’s mouth, on a blue shaft wound with a gold dragon.',
		arc: 'Guan Yu’s blade from the Romance of the Three Kingdoms. The Blue Dragon takes it because the name was already his, and Pyongyang falls under it in 668. INVENTION: the crescent blade is first drawn in a Song manual of 1044, four hundred years after the wars.',
		aliases: ['Crescent blade', 'Moon blade', 'Yanyuedao', '언월도']
	},
	{
		id: 'sword-liurengui',
		name: 'Serpent spear of the Black Tortoise',
		korean: '현무장팔사모',
		hanja: '玄武丈八蛇矛',
		owners: ['liurengui'],
		kingdom: 'tang',
		title: 'Four Beast Weapons · 蛇矛',
		tagline: 'A blade that waves like a snake and forks at the tip, on a black shaft wound with a gold serpent.',
		arc: 'Zhang Fei’s spear from the Romance of the Three Kingdoms. The Black Tortoise of the north is a tortoise with a serpent wound round it, so the serpent spear goes to that banner; Liu Rengui holds Baekje with it and burns the eastern fleet at the White River. INVENTION.',
		aliases: ['Serpent spear', 'Shemao', '사모']
	},
	{
		id: 'sword-kangrim',
		name: 'Death blade',
		korean: '저승검',
		owners: ['kangrim'],
		kingdom: 'underworld',
		swordImage: '/sword_crysanthemum.png',
		tagline: 'Black iron death blade — ring pommel cold as red-book ink; drawn only as far as a cord needs.',
		arc: 'Kangrim’s black iron death blade — ring pommel cold as 적패지 ink. Drawn only as far as the soul-cord needs; the Question comes after.'
	},
	{
		id: 'sword-haewonmek',
		name: 'Death blade',
		korean: '저승검',
		owners: ['haewonmek'],
		kingdom: 'underworld',
		swordImage: '/sword_crysanthemum.png',
		tagline: 'Black iron death blade — ring pommel cold as last words; drawn only as far as a cord needs.',
		arc: 'Haewonmek’s night-road death blade — ring pommel cold as last words. The 적패지, the name three times, the cut; then he asks for 유언.'
	}
];

export function toSwordPerson(s: SwordDef): Person {
	const aliases = [
		s.name,
		...(s.korean ? [s.korean] : []),
		...(s.hanja ? [s.hanja] : []),
		...(s.aliases ?? [])
	].filter(Boolean);

	return {
		id: s.id,
		name: s.name,
		korean: s.korean,
		hanja: s.hanja,
		entity: 'sword',
		kingdom: s.kingdom,
		title: s.title ?? 'Ring-pommel blade',
		tagline: s.tagline,
		arc: s.arc,
		events: s.events,
		owners: s.owners,
		swordImage: s.swordImage,
		avatar: s.swordImage,
		aliases: [...new Set(aliases)]
	};
}

export const SWORDS: Person[] = SWORD_DEFS.map(toSwordPerson);
