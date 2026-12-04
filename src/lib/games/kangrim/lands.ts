import type { LightLook } from '../world/kit';

/**
 * The lands of Kangrim's road, as the drawing knows them. A section of a level names a `look`
 * (its ground, what grows and stands on it); a level names a `world` (its light, its distance, its
 * water, its money, what floats and what falls). No rules here: `sim.ts` never reads this file.
 *
 * Dated to 250 to 200 BC on the living road, the half-century of Qin's unification, the rise of the
 * Xiongnu under Modu, and Ashoka. What is record and what is ours:
 * - The Three Hans: the south of the peninsula in the early iron age (the "Jin state" of the Chinese
 *   records); the name Samhan is the chronicle's, a little early. Pit houses under low thatch, bird
 *   poles (sotdae), rice paddies, palisaded villages, the slender bronze dagger: record.
 * - Huaxia: the end of the Warring States. Yan holds Liaodong behind its long wall of rammed earth
 *   (290s BC) and pays in knife money (mingdao); Qin, in black, takes Yan in 226 to 222 BC. Record.
 * - Bukjeok: the Xiongnu under Modu, chanyu from 209 BC, who breaks the Donghu: the whistling arrow,
 *   felt tents and wagons, horses, burial mounds, old deer stones (Shiji; archaeology). Record.
 * - Land of Air (Tobeon): the plateau before any Tibetan empire and before Buddhism; Qiang herders,
 *   yaks, standing stones; stone towers (told of from the Han on). No prayer flags: they are a thousand
 *   years later. The thin air and the skins of air are ours.
 * - Land of Earth (Cheonchuk): Magadha under Ashoka, after Kalinga. His polished pillars with lion and
 *   wheel, brick stupas, the stone seat at Bodh Gaya, Pataliputra's timber wall, punch-marked silver,
 *   banyans and palms, war elephants: record.
 * - Land of Fire (Pasa): Persis under the Seleucids, eighty years after Alexander burned Persepolis.
 *   The terrace and its bull capitals, the tomb of Cyrus, the cliff tombs of Naqsh-e Rustam, fire altars,
 *   qanats, mud brick, date palms, silver coin: record.
 * - Land of Water (Bulim): the old Chinese name for the far west; here the Aegean shore of Macedon
 *   under Philip V, Olympus over it. Doric temples, the phalanx with its long sarissa, the royal tumulus
 *   of Vergina, triremes, olives and cypress, Illyrian raiders, lead sling bullets: record.
 * - From the Twelve Passes on, the road is the song's and the shamans' (Chasa bonpuri, Bari
 *   gongju, Igong bonpuri), drawn as the realm colours ask: the Dead on black, the Flower Field bright.
 */

export type TreeKind = 'pine' | 'broad' | 'poplar' | 'palm' | 'banyan' | 'olive' | 'dead' | 'blossom' | 'none';
export type HomeKind = 'pit' | 'hall' | 'tent' | 'tower' | 'hut' | 'mudbrick' | 'temple' | 'shrine' | 'stupa' | 'tomb' | 'none';
export type PostKind = 'sotdae' | 'beacon' | 'deer' | 'stone' | 'altar' | 'column' | 'flower' | 'lamp' | 'pillar' | 'bull' | 'banner';
export type FenceKind = 'wattle' | 'earth' | 'palisade' | 'stone' | 'none';

export type Look = {
	/** The play strip: its top and its cut face, each three tones; rock is cracked, not bedded. */
	top: [string, string, string];
	side: [string, string, string];
	rock?: boolean;
	/** The land behind: the height it makes for, how much it rolls, and how far back it keeps a shelf. */
	base: number;
	roll: number;
	hold: number;
	tones: [string, string, string];
	/** What grows, how thick to the hundred square metres, and its colours. */
	tree: TreeKind;
	trees: number;
	trunk: string;
	leaf: string;
	rocks: number;
	rock3?: string;
	/** Houses scattered behind, of what kind. */
	home: HomeKind;
	homes: number;
	post: PostKind;
	fence: FenceKind;
};

export type SheetKind = 'hills' | 'peaks' | 'dunes' | 'mesa' | 'flat' | 'sea' | 'void' | 'clouds';
/** What stands on a sheet's ridge, in silhouette: the buildings and herds of a people, so the distance says where he is. */
export type Motif = 'yan' | 'maurya' | 'persia' | 'macedon' | 'steppe' | 'qiang';
export type SheetSpec = { kind: SheetKind; tops: string[]; feet: string[]; dots?: string; snow?: boolean; mist?: string; seed: number; marks?: Motif };

export type World = {
	light: LightLook;
	tweak?: { az?: number; el?: number };
	fog: [number, number];
	/** Near, middle and far painted sheets. */
	sheets: [SheetSpec, SheetSpec, SheetSpec];
	/** The water's colour: its sheet, its deep, and its light. */
	water: [string, string, string];
	/** Road money: what it is and its metal. */
	coin: 'knife' | 'holed' | 'bar' | 'round';
	metal: string;
	/** What carries him over water or a drop, drawn: the rules are the same raft. */
	raft: 'logs' | 'boat' | 'elephant' | 'cloud' | 'lotus' | 'slab';
	/** What falls, and its colour. */
	stone: string;
	ember?: boolean;
	/** What comes down from the droppers: stones, or (on the steppe) a volley of arrows. */
	fall?: 'arrow';
	/** Where the ring hangs from: a leaning pine, a beam, a mast, a branch, or nothing (it floats). */
	hook: 'pine' | 'beam' | 'mast' | 'bough' | 'none';
	/** The cut face of water under each section's look, if the rivers there differ. */
	waters?: Record<string, string>;
};

/* ------------------------------------------------------------------ looks, by section */

const L = (o: Look) => o;

export const LOOKS: Record<string, Look> = {
	/* The Three Hans */
	village: L({ top: ['#b9a27c', '#d6c4a0', '#8a7354'], side: ['#8b7050', '#a98b66', '#5e4a34'], base: 6.5, roll: 1.8, hold: 0.44, tones: ['#93a85a', '#c4b468', '#6f8f4a'], tree: 'pine', trees: 0.07, trunk: '#8a5640', leaf: '#3f7448', rocks: 0, home: 'pit', homes: 7, post: 'sotdae', fence: 'wattle' }),
	terraces: L({ top: ['#7c9f52', '#a6c676', '#4f7a3a'], side: ['#84694a', '#a48660', '#5a4530'], base: 17, roll: 2.4, hold: 0.34, tones: ['#7fb04f', '#a3c86c', '#5f9a57'], tree: 'pine', trees: 0.12, trunk: '#8a5640', leaf: '#3f7448', rocks: 0.02, home: 'pit', homes: 1, post: 'sotdae', fence: 'wattle' }),
	river: L({ top: ['#869c5c', '#b1bf82', '#587544'], side: ['#6f6957', '#8f8870', '#474334'], base: 6, roll: 2, hold: 0.12, tones: ['#7c9a52', '#a7a26a', '#5d8448'], tree: 'pine', trees: 0.3, trunk: '#8a5640', leaf: '#3f7448', rocks: 0.05, home: 'none', homes: 0, post: 'sotdae', fence: 'wattle' }),
	pass: L({ top: ['#9c988c', '#c2beb2', '#6c695f'], side: ['#7d796f', '#a09c90', '#4c4a43'], rock: true, base: 38, roll: 7, hold: 0, tones: ['#8f8b7c', '#6f7a5a', '#4f6a46'], tree: 'pine', trees: 0.5, trunk: '#8a5640', leaf: '#3f7448', rocks: 0.3, home: 'none', homes: 0, post: 'sotdae', fence: 'wattle' }),
	shore: L({ top: ['#d9c89c', '#efe2bb', '#b29d70'], side: ['#b49c6f', '#cfb98c', '#8a7550'], base: 0.4, roll: 0.5, hold: 0.3, tones: ['#dccb9f', '#cdbf8f', '#a9b07a'], tree: 'pine', trees: 0.1, trunk: '#8a5640', leaf: '#3f7448', rocks: 0.04, home: 'none', homes: 0, post: 'sotdae', fence: 'palisade' }),

	/* Huaxia: Yan's Liaodong, its long wall, the millet country, its capital */
	loess: L({ top: ['#c9a66b', '#e0c48c', '#9c7b47'], side: ['#b8915a', '#d2ad74', '#8a6a3c'], base: 9, roll: 3, hold: 0.3, tones: ['#c8a868', '#b99a5c', '#8f9a5a'], tree: 'poplar', trees: 0.1, trunk: '#9a8a70', leaf: '#6f8f4a', rocks: 0.02, home: 'hall', homes: 3, post: 'banner', fence: 'earth' }),
	millet: L({ top: ['#a9a35a', '#cfc47a', '#7d7a3e'], side: ['#b08c56', '#c9a56e', '#7f6038'], base: 5, roll: 1.4, hold: 0.5, tones: ['#c9b860', '#a9a85a', '#d8c77a'], tree: 'broad', trees: 0.05, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0, home: 'hall', homes: 4, post: 'beacon', fence: 'earth' }),
	rampart: L({ top: ['#b89a68', '#cdb385', '#8f744a'], side: ['#a8885a', '#c09f70', '#7a603c'], base: 14, roll: 4, hold: 0.1, tones: ['#a89a6a', '#8f8a5a', '#6f7a4a'], tree: 'poplar', trees: 0.06, trunk: '#9a8a70', leaf: '#6f8f4a', rocks: 0.08, home: 'none', homes: 0, post: 'banner', fence: 'earth' }),
	city: L({ top: ['#a59a88', '#c2b8a6', '#7c7262'], side: ['#b8915a', '#d2ad74', '#8a6a3c'], base: 4, roll: 0.8, hold: 0.6, tones: ['#b9a47a', '#a89070', '#8f9a5a'], tree: 'broad', trees: 0.04, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0, home: 'hall', homes: 9, post: 'beacon', fence: 'earth' }),

	/* Bukjeok: the grass sea of the Donghu and Xiongnu */
	steppe: L({ top: ['#9aa858', '#bcc478', '#6f7f3c'], side: ['#8a7a58', '#a69470', '#5e523a'], base: 4, roll: 3.2, hold: 0.3, tones: ['#a7b060', '#c2bf74', '#7f9448'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0.03, home: 'tent', homes: 4, post: 'deer', fence: 'none' }),
	kurgan: L({ top: ['#a8a35e', '#c6bf7c', '#7a7440'], side: ['#8a7a58', '#a69470', '#5e523a'], base: 7, roll: 5, hold: 0.1, tones: ['#b1a868', '#9ea05c', '#c7b97a'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0.06, home: 'none', homes: 0, post: 'deer', fence: 'none' }),
	gobi: L({ top: ['#b9a888', '#d4c6a6', '#8a7a62'], side: ['#9c8a6c', '#b8a688', '#6a5c46'], rock: true, base: 6, roll: 4, hold: 0.2, tones: ['#c2b090', '#a8987a', '#9a9a7a'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0.12, rock3: '#8f7f66', home: 'tent', homes: 1, post: 'deer', fence: 'none' }),

	/* The Land of Air: the high plateau */
	plateau: L({ top: ['#b6a46e', '#d0c08a', '#8a7a4c'], side: ['#8f8574', '#aba18e', '#5f574a'], rock: true, base: -45, roll: 5, hold: 0.04, tones: ['#b9a874', '#9c9a6c', '#d8cfae'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0, home: 'tower', homes: 0, post: 'stone', fence: 'stone' }),
	snow: L({ top: ['#eef2f4', '#ffffff', '#c6d0d8'], side: ['#8d93a0', '#aab0bc', '#5f6470'], rock: true, base: -45, roll: 8, hold: 0.04, tones: ['#f2f5f7', '#d8dee4', '#aab4bf'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0, rock3: '#6f7480', home: 'none', homes: 0, post: 'stone', fence: 'none' }),
	scree: L({ top: ['#a09a90', '#bcb6aa', '#77726a'], side: ['#8a857c', '#a6a196', '#5c5852'], rock: true, base: -45, roll: 6, hold: 0.04, tones: ['#a8a294', '#8e8a7e', '#c4beb0'], tree: 'none', trees: 0, trunk: '#6e5a42', leaf: '#5f8a45', rocks: 0, home: 'tower', homes: 0, post: 'stone', fence: 'none' }),

	/* The Land of Earth: the Ganga plain and Pataliputra */
	plain: L({ top: ['#9aa652', '#bcc06c', '#6f7a38'], side: ['#9a6a48', '#b88462', '#6a4630'], base: 3, roll: 1.2, hold: 0.5, tones: ['#a9b25c', '#c9b86a', '#7f9a48'], tree: 'palm', trees: 0.08, trunk: '#7a6248', leaf: '#4f8a3a', rocks: 0, home: 'stupa', homes: 2, post: 'pillar', fence: 'palisade' }),
	ganga: L({ top: ['#a8945e', '#c6b07a', '#7a6a40'], side: ['#8a6448', '#a88062', '#5e4430'], base: 2, roll: 0.8, hold: 0.3, tones: ['#b8a46a', '#9aa058', '#c9b07a'], tree: 'banyan', trees: 0.06, trunk: '#6a5a48', leaf: '#3f7a3a', rocks: 0, home: 'stupa', homes: 1, post: 'pillar', fence: 'none' }),
	pataliputra: L({ top: ['#b08a5c', '#c8a274', '#84663e'], side: ['#9a6a48', '#b88462', '#6a4630'], base: 4, roll: 0.6, hold: 0.6, tones: ['#b89a68', '#a0a058', '#c6a870'], tree: 'banyan', trees: 0.04, trunk: '#6a5a48', leaf: '#3f7a3a', rocks: 0, home: 'hut', homes: 10, post: 'pillar', fence: 'palisade' }),

	/* The Land of Fire: desert, salt and the ruins of Persepolis */
	dunes: L({ top: ['#e2b878', '#f2d09a', '#b88a50'], side: ['#c89a62', '#deb27a', '#9a6e40'], base: 5, roll: 4, hold: 0.2, tones: ['#e8c084', '#d8a868', '#f0d4a0'], tree: 'palm', trees: 0.015, trunk: '#8a6a48', leaf: '#6a8a3a', rocks: 0.01, home: 'none', homes: 0, post: 'altar', fence: 'none' }),
	oasis: L({ top: ['#c8b078', '#dcc894', '#9a8250'], side: ['#b88e5e', '#cfa878', '#8a643c'], base: 3, roll: 1, hold: 0.5, tones: ['#c8b07a', '#8fa058', '#d8c08a'], tree: 'palm', trees: 0.14, trunk: '#8a6a48', leaf: '#5f8a3a', rocks: 0, home: 'mudbrick', homes: 6, post: 'bull', fence: 'stone' }),
	ruins: L({ top: ['#b8a68a', '#d0c0a4', '#8a7a62'], side: ['#9c8c74', '#b8a88e', '#6a5e4c'], rock: true, base: 12, roll: 3, hold: 0.2, tones: ['#c0aa86', '#a8946e', '#d4c2a0'], tree: 'none', trees: 0, trunk: '#8a6a48', leaf: '#6a8a3a', rocks: 0.08, rock3: '#a89878', home: 'tomb', homes: 1, post: 'bull', fence: 'stone' }),

	/* The Land of Water: the Greek sea of Italy */
	cliffs: L({ top: ['#a8a66a', '#c4c088', '#7a7a48'], side: ['#d8d2c2', '#ece8dc', '#aaa496'], rock: true, base: 10, roll: 3, hold: 0.2, tones: ['#9aa060', '#b8b07a', '#7a8a50'], tree: 'olive', trees: 0.1, trunk: '#6a5a48', leaf: '#7f9470', rocks: 0.06, rock3: '#d8d2c2', home: 'none', homes: 0, post: 'column', fence: 'stone' }),
	harbour: L({ top: ['#c8b890', '#ded0aa', '#9a8a66'], side: ['#d0c8b4', '#e6dfcc', '#a49c88'], base: 2, roll: 0.6, hold: 0.5, tones: ['#c8b890', '#9aa060', '#d8ccaa'], tree: 'poplar', trees: 0.05, trunk: '#5a4a38', leaf: '#3a5a3a', rocks: 0.02, home: 'temple', homes: 2, post: 'column', fence: 'stone' }),
	isle: L({ top: ['#b0a870', '#ccc48c', '#80784a'], side: ['#d8d2c2', '#ece8dc', '#aaa496'], rock: true, base: 1, roll: 1, hold: 0.1, tones: ['#a8a468', '#c4ba84', '#8a9060'], tree: 'olive', trees: 0.06, trunk: '#6a5a48', leaf: '#7f9470', rocks: 0.04, rock3: '#d8d2c2', home: 'none', homes: 0, post: 'column', fence: 'none' }),

	/* the road beyond the living: the song's and the shamans' */
	passes: L({ top: ['#6a6672', '#8a8694', '#4a4652'], side: ['#4a4652', '#5e5a68', '#2e2c36'], rock: true, base: 26, roll: 9, hold: 0, tones: ['#5a5666', '#6e6a7a', '#3e3c48'], tree: 'dead', trees: 0.12, trunk: '#3a3640', leaf: '#3a3640', rocks: 0.25, rock3: '#4a4652', home: 'none', homes: 0, post: 'stone', fence: 'none' }),
	frost: L({ top: ['#d8e0ec', '#f2f6fa', '#aab6c6'], side: ['#5a6072', '#70788a', '#3a3e4c'], rock: true, base: 34, roll: 10, hold: 0, tones: ['#c8d2e0', '#a8b4c6', '#8a96aa'], tree: 'dead', trees: 0.06, trunk: '#3a3640', leaf: '#3a3640', rocks: 0.15, rock3: '#6a7080', home: 'none', homes: 0, post: 'stone', fence: 'none' }),
	whiteriver: L({ top: ['#c8c6bc', '#e2e0d6', '#9a988e'], side: ['#7a7870', '#94928a', '#55534c'], base: 3, roll: 1.5, hold: 0.3, tones: ['#b8b6aa', '#cfcdc2', '#8a887e'], tree: 'poplar', trees: 0.05, trunk: '#d8d4c8', leaf: '#c8c6bc', rocks: 0.04, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	blackriver: L({ top: ['#4a4652', '#5e5a68', '#2e2c36'], side: ['#2e2c36', '#3e3c48', '#1a1a20'], base: 3, roll: 1.5, hold: 0.3, tones: ['#3e3c48', '#4e4a58', '#2a2832'], tree: 'dead', trees: 0.06, trunk: '#2a2830', leaf: '#2a2830', rocks: 0.05, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	redriver: L({ top: ['#6a4a48', '#86605c', '#4a302e'], side: ['#4a302e', '#5e3e3a', '#2e1c1a'], base: 3, roll: 1.5, hold: 0.3, tones: ['#5a3e3c', '#704c48', '#3e2a28'], tree: 'dead', trees: 0.06, trunk: '#2a2830', leaf: '#2a2830', rocks: 0.05, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	fork: L({ top: ['#8a8a7a', '#a8a896', '#62624e'], side: ['#5a5a4c', '#706e5e', '#3a3a30'], rock: true, base: 8, roll: 4, hold: 0.2, tones: ['#7a7a66', '#8e8c76', '#5e5e4c'], tree: 'dead', trees: 0.05, trunk: '#3a3640', leaf: '#3a3640', rocks: 0.12, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	spring: L({ top: ['#6f9a6a', '#8fba86', '#4a7048'], side: ['#5a5a4a', '#706e5c', '#3a3a2e'], base: 12, roll: 5, hold: 0.2, tones: ['#6a9a6a', '#8aa87a', '#4a7a52'], tree: 'pine', trees: 0.4, trunk: '#5a4636', leaf: '#2f5a3a', rocks: 0.06, home: 'shrine', homes: 1, post: 'lamp', fence: 'none' }),
	ocean: L({ top: ['#7a8a96', '#98a8b2', '#56646e'], side: ['#3a4a56', '#4e5e6a', '#222e38'], rock: true, base: 0, roll: 1, hold: 0.1, tones: ['#5a6a76', '#6e7e8a', '#3e4e5a'], tree: 'none', trees: 0, trunk: '#3a3640', leaf: '#3a3640', rocks: 0.05, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	paths: L({ top: ['#3e3a46', '#524e5c', '#28262e'], side: ['#2a2830', '#38363e', '#18161c'], rock: true, base: 10, roll: 6, hold: 0.1, tones: ['#2e2c36', '#3a3844', '#1e1c24'], tree: 'dead', trees: 0.08, trunk: '#1e1c22', leaf: '#1e1c22', rocks: 0.1, rock3: '#2a2830', home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	flowers: L({ top: ['#7fb860', '#a6d47e', '#5a9a48'], side: ['#8a6a50', '#a8866a', '#5e4636'], base: 5, roll: 2.4, hold: 0.4, tones: ['#e888a8', '#f6d070', '#8fd0f0'], tree: 'blossom', trees: 0.12, trunk: '#7a5a48', leaf: '#f4a8c4', rocks: 0, home: 'none', homes: 0, post: 'flower', fence: 'none' }),
	meadow: L({ top: ['#8fc86a', '#b6e08a', '#6aa84f'], side: ['#8a6a50', '#a8866a', '#5e4636'], base: 3, roll: 1.4, hold: 0.5, tones: ['#f0a0c0', '#ffe08a', '#a8e0ff'], tree: 'blossom', trees: 0.06, trunk: '#7a5a48', leaf: '#ffffff', rocks: 0, home: 'none', homes: 0, post: 'flower', fence: 'none' }),
	pond: L({ top: ['#2e2c36', '#3e3c48', '#1e1c24'], side: ['#1a1820', '#26242c', '#0e0e12'], rock: true, base: 0, roll: 0.6, hold: 0.1, tones: ['#18161c', '#22202a', '#101014'], tree: 'none', trees: 0, trunk: '#1e1c22', leaf: '#1e1c22', rocks: 0.04, rock3: '#22202a', home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	tree: L({ top: ['#2a2622', '#3a342e', '#1a1816'], side: ['#1e1a18', '#2a2622', '#100e0c'], base: 8, roll: 4, hold: 0.1, tones: ['#14121a', '#1e1c24', '#0c0c10'], tree: 'dead', trees: 0.05, trunk: '#1a1816', leaf: '#1a1816', rocks: 0.03, home: 'none', homes: 0, post: 'lamp', fence: 'none' }),
	gate: L({ top: ['#26242a', '#34323a', '#161418'], side: ['#16141a', '#201e24', '#0a0a0c'], rock: true, base: 6, roll: 2, hold: 0.4, tones: ['#121014', '#1c1a20', '#0a0a0c'], tree: 'none', trees: 0, trunk: '#1a1816', leaf: '#1a1816', rocks: 0.02, rock3: '#1c1a20', home: 'shrine', homes: 2, post: 'lamp', fence: 'stone' })
};

export const lookOf = (id: string): Look => LOOKS[id] ?? LOOKS.village;

/* ------------------------------------------------------------------ worlds, by level */

const green: SheetSpec[] = [
	{ kind: 'hills', tops: ['#8fa893', '#6f9070', '#557a52'], feet: ['#a9bba6', '#86a482', '#6c8f62'], dots: '#4c6f50', seed: 71 },
	{ kind: 'peaks', tops: ['#b7c5d3', '#9fb1c4', '#8399ae', '#6f879c'], feet: ['#d3dde4', '#c2cfd9', '#aebecb', '#9db0bf'], seed: 3 },
	{ kind: 'sea', tops: ['#c9d5df', '#b9c8d5'], feet: ['#8fbccd', '#3f7f9c'], seed: 19 }
];

export const WORLDS: Record<string, World> = {
	samhan: { light: 'day', tweak: { az: 32, el: 48 }, fog: [90, 640], sheets: green as World['sheets'], water: ['#3f7f97', '#8fc6d4', '#2a5f78'], coin: 'knife', metal: '#c99a4a', raft: 'logs', stone: '#7d796f', hook: 'pine' },
	huaxia: {
		light: 'golden',
		tweak: { az: -40, el: 30 },
		fog: [80, 600],
		sheets: [
			{ kind: 'hills', tops: ['#c8a870', '#b09060', '#987a50'], feet: ['#dcc49a', '#c8aa7a', '#b0905e'], dots: '#8a8a5a', seed: 11, marks: 'yan' },
			{ kind: 'mesa', tops: ['#c4ab84', '#b09876', '#9c8668'], feet: ['#dccbb0', '#cbb89a', '#b8a486'], seed: 12, marks: 'yan' },
			{ kind: 'peaks', tops: ['#b8b0b8', '#a49ca8', '#908aa0'], feet: ['#ddd4d0', '#cfc6c4', '#c0b8b8'], seed: 13 }
		],
		water: ['#8a7a52', '#b8a878', '#5e5236'],
		coin: 'knife',
		metal: '#c99a4a',
		raft: 'logs',
		stone: '#9a8460',
		hook: 'beam'
	},
	bukjeok: {
		light: 'day',
		tweak: { az: 50, el: 40 },
		fog: [110, 800],
		sheets: [
			{ kind: 'hills', tops: ['#a8b070', '#98a462', '#88985a'], feet: ['#c6c890', '#b4bc80', '#a2ae72'], seed: 21, marks: 'steppe' },
			{ kind: 'flat', tops: ['#b4b88c', '#a8ae84'], feet: ['#cdd0b0', '#c0c4a2'], seed: 22, marks: 'steppe' },
			{ kind: 'peaks', tops: ['#b8c0cc', '#a8b2c0'], feet: ['#d8dde4', '#ccd2da'], seed: 23 }
		],
		water: ['#4a7a8a', '#9ac4cc', '#2e5a6a'],
		coin: 'knife',
		metal: '#c99a4a',
		raft: 'logs',
		stone: '#8a7a62',
		fall: 'arrow',
		hook: 'beam'
	},
	tobun: {
		light: 'dawn',
		tweak: { az: 70, el: 26 },
		fog: [140, 900],
		sheets: [
			{ kind: 'clouds', tops: ['#ffffff', '#eef2f8', '#dde6f2'], feet: ['#c8d4e6', '#b4c4dc'], seed: 31 },
			{ kind: 'peaks', tops: ['#a8aab8', '#9498aa', '#80869c', '#6c7490'], feet: ['#d0d2dc', '#c0c4d0', '#b0b6c4', '#a0a8b8'], snow: true, seed: 32, marks: 'qiang' },
			{ kind: 'peaks', tops: ['#c4c8d8', '#b4bacc'], feet: ['#e6e8f0', '#dcdfe8'], snow: true, seed: 33 }
		],
		water: ['#4a8ab0', '#a8d8ec', '#2a5a80'],
		coin: 'knife',
		metal: '#c99a4a',
		raft: 'slab',
		stone: '#8f8a80',
		hook: 'beam'
	},
	chunchuk: {
		light: 'golden',
		tweak: { az: 60, el: 34 },
		fog: [70, 520],
		sheets: [
			{ kind: 'hills', tops: ['#8fa060', '#7f9452', '#6f8848'], feet: ['#b8bc86', '#a8b076', '#98a468'], dots: '#4f7a3a', seed: 41, marks: 'maurya' },
			{ kind: 'flat', tops: ['#c8b890', '#bcae88'], feet: ['#e2d4b4', '#d8caa8'], seed: 42, marks: 'maurya' },
			{ kind: 'flat', tops: ['#e0cfb0', '#d8c8aa'], feet: ['#f0e4cc', '#ecdcc0'], seed: 43 }
		],
		water: ['#8a7048', '#c0a070', '#5a4428'],
		coin: 'bar',
		metal: '#d8dce2',
		raft: 'elephant',
		stone: '#8a6a48',
		hook: 'bough'
	},
	pasa: {
		light: 'golden',
		tweak: { az: -60, el: 40 },
		fog: [120, 760],
		sheets: [
			{ kind: 'dunes', tops: ['#e8c080', '#dcb070', '#d0a060'], feet: ['#f2d8a8', '#ecca94', '#e4bc84'], seed: 51, marks: 'persia' },
			{ kind: 'mesa', tops: ['#c89a70', '#b88a62', '#a87a56'], feet: ['#e4c4a0', '#d8b490', '#cca480'], seed: 52, marks: 'persia' },
			{ kind: 'peaks', tops: ['#c8a8a0', '#b89894'], feet: ['#ecd8cc', '#e2ccc0'], seed: 53 }
		],
		water: ['#4a8a90', '#a0d0d0', '#2a5a60'],
		coin: 'round',
		metal: '#dfe2e8',
		raft: 'logs',
		stone: '#b8a07a',
		ember: true,
		hook: 'beam'
	},
	bulim: {
		light: 'day',
		tweak: { az: 25, el: 55 },
		fog: [100, 760],
		sheets: [
			{ kind: 'hills', tops: ['#9aa070', '#8a9462', '#7a8858'], feet: ['#c0c094', '#b0b486', '#a0a878'], dots: '#5a6a48', seed: 61, marks: 'macedon' },
			{ kind: 'peaks', tops: ['#b4bcc8', '#a2adbc', '#8f9cae'], feet: ['#dfe4ea', '#d0d8e0', '#c0cad6'], snow: true, seed: 62 },
			{ kind: 'sea', tops: ['#d0dae2', '#c4d0dc'], feet: ['#6ab0d4', '#2a7aaa'], seed: 63 }
		],
		water: ['#1f6f9f', '#7ec4e4', '#0f4a74'],
		coin: 'round',
		metal: '#dfe2e8',
		raft: 'boat',
		stone: '#d8d2c2',
		hook: 'mast'
	},
	passes: {
		light: 'night',
		tweak: { az: -30, el: 30 },
		fog: [50, 420],
		sheets: [
			{ kind: 'peaks', tops: ['#3a3848', '#323040', '#2a2838'], feet: ['#4a4858', '#424050', '#3a3848'], seed: 71 },
			{ kind: 'peaks', tops: ['#2e2c3c', '#282636', '#222030', '#1c1a2a'], feet: ['#3e3c4c', '#383646', '#323040', '#2c2a3a'], snow: true, seed: 72 },
			{ kind: 'void', tops: ['#14121c'], feet: ['#08080c'], seed: 73 }
		],
		water: ['#2a3040', '#5a6478', '#141820'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#8a90a0',
		hook: 'bough'
	},
	rivers: {
		light: 'night',
		tweak: { az: 20, el: 40 },
		fog: [60, 480],
		sheets: [
			{ kind: 'hills', tops: ['#3a3a48', '#323240', '#2a2a38'], feet: ['#4a4a58', '#424250', '#3a3a48'], seed: 81 },
			{ kind: 'flat', tops: ['#2a2a36', '#24242e'], feet: ['#3a3a46', '#32323e'], seed: 82 },
			{ kind: 'void', tops: ['#101018'], feet: ['#06060a'], seed: 83 }
		],
		water: ['#d8dce4', '#ffffff', '#9aa0b0'],
		waters: { whiteriver: '#e4e6ec', blackriver: '#16161e', redriver: '#8a1c1c' },
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#8a90a0',
		hook: 'bough'
	},
	threefold: {
		light: 'dawn',
		tweak: { az: 10, el: 30 },
		fog: [60, 520],
		sheets: [
			{ kind: 'hills', tops: ['#7a7484', '#6a6476', '#5a566a'], feet: ['#9a94a4', '#8a8496', '#7a7488'], seed: 91 },
			{ kind: 'peaks', tops: ['#8a84a0', '#7a7694', '#6a6888'], feet: ['#b0aac4', '#a09cb8', '#908eac'], seed: 92 },
			{ kind: 'void', tops: ['#4a4660'], feet: ['#2a2838'], seed: 93 }
		],
		water: ['#3a3a50', '#7a7a9a', '#22223a'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#8a8478',
		hook: 'bough'
	},
	mujang: {
		light: 'heaven',
		tweak: { az: 30, el: 60 },
		fog: [40, 360],
		sheets: [
			{ kind: 'hills', tops: ['#9ab49a', '#88a888', '#769a78'], feet: ['#d8e4d8', '#c8d8c8', '#b8ccb8'], dots: '#5a7a5a', seed: 101 },
			{ kind: 'peaks', tops: ['#c8d0d4', '#b8c2c8', '#a8b4bc'], feet: ['#eef0f2', '#e4e8ea', '#dadfe2'], seed: 102 },
			{ kind: 'void', tops: ['#f4f2ec'], feet: ['#ffffff'], seed: 103 }
		],
		water: ['#6ab0c0', '#d8f4f8', '#3a8090'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'lotus',
		stone: '#9a9a8a',
		hook: 'bough'
	},
	ocean: {
		light: 'night',
		tweak: { az: -10, el: 50 },
		fog: [80, 700],
		sheets: [
			{ kind: 'sea', tops: ['#1a2030', '#141a28'], feet: ['#1a3a5a', '#0a1a2e'], seed: 111 },
			{ kind: 'sea', tops: ['#141a28', '#101622'], feet: ['#14304e', '#081628'], seed: 112 },
			{ kind: 'void', tops: ['#0a0c14'], feet: ['#04060a'], seed: 113 }
		],
		water: ['#1a4a6a', '#6ad0e8', '#0a2a40'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'boat',
		stone: '#6a7a8a',
		hook: 'mast'
	},
	seventy: {
		light: 'dead',
		tweak: { az: -20, el: 56 },
		fog: [40, 360],
		sheets: [
			{ kind: 'hills', tops: ['#1e1c26', '#18161e', '#121018'], feet: ['#26242e', '#201e28', '#1a1820'], seed: 121 },
			{ kind: 'peaks', tops: ['#16141c', '#121018'], feet: ['#1e1c24', '#1a1820'], seed: 122 },
			{ kind: 'void', tops: ['#060608'], feet: ['#000000'], seed: 123 }
		],
		water: ['#14121a', '#3a3448', '#060608'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#5a5466',
		hook: 'bough'
	},
	flowers: {
		light: 'flower',
		tweak: { az: 40, el: 48 },
		fog: [90, 640],
		sheets: [
			{ kind: 'sea', tops: ['#f6e8f0', '#ecdce8'], feet: ['#a8dce8', '#5ab4cc'], seed: 131 },
			{ kind: 'hills', tops: ['#e8a0c0', '#d8c070', '#a0c8e8'], feet: ['#f4d0e0', '#f0e0a8', '#cce4f4'], dots: '#ffffff', seed: 132 },
			{ kind: 'clouds', tops: ['#ffffff', '#fdf0f6', '#f2e0ee'], feet: ['#e8d4ec', '#d8c0e4'], seed: 133 }
		],
		water: ['#7fd4dc', '#eefcff', '#3fa4c0'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'boat',
		stone: '#e8a0c0',
		hook: 'bough'
	},
	pond: {
		light: 'dead',
		tweak: { az: 10, el: 60 },
		fog: [40, 420],
		sheets: [
			{ kind: 'flat', tops: ['#121016', '#0e0c12'], feet: ['#1a1820', '#16141c'], seed: 141 },
			{ kind: 'flat', tops: ['#0c0a10', '#08080c'], feet: ['#121016', '#0e0c12'], seed: 142 },
			{ kind: 'void', tops: ['#040406'], feet: ['#000000'], seed: 143 }
		],
		water: ['#0a0a10', '#3a3a5a', '#000000'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#3a3844',
		hook: 'none'
	},
	tree: {
		light: 'dead',
		tweak: { az: -30, el: 62 },
		fog: [40, 380],
		sheets: [
			{ kind: 'hills', tops: ['#16141a', '#121016', '#0e0c12'], feet: ['#1e1c22', '#1a181e', '#16141a'], seed: 151 },
			{ kind: 'flat', tops: ['#0e0c10', '#0a080c'], feet: ['#141216', '#100e12'], seed: 152 },
			{ kind: 'void', tops: ['#040404'], feet: ['#000000'], seed: 153 }
		],
		water: ['#0a0a10', '#3a3a5a', '#000000'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#3a3438',
		hook: 'bough'
	},
	gate: {
		light: 'dead',
		tweak: { az: 0, el: 64 },
		fog: [40, 380],
		sheets: [
			{ kind: 'flat', tops: ['#121014', '#0e0c10'], feet: ['#18161a', '#141216'], seed: 161 },
			{ kind: 'mesa', tops: ['#0c0a0e', '#08060a'], feet: ['#121014', '#0e0c10'], seed: 162 },
			{ kind: 'void', tops: ['#040404'], feet: ['#000000'], seed: 163 }
		],
		water: ['#1a0a0c', '#6a1a1e', '#000000'],
		coin: 'holed',
		metal: '#f0c860',
		raft: 'slab',
		stone: '#3a3438',
		hook: 'beam'
	}
};

WORLDS.pond1 = WORLDS.pond;

export const worldOf = (id: string): World => WORLDS[id] ?? WORLDS.samhan;
