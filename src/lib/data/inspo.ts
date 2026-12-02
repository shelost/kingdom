/**
 * What King for All is for, what it draws on, and the pictures it measures itself against.
 * Read by /inspo. The intentions restate AGENTS.md in the author's own terms; the Asterix
 * model and the gallery tags were added on 2026-12-02.
 *
 * Every artwork says how sure its identification is. `echo.kind` says whether the thing it
 * calls back to is already in the story (`story`) or is something we mean it to do (`aim`).
 */

export type Intention = { title: string; ko: string; body: string };

export const INTENTIONS: Intention[] = [
	{
		title: 'A mythology for Korea',
		ko: '한국을 위한 신화',
		body: 'Do for ancient Korea what Tolkien wanted to do for England with Middle-earth: give a people a mythology of its own, told as one living universe.'
	},
	{
		title: 'The prestige of Olympus',
		ko: '올림포스의 위상',
		body: 'Raise Korean myth and worldbuilding to the standing of the Greco-Roman canon and the Renaissance painting it inspired. The musok gods (Haemosu, Ibiga, Samsin, Daebyul, Sobyul and the rest) are as human, vain and beautiful as the Olympians.'
	},
	{
		title: 'What is distinctly Korean',
		ko: '한국만의 것',
		body: 'Teach the real history and traditions of the Samhan, distinct from China and Japan: musok, the hwarang, the jougwan, the hwandu daedo, the gaema musa.'
	},
	{
		title: 'A great character drama',
		ko: '인물극',
		body: 'Tell it on the scale of Romance of the Three Kingdoms, with figures as striking as Chunchu, Yeon Gaesomun, Yushin and Gyebek.'
	},
	{
		title: 'Raw emotion and heat',
		ko: '날것의 감정',
		body: 'Lust, love, rage and grief at a heat most historical Asian settings never allow.'
	},
	{
		title: 'A new way to tell a story',
		ko: '새로운 이야기 방식',
		body: 'Wiki, chronicle, animation, interactive 3D and game play as one experience in one app, not a book with extras.'
	},
	{
		title: 'A Christian end',
		ko: '그리스도교적 결말',
		body: 'Advance an ultimately Christian message. Hannim (Hananim) appears rarely and only near the end, as fulfilment, the way the Renaissance painted the pagan gods at full strength inside a Christian world.'
	}
];

/* ------------------------------------------------------------------ Asterix */

export type Status = 'story' | 'aim';
export type Pair = { theirs: string; ours: string; note: string; status: Status };

/** Asterix's world, and where it lands in ours. Gaul is the Samhan; Rome is China. */
export const ASTERIX_WORLD: Pair[] = [
	{
		theirs: 'Gaul',
		ours: 'The Samhan',
		note: 'Small, quarrelsome kingdoms on the edge of a universal empire, proud of their own gods and manners.',
		status: 'story'
	},
	{
		theirs: 'Rome',
		ours: 'China: Sui and Tang',
		note: 'The empire that believes it already owns the world and keeps sending more men to prove it.',
		status: 'story'
	},
	{
		theirs: 'Julius Caesar',
		ours: 'Emperor Taizong of Tang (and Emperor Yang of Sui before him)',
		note: 'Brilliant, vain, and stopped by people he thought were provincials.',
		status: 'story'
	},
	{
		theirs: 'The one village that still holds out',
		ours: 'Ansi fortress, 645',
		note: 'Taizong brings the empire to one Goguryeo fortress, sits outside it for months, and goes home.',
		status: 'story'
	},
	{
		theirs: 'The legion camps around the village',
		ours: 'Sui’s million at the Salsu (612); Tang garrisons after 668',
		note: 'The empire’s machinery, large, drilled and a little absurd up close.',
		status: 'story'
	},
	{
		theirs: 'Britain, the cousins across the water',
		ours: 'Japan: the Wa',
		note: 'Baekje’s friends over the sea, with their own odd customs; their fleet burns at the Baekgang in 663.',
		status: 'story'
	},
	{
		theirs: 'Goths and other northern tribes',
		ours: 'The Mohe, Khitan and Turks',
		note: 'The peoples beyond the frontier whom both empire and kingdoms try to hire, fear and look down on.',
		status: 'aim'
	},
	{
		theirs: 'The winged helmet',
		ours: 'The jougwan, the feathered cap',
		note: 'A silhouette you know at a glance. Goguryeo men wear bird feathers on their caps.',
		status: 'story'
	},
	{
		theirs: 'Menhirs',
		ours: 'Dolmens',
		note: 'The peninsula is thick with them; Gochang, Hwasun and Ganghwa are World Heritage sites.',
		status: 'aim'
	},
	{
		theirs: 'The wild-boar feast',
		ours: 'Goguryeo’s spring hunt and its feast',
		note: 'The hunt on the hill in the third month, where a nobody like Ondal could win the king’s eye.',
		status: 'aim'
	}
];

/** The mystic side of Asterix: druid, potion, gods, and what the sky might do. */
export const ASTERIX_MYSTIC: Pair[] = [
	{
		theirs: 'Getafix the druid',
		ours: 'The mudang',
		note: 'The shaman who knows the rites, reads the omens and is the only one the chief half-fears. The mudang are “Bari’s daughters in the trade.”',
		status: 'story'
	},
	{
		theirs: 'The magic potion',
		ours: 'The flowers of the Western Flower Field',
		note: 'Hallakgungi’s field grows flowers that revive, ruin and set men fighting: “resurrection and ruin grow in the same row.” A brewed, comic, repeatable gift that could change a battle.',
		status: 'story'
	},
	{
		theirs: '“By Toutatis!”',
		ours: 'Each kingdom swears by its own gods',
		note: 'Oaths and curses by Haemosu, by Samsin Halmang, by the mountain: a running mark of who is speaking and where they come from.',
		status: 'aim'
	},
	{
		theirs: 'Fear that the sky will fall on their heads',
		ours: 'The extra suns',
		note: 'In our myth the sky really did nearly fall: Heaven–Earth King’s twins had to shoot down the extra noon so the world could live.',
		status: 'story'
	},
	{
		theirs: 'Traditional religion against the empire’s',
		ours: 'Musok beside Buddhism and the empire’s Confucian order',
		note: 'Musok is never a leftover. It is a living faith all through the wars, and the empire’s ways do not replace it.',
		status: 'story'
	}
];

export const ASTERIX_COMEDY: string[] = [
	'Nation-based comedy: every kingdom has its manners, and the jokes come from how they see each other. Goguryeo blunt and proud, Baekje elegant and ironic, Silla ranked by bone and paperwork, Tang grand and certain, the Wa polite and baffling.',
	'The empire is the straight man. Its officials, generals and emperors take themselves seriously; the joke is that the small people keep winning.',
	'Puns and names: Goscinny’s names were jokes; ours can play the same way in Korean and English where it fits, without cheapening the real people.',
	'The humour sits next to real stakes. Asterix is funny and the Romans still burn villages; Hwangsan is still Hwangsan.'
];

/* ------------------------------------------------------------------ inspirations */

export type Inspiration = {
	id: string;
	name: string;
	aspect: string;
	works: string;
	take: string;
	ours: string;
	big?: boolean;
};

export const INSPIRATIONS: Inspiration[] = [
	{
		id: 'tolkien',
		name: 'Tolkien',
		aspect: 'A national mythology',
		works: 'The Silmarillion, The Lord of the Rings, the letter on “a mythology for England”',
		take: 'One author building a whole mythology for a people, with its own ages, languages and loss.',
		ours: 'The Three Realms, the ages from Hwanung to the fall of Goguryeo, and the prophecy of the King for All.'
	},
	{
		id: 'greco-roman',
		name: 'The Greco-Roman canon and the Renaissance',
		aspect: 'Prestige, beauty, the gods as art',
		works: 'Homer, Ovid; Raphael, Michelangelo, Botticelli, Titian; the Laocoön and the Pergamon Gauls',
		take: 'Gods painted at full strength: glorious, erotic, human, and given fixed iconography.',
		ours: 'Haemosu’s five-dragon chariot, Samsin’s Life Flower, the gods’ fixed dress and attributes.'
	},
	{
		id: 'epic-cycle',
		name: 'The Epic Cycle',
		aspect: 'Gods and mortals in parallel',
		works: 'The Iliad and the lost poems of the Trojan War',
		take: 'A war on earth fought in step with a quarrel among the gods.',
		ours: 'The unification wars run beside musok events in the realms above and below.'
	},
	{
		id: 'germanic',
		name: 'Germanic heroic epic and Wagner',
		aspect: 'Myth as a people’s spirit',
		works: 'The Nibelungenlied, the Eddas, Wagner’s Ring; Schnorr von Carolsfeld, Rackham',
		take: 'Siegfried and the Valkyries became icons of a nation’s spirit.',
		ours: 'Jumong, Yushin, Gwanchang and the jougwan made into images a people can stand behind.'
	},
	{
		id: 'ages',
		name: 'Hesiod and Ovid',
		aspect: 'Myth told through the ages',
		works: 'Theogony, Metamorphoses',
		take: 'The whole sweep from the first gods to the recent past, as one telling.',
		ours: 'From Hannim and the Three Realms down through the founders to the end of the Three Kingdoms.'
	},
	{
		id: 'three-kingdoms',
		name: 'Romance of the Three Kingdoms',
		aspect: 'Character drama of rival kingdoms',
		works: 'Luo Guanzhong’s novel; Yoshitoshi’s prints of Cao Cao',
		take: 'Unforgettable rivals, schemes and loyalties across rival courts.',
		ours: 'Chunchu, Yeon Gaesomun, Yushin, Gyebek, Uija, Taizong.'
	},
	{
		id: 'asterix',
		name: 'Asterix',
		aspect: 'Comedy of nations against a universal empire',
		works: 'Goscinny and Uderzo, 1959 onward',
		take: 'Winged-helmet barbarians holding out against a world empire; national comedy; druids, magic potion and old gods.',
		ours: 'The Samhan against Sui and Tang, Ansi holding out, the Wa across the sea, mudang and the flower field.',
		big: true
	},
	{
		id: 'sublime',
		name: 'John Martin and the Romantic sublime',
		aspect: 'Epic scale: cities, skies and judgement',
		works: 'Martin’s biblical and landscape paintings; Thomas Cole’s Course of Empire; Aivazovsky’s seas',
		take: 'Tiny figures under enormous skies; capitals at their height and in flames.',
		ours: 'The falls of Sabi and Pyongyang, the Land of the Dead, the sun held in the sky.'
	},
	{
		id: 'body',
		name: 'Neoclassical and academic bodies',
		aspect: 'Heat, grief and the human figure',
		works: 'Canova, David, Cabanel, Repin, the Pietà',
		take: 'Desire and grief carried by the body alone.',
		ours: 'Haemosu and Yuhwa, Chunchu’s grief for Gotaso, the fallen sun.'
	},
	{
		id: 'ukiyo-e',
		name: 'Ukiyo-e',
		aspect: 'East Asian heroes in print',
		works: 'Yoshitoshi, Hokusai, Meiji war triptychs',
		take: 'Bold silhouettes, flat colour, the poise before a battle.',
		ours: 'How our gaema musa and generals can read as icons, and Japan as the neighbour across the water.'
	},
	{
		id: 'christian',
		name: 'The Christian frame',
		aspect: 'Fulfilment, not correction',
		works: 'Tolkien’s eucatastrophe; Lewis’s “myth became fact”; the Renaissance painting pagan gods in a Christian world',
		take: 'The old gods kept great, so the ending has weight.',
		ours: 'Hannim appears rarely and late; the longing for a King for All that no god can fulfil.'
	}
];

/* ------------------------------------------------------------------ gallery */

export type Sure = 'certain' | 'probable' | 'unknown';

export type Art = {
	id: string;
	src: string;
	title: string;
	artist: string;
	/** For sorting: the year (or the middle of the range) it was made. */
	year: number;
	date: string;
	where?: string;
	sure: Sure;
	nation: string[];
	era: string;
	medium: string;
	myth: string[];
	themes: string[];
	inspo: string[];
	about: string;
	echo: { text: string; kind: Status };
};

const I = (f: string) => `/inspo/${f}`;

export const ART: Art[] = [
	{
		id: 'bayeu-olympus',
		src: I('bayeu-olympus-giants.webp'),
		title: 'Olympus: The Battle of the Giants',
		artist: 'Francisco Bayeu',
		year: 1767,
		date: '1767–68',
		where: 'Museo del Prado, Madrid (oil sketch for the Royal Palace ceiling)',
		sure: 'probable',
		nation: ['Spain'],
		era: 'Late Baroque',
		medium: 'Oil sketch',
		myth: ['Greek & Roman'],
		themes: ['Gods at war', 'Sun & sky'],
		inspo: ['greco-roman', 'epic-cycle'],
		about: 'The Olympians throw the giants down from a crowded sky.',
		echo: { text: 'The realms above as a crowded ceiling, the way they should look when the gods take sides in the unification wars.', kind: 'aim' }
	},
	{
		id: 'martin-sodom',
		src: I('martin-sodom-gomorrah.jpg'),
		title: 'The Destruction of Sodom and Gomorrah',
		artist: 'John Martin',
		year: 1852,
		date: '1852',
		where: 'Laing Art Gallery, Newcastle',
		sure: 'certain',
		nation: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Bible'],
		themes: ['Fall of cities', 'Sun & sky'],
		inspo: ['sublime'],
		about: 'Fire from heaven over the cities of the plain; Lot’s family flees in the foreground.',
		echo: { text: 'Sabi burning in 660, and the court women at the rock later called the Falling Flowers, Nakhwaam.', kind: 'story' }
	},
	{
		id: 'yoshitoshi-cao-cao',
		src: I('yoshitoshi-cao-cao-nanping.jpg'),
		title: 'Moon over Nanping Mountain (Cao Cao)',
		artist: 'Tsukioka Yoshitoshi',
		year: 1885,
		date: '1885',
		where: 'From One Hundred Aspects of the Moon',
		sure: 'certain',
		nation: ['Japan'],
		era: 'Ukiyo-e (Meiji)',
		medium: 'Woodblock print',
		myth: ['Three Kingdoms'],
		themes: ['Rulers', 'Empire'],
		inspo: ['three-kingdoms', 'ukiyo-e'],
		about: 'Cao Cao stands on his boat with his spear before the Battle of Red Cliffs, composing a poem to the moon.',
		echo: { text: 'Taizong outside Ansi in 645: the emperor who brought the whole empire east and was stopped by one fortress.', kind: 'story' }
	},
	{
		id: 'griepenkerl-prometheus',
		src: I('griepenkerl-prometheus.jpg'),
		title: 'Prometheus Freed by Heracles',
		artist: 'Christian Griepenkerl',
		year: 1878,
		date: '1878',
		where: 'Prometheus cycle, Augusteum, Oldenburg',
		sure: 'probable',
		nation: ['Germany', 'Austria'],
		era: 'Academic art',
		medium: 'Oil',
		myth: ['Greek & Roman'],
		themes: ['Descent from heaven', 'Heroic death'],
		inspo: ['greco-roman'],
		about: 'Heracles has shot the eagle; Prometheus hangs in his chains on the rock.',
		echo: { text: 'Hwanung goes down to men with three seals, and history is what that descent costs.', kind: 'story' }
	},
	{
		id: 'tiepolo-ceiling',
		src: I('tiepolo-virtue-nobility-ceiling.jpg'),
		title: 'Allegory of Virtue and Nobility',
		artist: 'Giambattista Tiepolo',
		year: 1745,
		date: 'c. 1745',
		where: 'Ca’ Rezzonico, Venice',
		sure: 'probable',
		nation: ['Italy'],
		era: 'Rococo',
		medium: 'Ceiling painting',
		myth: ['Allegory'],
		themes: ['Sun & sky', 'Descent from heaven'],
		inspo: ['greco-roman'],
		about: 'Winged figures ride the clouds while Ignorance tumbles out of the frame.',
		echo: { text: 'The Rabbit King’s palace on the clouds of the western heaven, and the Sky Princess taking the stair down to become Samsin.', kind: 'story' }
	},
	{
		id: 'aivazovsky-storm',
		src: I('aivazovsky-storm-1865.webp'),
		title: 'Storm off a rocky coast',
		artist: 'Ivan Aivazovsky',
		year: 1865,
		date: '1865 (signed)',
		sure: 'probable',
		nation: ['Russia'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['History'],
		themes: ['Sea & storm'],
		inspo: ['sublime'],
		about: 'A ship runs before a storm under a black cliff while a figure watches from the rocks. Signed by Aivazovsky; the title is not certain.',
		echo: { text: 'The Dragon King’s sea at the east end of the world, where Gusamsin’s palace sits under black water.', kind: 'story' }
	},
	{
		id: 'cabanel-fallen-angel',
		src: I('cabanel-fallen-angel.webp'),
		title: 'The Fallen Angel',
		artist: 'Alexandre Cabanel',
		year: 1847,
		date: '1847',
		where: 'Musée Fabre, Montpellier',
		sure: 'certain',
		nation: ['France'],
		era: 'Academic art',
		medium: 'Oil',
		myth: ['Bible', 'Christian'],
		themes: ['Love & desire', 'Sun & sky'],
		inspo: ['body', 'christian'],
		about: 'Lucifer after the fall, beautiful and furious, with a tear in the eye he hides behind his arm.',
		echo: { text: 'Haemosu’s younger brother, the sun that was shot down with a golden arrow; Daebyul names him Haewonmek and sets him on the night road.', kind: 'story' }
	},
	{
		id: 'hoffmann-rheingold',
		src: I('hoffmann-rheingold-design.jpg'),
		title: 'Stage design for Das Rheingold, scene one',
		artist: 'Josef Hoffmann',
		year: 1876,
		date: '1876',
		where: 'For the first Bayreuth Ring',
		sure: 'probable',
		nation: ['Austria', 'Germany'],
		era: 'Romanticism',
		medium: 'Stage design',
		myth: ['Germanic & Norse'],
		themes: ['River maidens'],
		inspo: ['germanic'],
		about: 'Alberich on the rock above the Rhine daughters, who swim around the gold.',
		echo: { text: 'Habek, god of the river, and his three daughters in the Amnok shallows, where Haemosu finds Yuhwa.', kind: 'story' }
	},
	{
		id: 'cole-consummation',
		src: I('cole-empire-consummation.jpg'),
		title: 'The Course of Empire: The Consummation of Empire',
		artist: 'Thomas Cole',
		year: 1836,
		date: '1836',
		where: 'New-York Historical Society',
		sure: 'certain',
		nation: ['United States', 'England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Allegory', 'History'],
		themes: ['Empire', 'Fall of cities'],
		inspo: ['sublime', 'asterix'],
		about: 'An empire at its height: marble harbour, triumph, crowds. Third of five canvases.',
		echo: { text: 'Chang’an under Taizong, the Rome of our story, and Sabi in its last splendour before 660.', kind: 'story' }
	},
	{
		id: 'rolli-jupiter',
		src: I('rolli-jupiter.webp'),
		title: 'Jupiter',
		artist: 'Gianluca Rolli',
		year: 2017,
		date: 'c. 2017',
		sure: 'probable',
		nation: ['Italy'],
		era: 'Contemporary',
		medium: 'Digital illustration',
		myth: ['Greek & Roman'],
		themes: ['Gods at war', 'Sun & sky'],
		inspo: ['greco-roman'],
		about: 'Jupiter with the thunderbolt against a helmeted giant: a modern illustrator painting the gods with full force.',
		echo: { text: 'The force our gods should carry in pictures: Haemosu’s chariot, Ibiga’s weather.', kind: 'aim' }
	},
	{
		id: 'repin-ivan',
		src: I('repin-ivan-and-son.jpg'),
		title: 'Ivan the Terrible and His Son Ivan',
		artist: 'Ilya Repin',
		year: 1885,
		date: '1883–85',
		where: 'Tretyakov Gallery, Moscow',
		sure: 'certain',
		nation: ['Russia'],
		era: 'Realism',
		medium: 'Oil',
		myth: ['History'],
		themes: ['Grief', 'Rulers'],
		inspo: ['body'],
		about: 'The tsar holds the son he has just struck, horror in his eyes.',
		echo: { text: 'Chunchu hearing that Gotaso died at Daeya in 642: a ruler’s grief for a child, and the war it sets going.', kind: 'story' }
	},
	{
		id: 'martin-sadak',
		src: I('martin-sadak.jpg'),
		title: 'Sadak in Search of the Waters of Oblivion',
		artist: 'John Martin',
		year: 1812,
		date: '1812',
		where: 'Saint Louis Art Museum',
		sure: 'certain',
		nation: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Literature'],
		themes: ['Underworld'],
		inspo: ['sublime'],
		about: 'A tiny man climbs a wall of rock toward a hidden spring, from the oriental tales of James Ridley.',
		echo: { text: 'Bari, the abandoned princess who goes west through the land of the dead for the water that heals her father.', kind: 'aim' }
	},
	{
		id: 'martin-joshua',
		src: I('martin-joshua.jpg'),
		title: 'Joshua Commanding the Sun to Stand Still upon Gibeon',
		artist: 'John Martin',
		year: 1816,
		date: '1816',
		where: 'National Gallery of Art, Washington',
		sure: 'certain',
		nation: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Bible'],
		themes: ['Sun & sky', 'Gods at war'],
		inspo: ['sublime'],
		about: 'A battle in a storm-lit valley while Joshua holds the sun in the sky.',
		echo: { text: 'Heaven–Earth King’s twins dropping the extra noon, and Haemosu keeping the remaining sun on schedule.', kind: 'story' }
	},
	{
		id: 'laocoon',
		src: I('laocoon.webp'),
		title: 'Laocoön and His Sons',
		artist: 'Agesander, Athenodoros and Polydorus of Rhodes',
		year: -40,
		date: '1st century BC (?)',
		where: 'Vatican Museums',
		sure: 'certain',
		nation: ['Ancient Greece'],
		era: 'Hellenistic',
		medium: 'Marble',
		myth: ['Greek & Roman'],
		themes: ['Heroic death'],
		inspo: ['greco-roman', 'body'],
		about: 'The Trojan priest and his sons crushed by serpents the gods sent; the sculpture the Renaissance learned anguish from.',
		echo: { text: 'How a mortal looks when a god’s anger lands on him: the register for those our gods break.', kind: 'aim' }
	},
	{
		id: 'ludovisi-gaul',
		src: I('ludovisi-gaul.jpg'),
		title: 'Gaul Killing Himself and His Wife (the Ludovisi Gaul)',
		artist: 'Roman copy of a Pergamene bronze',
		year: -225,
		date: 'original c. 230–220 BC',
		where: 'Palazzo Altemps, Rome',
		sure: 'certain',
		nation: ['Ancient Greece', 'Ancient Rome'],
		era: 'Hellenistic',
		medium: 'Marble',
		myth: ['Gauls'],
		themes: ['Heroic death', 'Grief'],
		inspo: ['greco-roman', 'asterix'],
		about: 'A defeated Gaul holds up his dead wife and drives the sword into his own chest rather than be taken.',
		echo: { text: 'Gyebek kills his own family before Hwangsan in 660, then rides out with five thousand against fifty thousand.', kind: 'story' }
	},
	{
		id: 'pieta',
		src: I('michelangelo-pieta.jpg'),
		title: 'Pietà',
		artist: 'Michelangelo',
		year: 1499,
		date: '1498–99',
		where: 'St Peter’s Basilica, Rome',
		sure: 'certain',
		nation: ['Italy'],
		era: 'Renaissance',
		medium: 'Marble',
		myth: ['Christian'],
		themes: ['Grief'],
		inspo: ['greco-roman', 'christian'],
		about: 'Mary holds the dead Christ across her knees.',
		echo: { text: 'Where the end has to land: grief that is answered, not erased. Hannim arrives late, as fulfilment.', kind: 'aim' }
	},
	{
		id: 'dying-gaul',
		src: I('dying-gaul.jpg'),
		title: 'The Dying Gaul',
		artist: 'Roman copy of a Pergamene bronze',
		year: -225,
		date: 'original c. 230–220 BC',
		where: 'Capitoline Museums, Rome',
		sure: 'certain',
		nation: ['Ancient Greece', 'Ancient Rome'],
		era: 'Hellenistic',
		medium: 'Marble',
		myth: ['Gauls'],
		themes: ['Heroic death'],
		inspo: ['greco-roman', 'asterix'],
		about: 'A naked Gaul with his torc and broken horn bleeds out on his shield: the empire’s enemy, made noble by the empire’s own sculptors.',
		echo: { text: 'Gwanchang, sixteen, who takes an armoured horse and one spear and charges the Baekje line alone at Hwangsan.', kind: 'story' }
	},
	{
		id: 'tiepolo-norton-simon',
		src: I('tiepolo-virtue-nobility-norton-simon.jpg'),
		title: 'Virtue and Nobility Putting Ignorance to Flight',
		artist: 'Giambattista Tiepolo',
		year: 1745,
		date: 'c. 1745',
		where: 'Norton Simon Museum, Pasadena',
		sure: 'certain',
		nation: ['Italy'],
		era: 'Rococo',
		medium: 'Oil',
		myth: ['Allegory'],
		themes: ['Sun & sky', 'Descent from heaven'],
		inspo: ['greco-roman'],
		about: 'A tall ceiling design: figures in light rise while the dark ones fall away below.',
		echo: { text: 'How descents from heaven should read from below: Hwanung, the Sky Princess, Haemosu’s chariot.', kind: 'aim' }
	},
	{
		id: 'moonlit-shipwreck',
		src: I('moonlit-shipwreck.jpg'),
		title: 'Shipwreck survivors under the moon',
		artist: 'Unidentified (in the manner of Aivazovsky)',
		year: 1860,
		date: '19th century (?)',
		sure: 'unknown',
		nation: ['Russia'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['History'],
		themes: ['Sea & storm'],
		inspo: ['sublime'],
		about: 'Survivors cling to a rock while a ship goes down under a moon breaking through cloud. The painter is not identified.',
		echo: { text: 'The night after the Baekgang in 663, when the Wa fleet burned. And Yuhwa, who takes the night as moon.', kind: 'story' }
	},
	{
		id: 'raphael-athens',
		src: I('raphael-school-of-athens.jpg'),
		title: 'The School of Athens',
		artist: 'Raphael',
		year: 1510,
		date: '1509–11',
		where: 'Apostolic Palace, Vatican',
		sure: 'certain',
		nation: ['Italy'],
		era: 'Renaissance',
		medium: 'Fresco',
		myth: ['History'],
		themes: ['Rulers'],
		inspo: ['greco-roman', 'christian'],
		about: 'The pagan philosophers gathered under a Christian pope’s roof, each known by face and gesture.',
		echo: { text: 'The Renaissance model: the pagan world painted with honour inside a Christian frame, and a whole cast readable at a glance.', kind: 'aim' }
	},
	{
		id: 'schnorr-siegfried',
		src: I('schnorr-death-of-siegfried.jpg'),
		title: 'The Death of Siegfried',
		artist: 'Julius Schnorr von Carolsfeld',
		year: 1845,
		date: '1830s–60s',
		where: 'Nibelungen Halls, Munich Residenz',
		sure: 'probable',
		nation: ['Germany'],
		era: 'Nazarene',
		medium: 'Fresco',
		myth: ['Germanic & Norse'],
		themes: ['Heroic death'],
		inspo: ['germanic'],
		about: 'Hagen spears Siegfried in the back as he drinks at the spring.',
		echo: { text: 'A hero made a nation’s icon. Our Jumong, Yushin and Gwanchang should become what Siegfried became for Germany.', kind: 'aim' }
	},
	{
		id: 'rackham-rhinemaidens',
		src: I('rackham-siegfried-rhinemaidens.jpg'),
		title: 'Siegfried and the Rhinemaidens',
		artist: 'Arthur Rackham',
		year: 1911,
		date: '1911',
		where: 'Illustration for Siegfried and the Twilight of the Gods',
		sure: 'certain',
		nation: ['England'],
		era: 'Golden Age of Illustration',
		medium: 'Watercolour and ink',
		myth: ['Germanic & Norse'],
		themes: ['River maidens', 'Love & desire'],
		inspo: ['germanic'],
		about: 'The Rhine daughters rise from the water to plead with Siegfried for the ring.',
		echo: { text: 'Habek’s daughters in the river, and the sun-god who stops his chariot for one of them.', kind: 'story' }
	},
	{
		id: 'winge-thor',
		src: I('winge-thor-giants.jpg'),
		title: 'Thor’s Fight with the Giants',
		artist: 'Mårten Eskil Winge',
		year: 1872,
		date: '1872',
		where: 'Nationalmuseum, Stockholm',
		sure: 'certain',
		nation: ['Sweden'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Germanic & Norse'],
		themes: ['Gods at war'],
		inspo: ['germanic'],
		about: 'Thor drives his goat chariot through the giants with the hammer raised.',
		echo: { text: 'Giants in our myth are makers as well as enemies: Seolmundae, so vast the sea reaches her knee, scoops the seabed into her apron.', kind: 'story' }
	},
	{
		id: 'rus-prince',
		src: I('rus-prince.jpg'),
		title: 'A prince of the Rus',
		artist: 'Unidentified',
		year: 2010,
		date: 'contemporary (?)',
		sure: 'unknown',
		nation: ['Russia'],
		era: 'Contemporary',
		medium: 'Oil or digital',
		myth: ['History'],
		themes: ['Rulers'],
		inspo: ['germanic'],
		about: 'A bearded prince in scale and plate armour, feathered helmet, sword and shield. A Slavic national-myth image in the Vasnetsov tradition; the painter is not identified.',
		echo: { text: 'Gaema musa armour and the jougwan’s feathers, painted with the same pride a nation gives its own princes.', kind: 'story' }
	},
	{
		id: 'meiji-triptych',
		src: I('meiji-triptych-riders.jpg'),
		title: 'Warriors charging over a red bridge',
		artist: 'Unidentified',
		year: 1880,
		date: 'Meiji era (?)',
		sure: 'unknown',
		nation: ['Japan'],
		era: 'Ukiyo-e (Meiji)',
		medium: 'Woodblock triptych',
		myth: ['History'],
		themes: ['Gods at war', 'Rulers'],
		inspo: ['ukiyo-e', 'three-kingdoms'],
		about: 'Armoured riders on black horses burst across a red-railed bridge. Title and artist not identified.',
		echo: { text: 'The charge of the gaema musa, Goguryeo’s armoured horse, in a bold, flat, printable silhouette.', kind: 'aim' }
	},
	{
		id: 'winged-victory',
		src: I('winged-victory.jpg'),
		title: 'Winged Victory of Samothrace',
		artist: 'Unknown Hellenistic sculptor',
		year: -190,
		date: 'c. 190 BC',
		where: 'Louvre, Paris',
		sure: 'certain',
		nation: ['Ancient Greece'],
		era: 'Hellenistic',
		medium: 'Marble',
		myth: ['Greek & Roman'],
		themes: ['Sun & sky'],
		inspo: ['greco-roman', 'asterix'],
		about: 'Nike lands on the prow of a ship, wings spread, robes blown against her.',
		echo: { text: 'Wings worn as a sign: Asterix’s winged helmet, our jougwan with its bird feathers.', kind: 'story' }
	},
	{
		id: 'david-marat',
		src: I('david-death-of-marat.jpg'),
		title: 'The Death of Marat',
		artist: 'Jacques-Louis David',
		year: 1793,
		date: '1793',
		where: 'Royal Museums of Fine Arts of Belgium, Brussels',
		sure: 'certain',
		nation: ['France'],
		era: 'Neoclassicism',
		medium: 'Oil',
		myth: ['History'],
		themes: ['Heroic death'],
		inspo: ['body'],
		about: 'The murdered revolutionary in his bath, painted within months as a martyr.',
		echo: { text: 'A death made into a rallying image: Gwanchang sent back to his own lines at Hwangsan, and Silla charging after him.', kind: 'story' }
	},
	{
		id: 'hokusai-wave',
		src: I('hokusai-great-wave.jpg'),
		title: 'Under the Wave off Kanagawa',
		artist: 'Katsushika Hokusai',
		year: 1831,
		date: 'c. 1830–32',
		sure: 'certain',
		nation: ['Japan'],
		era: 'Ukiyo-e (Edo)',
		medium: 'Woodblock print',
		myth: ['History'],
		themes: ['Sea & storm'],
		inspo: ['ukiyo-e', 'asterix'],
		about: 'Boatmen under a claw of a wave, Mount Fuji small behind.',
		echo: { text: 'Japan as our Britain, across the water. Munmu is buried in the sea to become a dragon that guards against the Wa.', kind: 'story' }
	},
	{
		id: 'cole-destruction',
		src: I('cole-empire-destruction.jpg'),
		title: 'The Course of Empire: Destruction',
		artist: 'Thomas Cole',
		year: 1836,
		date: '1836',
		where: 'New-York Historical Society',
		sure: 'certain',
		nation: ['United States', 'England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Allegory', 'History'],
		themes: ['Fall of cities', 'Empire'],
		inspo: ['sublime'],
		about: 'The same city sacked: a headless giant statue, burning bridges, a fleet in flames.',
		echo: { text: 'Sabi in 660 and Pyongyang in 668: the capitals the reader has seen at their height, taken.', kind: 'story' }
	},
	{
		id: 'martin-pandemonium',
		src: I('martin-pandemonium.webp'),
		title: 'Pandemonium',
		artist: 'John Martin',
		year: 1841,
		date: '1841',
		where: 'Louvre, Paris',
		sure: 'certain',
		nation: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Literature', 'Christian'],
		themes: ['Underworld'],
		inspo: ['sublime'],
		about: 'Satan before the palace of hell on a lake of fire, from Milton’s Paradise Lost.',
		echo: { text: 'The Land of the Dead under Daebyul, with Yumla at its court: a palace as grand as the living one.', kind: 'story' }
	},
	{
		id: 'terracotta-army',
		src: I('terracotta-army.jpg'),
		title: 'The Terracotta Army',
		artist: 'Qin imperial workshops',
		year: -210,
		date: 'late 3rd century BC',
		where: 'Mausoleum of Qin Shi Huang, Xi’an',
		sure: 'certain',
		nation: ['China'],
		era: 'Qin dynasty',
		medium: 'Terracotta',
		myth: ['History'],
		themes: ['Empire'],
		inspo: ['asterix'],
		about: 'Thousands of life-size soldiers, each face different, buried to guard the first emperor.',
		echo: { text: 'China as our Rome: the empire’s endless ranks, and Sui’s million who never came home from the Salsu in 612.', kind: 'story' }
	},
	{
		id: 'david-napoleon',
		src: I('david-napoleon-alps.jpg'),
		title: 'Napoleon Crossing the Alps',
		artist: 'Jacques-Louis David',
		year: 1801,
		date: '1801–05',
		where: 'Château de Malmaison and other versions',
		sure: 'certain',
		nation: ['France'],
		era: 'Neoclassicism',
		medium: 'Oil',
		myth: ['History'],
		themes: ['Rulers', 'Empire'],
		inspo: ['body', 'asterix'],
		about: 'The conqueror as he wished to be seen, calm on a rearing horse, names of Hannibal and Charlemagne cut in the rocks.',
		echo: { text: 'Taizong crossing the Liao in 645, the emperor painting himself before the campaign that will humble him.', kind: 'story' }
	},
	{
		id: 'canova-psyche',
		src: I('canova-psyche-revived.jpg'),
		title: 'Psyche Revived by Cupid’s Kiss',
		artist: 'Antonio Canova',
		year: 1790,
		date: '1787–93',
		where: 'Louvre, Paris',
		sure: 'certain',
		nation: ['Italy'],
		era: 'Neoclassicism',
		medium: 'Marble',
		myth: ['Greek & Roman'],
		themes: ['Love & desire'],
		inspo: ['body', 'greco-roman'],
		about: 'Cupid bends to wake Psyche from a deathly sleep.',
		echo: { text: 'When Yuhwa dies, Haemosu does not send the dark. He comes himself, and she takes the night as moon.', kind: 'story' }
	},
	{
		id: 'dore-triumph',
		src: I('dore-triumph-christianity.webp'),
		title: 'The Triumph of Christianity over Paganism',
		artist: 'Gustave Doré',
		year: 1868,
		date: 'c. 1868',
		sure: 'probable',
		nation: ['France'],
		era: 'Romanticism',
		medium: 'Oil',
		myth: ['Christian', 'Greek & Roman'],
		themes: ['Gods at war', 'Descent from heaven'],
		inspo: ['christian'],
		about: 'Christ with the cross in a blaze of light; the pagan gods tumble into the dark below.',
		echo: { text: 'The ending we are not writing. Here the gods are routed; ours are kept great, and Hannim comes as the answer to their longing.', kind: 'aim' }
	},
	{
		id: 'martin-babylon',
		src: I('martin-fall-of-babylon.jpg'),
		title: 'The Fall of Babylon',
		artist: 'John Martin',
		year: 1831,
		date: '1831 (mezzotint after his 1819 painting)',
		sure: 'probable',
		nation: ['England'],
		era: 'Romanticism',
		medium: 'Mezzotint',
		myth: ['Bible'],
		themes: ['Fall of cities', 'Empire'],
		inspo: ['sublime'],
		about: 'The tower and the river city under a lightning sky as the enemy pours in.',
		echo: { text: 'The Fall of Goguryeo: Pyongyang taken in 668 by the empire it held off for seventy years.', kind: 'story' }
	},
	{
		id: 'hallakgungi',
		src: I('hallakgungi-flower.jpg'),
		title: 'Hallakgungi',
		artist: 'King for All',
		year: 2026,
		date: '2026',
		sure: 'certain',
		nation: ['Korea'],
		era: 'Contemporary',
		medium: 'Digital still',
		myth: ['Korean myth'],
		themes: ['Underworld', 'Love & desire'],
		inspo: ['asterix', 'greco-roman'],
		about: 'Our own still: the gardener of the Western Flower Field, seen from below, holding out a lit flower.',
		echo: { text: 'The keeper of the third realm, whose flowers revive, ruin and set men fighting: our magic potion.', kind: 'story' }
	}
];

/** The ways the gallery can be cut, and how to read each one off an artwork. */
export const FACETS = [
	{ id: 'artist', label: 'Artist', get: (a: Art) => [a.artist] },
	{ id: 'nation', label: 'Nation', get: (a: Art) => a.nation },
	{ id: 'era', label: 'Era', get: (a: Art) => [a.era] },
	{ id: 'myth', label: 'Myth & source', get: (a: Art) => a.myth },
	{ id: 'theme', label: 'Theme', get: (a: Art) => a.themes },
	{ id: 'medium', label: 'Medium', get: (a: Art) => [a.medium] },
	{
		id: 'inspo',
		label: 'Inspiration',
		get: (a: Art) => a.inspo.map((id) => INSPIRATIONS.find((i) => i.id === id)?.name ?? id)
	}
] as const;

export type FacetId = (typeof FACETS)[number]['id'];
