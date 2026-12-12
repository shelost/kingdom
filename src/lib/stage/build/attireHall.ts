import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { jumongBowStave, jumongQuiver, type RelicMats } from './relicModels';
import { crowBlade, crowBladeLength, CROW_BLADE_ORDER } from './relicSwords';
import { stripGeo } from './relicSurface';
import { cloth } from './attireCloth';
import { lump } from './attireShape';
import { dressFigure, Y, type ArmHold, type Dir3, type Figure, type Outfit, type Stance } from './attire';
import { relic } from './crownHall';
import { pairedSwords } from './relicChina';
import { forecourt, plinth, seat } from './hallGrounds';
import { asukaCap, clothCap, falconHat, feltCap, foldedCap, furHat, headWrap, hood, hwarangCap, peakedHat, roundGat, tridentHelm, type HatMaker } from './attireHats';
import { basket, bolt, book, browBead, drum, fanAndBells, flowers, glaive, gourd, hayatoShield, hornBow, pouch, rabbit, spear, staff } from './attireProps';
import { buildHall, type ExhibitSpec, type HallSpec, type Nation, hallNames, type HallEntry } from './hall';
import { castGroups, castKin } from './hallKin';

/**
 * The hall of armour and dress: what each kingdom wore, by rank and by trade, and what the chronicle's
 * own people and gods wear, each on a mannequin at true size. The figures are cut in `attire.ts`; the
 * hall (stands, rows, sorting, picking) is `hall.ts`; this file is who stands in it and on what evidence.
 *
 * Nothing worn on a head or carried in a hand is modelled here. Every crown, cap, helmet, sword, bow
 * and halberd that is a relic is taken by id from the relic hall (`relic()` in `crownHall.ts`), so the
 * two halls show one model, and a change to a relic changes it on everyone who wears it. Soft hats of
 * cloth and felt are cut in `attireHats.ts`, and plain things carried (a staff, a fan, a drum) in
 * `attireProps.ts`: they are dress, not relics.
 */

const WHITE = '#ece7da';
const HEMP = '#e2dac6';
const BLACK = '#17151a';
const CHARCOAL = '#2b2a30';
const SILLA_BLUE = '#1f4c9e';
const CRIMSON = '#a81b22';
const GOGURYEO_RED = '#8d1217';
const PURPLE = '#5a2a82';

/* ------------------------------------------------------------------ things carried */

/** Something from the relic hall that a figure carries: which relic, and where on the figure it goes. */
export type Carry = {
	relic: string;
	/** One sword out of a rack of several; otherwise the relic's own model. */
	make?: (m: RelicMats) => THREE.Group;
	/** Worn at the hip, so the arms are held a little clear of it. */
	hip?: boolean;
	place: (piece: THREE.Group, fig: Figure) => THREE.Object3D;
};

/** A sword worn at the left hip: ring up and forward, point down and behind. */
const atHip = (relicId: string, y = 1.12, make?: Carry['make']): Carry => ({
	relic: relicId,
	make,
	hip: true,
	place: (sword, fig) => {
		const turn = new THREE.Group();
		sword.rotation.y = Math.PI / 2;
		turn.add(sword);
		turn.rotation.x = Math.PI + 0.42;
		turn.position.set(fig.hip.x + 0.03, y, 0.13);
		return turn;
	}
});

/** Five swords across the back, hilts fanned above the shoulders and points meeting at the belt: the rack's own five. */
const fanOnBack = (): Carry[] =>
	CROW_BLADE_ORDER.map((id, i) => ({
		relic: 'gesomun-swords',
		make: (m: RelicMats) => crowBlade(m, id),
		place: (sword: THREE.Group) => {
			const x = (i - 2) * 0.15;
			const centre = i === 2;
			const length = crowBladeLength(id);
			const turn = new THREE.Group();
			turn.add(sword);
			turn.rotation.z = Math.PI - Math.asin((x * 0.86) / length);
			turn.position.set(x, 1.69 + (centre ? 0.05 : 0) - Math.abs(i - 2) * 0.02, -0.235 - (i % 2) * 0.012);
			return turn;
		}
	}));

/** A sword held upright in the right hand, point up. */
const inRightHand = (relicId: string): Carry => ({
	relic: relicId,
	place: (sword, fig) => {
		const turn = new THREE.Group();
		turn.add(sword);
		turn.rotation.set(0.06, 0, 0.05);
		turn.position.set(fig.hands.right.x - 0.012, fig.hands.right.y - 0.2, fig.hands.right.z + 0.085);
		return turn;
	}
});

/** A pole arm stood on the floor at the wearer's left. */
const stoodBeside = (relicId: string): Carry => ({
	relic: relicId,
	place: (pole) => {
		pole.position.set(0.44, 0, 0.1);
		return pole;
	}
});

/** A pole arm held upright in one hand, its butt on the floor beside the foot and the shaft through the palm: the grip of a general who stands at ease. */
const heldPole = (relicId: string, side: 'left' | 'right' = 'right'): Carry => ({
	relic: relicId,
	place: (pole, fig) => {
		pole.position.set(fig.palms[side].at.x, 0, fig.palms[side].at.z + 0.02);
		return pole;
	}
});

/** One of the paired swords (the Red Fowl's), the other left out: the relic is made as a pair, standing side by side. */
const oneOfPair = (which: 0 | 1) => (m: RelicMats): THREE.Group => {
	const both = pairedSwords(m);
	const one = both.children[which] as THREE.Group;
	one.position.x = 0;
	const g = new THREE.Group();
	g.add(one);
	return g;
};

/** Jumong's strung bow held upright in the left hand, the string toward the body: the relic's stave without its case. */
const bowInHand = (): Carry => ({
	relic: 'jumong-bow',
	make: jumongBowStave,
	place: (stave, fig) => {
		// the model lies level with its grip 15.6 cm above the string; stood on end, the grip comes to the fist
		const turn = new THREE.Group();
		turn.add(stave);
		turn.rotation.set(0, Math.PI / 2, Math.PI / 2);
		turn.position.set(fig.hands.left.x + 0.03, fig.hands.left.y - 0.075, fig.hands.left.z - 0.15);
		return turn;
	}
});

/** His quiver slung behind the right hip, mouth up and tipped back. */
const quiverAtHip = (): Carry => ({
	relic: 'jumong-bow',
	make: (m) => jumongQuiver(m),
	place: (quiver) => {
		quiver.rotation.set(-0.3, 0, 0.3);
		quiver.position.set(-0.15, 0.86, -0.2);
		return quiver;
	}
});

/**
 * A relic held in one hand: the grip at the middle of the palm and the blade (or shaft) running along `dir`,
 * in the figure's own frame. A reversed grip is the same hand with the blade turned back along the forearm.
 */
const inHand = (relicId: string, side: 'left' | 'right', dir: Dir3, make?: Carry['make'], grip = 0.13): Carry => ({
	relic: relicId,
	make,
	place: (piece, fig) => {
		const d = new THREE.Vector3(...dir).normalize();
		const turn = new THREE.Group();
		turn.add(piece);
		turn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
		turn.position.copy(fig.palms[side].at).addScaledVector(d, -grip);
		return turn;
	}
});

/**
 * An arm held as a pose asks, written for either side: `x` runs out from the body on that side, so one
 * hold serves the left arm and, mirrored, the right.
 */
function hold(side: 'left' | 'right', h: ArmHold): ArmHold {
	const s = side === 'left' ? 1 : -1;
	const m = (d: Dir3): Dir3 => [d[0] * s, d[1], d[2]];
	return { up: m(h.up), fore: m(h.fore), hand: m(h.hand), thumb: m(h.thumb) };
}
/** A direction written outward for a side, as `hold` reads it. */
const outward = (side: 'left' | 'right', d: Dir3): Dir3 => [d[0] * (side === 'left' ? 1 : -1), d[1], d[2]];

/** The arms a signature pose is made of, each written outward from its own side. */
const ARMS = {
	/** Straight up overhead, the fist closed. */
	overhead: { up: [0.32, 0.93, 0.15], fore: [0.12, 0.98, 0.12], hand: [0.06, 1, 0.08], thumb: [-1, 0, 0.2] },
	/** Up and out to the side, high: reaching toward someone at the shoulder. */
	reachUp: { up: [0.62, 0.72, 0.18], fore: [0.5, 0.82, 0.22], hand: [0.42, 0.88, 0.2], thumb: [0, 0.2, 1] },
	/** Out to the side at shoulder height, the palm open to the front. */
	openSide: { up: [0.86, 0.08, 0.5], fore: [0.7, 0.32, 0.64], hand: [0.6, 0.5, 0.62], thumb: [0, 0.3, 1] },
	/** Swept out forward and a little up, the arm long and the palm open to the ground ahead: a command. */
	command: { up: [0.5, 0.12, 0.86], fore: [0.36, 0.26, 0.9], hand: [0.3, 0.2, 0.93], thumb: [-0.2, 1, 0] },
	/** Held straight out in front at the chest, the hand upright. */
	forward: { up: [0.14, -0.22, 0.97], fore: [0.02, 0.06, 1], hand: [0, 0.04, 1], thumb: [-0.15, 1, 0] },
	/** Thrust forward, the palm turned out flat against what is in front. */
	thrust: { up: [0.28, 0.04, 0.96], fore: [0.08, 0.2, 0.98], hand: [0.04, 0.72, 0.7], thumb: [-1, 0, 0.1] },
	/** The hand on the ring of a sword at the hip, the elbow thrown out. */
	onHilt: { up: [0.6, -0.74, -0.24], fore: [-0.52, -0.24, 0.82], hand: [-0.3, -0.62, 0.72], thumb: [0, 0.4, 1] },
	/** Low and out, a blade carried forward and down: the guard of a man with a sword in each hand. */
	lowGuard: { up: [0.55, -0.75, 0.36], fore: [0.46, -0.34, 0.82], hand: [0.4, -0.3, 0.86], thumb: [0, 1, 0.1] },
	/** The elbow raised forward and out, the forearm level across the chest: a sword held reversed along it. */
	acrossFront: { up: [0.55, -0.45, 0.7], fore: [-0.85, 0.15, 0.5], hand: [-0.86, 0.1, 0.5], thumb: [0, 1, 0] },
	/** Forward at the chest, the open hand held out to keep a distance. */
	guardOpen: { up: [0.35, -0.5, 0.8], fore: [0.15, 0.05, 0.99], hand: [0.1, 0.2, 0.97], thumb: [-0.2, 1, 0] },
	/** Both hands meeting before the chest on a shaft stood in front: leaning on it. */
	onShaft: { up: [0.25, -0.85, 0.45], fore: [-0.8, 0.25, 0.54], hand: [-0.6, 0.12, 0.79], thumb: [0, 1, 0] }
} satisfies Record<string, ArmHold>;

/** A figure's signature pose: how the arms are held, and what is carried in that pose instead of the kit's own. */
export type Signature = { stance: Stance; carry?: Carry[]; extras?: Outfit['extras'] };

/** Both arms held the same way, mirrored. */
const both = (h: ArmHold): Stance => ({ left: hold('left', h), right: hold('right', h) });

/** The red summons (적패지) the messenger of the dead carries: a sheet held up at the palm, the names on it. */
const summons =
	(side: 'left' | 'right') =>
	(m: RelicMats, f: Figure): THREE.Object3D[] => {
		const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.003), cloth(m, '#b8241c'));
		sheet.castShadow = true;
		sheet.position.copy(f.palms[side].at).add(new THREE.Vector3(0, 0.07, 0.03));
		return [sheet];
	};

/**
 * Arrows standing in a body: shafts driven in at a slant over the chest, the back and the shoulders, each
 * fletched at the end. The same arrows every time, so the figure is always the same hedgehog.
 */
const arrowsIn =
	(count: number) =>
	(m: RelicMats, f: Figure): THREE.Object3D[] => {
		const shaft = cloth(m, '#8a6a44', { rough: 0.8 });
		const feather = cloth(m, '#e8e2d2');
		const out: THREE.Object3D[] = [];
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		for (let i = 0; i < count; i++) {
			const y = 1.0 + rnd() * 0.42;
			// most from the front and the left, where the riders came; a few in the back
			const a = (rnd() - 0.35) * Math.PI * (i % 4 === 3 ? 2.2 : 1.1);
			const r = f.surface(y);
			const at = new THREE.Vector3((r.cx ?? 0) + Math.sin(a) * r.rx, y, (r.cz ?? 0) + Math.cos(a) * r.rz);
			const dir = new THREE.Vector3(Math.sin(a), 0.25 + rnd() * 0.35, Math.cos(a)).normalize();
			const len = 0.42 + rnd() * 0.16;
			const g = new THREE.Group();
			const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, len, 5), shaft);
			stick.position.y = len / 2 - 0.05;
			stick.castShadow = true;
			g.add(stick);
			for (let k = 0; k < 3; k++) {
				const vane = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.09, 0.022), feather);
				vane.position.set(0, len - 0.11, 0);
				vane.rotation.y = (k * Math.PI * 2) / 3;
				vane.translateZ(0.012);
				g.add(vane);
			}
			g.position.copy(at);
			g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
			out.push(g);
		}
		return out;
	};

/** A glaive taken up and stood before the body, its butt on the ground, both hands on the shaft: leaning on it. */
const glaiveBefore =
	(tassel: string) =>
	(m: RelicMats, f: Figure): THREE.Object3D[] => {
		const [g] = glaive(tassel)(m, f);
		const hands = f.palms.left.at.clone().add(f.palms.right.at).multiplyScalar(0.5);
		g.position.set(0, 0, hands.z + 0.14);
		// lean the top back into the hands, the blade turned edge-on so its tassels hang clear of the face
		g.rotation.set(-Math.atan2(0.14, hands.y), Math.PI / 2, 0, 'XYZ');
		return [g];
	};

/** A tablet of office (笏): held upright in both hands before the breast, or tucked in the belt when the arms are down. */
function tablet(m: RelicMats, fig: Figure): THREE.Mesh {
	const ivory = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.33, 0.006), m.jade);
	if (fig.pose === 'court') {
		ivory.position.set(0, fig.hands.left.y + 0.14, fig.hands.left.z + 0.012);
		ivory.rotation.set(-0.3, 0, 0);
	} else {
		const s = fig.surface(1.2);
		ivory.position.set(-0.075, 1.2, (s.cz ?? 0) + s.rz + 0.016);
		ivory.rotation.set(-0.1, 0, 0.2);
	}
	ivory.castShadow = true;
	return ivory;
}

/** A ribbon tied in a bow on the breast, its ends left long. */
function bow(m: RelicMats, fig: Figure, color: string, y: number): THREE.Object3D[] {
	const silk = cloth(m, color);
	const at = fig.surface(y);
	const z = (at.cz ?? 0) + at.rz + 0.012;
	const out: THREE.Object3D[] = [];
	for (const s of [1, -1]) {
		const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 8, 20), silk);
		loop.scale.set(1.5, 0.8, 0.5);
		loop.position.set(s * 0.04, y, z);
		loop.rotation.z = s * 0.3;
		out.push(loop);
		const tail = new THREE.Mesh(
			stripGeo({
				spine: [new THREE.Vector3(s * 0.006, y, z + 0.004), new THREE.Vector3(s * 0.03, y - 0.16, z + 0.03), new THREE.Vector3(s * 0.04, y - 0.36, z + 0.04), new THREE.Vector3(s * 0.045, y - 0.56, z + 0.04)],
				width: 0.034,
				face: new THREE.Vector3(0, 0, 1),
				twist: s * 0.4,
				sway: 0.032,
				swayPow: 1.4,
				segU: 3,
				segV: 24,
				uv: 'metres'
			}),
			silk
		);
		out.push(tail);
	}
	out.push(lump(silk, 0.014, 0.014, 0.014, 0, y, z + 0.006));
	return out;
}

/** Girdle pendants of jade (珮) at each hip and the broad ribbon (綬) down the back, for the dress of high ceremony. */
function pendants(m: RelicMats, fig: Figure): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const at = fig.surface(1.06);
	for (const s of [1, -1]) {
		const x = s * (at.rx * 0.78 + 0.012);
		const z = (at.cz ?? 0) + at.rz * 0.62 + 0.03;
		const cord = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, 1.07, z), new THREE.Vector3(x * 1.06, 0.86, z + 0.03), new THREE.Vector3(x * 1.1, 0.62, z + 0.04)], width: 0.006, face: new THREE.Vector3(s * 0.5, 0, 1), sway: 0.014, segU: 1, segV: 14, uv: 'metres' }), cloth(m, '#b5402a'));
		out.push(cord);
		// a bar, a disc, two side pieces and a drop, top to bottom
		const parts: [number, number, number, number][] = [
			[0.98, 0.03, 0.008, 0.012],
			[0.88, 0.022, 0.022, 0.03],
			[0.78, 0.03, 0.01, 0.036],
			[0.68, 0.014, 0.024, 0.04]
		];
		for (const [y, w, h, dz] of parts) out.push(lump(m.jade, w, h, 0.004, x * (1 + (1.07 - y) * 0.22), y, z + dz, [0, s * 0.5, 0]));
	}
	const back = fig.surface(1.0);
	const bz = (back.cz ?? 0) - back.rz - 0.02;
	const ribbon = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(0, 1.07, bz + 0.01), new THREE.Vector3(0, 0.85, bz - 0.03), new THREE.Vector3(0, 0.62, bz - 0.06), new THREE.Vector3(0, 0.42, bz - 0.07)], width: 0.16, face: new THREE.Vector3(0, 0, -1), sway: 0.02, swayPow: 1.5, segU: 4, segV: 20, uv: 'metres' }), cloth(m, '#8d1217', { damask: true }));
	out.push(ribbon);
	return out;
}

/** A long string of wooden beads round the neck, hanging to the belt. */
function beads(m: RelicMats, fig: Figure): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const wood = cloth(m, '#6a4a2e', { rough: 0.9 });
	const N = 46;
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		// a loop that lies on the shoulders and hangs down the breast
		const drop = Math.pow((1 + Math.cos(a)) / 2, 1.6);
		const y = 1.455 - drop * 0.36;
		const s = fig.surface(Math.max(1.09, y));
		const x = Math.sin(a) * (0.085 - drop * 0.045);
		const z = Math.cos(a) > 0 ? (s.cz ?? 0) + s.rz * Math.sqrt(Math.max(0, 1 - Math.pow(x / s.rx, 2))) + 0.014 : -0.02 + Math.cos(a) * 0.07;
		out.push(lump(wood, 0.0085, 0.0085, 0.0085, x, y, z));
	}
	return out;
}

/** Long tassels hung from the sash at one side, in two colours. */
function tassels(m: RelicMats, fig: Figure, colors: string[]): THREE.Object3D[] {
	const at = fig.surface(1.08);
	const z = (at.cz ?? 0) + at.rz + 0.03;
	return colors.map((color, i) => {
		const x = 0.07 + i * 0.045;
		return new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, 1.08, z), new THREE.Vector3(x + 0.01, 0.9, z + 0.04), new THREE.Vector3(x + 0.015, 0.7, z + 0.06), new THREE.Vector3(x + 0.02, 0.48, z + 0.06)], width: (t) => 0.014 + t * 0.03, face: new THREE.Vector3(0, 0, 1), sway: 0.03, swayPow: 1.4, segU: 3, segV: 20, uv: 'metres' }), cloth(m, color));
	});
}

/** Gold flower pins set in a woman's dressed hair. */
function pins(m: RelicMats): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const at: [number, number, number, number][] = [
		[0, Y.top + 0.012, 0.062, 0.016],
		[0.05, Y.top - 0.006, 0.05, 0.011],
		[-0.05, Y.top - 0.006, 0.05, 0.011]
	];
	for (const [x, y, z, r] of at) {
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * Math.PI * 2;
			out.push(lump(m.gold, r * 0.5, r * 0.5, r * 0.22, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z, [-0.5, 0, 0]));
		}
		out.push(lump(m.garnet, r * 0.32, r * 0.32, r * 0.3, x, y, z + 0.003));
	}
	return out;
}

/** What a figure wears: an outfit, with its head piece and whatever it carries named by their ids in the relic hall. */
export type Kit = Omit<Outfit, 'head'> & {
	head?: { relic: string; lift?: number };
	/** A hat of cloth or felt that is not a relic. */
	hat?: { make: HatMaker; seat?: 'cap' | 'crown' | 'helm'; lift?: number };
	carry?: Carry[];
	/** The pose the figure is known by, shown when the hall's poses are on. */
	signature?: Signature;
};

/** The one height every grown figure takes when the hall does not stand each at its own, metres. */
const EVEN_HEIGHT = 1.72;

/** Each figure's kit by its maker, so the same dress can be read outside the hall (`castKit`). */
const KITS = new Map<ExhibitSpec['make'], Kit>();

/** A figure for the hall: its maker, whose dress it is, and which relics it shares with the relic hall. */
function fig(o: Kit): Pick<ExhibitSpec, 'make' | 'posed' | 'wears' | 'gender' | 'height'> {
	const { head, hat, carry = [], extras, signature, ...rest } = o;
	const wears = [...new Set([...(head ? [head.relic] : []), ...carry.map((c) => c.relic), ...(signature?.carry ?? []).map((c) => c.relic)])];
	// fail when the hall is described, not when it is built, if a relic id is wrong
	const worn = head ? relic(head.relic) : null;
	for (const c of [...carry, ...(signature?.carry ?? [])]) relic(c.relic);
	const dress = (m: RelicMats, held: Carry[], more: Outfit['extras'], stance?: Stance) =>
		dressFigure(m, {
			...rest,
			stance,
			// a cap or a crown sits on dressed hair; a helmet covers it
			hair: rest.hair ?? ((worn && worn.mount !== 'helm') || (hat && hat.seat !== 'helm') ? 'bare' : undefined),
			armsOut: rest.armsOut ?? (held.some((c) => c.hip) ? 0.1 : undefined),
			head: worn
				? { make: worn.make, seat: worn.mount === 'crown' ? 'crown' : worn.mount === 'helm' ? 'helm' : 'cap', lift: head?.lift, scale: worn.scale }
				: hat
					? { make: hat.make, seat: hat.seat ?? 'cap', lift: hat.lift }
					: undefined,
			extras: (mm, f) => [...held.map((c) => c.place((c.make ?? relic(c.relic).make)(mm), f)), ...(more ? more(mm, f) : [])]
		});
	const own = o.height ?? EVEN_HEIGHT;
	const made: Pick<ExhibitSpec, 'make' | 'posed' | 'wears' | 'gender' | 'height'> = {
		wears,
		// a child stays a child when the hall stands everyone alike
		height: { true: own, even: o.build === 'child' ? own : EVEN_HEIGHT },
		gender: o.woman ? 'f' : 'm',
		make: (m) => dress(m, carry, extras),
		// in its pose a figure carries what the pose names, or else its own things
		posed: signature ? (m) => dress(m, signature.carry ?? carry, signature.extras ?? extras, signature.stance) : undefined
	};
	KITS.set(made.make, o);
	return made;
}

/** A collar of fur laid round the neck over whatever is worn (or a ring of it at another height `at`): wolf, fox or sheep, in lumps as thick as `size`. */
const furCollar =
	(color: string, size = 0.05, at0 = 1.43) =>
	(m: RelicMats, f: Figure): THREE.Object3D[] => {
		const pelt = cloth(m, color, { rough: 1 });
		const out: THREE.Object3D[] = [];
		// two staggered rows of flat tufts lying on what is worn, the upper one a little in
		for (const [row, dy, inset] of [
			[0, 0, 0],
			[1, size * 0.6, -size * 0.25]
		]) {
			const n = 26;
			for (let i = 0; i < n; i++) {
				const a = ((i + row * 0.5) / n) * Math.PI * 2;
				const y = at0 + dy - Math.cos(a) * 0.012;
				const at = f.surface(y);
				const r = size * 0.15 + inset;
				out.push(lump(pelt, size * 0.62, size * 0.42, size * 0.62, Math.sin(a) * (at.rx + r), y, (at.cz ?? 0) + Math.cos(a) * (at.rz + r), [0, a, 0]));
			}
		}
		return out;
	};

/* ------------------------------------------------------------------ the figures */

const EXHIBITS: ExhibitSpec[] = [
	/* -------------------------------------------------- Silla */
	{
		id: 'sunduk',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'Queen Sunduk',
		ko: '선덕여왕',
		status: 'fictional',
		date: 'r. 632–647',
		size: 'Figure 1.57 m; crown 32.5 cm',
		where: 'The chronicle’s board, over the Cheonmachong crown and the Geumgwanchong gold belt (Gyeongju National Museum)',
		note: 'No picture of a Silla queen survives, so the robe is the chronicle’s: crimson silk woven with gold phoenixes, a blue collar-cape edged in gold over the shoulders, and a red ribbon tied on the breast. What she wears with it is excavated. The gold crown with its three 出 trees and two antlers is the kind found in the fifth- and sixth-century royal mounds of Gyeongju, and the gold belt with its hanging chains of plaques, a fish, a knife and curved jades comes from the same tombs. Sleeves this wide belong to the throne: the law of 520 graded dress by rank.',
		look: ['Roundels of gold in the crimson: the phoenix brocade', 'The belt’s pendants hang to different lengths and end in charms of gold and jade', 'The blue yoke over the shoulders is Silla’s own colour'],
		story: 'Dukman, daughter of King Jinpyeong, takes the throne in 632 as the first queen to rule in Samhan. She raises the nine-storey pagoda of Hwangnyongsa and Cheomseongdae, and dies in 647 while Bidam’s revolt is still being put down.',
		board: '/ch_sunduk.png',
		...fig({
			build: 'slight',
			skin: '#f1d8c8',
			woman: true,
			height: 1.57,
			hair: 'bare',
			head: { relic: 'silla' },
			inner: '#e3bd4a',
			skirt: { color: '#f0eadc', hem: 0.03, flare: 0.3 },
			robe: { color: CRIMSON, figure: { kind: 'brocade', color: '#e3b23c' }, hem: 0.12, flare: 0.16, collar: 'right', trim: '#d9aa3a', trimW: 0.04, sleeve: 0.3, yoke: SILLA_BLUE },
			belt: { kind: 'gold', color: '#d9aa3a' },
			shoes: { color: CRIMSON, toe: true },
			extras: (m, f) => bow(m, f, '#c21f26', 1.3)
		})
	},
	{
		id: 'silla-noble',
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Silla true-bone noble in purple',
		ko: '신라 진골 자의',
		status: 'recorded',
		date: 'Law of 520 to 649',
		size: 'Figure 1.70 m',
		where: 'Samguk Sagi, Treatise on Dress (色服志); gold cap from Cheonmachong (Gyeongju National Museum, National Treasure 189)',
		note: 'In 520 King Beopheung fixed the colour of court dress by rank. Purple was for the five highest ranks, Taedaegakgan down to Daeachan, which only the true-bone could hold; crimson for the sixth to the ninth, Achan to Geupchan; blue for Daenama and Nama; yellow for the six ranks below. The two upper classes carried an ivory tablet. The cut is the old Samhan one: a long coat closed left over right with a band at collar, cuff and hem, over wide trousers. The pointed openwork cap is the gold one from Cheonmachong, worn over the topknot.',
		look: ['Purple damask: only ranks one to five', 'A black leather belt set with gilt plaques', 'The cap is far smaller than a head: it sits on the topknot'],
		board: '/ref_hanbok_silla.png',
		...fig({
			height: 1.7,
			head: { relic: 'silla-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: PURPLE, damask: true, hem: 0.3, flare: 0.06, collar: 'right', trim: '#2c1640', sleeve: 0.17 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'silla-official-649',
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Silla official in Tang dress',
		ko: '신라 관인 단령 (649년 이후)',
		status: 'excavated',
		date: 'After 649',
		size: 'Figure 1.70 m; the clay figures are 12–21 cm',
		where: 'Clay figures from the Yonggang-dong and Hwangseong-dong tombs, Gyeongju (Gyeongju National Museum); Samguk Sagi, Jindeok 3',
		note: 'Kim Chunchu came back from Chang’an in 648 with leave to adopt Tang court dress, and in the first month of 649 Silla’s officials put it on. The coat is the round-collared danryeong, closed at the right shoulder, with a soft black futou tied over the topknot, a plaque belt and black boots. Crimson is the colour of the sixth to ninth ranks. The clay officials buried in the Yonggang-dong tomb wear exactly this, and hold a tablet in both hands.',
		look: ['The round collar closes at the wearer’s right with a narrow band', 'The futou’s two tails hang behind and move in the wind', 'Same rank colours as before; only the cut is new'],
		board: '/research/silla-yonggang-dong-attendant.jpg',
		...fig({
			height: 1.7,
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: '#b3262e', hem: 0.2, flare: 0.07, collar: 'round', trim: '#b3262e', sleeve: 0.12 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.32 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'chunchu',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Kim Chunchu',
		ko: '김춘추',
		status: 'fictional',
		date: '604–661; King Muyeol from 654',
		size: 'Figure 1.72 m; cap ornament 23 cm',
		where: 'The chronicle’s board; butterfly cap ornament from Cheonmachong (Gyeongju National Museum, Treasure 618)',
		note: 'The chronicle dresses Chunchu in magenta-crimson silk with a charcoal sash, the brightest robe at a council of blue and white. On his cap stands the gold butterfly from Cheonmachong, wings spread. He is the man who changes what Silla wears: his embassy of 648 brings back the round-collared Tang coat, and as envoy he goes in white with crimson bands.',
		look: ['A gold butterfly, wings pierced and hung with spangles, stands at the front of the cap', 'Wide sleeves lined in white', 'The sash is charcoal, not a rank colour'],
		story: 'Grandson of a deposed king. He goes to Pyongyang in 642 and is held there, to Yamato in 647, to Chang’an in 648. With Kim Yushin he takes the throne in 654 and Baekje in 660.',
		board: '/ch_chunchu.png',
		...fig({
			height: 1.72,
			head: { relic: 'silla-butterfly' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#b0224f', damask: true, hem: 0.16, flare: 0.1, collar: 'right', trim: '#b0224f', sleeve: 0.24 },
			belt: { kind: 'sash', color: CHARCOAL },
			shoes: { color: BLACK },
			carry: [atHip('chunchu-sword', 1.12)]
		})
	},
	{
		id: 'bidam',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Bidam',
		ko: '비담',
		status: 'fictional',
		date: 'd. 647',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi, Seondeok 16',
		note: 'A white outer robe figured with black galloping horses, navy bands at the lapel and over the shoulders, and a plum under-robe showing at the collar and inside the sleeves. The horses are his sign: his sword carries the heavenly horse in its ring. White is the colour Silla’s people wore, so the head of the nobles’ council dresses as one of them and marks it with a herd.',
		look: ['Each horse is a hand long, at full stretch', 'Plum silk shows inside the cuffs', 'Navy over the shoulders, where the queen wears Silla blue'],
		story: 'Made Sangdaedeung in 645. In the first month of 647 he rises at Myeonghwal fortress, saying a woman cannot rule well. A star falls on Wolseong; Yushin flies a burning kite to send it back up. Bidam is put to death ten days later.',
		board: '/ch_bidam.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			inner: '#5b2452',
			trousers: { color: '#5b2452', wide: 0.11 },
			robe: { color: '#f1ece0', figure: { kind: 'horses', color: '#15141a' }, hem: 0.14, flare: 0.1, collar: 'right', trim: '#1b2a52', trimW: 0.055, sleeve: 0.26, yoke: '#1b2a52' },
			belt: { kind: 'sash', color: '#1b2a52' },
			shoes: { color: BLACK },
			pose: 'rest',
			carry: [atHip('horse-sword', 1.12)]
		})
	},
	{
		id: 'silla-lady-664',
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Silla lady in Tang dress',
		ko: '신라 귀부인 (664년 이후)',
		status: 'excavated',
		date: 'After 664',
		size: 'Figure 1.55 m; the clay figures are 12–17 cm',
		where: 'Clay figures from the Yonggang-dong and Hwangseong-dong tombs, Gyeongju; Samguk Sagi, Munmu 4',
		note: 'Fifteen years after the men, in 664, King Munmu ordered the women of Silla into Tang dress too. The skirt is tied high above the breast and falls straight to the floor; a short, narrow-sleeved jacket goes under it, and a long shawl is laid over the shoulders with both ends left down the front. The clay women from Yonggang-dong stand like this with their hands folded inside the shawl.',
		look: ['The skirt band sits above the breast, not at the waist', 'The shawl is gauze: you can see the jacket through it', 'Hair in a high knot at the crown'],
		board: '/research/silla-yonggang-dong-woman.jpg',
		...fig({
			woman: true,
			height: 1.55,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#b8473c', top: 1.33, hem: 0.03, flare: 0.25, pleats: 22, band: '#d9c27a' },
			robe: { color: '#e9dcb8', hem: 1.22, collar: 'right', trim: '#e9dcb8', trimW: 0.03, sleeve: 0.055 },
			cape: { kind: 'shawl', color: '#e3c66a', hem: 0.55 },
			shoes: { color: '#b8473c', toe: true }
		})
	},
	{
		id: 'silla-commoner',
		nation: 'silla',
		category: 'daily',
		mount: 'mannequin',
		en: 'Silla commoner in white',
		ko: '신라 평민 백의',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.68 m',
		where: 'Book of Sui 81: 服色尚素 (in dress they esteem plain white); Samguk Sagi, Treatise on Dress',
		note: 'A hip-length jacket and wide trousers of undyed hemp, closed left over right with a dark band at the collar and cuffs, tied with a cloth belt, the trousers bound at the ankle for work. The Sui envoys noted that Silla esteemed plain white. The sumptuary rules later written into the Samguk Sagi allow the common people only cloth of coarse count, no silk gauze, no gold or silver, and leather or straw on the feet.',
		look: ['Unbleached hemp: warmer than the bleached white of the court', 'The trousers are tied at the ankle', 'Straw shoes'],
		board: '/research/still-commoners-white.jpg',
		...fig({
			skin: '#d8b08c',
			height: 1.68,
			hair: 'topknot',
			inner: HEMP,
			trousers: { color: HEMP, wide: 0.1, tie: '#3a3530' },
			robe: { color: HEMP, hem: 0.8, collar: 'right', trim: '#2a2622', trimW: 0.04, sleeve: 0.065 },
			belt: { kind: 'sash', color: HEMP, tails: 2 },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'gwanchang',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Gwanchang the hwarang',
		ko: '화랑 관창',
		status: 'fictional',
		date: '645–660',
		size: 'Figure 1.58 m',
		where: 'The chronicle’s board; Samguk Sagi 47, Biography of Gwanchang',
		note: 'The hwarang of the chronicle wear a white coat to the shin with the collar and sash in one colour of their own. Gwanchang’s is crimson. The cut is a young man’s: narrower sleeves than the court, trousers tucked into riding boots, a ring sword at the left hip. He is sixteen, and stands a head shorter than the generals.',
		look: ['Crimson only at the collar, the cuffs and the sash', 'The plain ring sword all Samhan carries', 'A crimson jougwan and a gold crescent at the brow'],
		story: 'At Hwangsanbeol in 660 he rides alone into the Baekje line, is taken and sent back by Gyebek for his youth, drinks a handful of well water and rides in again. Gyebek sends his head home tied to his saddle. The Silla army breaks the line that day.',
		board: '/ch_gwanchang.png',
		...fig({
			build: 'youth',
			height: 1.58,
			hair: 'topknot',
			headband: '#c21f26',
			crescent: 'gold',
			hat: { make: hwarangCap('#c21f26') },
			inner: '#c21f26',
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: WHITE, hem: 0.36, flare: 0.07, collar: 'right', trim: '#c21f26', trimW: 0.045, sleeve: 0.1 },
			belt: { kind: 'sash', color: '#c21f26' },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'yushin',
		unique: true,
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Kim Yushin',
		ko: '김유신',
		status: 'fictional',
		date: '595–673',
		size: 'Figure 1.78 m; sword 1.04 m',
		where: 'The chronicle’s board; Samguk Sagi 41–43, Biography of Kim Yushin',
		note: 'A Silla-blue coat and trousers under a cuirass of blued iron lamellae, shoulder guards, dark wrapped forearms and a plum-violet sash knotted in front with the ends left long. Blue is Silla; the plum sash is the one colour he keeps from Gaya, whose last king was his great-grandfather. At his hip hangs the Four Tigers sword with the twin fish of Gaya in its ring.',
		look: ['Each plate is round at the head and square at the foot, and each row hangs outside the row above', 'The armour skirt is split front and back for the saddle', 'The sash is plum, not blue', 'Twin fish in the sword’s ring: the mark of Geumgwan Gaya'],
		story: 'Born in 595 to the Gaya royal line inside Silla. He makes the hwarang’s oath at fifteen, holds the Baekje frontier for thirty years, puts down Bidam in 647, takes Sabi in 660 and lives to see Pyongyang fall in 668.',
		yaw: 0.34,
		board: '/ch_kim_yushin.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'loose',
			headband: SILLA_BLUE,
			inner: WHITE,
			trousers: { color: '#1b3f86', wide: 0.105 },
			robe: { color: SILLA_BLUE, hem: 0.44, flare: 0.07, collar: 'right', trim: '#173a7c', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'blue', cord: '#16264a', skirt: 0.62, shoulders: true, officer: true, arms: true },
			belt: { kind: 'sash', color: '#6a2a6e', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('saingeom', 1.14)],
			signature: { stance: { right: hold('right', ARMS.command), left: hold('left', ARMS.onHilt) } }
		})
	},
	{
		id: 'seohyeon',
		unique: true,
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Kim Seohyun',
		ko: '김서현',
		status: 'fictional',
		date: 'c. 570–647',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 41, Biography of Kim Yushin',
		note: 'Yushin’s father, in the same Silla blue as his son but older and plainer: grey iron lamellae over a blue coat, a blue sash, a blue band round the brow, and a short beard. The record: a grandson of the last king of Geumgwan Gaya, he married a Silla princess without her father’s leave, and in 629 he led the army at Nangbi fortress with Yushin beside him. The armour and colours are the chronicle’s; the ring-pommel sword is the excavated kind.',
		look: ['Blue under grey iron: his son’s colours, worn first', 'A band of blue round the brow', 'He stands beside Yushin'],
		story: 'He finds the steam cavern first, and the sisters love the first Kim.',
		board: '/ch_kim_seohyun.png',
		...fig({
			build: 'heroic',
			height: 1.76,
			hair: 'topknot',
			beard: 0.05,
			headband: '#3f79b4',
			inner: WHITE,
			trousers: { color: '#1b3f86', wide: 0.105 },
			robe: { color: '#3f79b4', hem: 0.4, flare: 0.07, collar: 'right', trim: '#2a5a8c', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#2a3a52', skirt: 0.6, shoulders: true, officer: true, arms: true },
			belt: { kind: 'sash', color: '#5aa0d0', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('hwandudaedo', 1.14)]
		})
	},
	{
		id: 'silla-soldier',
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Silla armoured rider',
		ko: '신라 찰갑 무사',
		status: 'excavated',
		date: '5th century',
		size: 'Figure 1.70 m; helmet bowl 23 cm',
		where: 'Jjoksaem tomb C10, Gyeongju (found 2009): a rider’s lamellar and his horse’s armour in one pit; Sara-ri tomb 130',
		note: 'A coat of small iron plates laced in rows from collar to thigh, a standing collar of longer plates round the neck, shoulder flaps, and a tall helmet of upright strips riveted together with a short red plume in a cup at the top. The Jjoksaem pit of the fifth century held a complete set laid out where it was buried, the horse’s armour underneath and the man’s on top, and so shows how the pieces go together. Silla learned heavy cavalry from Goguryeo, whose army came south in 400.',
		look: ['The helmet is made of some two dozen upright strips; count the rivet lines', 'A collar of lamellae stands round the neck and is open at the throat', 'Red cord and red cloth edging: Silla’s soldiers in the chronicle'],
		board: '/research/silla-sara-ri-armor.jpg',
		...fig({
			height: 1.7,
			head: { relic: 'silla-helm' },
			inner: WHITE,
			trousers: { color: '#7a2a26', wide: 0.1 },
			robe: { color: '#8f2a26', hem: 0.46, flare: 0.07, collar: 'right', trim: '#5e1a18', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#a01c20', skirt: 0.6, collar: true, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo')]
		})
	},
	{
		id: 'sona',
		unique: true,
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Sona at Adal fortress',
		ko: '소나',
		status: 'fictional',
		date: 'died 675',
		size: 'Figure 1.74 m; glaive 2.3 m',
		where: 'The chronicle’s board; Samguk Sagi 47, Biography of Sona',
		note: 'A border soldier in a padded coat of grey-blue under a short lamellar vest, wide trousers bound into boots, and the soft folded cap the chronicle calls bokbalgun, worn by a man whose father came down from the north. Arrows stand in him front and back. The Samguk Sagi gives the story: in 675 the commander at Adal fortress sent the garrison out to plant hemp, Malgal riders came on the empty walls, and Sona fought alone until the arrows stood in him like a hedgehog’s quills. The dress, the cap and the glaive are the chronicle’s.',
		look: ['The arrows: most from the front and the left, a few in the back', 'The folded cap, its crown fallen forward', 'Grey-blue under steel: a border soldier, not a general'],
		story: 'He holds the gate of an empty fort until he cannot fall down. King Munmu weeps when he hears and gives the dead man a rank.',
		yaw: -0.22,
		...fig({
			build: 'heroic',
			height: 1.74,
			hat: { make: foldedCap('#1c2228', '#b9b4a6') },
			inner: WHITE,
			trousers: { color: '#4a5a62', wide: 0.11 },
			robe: { color: '#56707a', hem: 0.62, flare: 0.07, collar: 'right', trim: '#2a3a42', trimW: 0.04, sleeve: 0.07 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#2a3a42', skirt: 0.92, shoulders: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [...arrowsIn(17)(m, f), ...glaive('#2a6f6a')(m, f)],
			// the glaive taken up before him in both hands, leaning on it: how he stands at the end
			signature: { stance: both(ARMS.onShaft), extras: (m, f) => [...arrowsIn(17)(m, f), ...glaiveBefore('#2a6f6a')(m, f)] }
		})
	},
	{
		id: 'munmu',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Munmu',
		ko: '문무왕',
		status: 'fictional',
		date: '626–681; r. 661–681',
		size: 'Figure 1.76 m; crown 32.5 cm',
		where: 'The chronicle’s board, over the Cheonmachong crown; Samguk Sagi 6–7; Samguk Yusa 2, Manpasikjeok',
		note: 'Crimson silk with a gold dragon climbing each sleeve, gold key-fret bands at the collar, and the blue yoke of Silla over the shoulders, the same yoke his aunt Sunduk wears. The robe is the chronicle’s. The crown is the excavated one, and the dragon is his by record: he asked to be burned and buried in the East Sea so that he could guard the coast as a dragon, and the rock of Daewangam off Gampo is still called his tomb. At his hip hangs the three-ring sword he has carried since he was the prince Bupmin.',
		look: ['A dragon in gold on each sleeve, head up', 'A sea dragon coiled in the ring of his sword', 'The blue yoke: the queen’s, a generation on'],
		story: 'Bupmin, son of Chunchu and Munhee. He fights at Sabi in 660, takes the throne in 661, takes Pyongyang with Tang in 668 and then drives Tang out by 676. In 664 he orders the women of Silla into Tang dress.',
		board: '/ch_munmu.png',
		...fig({
			height: 1.76,
			beard: 0.03,
			head: { relic: 'silla' },
			inner: '#e3bd4a',
			trousers: { color: '#7a1a1c', wide: 0.11 },
			robe: { color: '#a31a20', figure: { kind: 'dragon', color: '#e0b040' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#c8962e', trimW: 0.05, fret: '#7a1a1c', sleeve: 0.29, yoke: '#1b3f86' },
			belt: { kind: 'gold', color: '#d9aa3a' },
			shoes: { color: BLACK, toe: true },
			pose: 'rest',
			carry: [atHip('three-ring-sword', 1.12)]
		})
	},
	{
		id: 'hyukgose',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Hyukgosé',
		ko: '박혁거세',
		status: 'fictional',
		date: 'Trad. r. 57 BCE–4 CE',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 1; Samguk Yusa 1',
		note: 'The legend gives the founder no dress at all: a white horse kneels by the well Najeong, a purple egg lies where it knelt, and the boy who comes out of it shines so that the birds and beasts dance. The chronicle dresses him in the brightest blue in the hall, the colour that becomes Silla’s, with yellow at the cuffs and a white sash tied in front. No cap and no gold: there is no court yet to rank.',
		look: ['Blue before there is a Silla to wear it', 'Yellow cuffs turned back', 'A plain white sash, its ends to the knee'],
		story: 'Hatched from an egg at Najeong and raised by the six village chiefs of Jinhan, who make him king at thirteen in 57 BCE. He rules sixty-one years, rises to heaven, and falls back to earth in five pieces a week later.',
		board: '/ch_hyukgose.png',
		...fig({
			height: 1.76,
			hair: 'topknot',
			hairColor: '#10201a',
			inner: WHITE,
			trousers: { color: '#1f6fc4', wide: 0.11 },
			robe: { color: '#1f78d2', hem: 0.2, flare: 0.1, collar: 'right', trim: '#1f78d2', sleeve: 0.13, cuff: '#e8d048' },
			belt: { kind: 'sash', color: WHITE, tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'alyoung',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Lady Alyoung',
		ko: '알영부인',
		status: 'fictional',
		date: 'Trad. 53 BCE–4 CE',
		size: 'Figure 1.55 m',
		where: 'The chronicle’s board; Samguk Yusa 1; Samguk Sagi 1',
		note: 'A dragon comes to the well Alyeong and a girl is born from its right side; her lip is a chicken’s beak until she is bathed in the north stream, where it falls away. She is made queen beside Hyukgosé and the people call the pair the Two Sages. The chronicle gives her his blue, a shade toward violet, and a navy sash. Nothing in the record describes her dress.',
		look: ['His blue, turned toward violet', 'Hair wound up and pinned at the side'],
		story: 'Born of the well dragon in the same year the founder is found. She goes round the villages with him teaching farming and silk, and dies in the same year he does.',
		board: '/ch_alyoung.png',
		...fig({
			woman: true,
			height: 1.55,
			hair: 'wound',
			inner: WHITE,
			skirt: { color: '#2a6cb8', hem: 0.03, flare: 0.3, pleats: 20 },
			robe: { color: '#6f7fd0', hem: 0.86, flare: 0.04, collar: 'right', trim: '#2a3f8a', trimW: 0.04, sleeve: 0.16 },
			belt: { kind: 'sash', color: '#1b2a5a', tails: 2 },
			shoes: { color: '#1b2a5a', toe: true }
		})
	},
	{
		id: 'mishil',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Mishil',
		ko: '미실',
		status: 'fictional',
		date: '6th century, if she lived',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; the Hwarang Segi manuscripts (surfaced 1989; authenticity disputed)',
		note: 'Mishil is in neither the Samguk Sagi nor the Samguk Yusa. She is known only from the Hwarang Segi, a text that surfaced in 1989 as a twentieth-century hand copy and that most historians do not accept as the lost eighth-century book. The chronicle keeps her as a character and marks her as one. Her dress is cream silk with great sleeves, navy at the collar and over the shoulders, a blue sash, a key-fret band in orange and blue at the hem, and her hair left long.',
		look: ['A key-fret woven into the hem band', 'Hair down, with one band across the crown', 'Navy over the shoulders, as Bidam wears it'],
		story: 'In the Hwarang Segi she is consort to three kings and keeper of the royal seal, and the hwarang rise and fall at her word.',
		board: '/ch_mishil.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.6,
			hair: 'loose',
			inner: '#2a4a7a',
			skirt: { color: '#efe7d2', hem: 0.03, flare: 0.26 },
			robe: { color: '#efe6cf', hem: 0.16, flare: 0.14, collar: 'right', trim: '#27406e', trimW: 0.05, fret: '#c8742a', sleeve: 0.28, yoke: '#27406e' },
			belt: { kind: 'sash', color: '#3f6fa8' },
			shoes: { color: '#27406e', toe: true }
		})
	},
	{
		id: 'munhee',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Munhee, Queen Munmyeong',
		ko: '문희 (문명왕후)',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.55 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Taejong Chunchu-gong; Samguk Sagi 6',
		note: 'A rose dress tied above the breast and a pale blue-green robe with great sleeves worn open over it, gold pins in the hair. The high-tied dress is the Tang cut that Silla’s women take up in her lifetime, by her own son’s order of 664. The story the histories tell of her is about cloth too: her sister Bohee dreams of flooding the capital from the top of Seoak, and Munhee buys the dream from her for a silk skirt.',
		look: ['The robe is worn open, to show the dress', 'The dress is tied above the breast, not at the waist', 'Gold flower pins at the crown'],
		story: 'Kim Yushin’s younger sister. He tears Chunchu’s coat tie at a ball game and sends her to sew it. She marries Chunchu, and their son is Munmu.',
		board: '/ch_munhee.png',
		...fig({
			woman: true,
			height: 1.55,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#d2475a', top: 1.33, hem: 0.03, flare: 0.26, pleats: 18, band: '#b93a4c' },
			robe: { color: '#a9c9d8', hem: 0.2, flare: 0.12, collar: 'open', trim: '#efe6cf', trimW: 0.045, sleeve: 0.27 },
			shoes: { color: '#d2475a', toe: true },
			extras: (m) => pins(m)
		})
	},	{
		id: 'momal',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Park Jesang (Momal)',
		ko: '박제상 (모말)',
		status: 'fictional',
		date: 'd. 418',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 45; Samguk Yusa 1',
		note: 'A blue coat worn open over a navy jacket with a pale blue collar, a gold belt, and on the topknot a small black cap with gold bird wings that run round it and sweep back, the way the memorial statues of Park Jesang wear them. The wings are the form of the gold bird-wing ornaments of the Gyeongju mounds; the rest is the chronicle’s. The record: he brought King Nulji’s brother home from Goguryeo by talk, then sailed to Wa as a defector to bring the other, got him away by sea and stayed behind. He would not serve Wa, and was burned on Mokdo. The Samguk Yusa gives his name as Kim Jesang; the Samguk Sagi as Park, and Momal.',
		look: ['Gold wings wrapped round a small black cap', 'Blue over navy, the coat worn open', 'The gold belt of a true-bone lord'],
		story: 'He takes two princes home and stays behind to be killed for it. As a boy the south shore called him Momal.',
		board: '/ch_park_momal.png',
		...fig({
			height: 1.76,
			beard: 0.05,
			head: { relic: 'jesang-wings' },
			pose: 'rest',
			inner: '#c4d6ea',
			trousers: { color: '#1f2c4a', wide: 0.11 },
			// the navy jacket and its skirts, under the open coat
			skirt: { color: '#22325a', top: 1.42, hem: 0.08, flare: 0.1 },
			robe: { color: '#3a5ca8', hem: 0.12, flare: 0.12, collar: 'open', trim: '#2c4a8c', trimW: 0.05, sleeve: 0.22 },
			belt: { kind: 'gold', color: '#c99a3a' },
			shoes: { color: BLACK }
		})
	},

	{
		id: 'sadaham',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Sadaham the hwarang',
		ko: '화랑 사다함',
		status: 'fictional',
		date: 'c. 547–564',
		size: 'Figure 1.66 m',
		where: 'The chronicle’s board; Samguk Sagi 44, Biography of Sadaham',
		note: 'A sky-blue coat, dark splinted guards on the forearms, a cuirass of grey iron lamellae with shoulder rows, a dark blue band tied round the brow and a crimson sash knotted in front, its ends to the knee. The armour is the lamellar coat Silla’s riders wore in his century. He is fifteen or sixteen when he wears it.',
		look: ['A crimson sash over grey iron', 'Blue at the brow and in the coat', 'A head shorter than the generals: he is a boy', 'The crimson jougwan over the crescent headband'],
		story: 'In 562 he begs leave to ride with Isabu against Daegaya, and is first through the gate with five thousand horse. He frees the three hundred captives given him as his reward, takes only poor land by the river, and dies at seventeen of grief for his friend Mugwan.',
		board: '/ch_sadaham_armor.png',
		...fig({
			build: 'youth',
			height: 1.66,
			hair: 'loose',
			headband: '#1b2f6a',
			crescent: '#f2efe6',
			hat: { make: hwarangCap('#a0203a') },
			inner: WHITE,
			trousers: { color: '#2a7fc8', wide: 0.1 },
			robe: { color: '#2f8bd6', hem: 0.4, flare: 0.07, collar: 'right', trim: '#1f5fa0', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#3a4250', skirt: 0.7, shoulders: true, arms: true },
			belt: { kind: 'sash', color: '#b3203f', tails: 2 },
			shoes: { color: BLACK, boot: 0.32 },
			carry: [atHip('hwandudaedo', 1.08)]
		})
	},
	{
		id: 'silla-hwarang',
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Hwarang of Seorabeol',
		ko: '서라벌의 화랑',
		status: 'fictional',
		date: '576–7th century',
		size: 'Figure 1.70 m; jougwan 40 cm',
		where: 'Samguk Sagi 4 (Jinheung, year 37: handsome youths dressed and adorned, named hwarang); Samguk Yusa 3; the chronicle’s boards',
		note: 'The hwarang as the chronicle dresses every one of them: a sky-blue coat to the shin over white trousers bound into riding boots, a crimson sash, a dark headband with a gold crescent moon at the brow, and above it the small silk jougwan with two barred feathers. The record says only that King Jinheung chose handsome youths of good family, dressed and adorned them, and called them hwarang, flower boys; that they roamed the mountains and rivers with songs and music; and that good ministers and brave generals came out of them. The colours, the crescent and the cap are the chronicle’s.',
		look: ['The crescent moon at the brow: Silla’s banner worn on the head', 'The jougwan sits above the headband, never over it', 'A ring sword at the hip: they are soldiers too'],
		story: 'A boy of True Bone or Head Rank Six joins a hwarang’s band at fourteen or fifteen and keeps the five commandments Wongwang gave: serve the king with loyalty, your parents with filial love, your friends with faith, never retreat in battle, and kill with discrimination.',
		board: '/crest_hwarang.png',
		...fig({
			build: 'youth',
			height: 1.7,
			hair: 'topknot',
			headband: '#1b2a52',
			crescent: 'gold',
			hat: { make: hwarangCap(SILLA_BLUE) },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: '#5aa0d8', hem: 0.36, flare: 0.08, collar: 'right', trim: '#2f6fb6', trimW: 0.04, sleeve: 0.1 },
			belt: { kind: 'sash', color: '#c21f26', tails: 2 },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'yushin-hwarang',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Kim Yushin the hwarang',
		ko: '화랑 김유신',
		status: 'fictional',
		date: '609–c. 615',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Samguk Sagi 41 (a hwarang at fifteen, his band called the Yonghwa Hyangdo)',
		note: 'Yushin before the beard: the Silla blue he wears all his life, a vest of dark lamellae strapped over it, wrapped forearms, a blue headband with a gold crescent and a blue jougwan over the topknot. The record: at fifteen he became a hwarang and his followers were called the Band of the Dragon Flower; at seventeen he went alone into a cave on Jungak to pray for the strength to drive out the enemies of the Three Kingdoms. The dress is the chronicle’s.',
		look: ['Beardless: the general without the years', 'Blue at the cap, the brow and the coat', 'Plates only over the breast and back: a boy’s first armour'],
		story: 'The Yonghwa band follow him into the hills. Bidam, Alchun and Chunchu train in the same yard.',
		board: '/ch_kim_yushin_hwarang.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'topknot',
			headband: SILLA_BLUE,
			crescent: 'gold',
			hat: { make: hwarangCap('#1b3f86') },
			inner: WHITE,
			trousers: { color: '#1b3f86', wide: 0.105 },
			robe: { color: SILLA_BLUE, hem: 0.4, flare: 0.07, collar: 'right', trim: '#173a7c', sleeve: 0.07 },
			armor: { kind: 'lamellar', look: 'blue', cord: '#3a2a1e', skirt: 1.0, arms: true },
			belt: { kind: 'sash', color: '#16264a', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('hwandudaedo', 1.14)]
		})
	},
	{
		id: 'chunchu-hwarang',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Kim Chunchu the hwarang',
		ko: '화랑 김춘추',
		status: 'fictional',
		date: 'c. 618',
		size: 'Figure 1.72 m',
		where: 'The chronicle’s board',
		note: 'The magenta he will wear as king, cut short for the yard: a coat to the shin over white sleeves, iron guards on the shoulders, a black sash, a magenta headband with a gold crescent, and a magenta jougwan with two dark feathers. The record does not say Chunchu was a hwarang; the chronicle puts him in the yard with Yushin, Bidam and Alchun.',
		look: ['Magenta, the colour of his house in the chronicle', 'Grey iron on the shoulders and nowhere else', 'Dark crow feathers, not pheasant'],
		story: 'The grandson of a deposed king, the one in the yard who never needs to win a bout to be the one who wins.',
		board: '/ch_chunchu_hwarang.png',
		...fig({
			height: 1.72,
			hair: 'topknot',
			headband: '#b0224f',
			crescent: 'gold',
			hat: { make: hwarangCap('#b0224f', 'crow') },
			inner: '#1b2a52',
			trousers: { color: '#b0224f', wide: 0.105 },
			robe: { color: '#b0224f', damask: true, hem: 0.34, flare: 0.08, collar: 'right', trim: '#8a1a3e', sleeve: 0.08, sleeveColor: WHITE },
			guards: { look: 'steel', cord: '#3a3a40' },
			belt: { kind: 'sash', color: '#17151a', tails: 2 },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'bidam-hwarang',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Bidam the hwarang',
		ko: '화랑 비담',
		status: 'fictional',
		date: 'c. 618',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board',
		note: 'A violet coat worn open over black, black trousers and a black sash, the long hair loose under a violet jougwan with two crimson feathers, and a violet headband with a white crescent. The record knows Bidam only as Sangdaedeung in 645 and a rebel in 647. His youth, the yard and the violet are the chronicle’s.',
		look: ['Violet over black: his mother’s colour in the chronicle', 'Crimson feathers, the only red on him', 'The coat hangs open: he never closes it'],
		story: 'Mishil’s son in the yard of the hwarang, quicker than Yushin with a blade and slower to be forgiven for it.',
		board: '/ch_bidam_hwarang.png',
		...fig({
			height: 1.74,
			hair: 'loose',
			headband: '#5b2a86',
			crescent: '#f2efe6',
			hat: { make: hwarangCap('#5b2a86', 'crimson') },
			inner: '#141318',
			under: { color: '#141318', hem: 0.06 },
			trousers: { color: '#141318', wide: 0.11 },
			robe: { color: '#5b2a86', hem: 0.12, flare: 0.12, collar: 'open', trim: '#4a2070', trimW: 0.04, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#141318', tails: 2 },
			shoes: { color: BLACK },
			pose: 'rest'
		})
	},
	{
		id: 'alchun-hwarang',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Alchun the hwarang',
		ko: '화랑 알천',
		status: 'fictional',
		date: 'c. 612',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board',
		note: 'Teal silk with a crimson collar and a crimson sash, a teal headband with a white crescent and a green jougwan with two barred feathers. The record names Alcheon as a general in 636 and Sangdaedeung in 651; that he was a hwarang, and the teal, are the chronicle’s.',
		look: ['Teal and crimson, the colours he keeps into old age', 'A green cap, a teal band'],
		story: 'The one in the middle of the yard, between Yushin and Bidam, as he will be in the council.',
		board: '/ch_alchun_hwarang.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'topknot',
			headband: '#1e6f7a',
			crescent: '#f2efe6',
			hat: { make: hwarangCap('#2f7a4a') },
			inner: '#c2244a',
			trousers: { color: '#1e7f8c', wide: 0.11 },
			robe: { color: '#1e7f8c', hem: 0.16, flare: 0.12, collar: 'right', trim: '#c2244a', trimW: 0.045, sleeve: 0.24 },
			belt: { kind: 'sash', color: '#c2244a', tails: 2 },
			shoes: { color: BLACK }
		})
	},

	/* -------------------------------------------------- Baekje */
	{
		id: 'baekje-king',
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King of Baekje in audience dress',
		ko: '백제 왕의 조복',
		status: 'recorded',
		date: '6th–7th century',
		size: 'Figure 1.72 m; gold flowers 30.7 cm',
		where: 'Old Book of Tang 199: 其王服大袖紫袍, 青錦袴, 烏羅冠, 金花為飾, 素皮帶, 烏革履; gold cap ornaments of King Muryeong (Gongju National Museum, National Treasure 154)',
		note: 'The Tang history gives the king’s dress piece by piece: a purple robe with great sleeves, trousers of blue brocade, a cap of black gauze dressed with gold flowers, a belt of white leather and shoes of black leather. Every piece is here. The gold flowers are the pair found beside King Muryeong’s head in 1971, thin sheets cut into honeysuckle flames, standing at either side of the black cap.',
		look: ['The sleeves are the widest in the hall: 大袖, great sleeves', 'Blue brocade shows below the robe', 'A plain white leather belt where Silla wears gold'],
		board: '/crown_baekje.jpeg',
		yaw: 0.4,
		...fig({
			height: 1.72,
			head: { relic: 'baekje' },
			inner: WHITE,
			trousers: { color: '#22508f', dots: '#3f74b8', wide: 0.125 },
			robe: { color: PURPLE, damask: true, hem: 0.52, flare: 0.1, collar: 'right', trim: '#2c1640', trimW: 0.05, sleeve: 0.33 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'euija',
		unique: true,
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Euija',
		ko: '의자왕',
		status: 'fictional',
		date: 'r. 641–660',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi 28',
		note: 'The chronicle’s Euija does not wear the purple of the histories. He wears crimson with a charcoal collar and gold at the hem and sash, and on his head the crown of his house: the black silk cap with the gold flame ornaments found by King Muryeong’s head in Gongju, the relic hall’s own. The histories say the king of Baekje wore a black gauze cap with gold flowers, and Muryeong’s pair is the one that survives. It is the dress of the king who took forty fortresses in his second year.',
		look: ['The gold flames of Baekje’s crown, one at each side of the cap', 'Charcoal collar on crimson', 'Roundels woven in the crimson'],
		story: 'Called the Zengzi of the East for his filial piety. In 642 he takes forty Silla fortresses and Daeya. In 660 Sabi falls; he surrenders at Ungjin and is carried to Luoyang with his court, and dies there the same year.',
		board: '/ch_euija_young.png',
		...fig({
			height: 1.74,
			head: { relic: 'baekje' },
			inner: '#dcb53a',
			trousers: { color: CHARCOAL, wide: 0.11 },
			robe: { color: '#a3212a', figure: { kind: 'brocade', color: '#c8862e' }, hem: 0.14, flare: 0.1, collar: 'right', trim: CHARCOAL, trimW: 0.055, sleeve: 0.26 },
			belt: { kind: 'sash', color: '#c9a13a' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'baekje-official',
		nation: 'baekje',
		category: 'court',
		mount: 'mannequin',
		en: 'Baekje minister with the silver flower',
		ko: '백제 나솔 이상 관인 (은화관식)',
		status: 'excavated',
		date: 'Sabi period, 538–660',
		size: 'Figure 1.70 m; silver flower 20.3 cm',
		where: 'Book of Zhou 49 and Samguk Sagi 24 (Goi 27); silver cap ornament from Neungsan-ri (Buyeo National Museum)',
		note: 'Baekje had sixteen ranks in three colours. The first six, Jwapyeong down to Nasol, wore purple and a flower of silver on the cap. The seventh to the eleventh wore crimson, the twelfth to the sixteenth blue, and below the sixth the belt told the rank: purple, black, red, blue, yellow, then white. A dozen of the silver flowers have been dug from Sabi-period tombs, each a single sheet folded down its spine with buds branching to either side. The Book of Zhou adds the cut: wide sleeves, and wide trousers.',
		look: ['The silver flower stands at the front of a black cap on an iron frame', 'Purple and silver: no gold, which was the king’s', 'Trousers wider than Silla’s'],
		board: '/research/abroad-liang-baekje-envoy.jpg',
		...fig({
			height: 1.7,
			head: { relic: 'baekje-silver' },
			inner: WHITE,
			trousers: { color: '#e6dcc0', wide: 0.125 },
			robe: { color: '#6a3190', damask: true, hem: 0.36, flare: 0.08, collar: 'right', trim: '#34184a', sleeve: 0.2 },
			belt: { kind: 'sash', color: '#34184a' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'baekje-lady',
		nation: 'baekje',
		category: 'women',
		mount: 'mannequin',
		en: 'Baekje unmarried woman',
		ko: '백제 미혼 여인',
		status: 'recorded',
		date: '6th–7th century',
		size: 'Figure 1.53 m',
		where: 'Book of Zhou 49: 婦人衣似袍而袖微大. 在室者編髮盤於首, 後垂一道為飾; 出嫁者乃分為兩道焉',
		note: 'The Book of Zhou has two sentences on Baekje women. Their dress is like the long coat, with the sleeves a little wide. A girl still at home braids her hair, coils it on her head and lets one braid hang down behind as an ornament; once married she parts it in two. The Book of Sui adds that they used no powder or eyebrow paint. So: a long coat in Baekje’s gold over a pleated skirt, and one braid down the back.',
		look: ['Walk round her: one braid hangs from the coil to the waist', 'The coat reaches the knee and its sleeves are wider than a Goguryeo woman’s'],
		board: '/ref_hanbok_baekje_gaya.png',
		...fig({
			build: 'slight',
			woman: true,
			height: 1.53,
			hair: 'coil',
			inner: WHITE,
			skirt: { color: '#7a2a40', hem: 0.03, flare: 0.27, pleats: 26 },
			robe: { color: '#d9ae4e', damask: true, hem: 0.56, flare: 0.09, collar: 'right', trim: '#7a2a22', trimW: 0.04, sleeve: 0.13 },
			belt: { kind: 'sash', color: '#7a2a22' },
			shoes: { color: '#7a2a40', toe: true }
		})
	},
	{
		id: 'gyebek',
		unique: true,
		nation: 'baekje',
		category: 'armour',
		mount: 'mannequin',
		en: 'General Gyebek',
		ko: '계백',
		status: 'fictional',
		date: 'd. 660',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Samguk Sagi 47, Biography of Gyebaek',
		note: 'Bright iron lamellae laced in red over a red coat and trousers, a broad red sash knotted in front, splinted forearm guards, and a round helmet with a deep neck guard and a spray of pheasant tail in its gilt cup. The round bowl is Baekje’s; Silla’s and Gaya’s helmets rise to a point.',
		look: ['Red lacing shows as two stitches on every plate', 'The helmet’s neck guard hangs in three rows to the shoulders', 'Forearm guards of long strips riveted side by side'],
		story: 'Dalsol of Baekje. In 660 he takes five thousand picked men to Hwangsanbeol against fifty thousand, wins four fights, sends the boy Gwanchang back alive once, and dies with his men when the line breaks.',
		yaw: 0.34,
		board: '/ch_gyebek_general.png',
		...fig({
			build: 'heroic',
			height: 1.8,
			head: { relic: 'baekje-helm' },
			inner: WHITE,
			trousers: { color: '#8f2a26', wide: 0.11 },
			robe: { color: '#9b2a26', hem: 0.44, flare: 0.07, collar: 'right', trim: '#5e1a18', sleeve: 0.075 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#a01c20', skirt: 0.6, shoulders: true, officer: true, arms: true },
			belt: { kind: 'sash', color: '#a01c20', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('muryeong-sword', 1.12)],
			// the sword drawn and held reversed, the blade laid back along the right forearm; the left hand open, keeping the distance
			signature: {
				stance: { right: hold('right', ARMS.acrossFront), left: hold('left', ARMS.guardOpen) },
				carry: [inHand('muryeong-sword', 'right', outward('right', [0.8, -0.3, -0.5]))]
			}
		})
	},
	{
		id: 'baekje-lacquer',
		nation: 'baekje',
		category: 'armour',
		mount: 'mannequin',
		en: 'Baekje lacquered armour of 645',
		ko: '백제 옻칠 갑옷 (공산성, 645년)',
		status: 'excavated',
		date: 'Dated 645',
		size: 'Figure 1.70 m; lacquer about 1 mm thick on each plate',
		where: 'Gongsanseong, Gongju: palace reservoir, excavated 2011 (Gongju National University Museum)',
		note: 'In 2011 a suit of lamellar armour came out of the mud of a reservoir inside Gongsanseong, the Ungjin palace fortress. The plates are leather, coated a millimetre thick in black lacquer that kept them whole for thirteen centuries. Red characters painted on them give a date: 行貞觀十九年四月二十一日, the twenty-first day of the fourth month of 645. It lay with a horse’s armour and a long sword under a thick layer of straw. The annals say Baekje sent ‘bright-light’ armour to the Tang court as a gift in 626.',
		look: ['Black, glossy and not metal: lacquer over hide', 'Yellow cord and yellow cloth edging: Baekje’s colour', 'A round helmet with a gilt knob in place of a plume'],
		board: '/research/still-baekje-lacquer.jpg',
		...fig({
			height: 1.7,
			head: { relic: 'baekje-lacquer-helm' },
			inner: WHITE,
			trousers: { color: '#c9a03a', wide: 0.105 },
			robe: { color: '#d0a43c', hem: 0.46, flare: 0.07, collar: 'right', trim: '#8a641a', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'black', cord: '#c9981c', skirt: 0.58, collar: true, shoulders: true },
			belt: { kind: 'sash', color: '#a01c20', tails: 2 },
			shoes: { color: BLACK, boot: 0.32 }
		})
	},
	{
		id: 'gunchogo',
		unique: true,
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Gunchogo',
		ko: '근초고왕',
		status: 'fictional',
		date: 'r. 346–375',
		size: 'Figure 1.78 m; sword 74.9 cm; wings 22 cm round',
		where: 'The chronicle’s board; Old Book of Tang 199 and Book of Zhou 49 (the king’s dress); Samguk Sagi 24; the Seven-Branched Sword (Isonokami Shrine, Nara)',
		note: 'Dressed as the Chinese histories describe the king of Baekje: a purple robe with great sleeves, trousers of blue brocade, a plain white leather belt and black leather shoes (Old Book of Tang 199; the Book of Zhou and the Book of Sui say the same). Those notices were written of the Sabi court two centuries after him, so they are the nearest record, not his own. The gold worked over the shoulders and the crimson under-robe at the collar are the chronicle’s, from its board, and so is the cap: a black hood on the topknot with gold bird wings that wrap it and sweep back. What he holds is real. The Seven-Branched Sword kept at Isonokami carries a gold-inlaid inscription saying it was made of hundred-times-forged iron for the king of Wa by the heir of the king of Baekje; the Nihon Shoki enters its arrival under a year that works out to 372, in this reign. The reading of its date is still argued.',
		look: ['Six branches and the tip: count seven points', 'Gold wings wrap the cap and sweep back behind it', 'Purple robe, blue brocade trousers, white belt: the record’s king of Baekje'],
		story: 'The king who makes Baekje a power. In 371 he takes thirty thousand men to Pyongyang, where the king of Goguryeo dies of an arrow; he holds the west coast and the sea roads to Jin and to Wa.',
		board: '/ch_gunchogo.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			beard: 0.045,
			head: { relic: 'geunchogo' },
			inner: '#a8203a',
			trousers: { color: '#2f4f8f', dots: '#6a8acc', wide: 0.12 },
			robe: { color: '#5a2470', figure: { kind: 'brocade', color: '#7a3c92' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#3a1648', trimW: 0.05, sleeve: 0.3, yoke: '#c79a3a' },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: BLACK, toe: true },
			pose: 'rest',
			carry: [inRightHand('chiljido')]
		})
	},
	{
		id: 'baekje-queen',
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'Queen of Baekje, with King Muryeong’s queen’s gold',
		ko: '백제 왕비 (무령왕비 관식)',
		status: 'placed',
		date: 'd. 526, buried 529',
		size: 'Figure 1.56 m; cap ornaments 22.6 cm',
		where: 'Tomb of King Muryeong, Gongju: queen’s cap ornaments (National Treasure 155), silver bracelets (National Treasure 160); Book of Zhou 49',
		note: 'The queen’s things were found where she was laid in 529: a pair of gold cap ornaments by her head, gold earrings, necklaces, gilt-bronze shoes, and a silver bracelet with two dragons round it, signed inside by its maker: made in the gengzi year, 520, by Dari, for the great lady. The ornaments stand here on a black silk cap, as they stood then. Her dress did not survive, so it is placed from the Book of Zhou, a long coat with sleeves a little wide over a skirt, in crimson to stand beside the king’s purple.',
		look: ['Two gold palmettes, each a vase on a lotus, stand at the sides of a black cap', 'Unlike the king’s pair, hers are symmetrical and carry no spangles', 'A coat to the knee over a pleated skirt'],
		board: '/research/baekje-muryeong-queen-bracelets.jpg',
		yaw: 0.4,
		...fig({
			woman: true,
			height: 1.56,
			head: { relic: 'baekje-queen' },
			inner: WHITE,
			skirt: { color: '#ead9b0', hem: 0.03, flare: 0.28, pleats: 26 },
			robe: { color: '#a3212a', damask: true, hem: 0.5, flare: 0.1, collar: 'right', trim: '#c79a3a', trimW: 0.045, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#5a2a82' },
			shoes: { color: '#c79a3a', toe: true }
		})
	},

	/* -------------------------------------------------- Goguryeo */
	{
		id: 'goguryeo-king',
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King of Goguryeo',
		ko: '고구려 왕',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.74 m',
		where: 'Old Book of Tang 199: 衣裳服飾, 唯王五綵, 以白羅為冠, 白皮小帶, 其冠及帶, 咸以金飾; tomb owner of Anak 3 (357)',
		note: 'Only the king wore the five colours, says the Tang history; his cap was white gauze and his narrow belt white leather, and both were dressed with gold. The lord painted in Anak tomb 3 in 357 sits under a canopy in a wide-sleeved red robe and a cap of white gauze over a black one, the nearest picture there is. The robe here is that red, woven with gold; the belt is white leather with a gold buckle. The crown is the gilt flame crown from the relic hall, standing in for the gauze cap.',
		look: ['Great sleeves and a hem to the floor: the long robe was for the court, the short jacket for everyone', 'White leather belt with gold fittings, as written'],
		board: '/research/goguryeo-anak-tomb-owner.jpg',
		...fig({
			height: 1.74,
			hair: 'bare',
			head: { relic: 'goguryeo' },
			inner: WHITE,
			trousers: { color: '#e6dcc0', wide: 0.12 },
			robe: { color: '#9b1a1f', figure: { kind: 'brocade', color: '#d9a43a' }, hem: 0.1, flare: 0.13, collar: 'right', trim: BLACK, trimW: 0.055, sleeve: 0.3 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'goguryeo-noble',
		nation: 'goguryeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Goguryeo noble in the feathered cap',
		ko: '고구려 귀족 (조우관)',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.72 m',
		where: 'Book of Zhou 49: 丈夫衣同袖衫, 大口袴, 白韋帶, 黃革履; murals of Muyongchong and Ssangyeongchong',
		note: 'A man of Goguryeo wore a jacket with tube sleeves, wide-mouthed trousers, a white leather belt and yellow leather shoes. Men of rank wore a cap of gauze, blue for the highest and crimson below, with two bird feathers set in it and gold or silver fittings. The murals add what the histories leave out: the jacket closes to the left as often as to the right, a dark band runs round collar, cuff and hem, and the silk is spotted all over with small dark dots.',
		look: ['Dotted silk: staggered rows of small spots', 'The collar band closes to the left here, the older way', 'Yellow leather shoes and a white belt, exactly as the Book of Zhou lists them'],
		board: '/hat_jougwan_types.png',
		...fig({
			height: 1.72,
			head: { relic: 'goguryeo-hat' },
			inner: WHITE,
			trousers: { color: '#e9dfc2', dots: '#8d1217', wide: 0.13 },
			robe: { color: '#d9b64e', figure: { kind: 'dots', color: '#4a1a14' }, hem: 0.78, collar: 'left', trim: BLACK, trimW: 0.05, sleeve: 0.075 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: '#c79a3e', toe: true }
		})
	},
	{
		id: 'goguryeo-sunin',
		nation: 'goguryeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Sunin of the Taehak',
		ko: '태학의 선인',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.72 m; plume 20 cm',
		where: 'Samguk Sagi 16 (Myeongnim Dapbu, a joyi of Yeonna, 165); the Goguryeo rank lists of the Chinese histories (先人, sunin) and 18 (the Taehak founded in 372); the Jangcheon tomb 1 cap; the chronicle’s dress',
		note: 'Black from cap to boot, and cut to be looked at: a long coat of black silk woven with a black figure, closed to the left in the old Goguryeo way, its collar, cuffs and hem banded in oxblood; a white under-collar at the throat; black trousers spotted in charcoal, the murals’ dots worn dark; a narrow oxblood sash; and the square black jougwan with one crimson plume streaming back. The record: sunin (先人) and joyi (皂衣, black robe) are both Goguryeo ranks, joyi the one Myeongnim Dapbu held when he killed King Chadae, and King Sosurim founded the Taehak, the state academy, in 372. That the sunin are the Taehak’s students in black is the chronicle’s. So is the robe. (Joining the two as the black-robed sunin, 조의선인, and reading them as Goguryeo’s answer to the hwarang, is a twentieth-century idea, Shin Chaeho’s.)',
		look: ['Black figure on black silk: it shows only when the light runs across it', 'Oxblood at collar, cuff and hem, and in the sash', 'The collar closes to the left, the older way', 'One crimson plume, streaming back'],
		story: 'The young men of Pyongyang’s great houses read the classics and draw the bow at the Taehak. In the chronicle they are called by the colour they wear, and the city turns to watch them pass.',
		board: '/pl_taehak.png',
		...fig({
			height: 1.72,
			hair: 'topknot',
			head: { relic: 'sunin-jougwan' },
			inner: WHITE,
			trousers: { color: '#141318', dots: '#34323c', wide: 0.12 },
			robe: { color: '#121116', figure: { kind: 'brocade', color: '#2a2832' }, hem: 0.3, flare: 0.1, collar: 'left', trim: '#3c0e16', trimW: 0.05, cuff: '#3c0e16', sleeve: 0.11 },
			belt: { kind: 'sash', color: '#5a1220', tails: 2 },
			shoes: { color: '#0e0d10', boot: 0.28 },
			pose: 'rest'
		})
	},
	{
		id: 'goguryeo-lady',
		nation: 'goguryeo',
		category: 'women',
		mount: 'mannequin',
		en: 'Goguryeo lady of Susan-ri',
		ko: '고구려 귀부인 (수산리 벽화)',
		status: 'recorded',
		date: 'Late 5th century',
		size: 'Figure 1.55 m',
		where: 'Susan-ri tomb mural, Nampo (World Heritage, Complex of Koguryo Tombs)',
		note: 'The lady walking behind her husband on the west wall at Susan-ri is the clearest picture of a Goguryeo woman of rank. Her jacket is long, to the hip, closed across the front and banded at the collar, cuffs and hem; a sash ties it. Under it falls a skirt pleated from waist to floor with each pleat a different colour, the striped saekdong skirt, with a band at the hem. Her cheeks are rouged. The women of Takamatsuzuka in Yamato, two centuries later, wear the same skirt.',
		look: ['One colour to a pleat: red, white and dark by turns', 'A dark band at collar, cuff and hem, lined with a second colour', 'The jacket hangs over the skirt, not tucked in'],
		board: '/research/goguryeo-susan-ri-lady.jpg',
		...fig({
			woman: true,
			height: 1.55,
			hair: 'updo',
			inner: '#c9342c',
			skirt: { color: '#a8231c', stripes: ['#a8231c', '#efe6d0', '#23233a', '#efe6d0'], hem: 0.03, flare: 0.29, pleats: 32, band: '#23233a' },
			robe: { color: '#7c2436', hem: 0.74, flare: 0.05, collar: 'right', trim: BLACK, trimW: 0.05, sleeve: 0.085 },
			belt: { kind: 'sash', color: '#efe6d0' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'goguryeo-dancer',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Goguryeo dancer of Muyongchong',
		ko: '고구려 무용수 (무용총)',
		status: 'recorded',
		date: '5th century',
		size: 'Figure 1.66 m',
		where: 'Muyongchong (Tomb of the Dancers), Ji’an: east wall',
		note: 'Five dancers stand in a line on the east wall of the Tomb of the Dancers, arms thrown back the same way. Their sleeves are cut a forearm longer than the arm, so the cuffs hang empty past the hands and trail the movement. Men wear a dotted coat to the knee over dotted trousers; women the same coat over a pleated skirt. The histories say Goguryeo’s people loved song and dance and gathered for it at night in every village.',
		look: ['The sleeves end well past the hands', 'Two dotted silks, coat and trousers, in different grounds', 'A red band at collar, cuff and hem'],
		board: '/research/still-muyongchong-hunt.jpg',
		...fig({
			height: 1.66,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#cf7a2e', dots: '#3a1a12', wide: 0.12 },
			robe: { color: '#ece2c6', figure: { kind: 'dots', color: '#1c1a1e' }, hem: 0.46, flare: 0.06, collar: 'left', trim: GOGURYEO_RED, trimW: 0.045, sleeve: 0.06, sleeveLen: 1.3 },
			belt: { kind: 'sash', color: GOGURYEO_RED },
			shoes: { color: '#c79a3e' }
		})
	},
	{
		id: 'goguryeo-hunter',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Goguryeo mounted hunter',
		ko: '고구려 수렵 무사 (무용총 수렵도)',
		status: 'recorded',
		date: '5th century',
		size: 'Figure 1.70 m; plumes 30 cm',
		where: 'Muyongchong, Ji’an: west wall hunting scene',
		note: 'The riders of the hunting scene turn in the saddle to shoot behind them. They wear a short jacket belted at the hip and trousers narrower than the court’s, tucked into boots, and on the head a small cap with a spray of long tail feathers. The feathered cap is the mark of Goguryeo abroad: envoys in the Afrasiab mural at Samarkand and in Tang tomb paintings are picked out by it.',
		look: ['Two long plumes sweep back from a small cap that covers only the topknot', 'Narrow sleeves and narrow trousers: riding dress', 'The jacket closes to the left'],
		board: '/research/goguryeo-muyongchong-hunting.jpg',
		...fig({
			height: 1.7,
			skin: '#d6ad88',
			head: { relic: 'jougwan-plume' },
			inner: WHITE,
			trousers: { color: '#5f7046', dots: '#27301c', wide: 0.092 },
			robe: { color: '#c9a53c', figure: { kind: 'dots', color: '#4a1a14' }, hem: 0.8, collar: 'left', trim: BLACK, trimW: 0.045, sleeve: 0.055 },
			belt: { kind: 'leather', color: '#2a1a12' },
			shoes: { color: '#2a1a12', boot: 0.34 }
		})
	},
	{
		id: 'goguryeo-cavalry',
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Goguryeo armoured horseman',
		ko: '고구려 개마무사',
		status: 'recorded',
		date: '4th–6th century',
		size: 'Figure 1.76 m; lamellae 3–29 cm long',
		where: 'Murals of Anak 3 (357), Deokheung-ri (408), Yaksu-ri and Ssangyeongchong; iron lamellae from Goguryeo forts on the Imjin and Han',
		note: 'The gaemamusa is armoured from crown to ankle and rides an armoured horse. The murals show the same kit for two centuries: a helmet of iron plates with a neck guard, a red wing at each temple and a plume, a neck guard of long upright plates standing round the neck (경갑), a lamellar coat with separate skirts at waist and hip, and lamellar trousers to the ankle. He carries a lance more than three metres long, couched in both hands. Excavated lamellae run from three centimetres for the joints to twenty-nine for the collar.',
		look: ['Armoured trousers: rows of plates down each leg to the ankle', 'The neck guard (경갑) stands to the jaw under the helmet and ties at the throat', 'Red wings at the temples and a black plume: Goguryeo’s common helmet'],
		board: '/ref_gaemamusa.png',
		yaw: 0.34,
		...fig({
			height: 1.76,
			head: { relic: 'goguryeo-iron-helm' },
			inner: WHITE,
			trousers: { color: '#3a2a2a', wide: 0.1 },
			robe: { color: '#7a1a1c', hem: 0.5, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'steel', cord: GOGURYEO_RED, skirt: 0.56, collar: true, shoulders: true, legs: true, arms: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.2 }
		})
	},
	{
		id: 'gesomun',
		unique: true,
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Yeon Gesomun',
		ko: '연개소문',
		status: 'fictional',
		date: 'd. 666',
		size: 'Figure 1.86 m; swords 86 and 92 cm',
		where: 'The chronicle’s board; Old Book of Tang 199: 身佩五刀, 左右莫敢仰視',
		note: 'Black lamellae edged and laced in red over a charcoal coat and trousers, a red leather belt, and a red cape to the calf. Round his neck stands the neck guard (경갑): long upright plates riveted into a trumpet that opens as it rises, highest behind the head and tied at the throat. Neck guards of iron plate were dug with the helmets and cuirasses of the fifth century (Bokcheon-dong tomb 38 held all three together) and the Goguryeo murals show one standing round the soldier’s neck; that his rises to the ear and opens so wide is the chronicle’s, and so are the bossed shoulder plates and the black lacquer. The histories say he wore five blades on his body and that no one near him dared look up. In the chronicle they ride fanned across his back, hilts above the shoulders: the four Crow Blades of the marches and the Grand Commander’s own in the middle, the longest. They are the five in the relic hall’s rack, and there is no sixth.',
		look: ['The neck guard: count the upright plates and the gilt rivets that hold them', 'Walk round him: five hilts, each ring holding the three-legged crow', 'The middle sword is longer and carries a beast mask under its ring', 'The cape is the only cloth in the hall that reaches the calf at the back and leaves the front open'],
		story: 'In 642 he kills King Yeongnyu and the ministers at a banquet, sets Bojang on the throne and rules as Dae Mangniji. He holds off Taizong’s invasion in 645 and every Tang army after it until his death.',
		yaw: 0.5,
		board: '/ch_yeon_gesomun.png',
		...fig({
			build: 'heroic',
			height: 1.86,
			hair: 'topknot',
			trousers: { color: CHARCOAL, wide: 0.11 },
			robe: { color: CHARCOAL, hem: 0.42, flare: 0.07, collar: 'right', trim: GOGURYEO_RED, trimW: 0.04, sleeve: 0.075 },
			armor: { kind: 'lamellar', look: 'black', cord: '#a01c20', skirt: 0.5, collar: true, shoulders: true, officer: true, arms: true },
			belt: { kind: 'leather', color: '#8d1217' },
			cape: { kind: 'cape', color: '#9b161b', hem: 0.3 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: fanOnBack(),
			// two of the five drawn, the first and the last of the rack, one in each hand; three stay on his back
			signature: {
				stance: both(ARMS.lowGuard),
				carry: [
					...fanOnBack().filter((_, i) => i > 0 && i < CROW_BLADE_ORDER.length - 1),
					inHand('gesomun-swords', 'left', outward('left', [0.3, -0.36, 0.88]), (m) => crowBlade(m, CROW_BLADE_ORDER[0])),
					inHand('gesomun-swords', 'right', outward('right', [0.3, -0.36, 0.88]), (m) => crowBlade(m, CROW_BLADE_ORDER[CROW_BLADE_ORDER.length - 1]))
				]
			}
		})
	},
	{
		id: 'soryu',
		unique: true,
		nation: 'goguryeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Yeon Soryu',
		ko: '연소류',
		status: 'fictional',
		date: 'Chancellor from 642',
		size: 'Figure 1.76 m; jougwan 68 cm',
		where: 'The chronicle’s board',
		note: 'A rust-orange robe to the ankle with broad black bands at the collar, cuffs and hem, a black sash, a long black beard, and the tallest hat at court: a faceted black peak a hand above the crown, with two barred pheasant tails standing straight up from the temples. Yeon Soryu is the chronicle’s man. The office he holds, Daedaero (大對盧), the first of Goguryeo’s ranks, is recorded.',
		look: ['The hat: twice the height of the head', 'Rust and black: the only orange in Pyongyang’s court', 'A beard to the breast'],
		story: 'The old friend of the Yeon house, seated as Chancellor beside Gesomun after the massacre of 642. He writes the minutes the swords already wrote.',
		board: '/ch_dosuryu.png',
		...fig({
			height: 1.76,
			hair: 'topknot',
			beard: 0.16,
			head: { relic: 'soryu-jougwan' },
			inner: BLACK,
			trousers: { color: BLACK, wide: 0.11 },
			robe: { color: '#a8521e', damask: true, hem: 0.06, flare: 0.14, collar: 'right', trim: BLACK, trimW: 0.07, cuff: BLACK, sleeve: 0.27 },
			belt: { kind: 'sash', color: BLACK, tails: 2 },
			shoes: { color: BLACK },
			pose: 'rest'
		})
	},
	{
		id: 'gwanggeto',
		unique: true,
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Gwanggeto',
		ko: '광개토왕',
		status: 'fictional',
		date: '374–412; r. 391–412',
		size: 'Figure 1.84 m',
		where: 'The chronicle’s board; the Gwanggaeto stele at Ji’an (414)',
		note: 'A king who is dressed as his own heavy cavalry: black-lacquered lamellae laced in red from the collar to the ankle, the horned helmet with its red plume, gilt guards on the forearms, and a red cape. The armour is the gaemamusa’s, which the murals of his century show in full. That he wore it is the chronicle’s choice. The stele his son raised in 414 is the record of what he did in it: sixty-four fortresses and fourteen hundred villages taken, by its own count.',
		look: ['Armoured to the ankle, like the horseman beside him', 'The cape is the only red cloth: everything else is iron', 'The same helmet stands in the relic hall'],
		story: 'He comes to the throne at eighteen by the stele’s count. In 396 he takes fifty-eight Baekje fortresses and the king’s oath; in 400 he sends fifty thousand foot and horse south to clear Silla of Wa and Gaya. He dies at thirty-nine. His era name is Yeongnak, eternal joy.',
		yaw: 0.34,
		board: '/ch_gwanggaeto.png',
		...fig({
			build: 'heroic',
			height: 1.84,
			beard: 0.05,
			head: { relic: 'goguryeo-helm' },
			inner: WHITE,
			trousers: { color: '#3a1a1c', wide: 0.1 },
			robe: { color: '#7a1a1c', hem: 0.5, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'black', cord: '#a01c20', skirt: 0.56, collar: true, shoulders: true, officer: true, legs: true, arms: true },
			belt: { kind: 'leather', color: '#6a2a1a' },
			cape: { kind: 'cape', color: '#9b161b', hem: 0.34 },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},	{
		id: 'bojang',
		unique: true,
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Bojang',
		ko: '보장왕',
		status: 'fictional',
		date: 'r. 642–668; d. 682',
		size: 'Figure 1.70 m',
		where: 'The chronicle’s board; Samguk Sagi 21–22',
		note: 'Red silk woven in gold, with gold worked over the shoulders, a black cap with a jewel at the brow: a king’s dress on a man the throne was handed to. The dress is the chronicle’s. The record is short: Yeon Gaesomun killed King Yeongnyu in 642 and set his nephew Jang on the throne, and for the rest of his life Gaesomun ruled. Bojang was the last king of Goguryeo. Taken to Chang’an when Pyongyang fell in 668, he was later sent back east to rule the Goguryeo people for Tang, plotted with the Mohe, and died in exile in 682.',
		look: ['Gold on the shoulders, red everywhere else', 'A jewel set at the brow of a plain black cap', 'Hands joined: a king who waits to be told'],
		story: 'Gesomun’s king. He sits the throne for twenty-six years and decides almost nothing on it.',
		board: '/ch_bojang.png',
		...fig({
			height: 1.7,
			beard: 0.03,
			hat: { make: clothCap('#141216') },
			inner: WHITE,
			trousers: { color: '#3a1a1c', wide: 0.11 },
			robe: { color: '#b3201f', figure: { kind: 'brocade', color: '#d9a43a' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#6a1014', trimW: 0.05, sleeve: 0.28, yoke: '#c99a3a' },
			belt: { kind: 'sash', color: '#6a1014', tails: 2 },
			shoes: { color: BLACK, toe: true },
			extras: (m) => [lump(m.garnet, 0.014, 0.014, 0.01, 0, Y.head + 0.052, 0.108), lump(m.gold, 0.02, 0.02, 0.006, 0, Y.head + 0.052, 0.104)]
		})
	},
	{
		id: 'yeongnyu',
		unique: true,
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Yeongnyu',
		ko: '영류왕',
		status: 'fictional',
		date: 'r. 618–642',
		size: 'Figure 1.74 m; crown 27 cm',
		where: 'The chronicle’s board; Samguk Sagi 20',
		note: 'A king in full state: Goguryeo’s flame crown of the relic hall, red silk woven in gold, gold over the shoulders. The dress is the chronicle’s. The record has him send tribute and envoys to Tang, return Sui prisoners, ask for the Tang calendar and Taoist teachers, and in 631 begin the Long Wall from Buyeo-seong to the sea, putting Yeon Gaesomun in charge of it in his last year. Gaesomun killed him in 642 with more than a hundred officials, and cut up his body.',
		look: ['The flame crown with its spangles', 'Red and gold, and a beard: the old king of the peace with Tang'],
		story: 'He buys peace with Tang by tribute and gives his most dangerous general the wall to build. The general comes back to the capital and kills him.',
		board: '/ch_youngryu.png',
		...fig({
			height: 1.74,
			beard: 0.07,
			head: { relic: 'goguryeo' },
			inner: '#e8d6a8',
			trousers: { color: '#5a1a14', wide: 0.11 },
			robe: { color: '#c23a24', figure: { kind: 'brocade', color: '#e0a93c' }, hem: 0.08, flare: 0.16, collar: 'right', trim: '#7a1a12', trimW: 0.055, sleeve: 0.3, yoke: '#d4a640' },
			belt: { kind: 'gold', color: '#d9aa3a' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'ulbul',
		unique: true,
		nation: 'goguryeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Eulbul the salt seller (King Micheon)',
		ko: '소금장수 을불 (미천왕)',
		status: 'fictional',
		date: 'r. 300–331',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi 17',
		note: 'A white working coat tied with a red sash, a straw hat with a red ribbon, and a sack of salt on his back. The dress is the chronicle’s; the story is the record’s. When King Bongsang killed his father, the boy Eulbul ran, hired himself out as a labourer, then sold salt along the Amnok, was robbed and beaten and lied about by an old woman who wanted his salt. The court found him there and made him king in 300. As Micheon he took Lelang and Daifang and ended four hundred years of Chinese commanderies in the peninsula.',
		look: ['A king in a peddler’s straw hat', 'The salt sack on his back', 'Red sash on white: the only colour he owns'],
		story: 'A prince hiding as a salt seller on the river, until the ministers come to find him.',
		board: '/ch_ulbul.png',
		...fig({
			build: 'slight',
			height: 1.74,
			hair: 'braid',
			pose: 'rest',
			hat: { make: roundGat('#c4a464', '#b3201f') },
			inner: '#d8d0bc',
			trousers: { color: '#e9e3d4', wide: 0.1, tie: '#b3201f' },
			robe: { color: '#efe9dc', hem: 0.62, flare: 0.08, collar: 'right', trim: '#cfc6b0', trimW: 0.035, sleeve: 0.08 },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: '#9a7a4a' },
			extras: (m) => {
				// the salt: a hemp sack on a frame, carried high on the back
				const hemp = cloth(m, '#d9ccaa', { rough: 0.95 });
				return [lump(hemp, 0.15, 0.2, 0.1, 0, 1.24, -0.24), lump(hemp, 0.12, 0.05, 0.08, 0, 1.43, -0.23), lump(cloth(m, '#7a5a34'), 0.012, 0.3, 0.012, 0.13, 1.26, -0.15, [0.25, 0, 0]), lump(cloth(m, '#7a5a34'), 0.012, 0.3, 0.012, -0.13, 1.26, -0.15, [0.25, 0, 0])];
			}
		})
	},
	{
		id: 'goguryeo-infantry',
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Goguryeo foot soldier in the winged helmet',
		ko: '고구려 보병 (날개 투구·경갑)',
		status: 'recorded',
		date: '5th–6th century',
		size: 'Figure 1.70 m',
		where: 'Mural of Samsilchong, Ji’an; iron lamellae and helmet plates from the Achasan forts, Seoul',
		note: 'The commonest Goguryeo soldier in the murals: a peaked iron helmet with a red wing at each temple, a neck guard of upright plates standing round the neck to the jaw (경갑), and a coat of lamellae to the knee over red. In Samsilchong one of them fights with a ring-pommel sword drawn. The colours are the mural’s; the plates are after the ones dug from the forts on Mount Acha.',
		look: ['Red wings at the temples: the helmet that says Goguryeo', 'The neck guard of upright plates, tied at the throat', 'The ring-pommel sword at the hip'],
		board: '/research/goguryeo-armoured-cavalry-mural.jpg',
		...fig({
			height: 1.7,
			pose: 'rest',
			head: { relic: 'goguryeo-iron-helm' },
			inner: WHITE,
			trousers: { color: '#8d1217', wide: 0.1 },
			robe: { color: GOGURYEO_RED, hem: 0.5, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'steel', cord: GOGURYEO_RED, skirt: 0.5, collar: true, shoulders: true, arms: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo')]
		})
	},
	{
		id: 'goguryeo-footman',
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Goguryeo footman in the folded cap',
		ko: '고구려 보졸 (복발건)',
		status: 'placed',
		date: '5th–7th century',
		size: 'Figure 1.70 m; spear 2.05 m',
		where: 'Soft caps of the Muyongchong and Deokheung-ri murals; the jacket after the Muyongchong hunters',
		note: 'The levy, not the lamellar: most of the men who held Goguryeo’s walls had no iron. A dotted jacket closed to the left, belted at the hip, narrow trousers tucked into boots, a spear, and on the head a soft black cap whose tall crown folds forward over the brow with a small button at the front. The murals show soft folded caps (절풍, 책) on men of every rank. This one, the bokbalgun of the chronicle, is a reading of them, not an excavated piece.',
		look: ['The cap’s crown flops forward, a button at the brow', 'Dots on the jacket, printed flat on the cloth', 'The jacket closes to the left: Goguryeo'],
		board: '/research/goguryeo-deokheung-ri-procession.jpg',
		...fig({
			height: 1.7,
			pose: 'rest',
			hat: { make: foldedCap() },
			inner: WHITE,
			trousers: { color: '#6a5a3a', wide: 0.095 },
			robe: { color: '#c9a53c', figure: { kind: 'dots', color: '#4a1a14' }, hem: 0.78, collar: 'left', trim: GOGURYEO_RED, trimW: 0.045, sleeve: 0.055 },
			belt: { kind: 'leather', color: '#2a1a12' },
			shoes: { color: '#2a1a12', boot: 0.34 },
			extras: spear({ tassel: GOGURYEO_RED })
		})
	},
	{
		id: 'goguryeo-guard',
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Goguryeo guardsman in black lamellae',
		ko: '고구려 근위병 (흑칠 찰갑)',
		status: 'recorded',
		date: '4th–5th century',
		size: 'Figure 1.74 m',
		where: 'Procession mural of Anak tomb 3 (357); Deokheung-ri (408)',
		note: 'In the great procession of Anak tomb 3 the armoured foot march beside the lord’s carriage in long coats of lamellae, their helmets crested in red with black plumes standing up behind. This one wears the winged helmet and the neck guard over black-lacquered plates laced in red, the colours of the guard, and holds a glaive. The lacquer is a placement: the murals do not say what the plates were finished with.',
		look: ['Black plates laced red, to the knee', 'Wing helmet and neck guard, as on the soldier beside him', 'A glaive stood at his side'],
		board: '/ref_gaemamusa.png',
		...fig({
			height: 1.74,
			build: 'heroic',
			pose: 'rest',
			head: { relic: 'goguryeo-wing-helm' },
			inner: WHITE,
			trousers: { color: '#2a1a1c', wide: 0.1 },
			robe: { color: '#7a1a1c', hem: 0.46, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'black', cord: '#b3201f', skirt: 0.46, collar: true, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.2 },
			extras: glaive('#b3201f')
		})
	},


	/* -------------------------------------------------- Gaya, Buyeo, Old Joseon */
	{
		id: 'suro',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'King Suro',
		ko: '수로왕',
		status: 'fictional',
		date: 'Trad. r. 42–199',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Garakgukgi in the Samguk Yusa',
		note: 'Lilac-purple silk with great sleeves, a grey collar, gold-ochre bands and a gold-ochre sash, and a small gold crown tied on over a black headband. Purple is Gaya’s colour throughout the chronicle, and the Garakgukgi itself says the six eggs came down from heaven wrapped in red cloth inside a golden box on a purple cord.',
		look: ['A small upright crown tied on with a black band', 'Gold-ochre at the hem and sash against lilac', 'Hair worn long behind'],
		story: 'First of six kings hatched from golden eggs on Gujibong in the year 42. He founds Geumgwan Gaya at Gimhae and marries Heo Hwangok, who comes by sea from Ayuta. Kim Yushin is his descendant in the twelfth generation.',
		board: '/ch_suro.png',
		...fig({
			height: 1.76,
			hair: 'loose',
			headband: BLACK,
			head: { relic: 'gaya', lift: 0.02 },
			inner: '#f1ece0',
			trousers: { color: '#e9dfc2', wide: 0.11 },
			robe: { color: '#a67cc6', damask: true, hem: 0.1, flare: 0.14, collar: 'right', trim: '#5a5f6a', trimW: 0.055, sleeve: 0.3 },
			belt: { kind: 'sash', color: '#c9a13a', tails: 2 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'gaya-plate',
		nation: 'gaya',
		category: 'armour',
		mount: 'mannequin',
		en: 'Gaya plate armour',
		ko: '가야 판갑옷과 투구',
		status: 'excavated',
		date: '4th–5th century',
		size: 'Figure 1.68 m; cuirass 64.8 cm; helmet 43.5 cm',
		where: 'Toerae-ri and Yangdong-ri tomb 78, Gimhae; Jisan-dong tomb 32, Goryeong',
		note: 'Gaya had the iron, and Gaya’s tombs are where the peninsula’s plate armour is found. The cuirass is a rigid shell of long iron strips riveted edge to edge, with a tall plate standing behind the neck; the one from Toerae-ri is 64.8 cm high and carries spiral ornaments on its breast. The helmet is a tall cone of upright strips, 43.5 cm in the Yangdong-ri example, with cheek pieces; the pheasant feathers at its crown follow the chronicle’s board. In the fifth century Gaya turns to lamellar like its neighbours, and Jisan-dong tomb 32 holds a riveted cuirass of horizontal plates with a beaked helmet beside a gilt-bronze crown.',
		look: ['The shell does not bend: it stands off the waist and flares to sit on the hips', 'Rows of rivet heads down every seam', 'A plate rises behind the neck as high as the ears'],
		board: '/research/gaya-iron-armor-helmet.jpg',
		...fig({
			height: 1.68,
			head: { relic: 'muryuk-helm' },
			inner: WHITE,
			trousers: { color: '#4a2a82', wide: 0.105 },
			robe: { color: '#572da2', hem: 0.5, flare: 0.07, collar: 'right', trim: '#2f1860', sleeve: 0.065 },
			armor: { kind: 'plate', cord: '#572da2', skirt: 0.93 },
			belt: { kind: 'sash', color: '#1f4c9e', y: 0.9, tails: 2 },
			shoes: { color: BLACK, boot: 0.32 }
		})
	},
	{
		id: 'heo',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Heo Hwangok',
		ko: '허황옥',
		status: 'fictional',
		date: 'Trad. arrived 48 CE',
		size: 'Figure 1.56 m',
		where: 'The chronicle’s board; Garakgukgi in the Samguk Yusa 2',
		note: 'A purple jacket and skirt, the sleeves worked with gold flowers, cream under-sleeves and a cream sash, and the hair bound in a blue cloth. Purple is Gaya’s. The Garakgukgi says she came from Ayuta across the sea at sixteen in a ship with a red sail and a red flag, bringing brocade, gold, jade and a household of twenty; and that when she landed she took off her silk trousers and offered them to the spirit of the mountain. Where Ayuta was is not known. The dress is the chronicle’s.',
		look: ['Gold flowers on the sleeves only', 'A blue cloth binds the hair', 'Purple jacket over a purple skirt, in two depths'],
		story: 'She tells Suro that the Lord on High came to her parents in a dream and told them to send her to him. She is queen for a hundred and forty years by the legend’s count; by later family tradition two of her sons take her name, Heo.',
		board: '/ch_heo.png',
		...fig({
			woman: true,
			height: 1.56,
			hair: 'wound',
			hairColor: '#1a1e3a',
			inner: '#f0e6cc',
			skirt: { color: '#5a2aa0', hem: 0.03, flare: 0.3, pleats: 22 },
			robe: { color: '#6a2a9a', figure: { kind: 'brocade', color: '#c79a3a' }, hem: 0.92, collar: 'right', trim: '#f0e6cc', trimW: 0.04, sleeve: 0.15, cuff: '#f0e6cc' },
			belt: { kind: 'sash', color: '#ead9a8', tails: 2 },
			shoes: { color: '#5a2aa0', toe: true }
		})
	},
	{
		id: 'muryuk',
		unique: true,
		nation: 'gaya',
		category: 'armour',
		mount: 'mannequin',
		en: 'Kim Muryuk',
		ko: '김무력',
		status: 'fictional',
		date: 'fl. 550–568',
		size: 'Figure 1.78 m; helmet 43.5 cm',
		where: 'The chronicle’s board; Samguk Sagi 4 and 41; the Danyang Jeokseong stele (c. 550) and Jinheung’s tour steles, which name him',
		note: 'Blued lamellae laced in purple over a purple coat, a purple cloak, splinted guards on the forearms and shins, and the tall Gaya cone helmet with its feathers. He is a prince of Geumgwan Gaya who rides for Silla after his father’s surrender in 532, so the iron is Gaya’s and so is the purple. The helmet is the excavated kind and stands in the relic hall. The rest is the chronicle’s. His name is cut on Silla’s own stones, which makes him one of the best attested men in the hall.',
		look: ['A cone of upright strips: Gaya’s helmet, not Silla’s', 'Purple cord through every plate', 'Guards on the shins as well as the arms'],
		story: 'Youngest son of Guhae, the last king of Geumgwan Gaya. In 553 he is made governor of the new province on the Han; in 554 his men kill King Seong of Baekje at Gwansan fortress. Kim Yushin is his grandson.',
		yaw: 0.34,
		board: '/ch_kim_muryuk_armor.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			head: { relic: 'muryuk-helm' },
			inner: WHITE,
			trousers: { color: '#2a1f5a', wide: 0.105 },
			robe: { color: '#3a2a7a', hem: 0.44, flare: 0.07, collar: 'right', trim: '#241a52', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'blue', cord: '#5a2aa0', skirt: 0.58, collar: true, shoulders: true, officer: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			cape: { kind: 'cape', color: '#5a2ab0', hem: 0.4 },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'buyeo-white',
		nation: 'buyeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Man of Buyeo in white',
		ko: '부여 사람의 흰 옷',
		status: 'recorded',
		date: '3rd century',
		size: 'Figure 1.74 m',
		where: 'Records of the Three Kingdoms 30, Account of the Eastern Barbarians: 在國衣尚白, 白布大袂袍袴, 履革鞜',
		note: 'At home the people of Buyeo esteemed white: a robe of white cloth with great sleeves, trousers, and leather shoes. Abroad they dressed in figured silk, brocade and wool, and their great men put on furs of fox, monkey and white and black sable, with gold and silver on their caps. This is the earliest notice of white dress anywhere in the Korean record, written in the third century, and the fur over the shoulders is the dress of a man of rank on the road.',
		look: ['White cloth with wide sleeves, as written', 'A sable collar: what a great man wore when he left the country', 'Leather shoes, not straw'],
		board: '/research/still-buyeo-white.jpg',
		...fig({
			skin: '#dab491',
			height: 1.74,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.115 },
			robe: { color: '#f1ede2', hem: 0.3, flare: 0.08, collar: 'right', trim: '#f1ede2', sleeve: 0.22 },
			belt: { kind: 'leather', color: '#5a3a22' },
			cape: { kind: 'fur', color: '#2a211c', hem: 1.3 },
			shoes: { color: '#5a3a22' }
		})
	},
	{
		id: 'joseon-man',
		nation: 'joseon',
		category: 'daily',
		mount: 'mannequin',
		en: 'Man of Old Joseon',
		ko: '고조선 사람',
		status: 'placed',
		date: '4th–2nd century BCE',
		size: 'Figure 1.66 m',
		where: 'Records of the Grand Historian 115: 魋結蠻夷服 (hair in a mallet-knot, dressed as the easterners dress)',
		note: 'When Wiman crossed the Pae River with a thousand followers around 195 BCE, the Han historian noted just two things about how he made himself one of the people he was joining: he tied his hair in a topknot and wore their dress. Nothing more is written and no cloth survives, so the rest is placed from what comes later in the same country: a hemp jacket closed to the left, narrow trousers, a leather belt. The topknot is the one certain thing, and it lasts two thousand years.',
		look: ['The topknot: the one detail the record gives', 'Undyed hemp and no trim at all'],
		board: '/ref_hanbok_gojoseon.png',
		...fig({
			skin: '#d6ad88',
			height: 1.66,
			hair: 'topknot',
			inner: '#cfc3a6',
			trousers: { color: '#c9bd9e', wide: 0.09, tie: '#5a4a32' },
			robe: { color: '#cdbf9f', hem: 0.74, collar: 'left', trim: '#b5a580', trimW: 0.04, sleeve: 0.065 },
			belt: { kind: 'leather', color: '#4a3220' },
			shoes: { color: '#6a4a2a' }
		})
	},

	/* -------------------------------------------------- Tang */
	{
		id: 'taizong',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Taizong in everyday dress',
		ko: '당 태종 이세민 (상복)',
		status: 'fictional',
		date: 'r. 626–649',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Yan Liben’s Emperor Taizong Receiving the Tibetan Envoy (Palace Museum, Beijing)',
		note: 'The imperial yellow: a round-collared robe of ochre-yellow (赭黃) silk with dim dragon roundels, a black leather belt set with gold plaques, black boots and a black futou stiffened to stand tall. The Old Book of Tang’s treatise on dress says the Sui emperors had worn yellow for ordinary audiences, that the Tang kept it, and that the ochre-yellow came to be the emperor’s alone and was forbidden to officials and commoners. In Yan Liben’s painting of 641 he sits in just such a plain robe and soft cap, with no crown at all, to receive the Tibetan envoy, who stands in this hall too. His dress of state stands beside him.',
		look: ['Ochre-yellow from collar to hem: no one else in the hall may wear it', 'The round collar (團領) and the plaque belt of a Tang emperor at work', 'A futou stiffened to stand tall'],
		story: 'Li Shimin, second emperor of Tang. In 645 he leads the army into Liaodong himself, takes ten fortresses and is stopped for three months before Ansi. He turns back in the autumn and tells his heir not to try again.',
		board: '/ch_taizong.png',
		...fig({
			build: 'stout',
			height: 1.78,
			beard: 0.055,
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: BLACK, wide: 0.1 },
			robe: { color: '#c99424', figure: { kind: 'brocade', color: '#ddb04a' }, hem: 0.1, flare: 0.1, collar: 'round', trim: '#c99424', sleeve: 0.2 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'tang-official',
		nation: 'tang',
		category: 'court',
		mount: 'mannequin',
		en: 'Tang minister in purple',
		ko: '당 삼품 이상 관인 (자색 단령)',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.72 m',
		where: 'Murals of the tombs of Li Xian and Li Zhongrun, Qianling (706); Tang Huiyao 31',
		note: 'The Tang official’s working dress is the pattern the whole region copies: a round-collared robe to the ankle, a soft black futou, a leather belt set with plaques, black boots, and a tablet held before the breast. The colour gives the rank. In the order usually cited from 630, purple is the third rank and above, crimson the fourth and fifth, green the sixth and seventh, blue the eighth and ninth; the belt plaques are jade and gold for purple and step down from there.',
		look: ['Purple: third rank and above', 'A belt of square plaques all the way round', 'The tablet tucked in the belt when the hands are free'],
		board: '/research/abroad-tang-civil-official.jpg',
		...fig({
			height: 1.72,
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: '#5e2b86', damask: true, hem: 0.14, flare: 0.09, collar: 'round', trim: '#5e2b86', sleeve: 0.15 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'tang-lady',
		nation: 'tang',
		category: 'women',
		mount: 'mannequin',
		en: 'Tang court lady',
		ko: '당 궁정 여인',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.57 m',
		where: 'Murals of the tomb of Princess Yongtai, Qianling (706)',
		note: 'The court ladies painted in Princess Yongtai’s tomb wear three pieces. A short jacket with narrow sleeves. A long skirt tied above the breast with a ribbon, so the body is one line from the bust to the floor; in the seventh century it is often striped in two colours. And a long gauze shawl, laid over the shoulders and held or left to trail. The hair is drawn up into high loops. This is the dress Silla’s women were ordered into in 664.',
		look: ['The skirt is striped in narrow panels: the two-colour skirt of early Tang', 'Hair in two tall loops, pinned with a gold comb', 'The shawl reaches the knee'],
		board: '/research/abroad-yongtai-court-ladies.jpg',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.57,
			hair: 'chignon',
			inner: WHITE,
			skirt: { color: '#a8231c', stripes: ['#a8231c', '#ecdfc4'], top: 1.33, hem: 0.03, flare: 0.24, pleats: 26, band: '#2f6a4a' },
			robe: { color: '#e6d6a8', hem: 1.22, collar: 'right', trim: '#e6d6a8', trimW: 0.03, sleeve: 0.055 },
			cape: { kind: 'shawl', color: '#7fae8e', hem: 0.5 },
			shoes: { color: '#a8231c', toe: true }
		})
	},
	{
		id: 'tang-mingguang',
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Tang ‘bright-light’ armour',
		ko: '당 명광개',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.76 m',
		where: 'Tang Liu Dian 16 (thirteen kinds of armour, mingguang first); tomb guardian figures of the 7th century',
		note: 'The Tang Liu Dian lists thirteen kinds of armour and names the mingguang first. It is built on a lamellar coat, with a polished round plate on each breast that flashes in the sun and gives the armour its name, held by straps that cross over the shoulders; shoulder guards in overlapping rows, a broad cloth belly-band, and a lamellar skirt to the knee. Exactly how the breast plates were made and fixed is still argued, since what survives is mostly tomb sculpture. The helmet is a round bowl with a neck guard and side flaps.',
		look: ['Two polished discs on the breast, rimmed in gold', 'Straps cross from the shoulders to hold them', 'A gilt boss on each shoulder'],
		yaw: 0.34,
		...fig({
			height: 1.76,
			head: { relic: 'tang-helm' },
			inner: WHITE,
			trousers: { color: '#7a2a1a', wide: 0.105 },
			robe: { color: '#96391a', hem: 0.44, flare: 0.07, collar: 'round', trim: '#96391a', sleeve: 0.07 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#96391a', skirt: 0.52, arms: true, greaves: true },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.36 }
		})
	},
	{
		id: 'xue-rengui',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Xue Rengui',
		ko: '설인귀',
		status: 'fictional',
		date: '614–683',
		size: 'Figure 1.82 m; halberd 2.34 m',
		where: 'The chronicle’s board; Old Book of Tang 83, Biography of Xue Rengui',
		note: 'The Tang history tells it this way. In 645, at the fight below Ansi, a common soldier who wanted to be noticed put on white clothes where everyone else wore dark, took a halberd, hung a bow case at his waist and rode shouting into the Goguryeo line ahead of the army. Taizong saw the white figure from the hill, sent to ask his name and made him a general. The chronicle keeps him in white for the rest of his life: armour lacquered white and edged in grey-blue over a white coat, a red sash, his hair in a topknot with no helmet, and the crescent-bladed halberd taller than he is.',
		look: ['White plates over a white coat: the only colour is the sash', 'The halberd stands half a metre over his head'],
		story: 'A farmer from Longmen who enlists for the Liaodong war. After Ansi he rises to command; in 668 he takes Pyongyang with Li Ji and stays as Protector-General of the East, and in 675 Silla beats him at Cheonseong.',
		yaw: 0.34,
		board: '/ch_xue_rengui.png',
		...fig({
			build: 'heroic',
			height: 1.82,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#ece7da', wide: 0.105 },
			robe: { color: '#f1ede2', hem: 0.36, flare: 0.08, collar: 'round', trim: '#f1ede2', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'white', cord: '#7d8ea3', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [stoodBeside('fangtian-ji')]
		})
	},
	/* -------------------------------------------------- Tang: Taizong's Four Dragons (645) and Gaozong's Four Beasts (661) */
	{
		id: 'qibiheli',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Qibi Heli, the White Dragon',
		ko: '계필하력 (백룡)',
		status: 'fictional',
		date: 'White Dragon in 645; d. 677',
		size: 'Figure 1.80 m; spear 2.57 m',
		where: 'The chronicle’s board; Old Book of Tang 109, Biography of Qibi Heli; the Tang armoured figures of the 7th century',
		note: 'A Tiele chieftain of the steppe who has served the Tang court since the 630s, so the body is a Turk’s and the dress is the Tang general’s: bright-light armour over a round-collared robe, the plates polished to silver, a white cloud collar bound in black, a helm with a white plume of yak tail, a veil of mail over the face, a plaque belt, black boots. Everything that is not steel or black is white, the White Dragon’s colour. The Tang histories say he took a spear through the waist in the Liaodong war and rode out again.',
		look: ['White and grey only: silver plates, a white cloud collar bound in black, white silk, a white plume', 'A veil of mail over the face below the eyes', 'The spear’s shaft is held at the palm, its butt on the floor', 'A Turk’s face under a Tang helm'],
		story: 'Qibi Heli, the White Dragon, a Tiele chieftain in Tang service. At Begam in 645 a Goguryeo spear goes into his waist; he has the wound bound and rides out again with the White Dragon’s spear.',
		yaw: 0.34,
		...fig({
			people: 'turk',
			build: 'mighty',
			height: 1.8,
			beard: 0.06,
			head: { relic: 'tang-helm-white' },
			mask: { kind: 'mail', color: '#2a2a2e', metal: 'steel' },
			inner: WHITE,
			trousers: { color: '#7d8086', wide: 0.105 },
			robe: { color: '#f1ede2', hem: 0.38, flare: 0.08, collar: 'round', trim: '#2a2a2e', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'white', cord: '#d9d3c2', leather: '#ece8de', edge: '#2a2a2e', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: '#2a2a2e' },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [heldPole('dragon-spear')]
		})
	},
	{
		id: 'ashinasheer',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Ashina She’er, the Red Dragon',
		ko: '아사나사이 (적룡)',
		status: 'fictional',
		date: 'Red Dragon in 645; d. 655',
		size: 'Figure 1.78 m; sabre 95 cm',
		where: 'The chronicle’s board; Old Book of Tang 109, Biography of Ashina She’er; the Tang armoured figures of the 7th century',
		note: 'A prince of the Turkic royal house who submitted to Tang and married into the imperial family. He wears the Tang dress and the Tang rank, a vermilion round-collared robe under black-lacquered bright-light armour with a red cloud collar, a red-lacquered helm with a red plume, a black demon mask, and keeps the one thing that marks him: he is the only dragon who carries a curved sabre, a blade of the steppe. Vermilion is the Red Dragon’s colour; the cord, the collar and the sash follow it, and the rest is black.',
		look: ['Red and black: black-lacquered plates, a red cloud collar, vermilion silk, a red plume', 'A black demon mask over the face', 'Red cord at every lacing and a red sash', 'The sabre, drawn: a dragon in gold down the flat of the blade'],
		story: 'Ashina She’er, the Red Dragon, a prince of the Turkic royal house who rides for the Heavenly Qaghan. When Taizong dies in 649 he asks to follow him into the tomb, and is refused.',
		yaw: 0.34,
		...fig({
			people: 'turk',
			build: 'heroic',
			height: 1.78,
			head: { relic: 'tang-helm-red' },
			mask: { kind: 'demon', color: '#8a1512', metal: 'black' },
			inner: WHITE,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#b3201f', hem: 0.38, flare: 0.08, collar: 'round', trim: '#141215', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'black', cord: '#8a1512', leather: '#a3171a', edge: '#141215', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'sash', color: '#8a1512', tails: 2 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [inHand('dragon-sabre', 'right', outward('right', [0.2, 0.9, 0.6]), undefined, 0.1)]
		})
	},
	{
		id: 'lishiji',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Li Shiji, the Blue Dragon',
		ko: '이세적 (청룡)',
		status: 'fictional',
		date: 'Blue Dragon in 645; 594–669',
		size: 'Figure 1.76 m; staff 1.92 m',
		where: 'The chronicle’s board; Old Book of Tang 67, Biography of Li Ji (Xu Shiji); the Tang armoured figures of the 7th century',
		note: 'The oldest dragon, fifty-one at Liaodong and the Anvil at Stallion Mountain. He is in bright-light armour of blue-steel plate over a blue silk round-collared robe, a blue cloud collar, a blue-lacquered helm with a blue plume, a veil of mail, a plaque belt and black boots, and holds the oldest weapon of the four, a plain staff of blue lacquer with a gold dragon. The imperial surname Li, given him by Gaozu, is why a Xu is called Li. In 661 he stands again in the hall as the Blue Dragon of the Four Beasts, older and with another weapon.',
		look: ['Blue-steel plate and blue silk: the Blue Dragon’s colour', 'The staff, the one weapon of the four with no edge and no point', 'The same man stands again as the Blue Dragon of the beasts, with a beard gone white'],
		story: 'Li Shiji, born Xu, the Blue Dragon, who sits both the muster of 645 and the muster of 661. At Stallion Mountain he is the anvil on which the hammer of Zhangsun Wuji falls.',
		yaw: 0.34,
		...fig({
			build: 'average',
			height: 1.76,
			beard: 0.08,
			head: { relic: 'tang-helm-blue' },
			mask: { kind: 'mail', color: '#123a78', metal: 'steel' },
			inner: WHITE,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#1f4c9e', hem: 0.38, flare: 0.08, collar: 'round', trim: '#141215', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'blue', cord: '#123a78', leather: '#1f4c9e', edge: '#141215', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: '#141215' },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [heldPole('dragon-staff')]
		})
	},
	{
		id: 'zhangsunwuji',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Zhangsun Wuji, the Black Dragon',
		ko: '장손무기 (흑룡)',
		status: 'fictional',
		date: 'Black Dragon in 645; 594–659',
		size: 'Figure 1.74 m; straight sword 1 m',
		where: 'The chronicle’s board; Old Book of Tang 65, Biography of Zhangsun Wuji; the Tang armoured figures of the 7th century',
		note: 'The one dragon who is a minister before he is a soldier. At court he would wear the purple of the third rank; in the hall he stands as he rode out of the gorge behind Stallion Mountain, in black-lacquered bright-light armour over a black silk robe, a black cloud collar edged in grey, a black helm with a black plume and a veil of black mail, and in the hand the sword of a gentleman, the straight, two-edged jian. Everything on him is black or grey: the Black Dragon’s colour.',
		look: ['Black and grey only: black-lacquered plates, a black collar edged in grey, black silk, a black plume', 'A veil of black mail over the face', 'The jian drawn: the only double-edged blade among the four'],
		story: 'Zhangsun Wuji, the Black Dragon, the empress’s brother and the emperor’s oldest friend. He argued against the war, then came out of the gorge behind Stallion Mountain with eleven thousand men.',
		yaw: 0.3,
		...fig({
			build: 'average',
			height: 1.74,
			beard: 0.07,
			head: { relic: 'tang-helm-black' },
			mask: { kind: 'mail', color: '#2a2a30', metal: 'black' },
			inner: WHITE,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#1d1b22', damask: true, hem: 0.38, flare: 0.08, collar: 'round', trim: '#7d8086', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'black', cord: '#2a2a30', leather: '#1d1b22', edge: '#7d8086', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [inHand('dragon-jian', 'right', outward('right', [0.15, 0.95, 0.5]), undefined, 0.1)]
		})
	},
	{
		id: 'pangxiaotai',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Pang Xiaotai, the White Tiger',
		ko: '방효태 (백호)',
		status: 'fictional',
		date: 'White Tiger 661–662; d. 662',
		size: 'Figure 1.84 m; mace 89 cm',
		where: 'The chronicle’s board; Old Book of Tang 83, Biography of Su Dingfang (the Snake River, 662); the Tang armoured figures of the 7th century',
		note: 'The heaviest of the eight: a broad man in bright-light armour of polished steel over a white silk round-collared robe, a white cloud collar, a helm with a white plume, a silver demon mask, a plaque belt and black boots. The mace in his hand is iron in eleven joints with a grip striped like a tiger. No edge, no point: it breaks men in armour. The white is the White Tiger’s colour, but it is a plainer white than Xue Rengui’s, who stands in it after him.',
		look: ['A broad figure in grey steel under a white collar, a white plume and a silver demon mask', 'The mace, eleven iron joints and a tiger-striped grip', 'The White Tiger’s first holder: Xue Rengui’s coat is whiter and his sash is red'],
		story: 'Pang Xiaotai, the White Tiger. In the second month of 662 he drives a southern host into the Snake River, and Yeon Gesomun kills him there with all thirteen of his sons. Xue Rengui is named White Tiger after him.',
		yaw: 0.34,
		...fig({
			build: 'mighty',
			height: 1.84,
			beard: 0.06,
			head: { relic: 'tang-helm-white' },
			mask: { kind: 'demon', color: '#2a2a2e', metal: 'silver' },
			inner: WHITE,
			trousers: { color: '#7d8086', wide: 0.105 },
			robe: { color: '#e9e3d3', hem: 0.38, flare: 0.08, collar: 'round', trim: '#2a2a2e', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#d9d3c2', leather: '#ece8de', edge: '#2a2a2e', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: '#2a2a2e' },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [inHand('iron-mace', 'right', outward('right', [0.1, 1, 0.35]), undefined, 0.1)]
		})
	},
	{
		id: 'sudingfang',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Su Dingfang, the Red Fowl',
		ko: '소정방 (주작)',
		status: 'fictional',
		date: 'Red Fowl 661–667; 592–667',
		size: 'Figure 1.80 m; each sword 89 cm',
		where: 'The chronicle’s board; Old Book of Tang 83, Biography of Su Dingfang; Samguk Sagi, the Baekje Annals (660)',
		note: 'Sixty-eight when he lands at Deokmul Island, and the lord of the Baekje war. Grey bright-light armour over a vermilion round-collared robe, a red cloud collar, the red cord at every lacing, a red-lacquered helm with a red plume, a veil of mail, a plaque belt and black boots. In each hand a sword of the pair that lie in one scabbard, Liu Bei’s paired swords of the novel, the Red Fowl’s. Vermilion is the colour of the southern bird.',
		look: ['Grey steel plates under a red collar, red silk and a red plume: the Red Dragon wears black plate, the Red Fowl grey', 'A sword in each hand: the pair is cut as one, each with half a guard', 'An older man’s face under the helm'],
		story: 'Su Dingfang, the Red Fowl, who took three kingdoms’ capitals in one career and ended Baekje in a single season in 660. Gaozong’s Red Fowl is not Taizong’s Red Dragon.',
		yaw: 0.34,
		...fig({
			build: 'stout',
			height: 1.8,
			beard: 0.09,
			head: { relic: 'tang-helm-red' },
			mask: { kind: 'mail', color: '#8a1512', metal: 'steel' },
			inner: WHITE,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#b3201f', hem: 0.38, flare: 0.08, collar: 'round', trim: '#141215', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#8a1512', leather: '#b3201f', edge: '#141215', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: '#141215' },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [
				inHand('paired-swords', 'left', outward('left', [0.25, 0.8, 0.55]), oneOfPair(1), 0.1),
				inHand('paired-swords', 'right', outward('right', [0.25, 0.8, 0.55]), oneOfPair(0), 0.1)
			],
			signature: {
				stance: both(ARMS.lowGuard),
				carry: [
					inHand('paired-swords', 'left', outward('left', [0.3, -0.36, 0.88]), oneOfPair(1), 0.1),
					inHand('paired-swords', 'right', outward('right', [0.3, -0.36, 0.88]), oneOfPair(0), 0.1)
				]
			}
		})
	},
	{
		id: 'lishiji-beast',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Li Shiji, the Blue Dragon of the Four Beasts',
		ko: '이세적 (사신의 청룡)',
		status: 'fictional',
		date: 'Blue Dragon 661–668; 594–669',
		size: 'Figure 1.74 m; crescent blade 2.37 m',
		where: 'The chronicle’s board; Old Book of Tang 67, Biography of Li Ji; Samguk Sagi (668, the fall of Pyongyang)',
		note: 'The same man seventeen years on, sixty-seven at the Four Beasts and seventy-four at Pyongyang: the beard has gone white and the shoulders have settled. The dress is the Tang general’s again, grey bright-light armour over a blue silk round-collared robe, the blue collar, the blue helm and plume, a veil of mail, a plaque belt, black boots, but he has laid down the staff of the dragons and taken the Green Dragon crescent blade, the weapon of the novel’s Guan Yu.',
		look: ['A white beard; grey plates now, under the same blue collar and silk', 'The crescent blade, its edge held in a gilt dragon’s jaws', 'The staff of the dragons is the one he laid down; the blade is the one he picked up'],
		story: 'Li Shiji, the Blue Dragon, under the Third Emperor. He commands the last campaign, and Pyongyang falls to him in 668.',
		yaw: 0.34,
		...fig({
			build: 'elder',
			height: 1.74,
			beard: 0.14,
			head: { relic: 'tang-helm-blue' },
			mask: { kind: 'mail', color: '#123a78', metal: 'steel' },
			inner: WHITE,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#1f4c9e', hem: 0.38, flare: 0.08, collar: 'round', trim: '#141215', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#123a78', leather: '#1f4c9e', edge: '#141215', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: '#141215' },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [heldPole('crescent-blade')]
		})
	},
	{
		id: 'liurengui',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Liu Rengui, the Black Tortoise',
		ko: '유인궤 (현무)',
		status: 'fictional',
		date: 'Black Tortoise 661–668; 601–685',
		size: 'Figure 1.82 m; serpent spear 3.15 m',
		where: 'The chronicle’s board; Old Book of Tang 84, Biography of Liu Rengui (the White River, 663); the Tang armoured figures of the 7th century',
		note: 'A civil officer who learns the war: he wears grey bright-light armour over a black silk round-collared robe, a black cloud collar edged in grey, a black helm with a black plume, a steel demon mask, a plaque belt of black leather and black boots, and carries the longest weapon in the hall, the serpent spear whose blade waves like a snake. The Black Tortoise of the north is drawn with a serpent round it, so the serpent is on his shaft. The black is the banner’s colour.',
		look: ['Grey plate under a black collar edged in grey, black silk, a black plume, a steel demon mask: the Black Dragon wears black plate, the Black Tortoise grey', 'The serpent spear, taller than the hall’s other pole arms', 'The shaft’s beast has no legs: a serpent, not a dragon'],
		story: 'Liu Rengui, the Black Tortoise, who holds Baekje after it falls and burns four hundred ships at the White River in 663.',
		yaw: 0.34,
		...fig({
			build: 'average',
			height: 1.82,
			beard: 0.08,
			head: { relic: 'tang-helm-black' },
			mask: { kind: 'demon', color: '#2a2a30', metal: 'steel' },
			inner: BLACK,
			trousers: { color: '#3d3f44', wide: 0.105 },
			robe: { color: '#1d1b22', hem: 0.38, flare: 0.08, collar: 'round', trim: '#7d8086', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#2a2a30', leather: '#1d1b22', edge: '#7d8086', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [heldPole('serpent-spear')]
		})
	},
	{
		id: 'taizong-mian',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Taizong in the dragon robe and crown of twelve strings',
		ko: '당 태종의 곤면 (십이류 면류관·십이장복)',
		status: 'recorded',
		date: 'r. 626–649; statute of 624',
		size: 'Figure 1.78 m; crown board 42 × 20 cm',
		where: 'Old Book of Tang 45, Treatise on Carriages and Dress (輿服志): 袞冕; the Thirteen Emperors scroll attributed to Yan Liben (Museum of Fine Arts, Boston)',
		note: 'This is Li Shimin’s imperial dress, the gunmian, piece by piece from the Tang statute. The crown is a board on a cap with twelve strings of white beads before and behind, a jade pin through it and a plug hung by each ear. The upper robe is black and the skirt pale crimson, and between them they carry the Twelve Ornaments: eight on the robe (sun, moon, stars, dragon, mountain, pheasant, fire, the pair of temple cups) and four on the skirt (pondweed, rice grains, the axe, the 黻 fret). Under it is an inner robe of white gauze. Over the skirt hangs a knee cover, and round the waist a leather belt and a great sash of white silk, with jade pendants at the hips and a broad ribbon behind. The shoes are red with a thick sole. He wore it to sacrifice to Heaven and the ancestors, to send a general out and receive him back, at his accession, and to take the court’s greeting on New Year’s Day. The scroll in Boston, attributed to his court painter, shows earlier emperors in the same dress. The statute also gives him a jade-fitted sword, which is not yet in the relic hall, so he stands without it.',
		look: ['Sun on the left shoulder, moon on the right, stars behind the neck', 'Twelve strings of twelve beads hang before the eyes, and twelve behind', 'Four ornaments on the skirt: find the axe', 'Red shoes on a white sole a hand thick'],
		story: 'Li Shimin puts this on in the autumn of 626, when his father gives up the throne to him. In 645 he leaves it in Luoyang and goes to Liaodong in armour.',
		board: '/ch_taizong.png',
		yaw: 0.3,
		...fig({
			build: 'stout',
			height: 1.78,
			beard: 0.055,
			head: { relic: 'mian' },
			inner: WHITE,
			skirt: { color: '#b8492e', figure: 'four', hem: 0.035, flare: 0.2, pleats: 12 },
			robe: { color: '#15131a', figure: { kind: 'twelve' }, hem: 0.52, flare: 0.1, collar: 'right', trim: '#15131a', trimW: 0.05, sleeve: 0.34 },
			belt: { kind: 'sash', color: '#ece7da', tails: 2 },
			apron: { color: '#a8231c', trim: '#c79a3a', hem: 0.44 },
			shoes: { color: '#a8231c', toe: true, sole: '#ece7da' },
			extras: (m, f) => pendants(m, f)
		})
	},
	{
		id: 'gaozong',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Gaozong in the ochre robe',
		ko: '당 고종 이치 (자황포)',
		status: 'recorded',
		date: '628–683; r. 649–683',
		size: 'Figure 1.74 m',
		where: 'Old Book of Tang 45; Tang Huiyao 31 (the order of 668 closing yellow to all others); the chronicle’s board',
		note: 'Li Zhi in the dress a Tang emperor wore on most days: a round-collared robe of orange-yellow, a shade warmer than his father’s ochre, with a soft black cap, a belt hung with nine rings and black boots of six pieces. Sui’s emperors began it and Tang kept it. In 668, the year Pyongyang fell, an order under this emperor forbade officials and commoners to wear yellow at all, and from then the colour was the throne’s alone. The chronicle’s board puts him in this orange over black.',
		look: ['Orange-yellow: the colour called zhehuang, warmer than Taizong’s ochre', 'Black shows at the collar and inside the sleeves', 'The same soft cap his ministers wear'],
		story: 'Ninth son of Taizong. In his reign Tang takes Baekje in 660 with Silla and Goguryeo in 668, and loses both to Silla by 676. From 660 his eyes fail and Empress Wu reads the memorials for him.',
		board: '/ch_gaozong.png',
		...fig({
			height: 1.74,
			beard: 0.05,
			head: { relic: 'tang-hat' },
			inner: BLACK,
			trousers: { color: BLACK, wide: 0.1 },
			robe: { color: '#e3962a', damask: true, hem: 0.1, flare: 0.12, collar: 'round', trim: '#e3962a', sleeve: 0.26 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'wu-zetian',
		unique: true,
		nation: 'tang',
		category: 'women',
		mount: 'mannequin',
		en: 'Wu Zetian as consort',
		ko: '무측천 (소의 시절의 전채예의)',
		status: 'recorded',
		date: '624–705; consort c. 652–655',
		size: 'Figure 1.60 m',
		where: 'Old Book of Tang 45: 鈿釵禮衣 (the dress of flower plaques and pins); the chronicle’s board',
		note: 'Before she is empress, Wu is zhaoyi, Lady of Bright Deportment, first of the nine consorts of the second rank. The statute gives a palace lady of rank a dress for ordinary audience called the dress of plaques and pins: of any colour, cut like the great pheasant robe but with no pheasants, no pendants and no ribbon, and on the head gold flower plaques by rank, nine for the first, eight for the second. So eight plaques stand in her high-dressed hair, with the pair of side wings and long pins. The colours are the chronicle’s and the board’s: a red under-robe and a red dress tied above the breast, and over them a wide-sleeved coat of deep green lined in yellow, worn open so the red shows all down the front. How the robe was cut in the 650s is not drawn anywhere; it follows the wide-sleeved robes of the early Tang tomb murals.',
		look: ['Count the gold flowers in her hair: eight, the second rank', 'No pheasants on the robe: those are the empress’s', 'Red within, green over, yellow at the edges: hers alone in the hall'],
		story: 'She enters Taizong’s palace at thirteen in 637 as a lady of the fifth rank. After his death Gaozong brings her back from the convent, and in 655 he sets aside Empress Wang for her. In 690 she takes the throne herself as emperor of Zhou, the only woman ever to hold it.',
		board: '/ch_wu_zetian.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.6,
			hair: 'high',
			head: { relic: 'flower-hairpins' },
			inner: '#d3261e',
			skirt: { color: '#d3261e', top: 1.36, hem: 0.03, flare: 0.3, pleats: 16, band: '#c79a3a' },
			robe: { color: '#1f6b46', damask: true, hem: 0.12, flare: 0.14, collar: 'open', trim: '#e3cf6a', trimW: 0.055, sleeve: 0.3 },
			shoes: { color: '#d3261e', toe: true }
		})
	},

	/* -------------------------------------------------- Yamato */
	{
		id: 'tenji',
		unique: true,
		nation: 'yamato',
		category: 'royal',
		mount: 'mannequin',
		en: 'Prince Naka no Ōe, later Emperor Tenji',
		ko: '나카노오에 황자 (훗날 덴지 천황)',
		status: 'fictional',
		date: '626–672; prince until 668',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Nihon Shoki 22 (cap ranks of 603) and 25–27; Takamatsuzuka tomb murals (Asuka)',
		note: 'A wide-sleeved robe of terracotta orange, figured in its own tone with peonies, over white and dark blue, and on his topknot the small black lacquered cap of the Asuka court: a short upright box on a flat brim, as the men of the Takamatsuzuka walls wear it, with a wooden tablet of office in his belt. This is the prince of the chronicle’s years before 668, who leaves the purple for later. The Yamato court had ranked its officials by cap since 603: twelve grades, each named for a virtue and each with its own silk. The Nihon Shoki names the grades but not the colours, so the orange is the chronicle’s, and the cut, wide-sleeved and closed in front, is the continental one that came through Baekje.',
		look: ['Terracotta orange with a peony figure, white and dark blue beneath', 'A small black lacquered cap on a flat brim, over the topknot', 'The tablet in the belt: a shaku'],
		story: 'In 645 he cuts down Soga no Iruka in the audience hall and begins the Taika reforms. In 663 he sends the fleet that burns at Baekgang, then fortifies the coast and moves the capital to Ōtsu. He keeps his own hands clean.',
		board: '/ch_tenji.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			hat: { make: asukaCap() },
			inner: '#f1ece0',
			trousers: { color: '#232c52', wide: 0.115 },
			robe: { color: '#c4572e', figure: { kind: 'brocade', color: '#d4693d' }, hem: 0.12, flare: 0.12, collar: 'round', trim: '#c4572e', sleeve: 0.3 },
			belt: { kind: 'sash', color: '#4a2a1e' },
			shoes: { color: BLACK, toe: true },
			extras: (m, f) => [tablet(m, f)]
		})
	},	{
		id: 'saimei',
		unique: true,
		nation: 'yamato',
		category: 'royal',
		mount: 'mannequin',
		en: 'Empress Saimei',
		ko: '사이메이 천황',
		status: 'fictional',
		date: '594–661; r. 642–645 and 655–661',
		size: 'Figure 1.50 m',
		where: 'The chronicle’s board; Nihon Shoki 24 and 26',
		note: 'A robe of purple figured in clouds, its edges bound in gold, over a skirt of blue, and her hair long and grey with one gold pin. The dress is the chronicle’s. She reigned twice, as Kōgyoku and again as Saimei, the first sovereign of Yamato to take the throne a second time. When Baekje fell in 660 its envoys came to ask for an army and for Prince Pung; she moved her court to Tsukushi to send it, and died there in 661, aged sixty-seven, before the fleet sailed.',
		look: ['Purple and gold, over blue', 'Grey hair to the waist', 'The empress who went to war at sixty-seven'],
		story: 'She takes the court west to send the fleet for Baekje, and dies at the shore before it sails.',
		board: '/ch_saimei.png',
		...fig({
			woman: true,
			build: 'elder',
			height: 1.5,
			hair: 'loose',
			hairColor: '#a7abae',
			inner: '#e9e2d0',
			skirt: { color: '#2f4f8f', hem: 0.03, flare: 0.28, pleats: 18 },
			robe: { color: '#5a3a8a', figure: { kind: 'brocade', color: '#7a5aaa' }, hem: 0.2, flare: 0.14, collar: 'right', trim: '#d4a640', trimW: 0.05, sleeve: 0.28 },
			belt: { kind: 'sash', color: '#d4a640', tails: 2 },
			shoes: { color: '#2f4f8f', toe: true },
			extras: (m) => [lump(m.gold, 0.018, 0.026, 0.006, 0, Y.top + 0.004, 0.06)]
		})
	},
	{
		id: 'kotoku',
		unique: true,
		nation: 'yamato',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Kōtoku',
		ko: '고토쿠 천황',
		status: 'fictional',
		date: '596–654; r. 645–654',
		size: 'Figure 1.70 m',
		where: 'The chronicle’s board; Nihon Shoki 25',
		note: 'A purple robe figured with roundels, the tall black cap of the Yamato court and a tablet of office. The dress is the chronicle’s, cut like Tenji’s beside him. He came to the throne after the killing of Soga no Iruka in 645, began the Taika reforms on the Tang model, and moved the court to Naniwa. In 651 a Silla embassy arrived in Tang dress; his ministers urged him to punish Silla, and he did not.',
		look: ['Purple, and the tall black cap', 'The tablet in his hands'],
		story: 'The reforming king who heard Silla out, and would not fill the sea with ships.',
		board: '/ch_kotoku.png',
		...fig({
			height: 1.7,
			beard: 0.03,
			head: { relic: 'yamato-hat' },
			inner: '#ece7da',
			trousers: { color: '#9fc2e6', wide: 0.115 },
			robe: { color: '#4a3a8a', figure: { kind: 'brocade', color: '#6a5aaa' }, hem: 0.12, flare: 0.12, collar: 'right', trim: '#2a2456', sleeve: 0.3 },
			belt: { kind: 'sash', color: '#2a2456' },
			shoes: { color: BLACK, toe: true },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'takutsu',
		unique: true,
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'Echi no Takutsu',
		ko: '에치노 다쿠쓰',
		status: 'fictional',
		date: 'd. 663',
		size: 'Figure 1.70 m',
		where: 'The chronicle’s board; Nihon Shoki 27 (Tenji 2)',
		note: 'The hair looped at each ear (mizura) under a white band whose ends fly behind, an orange-red coat with an ochre collar, a cuirass of black-lacquered iron plates, a white sash knotted at the hip, white trousers and a ring-pommel sword. Riveted plate cuirasses like this are dug from the Kofun-period tombs of Japan as from Gaya’s; the colours are the chronicle’s. The record: at Baekgang in 663 he looked up to heaven, swore, gnashed his teeth, killed some dozens of men and fell.',
		look: ['Hair looped at the ears: the mizura of a Yamato man', 'Black iron over orange-red', 'The white band and its tails'],
		story: 'He dies at the White River shouting Kudara’s name.',
		board: '/ch_echi.png',
		...fig({
			height: 1.7,
			hair: 'mizura',
			headband: '#f1ede2',
			inner: '#d9a43a',
			trousers: { color: '#efebe2', wide: 0.13 },
			robe: { color: '#d9572a', hem: 0.6, flare: 0.07, collar: 'right', trim: '#d9a43a', trimW: 0.05, sleeve: 0.08 },
			armor: { kind: 'plate', look: 'black', cord: '#c9a23a', skirt: 0.86 },
			belt: { kind: 'sash', color: '#f1ede2', y: 0.94, tails: 2 },
			shoes: { color: '#efebe2' },
			carry: [atHip('yamato-chokuto', 1.06)]
		})
	},
	{
		id: 'abe',
		unique: true,
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'Abe no Hirafu',
		ko: '아베노 히라부',
		status: 'fictional',
		date: 'fl. 658–664',
		size: 'Figure 1.86 m',
		where: 'The chronicle’s board; Nihon Shoki 26 (Saimei 4–6) and 27 (Tenji 1)',
		note: 'The biggest man in the Wa row: a rough topknot and a full black beard, a long red cape with a wolf-fur collar, and under it a blue-grey quilted coat figured in pale leaves, edged in maroon. The record: he sailed north with a hundred and eighty ships against the Emishi in 658, fought the Mishihase on the northern coast, and in 661 was named rear general of the fleet sent to restore Baekje. The dress is the chronicle’s.',
		look: ['Red cape, grey wolf at the neck', 'A coat quilted against the cold sea', 'The beard of a man who sails north'],
		story: 'He has sailed the cold sea. The western one is only warmer.',
		board: '/ch_abe.png',
		...fig({
			build: 'large',
			height: 1.86,
			hair: 'topknot',
			hairColor: '#141216',
			beard: 0.12,
			inner: '#6a1f2a',
			trousers: { color: '#4a5a6e', wide: 0.12 },
			robe: { color: '#5d6f86', figure: { kind: 'dots', color: '#c9d4dc' }, hem: 0.3, flare: 0.08, collar: 'right', trim: '#6a1f2a', trimW: 0.05, sleeve: 0.09 },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			cape: { kind: 'cape', color: '#b3261e', hem: 0.16, wrap: 0.6 },
			shoes: { color: '#2a2622', boot: 0.36 },
			carry: [atHip('hokuto', 1.12)],
			extras: furCollar('#8e8a84', 0.055)
		})
	},
	{
		id: 'hayato-chief',
		unique: true,
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'The Falcon Chief of the Hayato',
		ko: '하야토 매 우두머리',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.66 m; shield 1.5 m',
		where: 'The chronicle’s board; Nihon Shoki; Hayato shields from the Heijō palace site (Nara National Research Institute for Cultural Properties)',
		note: 'A hawk’s head worn over the brow with a red band under it, the chest bare, a red skirt to the knee with fur at the waist, red boots, a spear, and the shield. The Hayato were the peoples of Ōsumi and Satsuma in the far south of Kyushu, who served the Yamato court as guards and dancers and rose against it more than once. Their shields are record: fifteen were found in a well at the Heijō palace, painted white with a red and black double scroll and saw-teeth at the head and foot. The rest of the dress is the chronicle’s.',
		look: ['The hawk’s head: he wears the bird', 'The scroll shield of the Hayato', 'Bare to the waist'],
		story: 'Wears the bird. Does not speak the court’s tongue.',
		board: '/ch_hayato_1.png',
		...fig({
			build: 'heroic',
			skin: '#c8956a',
			height: 1.66,
			hair: 'loose',
			hat: { make: falconHat() },
			skirt: { color: '#b0306a', top: 1.02, hem: 0.46, flare: 0.1, pleats: 10, band: '#e0c060' },
			belt: { kind: 'sash', color: '#c8202e', y: 1.0, tails: 2 },
			shoes: { color: '#a8283a', boot: 0.42 },
			extras: (m, f) => [...furCollar('#d9cdb4', 0.04, 1.0)(m, f), ...spear({ tassel: '#1a1816' })(m, f), ...hayatoShield(m, f)]
		})
	},
	{
		id: 'hayato-spear',
		unique: true,
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'The Falcon, Hayato spearman',
		ko: '하야토 창수 (매)',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.70 m; shield 1.5 m',
		where: 'The chronicle’s board; Hayato shields from the Heijō palace site',
		note: 'A red band round the brow, the body bare and lean, a skirt of red and rose cloth to the knee, brown boots, a spear and the scroll shield. The shield is the excavated kind; the rest is the chronicle’s.',
		look: ['A red band and nothing else above the waist', 'The scroll shield'],
		story: 'Falcons on his chest, and a word for fire.',
		board: '/ch_hayato_2.png',
		...fig({
			skin: '#c8956a',
			height: 1.7,
			hair: 'topknot',
			headband: '#c8202e',
			skirt: { color: '#c23a5a', top: 1.0, hem: 0.5, flare: 0.1, pleats: 12, band: '#e86a8a' },
			belt: { kind: 'sash', color: '#e8dcc4', y: 0.98, tails: 2 },
			shoes: { color: '#6a3a2a', boot: 0.4 },
			extras: (m, f) => [...spear()(m, f), ...hayatoShield(m, f)]
		})
	},
	{
		id: 'emishi',
		nation: 'yamato',
		category: 'daily',
		mount: 'mannequin',
		en: 'Emishi hunter of the north',
		ko: '에미시 사냥꾼',
		status: 'placed',
		date: '7th century',
		size: 'Figure 1.66 m',
		where: 'Nihon Shoki 7 (Keikō 40) and 26 (Saimei 4–5)',
		note: 'Long hair and a full beard, a coat of bark-fibre cloth edged in black with a woven border, a deerskin over the shoulders, and a bow. The Nihon Shoki calls the Emishi of the north the fiercest of the eastern peoples, says they wear fur and live in the hills, and records Abe no Hirafu’s fleets against them in 658 and 659, when two Emishi were brought to the Tang court and shown to the emperor. No picture of their dress survives; this one borrows the bark cloth and the bordered edges of the later Ainu, and is the chronicle’s.',
		look: ['The deerskin on the shoulders', 'Black border on bark cloth', 'A beard to the breast'],
		...fig({
			build: 'stout',
			height: 1.66,
			hair: 'loose',
			hairColor: '#1a1612',
			beard: 0.16,
			headband: '#1f1a17',
			inner: '#d9c9a4',
			trousers: { color: '#6a5a44', wide: 0.09 },
			robe: { color: '#a88a5e', hem: 0.42, flare: 0.08, collar: 'left', trim: '#1f1a17', trimW: 0.07, fret: '#e3d6b4', sleeve: 0.075 },
			belt: { kind: 'leather', color: '#3a2a1e' },
			cape: { kind: 'fur', color: '#8a6a44', hem: 1.18 },
			shoes: { color: '#5a4430', boot: 0.36 },
			extras: hornBow('#5a3a22')
		})
	},

	{
		id: 'yamato-lady',
		nation: 'yamato',
		category: 'women',
		mount: 'mannequin',
		en: 'Yamato court lady of Takamatsuzuka',
		ko: '왜 궁정 여인 (다카마쓰즈카 벽화)',
		status: 'recorded',
		date: 'c. 700',
		size: 'Figure 1.50 m',
		where: 'Takamatsuzuka tomb, Asuka: west wall, group of four women (National Treasure)',
		note: 'Four women walk on the west wall of the Takamatsuzuka tomb, found in 1972. Each wears a long jacket to below the hip in one strong colour, closed across the front and tied with a narrow sash, over a skirt pleated in upright stripes of red, green, blue and white with a frill at the hem. It is the Goguryeo lady’s dress of Susan-ri almost piece for piece, two hundred years on and across the sea, and the best evidence there is for what both courts wore.',
		look: ['Four colours in the skirt where Susan-ri has three', 'The jacket closes to the left: the court did not order right-over-left until 719', 'Compare her with the Goguryeo lady'],
		board: '/research/abroad-takamatsuzuka-women.jpg',
		...fig({
			woman: true,
			height: 1.5,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#b3261a', stripes: ['#b3261a', '#2f6a3a', '#2b4a8a', '#efe6d0'], hem: 0.03, flare: 0.27, pleats: 32, band: '#efe6d0' },
			robe: { color: '#dba52c', hem: 0.68, flare: 0.05, collar: 'left', trim: '#dba52c', trimW: 0.04, sleeve: 0.09 },
			belt: { kind: 'sash', color: '#b3261a' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'yamato-keiko',
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'Yamato warrior in keikō armour',
		ko: '왜 괘갑 무사 (하니와)',
		status: 'excavated',
		date: '6th century',
		size: 'Figure 1.66 m; the clay warrior is 130.5 cm',
		where: 'Haniwa warrior from Iizuka-machi, Ōta, Gunma (Tokyo National Museum, National Treasure)',
		note: 'The clay warrior from Ōta stands a metre thirty high in full keikō, the lamellar armour that reached the islands from the peninsula in the fifth century and replaced the older plate cuirass. A coat of small plates flares over the hips; shoulder and arm guards, and plates down the shin. The helmet has a ridge that runs over the crown and juts at the brow like a beak, with cheek guards hanging beside the face. He wears a sword at the left hip, a bow in the left hand and a quiver on his back, and his trousers are tied below the knee.',
		look: ['A beaked ridge over the helmet: the shōkaku-tsuki kabuto', 'The coat flares like a bell over the hips', 'Compare the plates with Silla’s and Goguryeo’s: the same armour, a century later'],
		yaw: 0.34,
		...fig({
			height: 1.66,
			head: { relic: 'yamato-helm' },
			inner: WHITE,
			trousers: { color: '#e2dac6', wide: 0.12, tie: '#952759' },
			robe: { color: '#d8cfb8', hem: 0.52, flare: 0.07, collar: 'left', trim: '#b9ad8e', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#5a2a22', skirt: 0.62, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: '#3a2218', boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.08)]
		})
	},

	/* -------------------------------------------------- myth */
	{
		id: 'haemosu',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Haemosu, son of heaven',
		ko: '해모수',
		status: 'fictional',
		date: 'Trad. 59 BCE',
		size: 'Figure 1.80 m; feathers 27 cm',
		where: 'The chronicle’s board; Yi Gyubo, Lay of King Dongmyeong (1193), quoting the Old History of the Three Kingdoms',
		note: 'Yi Gyubo’s poem gives him two things: 首戴烏羽之冠, 腰帶龍光之劍, on his head a cap of crow feathers, at his waist the sword of dragon light. He comes down to Buyeo in a chariot drawn by five dragons, hears the court in the morning and goes back up at dusk. The chronicle puts the rest in white silk, the colour of Buyeo and of the sun at noon, slung from the left shoulder with the right shoulder and the breast left bare, figured and broadly edged in gold, with a gold sash and long silver-white hair.',
		look: ['Black crow feathers standing from a small cap', 'A dragon coils round the grip of the sword at his hip', 'White silk and gold, slung from one shoulder: the other shoulder, the breast and the arm are bare', 'Long silver-white hair'],
		story: 'He meets Yuhwa, daughter of the river god Habaek, by the Ungsim pool, wins her from her father in a contest of shape-changing and leaves her. Her son, hatched from an egg, is Jumong.',
		board: '/ch_haemosu.png',
		...fig({
			hair: 'loose',
			hairColor: '#e4e4ea',
			build: 'heroic',
			height: 1.8,
			head: { relic: 'crow-cap' },
			trousers: { color: '#f6f2e8', wide: 0.115 },
			robe: { color: '#f8f5ec', figure: { kind: 'brocade', color: '#e2c26a' }, hem: 0.12, flare: 0.12, collar: 'right', trim: '#d9b04a', trimW: 0.075, fret: '#f6e7b0', sleeve: 0.26, slung: true },
			belt: { kind: 'sash', color: '#d4a838', tails: 2 },
			shoes: { color: '#d9b04a', toe: true },
			pose: 'rest',
			carry: [atHip('dragon-sword', 1.1)]
		})
	},
	{
		id: 'jumong',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Jumong',
		ko: '주몽 (동명성왕)',
		status: 'fictional',
		date: 'Trad. r. 37–19 BCE',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Gwanggaeto stele (414) and Samguk Sagi 13',
		note: 'A red coat over a charcoal under-robe, a red band tied round the brow with the ends loose, a dark sash wound twice and roped, and riding boots. Red is Goguryeo’s colour before there is a Goguryeo. He is dressed for the road, not a court: this is what he wears when he rides south from Buyeo with three companions and the river’s fish and turtles rise to make him a bridge.',
		look: ['The headband’s ends fly behind in the wind', 'Charcoal under red at the collar', 'The horn bow in his hand and the quiver at his hip are the ones in the relic hall'],
		story: 'Son of Haemosu and Yuhwa, hatched from an egg in Buyeo, the best archer in the kingdom at seven. He flees the king’s sons, crosses the Eom River and founds Goguryeo at Jolbon.',
		board: '/ch_jumong.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'loose',
			headband: '#b3201f',
			inner: CHARCOAL,
			trousers: { color: CHARCOAL, wide: 0.105 },
			robe: { color: '#a8231c', hem: 0.36, flare: 0.08, collar: 'right', trim: '#8a1a16', sleeve: 0.1 },
			belt: { kind: 'sash', color: '#2b2a30', tails: 2 },
			shoes: { color: '#2a1a12', boot: 0.34 },
			pose: 'rest',
			beard: 0.02,
			carry: [bowInHand(), quiverAtHip()]
		})
	},
	{
		id: 'sosuno',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Sosuno',
		ko: '소서노',
		status: 'fictional',
		date: 'Trad. 66–6 BCE',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; Samguk Sagi 23, the alternative account of Baekje’s founding',
		note: 'A dusty-rose jacket and skirt with a broad black sash wrapped at the waist. The cut is the old one, jacket long over a full pleated skirt, with nothing of the court about it: she is a merchant’s daughter of Jolbon with her own wealth, and the sash is black because she is twice widowed.',
		look: ['One colour, jacket and skirt, in two weights of silk', 'The black sash is as wide as a hand'],
		story: 'Daughter of Yeon Tabal of Jolbon. She marries Jumong and bankrolls his kingdom; when his first son arrives from Buyeo to inherit it, she takes her own two, Biryu and Onjo, south. Onjo founds Baekje.',
		board: '/ch_sosuno.png',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#bd7f86', hem: 0.03, flare: 0.28, pleats: 24 },
			robe: { color: '#cf9499', damask: true, hem: 0.72, flare: 0.05, collar: 'right', trim: '#b06c74', trimW: 0.045, sleeve: 0.1 },
			belt: { kind: 'sash', color: BLACK, tails: 2 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'onjo',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Onjo, first king of Baekje',
		ko: '온조왕',
		status: 'fictional',
		date: 'Trad. r. 18 BCE–28 CE',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi 23, Annals of Baekje',
		note: 'A plain ochre coat with a black facing at the collar over white, and a red sash: a young man who has walked south and has not yet dressed as a king. The record is legend: the Samguk Sagi says he was Jumong’s son, left Goguryeo when the heir from Buyeo came, and founded Sipje at Wiryeseong with ten attendants; his brother Biryu went to the sea at Michuhol and failed. The dress is the chronicle’s.',
		look: ['Ochre and black, a red sash', 'No crown: the kingdom is still a camp'],
		story: 'He names the country bigger than the hurt, then asks how it sounds.',
		board: '/ch_onjo.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#2a2a26', wide: 0.1 },
			robe: { color: '#d99a3e', hem: 0.36, flare: 0.08, collar: 'right', trim: '#1e2422', trimW: 0.05, sleeve: 0.11 },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: '#3a2a1e', boot: 0.3 }
		})
	},
	{
		id: 'biryu',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Biryu, Onjo’s elder brother',
		ko: '비류',
		status: 'fictional',
		date: 'Trad. 1st century BCE',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Samguk Sagi 23, Annals of Baekje',
		note: 'A loose coat of burnt yellow over a slate-grey collar, a headband of the same yellow over a braid, a red sash tied in a great knot at the hip and grey wraps at the wrists: a man who packed first. The record is legend. The Samguk Sagi says the two brothers went south together; Biryu wanted the coast at Michuhol, Onjo the inland plain at Wiryeseong, and Biryu took his people to the sea, found the land damp and the water salt, and died of shame when he saw how well Wiryeseong was doing. It gives a second line in which the brothers are sons of Useo, a grandson of the king of Northern Buyeo, and Sosuno; the chronicle keeps that line and makes him Sosuno’s son from before Jumong. The dress is the chronicle’s.',
		look: ['Burnt yellow with a red sash in a great knot', 'The braid under the headband', 'The elder brother, who chose the sea'],
		story: 'He packs first, hates speeches, and leaves faster if anyone cries. He chooses the salt marshes of Michuhol, and regrets it.',
		board: '/ch_biryu.png',
		...fig({
			build: 'heroic',
			skin: '#b98a62',
			height: 1.78,
			hair: 'braid',
			beard: 0.03,
			headband: '#e2a23a',
			inner: '#38464e',
			trousers: { color: '#2e3a42', wide: 0.085 },
			robe: { color: '#e29a2e', hem: 0.36, flare: 0.08, collar: 'right', trim: '#b9751c', trimW: 0.05, sleeve: 0.16 },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: '#2a2e32', boot: 0.34 }
		})
	},
	{
		id: 'utae',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Utae, Biryu’s father',
		ko: '우태',
		status: 'fictional',
		date: 'Trad. 1st century BCE',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 23, Annals of Baekje (Biryu’s father, a grandson of King Haebuyeo of North Buyeo)',
		note: 'A placeholder: the dress has not been designed yet. The figure stands in a plain hemp coat with a dark sash and a topknot. The record gives him one line: Sosuno’s first husband, a grandson of Haeburu of North Buyeo, and the father of Biryu. His own parents are not named; the chronicle leaves them unnamed too.',
		look: ['A plain hemp coat and a dark sash', 'A placeholder: no dress of his own yet'],
		story: 'Sosuno’s first husband, who dies young and leaves her a son, Biryu, and a name that is not quite her own.',
		...fig({
			height: 1.76,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#d9d2c0', wide: 0.1 },
			robe: { color: '#e2dccb', hem: 0.3, flare: 0.1, collar: 'right', trim: '#cfc8b3', trimW: 0.04, sleeve: 0.14 },
			belt: { kind: 'sash', color: '#3b3a40', tails: 2 },
			shoes: { color: '#2a2e32', toe: true }
		})
	},
	{
		id: 'yuhwa',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Lady Yuhwa',
		ko: '유화부인',
		status: 'fictional',
		date: 'Trad. 1st century BCE',
		size: 'Figure 1.58 m',
		where: 'The chronicle’s board; Samguk Sagi 13; Book of Zhou 49, on Goguryeo’s two shrines',
		note: 'Willow Flower, eldest daughter of the river god Habaek, in the clear blue of river water: a gown tied under the breast that lies on the hip before it falls, her shoulders and back bare under a shawl of gauze, her hair half down. The dress is the chronicle’s. Her worship is on record: the Book of Zhou says Goguryeo kept two shrines, one to the god of Buyeo, a woman carved in wood, and one to the god Deunggo, her son the founder, and that these were Habaek’s daughter and Jumong. She is a mother goddess with a temple, not only a character in her son’s story.',
		look: ['River blue, with nothing woven in it', 'Tied under the breast: the shoulders and the back are bare under a shawl of gauze', 'Her hair half up, one braid left down the back'],
		story: 'Haemosu takes her by the Ungsim pool and leaves her. Her father banishes her; King Geumwa of Buyeo shuts her in a room, where sunlight follows her and she bears an egg. She sends her son south with the five grains, and doves carry him the barley he forgets.',
		board: '/ch_yuhwa.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.58,
			hair: 'coil',
			skirt: { color: '#5d9cd8', top: 1.335, hem: 0.03, flare: 0.3, pleats: 14, cling: 0.8, band: '#e9f1f4' },
			belt: { kind: 'sash', color: '#e9f1f4', tails: 2 },
			cape: { kind: 'shawl', color: '#bcd7f2', hem: 0.46 },
			shoes: { color: '#5d9cd8', toe: true }
		})
	},
	{
		id: 'hwahye',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Hwonhwa, daughter of Habek',
		ko: '훤화',
		status: 'fictional',
		date: 'Legend; Lay of King Dongmyeong (1193)',
		size: 'Figure 1.57 m',
		where: 'The chronicle’s board; Yi Gyubo, Lay of King Dongmyeong, quoting the Old History of the Three Kingdoms',
		note: 'The eldest, who dives first: violet, a pearl pin in wet hair. Yi Gyubo’s poem names Habek’s three daughters: Yuhwa 柳花 the willow flower, Hwonhwa 萱花 the day lily and Wihwa 葦花 the reed flower. They bathe in the Ubal, Haemosu sees them, and the two elder sisters get away into the water while Yuhwa is caught. The names are record; the dress is the chronicle’s.',
		look: ['Three sisters, three colours: Yuhwa’s blue, Hwonhwa’s violet, Wihwa’s violet pink', 'Hair loose and wet from the river'],
		story: 'She dives when the sun’s chariot stops, and leaves the youngest standing.',
		board: '/ch_hwahye.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.57,
			hair: 'loose',
			hairColor: '#141218',
			inner: WHITE,
			skirt: { color: '#8462c2', hem: 0.03, flare: 0.28, pleats: 14, cling: 0.78 },
			robe: { color: '#5c349e', damask: true, hem: 0.98, flare: 0.03, collar: 'right', trim: '#c9b6ea', trimW: 0.035, sleeve: 0.12, fit: 0.006 },
			belt: { kind: 'sash', color: '#c9b6ea', y: 1.22, tails: 2 },
			shoes: { color: '#8462c2', toe: true }, extras: pins
		})
	},
	{
		id: 'wihye',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Wihwa, daughter of Habek',
		ko: '위화',
		status: 'fictional',
		date: 'Legend; Lay of King Dongmyeong (1193)',
		size: 'Figure 1.55 m',
		where: 'The chronicle’s board; Yi Gyubo, Lay of King Dongmyeong, quoting the Old History of the Three Kingdoms',
		note: 'The middle sister, who laughs and follows: violet pink. Yi Gyubo’s poem names Habek’s three daughters: Yuhwa 柳花 the willow flower, Hwonhwa 萱花 the day lily and Wihwa 葦花 the reed flower. They bathe in the Ubal, Haemosu sees them, and the two elder sisters get away into the water while Yuhwa is caught. The names are record; the dress is the chronicle’s.',
		look: ['Three sisters, three colours: Yuhwa’s blue, Hwonhwa’s violet, Wihwa’s violet pink', 'Hair loose and wet from the river'],
		story: 'She dives when the sun’s chariot stops, and leaves the youngest standing.',
		board: '/ch_wihye.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 1.55,
			hair: 'loose',
			hairColor: '#141218',
			inner: WHITE,
			skirt: { color: '#c97ec8', hem: 0.03, flare: 0.28, pleats: 14, cling: 0.78 },
			robe: { color: '#9c3f9a', damask: true, hem: 0.98, flare: 0.03, collar: 'right', trim: '#ecd8f0', trimW: 0.035, sleeve: 0.12, fit: 0.006 },
			belt: { kind: 'sash', color: '#ecd8f0', y: 1.22, tails: 2 },
			shoes: { color: '#c97ec8', toe: true }
		})
	},
	{
		id: 'chunjiwang',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'The Heaven–Earth King',
		ko: '천지왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.74 m; band 19 cm',
		where: 'The chronicle’s board; Cheonjiwang bonpuri, sung in the Chogamje rite of Jeju',
		note: 'The king of heaven in the creation song of Jeju, as an old man: white hair in a topknot, a white beard, a cream robe banded in blue, and a white mantle over the shoulders. The song survives only as shamans sing it; it was first written down in the twentieth century. On his brow is the iron band from the relic hall, the same hoop he drops on the head of the miser Sumyung Jangja, where it tightens until the man begs. The dress is the chronicle’s.',
		look: ['An iron band on the brow, not gold, with cock feathers at the temples', 'Blue bands at the collar and the cuffs', 'An old man: the only white topknot in the hall'],
		story: 'He comes down to punish Sumyung Jangja, stays some nights with the lady Chongmyeong, and leaves her two gourd seeds. Her sons Daebyul and Sobyul climb the vines to heaven to find him, and he gives one the living and one the dead.',
		board: '/ch_heaven_earth_king.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			hairColor: '#dcd8d0',
			beard: 0.09,
			inner: '#2f5a9a',
			trousers: { color: '#e9e2d0', wide: 0.11 },
			robe: { color: '#efe9da', hem: 0.1, flare: 0.13, collar: 'right', trim: '#2f5a9a', trimW: 0.05, sleeve: 0.26 },
			belt: { kind: 'sash', color: '#2f5a9a', tails: 2 },
			cape: { kind: 'cape', color: '#f3f0e8', hem: 0.5, wrap: 1.1 },
			shoes: { color: BLACK, toe: true },
			head: { relic: 'chunji-band' }
		})
	},
	{
		id: 'daebyul',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Daebyul, the Great Star',
		ko: '대별왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri',
		note: 'The elder twin, who is given the world of the dead: a black robe with cobalt at the collar and sash, white at the throat, hair tied back. In the song the brothers shoot down the second sun and the second moon with iron bows and make the stars of them. Black and cobalt are the chronicle’s colours for him, and for the country he rules, where the law is clear and nothing is stolen.',
		look: ['Black on black, with one line of cobalt', 'Stand him beside his brother: the cut is the same, the colours reversed'],
		story: 'He wins the contest of flowers fairly, sleeps, and wakes to find his bowl changed for his brother’s. He lets Sobyul keep the living world and tells him what will come of it: thieves, traitors and unfaithful husbands.',
		board: '/ch_big_star.png',
		...fig({
			build: 'heroic',
			skin: '#ddd3cd',
			height: 1.78,
			hair: 'loose',
			inner: WHITE,
			trousers: { color: '#17151a', wide: 0.11 },
			robe: { color: '#17151c', damask: true, hem: 0.14, flare: 0.1, collar: 'right', trim: '#1f3fa0', trimW: 0.035, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#1f3fa0', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'sobyul',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Sobyul, the Little Star',
		ko: '소별왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri',
		note: 'The younger twin, who takes the world of the living by a trick. He wears his brother’s robe exactly, the same cut, the same sleeves, the same loose hair, in white where Daebyul’s is black and red where Daebyul’s is blue, as the chronicle’s board streaks red through white. He is why, the song says, this world is the disordered one.',
		look: ['Daebyul’s robe, in white and red', 'Stand them side by side: one cut, the colours turned'],
		story: 'The brothers plant flowers to decide who rules the living. His withers, his brother’s blooms; he swaps the bowls while Daebyul sleeps.',
		board: '/ch_little_star.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'loose',
			inner: BLACK,
			trousers: { color: '#efeae0', wide: 0.11 },
			robe: { color: '#f3efe6', damask: true, hem: 0.14, flare: 0.1, collar: 'right', trim: '#c01f26', trimW: 0.035, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#c01f26', tails: 2 },
			shoes: { color: '#f3efe6' }
		})
	},
	{
		id: 'hwanung',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Hwanung',
		ko: '환웅',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 1.82 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon',
		note: 'Heaven’s son who wants the world of men. He comes down under the sacred sandalwood tree on Mount Taebek, calls the place the City of God, and with the lords of wind, rain and cloud takes charge of grain, life, sickness, punishment, good and evil: three hundred and sixty human matters. The chronicle dresses him in a robe of the palest blue, edged all down the front in white fur like cloud, with his hair long and a beard.',
		look: ['White fur at the collar and down both front edges', 'Hair left long: he is not of any court'],
		story: 'A bear and a tiger ask him to make them human. He gives them a bundle of mugwort and twenty cloves of garlic and a hundred days in the dark. The tiger leaves. The bear becomes a woman, and he takes human form to give her a child.',
		board: '/ch_hwanung.png',
		...fig({
			build: 'heroic',
			height: 1.82,
			hair: 'loose',
			hairColor: '#2a2018',
			beard: 0.05,
			inner: WHITE,
			trousers: { color: '#eef1f0', wide: 0.11 },
			robe: { color: '#f1f4f3', hem: 0.1, flare: 0.14, collar: 'open', trim: '#cfe0ea', trimW: 0.06, sleeve: 0.27 },
			belt: { kind: 'sash', color: '#cfe0ea' },
			cape: { kind: 'fur', color: '#f1efe8', hem: 1.3 },
			shoes: { color: '#e4eef2', toe: true }
		})
	},
	{
		id: 'ungnyeo',
		unique: true,
		nation: 'myth',
		category: 'founders',
		realm: 'gods',
		mount: 'mannequin',
		en: 'Ungnyeo, the Bear Woman',
		ko: '웅녀',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 1.58 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon',
		note: 'The bear who kept to the cave. The Samguk Yusa says she ate the mugwort and garlic, stayed out of the sun, and had a woman’s body after three times seven days; then, having no one to marry, she prayed under the sandalwood tree for a child. The chronicle dresses her in white, the first of the white-clad people, with her own bear’s pelt worn as a stole and a braid tied in red.',
		look: ['A brown pelt over white: what she was, worn on what she is', 'The braid ends in a red ribbon'],
		story: 'Hwanung answers her prayer. Her son is Dangun Wanggeom.',
		board: '/ch_ungnyeo.png',
		...fig({
			woman: true,
			height: 1.58,
			hair: 'braid',
			ribbon: '#b3201f',
			inner: WHITE,
			skirt: { color: '#f1ede2', hem: 0.03, flare: 0.3, pleats: 16 },
			robe: { color: '#f4f0e6', hem: 0.6, flare: 0.08, collar: 'right', trim: '#f4f0e6', trimW: 0.04, sleeve: 0.17 },
			belt: { kind: 'sash', color: '#f1ede2' },
			cape: { kind: 'fur', color: '#5a4030', hem: 1.22 },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'dangun',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Dangun Wanggeom',
		ko: '단군왕검',
		status: 'fictional',
		date: 'Trad. founded Joseon 2333 BCE',
		size: 'Figure 1.84 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon; Jewang Ungi (1287)',
		note: 'The founder of the first kingdom: a white coat to the shin, white trousers bound into boots, a broad leather belt, a pelt over one shoulder and a red-brown scarf, with long hair and a full beard. It is the white dress of Buyeo and the fur of its great men, carried back to the beginning, because nothing from his own age says how he dressed. The Samguk Yusa says he set his capital at Pyongyang and called the country Joseon, moved it to Asadal, ruled fifteen hundred years, and became the mountain god at the age of 1,908. The year 2333 BCE is a later reckoning from the same texts.',
		look: ['White, as the Buyeo man wears it two thousand years on', 'A pelt on the left shoulder: his mother’s people', 'Boots and a belt: a king who walks his country'],
		story: 'Son of Hwanung and the Bear Woman. He founds Joseon in the fiftieth year of the sage king Yao, by the Old Record’s count.',
		board: '/ch_dangun.png',
		...fig({
			build: 'heroic',
			height: 1.84,
			hair: 'loose',
			hairColor: '#1a1410',
			beard: 0.07,
			inner: WHITE,
			trousers: { color: '#ece7da', wide: 0.105 },
			robe: { color: '#f1ede2', hem: 0.36, flare: 0.08, collar: 'right', trim: '#e2dac6', trimW: 0.045, sleeve: 0.12 },
			belt: { kind: 'leather', color: '#5a3a22' },
			cape: { kind: 'fur', color: '#d8d0c0', hem: 1.28 },
			shoes: { color: '#4a3020', boot: 0.34 }
		})
	},
	{
		id: 'samsin',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Samsin, grandmother of births',
		ko: '삼신할머니',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.44 m',
		where: 'The chronicle’s board; Samseung-halmang bonpuri of Jeju; household worship across Korea',
		note: 'The goddess who gives children and watches them to the age of seven, and who is still given rice, seaweed soup and clear water in houses where a child is born. On the chronicle’s board she is an old woman with white hair pinned with a gold flower, in a deep blue jacket with broad white collar and cuffs over a full red skirt, and below the red the white of the petticoats under it (무지기), so that heaven’s white runs under her colours as it does under every god of Heaven. The cut is not ancient: a short jacket over a wide skirt is the hanbok of the last few centuries, which is how shaman paintings show her, and the hall keeps it because that is her image.',
		look: ['The only short jacket in the hall: later dress, on purpose', 'White hair, a gold flower pin', 'Blue over red over white'],
		story: 'In the Jeju song she wins the right to give births from the Dragon King’s daughter in a contest of flowers, and plants the Western Flower Field where every child’s flower grows.',
		board: '/ch_samsin.png',
		...fig({
			build: 'elder',
			woman: true,
			height: 1.44,
			hair: 'updo',
			hairColor: '#e4e0d8',
			inner: WHITE,
			under: { color: '#f3efe6', hem: 0.03 },
			skirt: { color: '#b8232a', top: 1.26, hem: 0.2, flare: 0.36, pleats: 22, band: '#f3efe6' },
			robe: { color: '#1f3f8a', hem: 1.16, collar: 'right', trim: '#f3efe6', trimW: 0.065, sleeve: 0.075, cuff: '#f3efe6' },
			shoes: { color: '#f0e9d6', toe: true },
			extras: (m, f) => [...bow(m, f, '#7a1a2a', 1.3), ...pins(m)]
		})
	},
	{
		id: 'yumla',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Yumla, king of the dead',
		ko: '염라대왕',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Chasa bonpuri of Jeju; the Ten Kings of Buddhist painting',
		note: 'Yama came to Korea with Buddhism as the fifth of the Ten Kings who judge the dead, and musok took him in: in the Jeju song of the messenger he is the king whom Kangrim is sent to fetch. Temple paintings give him a judge’s cap and a board of scriptures on it. The chronicle strips that off and leaves an old man with a grey topknot and beard, a black robe over orange-red silk, and a long string of wooden beads.',
		look: ['A string of wooden beads to the belt', 'Orange-red shows below the black', 'Grey hair, grey beard, no crown'],
		story: 'Kangrim binds him and makes him promise to come to the magistrate’s court. He comes, answers the case, and takes Kangrim’s soul back with him to be his messenger.',
		board: '/ch_yumla.png',
		...fig({
			skin: '#dccfc4',
			height: 1.76,
			hair: 'topknot',
			hairColor: '#8f8c88',
			beard: 0.08,
			inner: '#c8452a',
			skirt: { color: '#c8452a', hem: 0.04, flare: 0.2, pleats: 12 },
			robe: { color: '#16141a', damask: true, hem: 0.34, flare: 0.12, collar: 'right', trim: '#16141a', trimW: 0.05, sleeve: 0.27 },
			belt: { kind: 'sash', color: '#2a262c' },
			shoes: { color: BLACK, toe: true },
			extras: (m, f) => beads(m, f)
		})
	},
	{
		id: 'ibiga',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Ibiga, god of the sky',
		ko: '이비가',
		status: 'fictional',
		date: 'Gaya’s founding legend',
		size: 'Figure 1.82 m',
		where: 'The chronicle’s board; Choe Chiwon’s life of the monk Ijeong, quoted in the Sinjeung Dongguk Yeoji Seungnam 29',
		note: 'Gaya has a second founding story besides the golden eggs. Choe Chiwon wrote in the ninth century that Jeonggyeon, mother goddess of Mount Gaya, was moved by the sky god Ibiga and bore two sons, the first kings of Daegaya and of Geumgwan Gaya. That sentence is all there is of him. The chronicle gives him heaven’s white robe to the floor and over it an open robe of soft blue-violet to the knee, cuffed in white, with a wide collar of white fur like cloud, a black sash, and long black hair.',
		look: ['A cloud of white fur round the shoulders', 'Sky colour at dusk, blue toward violet, open over heaven’s white'],
		story: 'He comes down on Mount Gaya to the goddess Jeonggyeon. Their sons are Noejil Juil and Noejil Cheongye, whom the other story calls Ijinasi and Suro.',
		board: '/ch_ibiga.png',
		...fig({
			build: 'heroic',
			height: 1.82,
			hair: 'loose',
			inner: WHITE,
			under: { color: '#f3efe6', hem: 0.08 },
			trousers: { color: '#efe9da', wide: 0.11 },
			robe: { color: '#6064a4', damask: true, hem: 0.34, flare: 0.12, collar: 'open', trim: '#474a86', trimW: 0.045, sleeve: 0.28, cuff: '#f3efe6' },
			belt: { kind: 'sash', color: BLACK, tails: 2 },
			cape: { kind: 'fur', color: '#f1efe8', hem: 1.3 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'bari',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Princess Bari',
		ko: '바리공주',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.56 m; hat 48 cm across',
		where: 'The chronicle’s board; the Bari-gongju song of the rites for the dead (Seoul, Hamgyeong and the east coast)',
		note: 'The abandoned seventh daughter who goes to the far side of the world for the water of life and comes back to become the first shaman, the one who leads the dead across. Her song is still sung at the rites for the dead. The chronicle’s board dresses her as she is painted for those rites and adds its own hat: a wide black gat with two orange feathers and red strings, sleeves banded in the five colours, a black over-coat to the knee, a cream skirt below it, and long tassels at the sash. Like Samsin’s, the cut is late; it is the dress the song is sung in.',
		look: ['Sleeves banded in colour: saekdong', 'Two orange feathers in a black hat', 'Tassels in red and yellow hang from the sash'],
		story: 'Thrown away at birth for being a seventh girl, she is the only one of the seven who will go for the water that can raise her father. She works nine years for its keeper, bears him seven sons, and gets back as the bier leaves the gate.',
		board: '/ch_bari.png',
		...fig({
			woman: true,
			height: 1.56,
			hair: 'braid',
			ribbon: '#b3201f',
			head: { relic: 'bari-gat' },
			inner: WHITE,
			skirt: { color: '#efe7d2', hem: 0.03, flare: 0.3, pleats: 20 },
			robe: { color: '#12181b', hem: 0.5, flare: 0.07, collar: 'right', trim: '#0e1214', trimW: 0.04, sleeve: 0.13, sleeveBands: ['#c8281e', '#e8c63a', '#2a5fb0', '#efe7d2', '#2f8a4a'] },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: '#efe7d2', toe: true },
			extras: (m, f) => tassels(m, f, ['#c8281e', '#e8c63a'])
		})
	},
	{
		id: 'kangrim',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Kangrim, the messenger of death',
		ko: '강림도령 (저승차사)',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.84 m; hat 50 cm across',
		where: 'The chronicle’s board; Chasa bonpuri of Jeju',
		note: 'A black gat pulled low over a black band tied across the eyes, white strings under the chin, and a black coat over blue with a vermilion sash. Kangrim is the constable of the Jeju song who goes down alive to arrest the king of the dead and ends as his messenger, the one who comes for each soul with a red paper in his hand. The black hat and black coat are not old: they are how the messenger has been pictured since twentieth-century screens. The chronicle keeps the image because everyone knows it, and says so.',
		look: ['A black band tied across the eyes, under a brim that hides them anyway', 'White hat strings on black', 'Blue and vermilion show only at the collar and the sash', 'Tall and thin'],
		story: 'A magistrate with three dead boys to explain sends his boldest officer to fetch Yumla. Kangrim’s wife gives him rice cakes for the road and a needle in his collar; he finds the road, binds the king, and brings back his promise.',
		board: '/ch_kangrim.png',
		...fig({
			mask: { kind: 'eyeband', color: '#0e0d10' },
			build: 'slight',
			skin: '#ddd3cd',
			height: 1.84,
			hair: 'sides',
			head: { relic: 'reaper-gat' },
			inner: '#2a4fa8',
			trousers: { color: '#17151a', wide: 0.105 },
			robe: { color: '#141318', hem: 0.16, flare: 0.1, collar: 'right', trim: '#141318', trimW: 0.04, sleeve: 0.19 },
			belt: { kind: 'sash', color: '#c8301e', tails: 2 },
			shoes: { color: BLACK },
			// the red summons held out: the name on it is yours
			signature: { stance: { right: hold('right', ARMS.forward) }, extras: summons('right') }
		})
	},
	/* -------------------------------------------------- Buyeo */
	{
		id: 'haeburu',
		unique: true,
		nation: 'buyeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Hae Buru, king of Buyeo',
		ko: '해부루',
		status: 'fictional',
		date: 'Legend; 1st century BC',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi 13 and Samguk Yusa 1 (Haebuyeo, who moved Buyeo’s court east to Gaseopwon and found Gumwa under the weeping rock)',
		note: 'A placeholder: the dress has not been designed yet. The figure stands in undyed hemp, long and plain, as the record says Buyeo dressed at home, with grey hair in a topknot and a short grey beard. The record knows him: the old king who prays at the mountain streams for an heir and takes in the golden-frog child he finds under a weeping rock. That he is Haemosu’s son, and Gumwa’s father by birth, is the chronicle’s own.',
		look: ['Undyed white hemp, as Buyeo wore at home', 'A placeholder: no dress of his own yet'],
		story: 'He prays at the mountain streams for a son, finds a child shaped like a golden frog under a rock that weeps, and names him Geumwa.',
		...fig({
			height: 1.74,
			hair: 'topknot',
			hairColor: '#9a9894',
			beard: 0.07,
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#e6e0d0', hem: 0.07, flare: 0.14, collar: 'right', trim: '#d8d1be', trimW: 0.045, sleeve: 0.26 },
			belt: { kind: 'sash', color: '#cfc7b2', tails: 2 },
			shoes: { color: '#e0dac8', toe: true }
		})
	},
	{
		id: 'geumwa',
		unique: true,
		nation: 'buyeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Gumwa of Eastern Buyeo',
		ko: '동부여 금와왕',
		status: 'fictional',
		date: 'Legend; 1st century BC',
		size: 'Figure 1.76 m; crown 26 cm',
		where: 'The chronicle’s board; Records of the Three Kingdoms 30 (Buyeo); Samguk Sagi 13',
		note: 'The record gives Buyeo two wardrobes. At home they prized white: white hemp robes with big sleeves, trousers and leather shoes. Abroad they wore silk, embroidery, brocade and wool, the great men added furs of fox, wildcat and black sable, and they decked their caps with gold and silver. Gumwa stands in the second: red brocade woven with gold, a sable laid over the shoulders, and a gold crown. No Buyeo crown survives. The crown is the relic hall’s Goguryeo one, the nearest thing the ground has given back from the kingdom Jumong carried out of Buyeo.',
		look: ['Sable on the shoulders: what Buyeo’s great men wore abroad', 'Red brocade and gold, against the white of the Buyeo commoner beside him', 'The crown is Goguryeo’s: the son’s kingdom crowns the father’s'],
		story: 'Found as a child under a rock that wept, gold and shaped like a frog, by old King Haeburu, who had prayed for a son. As king he takes in Yuhwa, the river lord’s daughter, and raises her egg-born son Jumong in his own house with his seven sons.',
		board: '/ch_geumwa.png',
		...fig({
			height: 1.76,
			beard: 0.05,
			head: { relic: 'goguryeo' },
			inner: '#e3bd4a',
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#9e1f1c', figure: { kind: 'brocade', color: '#d9aa3a' }, hem: 0.08, flare: 0.14, collar: 'right', trim: '#c79a3a', trimW: 0.05, sleeve: 0.26 },
			belt: { kind: 'gold', color: '#d9aa3a' },
			cape: { kind: 'fur', color: '#2e231c' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'daeso',
		unique: true,
		nation: 'buyeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Deso, crown prince of Buyeo',
		ko: '대소',
		status: 'fictional',
		date: 'd. AD 22',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Samguk Sagi 13–14 (Daeso, king of Eastern Buyeo)',
		note: 'A hunter’s coat of Buyeo blue to the knee, a blue band tied round the brow, dark trousers in boots, a crimson sash and a ring-pommel sword at the hip. The record knows him: Daeso, Gumwa’s eldest, who wanted the foundling Jumong killed, later sent Goguryeo a red crow with one head and two bodies, and died in the mud of a battle against Goguryeo in AD 22. His dress is the chronicle’s. The ring-pommel sword is the relic hall’s; iron swords with a ring at the pommel were already the Han army’s and Buyeo’s.',
		look: ['Blue from brow band to knee', 'The sword at the hip: the only armed man of his house in the hall', 'Boots, not shoes: a man who rides'],
		story: 'Eldest of seven brothers, he teaches the foundling to hold a bow and then cannot forgive him for being better at it. He counts the yard as if it were already his.',
		board: '/ch_daeso.png',
		...fig({
			build: 'heroic',
			height: 1.8,
			hair: 'topknot',
			headband: '#2f5a9a',
			inner: WHITE,
			trousers: { color: CHARCOAL, wide: 0.09 },
			robe: { color: '#2f5a9a', hem: 0.46, flare: 0.1, collar: 'right', trim: '#1f3a6a', trimW: 0.04, sleeve: 0.075 },
			belt: { kind: 'sash', color: CRIMSON, tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('hwandudaedo')]
		})
	},
	{
		id: 'galsa',
		unique: true,
		nation: 'buyeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Galsa, the second son',
		ko: '갈사왕',
		status: 'fictional',
		date: 'fl. AD 22',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 14 (King Daemusin, year 5)',
		note: 'Green from head to knee: a green hood under a green band, a short green coat, and a leather belt. The record has one line for him: after Daeso died in AD 22, a younger brother of his went off with a hundred followers to the Amnok, found a man hunting deer, and made himself king of Galsa there. The green is the chronicle’s, and so is his hood, cut for the road east.',
		look: ['Green hood, green band, green coat: the colour is the man', 'Stand him between his brothers: Deso in blue, Galsa in green'],
		story: 'The second son, who wants all three of them at one table and will not take a side. When the table breaks he takes a smaller roof to the east and puts his own name on it.',
		board: '/ch_galsa.png',
		...fig({
			height: 1.76,
			hat: { make: hood('#3f6e44', { drop: 0.24, edge: '#24452a', open: 0.85 }) },
			inner: '#cfc7a6',
			trousers: { color: '#4a4436', wide: 0.09 },
			robe: { color: '#4a8050', hem: 0.44, flare: 0.1, collar: 'right', trim: '#24452a', trimW: 0.04, sleeve: 0.085 },
			belt: { kind: 'leather', color: '#4a3424' },
			shoes: { color: '#4a3424', boot: 0.3 }
		})
	},
	{
		id: 'buyeojashin',
		unique: true,
		nation: 'buyeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Buyeo Jashin, keeper of the seals',
		ko: '부여자신',
		status: 'fictional',
		date: '1st century BC',
		size: 'Figure 1.72 m',
		where: 'The chronicle’s board',
		note: 'A clerk who files heaven: a red robe over sleeves of black, a red sash tied in a long knot, his hair in a plain topknot. On the board the black sleeves carry orange flame roundels; the hall shows them plain. He is the chronicle’s invention, and so is his office. What is recorded is that Buyeo named its great officers for animals (the horse, ox, pig and dog clans) and that it read the will of heaven in the hooves of a slaughtered ox.',
		look: ['Red over black: the only black sleeves in the Buyeo row', 'A sash knotted long at the front'],
		board: '/ch_buyeo_jashin.png',
		...fig({
			height: 1.72,
			hair: 'topknot',
			inner: '#17151a',
			trousers: { color: '#17151a', wide: 0.1 },
			robe: { color: '#b3261e', hem: 0.12, flare: 0.1, collar: 'right', trim: '#7a1612', trimW: 0.04, sleeve: 0.16, sleeveBands: ['#17151a'] },
			belt: { kind: 'sash', color: '#c8301e', tails: 2 },
			shoes: { color: BLACK },
			extras: (m, f) => tassels(m, f, ['#c8301e', '#d9aa3a'])
		})
	},
	{
		id: 'ladyye',
		unique: true,
		nation: 'buyeo',
		category: 'women',
		mount: 'mannequin',
		en: 'Lady Ye, Jumong’s first wife',
		ko: '예씨부인',
		status: 'fictional',
		date: '1st century BC',
		size: 'Figure 1.55 m',
		where: 'The chronicle’s board; Samguk Sagi 13 (King Yuri, year 1)',
		note: 'A blue jacket edged in gold, sleeves of yellow, a red skirt and a red sash, two braids and a gold ornament in the hair, a gold medallion at the breast. The record gives her only a surname and a deed: the woman of the Ye clan whom Jumong married in Buyeo and left behind pregnant; she raised Yuri, who found the half-sword his father had hidden under a pine post and came south with it to be heir. Her dress is the chronicle’s, in Buyeo’s abroad colours rather than its white.',
		look: ['Yellow sleeves out of a blue jacket', 'A gold medallion at the breast: the clan’s', 'Two braids, not a married woman’s knot: the chronicle keeps her as he left her'],
		story: 'She stays. Jumong runs south with three friends, and she stays in the house of the men who wanted him dead, and raises his son there until the boy finds the half-sword.',
		board: '/ch_lady_ye.png',
		...fig({
			woman: true,
			height: 1.55,
			hair: 'braid',
			ribbon: '#b3261e',
			inner: WHITE,
			skirt: { color: '#a8261e', hem: 0.03, flare: 0.26, pleats: 20, band: '#2f5fa0' },
			robe: { color: '#2f5fa0', hem: 0.86, flare: 0.04, collar: 'right', trim: '#c79a3a', trimW: 0.04, sleeve: 0.08, sleeveBands: ['#e0b53a'] },
			belt: { kind: 'sash', color: '#b3261e', tails: 2 },
			shoes: { color: '#a8261e', toe: true },
			extras: (m, f) => {
				const at = f.surface(1.3);
				return [...pins(m), lump(m.gold, 0.03, 0.03, 0.008, 0, 1.3, (at.cz ?? 0) + at.rz + 0.012), lump(m.garnet, 0.012, 0.012, 0.006, 0, 1.3, (at.cz ?? 0) + at.rz + 0.02)];
			}
		})
	},

	/* -------------------------------------------------- Tamla */
	{
		id: 'go-eulna',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Go Ulna, first king of Tamla',
		ko: '고을나',
		status: 'fictional',
		date: 'Legend',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Goryeosa, Treatise on Geography (Tamla county), quoting the Old Record',
		note: 'Orange over white, a red sash and a horn bow: the three divine men of Tamla are told apart by colour, and his is the orange. The legend is in the Goryeosa: three men rose out of the ground at Moheunghyeol below Mount Halla, Yang, Go and Bu, and lived by hunting, dressed in hides and eating meat, until a wooden box washed ashore with three princesses, calves, foals and the five grains. They drew lots for wives and shot arrows to divide the land. The orange is the chronicle’s; the hides of the legend are under it.',
		look: ['Orange: Go', 'A bow of horn in the left hand, for the arrows that divided the island', 'White shows at the collar and the cuffs'],
		story: 'The first of the three to climb out of the hole in the earth. He shoots first, takes the first lot, and is remembered as the eldest line, the one the island’s later kings claim.',
		board: '/ch_go_eulna.png',
		...fig({
			height: 1.8,
			hair: 'topknot',
			beard: 0.03,
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1, tie: '#6a4a2e' },
			robe: { color: '#de7a2a', hem: 0.24, flare: 0.1, collar: 'right', trim: '#f0e9d8', trimW: 0.035, sleeve: 0.1, cuff: '#f0e9d8' },
			belt: { kind: 'sash', color: '#b3261e', tails: 2 },
			shoes: { color: '#6a4a2e', boot: 0.26 },
			extras: hornBow()
		})
	},
	{
		id: 'yang-eulna',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Prince Yang of Tamla',
		ko: '양을나',
		status: 'fictional',
		date: 'Legend',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Goryeosa, Treatise on Geography (Tamla county)',
		note: 'Yellow, with sleeves of white, a red sash, a sword at the hip and a bow in hand. Yang is the first of the three named in the Goryeosa’s telling (良乙那, later written 梁), and his line held the island’s offices for a thousand years. The colours are the chronicle’s, chosen so that the three brothers can be named across a field: orange, yellow, red.',
		look: ['Yellow: Yang', 'White sleeves out of a yellow coat', 'The only one of the three with a sword as well as a bow'],
		story: 'The steady one of the three. He shoots, draws his lot, takes his princess, and builds a house that lasts.',
		board: '/ch_yang_eulna.png',
		...fig({
			height: 1.8,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1, tie: '#2b2a30' },
			robe: { color: '#d9b23a', hem: 0.24, flare: 0.1, collar: 'right', trim: '#b38a24', trimW: 0.035, sleeve: 0.1, sleeveBands: ['#efe9da'] },
			belt: { kind: 'sash', color: '#b3261e', tails: 2 },
			shoes: { color: '#2b2a30', boot: 0.3 },
			carry: [atHip('hwandudaedo')],
			extras: hornBow('#5a3a24')
		})
	},
	{
		id: 'bu-eulna',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Prince Bu of Tamla',
		ko: '부을나',
		status: 'fictional',
		date: 'Legend',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Goryeosa, Treatise on Geography (Tamla county)',
		note: 'Red, with sleeves of white and a bow: the third of the divine men of Moheunghyeol. The three holes in the ground they rose from are still shown at Samseonghyeol in Jeju City, where the three clans hold a rite every spring and autumn. The red is the chronicle’s.',
		look: ['Red: Bu', 'Stand the three together and they read as one flag: orange, yellow, red'],
		story: 'The youngest of the three, who draws the last lot and takes the land his arrow finds.',
		board: '/ch_bu_eulna.png',
		...fig({
			height: 1.78,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1, tie: '#6a4a2e' },
			robe: { color: '#b8321e', hem: 0.24, flare: 0.1, collar: 'right', trim: '#7a1e14', trimW: 0.035, sleeve: 0.1, sleeveBands: ['#efe9da'] },
			belt: { kind: 'sash', color: '#2b2a30', tails: 2 },
			shoes: { color: '#6a4a2e', boot: 0.26 },
			extras: hornBow('#8a4a2a')
		})
	},
	{
		id: 'yuridora',
		unique: true,
		nation: 'tamla',
		category: 'court',
		mount: 'mannequin',
		en: 'Yuri Dora of Tamla',
		ko: '유리도라',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 6 (King Munmu, year 2: the lord of Tamla submits, 662)',
		note: 'A big man in an orange coat over white, wide white sleeves, a white sash, his hair in a topknot and a short beard: the island’s colour carried into the courts of the peninsula. Tamla was its own small kingdom through the wars. The record says it sent tribute to Baekje, and that in 662, after Baekje fell, its lord came to Silla and submitted. The man and his coat are the chronicle’s.',
		look: ['Orange over white: Tamla’s colour, as the three founders wear it', 'A white sash where a mainland noble wears leather'],
		board: '/ch_yuri_dora.png',
		...fig({
			height: 1.76,
			hair: 'topknot',
			beard: 0.04,
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#e0822e', hem: 0.12, flare: 0.12, collar: 'right', trim: '#f3efe6', trimW: 0.05, sleeve: 0.2, sleeveBands: ['#f3efe6'] },
			belt: { kind: 'sash', color: '#f3efe6', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'tamla-shaman',
		unique: true,
		nation: 'tamla',
		category: 'faith',
		mount: 'mannequin',
		en: 'The Shaman of Tamla',
		ko: '탐라 무당 (심방)',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.56 m; hat 48 cm across',
		where: 'The chronicle’s board; the dress of the Jeju simbang in the great rite (큰굿)',
		note: 'A wide black hat, a black robe with sleeves banded orange and blue, a blue sash, and a drum at the hip. A Jeju shaman (simbang) still serves the great rite in a black hat and an official’s robe (관디), the gods’ messenger dressed as the king’s, and the drum keeps time for the songs. The hat is the same model as Bari’s, the first shaman’s, from the relic hall. The woman is the chronicle’s: the island shaman King Uija keeps at Sabi for his entertainment, who believes every sign she reads.',
		look: ['The wide black hat: from far off, a shaman', 'Orange and blue bands down black sleeves', 'The drum at her hip'],
		story: 'She reads turtle shells and piled omens as if the sky were answering, and the king who keeps her believes none of it. The queen asks in earnest.',
		board: '/ch_shaman.png',
		...fig({
			skin: '#d9b08c',
			woman: true,
			height: 1.56,
			head: { relic: 'bari-gat' },
			pose: 'rest',
			inner: WHITE,
			skirt: { color: '#1c1a20', hem: 0.03, flare: 0.3, pleats: 18 },
			robe: { color: '#1c1a20', hem: 0.3, flare: 0.12, collar: 'right', trim: '#e0702a', trimW: 0.04, sleeve: 0.13, sleeveBands: ['#1c1a20', '#e0702a', '#1c1a20', '#2a5fb0', '#1c1a20', '#e0702a'] },
			belt: { kind: 'sash', color: '#2a5fb0', tails: 2 },
			shoes: { color: '#efe7d2', toe: true },
			extras: drum
		})
	},
	{
		id: 'juho',
		nation: 'tamla',
		category: 'daily',
		mount: 'mannequin',
		en: 'Man of Juho, the island in the western sea',
		ko: '주호 사람',
		status: 'recorded',
		date: '3rd century',
		size: 'Figure 1.60 m',
		where: 'Records of the Three Kingdoms 30, Han (州胡)',
		note: 'The oldest description of the people of a great island off the western sea of Mahan, usually read as Jeju: they are rather short, speak a language unlike the Han, shave their heads like the Xianbei, and dress only in leather; they keep cattle and pigs, and come over by boat to trade. Their clothes, it says, have a top and no bottom, so that they look almost naked. The hall gives him a leather coat to the knee and leaves the legs bare, which is as far as the record goes. The identification with Jeju is the usual one but is not certain.',
		look: ['Leather, not cloth', 'A shaved head', 'No trousers: the record’s “a top and no bottom”'],
		...fig({
			skin: '#cfa27c',
			height: 1.6,
			hair: 'none',
			inner: '#8a6a48',
			robe: { color: '#7a5636', hem: 0.5, flare: 0.08, collar: 'right', trim: '#5a3e26', trimW: 0.03, sleeve: 0.065 },
			belt: { kind: 'leather', color: '#3a2a1c' },
			shoes: { color: '#6a4a2e' }
		})
	},
	{
		id: 'garot',
		nation: 'tamla',
		category: 'daily',
		mount: 'mannequin',
		en: 'Island woman in persimmon-dyed garot',
		ko: '갈옷 입은 제주 여인',
		status: 'recorded',
		date: 'Later tradition; shown for its colour',
		size: 'Figure 1.52 m',
		where: 'Jeju Folk Village Museum; the Jeju garot (갈옷) tradition',
		note: 'Garot is cotton or hemp soaked in the juice of green persimmons and dried in the sun until it turns the red-brown of the island’s soil. It sheds water and sweat, does not show dirt, and stiffens so it stands off the skin: the work dress of Jeju farmers and divers. The tradition is recorded only from the Joseon period, a thousand years after the wars. The hall stands it here because nothing else says Tamla from so far off: a short jacket and trousers of persimmon brown, a white cloth tied over the hair, and a basket on the arm.',
		look: ['Persimmon brown from shoulder to ankle', 'A white kerchief over the hair', 'Trousers, for work, not a skirt'],
		...fig({
			skin: '#d3a882',
			woman: true,
			height: 1.52,
			pose: 'rest',
			hat: { make: hood('#efe9da', { drop: 0.05, open: 0.95 }) },
			inner: '#efe9da',
			trousers: { color: '#9a5428', wide: 0.1, tie: '#6a3a1c' },
			robe: { color: '#a65c2c', hem: 0.9, flare: 0.04, collar: 'right', trim: '#8a4a22', trimW: 0.03, sleeve: 0.06 },
			belt: { kind: 'sash', color: '#8a4a22', y: 1.0 },
			shoes: { color: '#6a4a2e' },
			extras: basket
		})
	},

	/* -------------------------------------------------- the North */
	{
		id: 'malgal-chief',
		nation: 'north',
		category: 'royal',
		mount: 'mannequin',
		en: 'Malgal chief',
		ko: '말갈 추장',
		status: 'placed',
		date: '6th–7th century',
		size: 'Figure 1.66 m',
		where: 'The chronicle’s board; Book of Sui 81 and Old Book of Tang 199 (Mohe)',
		note: 'An old man in white fur: a cap of white pelt over a shaved head, a plait grey at each temple, a white fur coat over navy, a grey beard and a spear. The histories say the Mohe were seven peoples north of Goguryeo, that their men dressed in the skins of pigs and dogs and their women in cloth, and that they braided their hair. The chronicle draws them like their Khitan neighbours, the head shaved but for the temple plaits (髡髮), so the chief stands in the same cap and fur. Malgal horsemen fought in Goguryeo’s armies against the Tang, at Ansi among other places. The cut and the colours are the chronicle’s.',
		look: ['White pelt from the crown to the knee', 'The temple plaits under the fur cap, as the Khitan wear them', 'The spear is his staff'],
		board: '/ch_malgal_chief.png',
		...fig({
			build: 'stout',
			height: 1.66,
			hair: 'kun',
			hairColor: '#b4b0a8',
			beard: 0.12,
			hat: { make: furHat('#ece4d4', '#d9cfba') },
			inner: '#2a3550',
			trousers: { color: '#2a3550', wide: 0.11 },
			robe: { color: '#e6dece', hem: 0.32, flare: 0.1, collar: 'left', trim: '#f6f2ea', trimW: 0.08, sleeve: 0.1 },
			belt: { kind: 'leather', color: '#4a3020' },
			cape: { kind: 'fur', color: '#f2ede2', hem: 1.2 },
			shoes: { color: '#4a3020', boot: 0.38 },
			extras: spear()
		})
	},
	{
		id: 'malgal-warrior',
		nation: 'north',
		category: 'armour',
		mount: 'mannequin',
		en: 'Malgal warrior',
		ko: '말갈 전사',
		status: 'placed',
		date: '6th–7th century',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Book of Sui 81 (Mohe)',
		note: 'The head shaved but for a plait at each temple, iron lamellae over a pale coat, a fur collar and fur at the hem, a sash striped in red, white trousers and a long spear. The histories give the Mohe a braid; the chronicle draws them like the Khitan beside them, in the shaved head and temple locks the Liao tomb paintings show (髡髮). The rest is the chronicle’s, on the iron armour that Goguryeo’s neighbours took from Goguryeo’s smiths.',
		look: ['A shaved head and a plait at each temple: the Khitan way', 'Fur at the neck and the hem, iron between'],
		board: '/ch_malgal_warrior.png',
		...fig({
			build: 'heroic',
			skin: '#c89a72',
			height: 1.74,
			hair: 'kun',
			beard: 0.03,
			inner: '#e3dccc',
			trousers: { color: '#e3dccc', wide: 0.11 },
			robe: { color: '#d9d1c0', hem: 0.4, flare: 0.08, collar: 'left', trim: '#ece4d4', trimW: 0.07, sleeve: 0.08 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#7a2a2a', skirt: 0.62, shoulders: true },
			belt: { kind: 'sash', color: '#8a2a2a', tails: 2 },
			shoes: { color: '#3a2a1e', boot: 0.38 },
			extras: (m, f) => [...furCollar('#e8e0d0', 0.05)(m, f), ...spear({ length: 2.3 })(m, f)]
		})
	},
	{
		id: 'sushen',
		nation: 'north',
		category: 'daily',
		mount: 'mannequin',
		en: 'Sushen hunter (Yilou)',
		ko: '숙신 (읍루) 사냥꾼',
		status: 'placed',
		date: '3rd century',
		size: 'Figure 1.64 m',
		where: 'Records of the Three Kingdoms 30 (Yilou); Book of Jin 97 (Sushen)',
		note: 'A coat of pigskin with the bristles left on at the edges, the crown shaved and one long queue behind, a short bow and a spear with a head of stone. The Records of the Three Kingdoms say the Yilou kept pigs, ate their flesh and wore their skins, smeared themselves with pig fat a finger thick against the winter, and shot bows four feet long with arrows of hu wood headed with blue stone. The Sushen were famous in China for those stone arrowheads, which they sent as tribute; the Jurchen and the Manchu of later ages are counted their descendants. The shaved crown with its queue is the Jurchen custom, set back on their ancestors; the cut of the coat is the chronicle’s.',
		look: ['Pigskin, bristles out', 'A spear of stone, a bow of wood', 'The shaved crown and the long queue behind, the Jurchen’s'],
		...fig({
			build: 'stout',
			skin: '#c08a62',
			height: 1.64,
			hair: 'queue',
			beard: 0.04,
			inner: '#8a6a4a',
			trousers: { color: '#7a5a40', wide: 0.09 },
			robe: { color: '#b08a6a', hem: 0.58, flare: 0.08, collar: 'left', trim: '#4a3628', trimW: 0.06, sleeve: 0.07 },
			belt: { kind: 'leather', color: '#3a2a1e' },
			shoes: { color: '#5a4430', boot: 0.34 },
			extras: (m, f) => [...hornBow('#4a3020')(m, f), ...spear({ stone: true, side: -1, length: 1.8 })(m, f)]
		})
	},
	{
		id: 'khitan-chief',
		nation: 'north',
		category: 'royal',
		mount: 'mannequin',
		en: 'Khitan chief',
		ko: '거란 추장',
		status: 'placed',
		date: '7th century',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Old Book of Tang 199 (Khitan); Liao tomb murals',
		note: 'A tall cap of white fur, a fur collar, a coat of rust-red leather closing to the left, iron plates over the breast, a leather belt and boots. The Khitan were herders of the Liao river west of Goguryeo; their horsemen rode with the Tang against it in 645, and against the Tang in 696. Their own pictures, in the Liao tombs, are three centuries later; the cap and the coat are the chronicle’s.',
		look: ['The white fur cap', 'A coat closing to the left, the steppe way', 'Fur at the neck'],
		board: '/ch_khitan_chief.png',
		...fig({
			build: 'large',
			skin: '#c89a72',
			height: 1.76,
			beard: 0.05,
			hat: { make: furHat('#f1ebe0', '#e6dccb') },
			inner: '#5a2e1a',
			trousers: { color: '#5a2e1a', wide: 0.1 },
			robe: { color: '#8a4a2a', hem: 0.24, flare: 0.1, collar: 'left', trim: '#5a2e1a', trimW: 0.05, sleeve: 0.08 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#5a2e1a', skirt: 0.92 },
			belt: { kind: 'leather', color: '#3a2216' },
			shoes: { color: '#3a2216', boot: 0.4 },
			extras: furCollar('#efe6d4', 0.06)
		})
	},
	{
		id: 'khitan-warrior',
		nation: 'north',
		category: 'armour',
		mount: 'mannequin',
		en: 'Khitan warrior',
		ko: '거란 전사',
		status: 'placed',
		date: '7th century',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Liao tomb murals; Song and Liao histories (髡髮)',
		note: 'The head shaved but for a plait at each temple, a tawny fur over the shoulders, a red coat over trousers of dotted navy, a wide sash and a spear. The shaved head with its two temple locks is the Khitan way the later histories and the Liao tomb paintings show (髡髮); the colours are the chronicle’s.',
		look: ['Shaved but for two plaits at the temples', 'Tawny fur, red coat, dotted navy'],
		board: '/ch_khitan_warrior.png',
		...fig({
			build: 'heroic',
			skin: '#c89a72',
			height: 1.74,
			hair: 'kun',
			beard: 0.02,
			inner: '#e3d6b4',
			trousers: { color: '#26304a', dots: '#d8d2c4', wide: 0.12 },
			robe: { color: '#a82a20', hem: 0.5, flare: 0.08, collar: 'left', trim: '#6a1a14', trimW: 0.05, sleeve: 0.075 },
			belt: { kind: 'sash', color: '#d9c49a', tails: 2 },
			shoes: { color: '#3a2216', boot: 0.4 },
			extras: (m, f) => [...furCollar('#b8904a', 0.06)(m, f), ...spear({ length: 2.2 })(m, f)]
		})
	},

	/* -------------------------------------------------- monks and shamans */
	{
		id: 'wonhyo',
		unique: true,
		nation: 'silla',
		category: 'faith',
		mount: 'mannequin',
		en: 'Wonhyo',
		ko: '원효',
		status: 'fictional',
		date: '617–686',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Yusa 4 (元曉不羈, Wonhyo unbound); Samguk Sagi 46',
		note: 'A white robe with wide sleeves, a red kasaya over the left shoulder fastened with a ring, a shaven head, a knotted staff and a book of sutras. The kasaya is the monk’s outer robe, pieced from strips like paddy fields, worn over the left shoulder and under the right arm. What colour Silla’s monks wore is not recorded; red over a pale robe is the colour of the board and of the Korean order today. The man is recorded: he set out for Tang with Uisang, woke in a tomb, understood that the mind makes all things, and turned home.',
		look: ['Red across white: the kasaya over the left shoulder', 'A staff as tall as he is, a book in the other hand', 'A shaven head'],
		story: 'He fathers Seol Chong on a princess, puts off his robe, calls himself the Layman of Small Lineage, and goes among villages with a gourd, singing and dancing the teaching to people who cannot read.',
		board: '/ch_wonhyo.png',
		...fig({
			height: 1.74,
			hair: 'none',
			pose: 'rest',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#efebe2', hem: 0.07, flare: 0.14, collar: 'right', trim: '#e2dccf', trimW: 0.04, sleeve: 0.22, loose: true },
			kasaya: { color: '#b3261e' },
			shoes: { color: '#b89c60' },
			extras: (m, f) => [...staff(m, f), ...book(m, f)]
		})
	},
	{
		id: 'uisang',
		unique: true,
		nation: 'silla',
		category: 'faith',
		mount: 'mannequin',
		en: 'Uisang',
		ko: '의상',
		status: 'fictional',
		date: '625–702',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Yusa 4 (義湘傳敎); Song Gaoseng zhuan 4',
		note: 'A green robe and a kasaya of deep blue, hands joined: the scholar where Wonhyo is the wanderer. Uisang went on to Tang without his friend, studied the Flower Garland teaching under Zhiyan at Zhongnan Mountain, came home in 670 (the record says to warn Silla that Tang was about to attack it) and founded Buseoksa in 676. The green and blue are the chronicle’s, to set him apart from Wonhyo’s red.',
		look: ['Green under blue: Wonhyo’s red, turned cool', 'Hands joined: no staff, no road'],
		story: 'A Tang girl, Seonmyo, falls in love with him and, when he sails, throws herself into the sea and becomes a dragon to guard his ship.',
		board: '/ch_uisang.png',
		...fig({
			height: 1.74,
			hair: 'none',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#3f7d4e', hem: 0.07, flare: 0.14, collar: 'right', trim: '#2c5a38', trimW: 0.04, sleeve: 0.22, loose: true },
			kasaya: { color: '#2a4f8a' },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'jinheung-monk',
		unique: true,
		nation: 'silla',
		category: 'faith',
		mount: 'mannequin',
		en: 'King Jinheung as the monk Beopun',
		ko: '법운 (승려가 된 진흥왕)',
		status: 'recorded',
		date: '576',
		size: 'Figure 1.72 m',
		where: 'Samguk Sagi 4 (King Jinheung, year 37); the chronicle’s board',
		note: 'The king who built Silla, in the robe he died in. The record: he came to the throne as a child and gave his whole heart to the Buddha; at the end of his life he shaved his head, put on a monk’s robe and called himself Beopun, Dharma Cloud, and his queen became a nun. A white robe, a blue kasaya with its ring, and a long string of beads. The colours are the board’s.',
		look: ['A king with no crown: the shaven head is the point', 'Beads hanging to the belt'],
		story: 'Twenty-fourth sovereign of Silla, who took the Han River, set up the hwarang and raised his stones on the borders. He leaves the throne before he leaves the world.',
		board: '/ch_jinheung_monk.png',
		...fig({
			height: 1.72,
			hair: 'none',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#f1ede4', hem: 0.07, flare: 0.14, collar: 'right', trim: '#e2dccf', trimW: 0.04, sleeve: 0.22, loose: true },
			kasaya: { color: '#2f4f8a' },
			shoes: { color: '#b89c60' },
			extras: beads
		})
	},
	{
		id: 'dochim',
		unique: true,
		nation: 'baekje',
		category: 'faith',
		mount: 'mannequin',
		en: 'Dochim, the monk who raised Baekje again',
		ko: '도침',
		status: 'fictional',
		date: 'd. 661',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Samguk Sagi 28 (Uija) and Old Book of Tang 199 (Baekje)',
		note: 'An ochre robe, an orange-red kasaya and a long string of beads, on a big man with a shaven head: a monk who led an army. The record: after Sabi fell in 660, the monk Dochim and the general Boksin held Juryu fortress for the restoration, called themselves generals, brought Prince Pung back from Yamato, and besieged the Tang garrison; in 661 Boksin killed him and took his men. The colours are the board’s.',
		look: ['Ochre and orange: Baekje’s own colour in a monk’s cut', 'Beads in the hand that should hold a sword'],
		board: '/ch_dochim.png',
		...fig({
			height: 1.78,
			hair: 'none',
			pose: 'rest',
			inner: WHITE,
			trousers: { color: '#c9a56a', wide: 0.11 },
			robe: { color: '#c99a42', hem: 0.07, flare: 0.14, collar: 'right', trim: '#a57a2a', trimW: 0.04, sleeve: 0.2, loose: true },
			kasaya: { color: '#c8502a' },
			shoes: { color: '#6a4a2e' },
			extras: beads
		})
	},
	{
		id: 'gukmu',
		unique: true,
		nation: 'goguryeo',
		category: 'faith',
		mount: 'mannequin',
		en: 'The Gukmu, state shaman of Goguryeo',
		ko: '국무',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.58 m',
		where: 'The chronicle’s board; Samguk Sagi 13–14 (the shamans 師巫 of Yuri and Daemusin); Book of Zhou 49 (Goguryeo’s shrines)',
		note: 'White from head to foot, a white veil over the hair, sashes of red and blue, a painted fan in one hand and a bunch of bells in the other. Goguryeo’s record has shamans in it from the start: a shaman who tells Yuri why he is ill, shrines to the mother of Jumong and to the founder kept by the state. The title gukmu, the crown’s own shaman, is a Joseon word; the chronicle gives it to her. The fan and the bells are the tools of Korean shamans to this day.',
		look: ['A white veil: the only covered head among the women', 'Fan in one hand, bells in the other', 'Red and blue streamers: the colours of the rite'],
		story: 'One office for the whole crown. She keeps Jumong’s cavern and the knife Bari left to the trade, and she is not the monks’ hall.',
		board: '/ch_gukmu.png',
		...fig({
			woman: true,
			height: 1.58,
			pose: 'rest',
			hat: { make: hood('#f3efe6', { drop: 0.32, open: 0.72 }) },
			inner: WHITE,
			skirt: { color: '#f3efe6', hem: 0.03, flare: 0.32, pleats: 20 },
			robe: { color: '#f3efe6', hem: 0.5, flare: 0.12, collar: 'right', trim: '#e5ded0', trimW: 0.04, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#c8281e', tails: 2 },
			shoes: { color: '#efe7d2', toe: true },
			extras: (m, f) => [...fanAndBells(m, f), ...tassels(m, f, ['#2a5fb0', '#c8281e'])]
		})
	},

	/* -------------------------------------------------- envoys */
	{
		id: 'silla-envoy',
		nation: 'silla',
		category: 'envoys',
		mount: 'mannequin',
		en: 'Silla envoy of the Tang scroll',
		ko: '왕회도의 신라 사신',
		status: 'recorded',
		date: 'Painted 7th century; copy',
		size: 'Figure 1.70 m',
		where: 'Wanghoedo 王會圖 (Envoys at the Tang Court), attributed to Yan Liben; National Palace Museum, Taipei',
		note: 'The scroll of envoys at the Tang court sets the three Korean kingdoms side by side, and each is dressed differently. The Silla man wears his hair long and loose down the back under a small black cap, a long cream-yellow robe crossed at the breast and edged in blue-green, and wide white trousers banded at the hem. The scroll is a later copy and its painter is an attribution, but it is the nearest thing to a portrait of a Silla diplomat that exists. (There is no Sui scroll of envoys; the Tang one and the Liang one are the two that show the peninsula.)',
		look: ['Long loose hair: only Silla’s envoy wears it so', 'Cream robe, blue-green bands', 'Wide white trousers'],
		board: '/research/abroad-wanghoedo-three-envoys.jpg',
		...fig({
			height: 1.7,
			hair: 'loose',
			hat: { make: clothCap('#1c1a1e', false) },
			inner: WHITE,
			trousers: { color: '#f1ede2', wide: 0.13, tie: '#3f8f7a' },
			robe: { color: '#e6d6a4', hem: 0.3, flare: 0.1, collar: 'right', trim: '#3f8f7a', trimW: 0.05, sleeve: 0.13, cuff: '#3f8f7a' },
			belt: { kind: 'sash', color: '#3f8f7a' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'baekje-envoy',
		nation: 'baekje',
		category: 'envoys',
		mount: 'mannequin',
		en: 'Baekje envoy of the scrolls',
		ko: '왕회도·양직공도의 백제 사신',
		status: 'recorded',
		date: 'Liang scroll c. 526–539; Tang scroll 7th century',
		size: 'Figure 1.72 m',
		where: 'Liang Zhigongtu 梁職貢圖 (Song copy, National Museum of China); Wanghoedo 王會圖 (National Palace Museum, Taipei)',
		note: 'Both scrolls show him the same way, a century apart: a black cap tied under the chin, a long robe of green with red bands at the collar, cuffs and hem, red-and-white trousers and black shoes. The Liang scroll’s text beside him describes Baekje’s customs and its twenty-two dependent lands. Green with red is Baekje’s envoy as surely as cream with blue-green is Silla’s.',
		look: ['Green with red bands: the Baekje envoy', 'A black cap, not a gold one: a diplomat, not a king'],
		board: '/research/abroad-liang-baekje-envoy.jpg',
		...fig({
			height: 1.72,
			hair: 'topknot',
			hat: { make: clothCap('#17151a') },
			inner: WHITE,
			trousers: { color: '#efe9da', wide: 0.12, tie: CRIMSON },
			robe: { color: '#4f8a52', hem: 0.26, flare: 0.1, collar: 'right', trim: '#b3261e', trimW: 0.055, sleeve: 0.14, cuff: '#b3261e' },
			belt: { kind: 'sash', color: '#b3261e' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'goguryeo-envoy',
		nation: 'goguryeo',
		category: 'envoys',
		mount: 'mannequin',
		en: 'Goguryeo envoy of the scrolls',
		ko: '왕회도의 고구려 사신',
		status: 'recorded',
		date: 'Painted 7th century; copy',
		size: 'Figure 1.64 m',
		where: 'Wanghoedo 王會圖 (National Palace Museum, Taipei); Liang Zhigongtu (Song copy)',
		note: 'A tall cap with two feathers standing from it, a red robe figured with flowers and banded in black, a green lower garment banded in black, and a white beard. The feathered cap (鳥羽冠) is Goguryeo’s mark in every foreign picture of the kingdom, from the Tang scroll to the murals of Samarkand. The cap here is the relic hall’s, the same model.',
		look: ['Two feathers on the cap: Goguryeo from across a room', 'Red over green, banded in black'],
		board: '/research/abroad-wanghoedo-envoys.jpg',
		...fig({
			build: 'elder',
			height: 1.64,
			beard: 0.08,
			hairColor: '#d6d2ca',
			head: { relic: 'jougwan-plume' },
			inner: WHITE,
			trousers: { color: '#3f7a4a', wide: 0.12, tie: BLACK },
			robe: { color: '#a81b22', figure: { kind: 'brocade', color: '#d9aa3a' }, hem: 0.36, flare: 0.1, collar: 'right', trim: BLACK, trimW: 0.05, sleeve: 0.14 },
			belt: { kind: 'sash', color: BLACK },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'afrasiyab-envoy',
		nation: 'goguryeo',
		category: 'envoys',
		mount: 'mannequin',
		en: 'Envoy in the Samarkand mural',
		ko: '아프라시압 벽화의 고구려 사신',
		status: 'recorded',
		date: 'c. 660',
		size: 'Figure 1.74 m',
		where: 'Afrasiyab mural, Hall of the Ambassadors, Samarkand (Afrasiyab Museum)',
		note: 'At the right edge of the mural painted for King Varkhuman of Samarkand around 660 stand two men in ochre coats with their hands in their sleeves, feathered caps on their heads and ring-pommel swords at their belts. They are usually read as envoys of Goguryeo, come four thousand kilometres across the steppe while Tang pressed on their kingdom; some read them as Silla’s. The cap and sword are the relic hall’s.',
		look: ['Ochre coat, feathered cap, ring sword: the same three marks four thousand kilometres from home', 'Hands hidden in the sleeves, as the mural paints them'],
		board: '/research/abroad-afrasiyab-envoys.jpg',
		...fig({
			height: 1.74,
			head: { relic: 'jougwan-plume' },
			inner: WHITE,
			trousers: { color: '#b98a3a', wide: 0.1 },
			robe: { color: '#c99a42', hem: 0.36, flare: 0.08, collar: 'right', trim: '#8a5a22', trimW: 0.04, sleeve: 0.12 },
			belt: { kind: 'leather', color: '#3a2a1c' },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo')]
		})
	},
	{
		id: 'wa-envoy',
		nation: 'yamato',
		category: 'envoys',
		mount: 'mannequin',
		en: 'Wa envoy of the scrolls',
		ko: '양직공도의 왜 사신',
		status: 'recorded',
		date: 'Liang scroll c. 526–539',
		size: 'Figure 1.62 m',
		where: 'Liang Zhigongtu 梁職貢圖 (Song copy, National Museum of China); Records of the Three Kingdoms 30 (Wa)',
		note: 'Barefoot, a cloth wound round the head, a length of cloth wrapped round the body and tied, and the legs bound. The painter followed the text: the Records of the Three Kingdoms say the men of Wa go with their hair knotted and bare, tie cotton round their heads, and wear widths of cloth tied together with almost no sewing. Set him beside the Baekje envoy of the same scroll to see how far the two courts stood apart in the 520s.',
		look: ['Bare feet: the only ones in the hall', 'Cloth wound round the head, not a cap', 'A red sash on undyed cloth'],
		board: '/research/abroad-liang-wa-envoy.jpg',
		...fig({
			height: 1.62,
			hair: 'bare',
			hat: { make: headWrap('#e9e2d0') },
			inner: '#d9cfb8',
			trousers: { color: '#cfc4aa', wide: 0.075, tie: '#5a4a3a' },
			robe: { color: '#d8ccb0', hem: 0.6, flare: 0.08, collar: 'right', trim: '#c2b590', trimW: 0.03, sleeve: 0.075 },
			belt: { kind: 'sash', color: CRIMSON, tails: 2 },
			shoes: { color: '#d9d1c1' }
		})
	},
	{
		id: 'tibetan-envoy',
		unique: true,
		nation: 'abroad',
		category: 'envoys',
		mount: 'mannequin',
		en: 'The Tibetan envoy',
		ko: '토번 사신',
		status: 'fictional',
		date: '648',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Yan Liben, Emperor Taizong Receiving the Tibetan Envoy (步輦圖; Palace Museum, Beijing)',
		note: 'A cream robe with broad lapels and cuffs of blue woven with red, a belt with a pouch, boots, short hair. Yan Liben painted the Tibetan minister Gar Tongtsen before Taizong in 641, when he came to fetch Princess Wencheng for the Tsenpo Songtsen Gampo, in a robe patterned all over with roundels. The chronicle’s envoy is another man, seven years later, and his wide figured lapels are the board’s. Tibet had just been gathered into one realm, which is what he talks about.',
		look: ['Broad blue lapels on cream: from far off, not a Tang cut', 'A pouch at the belt, boots for the plateau'],
		story: 'In Chang’an in 648 he tells Chunchu, in flat sentences like a weather report, how the Tsenpo united the plateau: first the water, then the herd, then the spears.',
		board: '/ch_tibetan.png',
		...fig({
			skin: '#c89a74',
			height: 1.76,
			hair: 'bare',
			inner: '#b3261e',
			trousers: { color: '#d9cfb8', wide: 0.1 },
			robe: { color: '#ece4cf', hem: 0.16, flare: 0.12, collar: 'right', trim: '#2a4f8a', trimW: 0.09, fret: '#c8402a', sleeve: 0.16, cuff: '#2a4f8a' },
			belt: { kind: 'leather', color: '#4a3424' },
			shoes: { color: '#3a2a20', boot: 0.34 },
			extras: pouch
		})
	},
	{
		id: 'persian-envoy',
		unique: true,
		nation: 'abroad',
		category: 'envoys',
		mount: 'mannequin',
		en: 'The Persian envoy',
		ko: '파사 사신',
		status: 'fictional',
		date: '648',
		size: 'Figure 1.76 m; cap 22 cm',
		where: 'The chronicle’s board; Sasanian court dress after the reliefs of Taq-e Bostan and the silver plates of the 6th–7th centuries',
		note: 'A tall rounded cap of olive felt dotted with gold, long hair and a full beard, a yellow coat open over a purple robe, and down each front edge a red band of gold roundels. Pearl-bordered roundels are the signature of Sasanian silk, and Tang weavers copied them. Persia fell to the Arab armies between 636 and 651; the last shah’s son Peroz fled to the Tang court, and Persians lived in Chang’an for generations after. This envoy is the chronicle’s, a courtier of a court that is already gone.',
		look: ['The tall dotted cap: no one else in the hall wears one', 'Yellow, purple, red: a Sasanian palette', 'Roundels down the front edges'],
		story: 'In Chang’an in 648 he tells Chunchu that the Shahanshah is dead and the Arabs have the realm, without drama, and lets the ash do the work.',
		board: '/ch_persian.png',
		...fig({
			skin: '#d7ae8c',
			height: 1.76,
			hair: 'loose',
			beard: 0.13,
			hat: { make: feltCap('#5f6a2a', '#e3c13a') },
			inner: '#5a2a82',
			skirt: { color: '#5a2a82', top: 1.38, hem: 0.06, flare: 0.12 },
			robe: { color: '#e0b53a', hem: 0.08, flare: 0.14, collar: 'open', trim: '#b3261e', trimW: 0.075, fret: '#e3c13a', sleeve: 0.11 },
			belt: { kind: 'leather', color: '#3a2a20' },
			shoes: { color: '#8a2a1e', boot: 0.26 }
		})
	},

	/* -------------------------------------------------- the gods of waters, mountains and storms */
	{
		id: 'habek',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Habek, lord of the river',
		ko: '하백',
		status: 'fictional',
		date: 'Legend; named on a stone of 414',
		size: 'Figure 1.90 m',
		where: 'The chronicle’s board; Stele of King Gwanggaeto (414); Samguk Sagi 13',
		note: 'A big, heavy old man in the colours of river water: a robe of aquamarine, the blue-green of river water, with deeper blue at the edges, a long white beard, and no hair on top. Habek is in the oldest Korean inscription that tells a myth: the Gwanggaeto stele of 414 calls Jumong the son of heaven and of the daughter of Habek. In the Samguk Sagi he is Yuhwa’s father, who throws her out for sleeping with Haemosu. His dress is the chronicle’s.',
		look: ['Aquamarine: the river, a greener blue than his daughter’s', 'A beard to the belt, a bald crown'],
		story: 'He tests Haemosu by turning into a carp, a deer and a pheasant; Haemosu becomes an otter, a wolf and a hawk, and wins his daughter.',
		board: '/ch_habek.png',
		...fig({
			build: 'large',
			height: 1.9,
			hair: 'sides',
			hairColor: '#e8e4dc',
			beard: 0.22,
			inner: '#e4f4f3',
			trousers: { color: '#b9e2e6', wide: 0.11 },
			robe: { color: '#68c2cf', damask: true, hem: 0.07, flare: 0.14, collar: 'right', trim: '#2f86a0', trimW: 0.05, sleeve: 0.24 },
			belt: { kind: 'sash', color: '#2f86a0', tails: 2 },
			shoes: { color: '#3f8ea4', toe: true }
		})
	},
	{
		id: 'dragonking',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'The Dragon King of the East Sea',
		ko: '동해용왕',
		status: 'fictional',
		date: 'Legend',
		size: 'Figure 1.94 m',
		where: 'The chronicle’s board; Samguk Yusa 2 (King Munmu and the flute that calms the waves); the Jeju Samseung halmang song',
		note: 'A broad, heavy man, taller than any king in the hall: blue robe woven with gold dragons, an orange sash, a cape the green of deep water, a black beard and a black band on the brow with a gold bead at its centre. The Dragon King under the East Sea is everywhere in Silla’s legends: Munmu asks to be buried in the sea to become a dragon and guard the coast, and the Dragon King sends up the bamboo for the flute that calms the waves. In the Jeju song of the birth goddess he is the father of the first, failed Samsin. The dress is the chronicle’s.',
		look: ['Gold dragons on blue', 'A gold bead on a black brow band', 'A sea-green cape'],
		story: 'Father of the Dragon Lady. He lives under the eastern sea at one end of the world and does not visit the Rabbit King at the other.',
		board: '/ch_dragon_king.png',
		...fig({
			build: 'large',
			height: 1.94,
			hair: 'topknot',
			beard: 0.14,
			headband: '#17151a',
			inner: '#c9c4bc',
			trousers: { color: '#1f3f6f', wide: 0.11 },
			robe: { color: '#1f4f8f', figure: { kind: 'dragon', color: '#d9aa3a' }, hem: 0.07, flare: 0.14, collar: 'right', trim: '#d9aa3a', trimW: 0.04, sleeve: 0.24 },
			belt: { kind: 'sash', color: '#e0702a', tails: 2 },
			cape: { kind: 'cape', color: '#2f8a7a', hem: 0.18, wrap: 0.9 },
			shoes: { color: BLACK, toe: true },
			extras: browBead
		})
	},
	{
		id: 'jeonggyeon',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'Lady of the Right View, goddess of Mount Gaya',
		ko: '정견모주',
		status: 'fictional',
		date: 'Legend; recorded 1530 from a 9th-century text',
		size: 'Figure 1.62 m; crown 23 cm',
		where: 'The chronicle’s board; Sinjeung Dongguk Yeoji Seungnam 29 (Goryeong), quoting Choe Chiwon',
		note: 'The mountain goddess of Gaya in a yellow jacket edged in blue over a red skirt, with Gaya’s gold crown on her head. The gazetteer of 1530 quotes Choe Chiwon: the goddess of Mount Gaya, Jeonggyeon Moju, bore to the heavenly god Inibi-gaji two sons, the first king of Great Gaya and Suro of Geumgwan. So both Gaya founders in this hall are her children. The crown is the relic hall’s Gaya crown; her dress is the chronicle’s.',
		look: ['Gaya’s crown on a goddess: the crown of her sons’ kingdom', 'Yellow and blue over red'],
		board: '/ch_rightview.png',
		...fig({
			woman: true,
			height: 1.62,
			head: { relic: 'gaya' },
			inner: WHITE,
			skirt: { color: '#b3261e', hem: 0.03, flare: 0.3, pleats: 22, band: '#2f5fa0' },
			robe: { color: '#e6c23a', hem: 0.62, flare: 0.08, collar: 'right', trim: '#2f5fa0', trimW: 0.05, sleeve: 0.18, cuff: '#2f5fa0' },
			belt: { kind: 'sash', color: '#2f5fa0', tails: 2 },
			shoes: { color: '#b3261e', toe: true }
		})
	},
	...(
		[
			['narim', 'Narim', '나림', '#6f7a34', '#b2ba6c', 'updo', 'Eldest of the three, and the one who speaks: olive, the jacket a paler olive.'],
			['hyulle', 'Hyullé', '혈례', '#2f5fa0', '#86a8dc', 'braid', 'The quiet sister: blue, the jacket a paler blue.'],
			['golhwa', 'Golhwa', '골화', '#d9502a', '#ec9472', 'loose', 'The youngest, and the quickest: red-orange, the jacket a paler coral.']
		] as const
	).map(
		([id, en, ko, skirt, jacket, hair, line]): ExhibitSpec => ({
			id,
			unique: true,
			nation: 'myth',
			category: 'spirits',
			mount: 'mannequin',
			en: `${en}, guardian of the mountains`,
			ko,
			status: 'fictional',
			date: 'Legend; Samguk Yusa',
			size: 'Figure 1.60 m',
			where: 'The chronicle’s board; Samguk Yusa 1 (Kim Yushin)',
			note: `${line} The three guardian goddesses of Silla’s mountains, Narim, Hyeollye and Golhwa, are in the Samguk Yusa: when a Goguryeo spy named Baekseok lured the young Kim Yushin toward the border, three women gave him fruit, took him into a grove, showed themselves as the spirits who guard the kingdom, and warned him. The chronicle makes them three sisters of a steam cavern and dresses them alike, each in a short jacket of a paler shade of her skirt’s colour, so they can be told apart by colour alone.`,
			look: ['A short jacket cut close, a paler shade of the skirt', 'The colour is the name: olive Narim, blue Hyullé, red-orange Golhwa', 'The skirt lies on the hip before it falls'],
			story: 'They save Yushin from the spy, and the spy from nothing.',
			board: `/ch_${id === 'hyulle' ? 'hyullé' : id}.png`,
			...fig({
				woman: true,
				build: 'curvy',
				height: 1.6,
				hair,
				inner: WHITE,
				// cut close: the skirt lies on the hip and thigh before it falls, and the jacket is short and tight
				skirt: { color: skirt, hem: 0.03, flare: 0.25, pleats: 14, cling: 0.74 },
				robe: { color: jacket, hem: 1.04, flare: 0.02, collar: 'right', trim: skirt, trimW: 0.03, sleeve: 0.06, fit: 0.006 },
				belt: { kind: 'sash', color: skirt, y: 1.24, tails: 2 },
				shoes: { color: '#efe7d2', toe: true },
				// the three stand as one: the elder and the youngest reach in toward the quiet sister, who lifts both arms
				signature: {
					stance: id === 'narim' ? { left: hold('left', ARMS.openSide) } : id === 'golhwa' ? { right: hold('right', ARMS.openSide) } : both(ARMS.reachUp)
				}
			})
		})
	),
	{
		id: 'sulmun',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Sulmun, the grandmother who made the island',
		ko: '설문대할망',
		status: 'fictional',
		date: 'Legend; written 1771, collected 20th century',
		size: 'Figure 2.10 m: the hall’s one giant',
		where: 'The chronicle’s board; Jang Hancheol, Pyohaerok (1771); Jeju oral tradition',
		note: 'The tallest figure in the hall, and still far too small: Seolmundae Halmang carried earth in her skirt to build Jeju, and what spilled through the holes made its hundreds of small volcanoes; Mount Halla was her pillow. She is first written down in a castaway’s diary of 1771 as an old goddess of the mountain, and her stories were collected in full only in the twentieth century. White hair loose to the waist, a yellow jacket and an orange skirt, the colours of the island’s lava light at sunset. The dress is the chronicle’s. She stands with the three divine men of Tamla, for the island has two beginnings: hers, in earth carried in a skirt, and theirs, from the three holes at Samseonghyeol.',
		look: ['Two metres ten, and the stand is the same size as everyone else’s', 'A yellow jacket over an orange skirt'],
		story: 'She asks the islanders for enough cloth to make her a pair of drawers and promises a bridge to the mainland in return. They are one bolt short.',
		board: '/ch_sulmun.png',
		...fig({
			build: 'large',
			woman: true,
			height: 2.1,
			hair: 'loose',
			hairColor: '#e8e4dc',
			inner: '#f7e08a',
			skirt: { color: '#e8792a', hem: 0.03, flare: 0.34, pleats: 24, band: '#c95a18' },
			robe: { color: '#f0c43a', hem: 0.92, flare: 0.04, collar: 'right', trim: '#c95a18', trimW: 0.04, sleeve: 0.1 },
			belt: { kind: 'sash', color: '#c95a18', y: 1.26, tails: 2 },
			shoes: { color: '#c95a18', toe: true }
		})
	},
	{
		id: 'beongae',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Uré, the thunder (Three Divine Warriors)',
		ko: '우레사자',
		status: 'fictional',
		date: 'The chronicle’s',
		size: 'Figure 2.00 m',
		where: 'The chronicle’s board',
		note: 'A blue helmet with a gilt trident standing on the brow, a black beard, an open sleeveless coat of blue to the hip over white, grey plates laced on the shoulders, a dark sash, and a pale skirt below. Each of the Three Divine Warriors wears one colour over heaven’s white: a sleeveless coat (답호) worn open over a white robe, whose white sleeves, breast and skirt are the god’s ground, and his is blue. 우레사자, the thunder envoy, is an old name in the Jeju rites; that he is the lightning’s husband, always a beat behind her, and his dress are the chronicle’s.',
		look: ['A trident on the helmet, seen from far off', 'The helmet sits on the brow, clear of the eyes', 'Blue to the hip, white sleeves and white below: heaven’s white under his own colour', 'Grey plates on the shoulders alone'],
		story: 'Husband of Byurak the Lightning. He waits for her strike, as thunder waits for the flash, then takes the men on the left.',
		board: '/ch_lightning_general_armor.png',
		...fig({
			build: 'heroic',
			height: 2,
			beard: 0.08,
			hat: { make: tridentHelm() },
			inner: WHITE,
			trousers: { color: '#efe9da', wide: 0.1 },
			under: { color: '#f3efe6', hem: 0.9 },
			robe: { color: '#2f5fa8', damask: true, hem: 0.74, flare: 0.05, collar: 'open', trim: '#1f3a6a', trimW: 0.04, sleeve: 0.085, sleeveColor: '#f3efe6', cuff: '#e4ddcc' },
			skirt: { color: '#efe7d6', hem: 0.1, flare: 0.21, pleats: 14 },
			guards: { look: 'steel', cord: '#1f3a6a' },
			belt: { kind: 'sash', color: '#1c2238', tails: 2 },
			shoes: { color: BLACK, boot: 0.2 },
			pose: 'rest',
			// the flash reaches for his wife at his left shoulder: he will not strike until she is there
			signature: { stance: { left: hold('left', ARMS.reachUp) } }
		})
	},
	{
		id: 'byeorak',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Byurak, the lightning (Three Divine Warriors)',
		ko: '벼락장군',
		status: 'fictional',
		date: 'The chronicle’s',
		size: 'Figure 2.00 m',
		where: 'The chronicle’s board',
		note: 'A woman in gold, her black hair loose, a pale bolt in her hand. Byeorak is the lightning that strikes and lands; uré is the thunder that follows it. The chronicle makes them a married pair of generals. Her dress is invented: an open sleeveless coat of gold damask to the hip over a white robe, grey fur on the shoulders and a black sash over a white skirt, so she reads as lightning against her husband’s blue. Each of the Three Divine Warriors wears one colour over heaven’s white: a sleeveless coat (답호) worn open over a white robe, whose white sleeves, breast and skirt are the god’s ground, and hers is gold.',
		look: ['Gold to the hip, white sleeves and white below', 'Grey fur on the shoulders, a black sash', 'Loose black hair', 'The bolt in her right hand'],
		story: 'Wife of Uré the Thunder. She is on the right before he has finished saying so.',
		board: '/ch_thunder_marshal.png',
		...fig({
			build: 'curvy',
			woman: true,
			height: 2,
			hair: 'loose',
			pose: 'rest',
			inner: WHITE,
			skirt: { color: '#f3efe6', hem: 0.03, flare: 0.3, pleats: 18 },
			under: { color: '#f3efe6', hem: 0.9 },
			robe: { color: '#d9aa3a', damask: true, hem: 0.7, flare: 0.06, collar: 'open', trim: '#b8892a', trimW: 0.04, sleeve: 0.18, fit: 0.008, sleeveColor: '#f3efe6', cuff: '#e4ddcc' },
			belt: { kind: 'sash', color: '#17151a', tails: 2 },
			cape: { kind: 'fur', color: '#a8a49c', hem: 1.32 },
			shoes: { color: '#f3efe6', toe: true },
			extras: bolt,
			// the strike raises her bolt to meet her husband's hand
			signature: { stance: { right: hold('right', ARMS.reachUp) } }
		})
	},
	{
		id: 'hwadeok',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Hwaduk, the fire (Three Divine Warriors)',
		ko: '화덕진군',
		status: 'fictional',
		date: 'The chronicle’s; the name is old',
		size: 'Figure 2.00 m; hat 43 cm across',
		where: 'The chronicle’s board; Korean folk religion (화덕진군, the god of fire)',
		note: 'An open sleeveless coat of red to the hip over white, dark plates laced on the shoulders, a blue sash, a string of prayer beads, and a black hat whose crown is round, a low dome on a wide flat brim, never the tall cylinder of the later gat. His eyes are white. Hwadeok Jingun is an old name for the god of fire in Korean household religion, the one people pray to against burning. Making him one of the Three Divine Warriors, and a fire that will not stop where it is told, is the chronicle’s. Each of the three wears one colour over heaven’s white: a sleeveless coat (답호) worn open over a white robe, whose white sleeves, breast and skirt are the god’s ground, and his is red.',
		look: ['A black hat with a round crown, like an overturned bowl, and a red streamer', 'Red to the hip, white sleeves and white below', 'Dark plates on the shoulders, a blue sash', 'White eyes', 'Beads, which he does not use'],
		story: 'He is given one gate. He takes the storehouses and a field that was not in the order. The rank is taken back in the same breath.',
		board: '/ch_fire_warrior.png',
		...fig({
			build: 'heroic',
			eyes: '#f6f4ee',
			height: 2,
			hair: 'loose',
			hat: { make: roundGat('#141216', '#c8281e') },
			inner: WHITE,
			trousers: { color: '#efe9da', wide: 0.11 },
			skirt: { color: '#f3efe6', hem: 0.07, flare: 0.22, pleats: 14 },
			under: { color: '#f3efe6', hem: 0.9 },
			robe: { color: '#c8281e', hem: 0.7, flare: 0.06, collar: 'open', trim: '#8a1a14', trimW: 0.04, sleeve: 0.2, sleeveColor: '#f3efe6', cuff: '#e4ddcc' },
			guards: { look: 'black', cord: '#8a1a14' },
			belt: { kind: 'sash', color: '#1f2f6a', tails: 2 },
			pose: 'rest',
			shoes: { color: BLACK },
			extras: beads,
			// the fire thrust out before him, the palm flat
			signature: { stance: { right: hold('right', ARMS.thrust) } }
		})
	},

	/* -------------------------------------------------- Hwanung's three ministers */
	{
		id: 'pungbaek',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Pungbek, the wind (Three Divine Ministers)',
		ko: '풍백',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 2.00 m',
		where: 'Samguk Yusa 1, Gojoseon (the Earl of the Wind who comes down with Hwanung)',
		note: 'A lean old man in sky-grey whose long white scarf is always in the wind. The Samguk Yusa names the Earl of the Wind (風伯) first of the three who come down with Hwanung to Mount Taebek; that is all the record gives. His face and dress are the chronicle’s, made to stand beside Hwanung’s palest blue: grey over white, a white scarf, a sash of slate.',
		look: ['Sky-grey to the knee over white', 'A white scarf streaming off both shoulders'],
		story: 'He goes down first, so the mountain knows who is coming.',
		board: '/ch_wind_sage.png',
		...fig({
			build: 'elder',
			height: 2,
			hair: 'topknot',
			hairColor: '#cfcac0',
			beard: 0.12,
			inner: WHITE,
			trousers: { color: '#eef1f0', wide: 0.11 },
			robe: { color: '#9fb8b0', hem: 0.42, flare: 0.12, collar: 'right', trim: '#eef1f0', trimW: 0.045, sleeve: 0.26, loose: true },
			belt: { kind: 'sash', color: '#4c5f66', tails: 2 },
			cape: { kind: 'shawl', color: '#f4f6f4', hem: 0.5 },
			shoes: { color: '#e4eef2', toe: true },
			signature: { stance: { right: hold('right', ARMS.command) } }
		})
	},
	{
		id: 'usa',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Usa, the rain (Three Divine Ministers)',
		ko: '우사',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 2.00 m',
		where: 'Samguk Yusa 1, Gojoseon (the Master of Rain who comes down with Hwanung)',
		note: 'A woman in rain-dark blue-green over white, her hair loose, a gourd at her hip that never empties. The Samguk Yusa names the Master of Rain (雨師) among the three who come down with Hwanung; it does not say what the Master of Rain looks like. That she is a woman, and her dress, are the chronicle’s.',
		look: ['Rain-dark blue-green, white beneath', 'A gourd at the hip'],
		story: 'She decides which fields drink. Not yet, and then all at once.',
		...fig({
			woman: true,
			height: 2,
			hair: 'loose',
			inner: WHITE,
			skirt: { color: '#2f6f86', hem: 0.03, flare: 0.3, pleats: 18, band: '#eef1f0' },
			robe: { color: '#3f7f9a', hem: 0.86, flare: 0.05, collar: 'right', trim: '#eef1f0', trimW: 0.04, sleeve: 0.16, cuff: '#eef1f0' },
			belt: { kind: 'sash', color: '#eef1f0', y: 1.22, tails: 2 },
			shoes: { color: '#eef1f0', toe: true },
			extras: gourd,
			signature: { stance: { left: hold('left', ARMS.openSide) } }
		})
	},
	{
		id: 'unsa',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Unsa, the clouds (Three Divine Ministers)',
		ko: '운사',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 2.00 m',
		where: 'Samguk Yusa 1, Gojoseon (the Master of Clouds who comes down with Hwanung)',
		note: 'A broad, slow old man in white under a cloud-grey cape, a long white beard and a staff of pale wood. The Samguk Yusa names the Master of Clouds (雲師) among the three who come down with Hwanung. His look is the chronicle’s: the clouds of Hanul are his, so he is dressed as one.',
		look: ['White under cloud-grey', 'A long white beard and a pale staff'],
		story: 'He carries the others. Hanul is cloud, and he never says so.',
		...fig({
			build: 'large',
			height: 2,
			hair: 'topknot',
			hairColor: '#ece8e0',
			beard: 0.24,
			inner: WHITE,
			trousers: { color: '#f1f2f0', wide: 0.12 },
			robe: { color: '#f3f3f0', hem: 0.08, flare: 0.16, collar: 'right', trim: '#c9ced6', trimW: 0.05, sleeve: 0.27 },
			belt: { kind: 'sash', color: '#b8bec8', tails: 2 },
			cape: { kind: 'cape', color: '#d6d9e0', hem: 0.6, wrap: 1.1 },
			shoes: { color: '#e8e8e4', toe: true },
			extras: staff
		})
	},

	/* -------------------------------------------------- heaven */
	{
		id: 'rabbitking',
		unique: true,
		nation: 'myth',
		category: 'spirits',
		mount: 'mannequin',
		en: 'The Rabbit King of the western heaven',
		ko: '서천토왕',
		status: 'fictional',
		date: 'The chronicle’s',
		size: 'Figure 1.86 m',
		where: 'The chronicle’s board',
		note: 'A large old man in an orange robe stitched with clouds, a fur over the shoulders, a small pointed blue hat and a long white beard, with a red rabbit at his feet. The rabbit in the moon pounding the elixir is old across East Asia; the Rabbit King who keeps a palace in the western heaven and fathers the Sky Princess is the chronicle’s own.',
		look: ['A small blue peaked hat over a white beard', 'Orange cloud robe', 'The red rabbit'],
		story: 'Father of the Sky Princess. Every morning he brushes the clouds off the palace steps.',
		board: '/ch_rabbit_king.png',
		...fig({
			build: 'large',
			height: 1.86,
			hair: 'bare',
			hairColor: '#ece8e0',
			beard: 0.24,
			hat: { make: peakedHat('#2a4f9a', '#d9aa3a') },
			inner: '#f3efe6',
			trousers: { color: '#e0782a', wide: 0.12 },
			robe: { color: '#e0782a', figure: { kind: 'brocade', color: '#f2b07a' }, hem: 0.05, flare: 0.18, collar: 'right', trim: '#b85a1c', trimW: 0.05, sleeve: 0.26, loose: true },
			cape: { kind: 'fur', color: '#b88a5a' },
			shoes: { color: '#2a4f9a', toe: true },
			extras: rabbit
		})
	},
	{
		id: 'chongmyeong',
		unique: true,
		nation: 'myth',
		category: 'founders',
		realm: 'gods',
		mount: 'mannequin',
		en: 'Lady of Wisdom, mother of the twins',
		ko: '총명부인',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.56 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri (Jeju)',
		note: 'All in white, her hair loose, a basket on her arm: a poor woman of the world below, before anyone is a god. In the Jeju creation song the Heaven–Earth King comes down, stays some nights with her, and leaves her two gourd seeds and a comb broken in half; her sons Daebyul and Sobyul grow up and climb the gourd vines to find him. Her dress is the chronicle’s.',
		look: ['Plain white, no band of colour', 'A basket on the arm'],
		story: 'She borrows rice from the rich man Sumyung Jangja to feed the king of heaven, and he gives her rice mixed with sand.',
		board: '/ch_lady_wisdom.png',
		...fig({
			woman: true,
			height: 1.56,
			hair: 'loose',
			pose: 'rest',
			inner: WHITE,
			skirt: { color: '#ece7da', hem: 0.03, flare: 0.28, pleats: 18 },
			robe: { color: '#f3efe6', hem: 0.6, flare: 0.08, collar: 'right', trim: '#e5ded0', trimW: 0.03, sleeve: 0.12 },
			belt: { kind: 'sash', color: '#e5ded0' },
			shoes: { color: '#efe7d2', toe: true },
			extras: basket
		})
	},
	{
		id: 'sumyung',
		unique: true,
		nation: 'myth',
		category: 'founders',
		realm: 'spirits',
		mount: 'mannequin',
		en: 'Sumyung Jangja, the rich man who defied heaven',
		ko: '수명장자',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.68 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri (Jeju)',
		note: 'Long grey hair and a beard to the belt, a robe of wine-red silk and a gold collar, the rich man’s, under an open coat of dun khaki. In the Jeju creation song he is the richest man in the world and says there is no one above him; he lends rice with sand in it and feeds his guests’ horses on nothing. The Heaven–Earth King comes down to punish him and sets the iron band on his head, which tightens until he begs; the band is on the king in the row of Heaven. His dress is the chronicle’s.',
		look: ['Grey hair loose: no topknot, no cap, no master', 'A coat the colour of dry earth'],
		story: 'He tells the king of heaven to his face that he fears nothing, and puts the iron band on a rock when it starts to squeeze.',
		board: '/ch_sumyung.png',
		...fig({
			build: 'stout',
			height: 1.68,
			hair: 'loose',
			hairColor: '#8e9690',
			beard: 0.3,
			inner: '#d9aa3a',
			skirt: { color: '#8a2f3a', top: 1.38, hem: 0.05, flare: 0.12 },
			robe: { color: '#a8986a', hem: 0.08, flare: 0.14, collar: 'open', trim: '#8a7a50', trimW: 0.05, sleeve: 0.2 },
			shoes: { color: '#6a5a3a' }
		})
	},

	/* -------------------------------------------------- the dead and the flower field */
	{
		id: 'haewonmek',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Haewonmek, messenger of death',
		ko: '해원맥',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.78 m; hat 50 cm across',
		where: 'The chronicle’s board; the songs of the three messengers (삼차사) in the rites for the dead',
		note: 'The black hat, the black coat, the blue sash, and a black cloth wound over the nose and mouth so that only the eyes show. Haewonmaek is one of the three messengers of death named in the Korean rites, with Lee Deokchun and Kangrim. The hat is the same relic as Kangrim’s, and the coat is the same cut; the sash tells them apart, blue for Haewonmek, vermilion for Kangrim, and so does the face: Kangrim’s eyes are bound, Haewonmek’s mouth. He is the younger and the broader of the two. As with Kangrim, the black-hatted image is modern.',
		look: ['A black cloth over the nose and mouth: only the eyes show', 'Black hat, black coat, blue sash', 'Stand him by Kangrim: one hides his eyes, the other his mouth'],
		board: '/ch_haewonmek.png',
		...fig({
			mask: { kind: 'mouth', color: '#0e0d10' },
			build: 'heroic',
			skin: '#ddd3cd',
			height: 1.78,
			hair: 'sides',
			head: { relic: 'reaper-gat' },
			inner: '#efe9da',
			trousers: { color: '#17151a', wide: 0.105 },
			robe: { color: '#141318', hem: 0.12, flare: 0.1, collar: 'right', trim: '#141318', trimW: 0.04, sleeve: 0.19 },
			belt: { kind: 'sash', color: '#2a5fb0', tails: 2 },
			shoes: { color: BLACK },
			carry: [atHip('myeonggwang-sword', 1.1)],
			// the second messenger's hand held out beside his partner's
			signature: { stance: { left: hold('left', ARMS.forward) } }
		})
	},
	{
		id: 'taripa',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Taripa, the grandmother who strips the dead',
		ko: '탈의파',
		status: 'fictional',
		date: 'Medieval Buddhist lore',
		size: 'Figure 1.40 m',
		where: 'The chronicle’s board; the Sutra of the Ten Kings (十王經)',
		note: 'A bent old woman in black with a dark kerchief edged in red. In the Sutra of the Ten Kings, composed in China and read across East Asia, an old woman waits at the river the dead must cross and takes their clothes, and an old man hangs them on a tree whose branches bend with the weight of their sins. The chronicle keeps both in its land of the dead. Her dress is the chronicle’s.',
		look: ['A kerchief over grey hair, a line of red at its edge', 'The smallest figure in the hall'],
		board: '/ch_taripa.png',
		...fig({
			build: 'elder',
			skin: '#d8cdc4',
			woman: true,
			height: 1.4,
			hair: 'bare',
			hairColor: '#9a968e',
			pose: 'rest',
			hat: { make: hood('#2b2a30', { drop: 0.2, edge: '#a81b22', open: 0.8 }) },
			inner: '#2b2a30',
			skirt: { color: '#1c1a20', hem: 0.03, flare: 0.24, pleats: 16 },
			robe: { color: '#1c1a20', hem: 0.6, flare: 0.08, collar: 'right', trim: '#2b2a30', trimW: 0.03, sleeve: 0.1 },
			belt: { kind: 'sash', color: '#a81b22' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'hyuniong',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Hyuniong, the grandfather who weighs the clothes',
		ko: '현의옹',
		status: 'fictional',
		date: 'Medieval Buddhist lore',
		size: 'Figure 1.50 m',
		where: 'The chronicle’s board; the Sutra of the Ten Kings (十王經)',
		note: 'Taripa’s partner at the river: an old man in black with a cloth over his head and a grey beard. He hangs each soul’s clothes on the branch of a tree and reads its sins in how far the branch bends. His dress is the chronicle’s.',
		look: ['A head cloth and a grey beard', 'Black, like the woman beside him'],
		board: '/ch_hyuniong.png',
		...fig({
			build: 'elder',
			skin: '#d6cabf',
			height: 1.5,
			hair: 'bare',
			hairColor: '#9a968e',
			beard: 0.16,
			pose: 'rest',
			hat: { make: hood('#3a3640', { drop: 0.14, open: 0.85 }) },
			inner: '#3a3640',
			trousers: { color: '#1c1a20', wide: 0.1 },
			robe: { color: '#1c1a20', hem: 0.1, flare: 0.1, collar: 'right', trim: '#3a3640', trimW: 0.03, sleeve: 0.12 },
			belt: { kind: 'sash', color: '#3a3640' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'gusamsin',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Gusamsin, goddess of death and return',
		ko: '구삼승할망 (저승할망)',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; Samseung halmang bonpuri (Jeju)',
		note: 'A white braid down the back, a dark robe figured in red. In the Jeju song of the birth goddess, the Dragon King’s daughter is given the office of bringing children first, puts a child in a woman and cannot bring it out; she is replaced by Samsin and becomes the goddess who takes children, the old Samsin of the dead. The chronicle makes her the most beautiful of the gods of the dead: a black dress tied high under the breast and cut close over the hips, and a short robe of black and red slung from one shoulder, the other shoulder and arm bare. Her white hair and red-on-dark silk are the reverse of Samsin’s.',
		look: ['White braid, dark robe: Samsin turned inside out', 'Red figures in the black', 'One shoulder bare; the dress tied high and cut close to the knee', 'Green eyes'],
		story: 'Before the flower contest she is the Dragon Lady with a black braid. She loses, and her braid goes white.',
		board: '/ch_gusamsin.png',
		...fig({
			build: 'curvy',
			skin: '#e3d8d2',
			eyes: '#4a9a5a',
			woman: true,
			height: 1.66,
			hair: 'braid',
			hairColor: '#ece8e0',
			ribbon: '#a81b22',
			inner: '#a81b22',
			skirt: { color: '#1c1a20', top: 1.34, hem: 0.03, flare: 0.24, pleats: 14, cling: 0.6, band: '#a81b22' },
			robe: { color: '#1c1a20', figure: { kind: 'brocade', color: '#a81b22' }, hem: 0.86, flare: 0.03, collar: 'right', trim: '#a81b22', trimW: 0.04, sleeve: 0.12, fit: 0.004, slung: true },
			pose: 'rest',
			belt: { kind: 'sash', color: '#a81b22', y: 1.0, tails: 2 },
			shoes: { color: BLACK, toe: true },
			extras: (m) => [...pins(m)]
		})
	},
	{
		id: 'mujangsung',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Mujangsung, keeper of the spring',
		ko: '무장승',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 2.50 m',
		where: 'The chronicle’s board; the Bari-gongju song',
		note: 'Black headband with a long black ribbon, a black robe whose one sleeve is green, a green sash, beads, and a glaive with a blue tassel. In the Bari song he is the keeper of the water of life at the edge of the western heaven, for whom Bari draws water, cuts wood and keeps the fire nine years, and to whom she bears seven sons before he lets her take the water. His left arm is drawn out of its sleeve and bare; on the board a tiger is tattooed down it. His dress is the chronicle’s.',
		look: ['Black, the one sleeve and the sash green, the left arm bare', 'The glaive and its blue tassel', 'Tallest of the dead'],
		story: 'He has been waiting at the gate longer than anyone remembers, and he waits nine more years for her.',
		board: '/ch_mujangsung.png',
		...fig({
			build: 'heroic',
			skin: '#d9cfc8',
			eyes: '#f8f8f4',
			height: 2.5,
			hair: 'loose',
			headband: '#17151a',
			pose: 'rest',
			inner: '#17151a',
			trousers: { color: '#17151a', wide: 0.1 },
			robe: { color: '#17151a', hem: 0.12, flare: 0.12, collar: 'right', trim: '#2b2a30', trimW: 0.04, sleeve: 0.1, bare: 'left', sleeveColor: '#2f7a46' },
			belt: { kind: 'sash', color: '#2f7a46', tails: 2 },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [...glaive('#2a5fb0')(m, f), ...beads(m, f)]
		})
	},
	{
		id: 'hallakgungi',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Hallakgungi, warden of the Western Flower Field',
		ko: '할락궁이',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.26 m',
		where: 'The chronicle’s board; Igong bonpuri (Jeju)',
		note: 'A boy in a green jacket and white trousers with a sprig of flowers. In the Jeju song of the flower field, Hallakgungi is the son of Sara, the field’s warden, and of a mother sold into slavery and killed by her master; he goes to the Western Flower Field, brings her back to life with its flowers, and destroys the master’s house with the flowers of death. He becomes the field’s warden. His dress is the chronicle’s: always young.',
		look: ['A boy’s height', 'Green jacket, white trousers: the colours of the field', 'Flowers in the hand: the ones that raise the dead'],
		story: 'The youngest god in the hall, and perhaps the strongest: resurrection and extinction grow in the same rows.',
		board: '/ch_gardener.png',
		...fig({
			build: 'child',
			height: 1.26,
			eyeCut: 'fox',
			hair: 'braid',
			ribbon: '#c8281e',
			pose: 'rest',
			inner: WHITE,
			trousers: { color: '#f3efe6', wide: 0.1, tie: '#4f8a4a' },
			robe: { color: '#4f8a4a', hem: 0.86, flare: 0.04, collar: 'right', trim: '#f3efe6', trimW: 0.03, sleeve: 0.065 },
			belt: { kind: 'sash', color: '#e0b53a', y: 1.04, tails: 2 },
			shoes: { color: '#efe7d2', toe: true },
			extras: flowers
		})
	},
	{
		id: 'saradoryeong',
		unique: true,
		nation: 'myth',
		category: 'underworld',
		mount: 'mannequin',
		en: 'Sara, the old warden of the flowers',
		ko: '사라도령',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.62 m',
		where: 'The chronicle’s board; Igong bonpuri (Jeju)',
		note: 'A robe of blue-green turquoise over white, a basket of flowers on the arm: the warden who kept the Western Flower Field before his son. In the song he leaves his pregnant wife on the road to take up the office and gives her a token to pass to the child. His dress is the chronicle’s, the father’s turquoise beside the son’s green.',
		look: ['Turquoise over white', 'The basket of the field’s flowers'],
		story: 'Retired, exact, unhurried, finished with the ledger. He is the father, not an older look of the boy.',
		board: '/ch_sara.png',
		...fig({
			build: 'elder',
			height: 1.62,
			hair: 'topknot',
			beard: 0.05,
			pose: 'rest',
			inner: WHITE,
			trousers: { color: '#efe9da', wide: 0.11 },
			robe: { color: '#1f9a96', hem: 0.1, flare: 0.12, collar: 'right', trim: '#f3efe6', trimW: 0.04, sleeve: 0.16 },
			belt: { kind: 'sash', color: '#14605e', tails: 2 },
			shoes: { color: BLACK },
			extras: basket
		})
	},
	/* ---------------- the chronicle's people, added: Chunchu's house and its neighbours, the founders of the Seok and the Kim */
	{
		id: 'jinpyung',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Jinpyung',
		ko: '진평왕',
		status: 'fictional',
		date: '568–632; r. 579–632',
		size: 'Figure 1.76 m; crown 32.5 cm',
		where: 'The chronicle’s board; Samguk Sagi 4 (Jinpyeong, fifty-three years on the throne, father of Deokman)',
		note: 'Red over red: a robe of scarlet silk with gold scrolls, a brocade panel down the front and a dark belt, the sleeves lined in blue. The gold crown is the hall’s Silla crown, the one his daughters wear after him. The longest reign in Silla, and the last king of Sacred Bone with a son of none: his crown goes to two women.',
		look: ['Gold scrolls over the whole scarlet robe', 'The blue showing at the cuffs', 'A thick black moustache under the crown'],
		story: 'Father of Sunduk and Chunmyung, uncle of Jinduk. He dies in 632 without a son and leaves Silla to his eldest daughter.',
		board: '/ch_jinpyung.png',
		...fig({
			build: 'stout',
			height: 1.76,
			beard: 0.02,
			head: { relic: 'silla' },
			inner: WHITE,
			trousers: { color: '#7a1a1c', wide: 0.11 },
			robe: { color: '#b4231f', figure: { kind: 'brocade', color: '#d9a43a' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#c8962e', trimW: 0.06, cuff: '#5f7fae', sleeve: 0.29 },
			belt: { kind: 'leather', color: '#3a2a20' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'jinduk',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'Queen Jinduk',
		ko: '진덕여왕',
		status: 'fictional',
		date: '600–654; r. 647–654',
		size: 'Figure 1.70 m; crown 32.5 cm',
		where: 'The chronicle’s board; Samguk Sagi 5 (Jindeok weaves the Taipingsong in brocade for Gaozong, 650)',
		note: 'Crimson silk worked all over with gold dragons, blue brocade on the shoulders, a white inner skirt and the gold crown. The queen the chronicle calls the one who held the seat: in her reign Silla takes up Tang court dress, and she weaves an ode for the emperor in silk with her own hands.',
		look: ['Gold dragons over the crimson', 'Blue brocade over the shoulders', 'Long black hair loose down the back under the crown'],
		story: 'Sunduk’s cousin, queen in 647 after Bidam’s revolt. Seven years on the throne with Chunchu and Yushin beside her.',
		board: '/ch_jinduk.png',
		...fig({
			woman: true,
			height: 1.7,
			hair: 'loose',
			head: { relic: 'silla' },
			inner: WHITE,
			skirt: { color: '#f0e9dc', hem: 0.03, flare: 0.28 },
			robe: { color: '#b2201f', figure: { kind: 'dragon', color: '#d9a43a' }, hem: 0.08, flare: 0.16, collar: 'right', trim: '#c8962e', trimW: 0.05, sleeve: 0.3, yoke: '#24427e' },
			belt: { kind: 'sash', color: '#b2201f' },
			shoes: { color: CRIMSON, toe: true }
		})
	},
	{
		id: 'chunmyung',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Princess Chunmyung',
		ko: '천명공주',
		status: 'fictional',
		date: '585–653',
		size: 'Figure 1.56 m',
		where: 'The chronicle’s board; Samguk Yusa 1 (Cheonmyeong, Jinpyeong’s daughter, wife of Yongsu and mother of Chunchu)',
		note: 'A raspberry robe hung open over mauve silk and a long mauve skirt, silver coming in the black hair, dressed high with gold. The chronicle keeps her in one colour her whole life: the purple of Chunchu’s mother, never Sunduk’s crimson.',
		look: ['The open raspberry over-robe falls to the floor behind', 'Gold set in the dressed hair, and grey in it', 'A wax tablet tucked in the sleeve'],
		story: 'Sunduk’s younger sister, who married the madman of Surabol. Her son is king a year after she dies.',
		board: '/ch_chunmyung.png',
		...fig({
			woman: true,
			build: 'slight',
			height: 1.56,
			hair: 'updo',
			hairColor: '#4a4746',
			inner: '#6a2a4a',
			skirt: { color: '#b9727a', top: 1.3, hem: 0.03, flare: 0.26, pleats: 18 },
			robe: { color: '#9e2350', hem: 0.05, flare: 0.16, collar: 'open', trim: '#7a1a3c', trimW: 0.04, sleeve: 0.3 },
			belt: { kind: 'sash', color: '#7a4a3a' },
			shoes: { color: '#9e2350', toe: true },
			extras: (m) => pins(m)
		})
	},
	{
		id: 'yongsu',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Kim Yongsu',
		ko: '김용수',
		status: 'fictional',
		date: '579–653',
		size: 'Figure 1.70 m',
		where: 'The chronicle’s board; Samguk Sagi 5 and Samguk Yusa 1 (Yongsu or Yongchun, son of King Jinji, father of Chunchu)',
		note: 'A sleeveless coat of cream silk, gold scrolled on its panels, over a blue robe and a blue sash: the dress of the man the city called mad as a youth and made Chief Architect when he was old. White hair in a crooked topknot with one strand standing straight up out of it, on him from the first episode to the last.',
		look: ['The one strand standing up out of the topknot', 'Blue sleeves out of a cream coat that has none', 'No cap and no rank colour'],
		story: 'Son of a deposed king, who talks to ghosts and builds the great pagoda. Chunmyung’s husband and Chunchu’s father; he dies in 653, the year before his son is king.',
		board: '/ch_yongsu.png',
		...fig({
			build: 'elder',
			height: 1.7,
			hair: 'topknot',
			hairColor: '#d6d3cc',
			strand: true,
			inner: '#2f6fb6',
			trousers: { color: '#2f6fb6', wide: 0.11 },
			robe: { color: '#e9e3d4', figure: { kind: 'brocade', color: '#d2b56a' }, hem: 0.1, flare: 0.12, collar: 'right', trim: '#2f6fb6', trimW: 0.04, sleeve: 0.2, sleeveColor: '#2f6fb6' },
			belt: { kind: 'sash', color: '#2f6fb6', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'gotaso',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Gotaso',
		ko: '고타소',
		status: 'fictional',
		date: '627–642',
		size: 'Figure 1.50 m',
		where: 'The chronicle’s board; Samguk Sagi 5 and 41 (Chunchu’s daughter, killed with her husband Pumseok at Daeya, 642)',
		note: 'A white jacket with a blue collar, a red sash ribbon and a pink skirt, a gilt butterfly pin in her hair: a girl of fifteen dressed as the daughter of a house in Surabol. She made a gold butterfly with her own hands; it is not on the stand.',
		look: ['The blue collar and cuffs on the white jacket', 'The red ribbon tied at the breast', 'A gilt pin in the hair, wings out'],
		story: 'Chunchu and Munhee’s eldest daughter, married to Pumsuk and sent with him to Daeya. When Baekje takes the fortress in 642 she dies there, and her father swears to take Baekje.',
		board: '/ch_gotaso.png',
		...fig({
			woman: true,
			build: 'youth',
			height: 1.5,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#e8798c', top: 1.2, hem: 0.03, flare: 0.3, pleats: 20 },
			robe: { color: '#f3efe6', hem: 0.98, flare: 0.04, collar: 'right', trim: '#2f7fd0', trimW: 0.045, cuff: '#2f7fd0', sleeve: 0.14 },
			shoes: { color: '#e8798c', toe: true },
			extras: (m, f) => [...bow(m, f, '#c21f26', 1.24), ...pins(m)]
		})
	},
	{
		id: 'pumsuk',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Kim Pumsuk',
		ko: '김품석',
		status: 'fictional',
		date: '621–642',
		size: 'Figure 1.70 m; sword 85 cm',
		where: 'The chronicle’s board; Samguk Sagi 5 and 47 (Pumseok, Lord of Daeya, Chunchu’s son-in-law)',
		note: 'Ice-blue silk belted in brown, dark inner sleeves and wrapped forearms, a crescent-moon headband: a hwarang of True Bone given a border fortress for his blood. The ring-pommel sword at his hip was never drawn until the last night.',
		look: ['The crescent moon on the headband', 'Dark under-sleeves out of the short blue sleeves', 'A parade sword never blooded'],
		story: 'Gotaso’s husband and Lord of Daeya. In 642 Baekje takes the fortress; he kills his wife and himself.',
		board: '/ch_pumsuk.png',
		...fig({
			build: 'youth',
			height: 1.7,
			hair: 'topknot',
			headband: '#2f6fb6',
			crescent: '#f2efe6',
			hat: { make: hwarangCap('#2f6fb6') },
			inner: '#2b2a30',
			trousers: { color: '#7fb4e0', wide: 0.1 },
			robe: { color: '#7fb4e0', hem: 0.3, flare: 0.08, collar: 'right', trim: '#6aa0cf', sleeve: 0.1, sleeveColor: '#2b2a30' },
			belt: { kind: 'sash', color: '#6a4a34', tails: 2 },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'jukji',
		unique: true,
		nation: 'silla',
		category: 'hwarang',
		mount: 'mannequin',
		en: 'Kim Jukji',
		ko: '김죽지',
		status: 'fictional',
		date: 'b. 620',
		size: 'Figure 1.76 m; jougwan 40 cm',
		where: 'The chronicle’s board; Samguk Yusa 2 (Jukjirang, the hwarang of the song); Samguk Sagi 5 (Jukji, general and later premier)',
		note: 'Coral-red silk over a dark-green robe and a long dark-green skirt, a green crescent-moon headband with a gold crescent at the brow, and the jougwan with two barred feathers. The hwarang the songs remember, before he is premier in a Tang hat.',
		look: ['Two barred pheasant feathers on the jougwan', 'The gold crescent at the brow', 'Long hair loose past the shoulders'],
		story: 'A hwarang of the royal Kim who fights beside Yushin, then serves four kings as general and as premier.',
		board: '/ch_jukji.png',
		...fig({
			height: 1.76,
			hair: 'loose',
			headband: '#1f5a46',
			crescent: 'gold',
			hat: { make: hwarangCap('#1f5a46') },
			inner: '#1f5a46',
			under: { color: '#1f5a46', hem: 0.04 },
			trousers: { color: '#1f5a46', wide: 0.11 },
			robe: { color: '#d4566a', hem: 0.38, flare: 0.08, collar: 'right', trim: '#1f5a46', trimW: 0.04, sleeve: 0.14, sleeveColor: '#24302a' },
			belt: { kind: 'sash', color: '#1f5a46' },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'alchun',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Alchun',
		ko: '알천',
		status: 'fictional',
		date: 'b. 596',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Samguk Sagi 5 (Alcheon, Sangdaedeung, who refused the throne in 654 and named Chunchu)',
		note: 'Teal silk over a rust-red robe, a dark sash, and a dark band tied round the greying hair: the councillor’s dress, no cap. The chronicle gives him a red scar at the left temple, a tiger-catcher’s.',
		look: ['Teal over rust red, the colours of no faction', 'The dark headband over grey hair', 'A thin goatee'],
		story: 'Bidam and Yushin’s yard-mate, the one who stood in the middle. Offered the throne in 654, he gives it to Chunchu.',
		board: '/ch_alchun.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'topknot',
			hairColor: '#6e6c6a',
			beard: 0.03,
			headband: '#26303a',
			inner: '#9a3a32',
			trousers: { color: '#7a2e28', wide: 0.11 },
			robe: { color: '#1e7f8c', hem: 0.1, flare: 0.14, collar: 'open', trim: '#18666f', trimW: 0.04, sleeve: 0.28 },
			under: { color: '#9a3a32', hem: 0.08 },
			belt: { kind: 'sash', color: '#22201f', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'kingmu',
		unique: true,
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Mu',
		ko: '무왕',
		status: 'fictional',
		date: '561–641; r. 600–641',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Samguk Sagi 27 (Mu, who built Mireuksa); Samguk Yusa 2 (Seodong and Princess Seonhwa)',
		note: 'Crimson court robe over a cream inner collar, a dark sash and nothing on his head but a high topknot: the old king grinning at a gate he means to take. He rode at the front against Silla for forty years, and built the greatest temple of the age at Iksan.',
		look: ['A bare topknot, no crown', 'The cream collar standing inside the crimson', 'A smiling moustache and a short pointed beard'],
		story: 'Euija’s father. Forty-one years on the throne, most of them at war with Silla; in the Seodong song he wins a Silla princess by a children’s rhyme.',
		board: '/ch_mu.png',
		...fig({
			build: 'heroic',
			height: 1.78,
			hair: 'topknot',
			hairColor: '#7a7774',
			beard: 0.06,
			inner: '#ece3cc',
			trousers: { color: '#5a1418', wide: 0.11 },
			robe: { color: '#a8211f', hem: 0.08, flare: 0.14, collar: 'right', trim: '#ece3cc', trimW: 0.05, sleeve: 0.3 },
			belt: { kind: 'sash', color: '#4a2a22', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'namseng',
		unique: true,
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Yeon Namseng',
		ko: '연남생',
		status: 'fictional',
		date: '634–679',
		size: 'Figure 1.80 m; sword 90 cm',
		where: 'The chronicle’s board; Samguk Sagi 49; his epitaph (Luoyang, 679)',
		note: 'Grey steel lamellae laced in red, a red scarf knotted at the throat and a red sash: his father’s colours, and one ring-pommel sword where his father wore five. A tight high bun and two short strands at the temples.',
		look: ['The red scarf knot at the throat', 'One sword, never five', 'Two short strands loose at the temples'],
		story: 'Gesomun’s eldest and heir. Shut out of Pyongyang by his brothers in 666, he goes over to Tang and leads its armies home.',
		yaw: 0.4,
		board: '/ch_yeon_namseng.png',
		...fig({
			build: 'heroic',
			height: 1.8,
			hair: 'topknot',
			beard: 0.025,
			inner: '#a8191f',
			trousers: { color: '#8d1217', wide: 0.11 },
			robe: { color: '#8d1217', hem: 0.36, flare: 0.07, collar: 'right', trim: '#6a1014', sleeve: 0.08 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#a8191f', skirt: 0.52, shoulders: true, officer: true, arms: true },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [atHip('hwandudaedo', 1.14)]
		})
	},
	{
		id: 'talhae',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Suk Talhae',
		ko: '석탈해',
		status: 'fictional',
		date: 'Trad. r. 57–80',
		size: 'Figure 1.76 m; crown 32.5 cm',
		where: 'The chronicle’s board; Samguk Sagi 1 and Samguk Yusa 1 (Talhae, from Dapana, the chest at Ajinpo, the whetstones and charcoal)',
		note: 'Purple over magenta, a white collar, gold-patterned panels down the front and the Silla gold crown, and a black patch over the right eye. The con man from beyond the sea who became the fourth king of Silla and never stopped enjoying the joke. The eye is the chronicle’s; the chest, the magpie and the smith-craft are the histories’.',
		look: ['The patch over the right eye', 'Purple over-robe, magenta beneath, gold panels at the front', 'Hair tied low under the crown, a short goatee'],
		story: 'Set adrift in a chest, raised by Grandma Ajin, taught the fire at Suro’s forges. He tricks Hogong out of his house, marries Namhae’s daughter and takes the throne in 57. The founder of the Seok, the third royal house.',
		tie: 'silla',
		board: '/ch_talhae_king.png',
		...fig({
			height: 1.76,
			beard: 0.025,
			head: { relic: 'silla' },
			mask: { kind: 'patch', color: '#0e0d10' },
			inner: '#f3efe6',
			under: { color: '#b22a5c', hem: 0.05 },
			trousers: { color: '#7a1a3c', wide: 0.11 },
			robe: { color: '#4a2a7a', hem: 0.06, flare: 0.16, collar: 'open', trim: '#e3c4a0', trimW: 0.07, fret: '#c8962e', sleeve: 0.3 },
			belt: { kind: 'sash', color: '#b22a5c' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'alji',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Kim Alji',
		ko: '김알지',
		status: 'fictional',
		date: 'Trad. found 65 CE',
		size: 'Figure 1.02 m',
		where: 'The chronicle’s description; Samguk Sagi 1 and Samguk Yusa 1 (the gold box in the Sirim wood, the white rooster, Gyerim)',
		note: 'A small boy wrapped in white silk edged with gold thread, as he came out of the gold box under the white rooster: the smallest figure in the hall. From him come the Kim of Gyeongju, and so Sunduk, Chunchu and every king of Silla after.',
		look: ['White silk with a thin gold edge, nothing else', 'A tiny tuft of hair on top'],
		story: 'Found by Talhae’s men in a gold box in the Sirim wood in Talhae’s ninth year. Talhae raises him as a son; his name means child, and his house is named for the gold.',
		tie: 'silla',
		...fig({
			build: 'child',
			height: 1.02,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.09 },
			robe: { color: '#f4f0e6', hem: 0.08, flare: 0.1, collar: 'right', trim: '#d9b45a', trimW: 0.02, sleeve: 0.14 },
			belt: { kind: 'sash', color: '#efe9da' },
			shoes: { color: '#efe9da' }
		})
	}
];


/** Who stands first among their neighbours in a row: the story's present (the wars of the 640s to 660s), then its flashbacks, then the gods by realm, each list the most important first. Types follow. */
const NOW = [
	// Silla: the king's house, the queen and her rebel, then the generals, father beside son
	'chunchu', 'munhee', 'munmu', 'sunduk', 'jinduk', 'yongsu', 'chunmyung', 'gotaso', 'bidam', 'alchun', 'yushin', 'seohyeon', 'gwanchang', 'sona', 'pumsuk', 'jukji',
	'gesomun', 'namseng', 'bojang', 'yeongnyu', 'gyebek', 'euija',
	'taizong', 'gaozong', 'wu-zetian', 'xue-rengui',
	// Taizong's Four Dragons (645), then Gaozong's Four Beasts (661); Xue Rengui, named White Tiger after Pang, stands before them
	'qibiheli', 'ashinasheer', 'lishiji', 'zhangsunwuji', 'pangxiaotai', 'sudingfang', 'lishiji-beast', 'liurengui',
	'saimei', 'tenji', 'kotoku', 'takutsu', 'abe', 'hayato-chief', 'hayato-spear', 'emishi',
	'wonhyo', 'uisang', 'dochim', 'gukmu', 'yuridora', 'taizong-mian', 'tibetan-envoy', 'persian-envoy'
];
const THEN = ['jinpyung', 'kingmu', 'gwanggeto', 'gunchogo', 'momal', 'mishil', 'jinheung-monk', 'sadaham', 'ulbul', 'muryuk', 'haeburu', 'geumwa', 'daeso', 'galsa', 'buyeojashin', 'ladyye',
	// the North, each people together
	'malgal-chief', 'malgal-warrior', 'sushen', 'khitan-chief', 'khitan-warrior'
];
const MYTH = [
	// the Dead: the two who rule it and its messengers; Bari; the death grandmother and the river of the dead; then, in a corner of their own, the Western Flower Field
	'daebyul', 'yumla', 'kangrim', 'haewonmek',
	'bari',
	'gusamsin',
	'taripa', 'hyuniong',
	'mujangsung', 'hallakgungi', 'saradoryeong',
	// the Living: the little star and the rich man he outlived; the river god and his three daughters; the three mountain goddesses; the sea kings; Gaya's mountain goddess
	'sobyul', 'sumyung',
	'habek', 'yuhwa', 'hwahye', 'wihye',
	'narim', 'hyulle', 'golhwa',
	'dragonking', 'rabbitking',
	'jeonggyeon',
	// the Founders, in the order of their kingdoms, and the grandmother of Tamla with its three men
	'dangun', 'jumong', 'sosuno', 'utae', 'biryu', 'onjo', 'hyukgose', 'alyoung', 'talhae', 'alji', 'suro', 'heo', 'go-eulna', 'yang-eulna', 'bu-eulna', 'sulmun',
	// Heaven: the Heaven–Earth King, his wife and his three warriors; Hwanung, the bear woman and his three ministers; Haemosu and Gaya's sky god; the grandmother of births; the wind sage
	'chunjiwang', 'chongmyeong', 'byeorak', 'beongae', 'hwadeok', 'hwanung', 'ungnyeo', 'pungbaek', 'usa', 'unsa', 'haemosu', 'ibiga', 'samsin'
];
for (const ex of EXHIBITS) {
	const at = [NOW, THEN, MYTH].map((list) => list.indexOf(ex.id));
	if (at[0] >= 0) ex.rank = at[0];
	else if (at[1] >= 0) ex.rank = 200 + at[1];
	else if (at[2] >= 0) ex.rank = 400 + at[2];
}

/** A corner of its row: the Western Flower Field stands apart from the rest of the Dead. */
const CORNERS: Record<string, string> = { mujangsung: 'flower field', hallakgungi: 'flower field', saradoryeong: 'flower field' };
/** The nation a god of the living world is bound to, drawn as a border on the stand: the Buyeo of Habek and his daughters, the Silla of its mountains and its sea, the Gaya of its mountain. */
const TIES: Record<string, Nation> = {
	habek: 'buyeo',
	yuhwa: 'buyeo',
	hwahye: 'buyeo',
	wihye: 'buyeo',
	narim: 'silla',
	hyulle: 'silla',
	golhwa: 'silla',
	dragonking: 'silla',
	jeonggyeon: 'gaya'
};
/** Hard to place under any one kingdom: the peoples of the far west, Old Joseon, and the Samarkand envoys whom the scholars give to Goguryeo or to Silla. */
const OTHER = ['afrasiyab-envoy', 'joseon-man', 'tibetan-envoy', 'persian-envoy'];
/**
 * The houses of the hall's people. Under the nation sort a family stands together in its row, where
 * its first member would stand, with its name on the floor before it. The royal clans are named as
 * the wiki names them; a house is a mother or father and their own.
 */
const FAMILIES: Record<string, { en: string; ko: string; in?: string }> = {
	// Silla's royal Kim: Gaya's Kim line and Mishil's house are parts of it
	'gyeongju-kim': { en: 'Surabol Kim', ko: '경주 김씨' },
	'gaya-kim': { en: 'Gaya Kim', ko: '금관 김씨', in: 'gyeongju-kim' },
	mishil: { en: 'Mishil’s House', ko: '미실 일가', in: 'gyeongju-kim' },
	park: { en: 'Park', ko: '박씨' },
	seok: { en: 'Seok', ko: '석씨' },
	// Haemosu's house: the Go of Goguryeo are a part of it, and Baekje's Buyeo a part of the Go; Gumwa's Buyeo are Haemosu's by his other son
	haemosu: { en: 'House of Haemosu', ko: '해모수 일가' },
	geumwa: { en: 'House of Geumwa', ko: '금와 일가', in: 'haemosu' },
	go: { en: 'Go', ko: '고씨', in: 'haemosu' },
	buyeo: { en: 'Buyeo', ko: '부여씨', in: 'go' },
	yeon: { en: 'Yeon', ko: '연씨' },
	li: { en: 'House of Li', ko: '당 황실' },
	yamato: { en: 'Yamato House', ko: '왜 왕실' },
	dangun: { en: 'House of Dangun', ko: '단군 일가' },
	'three-clans': { en: 'The Three Clans', ko: '삼성' }
};
/** Under the sort by clan, kindred houses stand side by side: the founders' houses, then the royal houses of Goguryeo, Silla's three surnames in the order they reigned, Tamla, and last the houses abroad. */
const CLAN_ORDER = ['dangun', 'haemosu', 'yeon', 'park', 'seok', 'gyeongju-kim', 'three-clans', 'li', 'yamato'];
const FAMILY_OF: Record<string, string> = {
	// Silla's royal Kim, from the boy in the gold box to Munmu; Pumsuk and Jukji are of the same blood
	alji: 'gyeongju-kim', jinpyung: 'gyeongju-kim', sunduk: 'gyeongju-kim', jinduk: 'gyeongju-kim', chunmyung: 'gyeongju-kim', yongsu: 'gyeongju-kim',
	chunchu: 'gyeongju-kim', munmu: 'gyeongju-kim', gotaso: 'gyeongju-kim', pumsuk: 'gyeongju-kim', jukji: 'gyeongju-kim',
	// the Kim of Gaya, Suro's line: Muryuk, his son Seohyeon, and Seohyeon's children Yushin and Munhee
	suro: 'gaya-kim', heo: 'gaya-kim', muryuk: 'gaya-kim', seohyeon: 'gaya-kim', yushin: 'gaya-kim', munhee: 'gaya-kim',
	mishil: 'mishil', bidam: 'mishil', 'bidam-hwarang': 'mishil',
	// the hwarang years of the same men, in the hwarang's own row
	'yushin-hwarang': 'gaya-kim', 'chunchu-hwarang': 'gyeongju-kim',
	hyukgose: 'park', alyoung: 'park', momal: 'park',
	talhae: 'seok',
	kingmu: 'buyeo', euija: 'buyeo', gunchogo: 'buyeo',
	yeongnyu: 'go', bojang: 'go', gwanggeto: 'go',
	gesomun: 'yeon', namseng: 'yeon', soryu: 'yeon',
	geumwa: 'geumwa', daeso: 'geumwa', galsa: 'geumwa',
	taizong: 'li', 'taizong-mian': 'li', gaozong: 'li', 'wu-zetian': 'li',
	saimei: 'yamato', tenji: 'yamato', kotoku: 'yamato',
	// Haemosu's house: his own, his wife's father's, and Haeburu's line down to Utae and Biryu; Jumong and Sosuno are the Go, Onjo the Buyeo
	haemosu: 'haemosu', haewonmek: 'haemosu', habek: 'haemosu', yuhwa: 'haemosu', hwahye: 'haemosu', wihye: 'haemosu', haeburu: 'haemosu', utae: 'haemosu', biryu: 'haemosu',
	jumong: 'go', sosuno: 'go', ladyye: 'go', ulbul: 'go', onjo: 'buyeo',
	ungnyeo: 'dangun', dangun: 'dangun',
	'go-eulna': 'three-clans', 'yang-eulna': 'three-clans', 'bu-eulna': 'three-clans',
};
/** Silla stands in two rows; these stand in the other one than their dress would put them, so a family keeps to one row: Munhee beside her brother, Momal with the hwarang. */
const SILLA_ROW: Record<string, string> = { munhee: 'armour', momal: 'daily' };
for (const ex of EXHIBITS) {
	if (CORNERS[ex.id]) ex.group = CORNERS[ex.id];
	if (TIES[ex.id]) ex.tie = TIES[ex.id];
	if (OTHER.includes(ex.id)) ex.realm = 'other';
	if (SILLA_ROW[ex.id]) ex.realm = SILLA_ROW[ex.id];
	if (FAMILY_OF[ex.id]) ex.family = FAMILY_OF[ex.id];
}

const ATTIRE: HallSpec = {
	id: 'attire',
	// a royal hall seen from inside: red posts, painted frieze, crimson silk (scripts/blender/hall-setting.py --style attire)
	setting: '/models/halls/hall-attire.glb',
	exhibits: EXHIBITS,
	categories: {
		royal: { en: 'Thrones', ko: '왕과 여왕', sign: { en: 'Thrones', ko: '왕' } },
		founders: { en: 'Founders & the First Age', ko: '시조와 첫 세상', sign: { en: 'Founders', ko: '건국' } },
		gods: { en: 'The Sky', ko: '하늘', sign: { en: 'Sky', ko: '하늘' } },
		spirits: { en: 'The Living World', ko: '이승', sign: { en: 'The Living', ko: '이승' } },
		underworld: { en: 'The Dead & the Flower Field', ko: '저승과 서천꽃밭', sign: { en: 'The Dead', ko: '저승' } },
		faith: { en: 'Monks & Shamans', ko: '승려와 무당', sign: { en: 'Faith', ko: '승려·무당' } },
		court: { en: 'Court & Rank', ko: '관인과 귀족', sign: { en: 'Court', ko: '조정' } },
		women: { en: 'Women’s Dress', ko: '여인의 옷', sign: { en: 'Women', ko: '여인' } },
		hwarang: { en: 'Hwarang', ko: '화랑', sign: { en: 'Hwarang', ko: '화랑' } },
		daily: { en: 'Daily Dress', ko: '평민', sign: { en: 'Daily', ko: '평민' } },
		armour: { en: 'Armour', ko: '갑옷', sign: { en: 'Armour', ko: '갑옷' } },
		envoys: { en: 'Envoys', ko: '사신', sign: { en: 'Envoys', ko: '사신' } }
	},
	families: FAMILIES,
	clanOrder: CLAN_ORDER,
	nationRows: [
		{ nations: ['silla'], categories: ['royal', 'court', 'women'], en: 'Silla', ko: '신라' },
		{ nations: ['silla'], categories: ['hwarang'], en: 'Hwarang', ko: '화랑' },
		{ nations: ['silla'], categories: ['daily', 'armour', 'faith', 'envoys'], en: 'Silla', ko: '신라' },
		{ nations: ['baekje'], en: 'Baekje', ko: '백제' },
		{ nations: ['goguryeo'], en: 'Goguryeo', ko: '고구려' },
		{ nations: ['buyeo', 'tamla', 'gaya'], en: 'Buyeo · Tamla · Gaya', ko: '부여·탐라·가야' },
		{ nations: ['north'], en: 'The North', ko: '북방' },
		{ nations: ['tang'], en: 'Tang', ko: '당' },
		{ nations: ['yamato'], en: 'Wa', ko: '왜' },
		{ nations: ['goguryeo', 'joseon', 'abroad'], categories: ['other'], en: 'Other', ko: '기타' },
		// the realms of the myths, lowest first: the dead in black, the living in every colour, the founders, heaven in white
		{ nations: ['myth'], categories: ['underworld'], en: 'The Dead', ko: '저승' },
		{ nations: ['myth'], categories: ['spirits'], en: 'The Living', ko: '이승' },
		{ nations: ['myth'], categories: ['founders'], en: 'Founders', ko: '건국' },
		{ nations: ['myth'], categories: ['gods'], en: 'Sky', ko: '하늘' }
	],
	kindRows: [
		{ en: 'Thrones', ko: '왕', unique: true, categories: ['royal'] },
		{ en: 'Founders', ko: '건국', unique: true, categories: ['founders'] },
		{ en: 'The Dead', ko: '저승', unique: true, categories: ['underworld'] },
		{ en: 'The Living', ko: '이승', unique: true, categories: ['spirits'] },
		{ en: 'Sky', ko: '하늘', unique: true, categories: ['gods'] },
		{ en: 'Faith · Envoys', ko: '승려·사신', unique: true, categories: ['faith', 'envoys'] },
		{ en: 'Hwarang', ko: '화랑', unique: true, categories: ['hwarang'] },
		{ en: 'Court · Daily', ko: '조정·평민', unique: true, categories: ['court', 'women', 'daily'] },
		{ en: 'Armour', ko: '갑옷', unique: true, categories: ['armour'] },
		{ en: 'Types · Court', ko: '유형·조정', unique: false, categories: ['royal', 'court', 'women'] },
		{ en: 'Types · Daily', ko: '유형·평민', unique: false, categories: ['hwarang', 'daily', 'armour'] },
		{ en: 'Types · Envoys', ko: '유형·사신', unique: false, categories: ['envoys', 'faith'] }
	],
	genderRows: [
		{ en: 'Women · Sky', ko: '여·하늘', gender: 'f', categories: ['royal', 'founders', 'gods'] },
		{ en: 'Women · Myth', ko: '여·이승·저승', gender: 'f', categories: ['spirits', 'underworld'] },
		{ en: 'Women · Court', ko: '여·조정', gender: 'f', categories: ['court', 'women', 'daily', 'faith', 'armour', 'envoys'] },
		{ en: 'Men · Thrones', ko: '남·왕', gender: 'm', categories: ['royal'] },
		{ en: 'Men · Sky', ko: '남·건국·하늘', gender: 'm', categories: ['founders', 'gods'] },
		{ en: 'Men · Myth', ko: '남·이승·저승', gender: 'm', categories: ['spirits', 'underworld'] },
		{ en: 'Men · Faith', ko: '남·승려·사신', gender: 'm', categories: ['faith', 'envoys'] },
		{ en: 'Men · Court', ko: '남·조정', gender: 'm', categories: ['court', 'women'] },
		{ en: 'Men · Hwarang', ko: '남·화랑', gender: 'm', categories: ['hwarang', 'daily'] },
		{ en: 'Men · Armour', ko: '남·갑옷', gender: 'm', categories: ['armour'] }
	],
	wears: { site: 'crowns', find: (id) => relic(id) },
	marks: { unique: { en: 'Character', ko: '인물', seal: '人' }, common: { en: 'Type', ko: '복식 유형' } },
	// a house of dress: four figures on white plinths before the doors, a queen, a hwarang, an armoured rider's man and a lady
	grounds: (o) => {
		forecourt(o);
		const picks: ExhibitSpec[] = [];
		for (const cat of ['royal', 'hwarang', 'armour', 'women']) {
			const e = o.exhibits.find((x) => x.category === cat && x.unique && !picks.includes(x)) ?? o.exhibits.find((x) => x.category === cat && !picks.includes(x));
			if (e) picks.push(e);
		}
		const xs = [-7.6, -4.2, 4.2, 7.6];
		picks.forEach((e, i) => {
			const x = xs[i];
			const z = o.foot.z1 + 4.2;
			plinth(o, x, z, 1.3, 0.6);
			const f = e.make(o.mats);
			f.scale.multiplyScalar(e.scale ?? 1);
			f.rotation.y = x < 0 ? 0.25 : -0.25;
			o.group.add(seat(f, x, 0.68, z));
		});
	},
	// the characters-only filter already sets the named people apart, so the hall has no sort for it
	sorts: ['category', 'nation', 'gender'],
	start: { sort: 'nation', only: true },
	pitch: 2.2,
	step: 0.36,
	width: 17.6,
	board: { pos: [0, 9.2, 13.6], target: [0, 2.5, -9.4], fov: 50 }
};

/**
 * What one of the hall's figures wears, by its id: colours, cut, head piece and what it carries. The
 * games dress their own moving bodies from this, so a character looks the same in the hall and in play.
 */
/**
 * Hannim, the Lord of Heaven. Not in the hall: he is shown very little, and only where the
 * story puts him (at the centre of Hanul on the 3D cosmos). `castKit` still finds him.
 */
const HANNIM: ExhibitSpec = {
	id: 'hwanin',
	unique: true,
	nation: 'myth',
	category: 'gods',
	mount: 'mannequin',
	en: 'Hannim, the Lord of Heaven',
	ko: '한님',
	status: 'fictional',
	date: 'Before all',
	size: 'Figure 1.80 m',
	where: 'The chronicle’s board; Samguk Yusa 1 (Hwanin, the Lord of Heaven, Hwanung’s father); the Korean name of God, 하나님',
	note: 'The plainest figure in the hall: an old man in undyed white hemp, grey hair drawn back and a white beard, no crown, no colour and nothing carried. The Samguk Yusa calls Hwanung’s father Hwanin, the Lord of Heaven; the chronicle calls him Hannim, the name Korean Christians would give to God. Every other god in the hall is told by what he wears. He is told by having nothing to wear but white.',
	look: ['Undyed white hemp, nothing else', 'No crown: the only king in the hall without one'],
	story: 'His son asks to go down and better the lives of men. He says no, and then yes.',
	board: '/ch_hwanin.png',
	...fig({
		height: 1.8,
		hair: 'topknot',
		hairColor: '#8c8a86',
		beard: 0.11,
		inner: WHITE,
		trousers: { color: '#efeadf', wide: 0.11 },
		robe: { color: '#f2eee4', hem: 0.06, flare: 0.14, collar: 'right', trim: '#e6e0d2', trimW: 0.05, sleeve: 0.27 },
		belt: { kind: 'sash', color: '#e6e0d2', tails: 2 },
		shoes: { color: '#f2eee4', toe: true }
	})
};

export function castKit(id: string): { kit: Kit; spec: ExhibitSpec } | null {
	const spec = id === HANNIM.id ? HANNIM : EXHIBITS.find((e) => e.id === id);
	const kit = spec ? KITS.get(spec.make) : undefined;
	return spec && kit ? { kit, spec } : null;
}

/** Every figure in the hall of dress, in hall order. */
export function castIds(): string[] {
	return EXHIBITS.map((e) => e.id);
}

export function buildAttire(opts: BuildOptions): SiteBuild {
	// the wiki's groups and each profile's kin, read when the hall is built: the sorts by group and by clan stand on them
	const ids = EXHIBITS.map((e) => e.id);
	return buildHall({ ...ATTIRE, casts: castGroups(ids), kin: castKin(ids) }, opts);
}

/** The hall's pieces by name, for the stage's search: no model is made. */
export const exhibitNames = (): HallEntry[] => hallNames(ATTIRE);
