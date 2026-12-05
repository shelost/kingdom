import * as THREE from 'three';
import { at, box, roof, Builder } from './kit';
import { startSite, assemble } from './common';
import type { BuildOptions, Gallery, GalleryItem, GallerySort, HallLayout, HallPlan, LabelStatus, SiteBuild, View } from './types';
import { crownMaterials } from './crownModels';
import { addGodEffects } from './godEffects';
import { JUMONG_BOW, relicMaterials, type RelicMats } from './relicModels';
import { WIND, metalMaterial, paintCanvas, silkMaterial, surfaceKit, tableclothGeo, windify } from './relicSurface';

/**
 * An open-air museum hall. Every piece stands at true size on a stand draped in its nation's silk,
 * one row to a terrace. The stands re-sort by category, by nation, or by whether a piece is one of a
 * kind, and a picked piece comes to the front, lifts off its mount and turns under a spot.
 *
 * A hall is described by a `HallSpec`: its exhibits and how they group into rows under each sort.
 */

export type Nation = 'silla' | 'baekje' | 'goguryeo' | 'gaya' | 'buyeo' | 'samhan' | 'tang' | 'yamato' | 'joseon' | 'tamla' | 'abroad' | 'north' | 'myth';
export type MountKind = 'crown' | 'cap' | 'helm' | 'sword' | 'bow' | 'bell' | 'pole' | 'easel' | 'vessel' | 'hang' | 'rack' | 'mannequin';

/**
 * Silk per nation (aligned with KINGDOMS in src/lib/people.ts). Buyeo keeps its white; what all of
 * Samhan shares stands on black; what belongs to no kingdom but to the myths stands on sky celadon.
 */
export const NATIONS: Record<Nation, { en: string; ko: string; silk: string; sheen: string }> = {
	silla: { en: 'Silla', ko: '신라', silk: '#1f4c9e', sheen: '#7fb0ff' },
	baekje: { en: 'Baekje', ko: '백제', silk: '#b8741a', sheen: '#ffd57e' },
	goguryeo: { en: 'Goguryeo', ko: '고구려', silk: '#8d1217', sheen: '#f0646a' },
	gaya: { en: 'Gaya', ko: '가야', silk: '#572da2', sheen: '#b99cff' },
	buyeo: { en: 'Buyeo', ko: '부여', silk: '#e4decd', sheen: '#ffffff' },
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
	/** Ids of pieces in the hall named by `HallSpec.wears` that this one wears or carries, as the same models. */
	wears?: string[];
	board?: string;
	make: (mats: RelicMats) => THREE.Group;
	/** The same figure in its signature pose, built only when the hall's poses are turned on. */
	posed?: (mats: RelicMats) => THREE.Group;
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
	categories: Record<string, { en: string; ko: string; sign?: { en: string; ko: string } }>;
	/** Rows under the nation sort: each row holds one nation or several. */
	nationRows: NationRow[];
	/** The houses its people belong to, by key, named on the floor before them under the nation sort. */
	families?: Record<string, { en: string; ko: string }>;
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
	/** Inner width of a room when the hall stands as a museum of rooms, metres. */
	roomW?: number;
	/** What stands outside the building, so it looks like what it holds: a garden, figures by the door, a great crown. */
	grounds?: (o: HallGrounds) => void;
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

/* ------------------------------------------------------------------ stands */

/** Table top width, depth and height by what stands on it. */
const STAND: Record<MountKind, { w: number; d: number; h: number }> = {
	crown: { w: 0.56, d: 0.56, h: 0.9 },
	cap: { w: 0.56, d: 0.56, h: 0.9 },
	helm: { w: 0.56, d: 0.56, h: 0.9 },
	bell: { w: 0.5, d: 0.5, h: 0.9 },
	sword: { w: 1.04, d: 0.5, h: 0.9 },
	bow: { w: 1.36, d: 0.56, h: 0.9 },
	pole: { w: 0.6, d: 0.6, h: 0.26 },
	easel: { w: 0.56, d: 0.5, h: 0.9 },
	vessel: { w: 0.56, d: 0.56, h: 0.9 },
	hang: { w: 0.46, d: 0.46, h: 0.9 },
	rack: { w: 0.86, d: 0.5, h: 0.9 },
	mannequin: { w: 0.8, d: 0.8, h: 0.2 }
};

const SLAB = 0.05;
/** Swords lie on two cradles, point raised 20° to the right. */
const SWORD_TILT = Math.PI * 0.11;
const SWORD_REST = 0.2;
/** Flat pieces stand upright on a brass rail, this far above the cloth. */
const EASEL_FOOT = 0.05;
/** How far above the table the earrings' pegs stand. */
const HANG_H = 0.2;

type StandMats = {
	silk: THREE.Material;
	trim: THREE.Material;
	brass: THREE.Material;
	stone: THREE.Material;
	core: THREE.Material;
	/** The nation-coloured border round the foot of a stand, for a piece that has a `tie`. */
	rim?: THREE.Material;
};

/** A nation's colour on dark ground: the black of all Samhan is drawn in grey. */
const nationColor = (n: Nation) => (n === 'samhan' ? '#8a8a96' : NATIONS[n].silk);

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
function plaqueTexture(ex: ExhibitSpec, marks: HallSpec['marks']): THREE.CanvasTexture {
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
	// a one-of-a-kind relic carries a vermilion seal (寶, treasure); a kind of thing many people wore carries none
	const room = ex.unique ? 566 : 676;
	if (ex.unique) {
		g.fillStyle = '#b3261a';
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
		g.fillText(marks.unique.seal, 692, 84);
		g.font = '600 19px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';
		g.fillStyle = '#e0a79c';
		g.fillText(marks.unique.en.toUpperCase(), 692, 150);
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
 * One stand: a stone slab, a table under a draped silk cloth with a gold-thread border, the mount
 * its piece needs, and a caption plate on the front of the top. Returns where the piece's origin sits.
 */
function buildStand(ex: ExhibitSpec, m: StandMats, marks: HallSpec['marks'], seed: number, swordLength: number, fit: THREE.Vector3): { group: THREE.Group; mountY: number } {
	const grp = new THREE.Group();
	const { w, d, h } = STAND[ex.mount];
	const brass = (geo: THREE.BufferGeometry, x: number, y: number, z: number): THREE.Mesh => {
		const mesh = new THREE.Mesh(geo, m.brass);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		grp.add(mesh);
		return mesh;
	};

	const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, SLAB, d + 0.12), m.stone);
	slab.position.y = SLAB / 2;
	slab.castShadow = true;
	slab.receiveShadow = true;
	grp.add(slab);
	if (m.rim) {
		// a border of the nation's colour laid round the edge of the slab, outside the cloth, on a thin black frame so the pale nations show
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
	const core = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, h - SLAB - 0.01, d - 0.02), m.core);
	core.position.y = SLAB + (h - SLAB - 0.01) / 2;
	grp.add(core);

	const { cloth, trim } = tableclothGeo(w / 2, d / 2, h - SLAB - 0.016, seed);
	const silk = new THREE.Mesh(cloth, m.silk);
	silk.position.y = h;
	silk.castShadow = true;
	silk.receiveShadow = true;
	grp.add(silk);
	const border = new THREE.Mesh(trim, m.trim);
	border.position.y = h;
	grp.add(border);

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

	// the caption plate: on a low stand it stands upright on the slab in front of the cloth, where it is
	// read standing; on a table it leans back on a brass wedge at the front of the top
	const low = h < 0.5;
	const plateW = low ? Math.min(0.6, w * 0.74) : Math.min(0.34, w * 0.6);
	const plateH = (plateW * 232) / 768;
	const plate = new THREE.Group();
	if (low) {
		plate.position.set(0, SLAB + plateH / 2 + 0.006, d / 2 + 0.042);
		plate.rotation.x = -0.1;
	} else {
		plate.position.set(ex.mount === 'bow' ? -w * 0.28 : ex.mount === 'rack' ? w * 0.26 : 0, deck + plateH * 0.42 + 0.004, d / 2 - 0.05);
		plate.rotation.x = -0.62;
	}
	const back = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.012, plateH + 0.012, 0.006), m.brass);
	back.castShadow = true;
	plate.add(back);
	const faceMat = new THREE.MeshStandardMaterial({ map: plaqueTexture(ex, marks), roughness: 0.42, metalness: 0.25 });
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

/** Runs of one family standing side by side: the index of each run's first unit and its length (0 for no family). */
function familyRuns(units: { ex: ExhibitSpec }[]): [number, number][] {
	const out: [number, number][] = [];
	let i = 0;
	while (i < units.length) {
		const f = units[i].ex.family;
		let j = i;
		while (f && j + 1 < units.length && units[j + 1].ex.family === f && units[j + 1].ex.nation === units[i].ex.nation) j++;
		out.push([i, f ? j - i + 1 : 0]);
		i = j + 1;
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
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function buildHall(cfg: HallSpec, _opts: BuildOptions): SiteBuild {
	const EXHIBITS = cfg.exhibits;
	const CATEGORIES = cfg.categories;
	const CATEGORY_ORDER = Object.keys(CATEGORIES);
	const rowCount = Math.max(CATEGORY_ORDER.length, cfg.nationRows.length, cfg.kindRows.length, cfg.genderRows?.length ?? 0);
	const pitch = cfg.pitch ?? 1.7;
	const step = cfg.step ?? 0.18;
	const hallW = cfg.width ?? 12.6;
	const ROW_Z = Array.from({ length: rowCount }, (_, i) => -i * pitch);
	const ROW_Y = Array.from({ length: rowCount }, (_, i) => 0.06 + i * step);

	// the building stands on a pale stone plaza in a lawn; its own floor covers the plaza inside
	const g = {
		height: () => 0,
		color: (x: number, z: number) => (Math.abs(x) < 10 && z > 6 && z < 42 ? '#d9d6cf' : (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? '#7c9a58' : '#78965a'),
		cover: () => 0
	};

	const s = startSite(cfg.id, g, {
		near: { minX: -44, maxX: 44, minZ: -90, maxZ: 40 },
		cell: 2,
		far: 160,
		farCell: 8,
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
		trim: windify(metalMaterial(kit, { color: '#f0c670', roughness: 0.5, bump: 0.5 }), true),
		brass: metalMaterial(kit, { color: '#d9b572', roughness: 0.34, bump: 0.08 }),
		stone: new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.5, metalness: 0, roughnessMap: kit.wornR }),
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

	const group = new THREE.Group();
	group.name = cfg.id;
	group.add(terraces);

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
	const VEIL_ORDER = 999;
	const LIT_ORDER = 1000;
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

	EXHIBITS.forEach((ex, i) => {
		const piece = ex.make(mats);
		piece.scale.setScalar(ex.scale ?? 1);

		// a sword lies along its cradles, centred on its own length
		let swordLength = 0;
		if (ex.mount === 'sword') {
			const local = bounds.setFromObject(piece);
			swordLength = local.max.y - local.min.y;
			const mid = (local.max.y + local.min.y) / 2;
			piece.rotation.z = SWORD_TILT - Math.PI / 2;
			piece.position.set(-mid * Math.cos(SWORD_TILT), -mid * Math.sin(SWORD_TILT), 0);
		}

		// a flat piece stands upright on its rail: centred, its foot on the brass
		const fit = bounds.setFromObject(piece).getSize(new THREE.Vector3());
		if (ex.mount === 'easel') piece.position.set(-(bounds.min.x + bounds.max.x) / 2, EASEL_FOOT - bounds.min.y, -(bounds.min.z + bounds.max.z) / 2);

		const unit = new THREE.Group();
		unit.name = `exhibit-${ex.id}`;
		const { group: standGroup, mountY } = buildStand(ex, { ...stand, silk: silkByNation[ex.nation], rim: ex.tie ? rimFor(ex.tie) : undefined }, cfg.marks, 11 + i * 7.3, swordLength, fit);
		unit.add(standGroup);

		// the piece hangs from a pivot at its own centre, so it can lift and turn in place
		const holder = new THREE.Group();
		holder.position.y = mountY + (ex.seat ?? 0);
		holder.add(piece);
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

		const { w, d } = STAND[ex.mount];
		const top = pBox.max.y + 0.04;
		const proxy = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, size.x) + 0.06, top, Math.max(d, size.z) + 0.06), proxyMat);
		proxy.position.y = top / 2;
		proxy.userData.exhibit = ex.id;
		unit.add(proxy);
		proxies.push(proxy);
		// a god's fire, lightning or weather, added after the stand and the click box were fitted to the figure
		addGodEffects(ex.id, piece);

		group.add(unit);
		const base = mountY + (ex.seat ?? 0);
		units.push({ ex, group: unit, pivot, home, size, width: w, slot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, delay: 0, lift: 0, spin: 0, rise: LIFT, gone: false, holder, piece, base, home0: home.clone(), size0: size.clone(), top0: top, proxy });
	});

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

	type Row = { en: string; ko: string; sign?: { en: string; ko: string }; units: Unit[] };
	type Titled = Pick<Row, 'en' | 'ko' | 'sign' | 'units'>;
	/** Every sort fills the same terraces; one with fewer groups leaves the back rows empty. */
	const pad = (rows: Row[]): Row[] => {
		while (rows.length < rowCount) rows.push({ en: '', ko: '', units: [] });
		return rows;
	};
	function rowsFor(sort: GallerySort): Row[] {
		return pad(groupsFor(sort));
	}
	/** Only the one-of-a-kind pieces (named people, single relics) stand while this is on. */
	let only = cfg.start?.only ?? false;
	function groupsFor(sort: GallerySort): Row[] {
		const units = only ? allUnits.filter((u) => u.ex.unique) : allUnits;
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
					.filter((u) => !!u.ex.unique === row.unique && row.categories.includes(u.ex.category))
					.sort((a, b) => categoryRank(a.ex.category) - categoryRank(b.ex.category) || nationRank(a.ex.nation) - nationRank(b.ex.nation) || rankOf(a) - rankOf(b))
			}));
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
	// the building from its forecourt, roof and all
	const outside: View = { id: 'outside', en: 'The museum', ko: '박물관', pos: [14, 9, 40], target: [0, 3, 0], fov: 42 };
	views.push(outside);

	function frameRows(rows: { en: string; ko: string; units: Unit[] }[], widths: number[]): void {
		rows.forEach((row, r) => {
			const v = views[r + 1];
			v.en = row.en;
			v.ko = row.ko;
			const tall = row.units.some((u) => u.ex.mount === 'pole' || u.ex.mount === 'mannequin');
			// stand a little above the pieces and look along the row, not down on the cloths
			const dist = THREE.MathUtils.clamp((widths[r] / 2 + 0.45) / 0.5, tall ? 5.2 : 3.2, 15);
			const aimY = ROW_Y[r] + (tall ? 1.55 : 1.16);
			v.pos = [0, aimY + dist * 0.17, ROW_Z[r] + dist * 0.985];
			v.target = [0, aimY, ROW_Z[r]];
		});
	}

	/* ------------------------------------------------------------ arrange, pick, select */

	let sort: GallerySort = 'category';
	let posed = false;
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
	type FamilyPlace = { family: string; nation: Nation; x: number; y: number; z: number; r: number };
	const signs = new Map<string, THREE.Group>();
	const SIGN_H = 1.3;
	const SCW = 160;
	const SCH = Math.round((SCW * SIGN_H) / SIGN_W);
	function signFor(family: string, nation: Nation, r: number): THREE.Group {
		// one per row: a family can stand in two rows of the same nation
		const key = `${r}:${nation}:${family}`;
		let p = signs.get(key);
		if (p) return p;
		const name = cfg.families?.[family] ?? { en: family, ko: family };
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
	function familyPlaces(rows: Row[]): FamilyPlace[] {
		const out: FamilyPlace[] = [];
		rows.forEach((row, r) => {
			for (const [i, n] of familyRuns(row.units)) {
				const first = row.units[i];
				if (n > 1) out.push({ family: first.ex.family!, nation: first.ex.nation, x: first.slot.x - first.width / 2 - SIGN_ROOM / 2, y: first.slot.y, z: first.slot.z, r });
			}
		});
		return out;
	}
	function placePlaques(places: FamilyPlace[]): void {
		for (const p of signs.values()) p.visible = false;
		for (const at of places) {
			const p = signFor(at.family, at.nation, at.r);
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
			if (next === 'nation' && before.nation === u.ex.nation && (before.family ?? '') !== (u.ex.family ?? '')) return FAMILY_GAP;
			return (next === 'nation' && before.nation !== u.ex.nation) || ((next === 'kind' || next === 'gender') && before.category !== u.ex.category) ? GROUP_GAP : GAP;
		});
		// a family of two or more keeps room at its left for its banner
		if (next === 'nation') for (const [i, n] of familyRuns(row.units)) if (n > 1) gaps[i] += SIGN_ROOM;
		return gaps;
	}

	type Room = { en: string; ko: string; x: number; z: number; w: number; d: number; count: number };
	type Placement = { slots: Map<Unit, THREE.Vector3>; rooms: Room[]; spots: [number, number, number][]; widths: number[]; walls: [number, number, number, number][] };

	/** The front of the building, where its doors are: the same under either layout. */
	const FRONT = 9.6;
	/** The terraces: one row to a step, each row centred. */
	function placeStairs(rows: Row[], next: GallerySort): Placement {
		const slots = new Map<Unit, THREE.Vector3>();
		const rooms: Room[] = [];
		const spots: [number, number, number][] = [];
		const widths: number[] = [];
		rows.forEach((row, r) => {
			const gaps = gapsOf(row, next);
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
		return { slots, rooms, spots, widths, walls: [] };
	}

	/** Rooms on one floor: a row to a room, the rooms in a grid behind a lobby, a corridor before each line of rooms. */
	const ROOM_W = cfg.roomW ?? 10.4;
	const LINE = Math.max(1.5, pitch);
	const CORRIDOR = 2.8;
	const LOBBY = 4.2;
	const PART = 0.16;
	function placeMuseum(rows: Row[], next: GallerySort): Placement {
		const slots = new Map<Unit, THREE.Vector3>();
		const rooms: Room[] = [];
		const spots: [number, number, number][] = [];
		const widths: number[] = [];
		const walls: [number, number, number, number][] = [];
		const full = rows.filter((row) => row.units.length);
		const cols = full.length > 6 ? 3 : 2;
		const total = cols * ROOM_W + (cols - 1) * PART;
		// each room's pieces break into lines across it, the first line at the back
		const lined = rows.map((row) => {
			const gaps = gapsOf(row, next);
			const lines: { units: Unit[]; gaps: number[]; w: number }[] = [];
			let cur = { units: [] as Unit[], gaps: [] as number[], w: 0 };
			row.units.forEach((u, i) => {
				const gap = cur.units.length ? gaps[i] : 0;
				if (cur.units.length && cur.w + gap + u.width > ROOM_W - 1.6) {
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
		const order = rows.map((row, r) => r).filter((r) => rows[r].units.length);
		for (let at = 0; at < order.length; at += cols) {
			const line = order.slice(at, at + cols);
			const depth = Math.max(...line.map((r) => lined[r].length)) * LINE + 2.6;
			const front = z - CORRIDOR;
			const back = front - depth;
			line.forEach((r, c) => {
				const x0 = -total / 2 + c * (ROOM_W + PART);
				const room: Room = { en: rows[r].en, ko: rows[r].ko, x: x0, z: back, w: ROOM_W, d: depth, count: rows[r].units.length };
				rooms[r] = room;
				lined[r].forEach((ln, li) => {
					let x = x0 + (ROOM_W - ln.w) / 2;
					const lz = back + 1.5 + li * LINE;
					ln.units.forEach((u, i) => {
						x += ln.gaps[i];
						slots.set(u, new THREE.Vector3(x + u.width / 2, ROW_Y[0], lz));
						x += u.width;
					});
				});
				widths[r] = Math.max(...lined[r].map((ln) => ln.w), 0);
				spots[r] = [x0 + 0.6, ROW_Y[0], back + 0.45];
				// its back wall, its west wall, the east wall for the last in the line, and a front wall with a door in it
				walls.push([x0 + ROOM_W / 2, back - PART / 2, ROOM_W + PART * 2, PART]);
				walls.push([x0 - PART / 2, back + depth / 2, PART, depth]);
				if (c === line.length - 1) walls.push([x0 + ROOM_W + PART / 2, back + depth / 2, PART, depth]);
				const door = 2.6;
				const side = (ROOM_W - door) / 2;
				walls.push([x0 + side / 2, front - PART / 2, side, PART]);
				walls.push([x0 + ROOM_W - side / 2, front - PART / 2, side, PART]);
			});
			z = back - PART;
		}
		rows.forEach((row, r) => {
			if (!rooms[r]) {
				rooms[r] = { en: row.en, ko: row.ko, x: 0, z: 0, w: 0, d: 0, count: 0 };
				spots[r] = [0, SUNK, 0];
				widths[r] = 0;
			}
		});
		return { slots, rooms, spots, widths, walls };
	}
	const footOf = (P: Placement, lay: HallLayout): Foot => {
		if (lay === 'stairs') return { x0: -hallW / 2 - 1.6, x1: hallW / 2 + 1.6, z0: BACK - 2, z1: FRONT };
		let x = 0;
		let z0 = FRONT - LOBBY - CORRIDOR;
		for (const r of P.rooms) {
			if (!r.count) continue;
			x = Math.max(x, Math.abs(r.x), Math.abs(r.x + r.w));
			z0 = Math.min(z0, r.z);
		}
		return { x0: -x - 1.2, x1: x + 1.2, z0: z0 - 1.6, z1: FRONT };
	};
	const unionFoot = (a: Foot, b: Foot): Foot => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) });

	let layout: HallLayout = 'stairs';
	let placed: Placement | null = null;
	let placedRows: Row[] = [];
	/** The building's floor under each layout, wide enough for every sort. */
	const FEET = {} as Record<HallLayout, Foot>;

	function arrange(next: GallerySort, jump = false): void {
		sort = next;
		const rows = rowsFor(next);
		const P = layout === 'museum' ? placeMuseum(rows, next) : placeStairs(rows, next);
		placed = P;
		placedRows = rows;
		let order = 0;
		rows.forEach((row) => {
			row.units.forEach((u) => {
				u.slot.copy(P.slots.get(u)!);
				if (jump) {
					u.group.position.copy(u.slot);
					u.from.copy(u.slot);
					u.to.copy(u.slot);
					u.t = 1;
				} else glide(u, u.slot, order * 0.028);
				order++;
			});
		});
		raisePartitions(P.walls);
		const widths = P.widths;
		// the rest sink under the floor where they stand, and come up again in their new places
		const standing = new Set(rows.flatMap((row) => row.units));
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
		const places = next === 'nation' ? familyPlaces(rows) : [];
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

	// A modern museum in the manner of the Blue House: white marble walls and columns, a broad hip-and-gable
	// roof of blue-glazed tile, glass across the front. Inside, grey walls and a polished grey floor.
	const wallGray = new THREE.MeshStandardMaterial({ color: '#7f848b', roughness: 0.85, metalness: 0 });
	const marble = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.34, metalness: 0, roughnessMap: kit.wornR });
	const floorMat = new THREE.MeshStandardMaterial({ color: '#a6a5a2', roughness: 0.26, metalness: 0.04 });
	const glass = new THREE.MeshStandardMaterial({ color: '#cfe4ee', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
	const frameMat = new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.4, metalness: 0.6 });
	for (const m of [wallGray, marble, floorMat, glass, frameMat]) m.userData.owned = true;

	const shell = new THREE.Group();
	shell.name = 'museum';
	group.add(shell);
	const partitions = new THREE.Group();
	partitions.name = 'rooms';
	group.add(partitions);
	let roofGroup: THREE.Group | null = null;
	/** Glass and roof show only from outside: inside, the hall is open to the light. */
	let skin: THREE.Object3D[] = [];
	let shellAt = { x: 0, z: 0, reach: 20 };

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
	function clear(parent: THREE.Object3D): void {
		for (const c of [...parent.children]) {
			parent.remove(c);
			c.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
		}
	}

	/** Partition walls between the rooms, a little lower than the outer walls. */
	function raisePartitions(walls: [number, number, number, number][]): void {
		clear(partitions);
		for (const [x, z, w, d] of walls) slab(partitions, wallGray, x, 1.75, z, w, 3.5, d);
	}

	/** A run of glass between columns, the door left open in the middle when `door` is set. */
	function glazed(parent: THREE.Group, x0: number, x1: number, z: number, h: number, along: 'x' | 'z', door: boolean, sky: THREE.Object3D[]): void {
		const len = Math.abs(x1 - x0);
		const n = Math.max(2, Math.round(len / 3.4));
		const step = len / n;
		for (let i = 0; i <= n; i++) {
			const t = Math.min(x0, x1) + i * step;
			const col = along === 'x' ? slab(parent, marble, t, h / 2, z, 0.6, h, 0.6) : slab(parent, marble, z, h / 2, t, 0.6, h, 0.6);
			col.castShadow = false;
		}
		for (let i = 0; i < n; i++) {
			const mid = Math.min(x0, x1) + (i + 0.5) * step;
			if (door && Math.abs(mid) < step * 0.6) continue;
			const pane = along === 'x' ? slab(parent, glass, mid, h / 2, z, step - 0.6, h - 0.2, 0.04) : slab(parent, glass, z, h / 2, mid, 0.04, h - 0.2, step - 0.6);
			sky.push(pane);
			const rail = along === 'x' ? slab(parent, frameMat, mid, 2.6, z, step - 0.6, 0.06, 0.08) : slab(parent, frameMat, z, 2.6, mid, 0.08, 0.06, step - 0.6);
			sky.push(rail);
		}
	}

	/** Raise the building round the floor this layout needs. */
	function raiseShell(f: Foot, wallH: number): void {
		clear(shell);
		if (roofGroup) {
			group.remove(roofGroup);
			roofGroup.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
		}
		const sky: THREE.Object3D[] = [];
		const W = f.x1 - f.x0;
		const D = f.z1 - f.z0;
		const cx = (f.x0 + f.x1) / 2;
		const cz = (f.z0 + f.z1) / 2;
		const T = 0.5;
		// a white stylobate, the polished floor on it
		slab(shell, marble, cx, -0.12, cz, W + 2 * T + 2.4, 0.3, D + 2 * T + 2.4);
		slab(shell, floorMat, cx, -0.02, cz, W, 0.16, D);
		for (let i = 0; i < 3; i++) slab(shell, marble, cx, -0.2 + i * 0.07, f.z1 + T + 1.2 + (3 - i) * 0.45, 9, 0.14, 0.45);
		// the back wall: marble outside, grey inside
		slab(shell, marble, cx, wallH / 2, f.z0 - T / 2, W + 2 * T, wallH, T);
		slab(shell, wallGray, cx, wallH / 2, f.z0 + 0.03, W, wallH, 0.06);
		for (const [x, s] of [
			[f.x0, -1],
			[f.x1, 1]
		] as [number, number][]) {
			if (cfg.glassSides) glazed(shell, f.z0, f.z1, x + (s * T) / 2, wallH, 'z', false, sky);
			else {
				slab(shell, marble, x + (s * T) / 2, wallH / 2, cz, T, wallH, D);
				slab(shell, wallGray, x - s * 0.03, wallH / 2, cz, 0.06, wallH, D);
			}
		}
		// the front: marble columns, glass between, the doors open in the middle
		glazed(shell, f.x0, f.x1, f.z1 + T / 2, wallH, 'x', true, sky);
		// a marble lintel round the top, which the roof sits on
		const lintel = [
			slab(shell, marble, cx, wallH + 0.25, f.z1 + T / 2, W + 2 * T, 0.5, T),
			slab(shell, marble, cx, wallH + 0.25, f.z0 - T / 2, W + 2 * T, 0.5, T),
			slab(shell, marble, f.x0 - T / 2, wallH + 0.25, cz, T, 0.5, D),
			slab(shell, marble, f.x1 + T / 2, wallH + 0.25, cz, T, 0.5, D)
		];
		sky.push(lintel[0]);
		// the roof: blue-glazed tile, hip and gable
		const rb = new Builder();
		// the ridge runs the long way: a hall deeper than it is wide turns its roof a quarter round
		const deep = D > W;
		roof(rb, at(cx, 0, cz, deep ? Math.PI / 2 : 0), { kind: 'hipgable', w: (deep ? D : W) + 2 * T, d: (deep ? W : D) + 2 * T, over: 1.6, y0: wallH + 0.5, h: THREE.MathUtils.clamp(Math.min(W, D) * 0.3, 3, 7.5), tint: '#2d66c4' });
		roofGroup = rb.build(s.p);
		roofGroup.name = 'roof';
		roofGroup.traverse((o) => {
			o.castShadow = false;
			o.raycast = () => {};
		});
		group.add(roofGroup);
		sky.push(roofGroup);
		skin = sky;
		shellAt = { x: cx, z: cz, reach: Math.max(W, D) * 0.62 + 6 };
		// the outside view stands off the front corner, far enough to see the roof whole
		const far = Math.max(W, D) * 1.05 + 14;
		outside.pos = [cx + far * 0.42, wallH + far * 0.32, f.z1 + far * 0.85];
		outside.target = [cx, wallH * 0.45, cz + D * 0.1];
	}

	const wallFor = (lay: HallLayout) => (lay === 'stairs' ? ROW_Y[rowCount - 1] + 3.9 : 4.4);

	/** The whole-hall camera for the layout. */
	function frameBoard(): void {
		const v = views[0];
		if (layout === 'stairs') {
			v.pos = [...STAIRS_BOARD.pos];
			v.target = [...STAIRS_BOARD.target];
			v.fov = STAIRS_BOARD.fov;
			return;
		}
		const f = FEET.museum;
		const D = f.z1 - f.z0;
		v.pos = [0, Math.max(13, D * 0.62), f.z1 - 1];
		v.target = [0, 0, f.z1 - D * 0.58];
		v.fov = 50;
	}

	/** A room's camera: from the corridor before its door, above the partition, looking in. */
	function frameRooms(rooms: Room[]): void {
		rooms.forEach((room, r) => {
			const v = views[r + 1];
			v.en = room.count ? room.en : '';
			v.ko = room.count ? room.ko : '';
			const cx = room.x + room.w / 2;
			const front = room.z + room.d;
			v.pos = [cx, 3.6 + room.d * 0.42, front + 2.2];
			v.target = [cx, 0.9, room.z + room.d * 0.42];
		});
	}

	// every sort's rooms fit in one building: measure them all once
	{
		const was = only;
		only = false;
		let m: Foot | null = null;
		for (const so of ['category', 'nation', 'kind', 'gender'] as GallerySort[]) {
			if (so === 'gender' && !cfg.genderRows) continue;
			const f = footOf(placeMuseum(rowsFor(so), so), 'museum');
			m = m ? unionFoot(m, f) : f;
		}
		FEET.museum = m!;
		FEET.stairs = footOf(placeStairs(rowsFor('category'), 'category'), 'stairs');
		only = was;
	}
	raiseShell(FEET.stairs, wallFor('stairs'));

	arrange(cfg.start?.sort ?? 'category', true);

	const walk = (mode: GallerySort): string[] => rowsFor(mode).flatMap((row) => row.units.map((u) => u.ex.id));
	const sorts: GallerySort[] = cfg.sorts ?? (cfg.genderRows ? ['category', 'nation', 'kind', 'gender'] : ['category', 'nation', 'kind']);
	const walks: Record<GallerySort, string[]> = { category: walk('category'), nation: walk('nation'), kind: walk('kind'), gender: walk(cfg.genderRows ? 'gender' : 'category') };

	const gallery: Gallery = {
		items: EXHIBITS.map(
			(ex): GalleryItem => ({
				rank: { category: walks.category.indexOf(ex.id), nation: walks.nation.indexOf(ex.id), kind: walks.kind.indexOf(ex.id), gender: walks.gender.indexOf(ex.id) },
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
				unique: !!ex.unique,
				posed: !!ex.posed,
				mark: ex.unique ? cfg.marks.unique : cfg.marks.common,
				look: ex.look,
				story: ex.story,
				board: ex.board,
				family: ex.family && cfg.families?.[ex.family] ? { id: ex.family, ...cfg.families[ex.family] } : undefined,
				wears: cfg.wears && ex.wears?.length ? ex.wears.map((id) => ({ site: cfg.wears!.site, id, ...cfg.wears!.find(id) })) : undefined
			})
		),
		sorts,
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
			terraces.visible = next === 'stairs';
			raiseShell(FEET[next], wallFor(next));
			outdoors = null;
			if (next === 'stairs') raisePartitions([]);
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
		haze: '#e0e6ea',
		realm: {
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

	// the roof and the glass show from outside; from inside the hall stands open to the light
	const baseView = site.view;
	let outdoors: boolean | null = null;
	site.view = (cam, detail) => {
		baseView?.(cam, detail);
		const out = Math.hypot(cam.x - shellAt.x, cam.z - shellAt.z) > shellAt.reach || cam.y > shellAt.reach * 1.4;
		if (out === outdoors) return;
		outdoors = out;
		for (const o of skin) o.visible = out;
	};

	site.tick = (t, dt) => {
		baseTick(t, dt);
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
		const veilWant = selected ? 1 : 0;
		const veilMoving = veilK !== veilWant;
		if (veilMoving) {
			veilK += (veilWant - veilK) * Math.min(1, d * 3.4);
			if (Math.abs(veilWant - veilK) < 0.002) veilK = veilWant;
			veilMat.uniforms.uA.value = VEIL_DARK * veilK;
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
			if (u === selected) u.spin += d * (TAU / 14) * u.lift;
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
		kit.dispose();
		baseDispose();
	};

	return site;
}
