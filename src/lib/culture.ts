/**
 * Culture: how people lived in seventh-century East Asia, as wiki profiles (`entity: 'culture'`).
 *
 * The shelf is for ways of living, not for one heirloom (that is a relic) or one named thing a
 * character owns. Hair, dress, arms by kind, rites, customs, the house and the table. The Samhan
 * things come first, and the neighbours' are here so a reader can tell them apart at a glance:
 * the topknot against the faji and the mizura, the ring sword against the dao and the chokuto.
 *
 * Every entry keeps the record apart from the chronicle's reading. `nature` says RECORD (with
 * the source), FINDS, LEGEND, and INVENTION; `arc` says what the chronicle does with it. Where a
 * thing was not the Samhan's alone, the entry says so (see `docs/brain/world/shared-samhan.md`).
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
	{ name: 'Sangtu, the topknot', ko: '상투', note: 'Wound up on the crown and tied; worn bare, or under the feather cap. Record and murals.', model: 'hair-topknot-man' },
	{ name: 'Twin knots of a boy', ko: '쌍상투', note: 'A knot at either side of the crown, before the day the hair is wound up. Named in studies of the Goguryeo murals; giving it to boys in general is ours.', model: 'hair-horns-boy' },
	{ name: 'Loose hair', ko: '풀어헤친 머리', note: 'A mourner’s, a shaman’s, or a man’s whose topknot has been cut. Invention.', model: 'hair-loose-man' },
	{ name: 'A monk’s shaven head', ko: '삭발', note: 'The one Samhan man with no topknot: he gave the hair up with the world.', model: 'hair-none-man' }
];

const HAIR_SAMHAN_WOMEN: Example[] = [
	{ name: 'The wound braid of Silla', ko: '얹은머리', note: 'Braided, wound round the head, dressed with coloured silk and pearls (Book of Sui).', model: 'hair-wound-woman' },
	{ name: 'A Baekje maiden’s coil', ko: '백제 처녀 머리', note: 'Coiled on the crown with one tail left behind; parted in two when she marries (Zhou Shu).', model: 'hair-coil-woman' },
	{ name: 'A girl’s braid', ko: '땋은머리', note: 'One braid down the back, a ribbon at its end. Let-down hair is a girl’s in the murals.', model: 'hair-braid-girl' },
	{ name: 'Jjok, the knot on the nape', ko: '쪽머리', note: 'Drawn back smooth and pinned low. Named among the women’s hair of the Goguryeo murals (read about, not looked at).', model: 'hair-nape-woman' },
	{ name: 'Dressed hair with side locks', ko: '푼기명머리', note: 'Raised, with one lock let down before each ear. Named in the same studies; the form is ours.', model: 'hair-locks-woman' },
	{ name: 'Raised hair', ko: '올린머리', note: 'Piled on the crown and behind it: a wife’s. The plain form is the hall’s.', model: 'hair-updo-woman' }
];

const HAIR_TANG: Example[] = [
	{ name: 'The high knot', ko: '고계 (高髻)', note: 'One tall knot on the crown, filled out with false hair. Tomb murals and figurines.', model: 'hair-high-woman' },
	{ name: 'The half-turned knot', ko: '반번계 (半翻髻)', note: 'A tall knot whose top is turned over: read as the early Tang court’s fashion. The form is ours from descriptions.', model: 'hair-flip-woman' },
	{ name: 'The twin-ring knot', ko: '쌍환계 (雙環望仙髻)', note: 'Two tall rings standing on the crown, pinned with a comb. Goguryeo’s noblewomen wore ringed hair too.', model: 'hair-chignon-woman' }
];

const HAIR_YAMATO: Example[] = [
	{ name: 'Mizura', ko: '미즈라', note: 'A loop bound at each ear (Kojiki, haniwa, the Shotoku portrait).', model: 'hair-mizura-man' },
	{ name: 'An Asuka lady’s hair', ko: '아스카 여인 머리', note: 'Full over the brow, the tail turned up behind. From a general account, not checked against the Takamatsuzuka murals: the form is ours.', model: 'hair-sickle-woman' }
];

const GORIKAL: Example[] = [
	{ name: 'Gorikal of the tombs', ko: '삼한 고리칼', note: 'The plain kind dug from every kingdom’s graves: an iron ring, a long straight blade. Excavated.', model: 'hwandudaedo' },
	{ name: 'Treasure Sword of Yushin', ko: '유신 보검', note: 'The sword the starlight entered at Inbak in 612 (Samguk Sagi). The form is the hall’s.', model: 'saingeom', id: 'relic-yushin-treasure-sword' },
	{ name: 'Dragon Sword of Chunchu', ko: '춘추의 용검', note: 'A dragon in the ring. Invention.', model: 'chunchu-sword', id: 'sword-chunchu' },
	{ name: 'Three-ring sword of Kim Bupmin', ko: '법민의 삼루환두대도', note: 'Three rings joined, the Silla officer’s kind; placed with the crown prince.', model: 'three-ring-sword' },
	{ name: 'Sea Dragon Sword of Munmu', ko: '문무왕의 해룡검', note: 'The king who would be a dragon in the East Sea. Invention.', model: 'sea-dragon-sword', id: 'sword-munmu' },
	{ name: 'Heavenly Horse Sword of Bidam', ko: '비담의 천마검', note: 'Invention.', model: 'horse-sword', id: 'sword-bidam' },
	{ name: 'Gyebek’s sword', ko: '계백의 검', note: 'A phoenix in Baekje’s ring, after the swords of Muryeong’s tomb.', model: 'muryeong-sword', id: 'sword-gyebek' },
	{ name: 'Five swords of Yeon Gesomun', ko: '연개소문의 오도', note: 'He wore five swords at once (Samguk Sagi, the Tang histories).', model: 'gesomun-swords', id: 'sword-gesomun' }
];

const DAO: Example[] = [
	{ name: 'Tang sabre', ko: '당 도', note: 'The chronicle’s sign for a Chinese blade: curved, cloud pommel, no ring.', model: 'tang-dao' },
	{ name: 'Sabre of the Red Dragon', ko: '적룡도', note: 'Invention.', model: 'dragon-sabre' },
	{ name: 'Green Dragon crescent blade', ko: '청룡언월도', note: 'The great pole-sabre of Guan Yu in Romance of the Three Kingdoms. The form is Song or later; the hall carries it as legend.', model: 'crescent-blade' }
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
	{ name: 'Straight sword of the Black Dragon', ko: '흑룡검', note: 'Invention.', model: 'dragon-jian' },
	{ name: 'Paired swords of the Red Fowl', ko: '주작 쌍고검', note: 'Two blades in one scabbard, as Liu Bei carries in Romance of the Three Kingdoms.', model: 'paired-swords' },
	{ name: 'Seven-Branched Sword', ko: '칠지도', note: 'Baekje’s double-edged ritual blade with six branches, kept at Isonokami Shrine. Record.', model: 'chiljido', id: 'relic-chiljido' },
	{ name: 'Dragon-Light Sword of Haemosu', ko: '용광검', note: 'The sun god’s sword (legend, in Yi Gyubo’s lay of King Dongmyeong). The form is the hall’s.', model: 'dragon-sword', id: 'relic-haemosu-dragon-sword' },
	{ name: 'Dark-Light Sword of Haewonmek', ko: '명광검', note: 'Wholly the chronicle’s. Invention.', model: 'myeonggwang-sword', id: 'sword-haewonmek' },
	{ name: 'Bronze daggers of Old Joseon', ko: '비파형·세형 동검', note: 'The double-edged bronze blades of the first kingdom. Excavated.', model: 'bronze-daggers' }
];

const QIANG: Example[] = [
	{ name: 'Spear of the White Dragon', ko: '백룡창', note: 'Invention.', model: 'dragon-spear' },
	{ name: 'Serpent spear of the Black Tortoise', ko: '현무 장팔사모', note: 'Zhang Fei’s spear in Romance of the Three Kingdoms: a wavy blade that widens to a snake’s head below a forked tongue. About 3.15 m here; its name’s eighteen spans is a storyteller’s boast.', model: 'serpent-spear' },
	{ name: 'Hand spear of Echi', ko: '에치의 데야리', note: 'A short spear for one hand (手槍). The form is of much later Japan; the chronicle gives it to Echi no Takutsu as his sign. His death at Baekgang is in the Nihon Shoki.', model: 'teyari' }
];

const JI: Example[] = [
	{ name: 'Fangtian huaji of Xue Rengui', ko: '방천화극', note: 'The halberd the storytellers give Xue Rengui: a spear point with a crescent blade on each side. The Old Book of Tang says only that he fought with a ji.', model: 'fangtian-ji' }
];

const BLUNT: Example[] = [
	{ name: 'Staff of the Blue Dragon', ko: '청룡곤', note: 'Invention.', model: 'dragon-staff' },
	{ name: 'Iron mace of the White Tiger', ko: '백호 철편', note: 'The jointed iron bar (鐵鞭), a later weapon of the storytellers. Invention.', model: 'iron-mace' }
];

export const CULTURE: Person[] = [
	// ── Hair and body ────────────────────────────────────────────────────────────
	c('hair', {
		id: 'sangtu',
		sphere: ['korea'],
		name: 'Sangtu',
		korean: '상투',
		hanja: '髻',
		kingdom: 'other',
		color: '#2b2622',
		avatar: '/research/goguryeo-gakjeochong-ssireum.jpg',
		title: 'The Samhan man’s topknot',
		tagline: 'The hair is never cut. It is wound up on the crown, and the feathers go over it.',
		nature:
			'RECORD: the account of the Han in Records of the Three Kingdoms 30 says the men go “bare-headed, with the topknot showing” (魁頭露紒), which struck the Chinese writer as wild. The Shiji says that when Wiman came east to Old Joseon he “wound his hair up in a topknot and put on the clothes of the barbarians” (魋結蠻夷服): the topknot was how he passed for one of them. FINDS: the Goguryeo tomb murals show it on wrestlers, hunters and servants, bare or under the feather cap. NOT THE SAMHAN’S ALONE: Chinese men also gathered their hair on the crown, but kept it under a cap or the futou; going out with the knot bare was what marked the Samhan. INVENTION: the chronicle’s reading of it as a vow.',
		arc: 'Hair is a gift from the parents and is not cut. A boy’s is let down and braided; on the day he is a man it is wound up on the crown and pinned, and from then on he is counted. The jougwan sits over it, its feathers standing up from the knot. In the chronicle a man whose topknot is cut has lost his place, and no one needs to be told what it means. In the attire hall the topknot is the default head of every Samhan man.',
		aliases: ['Sangtu', '상투', 'topknot', 'Korean topknot', '魁頭露紒', '魋結'],
		examples: HAIR_SAMHAN_MEN
	}),
	c('hair', {
		id: 'braidedhair',
		sphere: ['korea'],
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
		sphere: ['china'],
		name: 'Faji',
		korean: '발계',
		hanja: '髮髻',
		kingdom: 'tang',
		color: '#1f1b2b',
		avatar: '/research/abroad-yongtai-court-ladies.jpg',
		title: 'The Chinese bun, and the Tang court’s towering hair',
		tagline: 'A man’s knot under black gauze; a court lady’s hair built up like a cloud.',
		nature:
			'RECORD: a Chinese man of the Tang gathered his hair into a knot on the crown (髻), held it with a pin, and covered it: with the black gauze futou at work, a cap at court. He was not seen bare-headed in public. Tang women wore the hair high: the tomb murals and figurines of the seventh and early eighth centuries (Princess Yongtai’s tomb, 706) show tall knots, half-turned buns (半翻髻) and towering cloud shapes, filled out with false hair and pins of gold and jade. INVENTION: none in the form; the chronicle only sets it beside the Samhan styles.',
		arc: 'In the chronicle the faji is the first thing a Samhan eye sees of Chang’an. The men are all covered; the women’s hair stands a hand higher than any in Surabol. When Silla’s court takes Tang dress in 649, the men’s futou comes with it, and for a generation the halls of Surabol are divided by what sits on a head.',
		aliases: ['Faji', '髮髻', 'Chinese topknot', 'Tang hair', 'high bun', '高髻', '半翻髻', 'cloud hair'],
		examples: HAIR_TANG
	}),
	c('hair', {
		id: 'mizura',
		sphere: ['japan'],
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
		id: 'tattoo',
		sphere: ['korea', 'japan'],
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
		sphere: ['korea'],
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
		sphere: ['korea'],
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
		sphere: ['korea', 'china', 'japan'],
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
		sphere: ['korea', 'china'],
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
		sphere: ['japan'],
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
		sphere: ['korea'],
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
		sphere: ['china'],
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
		sphere: ['japan'],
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
		sphere: ['korea', 'china', 'japan'],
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
		sphere: ['korea'],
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
	c('arms', {
		id: 'gaemamusa',
		sphere: ['korea'],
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
		sphere: ['korea', 'china', 'japan'],
		name: 'Jian',
		korean: '검',
		hanja: '劍',
		kingdom: 'tang',
		color: '#3a4a5c',
		title: 'The straight double-edged sword',
		tagline: 'Two edges and a point. By the seventh century the soldier has left it, and the gentleman, the priest and the god have kept it.',
		nature:
			'RECORD: the jian (劍) is the straight sword with two edges. It was the sword of the Zhou and Han; by Tang the single-edged dao had replaced it in the ranks, and it stayed as the sword of ceremony, of Daoist rites and of rank. On the peninsula the oldest blades are double-edged too: the bronze daggers of Old Joseon. Baekje’s Seven-Branched Sword is a double-edged ritual blade. SHARED: all three worlds have it, and in all three it is the older and the more sacred shape. INVENTION: the dragon swords of the hall.',
		arc: 'In the chronicle a jian means the bearer is not a common soldier. Gods carry them: Haemosu’s Dragon-Light Sword, Haewonmek’s Dark-Light. So do Daoist masters at Yeon Gesomun’s court, and Tang envoys who will never draw one. A reader who sees two edges should think of rites before war.',
		examples: JIAN,
		aliases: ['Jian', '劍', '검', 'double-edged sword', 'straight sword', 'geom']
	}),
	c('arms', {
		id: 'qiang',
		sphere: ['korea', 'china', 'japan'],
		name: 'Qiang',
		korean: '창',
		hanja: '槍',
		kingdom: 'tang',
		color: '#6b5a44',
		title: 'The spear',
		tagline: 'The weapon that actually wins the battles. Every army of the age is mostly spears.',
		nature:
			'RECORD: the spear is the common arm of every army in the wars: Tang’s infantry, Goguryeo’s fortress lines, the long lance of the armoured rider (the 矟, shuo) in the murals. The older Chinese word is 矛 (mao); 槍 (qiang) is the usual word from Tang on. FINDS: iron spearheads by the hundred from the tombs and forts of all the Samhan kingdoms, some with a side hook for pulling riders down. Yamato’s is the hoko. SHARED: by all. INVENTION: the named spears of the hall. The serpent spear is from Romance of the Three Kingdoms, a story of a later age.',
		arc: 'Swords are for the names; spears are for the men. The chronicle keeps the proportion honest in its battles: at Ansi and Hwangsan the lines are spears, and the hero with the sword is one man among them. The long lance is the gaema musa’s, couched under the arm.',
		examples: QIANG,
		aliases: ['Qiang', '槍', '창', 'spear', 'lance', '矛', 'mao', '矟', 'shuo', 'hoko', 'serpent spear', '蛇矛']
	}),
	c('arms', {
		id: 'ji',
		sphere: ['china'],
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
		sphere: ['china'],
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
		sphere: ['korea'],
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
	c('rite', {
		id: 'goindol',
		sphere: ['korea'],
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
	c('rite', {
		id: 'eggbirth',
		sphere: ['korea'],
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
		sphere: ['korea', 'japan'],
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
		sphere: ['korea', 'china'],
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
		sphere: ['korea'],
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
		sphere: ['korea'],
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
		sphere: ['korea', 'china', 'japan'],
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
		sphere: ['korea'],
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
		sphere: ['korea'],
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
		sphere: ['korea', 'china'],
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
		aliases: ['Jang', '장', '醬', 'soy paste', 'fermented soybean', '豉', 'crock', '장독', 'fermenting', '善藏釀']
	})
];
