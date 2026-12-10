import * as THREE from 'three';
import type { Outfit } from '$lib/stage/build/attire';
import type { Dress } from '$lib/walk/figure';
import type { Mats } from '$lib/walk/mats';
import { castKit, castIds } from '$lib/stage/build/attireHall';
import { relic } from '$lib/stage/build/crownHall';
import { crownMaterials } from '$lib/stage/build/crownModels';
import { relicMaterials, jumongBowStave, type RelicMats } from '$lib/stage/build/relicModels';
import { surfaceKit } from '$lib/stage/build/relicSurface';
import { crowBlade } from '$lib/stage/build/relicSwords';
import type { Text } from '../core/types';

/**
 * Who wears what, read from the hall of armour and dress. A game asks for a character by the hall's
 * id (`yushin`, `gesomun`, `bari`) and gets the same colours, the same head piece and the same weapon
 * as the figure on the stand: the hall stays the one place where dress is decided.
 *
 * The moving body is the walk's jointed figure for now; the clothed hall body takes its place behind
 * the same `Actor` once it is rigged. Nothing here should be needed by a game directly: use `makeActor`.
 */

export type WeaponKind = 'sword' | 'pole' | 'bow' | 'staff' | 'none';

export type CastLook = {
	id: string;
	name: Text;
	dress: Dress;
	woman: boolean;
	/** What sits on the head: a relic or a cloth hat, with the hall's own seat. */
	head?: { make: (m: RelicMats) => THREE.Group; seat: 'cap' | 'crown' | 'helm'; lift: number; scale: number };
	hair: 'loose' | 'topknot' | 'braid' | 'none';
	hairColor: string;
	headband?: string;
	cape?: { kind: 'cape' | 'shawl' | 'fur'; color: string; hem: number };
	mask?: Outfit['mask'];
	weapon?: { make: (m: RelicMats) => THREE.Group; kind: WeaponKind };
	/** More blades worn across the back (Gesomun's other four). */
	back?: ((m: RelicMats) => THREE.Group)[];
};

/* ------------------------------------------------------------------ shared materials */

let relicMats: RelicMats | null = null;
/** The relic hall's metals, silks and jades, made once for every game on the page. */
export function castMats(): RelicMats {
	if (!relicMats) {
		const kit = surfaceKit();
		relicMats = relicMaterials(crownMaterials(kit), kit);
	}
	return relicMats;
}

let bodyMats: Mats | null = null;
/** The four plain materials the walk figure asks of its world. */
export function figureMats(): Mats {
	if (!bodyMats) {
		bodyMats = {
			gilt: new THREE.MeshStandardMaterial({ color: '#e2b64a', roughness: 0.28, metalness: 1 }),
			iron: new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.55, metalness: 0.85 }),
			ivory: new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.4 }),
			wood: new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.75 })
		} as unknown as Mats;
	}
	return bodyMats;
}

/* ------------------------------------------------------------------ reading a kit */

const PLATES: Record<string, string> = { steel: '#a4a8ae', blue: '#4f73b4', black: '#34343c', white: '#eeeee8' };

/** Weapons the hall hands over through a prop or a rack rather than a single relic. */
const ARMS: Record<string, Pick<CastLook, 'weapon' | 'back'>> = {
	gesomun: {
		weapon: { make: (m) => crowBlade(m, 'centre'), kind: 'sword' },
		back: [(m) => crowBlade(m, 'east'), (m) => crowBlade(m, 'north'), (m) => crowBlade(m, 'south'), (m) => crowBlade(m, 'west')]
	},
	jumong: { weapon: { make: jumongBowStave, kind: 'bow' } },
	taizong: { weapon: { make: (m) => plainSword(m, 0.9, '#d8dde4', '#c9a23a'), kind: 'sword' } },
	kangrim: { weapon: { make: (m) => plainSword(m, 0.84, '#1c1b22', '#7a1a1c'), kind: 'sword' } },
	haewonmek: { weapon: { make: (m) => plainSword(m, 0.84, '#1c1b22', '#2a2a30'), kind: 'sword' } },
	daebyul: { weapon: { make: (m) => plainBow(m, '#2a2a30'), kind: 'bow' } },
	sobyul: { weapon: { make: (m) => plainSword(m, 0.86, '#e8c08a', '#b3201f'), kind: 'sword' } },
	'hayato-chief': { weapon: { make: (m) => plainSpear(m, 2.3, '#1a1816'), kind: 'pole' } },
	'hayato-spear': { weapon: { make: (m) => plainSpear(m, 2.3, '#1a1816'), kind: 'pole' } },
	'malgal-chief': { weapon: { make: (m) => plainSpear(m, 2.2, '#8a2a1a'), kind: 'pole' } },
	'goguryeo-guard': { weapon: { make: (m) => plainSpear(m, 2.4, '#b3201f', true), kind: 'pole' } }
};

/** A plain sword of our own cut, for those the relic hall holds no blade for yet. Butt at the origin, point up. */
export function plainSword(m: RelicMats, length = 0.86, blade = '#cfd4da', wrap = '#141318'): THREE.Group {
	const g = new THREE.Group();
	const steel = new THREE.MeshStandardMaterial({ color: blade, metalness: 0.9, roughness: 0.28 });
	const grip = new THREE.MeshStandardMaterial({ color: wrap, roughness: 0.8 });
	const handle = length * 0.24;
	const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), m.giltBronze);
	pommel.position.y = 0.02;
	const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, handle - 0.04, 10), grip);
	hilt.position.y = 0.02 + (handle - 0.04) / 2;
	const guard = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.014, 0.03), m.giltBronze);
	guard.position.y = handle;
	const shape = new THREE.Shape();
	const L = length - handle;
	shape.moveTo(-0.018, 0);
	shape.lineTo(0.018, 0);
	shape.lineTo(0.016, L * 0.88);
	shape.lineTo(-0.004, L);
	shape.lineTo(-0.018, L * 0.9);
	shape.closePath();
	const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }).translate(0, 0, -0.0025), steel);
	edge.position.y = handle;
	g.add(pommel, hilt, guard, edge);
	g.traverse((o) => (o.castShadow = true));
	return g;
}

/** A spear, or with `glaive` a single-edged blade on a pole. Butt at the origin, point up. */
export function plainSpear(m: RelicMats, length = 2.3, tassel = '#b3201f', glaive = false): THREE.Group {
	const g = new THREE.Group();
	const wood = new THREE.MeshStandardMaterial({ color: '#5a4028', roughness: 0.7 });
	const steel = new THREE.MeshStandardMaterial({ color: '#cfd4da', metalness: 0.9, roughness: 0.3 });
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, length - 0.3, 8), wood);
	shaft.position.y = (length - 0.3) / 2;
	const head = glaive ? new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.46, 0.07), steel) : new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.32, 4), steel);
	head.position.y = length - (glaive ? 0.24 : 0.16);
	const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 8), new THREE.MeshStandardMaterial({ color: tassel, roughness: 0.9 }));
	tuft.position.y = length - 0.36;
	tuft.rotation.x = Math.PI;
	g.add(shaft, head, tuft);
	g.traverse((o) => (o.castShadow = true));
	void m;
	return g;
}

/** A plain recurved bow, strung, lying as the hall's bow does: level, its grip above the string. */
export function plainBow(m: RelicMats, color = '#5a3a22'): THREE.Group {
	const g = new THREE.Group();
	const horn = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
	const pts: THREE.Vector3[] = [];
	for (let i = 0; i <= 20; i++) {
		const t = i / 20 - 0.5;
		pts.push(new THREE.Vector3(t * 1.15, 0.156 - Math.pow(Math.abs(t) * 2, 1.6) * 0.2 + Math.pow(Math.abs(t) * 2, 6) * 0.06, 0));
	}
	const stave = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 8), horn);
	const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1.15, 4).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e9e2d0' }));
	string.position.y = pts[0].y;
	g.add(stave, string);
	g.traverse((o) => (o.castShadow = true));
	void m;
	return g;
}

const classify = (g: THREE.Object3D): WeaponKind => {
	const box = new THREE.Box3().setFromObject(g);
	const h = box.max.y - box.min.y;
	const w = box.max.x - box.min.x;
	if (w > h * 2) return 'bow';
	return h > 1.5 ? 'pole' : 'sword';
};

const cache = new Map<string, CastLook | null>();

/** How one of the hall's figures looks in play, or null if the hall has no such id. */
export function castLook(id: string): CastLook | null {
	if (cache.has(id)) return cache.get(id)!;
	const found = castKit(id);
	if (!found) {
		cache.set(id, null);
		return null;
	}
	const { kit, spec } = found;
	const worn = kit.head ? relic(kit.head.relic) : null;
	const head: CastLook['head'] = worn
		? { make: worn.make, seat: worn.mount === 'crown' ? 'crown' : worn.mount === 'helm' ? 'helm' : 'cap', lift: kit.head?.lift ?? 0, scale: worn.scale ?? 1 }
		: kit.hat
			? { make: kit.hat.make, seat: kit.hat.seat ?? 'cap', lift: kit.hat.lift ?? 0, scale: 1 }
			: undefined;
	const woman = !!kit.woman;
	// a few figures wear no robe at all (a wrestler, a diver): their trousers or skirt give the colour
	const robeHem = kit.robe?.hem ?? 0.5;
	const colour = kit.robe?.color ?? kit.skirt?.color ?? kit.trousers?.color ?? '#e2dac6';
	const dress: Dress = {
		kind: kit.armor ? 'guard' : woman ? (head?.seat === 'crown' ? 'queen' : 'lady') : kit.kasaya ? 'monk' : 'official',
		robe: colour,
		trim: kit.robe?.trim ?? '#efe9da',
		height: kit.height ?? (woman ? 1.58 : 1.72),
		beard: !woman && (kit.beard ?? 0) > 0.015,
		grey: !!kit.hairColor && new THREE.Color(kit.hairColor).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45,
		skin: kit.skin,
		hat: false,
		armour: kit.armor ? (PLATES[kit.armor.look ?? 'steel'] ?? PLATES.steel) : undefined,
		hem: woman ? -0.9 : Math.max(-0.86, Math.min(-0.34, robeHem - 0.94)),
		skirt: woman ? kit.skirt?.color : undefined,
		legs: kit.trousers?.color
	};
	const hairKind: CastLook['hair'] = kit.hair === 'loose' ? 'loose' : kit.hair === 'braid' || kit.hair === 'queue' ? 'braid' : kit.hair === 'topknot' || (!kit.hair && !head && !woman) ? 'topknot' : 'none';
	const look: CastLook = {
		id,
		name: { en: spec.en, ko: spec.ko },
		dress,
		woman,
		head,
		hair: head?.seat === 'helm' && hairKind === 'topknot' ? 'none' : hairKind,
		hairColor: kit.hairColor ?? '#15110e',
		headband: kit.headband,
		cape: kit.cape ? { kind: kit.cape.kind, color: kit.cape.color, hem: kit.cape.hem ?? 0.4 } : undefined,
		mask: kit.mask
	};
	const own = ARMS[id];
	if (own) Object.assign(look, own);
	else {
		// the first thing carried that is a weapon of the relic hall
		const c = (kit.carry ?? []).find((x) => relic(x.relic).category === 'arms');
		if (c) {
			const make = c.make ?? relic(c.relic).make;
			let kind: WeaponKind | null = null;
			look.weapon = {
				make,
				get kind() {
					// measured once, the first time someone holds it
					kind ??= classify(make(castMats()));
					return kind;
				}
			};
		}
	}
	cache.set(id, look);
	return look;
}

/** Every id the hall of dress can lend to a game. */
export function castAll(): string[] {
	return castIds();
}
