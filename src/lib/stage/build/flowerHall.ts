import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { buildHall, type ExhibitSpec, type HallSpec, type HallGrounds } from './hall';
import { at, box, stoneLantern } from './kit';
import { forecourt, seat } from './hallGrounds';
import { WIND } from './relicSurface';
import { flowerModel, flowerStepper, type FlowerId } from './flowerModels';
import type { WindField } from './flowerKit';
import { FLOWER_DEFS } from '$lib/flowers';

/**
 * The flowers of the Western Field, one of each kind, standing in their own beds in an open hall.
 * The models are `flowerModels.ts`; each is cut from its chronicle board. The hall is `hall.ts`.
 *
 * They are plants, not relics: the wind that crosses the hall moves them, a stand carried forward
 * swings them, and a picked flower turning on its stand feels the air it turns through. Their fire,
 * smoke, drips and sparks are on the Effects switch.
 */

type Text = { look: string[]; size: string; story?: string };

/** What to look for on each model once it is brought forward, and how tall it stands. */
const TEXT: Record<FlowerId, Text> = {
	bone: {
		size: '72 cm tall; the bloom 30 cm across',
		look: [
			'The stem is two bones and a knee: a long lower shaft, the two knobs of the joint with a dark gap between them, and a thinner shaft above.',
			'A thin spur forks out of the shin and ends in a flat blade of bone where a leaf would be.',
			'Seven outer petals are fans, ribbed like a shoulder blade and torn at the rim; five smaller ones stand inside them.',
			'The heart is an orange chrysanthemum of curled florets, and golden threads hang from under the bloom.'
		]
	},
	flesh: {
		size: '60 cm tall; the bud 6 cm',
		look: [
			'A high-centred rose bud: the inner petals wrap tight in a spiral, the outer ones open and roll their edges back.',
			'The sepals are long and fleshy and fray into fronds that curl down from the hip.',
			'The stem is the colour of skin with red sinew running up it, and it has thorns.',
			'With Effects on, the bloom flushes in a slow double beat.'
		]
	},
	blood: {
		size: '60 cm tall; the cup 6 cm deep',
		look: [
			'A deep tulip cup, almost black at the foot of each petal and bright at the rim. Two outer petals peel away, torn.',
			'Beads of blood hang on threads from the cup and swing in the wind. With Effects on they fall.',
			'Ribbon leaves twist up the dark stem, fading at their ends like blood let into water. With Effects on, a red plume unfurls downwind.'
		]
	},
	organ: {
		size: '60 cm tall; the bloom 25 cm across',
		look: [
			'Orange petals, thin enough to glow, veined like membranes.',
			'Inside them sit two lungs and a heart, and the heart beats: lub, then dub.',
			'The stem is six vessels braided together. Under the bloom they part to carry the blood up into it.',
			'With Effects on, a flame-coloured breath rises off the upper petals.'
		]
	},
	breath: {
		size: '57 cm tall; the bloom 20 cm across',
		look: [
			'Three rings of long pale blue rays, white at the heart. Every tip curls and thins to nothing, like breath in the cold.',
			'The eye is navy, ringed with gold.',
			'Wisps of leaf climb the thin teal stem. With Effects on, the bloom breathes out mist.'
		]
	},
	soul: {
		size: '60 cm tall; the bloom 14 cm',
		look: [
			'A parrot tulip in grey and slate blue, every petal frilled and torn.',
			'The upper petals fray into smoke. With Effects on the smoke keeps rising.',
			'One long ribbon leaf winds up beside the dark stem.'
		]
	},
	laugh: {
		size: '72 cm tall; the head 23 cm across',
		look: [
			'A sunflower: three rings of pointed gold rays round a disc of florets set in crossing spirals, dark at the eye.',
			'One side of the head is on fire. The rays on that side glow at their tips, and with Effects on, flame runs off them.',
			'Green bracts cup the back of the head. Three broad heart-shaped leaves hang from long stalks on a stout, hairy stem.'
		]
	},
	cry: {
		size: '60 cm tall; the bloom 15 cm',
		look: [
			'A bearded iris in teal: three standards arch in over the heart and three falls droop out and down, torn at their tips.',
			'A glowing beard runs along each fall. With Effects on, blue sparks drift off them and tears drop from the falls.',
			'Sword leaves fan out from the foot. Two spathes clasp the stem under the flower.'
		]
	},
	fight: {
		size: '57 cm tall; the bloom 13 cm',
		look: [
			'A rust-brown peony packed with crumpled petals, near black in the folds and scorched gold at the edges.',
			'A side twig on the thin brown stem has been snapped off.',
			'With Effects on it smokes, and embers come out of the smoke.'
		]
	},
	flame: {
		size: '57 cm tall; the bloom 11 cm',
		look: [
			'An open red rose, its spiral of petals cupped at the heart and rolled back at the outside.',
			'Every margin burns. With Effects on, flames run up off the petals and smoke curls round the thorned stem.'
		]
	},
	rich: {
		size: '54 cm tall; the bloom 14 cm across',
		look: [
			'A gold dahlia. Its middle three rings are coins: Kaiyuan Tongbao, the round cash of Tang with a square hole, minted from 621. 開 at the top, 元 at the bottom, 通 on the right, 寶 on the left.',
			'Each coin hangs on its own and chimes about in the wind.',
			'A ring of gold petals is outside the coins and a closed gold bud inside them. With Effects on, light glints off the coins.'
		]
	},
	kind: {
		size: '60 cm tall; the flame 17 cm',
		look: [
			'Two lobes of orange flame make a heart, gold at the root and frayed into loose threads of fire at the edges.',
			'A black calyx, spiked and feathery, holds the flame. The stem is two black strands wound together.',
			'With Effects on, sparks lift off the edges.'
		]
	},
	ghoul: {
		size: '57 cm tall; the bloom 9 cm',
		look: [
			'A heart of two dark magenta lobes, cupped forward, with a third petal before them and a light burning inside.',
			'A black calyx of pointed sepals sits on a black stem that kinks once and carries a few thorns.',
			'With Effects on, it stands in a cloud of pink smoke that drifts downwind.'
		]
	},
	life: {
		size: '48 cm tall; the bloom 9 cm',
		look: [
			'A single bloom, white blushed pink at the edges, round a column of gold stamens.',
			'It has five leaves, one in each of the five colours: blue, red, yellow, white and black. A person’s flower carries their own colour in its leaves.',
			'No chronicle board has been painted for it yet; the model follows the wiki’s words.'
		]
	}
};

/** The wiki's id for each bloom, where it differs from the model's. */
const DEF_OF: Record<FlowerId, string> = {
	bone: 'bone',
	flesh: 'flesh',
	blood: 'blood',
	organ: 'organ',
	breath: 'breath',
	soul: 'soul',
	laugh: 'laugh',
	cry: 'cry',
	fight: 'fight',
	flame: 'flame',
	rich: 'rich',
	kind: 'kind',
	ghoul: 'ghoul',
	life: 'life'
};

/** Boards that are missing from `/static`, so the panel does not show a broken picture. */
const NO_BOARD = new Set(['/flower_birth.png']);

const EXHIBITS: ExhibitSpec[] = (Object.keys(TEXT) as FlowerId[]).map((id, i) => {
	const def = FLOWER_DEFS.find((d) => d.id === DEF_OF[id]);
	if (!def) throw new Error(`No wiki flower '${id}'`);
	const t = TEXT[id];
	const board = def.avatar && !NO_BOARD.has(def.avatar) ? def.avatar : undefined;
	return {
		id: `flower-${id}`,
		nation: 'myth',
		category: def.kind,
		mount: 'mannequin',
		en: def.name,
		ko: def.korean,
		status: 'fictional',
		date: def.kind === 'life' ? 'The Samsin songs' : 'The song of Hallakgungi (이공본풀이)',
		size: t.size,
		where: board ? 'Modelled from the chronicle’s board' : 'Modelled from the wiki; no board yet',
		note: def.nature,
		look: t.look,
		story: `${def.title}. ${def.tagline}`,
		rank: def.order ?? i,
		yaw: 0.22,
		board,
		make: () => {
			const g = new THREE.Group();
			// a low bed of dark earth under every plant
			const mat = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.95 });
			mat.userData.owned = true;
			const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.035, 40), mat);
			bed.position.y = 0.0175;
			bed.receiveShadow = true;
			bed.castShadow = true;
			const plant = flowerModel(id);
			plant.position.y = 0.03;
			g.add(bed, plant);
			return g;
		}
	};
});

const FLOWER_HALL: HallSpec = {
	id: 'flowers',
	exhibits: EXHIBITS,
	categories: {
		revive: { en: 'The Six that Raise the Dead', ko: '살릴꽃 여섯', sign: { en: 'Revival', ko: '환생' } },
		curse: { en: 'Flowers for the Living', ko: '산 사람의 꽃', sign: { en: 'Living', ko: '생시' } },
		life: { en: 'One Bloom, One Life', ko: '생명꽃', sign: { en: 'Life', ko: '생명' } }
	},
	nationRows: [['myth']],
	kindRows: [{ en: 'The flowers', ko: '서천꽃', unique: false, categories: ['revive', 'curse', 'life'] }],
	marks: { unique: { en: 'Named bloom', ko: '이름난 꽃', seal: '花' }, common: { en: 'Bloom', ko: '꽃' } },
	sorts: ['category'],
	pitch: 2.3,
	step: 0.24,
	board: { pos: [0, 3.4, 6.6], target: [0, 1.0, -2.2], fov: 44 },
	live: () => alive,
	// a glasshouse in a Korean garden: glass on every side, a square pond with a round island, beds of the field's flowers
	glassSides: true,
	grounds: garden
};

/**
 * The garden round the glasshouse, after the old palace gardens: a square pond with a round island
 * and a pine on it (방지원도), willows and cherries at the water, maples behind, and beds either side
 * of the walk planted with the Flower Field's own blooms.
 */
function garden(o: HallGrounds): void {
	const { b, forest, foot } = o;
	forecourt(o, { trees: false });
	const front = foot.z1 + 2.8;
	// the pond, west of the walk
	const px = -15;
	const pz = front + 11;
	box(b, 'stone', at(px, 0, pz), 0, 0.12, 0, 15, 0.24, 13);
	box(b, 'water', at(px, 0, pz), 0, 0.2, 0, 14, 0.06, 12);
	box(b, 'lawn', at(px + 1, 0, pz - 0.5), 0, 0.3, 0, 3.4, 0.6, 3.4, { bevel: 0.4 });
	forest.add('pine', px + 1, 0.5, pz - 0.5, 5);
	forest.add('willow', px - 6, 0, pz + 6.5, 8);
	forest.add('cherry', px + 6, 0, pz - 6.8, 6);
	forest.add('willow', px - 7.5, 0, pz - 5, 7);
	stoneLantern(b, px + 8.2, 0, pz + 4);
	// beds either side of the walk, the flowers of the hall planted in them
	const blooms = o.exhibits;
	for (const s of [-1, 1]) {
		const bx = s * 5.6;
		box(b, 'stone', at(bx, 0, front + 9), 0, 0.15, 0, 3, 0.3, 14);
		box(b, 'earth', at(bx, 0, front + 9), 0, 0.31, 0, 2.6, 0.04, 13.6);
		for (let i = 0; i < 6; i++) {
			const e = blooms[(i * 2 + (s > 0 ? 1 : 0)) % blooms.length];
			const f = e.make(o.mats);
			o.group.add(seat(f, bx + (i % 2 ? 0.5 : -0.5), 0.33, front + 3.4 + i * 2.2));
		}
	}
	// a green wood behind and beside the glasshouse: pines, maples, cherries
	const sideX = Math.max(-foot.x0, foot.x1) + 5;
	for (let z = foot.z1; z > foot.z0 - 10; z -= 6) {
		forest.add('maple', -sideX - (z % 4 ? 2 : 0), 0, z, 6 + ((-z * 3) % 3));
		forest.add(z % 3 ? 'pine' : 'cherry', sideX + (z % 4 ? 2 : 0), 0, z, 7 + ((-z * 5) % 3));
	}
	for (let x = -sideX; x <= sideX; x += 7) forest.add(x % 2 ? 'pine' : 'maple', x, 0, foot.z0 - 6, 8);
	for (const [x, z] of [
		[12, front + 6],
		[14, front + 14],
		[18, front + 9]
	])
		forest.add('cherry', x, 0, z, 6);
}

/** True while anything in the hall still moves on its own. */
let alive = true;

export function buildFlowers(opts: BuildOptions): SiteBuild {
	const site = buildHall(FLOWER_HALL, opts);
	const step = flowerStepper(site.root);
	// the hall's wind crosses it one way, along the rows from the viewer's left; WIND.k is its switch, eased
	const wind: WindField = { dir: new THREE.Vector3(1, 0, -0.18).normalize(), speed: 1.5, k: 0 };
	let effects = true;
	let quiet = 0;
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	site.setLayers = (on) => {
		baseLayers(on);
		effects = on.effects;
	};
	site.tick = (t, dt) => {
		baseTick(t, dt);
		wind.k = WIND.k.value;
		step(t, dt, wind, effects);
		// still moving for a while after the wind drops, while the plants settle
		quiet = wind.k > 0.01 || effects ? 0 : quiet + dt;
		alive = quiet < 4;
	};
	return site;
}

/** The hall's pieces by name, for the stage's search: no model is made. */
export const exhibitNames = (): { id: string; en: string; ko: string }[] => EXHIBITS.map(({ id, en, ko }) => ({ id, en, ko }));
