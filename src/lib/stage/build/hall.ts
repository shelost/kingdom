import { riverWater, type RiverWater } from './riverWater';
import * as THREE from 'three';
import { at, box, flat, roof, Builder } from './kit';
import { settingInto } from '../hallSetting';
import { startSite, assemble } from './common';
import type { BuildOptions, Gallery, GalleryItem, GallerySort, HallLayout, HallPlan, LabelStatus, SiteBuild, View } from './types';
import { crownMaterials } from './crownModels';
import { addGodEffects } from './godEffects';
import { JUMONG_BOW, relicMaterials, type RelicMats } from './relicModels';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WIND, metalMaterial, paintCanvas, silkMaterial, surfaceKit } from './relicSurface';
import { CEL, VEIL_ORDER } from '../character/cel';

/**
 * A museum hall. Every piece stands at true size on a white marble pedestal, on a cushion of its
 * nation's silk, one row to a terrace or one group to an open section of the floor. The stands
 * re-sort by category, by nation, by tier (relic, item, object) or by whose they are, and a picked
 * piece lifts off its mount and turns under a spot. The visitor stays inside the building.
 *
 * A hall is described by a `HallSpec`: its exhibits and how they group into rows under each sort.
 */

export type Nation = 'silla' | 'baekje' | 'goguryeo' | 'gaya' | 'buyeo' | 'hans' | 'samhan' | 'tang' | 'yamato' | 'joseon' | 'tamla' | 'abroad' | 'north' | 'myth';
export type MountKind = 'crown' | 'cap' | 'helm' | 'sword' | 'blade' | 'bow' | 'bell' | 'pole' | 'easel' | 'vessel' | 'hang' | 'rack' | 'mannequin' | 'floor' | 'dock' | 'ground';

/** A hall's three shelves: a relic of the chronicle's wiki, one person's own item, or an object of its time. */
export type Tier = 'relic' | 'item' | 'object';

/**
 * Silk per nation (aligned with KINGDOMS in src/lib/people.ts). Buyeo keeps its white; what all of
 * Samhan shares stands on black; what belongs to no kingdom but to the myths stands on sky celadon.
 * `hans` is the three Han of the south before the kingdoms (Mahan, Jinhan, Byeonhan), on undyed hemp.
 */
export const NATIONS: Record<Nation, { en: string; ko: string; silk: string; sheen: string }> = {
	silla: { en: 'Silla', ko: '신라', silk: '#1f4c9e', sheen: '#7fb0ff' },
	baekje: { en: 'Baekje', ko: '백제', silk: '#b8741a', sheen: '#ffd57e' },
	goguryeo: { en: 'Goguryeo', ko: '고구려', silk: '#8d1217', sheen: '#f0646a' },
	gaya: { en: 'Gaya', ko: '가야', silk: '#572da2', sheen: '#b99cff' },
	buyeo: { en: 'Buyeo', ko: '부여', silk: '#e4decd', sheen: '#ffffff' },
	hans: { en: 'The Three Han', ko: '마한·진한·변한', silk: '#8a6a3c', sheen: '#f0d6a0' },
	samhan: { en: 'All Samhan', ko: '삼한 공통', silk: '#121216', sheen: '#7c7c92' },
	tang: { en: 'Tang', ko: '당', silk: '#96391a', sheen: '#f39a62' },
	yamato: { en: 'Yamato', ko: '왜', silk: '#952759', sheen: '#f58cbc' },
	joseon: { en: 'Old Joseon', ko: '고조선', silk: '#15465f', sheen: '#66b2dc' },
	tamla: { en: 'Tamla', ko: '탐라', silk: '#b34a16', sheen: '#fc9f5a' },
	abroad: { en: 'Tibet & Persia', ko: '토번·파사', silk: '#1f6f78', sheen: '#7fe0e8' },	north: { en: 'Northern Peoples', ko: '북방', silk: '#5b6b45', sheen: '#c4dc9a' },
	myth: { en: 'Myth & Legend', ko: '신화·전설', silk: '#5f9c8c', sheen: '#e2fff3' }
};
const NATION_ORDER = Object.keys(NATIONS) as Nation[];

export type ExhibitSpec = {
	id: string;
	nation: Nation;
	/** A key of the hall's `categories`. */
	category: string;
	mount: MountKind;
	en: string;
	ko: string;
	status: LabelStatus;
	date: string;
	size: string;
	where: string;
	note: string;
	/** What to look for once it is brought forward, one line each. */
	look?: string[];
	/** Whose it is in the chronicle, and what it does there. */
	story?: string;
	/** Correction from the model's units to true metres (every piece is shown at 1 : 1). */
	scale?: number;
	/** Height of the model's origin above its mount, metres. */
	seat?: number;
	/** A sword's height above the table on its cradles, if it needs more room under it. */
	rest?: number;
	/** Camera yaw when the piece is brought forward, radians from straight on. */
	yaw?: number;
	/** A single surviving object (or one person's own), not a kind of thing many people wore or carried. */
	unique?: boolean;
	/** Whose dress it is, for halls that sort by it. */
	gender?: 'f' | 'm';
	/** The category it stands with under the nation sort, when that is not its own. */
	realm?: string;
	/** Lower stands first among its neighbours in a row: the great before the small, the story's present before its past. */
	rank?: number;
	/** A corner of its row: neighbours with the same group stand together, and apart from the rest. */
	group?: string;
	/** A key of the hall's `families`: under the nation sort a family stands together in its row, its name on the floor before it. */
	family?: string;
	/** The nation it is bound to when it belongs to none by birth (a god of the living world): a border in that nation's colour on its stand. */
	tie?: Nation;
	/** Its shelf, in a hall that names its tiers: defaults to an object. */
	tier?: Tier;
	/** Whose it is, as a key of the hall's `owners`: one person's own crown, sword or hat. */
	owner?: string;
	/** Ids of pieces in the hall named by `HallSpec.wears` that this one wears or carries, as the same models. */
	wears?: string[];
	board?: string;
	make: (mats: RelicMats) => THREE.Group;
	/** The same figure in its signature pose, built only when the hall's poses are turned on. */
	posed?: (mats: RelicMats) => THREE.Group;
	/** A sword's scabbard, made in the sword's own frame to close over its blade: it stands beside the sword, or on it. */
	sheath?: (mats: RelicMats) => THREE.Group;
	/** A dressed figure brought in to stand beside its owner's things under the sort by person: it stands in no other sort, and is not picked. */
	figure?: boolean;
	/** A figure's own standing height as made, and the one it takes when the hall stands everyone alike, metres. */
	height?: { true: number; even: number };
};

/** A row under the nation sort: one nation or several, or only some categories of them, with its own title if it needs one. */
export type NationRow = Nation[] | { nations: Nation[]; categories?: string[]; en?: string; ko?: string };

export type HallSpec = {
	/** The site's name. */
	id: string;
	exhibits: ExhibitSpec[];
	/** Rows under the category sort, in order. */
	/** `sign` is the short name painted on the row's banner, when the row's own name is long. */
	categories: Record<string, { en: string; ko: string; sign?: { en: string; ko: string }; floor?: string }>;
	/** Rows under the nation sort: each row holds one nation or several. */
	nationRows: NationRow[];
	/**
	 * The houses its people belong to, by key, named on the floor before them under the nation sort.
	 * `in` names the house this one is a part of: under the sort by clan the houses stand concentric,
	 * the smaller drawn inside the larger, and a larger house is one family tree with all that is in it.
	 */
	families?: Record<string, { en: string; ko: string; in?: string }>;
	/** Under the sort by clan, the order of the houses on the floor, so that kindred houses stand side by side. Trees with no house come first. */
	clanOrder?: string[];
	/** The hall's three shelves and what each is called. A hall that names them offers the tier sort, and seals its captions by tier. */
	tiers?: Record<Tier, { en: string; one: string; ko: string; seal?: string; note: { en: string; ko: string } }>;
	/** The people its pieces belong to, by key. A hall that names them offers the owner sort. */
	owners?: Record<string, { en: string; ko: string }>;
	/** The hall's name, set in brass on its back wall. */
	sign?: { en: string; ko: string };
	/** Rows under the gender sort, for halls of dress: women's and men's, by category. */
	genderRows?: { en: string; ko: string; gender: 'f' | 'm'; categories: string[] }[];
	/** The hall whose pieces these exhibits wear, and how to name one of them. */
	wears?: { site: string; find: (id: string) => { en: string; ko: string } };
	/** Rows under the kind sort: the one-of-a-kind pieces apart from the types. */
	kindRows: { en: string; ko: string; unique: boolean; categories: string[] }[];
	/** The sorts this hall offers, when not every one: a hall whose filter already sets its one-of-a-kind pieces apart needs no sort for it. */
	sorts?: GallerySort[];
	/** How the hall stands when it is opened: by which sort, and whether only its one-of-a-kind pieces stand. */
	start?: { sort: GallerySort; only?: boolean };
	/** How a one-of-a-kind piece and a type are named on captions and in the panel. */
	marks: { unique: { en: string; ko: string; seal: string }; common: { en: string; ko: string } };
	/** Row spacing front to back, the rise of each terrace step, and the terraces' width, metres. */
	pitch?: number;
	step?: number;
	width?: number;
	/** The whole-hall camera. */
	board?: { pos: [number, number, number]; target: [number, number, number]; fov: number };
	/** Something in the hall moves on its own (plants in the wind), so the shadows follow every frame while it does. */
	live?: () => boolean;
	/** Glass for the side walls as well as the front: a hall of living things stands in a glasshouse. */
	glassSides?: boolean;
	/**
	 * No building: the pieces ride on a broad river that runs across the rows, from bank `front` (+z, where
	 * the visitor stands) to bank `back`. A piece on a dock floats with its waterline (its own y 0) on the water.
	 */
	river?: { front: number; back: number };
	/**
	 * No building and no water: the pieces stand on an open lawn under the sky, each on its own ground
	 * (mount 'ground'), the rows `pitch` apart. A hall of whole sites, as the tombs are.
	 */
	open?: boolean;
	/**
	 * The room's inside from the halls builder's kit (scripts/blender/hall-setting.py), a glb path: posts,
	 * painted frieze, silk swags, tiled floor and coffered ceiling in place of the plaster walls and marble.
	 */
	setting?: string;
	/** Width of a section when the hall stands on one open floor, metres. */
	roomW?: number;
	/** What stands outside the building, so it looks like what it holds: a garden, figures by the door, a great crown. */
	grounds?: (o: HallGrounds) => void;
	/**
	 * Dressed figures of the people the pieces belong to, from another hall: fetched the first time the
	 * sort by person is asked for, then stood at the head of each person's things.
	 */
	figures?: { load: () => Promise<void>; make: (owner: string) => ExhibitSpec | null };
	/** The wiki's groups among its people, each with its members' ids: a hall that gives them offers the sort by group. */
	casts?: { id: string; en: string; ko: string; members: string[] }[];
	/** Kin among its people, by id: a hall that gives them offers the sort by clan, each family standing as its own tree. */
	kin?: { parents: Record<string, string[]>; spouses: [string, string][]; siblings: [string, string][]; fosters?: [string, string][]; steps?: [string, string][]; far?: [string, string][]; people?: string[]; born: Record<string, number> };
};

/** What a hall's grounds are given to dress the outside of its building. */
export type HallGrounds = {
	/** Objects that belong to the site (not clickable). */
	group: THREE.Group;
	/** The site's static builder and its trees. */
	b: Builder;
	forest: { add(kind: 'pine' | 'broad' | 'willow' | 'zelkova' | 'citrus' | 'cherry' | 'maple', x: number, y: number, z: number, h: number): void };
	mats: RelicMats;
	exhibits: ExhibitSpec[];
	/** The building's widest floor under either layout: x0..x1 west to east, z0 (back) .. z1 (front, the doors). */
	foot: Foot;
};

type Foot = { x0: number; x1: number; z0: number; z1: number };

/* ------------------------------------------------------------------ stone */

/** A small repeatable random stream, so the stone is the same on every visit. */
function stream(seed: number): () => number {
	let v = seed;
	return () => (v = (v * 16807) % 2147483647) / 2147483647;
}

/** Draw the same thing at every offset that can show across a tile's edges, so the tile repeats without a seam. */
function wrapped(g: CanvasRenderingContext2D, S: number, draw: () => void): void {
	for (const dx of [-S, 0, S])
		for (const dy of [-S, 0, S]) {
			g.save();
			g.translate(dx, dy);
			draw();
			g.restore();
		}
}

/** White marble: a warm white ground, soft clouds of grey and cream, and a few wandering veins. */
function marbleTexture(): THREE.CanvasTexture {
	const S = 1024;
	const [c, g] = paintCanvas(S, S);
	const rnd = stream(77);
	g.fillStyle = '#f7f4ee';
	g.fillRect(0, 0, S, S);
	for (let i = 0; i < 70; i++) {
		const x = rnd() * S;
		const y = rnd() * S;
		const r = 70 + rnd() * 200;
		const tone = rnd() < 0.55 ? '132,136,146' : '196,184,160';
		const a = 0.035 + rnd() * 0.05;
		wrapped(g, S, () => {
			const grad = g.createRadialGradient(x, y, 0, x, y, r);
			grad.addColorStop(0, `rgba(${tone},${a})`);
			grad.addColorStop(1, `rgba(${tone},0)`);
			g.fillStyle = grad;
			g.fillRect(x - r, y - r, r * 2, r * 2);
		});
	}
	g.lineCap = 'round';
	g.lineJoin = 'round';
	for (let i = 0; i < 16; i++) {
		let x = rnd() * S;
		let y = rnd() * S;
		let a = rnd() * Math.PI * 2;
		const pts: [number, number][] = [[x, y]];
		const steps = 30 + Math.floor(rnd() * 50);
		for (let k = 0; k < steps; k++) {
			a += (rnd() - 0.5) * 0.7;
			x += Math.cos(a) * 16;
			y += Math.sin(a) * 16;
			pts.push([x, y]);
		}
		const alpha = 0.1 + rnd() * 0.2;
		const wide = 0.7 + rnd() * 1.8;
		const tone = rnd() < 0.7 ? '108,112,124' : '150,128,96';
		wrapped(g, S, () => {
			for (const [w, k] of [
				[wide * 5, 0.16],
				[wide, 1]
			]) {
				g.strokeStyle = `rgba(${tone},${alpha * k})`;
				g.lineWidth = w;
				g.beginPath();
				pts.forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py)));
				g.stroke();
			}
		});
	}
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	tex.userData.owned = true;
	return tex;
}

/** The floor: four polished slabs of warm grey stone to a tile, each a shade of its own, with fine dark joints. */
function floorTexture(): THREE.CanvasTexture {
	const S = 1024;
	const [c, g] = paintCanvas(S, S);
	const rnd = stream(1909);
	const tones = ['#cfc9bd', '#c8c2b6', '#d3cdc2', '#cbc5b8'];
	for (let i = 0; i < 4; i++) {
		g.fillStyle = tones[i];
		g.fillRect((i % 2) * (S / 2), Math.floor(i / 2) * (S / 2), S / 2, S / 2);
	}
	for (let i = 0; i < 160; i++) {
		const x = rnd() * S;
		const y = rnd() * S;
		const r = 20 + rnd() * 90;
		const tone = rnd() < 0.5 ? '255,250,240' : '90,86,80';
		const a = 0.03 + rnd() * 0.04;
		wrapped(g, S, () => {
			const grad = g.createRadialGradient(x, y, 0, x, y, r);
			grad.addColorStop(0, `rgba(${tone},${a})`);
			grad.addColorStop(1, `rgba(${tone},0)`);
			g.fillStyle = grad;
			g.fillRect(x - r, y - r, r * 2, r * 2);
		});
	}
	g.fillStyle = 'rgba(60,56,50,0.55)';
	for (const t of [0, S / 2]) {
		g.fillRect(t - 1.5, 0, 3, S);
		g.fillRect(0, t - 1.5, S, 3);
	}
	g.fillRect(S - 1.5, 0, 1.5, S);
	g.fillRect(0, S - 1.5, S, 1.5);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	return tex;
}

/** The ceiling: one coffer to a tile, a lit panel of frosted glass in a plaster frame. */
function ceilingTexture(): THREE.CanvasTexture {
	const S = 256;
	const [c, g] = paintCanvas(S, S);
	g.fillStyle = '#d9d4c8';
	g.fillRect(0, 0, S, S);
	g.fillStyle = '#c4bfb3';
	g.fillRect(14, 14, S - 28, S - 28);
	const grad = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.62);
	grad.addColorStop(0, '#ffffff');
	grad.addColorStop(1, '#f1ead8');
	g.fillStyle = grad;
	g.fillRect(22, 22, S - 44, S - 44);
	g.strokeStyle = 'rgba(160,150,130,0.5)';
	g.lineWidth = 2;
	g.strokeRect(S / 2, 22, 0.01, S - 44);
	g.strokeRect(22, S / 2, S - 44, 0.01);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	return tex;
}

/* ------------------------------------------------------------------ stands */

/** Counts the stands made, so each takes its own part of the marble and no two show the same veins. */
let standCount = 0;

/** Table top width, depth and height by what stands on it. */
const STAND: Record<MountKind, { w: number; d: number; h: number }> = {
	crown: { w: 0.56, d: 0.56, h: 0.9 },
	cap: { w: 0.56, d: 0.56, h: 0.9 },
	helm: { w: 0.56, d: 0.56, h: 0.9 },
	bell: { w: 0.5, d: 0.5, h: 0.9 },
	sword: { w: 1.04, d: 0.5, h: 0.9 },
	blade: { w: 0.5, d: 0.36, h: 0.6 },
	bow: { w: 1.36, d: 0.56, h: 0.9 },
	pole: { w: 0.6, d: 0.6, h: 0.26 },
	easel: { w: 0.56, d: 0.5, h: 0.9 },
	vessel: { w: 0.56, d: 0.56, h: 0.9 },
	hang: { w: 0.46, d: 0.46, h: 0.9 },
	rack: { w: 0.86, d: 0.5, h: 0.9 },
	mannequin: { w: 0.8, d: 0.8, h: 0.2 },
	floor: { w: 0.9, d: 0.9, h: 0.16 },
	/** A ship or a car on timber cradles: the least it takes; the dock grows to what stands on it (`dockSize`). */
	dock: { w: 2, d: 2, h: 0.08 },
	/** A whole site on the open ground (a tomb with its precinct): no stand, it takes what its own ground takes. */
	ground: { w: 1, d: 1, h: 0 }
};

/** A dock's footprint: the piece's own, with a walk round it. Every other stand keeps its table size. */
function standSize(mount: MountKind, fit: THREE.Vector3): { w: number; d: number; h: number } {
	const s = STAND[mount];
	if (mount === 'ground') return { ...s, w: Math.max(s.w, fit.x), d: Math.max(s.d, fit.z) };
	return mount === 'dock' ? { ...s, w: Math.max(s.w, fit.x + 1.4), d: Math.max(s.d, fit.z + 1.2) } : s;
}

const SLAB = 0.05;
/** How high a dock's cradles hold a hull's bottom off the floor. */
const DOCK_LIFT = 0.32;
/** On a river, how far up the near bank the pieces that go on land stand, metres from the water's edge. */
const BANK_IN = 9;
/** On a river, how far the water lies below a row's floor: the jetty's deck stands this much above it. */
const WATER_DROP = 0.3;
/** The silk pad on a pedestal's top. */
const CUSHION = 0.05;
/** Swords lie on two cradles, point raised 20° to the right. */
const SWORD_TILT = Math.PI * 0.11;
const SWORD_REST = 0.2;
/** An upright sword's point rests in a brass foot this high above the pedestal's top. */
const BLADE_FOOT = 0.022;
/** Flat pieces stand upright on a brass rail, this far above the cloth. */
const EASEL_FOOT = 0.05;
/** How far above the table the earrings' pegs stand. */
const HANG_H = 0.2;

type StandMats = {
	/** The cushion, in the nation's colour. */
	silk: THREE.Material;
	/** Gold cord round the cushion's seam. */
	trim: THREE.Material;
	brass: THREE.Material;
	/** White marble: the pedestal itself. */
	stone: THREE.Material;
	/** The shadow gap under the pedestal's cap. */
	core: THREE.Material;
	/** The nation-coloured border round the foot of a stand, for a piece that has a `tie`. */
	rim?: THREE.Material;
};

/** A nation's colour on dark ground: the black of all Samhan is drawn in grey. */
const nationColor = (n: Nation) => (n === 'samhan' ? '#8a8a96' : NATIONS[n].silk);

/** One piece of a hall as the stage's index lists it: its name, the row it stands in under the category sort, and its nation's colour. */
export type HallEntry = { id: string; en: string; ko: string; row: { id: string; en: string; ko: string; at: number }; color: string };

/** The hall's pieces by name and row, for the stage's index and search: no model is made. A new category is a new row here with no other change. */
export function hallNames(cfg: HallSpec): HallEntry[] {
	const order = Object.keys(cfg.categories);
	return cfg.exhibits
		.filter((ex) => !ex.figure)
		.map((ex) => {
			const c = cfg.categories[ex.category];
			return { id: ex.id, en: ex.en, ko: ex.ko, row: { id: ex.category, en: c?.en ?? ex.category, ko: c?.ko ?? '', at: order.indexOf(ex.category) }, color: nationColor(ex.nation) };
		});
}

/** Text that shrinks until it fits. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, font: (px: number) => string): void {
	let px = size;
	g.font = font(px);
	while (px > 12 && g.measureText(text).width > max) {
		px -= 2;
		g.font = font(px);
	}
	g.fillText(text, x, y);
}

/** The caption plate on a stand: a nation bar, the Korean and English names, and the nation and date. */
/** The seal on a caption: its character, the word under it, and its colour. */
type Seal = { seal: string; en: string; color: string };

function plaqueTexture(ex: ExhibitSpec, seal: Seal | null): THREE.CanvasTexture {
	const [c, g] = paintCanvas(768, 232);
	const nation = NATIONS[ex.nation];
	const grad = g.createLinearGradient(0, 0, 0, 232);
	grad.addColorStop(0, '#1d1c1f');
	grad.addColorStop(1, '#0d0d0f');
	g.fillStyle = grad;
	g.fillRect(0, 0, 768, 232);
	g.strokeStyle = '#b89a5c';
	g.lineWidth = 3;
	g.strokeRect(9, 9, 750, 214);
	g.fillStyle = nationColor(ex.tie ?? ex.nation);
	g.fillRect(30, 32, 12, 168);
	// a relic carries a vermilion seal (寶, treasure) and a person's own item an indigo one; a kind of thing many people wore carries none
	const room = seal ? 566 : 676;
	if (seal) {
		g.fillStyle = seal.color;
		g.beginPath();
		g.roundRect(646, 36, 92, 92, 10);
		g.fill();
		g.strokeStyle = '#f3d9b0';
		g.lineWidth = 3;
		g.strokeRect(654, 44, 76, 76);
		g.fillStyle = '#f8e6c4';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.font = '700 58px "Songti SC", "Noto Serif KR", "Apple SD Gothic Neo", serif';
		g.fillText(seal.seal, 692, 84);
		g.font = '600 19px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';
		g.fillStyle = '#e0a79c';
		g.fillText(seal.en.toUpperCase(), 692, 150);
		g.textAlign = 'left';
	}
	g.textBaseline = 'alphabetic';
	g.fillStyle = '#ecd08a';
	fitText(g, ex.ko, 62, 92, room, 66, (px) => `700 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`);
	g.fillStyle = '#e8e2d4';
	fitText(g, ex.en, 62, 144, room, 38, (px) => `500 ${px}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`);
	g.fillStyle = '#c2bbac';
	fitText(g, `${nation.en} · ${ex.date}`, 62, 192, room, 28, (px) => `400 ${px}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	tex.userData.owned = true;
	return tex;
}

/**
 * One stand: a white marble pedestal, a cushion of the nation's silk on its top, the mount its piece
 * needs, and a brass caption plate on its front. Returns where the piece's origin sits.
 */
function buildStand(ex: ExhibitSpec, m: StandMats, seal: Seal | null, swordLength: number, fit: THREE.Vector3): { group: THREE.Group; mountY: number } {
	const grp = new THREE.Group();
	const { w, d, h } = standSize(ex.mount, fit);
	const brass = (geo: THREE.BufferGeometry, x: number, y: number, z: number): THREE.Mesh => {
		const mesh = new THREE.Mesh(geo, m.brass);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		grp.add(mesh);
		return mesh;
	};

	const veinAt = (++standCount * 0.3819) % 1;
	const marble = (bw: number, bh: number, bd: number, y: number, r = 0.006): THREE.Mesh => {
		const geo = new RoundedBoxGeometry(bw, bh, bd, 2, Math.min(r, bh * 0.45));
		// the marble tile is two metres across: each block shows its own stretch of it
		const uv = geo.attributes.uv;
		const k = Math.max(bw, bh, bd) / 2;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k + veinAt, uv.getY(i) * k + veinAt * 1.7 + y);
		const mesh = new THREE.Mesh(geo, m.stone);
		mesh.position.y = y + bh / 2;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		grp.add(mesh);
		return mesh;
	};
	if (ex.mount === 'dock') {
		// a slipway in the hall: one low marble floor slab, and on it dark timber cradles across the keel's line,
		// where a ship or a car is set down on its own bottom, as in a boat shed
		marble(w, SLAB, d, 0, 0.01);
		const timber = new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.9 });
		timber.userData.owned = true;
		const n = Math.max(2, Math.round(fit.x / 3.2));
		for (let i = 0; i < n; i++) {
			const x = (i / (n - 1) - 0.5) * fit.x * 0.7;
			const chock = new THREE.Mesh(new THREE.BoxGeometry(0.28, DOCK_LIFT - SLAB, Math.min(d - 0.4, Math.max(0.8, fit.z * 0.55))), timber);
			chock.position.set(x, SLAB + (DOCK_LIFT - SLAB) / 2, 0);
			chock.castShadow = true;
			chock.receiveShadow = true;
			grp.add(chock);
		}
		return { group: grp, mountY: DOCK_LIFT };
	}
	// a low stand is a marble dais; a table is a pedestal: a foot, a shaft, a shadow gap and a cap
	const low = h < 0.5;
	const pad = low ? 0.026 : CUSHION;
	const top = h - pad;
	marble(w + 0.12, SLAB, d + 0.12, 0, 0.008);
	if (low) marble(w + 0.04, top - SLAB, d + 0.04, SLAB, 0.01);
	else {
		const capH = 0.045;
		const gap = 0.012;
		marble(w - 0.05, top - SLAB - capH - gap, d - 0.05, SLAB);
		const neck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.085, gap, d - 0.085), m.core);
		neck.position.y = top - capH - gap / 2;
		grp.add(neck);
		marble(w + 0.02, capH, d + 0.02, top - capH, 0.01);
	}
	if (m.rim) {
		// a border of the nation's colour laid round the edge of the foot, on a thin black frame so the pale nations show
		const bw = 0.05;
		const bh = 0.014;
		const X = w + 0.12;
		const Z = d + 0.12;
		for (const [i, mat, y, height] of [
			[0, m.core, SLAB, 0.006],
			[0.008, m.rim, SLAB + 0.006, bh]
		] as const) {
			for (const [bx, bz, sx, sz] of [
				[0, (Z - bw) / 2, X - 2 * i, bw - 2 * i],
				[0, -(Z - bw) / 2, X - 2 * i, bw - 2 * i],
				[(X - bw) / 2, 0, bw - 2 * i, Z - 2 * bw],
				[-(X - bw) / 2, 0, bw - 2 * i, Z - 2 * bw]
			]) {
				const bar = new THREE.Mesh(new THREE.BoxGeometry(sx, height, sz), mat);
				bar.position.set(bx, y + height / 2, bz);
				bar.receiveShadow = true;
				grp.add(bar);
			}
		}
	}
	// the cushion: the only colour on the stand, a pad of the nation's silk with a gold cord round its seam
	const cw = w - (low ? 0.1 : 0.07);
	const cd = d - (low ? 0.1 : 0.07);
	const cushion = new THREE.Mesh(new RoundedBoxGeometry(cw, pad, cd, 4, pad * 0.48), m.silk);
	{
		// plumper in the middle than at the seam, as a stuffed pad is
		const pos = cushion.geometry.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const u = 1 - Math.pow(Math.abs(pos.getX(i)) / (cw / 2), 4);
			const v = 1 - Math.pow(Math.abs(pos.getZ(i)) / (cd / 2), 4);
			if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) + pad * 0.16 * Math.max(0, u) * Math.max(0, v) - pad * 0.16);
		}
		cushion.geometry.computeVertexNormals();
	}
	cushion.position.y = top + pad / 2;
	cushion.castShadow = true;
	cushion.receiveShadow = true;
	grp.add(cushion);
	const cordR = low ? 0.0035 : 0.0045;
	for (const [cx, cz, len, turn] of [
		[0, cd / 2, cw - pad, true],
		[0, -cd / 2, cw - pad, true],
		[cw / 2, 0, cd - pad, false],
		[-cw / 2, 0, cd - pad, false]
	] as const) {
		const cord = new THREE.Mesh(new THREE.CylinderGeometry(cordR, cordR, len, 8), m.trim);
		cord.rotation.set(turn ? 0 : Math.PI / 2, 0, turn ? Math.PI / 2 : 0);
		cord.position.set(cx, top + pad * 0.42, cz);
		grp.add(cord);
	}
	if (!low) {
		// a knot and a short tassel at each corner
		for (const sx of [1, -1])
			for (const sz of [1, -1]) {
				const x = sx * (cw / 2 - pad * 0.3);
				const z = sz * (cd / 2 - pad * 0.3);
				const knot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), m.trim);
				knot.position.set(x, top + pad * 0.42, z);
				grp.add(knot);
				const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.034, 8), m.trim);
				tassel.position.set(x + sx * 0.008, top + pad * 0.42 - 0.02, z + sz * 0.008);
				tassel.rotation.set(sz * 0.5, 0, -sx * 0.5);
				grp.add(tassel);
			}
	}

	const deck = h + 0.001;
	let mountY = deck;
	if (ex.mount === 'crown') {
		// a silk-covered head form: the band rests on its shoulder and the pendants hang clear
		const colH = 0.3;
		const col = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.102, colH, 48), m.silk);
		col.position.y = deck + colH / 2;
		col.castShadow = true;
		col.receiveShadow = true;
		grp.add(col);
		const dome = new THREE.Mesh(new THREE.SphereGeometry(0.082, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.silk);
		dome.scale.y = 0.42;
		dome.position.y = deck + colH;
		grp.add(dome);
		brass(new THREE.CylinderGeometry(0.108, 0.112, 0.01, 48), 0, deck + 0.005, 0);
		mountY = deck + colH;
	} else if (ex.mount === 'cap') {
		const riserH = 0.14;
		const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, riserH, 40), m.silk);
		riser.position.y = deck + riserH / 2;
		riser.castShadow = true;
		grp.add(riser);
		const dome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.silk);
		dome.scale.y = 0.7;
		dome.position.y = deck + riserH;
		grp.add(dome);
		brass(new THREE.CylinderGeometry(0.094, 0.098, 0.01, 40), 0, deck + 0.005, 0);
		mountY = deck + riserH;
	} else if (ex.mount === 'helm') {
		const postH = 0.3;
		brass(new THREE.CylinderGeometry(0.07, 0.08, 0.012, 28), 0, deck + 0.006, 0);
		brass(new THREE.CylinderGeometry(0.01, 0.013, postH, 16), 0, deck + postH / 2, 0);
		const pad = new THREE.Mesh(new THREE.SphereGeometry(0.074, 24, 14), m.silk);
		pad.scale.set(1, 0.72, 1);
		pad.position.y = deck + postH;
		grp.add(pad);
		mountY = deck + postH - 0.03;
	} else if (ex.mount === 'sword') {
		// two forked posts under the blade, set a quarter of its length either side of the middle
		const rest = ex.rest ?? SWORD_REST;
		const off = swordLength * 0.24;
		for (const s of [-1, 1]) {
			const cx = s * off * Math.cos(SWORD_TILT);
			const cy = deck + rest + s * off * Math.sin(SWORD_TILT) - 0.016;
			brass(new THREE.CylinderGeometry(0.03, 0.036, 0.01, 18), cx, deck + 0.005, 0);
			brass(new THREE.CylinderGeometry(0.006, 0.008, cy - deck - 0.016, 12), cx, deck + (cy - deck - 0.016) / 2, 0);
			const fork = brass(new THREE.TorusGeometry(0.017, 0.0038, 8, 18, Math.PI), cx, cy, 0);
			fork.rotation.z = Math.PI + SWORD_TILT;
		}
		mountY = deck + rest;
	} else if (ex.mount === 'blade') {
		// the sword stands point down in a slotted brass foot, its hilt up at eye level, held by a fork
		// on a post behind it; the scabbard stands in the same foot beside it
		const forkY = deck + BLADE_FOOT + swordLength * 0.62;
		const foot = brass(new THREE.BoxGeometry(Math.min(w - 0.06, 0.34), BLADE_FOOT, 0.05), 0, deck + BLADE_FOOT / 2, 0);
		foot.receiveShadow = true;
		brass(new THREE.CylinderGeometry(0.008, 0.01, forkY - deck, 12), 0, deck + (forkY - deck) / 2, -0.07);
		brass(new THREE.CylinderGeometry(0.032, 0.038, 0.01, 20), 0, deck + 0.005, -0.07);
		const bar = brass(new THREE.CylinderGeometry(0.0045, 0.0045, Math.min(w - 0.1, 0.28), 10), 0, forkY, -0.07);
		bar.rotation.z = Math.PI / 2;
		for (const x of [-0.07, 0.07]) {
			const arm = brass(new THREE.CylinderGeometry(0.004, 0.004, 0.058, 10), x, forkY, -0.041);
			arm.rotation.x = Math.PI / 2;
			const fork = brass(new THREE.TorusGeometry(0.016, 0.0032, 8, 18, Math.PI), x, forkY, -0.012);
			fork.rotation.x = Math.PI / 2;
		}
		mountY = deck;
	} else if (ex.mount === 'bow') {
		// two forked posts under the limbs; the string hangs level below them
		const top = deck + JUMONG_BOW.seat + JUMONG_BOW.restY - 0.026;
		for (const s of [-1, 1]) {
			const cx = s * JUMONG_BOW.restX;
			brass(new THREE.CylinderGeometry(0.03, 0.036, 0.01, 18), cx, deck + 0.005, -0.03);
			brass(new THREE.CylinderGeometry(0.006, 0.008, top - deck, 12), cx, deck + (top - deck) / 2, -0.03);
			const arm = brass(new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 10), cx, top, -0.014);
			arm.rotation.x = Math.PI / 2;
			const fork = brass(new THREE.TorusGeometry(0.016, 0.0036, 8, 18, Math.PI), cx, top + 0.014, 0);
			fork.rotation.z = Math.PI;
			fork.rotation.y = Math.PI / 2;
		}
		mountY = deck + JUMONG_BOW.seat;
	} else if (ex.mount === 'bell') {
		brass(new THREE.CylinderGeometry(0.05, 0.058, 0.01, 24), 0, deck + 0.005, -0.014);
		brass(new THREE.CylinderGeometry(0.0055, 0.007, 0.11, 12), 0, deck + 0.055, -0.014);
		mountY = deck;
	} else if (ex.mount === 'easel') {
		// no board: the piece stands upright on a slim brass rail with a lip, steadied by one post and a clip behind it
		const railW = Math.max(0.05, fit.x * 0.62);
		const railY = deck + EASEL_FOOT;
		const backZ = -fit.z / 2 - 0.007;
		const rail = brass(new THREE.BoxGeometry(railW, 0.004, fit.z + 0.014), 0, railY - 0.002, 0);
		rail.receiveShadow = true;
		brass(new THREE.BoxGeometry(railW, 0.007, 0.0026), 0, railY + 0.0015, fit.z / 2 + 0.0058);
		brass(new THREE.CylinderGeometry(0.0042, 0.0052, EASEL_FOOT + fit.y * 0.58, 12), 0, deck + (EASEL_FOOT + fit.y * 0.58) / 2, backZ);
		brass(new THREE.CylinderGeometry(0.036, 0.042, 0.01, 24), 0, deck + 0.005, backZ);
		for (const sx of [1, -1]) {
			// two short arms from the post hold the edge of the piece
			const arm = brass(new THREE.CylinderGeometry(0.0022, 0.0022, Math.min(0.05, fit.x * 0.3), 8), (sx * Math.min(0.05, fit.x * 0.3)) / 2, railY + fit.y * 0.56, backZ);
			arm.rotation.z = Math.PI / 2;
		}
		mountY = deck;
	} else if (ex.mount === 'vessel') {
		// a low brass plinth a little wider than the foot
		const r = THREE.MathUtils.clamp(Math.max(fit.x, fit.z) * 0.36 + 0.03, 0.07, 0.16);
		brass(new THREE.CylinderGeometry(r, r + 0.008, 0.014, 48), 0, deck + 0.007, 0);
		mountY = deck + 0.014;
	} else if (ex.mount === 'hang') {
		// a small gallows: the rings hang free on two pegs
		const pegY = deck + HANG_H - 0.0146;
		brass(new THREE.CylinderGeometry(0.05, 0.058, 0.01, 24), 0, deck + 0.005, -0.04);
		brass(new THREE.CylinderGeometry(0.0055, 0.007, HANG_H + 0.01, 12), 0, deck + (HANG_H + 0.01) / 2, -0.04);
		const bar = brass(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 10), 0, pegY, -0.04);
		bar.rotation.z = Math.PI / 2;
		for (const sx of [1, -1]) {
			const peg = brass(new THREE.CylinderGeometry(0.0016, 0.0016, 0.052, 8), sx * 0.034, pegY, -0.014);
			peg.rotation.x = Math.PI / 2;
			brass(new THREE.SphereGeometry(0.0026, 10, 8), sx * 0.034, pegY, 0.012);
		}
		mountY = deck + HANG_H;
	} else if (ex.mount === 'rack') {
		// the rack is the piece's own furniture; the table only carries it
		mountY = deck;
	} else if (ex.mount === 'mannequin') {
		// a low dais with a brass floor plate under the figure's post
		brass(new THREE.CylinderGeometry(0.21, 0.22, 0.012, 56), 0, deck + 0.006, 0);
		mountY = deck + 0.012;
	} else if (ex.mount === 'floor') {
		// a thing that stands on the ground on its own foot: the dais only carries it
		mountY = deck;
	} else {
		// a floor cup for the butt and a back post with two ring clamps for the shaft
		brass(new THREE.CylinderGeometry(0.034, 0.042, 0.03, 24), 0, deck + 0.015, 0);
		brass(new THREE.CylinderGeometry(0.011, 0.014, 1.2, 14), 0, deck + 0.6, -0.075);
		brass(new THREE.CylinderGeometry(0.05, 0.06, 0.012, 20), 0, deck + 0.006, -0.075);
		for (const y of [0.55, 1.16]) {
			const clamp = brass(new THREE.TorusGeometry(0.0205, 0.0042, 8, 20), 0, deck + y, 0);
			clamp.rotation.x = Math.PI / 2;
			const arm = brass(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 10), 0, deck + y, -0.045);
			arm.rotation.x = Math.PI / 2;
		}
		mountY = deck + 0.012;
	}

	// the caption plate: brass, set into the marble on the front of the pedestal; on a low dais it stands
	// on the foot in front of it, leaning back, where it is read standing
	const plateW = low ? Math.min(0.6, w * 0.74) : Math.min(0.46, w * 0.8);
	const plateH = (plateW * 232) / 768;
	const plate = new THREE.Group();
	if (low) {
		plate.position.set(0, SLAB + plateH / 2 + 0.006, d / 2 + 0.042);
		plate.rotation.x = -0.1;
	} else {
		plate.position.set(0, h - CUSHION - 0.1 - plateH / 2, (d - 0.05) / 2 + 0.004);
	}
	const back = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.012, plateH + 0.012, 0.006), m.brass);
	back.castShadow = true;
	plate.add(back);
	const faceMat = new THREE.MeshStandardMaterial({ map: plaqueTexture(ex, seal), roughness: 0.42, metalness: 0.25 });
	faceMat.userData.owned = true;
	const face = new THREE.Mesh(new THREE.PlaneGeometry(plateW, plateH), faceMat);
	face.position.z = 0.0036;
	plate.add(face);
	grp.add(plate);

	return { group: grp, mountY };
}

/* ------------------------------------------------------------------ gallery */

const GAP = 0.3;
const GROUP_GAP = 0.56;
/** Between one family and what stands beside it in a row. */
const FAMILY_GAP = 0.5;
/** A family banner's width, and the room it takes at the left of its family. */
const SIGN_W = 0.3;
const SIGN_ROOM = 0.5;

/** What stands together under a sort and is named on a banner of its own: a house under the nation sort, a person under the owner sort. */
const clanOf = (ex: ExhibitSpec, sort: GallerySort): string => (sort === 'nation' ? (ex.family ?? '') : sort === 'owner' ? (ex.owner ?? '') : '');
/** How many must stand together before they get a banner: a house of two, a person even with one thing. */
const clanMin = (sort: GallerySort): number => (sort === 'owner' ? 1 : 2);

/** Runs of one clan standing side by side: the index of each run's first unit and its length (0 for no clan). */
function familyRuns(units: { ex: ExhibitSpec }[], sort: GallerySort): [number, number][] {
	const out: [number, number][] = [];
	let i = 0;
	while (i < units.length) {
		const f = clanOf(units[i].ex, sort);
		let j = i;
		while (f && j + 1 < units.length && clanOf(units[j + 1].ex, sort) === f && units[j + 1].ex.nation === units[i].ex.nation) j++;
		out.push([i, f ? j - i + 1 : 0]);
		i = j + 1;
	}
	return out;
}
/** The outline of a union of rectangles [x0, z0, x1, z1], as straight runs [x1, z1, x2, z2]: a house drawn round its people. */
function outlineOf(rects: [number, number, number, number][]): [number, number, number, number][] {
	const R = (n: number) => Math.round(n * 1000) / 1000;
	const xs = [...new Set(rects.flatMap((r) => [R(r[0]), R(r[2])]))].sort((a, b) => a - b);
	const zs = [...new Set(rects.flatMap((r) => [R(r[1]), R(r[3])]))].sort((a, b) => a - b);
	const nx = xs.length - 1;
	const nz = zs.length - 1;
	if (nx < 1 || nz < 1) return [];
	const cover = Array.from({ length: nx }, (_, i) =>
		Array.from({ length: nz }, (_, j) => {
			const cx = (xs[i] + xs[i + 1]) / 2;
			const cz = (zs[j] + zs[j + 1]) / 2;
			return rects.some((r) => cx > r[0] && cx < r[2] && cz > r[1] && cz < r[3]);
		})
	);
	const on = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && cover[i][j];
	const out: [number, number, number, number][] = [];
	// the edges where a cell inside meets one outside, joined into runs
	for (let i = 0; i <= nx; i++) {
		let run = -1;
		for (let j = 0; j <= nz; j++) {
			const edge = j < nz && on(i - 1, j) !== on(i, j);
			if (edge && run < 0) run = j;
			if (!edge && run >= 0) {
				out.push([xs[i], zs[run], xs[i], zs[j]]);
				run = -1;
			}
		}
	}
	for (let j = 0; j <= nz; j++) {
		let run = -1;
		for (let i = 0; i <= nx; i++) {
			const edge = i < nx && on(i, j - 1) !== on(i, j);
			if (edge && run < 0) run = i;
			if (!edge && run >= 0) {
				out.push([xs[run], zs[j], xs[i], zs[j]]);
				run = -1;
			}
		}
	}
	return out;
}
/** Between a corner of a row (a `group`) and what stands beside it. */
const CORNER_GAP = 1.2;
/** Seconds a stand takes to glide to a new place. */
const GLIDE = 1.25;
/** How far a picked piece rises off its mount, metres. */
const LIFT = 0.085;
/** Where a stand waits, under the floor, while the hall hides it. */
const SUNK = -4.5;

type Unit = {
	ex: ExhibitSpec;
	group: THREE.Group;
	pivot: THREE.Group;
	/** The pivot's resting place inside the unit, and the piece's size. */
	home: THREE.Vector3;
	size: THREE.Vector3;
	width: number;
	/** Its place in the rows under the current sort. */
	slot: THREE.Vector3;
	from: THREE.Vector3;
	to: THREE.Vector3;
	t: number;
	delay: number;
	lift: number;
	spin: number;
	/** How far it rises when picked. */
	rise: number;
	/** Sunk under the floor while the hall shows only its one-of-a-kind pieces. */
	gone: boolean;
	/** What hangs from the pivot: the piece as made, and its posed twin once built. */
	holder: THREE.Group;
	piece: THREE.Group;
	posed?: THREE.Group;
	/** As built at its own height: the mount's top, the centre and size, and the click box's height. */
	base: number;
	home0: THREE.Vector3;
	size0: THREE.Vector3;
	top0: number;
	proxy: THREE.Mesh;
	/** A sword's scabbard, and where it and the sword stand when it is beside the sword and when it is on it. */
	sheath?: { group: THREE.Group; drawn: { blade: THREE.Vector3; sheath: THREE.Vector3 }; put: THREE.Vector3 };
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function buildHall(cfg: HallSpec, _opts: BuildOptions): SiteBuild {
	const EXHIBITS = cfg.exhibits;
	const CATEGORIES = cfg.categories;
	const CATEGORY_ORDER = Object.keys(CATEGORIES);
	const pitch = cfg.pitch ?? 1.7;
	const step = cfg.step ?? 0.18;
	const hallW = cfg.width ?? 12.6;
	/** The sorts the hall offers: its own, and one by tier and by owner where it names them. */
	const sorts: GallerySort[] = [...(cfg.sorts ?? (cfg.genderRows ? (['category', 'nation', 'kind', 'gender'] as GallerySort[]) : (['category', 'nation', 'kind'] as GallerySort[]))), ...(cfg.tiers ? (['tier'] as GallerySort[]) : []), ...(cfg.owners ? (['owner'] as GallerySort[]) : []), ...(cfg.tiers ? (['truth'] as GallerySort[]) : []), ...(cfg.casts?.length ? (['group'] as GallerySort[]) : []), ...(cfg.kin ? (['clan'] as GallerySort[]) : [])];
	/** The sort by truth: what was dug up or written down, what is real but was given its owner by the chronicle, and what the chronicle made. */
	const TRUTH: { en: string; ko: string; floor: string; status: LabelStatus[] }[] = [
		{ en: 'Record · dug up, standing or written down', ko: '기록 · 출토·현존·문헌', floor: '#2c3a33', status: ['excavated', 'standing', 'recorded', 'survey'] },
		{ en: 'Real kind, owner by the chronicle', ko: '실재한 종류 · 주인은 이야기가 정함', floor: '#33302a', status: ['placed'] },
		{ en: 'Invention · the chronicle’s own', ko: '창작 · 이 연대기의 것', floor: '#3a2a35', status: ['fictional'] }
	];
	const tierOf = (ex: ExhibitSpec): Tier => ex.tier ?? 'object';
	/** One of a kind: in a hall of tiers, a relic or a person's own item; elsewhere as the piece says. */
	const isUnique = (ex: ExhibitSpec): boolean => (cfg.tiers ? tierOf(ex) !== 'object' : !!ex.unique);
	const sealOf = (ex: ExhibitSpec): Seal | null => {
		if (cfg.tiers) {
			const t = cfg.tiers[tierOf(ex)];
			return t.seal ? { seal: t.seal, en: t.one, color: tierOf(ex) === 'relic' ? '#b3261a' : '#1f3f7a' } : null;
		}
		return ex.unique ? { seal: cfg.marks.unique.seal, en: cfg.marks.unique.en, color: '#b3261a' } : null;
	};

	// the building stands on a pale stone plaza in a lawn; its own floor covers the plaza inside
	const river = cfg.river;
	/** No building: the river, or the open lawn. */
	const outdoor = !!river || !!cfg.open;
	/** How far inside the river's banks a point is, metres (negative on land). */
	const inRiver = (z: number) => (river ? Math.min(z - river.back, river.front - z) : -1);
	const g = river
		? {
				// the river's bed falls away from both banks over eight metres; the banks rise gently behind
				height: (x: number, z: number) => {
					const d = inRiver(z);
					if (d < 0) return 0.35 + Math.min(1.6, -d * 0.03) + Math.sin(x * 0.07) * Math.sin(z * 0.05) * 0.25;
					return 0.35 - 3.2 * THREE.MathUtils.smoothstep(d, 0, 9);
				},
				color: (x: number, z: number) => {
					const d = inRiver(z);
					if (d > -1.2) return d > 4 ? '#5a5a48' : '#9a8a68';
					if (d > -3) return '#b9a77d';
					return (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? '#7c9a58' : '#78965a';
				},
				cover: () => 0
			}
		: {
				height: () => 0,
				color: (x: number, z: number) => (!cfg.open && Math.abs(x) < 10 && z > 6 && z < 42 ? '#d9d6cf' : (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? '#7c9a58' : '#78965a'),
				cover: () => 0
			};

	// an open field of whole sites runs to the horizon: a wide, coarse lawn
	const s = startSite(cfg.id, g, {
		near: cfg.open ? { minX: -520, maxX: 520, minZ: -2400, maxZ: 260 } : { minX: -44, maxX: 44, minZ: -90, maxZ: 40 },
		cell: cfg.open ? 10 : 2,
		far: cfg.open ? 3600 : 160,
		farCell: cfg.open ? 60 : 8,
		center: [0, -3.4],
		seed: 3
	});

	const kit = surfaceKit();
	const mats = relicMaterials(crownMaterials(kit), kit);

	const silkByNation = {} as Record<Nation, THREE.MeshPhysicalMaterial>;
	for (const key of NATION_ORDER) {
		const spec = NATIONS[key];
		// white and black silk carry less dye: a little glossier, and the black keeps a cool sheen
		silkByNation[key] = silkMaterial(kit, spec.silk, spec.sheen, { roughness: key === 'samhan' ? 0.52 : 0.6, backed: true });
	}
	const stand: Omit<StandMats, 'silk'> = {
		trim: metalMaterial(kit, { color: '#f0c670', roughness: 0.42, bump: 0.3 }),
		brass: metalMaterial(kit, { color: '#d9b572', roughness: 0.34, bump: 0.08 }),
		stone: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: marbleTexture(), roughness: 0.3, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.7 }),
		core: new THREE.MeshStandardMaterial({ color: '#101012', roughness: 0.95, metalness: 0 })
	};
	stand.stone.userData.owned = true;
	stand.core.userData.owned = true;
	/** One bright border per nation, for the pieces tied to it. */
	const rimByNation: Partial<Record<Nation, THREE.MeshStandardMaterial>> = {};
	const rimFor = (n: Nation): THREE.MeshStandardMaterial => {
		let rim = rimByNation[n];
		if (!rim) {
			const color = new THREE.Color(nationColor(n));
			rim = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.45, metalness: 0.1 });
			rim.userData.owned = true;
			rimByNation[n] = rim;
		}
		return rim;
	};

	const group = new THREE.Group();
	group.name = cfg.id;

	// A soft gallery key and a cool rim over the studio reflections; the picked piece gets its own spot
	const fill = new THREE.DirectionalLight('#fff3e2', 0.55);
	fill.position.set(6, 10, 11);
	group.add(fill);
	const rim = new THREE.DirectionalLight('#dfe9f8', 0.4);
	rim.position.set(-8, 7, -10);
	group.add(rim);
	const spot = new THREE.SpotLight('#fff0d8', 0, 7, 0.34, 0.7, 1.6);
	spot.position.set(0, 4, 4);
	group.add(spot, spot.target);

	// The veil: a sheet over the whole frame, drawn after the hall and before the picked piece, so
	// everything but that piece dims. It sits in the opaque list (custom blending keeps it see-through)
	// and the piece's meshes are ordered after it; no material is touched, so nothing recompiles.
	const LIT_ORDER = VEIL_ORDER + 1;
	const veilMat = new THREE.ShaderMaterial({
		uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color('#0c0b0a') } },
		vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
		fragmentShader: 'uniform float uA; uniform vec3 uC; void main() { gl_FragColor = vec4(uC, uA); }',
		depthTest: false,
		depthWrite: false,
		blending: THREE.CustomBlending,
		blendSrc: THREE.SrcAlphaFactor,
		blendDst: THREE.OneMinusSrcAlphaFactor,
		toneMapped: false
	});
	veilMat.userData.owned = true;
	const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat);
	veil.frustumCulled = false;
	veil.renderOrder = VEIL_ORDER;
	veil.visible = false;
	veil.userData.noAO = true;
	veil.raycast = () => {};
	group.add(veil);
	/** 0 open hall, 1 the piece alone in the light. */
	let veilK = 0;
	// the veil blends in linear light, before tone mapping, over a hall lit bright enough to sit in the
	// tone curve's shoulder: it has to take most of the light away to read as a dim
	const VEIL_DARK = 0.93;
	/** The render order each mesh of the lit piece had before, to give back when it is set down. */
	const litOrder = new Map<THREE.Object3D, number>();
	function setLit(u: Unit, on: boolean): void {
		if (!on) {
			for (const [o, order] of litOrder) o.renderOrder = order;
			litOrder.clear();
			return;
		}
		u.group.traverse((o) => {
			if (!(o as THREE.Mesh).isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine) return;
			if (!litOrder.has(o)) litOrder.set(o, o.renderOrder);
			o.renderOrder = LIT_ORDER + o.renderOrder;
		});
	}

	/* ------------------------------------------------------------ units */

	const units: Unit[] = [];
	const allUnits = units;
	const proxies: THREE.Mesh[] = [];
	const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
	proxyMat.userData.owned = true;
	const bounds = new THREE.Box3();

	function addUnit(ex: ExhibitSpec): Unit {
		const piece = ex.make(mats);
		let sheath: Unit['sheath'];
		// a figure comes from its maker already at its own height (`fitHeight` counts on that); anything else is sized here
		if (ex.height) piece.scale.multiplyScalar(ex.scale ?? 1);
		else piece.scale.setScalar(ex.scale ?? 1);

		// a sword lies along its cradles, centred on its own length
		let swordLength = 0;
		if (ex.mount === 'sword') {
			const local = bounds.setFromObject(piece);
			swordLength = local.max.y - local.min.y;
			const mid = (local.max.y + local.min.y) / 2;
			piece.rotation.z = SWORD_TILT - Math.PI / 2;
			piece.position.set(-mid * Math.cos(SWORD_TILT), -mid * Math.sin(SWORD_TILT), 0);
		} else if (ex.mount === 'blade') {
			// it stands point down in the foot, hilt up; its scabbard stands beside it, to its right, in the same foot
			piece.rotation.z = Math.PI;
			const own = bounds.setFromObject(piece);
			swordLength = own.max.y - own.min.y;
			const at = new THREE.Vector3(-(own.min.x + own.max.x) / 2, BLADE_FOOT - own.min.y, -(own.min.z + own.max.z) / 2);
			piece.position.copy(at);
			if (ex.sheath) {
				const group = ex.sheath(mats);
				group.scale.copy(piece.scale);
				group.rotation.z = Math.PI;
				group.position.copy(at);
				const pb = bounds.setFromObject(piece).clone();
				const sb = bounds.setFromObject(group);
				const gap = pb.max.x - sb.min.x + 0.03;
				const lift = BLADE_FOOT - sb.min.y;
				const blade = at.clone().add(new THREE.Vector3(-gap / 2, 0, 0));
				const beside = new THREE.Vector3(at.x + gap / 2, at.y + lift, at.z);
				sheath = { group, drawn: { blade, sheath: beside }, put: at.clone() };
				piece.position.copy(blade);
				group.position.copy(beside);
			}
		}

		// a flat piece stands upright on its rail: centred, its foot on the brass
		const fit = bounds.setFromObject(piece).getSize(new THREE.Vector3());
		if (ex.mount === 'easel') piece.position.set(-(bounds.min.x + bounds.max.x) / 2, EASEL_FOOT - bounds.min.y, -(bounds.min.z + bounds.max.z) / 2);

		const unit = new THREE.Group();
		unit.name = `exhibit-${ex.id}`;
		// on a river a ship has no stand: its waterline sits on the water, which lies WATER_DROP under the row
		const { group: standGroup, mountY } =
			river && ex.mount === 'dock' ? { group: new THREE.Group(), mountY: -WATER_DROP } : ex.mount === 'ground' ? { group: new THREE.Group(), mountY: 0 } : buildStand(ex, { ...stand, silk: silkByNation[ex.nation], rim: ex.tie ? rimFor(ex.tie) : undefined }, sealOf(ex), swordLength, fit);
		unit.add(standGroup);

		// the piece hangs from a pivot at its own centre, so it can lift and turn in place
		const holder = new THREE.Group();
		holder.position.y = mountY + (ex.seat ?? 0);
		holder.add(piece);
		if (sheath) holder.add(sheath.group);
		holder.updateMatrixWorld(true);
		const pBox = new THREE.Box3().setFromObject(holder);
		const home = pBox.getCenter(new THREE.Vector3());
		const size = pBox.getSize(new THREE.Vector3());
		const pivot = new THREE.Group();
		pivot.rotation.order = 'YXZ';
		pivot.position.copy(home);
		holder.position.sub(home);
		pivot.add(holder);
		unit.add(pivot);

		const { w, d } = standSize(ex.mount, fit);
		const top = pBox.max.y + 0.04;
		// what rides high in the air is picked where it flies, not by the empty air under it
		const bottom = (ex.seat ?? 0) > 3 ? Math.max(0, pBox.min.y - 0.1) : 0;
		const proxy = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, size.x) + 0.06, top - bottom, Math.max(d, size.z) + 0.06), proxyMat);
		proxy.position.y = (top + bottom) / 2;
		proxy.userData.exhibit = ex.id;
		unit.add(proxy);
		// a mannequin beside its owner's things is there to be seen, not picked
		if (!ex.figure) proxies.push(proxy);
		// a god's fire, lightning or weather, added after the stand and the click box were fitted to the figure
		addGodEffects(ex.id, piece);

		group.add(unit);
		const base = mountY + (ex.seat ?? 0);
		const made: Unit = { ex, group: unit, pivot, home, size, width: w, slot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, delay: 0, lift: 0, spin: 0, rise: ex.mount === 'ground' ? 0 : LIFT, gone: false, holder, piece, base, home0: home.clone(), size0: size.clone(), top0: top, proxy, sheath };
		units.push(made);
		return made;
	}
	EXHIBITS.forEach(addUnit);

	/**
	 * Stand a figure at its own height or at the height everyone shares. The piece is made at its own;
	 * the hall shrinks or grows it about its feet, then centres the pivot, the click box and the framing
	 * on what now stands.
	 */
	function fitHeight(u: Unit, own: boolean): void {
		const h = u.ex.height;
		if (!h) return;
		const k = own ? 1 : h.even / h.true;
		u.holder.scale.setScalar(k);
		u.home.set(u.home0.x * k, u.base + (u.home0.y - u.base) * k, u.home0.z * k);
		u.size.copy(u.size0).multiplyScalar(k);
		u.pivot.position.copy(u.home);
		u.holder.position.set(-u.home.x, u.base - u.home.y, -u.home.z);
		const top = u.base + (u.top0 - 0.04 - u.base) * k + 0.04;
		u.proxy.scale.set(1, top / u.top0, 1);
		u.proxy.position.y = top / 2;
	}
	/** Every figure at its own height, or all alike. */
	let heights = false;
	for (const u of units) fitHeight(u, heights);

	/* ------------------------------------------------------------ rows */

	const nationRank = (n: Nation) => NATION_ORDER.indexOf(n);
	const categoryRank = (c: string) => CATEGORY_ORDER.indexOf(c);
	/** Within a nation, who stands first: ranked pieces in their order, then the rest as listed. */
	const rankOf = (u: Unit) => u.ex.rank ?? 1e6;

	type Row = { en: string; ko: string; sign?: { en: string; ko: string }; floor?: string; units: Unit[] };
	type Titled = Pick<Row, 'en' | 'ko' | 'sign' | 'units'>;
	/** Every sort fills the same terraces; one with fewer groups leaves the back rows empty. */
	const pad = (rows: Row[]): Row[] => {
		while (rows.length < rowCount) rows.push({ en: '', ko: '', units: [] });
		return rows;
	};
	/** A row too long for its terrace carries on along the next one, under the same name. */
	function wrap(rows: Row[], next: GallerySort): Row[] {
		const max = hallW - 1.3;
		const out: Row[] = [];
		for (const row of rows) {
			const gaps = gapsOf(row, next);
			let cur: Unit[] = [];
			let w = 0;
			let part = 1;
			const push = () => {
				out.push({ ...row, en: part > 1 ? `${row.en} · ${part}` : row.en, ko: part > 1 ? `${row.ko} · ${part}` : row.ko, units: cur });
				part++;
				cur = [];
				w = 0;
			};
			row.units.forEach((u, i) => {
				const gap = cur.length ? gaps[i] : 0;
				if (cur.length && w + gap + u.width > max) push();
				w += (cur.length ? gaps[i] : 0) + u.width;
				cur.push(u);
			});
			if (cur.length || !row.units.length) push();
		}
		return out;
	}
	function rowsFor(sort: GallerySort): Row[] {
		return pad(layout === 'stairs' ? wrap(groupsFor(sort), sort) : groupsFor(sort));
	}
	/** Only the one-of-a-kind pieces (named people, single relics) stand while this is on. */
	let only = cfg.start?.only ?? false;
	/** Under the sort by group: the groups the visitor chose to see whole. None means every group, the largest first. */
	let picked: string[] = [];
	/** How many generations down from the eldest each of these stands: a child below its parents, a wife or husband level with the other. */
	function kinGen(ids: string[]): Map<string, number> {
		const kin = cfg.kin!;
		const here = new Set(ids);
		const gen = new Map(ids.map((id) => [id, 0]));
		for (let pass = 0; pass < 24; pass++) {
			let moved = false;
			const lift = (id: string, to: number) => {
				if (to > gen.get(id)!) {
					gen.set(id, to);
					moved = true;
				}
			};
			for (const id of ids) for (const parent of kin.parents[id] ?? []) if (here.has(parent)) lift(id, gen.get(parent)! + 1);
			for (const [young, elder] of [...(kin.fosters ?? []), ...(kin.far ?? [])]) if (here.has(young) && here.has(elder)) lift(young, gen.get(elder)! + 1);
			for (const [a, b] of [...kin.spouses, ...kin.siblings, ...(kin.steps ?? [])]) {
				if (!here.has(a) || !here.has(b)) continue;
				const g = Math.max(gen.get(a)!, gen.get(b)!);
				lift(a, g);
				lift(b, g);
			}
			// one with no parent here stands one step above their eldest child, not at the head of the whole tree
			const young = new Map<string, number>();
			const under = (elder: string, child: string) => young.set(elder, Math.min(young.get(elder) ?? Infinity, gen.get(child)!));
			for (const id of ids) for (const parent of kin.parents[id] ?? []) if (here.has(parent)) under(parent, id);
			for (const [child, elder] of [...(kin.fosters ?? []), ...(kin.far ?? [])]) if (here.has(child) && here.has(elder)) under(elder, child);
			for (const [elder, g] of young) if (!(kin.parents[elder] ?? []).some((p) => here.has(p))) lift(elder, g - 1);
			if (!moved) break;
		}
		return gen;
	}
	function groupsFor(sort: GallerySort): Row[] {
		// the owners' mannequins stand only under the person sort
		const units = allUnits.filter((u) => (u.ex.figure ? sort === 'owner' && !(layout === 'stairs' && figuresOff.has(u)) : !only || isUnique(u.ex)));
		if (sort === 'truth') {
			return TRUTH.map((t) => ({
				en: t.en,
				ko: t.ko,
				floor: t.floor,
				units: units.filter((u) => t.status.includes(u.ex.status)).sort((a, b) => categoryRank(a.ex.category) - categoryRank(b.ex.category) || nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
		}
		if (sort === 'group' && cfg.casts) {
			// each group the wiki names stands together; one who is in several stands with the first that asks, so the visitor picks which to see whole
			const by = new Map(units.map((u) => [u.ex.id, u]));
			const want = picked.length ? picked.map((id) => cfg.casts!.find((g) => g.id === id)).filter((g) => !!g) : cfg.casts;
			const taken = new Set<Unit>();
			const out: Row[] = [];
			for (const g of want) {
				const mine = g!.members.map((id) => by.get(id)).filter((u): u is Unit => !!u && !taken.has(u));
				if (mine.length < (picked.length ? 1 : 2)) continue;
				for (const u of mine) taken.add(u);
				out.push({ en: g!.en, ko: g!.ko, units: mine });
				if (rowCount && out.length >= rowCount) break;
			}
			return out;
		}
		if (sort === 'clan' && cfg.kin) {
			// everyone tied by birth or marriage is one family; who has no kin in the hall sits this out
			const kin = cfg.kin;
			const houses = cfg.families ?? {};
			/** The largest house a house is part of: Buyeo is of Go, and Go of Haemosu. */
			const topOf = (key?: string): string => {
				let k = key;
				for (let i = 0; i < 8 && k && houses[k]?.in; i++) k = houses[k].in;
				return k && houses[k] ? k : '';
			};
			const by = new Map(units.map((u) => [u.ex.id, u]));
			const head = new Map<string, string>();
			const find = (id: string): string => {
				let r = id;
				while (head.get(r) !== r) r = head.get(r)!;
				head.set(id, r);
				return r;
			};
			const tie = (a: string, b: string) => {
				if (!by.has(a) || !by.has(b)) return;
				for (const id of [a, b]) if (!head.has(id)) head.set(id, id);
				head.set(find(a), find(b));
			};
			for (const [child, ps] of Object.entries(kin.parents)) for (const parent of ps) tie(child, parent);
			for (const [a, b] of [...kin.spouses, ...kin.siblings, ...(kin.fosters ?? []), ...(kin.steps ?? []), ...(kin.far ?? [])]) tie(a, b);
			// a house that has houses inside it stands as one tree, whether or not the wiki ties every one of its people by kin
			const people = new Set(kin.people ?? units.map((u) => u.ex.id));
			const roots = new Set(Object.values(houses).map((h) => topOf(h.in)).filter(Boolean));
			const first = new Map<string, string>();
			for (const u of units) {
				const t = topOf(u.ex.family);
				if (!t || !roots.has(t) || !people.has(u.ex.id)) continue;
				if (!first.has(t)) first.set(t, u.ex.id);
				else tie(u.ex.id, first.get(t)!);
			}
			const fams = new Map<string, Unit[]>();
			for (const u of units) {
				if (!head.has(u.ex.id)) continue;
				const k = find(u.ex.id);
				fams.set(k, [...(fams.get(k) ?? []), u]);
			}
			const made: { row: Row; at: number; size: number }[] = [];
			for (const list of [...fams.values()].filter((l) => l.length >= 2)) {
				const gen = kinGen(list.map((u) => u.ex.id));
				list.sort((a, b) => gen.get(a.ex.id)! - gen.get(b.ex.id)! || allUnits.indexOf(a) - allUnits.indexOf(b));
				// a tree is named for the largest houses in it, the largest first; one with no named house, for its eldest
				const count = new Map<string, number>();
				for (const u of list) {
					const t = topOf(u.ex.family);
					if (t) count.set(t, (count.get(t) ?? 0) + 1);
				}
				const ranked = [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
				const named = ranked.map(([k]) => houses[k]);
				const eldest = { en: list[0].ex.en.split(/[,(]| of the /)[0].trim().replace(/^The /, 'the '), ko: list[0].ex.ko.split(/[\s(,]/)[0] };
				// kindred houses stand side by side; trees of no house (the gods') stand first, houses the hall does not place last
				const order = cfg.clanOrder ?? [];
				const at = ranked.length ? (order.indexOf(ranked[0][0]) >= 0 ? order.indexOf(ranked[0][0]) : order.length) : list.every((u) => u.ex.nation === 'myth') ? -1 : order.length;
				made.push({
					at,
					size: list.length,
					row: {
						en: named.length ? named.map((h) => h.en).join(' · ') : `House of ${eldest.en}`,
						ko: named.length ? named.map((h) => h.ko).join('·') : `${eldest.ko} 일가`,
						sign: named.length ? named[0] : { en: eldest.en.replace(/^the /, ''), ko: `${eldest.ko} 일가` },
						units: list
					}
				});
			}
			made.sort((a, b) => a.at - b.at || b.size - a.size);
			return (rowCount ? made.slice(0, rowCount) : made).map((m) => m.row);
		}
		if (sort === 'category') {
			return CATEGORY_ORDER.map((c) => ({
				...CATEGORIES[c],
				units: units.filter((u) => u.ex.category === c).sort((a, b) => nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
		}
		if (sort === 'kind') {
			return cfg.kindRows.map((row) => ({
				en: row.en,
				ko: row.ko,
				units: units
					.filter((u) => isUnique(u.ex) === row.unique && row.categories.includes(u.ex.category))
					.sort((a, b) => categoryRank(a.ex.category) - categoryRank(b.ex.category) || nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
		}
		if (sort === 'tier' && cfg.tiers) {
			const tiers = cfg.tiers;
			return (['relic', 'item', 'object'] as Tier[]).map((t) => ({
				en: tiers[t].en,
				ko: tiers[t].ko,
				units: units.filter((u) => tierOf(u.ex) === t).sort((a, b) => categoryRank(a.ex.category) - categoryRank(b.ex.category) || nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
		}
		if (sort === 'owner' && cfg.owners) {
			// each person's own things stand together under their name, a nation (or a row of them) to a row; what belongs to no one sits this out
			const who = Object.keys(cfg.owners);
			const seen = new Set<string>();
			const out: Row[] = [];
			for (const spec of cfg.nationRows) {
				const nations = Array.isArray(spec) ? spec : spec.nations;
				const key = nations.join('+');
				if (seen.has(key)) continue;
				seen.add(key);
				const mine = units.filter((u) => u.ex.owner && nations.includes(u.ex.nation));
				const present = nations.filter((n) => mine.some((u) => u.ex.nation === n));
				out.push({
					en: present.map((n) => NATIONS[n].en).join(' · '),
					ko: present.map((n) => NATIONS[n].ko).join(' · '),
					units: mine.sort((a, b) => nationRank(a.ex.nation) - nationRank(b.ex.nation) || who.indexOf(a.ex.owner!) - who.indexOf(b.ex.owner!) || Number(!!b.ex.figure) - Number(!!a.ex.figure) || categoryRank(a.ex.category) - categoryRank(b.ex.category) || rankOf(a) - rankOf(b))
				});
			}
			return out.filter((row) => row.units.length);
		}
		if (sort === 'gender' && cfg.genderRows) {
			return cfg.genderRows.map((row) => ({
				en: row.en,
				ko: row.ko,
				units: units
					.filter((u) => (u.ex.gender ?? 'm') === row.gender && row.categories.includes(u.ex.category))
					.sort((a, b) => categoryRank(a.ex.category) - categoryRank(b.ex.category) || nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
		}
		return cfg.nationRows.map((spec) => {
			const row = Array.isArray(spec) ? { nations: spec } : spec;
			// a piece with a realm of its own stands only in a row that names that realm
			const mine = units.filter((u) => row.nations.includes(u.ex.nation) && (row.categories ? row.categories.includes(u.ex.realm ?? u.ex.category) : !u.ex.realm));
			// a row names only the nations that have something standing in it
			const present = row.nations.filter((n) => mine.some((u) => u.ex.nation === n));
			// a family stands together where its first member would stand
			const blockKey = (u: Unit) => (u.ex.family ? `${u.ex.nation}:${u.ex.family}` : '');
			const blockAt = new Map<string, number>();
			for (const u of mine) {
				const k = blockKey(u);
				if (k) blockAt.set(k, Math.min(blockAt.get(k) ?? Infinity, rankOf(u)));
			}
			const lead = (u: Unit) => blockAt.get(blockKey(u)) ?? rankOf(u);
			return {
				en: row.en ?? present.map((n) => NATIONS[n].en).join(' · '),
				ko: row.ko ?? present.map((n) => NATIONS[n].ko).join(' · '),
				units: mine.sort(
					(a, b) =>
						nationRank(a.ex.nation) - nationRank(b.ex.nation) ||
						lead(a) - lead(b) ||
						(blockKey(a) < blockKey(b) ? -1 : blockKey(a) > blockKey(b) ? 1 : 0) ||
						rankOf(a) - rankOf(b) ||
						categoryRank(a.ex.category) - categoryRank(b.ex.category)
				)
			};
		});
	}

	// the terraces are as many as the longest sort needs once its long rows have carried over
	let layout: HallLayout = 'stairs';
	let rowCount = 0;
	{
		const was = only;
		only = false;
		// the sorts by group and by clan take what rows the others leave them
		rowCount = Math.max(...sorts.filter((so) => so !== 'group' && so !== 'clan').map((so) => wrap(groupsFor(so), so).length), 1);
		only = was;
	}
	const ROW_Z = Array.from({ length: rowCount }, (_, i) => -i * pitch);
	const ROW_Y = Array.from({ length: rowCount }, (_, i) => 0.06 + i * step);

	// Open terraces, one row to a step, so every row is seen over the one in front; they go when the hall stands as rooms
	const BACK = ROW_Z[rowCount - 1] - 1.5;
	const terraceB = new Builder();
	box(terraceB, 'stone', at(0, 0.03, (3.4 + BACK - 1.5) / 2), 0, 0, 0, hallW + 2.4, 0.06, 3.4 - (BACK - 1.5), { bevel: 0.03 });
	for (let i = 1; i < ROW_Z.length; i++) {
		const front = ROW_Z[i] + 0.82;
		box(terraceB, 'stone', at(0, (ROW_Y[i - 1] + ROW_Y[i]) / 2, (front + BACK) / 2), 0, 0, 0, hallW, ROW_Y[i] - ROW_Y[i - 1], front - BACK, { bevel: 0.02 });
	}
	const terraces = terraceB.build(s.p);
	terraces.name = 'terraces';
	terraces.visible = !outdoor;
	group.add(terraces);


	// Row titles on tall standing banners at the left end of each row, the Korean written down the
	// banner and the English across its foot; they fade out, change and fade back on a re-sort
	const BANNER_W = 0.7;
	const BANNER_H = 2.3;
	const CW = 560;
	const CH = Math.round((CW * BANNER_H) / BANNER_W);
	const titleMat: THREE.MeshStandardMaterial[] = [];
	const titleCanvas: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture }[] = [];
	const banners: THREE.Group[] = [];
	const lacquer = new THREE.MeshStandardMaterial({ color: '#141316', roughness: 0.38, metalness: 0.1 });
	lacquer.userData.owned = true;
	ROW_Z.forEach((z, r) => {
		const [c, cg] = paintCanvas(CW, CH);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		tex.userData.owned = true;
		const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: 0.5, metalness: 0.15, transparent: true, opacity: 1 });
		mat.userData.owned = true;
		const banner = new THREE.Group();
		// a stone foot, a lacquered board in a gilt frame, and the painted face on its front
		const foot = new THREE.Mesh(new THREE.BoxGeometry(BANNER_W + 0.16, 0.08, 0.3), stand.stone);
		foot.position.y = 0.04;
		foot.castShadow = true;
		foot.receiveShadow = true;
		banner.add(foot);
		const board = new THREE.Mesh(new THREE.BoxGeometry(BANNER_W + 0.06, BANNER_H + 0.06, 0.035), lacquer);
		board.position.y = 0.08 + (BANNER_H + 0.06) / 2;
		board.castShadow = true;
		banner.add(board);
		for (const [x, y, bw, bh] of [
			[0, 0.08 + BANNER_H + 0.06, BANNER_W + 0.1, 0.03],
			[0, 0.08, BANNER_W + 0.1, 0.03],
			[(BANNER_W + 0.07) / 2, 0.08 + (BANNER_H + 0.06) / 2, 0.025, BANNER_H + 0.08],
			[-(BANNER_W + 0.07) / 2, 0.08 + (BANNER_H + 0.06) / 2, 0.025, BANNER_H + 0.08]
		]) {
			const rail = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.045), stand.brass);
			rail.position.set(x, y, 0);
			banner.add(rail);
		}
		const face = new THREE.Mesh(new THREE.PlaneGeometry(BANNER_W, BANNER_H), mat);
		face.position.set(0, 0.08 + (BANNER_H + 0.06) / 2, 0.019);
		banner.add(face);
		banner.position.set(-hallW / 2 + 0.5, ROW_Y[r], z);
		banner.visible = false;
		group.add(banner);
		banners.push(banner);
		titleMat.push(mat);
		titleCanvas.push({ c, g: cg, tex });
	});

	/** Korean down the banner in one column, or two read right to left when it is long; English across the foot. */
	function paintTitles(rows: Titled[], spots: [number, number, number][]): void {
		const KO = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
		const EN = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';
		rows.forEach((row, r) => {
			const { g: cg, tex } = titleCanvas[r];
			const banner = banners[r];
			cg.clearRect(0, 0, CW, CH);
			if (!row.en || (layout === 'museum' && !row.units.length)) {
				banner.visible = false;
				tex.needsUpdate = true;
				return;
			}
			banner.visible = true;
			// stand just beyond the left end of the row it names
			const spot = spots[r];
			if (spot) banner.position.set(spot[0], spot[1], spot[2]);
			cg.fillStyle = '#121114';
			cg.fillRect(0, 0, CW, CH);
			cg.strokeStyle = '#b89a5c';
			cg.lineWidth = 6;
			cg.strokeRect(18, 18, CW - 36, CH - 36);
			cg.lineWidth = 2;
			cg.strokeRect(32, 32, CW - 64, CH - 64);
			// the banner carries the row's short name: a word or two, not its description
			const sign = row.sign ?? row;
			// the Korean: break at the dots between phrases into at most two columns
			const parts = sign.ko.split(/\s*·\s*/).filter(Boolean);
			let cols: string[][] = [parts];
			if (parts.join('').length > 5 && parts.length > 1) {
				let best = 1;
				let gap = Infinity;
				for (let k = 1; k < parts.length; k++) {
					const d = Math.abs(parts.slice(0, k).join('').length - parts.slice(k).join('').length);
					if (d < gap) {
						gap = d;
						best = k;
					}
				}
				cols = [parts.slice(0, best), parts.slice(best)];
			}
			const glyphs = cols.map((c) => [...c.join('·')]);
			const longest = Math.max(...glyphs.map((gl) => gl.length));
			// a band across the head of the banner: a stretch of colour for each nation in the row, as long as its share of the pieces
			const bands: [Nation, number][] = [];
			for (const u of row.units) {
				const n = u.ex.tie ?? u.ex.nation;
				const hit = bands.find((b) => b[0] === n);
				if (hit) hit[1]++;
				else bands.push([n, 1]);
			}
			bands.sort((a, b) => b[1] - a[1] || nationRank(a[0]) - nationRank(b[0]));
			const bandGap = 8;
			const bandRoom = CW - 144 - bandGap * (bands.length - 1);
			let bx = 72;
			for (const [n, count] of bands) {
				const bw = (bandRoom * count) / row.units.length;
				cg.fillStyle = nationColor(n);
				cg.fillRect(bx, 58, bw, 36);
				cg.strokeStyle = n === 'samhan' ? '#b8b8c4' : NATIONS[n].sheen;
				cg.lineWidth = 3;
				cg.strokeRect(bx + 1.5, 59.5, bw - 3, 33);
				bx += bw + bandGap;
			}
			const koTop = 126;
			const koRoom = CH * 0.64 - koTop;
			const px = Math.min(cols.length > 1 ? 190 : 250, koRoom / (longest * 1.06));
			cg.fillStyle = '#ecd08a';
			cg.textAlign = 'center';
			cg.textBaseline = 'middle';
			cg.font = `700 ${px}px ${KO}`;
			glyphs.forEach((gl, ci) => {
				// the first column on the right, as a vertical sign is read
				const x = cols.length > 1 ? (ci === 0 ? CW * 0.7 : CW * 0.3) : CW / 2;
				gl.forEach((ch, i) => {
					const y = koTop + px * 0.55 + i * px * 1.06;
					if (ch === '·') cg.fillRect(x - px * 0.08, y - px * 0.08, px * 0.16, px * 0.16);
					else cg.fillText(ch, x, y);
				});
			});
			// a gold rule, then the English in capitals, wrapped to the banner
			cg.fillStyle = '#b89a5c';
			cg.fillRect(80, CH * 0.655, CW - 160, 4);
			cg.fillStyle = '#efe8d8';
			const words = sign.en.toUpperCase().split(/\s+/);
			let size = 70;
			let lines: string[] = [];
			for (; size >= 30; size -= 2) {
				cg.font = `600 ${size}px ${EN}`;
				lines = [];
				let line = '';
				for (const w of words) {
					const next = line ? `${line} ${w}` : w;
					if (cg.measureText(next).width > CW - 110 && line) {
						lines.push(line);
						line = w;
					} else line = next;
				}
				if (line) lines.push(line);
				if (lines.length * size * 1.18 <= CH * 0.15 && lines.every((l) => cg.measureText(l).width <= CW - 100)) break;
			}
			lines.forEach((l, i) => cg.fillText(l, CW / 2, CH * 0.675 + size * 0.7 + i * size * 1.18));
			// how many stand in the row
			cg.fillStyle = '#b89a5c';
			cg.fillRect(80, CH * 0.855, CW - 160, 4);
			cg.fillStyle = '#ecd08a';
			cg.font = `700 150px ${EN}`;
			cg.fillText(String(row.units.length), CW / 2, CH * 0.93);
			tex.needsUpdate = true;
		});
	}

	/* ------------------------------------------------------------ cameras */

	const views: View[] = [
		{ id: 'board', en: 'Gallery', ko: '전시실 전체', ...(cfg.board ?? { pos: [0, 4.5, 7.5], target: [0, 1.3, -3.9], fov: 42 }) },
		...ROW_Z.map((z, r): View => ({ id: `row-${r}`, en: '', ko: '', pos: [0, 3, z + 5], target: [0, ROW_Y[r] + 1.1, z], fov: 38 }))
	];
	const STAIRS_BOARD = { ...views[0] };

	function frameRows(rows: { en: string; ko: string; units: Unit[] }[], widths: number[]): void {
		rows.forEach((row, r) => {
			const v = views[r + 1];
			v.en = row.en;
			v.ko = row.ko;
			const tall = row.units.some((u) => u.ex.mount === 'pole' || u.ex.mount === 'mannequin');
			// stand a little above the pieces and look along the row, not down on the cloths
			// on the open ground a row is a line of whole sites: stand back as far as it needs, and higher
			const dist = THREE.MathUtils.clamp((widths[r] / 2 + 0.45) / 0.5, tall ? 5.2 : 3.2, cfg.open ? 1600 : 15);
			const aimY = ROW_Y[r] + (tall ? 1.55 : 1.16);
			v.pos = [0, aimY + dist * (cfg.open ? 0.42 : 0.17), ROW_Z[r] + dist * (cfg.open ? 0.9 : 0.985)];
			v.target = [0, aimY, ROW_Z[r]];
		});
	}

	/* ------------------------------------------------------------ arrange, pick, select */

	let sort: GallerySort = 'category';
	let posed = false;
	/** Every sword in its scabbard, or each drawn and stood beside its own. */
	let sheathed = false;
	let selected: Unit | null = null;
	let moving = false;
	/** 0..2: titles fade out over the first half, swap at 1, fade in over the second. 2 is settled. */
	let titlePhase = 2;
	let nextTitles: Titled[] | null = null;
	let nextSpots: [number, number, number][] = [];
	let nextPlaces: FamilyPlace[] = [];

	/* ------------------------------------------------------------ family banners */

	// a slim lacquered banner at the left of each family of two or more in a row, its name written down
	// it as the row banners are; it fades with them and moves while they are out
	type FamilyPlace = { family: string; nation: Nation; x: number; y: number; z: number; r: number; owner: boolean };
	const signs = new Map<string, THREE.Group>();
	const SIGN_H = 1.3;
	const SCW = 160;
	const SCH = Math.round((SCW * SIGN_H) / SIGN_W);
	function signFor(family: string, nation: Nation, r: number, owner: boolean): THREE.Group {
		// one per row: a family can stand in two rows of the same nation
		const key = `${owner ? 'o' : 'f'}:${r}:${nation}:${family}`;
		let p = signs.get(key);
		if (p) return p;
		const name = (owner ? cfg.owners?.[family] : cfg.families?.[family]) ?? { en: family, ko: family };
		const [c, cg] = paintCanvas(SCW, SCH);
		cg.fillStyle = '#121114';
		cg.fillRect(0, 0, SCW, SCH);
		cg.strokeStyle = '#b89a5c';
		cg.lineWidth = 4;
		cg.strokeRect(10, 10, SCW - 20, SCH - 20);
		cg.fillStyle = nationColor(nation);
		cg.fillRect(26, 26, SCW - 52, 14);
		// the Korean down the board, the English small across its foot
		const glyphs = [...name.ko.replace(/\s+/g, '')];
		const px = Math.min(96, Math.floor((SCH - 190) / Math.max(glyphs.length, 2)));
		cg.fillStyle = '#ecd08a';
		cg.textAlign = 'center';
		cg.textBaseline = 'middle';
		cg.font = `700 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`;
		const top = 62 + px / 2;
		glyphs.forEach((ch, n) => cg.fillText(ch, SCW / 2, top + n * px * 1.04));
		cg.fillStyle = '#e8e2d4';
		const words = name.en.split(' ');
		const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name.en];
		lines.forEach((line, n) => {
			let size = 22;
			do {
				cg.font = `600 ${size}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`;
				size -= 1;
			} while (cg.measureText(line).width > SCW - 36 && size > 10);
			cg.fillText(line, SCW / 2, SCH - 40 - (lines.length - 1 - n) * 26);
		});
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		tex.userData.owned = true;
		const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.15, transparent: true, opacity: 1 });
		mat.userData.owned = true;
		titleMat.push(mat);
		p = new THREE.Group();
		const foot = new THREE.Mesh(new THREE.BoxGeometry(SIGN_W + 0.1, 0.06, 0.22), stand.stone);
		foot.position.y = 0.03;
		foot.castShadow = true;
		foot.receiveShadow = true;
		p.add(foot);
		const board = new THREE.Mesh(new THREE.BoxGeometry(SIGN_W + 0.04, SIGN_H + 0.04, 0.03), lacquer);
		board.position.y = 0.06 + (SIGN_H + 0.04) / 2;
		board.castShadow = true;
		p.add(board);
		const face = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_W, SIGN_H), mat);
		face.position.set(0, 0.06 + (SIGN_H + 0.04) / 2, 0.016);
		p.add(face);
		p.visible = false;
		group.add(p);
		signs.set(key, p);
		return p;
	}
	/** Where each family of two or more stands in the rows: just left of its first stand, and the row. */
	function familyPlaces(rows: Row[], next: GallerySort): FamilyPlace[] {
		const out: FamilyPlace[] = [];
		rows.forEach((row, r) => {
			for (const [i, n] of familyRuns(row.units, next)) {
				const first = row.units[i];
				if (n >= clanMin(next)) out.push({ family: clanOf(first.ex, next), nation: first.ex.nation, x: first.slot.x - first.width / 2 - SIGN_ROOM / 2, y: first.slot.y, z: first.slot.z, r, owner: next === 'owner' });
			}
		});
		return out;
	}
	function placePlaques(places: FamilyPlace[]): void {
		for (const p of signs.values()) p.visible = false;
		for (const at of places) {
			const p = signFor(at.family, at.nation, at.r, at.owner);
			p.position.set(at.x, at.y, at.z - 0.1);
			p.visible = true;
		}
	}

	function glide(u: Unit, to: THREE.Vector3, delay: number): void {
		u.from.copy(u.group.position);
		u.to.copy(to);
		u.t = u.from.distanceToSquared(to) < 1e-6 ? 1 : 0;
		u.delay = delay;
		if (u.t < 1) moving = true;
	}

	/** Room between pieces in a row under a sort: wider between corners, nations, families and kinds. */
	function gapsOf(row: Row, next: GallerySort): number[] {
		const gaps = row.units.map((u, i) => {
			if (i === 0) return 0;
			const before = row.units[i - 1].ex;
			if (before.group !== u.ex.group) return CORNER_GAP;
			if ((next === 'nation' || next === 'owner') && before.nation === u.ex.nation && clanOf(before, next) !== clanOf(u.ex, next)) return FAMILY_GAP;
			return ((next === 'nation' || next === 'owner') && before.nation !== u.ex.nation) || ((next === 'kind' || next === 'gender' || next === 'tier') && before.category !== u.ex.category) ? GROUP_GAP : GAP;
		});
		// a family of two or more keeps room at its left for its banner
		if (next === 'nation' || next === 'owner') for (const [i, n] of familyRuns(row.units, next)) if (n >= clanMin(next)) gaps[i] += SIGN_ROOM;
		return gaps;
	}

	type Room = { en: string; ko: string; x: number; z: number; w: number; d: number; count: number };
	/** A floor rectangle: x, z of its back-left corner, width, depth, and the stone it is laid in when its group has one. */
	type Section = [number, number, number, number, string?];
	/** `sections` are the floor rectangles of the open layout: x, z of the back-left corner, width and depth. */
	/** A line let into the floor between two stands: x and z of each end, and what it says. */
	/** `soft` is a tie a tree draws with a broken line: a foster child, a niece or nephew, a step-brother. */
	/** `far` is descent that is not from a parent: a dotted line. `house` is the outline of a house drawn round its members. */
	type Line = [number, number, number, number, 'descent' | 'wed' | 'sib' | 'soft' | 'far' | 'house'];
	type Placement = { slots: Map<Unit, THREE.Vector3>; rooms: Room[]; spots: [number, number, number][]; widths: number[]; sections: Section[]; lines?: Line[]; places?: FamilyPlace[] };

	/** The front of the building, where its doors are: the same under either layout. */
	const FRONT = 13;
	/** Clear floor between what stands and the walls, so the room is never tight round its pieces. */
	const MARGIN = 6.5;
	/** The terraces: one row to a step, each row centred. */
	function placeStairs(rows: Row[], next: GallerySort): Placement {
		const slots = new Map<Unit, THREE.Vector3>();
		const rooms: Room[] = [];
		const spots: [number, number, number][] = [];
		const widths: number[] = [];
		rows.forEach((row, r) => {
			const gaps = gapsOf(row, next);
			// a row's first stand keeps no gap before it but the room its banner needs
			if (gaps.length) gaps[0] = gaps[0] >= SIGN_ROOM ? SIGN_ROOM : 0;
			const total = row.units.reduce((sum, u, i) => sum + u.width + gaps[i], 0);
			widths.push(total);
			let x = -total / 2;
			row.units.forEach((u, i) => {
				x += gaps[i];
				slots.set(u, new THREE.Vector3(x + u.width / 2, ROW_Y[r], ROW_Z[r]));
				x += u.width;
			});
			rooms.push({ en: row.en, ko: row.ko, x: -Math.max(total, 1) / 2 - 0.4, z: ROW_Z[r] - 0.6, w: Math.max(total, 1) + 0.8, d: 1.2, count: row.units.length });
			spots.push([Math.max(-hallW / 2 + 0.45, -total / 2 - 0.62), ROW_Y[r], ROW_Z[r]]);
		});
		return { slots, rooms, spots, widths, sections: [] };
	}

	/**
	 * One open floor: a row to a section, each a rectangle of dark stone let into the floor with its
	 * pieces in lines across it and its banner at the back corner. No walls stand between them, only
	 * aisles; three or fewer sections stand side by side, more stand in a grid behind the lobby.
	 */
	const ROOM_W = cfg.roomW ?? 10.4;
	const LINE = Math.max(1.5, pitch);
	const AISLE = 1.9;
	const LOBBY = 5;
	function placeMuseum(rows: Row[], next: GallerySort): Placement {
		const slots = new Map<Unit, THREE.Vector3>();
		const rooms: Room[] = [];
		const spots: [number, number, number][] = [];
		const widths: number[] = [];
		const sections: Section[] = [];
		const order = rows.map((row, r) => r).filter((r) => rows[r].units.length);
		const cols = order.length <= 3 ? Math.max(1, order.length) : order.length > 6 ? 3 : 2;
		const total = cols * ROOM_W + (cols - 1) * AISLE;
		// each section's pieces break into lines across it, the first line at the back, clear of the banner at its left
		const lined = rows.map((row) => {
			const gaps = gapsOf(row, next);
			const lines: { units: Unit[]; gaps: number[]; w: number }[] = [];
			let cur = { units: [] as Unit[], gaps: [] as number[], w: 0 };
			row.units.forEach((u, i) => {
				const gap = cur.units.length ? gaps[i] : 0;
				if (cur.units.length && cur.w + gap + u.width > ROOM_W - 2.6) {
					lines.push(cur);
					cur = { units: [], gaps: [], w: 0 };
				}
				const g = cur.units.length ? gaps[i] : 0;
				cur.units.push(u);
				cur.gaps.push(g);
				cur.w += g + u.width;
			});
			if (cur.units.length) lines.push(cur);
			return lines;
		});
		let z = FRONT - LOBBY;
		for (let at = 0; at < order.length; at += cols) {
			const line = order.slice(at, at + cols);
			const depth = Math.max(...line.map((r) => lined[r].length)) * LINE + 1.5;
			const front = z;
			const back = front - depth;
			line.forEach((r, c) => {
				// each section is as wide and as deep as its own lines need, centred in its bay; the sections of a rank share one front line along the aisle
				widths[r] = Math.max(...lined[r].map((ln) => ln.w), 0);
				const wide = Math.min(ROOM_W, Math.max(4.4, widths[r] + 2.6));
				const x0 = -total / 2 + c * (ROOM_W + AISLE) + (ROOM_W - wide) / 2;
				const own = lined[r].length * LINE + 1.5;
				const mine = front - own;
				rooms[r] = { en: rows[r].en, ko: rows[r].ko, x: x0, z: mine, w: wide, d: own, count: rows[r].units.length };
				lined[r].forEach((ln, li) => {
					let x = x0 + 1.3 + (wide - 1.9 - ln.w) / 2;
					const lz = mine + 1.0 + li * LINE;
					ln.units.forEach((u, i) => {
						x += ln.gaps[i];
						slots.set(u, new THREE.Vector3(x + u.width / 2, ROW_Y[0], lz));
						x += u.width;
					});
				});
				spots[r] = [x0 + 0.62, ROW_Y[0], mine + 0.5];
				sections.push([x0, mine, wide, own, rows[r].floor]);
			});
			z = back - AISLE;
		}
		rows.forEach((row, r) => {
			if (!rooms[r]) {
				rooms[r] = { en: row.en, ko: row.ko, x: 0, z: 0, w: 0, d: 0, count: 0 };
				spots[r] = [0, SUNK, 0];
				widths[r] = 0;
			}
		});
		return { slots, rooms, spots, widths, sections };
	}
	/**
	 * A family as its tree, in cells: the eldest at the back, each generation a line nearer the doors,
	 * a wife or husband who was not born into the hall's part of the family beside the one they married,
	 * and children under their parents. The lines are what a family tree draws: a double line for a
	 * marriage, a single one down from the parents to a bar and from the bar to each child.
	 */
	const GEN = LINE + 0.6;
	/** A house drawn on the floor: its name, the nation to colour its banner, and where the banner stands (tree cells, metres). */
	type HouseMark = { key: string; nation: Nation; x: number; z: number };
	function clanTree(list: Unit[]): { at: Map<Unit, [number, number]>; w: number; d: number; lines: Line[]; houses: HouseMark[]; bounds: [number, number, number, number] | null } {
		const kin = cfg.kin!;
		const fam = cfg.families ?? {};
		const by = new Map(list.map((u) => [u.ex.id, u]));
		const ids = list.map((u) => u.ex.id);
		const order = new Map(ids.map((id, i) => [id, i]));
		const P = (id: string) => (kin.parents[id] ?? []).filter((p) => by.has(p));
		const gen = kinGen(ids);
		// a wife or husband with no parents here stands as a guest beside the one they married; one who married twice
		// stands between the two, and a guest's own first marriage stands beyond them
		const guestOf = new Map<string, string>();
		const guests = new Map<string, string[]>();
		const wedFar: [string, string][] = [];
		const marry = (g: string, h: string) => {
			guestOf.set(g, h);
			guests.set(h, [...(guests.get(h) ?? []), g]);
		};
		// first those where one was born into the tree and the other married in, so the order the wiki lists them in does not matter
		const later: [string, string][] = [];
		for (const [a, b] of kin.spouses) {
			if (!by.has(a) || !by.has(b)) continue;
			const [g, h] = P(a).length && !P(b).length ? [b, a] : P(b).length && !P(a).length ? [a, b] : ['', ''];
			if (g && !guestOf.has(g) && !guests.has(g) && !guestOf.has(h)) marry(g, h);
			else later.push([a, b]);
		}
		const free = (g: string, h: string) => !P(g).length && !guestOf.has(g) && !guests.has(g) && !guestOf.has(h);
		const beyond = (g: string, h: string) => !P(g).length && !guestOf.has(g) && !guests.has(g) && guestOf.has(h);
		for (const [a, b] of later) {
			if (free(b, a)) marry(b, a);
			else if (free(a, b)) marry(a, b);
			else if (beyond(b, a)) marry(b, a);
			else if (beyond(a, b)) marry(a, b);
			else wedFar.push([a, b]);
		}
		const hostOf = (id: string) => {
			let at = id;
			for (let i = 0; i < 8 && guestOf.has(at); i++) at = guestOf.get(at)!;
			return at;
		};
		// a foster child, niece or nephew, or a descendant who is not a son, with no parent of their own here stands under the elder as a child would; the line down is broken or dotted
		const raisedBy = new Map<string, string>();
		const raisedKind = new Map<string, 'soft' | 'far'>();
		const apart: [string, string, 'soft' | 'far'][] = [];
		for (const [kind, ties] of [['soft', kin.fosters ?? []], ['far', kin.far ?? []]] as const) {
			for (const [young, elder] of ties) {
				if (!by.has(young) || !by.has(elder)) continue;
				if (!P(young).length && !guestOf.has(young) && !raisedBy.has(young)) {
					raisedBy.set(young, elder);
					raisedKind.set(young, kind);
				} else apart.push([young, elder, kind]);
			}
		}
		const elders = (id: string) => [...P(id), ...(raisedBy.has(id) ? [raisedBy.get(id)!] : []), ...apart.filter(([y]) => y === id).map(([, e]) => e)];
		const kids = new Map<string, string[]>();
		const roots: string[] = [];
		for (const id of ids) {
			if (guestOf.has(id)) continue;
			const first = P(id)[0] ?? raisedBy.get(id);
			if (!first) roots.push(id);
			else kids.set(hostOf(first), [...(kids.get(hostOf(first)) ?? []), id]);
		}
		// a couple stands side by side; one with two marriages stands between them, the one who has a marriage of their own beyond to the right
		const chainOf = (m: string, depth = 0): string[] => (depth > 6 ? [] : (guests.get(m) ?? []).flatMap((y) => [y, ...chainOf(y, depth + 1)]));
		const pairOf = (h: string): string[] => {
			const g = [...(guests.get(h) ?? [])].sort((a, b) => chainOf(a).length - chainOf(b).length);
			const left = g.length >= 2 ? [g[0]] : [];
			const right = g.length >= 2 ? g.slice(1) : g;
			return [...left.flatMap((m) => [...chainOf(m).reverse(), m]), h, ...right.flatMap((m) => [m, ...chainOf(m)])];
		};
		// a brother or sister of one who married in, with no one else of their own here, stands beside them
		const tails = new Map<string, string[]>();
		const tailOf = new Map<string, string>();
		for (const [a, b] of kin.siblings) {
			for (const [g, lone] of [[a, b], [b, a]]) {
				if (!guestOf.has(g)) continue;
				const h = hostOf(g);
				if (!roots.includes(lone) || kids.has(lone) || guests.has(lone) || tailOf.has(lone)) continue;
				const pair = pairOf(h);
				if (pair[pair.length - 1] !== g) continue;
				tailOf.set(lone, g);
				tails.set(h, [...(tails.get(h) ?? []), lone]);
				roots.splice(roots.indexOf(lone), 1);
			}
		}
		const blockOf = (h: string): string[] => [...pairOf(h), ...(tails.get(h) ?? [])];
		// brothers and sisters with no parent here stand side by side
		const sibKey = new Map<string, number>();
		for (const id of roots) sibKey.set(id, order.get(id)!);
		for (let pass = 0; pass < 4; pass++)
			for (const [a, b] of kin.siblings) {
				if (!sibKey.has(a) || !sibKey.has(b)) continue;
				const k = Math.min(sibKey.get(a)!, sibKey.get(b)!);
				sibKey.set(a, k);
				sibKey.set(b, k);
			}
		roots.sort((a, b) => sibKey.get(a)! - sibKey.get(b)! || order.get(a)! - order.get(b)!);
		const top = (id: string): string => {
			let at = hostOf(id);
			for (let i = 0; i < 40; i++) {
				const up = P(at)[0] ?? raisedBy.get(at);
				if (!up) break;
				at = hostOf(up);
			}
			return at;
		};
		// one married into another tree of this family is drawn toward it, and their line with them
		const partner = new Map<string, string>();
		for (const [a, b] of [...wedFar, ...apart.map(([y, e]) => [y, e] as [string, string])]) {
			if (!partner.has(a)) partner.set(a, b);
			if (!partner.has(b)) partner.set(b, a);
		}
		const pull = (id: string, depth = 0): number => {
			if (depth > 40) return 0;
			for (const m of blockOf(id)) {
				const other = partner.get(m);
				if (other) {
					const d = roots.indexOf(top(other)) - roots.indexOf(top(m));
					if (d) return Math.sign(d);
				}
			}
			for (const k of kids.get(id) ?? []) {
				const p = pull(k, depth + 1);
				if (p) return p;
			}
			return 0;
		};
		const age = (id: string) => kin.born[id] ?? 1e6 + order.get(id)!;
		// a child stands toward the side of the couple their own parent is on
		const side = (h: string, k: string): number => {
			const pair = pairOf(h);
			const at = P(k).map((p) => pair.indexOf(p)).filter((i) => i >= 0);
			return at.length ? at.reduce((sum, i) => sum + i, 0) / at.length : pair.indexOf(h);
		};
		for (const [h, list] of kids) list.sort((a, b) => side(h, a) - side(h, b) || pull(a) - pull(b) || (kin.born[a] != null && kin.born[b] != null ? age(a) - age(b) : order.get(a)! - order.get(b)!));
		const width = new Map<string, number>();
		const measure = (h: string, depth = 0): number => {
			const own = blockOf(h).length;
			const below = depth > 40 ? 0 : (kids.get(h) ?? []).reduce((sum, k) => sum + measure(k, depth + 1), 0);
			const w = Math.max(own, below);
			width.set(h, w);
			return w;
		};
		const x = new Map<string, number>();
		const place = (h: string, left: number, depth = 0): void => {
			const w = width.get(h)!;
			const block = blockOf(h);
			block.forEach((m, i) => x.set(m, left + (w - block.length) / 2 + i + 0.5));
			if (depth > 40) return;
			const list = kids.get(h) ?? [];
			let at = left + (w - list.reduce((sum, k) => sum + width.get(k)!, 0)) / 2;
			for (const k of list) {
				place(k, at, depth + 1);
				at += width.get(k)!;
			}
		};
		let cols = 0;
		for (const r of roots) {
			measure(r);
			place(r, cols);
			cols += width.get(r)! + 0.35;
		}
		cols = Math.max(1, cols - 0.35);
		const cell = Math.max(...list.map((u) => u.width)) + 0.46;
		const gens = Math.max(...gen.values()) + 1;
		const X = (id: string) => (x.get(id) ?? 0) * cell;
		const Z = (id: string) => gen.get(id)! * GEN;
		const lines: Line[] = [];
		const EDGE = 0.46;
		for (const h of ids) {
			if (guestOf.has(h) || !x.has(h)) continue;
			const block = pairOf(h);
			for (let i = 0; i + 1 < block.length; i++) lines.push([X(block[i]), Z(h), X(block[i + 1]), Z(h), 'wed']);
			const tail = tails.get(h) ?? [];
			tail.forEach((t, i) => lines.push([X(i ? tail[i - 1] : block[block.length - 1]) + EDGE, Z(h), X(t) - EDGE, Z(h), 'sib']));
			const all = (kids.get(h) ?? []).filter((k) => x.has(k));
			if (!all.length) continue;
			const bar = Z(h) + GEN / 2;
			// the children of each couple hang from that couple's line, one of a single parent from that parent's own stand, the rest from the middle of the block
			const centre = (X(block[0]) + X(block[block.length - 1])) / 2;
			const hangs = new Map<string, { px: number; py: number; ks: string[] }>();
			for (const k of all) {
				const ps = P(k).filter((p) => block.includes(p));
				let key = 'centre';
				let at: [number, number] = [centre, Z(h) + (block.length > 1 && block.length % 2 === 0 ? 0 : EDGE)];
				if (ps.length === 2 && Math.abs(block.indexOf(ps[0]) - block.indexOf(ps[1])) === 1) {
					key = [...ps].sort().join('|');
					at = [(X(ps[0]) + X(ps[1])) / 2, Z(h)];
				} else if (ps.length === 1 && block.length > 1 && (ps[0] !== h || block.length > 2)) {
					key = `own:${ps[0]}`;
					at = [X(ps[0]), Z(h) + EDGE];
				}
				const g = hangs.get(key) ?? { px: at[0], py: at[1], ks: [] };
				g.ks.push(k);
				hangs.set(key, g);
			}
			// the middle of the block takes the first lane; the rest take the lanes either side of it
			const groups = [...hangs].sort(([a], [b]) => Number(b === 'centre') - Number(a === 'centre')).map(([, g]) => g);
			const lanes = [0, -0.34, 0.34, -0.68, 0.68, -1.02];
			groups.forEach((g, i) => {
				const lane = bar + (lanes[i] ?? 0);
				const own = g.ks.every((k) => raisedKind.has(k) && !P(k).length);
				const kind = own ? (g.ks.every((k) => raisedKind.get(k) === 'far') ? 'far' : 'soft') : 'descent';
				lines.push([g.px, g.py, g.px, lane, kind]);
				const xs = [g.px, ...g.ks.map(X)];
				if (Math.max(...xs) - Math.min(...xs) > 1e-6) lines.push([Math.min(...xs), lane, Math.max(...xs), lane, kind]);
				for (const k of g.ks) lines.push([X(k), lane, X(k), Z(k) - EDGE, raisedKind.has(k) && !P(k).length ? raisedKind.get(k)! : 'descent']);
			});
		}
		// one raised in another house than their parents', or a descendant with a father of their own: a broken or dotted line from that elder, run a little under the bars
		for (const [young, elder, kind] of apart) {
			if (!x.has(young) || !x.has(elder)) continue;
			const [up, down] = Z(elder) <= Z(young) ? [elder, young] : [young, elder];
			const lane = Z(up) + GEN / 2 + 0.3;
			const dir = X(up) < X(down) ? 1 : -1;
			const ux = X(up) + dir * 0.2;
			const dx = X(down) - dir * 0.2;
			lines.push([ux, Z(up) + EDGE, ux, lane, kind], [ux, lane, dx, lane, kind], [dx, lane, dx, Z(down) + (Z(up) === Z(down) ? EDGE : -EDGE), kind]);
		}
		// a marriage across two trees: a double line run along the floor before the two stands
		for (const [a, b] of wedFar) {
			if (!x.has(a) || !x.has(b)) continue;
			const lane = Math.max(Z(a), Z(b)) + 0.8;
			lines.push([X(a), Z(a) + EDGE, X(a), lane, 'wed'], [X(a), lane, X(b), lane, 'wed'], [X(b), lane, X(b), Z(b) + EDGE, 'wed']);
		}
		// brothers and sisters whose parents are not in the hall: a bracket behind them
		const steps = kin.steps ?? [];
		for (const [a, b] of [...kin.siblings, ...steps]) {
			if (!x.has(a) || !x.has(b) || elders(a).some((p) => elders(b).includes(p)) || tailOf.get(a) === b || tailOf.get(b) === a) continue;
			const lane = Math.min(Z(a), Z(b)) - 0.8;
			const kind = steps.some(([p, q]) => p === a && q === b) ? 'soft' : 'sib';
			lines.push([X(a), Z(a) - EDGE, X(a), lane, kind], [X(a), lane, X(b), lane, kind], [X(b), lane, X(b), Z(b) - EDGE, kind]);
		}
		// houses inside houses: each drawn as an outline round its people, the smaller inside the larger
		const houseChain = (key?: string): string[] => {
			const out: string[] = [];
			for (let k = key, i = 0; k && fam[k] && i < 8; k = fam[k].in, i++) out.push(k);
			return out;
		};
		const topCount = new Map<string, number>();
		for (const id of ids) {
			const c = houseChain(by.get(id)!.ex.family);
			if (c.length) topCount.set(c[c.length - 1], (topCount.get(c[c.length - 1]) ?? 0) + 1);
		}
		const domTop = [...topCount].sort((a, b) => b[1] - a[1])[0]?.[0];
		// whoever stands in the tree with no house of their own belongs to its largest house
		const members = new Map<string, string[]>();
		for (const id of ids) {
			const c = houseChain(by.get(id)!.ex.family);
			for (const k of c.length ? c : domTop ? [domTop] : []) members.set(k, [...(members.get(k) ?? []), id]);
		}
		const inside = (k: string) => (fam[k].in && members.has(fam[k].in!) ? fam[k].in! : '');
		const heights = new Map<string, number>();
		const height = (k: string, depth = 0): number => {
			if (heights.has(k)) return heights.get(k)!;
			let h = 0;
			if (depth < 8) for (const c of members.keys()) if (inside(c) === k) h = Math.max(h, height(c, depth + 1) + 1);
			heights.set(k, h);
			return h;
		};
		for (const k of members.keys()) height(k);
		const tops = [...members.keys()].filter((k) => !inside(k));
		const marked: string[] = [...members].filter(([, m]) => m.length >= 2).map(([k]) => k);
		const drawn = tops.length > 1 || marked.some((k) => inside(k) || [...members.keys()].some((c) => inside(c) === k));
		const marks: HouseMark[] = [];
		let bounds: [number, number, number, number] | null = null;
		if (drawn) {
			// each in its row: who stands beside whom, to leave the side of an outline that has a stranger on it at the middle of the gap
			const rowOf = new Map<number, string[]>();
			for (const id of ids) rowOf.set(gen.get(id)!, [...(rowOf.get(gen.get(id)!) ?? []), id]);
			for (const r of rowOf.values()) r.sort((a, b) => X(a) - X(b));
			const ZH = [0.9, 1.2, 1.7, 2.1];
			for (const key of marked) {
				const set = new Set(members.get(key)!);
				const lv = height(key);
				const extra = 0.28 * lv;
				const rects: [number, number, number, number][] = [];
				const body: [number, number, number, number][] = [];
				const band = new Map<number, [number, number]>();
				for (const id of set) {
					const row = rowOf.get(gen.get(id)!)!;
					const at = row.indexOf(id);
					const near = (j: number) => (j >= 0 && j < row.length && Math.abs(X(row[j]) - X(id)) < cell * 1.6 ? row[j] : null);
					const l = near(at - 1);
					const r = near(at + 1);
					// a side with another stand on it stops at the middle of the gap; a free side stands off by the level of the house
					const left = X(id) - cell / 2 - (l ? 0 : extra);
					const right = X(id) + cell / 2 + (r ? 0 : extra);
					const zh = ZH[Math.min(lv, ZH.length - 1)];
					rects.push([left, Z(id) - zh, right, Z(id) + zh]);
					body.push([left, Z(id) - zh, right, Z(id) + zh]);
					const g = gen.get(id)!;
					const b = band.get(g);
					band.set(g, b ? [Math.min(b[0], left), Math.max(b[1], right)] : [left, right]);
				}
				// rows one after another stand joined: the strip between them takes the wider of the two
				const zh = ZH[Math.min(lv, ZH.length - 1)];
				for (const [g, b] of band) {
					const n = band.get(g + 1);
					if (!n || GEN - 2 * zh <= 0) continue;
					rects.push([Math.min(b[0], n[0]), g * GEN + zh, Math.max(b[1], n[1]), (g + 1) * GEN - zh]);
				}
				for (const [x1, z1, x2, z2] of outlineOf(rects)) lines.push([x1, z1, x2, z2, 'house']);
				for (const r of rects) bounds = bounds ? [Math.min(bounds[0], r[0]), Math.min(bounds[1], r[1]), Math.max(bounds[2], r[2]), Math.max(bounds[3], r[3])] : [...r];
				// its name stands at the top left of its outline; the largest house alone in a tree is named by the tree's own banner
				if (tops.length === 1 && tops[0] === key) continue;
				const first = [...body].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
				const mine = [...set].map((id) => by.get(id)!.ex.nation);
				const nation = mine.sort((a, b) => mine.filter((n) => n === b).length - mine.filter((n) => n === a).length)[0];
				if (first) marks.push({ key, nation, x: first[0] + 0.3, z: first[1] + 0.14 });
			}
		}
		const at = new Map<Unit, [number, number]>();
		for (const u of list) at.set(u, [X(u.ex.id), Z(u.ex.id)]);
		return { at, w: cols * cell, d: (gens - 1) * GEN, lines, houses: marks, bounds };
	}

	/** The open floor under the sort by clan: a section to a family, its stands set out as its tree and the tree drawn on the floor between them. */
	function placeClan(rows: Row[]): Placement {
		const slots = new Map<Unit, THREE.Vector3>();
		const rooms: Room[] = [];
		const spots: [number, number, number][] = [];
		const widths: number[] = [];
		const sections: Section[] = [];
		const lines: Line[] = [];
		const places: FamilyPlace[] = [];
		const trees = rows.map((row) => (row.units.length ? clanTree(row.units) : null));
		// the floor under a tree reaches past its outlines, so a house is never drawn off its stone
		const PAD_L = trees.map((t) => Math.max(1.7, t?.bounds ? 0.6 - t.bounds[0] : 0));
		const PAD = trees.map((t) => Math.max(0.9, t?.bounds ? t.bounds[2] - t.w + 0.6 : 0));
		const BACK_PAD = trees.map((t) => Math.max(1.5, t?.bounds ? 0.6 - t.bounds[1] : 0));
		const FRONT_PAD = trees.map((t) => Math.max(1.3, t?.bounds ? t.bounds[3] - t.d + 0.6 : 0));
		const MAXW = 3 * ROOM_W + 2 * AISLE;
		// fill a rank with sections left to right, then start the next behind it
		const ranks: number[][] = [[]];
		let used = 0;
		rows.forEach((row, r) => {
			const t = trees[r];
			if (!t) return;
			const w = t.w + PAD_L[r] + PAD[r];
			if (ranks[ranks.length - 1].length && used + AISLE + w > MAXW) {
				ranks.push([]);
				used = 0;
			}
			used += (ranks[ranks.length - 1].length ? AISLE : 0) + w;
			ranks[ranks.length - 1].push(r);
		});
		let front = FRONT - LOBBY;
		for (const rank of ranks) {
			if (!rank.length) continue;
			const total = rank.reduce((sum, r) => sum + trees[r]!.w + PAD_L[r] + PAD[r], 0) + (rank.length - 1) * AISLE;
			const depth = Math.max(...rank.map((r) => trees[r]!.d + BACK_PAD[r] + FRONT_PAD[r]));
			let x0 = -total / 2;
			for (const r of rank) {
				const t = trees[r]!;
				const w = t.w + PAD_L[r] + PAD[r];
				const d = t.d + BACK_PAD[r] + FRONT_PAD[r];
				const back = front - d;
				for (const [u, [x, z]] of t.at) slots.set(u, new THREE.Vector3(x0 + PAD_L[r] + x, ROW_Y[0], back + BACK_PAD[r] + z));
				for (const [x1, z1, x2, z2, kind] of t.lines) lines.push([x0 + PAD_L[r] + x1, back + BACK_PAD[r] + z1, x0 + PAD_L[r] + x2, back + BACK_PAD[r] + z2, kind]);
				for (const m of t.houses) places.push({ family: m.key, nation: m.nation, x: x0 + PAD_L[r] + m.x, y: ROW_Y[0], z: back + BACK_PAD[r] + m.z, r, owner: false });
				rooms[r] = { en: rows[r].en, ko: rows[r].ko, x: x0, z: back, w, d, count: rows[r].units.length };
				spots[r] = [x0 + 0.62, ROW_Y[0], back + 0.5];
				widths[r] = t.w;
				sections.push([x0, back, w, d, rows[r].floor]);
				x0 += w + AISLE;
			}
			front -= depth + AISLE;
		}
		rows.forEach((row, r) => {
			if (!rooms[r]) {
				rooms[r] = { en: row.en, ko: row.ko, x: 0, z: 0, w: 0, d: 0, count: 0 };
				spots[r] = [0, SUNK, 0];
				widths[r] = 0;
			}
		});
		return { slots, rooms, spots, widths, sections, lines, places };
	}
	/** Where everything stands on the open floor under a sort. */
	const placeFloor = (rows: Row[], so: GallerySort): Placement => (so === 'clan' && cfg.kin ? placeClan(rows) : placeMuseum(rows, so));

	const footOf = (P: Placement, lay: HallLayout): Foot => {
		if (lay === 'stairs') return { x0: -hallW / 2 - MARGIN, x1: hallW / 2 + MARGIN, z0: BACK - MARGIN, z1: FRONT };
		let x = 0;
		let z0 = FRONT - LOBBY;
		for (const r of P.rooms) {
			if (!r.count) continue;
			x = Math.max(x, Math.abs(r.x), Math.abs(r.x + r.w));
			z0 = Math.min(z0, r.z);
		}
		return { x0: -x - MARGIN, x1: x + MARGIN, z0: z0 - MARGIN, z1: FRONT };
	};
	const unionFoot = (a: Foot, b: Foot): Foot => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) });

	let placed: Placement | null = null;
	let placedRows: Row[] = [];
	/** The building's floor under each layout, wide enough for every sort. */
	const FEET = {} as Record<HallLayout, Foot>;

	/** The owners' mannequins: asked for the first time the person sort is, then stood at the head of each person's things. */
	let figuresAsked = false;
	function askFigures(): void {
		const fig = cfg.figures;
		if (figuresAsked || !fig) return;
		figuresAsked = true;
		fig.load().then(
			() => {
				if (disposed) return;
				const owned = new Set(EXHIBITS.map((e) => e.owner).filter(Boolean) as string[]);
				for (const who of Object.keys(cfg.owners ?? {})) {
					if (!owned.has(who)) continue;
					const spec = fig.make(who);
					if (!spec) continue;
					const u = addUnit({ ...spec, id: `figure-${who}`, owner: who, figure: true, tier: 'object' });
					fitHeight(u, heights);
					u.gone = true;
					u.group.visible = false;
					u.group.position.set(0, SUNK, 0);
				}
				// a long row of mannequins may overrun the terraces: then they stand only in the open hall
				const over = wrap(groupsFor('owner'), 'owner').length > rowCount;
				if (over) for (const u of units) if (u.ex.figure) figuresOff.add(u);
				measure();
				raiseShell(FEET[layout], wallFor(layout));
				if (sort === 'owner') arrange('owner');
			},
			() => {}
		);
	}
	/** Mannequins kept out of the terraces, where they would not fit. */
	const figuresOff = new Set<Unit>();
	let disposed = false;

	/**
	 * On a river what goes on land does not stand on the water: a piece on the ground (a horse, a cart)
	 * leaves its row for the near bank, where the visitor stands, all of them in one line along the
	 * shore in their rows' order. Ships stay afloat in their rows, and what rides the air flies over them.
	 */
	function toBank(land: Unit[], slots: Map<Unit, THREE.Vector3>): void {
		if (!river || !land.length) return;
		const GAP = 4;
		const total = land.reduce((sum, u) => sum + u.width, 0) + GAP * (land.length - 1);
		let x = -total / 2;
		const z = river.front + BANK_IN;
		for (const u of land) {
			const at = x + u.width / 2;
			slots.set(u, new THREE.Vector3(at, g.height(at, z), z));
			x += u.width + GAP;
		}
	}

	function arrange(next: GallerySort, jump = false): void {
		sort = next;
		if (next === 'owner') askFigures();
		const all = rowsFor(next);
		// on a river what goes on land leaves the rows for the bank, and a row left empty is no row
		const land = river ? all.flatMap((row) => row.units).filter((u) => u.ex.mount === 'ground') : [];
		const rows = land.length ? all.map((row) => ({ ...row, units: row.units.filter((u) => !land.includes(u)) })).filter((row) => row.units.length) : all;
		const P = layout === 'museum' ? placeFloor(rows, next) : placeStairs(rows, next);
		placed = P;
		placedRows = rows;
		toBank(land, P.slots);
		const stood = [...rows.flatMap((row) => row.units), ...land];
		stood.forEach((u, order) => {
			u.slot.copy(P.slots.get(u)!);
			if (jump) {
				u.group.position.copy(u.slot);
				u.from.copy(u.slot);
				u.to.copy(u.slot);
				u.t = 1;
			} else glide(u, u.slot, order * 0.028);
		});
		laySections(P.sections);
		layLines(P.lines ?? []);
		const widths = P.widths;
		// the rest sink under the floor where they stand, and come up again in their new places
		const standing = new Set(stood);
		for (const u of units) {
			const gone = !standing.has(u);
			if (gone && u === selected) {
				setLit(u, false);
				selected = null;
			}
			if (!gone && u.gone) {
				u.group.visible = true;
				if (!jump) u.group.position.set(u.slot.x, SUNK, u.slot.z);
			}
			u.gone = gone;
			if (!gone) continue;
			u.slot.set(u.group.position.x, SUNK, u.group.position.z);
			if (jump) {
				u.group.position.copy(u.slot);
				u.t = 1;
				u.group.visible = false;
			} else glide(u, u.slot, 0);
		}
		if (layout === 'museum') frameRooms(P.rooms);
		else frameRows(rows, widths);
		frameBoard();
		const places = next === 'nation' || next === 'owner' ? familyPlaces(rows, next) : (P.places ?? []);
		if (jump) {
			paintTitles(rows, P.spots);
			placePlaques(places);
			titlePhase = 2;
			for (const m of titleMat) m.opacity = 1;
		} else {
			nextPlaces = places;
			nextTitles = rows;
			nextSpots = P.spots;
			// mid fade-in, turn round at the same opacity; mid fade-out, carry on
			if (titlePhase >= 1) titlePhase = 2 - titlePhase;
		}
	}
	/* ------------------------------------------------------------ the building */

	// A modern museum in the manner of the Blue House: white marble walls and columns under a broad
	// hip-and-gable roof of blue-glazed tile, glass across the front. Inside, one tall room: a floor of
	// polished stone slabs, plastered walls over a stone dado with marble pilasters, and a coffered
	// ceiling of lit panels. The visitor stays in it.
	const marble = stand.stone;
	const plaster = new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.92, metalness: 0 });
	const dado = new THREE.MeshStandardMaterial({ color: '#8f8a80', roughness: 0.5, metalness: 0, roughnessMap: kit.wornR });
	const floorTex = floorTexture();
	const floorMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: floorTex, roughness: 0.22, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 0.8 });
	const rugMat = new THREE.MeshPhysicalMaterial({ color: '#2a2c31', roughness: 0.3, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
	const ceilTex = ceilingTexture();
	const ceilMat = new THREE.MeshBasicMaterial({ map: ceilTex, color: '#f4f1ea' });
	const beamMat = new THREE.MeshStandardMaterial({ color: '#e6e1d6', roughness: 0.9, metalness: 0 });
	const leather = new THREE.MeshStandardMaterial({ color: '#3a2a22', roughness: 0.55, metalness: 0 });
	const glass = new THREE.MeshStandardMaterial({ color: '#cfe4ee', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
	const frameMat = new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.4, metalness: 0.6 });
	for (const m of [plaster, dado, floorMat, rugMat, ceilMat, beamMat, leather, glass, frameMat, floorTex, ceilTex]) m.userData.owned = true;

	const shell = new THREE.Group();
	shell.name = 'museum';
	group.add(shell);
	const partitions = new THREE.Group();
	partitions.name = 'sections';
	group.add(partitions);
	let roofGroup: THREE.Group | null = null;
	/** Which raising of the shell a loading setting belongs to: a later raising makes an earlier one stale. */
	let settingToken = 0;
	/** The room the camera keeps to: the inside of the walls, under the ceiling. */
	let room: { min: [number, number, number]; max: [number, number, number] } | null = null;

	function slab(parent: THREE.Group, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number): THREE.Mesh {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
		m.position.set(x, y, z);
		m.receiveShadow = true;
		m.castShadow = false;
		m.userData.noAO = mat === glass;
		m.raycast = () => {};
		parent.add(m);
		return m;
	}
	/** Lay a box's texture at a true size on the floor or a wall, `per` metres to a repeat. */
	function tileUV(mesh: THREE.Mesh, per: number): THREE.Mesh {
		const g = mesh.geometry as THREE.BoxGeometry;
		const { width: w, height: h, depth: d } = g.parameters;
		const uv = g.attributes.uv;
		// faces in order: +x, -x, +y, -y, +z, -z, four corners each
		const size: [number, number][] = [
			[d, h],
			[d, h],
			[w, d],
			[w, d],
			[w, h],
			[w, h]
		];
		for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, (uv.getX(f * 4 + i) * size[f][0]) / per, (uv.getY(f * 4 + i) * size[f][1]) / per);
		uv.needsUpdate = true;
		return mesh;
	}
	function clear(parent: THREE.Object3D): void {
		for (const c of [...parent.children]) {
			parent.remove(c);
			// a Blender kit's geometry is shared by every raising (glbSwap marks it kept)
			c.traverse((o) => {
				const geo = (o as THREE.Mesh).geometry;
				if (geo && !geo.userData.keep) geo.dispose();
			});
		}
	}

	/** The open floor's sections: a rectangle of dark polished stone let into the floor under each group, edged in brass. */
	const floorOf = new Map<string, THREE.Material>();
	function sectionMat(color?: string): THREE.Material {
		if (!color) return rugMat;
		let m = floorOf.get(color);
		if (!m) {
			const own = rugMat.clone();
			own.color.set(color);
			own.userData.owned = true;
			floorOf.set(color, own);
			m = own;
		}
		return m;
	}
	function laySections(sections: Section[]): void {
		clear(partitions);
		if (outdoor) return;
		const y = ROW_Y[0];
		for (const [x, z, w, d, color] of sections) {
			slab(partitions, sectionMat(color), x + w / 2, y + 0.004, z + d / 2, w, 0.012, d);
			const t = 0.045;
			for (const [bx, bz, bw, bd] of [
				[x + w / 2, z - t / 2, w + 2 * t, t],
				[x + w / 2, z + d + t / 2, w + 2 * t, t],
				[x - t / 2, z + d / 2, t, d],
				[x + w + t / 2, z + d / 2, t, d]
			])
				slab(partitions, stand.brass, bx, y + 0.006, bz, bw, 0.014, bd);
		}
	}

	/** A family tree's lines, let into the floor: brass for descent, a double line of red lacquer for a marriage. */
	let wedMat: THREE.MeshStandardMaterial | null = null;
	let houseMat: THREE.MeshStandardMaterial | null = null;
	function layLines(lines: Line[]): void {
		if (!lines.length || outdoor) return;
		wedMat ??= new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: 0.35, metalness: 0.2 });
		wedMat.userData.owned = true;
		// a house's outline is pale stone-white, to read apart from the brass of descent and the red of marriage
		houseMat ??= new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.4, metalness: 0.1 });
		houseMat.userData.owned = true;
		const y = ROW_Y[0] + 0.016;
		for (const [x1, z1, x2, z2, kind] of lines) {
			const flat = Math.abs(z2 - z1) < 1e-6;
			const len = flat ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
			const cx = (x1 + x2) / 2;
			const cz = (z1 + z2) / 2;
			const T = kind === 'descent' ? 0.055 : kind === 'sib' ? 0.035 : kind === 'soft' ? 0.04 : kind === 'far' ? 0.06 : kind === 'house' ? 0.05 : 0.032;
			const mat = kind === 'wed' ? wedMat : kind === 'house' ? houseMat : stand.brass;
			if (kind === 'far') {
				// descent that is not from a parent: round dots, close set
				const n = Math.max(1, Math.round(len / 0.2));
				const step = n > 1 ? len / n : 0;
				for (let i = 0; i <= (n > 1 ? n : 0); i++) {
					const t = n > 1 ? -len / 2 + i * step : 0;
					const mesh = flat ? slab(partitions, mat, cx + t, y, cz, T, 0.012, T) : slab(partitions, mat, cx, y, cz + t, T, 0.012, T);
					mesh.castShadow = false;
				}
				continue;
			}
			if (kind === 'soft') {
				// a broken line: short bars with gaps, a bar at each end
				const n = Math.max(1, Math.round((len + 0.14) / 0.36));
				const step = n > 1 ? (len - 0.22) / (n - 1) : 0;
				for (let i = 0; i < n; i++) {
					const t = n > 1 ? -len / 2 + 0.11 + i * step : 0;
					const mesh = flat ? slab(partitions, mat, cx + t, y, cz, 0.22, 0.012, T) : slab(partitions, mat, cx, y, cz + t, T, 0.012, 0.22);
					mesh.castShadow = false;
				}
				continue;
			}
			for (const off of kind === 'wed' ? [-0.045, 0.045] : [0]) {
				const mesh = flat ? slab(partitions, mat, cx, y, cz + off, len + T, 0.012, T) : slab(partitions, mat, cx + off, y, cz, T, 0.012, len + T);
				mesh.castShadow = false;
			}
		}
	}

	/** A run of glass between columns, the door left open in the middle when `door` is set. */
	function glazed(parent: THREE.Group, x0: number, x1: number, z: number, h: number, along: 'x' | 'z', door: boolean): void {
		const len = Math.abs(x1 - x0);
		const n = Math.max(2, Math.round(len / 3.4));
		const step = len / n;
		for (let i = 0; i <= n; i++) {
			const t = Math.min(x0, x1) + i * step;
			if (along === 'x') slab(parent, marble, t, h / 2, z, 0.6, h, 0.6);
			else slab(parent, marble, z, h / 2, t, 0.6, h, 0.6);
		}
		for (let i = 0; i < n; i++) {
			const mid = Math.min(x0, x1) + (i + 0.5) * step;
			if (door && Math.abs(mid) < step * 0.6) continue;
			if (along === 'x') slab(parent, glass, mid, h / 2, z, step - 0.6, h - 0.2, 0.04);
			else slab(parent, glass, z, h / 2, mid, 0.04, h - 0.2, step - 0.6);
			for (const y of [2.6, h * 0.62]) {
				if (along === 'x') slab(parent, frameMat, mid, y, z, step - 0.6, 0.06, 0.08);
				else slab(parent, frameMat, z, y, mid, 0.08, 0.06, step - 0.6);
			}
		}
	}

	/** The hall's name in brass on the back wall. */
	function wallSign(parent: THREE.Group, x: number, y: number, z: number, wide: number): void {
		if (!cfg.sign) return;
		const [c, cg] = paintCanvas(2048, 640);
		cg.clearRect(0, 0, 2048, 640);
		cg.textAlign = 'center';
		cg.textBaseline = 'middle';
		const grad = cg.createLinearGradient(0, 80, 0, 560);
		grad.addColorStop(0, '#f1d591');
		grad.addColorStop(0.5, '#c79a45');
		grad.addColorStop(1, '#e9c777');
		cg.fillStyle = grad;
		cg.font = '700 330px "Noto Serif KR", "Nanum Myeongjo", "Apple SD Gothic Neo", serif';
		cg.fillText(cfg.sign.ko, 1024, 250);
		cg.font = '500 92px "Noto Serif", Georgia, serif';
		const en = cfg.sign.en.toUpperCase().split('').join('  ');
		cg.fillText(en, 1024, 520);
		cg.fillRect(724, 440, 600, 5);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		tex.userData.owned = true;
		const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, metalness: 0.55, emissive: '#6b4f1c', emissiveMap: tex, emissiveIntensity: 0.35, depthWrite: false });
		mat.userData.owned = true;
		const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * 640) / 2048), mat);
		m.position.set(x, y, z);
		m.raycast = () => {};
		parent.add(m);
	}

	/** A museum bench: a leather seat on a brushed steel frame. */
	function bench(parent: THREE.Group, x: number, z: number, turn = false): void {
		const L = 1.9;
		const D = 0.56;
		const [sx, sz] = turn ? [D, L] : [L, D];
		slab(parent, leather, x, 0.06 + 0.4, z, sx, 0.09, sz).castShadow = true;
		slab(parent, frameMat, x, 0.06 + 0.345, z, sx - 0.04, 0.03, sz - 0.04);
		for (const e of [-1, 1]) {
			const leg = turn ? slab(parent, frameMat, x, 0.06 + 0.165, z + e * (L / 2 - 0.12), D - 0.1, 0.33, 0.04) : slab(parent, frameMat, x + e * (L / 2 - 0.12), 0.06 + 0.165, z, 0.04, 0.33, D - 0.1);
			leg.castShadow = true;
		}
	}

	/** The river in place of the building: the water from bank to bank, and a timber jetty out along the rows' left ends. */
	function layRiver(f: Foot): void {
		if (!river) return;
		const y = ROW_Y[0] - WATER_DROP;
		const water = new THREE.Mesh(
			flat(
				[
					[-260, river.back - 4],
					[260, river.back - 4],
					[260, river.front + 4],
					[-260, river.front + 4]
				],
				y
			),
			(riverMat ??= riverWater(river.front, river.back)).material
		);
		water.receiveShadow = true;
		water.raycast = () => {};
		water.userData.noAO = true;
		shell.add(water);
		// the jetty: planks on two lines of piles, from the near bank out past the last row, where the row banners stand
		const wood = jettyWood ??= new THREE.MeshStandardMaterial({ color: '#7a5a3c', roughness: 0.85 });
		wood.userData.owned = true;
		const jx = -hallW / 2 + 0.5;
		const z0 = Math.min(f.z0, river.back + 6);
		const z1 = river.front + 3;
		const len = z1 - z0;
		slab(shell, wood, jx, ROW_Y[0] - 0.08, (z0 + z1) / 2, 3.2, 0.16, len).castShadow = true;
		for (let z = z0 + 0.4; z < z1; z += 2.4)
			for (const sx of [-1.45, 1.45]) {
				const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4, 10), wood);
				pile.position.set(jx + sx, ROW_Y[0] - 1.9, z);
				pile.castShadow = true;
				pile.raycast = () => {};
				shell.add(pile);
			}
		for (const sx of [-1.55, 1.55]) slab(shell, wood, jx + sx, ROW_Y[0] + 0.45, (z0 + z1) / 2, 0.1, 0.1, len);
		room = null;
	}
	let jettyWood: THREE.MeshStandardMaterial | null = null;
	/** The river's own water, Blender's ocean waves drifting on it (riverWater.ts). */
	let riverMat: RiverWater | null = null;

	/** Raise the building round the floor this layout needs. */
	function raiseShell(f: Foot, wallH: number): void {
		clear(shell);
		if (roofGroup) {
			group.remove(roofGroup);
			roofGroup.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
			roofGroup = null;
		}
		if (river) return layRiver(f);
		if (cfg.open) {
			room = null;
			return;
		}
		const W = f.x1 - f.x0;
		const D = f.z1 - f.z0;
		const cx = (f.x0 + f.x1) / 2;
		const cz = (f.z0 + f.z1) / 2;
		const T = 0.5;
		// a white stylobate, the polished floor on it: slabs a metre and a half square
		slab(shell, marble, cx, -0.12, cz, W + 2 * T + 2.4, 0.3, D + 2 * T + 2.4);
		// what the hall's setting stands in for, once its kit has loaded
		const inside: THREE.Object3D[] = [];
		const mark = () => shell.children.length;
		let from = mark();
		const keep = () => {
			inside.push(...shell.children.slice(from));
			from = mark();
		};
		tileUV(slab(shell, floorMat, cx, -0.02, cz, W, 0.16, D), 3);
		keep();
		for (let i = 0; i < 3; i++) slab(shell, marble, cx, -0.2 + i * 0.07, f.z1 + T + 1.2 + (3 - i) * 0.45, 9, 0.14, 0.45);
		// walls: marble outside; inside, plaster over a stone dado with a brass rail, marble pilasters and a cornice
		const DADO = 1.05;
		const inner = (x: number, z: number, w: number, d: number): void => {
			slab(shell, plaster, x, wallH / 2, z, w, wallH, d);
			const thick = 0.05;
			slab(shell, dado, x, DADO / 2 + 0.06, z, w + (w > d ? 0 : thick), DADO, d + (d > w ? 0 : thick));
			slab(shell, stand.brass, x, DADO + 0.075, z, w + (w > d ? 0 : thick + 0.02), 0.03, d + (d > w ? 0 : thick + 0.02));
			slab(shell, marble, x, wallH - 0.3, z, w + (w > d ? 0 : 0.16), 0.6, d + (d > w ? 0 : 0.16));
		};
		slab(shell, marble, cx, wallH / 2, f.z0 - T / 2, W + 2 * T, wallH, T);
		from = mark();
		inner(cx, f.z0 + 0.03, W, 0.06);
		const pil = (n: number) => Math.max(2, Math.round(n / 6.5));
		for (let i = 0, n = pil(W); i <= n; i++) slab(shell, marble, f.x0 + (i * W) / n, wallH / 2, f.z0 + 0.14, 0.72, wallH, 0.22);
		keep();
		for (const [x, sgn] of [
			[f.x0, -1],
			[f.x1, 1]
		] as [number, number][]) {
			if (cfg.glassSides) glazed(shell, f.z0, f.z1, x + (sgn * T) / 2, wallH, 'z', false);
			else {
				slab(shell, marble, x + (sgn * T) / 2, wallH / 2, cz, T, wallH, D);
				from = mark();
				inner(x - sgn * 0.03, cz, 0.06, D);
				for (let i = 0, n = pil(D); i <= n; i++) slab(shell, marble, x - sgn * 0.14, wallH / 2, f.z0 + (i * D) / n, 0.22, wallH, 0.72);
				keep();
			}
		}
		// the front: marble columns, glass between, the doors open in the middle
		glazed(shell, f.x0, f.x1, f.z1 + T / 2, wallH, 'x', true);
		// a marble lintel round the top, which the roof sits on
		slab(shell, marble, cx, wallH + 0.25, f.z1 + T / 2, W + 2 * T, 0.5, T);
		slab(shell, marble, cx, wallH + 0.25, f.z0 - T / 2, W + 2 * T, 0.5, T);
		slab(shell, marble, f.x0 - T / 2, wallH + 0.25, cz, T, 0.5, D);
		slab(shell, marble, f.x1 + T / 2, wallH + 0.25, cz, T, 0.5, D);
		// the ceiling: lit coffers two metres square, with deep beams across the room
		from = mark();
		const lid = tileUV(slab(shell, ceilMat, cx, wallH + 0.03, cz, W, 0.06, D), 2);
		lid.receiveShadow = false;
		for (let i = 1, n = Math.max(2, Math.round(D / 6)); i < n; i++) slab(shell, beamMat, cx, wallH - 0.22, f.z0 + (i * D) / n, W, 0.44, 0.34).receiveShadow = false;
		for (let i = 1, n = Math.max(2, Math.round(W / 8)); i < n; i++) slab(shell, beamMat, f.x0 + (i * W) / n, wallH - 0.16, cz, 0.3, 0.32, D).receiveShadow = false;
		keep();
		if (cfg.setting) {
			const token = ++settingToken;
			settingInto(shell, cfg.setting, f, wallH, inside, () => token === settingToken);
		}
		// the hall's name on the back wall, above the dado
		wallSign(shell, cx, Math.min(wallH - 2.2, Math.max(4.4, wallH * 0.62)), f.z0 + 0.075, Math.min(13, W * 0.4));
		// benches in the lobby, either side of the way in, and along the side aisles
		for (const sgn of [-1, 1]) {
			bench(shell, cx + sgn * 4.2, f.z1 - 2.6);
			bench(shell, f.x0 + (sgn > 0 ? W - 1.7 : 1.7), cz + 2, true);
			bench(shell, f.x0 + (sgn > 0 ? W - 1.7 : 1.7), cz - 5, true);
		}
		// the roof: blue-glazed tile, hip and gable; the ridge runs the long way
		const rb = new Builder();
		const deep = D > W;
		roof(rb, at(cx, 0, cz, deep ? Math.PI / 2 : 0), { kind: 'hipgable', w: (deep ? D : W) + 2 * T, d: (deep ? W : D) + 2 * T, over: 1.6, y0: wallH + 0.5, h: THREE.MathUtils.clamp(Math.min(W, D) * 0.3, 3, 7.5), tint: '#2d66c4' });
		roofGroup = rb.build(s.p);
		roofGroup.name = 'roof';
		roofGroup.traverse((o) => {
			o.castShadow = false;
			o.raycast = () => {};
		});
		group.add(roofGroup);
		room = { min: [f.x0 + 0.6, 0.4, f.z0 + 0.6], max: [f.x1 - 0.6, wallH - 0.75, f.z1 - 0.5] };
	}

	/** Walls clear the tallest piece: a hall of ships stands as high as their masts. */
	const tallest = units.reduce((m, u) => Math.max(m, u.top0), 0);
	const wallFor = (lay: HallLayout) => Math.max(lay === 'stairs' ? ROW_Y[rowCount - 1] + 7 : 8.4, tallest + 2.5);

	/** The whole-hall camera for the layout: from just inside the doors, high under the ceiling. */
	function frameBoard(): void {
		const v = views[0];
		const f = FEET[layout];
		const D = f.z1 - f.z0;
		const H = wallFor(layout);
		if (layout === 'stairs' || outdoor) {
			v.pos = [...STAIRS_BOARD.pos];
			v.target = [...STAIRS_BOARD.target];
			v.fov = STAIRS_BOARD.fov;
			return;
		}
		v.pos = [0, H - 1.6, f.z1 - 1.4];
		v.target = [0, 0.4, f.z1 - D * 0.52];
		v.fov = 58;
	}

	/** A section's camera: from the aisle before it, above head height, looking across its lines. */
	function frameRooms(rooms: Room[]): void {
		const H = wallFor('museum');
		rooms.forEach((sec, r) => {
			const v = views[r + 1];
			v.en = sec.count ? sec.en : '';
			v.ko = sec.count ? sec.ko : '';
			const cx = sec.x + sec.w / 2;
			const front = sec.z + sec.d;
			v.pos = [cx, Math.min(H - 1.2, 2.9 + sec.d * 0.3), front + 3.4 + sec.d * 0.2];
			v.target = [cx, 0.95, sec.z + sec.d * 0.46];
			v.fov = 46;
		});
	}

	// every sort's sections fit in one building: measure them all once, and again when the mannequins come
	function measure(): void {
		const was = only;
		const lay = layout;
		only = false;
		let m: Foot | null = null;
		layout = 'museum';
		for (const so of sorts) {
			const f = footOf(placeFloor(rowsFor(so), so), 'museum');
			m = m ? unionFoot(m, f) : f;
		}
		layout = 'stairs';
		FEET.museum = m!;
		FEET.stairs = unionFoot(FEET.stairs ?? footOf(placeStairs(rowsFor(sorts[0]), sorts[0]), 'stairs'), footOf(placeStairs(rowsFor(sorts[0]), sorts[0]), 'stairs'));
		layout = lay;
		only = was;
	}
	measure();
	raiseShell(FEET.stairs, wallFor('stairs'));

	arrange(cfg.start?.sort ?? 'category', true);

	const walk = (mode: GallerySort): string[] => rowsFor(mode).flatMap((row) => row.units.map((u) => u.ex.id));
	const walks: Record<GallerySort, string[]> = { category: walk('category'), nation: walk('nation'), kind: walk('kind'), gender: walk(cfg.genderRows ? 'gender' : 'category'), tier: walk(cfg.tiers ? 'tier' : 'category'), owner: walk(cfg.owners ? 'owner' : 'category'), truth: walk(cfg.tiers ? 'truth' : 'category'), group: walk(cfg.casts?.length ? 'group' : 'category'), clan: walk(cfg.kin ? 'clan' : 'category') };

	const gallery: Gallery = {
		items: EXHIBITS.map(
			(ex): GalleryItem => ({
				rank: { category: walks.category.indexOf(ex.id), nation: walks.nation.indexOf(ex.id), kind: walks.kind.indexOf(ex.id), gender: walks.gender.indexOf(ex.id), tier: walks.tier.indexOf(ex.id), owner: walks.owner.indexOf(ex.id), truth: walks.truth.indexOf(ex.id), group: walks.group.indexOf(ex.id), clan: walks.clan.indexOf(ex.id) },
				id: ex.id,
				en: ex.en,
				ko: ex.ko,
				nation: { id: ex.nation, en: NATIONS[ex.nation].en, ko: NATIONS[ex.nation].ko, color: NATIONS[ex.nation].silk },
				category: { id: ex.category, en: CATEGORIES[ex.category].en, ko: CATEGORIES[ex.category].ko },
				status: ex.status,
				date: ex.date,
				size: ex.size,
				where: ex.where,
				note: ex.note,
				unique: isUnique(ex),
				posed: !!ex.posed,
				mark: cfg.tiers ? { en: cfg.tiers[tierOf(ex)].one, ko: cfg.tiers[tierOf(ex)].ko, seal: cfg.tiers[tierOf(ex)].seal } : ex.unique ? cfg.marks.unique : cfg.marks.common,
				tier: cfg.tiers ? { id: tierOf(ex), en: cfg.tiers[tierOf(ex)].one, ko: cfg.tiers[tierOf(ex)].ko } : undefined,
				owner: ex.owner && cfg.owners?.[ex.owner] ? { id: ex.owner, ...cfg.owners[ex.owner] } : undefined,
				look: ex.look,
				story: ex.story,
				board: ex.board,
				family: ex.family && cfg.families?.[ex.family] ? { id: ex.family, ...cfg.families[ex.family] } : undefined,
				wears: cfg.wears && ex.wears?.length ? ex.wears.map((id) => ({ site: cfg.wears!.site, id, ...cfg.wears!.find(id) })) : undefined
			})
		),
		sorts,
		groups: cfg.casts?.map((g) => ({ id: g.id, en: g.en, ko: g.ko, count: g.members.length })),
		get picked() {
			return picked;
		},
		setGroups(ids) {
			const next = ids.filter((id) => cfg.casts?.some((g) => g.id === id));
			if (next.join() === picked.join()) return;
			picked = next;
			if (sort === 'group') arrange(sort);
		},
		start: { sort: cfg.start?.sort ?? 'category', only: cfg.start?.only ?? false },
		get sort() {
			return sort;
		},
		arrange,
		get layout() {
			return layout;
		},
		setLayout(next) {
			if (next === layout) return;
			if (selected) {
				setLit(selected, false);
				selected = null;
			}
			layout = next;
			terraces.visible = next === 'stairs' && !outdoor;
			raiseShell(FEET[next], wallFor(next));
			arrange(sort);
		},
		plan(): HallPlan {
			const f = FEET[layout];
			return {
				layout,
				bounds: { x: f.x0, z: f.z0, w: f.x1 - f.x0, d: f.z1 - f.z0 },
				rooms: (placed?.rooms ?? []).map((r, i) => ({ ...r, view: `row-${i}`, ids: (placedRows[i]?.units ?? []).map((u) => u.ex.id) })).filter((r) => r.count),
				items: units.filter((u) => !u.gone).map((u) => ({ id: u.ex.id, x: u.slot.x, z: u.slot.z, color: nationColor(u.ex.tie ?? u.ex.nation) }))
			};
		},
		get only() {
			return only;
		},
		setOnly(on) {
			if (on === only) return;
			only = on;
			arrange(sort);
		},
		get posed() {
			return posed;
		},
		heights: EXHIBITS.some((ex) => ex.height && ex.height.true !== ex.height.even),
		get trueHeights() {
			return heights;
		},
		setTrueHeights(on) {
			if (on === heights) return;
			heights = on;
			for (const u of units) fitHeight(u, on);
		},
		sheaths: EXHIBITS.some((ex) => ex.sheath),
		get sheathed() {
			return sheathed;
		},
		setSheathed(on) {
			if (on === sheathed) return;
			sheathed = on;
			for (const u of units) {
				const sh = u.sheath;
				if (!sh) continue;
				// sheathed, the sword sits in its scabbard where the pair's middle was; drawn, they stand side by side
				u.piece.position.copy(on ? sh.put : sh.drawn.blade);
				sh.group.position.copy(on ? sh.put : sh.drawn.sheath);
			}
		},
		setPosed(on) {
			if (on === posed) return;
			posed = on;
			for (const u of units) {
				if (!u.ex.posed) continue;
				if (on && !u.posed) {
					// the twin stands where the piece stands, at the same scale on the same holder
					const twin = u.ex.posed(mats);
					twin.scale.copy(u.piece.scale);
					twin.position.copy(u.piece.position);
					twin.rotation.copy(u.piece.rotation);
					twin.traverse((o) => {
						if ((o as THREE.Mesh).isMesh) o.castShadow = true;
					});
					addGodEffects(u.ex.id, twin);
					u.holder.add(twin);
					u.posed = twin;
				}
				u.piece.visible = !on;
				if (u.posed) u.posed.visible = on;
			}
			// a twin built while its piece is lit joins it in the light
			if (selected) setLit(selected, true);
		},
		select(id) {
			const next = id ? (units.find((u) => u.ex.id === id && !u.gone) ?? null) : null;
			if (next === selected) return;
			// the piece stays where it stands: the camera goes to it, and the rest of the hall dims
			if (selected) setLit(selected, false);
			selected = next;
			if (next) setLit(next, true);
		},
		pick(ray) {
			const hit = ray.intersectObjects(proxies, false).find((h) => !units.find((u) => u.ex.id === h.object.userData.exhibit)?.gone);
			return hit ? (hit.object.userData.exhibit as string) : null;
		},
		focus(id) {
			const u = units.find((x) => x.ex.id === id);
			if (!u) return null;
			// framed where it stands (or is gliding to), lifted; it turns, so its width is its widest side
			const at = u.t < 1 ? u.to : u.group.position;
			return {
				center: [at.x + u.home.x, at.y + u.home.y + u.rise, at.z + u.home.z],
				size: [Math.max(u.size.x, u.size.z), u.size.y],
				yaw: u.ex.yaw ?? 0.28
			};
		}
	};

	// outside: what the hall holds, shown at its door
	const outer = unionFoot(FEET.stairs, FEET.museum);
	const yard = new THREE.Group();
	yard.name = 'grounds';
	group.add(yard);
	cfg.grounds?.({ group: yard, b: s.b, forest: s.forest, mats, exhibits: EXHIBITS, foot: outer });
	yard.traverse((o) => (o.raycast = () => {}));

	s.root.add(group);

	const site = assemble({
		...s,
		views,
		center: [(outer.x0 + outer.x1) / 2, (outer.z0 + outer.z1) / 2],
		radius: Math.max(15, Math.hypot(outer.x1 - outer.x0, outer.z1 - outer.z0) / 2 + 6),
		haze: outdoor ? '#c3dcf0' : '#e0e6ea',
		// on a river the pieces stand under a clear blue sky: deep overhead, pale at the horizon, the air far-seeing
		realm: outdoor
			? { top: '#3273cc', bottom: '#a9cdee', fog: '#c3dcf0', fogNear: cfg.open ? 900 : 320, fogFar: cfg.open ? 4200 : 1600, sun: '#fff6e6', sunI: 2.1, hemi: '#dcebf7', ground: '#7d8f62', hemiI: 0.4, env: 1, exposure: 0.9, bloom: 0.08, light: 'day' }
			: {
			// A clear, cool day over the museum's lawn; metals still mirror a lit studio room rather than this gradient
			top: '#dbe6f0',
			bottom: '#c9d2d8',
			fog: '#dfe6ea',
			fogNear: 70,
			fogFar: 240,
			sun: '#fff8ee',
			sunI: 1.9,
			hemi: '#f2f5f8',
			ground: '#8d9488',
			hemiI: 0.28,
			env: 1,
			exposure: 0.86,
			bloom: 0.1,
			light: 'day',
			studio: true
		}
	});

	/* ------------------------------------------------------------ per frame */

	let windOn = true;
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	const baseDispose = site.dispose;
	const TAU = Math.PI * 2;

	site.setLayers = (on) => {
		baseLayers(on);
		windOn = on.wind;
	};

	// the visitor stays in the room: the scene keeps the camera inside these walls and under this ceiling
	site.bounds = () => room;

	site.tick = (t, dt) => {
		baseTick(t, dt);
		// the site rises out of the ground when it opens; the roof comes up through the room, so it waits until the walls stand
		if (roofGroup) roofGroup.visible = s.p.rise.uRise.value >= 1;
		if (riverMat) riverMat.time.value = t;
		if (river)
			// the ships ride the river: a slow heave, a little roll
			units.forEach((u, i) => {
				if (u.ex.mount !== 'dock') return;
				u.piece.position.y = Math.sin(t * 0.7 + i * 1.7) * 0.05;
				u.piece.rotation.x = Math.sin(t * 0.55 + i * 2.3) * 0.012;
			});
		const d = Math.max(0, Math.min(0.1, dt));
		WIND.t.value = t;
		WIND.k.value += ((windOn ? 1 : 0) - WIND.k.value) * Math.min(1, d * 1.6);

		if (moving) {
			let busy = false;
			for (const u of units) {
				if (u.t >= 1) continue;
				busy = true;
				if (u.delay > 0) {
					u.delay -= d;
					continue;
				}
				u.t = Math.min(1, u.t + d / GLIDE);
				const k = ease(u.t);
				// stands rise over one another instead of sliding through
				const arc = Math.sin(k * Math.PI) * Math.min(0.75, 0.16 + u.from.distanceTo(u.to) * 0.085);
				u.group.position.lerpVectors(u.from, u.to, k);
				if (!u.gone && u.from.y > SUNK + 0.01) u.group.position.y += arc;
				if (u.gone && u.t >= 1) u.group.visible = false;
			}
			moving = busy;
		}
		// on the open lawn a picked site is a place to go to, not a piece to set apart: nothing dims
		const veilWant = selected && !cfg.open ? 1 : 0;
		const veilMoving = veilK !== veilWant;
		if (veilMoving) {
			veilK += (veilWant - veilK) * Math.min(1, d * 3.4);
			if (Math.abs(veilWant - veilK) < 0.002) veilK = veilWant;
			veilMat.uniforms.uA.value = VEIL_DARK * veilK;
			// painted (cel) skins under the veil dim by this; see CEL.veil
			CEL.veil.value = VEIL_DARK * veilK;
			veil.visible = veilK > 0;
		}
		if (titlePhase < 2 || veilMoving) {
			const before = titlePhase;
			titlePhase = Math.min(2, titlePhase + d / 0.45);
			if (before < 1 && titlePhase >= 1 && nextTitles) {
				paintTitles(nextTitles, nextSpots);
				placePlaques(nextPlaces);
				nextTitles = null;
			}
			// the banners' painted faces draw after the veil, so they dim with it by hand
			const o = (titlePhase < 1 ? 1 - titlePhase : titlePhase - 1) * (1 - 0.85 * veilK);
			for (const m of titleMat) m.opacity = o;
		}

		// the picked piece floats off its mount and turns once every fourteen seconds; the rest settle back
		for (const u of units) {
			const want = u === selected ? 1 : 0;
			if (u.lift !== want) {
				u.lift += (want - u.lift) * Math.min(1, d * 5);
				if (Math.abs(want - u.lift) < 0.0015) u.lift = want;
			}
			// a whole site on the ground is looked at where it lies: it does not turn
			if (u === selected && u.ex.mount !== 'ground') u.spin += d * (TAU / 14) * u.lift;
			else if (u.spin !== 0) {
				const rest = Math.round(u.spin / TAU) * TAU;
				u.spin += (rest - u.spin) * Math.min(1, d * 4.5);
				if (Math.abs(rest - u.spin) < 0.002) u.spin = 0;
			}
			u.pivot.position.y = u.home.y + u.lift * (u.rise + Math.sin(t * 1.1) * 0.004);
			u.pivot.rotation.y = u.spin;
			}

		const want = selected ? 9 : 0;
		spot.intensity += (want - spot.intensity) * Math.min(1, d * 4);
		if (selected) {
			const p = selected.group.position;
			spot.target.position.set(p.x + selected.home.x, p.y + selected.home.y + selected.rise, p.z + selected.home.z);
			spot.position.set(p.x + 0.5, p.y + selected.home.y + selected.rise + 1.5, p.z + 1.1);
		}
	};

	Object.defineProperty(site, 'live', {
		get: () => moving || units.some((u) => u.lift > 0 || u.spin !== 0) || !!cfg.live?.()
	});
	site.gallery = gallery;

	site.dispose = () => {
		disposed = true;
		CEL.veil.value = 0;
		for (const m of floorOf.values()) m.dispose();
		kit.dispose();
		baseDispose();
	};

	return site;
}
