/**
 * Right-hand shelf notes for wiki categories that are not self-explanatory.
 * Plain shelves (characters, cities, nations…) skip the panel.
 */
import type { WikiKind } from '$lib/wiki';

export type WikiShelfNote = {
	id: string;
	label: string;
	body: string;
};

export type WikiExplainer = {
	eyebrow: string;
	title: string;
	lede: string;
	shelves: readonly WikiShelfNote[];
	/** Gods keep the three-court chart under the lede. */
	chart?: 'pantheon';
};

export const WIKI_EXPLAINERS: Partial<Record<WikiKind, WikiExplainer>> = {
	god: {
		eyebrow: '삼계',
		title: 'The Pantheon',
		lede: 'Hannim sits above, on no roster. Below him four departments: Heaven (light yellow), his own office; the Garden (green); the Life Realm (red); and the Death Realm (blue). The Heaven–Earth King once held all of them, and is retired.',
		chart: 'pantheon',
		shelves: [
			{
				id: 'I',
				label: 'Tier I · Lords',
				body: 'Daebyul (Big Star), Sobyul (Lord of Life), Hallakgungi (The Gardener).'
			},
			{
				id: 'II',
				label: 'Tier II · Domains',
				body: 'Life — Haemosu, Ibiga, Sky Princess / Samsin. Death — Yumla, Bari, Dragon Lady / Gusamsin.'
			},
			{
				id: 'grades',
				label: 'Grades · 급',
				body: 'Above the nine grades of the Korean civil service stands S: Hannim, Hwanung, Dangun. Then I is 1급, II is 2–3급, III is 4–6급, IV is 7–8급, and the founders hold 9급. Every god carries a staff card, numbered in the order they joined, for one of four departments: 天 Heaven, 苑 Garden, 生 Life Realm, 死 Death Realm.'
			},
			{
				id: 'ensembles',
				label: 'Ensembles',
				body: 'Three Divine Warriors · Three Divine Ministers · Three Mountain Goddesses · Grim Reapers — small gray titles under each tier, not a separate sort.'
			},
			{
				id: 'IV',
				label: 'Tier IV · Particulars',
				body: 'Mountain and river gods at 7급: Junggyun (Lady of the Right View), Sulmun (The Giant Lady), Ungnyeo (Goddess of Mt. Taebek), Habek, Samsin’s three daughters. Everyone else, 8급.'
			}
		]
	},
	animal: {
		eyebrow: '짐승',
		title: 'Animals',
		lede: 'Named horses, and the beast a kingdom keeps as its sign. The card says who rides it.',
		shelves: [
			{
				id: 'horse',
				label: 'Horses',
				body: 'War mounts. Yushin’s three, Gyebek’s black, Gesomun’s Damul, the Six Steeds.'
			},
			{
				id: 'guardian',
				label: 'Guardians',
				body: 'One sign each: heavenly horse, white deer, three-legged crow, yellow dragon, bear, pony, kite.'
			},
			{
				id: 'rest',
				label: 'The rest',
				body: 'The magistrate’s bloodhounds, and the fox later houses invented.'
			}
		]
	},
	flower: {
		eyebrow: '꽃',
		title: 'Flowers',
		lede: 'All of them grow in the western field. The first shelf has an order.',
		shelves: [
			{
				id: 'revive',
				label: 'Resurrection',
				body: 'Six, in order: bone, flesh, blood, organ, breath, soul.'
			},
			{
				id: 'curse',
				label: 'Curse blooms',
				body: 'Laugh, weep, fight, flame, rich, kind, ruin.'
			},
			{
				id: 'life',
				label: 'Life',
				body: 'Samsin’s one bloom for one person. It dies when they do.'
			}
		]
	},
	people: {
		eyebrow: '열 겨레',
		title: 'Ten Peoples',
		lede: 'Civilizations, not the kingdoms that sit inside them.',
		shelves: [
			{
				id: 'near',
				label: 'Near lands',
				body: 'Samhan, Wa, and the northern marches.'
			},
			{
				id: 'far',
				label: 'Far lands',
				body: 'Stations on the road west. Past them the map turns to myth.'
			}
		]
	},
	language: {
		eyebrow: '말',
		title: 'Languages',
		lede: 'Every people has three layers: the tongue they really spoke (often unknown), the manner of speech the story gives their mouths, and the nearest voice you can hear today. The second is ours, and each profile says whether Heewon has chosen it.',
		shelves: [
			{
				id: 'koreanic',
				label: 'Koreanic',
				body: 'The Samhan’s own speech and Jeju’s. No text survives from before 668; the story speaks each kingdom in the manner of the region it lies under now.'
			},
			{ id: 'written', label: 'Written', body: 'Literary Chinese for the state, and idu and hyangchal for the native tongue.' },
			{ id: 'sinitic', label: 'Sinitic', body: 'The Tang: Middle Chinese, spoken in the story as Cantonese.' },
			{
				id: 'steppe',
				label: 'North & steppe',
				body: 'Turkic, Mongolic and Tungusic: the Turks, the Khitan, the Malgal and the Xianbei.'
			},
			{
				id: 'japonic',
				label: 'Japonic',
				body: 'Yamato and the peoples it pressed: the Emishi, the Hayato and the Kumaso.'
			},
			{
				id: 'far',
				label: 'Far lands',
				body: 'Tibet, Cheonchuk, Persia, the Daesik, Bulim and the southern seas. Proposed, not yet chosen.'
			}
		]
	},
	concept: {
		eyebrow: '리',
		title: 'Concepts',
		lede: 'The faiths, the ages, the figures they are waiting on, the games they play, the slogans they shout, and the ideas sorted by belief.',
		shelves: [
			{
				id: 'belief',
				label: 'Beliefs',
				body: 'Musok, Buddhism, Daoism, Confucianism, Chundo, Christianity. Ilsim is Buddhism’s street doctrine, not a second faith.'
			},
			{ id: 'era', label: 'Eras', body: 'The spans on the border timeline, hegemonies included.' },
			{
				id: 'figure',
				label: 'Figures',
				body: 'Prophesied individuals. The office, not the man who later wears it.'
			},
			{
				id: 'game',
				label: 'Games',
				body: 'Gyuku on horseback, Baduk on the board, Janggi across the river.'
			},
			{
				id: 'slogan',
				label: 'Slogans',
				body: 'Modern political slogans in seventh-century dress. Each entry says which modern line it parodies, what the age really had, and what is made up.'
			},
			{
				id: 'idea',
				label: 'Ideas',
				body: 'Shelved by faith — Musok Gȧaps and Gŭt, Buddhist Ilsim and the Precepts. KFA Ideas hides the TGK shelf.'
			}
		]
	},
	object: {
		eyebrow: '물',
		title: 'Objects',
		lede: 'Things a person carries, and the posts that keep a gate. The card lists who held it when that applies.',
		shelves: [
			{
				id: 'sword',
				label: 'Swords',
				body: 'One ring-pommel shape. The openwork inside the ring is the name.'
			},
			{ id: 'instrument', label: 'Instruments', body: 'What gets played, and who plays it.' },
			{ id: 'clothing', label: 'Clothing', body: 'Robes, caps, and crowns.' },
			{
				id: 'relic',
				label: 'Relics',
				body: 'One of each: a flame, a bow, a helm, a bell. Not a charm every gate can paste.'
			}
		]
	},
	tribe: {
		eyebrow: '족',
		title: 'Tribes',
		lede: 'Peoples without a drawn border. Each keeps an animal or ground epithet — stag, bear, falcon; river, steppe, forest — and a culture the courts only meet at the edge.',
		shelves: [
			{
				id: 'north',
				label: 'Northern band',
				body: 'Sukshin of the forest, Malgal of the rivers, Khitan of the steppe — and the older Xianbei horse roof.'
			},
			{
				id: 'wa',
				label: 'Yamato fringe',
				body: 'Emishi stag tribes, Kumaso bear tribes, Hayato falcon tribes — wash under Yamato’s rising sun.'
			}
		]
	}
};
