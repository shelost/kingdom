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
		id: 'korean',
		name: 'Korea’s own art',
		aspect: 'The look of the Samhan, from the source',
		works: 'Goguryeo tomb murals, Silla gold and pottery, the Pensive Bodhisattva, minhwa, modern statues of the founders and generals',
		take: 'What the kingdoms actually wore, rode and worshipped, and how Korea pictures its heroes today.',
		ours: 'The jougwan, the lamellar of the gaema musa, the crowns and the hanbok of each kingdom, drawn from the record.'
	},
	{
		id: 'monuments',
		name: 'Monuments and heroic statues',
		aspect: 'Heroes made into national icons',
		works: 'Leonidas at Thermopylae, the Motherland Calls, the Statue of Freedom, Admiral Yi at Gwanghwamun, Prometheus raised in bronze',
		take: 'One figure, one pose, read from far off as a whole people’s spirit.',
		ours: 'Poses and silhouettes for the stills, so a god or general is known at a glance from across a square.'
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

/**
 * The cultural map a work belongs to, from broad to narrow: a region (Western, Eastern,
 * African), a realm (European, American, East Asian…), a mythos (the culture whose story it
 * tells), and the nation it was made in. A Japanese print of Zhang Fei reads
 * East Asian / Chinese / Japan.
 */
export type Region = 'Western' | 'Eastern' | 'African';
export type Realm = 'European' | 'American' | 'East Asian' | 'West Asian' | 'South Asian' | 'African';
export type Mythos =
	| 'Greco-Roman'
	| 'Germanic'
	| 'Celtic'
	| 'Slavic'
	| 'Christian'
	| 'European'
	| 'American'
	| 'Chinese'
	| 'Japanese'
	| 'Korean'
	| 'Buddhist'
	| 'Persian'
	| 'Indian'
	| 'African';

export const REGIONS: { id: Region; icon: string; realms: Realm[] }[] = [
	{ id: 'Western', icon: 'west', realms: ['European', 'American'] },
	{ id: 'Eastern', icon: 'east', realms: ['East Asian', 'West Asian', 'South Asian'] },
	{ id: 'African', icon: 'public', realms: ['African'] }
];

/** Every mythos, in order, with its icon and the realm it sits in. Ones with no works yet are kept for later. */
export const MYTHOS: { id: Mythos; icon: string; realm: Realm; note: string }[] = [
	{ id: 'Greco-Roman', icon: 'account_balance', realm: 'European', note: 'Greece, Rome and the Etruscans; their gods and heroes' },
	{ id: 'Germanic', icon: 'swords', realm: 'European', note: 'Germanic and Norse: the Nibelungs, the Eddas, Wagner' },
	{ id: 'Celtic', icon: 'forest', realm: 'European', note: 'Gauls, Britons and the Irish cycles' },
	{ id: 'Slavic', icon: 'bolt', realm: 'European', note: 'Perun and the Slavic gods, Rus and Russia’s own history' },
	{ id: 'Christian', icon: 'church', realm: 'European', note: 'The Bible, the saints and Christian art' },
	{ id: 'European', icon: 'castle', realm: 'European', note: 'European history and art outside the mythoi above: Iberian, Romantic, modern' },
	{ id: 'American', icon: 'star', realm: 'American', note: 'The American republic and the images it made of itself' },
	{ id: 'Chinese', icon: 'fort', realm: 'East Asian', note: 'China’s history, empire and the Three Kingdoms' },
	{ id: 'Japanese', icon: 'waves', realm: 'East Asian', note: 'Japan’s own subjects' },
	{ id: 'Korean', icon: 'landscape', realm: 'East Asian', note: 'Korea’s myths, kingdoms and heroes' },
	{ id: 'Buddhist', icon: 'self_improvement', realm: 'East Asian', note: 'Bodhisattvas, monks and temple art' },
	{ id: 'Persian', icon: 'mosque', realm: 'West Asian', note: 'Persia and its neighbours (none yet)' },
	{ id: 'Indian', icon: 'temple_hindu', realm: 'South Asian', note: 'India and its epics (none yet)' },
	{ id: 'African', icon: 'public', realm: 'African', note: 'Africa’s peoples and monuments' }
];

export const regionOf = (realm: Realm): Region => REGIONS.find((r) => r.realms.includes(realm))!.id;
export const mythosIcon = (s: Mythos) => MYTHOS.find((x) => x.id === s)?.icon ?? 'category';

/** A flag for each nation a work was made in; ancient states get a column. */
export const ORIGIN_FLAG: Record<string, string> = {
	'Ancient Greece': '🏛️',
	'Ancient Rome': '🏛️',
	Etruria: '🏛️',
	Austria: '🇦🇹',
	China: '🇨🇳',
	England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
	France: '🇫🇷',
	Germany: '🇩🇪',
	Greece: '🇬🇷',
	Italy: '🇮🇹',
	Japan: '🇯🇵',
	Korea: '🇰🇷',
	Russia: '🇷🇺',
	Senegal: '🇸🇳',
	Spain: '🇪🇸',
	Sweden: '🇸🇪',
	America: '🇺🇸'
};

/** What a picture is for. */
export type Use = 'Story parallel' | 'Homage still' | 'Pose & visual';
export const USES: { id: Use; icon: string; note: string }[] = [
	{ id: 'Story parallel', icon: 'auto_stories', note: 'Something in it answers something in our story' },
	{ id: 'Homage still', icon: 'photo_camera', note: 'A still we may paint in its image, the way Star Wars echoed The Fallen Angel for Anakin' },
	{ id: 'Pose & visual', icon: 'accessibility_new', note: 'Reference for pose, body, dress, armour or light' }
];

export type Sure = 'certain' | 'probable' | 'unknown';
export type Extra = { src: string; caption: string; href?: string };

export type Art = {
	id: string;
	src: string;
	/** CSS object-position for the thumbnail crop, so heads and faces stay in frame. */
	focus?: string;
	/** Other views, versions and companion pieces, from Wikimedia Commons. */
	more?: Extra[];
	title: string;
	artist: string;
	/** For sorting: the year (or the middle of the range) it was made. */
	year: number;
	date: string;
	where?: string;
	sure: Sure;
	realm: Realm;
	mythos: Mythos[];
	origin: string[];
	/** A Korean kingdom's flag, when the work comes from one. */
	kingdom?: 'goguryeo' | 'silla' | 'baekje';
	era: string;
	medium: string;
	themes: string[];
	use: Use[];
	inspo: string[];
	about: string;
	echo?: { text: string; kind: Status };
	homage?: string;
};

const I = (f: string) => `/inspo/${f}`;
const W = 'https://upload.wikimedia.org/wikipedia/commons/';
const T = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const C = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

const COLE = (skip: string): Extra[] =>
	[
		{ src: `${T}5/5b/Cole_Thomas_The_Course_of_Empire_The_Savage_State_1836.jpg/1280px-Cole_Thomas_The_Course_of_Empire_The_Savage_State_1836.jpg`, caption: 'I. The Savage State', href: C('Cole_Thomas_The_Course_of_Empire_The_Savage_State_1836.jpg') },
		{ src: `${T}8/8c/Cole_Thomas_The_Course_of_Empire_The_Arcadian_or_Pastoral_State_1836.jpg/1280px-Cole_Thomas_The_Course_of_Empire_The_Arcadian_or_Pastoral_State_1836.jpg`, caption: 'II. The Arcadian or Pastoral State', href: C('Cole_Thomas_The_Course_of_Empire_The_Arcadian_or_Pastoral_State_1836.jpg') },
		{ src: `${T}1/1a/Cole_Thomas_The_Consummation_The_Course_of_the_Empire_1836.jpg/1280px-Cole_Thomas_The_Consummation_The_Course_of_the_Empire_1836.jpg`, caption: 'III. The Consummation of Empire', href: C('Cole_Thomas_The_Consummation_The_Course_of_the_Empire_1836.jpg') },
		{ src: `${T}6/64/Cole_Thomas_The_Course_of_Empire_Destruction_1836.jpg/1280px-Cole_Thomas_The_Course_of_Empire_Destruction_1836.jpg`, caption: 'IV. Destruction', href: C('Cole_Thomas_The_Course_of_Empire_Destruction_1836.jpg') },
		{ src: `${T}7/77/Cole_Thomas_The_Course_of_Empire_Desolation_1836.jpg/1280px-Cole_Thomas_The_Course_of_Empire_Desolation_1836.jpg`, caption: 'V. Desolation', href: C('Cole_Thomas_The_Course_of_Empire_Desolation_1836.jpg') }
	].filter((e) => !e.caption.includes(skip));

export const ART: Art[] = [
	/* ---------------------------------------------- Greco-Roman */
	{
		id: 'olympus-giants',
		src: I('olympus-the-battle-of-the-giants.webp'),
		title: 'Olympus: The Battle of the Giants',
		artist: 'Francisco Bayeu',
		year: 1767,
		date: '1767–68',
		where: 'Museo del Prado, Madrid (oil sketch for the Royal Palace ceiling)',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Spain'],
		era: 'Late Baroque',
		medium: 'Oil',
		themes: ['Gods at war', 'Sun & sky'],
		use: ['Story parallel'],
		inspo: ['greco-roman', 'epic-cycle'],
		about: 'The Olympians throw the giants down from a crowded sky.',
		echo: { text: 'The realms above as a crowded ceiling, the way they should look when the gods take sides in the unification wars.', kind: 'aim' }
	},
	{
		id: 'prometheus-heracles',
		src: I('prometheus-freed-by-heracles.jpg'),
		focus: '50% 35%',
		more: [
			{ src: `${T}5/56/Augusteum_Deckengem%C3%A4lde_%28Griepenkerl%29.jpg/1280px-Augusteum_Deckengem%C3%A4lde_%28Griepenkerl%29.jpg`, caption: 'The Prometheus cycle in place on the Augusteum ceiling', href: C('Augusteum_Deckengemälde_(Griepenkerl).jpg') },
			{ src: `${W}a/a4/Griepenkerl%2C_Prometheus_Bound.jpg`, caption: 'Its companion panel, Prometheus Bound', href: C('Griepenkerl,_Prometheus_Bound.jpg') }
		],
		title: 'Prometheus Freed by Heracles',
		artist: 'Christian Griepenkerl',
		year: 1878,
		date: '1878',
		where: 'Prometheus cycle, Augusteum, Oldenburg',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Germany', 'Austria'],
		era: 'Academic art',
		medium: 'Oil',
		themes: ['Descent from heaven', 'Heroic death'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['greco-roman'],
		about: 'Heracles has shot the eagle; Prometheus hangs in his chains on the rock.',
		echo: { text: 'Hwanung goes down to men with three seals, and history is what that descent costs.', kind: 'story' }
	},
	{
		id: 'prometheus-bound-adam',
		src: I('prometheus-bound.jpg'),
		focus: '50% 20%',
		more: [{ src: `${T}9/9f/Prometheus_Adam_Louvre_MR1745.jpg/1280px-Prometheus_Adam_Louvre_MR1745.jpg`, caption: 'The whole marble in the Louvre', href: C('Prometheus_Adam_Louvre_MR1745.jpg') }],
		title: 'Prometheus Bound',
		artist: 'Nicolas-Sébastien Adam',
		year: 1762,
		date: '1762',
		where: 'Louvre, Paris',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['France'],
		era: 'Rococo',
		medium: 'Marble',
		themes: ['Heroic death'],
		use: ['Pose & visual'],
		inspo: ['greco-roman', 'body'],
		about: 'The Titan twists in his chains as the eagle lands on him: the sculptor’s reception piece for the Academy.'
	},
	{
		id: 'prometheus-alcatraz',
		src: I('prometheus-on-alcatraz.jpg'),
		focus: '48% 50%',
		title: 'Prometheus on Alcatraz (proposal)',
		artist: 'Rendering for Ross Calvin’s proposal',
		year: 2025,
		date: '2025',
		where: 'Proposed for Alcatraz Island, San Francisco Bay; not built',
		sure: 'probable',
		realm: 'American',
		mythos: ['Greco-Roman', 'American'],
		origin: ['America'],
		era: 'Contemporary',
		medium: 'Digital rendering',
		themes: ['Monuments'],
		use: ['Pose & visual'],
		inspo: ['monuments'],
		about: 'A proposed bronze Titan with a torch, taller than the Statue of Liberty, standing over the bay.'
	},
	{
		id: 'prometheus-starbase',
		src: I('prometheus-at-starbase.jpg'),
		focus: '50% 12%',
		title: 'Prometheus',
		artist: 'Probably Atelier Missor',
		year: 2025,
		date: '2020s',
		where: 'Starbase, Texas (?)',
		sure: 'probable',
		realm: 'American',
		mythos: ['Greco-Roman', 'American'],
		origin: ['America'],
		era: 'Contemporary',
		medium: 'Gilded bronze',
		themes: ['Monuments'],
		use: ['Pose & visual'],
		inspo: ['monuments'],
		about: 'A gilded Prometheus raising the fire, with the crew who set it up standing at his feet for scale. Where and by whom is not confirmed.'
	},
	{
		id: 'jupiter-rolli',
		src: I('jupiter.webp'),
		focus: '50% 20%',
		title: 'Jupiter',
		artist: 'Gianluca Rolli',
		year: 2017,
		date: 'c. 2017',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Italy'],
		era: 'Contemporary',
		medium: 'Digital illustration',
		themes: ['Gods at war', 'Sun & sky'],
		use: ['Pose & visual'],
		inspo: ['greco-roman'],
		about: 'Jupiter with the thunderbolt against a helmeted giant: a modern illustrator painting the gods with full force.',
		echo: { text: 'The force our gods should carry in pictures: Haemosu’s chariot, Ibiga’s weather.', kind: 'aim' }
	},
	{
		id: 'laocoon',
		src: I('laocoon-and-his-sons.webp'),
		focus: '50% 20%',
		more: [{ src: `${T}5/50/Laocoon_group%2C_lateral_view.jpg/1280px-Laocoon_group%2C_lateral_view.jpg`, caption: 'From the side', href: C('Laocoon_group,_lateral_view.jpg') }],
		title: 'Laocoön and His Sons',
		artist: 'Agesander, Athenodoros and Polydorus of Rhodes',
		year: -40,
		date: '1st century BC (?)',
		where: 'Vatican Museums',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Greece'],
		era: 'Hellenistic',
		medium: 'Marble',
		themes: ['Heroic death'],
		use: ['Pose & visual', 'Homage still'],
		inspo: ['greco-roman', 'body'],
		about: 'The Trojan priest and his sons crushed by serpents the gods sent; the sculpture the Renaissance learned anguish from.',
		echo: { text: 'How a mortal looks when a god’s anger lands on him: the register for those our gods break.', kind: 'aim' }
	},
	{
		id: 'winged-victory',
		src: I('winged-victory-of-samothrace.jpg'),
		focus: '50% 30%',
		more: [{ src: `${T}5/57/Victoire_de_Samothrace_-_vue_de_trois-quart_gauche%2C_gros_plan_de_la_statue_%282%29.JPG/1280px-Victoire_de_Samothrace_-_vue_de_trois-quart_gauche%2C_gros_plan_de_la_statue_%282%29.JPG`, caption: 'Three-quarter view, the wind in the drapery', href: C('Victoire_de_Samothrace_-_vue_de_trois-quart_gauche,_gros_plan_de_la_statue_(2).JPG') }],
		title: 'Winged Victory of Samothrace',
		artist: 'Unknown Hellenistic sculptor',
		year: -190,
		date: 'c. 190 BC',
		where: 'Louvre, Paris',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Greece'],
		era: 'Hellenistic',
		medium: 'Marble',
		themes: ['Sun & sky'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['greco-roman', 'asterix'],
		about: 'Nike lands on the prow of a ship, wings spread, robes blown against her.',
		echo: { text: 'Wings worn as a sign: Asterix’s winged helmet, our jougwan with its bird feathers.', kind: 'story' }
	},
	{
		id: 'wounded-achilles',
		src: I('the-wounded-achilles.jpg'),
		focus: '35% 50%',
		more: [{ src: `${T}1/16/The_Wounded_Achilles_by_Filippo_Albacini%2C_1825%2C_marble_-_Sculpture_Gallery%2C_Chatsworth_House_-_Derbyshire%2C_England_-_DSC03531.jpg/1280px-The_Wounded_Achilles_by_Filippo_Albacini%2C_1825%2C_marble_-_Sculpture_Gallery%2C_Chatsworth_House_-_Derbyshire%2C_England_-_DSC03531.jpg`, caption: 'Albacini’s marble at Chatsworth', href: C('The_Wounded_Achilles_by_Filippo_Albacini,_1825,_marble_-_Sculpture_Gallery,_Chatsworth_House_-_Derbyshire,_England_-_DSC03531.jpg') }],
		title: 'The Wounded Achilles',
		artist: 'After Filippo Albacini',
		year: 1825,
		date: 'original 1825',
		where: 'Original at Chatsworth House; this is a cast',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Italy'],
		era: 'Neoclassicism',
		medium: 'Marble (cast)',
		themes: ['Heroic death'],
		use: ['Homage still', 'Pose & visual'],
		inspo: ['greco-roman', 'body'],
		about: 'Achilles sinks back, pulling Paris’s arrow from his heel.',
		homage: 'A god wounded by an arrow: Haemosu’s younger brother with the golden arrow in him, the moment before he falls.'
	},
	{
		id: 'braschi-antinous',
		src: I('the-braschi-antinous.jpg'),
		focus: '35% 20%',
		more: [{ src: `${T}5/59/Antinous_Pio-Clementino_Inv256.jpg/1280px-Antinous_Pio-Clementino_Inv256.jpg`, caption: 'The whole statue', href: C('Antinous_Pio-Clementino_Inv256.jpg') }],
		title: 'The Braschi Antinous',
		artist: 'Roman, Hadrianic',
		year: 135,
		date: 'c. 130–138',
		where: 'Vatican Museums, Sala Rotonda',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Rome'],
		era: 'Roman Imperial',
		medium: 'Marble',
		themes: ['Love & desire'],
		use: ['Pose & visual'],
		inspo: ['greco-roman', 'body'],
		about: 'Hadrian’s beloved, deified after he drowned, shown as Dionysus with ivy and a thyrsus.'
	},
	{
		id: 'bust-antinous',
		src: I('bust-of-antinous.jpg'),
		focus: '50% 25%',
		title: 'Bust of Antinous',
		artist: 'Roman, Hadrianic',
		year: 135,
		date: 'c. 130–138',
		where: 'State Hermitage Museum, St Petersburg',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Rome'],
		era: 'Roman Imperial',
		medium: 'Marble',
		themes: ['Love & desire'],
		use: ['Pose & visual'],
		inspo: ['greco-roman', 'body'],
		about: 'Antinous with a wreath of ivy: the most copied beautiful face of the Roman world.'
	},
	{
		id: 'augustus',
		src: I('augustus-of-prima-porta.jpg'),
		focus: '50% 12%',
		title: 'Augustus of Prima Porta',
		artist: 'Roman',
		year: 20,
		date: '1st century AD',
		where: 'Vatican Museums, Braccio Nuovo',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Rome'],
		era: 'Roman Imperial',
		medium: 'Marble',
		themes: ['Rulers', 'Empire'],
		use: ['Pose & visual', 'Homage still'],
		inspo: ['greco-roman', 'asterix'],
		about: 'The first emperor in parade armour, arm raised to address his army, Cupid on a dolphin at his foot to claim descent from Venus.',
		homage: 'Taizong addressing his army before the crossing in 645, the empire’s own image of itself.'
	},
	{
		id: 'julius-caesar',
		src: I('julius-caesar.jpg'),
		focus: '50% 8%',
		title: 'Julius Caesar',
		artist: 'Nicolas Coustou',
		year: 1696,
		date: '1696',
		where: 'Louvre, Paris',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['France'],
		era: 'Baroque',
		medium: 'Marble',
		themes: ['Rulers', 'Empire'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['asterix', 'greco-roman'],
		about: 'Caesar in armour and cloak, made for the gardens of Versailles.',
		echo: { text: 'Asterix’s Caesar, and ours: Taizong of Tang, brilliant and vain, stopped by people he thought were provincials.', kind: 'story' }
	},
	{
		id: 'alexander',
		src: I('bust-of-alexander-the-great.jpg'),
		focus: '50% 30%',
		title: 'Bust of Alexander the Great',
		artist: 'Roman copy of a Greek original',
		year: 0,
		date: 'Roman copy',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Rome'],
		era: 'Roman Imperial',
		medium: 'Marble',
		themes: ['Rulers'],
		use: ['Pose & visual'],
		inspo: ['greco-roman'],
		about: 'The conqueror with his lion’s mane of hair and upturned gaze. Which collection this copy is in is not confirmed.'
	},
	{
		id: 'hannibal',
		src: I('the-capuan-bust-of-hannibal.jpg'),
		focus: '50% 30%',
		more: [{ src: `${W}7/7e/Capuan_Bust_of_Hannibal_after_Giuseppe_Daniele_1781.png`, caption: 'The bust as engraved in 1781', href: C('Capuan_Bust_of_Hannibal_after_Giuseppe_Daniele_1781.png') }],
		title: 'The Capuan Bust of Hannibal',
		artist: 'Roman',
		year: -100,
		date: 'Roman Republic (?)',
		where: 'Naples National Archaeological Museum',
		sure: 'probable',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Ancient Rome'],
		era: 'Roman Republic',
		medium: 'Marble',
		themes: ['Rulers', 'Warriors'],
		use: ['Pose & visual'],
		inspo: ['greco-roman', 'asterix'],
		about: 'A bust found at Capua long said to be Hannibal, the Carthaginian who marched on Rome; the identification is doubted.'
	},
	{
		id: 'leonidas',
		src: I('leonidas-at-thermopylae.jpg'),
		focus: '45% 50%',
		title: 'Leonidas',
		artist: 'Vasos Falireas',
		year: 1955,
		date: '1955',
		where: 'Thermopylae, Greece',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Greece'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Warriors', 'Monuments', 'Heroic death'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['monuments', 'greco-roman'],
		about: 'The Spartan king at the pass, under the words “Molon labe”: come and take them.',
		echo: { text: 'Gyebek’s five thousand at Hwangsan, the few who stand at the pass knowing how it ends.', kind: 'story' }
	},
	{
		id: 'sarcophagus-spouses',
		src: I('sarcophagus-of-the-spouses.jpg'),
		focus: '62% 50%',
		title: 'Sarcophagus of the Spouses',
		artist: 'Etruscan',
		year: -520,
		date: 'c. 520 BC',
		where: 'National Etruscan Museum, Villa Giulia, Rome',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Etruria'],
		era: 'Archaic',
		medium: 'Terracotta',
		themes: ['Love & desire'],
		use: ['Pose & visual', 'Homage still'],
		inspo: ['greco-roman'],
		about: 'A husband and wife recline together at a banquet that lasts forever.',
		homage: 'A royal couple at their own feast, easy with each other: a still for a king and queen of the Samhan.'
	},
	{
		id: 'school-of-athens',
		src: I('the-school-of-athens.jpg'),
		title: 'The School of Athens',
		artist: 'Raphael',
		year: 1510,
		date: '1509–11',
		where: 'Apostolic Palace, Vatican',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Italy'],
		era: 'Renaissance',
		medium: 'Fresco',
		themes: ['Rulers'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['greco-roman', 'christian'],
		about: 'The pagan philosophers gathered under a Christian pope’s roof, each known by face and gesture.',
		echo: { text: 'The Renaissance model: the pagan world painted with honour inside a Christian frame, and a whole cast readable at a glance.', kind: 'aim' }
	},
	{
		id: 'psyche',
		src: I('psyche-revived-by-cupids-kiss.jpg'),
		focus: '30% 50%',
		more: [{ src: `${T}b/b7/Amor-Psyche-Canova-JBU06.JPG/1280px-Amor-Psyche-Canova-JBU06.JPG`, caption: 'From the other side', href: C('Amor-Psyche-Canova-JBU06.JPG') }],
		title: 'Psyche Revived by Cupid’s Kiss',
		artist: 'Antonio Canova',
		year: 1790,
		date: '1787–93',
		where: 'Louvre, Paris',
		sure: 'certain',
		realm: 'European',
		mythos: ['Greco-Roman'],
		origin: ['Italy'],
		era: 'Neoclassicism',
		medium: 'Marble',
		themes: ['Love & desire'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['body', 'greco-roman'],
		about: 'Cupid bends to wake Psyche from a deathly sleep.',
		echo: { text: 'When Yuhwa dies, Haemosu does not send the dark. He comes himself, and she takes the night as moon.', kind: 'story' },
		homage: 'Haemosu bending over Yuhwa at her death, in Canova’s embrace.'
	},
	{
		id: 'tiepolo-ceiling',
		src: I('allegory-of-virtue-and-nobility.jpg'),
		title: 'Allegory of Virtue and Nobility',
		artist: 'Giambattista Tiepolo',
		year: 1745,
		date: 'c. 1745',
		where: 'Ca’ Rezzonico, Venice',
		sure: 'probable',
		realm: 'European',
		mythos: ['European'],
		origin: ['Italy'],
		era: 'Rococo',
		medium: 'Ceiling painting',
		themes: ['Sun & sky', 'Descent from heaven'],
		use: ['Story parallel'],
		inspo: ['greco-roman'],
		about: 'Winged figures ride the clouds while Ignorance tumbles out of the frame.',
		echo: { text: 'The Rabbit King’s palace on the clouds of the western heaven, and the Sky Princess taking the stair down to become Samsin.', kind: 'story' }
	},
	{
		id: 'tiepolo-norton-simon',
		src: I('virtue-and-nobility-putting-ignorance-to-flight.jpg'),
		focus: '50% 45%',
		title: 'Virtue and Nobility Putting Ignorance to Flight',
		artist: 'Giambattista Tiepolo',
		year: 1745,
		date: 'c. 1745',
		where: 'Norton Simon Museum, Pasadena',
		sure: 'certain',
		realm: 'European',
		mythos: ['European'],
		origin: ['Italy'],
		era: 'Rococo',
		medium: 'Oil',
		themes: ['Sun & sky', 'Descent from heaven'],
		use: ['Pose & visual'],
		inspo: ['greco-roman'],
		about: 'A tall ceiling design: figures in light rise while the dark ones fall away below.',
		echo: { text: 'How descents from heaven should read from below: Hwanung, the Sky Princess, Haemosu’s chariot.', kind: 'aim' }
	},

	/* ---------------------------------------------- Celtic */
	{
		id: 'ludovisi-gaul',
		src: I('the-ludovisi-gaul.jpg'),
		focus: '50% 15%',
		more: [{ src: `${T}0/0d/Ludovisi_Gaul_Altemps_Inv8608_n3.jpg/1280px-Ludovisi_Gaul_Altemps_Inv8608_n3.jpg`, caption: 'From the front', href: C('Ludovisi_Gaul_Altemps_Inv8608_n3.jpg') }],
		title: 'Gaul Killing Himself and His Wife (the Ludovisi Gaul)',
		artist: 'Roman copy of a Pergamene bronze',
		year: -225,
		date: 'original c. 230–220 BC',
		where: 'Palazzo Altemps, Rome',
		sure: 'certain',
		realm: 'European',
		mythos: ['Celtic', 'Greco-Roman'],
		origin: ['Ancient Greece', 'Ancient Rome'],
		era: 'Hellenistic',
		medium: 'Marble',
		themes: ['Heroic death', 'Grief'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['greco-roman', 'asterix'],
		about: 'A defeated Gaul holds up his dead wife and drives the sword into his own chest rather than be taken.',
		echo: { text: 'Gyebek kills his own family before Hwangsan in 660, then rides out with five thousand against fifty thousand.', kind: 'story' },
		homage: 'Gyebek the night before Hwangsan, in this pose.'
	},
	{
		id: 'dying-gaul',
		src: I('the-dying-gaul.jpg'),
		focus: '45% 50%',
		title: 'The Dying Gaul',
		artist: 'Roman copy of a Pergamene bronze',
		year: -225,
		date: 'original c. 230–220 BC',
		where: 'Capitoline Museums, Rome',
		sure: 'certain',
		realm: 'European',
		mythos: ['Celtic', 'Greco-Roman'],
		origin: ['Ancient Greece', 'Ancient Rome'],
		era: 'Hellenistic',
		medium: 'Marble',
		themes: ['Heroic death', 'Warriors'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['greco-roman', 'asterix'],
		about: 'A naked Gaul with his torc and broken horn bleeds out on his shield: the empire’s enemy, made noble by the empire’s own sculptors.',
		echo: { text: 'Gwanchang, sixteen, who takes an armoured horse and one spear and charges the Baekje line alone at Hwangsan.', kind: 'story' }
	},
	{
		id: 'cuchulain',
		src: I('cuchulain-in-battle.jpg'),
		focus: '50% 20%',
		title: 'Cuchulain in Battle',
		artist: 'J. C. Leyendecker',
		year: 1910,
		date: '1910',
		where: 'Plate in T. W. Rolleston, Myths and Legends of the Celtic Race',
		sure: 'certain',
		realm: 'European',
		mythos: ['Celtic'],
		origin: ['America'],
		era: 'Golden Age of Illustration',
		medium: 'Illustration',
		themes: ['Warriors', 'Gods at war'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['asterix', 'germanic'],
		about: 'The Hound of Ulster in his battle-frenzy, driving his chariot through the host with the raven of the war goddess overhead.',
		echo: { text: 'A national hero drawn at full fury, with the gods in the sky above him: how the gaema musa should charge.', kind: 'aim' }
	},

	/* ---------------------------------------------- Germanic */
	{
		id: 'rheingold',
		src: I('das-rheingold-stage-design-scene-one.jpg'),
		title: 'Stage design for Das Rheingold, scene one',
		artist: 'Josef Hoffmann',
		year: 1876,
		date: '1876',
		where: 'For the first Bayreuth Ring',
		sure: 'probable',
		realm: 'European',
		mythos: ['Germanic'],
		origin: ['Austria', 'Germany'],
		era: 'Romanticism',
		medium: 'Stage design',
		themes: ['River maidens'],
		use: ['Story parallel'],
		inspo: ['germanic'],
		about: 'Alberich on the rock above the Rhine daughters, who swim around the gold.',
		echo: { text: 'Habek, god of the river, and his three daughters in the Amnok shallows, where Haemosu finds Yuhwa.', kind: 'story' }
	},
	{
		id: 'rhinemaidens',
		src: I('siegfried-and-the-rhinemaidens.jpg'),
		focus: '40% 55%',
		title: 'Siegfried and the Rhinemaidens',
		artist: 'Arthur Rackham',
		year: 1911,
		date: '1911',
		where: 'Illustration for Siegfried and the Twilight of the Gods',
		sure: 'certain',
		realm: 'European',
		mythos: ['Germanic'],
		origin: ['England'],
		era: 'Golden Age of Illustration',
		medium: 'Illustration',
		themes: ['River maidens', 'Love & desire'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['germanic'],
		about: 'The Rhine daughters rise from the water to plead with Siegfried for the ring.',
		echo: { text: 'Habek’s daughters in the river, and the sun-god who stops his chariot for one of them.', kind: 'story' }
	},
	{
		id: 'death-of-siegfried',
		src: I('the-death-of-siegfried.jpg'),
		title: 'The Death of Siegfried',
		artist: 'Julius Schnorr von Carolsfeld',
		year: 1845,
		date: '1830s–60s',
		where: 'Nibelungen Halls, Munich Residenz',
		sure: 'probable',
		realm: 'European',
		mythos: ['Germanic'],
		origin: ['Germany'],
		era: 'Nazarene',
		medium: 'Fresco',
		themes: ['Heroic death'],
		use: ['Story parallel'],
		inspo: ['germanic'],
		about: 'Hagen spears Siegfried in the back as he drinks at the spring.',
		echo: { text: 'A hero made a nation’s icon. Our Jumong, Yushin and Gwanchang should become what Siegfried became for Germany.', kind: 'aim' }
	},
	{
		id: 'thor-giants',
		src: I('thors-fight-with-the-giants.jpg'),
		focus: '50% 15%',
		more: [{ src: `${T}b/b8/Hammar-h%C3%A4mtningen_I._Thors_uppvaknande_-_M%C3%A5rten_Eskil_Winge.jpg/1280px-Hammar-h%C3%A4mtningen_I._Thors_uppvaknande_-_M%C3%A5rten_Eskil_Winge.jpg`, caption: 'Winge’s Thor waking to find his hammer gone', href: C('Hammar-hämtningen_I._Thors_uppvaknande_-_Mårten_Eskil_Winge.jpg') }],
		title: 'Thor’s Fight with the Giants',
		artist: 'Mårten Eskil Winge',
		year: 1872,
		date: '1872',
		where: 'Nationalmuseum, Stockholm',
		sure: 'certain',
		realm: 'European',
		mythos: ['Germanic'],
		origin: ['Sweden'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Gods at war'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['germanic'],
		about: 'Thor drives his goat chariot through the giants with the hammer raised.',
		echo: { text: 'Giants in our myth are makers as well as enemies: Seolmundae, so vast the sea reaches her knee, scoops the seabed into her apron.', kind: 'story' }
	},

	/* ---------------------------------------------- Christian */
	{
		id: 'fallen-angel',
		src: I('the-fallen-angel.webp'),
		focus: '40% 50%',
		more: [{ src: `${T}3/31/Alexandre_Cabanel_-_Fallen_Angel_%28cropped%29.jpg/1280px-Alexandre_Cabanel_-_Fallen_Angel_%28cropped%29.jpg`, caption: 'The face: a tear held back behind the arm', href: C('Alexandre_Cabanel_-_Fallen_Angel_(cropped).jpg') }],
		title: 'The Fallen Angel',
		artist: 'Alexandre Cabanel',
		year: 1847,
		date: '1847',
		where: 'Musée Fabre, Montpellier',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['France'],
		era: 'Academic art',
		medium: 'Oil',
		themes: ['Love & desire', 'Sun & sky'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['body', 'christian'],
		about: 'Lucifer after the fall, beautiful and furious, with a tear in the eye he hides behind his arm.',
		echo: { text: 'Haemosu’s younger brother, the sun that was shot down with a golden arrow; Daebyul names him Haewonmek and sets him on the night road.', kind: 'story' },
		homage: 'Haewonmek after the fall, in Cabanel’s pose, the way Star Wars echoed it for Anakin.'
	},
	{
		id: 'sodom',
		src: I('the-destruction-of-sodom-and-gomorrah.jpg'),
		title: 'The Destruction of Sodom and Gomorrah',
		artist: 'John Martin',
		year: 1852,
		date: '1852',
		where: 'Laing Art Gallery, Newcastle',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Fall of cities', 'Sun & sky'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'Fire from heaven over the cities of the plain; Lot’s family flees in the foreground.',
		echo: { text: 'Sabi burning in 660, and the court women at the rock later called the Falling Flowers, Nakhwaam.', kind: 'story' }
	},
	{
		id: 'joshua',
		src: I('joshua-commanding-the-sun-to-stand-still-upon-gibeon.jpg'),
		more: [{ src: `${T}d/d1/John_Martin_-_Joshua_Commanding_the_Sun_to_Stand_Still_-_B1977.14.11941_-_Yale_Center_for_British_Art.jpg/1280px-John_Martin_-_Joshua_Commanding_the_Sun_to_Stand_Still_-_B1977.14.11941_-_Yale_Center_for_British_Art.jpg`, caption: 'Martin’s own mezzotint of the picture', href: C('John_Martin_-_Joshua_Commanding_the_Sun_to_Stand_Still_-_B1977.14.11941_-_Yale_Center_for_British_Art.jpg') }],
		title: 'Joshua Commanding the Sun to Stand Still upon Gibeon',
		artist: 'John Martin',
		year: 1816,
		date: '1816',
		where: 'National Gallery of Art, Washington',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Sun & sky', 'Gods at war'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'A battle in a storm-lit valley while Joshua holds the sun in the sky.',
		echo: { text: 'Heaven–Earth King’s twins dropping the extra noon, and Haemosu keeping the remaining sun on schedule.', kind: 'story' }
	},
	{
		id: 'pandemonium',
		src: I('pandemonium.webp'),
		more: [{ src: `${T}1/13/Le_Pandemonium_by_John_Martin_%28Louvre%29_2.jpg/1280px-Le_Pandemonium_by_John_Martin_%28Louvre%29_2.jpg`, caption: 'Detail: Satan before the palace', href: C('Le_Pandemonium_by_John_Martin_(Louvre)_2.jpg') }],
		title: 'Pandemonium',
		artist: 'John Martin',
		year: 1841,
		date: '1841',
		where: 'Louvre, Paris',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Underworld'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'Satan before the palace of hell on a lake of fire, from Milton’s Paradise Lost.',
		echo: { text: 'The Land of the Dead under Daebyul, with Yumla at its court: a palace as grand as the living one.', kind: 'story' }
	},
	{
		id: 'babylon',
		src: I('the-fall-of-babylon.jpg'),
		title: 'The Fall of Babylon',
		artist: 'John Martin',
		year: 1831,
		date: '1831 (mezzotint after his 1819 painting)',
		sure: 'probable',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['England'],
		era: 'Romanticism',
		medium: 'Mezzotint',
		themes: ['Fall of cities', 'Empire'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'The tower and the river city under a lightning sky as the enemy pours in.',
		echo: { text: 'The Fall of Goguryeo: Pyongyang taken in 668 by the empire it held off for seventy years.', kind: 'story' }
	},
	{
		id: 'pieta',
		src: I('pieta.jpg'),
		focus: '50% 35%',
		title: 'Pietà',
		artist: 'Michelangelo',
		year: 1499,
		date: '1498–99',
		where: 'St Peter’s Basilica, Rome',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['Italy'],
		era: 'Renaissance',
		medium: 'Marble',
		themes: ['Grief', 'Faith'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['greco-roman', 'christian'],
		about: 'Mary holds the dead Christ across her knees.',
		echo: { text: 'Where the end has to land: grief that is answered, not erased. Hannim arrives late, as fulfilment.', kind: 'aim' }
	},
	{
		id: 'veiled-virgin',
		src: I('the-veiled-virgin.jpg'),
		focus: '50% 30%',
		more: [{ src: `${T}6/6c/Veiled_virgin.jpg/1280px-Veiled_virgin.jpg`, caption: 'In its case', href: C('Veiled_virgin.jpg') }],
		title: 'The Veiled Virgin',
		artist: 'Giovanni Strazza',
		year: 1855,
		date: 'c. 1850s',
		where: 'Presentation Convent, St. John’s, Newfoundland',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian'],
		origin: ['Italy'],
		era: 'Academic art',
		medium: 'Marble',
		themes: ['Faith'],
		use: ['Pose & visual'],
		inspo: ['christian', 'body'],
		about: 'Mary’s face seen through a veil that is solid marble.'
	},
	{
		id: 'triumph-christianity',
		src: I('the-triumph-of-christianity-over-paganism.webp'),
		focus: '50% 15%',
		title: 'The Triumph of Christianity over Paganism',
		artist: 'Gustave Doré',
		year: 1868,
		date: 'c. 1868',
		sure: 'probable',
		realm: 'European',
		mythos: ['Christian', 'Greco-Roman'],
		origin: ['France'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Gods at war', 'Descent from heaven', 'Faith'],
		use: ['Story parallel'],
		inspo: ['christian'],
		about: 'Christ with the cross in a blaze of light; the pagan gods tumble into the dark below.',
		echo: { text: 'The ending we are not writing. Here the gods are routed; ours are kept great, and Hannim comes as the answer to their longing.', kind: 'aim' }
	},
	{
		id: 'constantine',
		src: I('constantine-the-great-york.jpg'),
		focus: '45% 50%',
		more: [{ src: `${W}b/bd/Constantine_The_Great_York_Minster_-_geograph.org.uk_-_3613262.jpg`, caption: 'Below the Minster', href: C('Constantine_The_Great_York_Minster_-_geograph.org.uk_-_3613262.jpg') }],
		title: 'Constantine the Great',
		artist: 'Philip Jackson',
		year: 1998,
		date: '1998',
		where: 'York Minster, England, where he was proclaimed emperor',
		sure: 'certain',
		realm: 'European',
		mythos: ['Christian', 'Greco-Roman'],
		origin: ['England'],
		era: 'Contemporary',
		medium: 'Bronze',
		themes: ['Rulers', 'Faith', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['christian', 'monuments'],
		about: 'The emperor who turned Rome Christian, seated with a broken sword that makes a cross. The base reads “By this sign conquer.”'
	},

	/* ---------------------------------------------- European */
	{
		id: 'course-consummation',
		src: I('the-course-of-empire-the-consummation-of-empire.jpg'),
		more: COLE('III.'),
		title: 'The Course of Empire: The Consummation of Empire',
		artist: 'Thomas Cole',
		year: 1836,
		date: '1836',
		where: 'New-York Historical Society',
		sure: 'certain',
		realm: 'American',
		mythos: ['American'],
		origin: ['America'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Empire', 'Fall of cities'],
		use: ['Story parallel'],
		inspo: ['sublime', 'asterix'],
		about: 'An empire at its height: marble harbour, triumph, crowds. Third of five canvases.',
		echo: { text: 'Chang’an under Taizong, the Rome of our story, and Sabi in its last splendour before 660.', kind: 'story' }
	},
	{
		id: 'course-destruction',
		src: I('the-course-of-empire-destruction.jpg'),
		more: COLE('IV.'),
		title: 'The Course of Empire: Destruction',
		artist: 'Thomas Cole',
		year: 1836,
		date: '1836',
		where: 'New-York Historical Society',
		sure: 'certain',
		realm: 'American',
		mythos: ['American'],
		origin: ['America'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Fall of cities', 'Empire'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'The same city sacked: a headless giant statue, burning bridges, a fleet in flames.',
		echo: { text: 'Sabi in 660 and Pyongyang in 668: the capitals the reader has seen at their height, taken.', kind: 'story' }
	},
	{
		id: 'sadak',
		src: I('sadak-in-search-of-the-waters-of-oblivion.jpg'),
		focus: '50% 70%',
		more: [{ src: `${T}2/2f/Horror_und_Delight-Martin-Sadak_in_Search_of_the_Waters_of_Oblivion_DSC2259.jpg/1280px-Horror_und_Delight-Martin-Sadak_in_Search_of_the_Waters_of_Oblivion_DSC2259.jpg`, caption: 'On the gallery wall, for its size', href: C('Horror_und_Delight-Martin-Sadak_in_Search_of_the_Waters_of_Oblivion_DSC2259.jpg') }],
		title: 'Sadak in Search of the Waters of Oblivion',
		artist: 'John Martin',
		year: 1812,
		date: '1812',
		where: 'Saint Louis Art Museum',
		sure: 'certain',
		realm: 'European',
		mythos: ['European'],
		origin: ['England'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Underworld'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'A tiny man climbs a wall of rock toward a hidden spring, from James Ridley’s Tales of the Genii.',
		echo: { text: 'Bari, the abandoned princess who goes west through the land of the dead for the water that heals her father.', kind: 'aim' }
	},
	{
		id: 'aivazovsky-storm',
		src: I('storm-off-a-rocky-coast.webp'),
		title: 'Storm off a rocky coast',
		artist: 'Ivan Aivazovsky',
		year: 1865,
		date: '1865 (signed)',
		sure: 'probable',
		realm: 'European',
		mythos: ['European'],
		origin: ['Russia'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Sea & storm'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'A ship runs before a storm under a black cliff while a figure watches from the rocks. Signed by Aivazovsky; the title is not certain.',
		echo: { text: 'The Dragon King’s sea at the east end of the world, where Gusamsin’s palace sits under black water.', kind: 'story' }
	},
	{
		id: 'moonlit-shipwreck',
		src: I('shipwreck-under-the-moon.jpg'),
		title: 'Shipwreck survivors under the moon',
		artist: 'Unidentified (in the manner of Aivazovsky)',
		year: 1860,
		date: '19th century (?)',
		sure: 'unknown',
		realm: 'European',
		mythos: ['European'],
		origin: ['Russia'],
		era: 'Romanticism',
		medium: 'Oil',
		themes: ['Sea & storm'],
		use: ['Story parallel'],
		inspo: ['sublime'],
		about: 'Survivors cling to a rock while a ship goes down under a moon breaking through cloud. The painter is not identified.',
		echo: { text: 'The night after the Baekgang in 663, when the Wa fleet burned.', kind: 'story' }
	},
	{
		id: 'repin-ivan',
		src: I('ivan-the-terrible-and-his-son-ivan.jpg'),
		focus: '45% 50%',
		more: [{ src: `${W}c/c6/Ivan_the_Terrible_by_Repin_%282011%29_FRAME_by_shakko_01.jpg`, caption: 'In its frame at the Tretyakov', href: C('Ivan_the_Terrible_by_Repin_(2011)_FRAME_by_shakko_01.jpg') }],
		title: 'Ivan the Terrible and His Son Ivan',
		artist: 'Ilya Repin',
		year: 1885,
		date: '1883–85',
		where: 'Tretyakov Gallery, Moscow',
		sure: 'certain',
		realm: 'European',
		mythos: ['Slavic'],
		origin: ['Russia'],
		era: 'Realism',
		medium: 'Oil',
		themes: ['Grief', 'Rulers'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['body'],
		about: 'The tsar holds the son he has just struck, horror in his eyes.',
		echo: { text: 'Chunchu hearing that Gotaso died at Daeya in 642: a ruler’s grief for a child, and the war it sets going.', kind: 'story' }
	},
	{
		id: 'perun',
		src: I('perun.jpg'),
		focus: '50% 25%',
		title: 'Perun',
		artist: 'Unidentified',
		year: 2010,
		date: 'contemporary (?)',
		sure: 'unknown',
		realm: 'European',
		mythos: ['Slavic'],
		origin: ['Russia'],
		era: 'Contemporary',
		medium: 'Painting',
		themes: ['Gods at war', 'Sun & sky'],
		use: ['Pose & visual'],
		inspo: ['germanic'],
		about: 'Perun, the Slavic god of thunder, in scale and plate armour with a feathered helmet, sword and shield. The painter is not identified.',
		echo: { text: 'A sky god painted as a prince his people would follow: Ibiga, our god of the sky and weather.', kind: 'aim' }
	},
	{
		id: 'death-of-marat',
		src: I('the-death-of-marat.jpg'),
		focus: '40% 35%',
		more: [{ src: `${T}1/1b/Jacques-louis_david%2C_la_morte_di_marat%2C_1793%2C_05_lettera.jpg/1280px-Jacques-louis_david%2C_la_morte_di_marat%2C_1793%2C_05_lettera.jpg`, caption: 'Detail: the letter in his hand', href: C('Jacques-louis_david,_la_morte_di_marat,_1793,_05_lettera.jpg') }],
		title: 'The Death of Marat',
		artist: 'Jacques-Louis David',
		year: 1793,
		date: '1793',
		where: 'Royal Museums of Fine Arts of Belgium, Brussels',
		sure: 'certain',
		realm: 'European',
		mythos: ['European'],
		origin: ['France'],
		era: 'Neoclassicism',
		medium: 'Oil',
		themes: ['Heroic death'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['body'],
		about: 'The murdered revolutionary in his bath, painted within months as a martyr.',
		echo: { text: 'A death made into a rallying image: Gwanchang sent back to his own lines at Hwangsan, and Silla charging after him.', kind: 'story' }
	},
	{
		id: 'napoleon-alps',
		src: I('napoleon-crossing-the-alps.jpg'),
		focus: '50% 15%',
		more: [
			{ src: `${W}7/72/Bonaparte_David_Charlottenburg.jpg`, caption: 'The Charlottenburg version, one of five', href: C('Bonaparte_David_Charlottenburg.jpg') },
			{ src: `${W}6/6e/David_-_Napoleon_crossing_the_Alps_-_Malmaison1_detail1.jpg`, caption: 'Detail: the face', href: C('David_-_Napoleon_crossing_the_Alps_-_Malmaison1_detail1.jpg') }
		],
		title: 'Napoleon Crossing the Alps',
		artist: 'Jacques-Louis David',
		year: 1801,
		date: '1801–05',
		where: 'Château de Malmaison and other versions',
		sure: 'certain',
		realm: 'European',
		mythos: ['European'],
		origin: ['France'],
		era: 'Neoclassicism',
		medium: 'Oil',
		themes: ['Rulers', 'Empire'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['body', 'asterix'],
		about: 'The conqueror as he wished to be seen, calm on a rearing horse, names of Hannibal and Charlemagne cut in the rocks.',
		echo: { text: 'Taizong crossing the Liao in 645, the emperor painting himself before the campaign that will humble him.', kind: 'story' }
	},
	{
		id: 'lady-of-elche',
		src: I('lady-of-elche.jpg'),
		focus: '50% 25%',
		title: 'Lady of Elche',
		artist: 'Iberian',
		year: -400,
		date: '5th–4th century BC',
		where: 'National Archaeological Museum, Madrid',
		sure: 'certain',
		realm: 'European',
		mythos: ['European'],
		origin: ['Spain'],
		era: 'Iberian',
		medium: 'Limestone',
		themes: ['Rulers'],
		use: ['Pose & visual'],
		inspo: ['greco-roman'],
		about: 'An Iberian noblewoman or goddess under great wheel-shaped coils and heavy necklaces.'
	},
	{
		id: 'motherland-calls',
		src: I('the-motherland-calls.jpg'),
		focus: '50% 25%',
		more: [{ src: `${W}9/9f/The_Motherland_Calls_and_All_Saints_church_on_Mamayev_Kurgan.jpg`, caption: 'On Mamayev Kurgan, with the church below', href: C('The_Motherland_Calls_and_All_Saints_church_on_Mamayev_Kurgan.jpg') }],
		title: 'The Motherland Calls',
		artist: 'Yevgeny Vuchetich',
		year: 1967,
		date: '1967',
		where: 'Mamayev Kurgan, Volgograd',
		sure: 'certain',
		realm: 'European',
		mythos: ['Slavic'],
		origin: ['Russia'],
		era: 'Modern',
		medium: 'Concrete',
		themes: ['Monuments', 'Warriors'],
		use: ['Pose & visual'],
		inspo: ['monuments'],
		about: 'A woman with a raised sword calls her people to war over the Stalingrad battlefield, once the tallest statue in the world.'
	},
	{
		id: 'statue-of-freedom',
		src: I('statue-of-freedom.jpg'),
		focus: '50% 8%',
		title: 'Statue of Freedom',
		artist: 'Thomas Crawford',
		year: 1863,
		date: 'cast 1860–62, raised 1863',
		where: 'Dome of the United States Capitol, Washington',
		sure: 'certain',
		realm: 'American',
		mythos: ['American'],
		origin: ['America'],
		era: 'Neoclassicism',
		medium: 'Bronze',
		themes: ['Monuments'],
		use: ['Pose & visual'],
		inspo: ['monuments'],
		about: 'A classical goddess with sword and wreath crowning a republic’s dome, above the words E pluribus unum.'
	},

	/* ---------------------------------------------- Chinese */
	{
		id: 'terracotta-army',
		src: I('the-terracotta-army.jpg'),
		more: [{ src: `${T}b/b6/Qin_Terracotta_Army%2C_Pit_1_09.jpg/1280px-Qin_Terracotta_Army%2C_Pit_1_09.jpg`, caption: 'Pit 1, the ranks', href: C('Qin_Terracotta_Army,_Pit_1_09.jpg') }],
		title: 'The Terracotta Army',
		artist: 'Qin imperial workshops',
		year: -210,
		date: 'late 3rd century BC',
		where: 'Mausoleum of Qin Shi Huang, Xi’an',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Chinese'],
		origin: ['China'],
		era: 'Qin dynasty',
		medium: 'Terracotta',
		themes: ['Empire', 'Warriors'],
		use: ['Story parallel'],
		inspo: ['asterix'],
		about: 'Thousands of life-size soldiers, each face different, buried to guard the first emperor.',
		echo: { text: 'China as our Rome: the empire’s endless ranks, and Sui’s million who never came home from the Salsu in 612.', kind: 'story' }
	},
	{
		id: 'kneeling-archer',
		src: I('kneeling-archer.jpg'),
		focus: '50% 20%',
		title: 'Kneeling Archer',
		artist: 'Qin imperial workshops',
		year: -210,
		date: 'late 3rd century BC',
		where: 'From Pit 2 of the Mausoleum of Qin Shi Huang',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Chinese'],
		origin: ['China'],
		era: 'Qin dynasty',
		medium: 'Terracotta',
		themes: ['Warriors', 'Empire'],
		use: ['Pose & visual'],
		inspo: ['asterix'],
		about: 'A crossbowman kneels in armour of riveted plates, the tread of his shoe still carved on the sole.'
	},
	{
		id: 'cao-cao',
		src: I('moon-over-nanping-mountain-cao-cao.jpg'),
		focus: '50% 30%',
		title: 'Moon over Nanping Mountain (Cao Cao)',
		artist: 'Tsukioka Yoshitoshi',
		year: 1885,
		date: '1885',
		where: 'From One Hundred Aspects of the Moon',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Chinese'],
		origin: ['Japan'],
		era: 'Ukiyo-e (Meiji)',
		medium: 'Woodblock print',
		themes: ['Rulers', 'Empire'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['three-kingdoms', 'ukiyo-e'],
		about: 'Cao Cao stands on his boat with his spear before the Battle of Red Cliffs, composing a poem to the moon.',
		echo: { text: 'Taizong outside Ansi in 645: the emperor who brought the whole empire east and was stopped by one fortress.', kind: 'story' }
	},
	{
		id: 'zhang-fei',
		src: I('warriors-charging-over-a-red-bridge.jpg'),
		title: 'Zhang Fei at Changban Bridge',
		artist: 'Unidentified',
		year: 1880,
		date: 'Meiji era (?)',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Chinese'],
		origin: ['Japan'],
		era: 'Ukiyo-e (Meiji)',
		medium: 'Woodblock triptych',
		themes: ['Warriors'],
		use: ['Pose & visual'],
		inspo: ['ukiyo-e', 'three-kingdoms'],
		about: 'Zhang Fei holds the bridge alone against Cao Cao’s cavalry, from Romance of the Three Kingdoms. The printmaker is not identified.',
		echo: { text: 'The charge of the gaema musa in a bold, flat, printable silhouette.', kind: 'aim' }
	},
	{
		id: 'water-moon-guanyin',
		src: I('water-moon-guanyin.jpg'),
		focus: '50% 25%',
		title: 'Guanyin of the Southern Sea',
		artist: 'Unknown sculptor',
		year: 1100,
		date: 'Liao or Jin dynasty, 11th–12th century',
		where: 'Nelson-Atkins Museum of Art, Kansas City',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Buddhist', 'Chinese'],
		origin: ['China'],
		era: 'Liao–Jin',
		medium: 'Painted wood',
		themes: ['Faith'],
		use: ['Pose & visual'],
		inspo: ['korean'],
		about: 'The bodhisattva of compassion seated at royal ease on a rock, one arm resting on a raised knee.'
	},

	/* ---------------------------------------------- Japanese */
	{
		id: 'great-wave',
		src: I('under-the-wave-off-kanagawa.jpg'),
		focus: '30% 50%',
		more: [{ src: `${T}7/77/Great_Wave_unrestored.jpg/1280px-Great_Wave_unrestored.jpg`, caption: 'An unrestored impression, the blue faded', href: C('Great_Wave_unrestored.jpg') }],
		title: 'Under the Wave off Kanagawa',
		artist: 'Katsushika Hokusai',
		year: 1831,
		date: 'c. 1830–32',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Japanese'],
		origin: ['Japan'],
		era: 'Ukiyo-e (Edo)',
		medium: 'Woodblock print',
		themes: ['Sea & storm'],
		use: ['Story parallel'],
		inspo: ['ukiyo-e', 'asterix'],
		about: 'Boatmen under a claw of a wave, Mount Fuji small behind.',
		echo: { text: 'Japan as our Britain, across the water. Munmu is buried in the sea to become a dragon that guards against the Wa.', kind: 'story' }
	},

	/* ---------------------------------------------- Korean */
	{
		id: 'dangun',
		src: I('dangun.jpg'),
		title: 'Dangun',
		artist: 'Unidentified',
		year: 1980,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Painting',
		themes: ['Rulers', 'Descent from heaven'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['korean'],
		about: 'The founder in a mantle of leaves under the sandalwood tree, the bear and the tiger lying at his feet.',
		echo: { text: 'Hwanung under the sandalwood tree, the Bear-Woman who outlasts the tiger, and the son they have.', kind: 'story' }
	},
	{
		id: 'moon-deity',
		src: I('the-moon-deity.jpg'),
		focus: '35% 50%',
		title: 'The Moon Deity',
		artist: 'Goguryeo tomb painter',
		year: 550,
		date: '6th century',
		where: 'Ohoe Tomb No. 4, Ji’an',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		kingdom: 'goguryeo',
		era: 'Goguryeo',
		medium: 'Mural',
		themes: ['Sun & sky'],
		use: ['Story parallel', 'Homage still'],
		inspo: ['korean'],
		about: 'A serpent-tailed deity flies with the moon held over her head; the sun god flies opposite.',
		echo: { text: 'Yuhwa, who takes the night as moon when Haemosu comes for her.', kind: 'story' }
	},
	{
		id: 'muyongchong-hunt',
		src: I('hunting-scene-muyongchong.jpg'),
		more: [{ src: `${T}7/70/Muyongchong_Suryeopdo.jpg/1280px-Muyongchong_Suryeopdo.jpg`, caption: 'The whole hunting wall', href: C('Muyongchong_Suryeopdo.jpg') }],
		title: 'Hunting Scene, Tomb of the Dancers',
		artist: 'Goguryeo tomb painter',
		year: 450,
		date: '5th century',
		where: 'Muyongchong, Ji’an',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		kingdom: 'goguryeo',
		era: 'Goguryeo',
		medium: 'Mural',
		themes: ['Warriors'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['korean', 'asterix'],
		about: 'Mounted archers turn in the saddle to shoot deer and a tiger across banded mountains.',
		echo: { text: 'Goguryeo’s spring hunt, our answer to Asterix’s boar feast, and the riders who become the gaema musa.', kind: 'story' }
	},
	{
		id: 'goguryeo-general',
		src: I('goguryeo-general.jpg'),
		focus: '18% 50%',
		title: 'A Goguryeo general, painted and in bronze',
		artist: 'Unidentified',
		year: 2000,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		kingdom: 'goguryeo',
		era: 'Modern',
		medium: 'Painting and bronze',
		themes: ['Warriors'],
		use: ['Pose & visual'],
		inspo: ['korean'],
		about: 'A modern portrait and bust of a general in lamellar armour and a horned helmet with a red plume. Who it shows is not identified.'
	},
	{
		id: 'envoys',
		src: I('envoys-of-the-three-kingdoms.jpg'),
		title: 'Envoys of the Three Kingdoms',
		artist: 'Tang court painter (after Yan Liben?)',
		year: 650,
		date: 'Tang dynasty',
		where: 'From the Wanghoedo, National Palace Museum, Taipei',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Korean', 'Chinese'],
		origin: ['China'],
		era: 'Tang dynasty',
		medium: 'Ink and colour on silk',
		themes: ['Rulers'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['korean'],
		about: 'Envoys of Silla, Baekje and Goguryeo at the Tang court, each in his own kingdom’s dress and cap.',
		echo: { text: 'Chunchu at the Tang court in 648, asking Taizong for an army.', kind: 'story' }
	},
	{
		id: 'horse-rider-vessel',
		src: I('horse-and-rider-vessel.jpg'),
		title: 'Horse-and-Rider Vessel',
		artist: 'Silla potter',
		year: 525,
		date: '6th century',
		where: 'From Geumnyeongchong; National Museum of Korea',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		kingdom: 'silla',
		era: 'Silla',
		medium: 'Earthenware',
		themes: ['Warriors'],
		use: ['Pose & visual'],
		inspo: ['korean'],
		about: 'A rider on a caparisoned horse, made as a pouring vessel and buried with a Silla prince.'
	},
	{
		id: 'pensive-bodhisattva',
		src: I('pensive-bodhisattva.jpg'),
		focus: '50% 30%',
		more: [{ src: `${T}6/66/Gilt-bronze_Maitreya_in_Meditation_%28National_Treasure_No._83%29_%EA%B8%88%EB%8F%99%EB%AF%B8%EB%A5%B5%EB%B3%B4%EC%82%B4%EB%B0%98%EA%B0%80%EC%82%AC%EC%9C%A0%EC%83%81_%28%EA%B5%AD%EB%B3%B4_%EC%A0%9C83%ED%98%B8%29_03.jpg/1280px-Gilt-bronze_Maitreya_in_Meditation_%28National_Treasure_No._83%29_%EA%B8%88%EB%8F%99%EB%AF%B8%EB%A5%B5%EB%B3%B4%EC%82%B4%EB%B0%98%EA%B0%80%EC%82%AC%EC%9C%A0%EC%83%81_%28%EA%B5%AD%EB%B3%B4_%EC%A0%9C83%ED%98%B8%29_03.jpg`, caption: 'In the gallery at the National Museum of Korea', href: C('Gilt-bronze_Maitreya_in_Meditation_(National_Treasure_No._83)_금동미륵보살반가사유상_(국보_제83호)_03.jpg') }],
		title: 'Pensive Bodhisattva (Bangasayusang)',
		artist: 'Three Kingdoms sculptor',
		year: 610,
		date: 'early 7th century',
		where: 'National Museum of Korea (National Treasure, formerly No. 83)',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Buddhist', 'Korean'],
		origin: ['Korea'],
		era: 'Three Kingdoms (Korea)',
		medium: 'Gilt bronze',
		themes: ['Faith'],
		use: ['Pose & visual'],
		inspo: ['korean'],
		about: 'The future Buddha seated with one leg crossed, a finger at his cheek, smiling in thought. Silla or Baekje work.'
	},
	{
		id: 'three-sages',
		src: I('three-sages-of-gyeongsan.jpg'),
		focus: '50% 35%',
		title: 'The Three Sages of Gyeongsan',
		artist: 'Unidentified',
		year: 2005,
		date: 'modern',
		where: 'Gyeongsan, birthplace of all three',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Buddhist', 'Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Faith', 'Monuments'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['korean'],
		about: 'Seol Chong, the monk Wonhyo and the monk Iryeon, who wrote the Samguk Yusa.',
		echo: { text: 'Wonhyo, the Silla monk who walks through our later episodes.', kind: 'story' }
	},
	{
		id: 'queen-seondeok',
		src: I('queen-seondeok.jpg'),
		focus: '50% 25%',
		title: 'Queen Seondeok',
		artist: 'Unidentified',
		year: 2015,
		date: 'modern',
		where: 'Gyeongju',
		sure: 'probable',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		kingdom: 'silla',
		era: 'Modern',
		medium: 'Gilded bronze',
		themes: ['Rulers', 'Monuments'],
		use: ['Story parallel', 'Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'Silla’s first reigning queen in a gold crown with hanging ornaments.',
		echo: { text: 'Seondeok, on the throne while Chunchu and Yushin rise.', kind: 'story' }
	},
	{
		id: 'general-dragon',
		src: I('general-with-a-dragon.jpg'),
		focus: '50% 25%',
		more: [{ src: I('general-with-a-dragon-2.jpg'), caption: 'From the front, with the plaques' }],
		title: 'General with a dragon',
		artist: 'Unidentified',
		year: 2000,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Warriors', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'A general in lamellar armour with his topknot bare, a dragon curling behind him. Who it shows is not identified.'
	},
	{
		id: 'general-sword',
		src: I('general-with-a-raised-sword.jpg'),
		focus: '50% 25%',
		title: 'General with a raised sword',
		artist: 'Unidentified',
		year: 2000,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Warriors', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'A general in scale armour striding forward with his sword up. Who it shows is not identified.'
	},
	{
		id: 'general-spear',
		src: I('mounted-general-with-a-spear.jpg'),
		focus: '50% 30%',
		title: 'Mounted general with a spear',
		artist: 'Unidentified',
		year: 2000,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Warriors', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'An armoured rider on a rearing horse, spear raised. Who it shows is not identified.'
	},
	{
		id: 'general-gold',
		src: I('golden-mounted-general.jpg'),
		focus: '45% 50%',
		title: 'Golden mounted general',
		artist: 'Unidentified',
		year: 2000,
		date: 'modern',
		sure: 'unknown',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Gilded bronze',
		themes: ['Warriors', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'A gilded general charging with his sword out, before walls carved with battle reliefs. Who it shows is not identified.'
	},
	{
		id: 'yi-sun-sin',
		src: I('admiral-yi-sun-sin.jpg'),
		focus: '50% 12%',
		title: 'Admiral Yi Sun-sin',
		artist: 'Kim Se-jung',
		year: 1968,
		date: '1968',
		where: 'Gwanghwamun Square, Seoul',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Modern',
		medium: 'Bronze',
		themes: ['Warriors', 'Monuments'],
		use: ['Pose & visual'],
		inspo: ['korean', 'monuments'],
		about: 'The admiral who beat the Japanese fleets, standing over the capital’s main avenue with his sword, a turtle ship at his feet.'
	},
	{
		id: 'tiger-magpie',
		src: I('tiger-and-magpie.jpg'),
		title: 'Tiger and Magpie (Kkachi Horangi)',
		artist: 'Joseon folk painter',
		year: 1850,
		date: '19th century',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Joseon',
		medium: 'Ink and colour on paper',
		themes: [],
		use: ['Pose & visual'],
		inspo: ['korean'],
		about: 'A grinning, spotted tiger under a pine, scolded by a magpie: the folk painting that wards off evil and brings good news.'
	},
	{
		id: 'hallakgungi',
		src: I('hallakgungi.jpg'),
		focus: '48% 40%',
		title: 'Hallakgungi',
		artist: 'King for All',
		year: 2026,
		date: '2026',
		sure: 'certain',
		realm: 'East Asian',
		mythos: ['Korean'],
		origin: ['Korea'],
		era: 'Contemporary',
		medium: 'Digital still',
		themes: ['Underworld', 'Love & desire'],
		use: ['Story parallel'],
		inspo: ['asterix', 'korean'],
		about: 'Our own still: the gardener of the Western Flower Field, seen from below, holding out a lit flower.',
		echo: { text: 'The keeper of the third realm, whose flowers revive, ruin and set men fighting: our magic potion.', kind: 'story' }
	},

	/* ---------------------------------------------- African */
	{
		id: 'african-renaissance',
		src: I('african-renaissance-monument.jpg'),
		focus: '50% 25%',
		title: 'African Renaissance Monument',
		artist: 'Pierre Goudiaby (design); Mansudae Overseas Projects (build)',
		year: 2010,
		date: '2010',
		where: 'Dakar, Senegal',
		sure: 'certain',
		realm: 'African',
		mythos: ['African'],
		origin: ['Senegal'],
		era: 'Contemporary',
		medium: 'Bronze',
		themes: ['Monuments'],
		use: ['Pose & visual'],
		inspo: ['monuments'],
		about: 'A man, a woman and a child rising out of a hill toward the Atlantic; cast by North Korea’s state studio, Mansudae.'
	}
];

/** Single-pick filters, shown as chip rows like the wiki's; the cultural rows narrow each other. */
export const FACETS = [
	{ id: 'use', label: 'Use', get: (a: Art) => a.use as string[] },
	{ id: 'era', label: 'Era', get: (a: Art) => [a.era] },
	{ id: 'medium', label: 'Medium', get: (a: Art) => [a.medium] },
	{ id: 'theme', label: 'Theme', get: (a: Art) => a.themes },
	{
		id: 'inspo',
		label: 'Inspiration',
		get: (a: Art) => a.inspo.map((id) => INSPIRATIONS.find((i) => i.id === id)?.name ?? id)
	}
] as const;

export type FacetId = (typeof FACETS)[number]['id'];

/** The path a card shows: realm / mythos / nation. */
export const pathOf = (a: Art) => [a.realm, a.mythos[0], a.origin[0]] as const;
