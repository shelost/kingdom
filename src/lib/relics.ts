/**
 * Relics of the chronicle — wiki profiles under Objects (`entity: 'relic'`),
 * beside swords, instruments and clothing.
 *
 * A relic is one thing, not a kind of thing. The plate is "Object of Possessor"
 * (Sacred Flame of Momal). The "of …" clause is drawn lighter, the way a surname
 * is. Korean is one word: the possessor stem and the object touch (모말성화), and
 * the stem is the lighter half. Some Korean names are 순우리말 and do not carry
 * the person's name (푸르미르띠, 하늘쇠갓); 팔주령 keeps its classical reading.
 *
 * The Bihyung door charm is not a relic: it is a charm any gate can paste,
 * not one object. It stays on his profile as a world icon. The same shelf
 * holds the Samsin painting, the Samsin table, Heaven’s General, and the
 * Underground Girl — kinds of thing, not one heirloom.
 *
 * A place can be a relic. The Yearning Stone of Chisul is the ridge and the
 * object. `placeId` points at the map site; the plate stays "Object of Possessor".
 *
 * Boards are existing `static/` files only — never invent a new icon for a relic.
 */

import type { LifeEvent, Person } from '$lib/people';

/** One piece of a relic plate. */
export interface RelicSpan {
	text: string;
	/** Lighter possessor: English "of Momal", or the Korean stem 모말. */
	light?: boolean;
}

/** English, Korean, and hanja plates for one relic. Korean and hanja never insert a space. */
export interface RelicPlates {
	en: RelicSpan[];
	ko: RelicSpan[];
	/** Split only when both halves are hanja (毛末聖火). Otherwise the profile hanja is whole. */
	hanja: RelicSpan[] | null;
}

interface RelicDef {
	id: string;
	/** Used when the plate is not "Object of Possessor" (posts, household paintings). */
	name?: string;
	/** Bold object name. With `of`, the English plate is "{object} of {of}". */
	object?: string;
	/** Possessor. Rendered as the lighter "of {of}". */
	of?: string;
	/** Whole Korean name when it does not split into a possessor stem. */
	ko?: string;
	/** Lighter Korean stem. Drawn with no space before `koObject`. */
	koOf?: string;
	/** Bold Korean object, touching `koOf`. */
	koObject?: string;
	hanja?: string;
	/** Lighter hanja stem, touching `hanjaObject` (毛末 + 聖火). */
	hanjaOf?: string;
	hanjaObject?: string;
	altNames?: string[];
	kingdom: Person['kingdom'];
	color: string;
	title: string;
	/** Omitted when the relic is a place with no picture yet. */
	board?: string;
	/** Map place, when the site and the heirloom are the same thing. */
	placeId?: string;
	build: string;
	tagline: string;
	arc: string;
	/** Person ids who kept, wore, or proved themselves on this object. */
	owners?: string[];
	ownersLabel?: string;
	/** Guild and/or maker ids, guild first. */
	madeBy?: string[];
	events?: LifeEvent[];
}

const RELIC_DEFS: RelicDef[] = [
	{
		id: 'sadaham-feather-cap',
		object: 'Feather Cap',
		of: 'Sadaham',
		koOf: '사다함',
		koObject: '차미',
		altNames: ['Sadaham’s jougwan', '사다함의 조우관', '사다함 깃털모자', 'First Class feather cap', '斯多含 鳥羽冠'],
		kingdom: 'silla',
		color: '#6fa8ff',
		title: 'Ice-blue feather cap of the God of the Hwarang',
		board: '/hat_jougwan_worn.png',
		build: 'Small black lacquered jougwan with two long barred pheasant feathers; ice-blue #6fa8ff silk cord and plume accents — Sadaham’s alone, not the yard’s generic feather cap.',
		tagline: 'Two feathers. Ice-blue cord. First Class never took it off.',
		arc: 'Every Samhan man wears a feather cap. This one is his. Ice-blue silk in the cords, the same colour as the cloth under his armour, worn from the First Class hunt through the Gaya ropes. When the Cloud King’s lacquer cup bounced, it hit these feathers, not his skull. He is buried beside Mugwan. The cap stays on a peg in the yard. The shape becomes the house jougwan. The ice-blue is how you know which boy wore it. A hundred years later a sixteen-year-old ties that same cap under a padded helm and rides it into the Baekje line at the Yellow Mountain. Gyebek has the helm taken off. The feathers are what the line sees when the boy is put back on the horse. The cap does not come home.',
		owners: ['sadaham', 'gwanchang'],
		ownersLabel: 'Worn by',
		events: [
			{ year: 560, where: 'Surabol, the Hwarang yard', label: 'Tied on for the First Class hunt.' },
			{ year: 564, where: 'Surabol, a peg in the yard', label: 'He is buried beside Mugwan. The cap is not. The yard keeps the ice-blue on a peg.' },
			{ year: 660, where: 'Hwangsan Field', label: 'Gwanchang ties it under a padded helm and rides it into the Baekje line. When the helm comes off, the feathers are what the line sees coming back. It does not return to the peg.' }
		]
	},
	{
		id: 'momal-fire',
		object: 'Sacred Flame',
		of: 'Momal',
		koOf: '모말',
		koObject: '성화',
		hanjaOf: '毛末',
		hanjaObject: '聖火',
		altNames: ['Momal Fire', '모말불', '毛末火', 'Momal’s blue fire', 'Jesang’s stake', 'Wood Island fire', '모말의 푸른 불'],
		kingdom: 'silla',
		color: '#5B8CFF',
		title: 'The blue fire that burned Park Jesang',
		board: '/pl_momal_fire.png',
		build: 'A timber stake / cross on Wood Island, wrapped in reed and pitch, crowned with a column of BLUE fire — not ordinary orange — the colour the Wa fire turned when it took him.',
		tagline: 'They lit him. The fire went blue. Then they took the head.',
		arc: 'On Wood Island the Wa stand Park Jesang on hot iron, then on a stake. The fire that eats him turns blue — not a metaphor the chronicler invented later, the colour the flame actually took. Silla remembers the blue before it remembers the name Jesang. Children on the south shore still say a blue pillar when they mean a man who stayed so someone else could sail. Nulji promised both names would last. The fire kept the one the roofs shouted.',
		owners: ['jesang'],
		ownersLabel: 'Burned on',
		events: [{ year: 418, where: 'Wood Island', label: 'The fire goes blue. Then the head. The blue stays in the telling. The stake does not travel.' }]
	},
	{
		id: 'ulbul-paeraengi',
		object: 'Bamboo Hat',
		of: 'Ulbul',
		koOf: '을불',
		koObject: '패랭이',
		altNames: ['Ulbul’s Paeraengi', 'Ulbul’s Paraengi', '을불의 패랭이', '乙弗 平涼子', 'merchant hat', 'salt-seller’s hat', '패랭이', 'Ulbul’s satgat'],
		kingdom: 'goguryeo',
		color: '#C4A574',
		title: 'Straw merchant hat of the salt years',
		board: '/obj_ulbul_hat.png',
		build: 'Low woven bamboo-and-straw 패랭이 (merchant’s coolie hat), brim wide enough to hide a prince’s face, a red cloth tail hanging off the crown; salt grit in the weave.',
		tagline: 'A prince’s silk came off. This stayed on until the cavern.',
		arc: 'The night Dolgo’s house drinks, Eulbul runs in prince-silk and loses it. What he keeps is a merchant’s 패랭이 — the salt-seller’s brim Jaemo finds for him on the Biryu. Changjori kneels in the mud under that brim and is sent away. At the cavern mouth Jumong meets a hat before he meets a king. Micheon opens the granaries; the 패랭이 is hung up and never worn to court. He still answers to salt merchant. Three centuries later Yeon Gesomun takes the same hat down. All summer, while he bows for his father’s seal, the brim is how Pyongyang is invited to think he has learned his place. The night of the banquet it goes back on the peg. The man who walks in has nothing on his head. A humble hat is a costume. He only needed it until the doors were shut.',
		owners: ['micheon', 'gesomun'],
		ownersLabel: 'Worn by',
		events: [
			{ year: 294, where: 'The Biryu, the salt road', label: 'Put on so a prince’s face can travel.' },
			{ year: 300, where: 'Jumong Cavern', label: 'Comes off at the cavern mouth when he says yes. Hung up. Never worn to court.' },
			{ year: 642, where: 'Pyongyang', label: 'Yeon takes it down for the summer he spends bowing for his father’s seal. The Summit reads the brim as humility. The night of the banquet it is back on the peg. He walks in bare-headed.' }
		]
	},
	{
		id: 'seohyun-blue-headband',
		object: 'Silk Band',
		of: 'Seohyun',
		ko: '푸르미르띠',
		altNames: ['Seohyun’s Blue Headband', '서현의 푸른 머리띠', '舒玄 靑巾', 'sky-blue headband', 'Gaya-blue brow band', '서현 머리띠'],
		kingdom: 'silla',
		color: '#3E8EF0',
		title: 'Sky-blue silk tied across the brow',
		board: '/ch_kim_seohyun.png',
		build: 'Long sky-blue #3E8EF0 silk headband tied across the brow with trailing tails — the same blue that peeks from his collar and sash; worn under the helm or alone in the steam.',
		tagline: 'Gaya blood. Silla blue. The first Kim the steam loved.',
		arc: 'Muryuk’s helm goes on the stand the morning Seohyun is born. What the son wears instead is a sky-blue band — not Gaya purple, not yet Yushin’s marshal ribbon. He ties his boy’s first hwarang band with a spare length of this silk. The original stays whole. In the cavern the goddesses see the blue before they hear the surname. On the eighth night of Radiance the boots are beside the bed; the headband is still on the peg. After that it hangs in Chunchu’s study, beside the cone. The man who does the arithmetic keeps the two proofs of the house he married on the wall. They are not seals. They do not leave the room.',
		owners: ['seohyeon'],
		ownersLabel: 'Worn by',
		events: [
			{ year: 570, where: 'The Gaya-Kim house, Surabol', label: 'Tied across his brow. Gaya blood, Silla blue.' },
			{ year: 609, where: 'The Hwarang yard', label: 'A length of the same silk ties Yushin’s Class 51 band. The original stays whole.' },
			{ year: 647, where: 'The steam cavern', label: 'A ghost. The blue is what the sisters know first.' },
			{ year: 654, where: 'Chunchu’s study, Surabol', label: 'Hung on the wall beside Muryuk’s cone. Chunchu’s house keeps both. Neither goes to war again.' }
		]
	},
	{
		id: 'muryuk-cone-helm',
		object: 'Cone Helmet',
		of: 'Muryuk',
		ko: '하늘쇠갓',
		altNames: ['Gaya cone helm', '고깔', 'Muryuk’s helm', '무력 투구'],
		kingdom: 'gaya',
		color: '#8B5CF6',
		title: 'Tall steel cone, purple plume',
		board: '/obj_muryuk_helmet.png',
		build: 'Tall conical Gaya helm (고깔) in steel, purple #8B5CF6 cloth at the plume only. It stays on from the ford through Gwansan, and comes off the morning Seohyun is born.',
		tagline: 'It stayed on through the surrender. It came off for a son.',
		arc: 'He holds the ford at seventeen with this on his head, and he does not take it off for the council, or for the wedding, or for the ditch where a king of Baekje dies. Silla lets him keep the purple plume. At Great Gaya a boy cuts the captives’ ropes and tells him everyone under the sky came out of a mother’s womb. The helm still does not come off that day. It comes off at dawn, the morning his own son is in his arms, and it stays on the stand by the door. Years later the stand is Chunchu’s study. The cone and Seohyun’s blue band hang on that wall together. The God King never sends for either. Silla’s proofs are a house’s, not a throne’s.',
		owners: ['muryuk'],
		ownersLabel: 'Worn by',
		events: [
			{ year: 532, where: 'The ford, then Surabol', label: 'On at the ford. It does not come off for the council, the wedding, or Gwansan.' },
			{ year: 570, where: 'The Gaya-Kim house, Surabol', label: 'Seohyun is born. At dawn the helm goes on the stand by the door.' },
			{ year: 654, where: 'Chunchu’s study, Surabol', label: 'Moved onto the study wall, beside Seohyun’s blue band. Chunchu’s house. It does not go out again.' }
		]
	},
	{
		id: 'jumong-bow',
		object: 'Mulberry Bow',
		of: 'Jumong',
		koOf: '주몽',
		koObject: '활',
		altNames: ['Bow of Jumong', '주몽의 활', '朱蒙弓', 'Holy King’s bow', 'crow-bow', 'Tabal’s unbent bow', '신왕의 활'],
		kingdom: 'goguryeo',
		color: '#e8563f',
		title: 'Mulberry recurve the hall could not bend',
		board: '/obj_jumong_bow.png',
		build: 'Mulberry recurve, dark grain, a red-wrapped grip and trailing red tip-ribbons; tan quiver wrapped in red cloud-pattern. The limb that will not bend for another man’s hands.',
		tagline: 'Tabal could not pull the string. A merchant’s son, centuries later, could.',
		arc: 'Haemosu’s son carries it before the river of turtles. Tabal’s hall puts it in the chieftain’s hands and the limb does him no courtesy. Later halls hang it in the Holy King’s shrine. Gesomun kneels under it after the banquet and does not touch the string. When Pyongyang falls the bow is among what the north cannot keep, and it comes south. Two hundred years after Munmu it is on a stand at Songak. Men who claim Goguryeo’s blood try it and fail. Wang Geon strings it and draws it. That is the God King’s proof, and it is a man’s proof. 용광검 stays with the sun. 보검 stays in a Silla tomb. The Iron Helmet of Chunjiwang stays in heaven. The completing king bends the one limb a hall once could not bend.',
		owners: ['jumong', 'wanggun'],
		ownersLabel: 'Drawn by',
		events: [
			{ year: -37, where: 'The Amnok, then Jolbon', label: 'On his back across the river. Goryeo is founded with it in the hall.' },
			{ where: 'Tabal’s hall', label: 'The chieftain cannot pull the string. The limb does him no courtesy.' },
			{ year: 642, where: 'Jumong Cavern', label: 'Hung in the holy king’s shrine. Gesomun prays under it after the banquet. He does not try the string.' },
			{ year: 668, where: 'Pyongyang, then the road south', label: 'The kingdom falls. The bow is among what the north cannot keep. It travels.' },
			{ year: 918, where: 'Songak, the Holy King’s shrine', label: 'On a stand. Captains who claim the blood try the string and fail. Wang Geon strings it and draws it. The room stops arguing whose grandson he is.' }
		]
	},
	{
		id: 'dangun-paljuryeong',
		object: 'Octagonal Bell',
		of: 'Hwanung',
		ko: '팔주령',
		hanja: '八珠鈴',
		altNames: ['Eight-Bead Bell', '팔두령', '팔령구', 'Dangun’s bell', '천부 방울'],
		kingdom: 'joseon',
		color: '#C9A24A',
		title: 'Bronze ritual bell of Old Joseon',
		board: '/obj_octogonal_bell.png',
		build: 'Cast bronze disc with a sunburst at the centre and eight hollow beads around the rim; shake it and each bead answers. One of the three heavenly seals in later tellings (bell · mirror · sword).',
		tagline: 'Eight beads. One sun. Heaven’s noise on earth.',
		arc: 'Hwanung comes down with three seals. The chronicle keeps the bell as the one you hear: eight beads around a sun, the sound that opens a sodo. Under the birch it rings once when Ungnyeo finishes the hundred days. Dangun rules with that pitch in the air. Much later Munmu hears the same note in the steam and does not ask who struck it.',
		owners: ['hwanung', 'dangun'],
		ownersLabel: 'Kept by',
		events: [
			{ where: 'Under the divine birch', label: 'Rings once when the bear-woman steps out.' },
			{ where: 'Old Joseon', label: 'Dangun rules with that pitch in the air. The bell stays with the first crown.' },
			{ year: 673, where: 'The steam cavern', label: 'Munmu hears the pitch. He does not ask who struck it. The bell is not in the room.' }
		]
	},
	{
		id: 'yearning-stone',
		object: 'Yearning Stone',
		of: 'Chisul',
		koOf: '치술',
		koObject: '망부석',
		hanja: '望夫石',
		placeId: 'yearning_stone',
		altNames: ['Mangbuseok', '망부석', '望夫石', 'Yearning Stone', 'Chisul stone', '치술령 망부석'],
		kingdom: 'silla',
		color: '#9aa3ad',
		title: 'The wife who would not come down',
		build: 'A standing rock on the ridge east of Surabol, the height of a woman, facing the water toward Wa. No carving. Grass grows at the foot.',
		tagline: 'A rock on the ridge east of Surabol. It used to be a woman looking toward Wa.',
		arc: 'Jesang stays on the island. His wife takes the daughters up Chisul ridge and looks across the water until she is the rock. The chronicle keeps the stone, then a bird. Bupmin walks Jahee up here while he is still a junior at the quay, and tells her the story as if it were a flirtation. She lets him finish. The sums, she says, are still wrong.',
		owners: ['jayi', 'munmu'],
		ownersLabel: 'Walked by',
		events: [
			{ year: 418, where: 'Chisul ridge, east of Surabol', label: 'Lady Chisul dies on the ridge, waiting for Jesang. The stone does not move.' },
			{ year: 644, where: 'Chisul ridge', label: 'Bupmin tells Jahee the story on the same path, and does not get the last word.' }
		]
	},
	{
		id: 'haemosu-dragon-sword',
		object: 'Dragon Sword',
		of: 'Haemosu',
		ko: '용광검',
		hanja: '龍光劍',
		altNames: ['용광검', '龍光劍', 'Dragon Sword of Haemosu', 'Haemosu’s sword'],
		kingdom: 'goguryeo',
		color: '#e8b84a',
		title: 'The sun’s blade, left where the sun left it',
		board: '/obj_dragon_sword.png',
		build: 'A straight double-edged blade of cool blue-white steel, gold dragon-mouth guard, dark grip wrapped in a gold dragon, snarling dragon-head pommel. Match /obj_dragon_sword.png. Not a ring-pommel 환두대도. It rides in the chariot.',
		tagline: 'The sun carries it. No king after him is allowed to.',
		arc: 'It rides in the five-dragon chariot, under the crow cap, and he does not need to draw it for a river. When Gumwa’s doors shut, the sword does not stay in the palace and it does not go to the boy. Jumong receives a bow. A bow can fail a chieftain’s hands. A god’s sword cannot, and a proof that cannot fail is not a proof. The God King at Songak bends the mulberry limb. He never sees this blade. If he had drawn it he would have been a priest of the sun, and the three charges asked for a king.',
		owners: ['haemosu'],
		ownersLabel: 'Carried by',
		events: [
			{ where: 'The sun’s chariot', label: 'Rides with him on the daily run. Crow cap on his head, this in the chariot, undrawn.' },
			{ where: 'The Amnok', label: 'He stops the chariot once. The sword stays sheathed. The river is not a duel.' },
			{ where: 'The sun’s house', label: 'Left with the light when the doors of Buyeo shut. It does not enter a mortal hall, and it is not on the stand at Songak.' }
		]
	},
	{
		id: 'haemosu-crow-cap',
		object: 'Crow Cap',
		of: 'Haemosu',
		ko: '오우관',
		hanja: '烏羽冠',
		altNames: ['오우관', '烏羽冠', 'Crow Cap of Haemosu', 'Haemosu’s crow cap'],
		kingdom: 'goguryeo',
		color: '#1a1a1a',
		title: 'Crow feathers of the sun',
		board: '/obj_crow_cap.png',
		build: 'A small black silk skullcap, thin gold brow-band, two short black crow feathers. Scale and colour from the portrait: black feathers, not blue. Not a jougwan, not pheasant bars, not Ulbul’s straw.',
		tagline: 'Heaven’s hat. It does not come back to confirm a king.',
		arc: 'He wears it on the run, and the three-legged crow on the ground is the same joke in feathers. Yuhwa can keep a look. She does not keep the cap. It leaves with him. Ulbul’s brim is a merchant’s lie that becomes a king’s humility and, much later, Yeon’s costume. Sadaham’s ice-blue is a boy’s vow that another boy spends. This one is the sun’s, and the God King never puts it on. He wears a red band. A hat from heaven would have answered the wrong question.',
		owners: ['haemosu'],
		ownersLabel: 'Worn by',
		events: [
			{ where: 'The sun’s chariot', label: 'On his head for the daily run.' },
			{ where: 'The Amnok', label: 'Still on when he stops for Yuhwa. The crow on the bank is a different body of the same joke.' },
			{ where: 'The sun’s house', label: 'Goes back with him. Not in the copper room, not in Jolbon, not in Songak.' }
		]
	},
	{
		id: 'chunji-iron-band',
		object: 'Iron Headband',
		of: 'Chunjiwang',
		ko: '천지쇠테',
		altNames: ['천지쇠테', 'Iron Headband of Chunji', 'Iron Headband of Chunjiwang', 'Heaven–Earth King’s iron', '천지왕 쇠테'],
		kingdom: 'tamla',
		color: '#C30000',
		title: 'The band he set on a rich man, then took back up',
		board: '/obj_chunji_band.png',
		build: 'A plain band of grey iron, a hand wide, closed round the brow, with one rayed boss at the front and a spray of dark cock feathers standing at each temple. Match /obj_chunji_band.png. No dome, no cheek plates, no gold. The same melt as the two bows of a thousand geun. It bites when it is set on a head that is not his.',
		tagline: 'He set it on a rich man’s head until the iron bit. Then he took it back up.',
		arc: 'A thousand geun of iron becomes two bows, two arrows, and the Iron Headband of Chunji. The boys will draw the bows. The band is his. He sets it on Sumyung Jangja’s head until the iron bites, and he does not take the head. The younger son does that. The band comes off the corpse and goes back up with the king who is finished with the desk. It is not the cone in Chunchu’s study. That cone is Gaya steel and a purple plume, a house’s memory. Heaven’s iron does not hang on a mortal wall, and the God King does not inherit it. He inherits a job.',
		owners: ['heavenearthking'],
		ownersLabel: 'Worn by',
		events: [
			{ where: 'The edge of the sky', label: 'Forged from the same melt as the two bows. The sons get the bows. He keeps the band.' },
			{ where: 'Sumyung Jangja’s yard', label: 'Set on the rich man’s head until the iron bites. The head is the younger son’s work. The band is taken back.' },
			{ where: 'Above', label: 'Goes up with him when he leaves the desk. It does not come down again.' }
		]
	},
	{
		id: 'jumong-broken-sword',
		object: 'Broken Sword',
		of: 'Jumong',
		ko: '주몽의 부러진 칼',
		hanja: '斷劍',
		altNames: ['Broken Sword of Jumong', '부러진 칼', '斷劍', 'the half sword', 'Yuri’s token'],
		kingdom: 'goguryeo',
		color: '#6b6f73',
		title: 'Half a sword under a pine on seven-ridged stone',
		build: 'A plain Buyeo sword of the founder’s age: a short, broad two-edged iron blade with a raised rib and a bronze crossbar, snapped across the middle. The two halves fit.',
		tagline: 'He left half a sword for a son he would never see. The son brought it back.',
		arc: 'RECORD (Samguk Sagi 13): when Jumong fled Buyeo he told his wife that their son should look for a token under a pine on a stone of seven ridges. The boy Yuri found half a sword under a pillar of the house, brought it to Jolbon, and his father joined it to the half he kept, and made him crown prince. The chronicle keeps the two halves together after that, and the sword is never mended.',
		owners: ['yuri', 'jumong'],
		ownersLabel: 'Kept by',
		events: [
			{ where: 'Buyeo', label: 'Broken in two. Jumong takes one half south and hides the other.' },
			{ where: 'Jolbon', label: 'Yuri brings his half. The pieces fit, and he is named heir.' }
		]
	},
	{
		id: 'kangrim-red-string',
		object: 'Red String',
		of: 'Kangrim',
		koOf: '강림',
		koObject: '적실타래',
		altNames: ['적실타래', 'Kangrim’s red skein', '강림 적실', 'the wife’s red cord'],
		kingdom: 'underworld',
		color: '#9b2335',
		title: 'The skein his wife wound',
		build: 'A skein of red silk, one length already knotted, the rest loose in the hand. Not the soul-cord at the nape. Not the red book.',
		tagline: 'One length bound a judge. The rest he winds at every question. One end stays open.',
		arc: 'His wife wound it. One length of it is the red cord knotted into the sleeve, and that length is what binds the judge when the judge tries to leave as a bird. The skein that remains is the relic. He winds a turn of it while he asks the question, at every death the chronicle bothers to stop for. It is never stored in a house. It lives in the coat. One end he does not tie. That end is the name he cannot collect. When the God King dies, the countries are one and the skein still has that loose end. Kangrim does not finish it. A completed string would be a book that is over.',
		owners: ['kangrim'],
		ownersLabel: 'Wound by',
		events: [
			{ where: 'His wife’s gate', label: 'She winds the skein. One length is knotted into his sleeve.' },
			{ where: 'Yumla’s court', label: 'The sleeve-length binds the judge. The rest of the skein stays in the coat.' },
			{ where: 'The roads of the dead', label: 'A turn of it at each question. Gyebek, Gesomun, Yushin, and the names after. One end left open for the man he never collects.' }
		]
	},
	{
		id: 'yushin-treasure-sword',
		object: 'Treasure Sword',
		of: 'Yushin',
		koOf: '유신',
		koObject: '보검',
		hanjaOf: '庾信',
		hanjaObject: '寶劍',
		altNames: ['보검', '寶劍', 'Treasure Sword of Yushin', 'the Treasure Sword', 'Treasure Sword', '유신의 보검', '김유신 보검', '이성보검', '二星寶劍'],
		kingdom: 'silla',
		color: '#2A5FB8',
		title: 'Ritual blade of the Kim house',
		board: '/obj_treasure_sword.png',
		build:
			'A straight double-edged ritual sword of blued steel: Gaya’s twin fish in the ring, a lotus guard, tiger stripes chased round a rose-gold grip, the Seven Stars let into the blade in gold. 보검 — the Treasure Sword. The house’s treasure, not its edge.',
		tagline: 'The fish sword fights. This one keeps the house. The tomb keeps both names quiet.',
		arc: 'The chronicle’s ring-pommel fish sword is the blade a hand draws. The Treasure Sword, 보검, is the ritual steel that sits beside it — tiger stripes on the grip, seven stars in the blade, the house’s blade when a mudang or a marshal needs more than an edge. Muryuk keeps the house. Seohyun keeps the blue. Yushin wears the fish into Hwangsan and leaves the Treasure Sword for the rites that outlast a campaign. When he is buried at Gumsan the Treasure Sword goes in with the honours of a king. Songak does not send for it. The completing proof is a bow in another shrine.',
		owners: ['muryuk', 'seohyeon', 'yushin'],
		ownersLabel: 'Kept by',
		events: [
			{ year: 532, where: 'Gaya, then Surabol', label: 'The house keeps a treasure blade beside the fish sword.' },
			{ year: 595, where: 'Surabol', label: 'Seohyun’s keeping. The treasure stays on the stand.' },
			{ year: 660, where: 'Hwangsan Field', label: 'Yushin draws the fish. The Treasure Sword waits for the rite.' },
			{ year: 673, where: 'Gumsan', label: 'Buried with him as 보검, the Treasure Sword. It is not taken to Songak.' }
		]
	},
	{
		id: 'chiljido',
		object: 'Seven-Branched Sword',
		of: 'Geunchogo',
		ko: '칠지도',
		hanja: '七支刀',
		altNames: [
			'칠지도',
			'七支刀',
			'Seven-Branched Sword',
			'Seven Branched Sword',
			'Chiljido',
			'the seven-branched sword'
		],
		kingdom: 'baekje',
		color: '#c4782e',
		title: 'Six branches off one blade, gold down the spine',
		board: '/obj_chiljido.png',
		build:
			'A straight iron central blade with three short curved branches alternating up each side — six branches in all — and a column of gold-inlaid characters down the centre. Not a ring-pommel fighting sword. A gift that reads as a tree of steel.',
		tagline: 'Baekje forges it. The East keeps it. The peninsula remembers who could afford to give it away.',
		arc: 'After Pyongyang’s wall takes a stray arrow, Geunchogo sends a sword east that no other Samhan court can match: 칠지도, six living branches off one spine, gold letters down both faces. Wa receives it as friendship. The chronicle keeps it as proof — Baekje at high tide could give away a national treasure and still look rich. The forge still smells of that gift. The branches do not fight. They declare.',
		owners: ['geunchogo'],
		ownersLabel: 'Sent by',
		madeBy: ['guild-sword'],
		events: [
			{ year: 371, where: 'Pyongyang', label: 'Gogugwon dies by a stray arrow. The south still has wealth to spend.' },
			{ year: 372, where: 'Baekje, then Wa', label: 'The Seven-Branched Sword goes east with the embassy. Wa keeps the steel.' }
		]
	},
	{
		id: 'hyukgose-golden-ruler',
		object: 'Golden Ruler',
		of: 'Hyukgosé',
		koOf: '혁거세',
		koObject: '금척',
		hanjaOf: '赫居世',
		hanjaObject: '金尺',
		altNames: ['금척', '金尺', 'Geumcheok', 'the Golden Ruler', 'Golden Ruler', 'Gold Ruler of Hyukgose', '혁거세의 금척', '금자'],
		kingdom: 'silla',
		color: '#d4a640',
		title: 'The gold measure that gave back the dead',
		build: 'One Tang foot (about 30 cm) of beaten gold, its ten inches marked by studs, a small gold flower with a jade heart at the half, a red silk cord through the ring at its head. (The legend gives no form: this one is the chronicle’s.)',
		tagline: 'It measured a life and gave it back. The founder buried it rather than hand it to an emperor.',
		arc: 'Legend, not record: the story is told at Geoncheon in Gyeongju, not in the Samguk Sagi or the Samguk Yusa. A spirit puts a ruler of gold into Hyukgosé’s hands in a dream. Laid along the sick it heals them; laid along the dead it brings them back. Word reaches the emperor in the west, and he sends for it. The Egg King does not refuse. He buries it, and raises mound after mound over the plain of Geoncheon so that no one can say which grave holds it. The village there is still called Geumcheok-ri, Golden Ruler village, and its forty-odd mounds are real Silla graves of the fifth and sixth centuries. No one has found the ruler. In the chronicle it is the first of Silla’s refusals: the treasure the kingdom will not give an empire, as Gu Jincheon’s crossbow will be the last. It is also the first of its longings. Silla has a ruler that can measure out a life and return it, and it keeps it in the dark, and its founder still dies.',
		owners: ['hyukgose'],
		ownersLabel: 'Given to',
		events: [
			{ where: 'A dream, Surabol', label: 'A spirit puts the ruler in his hands. The sick it is laid along get up; so do the dead.' },
			{ where: 'Geoncheon, west of Surabol', label: 'The emperor sends for it. The king buries it and raises many mounds over it. None can say which.' }
		]
	},
	{
		id: 'jinpyung-jade-belt',
		object: 'Jade Belt',
		of: 'Jinpyeong',
		koOf: '진평',
		koObject: '천사옥대',
		hanja: '天賜玉帶',
		altNames: ['천사옥대', '天賜玉帶', 'Heaven-sent Jade Belt', 'Cheonsa Okdae', 'Jade Belt of King Jinpyeong', 'Jinpyeong’s jade belt', '진평왕의 옥대', '성대', '聖帶', 'the jade belt'],
		kingdom: 'silla',
		color: '#5fae8a',
		title: 'The belt heaven sent down to Silla',
		build: 'A band of dark leather set with sixty-two square jade plaques in thin gold frames, a gold buckle, and hanging pendants on gold chains: comma-shaped jades, a fish, a leaf. (The record gives the count; the form follows Silla’s excavated gold belts.)',
		tagline: 'An angel brought it. The last king of Silla gave it away.',
		arc: 'Record (Samguk Yusa 1, 天賜玉帶): in the first year of King Jinpyeong, 579, an angel comes down into the palace and tells the king that the Lord on High (上皇) sends him a jade belt. The king kneels to take it, and the angel goes back up. From then on he wears it at the great rites, to Heaven and in the ancestral temple. Silla counts it among its three treasures, with Hwangnyongsa’s great Buddha and its nine-storey pagoda; Goguryeo, the story goes, gave up a war on Silla when it heard of them. Jinpyeong is the father of Seondeok, the first queen, and the belt is the sign under which the women of his house rule. At the very end, in 937, King Gyeongsun hands it to Wang Geon with the kingdom (Samguk Sagi 12). In the chronicle it is heaven’s gift that keeps changing hands, and the question it leaves open is the one the whole story asks: which Lord on High sent it, and to whom it was really meant to go.',
		owners: ['jinpyung', 'sunduk', 'gyeongsun', 'wanggun'],
		ownersLabel: 'Worn by',
		events: [
			{ year: 579, where: 'The palace, Surabol', label: 'An angel brings it down from the Lord on High. The king kneels for it.' },
			{ where: 'The rites of Heaven, the ancestral temple', label: 'Worn only at the great rites. One of Silla’s three treasures.' },
			{ year: 937, where: 'Songak', label: 'Gyeongsun gives it to Wang Geon. Silla’s gift from heaven goes with the kingdom.' }
		]
	},
	{
		id: 'jumong-jade-whip',
		object: 'Jade Whip',
		of: 'Jumong',
		koOf: '주몽',
		koObject: '옥편',
		hanjaOf: '朱蒙',
		hanjaObject: '玉鞭',
		altNames: ['옥편', '玉鞭', 'Okpyeon', 'Jade Whip of Jumong', 'Jumong’s whip', '동명왕의 옥편', '주몽의 채찍'],
		kingdom: 'goguryeo',
		color: '#8fc9a8',
		title: 'The whip that drew a line on the flood',
		build: 'A rider’s whip: a grip of pale green jade carved in bamboo joints, gold ferrules, a gold ring at the butt with a red silk cord and tassel, and a lash of braided rawhide. (The form is the chronicle’s.)',
		tagline: 'He drew a line on the water. The water went down.',
		arc: 'Record, as myth (Yi Gyu-bo, Lay of King Dongmyeong, 1193, quoting the lost old Samguk-sa): Songyang of Biryu will not yield to the newcomer from Buyeo. Jumong catches a white deer, hangs it upside down, and tells it to cry to heaven until heaven floods Songyang’s city. It rains seven days. The people of Biryu, up to their necks, hold a rope across the water. Jumong draws a line on the flood with his jade whip (以玉鞭畫水), and the water goes down. In the next month Songyang surrenders. In the chronicle the whip is the founder’s hand on the world: not a sword, not a seal, the thing a horseman holds. The bow proves him; the whip rules.',
		owners: ['jumong'],
		ownersLabel: 'Held by',
		events: [
			{ year: -36, where: 'Biryu, Songyang’s city', label: 'Seven days of rain. He draws a line on the water with the jade whip, and the flood falls. Songyang yields.' }
		]
	},
	{
		id: 'heo-pasa-pagoda',
		object: 'Stone Pagoda',
		of: 'Heo Hwang-ok',
		koOf: '허황옥',
		koObject: '파사석탑',
		hanja: '婆娑石塔',
		altNames: ['파사석탑', '婆娑石塔', 'Pasa Seoktap', 'Pasa stone pagoda', 'the queen’s pagoda', '허왕후 파사석탑', 'Heo Hwang-ok’s pagoda'],
		kingdom: 'gaya',
		color: '#a8705e',
		title: 'The stone that made the sea lie down',
		build: 'Four-sided, five storeys, about a metre: reddish stone flecked pale, each storey a body stone and a flat roof stone stepping in, on a broad base. (Record gives the form; the worn remains stand at her tomb.)',
		tagline: 'The sea would not let her cross until she loaded it.',
		arc: 'Record (Samguk Yusa 3, 金官城婆娑石塔): when the princess of Ayuta sets out for Gaya in AD 48, the sea will not let her ship pass. She goes back and tells her father, and he has her load this stone pagoda. Then the crossing is calm. It is four-sided and five storeys, the record says, of a strange faintly red stone not found in this country. She marries Suro, the king out of the golden egg, and bears him ten sons. The pagoda stands now at her tomb in Gimhae, worn down and broken, and people still come to look at its colour. In the chronicle it belongs with the ships of Hall V: what she carried, not what carried her.',
		owners: ['heohwangok', 'suro'],
		ownersLabel: 'Brought by',
		events: [
			{ year: 48, where: 'The sea from Ayuta', label: 'The waves turn her back. She loads the pagoda. The sea lies down.' },
			{ where: 'Her tomb, Gimhae', label: 'It stands there still, worn and broken.' }
		]
	},
	{
		id: 'chunbono',
		name: 'Thousand-Pace Crossbow',
		ko: '천보노',
		hanja: '千步弩',
		altNames: ['Chunbono', 'Cheonbono', '천보노', '千步弩', 'Thousand Pace Crossbow', 'the Silla crossbow', '신라 쇠뇌', '신라노', 'Gu Jincheon’s crossbow', '구진천의 쇠뇌'],
		kingdom: 'silla',
		color: '#7a5a34',
		title: 'The crossbow Silla would not give its ally',
		build: 'A heavy crossbow on a trestle: a composite bow of wood, horn and sinew about 1.4 m across with black horn ears, a metre-long stock, a bronze lock with two teeth and a hanging trigger, a long square-headed bolt. (The record gives only its range; the form is drawn from the heavy crossbows of the age.)',
		tagline: 'A thousand paces in Silla. Thirty in Chang’an.',
		arc: 'Record: in the winter of 669 a Tang envoy arrives with an order and goes home with Silla’s crossbow master, Gu Jincheon. In Chang’an the emperor has him make a crossbow. It shoots thirty paces. “I hear that in your country the crossbows you make shoot a thousand paces. Why only thirty?” The wood is poor, says Gu; with wood from Silla he could do it. The emperor sends for the wood, and Silla sends it. The new crossbow shoots sixty paces. Gu says he cannot tell why: perhaps the wood took damp crossing the sea. The emperor suspects him and threatens him with heavy punishment, and Gu never shows him what he can do. (Samguk Sagi 6.) The name 천보노 is a modern one made from the record’s words. In the chronicle it is the weapon in the shadow of the alliance: Silla is fighting beside the Tang against Goguryeo and already making ready to fight the Tang, and the crossbow’s range is the secret it keeps. Seven years later the Tang are driven out of the peninsula, at Maeso and at Gibeolpo.',
		madeBy: ['gujincheon'],
		events: [
			{ year: 669, where: 'Surabol, then Chang’an', label: 'The Tang emperor sends for the crossbow master. A thousand paces at home; thirty in Chang’an.' },
			{ year: 669, where: 'Chang’an', label: 'Silla wood is sent. Sixty paces. The damp of the sea, says Gu. He is threatened, and keeps the secret.' },
			{ year: 676, where: 'Gibeolpo', label: 'The last battle of the war with the Tang. The record does not say which crossbows were there.' }
		]
	},	{
		id: 'sansumunjeon',
		name: 'Landscape Brick',
		ko: '산수문전',
		hanja: '山水文塼',
		altNames: ['Sansumunjeon', 'landscape brick', 'Baekje landscape tile', '백제 산수문전', '산수문 벽돌', 'Oe-ri landscape brick'],
		kingdom: 'baekje',
		color: '#8c8a80',
		title: 'A whole country of mountains in a square of grey clay',
		build: 'A square brick of grey fired clay, 29.6 × 28.8 cm and 4.5 cm thick, with a plain raised frame. Inside, three rows of rounded peaks with pines on their crests rise over a band of rocks and water; clouds drift above; a small pavilion stands at the foot of the hills and a monk walks toward it.',
		tagline: 'Baekje’s idea of paradise is a quiet mountain with one man walking home.',
		arc: 'Record: in 1937 eight kinds of patterned brick were dug up at a temple site at Oe-ri, Gyuam-myeon, Buyeo, among them this one, the landscape (산수문전). It is of the early seventh century, one of the eight bricks designated together as Treasure 343, in the National Museum of Korea, and it is one of the first landscape pictures in Korean art: rounded peaks, pines, rocks, water, clouds, a building and a walking figure, all pressed from a mould. Invention: the chronicle gives it to the Tile Masters under Manamun, and lays it in the floors of Sabi where Euija walks.',
		madeBy: ['guild-tile', 'manamun'],
		events: [
			{ year: 650, where: 'Sabi', label: 'Pressed and fired in the Tile Masters’ kilns.' },
			{ year: 660, where: 'Sabi', label: 'The temple falls; the bricks lie under ash until 1937.' }
		]
	},
	{
		id: 'banryongmunjeon',
		name: 'Coiled-Dragon Brick',
		ko: '반룡문전',
		hanja: '蟠龍文塼',
		altNames: ['Banryongmunjeon', 'coiled dragon brick', 'Baekje dragon brick', '백제 반룡문전', '용무늬 벽돌', 'Oe-ri dragon brick'],
		kingdom: 'baekje',
		color: '#7d8590',
		title: 'A dragon wound in a ring, inside a ring of pearls',
		build: 'A square brick of grey fired clay, about 29 cm a side, with a beaded border at its corners and a large beaded roundel in the middle. Inside the roundel a dragon coils on itself, head turned back over its shoulder, mouth open, legs flung out, flames trailing from its limbs.',
		tagline: 'Underfoot in Sabi, a dragon chases its own tail for ever.',
		arc: 'Record: from the same find of 1937 at Oe-ri, Buyeo: the coiled dragon (반룡문전), a dragon wound into a pearl-bordered roundel, pressed from a mould and fired grey. Early seventh century, Treasure 343 (with the other seven), National Museum of Korea. Invention: the Tile Masters’ work under Manamun, and its place in the chronicle as the floor of a royal temple.',
		madeBy: ['guild-tile', 'manamun'],
		events: [{ year: 650, where: 'Sabi', label: 'Pressed and fired in the Tile Masters’ kilns.' }]
	},

	{
		id: 'haemosu-five-dragon-chariot',
		object: 'Five-Dragon Chariot',
		of: 'Haemosu',
		koOf: '해모수',
		koObject: '오룡거',
		hanja: '五龍車',
		altNames: ['오룡거', '五龍車', 'Oryonggeo', 'Five Dragon Chariot', 'the sun’s chariot', 'sun chariot', 'Haemosu’s chariot', '해모수의 오룡거', 'chariot of five dragons'],
		kingdom: 'goguryeo',
		color: '#e0b030',
		title: 'The sun’s car, drawn by five dragons',
		board: '/obj_haemosu_chariot.png',
		build: 'A gold car on two spoked wheels, crimson-floored, open at the back, its sides cut through with cloud windows and sweeping up to a prow with the sun on it; a single curved crimson pole to a yoke for five; reins in the five dragons’ colours: jade, azure, crimson, gold, white.',
		tagline: 'He drove it every day of his life and stopped it exactly once.',
		arc: 'Legend, in the record: the Samguk Yusa says the Lord of Heaven came down at Heulseunggol riding a chariot of five dragons, set up his capital and called himself Haemosu. Yi Gyubo’s Lay of King Dongmyeong (1193), quoting the lost Old History of the Three Kingdoms, has him come down every morning in it with a hundred followers on white swans, music in the coloured clouds, and go back up every evening: the people called him the Son of Heaven. Neither says what the car looked like. In the chronicle it is the sun’s own chariot, the same vehicle forever: gold, two wheels, the five dragons jade, azure, crimson, gold and white. He drives it across the sky every day, and he stops it once, over the Amnok, for Yuhwa. That once is enough. It does not stop twice; when he must leave her, the heat walks south as a fox. The hall shows the car alone, its five saddles empty.',
		owners: ['haemosu'],
		ownersLabel: 'Driven by',
		events: [
			{ year: -59, where: 'Heulseunggol', label: 'In the Samguk Yusa, the Lord of Heaven comes down in it and founds Northern Buyeo.' },
			{ where: 'The sky, every day', label: 'Down at morning, up at evening, with a hundred followers on swans.' },
			{ where: 'The Amnok', label: 'He stops it once, for Yuhwa. It cannot stop twice.' }
		]
	},
	{
		id: 'kangrim-crimson-warrant',
		object: 'Crimson Warrant',
		of: 'Kangrim',
		koOf: '강림',
		koObject: '적패지',
		hanja: '赤牌旨',
		altNames: ['적패지', '赤牌旨', 'Jeokpaeji', 'the Crimson Warrant', 'Crimson Warrant', 'red name warrant', 'red warrant', '강림의 적패지', 'Kangrim’s warrant'],
		kingdom: 'underworld',
		color: '#c8201a',
		title: 'The wooden warrant where the next name rises in red',
		build: 'A tablet of dark wood about 34 cm tall, rounded at the head, a red cord through it, 赤牌 cut into the head and filled with cinnabar; below, a sunk black panel where a name stands in red ink that moves. He carries it at his belt.',
		tagline: 'Nobody writes the name. It comes up red, and he goes.',
		arc: 'Legend: in the Chasa bonpuri of Jeju the death-messenger is sent out with a red warrant, 적패지, bearing the name of the one he is to bring, and he calls that name three times. The songs make it red cloth or paper. The chronicle makes it a tablet of dark wood, and nobody writes on it. When Yumla’s court sends for someone the name rises in the panel in red ink, stroke by stroke from the top, and while Kangrim walks the ink will not keep still. When the soul is fetched it drains away from the bottom, and the panel is black until the next. He opens it, says the name three times, cuts the cord. He does not choose. He has looked at it more than once on a road and wished it said something else. The gat on his head is any chasa’s; this is how the dead know which one has come.',
		owners: ['kangrim'],
		ownersLabel: 'Carried by',
		events: [
			{ where: 'Yumla’s court, the Land of the Dead', label: 'Given to him when he is seated as chasa. The first name rises before he is out of the hall.' },
			{ where: 'Every road in Samhan', label: 'A name comes up red. He goes. It drains away when the soul is fetched.' }
		]
	},
	{
		id: 'dokkaebi-gamtu',
		object: 'Invisibility Cap',
		of: 'the Dokkaebi',
		ko: '도깨비감투',
		altNames: ['도깨비감투', 'Dokkaebi Gamtu', 'Dokkebi Gamtu', 'Invisibility Cap of the Dokkebi', 'the goblin’s cap', 'goblin cap', 'invisibility cap', '감투', 'Bihyung’s cap'],
		kingdom: 'silla',
		color: '#b3201c',
		title: 'The goblins’ cap that hides whatever is under it',
		build: 'A bokbalgun (복발건): the soft black cap whose crown leans and falls forward over the brow, worn soft and brownish, one square of red cloth stitched onto the side of the crown where an ember once burned through it.',
		tagline: 'Nobody can see what is under it. Everybody can see the patch.',
		arc: 'Folk tale: a man is given a dokkaebi’s cap, and whoever wears it cannot be seen. He uses it to steal. One day an ember burns a hole in it and his wife patches it with red cloth, and the town watches a red patch going about the market on its own, and catches him. The chronicle gives the cap to Bihyung. In the song of Bihyung the goblins of the reeds give it to the madman, and when Suulbu’s riders come down with torches to count the ghosts he holds it over the ghost children, and the riders find nothing all night but a madman holding his hat, and a red patch drifting about the reeds that nobody thinks to ask about. In the true story of Kim Yongsu there was no cap. There was a post. From the morning he became the king’s own attendant, every suspicion in Surabol had to come to the king’s door, and he was standing in it; nobody searches a storehouse the king’s man has written up as empty, and nobody accuses the king’s attendant without accusing the king. The Ghost Children lived under that for twenty years. In Korean a gamtu is also an office: to put one on is to take a post. And the red patch everybody watched was him, the madman, so that nobody looked under.',
		owners: ['yongsu', 'gildal'],
		ownersLabel: 'Held by',
		events: [
			{ year: 595, where: 'The reeds of the Hwangchun', label: 'In the song, the goblins give it to the madman.' },
			{ where: 'The reeds, at night', label: 'In the song, Suulbu’s riders search till dawn. The ghost children are under the cap. The riders see only the red patch.' },
			{ where: 'The king’s door, the Moon Palace', label: 'In the true story, the cap is the post: the king’s attendant, whom no one can accuse without accusing the king.' }
		]
	}
];

const STILLS: Record<string, string[]> = {
	'ulbul-paeraengi': ['/temp/yeon-ulbul-hat.jpg'],
	'sadaham-feather-cap': ['/temp/gwanchang-sadaham-cap.jpg'],
	'muryuk-cone-helm': ['/temp/chunchu-study-relics.jpg'],
	'seohyun-blue-headband': ['/temp/chunchu-study-relics.jpg'],
	'jumong-bow': ['/temp/wanggeon-bow-draw.jpg'],
	'haemosu-dragon-sword': [
		'/temp/haemosu-dragon-draw.jpg',
		'/temp/haemosu-crow-chariot.jpg',
		'/temp/haemosu-crow-and-sword.jpg'
	],
	'haemosu-crow-cap': [
		'/temp/haemosu-crow-chariot.jpg',
		'/temp/haemosu-amnok-cap.jpg',
		'/temp/haemosu-crow-and-sword.jpg'
	],
	'chunji-iron-band': ['/temp/hek-iron-band.jpg'],
	'kangrim-red-string': ['/temp/kangrim-red-skein.jpg'],
	'yushin-treasure-sword': [
		'/temp/saingeom-ref.png',
		'/temp/yushin-treasure-tomb.jpg',
		'/temp/saingeom-board-alt.png'
	],
	chiljido: ['/temp/chiljido-forge.jpg', '/temp/chiljido.jpg'],
	'yearning-stone': ['/pl_yearning_stone.png', '/research/silla-chisullyeong-mangbuseok.jpg', '/research/silla-chisul-lady-statue.jpg'],
	chunbono: ['/ch_gujincheon.png']
};

const PLATES = new Map<string, RelicPlates>();

export function relicProfileId(id: string): string {
	return `relic-${id}`;
}

/** English / Korean / hanja plates. Null for posts and paintings that are not "Object of Possessor". */
export function relicPlates(id: string): RelicPlates | null {
	return PLATES.get(id) ?? null;
}

function koreanOfDef(def: RelicDef): string {
	if (def.koOf && def.koObject) return def.koOf + def.koObject;
	return def.ko ?? '';
}

function hanjaOfDef(def: RelicDef): string | undefined {
	if (def.hanjaOf && def.hanjaObject) return def.hanjaOf + def.hanjaObject;
	return def.hanja;
}

function registerPlate(id: string, def: RelicDef, ko: string): void {
	if (!def.object || !def.of) return;
	const koSpans: RelicSpan[] =
		def.koOf && def.koObject
			? [{ text: def.koOf, light: true }, { text: def.koObject }]
			: [{ text: ko }];
	PLATES.set(id, {
		en: [{ text: def.object }, { text: `of ${def.of}`, light: true }],
		ko: koSpans,
		hanja:
			def.hanjaOf && def.hanjaObject
				? [{ text: def.hanjaOf, light: true }, { text: def.hanjaObject }]
				: null
	});
}

function toRelicPerson(def: RelicDef): Person {
	const id = relicProfileId(def.id);
	const name = def.object && def.of ? `${def.object} of ${def.of}` : (def.name ?? def.id);
	const ko = koreanOfDef(def);
	const hanja = hanjaOfDef(def);
	registerPlate(id, def, ko);
	return {
		id,
		name,
		korean: ko || undefined,
		hanja,
		entity: 'relic',
		kingdom: def.kingdom,
		color: def.color,
		title: def.title,
		tagline: def.tagline,
		arc: def.arc,
		events: def.events,
		owners: def.owners,
		ownersLabel: def.ownersLabel ?? (def.owners?.length ? 'Keepers' : undefined),
		madeBy: def.madeBy,
		avatar: def.board,
		objectImage: def.board,
		stills: STILLS[def.id],
		cityId: def.placeId,
		object: def.build,
		aliases: [
			...new Set(
				[name, ko, ...(hanja ? [hanja] : []), ...(def.altNames ?? [])].filter((s): s is string => !!s)
			)
		]
	};
}

export const RELICS: Person[] = RELIC_DEFS.map(toRelicPerson);
