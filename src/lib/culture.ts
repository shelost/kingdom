/**
 * Culture: how people lived in seventh-century East Asia, as wiki profiles (`entity: 'culture'`).
 *
 * The shelf is for ways of living, not for one heirloom (that is a relic) or one named thing a
 * character owns. Hair, dress, arms by kind, rites, customs, the house and the table. The Samhan
 * things come first, and the neighbours' are here so a reader can tell them apart at a glance:
 * the topknot against the faji and the mizura, the ring sword against the dao and the chokuto.
 *
 * Every entry keeps the record apart from the chronicle's reading. `nature` says RECORD (with
 * the source), FINDS, LEGEND, and INVENTION; `arc` says what the chronicle does with it. Each
 * entry has one `origin` (no "shared") and may narrow it with a `region`; where the line is not
 * clean the `nature` says so (see `docs/brain/world/culture-shelf.md`).
 * Many have a model in the relic or attire hall; the entry names it. Boards are existing museum
 * photos in `static/research` only; an entry with no fitting photo has none.
 *
 * The older Han ways (the sodo, the bird pole, the bound head, the beads, the wings for the dead)
 * are in `samhanCulture.ts` and sit on this shelf too.
 */

import type { Person } from '$lib/people';

type CultureDef = Omit<Person, 'entity' | 'cultureKind'>;

const c = (kind: NonNullable<Person['cultureKind']>, p: CultureDef): Person => ({
	...p,
	entity: 'culture',
	cultureKind: kind
});

type Example = NonNullable<Person['examples']>[number];

/** Particular pieces of each kind. `model` is the piece in the relic hall; `id` its wiki profile. */
/** Heads of hair: `model` is a bust in the hall of bodies (`hair-<style>-<body>` in `stage/build/bodyHall.ts`). */
const HAIR_SAMHAN_MEN: Example[] = [
	{ name: 'Sangtu, the topknot', ko: '상투', note: 'Twisted into one rope, wound up on the crown, and bound at its foot with a strip of white cloth; worn bare, or under the feather cap. The knot is record and murals; the white binding is the chronicle’s sign.', model: 'hair-topknot-man' },
	{ name: 'A boy’s braid', ko: '총각의 땋은머리', note: 'One braid down the back, until the day the hair is wound up. Ours for this century, from the let-down hair the murals give the young.', model: 'hair-braid-boy' },
	{ name: 'Loose hair', ko: '풀어헤친 머리', note: 'A mourner’s, a shaman’s, or a man’s whose topknot has been cut. Invention.', model: 'hair-loose-man' },
	{ name: 'A monk’s shaven head', ko: '삭발', note: 'The one Samhan man with no topknot: he gave the hair up with the world.', model: 'hair-none-man' }
];

const HAIR_SAMHAN_WOMEN: Example[] = [
	{ name: 'The wound braid of Silla', ko: '얹은머리', note: 'Braided, wound round the head, dressed with coloured silk and pearls (Book of Sui).', model: 'hair-wound-woman' },
	{ name: 'A Baekje maiden’s coil', ko: '백제 처녀 머리', note: 'Coiled on the crown with one tail left behind; parted in two when she marries (Zhou Shu).', model: 'hair-coil-woman' },
	{ name: 'A girl’s braid', ko: '땋은머리', note: 'One braid down the back, a ribbon at its end. Let-down hair is a girl’s in the murals.', model: 'hair-braid-girl' },
	{ name: 'Jjok and binyeo', ko: '쪽머리와 비녀', note: 'Drawn back smooth from a parting, knotted on the nape, a binyeo through the knot. The knot is named among the women’s hair of the Goguryeo murals (read about); the bud-headed pin is a later look carried back.', model: 'hair-nape-woman', id: 'binyeo' },
	{ name: 'Dressed hair with side locks', ko: '푼기명머리', note: 'Raised, with one lock let down before each ear. Named in the same studies; the form is ours.', model: 'hair-locks-woman' },
	{ name: 'Raised hair, with a binyeo', ko: '올린머리와 비녀', note: 'Piled on the crown and behind it, pinned: a wife’s. The form is the hall’s.', model: 'hair-updo-woman' }
];

const HAIR_TANG: Example[] = [
	{ name: 'Ji under a small crown', ko: '계와 소관 (髻, 小冠)', note: 'Fuller and rounder than the sangtu and never tied with cloth: a small lacquered crown with a gilt fret band sits over it, and a jade pin (簪) goes through crown and knot from side to side. The knot and the pin are record; the crown’s form is ours.', model: 'hair-ji-man' },
	{ name: 'An emperor at ease', ko: '황제의 평상 머리 (복두)', note: 'No hair shows: the knot is under the black gauze futou, two tails tied behind. Remembered from the painting of Taizong receiving the Tibetan envoy; not confirmed for this.', model: 'hair-futou-man' },
	{ name: 'Twin knots of a boy', ko: '총각 (總角)', note: 'A knot at either side of the crown, tied with red silk. The Goguryeo murals are read as showing a twin knot too; the chronicle keeps it for Tang children.', model: 'hair-horns-boy' },
	{ name: 'Twin loops of a girl', ko: '쌍아계 (雙丫髻)', note: 'Two small rings of hair at either side of the crown: a girl’s or a maid’s. Read about; the form is ours.', model: 'hair-rings-girl' },
	{ name: 'The high knot', ko: '고계 (高髻)', note: 'One tall knot on the crown, filled out with false hair. Kept modest: the towering shapes come in the next century.', model: 'hair-high-woman' },
	{ name: 'The half-turned knot', ko: '반번계 (半翻髻)', note: 'A tall knot whose top is turned over: read as the early Tang court’s fashion. The form is ours from descriptions.', model: 'hair-flip-woman' },
	{ name: 'The twin-ring knot', ko: '쌍환계 (雙環望仙髻)', note: 'Two tall rings standing on the crown, pinned with a comb. Goguryeo’s noblewomen are read as wearing ringed hair too; the chronicle keeps rings for Tang and Yamato heads.', model: 'hair-chignon-woman' },
	{ name: 'A consort’s flower pins', ko: '내명부의 화채 (鈿釵)', note: 'The high knot under gold flower plaques counted by rank, a wing-shaped plate at each temple (Old Book of Tang; the crown of Empress Xiao of Sui). Eight plaques: the second rank.', model: 'hair-consort-woman' }
];

const HAIR_YAMATO: Example[] = [
	{ name: 'Mizura', ko: '미즈라', note: 'A loop bound at each ear (Kojiki, haniwa, the Shotoku portrait).', model: 'hair-mizura-man' },
	{ name: 'A courtier’s lacquered cap', ko: '칠사관', note: 'The hair tied up on the crown under a small cap of black lacquered gauze: the men of the Takamatsuzuka walls, and the cap ordered in 682 (read about).', model: 'hair-kanmuri-man' },
	{ name: 'An Asuka lady’s hair', ko: '아스카 여인 머리', note: 'Full over the brow, the tail turned up behind. From a general account, not checked against the Takamatsuzuka murals: the form is ours.', model: 'hair-sickle-woman' },
	{ name: 'Hair let down the back', ko: '드리운 머리 (垂髮)', note: 'Parted and let fall: the older fashion of Yamato’s women. Remembered from the Nihon Shoki (tied up by order in 682, let down again in 686); not checked.', model: 'hair-loose-woman' }
];

const HAIR_NORTH: Example[] = [
	{ name: 'A shaven crown and one braid', ko: '말갈의 변발', note: 'The brow and crown shaved, the hair of the back of the head plaited into one braid down the back. The plait is remembered from the Old Book of Tang; the shaven crown is ours.', model: 'hair-queue-man' },
	{ name: 'Kun, the Khitan’s temple locks', ko: '곤발 (髡髮)', note: 'The head shaved, a tuft left at each temple and plaited to the breast. Record for the Khitan of later centuries; carried back, it is ours.', model: 'hair-kun-man' },
	{ name: 'Plaits of the Turks', ko: '돌궐의 변발', note: 'Unshaven: the hair combed back and let down in five long plaits (the envoys at Afrasiab, about 650: read about).', model: 'hair-plaits-man' }
];

const GORIKAL: Example[] = [
	{ name: 'Gorikal of the tombs', ko: '삼한 고리칼', note: 'The plain kind dug from every kingdom’s graves: an iron ring, a long straight blade. Excavated.', model: 'hwandudaedo' },
	{ name: 'Treasure Sword of Yushin', ko: '유신 보검', note: 'The sword the starlight entered at Inbak in 612 (Samguk Sagi). The form is the hall’s.', model: 'saingeom', id: 'relic-yushin-treasure-sword' },
	{ name: 'Fish sword', ko: '어검', note: 'Gaya’s fish in the ring, from Muryuk to Seohyun to Yushin. Invention; shown by the plain Gorikal until the hall has its own.', model: 'hwandudaedo', id: 'sword-fish' },
	{ name: 'Dragon Sword of Chunchu', ko: '춘추의 용검', note: 'A dragon in the ring. Invention.', model: 'chunchu-sword', id: 'sword-chunchu' },
	{ name: 'Three-ring sword of Kim Bupmin', ko: '법민의 삼루환두대도', note: 'Three rings joined, the royal form of the Gyeongju tombs; the chronicle gives it to Bupmin, prince and then King Munmu.', model: 'three-ring-sword', id: 'sword-bupmin' },
	{ name: 'Three-leaf ring sword', ko: '삼엽환두대도', note: 'Three leaves in a plain ring, the commoner form of Silla and Gaya. Excavated kind; its bearer in the chronicle is kept for later.', model: 'three-leaf-sword' },
	{ name: 'Heavenly Horse Sword of Bidam', ko: '비담의 천마검', note: 'Invention.', model: 'horse-sword', id: 'sword-bidam' },
	{ name: 'Phoenix blade of Gyebek', ko: '계백의 봉검', note: 'A phoenix in Baekje’s ring, after the swords of Muryeong’s tomb.', model: 'muryeong-sword', id: 'sword-gyebek' },
	{ name: 'The Five Crow Blades', ko: '연개소문의 오도', note: 'He wore five swords at once (Old Book of Tang, Samguk Sagi). One entry for all five: his own, and the four he took in 642.', model: 'gesomun-swords', id: 'sword-gesomun' },
	{ name: 'Death blade of Kangrim', ko: '강림의 저승검', note: 'Black iron, a ring cold as the red warrant’s ink. Invention; shown by the plain Gorikal.', model: 'hwandudaedo', id: 'sword-kangrim' }
];

const DAO: Example[] = [
	{ name: 'Tang sabre', ko: '당 도', note: 'The chronicle’s sign for a Chinese blade: curved, cloud pommel, no ring.', model: 'tang-dao' },
	{ name: 'Sabre of the Red Dragon', ko: '적룡도', note: 'Ashina Sheer’s. Invention.', model: 'dragon-sabre', id: 'sword-ashinasheer' },
	{ name: 'Green Dragon crescent blade', ko: '청룡언월도', note: 'The great pole-sabre of Guan Yu in Romance of the Three Kingdoms. The form is Song or later; the hall carries it as legend.', model: 'crescent-blade', id: 'sword-lishiji' }
];

const CHOKUTO: Example[] = [
	{ name: 'Hokuto, the Dipper sword of Abe', ko: '아베의 북두검', note: 'Lord Abe’s chokutō, with the Northern Dipper in gold down the blade. After the Seven Stars Sword of Shitennō-ji; placed with Abe by the chronicle.', model: 'hokuto' },
	{ name: 'Yamato straight sword', ko: '왜 직도', note: 'The common kind: short, small square guard, the diamond cord grip that is the chronicle’s sign.', model: 'yamato-chokuto' }
];

const SEVEN_STARS: Example[] = [
	{ name: 'Hokuto, the Dipper sword of Abe', ko: '아베의 북두검', note: 'Yamato’s. Seven gold stars down the blade and the scabbard.', model: 'hokuto' },
	{ name: 'Treasure Sword of Yushin', ko: '유신 보검', note: 'Silla’s. The stars’ light came down into it (Samguk Sagi).', model: 'saingeom', id: 'relic-yushin-treasure-sword' }
];

const BOWS: Example[] = [
	{ name: 'Mulberry bow of Jumong', ko: '주몽의 각궁', note: 'The founder’s own. Legend; the form is the hall’s.', model: 'jumong-bow', id: 'relic-jumong-bow' },
	{ name: 'Chunbono, the Thousand-Pace Crossbow', ko: '천보노', note: 'Gu Jinchun’s crossbow, which Tang asked for and Silla would not give whole (Samguk Sagi, 669).', model: 'chunbono', id: 'relic-chunbono' }
];

const JIAN: Example[] = [
	{ name: 'Straight sword of the Black Dragon', ko: '흑룡검', note: 'Zhangsun Wuji’s. Invention.', model: 'dragon-jian', id: 'sword-zhangsunwuji' },
	{ name: 'Paired swords of the Red Fowl', ko: '주작 쌍고검', note: 'Two blades in one scabbard, as Liu Bei carries in Romance of the Three Kingdoms.', model: 'paired-swords', id: 'sword-sudingfang' },
	{ name: 'Seven-Branched Sword', ko: '칠지도', note: 'Baekje’s double-edged ritual blade with six branches, kept at Isonokami Shrine. Record.', model: 'chiljido', id: 'relic-chiljido' },
	{ name: 'Dragon-Light Sword of Haemosu', ko: '용광검', note: 'The sun god’s sword (legend, in Yi Gyubo’s lay of King Dongmyeong). The form is the hall’s.', model: 'dragon-sword', id: 'relic-haemosu-dragon-sword' },
	{ name: 'Dark-Light Sword of Haewonmek', ko: '명광검', note: 'Wholly the chronicle’s. Invention.', model: 'myeonggwang-sword', id: 'sword-haewonmek' },
	{ name: 'Bronze daggers of Old Joseon', ko: '비파형·세형 동검', note: 'The double-edged bronze blades of the first kingdom. Excavated.', model: 'bronze-daggers' }
];

const QIANG: Example[] = [
	{ name: 'Spear of the White Dragon', ko: '백룡창', note: 'Qibi Heli’s. Invention.', model: 'dragon-spear', id: 'sword-qibiheli' },
	{ name: 'Serpent spear of the Black Tortoise', ko: '현무 장팔사모', note: 'Zhang Fei’s spear in Romance of the Three Kingdoms: a wavy blade that widens to a snake’s head below a forked tongue. About 3.15 m here; its name’s eighteen spans is a storyteller’s boast.', model: 'serpent-spear', id: 'sword-liurengui' },
	{ name: 'Hand spear of Echi', ko: '에치의 데야리', note: 'A short spear for one hand (手槍). The form is of much later Japan; the chronicle gives it to Echi no Takutsu as his sign. His death at Baekgang is in the Nihon Shoki.', model: 'teyari' }
];

const JI: Example[] = [
	{ name: 'Fangtian huaji of Xue Rengui', ko: '방천화극', note: 'The halberd the storytellers give Xue Rengui: a spear point with a crescent blade on each side. The Old Book of Tang says only that he fought with a ji.', model: 'fangtian-ji', id: 'sword-xuerengui' }
];

const BLUNT: Example[] = [
	{ name: 'Staff of the Blue Dragon', ko: '청룡곤', note: 'Li Shiji’s. Invention.', model: 'dragon-staff', id: 'sword-lishiji-staff' },
	{ name: 'Iron mace of the White Tiger', ko: '백호 철편', note: 'The jointed iron bar (鐵鞭), a later weapon of the storytellers. Invention.', model: 'iron-mace', id: 'sword-pangxiaotai' }
];

export const CULTURE: Person[] = [
	// ── Hair and body ────────────────────────────────────────────────────────────
	c('hair', {
		id: 'sangtu',
		origin: 'korea',
		name: 'Sangtu',
		korean: '상투',
		hanja: '髻',
		kingdom: 'other',
		color: '#2b2622',
		avatar: '/research/goguryeo-gakjeochong-ssireum.jpg',
		title: 'The Samhan man’s topknot',
		tagline: 'The hair is never cut. It is wound up on the crown, and the feathers go over it.',
		nature:
			'RECORD: the account of the Han in Records of the Three Kingdoms 30 says the men go “bare-headed, with the topknot showing” (魁頭露紒), which struck the Chinese writer as wild. The Shiji says that when Wiman came east to Old Joseon he “wound his hair up in a topknot and put on the clothes of the barbarians” (魋結蠻夷服): the topknot was how he passed for one of them. FINDS: the Goguryeo tomb murals show it on wrestlers, hunters and servants, bare or under the feather cap. NOT THE SAMHAN’S ALONE: Chinese men also gathered their hair on the crown, but kept it under a cap or the futou; going out with the knot bare was what marked the Samhan. INVENTION: the chronicle’s reading of it as a vow, and the strip of white cloth that binds the knot at its foot in every picture and model: no record gives the binding a colour, and white is the Samhan people’s own (the author’s rule, 2026-12-07).',
		arc: 'Hair is a gift from the parents and is not cut. A boy’s is let down and braided; on the day he is a man it is twisted, wound up on the crown and bound with white cloth, and from then on he is counted. The jougwan sits over it, its feathers standing up from the knot. In the chronicle a man whose topknot is cut has lost his place, and no one needs to be told what it means. In the attire hall the topknot is the default head of every Samhan man.',
		aliases: ['Sangtu', '상투', 'topknot', 'Korean topknot', '魁頭露紒', '魋結'],
		examples: HAIR_SAMHAN_MEN
	}),
	c('hair', {
		id: 'braidedhair',
		origin: 'korea', region: 'north',
		name: 'The Wound Braid',
		korean: '얹은머리',
		hanja: '辮髮繞頭',
		kingdom: 'other',
		color: '#3b2b2b',
		avatar: '/research/goguryeo-susan-ri-lady.jpg',
		title: 'How a Samhan woman wears her hair',
		tagline: 'One braid down the back for a girl, two for a wife, and the whole wound round the head.',
		nature:
			'RECORD: of Silla, the Book of Sui says the women “braid their hair and wind it round the head, and dress it with coloured silk and pearls” (婦人辮髮繞頭 以雜綵及珠爲飾). Of Baekje, the Zhou Shu says an unmarried girl braids her hair and coils it on her head with one braid hanging behind; when she marries it is parted into two. FINDS: the Goguryeo murals (Susan-ri, Anak No. 3) show the hair piled and wound high, sometimes with locks loose at the temples. INVENTION: the colours of the silk in each kingdom.',
		arc: 'A reader can tell a girl from a wife across a courtyard, and the chronicle uses it. A braid that hangs single when it should be parted, or parted when it should be single, is a story the whole yard already knows. The pins are where the wealth shows: Baekje’s gold flower pins from Muryeong’s tomb, Silla’s pearls. Unwinding the braid is the most private thing a woman does in the chronicle, and it happens behind the Intimate toggle or not at all.',
		aliases: ['Wound Braid', '얹은머리', '땋은머리', 'braided hair', '辮髮繞頭', 'Samhan women’s hair'],
		examples: HAIR_SAMHAN_WOMEN
	}),
	c('hair', {
		id: 'faji',
		origin: 'china',
		name: 'Faji',
		korean: '발계',
		hanja: '髮髻',
		kingdom: 'tang',
		color: '#1f1b2b',
		avatar: '/research/abroad-yongtai-court-ladies.jpg',
		title: 'The Chinese bun, and the Tang court’s towering hair',
		tagline: 'A man’s knot under black gauze; a court lady’s hair built up like a cloud.',
		nature:
			'THE DIFFERENCE FROM THE SANGTU, as the chronicle draws it: the Samhan knot is tall, bare and bound with white cloth; the Chinese knot is fuller and rounder, is never tied with cloth, and sits under a small patterned crown with a pin (簪) through crown and knot from side to side. RECORD: a Chinese man of the Tang gathered his hair into a knot on the crown (髻), held it with a pin, and covered it: with the black gauze futou at work, a cap at court. He was not seen bare-headed in public. Tang women wore the hair high: the tomb murals and figurines of the seventh and early eighth centuries (Princess Yongtai’s tomb, 706) show tall knots, half-turned buns (半翻髻) and towering cloud shapes, filled out with false hair and pins of gold and jade. THE COURT: in daily dress an emperor’s hair does not show, for the futou covers the knot (so Taizong is painted receiving the Tibetan envoy, as remembered); a consort’s rank is counted on her head, in gold flower plaques across the high knot with a wing-shaped plate at each temple (Old Book of Tang, treatise on dress; the crown of Empress Xiao of Sui, found in 2013). NOT CHECKED: which way the pin lay through a man’s knot, and the small crown’s form: both are the chronicle’s sign. The ladies’ knots in the hall are kept modest, since the towering shapes belong to the eighth century.',
		arc: 'In the chronicle the faji is the first thing a Samhan eye sees of Chang’an. The men are all covered; the women’s hair stands a hand higher than any in Surabol. When Silla’s court takes Tang dress in 649, the men’s futou comes with it, and for a generation the halls of Surabol are divided by what sits on a head.',
		aliases: ['Faji', '髮髻', 'Chinese topknot', 'Tang hair', 'high bun', '高髻', '半翻髻', 'cloud hair'],
		examples: HAIR_TANG
	}),
	c('hair', {
		id: 'binyeo',
		origin: 'korea',
		name: 'Binyeo',
		korean: '비녀',
		hanja: '簪',
		kingdom: 'other',
		color: '#8a6a2a',
		title: 'The long pin through a woman’s knot',
		tagline: 'One rod of gold, silver, jade or wood holds the whole head of hair.',
		nature:
			'RECORD, read about: a study of the hair ornaments of the Three Kingdoms (Kim Moonja, 2001) sorts what has been found and pictured into combs, rod pins (簪), two-pronged pins (釵) and dangling pins (步搖), and says a married woman most often wore a high knot on the crown, which such pins held. FINDS: the queen in the tomb of King Muryeong of Baekje (buried 529) had a gold ornament pin for the back of the hair, shaped like a bird in flight. NOT OF THIS AGE: the long binyeo with a carved head through a knot on the nape, as every Korean knows it, is the look of the late Joseon centuries, after wigs were forbidden. INVENTION: the chronicle carries that binyeo back to the seventh century as a sign, with a plain bud for its head.',
		arc: 'A girl wears her braid down and has no use for a pin. On the day her hair goes up, the binyeo goes through it, and it stays until she is widowed or undone. In the chronicle a woman drawing the pin out is the end of something: the hair falls, and the scene belongs behind the Intimate toggle or to grief.',
		aliases: ['Binyeo', '비녀', '簪', 'hairpin', 'Korean hairpin', '뒤꽂이']
	}),
	c('hair', {
		id: 'mizura',
		origin: 'japan',
		name: 'Mizura',
		korean: '미즈라',
		hanja: '美豆良',
		kingdom: 'yamato',
		color: '#5b3a2a',
		avatar: '/research/abroad-shotoku-princes.jpg',
		title: 'The Yamato man’s hair, looped at each ear',
		tagline: 'Parted in the middle and tied in two loops beside the face. Any Samhan sailor knows a Wa man by it.',
		nature:
			'RECORD: the Kojiki names the mizura (美豆良): Izanagi wears his comb in it when he flees the land of the dead. FINDS: the haniwa figures of the Kofun tombs show men with the hair parted down the middle and gathered into a loop or a hanging bunch at each ear; the two princes in the portrait of Prince Shōtoku wear it. Young men and boys kept it longest. NOT A SAMHAN STYLE: Korea did not wear it. INVENTION: none in the form.',
		arc: 'The mizura is how the chronicle marks a Yamato man before he speaks. Lord Abe wears his under a white band at Baekgang. The princes Chunchu meets in Asuka wear theirs; so does Pung, Baekje’s prince, after thirty years at the Yamato court, and when he comes home to be king the court sees the loops before it sees the face. In the attire hall the Yamato figures wear it (the hair called `mizura`).',
		aliases: ['Mizura', '美豆良', '角髪', 'Yamato hair', 'Wa hair', 'hair looped at the ears', 'ear loops'],
		examples: HAIR_YAMATO
	}),
	c('hair', {
		id: 'byeonbal',
		name: 'Byeonbal',
		korean: '변발',
		hanja: '辮髮 · 髡髮',
		kingdom: 'other',
		color: '#3a332c',
		title: 'The shaven head and the plait: hair of the north',
		tagline: 'Where a Samhan man winds his hair up, the peoples of the north shave it, or plait it and let it hang.',
		nature:
			'RECORD: the Tongdian (196) says of the Wuhuan that they all shave the head (髡頭), and that a woman grows her hair when she marries and dresses it in knots. FINDS, read about and not looked at: the Turkic envoys painted at Afrasiab in Samarkand about 650 are known by their long plaits, three or five down the back, on an unshaven head. LATER CENTURIES: the Khitan left a tuft at each temple on a shaven head, as their tomb murals show, and the Jurchen shaved the front and wore the rest in a queue; both are after this story. UNCHECKED: how the Malgal of the seventh century wore theirs; the Old Book of Tang is remembered as saying they plait it. INVENTION: the Malgal’s shaven crown with one braid, and the Khitan’s temple locks carried back four hundred years, so that each northern people is known at a glance.',
		arc: 'In the chronicle a shaven crown with a braid behind is the Malgal horseman riding with Goguryeo; temple locks are the Khitan; a curtain of plaits is a Turk. None of them is ever taken for a Samhan man, whose hair is all on his head and tied in white.',
		aliases: ['Byeonbal', '변발', '辮髮', '髡髮', '곤발', 'queue', 'Malgal hair', 'Khitan hair', 'Turk plaits', 'northern hair'],
		examples: HAIR_NORTH
	}),
	c('hair', {
		id: 'tattoo',
		origin: 'korea', region: 'south',
		name: 'The Tattooed South',
		korean: '문신',
		hanja: '文身',
		kingdom: 'other',
		color: '#2c4a6b',
		title: 'Ink on the skin, from Mahan to the Wa',
		tagline: 'The men of the south coast mark their bodies, the Wa their faces too.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 says that among the Mahan “the men now and then tattoo themselves” (其男子時時有文身), and that the people of Byeonjin, who live near the Wa, “also tattoo”. Of the Wa it says that “men great and small all tattoo their faces and bodies” (男子無大小皆黥面文身), to ward off the great fish when they dive. NOT SHARED BY CHINA: there, tattooing was a punishment (黥) and the mark of a criminal. INVENTION: the patterns the chronicle gives the Gaya fishermen.',
		arc: 'By the seventh century the court kingdoms have mostly left the needle behind, and the chronicle keeps it at the edges: Gaya fishermen with waves on their forearms, the Wa sailors at Baekgang with their faces marked, an old Mahan woman with lines on her hands that no one under fifty has. To a Tang officer the marks mean a convict. To the men who wear them they mean the sea knows whose they are.',
		aliases: ['Tattoo', 'tattoos', '문신', '文身', '黥面文身', 'tattooed']
	}),

	// ── Dress ────────────────────────────────────────────────────────────────────
	c('dress', {
		id: 'baegui',
		origin: 'korea', region: 'north',
		name: 'White Clothes',
		korean: '백의',
		hanja: '白衣',
		kingdom: 'other',
		color: '#f2eee4',
		avatar: '/research/still-commoners-white.jpg',
		title: 'The colour of the people',
		tagline: 'Undyed hemp for everyone. Dye is for rank.',
		nature:
			'RECORD: of Buyeo, Records of the Three Kingdoms 30: “in their own country they prize white, with white cloth for wide-sleeved coats and trousers” (在國衣尙白 白布大袂袍袴). Of Silla, the Book of Sui: “for colour they prize the undyed” (服色尙素). FINDS: none can survive in the ground; the murals show white and pale coats among the common figures. NOT SHARED: neither China nor Yamato made white the people’s colour; in China white was the colour of mourning. INVENTION: the chronicle’s rule that rulers and ranks wear dye and the people white, everywhere in the Samhan (see the brain note on what the Samhan shared).',
		arc: 'From any hill, a Samhan crowd is white. That is the first thing the chronicle shows in every kingdom: the field hands, the porters at the river, the women at the well, Baekje’s and Silla’s alike, so that when the armies meet the reader sees one people on both sides. Colour means someone has given you rank or you have taken it. In the relic hall the white jacket and trousers stand under “The Shared Samhan”.',
		aliases: ['White Clothes', '백의', '白衣', 'baegui', 'white-clad', 'people in white', '衣尙白', '服色尙素', 'undyed hemp']
	}),
	c('dress', {
		id: 'jeogoribaji',
		origin: 'korea', region: 'north',
		name: 'Jacket and Trousers',
		korean: '저고리·바지',
		hanja: '襦·袴',
		kingdom: 'other',
		color: '#c9b48a',
		avatar: '/ref_hanbok_goguryeo.png',
		title: 'The cut of Samhan clothes',
		tagline: 'A short belted jacket over wide trousers: clothes for a horse and a field.',
		nature:
			'RECORD: the Goguryeo murals show men and women alike in a hip-length jacket (襦) crossed to the left or right and tied with a belt, over wide trousers (袴) gathered at the ankle; women add a long pleated skirt. The Liang envoy paintings show the same cut on the envoys of Baekje and Goguryeo. NOT SHARED: China’s dress was the long robe, and the trousers were a horseman’s; the Wei book says the Wa wrapped a single cloth. Yamato took up the jacket and pleated skirt later, and the Takamatsuzuka women (about 700) look like Goguryeo’s. INVENTION: the colours of each kingdom’s.',
		arc: 'This is the body of the hanbok, a thousand years before the word. A rider can mount in it and a farmer can bend. The jacket’s edges carry a coloured band at the hem, the cuffs and the collar, and in Goguryeo the cloth is dotted; the chronicle lets the band say whose house a person serves. When Silla’s court puts on the Tang robe in 649, the jacket and trousers do not leave the country. They only leave the hall.',
		aliases: ['Jacket and Trousers', '저고리', '바지', 'jeogori', 'baji', 'Samhan dress', 'hanbok', '襦', '袴']
	}),
	c('dress', {
		id: 'rankcolours',
		name: 'The Colours of Rank',
		korean: '공복의 빛깔',
		hanja: '公服色',
		kingdom: 'other',
		color: '#6b2fa0',
		avatar: '/research/still-officials.jpg',
		title: 'Five courts, read by colour',
		tagline: 'Five courts, five codes: Silla reads the robe, Baekje the belt, Goguryeo the cap, Tang the office, Yamato the cloth of the cap.',
		nature:
			'SILLA, RECORD (Samguk Sagi 33, 38): Beopheung fixed the robes in 520: purple from rank 1 to 5, scarlet with ivory tablets from 6 to 9, blue for 10 and 11, yellow from 12 to 17; brocade caps for ranks 2 and 3, scarlet caps for 4 and 5. “From rank five up only True Bone receives it”, so purple is a bone. Court dress “favours white”. In 649 Silla puts on Tang dress. BAEKJE, RECORD: the king wears a wide-sleeved purple robe, blue brocade trousers, a black gauze cap with gold flowers; ranks 1 to 6 wear purple and a silver flower, 7 to 11 scarlet, 12 to 16 blue (Samguk Sagi 24), and inside those three robes the belt tells the rank: purple, black, red, blue, yellow, white (Book of Sui); at court the cap has a wing at each side. GOGURYEO, RECORD: no robe colours at all. Only the king wears five colours, under white gauze; great ministers wear blue gauze caps, the next crimson gauze with two feathers, nobles the purple soggol, the rest the peaked jeolpung (New Book of Tang, Beishi). TANG, RECORD (Old Book of Tang 45): the emperor in red-yellow, forbidden to all others; from 630 rank 3 and above purple, 4 and 5 scarlet, 6 and 7 green, 8 and 9 blue, with belts of gold, silver and brass, all under the black futou. YAMATO, RECORD (Nihon Shoki): caps “each in its own colour” in 603, the colours unnamed; in 647 caps named for their cloth over robes of deep purple, light purple, true scarlet, dark blue and green; the Great Minister’s purple cap stands outside the ranks. WHO IS BESIDE THE RULER, RECORD: no one, in any of the five. Tang’s emperor has guards with his sword and bow and three fans at each side, and his officials stand in the courtyard, civil east and military west; the Yamato sovereign sits behind a gate and is never seen; Silla’s High Councillor takes the head seat of a Council that meets away from the king. READING: every hat’s shape (from finds and murals); the five-phase colours usually given for 603; the crown prince’s yellow-red, written in the code of 718; where each court sits on the line from ruler to council. INVENTION (Heewon, 2026-12-07): Silla’s king in red; the Harmony Council in deep purple under a white overcoat; the Yamato sovereign in deep purple; the rows of the three Samhan halls, whose seating no source describes.',
		arc: 'The white of the people is the ground; the colours are the figures on it. A reader learns the codes once and can read any hall in the chronicle: a purple sleeve in Surabol means True Bone, in Chang’an the third rank, in Sabi a minister with a silver flower; in Pyongyang look at the cap and count the feathers. The courts copy each other and the copying is a story of its own. Silla puts on Tang’s robes in 649, and two years later its envoys are turned away from Yamato for wearing them. Yamato’s caps of 603 follow Baekje and Goguryeo. And each hall shows who rules: in Chang’an everyone stands in a yard below one man; in Asuka the ministers sit and the sovereign is hidden; in Surabol the lords meet on a mountain without their king. The diagrams below give each court’s floor and its government. See the brain note on court colours for every source.',
		aliases: ['Colours of Rank', 'rank colours', 'court colours', '공복', '公服', '朱紫之秩', 'purple robe', 'crimson robe']
	}),
	c('dress', {
		id: 'tangdress',
		origin: 'china',
		name: 'Tang Dress at Silla’s Court',
		korean: '중국 의관',
		hanja: '中朝衣冠',
		kingdom: 'silla',
		color: '#1d1d1d',
		avatar: '/research/silla-hwangseong-dong-bokdu.jpg',
		title: 'The round collar and the black futou',
		tagline: 'In 649 Silla’s officials put on Tang’s clothes. The people do not.',
		nature:
			'RECORD: the Samguk Sagi says that in the first month of 649, under Queen Jindeok, Silla “first wore the robes and caps of the central court” (始服中朝衣冠), after Kim Chunchu had asked Taizong for them in 648; Tang’s era name followed in 650. FINDS: the Hwangseong-dong figurines in Gyeongju show Silla men in the round-collared robe (團領袍) and the futou. INVENTION: the scenes of who refused.',
		arc: 'The change is Chunchu’s price and his weapon. He goes to Chang’an and comes home dressed like a Tang minister, and the court follows him into it. To some it is the alliance made visible. To the old houses it is the Six Houses dressing up as somebody else’s servants. The chronicle keeps both readings alive and lets the jougwan and the futou stand in the same room. The futou has its own entry among the clothing.',
		aliases: ['Tang Dress', '중조의관', '中朝衣冠', 'round-collared robe', '團領袍', '단령', 'Silla adopts Tang dress']
	}),
	c('dress', {
		id: 'yamatodress',
		origin: 'japan',
		name: 'Yamato Court Dress',
		korean: '아스카의 옷',
		hanja: '冠位十二階',
		kingdom: 'yamato',
		color: '#7a3e8e',
		avatar: '/research/abroad-takamatsuzuka-women.jpg',
		title: 'Twelve caps of colour, and clothes cut like Goguryeo’s',
		tagline: 'Rank by the colour of the cap; the jacket and skirt came across the sea.',
		nature:
			'RECORD: in 603 the Yamato court set up the twelve cap ranks (冠位十二階, Nihon Shoki), each told by the colour of a pleated silk cap, purple at the top. FINDS: the Takamatsuzuka tomb murals (late seventh or early eighth century) show court women in short jackets over long pleated skirts in stripes, close kin to the women of the Goguryeo murals. Haniwa show men in jacket and trousers tied at the knee. INVENTION: none in the form.',
		arc: 'Yamato is the country that learned from all three Samhan kingdoms and from Tang at once, and its clothes show it. Chunchu, sent to Asuka in 647, sees a court that dresses half like Baekje and half like the paintings of Chang’an. Pung grows up in it. The chronicle uses the cap’s colour the way it uses Silla’s purple: one look, and the reader knows the rank.',
		aliases: ['Yamato dress', 'Asuka dress', 'twelve cap ranks', '冠位十二階', 'Takamatsuzuka', 'Japanese court dress']
	}),

	// ── Arms ─────────────────────────────────────────────────────────────────────
	c('arms', {
		id: 'hwandudaedo',
		origin: 'korea',
		name: 'Gorikal',
		korean: '고리칼',
		hanja: '環頭大刀',
		kingdom: 'other',
		color: '#b08a3e',
		avatar: '/research/silla-ring-pommel-swords.jpg',
		title: 'The ring sword of the Samhan',
		tagline: 'A long straight blade with a ring at the end of the grip, and in the ring, whose it is.',
		nature:
			'THE NAME: gorikal (고리칼) is the plain Korean for “ring sword”; the scholars’ name is hwandu daedo (환두대도, 環頭大刀), the great sword with a ring head. The chronicle uses the Korean word. FINDS: from the tombs of every Samhan kingdom and Gaya: long straight single-edged swords whose grip ends in a ring. Plain rings, three rings (三累), three leaves (三葉), and rings holding a dragon or phoenix head in gilt bronze, the richest from Silla’s gold-crown tombs and Muryeong’s. NOT CLEAN: the plain iron ring sword was Han China’s too, and it reached the peninsula from there. The ornamented ring, made into a sign of the owner, is the Samhan’s own, and many of the ornamented ones found in Japan came from the peninsula. INVENTION: the chronicle’s rule of reading a man’s house in his ring.',
		arc: 'In the chronicle the ring on a gorikal is a name. Three leaves for a Silla officer, a dragon for a king’s man, a phoenix in Baekje’s gold, and a reader knows the side before the face. Beside the Tang dao, which has no ring, and the Yamato straight sword, whose grip is wrapped, the gorikal is how the reader learns which shore a blade came from.',
		examples: GORIKAL,
		aliases: ['Gorikal', '고리칼', 'Ring-Pommel Sword', 'ring-pommel sword', 'ring sword', '환두대도', '環頭大刀', 'hwandu daedo', 'hwandudaedo', 'three-leaf ring', 'dragon ring sword']
	}),
	c('arms', {
		id: 'dao',
		origin: 'china',
		name: 'Dao',
		korean: '도',
		hanja: '刀',
		kingdom: 'tang',
		color: '#a8262b',
		avatar: '/research/abroad-tang-civil-official.jpg',
		title: 'The Chinese single-edged blade',
		tagline: 'Tang’s soldier carries the straight hengdao; the chronicle draws his blade curved.',
		nature:
			'RECORD: the Tang Six Statutes (唐六典) list four kinds of dao: the ceremonial sword (儀刀), the screen sword (鄣刀), the cross sword carried at the belt (橫刀), and the long two-handed modao (陌刀) of the infantry who stopped cavalry. The hengdao was straight and single-edged, about the length of the Samhan sword, and early ones still had a ring. THE CHRONICLE’S SIGN: the curved, widening blade with the cloud-shaped pommel in the relic hall belongs to the later dao, and is used as the sign for a Chinese blade so that a reader knows it at once. That choice is invention and the label says so.',
		arc: 'The dao is Tang in the hand. The chronicle’s Tang officers wear it, and at Ansi and on the Han River the reader sees the cloud pommel come up against the ring. The modao gets its own moment: a wall of long blades that horse will not charge, which is why the gaema musa breaks itself on Tang’s line and the Goguryeo spearmen do not.',
		examples: DAO,
		aliases: ['Dao', '刀', 'Chinese sabre', 'Tang sabre', 'hengdao', '橫刀', 'modao', '陌刀', '儀刀', '鄣刀']
	}),
	c('arms', {
		id: 'chokuto',
		origin: 'japan',
		name: 'Chokutō',
		korean: '직도',
		hanja: '直刀',
		kingdom: 'yamato',
		color: '#2b2b33',
		title: 'The Yamato straight sword',
		tagline: 'Straight, single-edged, shorter than the Samhan sword, with a small guard and no ring.',
		nature:
			'FINDS: the Kofun and Asuka tombs give straight single-edged swords (直刀), many with ring pommels or round pommels that came from the peninsula; the Shōsōin keeps eighth-century ones in their fittings. The curved Japanese sword is centuries later. THE CHRONICLE’S SIGN: the grip wrapped in black cord over white, crossed so a row of diamonds runs down it. That wrap belongs to the later Japanese sword; it is used so a reader knows a Yamato blade at a glance, and the hall’s label says so.',
		arc: 'Lord Abe’s Hokuto is a chokutō. Yamato’s sword is the Samhan’s sword grown up in another country. Its smiths learned from Baekje and Gaya, and the earliest are hard to tell apart. The chronicle marks the difference by the grip, and by how the Wa hold it: often backwards along the forearm, edge out. At Baekgang the reader sees four hundred ships of them.',
		examples: CHOKUTO,
		aliases: ['Chokuto', 'Chokutō', '直刀', 'Yamato sword', 'Japanese straight sword', 'Wa sword']
	}),
	c('arms', {
		id: 'sevenstarsblade',
		origin: 'china',
		name: 'The Seven Stars on the Blade',
		korean: '칠성검',
		hanja: '七星劍',
		kingdom: 'other',
		color: '#d4b04c',
		title: 'The Northern Dipper inlaid in steel, on both sides of the sea',
		tagline: 'Seven gold stars down a blade: Hokuto in Yamato, the treasure sword in Silla.',
		nature:
			'RECORD: the Seven Stars Sword (七星剣) of Shitennō-ji in Osaka, a straight sword of the Asuka age with the Dipper inlaid in gold on the blade, is a National Treasure of Japan; the Dipper on a blade comes from the Daoist belief that the seven stars rule life, death and war. RECORD: the Samguk Sagi says that in 612 Kim Yushin took his treasure sword into the hills of Inbak to pray, and the light of the stars came down into the blade (天官垂光 降靈於寶劍). INVENTION: Lord Abe’s Hokuto, the Dipper sword of the relic hall, and that it meets Yushin’s.',
		arc: 'The Dipper is the one sky every kingdom and both empires agree on, and the chronicle puts it on a blade on each side of the sea. Hokuto is Abe’s; seven stars run down it and down its scabbard. Yushin’s treasure sword carries the same seven on the other side of the water. At Baekgang the two meet, and the stars choose. In the relic hall the Hokuto stands among the swords.',
		examples: SEVEN_STARS,
		aliases: ['Seven Stars Sword', 'Hokuto', '北斗', '七星剣', '七星劍', '칠성검', 'Dipper sword', 'Northern Dipper', 'Seven Stars']
	}),
	c('arms', {
		id: 'maekgung',
		origin: 'korea', region: 'north',
		name: 'The Maek Bow',
		korean: '맥궁',
		hanja: '貊弓',
		kingdom: 'goguryeo',
		color: '#7a4a24',
		avatar: '/research/goguryeo-muyongchong-hunting.jpg',
		title: 'The short horn bow of the north',
		tagline: 'Short enough to shoot from a horse turned backward. In Buyeo speech, a good archer is a Jumong.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 says Goguryeo’s country “gives good bows, the so-called maek bows” (出好弓 所謂貊弓是也), and that the Ye country gives the “sandalwood bow” of Lelang (檀弓). The Samguk Sagi says that in Buyeo speech a good archer was called Jumong (扶餘俗語善射爲朱蒙). FINDS: the Muyongchong hunting mural shows riders turned in the saddle loosing the short recurved bow at deer and tigers. NOT CLEAN: the composite bow is the steppe’s and China’s too; the founding of a kingdom on archery is the Samhan’s own.',
		arc: 'The bow is the founder’s virtue, and the chronicle gives it to the best and the worst alike: Jumong, who as a boy shot flies off a spinning wheel; the Hwarang who learn it before they learn letters. Archery is how a man is judged at the festivals. Jumong’s own bow is a relic in the hall; this is every other one.',
		examples: BOWS,
		aliases: ['Maek Bow', '맥궁', '貊弓', '檀弓', 'Korean horn bow', 'Goguryeo bow', 'composite bow', 'horn bow']
	}),
	c('role', {
		id: 'gaemamusa',
		origin: 'korea', region: 'goguryeo',
		name: 'Gaema Musa',
		korean: '개마무사',
		hanja: '鎧馬武士',
		kingdom: 'goguryeo',
		color: '#3a3a42',
		avatar: '/research/goguryeo-gaemamusa-mural.png',
		title: 'Armoured riders on armoured horses',
		tagline: 'Man and horse both in iron scales, the long lance couched. The heaviest thing in East Asia that moves.',
		nature:
			'FINDS: the Goguryeo murals (Anak No. 3, Samsil-chong, Ssangyeongchong) show riders in lamellar from head to ankle on horses barded in scales, with a horse mask and long lance. Horse armour and masks have been dug from Gaya (Haman) and Silla (Jjoksaem, Gyeongju), and the masks reached Japan. RECORD: the Gwanggaeto Stele (414) boasts of more than ten thousand suits of armour taken in the campaign of 407. NOT CLEAN: armoured cavalry was the steppe’s and northern China’s too in the fourth to sixth centuries; Goguryeo kept it longest and made it its sign. INVENTION: the name gaema musa as a corps, which is modern.',
		arc: 'The chronicle’s Goguryeo charges in iron. The gaema musa are what Tang has to break before it can take a single fort, and at Ansi and Juphil the reader learns what they can do on open ground and what they cannot do against a wall of modao. Every kingdom wants them and only Goguryeo can feed the horses. The attire hall dresses one; the relic hall shows the masks.',
		aliases: ['Gaema Musa', '개마무사', '鎧馬武士', 'armoured cavalry', 'Goguryeo heavy cavalry', 'cataphract', 'barded horse']
	}),

	c('arms', {
		id: 'jian',
		origin: 'china',
		name: 'Jian',
		korean: '검',
		hanja: '劍',
		kingdom: 'tang',
		color: '#3a4a5c',
		title: 'The straight double-edged sword',
		tagline: 'Two edges and a point. By the seventh century the soldier has left it, and the gentleman, the priest and the god have kept it.',
		nature:
			'RECORD: the jian (劍) is the straight sword with two edges. It was the sword of the Zhou and Han; by Tang the single-edged dao had replaced it in the ranks, and it stayed as the sword of ceremony, of Daoist rites and of rank. On the peninsula the oldest blades are double-edged too: the bronze daggers of Old Joseon. Baekje’s Seven-Branched Sword is a double-edged ritual blade. ORIGIN: Chinese. The peninsula’s two-edged blades are their own lines (the bronze daggers, Baekje’s branched sword) and have their own entries; the jian as the chronicle draws it, with its guard and long grip and its place in Daoist rite, is China’s. INVENTION: the dragon swords of the hall.',
		arc: 'In the chronicle a jian means the bearer is not a common soldier. Gods carry them: Haemosu’s Dragon-Light Sword, Haewonmek’s Dark-Light. So do Daoist masters at Yeon Gesomun’s court, and Tang envoys who will never draw one. A reader who sees two edges should think of rites before war.',
		examples: JIAN,
		aliases: ['Jian', '劍', '검', 'double-edged sword', 'straight sword', 'geom']
	}),
	c('arms', {
		id: 'qiang',
		origin: 'china',
		name: 'Qiang',
		korean: '창',
		hanja: '槍',
		kingdom: 'tang',
		color: '#6b5a44',
		title: 'The spear',
		tagline: 'The weapon that actually wins the battles. Every army of the age is mostly spears.',
		nature:
			'RECORD: the spear is the common arm of every army in the wars: Tang’s infantry, Goguryeo’s fortress lines, the long lance of the armoured rider (the 矟, shuo) in the murals. The older Chinese word is 矛 (mao); 槍 (qiang) is the usual word from Tang on. FINDS: iron spearheads by the hundred from the tombs and forts of all the Samhan kingdoms, some with a side hook for pulling riders down. Yamato’s is the hoko. ORIGIN: every army had spears; this entry is the Chinese qiang, its word and its place in the Tang ranks, and the named spears of the Tang generals. INVENTION: the named spears of the hall. The serpent spear is from Romance of the Three Kingdoms, a story of a later age.',
		arc: 'Swords are for the names; spears are for the men. The chronicle keeps the proportion honest in its battles: at Ansi and Hwangsan the lines are spears, and the hero with the sword is one man among them. The long lance is the gaema musa’s, couched under the arm.',
		examples: QIANG,
		aliases: ['Qiang', '槍', '창', 'spear', 'lance', '矛', 'mao', '矟', 'shuo', 'hoko', 'serpent spear', '蛇矛']
	}),
	c('arms', {
		id: 'ji',
		origin: 'china',
		name: 'Ji',
		korean: '극',
		hanja: '戟',
		kingdom: 'tang',
		color: '#7a2f2f',
		title: 'The Chinese halberd',
		tagline: 'A spear with a blade at its side. By Tang it stands at the gates of the great more than it fights.',
		nature:
			'RECORD: the ji (戟) joins a spear point to a side blade, and was the chief polearm of the Han armies. By Tang it was mostly a mark of rank: rows of ji stood at the gates of palaces and high officials, so many by grade (the 列戟 or 門戟). The Old Book of Tang says Xue Rengui fought with a ji. LEGEND: the fangtian huaji (方天畫戟), with a crescent on each side, is the storytellers’ halberd, Lü Bu’s in Romance of the Three Kingdoms, and they give it to Xue Rengui too; the form is later than Tang. NOT A SAMHAN WEAPON: the peninsula’s hooked spears are a different thing.',
		arc: 'In the chronicle the ji is Xue Rengui’s sign, the white-robed general Silla and Goguryeo both learn to dread. Rows of ji at a gate tell a Samhan envoy in Chang’an how great the house is before he sees its master.',
		examples: JI,
		aliases: ['Ji', '戟', '극', 'halberd', 'Chinese halberd', 'fangtian ji', '方天畫戟', '방천화극', '門戟']
	}),
	c('arms', {
		id: 'gunbian',
		origin: 'china',
		name: 'Staff and Mace',
		korean: '곤과 편',
		hanja: '棍·鞭',
		kingdom: 'tang',
		color: '#4a4a4a',
		title: 'The weapons with no edge',
		tagline: 'A staff of hard wood and a jointed bar of iron: what a man carries against armour, or when he may not shed blood.',
		nature:
			'RECORD: the staff (棍, gun) is the oldest arm there is, and the monks of Shaolin are praised on a stele of 728 for the help they gave the first Tang emperor. The iron mace or hard whip (鐵鞭, 鐧) is a bar for breaking armour; it belongs to the Song and after, and to the door gods and storytellers’ generals. INVENTION: both pieces in the hall, and their dragon and tiger names.',
		arc: 'The chronicle gives the staff to monks and the mace to Tang’s heavy men, the ones sent against the gaema musa’s iron. They are here so the set is whole: every Chinese arm a reader of Romance of the Three Kingdoms would look for.',
		examples: BLUNT,
		aliases: ['Staff and Mace', '棍', '곤', '鐵鞭', '철편', 'gun staff', 'iron mace', 'hard whip', '鐧']
	}),

	// ── Rites ────────────────────────────────────────────────────────────────────
	c('rite', {
		id: 'heavenfestivals',
		origin: 'korea',
		name: 'The Heaven Festivals',
		korean: '제천행사',
		hanja: '祭天',
		kingdom: 'other',
		color: '#c94a2a',
		title: 'Whole countries offering to Heaven, and dancing for days',
		tagline: 'Buyeo’s Welcoming Drums, Goguryeo’s Dongmaeng, Ye’s Dancing to Heaven.',
		nature:
			'RECORD, all from Records of the Three Kingdoms 30: Buyeo sacrifices to Heaven in the month the Yin reckoned first (the twelfth), with a great gathering of the whole country, drinking, eating, singing and dancing for days, called Welcoming Drums (迎鼓); Goguryeo sacrifices to Heaven in the tenth month in a great gathering called Dongmaeng (東盟); Ye sacrifices to Heaven in the tenth month, drinking, singing and dancing day and night, called Dancing to Heaven (舞天). Mahan has its rites of the fifth month and the tenth (see The Sowing and Harvest Rites). NOT SHARED: in China only the Son of Heaven offered to Heaven, on behalf of everyone. INVENTION: the drum in the relic hall, and the scenes.',
		arc: 'Here the whole people stands before Heaven, not a king on their behalf. The chronicle keeps the festivals alive through the wars: Goguryeo’s Dongmaeng goes on in the tenth month while Tang is on the Liao, and the dancing is defiance. They are also where the longing for the King for All is loudest, in a crowd that has offered to Heaven for a thousand years and is still waiting for an answer.',
		aliases: ['Heaven Festivals', '제천행사', '祭天', 'Yeonggo', '영고', '迎鼓', 'Welcoming Drums', 'Dongmaeng', '동맹', '東盟', 'Mucheon', '무천', '舞天', 'Dancing to Heaven']
	}),
	c('site', {
		id: 'goindol',
		origin: 'korea',
		name: 'Dolmens',
		korean: '고인돌',
		hanja: '支石墓',
		kingdom: 'other',
		color: '#7d776b',
		title: 'The old stones of the ancestors',
		tagline: 'A great flat stone on standing stones, in their tens of thousands, older than any king.',
		nature:
			'FINDS: tens of thousands of dolmens from the Liao basin to the south coast, a large share of all the world’s, raised in the Bronze Age, roughly the first millennium BC. The table type stands in the north and on Ganghwa; the low go-board type is southern. Gochang, Hwasun and Ganghwa are a UNESCO World Heritage site (2000). NOT SHARED: China has only scattered groups at its edge; the dolmens of northern Kyushu were raised by people from the peninsula. INVENTION: what the chronicle’s people believe about them.',
		arc: 'By the seventh century the dolmens are already a thousand years old, and nobody remembers who is under them. The chronicle’s people know only that they are the ancestors’, and they leave rice on the capstones. A general camps beside one and sleeps well. A Tang officer orders one pulled down for a wall and his men will not. They are the land’s oldest proof that the blood was here first. The relic hall has a table dolmen under “The Shared Samhan”.',
		aliases: ['Dolmen', 'Dolmens', '고인돌', '支石墓', 'table dolmen', 'goindol', 'Ganghwa dolmen']
	}),
	c('myth', {
		id: 'eggbirth',
		origin: 'korea',
		name: 'Founders Born of Eggs',
		korean: '난생 신화',
		hanja: '卵生',
		kingdom: 'other',
		color: '#e6d6a8',
		title: 'Every first king hatches',
		tagline: 'Hyukgose from a purple egg, Jumong from Yuhwa’s, Suro from a gold box of six.',
		nature:
			'LEGEND, as the records tell it: Hyukgose hatches from a purple egg found by a white horse at the well of Najeong (Samguk Yusa); Jumong from the egg Yuhwa lays after the sunlight touched her (Samguk Sagi); Suro from the first of six gold eggs that come down in a gold box at Gujibong (Samguk Yusa, Garakguk-gi); Talhae from a great egg, set adrift in a chest (Samguk Sagi). NOT SHARED: China’s Shang ancestor was conceived when his mother swallowed a bird’s egg (Shiji), but no founder of China or Yamato hatches. INVENTION: the eggs in the relic hall.',
		arc: 'In the chronicle the egg is how Heaven sends a king without a father on earth, and every royal house that wants to be believed has one. It is also where the blood begins: whoever descends from the egg descends from Heaven. The eggs stand in the relic hall under “The Shared Samhan”: the purple, the white, and the gold box.',
		aliases: ['Founders’ eggs', 'egg birth', 'born of an egg', '난생', '卵生', 'purple egg', 'gold box', 'golden eggs']
	}),
	c('rite', {
		id: 'giltshoes',
		origin: 'korea',
		name: 'Gilt Shoes for the Dead',
		korean: '금동신발',
		hanja: '金銅履',
		kingdom: 'other',
		color: '#c7a24a',
		avatar: '/research/baekje-gilt-bronze-shoes.jpg',
		title: 'Shoes no living foot could wear',
		tagline: 'Cut gilt bronze, spiked under the sole, for the long walk after.',
		nature:
			'FINDS: gilt-bronze shoes from the tombs of Baekje (Muryeong’s, Ipjeom-ri, Bujang-ri), Silla (Sikrichong, the Tomb of the Decorated Shoes), Goguryeo and Gaya: thin sheet cut in openwork, hung with spangles, some with spikes under the sole. They were made for burial; the sheet could not bear a step. NOT SHARED BY CHINA: the shoes found in Japan, at Etafunayama and elsewhere, are of the Baekje kind. INVENTION: the chronicle’s reading of the spikes as for a mountain road in the Land of the Dead.',
		arc: 'A king is buried with his crown and his shoes, and the shoes are the one thing that tells you where he is going. The chronicle gives the spikes a reason: the road to the Land of the Dead climbs, and Bari carries the dead over it. When Muryeong’s tomb is sealed, his shoes and his queen’s go in beside him. The relic hall has Baekje’s.',
		aliases: ['Gilt Shoes', '금동신발', '金銅履', 'gilt-bronze shoes', 'funeral shoes', 'shoes of the dead']
	}),

	// ── Customs ──────────────────────────────────────────────────────────────────
	c('custom', {
		id: 'bonhyang',
		origin: 'korea',
		name: 'Bonhyang',
		korean: '본향',
		hanja: '本鄕',
		kingdom: 'other',
		color: '#5b7a3a',
		title: 'The ancestral home',
		tagline: 'The place a line comes from. The closer to it, the more a person is themselves.',
		nature:
			'RECORD: 본향 means one’s original home. The clan seat (본관, 本貫), as in the Gimhae Kim or the Gyeongju Kim, is a real and lasting Korean idea, but the system as it is known took shape under Goryeo; in the Three Kingdoms, surnames and seats belong mostly to royal and noble houses. RECORD: the ancestral rites: Munmu’s rites for Suro (Samguk Yusa), and new kings going to the founder’s shrine (Samguk Sagi). NOT THE SAMHAN’S ALONE: China keeps its own ancestral seats (籍貫, 郡望). INVENTION: the bonhyang as a source of peace and strength, and the land answering its own blood (canon, Heewon, 2026-12-06).',
		arc: 'In the chronicle the land knows its own. Near their bonhyang people sleep better, heal faster, speak more steadily, and fight at their full strength; far from it they are restless and half-awake. Heroes come home to win. The captives taken to Tang after 660 and 668 are the story’s great exiles, fading for a river they can name. Behind every family’s bonhyang stand the founders’ places, Heulseunggol, Najeong and Gujibong, the bonhyang of the whole blood. See the brain note on blood, ancestry and land.',
		aliases: ['Bonhyang', '본향', '本鄕', 'ancestral home', 'bongwan', '본관', '本貫', 'clan seat']
	}),
	c('custom', {
		id: 'seook',
		origin: 'korea', region: 'goguryeo',
		name: 'The Son-in-Law’s House',
		korean: '서옥제',
		hanja: '壻屋',
		kingdom: 'goguryeo',
		color: '#b0564a',
		title: 'How Goguryeo marries',
		tagline: 'The groom kneels outside her door, and asks, and asks again.',
		nature:
			'RECORD: Records of the Three Kingdoms 30, on Goguryeo: when a marriage is agreed, the bride’s family builds a small house behind the main house, called the son-in-law’s house (壻屋). At dusk the groom comes to the door, says his name, kneels and bows, and asks to sleep with the daughter. Only after he has asked two or three times do her parents let him into the small house, and he leaves money and silk beside it. When a son is born and grown, he takes his wife home. NOT SHARED: in China the bride went to the groom’s house at once. INVENTION: the scenes.',
		arc: 'The chronicle loves this custom for what it does to a proud man. A Goguryeo general who has never asked anyone for anything kneels in the dark outside a farmhouse and says his name, and the house inside pretends not to hear. Years of marriage are lived in the bride’s family’s yard, so a Goguryeo wife keeps her own people around her, and the reader sees why Goguryeo’s women speak as they do.',
		aliases: ['Seook', '서옥제', '壻屋', 'son-in-law’s house', 'Goguryeo marriage', '데릴사위']
	}),
	c('custom', {
		id: 'levirate',
		origin: 'korea', region: 'buyeo',
		name: 'The Brother’s Widow',
		korean: '형사취수',
		hanja: '兄死妻嫂',
		kingdom: 'buyeo',
		color: '#6b3a4a',
		title: 'When the elder brother dies, the younger takes his wife',
		tagline: 'Buyeo’s custom, and the steppe’s. Goguryeo’s Queen U married two kings.',
		nature:
			'RECORD: of Buyeo, Records of the Three Kingdoms 30: “when the elder brother dies, they take his wife; the custom is the same as the Xiongnu’s” (兄死妻嫂 與匈奴同俗). RECORD: the Samguk Sagi tells how, when King Gogukcheon of Goguryeo died in 197, Queen U kept the death secret, went by night to his younger brother Yeonu, and made him King Sansang and herself his queen again. NOT SHARED BY CHINA: Confucian law forbade it; it is a northern custom, shared with the steppe. INVENTION: none in the record; the chronicle uses Queen U as the old precedent.',
		arc: 'In the chronicle the custom is old by the seventh century, and remembered. Queen U is the precedent every ambitious widow in Pyongyang is said to be studying. It shows the reader the north’s idea of the house: a wife belongs to a line, not only to a man, and the line keeps what is its own.',
		aliases: ['Levirate', '형사취수', '兄死妻嫂', 'brother’s widow', 'Queen U', '우씨']
	}),
	c('custom', {
		id: 'ssireum',
		origin: 'korea', region: 'north',
		name: 'Ssireum',
		korean: '씨름',
		hanja: '角抵',
		kingdom: 'other',
		color: '#a5744a',
		avatar: '/research/goguryeo-gakjeochong-ssireum.jpg',
		title: 'Belt wrestling',
		tagline: 'Two men, a grip on each other’s belt and thigh band, and the first knee down loses.',
		nature:
			'FINDS: the Gakjeochong, “the tomb of the wrestlers” in Ji’an (fifth century), is named for its mural of two men gripping each other in loincloths and topknots, one with a great hooked nose, while an old man watches by a tree. RECORD: wrestling (角抵) is recorded across East Asia; the grip on a cloth band round the thigh is the Korean form that comes down to the present. NOT CLEAN: China and Yamato both wrestled (the Nihon Shoki’s sumai). INVENTION: the festival bouts in the chronicle.',
		arc: 'Every festival in the chronicle has a ring of sand. Soldiers settle quarrels there instead of with knives, and a commander who throws a big man in front of his troops has bought a winter’s obedience. Kangrim wrestles; the big-nosed stranger of the Gakjeochong mural is a reminder that the Samhan has always had visitors from very far away.',
		aliases: ['Ssireum', '씨름', '角抵', 'Korean wrestling', 'belt wrestling', 'Gakjeochong wrestlers']
	}),

	// ── House and table ──────────────────────────────────────────────────────────
	c('home', {
		id: 'ondol',
		origin: 'korea', region: 'north',
		name: 'Gudeul',
		korean: '구들',
		hanja: '溫突',
		kingdom: 'other',
		color: '#b4532a',
		title: 'The warm floor',
		tagline: 'Fire under the stones. People sit, eat and sleep on the floor, and the floor is warm.',
		nature:
			'RECORD: the Old Book of Tang says of Goguryeo that in winter the people “all make long pits, and light a slow fire under them for warmth” (冬月皆作長坑 下燃熅火以取暖). FINDS: stone flues along the walls of houses in Goguryeo forts and in the Samhan villages; early gudeul heated a strip along one or two walls, and whole heated floors came later. PARTLY SHARED: north China’s kang heats a raised brick bed, not the floor; Japan never took it. INVENTION: none in the form.',
		arc: 'The gudeul is why the Samhan sit on the floor and why a Samhan house smells of smoke. The warm strip by the wall is where the old sleep and where guests are put; the cold end is for servants and for anyone in disgrace. In the chronicle a Tang soldier billeted in a Goguryeo house cannot believe the floor, and a Samhan envoy in Chang’an cannot sleep on a bed. The relic hall shows one cut open with the fire lit.',
		aliases: ['Gudeul', '구들', 'Ondol', '온돌', '溫突', 'warm floor', 'heated floor', 'underfloor heating', '長坑']
	}),
	c('home', {
		id: 'bugyeong',
		origin: 'korea', region: 'goguryeo',
		name: 'Bugyeong',
		korean: '부경',
		hanja: '桴京',
		kingdom: 'goguryeo',
		color: '#8a6a3a',
		title: 'Every house its own storehouse',
		tagline: 'No great granary: a little raised barn behind each house.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 says of Goguryeo that “there are no great storehouses; each family has its own small store, called a bugyeong” (無大倉庫 家家自有小倉 名之爲桴京). INVENTION: the chronicle draws them as small barns raised on posts, lifted off the damp; the record gives only the name.',
		arc: 'A Goguryeo village is a row of houses each with its little barn behind, up on legs against the rats and the snow. It is how a country with no great granaries could keep an army fed in a siege winter: every house holds a share. When Tang burns the countryside, it burns the bugyeong, and the reader understands why the forts can hold out and the villages cannot.',
		aliases: ['Bugyeong', '부경', '桴京', 'Goguryeo storehouse', 'raised barn']
	}),
	c('home', {
		id: 'jang',
		origin: 'korea', region: 'north',
		name: 'Jang and the Crock',
		korean: '장',
		hanja: '醬',
		kingdom: 'other',
		color: '#5a3a22',
		avatar: '/research/goguryeo-anak-kitchen.jpg',
		title: 'Fermenting: what the Samhan kitchen is built on',
		tagline: 'Soy paste, salted fish, wine. Goguryeo was known for its stores.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 says the people of Goguryeo “are good at storing and fermenting” (善藏釀). The Samguk Sagi lists the wedding gifts King Sinmun sent in 683: rice, wine, oil, honey, jang (醬), fermented soybeans (豉), dried meat and salted fish, by the cartload. FINDS: the Anak No. 3 tomb mural (357) shows a kitchen and storehouse with women at the fire and great jars. NOT THE SAMHAN’S ALONE: China fermented too; the soybean crock at the centre of every house is the peninsula’s mark. INVENTION: the chronicle’s scenes. Kimchi as it is known now, with red pepper, is a thousand years later; the age salted and pickled vegetables.',
		arc: 'Every house in the chronicle has its yard of crocks, and the crocks are its wealth and its memory. A woman who runs a house knows each jar’s year. When an army marches through, the first thing taken is the jang, and a family that has lost its crocks has lost its winter. In a wedding the jang goes with the bride.',
		examples: [
			{ name: 'Crocks of the jang yard', ko: '장독', note: 'Placed.', model: 'jang-crocks' },
			{ name: 'Storage jars of the three kingdoms', ko: '삼국의 저장 항아리', note: 'Excavated kinds.', model: 'storage-jars' }
		],
		aliases: ['Jang', '장', '醬', 'soy paste', 'fermented soybean', '豉', 'crock', '장독', 'fermenting', '善藏釀']
	}),
	// ── Added 2026-12-12: the hearth, the table and the room (the Daily life row of the relic hall) ──
	c('home', {
		id: 'siru',
		origin: 'korea',
		name: 'The Siru and the Hearth',
		korean: '시루',
		hanja: '甑',
		kingdom: 'other',
		color: '#6e6a62',
		title: 'Steam, not the frying pan: how the Samhan cook grain',
		tagline: 'A pot with holes in its floor, set over a cauldron on a clay stove. Rice cake begins here.',
		nature:
			'FINDS: the siru, an earthenware steamer whose floor is pierced with steam holes, is among the commonest pots in Three Kingdoms houses, forts and kilns, in every kingdom; the southern ones carry two bull-horn handles. Goguryeo sites give clay stoves with a fire mouth, a pot hole and a chimney at the back, and the iron stove from Unsan Yongho-dong tomb 1 copies one in metal. FINDS: the Anak tomb 3 mural (357) paints a kitchen with a woman at the stove and a steamer on it; its east side chamber shows a mill-house with a treadmill pestle and the well with its sweep. Hand querns (saddle stones) come down from the Neolithic. NOT THE SAMHAN’S ALONE: China steamed in a zeng (甑) too; the peninsula kept steaming grain and rice cake (떡) at the centre of its table. READING: the date when the rotary quern reached the peninsula; the measures of each hall piece. INVENTION: none in the forms.',
		arc: 'In the chronicle every house has its stove against the wall, and the smoke runs under the floor before it leaves. Steamed grain is what a soldier dreams of on a long march, and rice cake is what a family makes for a feast and for the dead. The women of a house are judged by their stove; a bride’s first siru of tteok is watched by her mother-in-law.',
		examples: [
			{ name: 'Siru steamer', ko: '시루', note: 'Excavated kind.', model: 'siru' },
			{ name: 'Iron cauldron', ko: '쇠솥', note: 'Excavated kind.', model: 'iron-cauldron' },
			{ name: 'Goguryeo clay stove', ko: '고구려 부뚜막', note: 'Excavated kind; the mural shows it in use.', model: 'goguryeo-stove' },
			{ name: 'Querns', ko: '갈돌과 맷돌', note: 'Excavated kinds.', model: 'querns' },
			{ name: 'Treadmill pestle', ko: '디딜방아', note: 'In the Anak tomb 3 mural.', model: 'treadmill-pestle' },
			{ name: 'Well with its sweep', ko: '두레박 우물', note: 'In the Anak tomb 3 mural.', model: 'goguryeo-well' }
		],
		aliases: ['Siru', '시루', '甑', 'steamer', 'rice steamer', 'tteok', '떡', 'stove', '부뚜막', 'hearth', 'cauldron', '솥', 'quern', '맷돌', 'treadmill pestle', '디딜방아']
	}),
	c('home', {
		id: 'maekjeok',
		origin: 'korea', region: 'north',
		name: 'Maekjeok',
		korean: '맥적',
		hanja: '貊炙',
		kingdom: 'other',
		color: '#8a3a22',
		title: 'The Maek roast',
		tagline: 'Meat seasoned before it meets the fire, and each man cuts his own with his own knife.',
		nature:
			'RECORD: the Shiming (釋名, about 200) says of maekjeok: “the whole beast is roasted, and each cuts it with his own knife; it comes from the Hu and the Maek” (貊炙 全體炙之 各自以刀割 出於胡貊之爲也). The Soushen ji (搜神記, 4th century) lists “the Qiang stew and the Maek roast” among the foreign foods that the Jin court took up from the Taishi years (265–274). READING: that the Maek (貊) here are the Buyeo–Goguryeo people, and that the roast was seasoned before cooking, the root later writers give for neobiani and bulgogi; neither is in the old texts. INVENTION: the chronicle’s feasts.',
		arc: 'In the chronicle maekjeok is the northern feast: a carcass over the fire in a Goguryeo hall, every man with a knife at his belt, the host carving first. Southerners find it barbarous and eat it anyway. It is what Tang envoys remember when they write home about Pyongyang.',
		aliases: ['Maekjeok', '맥적', '貊炙', 'Maek roast', 'bulgogi', '불고기', 'neobiani', '너비아니', '羌煮貊炙']
	}),
	c('custom', {
		id: 'juryeonggu',
		origin: 'korea', region: 'silla',
		name: 'Juryeonggu',
		korean: '주령구',
		hanja: '酒令具',
		kingdom: 'silla',
		color: '#9a6a3a',
		title: 'Silla’s fourteen-sided drinking die',
		tagline: 'Throw it, and do what the face says: dance without a sound, or let everyone flick your nose.',
		nature:
			'RECORD: found in 1975 in the mud of Wolji (Anapji), the pond of the Silla palace in Gyeongju: an oak die with six square and eight six-sided faces, cut so that each face comes up about as often. On each face is a forfeit: 禁聲作舞 dance without a sound, 衆人打鼻 let everyone flick your nose, 飮盡大笑 drain the cup and laugh aloud, 三盞一去 three cups at one go, 自唱自飮 sing alone and drink alone, 曲臂則盡 arms linked, drain it, 月鏡一曲 sing “Wolgyeong”, 醜物莫放 hold still under the dirty thing, and six more. The die burned in a drying oven during conservation; the copy in the Gyeongju National Museum was made from the photographs and measurements. READING: its size (about 4.8 cm) and the order of the faces. INVENTION: who throws it in the chronicle.',
		arc: 'Wolji was dug in 674, after the wars, and Munmu’s court feasts beside it. The die belongs to the peace: men who fought Baekje and Tang now lose at dice and have their noses flicked. In the chronicle it is thrown at the feast where the old generals are told the war is over, and the forfeit that comes up is never the one anyone wanted.',
		examples: [{ name: 'Juryeonggu of Wolji', ko: '월지 주령구', note: 'Excavated; the original is lost.', model: 'juryeonggu' }],
		aliases: ['Juryeonggu', '주령구', '酒令具', 'drinking die', 'Silla dice', 'Wolji die', 'Anapji die', '14-sided die']
	}),
	c('home', {
		id: 'tiles',
		origin: 'korea',
		name: 'Roof Tiles',
		korean: '기와',
		hanja: '瓦',
		kingdom: 'other',
		color: '#5c5a56',
		title: 'The lotus at the eaves',
		tagline: 'Each kingdom moulds its own lotus on the round tile at the end of each row, and the tiles date the ruins.',
		nature:
			'FINDS: palaces, temples and great houses of all three kingdoms were roofed in fired tile: broad concave tiles below, half-round tiles over the joints, and at the eaves a round end-tile (수막새) moulded with a lotus once Buddhism came. Goguryeo’s petals are sharp and ridged, Baekje’s broad and soft with upturned tips, Silla’s by the seventh century framed in a ring of beads. The face tile from the Yeongmyosa site in Gyeongju (7th century, Treasure 2010) is the “smile of Silla”. RECORD: the Samguk Sagi says that at Silla’s height in 880 the houses of the capital were roofed with tile, not thatch (Heongang 6). READING: the petal counts and measures of the hall’s four. INVENTION: none.',
		arc: 'A roof of tile is a claim: a temple, a palace, a rich man. The common people live under thatch. In the chronicle a burning city is seen from far off by its tile roofs falling in, and an archaeologist’s rule of thumb runs through the wiki: tell me the lotus and I will tell you the kingdom.',
		examples: [
			{ name: 'Lotus end-tiles of the three kingdoms', ko: '삼국의 연화문 수막새', note: 'Excavated kinds; the face tile is one piece.', model: 'lotus-end-tiles' },
			{ name: 'Every kind of Baekje tile', ko: '백제의 기와와 전돌', note: 'See Baekje Tiles and Bricks.', model: 'baekje-end-tiles-sabi' }
		],
		aliases: ['Roof tiles', '기와', '瓦', 'end-tile', '수막새', 'lotus tile', '연화문 수막새', 'smile of Silla', '신라의 미소', '얼굴무늬 수막새']
	}),
	c('home', {
		id: 'baekjetiles',
		origin: 'korea',
		region: 'baekje',
		name: 'Baekje Tiles and Bricks',
		korean: '백제의 기와와 전돌',
		hanja: '百濟 瓦塼',
		kingdom: 'baekje',
		color: '#6e6c68',
		title: 'The softest lotus, and a landscape underfoot',
		tagline: 'Baekje taught Japan to roof a temple, and its bricks hold the first landscapes in Korean art.',
		nature:
			'FINDS, by capital. HANSEONG (Seoul, to 475): round end-tiles (수막새) only at Pungnap-toseong, Mongchon-toseong and Seokchon-dong; the commonest is the coin pattern (전문, 錢文), a cross of doubled lines dividing four fields, found in Baekje and nowhere else; also a beast face (수면문, Pungnap 2008, compared with Eastern Jin) and the first lotus, drawn in outline inside the cross; flat tiles beaten with cord and lattice paddles. UNGJIN (Gongju, 475–538): eight broad single petals round a pod of seeds; scholars sort them by the petal’s tip, a round knob (원형돌기식), a small point (삼각돌기식) or a pointed willow leaf (판단첨형식); the Daetongsa site alone has 13 types; the brick tombs of the kings: Muryeong’s (525), built of more than 28 kinds of moulded brick, lotus in a diagonal lattice on the long faces and half a lotus on the ends, two ends making one flower; Songsan-ri tomb 6, built of coin-pattern bricks, one brick of its blocking cut 梁官瓦爲師矣 (reading disputed), and the sealing bricks of Muryeong’s tomb, one incised …士壬辰年作 (512). SABI (Buyeo, 538–660): the round-knob lotus of the palace and the temples, the lifted point, the ridged and the split petal, the whorl; stamped tiles (인각와) with the ward and grade (上部甲瓦, 前部乙瓦), a year (丁巳, 己丑) or 首府, most from Gwanbuk-ri and Busosanseong; the eight patterned bricks of Oe-ri (Treasure 343, dug 1937, National Museum of Korea): landscape, phoenix on the landscape, ghost on the landscape, ghost on a lotus, coiled dragon, phoenix, lotus and whorled cloud, each about 29 cm square and 4 cm thick; ridge-end chimi of the Busosan temple site (91.4 cm) and of Wangheungsa (123 cm, the oldest known, a temple founded in 577). IKSAN (7th century): Mireuksa’s six-petal tile (14 cm, with its round tile 39.4 cm), the seven-seed tile with traces of vermilion, the stamen-and-child-leaf type of Wanggung-ri and Mireuksa, green-glazed rafter tiles, the Mireuksa chimi (99 cm, made in two halves), and the ghost-face eave tile with honeysuckle (Jeseoksa, Mireuksa), the first patterned Baekje eave-end flat tile. RECORD: Nihon Shoki, Sushun 1 (588): Baekje sends tile-makers (瓦博士) with monks and temple carpenters to build Asuka-dera. READING: the diameters and brick sizes the sources do not give, every stroke of the moulded pictures, which edge each fragment lost. INVENTION: the Tile Masters under Manamun, in the chronicle.',
		arc: 'Baekje is the kingdom of the soft lotus and the walked-on landscape. In the chronicle its tile-makers are a guild with its own kilns and marks, the stamps are how a reader learns which ward built what, and the bricks of Oe-ri are the floor of a royal temple in Sabi. The four-brick flower that only appears when the bricks are laid together is the chronicle’s figure for Baekje itself: whole only in its joins. When Sabi burns in 660 its roofs come down in exactly these pieces, and the archaeologists of 1937 pick them up.',
		examples: [
			{ name: 'End-tiles of Hanseong', ko: '한성기 수막새', note: 'Excavated kinds; the faces drawn after the type.', model: 'baekje-end-tiles-hanseong' },
			{ name: 'Lotus end-tiles of Ungjin', ko: '웅진기 연화문 수막새', note: 'Excavated kinds, by the shape of the petal’s tip.', model: 'baekje-end-tiles-ungjin' },
			{ name: 'Lotus end-tiles of Sabi', ko: '사비기 연화문 수막새', note: 'Excavated kinds.', model: 'baekje-end-tiles-sabi' },
			{ name: 'End-tiles of Iksan', ko: '익산 수막새', note: 'Two measured pieces of Mireuksa, and kinds.', model: 'baekje-end-tiles-iksan' },
			{ name: 'Landscape brick of Oe-ri', ko: '외리 산경문전', note: 'Treasure 343.', model: 'sansumunjeon' },
			{ name: 'Phoenix on the landscape', ko: '산수봉황문전', note: 'Treasure 343.', model: 'sansubonghwangmunjeon' },
			{ name: 'Ghost on the landscape', ko: '산수귀형문전', note: 'Treasure 343.', model: 'sansugwihyeongmunjeon' },
			{ name: 'Ghost on a lotus', ko: '연화귀형문전', note: 'Treasure 343.', model: 'yeonhwagwihyeongmunjeon' },
			{ name: 'Coiled-dragon brick', ko: '반룡문전', note: 'Treasure 343.', model: 'banryongmunjeon' },
			{ name: 'Phoenix brick', ko: '봉황문전', note: 'Treasure 343.', model: 'bonghwangmunjeon' },
			{ name: 'Lotus brick', ko: '연화문전', note: 'Treasure 343.', model: 'yeonhwamunjeon' },
			{ name: 'Whorled-cloud brick', ko: '와운문전', note: 'Treasure 343.', model: 'waunmunjeon' },
			{ name: 'Lotus bricks of Muryeong’s tomb', ko: '무령왕릉 연화문 전돌', note: 'Excavated; the size is our reading.', model: 'muryeong-bricks' },
			{ name: 'Coin and written bricks of Gongju', ko: '전문전과 명문전', note: 'Excavated; the hand is ours.', model: 'gongju-inscribed-bricks' },
			{ name: 'Stamped tiles', ko: '인각와', note: 'Excavated readings; the hand is ours.', model: 'baekje-stamped-tiles' },
			{ name: 'Flat and round tiles', ko: '암키와·수키와', note: 'Excavated kinds.', model: 'baekje-roof-tiles' },
			{ name: 'Ghost-face tiles', ko: '귀면와', note: 'Excavated kinds; the faces drawn after the type.', model: 'baekje-ghost-tiles' },
			{ name: 'Chimi of the Busosan temple', ko: '부소산 절터 치미', note: 'Measured; the profile read from photographs.', model: 'chimi-busosan' },
			{ name: 'Chimi of Mireuksa', ko: '미륵사지 치미', note: 'Measured.', model: 'chimi-mireuksa' },
			{ name: 'Chimi of Wangheungsa', ko: '왕흥사지 치미', note: 'Measured; the patterns placed by us.', model: 'chimi-wangheungsa' }
		],
		aliases: ['Baekje tiles', 'Baekje bricks', '백제 기와', '백제 와당', '백제 전돌', '문양전', '외리 문양전', 'Oe-ri bricks', '인각와', 'stamped tiles', '치미', 'chimi', '전문 수막새', '무령왕릉 전돌', '梁官瓦爲師矣', '와박사', '瓦博士']
	}),
	c('home', {
		id: 'innerroom',
		origin: 'korea',
		name: 'Lamp, Table and Mirror',
		korean: '등잔·소반·거울',
		kingdom: 'other',
		color: '#3a2a22',
		title: 'The things of the inner room',
		tagline: 'A clay lamp, gilt scissors to trim its wick, a low lacquer table, a bronze mirror on its stand.',
		nature:
			'FINDS: clay oil lamps on tall pierced stands come from Silla and Gaya tombs. The gilt-bronze wick scissors from Wolji (Silla, 7th–8th century), about 25.5 cm long with half-round walls on the blades to catch the burnt wick, are the finest of their kind. Lacquer bowls, plates and fragments of low tables come from Silla, Baekje and Gaya tombs and from Wolji. King Muryeong’s tomb (Baekje, 525) gave bronze mirrors with a band of beasts round the back. Seated life on the warm floor means low tables, not high ones. READING: the table’s form, built after later soban and the lacquer finds; the mirror’s stand. INVENTION: none intended.',
		arc: 'The inner room is where the chronicle’s women hold court: the lamp trimmed with gilt scissors, a lacquer table set for one guest, the mirror that shows a queen her face the morning of a coup. Lamplight is costly; to keep a lamp burning late is a sign of rank or of trouble.',
		examples: [
			{ name: 'Clay lamp on its stand', ko: '토기 등잔', note: 'Excavated kind.', model: 'clay-lamp' },
			{ name: 'Gilt-bronze wick scissors of Wolji', ko: '월지 금동가위', note: 'Excavated.', model: 'wick-scissors' },
			{ name: 'Low lacquer table, set', ko: '옻칠 소반', note: 'Placed.', model: 'lacquer-table' },
			{ name: 'Bronze mirror of King Muryeong', ko: '무령왕릉 청동거울', note: 'Excavated; the stand is ours.', model: 'bronze-mirror' }
		],
		aliases: ['lamp', '등잔', 'wick scissors', '금동가위', 'lacquer', '옻칠', 'soban', '소반', 'bronze mirror', '청동거울']
	}),
	// ── Added 2026-12-07: more of each kingdom's own ─────────────────────────────
	c('role', {
		id: 'mudang',
		origin: 'korea',
		name: 'Mudang',
		korean: '무당',
		hanja: '巫堂',
		kingdom: 'other',
		color: '#c8423a',
		title: 'The shaman, who speaks for the spirits',
		tagline: 'She dances until the god comes into her, and then the god talks.',
		nature:
			'RECORD: the Samguk Sagi says Silla’s second king, Namhae, was called chachaung, and that in the native speech this means a shaman (次次雄 … 方言謂巫也): “the people served the spirits through shamans and honoured the sacrifices, so they feared and revered them, and called their elders by the name.” Goguryeo’s annals have kings ask shamans (巫) about illness and omens. LATER RECORD: the gut, its songs and its gods are written down from living mudang in modern times. INVENTION: the chronicle’s named mudang and what the gods say through them.',
		arc: 'In the chronicle the mudang is the one person who can walk between the realms and come back. Kings send for her and then fear what she says. She is never only a fortune-teller: in a gut she becomes the god, in front of everyone, and the god may be angry. Musok is a living faith through all the wars, and she is its priest. See Musok and Gut.',
		aliases: ['Mudang', '무당', '巫堂', '巫', 'shaman', 'chachaung', '次次雄', 'mansin', '만신']
	}),
	c('rite', {
		id: 'nangnanghunt',
		origin: 'korea', region: 'goguryeo',
		name: 'The Hunt on Nangnang Hill',
		korean: '낙랑 언덕의 사냥',
		hanja: '會獵樂浪之丘',
		kingdom: 'goguryeo',
		color: '#5e7a3a',
		title: 'Goguryeo’s spring hunt for Heaven',
		tagline: 'On the third day of the third month the king and his men hunt, and offer what they take to Heaven and the mountains.',
		nature:
			'RECORD: “Goguryeo always gathered to hunt on the hill of Nangnang on the third day of the third month of spring, and with the boar and deer they took offered to Heaven and to the spirits of the mountains and rivers” (Samguk Sagi 45, the life of Ondal). In that hunt the unknown Ondal rides first and takes the most, and the king learns his name. FINDS: the hunting murals of the Muyongchong, riders turning in the saddle to shoot. INVENTION: the hunts of the chronicle’s own years.',
		arc: 'The hunt is where a Goguryeo man is seen. A nobody who shoots well in front of the king is a nobody no longer, and Ondal is the proof every young rider knows. The chronicle stages its rivalries there: who rides beside the king, who takes the first deer, who brings home nothing.',
		aliases: ['Nangnang hunt', '낙랑 언덕', '樂浪之丘', 'spring hunt', 'third day of the third month', '삼월 삼짇날 사냥', 'Ondal’s hunt']
	}),
	c('rite', {
		id: 'oxhoof',
		origin: 'korea', region: 'buyeo',
		name: 'Reading the Ox’s Hoof',
		korean: '우제점',
		hanja: '牛蹄占',
		kingdom: 'buyeo',
		color: '#7a5a3a',
		title: 'Buyeo asks Heaven before a war',
		tagline: 'Kill an ox and look at its hoof: split, and the war goes ill; closed, and it goes well.',
		nature:
			'RECORD: “When there is war they also offer to Heaven, kill an ox and look at its hoof to divine good or ill: if the hoof is split it is ill, if it is closed it is good” (有軍事亦祭天 殺牛觀蹄以占吉凶 蹄解者為凶 合者為吉, Records of the Three Kingdoms 30, on Buyeo). INVENTION: who reads it in the chronicle.',
		arc: 'The oldest war council of the north is a dead ox and a crowd bending over its feet. Goguryeo’s kings come from Buyeo and the chronicle lets the old way survive among them: a general who will not march until the hoof is read, and a king who has it read again when he dislikes the answer.',
		aliases: ['Ox hoof divination', '우제점', '牛蹄占', 'hoof divination', 'Buyeo divination']
	}),
	c('rite', {
		id: 'horsesforthedead',
		origin: 'korea', region: 'south',
		name: 'Oxen and Horses for the Dead',
		korean: '소와 말은 죽은 이에게',
		hanja: '牛馬盡於送死',
		kingdom: 'other',
		color: '#6a5a48',
		title: 'Mahan does not ride',
		tagline: 'They do not ride their oxen or their horses. They keep them all to send off the dead.',
		nature:
			'RECORD: on Mahan, “they do not know how to ride oxen or horses; their oxen and horses are all used up in sending off the dead” (不知乘牛馬 牛馬盡於送死, Records of the Three Kingdoms 30). NOT CLEAN: the north rode, and Baekje, which grew out of Mahan, rode by the fifth century. INVENTION: none in the record; the scenes are the chronicle’s.',
		arc: 'The south and the north are different peoples in the oldest books: the north on horseback, the south on foot with its herds kept for the grave. The chronicle uses it as a first picture of the Southern Han, and lets Baekje’s cavalry be something its kings had to learn.',
		aliases: ['Mahan burial', '牛馬盡於送死', 'horses for the dead', 'Mahan does not ride']
	}),
	c('rite', {
		id: 'misogi',
		origin: 'japan',
		name: 'Misogi and Harae',
		korean: '미소기·하라에',
		hanja: '禊·祓',
		kingdom: 'yamato',
		color: '#4f7f9a',
		title: 'Yamato washes the pollution away',
		tagline: 'A god came back from the land of the dead and washed in a river, and new gods were born from the water.',
		nature:
			'LEGEND: Izanagi returns from Yomi, the land of the dead, and washes himself in a river mouth; Amaterasu, the Moon and Susanoo are born from the washing (Kojiki; Nihon Shoki). RECORD: in 676 Tenmu orders a great purification in all the provinces (四方爲大解除, Nihon Shoki); the codes of the 700s make the Great Purification of the sixth and twelfth months a state rite. INVENTION: the chronicle’s Yamato scenes.',
		arc: 'Where the Samhan calls a mudang to bargain with the dead, Yamato washes them off. The chronicle sets the two side by side: after Baekgang the Samhan survivors grieve with a gut, the Yamato survivors with water.',
		aliases: ['Misogi', 'Harae', '禊', '祓', 'Oharae', '大祓', '大解除', 'purification']
	}),
	c('rite', {
		id: 'hanshi',
		origin: 'china',
		name: 'Cold Food',
		korean: '한식',
		hanja: '寒食',
		kingdom: 'tang',
		color: '#8a8f6a',
		title: 'Days without fire before Qingming',
		tagline: 'No fire is lit for days, the food is eaten cold, and then the new fire is handed out from the palace.',
		nature:
			'RECORD: the Cold Food days before the Qingming festival, when no fire is kindled, are kept across China by the sixth century (Jingchu suishiji). LEGEND: they remember Jie Zitui, who served his lord in exile and burned to death on a mountain rather than come down to be rewarded. RECORD: under Tang the court kept them, gave officials leave, and at the end sent new fire from the palace to the great households. INVENTION: the chronicle’s scenes in Chang’an.',
		arc: 'A Samhan envoy in Chang’an in spring finds a city of cold stoves, and has to be told why. It is the kind of thing the chronicle uses to make Tang foreign: a whole capital keeping faith with a dead loyal servant, the same capital that is planning to swallow the envoy’s country.',
		aliases: ['Cold Food', '寒食', '한식', 'Hanshi', 'Jie Zitui', '介子推']
	}),
	c('myth', {
		id: 'descentfromheaven',
		origin: 'korea',
		name: 'Descent from Heaven',
		korean: '하늘에서 내려옴',
		hanja: '天降',
		kingdom: 'other',
		color: '#3f6fb0',
		title: 'The first king is sent down',
		tagline: 'Hwanung comes down to the sandalwood on Taebek, Haemosu in a chariot of five dragons, Suro’s eggs on a purple rope.',
		nature:
			'LEGEND, AS RECORDED: Hwanung, son of the Lord of Heaven, comes down with three thousand followers to the sacred sandalwood on Mount Taebek (Samguk Yusa, quoting the Gogi). Haemosu, Son of Heaven, comes down to Buyeo in a chariot of five dragons, with a hundred followers on white swans (Yi Gyubo’s Lay of King Dongmyeong, after the lost Old Samguk Sagi). At Gujibong a purple rope comes down from the sky to a gold box of six eggs, and Suro is the first to hatch (Samguk Yusa, Garak). NOT CHINA’S PATTERN: Chinese founders are given the Mandate; they do not come down. INVENTION: the chronicle’s telling.',
		arc: 'Every royal line of the Samhan says it came down from the sky, and the chronicle takes them at their word. It is also the great longing of the story: kings who came from Heaven and cannot return there, and a promise, older than any of them, of one who will.',
		aliases: ['Descent from Heaven', '천강', '天降', 'Hwanung’s descent', 'Gujibong', 'five-dragon chariot']
	}),
	c('myth', {
		id: 'tenson',
		origin: 'japan',
		name: 'The Descent of the Heavenly Grandson',
		korean: '천손강림',
		hanja: '天孫降臨',
		kingdom: 'yamato',
		color: '#9a5a8a',
		title: 'Yamato’s own coming-down',
		tagline: 'Amaterasu’s grandson comes down to a peak in Hyuga with the mirror, the jewel and the sword.',
		nature:
			'LEGEND, AS RECORDED: Ninigi, grandson of Amaterasu, comes down from the High Plain of Heaven to the peak of Takachiho in Hyuga, with the mirror, the jewel and the sword (Kojiki 712; Nihon Shoki 720). READING: the Kojiki names the peak Kujifuru, and scholars have long set it beside Gujibong, the peak where Gaya’s Suro came down; how much the myths share is argued. INVENTION: none.',
		arc: 'Yamato tells the Samhan’s kind of founding, and the chronicle lets a Samhan reader notice. When Chunchu goes to Asuka he hears that their sovereign’s line came down from the sky onto a mountain, as his own did, and the likeness is a bond and a rivalry at once.',
		aliases: ['Tenson kōrin', '天孫降臨', 'Ninigi', 'Takachiho', 'Kujifuru', 'Heavenly Grandson']
	}),
	c('site', {
		id: 'kofun',
		origin: 'japan',
		name: 'The Keyhole Mounds',
		korean: '전방후원분',
		hanja: '前方後圓墳',
		kingdom: 'yamato',
		color: '#5a7a4a',
		title: 'Yamato’s great tombs, and the law that ended them',
		tagline: 'Square in front, round behind, ringed with moats. The largest is longer than any palace.',
		nature:
			'FINDS: from the middle of the third century to about the end of the sixth, Yamato’s rulers were buried under keyhole-shaped mounds, ringed with clay figures (haniwa) and moats; the Daisen mound in Sakai is about 486 m long. RECORD: in 646 the Burial Edict limits tombs by rank and forbids the great mounds (Nihon Shoki, Taika 2). READING: the end of the mounds marks the turn to a Tang-style state. INVENTION: none.',
		arc: 'By the chronicle’s years the keyhole mounds are old hills with trees on them, and the new law has forbidden more. A Samhan envoy riding past them in Kawachi is looking at the age before Buddhism and before the codes, the Yamato of great chiefs.',
		aliases: ['Kofun', '古墳', 'keyhole mound', '前方後円墳', '전방후원분', 'haniwa', 'Daisen', 'Burial Edict', '薄葬令']
	}),
	c('site', {
		id: 'stonemoundtombs',
		origin: 'korea', region: 'silla',
		name: 'Silla’s Stone-Mound Tombs',
		korean: '돌무지덧널무덤',
		hanja: '積石木槨墳',
		kingdom: 'silla',
		color: '#7a6a4a',
		title: 'Why Silla’s gold survived',
		tagline: 'A wooden chamber, buried under a heap of river stones, under a hill of earth. No robber could dig it.',
		nature:
			'FINDS: Silla’s kings and great nobles of the fifth and sixth centuries were laid in a wooden chamber with their gold, covered with tons of river stones and then a mound of earth. When the wood rotted the stones fell in and sealed it, so the gold crowns, belts and shoes of Hwangnam Daechong, Cheonmachong and Geumgwanchong came out of the ground whole. Hwangnam Daechong is a double mound about 120 m long and over 20 m high. RECORD: by the seventh century Silla had turned to stone-chamber tombs that could be reopened. INVENTION: none.',
		arc: 'Gyeongju in the chronicle is a city among hills that are tombs. Children play on the old kings. The gold crowns the reader sees in the relic hall came out of these, and the chronicle lets its characters walk past their own ancestors every day.',
		aliases: ['Stone-mound tombs', '적석목곽분', '돌무지덧널무덤', '積石木槨墳', 'Hwangnam Daechong', 'Cheonmachong', 'Daereungwon']
	}),
	c('site', {
		id: 'steppedtombs',
		origin: 'korea', region: 'goguryeo',
		name: 'Goguryeo’s Stepped Stone Tombs',
		korean: '돌무지무덤',
		hanja: '積石塚',
		kingdom: 'goguryeo',
		color: '#6a6a6a',
		title: 'Pyramids by the Yalu',
		tagline: 'Cut stone in steps, seven high, with the king’s chamber near the top.',
		nature:
			'FINDS: Goguryeo built its royal tombs of stone in steps. The General’s Tomb at Ji’an, of about the early fifth century, is seven tiers of dressed granite about 31.6 m a side and over 12 m high, with the burial chamber in the upper tiers. Nearby stands the stele of King Gwanggaeto (414). Later Goguryeo tombs are earth mounds over stone chambers painted inside: the murals of hunts, wrestlers, the four guardian beasts. The Capital Cities and Tombs of the Ancient Koguryo Kingdom are a UNESCO site (2004). INVENTION: none.',
		arc: 'The old capital on the Yalu is a field of stone steps, and every Goguryeo noble in the chronicle knows whose bones are in which. The painted tombs are the closest thing the age has to a photograph: the chronicle’s Goguryeo dress, horses and houses are taken from their walls.',
		aliases: ['General’s Tomb', '장군총', '將軍塚', 'stepped tomb', '적석총', 'Ji’an', 'Goguryeo tombs', 'Goguryeo murals']
	}),
	c('site', {
		id: 'stonepagoda',
		origin: 'korea', region: 'baekje',
		madeBy: ['guild-builders'],
		name: 'The Stone Pagoda',
		korean: '석탑',
		hanja: '石塔',
		kingdom: 'baekje',
		color: '#8a8478',
		title: 'Baekje builds a wooden tower in stone',
		tagline: 'The pagodas of China and Yamato are of wood and brick. Baekje carved one in granite, beam by beam.',
		nature:
			'FINDS: the west pagoda of Mireuksa in Iksan copies a wooden pagoda in stone, down to the posts and brackets; in 2009 its relic deposit was found with a gold plate dated 639, saying it was given by Baekje’s queen, a daughter of Sataek Jeokdeok. The five-storey pagoda of Jeongnimsa in Buyeo still stands; after 660 Su Dingfang had his victory carved on it. READING: the stone pagoda begins in Baekje and becomes the Korean form. NOT CLEAN: the gold plate names the queen a Sataek, where the Samguk Yusa tells of Princess Seonhwa of Silla. INVENTION: none.',
		arc: 'Baekje’s beauty is in its stonework, and the chronicle makes the pagoda its sign: a wooden tower that will not burn. When Sabi falls the pagoda stands, and Tang carves its boast on it, and the stone outlasts the boast.',
		aliases: ['Stone pagoda', '석탑', '石塔', 'Mireuksa', '미륵사지 석탑', 'Jeongnimsa', '정림사지 오층석탑', 'Sataek queen']
	}),
	c('site', {
		id: 'eastmarket',
		origin: 'korea', region: 'silla',
		name: 'East Market',
		// not bare 동시: the word also means "at the same time", and the Korean name is matched in prose.
		// The hanja rides in the Korean name, so there is no separate `hanja` to print it twice; 東市 is an alias.
		korean: '동시(東市)',
		kingdom: 'silla',
		color: '#d9b13a',
		title: 'The one great market of Surabol',
		tagline: 'No coin. Cloth, grain and iron, weighed and measured under an office of ten men.',
		nature:
			'RECORD: Samguk Sagi has shops (市肆) first opened in the capital in 490 “to pass the goods of the four quarters”, the East Market set up in the first month of 509 (置京都東市), and its office, the Dongsijeon (東市典), entered under 508 with ten men: two overseers (감), two daesa, two scribes and four clerks. In 631 the rebel Chilsuk is beheaded in the East Market. West and South Markets come only in 695. Silla strikes no coin; a bolt of cloth is ten fathoms (심) long until 665. READING: where it stood is not known and nothing of it has been dug. Scholars put it east of Wolseong (Kim Chang-seok) or south of Hwangnyongsa (Bak Bang-ryong); the chronicle takes one ward east of the palace, on the road from the east gate. That it was walled, that goods stood in rows by kind, and that the office kept the scale, the measure and the hours are inferred from Tang and Japanese law. That women did the selling comes from the New Book of Tang, written of a later century. INVENTION: the gates, the thatched sheds, the dyed awnings, the drum, and every seller and price.',
		arc: 'Under Soji the roads and post stations are mended and the shops open; under Jijeung the market office is set up, and a year later the East Market itself. That the market grew from Soji’s shops is a reading. By Chunchu’s day it is where the city hears its news and tells its jokes. In 651 a storyteller there mocks the prince home from Chang’an in the emperor’s robe, while the prince’s wife stands at the next stall buying dried persimmons.',
		examples: [
			{ name: 'Iron ingots', ko: '덩이쇠', note: 'Flat waisted plates tied in tens: the south’s oldest money. They leave the tombs in the early 500s.', model: 'iron-ingots' },
			{ name: 'A bolt of hemp', ko: '베 한 필', note: 'Ten fathoms to the bolt until 665. Cloth and grain pay for everything.' },
			{ name: 'The bale and the measure', ko: '섬, 말', note: 'Grain is counted in bales (섬) and measures (말, 되). The straw bale is a reading; no measure has been dug.' }
		],
		// "the East Market" is here so that the shorter name "the East" does not take the words first
		aliases: ['East Market', 'the East Market', '東市', 'Dongsijeon', '동시전', '東市典', 'Seorabeol market', 'Surabol market']
	}),
	c('custom', {
		id: 'gyeongdang',
		origin: 'korea', region: 'goguryeo',
		name: 'Gyeongdang',
		korean: '경당',
		hanja: '扃堂',
		kingdom: 'goguryeo',
		color: '#4a5a7a',
		title: 'The street halls where the young read and shoot',
		tagline: 'In every quarter a great hall where the unmarried boys read by day and night and practise archery.',
		nature:
			'RECORD: “They love books. Even in the houses of gatekeepers and grooms, they build great halls at the crossroads called gyeongdang, where the young men read and practise archery day and night until they marry” (Old Book of Tang 199). INVENTION: the chronicle’s gyeongdang scenes and teachers.',
		arc: 'Goguryeo is not only riders. The chronicle’s Goguryeo boys learn the classics and the bow in the same hall, and the poorest of them can. It is the north’s answer to Silla’s hwarang: no bone rank at the door.',
		aliases: ['Gyeongdang', '경당', '扃堂', 'Goguryeo school', 'street hall']
	}),
	c('custom', {
		id: 'onelegbow',
		origin: 'korea', region: 'goguryeo',
		name: 'Kneeling on One Leg',
		korean: '한 다리를 펴고 절함',
		hanja: '跪拜申一脚',
		kingdom: 'goguryeo',
		color: '#6a4a3a',
		title: 'How a Goguryeo man bows, and walks',
		tagline: 'He kneels with one leg stretched out behind him, and he never walks when he can run.',
		nature:
			'RECORD: in Goguryeo, “when they kneel to bow they stretch out one leg, unlike Buyeo; they go everywhere at a run” (跪拜申一脚 與夫餘異 行步皆走, Records of the Three Kingdoms 30). INVENTION: how the chronicle draws it.',
		arc: 'A bow tells a reader who someone is before a word is said. The chronicle’s Goguryeo men drop to one knee with the other leg flung back, ready to stand, and cross a courtyard at a trot; a Silla courtier bowing beside them looks slow and soft.',
		aliases: ['Goguryeo bow', '跪拜申一脚', 'one-legged bow', '行步皆走']
	}),
	c('custom', {
		id: 'blamedking',
		origin: 'korea', region: 'buyeo',
		name: 'The King Who Answers for the Harvest',
		korean: '흉년의 책임을 진 왕',
		hanja: '歸咎於王',
		kingdom: 'buyeo',
		color: '#8a6a2a',
		title: 'In Buyeo a bad year is the king’s fault',
		tagline: 'When rain and drought go wrong and the grain fails, they say the king must be changed, or killed.',
		nature:
			'RECORD: “By the old custom of Buyeo, when floods and droughts come out of season and the five grains do not ripen, they lay the blame on the king; some say he should be replaced, some that he should be killed” (舊夫餘俗 水旱不調 五穀不熟 輒歸咎於王 或言當易 或言當殺, Records of the Three Kingdoms 30). INVENTION: the chronicle’s scenes.',
		arc: 'The northern king is a man Heaven answers through, and when Heaven stops answering he is the one who pays. The chronicle keeps the old fear alive among Goguryeo’s nobles: a king in a famine year counts his friends.',
		aliases: ['Buyeo king blamed', '歸咎於王', 'sacral king', 'king and harvest']
	}),
	c('custom', {
		id: 'gabae',
		origin: 'korea', region: 'silla',
		name: 'Gabae, the Weaving Contest',
		korean: '가배',
		hanja: '嘉俳',
		kingdom: 'silla',
		color: '#b0703a',
		title: 'The first Hangawi',
		tagline: 'Two princesses lead the women of the six quarters in a month of weaving; the losers feast the winners on the fifteenth of the eighth month.',
		nature:
			'RECORD (with a legendary date): King Yuri divides the women of the six quarters into two teams under two princesses; from the sixteenth of the seventh month they spin hemp every day until late at night, and on the fifteenth of the eighth the losing side provides wine and food for the winners, with songs, dances and games, “and this was called gabae”. A woman of the losing side dances and sighs “hoeso, hoeso”, and the song made from it is the Hoesogok (Samguk Sagi 1, Yuri 9). The Book of Sui says that on the fifteenth of the eighth month Silla’s king holds music and has his officials shoot for prizes. INVENTION: the chronicle’s gabae of its own years.',
		arc: 'The full moon of the eighth month is Silla’s night. The chronicle puts its lovers and its plots in the crowd: the losing team’s laughter, the princesses keeping score, a girl singing hoeso, hoeso while a man she will never marry watches her.',
		examples: [
			{ name: 'Hemp of the gabae', ko: '가배의 삼', note: 'Placed.', model: 'gabae-hemp' },
			{ name: 'Backstrap loom and spindle', ko: '허리베틀과 가락바퀴', note: 'Excavated parts; the loom’s form is a reading.', model: 'loom' }
		],
		aliases: ['Gabae', '가배', '嘉俳', 'Hoesogok', '회소곡', '會蘇曲', 'Hangawi', '한가위', 'Chuseok', 'weaving contest']
	}),
	c('custom', {
		id: 'hyangga',
		origin: 'korea', region: 'silla',
		name: 'Hyangga',
		korean: '향가',
		hanja: '鄕歌',
		kingdom: 'silla',
		color: '#9a4a6a',
		title: 'Songs in Silla’s own words',
		tagline: 'Korean songs written with borrowed Chinese characters, sung by monks, hwarang and lovers.',
		nature:
			'RECORD: Silla wrote its own songs in Chinese characters used for their sound and sense (hyangchal). Fourteen survive in the Samguk Yusa and eleven in the life of the monk Gyunyeo. In 888 Queen Jinseong had a collection made, the Samdaemok; it is lost (Samguk Sagi 11). LEGEND: the Song of Seodong, with which the Baekje prince wins Silla’s Princess Seonhwa, and the Song of the Comet, which clears a comet from the sky in King Jinpyeong’s reign (Samguk Yusa). INVENTION: the chronicle’s own songs.',
		arc: 'Silla’s court speaks Chinese and sings Korean. A hyangga is how a monk mourns his sister and a hwarang praises his master, and the chronicle uses the songs as spells: a song that moves a comet, a song that spreads a rumour through the capital until it comes true.',
		aliases: ['Hyangga', '향가', '鄕歌', 'Seodongyo', '서동요', 'Hyeseongga', '혜성가', 'Samdaemok', '삼대목', 'hyangchal']
	}),
	c('custom', {
		id: 'polo',
		origin: 'china',
		name: 'Polo',
		korean: '격구',
		hanja: '擊鞠',
		kingdom: 'tang',
		color: '#a07a3a',
		title: 'The Tang court’s game on horseback',
		tagline: 'Riders with crooked sticks after a ball the size of a fist, on a field rolled flat and oiled.',
		nature:
			'RECORD: Taizong is said to have heard that the westerners loved polo and to have watched it played in Chang’an (Feng Yan’s record of the eighth century). FINDS: the mural of Prince Zhanghuai’s tomb (706) shows a match of riders in futou on galloping horses. READING: the game came east from Persia and Central Asia. INVENTION: the chronicle’s matches. Korea took up gyeokgu later; in the seventh century it is Tang’s.',
		arc: 'In Chang’an the princes play polo, and a game is where a young man is noticed, and sometimes where he breaks his neck. The chronicle sends a Samhan hostage onto the field, and how he plays is the first thing the Tang court knows of him.',
		aliases: ['Polo', '擊鞠', '擊毬', '격구', 'jiju', 'Tang polo']
	}),
	c('custom', {
		id: 'kugatachi',
		origin: 'japan',
		name: 'Kugatachi, the Trial by Boiling Water',
		korean: '구가타치',
		hanja: '盟神探湯',
		kingdom: 'yamato',
		color: '#6a8a9a',
		title: 'Yamato settles a lie with a cauldron',
		tagline: 'Each man swears by the gods and puts his hand into boiling water. The true are not burned.',
		nature:
			'RECORD (of the legendary age): in the reign of Ingyō the clans had confused their names and ranks, so each was made to swear and put his hand into boiling water at Amakashi Hill; the true came out unharmed, the false were scalded, and the names were set right (Nihon Shoki, Ingyō 4). The Book of Sui says the Wa test suspects with boiling water and with snakes in a jar. INVENTION: the chronicle’s scene.',
		arc: 'Where Silla argues a matter until no one dissents, and Goguryeo fights it out, Yamato puts its hand in the pot. The chronicle keeps it as a memory that Asuka is trying to forget while it writes its new codes.',
		aliases: ['Kugatachi', '盟神探湯', 'trial by boiling water', 'ordeal', 'Amakashi']
	}),
	c('dress', {
		id: 'silverflowers',
		origin: 'korea', region: 'baekje',
		name: 'Silver Flowers',
		korean: '은꽃 관식',
		hanja: '銀花冠飾',
		kingdom: 'baekje',
		color: '#9aa2ad',
		title: 'The ornament of a Baekje minister’s cap',
		tagline: 'A stem of silver with budding branches, standing at the front of a black cap. The king’s are gold.',
		nature:
			'RECORD: ranks one to six “wear purple and adorn the cap with silver flowers” (Samguk Sagi 24); the Tang histories say the same. FINDS: silver ornaments of one stem with budding side branches, folded from a single sheet, from Baekje tombs at Nonsan, Buyeo and Namwon and elsewhere; King Muryeong’s gold pair (Gongju, 525) stands 30.7 and 29.2 cm, pierced like flame. INVENTION: whose flowers are whose in the chronicle.',
		arc: 'A Baekje minister is a black cap with a small silver tree on it. In a crowd the chronicle’s reader can count Baekje’s great men by the glints. When Sabi falls the flowers are pulled off the caps and kept.',
		aliases: ['Silver flower ornament', '은화관식', '銀花冠飾', '은제관식', 'Muryeong gold ornaments', '무령왕 금제관식']
	}),
	c('dress', {
		id: 'goldearrings',
		origin: 'korea', region: 'silla',
		name: 'Silla’s Gold Earrings',
		korean: '신라 금귀걸이',
		hanja: '太環耳飾',
		kingdom: 'silla',
		color: '#d4a017',
		title: 'Thick rings and long drops, for men too',
		tagline: 'A hollow gold ring as thick as a finger, and below it leaves and granules on chains.',
		nature:
			'FINDS: the tombs of Gyeongju are full of gold earrings: a thick hollow ring (태환) or a thin one, a middle ball, and a pendant of leaves, made with granulation and filigree. Earrings come from men’s graves as well as women’s. READING: in Silla a pair of gold earrings went with rank, not only with beauty. INVENTION: the chronicle’s pairs.',
		arc: 'Silla glints. Its men wear gold at the ear, and the chronicle uses it: Chunchu’s earrings catch the light in the Tang court, where men do not wear them, and he is laughed at, and he does not take them off.',
		aliases: ['Silla earrings', '태환이식', '太環耳飾', 'gold earrings', '금귀걸이', 'Bomun-dong earrings']
	}),
	c('rite', {
		id: 'incenseburner',
		origin: 'korea', region: 'baekje',
		madeBy: ['guild-founders', 'baekyeonsu'],
		name: 'The Gilt-Bronze Incense Burner of Baekje',
		korean: '백제 금동대향로',
		hanja: '百濟金銅大香爐',
		kingdom: 'baekje',
		color: '#b08d3a',
		title: 'A mountain of the immortals, with a phoenix on top',
		tagline: 'A dragon holds up a lotus; the lid is a mountain full of men, beasts and five musicians; the smoke comes out of the hills.',
		nature:
			'FINDS: found in 1993 in a pit at the temple site of Neungsan-ri, Buyeo, beside the royal tombs: a gilt-bronze burner 61.8 cm high. A dragon holds the bowl, a lotus; the lid is a mountain of seventy-four peaks with figures and animals and five musicians, and a phoenix stands on top. National Treasure. READING: it belongs to the royal temple of the late sixth century, and its mountain of immortals joins Daoist and Buddhist images. INVENTION: its place in the chronicle.',
		arc: 'The finest thing Baekje left. The chronicle sets it burning in the royal temple at Sabi, and in 660 someone buries it in a pit of mud so Tang will not take it, where it lies for thirteen hundred years. In the relic hall it stands among the crowns.',
		aliases: ['Baekje incense burner', '금동대향로', '百濟金銅大香爐', 'Neungsan-ri', 'gilt-bronze incense burner']
	}),
	c('home', {
		id: 'wheelcup',
		origin: 'korea', region: 'gaya',
		name: 'Gaya’s Cups on Wheels',
		korean: '가야 수레바퀴 토기',
		hanja: '車輪附角杯',
		kingdom: 'gaya',
		color: '#6a5a4a',
		title: 'Grey stoneware made for the dead',
		tagline: 'A drinking horn set on two wheels, fired hard and grey.',
		nature:
			'FINDS: Gaya’s potters made hard grey stoneware fired in tunnel kilns, and some of it in strange shapes for the grave: horn cups set on wheels, vessels in the shape of a horse and rider, a boat, a house. The same stoneware went to Yamato, where it became Sue ware. INVENTION: their use in the chronicle.',
		arc: 'Gaya is gone before the chronicle’s wars, but its potters are not. The chronicle lets a Gaya-born general keep a wheeled cup from his grandfather’s tomb country, and drink from it once, the night before a battle.',
		examples: [
			{ name: 'Gaya wheel cup', ko: '가야 수레바퀴 뿔잔', note: 'Two horn cups on two wheels. Excavated.', model: 'gaya-wheel-cup' },
			{ name: 'Ara Gaya flame-window pedestal dish', ko: '아라가야 불꽃무늬 굽다리접시', note: 'Flame-shaped windows cut in the foot. Excavated.', model: 'gaya-flame-cup' },
			{ name: 'Horse-rider horn cup', ko: '기마인물형 뿔잔', note: 'An armoured rider on an armoured horse. Excavated.', model: 'rider-horn-cup' }
		],
		aliases: ['Gaya wheel cup', '수레바퀴 토기', 'horn cup on wheels', 'Gaya stoneware', 'Sue ware', '스에키']
	}),
	c('arms', {
		id: 'helmets',
		origin: 'korea',
		name: 'Helmets',
		korean: '투구',
		hanja: '冑',
		kingdom: 'other',
		color: '#5a5f66',
		title: 'Iron for the head, from the four shores',
		tagline: 'Silla rivets upright plates; Goguryeo puts horns and wings on its riders; Tang and Yamato each have their own.',
		nature:
			'FINDS: Samhan helmets are built of long iron plates riveted upright into a bowl (종장판주), with a neck guard of lames; they come from the tombs of Silla and Gaya above all. Goguryeo’s are painted in the tomb murals, some with horns or a crest of wings. Tang’s are a round bowl with flaps at the ears; Yamato’s have a prow at the front (衝角付冑). NOT CLEAN: the entry is filed as Korean because most of its pieces are; the Tang and Yamato helmets are their own, and their notes say so. INVENTION: the named helmets of Eulji, Yeon Gesomun and Gyebek.',
		arc: 'In the chronicle a helmet tells a rider’s country before his banner does. The relic hall stands them all in one row so a reader learns them at a glance.',
		examples: [
			{ name: 'Silla helmet of upright plates', ko: '신라 종장판주', note: 'Long plates riveted upright. Excavated.', model: 'silla-helm' },
			{ name: 'Cone helmet of Muryuk', ko: '무력의 투구', note: 'The Gaya helm with its purple plume. Placed with Kim Muryuk.', model: 'muryuk-helm', id: 'relic-muryuk-cone-helm' },
			{ name: 'Goguryeo horned helmet', ko: '고구려 뿔 투구', note: 'Recorded in the murals.', model: 'goguryeo-helm' },
			{ name: 'Goguryeo winged helmet', ko: '고구려 날개 투구', note: 'Recorded in the murals.', model: 'goguryeo-iron-helm' },
			{ name: 'Winged helmet of the palace guard', ko: '고구려 근위 날개 투구', note: 'Placed.', model: 'goguryeo-wing-helm', id: 'clothing-wing-helmet' },
			{ name: 'Eulji Mundeok’s horned helmet', ko: '을지문덕의 뿔 투구', note: 'Invention.', model: 'eulji-helm' },
			{ name: 'Yeon Gesomun’s winged helmet', ko: '연개소문의 날개 투구', note: 'Invention.', model: 'gesomun-helm' },
			{ name: 'Gyebek’s helmet', ko: '계백의 투구', note: 'Invention.', model: 'baekje-helm' },
			{ name: 'Baekje lacquered helmet', ko: '백제 옻칠 투구', note: 'Placed, after the lacquered armour of Gongsanseong.', model: 'baekje-lacquer-helm' },
			{ name: 'Tang helmet', ko: '당 투구', note: 'Chinese, not Samhan. Recorded.', model: 'tang-helm' },
			{ name: 'Yamato prowed helmet', ko: '왜 충각부주', note: 'Japanese, not Samhan. Excavated.', model: 'yamato-helm' }
		],
		aliases: ['Helmet', 'Helmets', '투구', '冑', 'jongjangpanju', '종장판주']
	}),
	c('myth', {
		id: 'samjogo',
		origin: 'korea', region: 'goguryeo',
		name: 'The Three-Legged Crow',
		korean: '삼족오',
		hanja: '三足烏',
		kingdom: 'goguryeo',
		color: '#1a1a1a',
		title: 'The bird that lives in the sun',
		tagline: 'A black crow with three legs inside a gold disc: Goguryeo’s sun.',
		nature:
			'FINDS: the three-legged crow inside the sun is painted in the Goguryeo tombs (Ohoe tomb 4 and others), opposite the toad in the moon, and cut in gilt-bronze openwork from Jinpa-ri. NOT CLEAN: China has the crow in the sun too, from the Han; Goguryeo made it its own sign. INVENTION: its place on the chronicle’s banners and blades.',
		arc: 'In the chronicle the crow is Goguryeo’s sun and its pride: on the crown, on the Five Crow Blades, on Haemosu’s cap in feathers. When Goguryeo falls, the crow is the last thing taken down.',
		examples: [
			{ name: 'Sun-crow openwork plaque', ko: '진파리 해뚫음무늬 금동장식', note: 'Gilt-bronze, the crow in a ring of flame. Excavated.', model: 'sun-crow' },
			{ name: 'The Five Crow Blades', ko: '연개소문의 오도', note: 'The crow on every pommel. Invention.', model: 'gesomun-swords', id: 'sword-gesomun' },
			{ name: 'Crow Cap of Haemosu', ko: '해모수의 오우관', note: 'The crow in feathers. Recorded as myth.', model: 'crow-cap', id: 'relic-haemosu-crow-cap' }
		],
		aliases: ['Samjogo', 'Samjok-o', '삼족오', '三足烏', 'three-legged crow', 'sun crow']
	}),
	c('myth', {
		id: 'cheonbuin',
		origin: 'korea',
		name: 'The Three Heavenly Seals',
		korean: '천부인',
		hanja: '天符印',
		kingdom: 'joseon',
		color: '#2f6b5a',
		title: 'What Hwanung brought down from Heaven',
		tagline: 'Three seals of Heaven, never named: the chronicle reads them as a sword, a mirror and a bell.',
		nature:
			'RECORD (Samguk Yusa 1, quoting the lost Gogi): Hwanin gave his son Hwanung three heavenly seals (天符印三箇) and sent him down to Mount Taebek. The record does not say what they were. FINDS: the bronze age of Old Joseon buries its chiefs with a bronze dagger, a fine-lined mirror and bells, and scholars read the seals as these. INVENTION: the chronicle’s three.',
		arc: 'The founder’s regalia: a sword to rule, a mirror to see, a bell to call. The chronicle keeps the bell (the Octagonal Bell of Hwanung) as the one you hear.',
		examples: [
			{ name: 'Sword of Joseon', ko: '조선의 검', note: 'Dangun’s sword. Invention, after the bronze daggers.', model: 'sword-of-joseon' },
			{ name: 'Fine-lined bronze mirror', ko: '다뉴세문경', note: 'Thirteen thousand lines on a hand’s breadth of bronze. Excavated.', model: 'mirror' },
			{ name: 'Octagonal Bell of Hwanung', ko: '환웅의 팔주령', note: 'Eight bells on a star. Excavated kind; the owner is myth.', model: 'paljuryeong', id: 'relic-dangun-paljuryeong' },
			{ name: 'Bronze daggers of Old Joseon', ko: '비파형·세형동검', note: 'The lute-shaped and the slender. Excavated.', model: 'bronze-daggers' }
		],
		aliases: ['Cheonbuin', '천부인', '天符印', 'Three Heavenly Seals', 'Three Seals']
	}),
	c('role', {
		id: 'saja',
		origin: 'korea',
		name: 'The Death Messengers',
		korean: '저승사자',
		hanja: '差使',
		kingdom: 'underworld',
		color: '#1b1b22',
		title: 'The ones sent to fetch the dead',
		tagline: 'A black hat, a red warrant with a name on it, and no arguing.',
		nature:
			'LEGEND (the bonpuri of Jeju, Chasa bonpuri): the death-messenger Kangrim is sent from the Land of the Dead with a red warrant (적패지) to fetch a soul, and the messengers go in threes. The tall black gat they wear on the stage and screen is later. INVENTION: the chronicle’s messengers, their hat and Kangrim’s red skein.',
		arc: 'In the chronicle they are the Land of the Dead’s officers: Kangrim at their head, his warrant in his sleeve. The living call them 저승사자; the court calls him 강림.',
		examples: [
			{ name: 'Hat of the death-messengers', ko: '저승사자의 갓', note: 'Invention.', model: 'reaper-gat' },
			{ name: 'Crimson Warrant of Kangrim', ko: '강림의 적패지', note: 'Legend, in the bonpuri.', model: 'crimson-warrant', id: 'relic-kangrim-crimson-warrant' },
			{ name: 'Red String of Kangrim', ko: '강림의 적실타래', note: 'Invention.', model: 'red-skein', id: 'relic-kangrim-red-string' }
		],
		aliases: ['Jeoseung saja', '저승사자', 'death messenger', 'reaper', '차사']
	}),
	c('home', {
		id: 'gudeok',
		origin: 'korea', region: 'tamla',
		name: 'The Gudeok',
		korean: '구덕',
		kingdom: 'tamla',
		color: '#b08a4a',
		title: 'Jeju’s bamboo basket',
		tagline: 'Split bamboo, a low oblong, carried on the back; water jars, babies and offerings go in it.',
		nature:
			'RECORD: the 구덕 is Jeju’s own basket, kept in the island’s folk museums; the surviving pieces are of the 19th and 20th centuries. PLACED: no record shows it in Tamla’s time; standing it among Tamla’s things is the chronicle’s guess.',
		arc: 'Hallakgungi carries the flowers of the Western Flower Field in one.',
		examples: [
			{ name: 'Jeju bamboo basket', ko: '제주 구덕', note: 'Placed.', model: 'gudeok' },
			{ name: 'Basket of the Western Flower Field', ko: '서천꽃밭의 구덕', note: 'Hallakgungi’s. Invention.', model: 'flower-basket' }
		],
		aliases: ['Gudeok', '구덕', 'Jeju basket']
	}),
	c('dress', {
		id: 'gyerimdagger',
		name: 'The Gyerim-ro Dagger',
		korean: '계림로 보검',
		hanja: '鷄林路寶劍',
		kingdom: 'other',
		color: '#c9a23a',
		title: 'A jewelled dagger from the far west, in a Silla grave',
		tagline: 'Gold, garnets and a scabbard of cells: made a long way west of Silla.',
		nature:
			'FINDS: found in 1973 in tomb 14 on Gyerim-ro, Gyeongju: a short dagger in a gold scabbard set with garnets in cloisonné cells, 36 cm long. Treasure 635. NOT CLEAN: it was not made in Silla or China; its goldwork matches pieces from Kazakhstan and the Black Sea, and it came east along the steppe. It is filed here with no origin flag because none of the three fits.',
		arc: 'The chronicle uses it as proof that Silla’s gold road ran far past Chang’an.',
		aliases: ['Gyerim-ro dagger', '계림로 보검', '鷄林路寶劍', 'jewelled dagger']
	}),
	c('custom', {
		id: 'ironmoney',
		origin: 'korea', region: 'south',
		name: 'Iron Money',
		korean: '덩이쇠',
		hanja: '鐵鋌',
		kingdom: 'gaya',
		color: '#6b3a22',
		title: 'Plates of iron that markets counted like coin',
		tagline: 'Flat, waisted plates of forged iron, in three sizes, laid in tens: the south’s money and its raw metal at once.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 on the Byeonjin: “in every market they buy with iron, as in China they use coin” (諸市買皆用鐵 如中國用錢), and they supply it to the two commanderies. FINDS: the plates (덩이쇠, 鐵鋌), waisted in the middle and flared at both ends, in Gaya and Silla tombs from the 3rd to the 6th century: Daeseong-dong (Gimhae), Bokcheon-dong (Busan), Hwangnam Daechong and Geumgwanchong (Gyeongju). They come in graded sizes, sorted as large (31 to 60 cm), middle (11 to 30) and small (7 to 11), in bundles of five or ten. Hwangnam Daechong’s south mound held 86 large and 1,246 middle plates, about half a tonne. At Bokcheon-dong 22 twenty large plates lay in two rows on the tomb floor with the coffin set on them, and at Geumgwanchong about seven hundred lined the space round the coffin. READING: that the graded sizes worked as values, as coins of different weights do. Where the iron came from, and why it made Gaya, is told under The Iron of Byeonhan.',
		arc: 'In the chronicle a Gaya house shows its wealth the way a Silla house shows gold: a stack of iron plates by the wall, counted in tens. A bride-price, a fine, a ship’s cargo to Wa are named in plates. The dead lie on them. When Gaya falls, Silla’s tombs fill with them, and the reader sees where the iron went.',
		examples: [
			{ name: 'Three bundles of ten', ko: '덩이쇠 묶음', note: 'Large, middle and small, after Daeseong-dong, Bokcheon-dong and Hwangnam Daechong. The cords are the hall’s.', model: 'iron-ingots' }
		],
		aliases: ['Iron money', 'iron ingots', 'deongisoe', '덩이쇠', '鐵鋌', '철정', 'iron plates', '판상철부']
	}),
	c('custom', {
		id: 'clothmoney',
		origin: 'korea',
		name: 'Cloth Money',
		korean: '베와 모시',
		hanja: '布',
		kingdom: 'other',
		color: '#b8ab8c',
		title: 'Tax, pay and price, counted in bolts',
		tagline: 'Hemp for everyone, ramie for the fine, silk for the court: a bolt of cloth was a sum of money.',
		nature:
			'RECORD: Book of Sui 81 on Goguryeo: a household pays five bolts of cloth and five seok of grain a year; wanderers pay once in three years, ten of them sharing one bolt of fine cloth. Book of Zhou on Baekje: taxes in cloth, silk, silk thread, hemp and rice. Records of the Three Kingdoms 30: the Han grow hemp and weave cloth, and a Goguryeo groom leaves “money and silk” at the bride’s house. Tang law (唐六典 3) measures silk by the 匹 of four zhang and hemp by the 端 of five. READING: the Samhan kingdoms’ own bolt length and width are not recorded; the hall follows Tang’s, about 53 cm wide and twelve metres long. The fold is ours.',
		arc: 'The people wear their money. A farmer’s white jacket and the bolts he owes the state are the same hemp, and the white of the Samhan begins as tax cloth bleached in the sun. In the chronicle the clerk at the fort counts bolts against his tablet, a widow pays her husband’s debt in ramie, and Silla’s envoys carry bolts to Chang’an as gifts.',
		examples: [
			{ name: 'A bolt of hemp', ko: '베 한 필', note: 'Coarse and grey-beige, folded and tied. Length and fold after Tang.', model: 'hemp-bolt' },
			{ name: 'A bolt of ramie', ko: '모시 한 필', note: 'Finer, paler, with a sheen.', model: 'ramie-bolt' }
		],
		aliases: ['Cloth money', 'bolt of cloth', 'hemp', 'ramie', '베', '모시', '麻布', '紵布', '필', '匹', 'cloth tax']
	}),
	c('custom', {
		id: 'wuzhu',
		origin: 'china',
		name: 'Wuzhu',
		korean: '오수전',
		hanja: '五銖錢',
		kingdom: 'other',
		color: '#4f6b55',
		title: 'The coin that came with the commanderies',
		tagline: 'Round bronze, a square hole, five zhu by weight: the first coin the Samhan held, and never their own.',
		nature:
			'RECORD: first cast in 118 BC under Han Wudi and kept, through many issues, until the 7th century; about 2.5 cm across, a square hole about 1 cm wide, a raised rim on both faces and round the hole on the back; 五 to the right of the hole and 銖 to the left, its weight. FINDS in Korea: Nangnang (Pyongyang); Daho-ri tomb 1, Changwon (three coins, with brushes, a scraping knife and balance weights, 1st century BC); Sanji harbour, Jeju (four, with Wang Mang’s coins); and the Liang iron wuzhu (cast from 523) laid as the price of the ground on King Muryeong’s land deed of 525. RECORD (money and trade): no kingdom of the Samhan struck coin of its own; Korea’s first is Goryeo’s, after 996. READING: that in the south the coin was a prized foreign token more than a day’s money.',
		arc: 'The chronicle never shows a Samhan coin, because there was none. It shows the wuzhu in the hands of traders and the dead: a Byeonhan chief buried with three beside his brushes, and a Baekje king paying the gods of the earth in Liang coin for his grave.',
		examples: [
			{ name: 'Han wuzhu, loose and strung', ko: '오수전', note: 'After the coins of Daho-ri and Nangnang, shown as dug.', model: 'wuzhu' },
			{ name: 'Liang iron wuzhu on Muryeong’s deed', ko: '무령왕릉 매지권과 오수전', note: 'About ninety, laid on the land deed of 525.', model: 'muryeong-land-tablet' }
		],
		aliases: ['Wuzhu', 'Wu Zhu', '오수전', '五銖錢', '五銖', 'Han coin', 'cash coin']
	}),
	c('custom', {
		id: 'mokgan',
		origin: 'korea',
		name: 'Mokgan',
		korean: '목간',
		hanja: '木簡',
		kingdom: 'other',
		color: '#a68a5c',
		title: 'Writing on wood, and what the Haman tags tell',
		tagline: 'Slips of pine written with brush and ink, scraped clean and written again: the files, labels and letters of the kingdoms.',
		nature:
			'RECORD: Book of Liang 54 says Silla had no writing and cut notches in wood as its pledge (無文字 刻木爲信). FINDS: by the 6th century the offices wrote on wood. Haman Seongsan fort (about 561–592) gave 309 tablets, 250 with ink, most of them cargo tags tied to sacks of grain: on average 16.3 × 2.3 × 0.6 cm, of pine, with a pair of V notches or a hole for the string, naming a place, a village, a man, the grain and the measure (稗石, one seok of barnyard millet; 稗發, one pack-load). The Wolseong moat in Gyeongju gave about 130 tablets in 1985–86 and more since: documents, tags, writing practice, some four-sided, among them a letter asking leave to buy paper. Baekje’s Neungsan-ri temple site gave 24, from 7.8 to 46 cm, and Buyeo a four-sided ration tablet (支藥兒食米記). The brush is older: Daho-ri tomb 1 (1st century BC) held five lacquered brushes with a scraping knife.',
		arc: 'Mokgan show a state learning to count itself: who paid, how much, from which village, to which fort. Their grammar is half Korean, written in Chinese characters bent to Silla words, the seed of idu. The chronicle’s clerks write on them, scrape them and write again, and the tags on the sacks are how the reader follows the grain from a village to a siege.',
		examples: [
			{ name: 'Tally stick and Haman cargo tags', ko: '각목과 하찰목간', note: 'The notched tally before writing; the tags after it. The places on the tags are real, the villages and men ours.', model: 'tally-and-tags' },
			{ name: 'A bundle of tablets and the four-sided letter', ko: '목간 묶음과 사면목간', note: 'After the Wolseong moat tablets.', model: 'mokgan-bundle' },
			{ name: 'Inkstone, brush and scraping knife', ko: '다족벼루·붓·삭도', note: 'Baekje’s many-footed inkstone; Daho-ri’s double-ended brush and knife.', model: 'inkstone-set' }
		],
		aliases: ['Mokgan', '목간', '木簡', 'wooden tablets', 'wooden slips', 'cargo tags', '하찰', 'Haman tablets', 'Wolseong tablets']
	})
];
