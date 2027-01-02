/**
 * Named horses and mythic creatures of the chronicle — each one is a wiki
 * profile (`entity: 'animal'`), the same way `swords.ts` turns blades into
 * profiles.
 *
 * Visual facts (name, Korean, kind, rider, board) live once in
 * `data/visual-canon.json` → `animals`, which GenerateImage prompts also read.
 * This file only adds what the wiki needs on top: a cover still, prose, years.
 */

import { animals as CANON } from '$lib/data/visual-canon.json';
import type { LifeEvent, Person } from '$lib/people';

type CanonAnimal = {
	name: string;
	ko?: string;
	owner?: string;
	guides?: string[];
	kind: string;
	board?: string;
	battleBoard?: string;
};

export type AnimalId = keyof typeof CANON;

interface AnimalDef {
	id: AnimalId;
	kingdom: Person['kingdom'];
	/** Real light of the animal — coat colour, or the one accent it carries. */
	color: string;
	/** Card / infobox title line. */
	title: string;
	/** Story still used as the card and hero art (`/temp/*.jpg`). */
	cover?: string;
	hanja?: string;
	/** Reader-facing coat line beside the board (canon `look` is prompt text). */
	coat: string;
	tagline: string;
	arc: string;
	events?: LifeEvent[];
	/** Earlier names that still appear in old still prompts / refs. */
	formerNames?: string[];
	formerBoards?: string[];
	mythic?: boolean;
}

const ANIMAL_DEFS: AnimalDef[] = [
	{
		id: 'hanbyul',
		kingdom: 'silla',
		color: '#8A4B2A',
		title: 'Kim Yushin’s first horse',
		coat: 'Plain dark chestnut hwarang mount — nothing grand.',
		tagline: 'Yushin’s first horse; took a sleeping rider where he always went, and lost its head for it.',
		arc: 'Seventeen, drunk, and asleep in the saddle, Yushin let Hanbyul find the way home — and a good horse takes a sleeping rider where he always goes. He woke at the courtesan Chungwan’s gate with her lantern already lifted. He had sworn off that gate; the horse had not. He got down, drew, and took Hanbyul’s head off in one stroke, then walked home past the lantern. Chungwan’s song about that night outlived them both.',
		events: [{ year: 612, label: 'Carries a sleeping Yushin to Chungwan’s gate; beheaded there.' }]
	},
	{
		id: 'hangyul',
		kingdom: 'silla',
		color: '#E8E4DA',
		title: 'Kim Yushin’s war horse',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/nangbi-naming.jpg?v=1794202316467',
		coat: 'Pure white war horse with a long flowing white mane.',
		tagline: 'The spare from the royal stable that took the Nangbi trench in one jump.',
		arc: 'At Nangbi Fortress Yushin, thirty-four and a banner captain, rode a white horse nobody had bothered to name. It took the trench in one jump the men in it described for the rest of their lives, usually with their hands — in, out, in again. That night Yushin asked the groom its name; it had none, so he gave it one. Hangyul carried him eighteen years, to every border the queen sent him and a few he went to without asking, and at the end put its nose into his chest and waited.',
		events: [
			{ year: 629, label: 'Jumps the Nangbi trench three times; named that night.' },
			{ year: 647, label: 'Dies after eighteen years under Yushin.' }
		]
	},
	{
		id: 'hanseul',
		kingdom: 'silla',
		color: '#DCE3E8',
		title: 'Kim Yushin’s last horse',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/hwangsan-white-horse-back.jpg?v=1794202803426',
		coat: 'Pure white like Hangyul before him — younger, a hand lighter in the chest.',
		tagline: 'The last horse Yushin names — white against Gyebek’s black, and the blood on the lips at Prosperity Mountain.',
		arc: 'Named on the tenth day after Hangyul, and the last horse Yushin ever names. He rides Hansul out that day and across the Yellow Mountain fields thirteen years later, and never once lets a groom catch him brushing it longer than the others. At Yellow Mountain the white horse against Gyebek’s black Gomanari is the picture the field remembers. In the snow of 662 the old horse carries rice to the Western camp outside Pyongyang while Yushin walks beside him. In 665, grey at the muzzle, he is the white horse the Western adjutant picks for the oath at Prosperity Mountain, and Yushin leads him up the hill himself. Like Hanbyul and Hangyul before him, he does not die of age.',
		events: [
			{ year: 647, label: 'Named after Hangyul’s death.' },
			{ year: 660, label: 'Carries Yushin across Yellow Mountain against Gomanari.' },
			{ year: 662, label: 'Hauls rice through the snow to the Western camp at Pyongyang.' },
			{ year: 665, label: 'Sacrificed for the blood oath at Prosperity Mountain.' }
		]
	},
	{
		id: 'gomanari',
		kingdom: 'baekje',
		color: '#D9B13A',
		title: 'Gyebek’s war horse',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/gomanari-dawn-yard.jpg?v=1794202674349',
		coat: 'Jet-black war horse, long black mane and tail; plain dark tack with a yellow cord at the bridle.',
		tagline: 'The fastest horse in Samhan, and the one thing Gyebek owns that the West cannot sell in a slave market.',
		arc: 'Named for the old bear ferry at Gomanaru (Ungjin) where Gyebek learned to ride. In the border years he is how Hundred-Victories kills a general: out of an empty field at a speed no Silla horse can match, one cut on the pass, gone over the ridge before the escort draws. On the last morning the yard is swept and nothing in it belongs to him any more except the black horse at the post. Gomanari carries him onto the Yellow Mountain field against the white Hansul, and stands by its master’s planted sword after the field is quiet.',
		events: [
			{ year: 648, label: 'The border years: carries Gyebek through Silla escorts to their generals, one cut on the pass.' },
			{ year: 660, label: 'Carries Gyebek to Yellow Mountain; stands by the planted sword.' }
		]
	},
	{
		id: 'bisamun',
		kingdom: 'silla',
		color: '#6B2A1E',
		title: 'Bidam’s war horse',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/bisamun-riderless.jpg?v=1794202556121',
		hanja: '毘沙門',
		coat: 'Dark mahogany blood-bay, heavy black mane and long forelock, black legs; nine prayer beads knotted under the jaw.',
		tagline: 'Named for the guardian king of the north; will not be led by anyone else.',
		arc: 'Bisamun is named for Vaiśravaṇa, the guardian king who stands at the north of every temple with a pagoda in his hand. Through the Radiance siege Bidam goes down to the lines to stand beside him, saying nothing. Before the last gate opens he saddles the horse himself — which a Sangdedung does not do — and knots nine beads from his string to the bridle. When it is over, the horse stands riderless over him and lets no groom near, then walks north.',
		events: [{ year: 647, label: 'Carries Bidam out of Radiance Fortress; walks north riderless.' }]
	},
	{
		id: 'hadong',
		kingdom: 'silla',
		color: '#A0522D',
		title: 'Kim Chunchu’s road horse',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/hadong-empty-saddle.jpg?v=1794202313039',
		hanja: '夏冬',
		coat: 'Lean rangy red bay with a fine head, black stockings and a thin black mane; court tack with magenta tassels.',
		tagline: 'A diplomat’s horse, named for summer and winter — it has to stand in both.',
		arc: 'Chunchu leaves by the west gate of the Moon Palace on Hadong, a lean red bay he named for summer and winter, because a diplomat’s horse, he says, has to stand in both. Yushin walks beside the bridle as far as the gate and no farther. When Chunchu comes back down the last hill on foot, thinner, his left hand bound, Yushin has brought the horse: Hadong tied at the front of the lines with an empty saddle, the way some armies carry an empty chair.',
		events: [
			{ year: 642, label: 'Carries Chunchu out of the west gate toward Goguryeo.' },
			{ year: 642, label: 'Waits at the border with an empty saddle for his return.' }
		]
	},
	{
		id: 'damul',
		kingdom: 'goguryeo',
		color: '#7A2418',
		title: 'Yeon Gesomun’s war stallion',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/sasu-damul-knot.jpg?v=1794202832327',
		hanja: '多勿',
		coat: 'The biggest horse on any field: deep brown-red stallion with a thick black mane and tail; in battle, Goguryeo gaema barding with a steel chamfron and red plume.',
		tagline: 'Gesomun’s war stallion — named for winning back the lost land.',
		arc: 'Damul takes its name from the old Goguryeo word 다물 (多勿): to win back what was lost. Browner and darker than Hadong, redder and larger than Bisamun, it charges into water and spears without being asked and bites other horses. At the Sasu River it carries Gesomun, a crow sword in each hand, through the Western riders in the winter shallows.',
		events: [{ year: 662, label: 'Carries Gesomun into the Sasu shallows against the West.' }],
		formerNames: ['Bulgae'],
		formerBoards: ['/obj_bulgae.png']
	},
	{
		id: 'chunma',
		kingdom: 'silla',
		color: '#F1E6C8',
		title: 'Heavenly horse of Najung',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/chunma-najeong-kneel.jpg?v=1794202857012',
		hanja: '天馬',
		mythic: true,
		coat: 'Wingless white heavenly horse riding cloud-streamers, as on the Chunmachong saddle-flap.',
		tagline: 'Knelt and wept beside a purple egg at Najung, then rose into the sky.',
		arc: 'One morning at the Najung well a white horse kneels and cries beside something in the grass. When it sees men coming it neighs and rises into the sky. Alpyung is the first to look down at what it was kneeling over: a purple egg, and in it Hyukgosé. Much later, when the country has a name and a calendar and a clerk for everything, the horse is painted on a saddle-flap, buried with a king, and called Chunma, the heavenly horse.',
		events: [{ year: -69, label: 'Kneels beside the purple egg at Najung; rises into the sky.' }]
	},
	{
		id: 'sinrok',
		kingdom: 'baekje',
		color: '#E3C98A',
		title: 'Guardian deer of Baekje',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/sinrok-buak-summit.jpg?v=1794202667928',
		hanja: '神鹿',
		mythic: true,
		coat: 'Pale white-gold stag with tall branching antlers.',
		tagline: 'The guardian deer that led Onjo and Biryu south — and stayed with Onjo.',
		arc: 'Owned by no one. The stag leads the two brothers south from Jolbon to the summit where the land can be read. Biryu laughs too loudly, says the deer has no taste, and takes his half of the people down to Michuhol and the salt flats. The stag stays. Baekje will call it Sinrok, the guardian deer, for as long as Baekje has anything to call. Long before Wirye, the same deer carries Hallakgungi west out of the magistrate’s house.',
		events: [
			{ year: -18, label: 'Leads Onjo and Biryu south; stays with Onjo.' },
			{ label: 'Carries Hallakgungi west from the magistrate’s house.' },
			{ year: 632, label: 'Answers a stolen crown on the White River and carries a drowning boy out.' }
		]
	},
	{
		id: 'samjogo',
		kingdom: 'goguryeo',
		color: '#C30000',
		title: 'Three-legged crow, guardian of Goguryeo',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/samjogo-cavern-door.jpg?v=1794202424520',
		hanja: '三足烏',
		mythic: true,
		coat: 'Black three-legged crow — always three legs — under a red sun.',
		tagline: 'The three-legged crow that walked Yuhwa south, and later tore the red book.',
		arc: 'Owned by no one. When the sun-chariot cannot stop twice, Haemosu sends Samjogo. The crow is already on the packed earth, three legs and a red sun on the wing, and he looks back once so Yuhwa will not miss the joke. He walks her south and does not explain the map. Later he keeps pace with Jumong through the pines, waits on the far bank of the Amnok when the tortoises carry him over — Jumong counts the legs, grinning, and gets three — and sits above the cavern mouth where the road turns. Under a red sun it rides south with him, and the crow becomes Goguryeo’s mark: stamped on every commander’s ring-pommel in Pyongyang. On the road down he takes Kangrim’s red book and tears it, and the hours come out of order.',
		events: [{ year: -37, label: 'Waits on the far bank of the Amnok; leads Jumong south.' }]
	},
	{
		id: 'huanglong',
		kingdom: 'tang',
		color: '#D9A520',
		title: 'Yellow dragon of the West throne',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/guardian-taizong-huanglong.jpg?v=1794202328930',
		hanja: '黃龍',
		mythic: true,
		coat: 'Lean gold the West dragon in ink-brush — three claws, calligraphic mane, a body like a drawn bow.',
		tagline: 'The beast at the centre of the five directions, and the only one the emperor wears.',
		arc: 'In the old cosmology four beasts keep the four quarters — the Azure Dragon in the east, the White Tiger in the west, the Vermilion Bird in the south, the Black Tortoise in the north — and the fifth, the Yellow Dragon, keeps the centre. The centre is where the emperor sits, so the dragon sits there too. The Second Emperor wears it in gold thread on his yellow robe and lends its smaller cousins to his marshals as banner names. Nobody in Chang’an claims to have seen it. Everyone in Chang’an knows which way it faces.',
		events: [{ year: 645, label: 'Rides over the Second Emperor’s banners toward Liaodong.' }]
	},
	{
		id: 'gonyeon',
		kingdom: 'buyeo',
		color: '#5C3A21',
		title: 'Brown horse of Buyeo',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/guardian-geumwa-gonyeon.jpg?v=1794202352802',
		hanja: '鯤淵',
		mythic: true,
		coat: 'Stocky chocolate-brown steppe horse, shaggy mane, a small gold frog on the halter.',
		tagline: 'The horse that wept at a boulder and found Buyeo a king underneath it.',
		arc: 'King Haeburu of Buyeo had no son and prayed to every mountain and river that would listen. On the way home his horse stopped at the pond of Gonyun, looked at a large boulder, and wept. The king had the stone rolled over, and under it lay a small child, gold-coloured and shaped like a frog. Haeburu called the boy Gumwa, Gold Frog, and made him heir. The horse is named for the pond. It has walked beside the gold-frog king ever since, which in a horse kingdom is better proof of a crown than any document.',
		events: [{ label: 'Weeps at the boulder of Gonyun; the gold-frog child Gumwa is found beneath it.' }]
	},
	{
		id: 'gom',
		kingdom: 'joseon',
		color: '#4A3020',
		title: 'Great bear of Old Joseon',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/dangun-gom-asadal.jpg?v=1794202876869',
		hanja: '熊',
		mythic: true,
		coat: 'Huge dark-brown bear with a heavy shoulder hump and lighter-tipped fur.',
		tagline: 'The shape Ungnyeo left in the cave, and the beast that walked beside her son.',
		arc: 'A bear and a tiger asked Hwanung to make them human. He gave them a bundle of mugwort and twenty cloves of garlic and a hundred days without sunlight. The tiger left on the twenty-first day. The bear stayed, and came out a woman, Ungnyeo, and her son was Dangun. The shape she walked out of did not go back into the mountain. It sits at the edge of Asadal’s firelight, enormous and patient, and lets exactly one person put a hand in its fur.',
		events: [{ label: 'Keeps to the cave for a hundred days; the bear becomes Ungnyeo, mother of Dangun.' }]
	},
	{
		id: 'gwahama',
		kingdom: 'tamla',
		color: '#F4F0E6',
		title: 'Jeju pony of Tamla',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/yuridora-gwahama-oranges.jpg?v=1794204528723',
		hanja: '果下馬',
		mythic: true,
		coat: 'Small sturdy white Jeju pony, short-legged, with a thick white mane.',
		tagline: 'The horse small enough to ride under the fruit trees, and rude enough to eat the fruit.',
		arc: 'The mainland books call it the fruit-tree horse, because a man can ride it under the branches of an orange grove without ducking. On Tamla it needs no book. It follows Yuri Dora from grove to shore, eats the oranges he stacks, ignores him when he tells it to hurry, and waits on the black rocks for every boat that has ever left.',
		events: [{ year: 656, label: 'Follows Yuri Dora through the orange groves while he tells Gyebek the island’s stories.' }]
	},
	{
		id: 'kinshi',
		kingdom: 'yamato',
		color: '#D4A12A',
		title: 'Golden kite of the East',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/takutsu-kinshi-prow.jpg?v=1794202835616',
		hanja: '金鵄',
		formerNames: ['금치'],
		mythic: true,
		coat: 'Large golden kite with long fingered wings and a forked tail.',
		tagline: 'The kite that landed on the first emperor’s bow, and flew ahead of the ships to the White River.',
		arc: 'When Jimmu fought his way into the East and the battle would not turn, a golden kite came down out of the sky and landed on the tip of his bow, and its flash blinded the enemy. The East kept the bird. Centuries later it rides the wind ahead of the eight hundred ships that sail to restore Baekje, and Echi no Takutsu, who believes in omens the way some men believe in rope, takes it for a promise.',
		events: [{ year: 663, label: 'Flies ahead of the Eastern fleet to the White River.' }]
	},
	{
		id: 'sunfox',
		kingdom: 'goguryeo',
		color: '#F0B429',
		title: 'A fox the houses invented later',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/yuhwa-exile-fox-pine.jpg?v=1794204526236',
		mythic: true,
		coat: 'The road was never a fox. It was Samjogo: a black crow, three legs, a red sun on the wing.',
		tagline: 'The houses later put a pale fox on Yuhwa’s road. The crow was already walking.',
		arc: 'When Habek casts Yuhwa out and the sun-chariot cannot stop twice, Haemosu sends Samjogo. The houses told it afterwards as a pale fox, because a fox is easier to remember than a crow with a leg too many. The chronicle keeps the crow.',
		events: [{ label: 'Does not lead Yuhwa. Samjogo does.' }]
	},
	{
		id: 'baitiwu',
		kingdom: 'tang',
		color: '#3A3A42',
		title: 'The Second Emperor’s horse in the west',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-baitiwu-night-ride.jpg?v=1794202566790',
		hanja: '白蹄烏',
		coat: 'Black from ear to tail, white at all four feet.',
		tagline: 'Ran two hundred li in one night and put a twenty-year-old prince at a warlord’s gate by dawn.',
		arc: 'The first of the six stone horses in the gallery behind the Liangyi Hall. When the warlord who held the west broke at Qianshuiyuan before noon, the generals wanted rest; the prince did not. Baitiwu ran all night, two hundred li, and the warlord woke to find the West at his gate and simply surrendered. The emperor still calls it the most exhausted and the most pleased he has ever been.',
		events: [{ year: 618, label: 'Night ride from Qianshuiyuan; the west surrenders at dawn.' }]
	},
	{
		id: 'telebiao',
		kingdom: 'tang',
		color: '#D8B860',
		title: 'The Second Emperor’s horse at Taiyuan',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-telebiao-queshu.jpg?v=1794202566943',
		hanja: '特勒驃',
		coat: 'Yellow, with a pale muzzle — a steppe horse with a Turkic name.',
		tagline: 'Eight engagements in one day, and not one complaint.',
		arc: 'He came off the steppe with a Turkic name, and the prince had not the heart to take it from him. When a northern warlord seized Taiyuan — his father’s own city, the West 173 marched out of — Telebiao carried him down the Queshu valley: eight engagements in a single day, two days without food, three without armour off. The horse never complained. The rider never stopped.',
		events: [{ year: 620, label: 'Queshu valley: eight engagements in a day; Taiyuan retaken.' }]
	},
	{
		id: 'qingzhui',
		kingdom: 'tang',
		color: '#8C98A0',
		title: 'The Second Emperor’s horse at Hulao',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-qingzhui-hulao.jpg?v=1794202567256',
		hanja: '青騅',
		coat: 'Grey-dappled, and fast as a rumour.',
		tagline: 'Five arrows at Hulao — every one from behind.',
		arc: 'At Hulao a rival who called himself king came with a hundred thousand men to relieve Luoyang. The prince had perhaps three thousand five hundred riders and chose to be rude about the arithmetic. Five arrows struck Qingzhui, every one of them from behind: by the time the archers drew, the grey was already past them.',
		events: [{ year: 621, label: 'Hulao: three thousand five hundred riders against a hundred thousand.' }]
	},
	{
		id: 'shifachi',
		kingdom: 'tang',
		color: '#B8322A',
		title: 'The Second Emperor’s horse of two pretenders',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-shifachi-hedgehog.jpg?v=1794202567337',
		hanja: '什伐赤',
		coat: 'Red as a seal — the name is a Turkic title, worn like one.',
		tagline: 'Finished the charge with five arrows in the hindquarters, bristling like a hedgehog.',
		arc: 'In one spring he carried the prince against both pretenders — the one shut up in Luoyang and the one who came to save him. Five arrows in the hindquarters and he finished the charge regardless, bristling like a hedgehog that had lost its temper. Two pretenders taken in one season on that horse, and the historians still insist on crediting the rider.',
		events: [{ year: 621, label: 'Carries the prince against Luoyang and its relief army.' }]
	},
	{
		id: 'quanmaogua',
		kingdom: 'tang',
		color: '#B8935A',
		title: 'The Second Emperor’s horse at the Ming River',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-quanmaogua-nine-arrows.jpg?v=1794202567533',
		hanja: '拳毛騧',
		coat: 'Curly-coated and black-muzzled — the ugliest horse in the empire.',
		tagline: 'Nine arrows, six in front and three behind; stood until the fighting was done.',
		arc: 'The ugliest horse in the empire and the most stubborn. By the Ming River, against the last of the rebels, he took nine arrows — six in front, three behind; the masons who cut his panel counted them carefully. He stood until the fighting was done. Then he lay down, as though he had only been waiting for permission.',
		events: [{ year: 622, label: 'Ming River: nine arrows; stands until the battle ends.' }]
	},
	{
		id: 'saluzi',
		kingdom: 'tang',
		color: '#6E2C4A',
		title: 'The Second Emperor’s most loyal warrior',
		cover: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/steed-saluzi-arrow.jpg?v=1794202567898',
		hanja: '颯露紫',
		coat: 'Purple, the colour of a fresh bruise, and quite as proud of himself.',
		tagline: 'The most loyal warrior the emperor ever had — never held office, never asked for anything, and was a horse.',
		arc: 'At their first audience the emperor tells Chunchu he is alive because he reads people well — “that, and Saluzi,” the most loyal warrior he ever had, who never held office and took an arrow meant for him outside Luoyang. Chunchu has a clerk of the Ministry of War search the rolls for an afternoon and finds no Saluzi anywhere. In the gallery of stone horses the emperor saves the third panel for last: the young prince had galloped too far ahead and found himself alone with the pretender’s army; an arrow took Saluzi in the chest, and he stood with it in him until one of the generals rode in and drew it out with his bare hands. Saluzi carried the prince back to camp, and then died. At Zhaoling he stands nearest the door.',
		events: [
			{ year: 621, label: 'Takes an arrow outside Luoyang; carries the prince back to camp and dies.' },
			{ year: 648, label: 'Introduced to Chunchu in the gallery of the six stone horses.' }
		]
	}
];

/** Profile id for a canon animal — prefixed so it never collides with a person id. */
export function animalProfileId(id: AnimalId): string {
	return `animal-${id}`;
}

function canonOf(id: AnimalId): CanonAnimal {
	return CANON[id] as CanonAnimal;
}

/** Every board that identifies this animal in a still's `refs` (including retired names). */
export function animalBoards(def: AnimalDef): string[] {
	const c = canonOf(def.id);
	return [c.board, c.battleBoard, ...(def.formerBoards ?? [])].filter((b): b is string => !!b);
}

/** Names that identify this animal in a still's id / alt / canon header. */
export function animalNames(def: AnimalDef): string[] {
	const c = canonOf(def.id);
	return [c.name, ...(c.ko ? [c.ko] : []), ...(def.formerNames ?? [])];
}

export function toAnimalPerson(def: AnimalDef): Person {
	const c = canonOf(def.id);
	const guided = !!c.guides?.length;
	const owners = guided ? c.guides! : c.owner ? [c.owner] : [];
	const aliases = [c.name, ...(c.ko ? [c.ko] : []), ...(def.hanja ? [def.hanja] : [])];
	return {
		id: animalProfileId(def.id),
		name: c.name,
		korean: c.ko,
		hanja: def.hanja,
		entity: 'animal',
		kingdom: def.kingdom,
		color: def.color,
		title: def.title,
		tagline: def.tagline,
		arc: def.arc,
		events: def.events,
		owners,
		ownersLabel: guided ? 'Guided' : def.mythic ? 'Bound to' : 'Rider',
		avatar: def.cover ?? c.board,
		objectImage: c.board,
		object: def.coat,
		aliases: [...new Set(aliases)]
	};
}

export const ANIMAL_INDEX: { profileId: string; boards: string[]; names: string[] }[] =
	ANIMAL_DEFS.map((def) => ({
		profileId: animalProfileId(def.id),
		boards: animalBoards(def),
		names: animalNames(def)
	}));

export const ANIMALS: Person[] = ANIMAL_DEFS.map(toAnimalPerson);
