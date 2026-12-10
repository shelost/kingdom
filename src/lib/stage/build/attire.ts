import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { silkMaterial, stripGeo } from './relicSurface';
import { armPath, armTube, asCut, band, drape, fuse, grow, loft, lump, type ArmPath, type R2, type Sec } from './attireShape';
import { PEOPLE_DRAWN, STYLE, faceMeshes, skinMaterial, type EyeType } from './bodyFace';
import { bodyPosed, bodyShape, ellipseAt, reliefAt, skinTexture, type ArmAim, type BodyShape, type Build, type BuildName, type FaceType, type People, type PosedBody, type Relief } from './attireBody';
import { blow, comb, hairCap, hairMaterials, knot, rope, tress, type Hairline } from './attireHair';
import { banded, brocade, cached, cloth, dotted, dragonRobe, fourOrnaments, fret, fur, horses, lamella, leather, patched, striped, twelveOrnaments, type PlateLook } from './attireCloth';
import { beastHead, faceRelief, faceSheet, frame, mailMetal } from './attireBeast';
import { Mail, neckGuard, onArm, onRing, plateCuirass, shoulderGuard, splintGuard, standPlate, strapPlate } from './attireArmor';
import { Forge, plate, rod, stamp, turned } from './helmKit';

/**
 * Dress and armour at true size on a museum mannequin (metres; the figure faces +Z and stands on y = 0).
 *
 * The form is a modelled human body (`attireBody.ts`): a real head and face, hands and feet, posed and
 * reshaped to the build of the person who wears the clothes, then measured. Everything worn is cut from
 * those measures in layers, inside out: trousers or a skirt, a robe with its collar band and sleeves,
 * armour laced in overlapping rows, a belt, and at last the head piece. When all of it is made,
 * `fitToBody` lets out whatever would pass through the body. If the body files cannot be loaded the
 * figure falls back to a lofted linen form in adult proportions, seven and a half heads tall.
 * Cloth below the hip and every hanging end moves in the hall's wind.
 */

/* ------------------------------------------------------------------ the form */

/** Heights on a 1.72 m figure. */
export const Y = { ankle: 0.085, knee: 0.49, crotch: 0.8, hip: 0.9, waist: 1.08, chest: 1.27, shoulder: 1.405, neck: 1.465, chin: 1.49, head: 1.605, top: 1.72 };
const H0 = 1.72;
/** Upper arm and forearm, shoulder joint to elbow to wrist. */
const UPPER = 0.3;
const FORE = 0.255;
const HAND = 0.18;

/** A table of rows `[key, ...values]` read smoothly at `x` (Catmull-Rom through the rows). */
function profile(rows: number[][], x: number): number[] {
	return profileInto(rows, x, [], false);
}

/** True when a table's keys run one way only, so its row can be found by halving (`profileInto`). */
function monotone(rows: number[][]): boolean {
	const asc = rows[0][0] < rows[rows.length - 1][0];
	for (let i = 0; i + 1 < rows.length; i++) if (asc ? rows[i][0] > rows[i + 1][0] : rows[i][0] < rows[i + 1][0]) return false;
	return true;
}

/**
 * `profile`, written into `out` (which is returned) instead of a new array. `halve` finds the row by
 * halving instead of walking from the top, which lands on the same row when the keys run one way
 * (`monotone`): fitting cloth to a body reads its tables once for every point of every garment.
 */
function profileInto(rows: number[][], x: number, out: number[], halve: boolean): number[] {
	const asc = rows[0][0] < rows[rows.length - 1][0];
	const n = rows.length;
	let i = 0;
	if (halve) {
		let hi = Math.max(0, n - 2);
		while (i < hi) {
			const mid = (i + hi) >> 1;
			if (asc ? x > rows[mid + 1][0] : x < rows[mid + 1][0]) i = mid + 1;
			else hi = mid;
		}
	} else while (i < n - 2 && (asc ? x > rows[i + 1][0] : x < rows[i + 1][0])) i++;
	const p1 = rows[i];
	const p2 = rows[i + 1];
	const p0 = rows[Math.max(0, i - 1)];
	const p3 = rows[Math.min(n - 1, i + 2)];
	const k = THREE.MathUtils.clamp((x - p1[0]) / (p2[0] - p1[0]), 0, 1);
	out.length = Math.max(0, p1.length - 1);
	for (let c = 1; c < p1.length; c++) {
		const v = 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * k + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * k * k + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * k * k * k);
		// never overshoot past both neighbours
		out[c - 1] = THREE.MathUtils.clamp(v, Math.min(p1[c], p2[c]) - 0.004, Math.max(p1[c], p2[c]) + 0.004);
	}
	return out;
}

/** Trunk sections `[height, half-width, half-depth, centre z]`: the spine's curve is in the last column. */
const MAN: number[][] = [
	[1.475, 0.056, 0.058, -0.02],
	[1.455, 0.085, 0.066, -0.02],
	[1.44, 0.125, 0.078, -0.018],
	[1.42, 0.158, 0.092, -0.016],
	[1.39, 0.174, 0.104, -0.012],
	[1.33, 0.171, 0.114, -0.006],
	[1.27, 0.165, 0.118, -0.002],
	[1.18, 0.15, 0.11, 0.002],
	[1.08, 0.137, 0.098, 0.004],
	[0.99, 0.15, 0.106, 0],
	[0.9, 0.166, 0.116, -0.008],
	[0.82, 0.164, 0.112, -0.008],
	[0.5, 0.15, 0.09, -0.004],
	[0.09, 0.13, 0.07, 0]
];
/** Narrower shoulders, a bust, a higher and smaller waist, wider hips. */
const WOMAN: number[][] = [
	[1.475, 0.05, 0.052, -0.018],
	[1.455, 0.074, 0.06, -0.018],
	[1.44, 0.108, 0.07, -0.016],
	[1.42, 0.14, 0.082, -0.014],
	[1.39, 0.155, 0.094, -0.01],
	[1.33, 0.15, 0.108, 0],
	[1.27, 0.146, 0.119, 0.008],
	[1.2, 0.132, 0.1, 0.004],
	[1.1, 0.117, 0.087, 0.002],
	[1.0, 0.142, 0.1, -0.004],
	[0.9, 0.168, 0.118, -0.01],
	[0.82, 0.166, 0.114, -0.01],
	[0.5, 0.15, 0.09, -0.004],
	[0.09, 0.13, 0.07, 0]
];

/** The head from the chin up: `[height above the chin, half-width, half-depth, centre z]`. Widest above the ears, the jaw drawn in and forward. */
const HEAD: number[][] = [
	[0, 0.02, 0.016, 0.052],
	[0.007, 0.033, 0.03, 0.047],
	[0.024, 0.049, 0.05, 0.032],
	[0.05, 0.061, 0.071, 0.014],
	[0.085, 0.067, 0.084, 0.004],
	[0.12, 0.072, 0.092, 0],
	[0.155, 0.076, 0.097, -0.004],
	[0.19, 0.072, 0.093, -0.006],
	[0.213, 0.057, 0.075, -0.008],
	[0.226, 0.032, 0.043, -0.008],
	[0.23, 0.004, 0.005, -0.008]
];

/** A leg: `[height, half-width, half-depth, centre z]`. Thigh, knee, the calf set back, ankle. */
const LEG: number[][] = [
	[0.87, 0.086, 0.094, -0.006],
	[0.74, 0.083, 0.09, -0.004],
	[0.6, 0.068, 0.074, 0],
	[0.5, 0.055, 0.06, 0.003],
	[0.44, 0.051, 0.055, -0.004],
	[0.34, 0.056, 0.062, -0.016],
	[0.2, 0.042, 0.046, -0.012],
	[0.1, 0.034, 0.04, -0.006],
	[0.05, 0.036, 0.046, 0]
];
const LEG_X = 0.09;

/** An arm's radius from shoulder (0) to wrist (1): deltoid, biceps, elbow, the swell of the forearm, wrist. */
const ARM: number[][] = [
	[0, 0.05],
	[0.14, 0.047],
	[0.34, 0.043],
	[0.52, 0.036],
	[0.64, 0.04],
	[0.8, 0.034],
	[1, 0.026]
];

/** Half-width of a coat over the shoulders on a 1.72 m man: from the neck, over the point of the shoulder, down to the armpit. */
const SHOULDER: number[][] = [
	[1.478, 0.07],
	[1.468, 0.118],
	[1.46, 0.172],
	[1.45, 0.212],
	[1.435, 0.243],
	[1.415, 0.262],
	[1.395, 0.268],
	[1.37, 0.252],
	[1.35, 0.214],
	[1.325, 0.17],
	[1.3, 0.12]
];

/* ------------------------------------------------------------------ the outfit */

export type RobeSpec = {
	color: string;
	/** Height of the hem above the floor. */
	hem: number;
	/** How far the skirt of the robe stands out at the hem, metres. */
	flare?: number;
	/** Which way it closes: `right` is the left panel over the right (우임), `left` its mirror (좌임), `round` the Tang round collar (단령), `open` worn open down the front (대금). */
	collar: 'right' | 'left' | 'round' | 'open';
	/** Colour of the band at collar, cuffs and hem (襈). */
	trim?: string;
	trimW?: number;
	/** Cuffs in a colour of their own. */
	cuff?: string;
	/** A key-fret woven into the hem band, in this colour. */
	fret?: string;
	/** Sleeve: half-depth of the cuff opening, and its length as a multiple of the arm. */
	sleeve: number;
	sleeveLen?: number;
	/** Bands of colour down the sleeve in place of the robe's own cloth (색동). */
	sleeveBands?: string[];
	/** Sleeves in a cloth of their own: the under-robe's, where the coat over it has none (답호), or one sleeve dyed apart. */
	sleeveColor?: string;
	damask?: boolean;
	/** A woven, dyed or embroidered figure in place of plain cloth. */
	figure?: { kind: 'dots' | 'brocade' | 'horses' | 'dragon'; color: string } | { kind: 'twelve' };
	/** A band of another colour over the shoulders. */
	yoke?: string;
	/** Loose, with no belt drawn in at the waist. */
	loose?: boolean;
	/** Ease over the body, metres: less than the usual 16 mm for a robe cut close to the figure. */
	fit?: number;
	/** Slung from the left shoulder across the breast and under the right arm, the right shoulder, breast and arm left bare. */
	slung?: boolean;
	/** One arm out of its sleeve and bare: the wearer's `left` or `right`. */
	bare?: 'left' | 'right';
};

export type ArmorSpec = {
	/** `lamellar` is the laced coat of small plates (찰갑), `plate` the riveted cuirass of Gaya (판갑), `mingguang` Tang's bright-light armour. */
	kind: 'lamellar' | 'plate' | 'mingguang';
	look?: PlateLook;
	/** Lacing cord and cloth edging. */
	cord: string;
	/** Hem of the armour skirt above the floor. */
	skirt: number;
	/** How far the skirt stands off the hips at its hem. */
	bell?: number;
	/** The neck guard (경갑): a trumpet of long upright plates standing on the shoulders, highest behind the head and open at the throat. */
	collar?: boolean;
	/** A cupped plate over the point of the shoulder and rows of lamellae hung from it down the upper arm (견갑·상박갑). */
	shoulders?: boolean;
	/** An officer's: a boss on each shoulder cop and a bossed plate where each strap meets the breast. */
	officer?: boolean;
	/** Lamellar trousers to the ankle (대퇴갑), the gaemamusa's. */
	legs?: boolean;
	/** Splinted forearm guards (굉갑). */
	arms?: boolean;
	/** Splinted shin guards (경갑). */
	greaves?: boolean;
	/** Tang's: the leather of the cloud collar and the belly band, in the wearer's colour (the cord's when not given). */
	leather?: string;
	/** Tang's: what binds the collar's edge and draws its scrolls. */
	edge?: string;
};

/**
 * `mizura` is the Yamato man's hair looped at each ear; `queue` a crown shaved but for a braid behind; `kun` the
 * Khitan's head shaved but for a braid hanging at each temple (髡髮). `horns` is a knot at either side of the crown
 * (쌍상투, 雙髻: a child's, a maid's); `nape` a knot low on the nape (쪽머리); `flip` the early Tang's tall knot with its
 * top turned over (半翻髻); `locks` hair dressed up with a lock let down before each ear (푼기명머리); `sickle` the Asuka
 * lady's hair, full over the brow with the tail hooked up behind; `plaits` many thin plaits down the back (辮髮).
 */
export type Hair = 'topknot' | 'ji' | 'updo' | 'coil' | 'wound' | 'chignon' | 'high' | 'loose' | 'braid' | 'bare' | 'sides' | 'mizura' | 'queue' | 'kun' | 'horns' | 'nape' | 'flip' | 'locks' | 'sickle' | 'plaits' | 'rings' | 'none';

/** A direction in the figure's own frame: +X its left, +Y up, +Z the way it faces. */
export type Dir3 = [number, number, number];

/** How one arm is held: the upper arm, the forearm and the hand as directions, and the way the thumb lies. */
export type ArmHold = { up: Dir3; fore: Dir3; hand: Dir3; thumb: Dir3 };

/** A signature pose: either arm held its own way. An arm left out hangs as the figure's `pose` says. */
export type Stance = { left?: ArmHold; right?: ArmHold };

export type Outfit = {
	woman?: boolean;
	/** Standing height, metres. */
	height?: number;
	/** How the body is made: a named build, or its measures against the ordinary one. */
	build?: BuildName | Build;
	/** Another people's body and face, where the figure is not of the Samhan (see `People`). */
	people?: People;
	/** The cut of the eyes and of the face, where they are not the plain ones (see `EyeType`, `FaceType`). */
	eyeCut?: EyeType;
	/** The painted look, after the Rodin Hallakgungi, in place of the drawn one (`STYLE` in bodyFace.ts). */
	painted?: boolean;
	face?: FaceType;
	/** Skin, as a colour. */
	skin?: string;
	/** The iris. */
	eyes?: string;
	/**
	 * A covering on the face: a band of cloth tied across the eyes, a cloth over the mouth, or a patch over the right eye on a cord;
	 * or a Tang general's war mask: `mail` over the nose, mouth and chin, or `demon`, a scowling face of plate with the eyes cut through.
	 * For those two, `color` is the cord that ties it and `metal` what it is made of.
	 */
	mask?: { kind: 'eyeband' | 'mouth' | 'patch' | 'mail' | 'demon'; color: string; metal?: 'steel' | 'gilt' | 'black' | 'silver' };
	/** How the arms are held: at rest by the sides, or raised with the hands joined before the belt (공수), as a court stands. Great sleeves default to the second. */
	pose?: 'rest' | 'court';
	/** Radians the arms are held further off the body, to clear a sword at the hip. */
	armsOut?: number;
	/** The figure's signature pose: its arms held as it is known by. */
	stance?: Stance;
	hair?: Hair;
	hairColor?: string;
	/** The hairline across the brow: a widow's peak (the usual one), rounded (a child's), or cut straight. */
	hairline?: Hairline;
	/** How low hair that is let down hangs, as a height above the floor: to the shoulder blades unless said. */
	hairTo?: number;
	/** The strip of cloth that binds a topknot at its foot: white unless said. */
	knotTie?: string;
	/** One strand standing straight up out of a topknot, never combed down. */
	strand?: boolean;
	/** A ribbon tied at the end of a braid. */
	ribbon?: string;
	/** A beard to this length below the chin, metres. */
	beard?: number;
	/** A cloth band tied round the brow, its ends left to fly behind. */
	headband?: string;
	/** A crescent moon at the brow of the headband, the hwarang's mark: `gold`, or a colour of silk. */
	crescent?: string;
	/** What is worn on the head: a model at true size and how it seats. */
	head?: { make: (m: RelicMats) => THREE.Group; seat: 'cap' | 'crown' | 'helm'; lift?: number; scale?: number };
	/** Colour of the under-robe showing at the collar. */
	inner?: string;
	/** A long under-robe worn beneath the robe: it shows down an open front and below a robe or skirt cut shorter, to `hem`. */
	under?: { color: string; hem: number };
	trousers?: { color: string; dots?: string; wide?: number; tie?: string };
	/** `cling` is the height down to which the skirt lies on the hips and thighs before it stands out. */
	skirt?: { color: string; top?: number; hem?: number; flare?: number; pleats?: number; stripes?: string[]; band?: string; figure?: 'four'; cling?: number };
	robe?: RobeSpec;
	belt?: { kind: 'sash' | 'leather' | 'plaque' | 'gold'; color: string; y?: number; tails?: number };
	/** A panel hung from the belt down the front (蔽膝). */
	apron?: { color: string; trim?: string; hem: number };
	armor?: ArmorSpec;
	/** Rows of plates on the shoulders alone, worn over a robe with no coat of armour. */
	guards?: { look?: PlateLook; cord: string };
	shoes?: { color: string; boot?: number; toe?: boolean; sole?: string };
	/** A cape or cloak from the shoulders (open in front by `wrap` radians each side), a gauze shawl, or a fur laid over the shoulders. */
	cape?: { kind: 'cape' | 'shawl' | 'fur'; color: string; hem?: number; wrap?: number };
	/** A monk's kasaya over the robe: from the left shoulder across the breast and under the right arm, to `hem`. */
	kasaya?: { color: string; seam?: string; hem?: number; ring?: boolean };
	/** Anything carried: swords at the hip, a tablet in the hands. */
	extras?: (m: RelicMats, fig: Figure) => THREE.Object3D[];
};

export type Figure = {
	group: THREE.Group;
	/** Where the left hip (+X) is, for hanging things. */
	hip: THREE.Vector3;
	top: number;
	pose: 'rest' | 'court';
	/** The wrists: `left` is the wearer's left (+X). */
	hands: { left: THREE.Vector3; right: THREE.Vector3 };
	/** The middle of each palm and the way the hand points, wrist to fingertips: where a held thing sits. */
	palms: { left: { at: THREE.Vector3; dir: THREE.Vector3 }; right: { at: THREE.Vector3; dir: THREE.Vector3 } };
	/** The outermost garment's section at a height. */
	surface: (y: number) => R2;
};

/** A hand: palm, four fingers a little curled, and a thumb. `dir` runs wrist to fingertips; the thumb lies toward `thumb` and the fingers curl toward `palm`. */
function hand(mat: THREE.Material, wrist: THREE.Vector3, dir: THREE.Vector3, thumb: THREE.Vector3, palm: THREE.Vector3, sc: number): THREE.Group {
	const g = new THREE.Group();
	const yl = dir.clone().negate().normalize();
	const zl = thumb.clone().addScaledVector(yl, -thumb.dot(yl)).normalize();
	const xl = new THREE.Vector3().crossVectors(yl, zl).normalize();
	const p = xl.dot(palm) >= 0 ? 1 : -1;
	g.add(lump(mat, 0.019, 0.03, 0.027, 0, -0.008, 0));
	g.add(lump(mat, 0.0135, 0.05, 0.041, 0, -0.052, 0));
	const fingers: [number, number][] = [
		[0.0285, 0.07],
		[0.0095, 0.079],
		[-0.0095, 0.073],
		[-0.0275, 0.057]
	];
	for (const [z, len] of fingers) {
		const knuckle = new THREE.Group();
		knuckle.position.set(p * 0.003, -0.09, z);
		knuckle.rotation.z = p * 0.24;
		const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0086, len - 0.017, 4, 10), mat);
		f.position.y = -len / 2 + 0.004;
		f.castShadow = true;
		knuckle.add(f);
		g.add(knuckle);
	}
	const base = new THREE.Group();
	base.position.set(p * 0.006, -0.03, 0.034);
	base.rotation.set(-0.6, 0, p * 0.2);
	const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.04, 4, 10), mat);
	t.position.y = -0.03;
	t.castShadow = true;
	base.add(t);
	g.add(base);
	g.applyMatrix4(new THREE.Matrix4().makeBasis(xl, yl, zl));
	g.scale.setScalar(sc);
	g.position.copy(wrist);
	return g;
}

/** Dress a mannequin. */
export function dressFigure(m: RelicMats, o: Outfit): THREE.Group {
	const g = new THREE.Group();
	// everything cut for this figure is built loose, then fused into one mesh per cloth
	const own = new THREE.Group();
	const w = !!o.woman;
	const limb = w ? 0.88 : 1;
	const linen = cloth(m, '#d9d1c1', { rough: 0.85 });
	const { hair: hairMat, edge: hairEdge } = hairMaterials(m, o.hairColor);
	const shape = bodyShape(w, o.build, o.height ?? H0, o.people, o.face);
	const TABLE = shape ? shape.trunk : w ? WOMAN : MAN;
	const body = (y: number): R2 => {
		const [rx, rz, cz] = profile(TABLE, THREE.MathUtils.clamp(y, 0.09, 1.475));
		return { rx, rz, cz };
	};
	const SX = shape ? shape.shoulder.x : w ? 0.166 : 0.186;
	const pose: 'rest' | 'court' = o.pose ?? (o.robe && o.robe.sleeve >= 0.15 && !o.armor ? 'court' : 'rest');
	const HS = w ? 0.96 : 1;
	/** The head's section at a height above the chin, counted on a head 23 cm tall. */
	const headAt = (h: number, e = 0): Sec => {
		if (shape) {
			const y = shape.chin + (h / 0.23) * (shape.top - shape.chin);
			const [rx, rz, cz] = profile(shape.head, THREE.MathUtils.clamp(y, shape.chin, shape.top + 0.002));
			return { y, rx: rx + e, rz: rz + e, cz };
		}
		const [rx, rz, cz] = profile(HEAD, h);
		return { y: Y.top - (0.23 - h) * HS, rx: rx * HS + e, rz: rz * HS + e, cz: cz * HS };
	};
	const chin = shape ? shape.chin : Y.top - 0.23 * HS;
	const LX = shape ? shape.ankle.x : LEG_X;
	const legAt = (s: number, y: number, e = 0): R2 => {
		if (shape) {
			const [rx, rz, cx, cz] = profile(shape.leg, THREE.MathUtils.clamp(y, 0.05, 0.9));
			return { rx: rx + e, rz: rz + e, cx: s * cx, cz };
		}
		const [rx, rz, cz] = profile(LEG, THREE.MathUtils.clamp(y, 0.05, 0.87));
		return { rx: rx * (w ? 0.95 : 1) + e, rz: rz * (w ? 0.95 : 1) + e, cx: s * LEG_X, cz };
	};

	/* -------- the cut: every garment's section at every height, settled before anything is sewn, so the arms can be hung clear of it */
	const beltY = o.belt?.y ?? (o.skirt && (o.skirt.top ?? 1.1) > 1.2 ? 1.27 : w ? 1.1 : 1.09);
	let skirtR: ((y: number) => R2) | null = null;
	if (o.skirt) {
		const k = o.skirt;
		const top = k.top ?? 1.1;
		const hem = k.hem ?? 0.03;
		const flare = k.flare ?? 0.3;
		// a clinging skirt lies on the hips and thighs down to `cling` and only then stands out
		const from = k.cling ? Math.min(top, k.cling) : top;
		skirtR = (y: number): R2 => {
			const b = body(Math.max(y, k.cling ? Math.min(0.9, Math.max(y, k.cling)) : 0.9));
			const f = Math.pow(Math.max(0, (from - y) / (from - hem)), k.cling ? 1.5 : 0.85);
			const ease = k.cling ? 0.012 : 0.02;
			return { cz: b.cz, rx: b.rx + ease + Math.max(0, flare - b.rx) * f * (y < top ? 1 : 0), rz: b.rz + ease + Math.max(0, flare * 0.82 - b.rz) * f };
		};
	}
	let surface: (y: number) => R2 = (y) => grow(body(y), 0.012);
	/** The outermost garment's body without the shoulders it carries over the arms: what armour is laced round. */
	let torso: (y: number) => R2 = surface;
	if (o.robe) {
		const r = o.robe;
		const ease = r.fit ?? (r.loose ? 0.03 : 0.016);
		const flare = r.flare ?? 0.03;
		const R = (y: number): R2 => {
			const b = body(Math.max(y, 0.9));
			if (y >= 0.9) {
				// a loose robe hangs from the chest and is not drawn in at the waist
				const hold = r.loose && y < 1.3 ? body(1.3) : b;
				return { cz: b.cz, rx: Math.max(b.rx, hold.rx * (r.loose ? 0.96 : 0)) + ease, rz: Math.max(b.rz, hold.rz * (r.loose ? 0.96 : 0)) + ease };
			}
			const f = (0.9 - y) / Math.max(0.01, 0.9 - r.hem);
			const hip = R(0.9);
			// a long coat worn over a skirt stands clear of the skirt's pleats all the way down
			const under = skirtR && r.hem < 1 ? skirtR(y) : null;
			return { cz: hip.cz, rx: Math.max(hip.rx + flare * f, under ? under.rx * 1.09 + 0.012 : 0), rz: Math.max(hip.rz + flare * 0.85 * f, under ? under.rz * 1.09 + 0.012 : 0) };
		};
		// whatever is worn over a skirt lies on the skirt, not inside it
		const over = skirtR;
		const RT = over ? (y: number): R2 => (y < (o.skirt?.top ?? 1.1) + 0.01 ? { ...R(y), rx: Math.max(R(y).rx, over(y).rx + 0.008), rz: Math.max(R(y).rz, over(y).rz + 0.008) } : R(y)) : R;
		// Korean and Tang coats have no shoulder seam: the body runs out over the point of the shoulder and the
		// sleeve is sewn on beyond it, so the cloth lies over the top of the arm and the joint never shows
		const span = (shape ? (SX + 0.074 * shape.build.arms) / 0.236 : SX / 0.186) * (o.armor ? 0.86 : 1);
		const sink = shape ? 1.405 - shape.shoulder.y : 0;
		torso = RT;
		surface = (y: number): R2 => {
			const t = RT(y);
			if (y < 1.3 - sink || y > 1.478) return t;
			return { ...t, rx: Math.max(t.rx, profile(SHOULDER, Math.min(1.478, y + sink))[0] * span + (r.loose ? 0.01 : 0)) };
		};
	}
	let outer = surface;
	/** A laced coat of plates, or the rigid shell of a plate cuirass. */
	let coat: ((y: number) => R2) | null = null;
	if (o.armor) {
		const a = o.armor;
		const WAIST = 1.085;
		const bell = a.bell ?? 0.085;
		if (a.kind === 'plate') {
			// 종장판갑: a rigid shell of long upright strips riveted edge to edge. It does not follow the waist; it stands on the hips.
			let wide = 0.186;
			let deep = 0.136;
			for (let y = a.skirt; y <= 1.42; y += 0.03) {
				wide = Math.max(wide, torso(y).rx + 0.008);
				deep = Math.max(deep, torso(y).rz + 0.008);
			}
			coat = (y: number): R2 => {
				const k = (1.42 - y) / (1.42 - a.skirt);
				const belly = Math.sin(k * Math.PI) * 0.012;
				const foot = Math.max(0, k - 0.8) * 0.12;
				return { cz: torso(1.2).cz, rx: wide + belly + foot, rz: deep + belly + foot };
			};
		} else {
			// the coat follows the chest, is drawn in a little at the waist by its long curved plates, and stands off the hips
			const A = (y: number): R2 => {
				if (y >= WAIST) {
					const s = torso(y);
					const chest = body(1.24);
					const k = THREE.MathUtils.clamp((y - WAIST) / 0.2, 0, 1);
					return { cz: s.cz, rx: Math.max(s.rx, chest.rx * (0.9 + 0.08 * k)) + 0.02, rz: Math.max(s.rz, chest.rz * (0.9 + 0.08 * k)) + 0.022 };
				}
				const f = (WAIST - y) / Math.max(0.01, WAIST - a.skirt);
				const wst = A(WAIST);
				const hips = torso(Math.max(y, 0.9));
				return { cz: wst.cz, rx: Math.max(wst.rx + 0.012 + Math.pow(f, 0.8) * bell, hips.rx + 0.014), rz: Math.max(wst.rz + 0.012 + Math.pow(f, 0.8) * bell * 0.9, hips.rz + 0.014) };
			};
			coat = A;
		}
		outer = coat;
	}
	/** The outermost thing worn at a height: what an arm hanging by the side must clear. */
	const reach = (y: number): R2 => {
		let r = grow(body(y), 0.012);
		const let_out = (c: R2) => {
			r = { cz: c.rz > r.rz ? c.cz : r.cz, rx: Math.max(r.rx, c.rx), rz: Math.max(r.rz, c.rz) };
		};
		if (skirtR && o.skirt && y <= (o.skirt.top ?? 1.1) && y >= (o.skirt.hem ?? 0.03)) let_out(skirtR(y));
		if (o.robe && y >= o.robe.hem) let_out(surface(y));
		if (o.armor && coat && y >= o.armor.skirt) let_out(coat(y));
		return r;
	};
	const clear = (p: THREE.Vector3, margin: number): boolean => {
		const r = reach(p.y);
		return ((p.x - (r.cx ?? 0)) / (r.rx + margin)) ** 2 + ((p.z - (r.cz ?? 0)) / (r.rz + margin)) ** 2 >= 1;
	};

	/* -------- the form */
	const arms: ArmPath[] = [];
	const wristOf = { left: new THREE.Vector3(), right: new THREE.Vector3() };
	let posed: PosedBody | null = null;
	let facePaint: THREE.Mesh | null = null;
	let faceInk: THREE.Mesh | null = null;
	/** The arms as finally held, left then right, and the hand's length: where the palms come to. */
	let finalAims: ArmAim[] = [];
	let handLen = 0.18;
	const vec = (d: Dir3) => new THREE.Vector3(...d).normalize();
	const held = (s: number): ArmHold | undefined => (s > 0 ? o.stance?.left : o.stance?.right);
	const aimOf = (s: number, out: number): ArmAim => {
		const h = held(s);
		return h ? { up: vec(h.up), fore: vec(h.fore), hand: vec(h.hand), thumb: vec(h.thumb) } : hangOf(s, out);
	};
	const hangOf = (s: number, out: number): ArmAim =>
		pose === 'court'
			? {
					// the left hand lies over the right
					up: new THREE.Vector3(s * (0.2 + out * 0.4), -0.955, 0.2 + out * 1.6).normalize(),
					fore: new THREE.Vector3(-s * 0.62, s > 0 ? 0.08 : 0.03, s > 0 ? 0.8 : 0.75).normalize(),
					hand: new THREE.Vector3(-s * 0.97, 0.04, 0.2).normalize(),
					thumb: new THREE.Vector3(0, 1, 0)
				}
			: {
					up: new THREE.Vector3(s * (0.16 + out), -0.985, -0.03).normalize(),
					fore: new THREE.Vector3(s * (0.07 + out), -0.975, 0.21).normalize(),
					hand: new THREE.Vector3(s * (0.03 + out * 0.5), -0.98, 0.2).normalize(),
					thumb: new THREE.Vector3(-s * 0.35, 0, 1).normalize()
				};
	if (shape) {
		// hang the arms as near the body as what is worn allows: the elbow, the wrist and the hand must all stand clear of it
		let out = o.armsOut ?? 0;
		// measure on an arm that hangs: one held in a pose is placed as written
		const side = held(1) ? -1 : 1;
		const S = shape.shoulder.clone().setX(shape.shoulder.x * side);
		for (let i = 0; i < 16 && !(held(1) && held(-1)); i++) {
			const aim = aimOf(side, out);
			const E = S.clone().addScaledVector(aim.up, shape.upper);
			const W = E.clone().addScaledVector(aim.fore, shape.fore);
			const H = W.clone().addScaledVector(aim.hand, shape.hand * 0.6);
			if ((pose === 'court' || clear(E, 0.05 * shape.build.arms)) && clear(W, 0.036) && clear(H, 0.034)) break;
			out += 0.03;
		}
		finalAims = [aimOf(1, out), aimOf(-1, out)];
		handLen = shape.hand;
		const painted = o.painted ?? STYLE.painted;
		const eyeCut = o.eyeCut ?? (painted ? 'smile' : o.people ? PEOPLE_DRAWN[o.people].eyes : undefined);
		posed = bodyPosed(shape, finalAims, { shod: true, face: true, eyes: eyeCut, painted });
		// the concept art's flat peach as the stage's warm grade brings it out: see TONE in bodyHall.ts
		const tone = o.skin ?? (w ? '#f1dfca' : '#eed8bf');
		// the skin is painted flat, as a cel: one tone in the light and one in the shade
		const skinMat = cached(m, `skin:${w ? 'w' : 'm'}:${tone}:${painted ? 'p' : ''}`, () => skinMaterial(skinTexture(w, tone, shape.kind), painted));
		// the face is drawn, as in the hall of bodies: painted eyes, and brows, lashes and lips on a second skin (`bodyFace.ts`).
		// The brows take the colour of the hair. Only the comic pack's bodies are left a mannequin's blank face.
		const face = faceMeshes(m, posed, `${shape.kind}:${o.people ?? ''}:${o.face ?? ''}`, { woman: w, child: shape.kind === 'boy' || shape.kind === 'girl', brow: o.hairColor, people: o.people, eyes: eyeCut, iris: o.eyes, skin: o.people ? tone : undefined, painted });
		for (const mesh of [new THREE.Mesh(posed.skin, skinMat), ...(posed.face ? [face.eyes] : [])]) {
			mesh.userData.body = true;
			mesh.castShadow = true;
			own.add(mesh);
		}
		facePaint = posed.face ? face.paint : null;
		faceInk = posed.face ? face.ink : null;
		posed.arms.forEach((j, i) => {
			arms.push(armPath(j.S, j.E, j.W));
			(i === 0 ? wristOf.left : wristOf.right).copy(j.W);
		});
	} else {
		own.add(drape(body, 1.475, Y.crotch - 0.01, linen));
		own.add(
			loft(
				[
					{ y: 1.515, rx: 0.054 * (w ? 0.88 : 1), rz: 0.056 * (w ? 0.88 : 1), cz: -0.008 },
					{ y: 1.49, rx: 0.057 * (w ? 0.88 : 1), rz: 0.059 * (w ? 0.88 : 1), cz: -0.013 },
					{ y: 1.465, rx: 0.061 * (w ? 0.88 : 1), rz: 0.062 * (w ? 0.9 : 1), cz: -0.018 },
					{ y: 1.445, rx: 0.078 * (w ? 0.9 : 1), rz: 0.068 * (w ? 0.92 : 1), cz: -0.019 }
				],
				linen,
				{ seg: 28 }
			)
		);
		const skull: Sec[] = [];
		for (let i = 0; i <= 30; i++) skull.push(headAt(0.23 * (1 - i / 30)));
		own.add(loft(skull, linen, { seg: 40 }));
		// ears, and no face: a mannequin's head is blank
		for (const s of [1, -1]) own.add(lump(linen, 0.007 * HS, 0.029 * HS, 0.017 * HS, s * 0.0735 * HS, chin + 0.118 * HS, -0.006, [0, 0, -s * 0.12]));
		for (const s of [1, -1]) {
			const S = new THREE.Vector3(s * SX, Y.shoulder, -0.012);
			const aim = aimOf(s, o.armsOut ?? 0);
			finalAims[s > 0 ? 0 : 1] = aim;
			const E = S.clone().addScaledVector(aim.up, UPPER);
			const W = E.clone().addScaledVector(aim.fore, FORE);
			const path = armPath(S, E, W);
			arms.push(path);
			(s > 0 ? wristOf.left : wristOf.right).copy(W);
			const r = (t: number) => profile(ARM, THREE.MathUtils.clamp(t, 0, 1))[0] * limb;
			own.add(lump(linen, 0.051 * limb, 0.05 * limb, 0.055 * limb, S.x, S.y - 0.006, S.z));
			own.add(armTube(path, 0, 1, (t) => r(t) * 0.94, r, linen, { seg: 26, radial: 18 }));
			// at rest the palm lies against the thigh, thumb forward; joined, the hands lie one on the other, thumbs up
			const dir = pose === 'court' ? new THREE.Vector3(-s * 0.97, 0.04, 0.2) : new THREE.Vector3(s * 0.03, -0.98, 0.2);
			const thumb = pose === 'court' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
			const palm = pose === 'court' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(-s, 0, 0);
			const h = hand(linen, W.clone().addScaledVector(dir.normalize(), -0.008), dir, thumb, palm, limb);
			if (pose === 'court') h.position.z += s * 0.012;
			own.add(h);
		}
		for (const s of [1, -1]) own.add(drape((y) => legAt(s, y), 0.87, 0.06, linen, { seg: 22 }));
	}
	/** A sleeve or a guard on the arm is never thinner than the arm in it. */
	const armR = (t: number): number => (posed ? posed.armR(t) : profile(ARM, THREE.MathUtils.clamp(t, 0, 1))[0] * limb);
	/** Lay cloth that would pass through what is worn on the trunk against it instead. */
	const settle = <T extends THREE.Mesh>(mesh: T, gap = 0.005): T => {
		const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
		let moved = false;
		for (let i = 0; i < p.count; i++) {
			const y = p.getY(i);
			if (y < 0.06 || y > 1.5) continue;
			const r = reach(y);
			const dx = p.getX(i) - (r.cx ?? 0);
			const dz = p.getZ(i) - (r.cz ?? 0);
			const q = Math.sqrt((dx / (r.rx + gap)) ** 2 + (dz / (r.rz + gap)) ** 2);
			if (q >= 1) continue;
			const k = q < 0.05 ? 0 : 1 / q;
			p.setX(i, (r.cx ?? 0) + (k ? dx * k : Math.sign(dx || 1) * (r.rx + gap)));
			p.setZ(i, (r.cz ?? 0) + dz * k);
			moved = true;
		}
		if (moved) {
			p.needsUpdate = true;
			mesh.geometry.computeVertexNormals();
		}
		return mesh;
	};

	/* -------- trousers */
	if (o.trousers) {
		const t = o.trousers;
		const mat = t.dots ? dotted(m, t.color, t.dots) : cloth(m, t.color);
		const wide = t.wide ?? 0.1;
		const tuck = Math.max(o.shoes?.boot ?? 0, o.armor?.greaves ? 0.47 : 0, o.armor?.legs ? 0.78 : 0);
		own.add(drape((y) => grow(body(y), 0.012), 1.1, 0.8, mat));
		for (const s of [1, -1]) {
			const R = (y: number): R2 => {
				const k = (0.84 - y) / (0.84 - 0.13);
				// full through the thigh and calf, drawn in at the ankle
				const r = y > 0.19 ? 0.092 + (wide - 0.092) * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.5) : 0.05 + ((y - 0.11) / 0.08) * (wide - 0.05);
				// never narrower than the leg in it
				const in0 = legAt(s, y, 0.01);
				const full: R2 = { rx: Math.max(r, in0.rx), rz: Math.max(r * 1.04, in0.rz), cx: in0.cx, cz: in0.cz };
				if (!tuck || y > tuck + 0.08) return full;
				// tucked into a boot or bound under a shin guard: the cloth blouses over the top and lies on the leg below it
				const leg = legAt(s, y, 0.005);
				const f = THREE.MathUtils.smoothstep(y, tuck - 0.01, tuck + 0.08);
				return { rx: leg.rx + (full.rx - leg.rx) * f, rz: leg.rz + (full.rz - leg.rz) * f, cx: (leg.cx ?? 0) + ((full.cx ?? 0) - (leg.cx ?? 0)) * f, cz: (leg.cz ?? 0) + ((full.cz ?? 0) - (leg.cz ?? 0)) * f };
			};
			own.add(drape(R, 0.86, 0.11, mat, { seg: 28, sway: (k) => k * k * 0.01 }));
			if (t.tie) own.add(drape((y) => grow(R(y), 0.004), 0.135, 0.11, cloth(m, t.tie), { seg: 20 }));
		}
	}

	/* -------- skirt */
	if (o.skirt && skirtR) {
		const k = o.skirt;
		const top = k.top ?? 1.1;
		const hem = k.hem ?? 0.03;
		const n = k.pleats ?? 0;
		const mat = k.figure === 'four' ? fourOrnaments(m, k.color) : k.stripes ? striped(m, k.stripes) : cloth(m, k.color);
		const R = skirtR;
		const uv = k.stripes && n ? { u: n / k.stripes.length, v: 1 } : undefined;
		own.add(drape(R, top, hem, mat, { seg: n ? Math.max(96, n * 6) : 64, pleat: n ? { n, depth: (t) => 0.02 + t * 0.07 } : undefined, uv, sway: (t) => t * t * 0.022 }));
		if (k.band) {
			const bandMat = cloth(m, k.band);
			own.add(drape((y) => ({ ...R(y), rx: R(y).rx * 1.035 + 0.004, rz: R(y).rz * 1.035 + 0.004 }), hem + 0.07, hem - 0.004, bandMat, { seg: 64, sway: () => 0.022 }));
			own.add(drape((y) => grow(body(y), 0.026), top + 0.012, top - 0.03, bandMat));
		}
	}

	/** Cloth slung from the left shoulder: its top edge comes over that shoulder, runs down across the breast and the back, and passes under the right arm. */
	const slungTop = (a: number) => 1.235 + 0.237 * Math.pow((1 + Math.sin(a)) / 2, 1.4);
	const slung = (R: (y: number) => R2, hem: number, mat: THREE.Material, swayAt: (y: number) => number): THREE.Mesh => {
		const seg = 72;
		const rows = 46;
		const pos: number[] = [];
		const uv: number[] = [];
		const sway: number[] = [];
		const idx: number[] = [];
		for (let j = 0; j <= rows; j++) {
			for (let i = 0; i <= seg; i++) {
				const a = -Math.PI + (2 * Math.PI * i) / seg;
				const top = slungTop(a);
				const y = top + (hem - top) * (j / rows);
				const r = R(y);
				pos.push((r.cx ?? 0) + r.rx * Math.sin(a), y, (r.cz ?? 0) + r.rz * Math.cos(a));
				uv.push(a * (r.rx + r.rz) * 0.5, y);
				sway.push(swayAt(y), 0, 0);
			}
		}
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < seg; i++) {
				const a = j * (seg + 1) + i;
				idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
			}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		geo.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		return mesh;
	};
	const slungEdge = (): [number, number][] => {
		const edge: [number, number][] = [];
		for (let i = 0; i <= 24; i++) {
			const a = -Math.PI + (2 * Math.PI * i) / 24;
			edge.push([slungTop(a) - 0.012, a]);
		}
		return edge;
	};

	/* -------- robe */
	/** The robe as it was cut, for what is strapped over it later. */
	let robeCut: ((y: number) => R2) | null = null;
	if (o.robe) {
		const r = o.robe;
		const RR = surface;
		const fig = r.figure;
		const mat = !fig
			? cloth(m, r.color, { damask: r.damask })
			: fig.kind === 'twelve'
				? twelveOrnaments(m)
				: fig.kind === 'dragon'
					? dragonRobe(m, r.color, fig.color)
					: (fig.kind === 'dots' ? dotted : fig.kind === 'horses' ? horses : brocade)(m, r.color, fig.color);
		const open = r.collar === 'open';
		const GAP = 0.36;
		const arcOpen: [number, number] | undefined = open ? [GAP, Math.PI * 2 - GAP] : undefined;
		// over a skirt the coat moves in the wind as the skirt does, or the pleats would blow through it
		const sk = o.skirt;
		const skTop = sk?.top ?? 1.1;
		const skHem = sk?.hem ?? 0.03;
		const robeSway = (y: number) => (sk ? Math.max(0, (skTop - y) / (skTop - skHem)) ** 2 * 0.022 : Math.max(0, (1.472 - y) / (1.472 - r.hem) - 0.55) * 0.045);
		// cut finely over the shoulders, where the line turns fast, and in 3 cm steps below
		const yokeFoot = Math.max(r.hem, 1.28);
		// finely again over the breast and the belly, where the body under it is least like a barrel
		const hipFoot = Math.max(r.hem, 0.93);
		const pieces: [number, number, number?][] = [
			[1.472, yokeFoot, 0.01],
			[yokeFoot, hipFoot, 0.015],
			[hipFoot, r.hem, 0.03]
		];
		if (o.under && !r.slung) {
			// the under-robe lies just inside whatever is outermost at each height: the robe above, a skirt where there is one
			const u = o.under;
			const U = (y: number): R2 => {
				const t = sk && skirtR && y <= skTop ? skirtR(y) : torso(y);
				const inset = sk && y <= skTop ? 0.004 : 0.006;
				return { cx: t.cx, cz: t.cz, rx: t.rx - inset, rz: t.rz - inset };
			};
			const uPieces: [number, number, number][] = [
				[1.472, yokeFoot, 0.01],
				[yokeFoot, Math.max(u.hem, 0.93), 0.015],
				[Math.max(u.hem, 0.93), u.hem, 0.03]
			];
			const uMat = cloth(m, u.color);
			for (const [top, foot, step] of uPieces) if (top - foot > 1e-6) own.add(drape(U, top, foot, uMat, { step, sway: (k) => robeSway(top + (foot - top) * k) }));
		}
		if (!r.slung) for (const [top, foot, step] of pieces) if (top - foot > 1e-6) own.add(drape(RR, top, foot, mat, { arc: arcOpen, step, sway: (k) => robeSway(top + (foot - top) * k) }));
		// what lies on the robe (collar, facings, yoke, hem band) lies on the cloth as it was cut
		const RF = r.slung ? RR : asCut(RR, pieces);
		robeCut = RF;
		const trim = cloth(m, r.trim ?? r.color);
		const tw = r.trimW ?? 0.045;
		const inner = o.inner ? cloth(m, o.inner) : null;
		if (r.slung) {
			own.add(slung(RR, r.hem, mat, robeSway));
			own.add(band((y) => grow(RR(y), 0.002), slungEdge(), tw, trim, 0.004));
		} else if (r.collar === 'round') {
			// the Tang round collar: a narrow standing band, closed at the wearer's right
			own.add(drape((y) => grow(RF(Math.min(y, 1.472)), 0.012), 1.488, 1.452, trim, { seg: 40 }));
			if (inner) own.add(drape(() => ({ rx: 0.062, rz: 0.064, cz: -0.014 }), 1.5, 1.482, inner, { seg: 32 }));
			own.add(
				band(
					RF,
					[
						[1.455, -0.75],
						[1.36, -0.95],
						[1.2, -1.0],
						[1.1, -1.0]
					],
					0.012,
					trim,
					0.003
				)
			);
		} else if (open) {
			// worn open: the two front edges fall straight from the neck to the hem, and what is under shows between
			const nape: [number, number][] = [
				[1.47, 2.3],
				[1.472, Math.PI],
				[1.47, Math.PI * 2 - 2.3]
			];
			own.add(band(RF, nape, tw, trim, 0.008));
			for (const s of [1, -1]) {
				const edge: [number, number][] = [
					[1.47, s * 2.3],
					[1.464, s * 1.3],
					[1.42, s * 0.66],
					[1.3, s * (GAP + 0.06)],
					[(1.3 + r.hem) / 2, s * (GAP + 0.03)],
					[r.hem + 0.005, s * (GAP + 0.03)]
				];
				if (inner) own.add(band(RF, edge.map(([y, a]): [number, number] => [y, a + s * 0.07]), tw + 0.02, inner, 0.004));
				own.add(band(RF, edge, tw, trim, 0.008));
			}
		} else {
			const s = r.collar === 'right' ? 1 : -1;
			const foot = Math.max(r.hem, beltY - 0.005);
			const lap: [number, number][] = [
				[1.47, s * 2.3],
				[1.464, s * 1.35],
				[1.42, s * 0.62],
				[1.33, s * 0.2],
				[1.2, -s * 0.14],
				[foot, -s * 0.42]
			];
			const under: [number, number][] = [
				[1.47, -s * 2.3],
				[1.464, -s * 1.35],
				[1.42, -s * 0.62],
				[1.345, -s * 0.24],
				[1.285, -s * 0.03]
			];
			const nape: [number, number][] = [
				[1.47, s * 2.3],
				[1.472, s * Math.PI],
				[1.47, s * (Math.PI * 2 - 2.3)]
			];
			if (inner) {
				// the under-robe shows as a second, paler edge inside the collar
				for (const p of [under, lap]) own.add(band(RF, p.map(([y, a]): [number, number] => [y + 0.004, a * 0.9]), tw + 0.026, inner, 0.0065));
			}
			own.add(band(RF, under, tw, trim, 0.0095));
			own.add(band(RF, lap, tw, trim, 0.0125));
			// the under-robe's collar goes on round the back of the neck
			if (inner)
				own.add(
					band(
						RF,
						[
							[1.474, s * 2.07],
							[1.476, s * Math.PI],
							[1.474, s * (Math.PI * 2 - 2.07)]
						],
						tw + 0.026,
						inner,
						0.0065
					)
				);
			own.add(band(RF, nape, tw, trim, 0.0125));
			// below the belt the front edge of a long robe runs on down to the hem
			if (r.hem < beltY - 0.12 && r.trim)
				own.add(
					band(
						RF,
						[
							[foot, -s * 0.42],
							[(foot + r.hem) / 2, -s * 0.47],
							[r.hem + 0.01, -s * 0.5]
						],
						tw,
						trim,
						0.007
					)
				);
		}
		const arc: [number, number] | undefined = open ? [GAP, Math.PI * 2 - GAP] : undefined;
		if (r.trim || r.fret) own.add(drape((y) => grow(RF(y), 0.005), r.hem + tw + (r.fret ? 0.02 : 0), r.hem - 0.003, r.fret ? fret(m, r.trim ?? r.color, r.fret) : trim, { arc, sway: () => (sk ? robeSway(r.hem) : 0.02) }));
		if (r.yoke && !r.slung) own.add(drape((y) => grow(RF(y), 0.0035), 1.45, 1.345, cloth(m, r.yoke), { arc, step: 0.01 }));

		// sleeves: cut straight from the shoulder, as deep at the cuff as the rank allows
		const sleeveMat = r.sleeveBands ? banded(m, r.sleeveBands) : r.sleeveColor ? cloth(m, r.sleeveColor) : mat;
		const wide = r.sleeve > 0.085;
		arms.forEach((path, side) => {
			// slung from the left shoulder, a robe has no right sleeve
			if (r.slung && side === 1) return;
			// an arm drawn out of its sleeve: arms[0] is the wearer's left
			if (r.bare === (side === 0 ? 'left' : 'right')) return;
			let a: (t: number) => number;
			let b: (t: number) => number;
			let len: number;
			let hang: number | undefined;
			// an arm held up in a pose carries its sleeve the way the court's raised forearms do
			const up = pose === 'court' || !!held(side === 0 ? 1 : -1);
			if (up) {
				// raised forearms: the sleeve hangs from them as a deep fall of cloth, thin across
				const thick = Math.max(0.05, Math.min(0.075, r.sleeve * 0.36));
				a = (t) => 0.08 + (thick - 0.08) * Math.min(1, Math.max(0, t));
				const deep = Math.min(r.sleeve, 0.2 + (r.sleeve - 0.2) * 0.6);
				b = (t) => 0.086 + (deep - 0.086) * Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.9);
				len = r.sleeveLen ?? (wide ? 1.14 : 1);
				hang = 0.066;
			} else {
				// arms down: the depth of a great sleeve gathers round the arm and falls past the hand
				const bell = Math.min(r.sleeve, 0.125);
				// under a forearm guard the sleeve is bound close to the wrist
				const cuff = o.armor?.arms ? 0.04 : r.sleeve;
				a = (t) => (wide ? 0.08 + (bell * 0.82 - 0.08) * Math.pow(THREE.MathUtils.clamp(t, 0, 1), 1.2) : 0.076 + (Math.max(0.038, cuff * 0.9) - 0.076) * Math.min(1, t));
				b = (t) => (wide ? 0.082 + (bell - 0.082) * Math.pow(THREE.MathUtils.clamp(t, 0, 1), 1.2) : 0.08 + (cuff - 0.08) * Math.min(1, t));
				len = r.sleeveLen ?? 1 + Math.max(0, r.sleeve - 0.1) * 1.15;
				hang = wide ? 0.085 : undefined;
			}
			// never thinner than the arm in it
			const cutA = a;
			const cutB = b;
			// and set into the armhole: the head of the sleeve starts close on the arm, under the robe's shoulder, and opens below it
			const set = (cut: (t: number) => number) => (t: number) => {
				const full = Math.max(cut(t), armR(t) + 0.008);
				const tight = Math.min(full, armR(Math.max(0, t)) + 0.006);
				return tight + (full - tight) * THREE.MathUtils.smoothstep(t, -0.06, 0.1);
			};
			a = set(cutA);
			b = set(cutB);
			if (hang !== undefined) hang = Math.max(hang, armR(0.3) + 0.01);
			// a great sleeve hanging from a lowered arm gathers in folds; held up, it falls flat
			const pleat = wide && !up ? { n: 6, depth: 0.08 } : undefined;
			const sw = wide ? 0.03 : 0.008;
			// a sleeve with the arm down lies against the coat and the skirt, not through them
			const lay = up ? <T extends THREE.Mesh>(x: T) => x : settle;
			own.add(lay(armTube(path, -0.06, len, a, b, sleeveMat, { hang, sway: sw, pleat, seg: wide ? 40 : 30, radial: wide ? 40 : 24 })));
			if (r.trim || r.cuff) own.add(lay(armTube(path, len - 0.1, len + 0.004, (t) => a(t) + 0.004, (t) => b(t) + 0.004, r.cuff ? cloth(m, r.cuff) : trim, { hang: hang === undefined ? undefined : hang + 0.004, sway: sw, pleat, seg: 6, radial: wide ? 40 : 24 }), 0.009));
			if (inner && wide) own.add(lay(armTube(path, len - 0.05, len + 0.012, (t) => a(t) * 0.86, (t) => b(t) * 0.94, inner, { hang: hang === undefined ? undefined : hang * 0.94, sway: sw, seg: 4, radial: wide ? 40 : 24 })));
		});
	}

	/** How high the robe lies over the point of a shoulder: a guard's cop must stand clear of it. */
	const lidOver = (path: ArmPath): number => {
		let top = path.shoulder.y;
		if (o.robe) for (let y = 1.34; y <= 1.478; y += 0.004) if (surface(y).rx >= Math.abs(path.shoulder.x) - 0.045) top = Math.max(top, y);
		return top;
	};

	/* -------- armour, over the robe */
	if (o.armor && coat) {
		const a = o.armor;
		const look = a.look ?? 'steel';
		/** The beasts of Tang armour: silver on every finish but gilt. */
		const beastMetal = look === 'gilt' ? m.gold : m.silver;
		const plates = lamella(m, look, a.cord);
		const edge = cloth(m, a.cord);
		const strap = leather(m, '#3a2418');
		const A = coat;
		// every lamella is its own plate, lapped on its neighbour (see `attireArmor.ts`); the larger pieces are forged
		const mail = new Mail();
		const smith = new Forge();
		const T = onRing(A);
		const TAU = Math.PI * 2;
		/** Half the gap down the front, where the coat opens under its leather binding. */
		const GAP = 0.05;
		if (a.kind === 'plate') {
			// 종장판갑: a rigid shell of long upright strips riveted edge to edge. It does not follow the waist; it stands on the hips.
			const finish: PlateLook = a.look === 'black' ? 'black' : 'steel';
			const S = coat;
			// fifteen strips, every other one over its neighbours' edges, the rim plates at top and hem (도련판) riveted across
			plateCuirass(smith, m, T, 1.42, a.skirt, finish);
			// the tall plate that stands behind the neck (후경판), and a lower one at each side of it (측경판)
			const through = (secs: Sec[]) => (y: number): R2 => {
				const i = secs.findIndex((c, k) => k > 0 && y >= c.y);
				const hi = secs[Math.max(0, (i < 0 ? secs.length - 1 : i) - 1)];
				const lo = secs[i < 0 ? secs.length - 1 : i];
				const k = THREE.MathUtils.clamp((hi.y - y) / Math.max(1e-6, hi.y - lo.y), 0, 1);
				return { cz: -0.004, rx: hi.rx + (lo.rx - hi.rx) * k, rz: hi.rz + (lo.rz - hi.rz) * k };
			};
			standPlate(smith, m, through([{ y: 1.6, rx: 0.166, rz: 0.158 }, { y: 1.52, rx: 0.14, rz: 0.126 }, { y: 1.42, rx: 0.152, rz: 0.12 }]), 1.9, Math.PI * 2 - 1.9, 1.42, 1.6, finish);
			for (const s of [1, -1]) standPlate(smith, m, through([{ y: 1.52, rx: 0.15, rz: 0.125 }, { y: 1.47, rx: 0.14, rz: 0.116 }, { y: 1.42, rx: 0.156, rz: 0.122 }]), s > 0 ? 0.95 : -1.9, s > 0 ? 1.9 : -0.95, 1.42, 1.52, finish);
			// the fern-curl ornaments (고사리무늬) riveted to the breast
			for (const s of [1, -1]) {
				const at = S(1.3);
				const ang = s * 0.52;
				const pts: THREE.Vector3[] = [];
				for (let i = 0; i <= 40; i++) {
					const t = i / 40;
					const r = 0.004 + t * 0.03;
					const th = t * Math.PI * 3.2;
					pts.push(new THREE.Vector3(Math.cos(th) * r * s, Math.sin(th) * r, 0));
				}
				const curl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0028, 6), m.greyIron);
				curl.position.set(at.rx * Math.sin(ang), 1.3, (at.cz ?? 0) + at.rz * Math.cos(ang) + 0.004);
				curl.rotation.y = Math.atan2(Math.sin(ang) / at.rx, Math.cos(ang) / at.rz);
				own.add(curl);
			}
		} else {
			// the body: short plates from the collarbone to the ribs
			mail.rows(T, GAP, TAU - GAP, 1.405, 1.135, 0.06, 0.027);
			// the waist: one row of long plates bowed in to the body (요찰)
			mail.rowOn(T, GAP, TAU - GAP, 1.145, 1.03, 0.009, 0.006, 0.026, { curve: (k) => -0.0065 * Math.sin(Math.PI * k) });
			// the skirt (상갑): larger plates, flaring over the hips and thighs
			mail.rows(T, GAP, TAU - GAP, 1.04, a.skirt, 0.078, 0.031);
			own.add(drape((y) => grow(A(y), 0.004), a.skirt + 0.014, a.skirt - 0.024, edge, { sway: () => 0.012 }));
			own.add(drape((y) => grow(A(y), 0.011), 1.418, 1.401, edge));
			// it opens down the front, bound in leather and tied shut
			own.add(band((y) => grow(A(y), y < 1.04 ? 0.01 : 0.008), [[1.4, 0], [1.2, 0], [1.085, 0], [a.skirt + 0.01, 0]], 0.026, strap, 0.004));
			for (const y of [1.34, 1.24, 1.14]) {
				const at = A(y);
				const knot = lump(edge, 0.012, 0.007, 0.006, 0, y, (at.cz ?? 0) + at.rz + 0.016);
				own.add(knot);
			}
			// shoulder straps carry it (견대)
			for (const s of [1, -1])
				own.add(
					band(
						(y) => grow(surface(y), 0.006),
						[
							[1.4, s * 0.42],
							[1.44, s * 0.8],
							[1.456, s * 1.57],
							[1.44, s * 2.3],
							[1.4, s * 2.7]
						],
						0.04,
						strap,
						0.004
					)
				);
			if (a.officer) for (const s of [1, -1]) strapPlate(smith, m, T, s * 0.43, 1.378, look);
			if (a.kind === 'mingguang') {
				// the two bright mirrors (圓護) that give the armour its name: each a polished disc, turned to a low dome
				// chased with rings, as the tomb figures' are, and domed to a boss
				const mirror = (r: number, x: number, y: number, z: number, ry: number): THREE.Mesh => {
					const prof: [number, number][] = [[r, -0.004]];
					for (let i = 0; i <= 28; i++) {
						const k = 1 - i / 28;
						const ridge = [0.86, 0.66, 0.42].reduce((t, c) => t + 0.0014 * Math.exp(-Math.pow((k - c) / 0.035, 2)), 0);
						prof.push([Math.max(0.0003, r * k), 0.017 * Math.sqrt(1 - k * k * 0.98) + ridge]);
					}
					const g = turned(prof, { seg: 48, axis: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)) });
					const mesh = new THREE.Mesh(g, m.blade);
					mesh.position.set(x, y, z);
					mesh.castShadow = true;
					return mesh;
				};
				const mid = A(1.29);
				for (const s of [1, -1]) {
					const x = s * 0.076;
					const z = (mid.cz ?? 0) + Math.sqrt(Math.max(0, 1 - Math.pow(x / mid.rx, 2))) * mid.rz + 0.012;
					const disc = mirror(0.064, x, 1.29, z, s * 0.42);
					own.add(disc);
					const rim = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0045, 8, 40), m.gold);
					rim.position.copy(disc.position);
					rim.rotation.y = s * 0.42;
					own.add(rim);
					// a strap from each shoulder comes down between them to a ring
					own.add(
						band(
							(y) => grow(A(y), 0.012),
							[
								[1.42, s * 0.7],
								[1.36, s * 0.34],
								[1.29, s * 0.06],
								[1.215, s * 0.02]
							],
							0.018,
							edge,
							0.01
						)
					);
				}
				// and a strap from the ring runs round under the mirrors to the back
				own.add(drape((y) => grow(A(y), 0.014), 1.224, 1.206, edge, { seg: 56 }));
				const ringAt = A(1.215);
				const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 8, 24), m.gold);
				ring.position.set(0, 1.215, (ringAt.cz ?? 0) + ringAt.rz + 0.02);
				own.add(ring);
				const hide = leather(m, a.leather ?? a.cord);
				const bind = leather(m, a.edge ?? '#141215');
				// the broad band over the belly, and the lion's face over it where the belt crosses (獸面)
				own.add(drape((y) => grow(A(y), 0.014), 1.17, 1.06, cloth(m, a.leather ?? a.cord, { damask: true })));
				own.add(drape((y) => grow(A(y), 0.016), 1.172, 1.162, bind));
				own.add(drape((y) => grow(A(y), 0.016), 1.068, 1.058, bind));
				const bellyZ = (A(1.112).cz ?? 0) + A(1.112).rz + 0.03;
				beastHead(smith, m, beastMetal, frame(new THREE.Vector3(0, 1.112, bellyZ), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)), 0.15, { curve: 0.024 });
				// a padded guard round the base of the neck (項護)
				own.add(drape((y) => ({ rx: 0.094 + (1.47 - y) * 0.5, rz: 0.086 + (1.47 - y) * 0.36, cz: -0.016 }), 1.475, 1.43, hide, { seg: 40 }));
				// the cloud collar (披膊): leather lying over the shoulders from the neck, its edge cut in cloud lobes, bound and scrolled in a darker band
				const cops = arms.map((path) => ({ c: path.at(0.05), r: Math.max(0.074, armR(0.02) + 0.016, armR(0.14) + 0.016) + 0.04 }));
				const collarAt = (u: number, v: number): THREE.Vector3 => {
					const ph = u * TAU;
					const sx = Math.sin(ph);
					const side = sx * sx;
					const lobe = 0.8 + 0.28 * Math.pow(Math.abs(Math.cos(4 * ph)), 0.6);
					const d = v * (0.1 + 0.08 * side) * lobe;
					const p = new THREE.Vector3(sx * (0.1 + d * (0.55 + 0.42 * side)), 1.47 - d * (0.82 - 0.5 * side), -0.012 + Math.cos(ph) * (0.092 + d * 0.5));
					// it lies on the coat, not through it
					const c = grow(A(p.y), 0.014);
					const e = Math.hypot(p.x / c.rx, (p.z - (c.cz ?? 0)) / c.rz);
					if (e < 1) {
						p.x /= e;
						p.z = (c.cz ?? 0) + (p.z - (c.cz ?? 0)) / e;
					}
					// and over the shoulder cops
					for (const k of cops) {
						const q = p.clone().sub(k.c);
						if (q.length() < k.r) p.copy(k.c).addScaledVector(q.normalize(), k.r);
					}
					return p;
				};
				const outward = (p: THREE.Vector3) => new THREE.Vector3(p.x, 0.6, p.z + 0.012);
				const lift = (p: THREE.Vector3, d: number) => p.clone().addScaledVector(outward(p).normalize(), d);
				smith.add(hide, plate(collarAt, 128, 12, 0.003, { closeU: true, facing: outward }));
				smith.add(bind, plate((u, v) => lift(collarAt(u, 0.88 + v * 0.125), 0.0016), 128, 3, 0.002, { closeU: true, facing: outward }));
				for (let k = 0; k < 8; k++) {
					for (const turn of [1, -1]) {
						const pts: THREE.Vector3[] = [];
						for (let i = 0; i <= 26; i++) {
							const t = i / 26;
							const r = 0.05 * (1 - t) + 0.006;
							const th = turn * t * Math.PI * 2.4;
							pts.push(lift(collarAt(k / 8 + turn * 0.016 + Math.cos(th) * r * 0.22, 0.6 + Math.sin(th) * r * 3), 0.0026));
						}
						smith.add(bind, rod(pts, 0.0021, { radial: 5 }));
					}
				}
				// a gilt button at the throat, and the cords that tie it
				const throat = lift(collarAt(0, 0.12), 0.004);
				smith.add(m.gold, stamp('dome', [{ p: throat, n: new THREE.Vector3(0, 0.3, 1).normalize() }], [0.011, 0.007, 0.011]));
				for (const s of [1, -1]) smith.add(hide, rod([throat, throat.clone().add(new THREE.Vector3(s * 0.012, -0.03, 0.008)), throat.clone().add(new THREE.Vector3(s * 0.018, -0.08, 0.012))], 0.0026, { radial: 5 }));
			}
		}
		if (a.collar) {
			// 경갑: under a helmet, whose own nape guard hangs outside it, it stops at the jaw; bareheaded it stands to the top of the ear
			const neck = body(1.46);
			own.add(neckGuard(m, { foot: 1.438, cz: neck.cz ?? -0.01, chin: shape ? shape.chin : Y.chin, tall: o.head?.seat !== 'helm', look, cord: a.cord }));
		}
		arms.forEach((path, i) => {
			const s = i === 0 ? 1 : -1;
			if (a.shoulders || a.kind === 'mingguang') own.add(shoulderGuard(m, mail, path, s, { look, cord: a.cord, arm: armR, over: lidOver(path), broad: a.kind === 'mingguang' ? 0.012 : 0, boss: a.officer || a.kind === 'mingguang' }));
			if (a.kind === 'mingguang') {
				// the beast's head at the top of the arm, the arm coming out of its jaws (吞肩)
				const r0 = Math.max(0.074, armR(0.02) + 0.016, armR(0.14) + 0.016) + 0.012;
				const t = 0.15;
				const up = path.tan(t).multiplyScalar(-1);
				// it looks out and forward, as the tomb figures' do, standing clear of the plates under it
				const side = onArm(path, s, () => 1)(0, t, 0).sub(path.at(t)).normalize();
				const out = side.multiplyScalar(0.62).add(new THREE.Vector3(0, 0, 0.78)).normalize();
				out.addScaledVector(up, -out.dot(up)).normalize();
				beastHead(smith, m, beastMetal, frame(path.at(t).addScaledVector(out, r0 + 0.036), out, up), 0.13, { curve: 0.03 });
			}
			if (a.arms) {
				const gr = (t: number) => Math.max(0.056 - (t - 0.58) * 0.032, armR(t) + 0.012);
				splintGuard(smith, m, onArm(path, s, gr), 9, 0.58, 0.985, look, a.cord);
			}
		});
		if (a.legs) {
			for (const s of [1, -1]) mail.rows(onRing((y) => legAt(s, y, 0.028 + Math.max(0, y - 0.6) * 0.04)), 0, TAU, Math.min(0.84, a.skirt + 0.1), 0.13, 0.064, 0.028);
		}
		if (a.greaves) {
			for (const s of [1, -1]) splintGuard(smith, m, onRing((y) => legAt(s, y, 0.02)), 10, 0.47, 0.12, look, a.cord);
		}
		const laced = mail.mesh(plates);
		if (laced) own.add(laced);
		own.add(smith.build('armour'));
	}

	/* -------- guards on the shoulders alone */
	if (o.guards && !o.armor) {
		// a cop and rows of plates from the point of the shoulder to above the elbow, bound at the foot, standing off the sleeve
		const look = o.guards.look ?? 'steel';
		const mail = new Mail();
		arms.forEach((path, i) => own.add(shoulderGuard(m, mail, path, i === 0 ? 1 : -1, { look, cord: o.guards!.cord, arm: armR, over: lidOver(path), to: 0.35, ease: 0.03 })));
		const laced = mail.mesh(lamella(m, look, o.guards.cord));
		if (laced) own.add(laced);
		// a strap over each shoulder holds them, crossing the breast and the back
		for (const s of [1, -1])
			own.add(
				band(
					(y) => grow((robeCut ?? surface)(y), 0.004),
					[
						[1.2, -s * 0.5],
						[1.33, s * 0.1],
						[1.43, s * 0.75],
						[1.455, s * 1.57],
						[1.43, s * 2.4],
						[1.33, s * 3.0]
					],
					0.034,
					leather(m, '#3a2418'),
					0.004
				)
			);
	}

	/* -------- belt */
	if (o.belt) {
		const b = o.belt;
		const y = beltY;
		const mat = b.kind === 'gold' ? m.gold : b.kind === 'leather' || b.kind === 'plaque' ? leather(m, b.color) : cloth(m, b.color);
		const W = (yy: number): R2 => grow(outer(yy), 0.007);
		const half = b.kind === 'sash' ? 0.03 : 0.019;
		own.add(drape(() => W(y), y + half, y - half, mat, { seg: 56 }));
		const at = W(y);
		const cz = at.cz ?? 0;
		if (b.kind === 'sash') {
			// knotted at the front, the ends left to hang
			own.add(lump(mat, 0.039, 0.027, 0.021, 0, y, cz + at.rz + 0.012));
			for (let i = 0; i < (b.tails ?? 2); i++) {
				const s = i % 2 ? -1 : 1;
				const drop = 0.34 + i * 0.05;
				const tail = new THREE.Mesh(
					stripGeo({
						spine: [new THREE.Vector3(s * 0.01, y, cz + at.rz + 0.018), new THREE.Vector3(s * 0.035, y - drop * 0.3, cz + at.rz + 0.04), new THREE.Vector3(s * 0.045, y - drop * 0.7, cz + at.rz + 0.045), new THREE.Vector3(s * 0.05, y - drop, cz + at.rz + 0.04)],
						width: 0.05,
						face: new THREE.Vector3(0, 0, 1),
						camber: 0.1,
						twist: s * 0.3,
						sway: 0.03,
						swayPow: 1.4,
						segU: 4,
						segV: 20,
						uv: 'metres'
					}),
					mat
				);
				tail.castShadow = true;
				own.add(tail);
			}
		} else {
			const n = b.kind === 'leather' ? 1 : 15;
			for (let i = 0; i < n; i++) {
				// a buckle, or a run of square plaques round the belt
				const ang = b.kind === 'leather' ? 0 : (i / n) * Math.PI * 2;
				const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.005), b.kind === 'plaque' ? m.giltBronze : m.gold);
				plaque.position.set((at.rx + 0.003) * Math.sin(ang), y, cz + (at.rz + 0.003) * Math.cos(ang));
				plaque.rotation.y = Math.atan2(Math.sin(ang) / at.rx, Math.cos(ang) / at.rz);
				own.add(plaque);
			}
			if (b.kind === 'gold') {
				// Silla's gold belt: pendants of linked plates hang from it, each ending in a charm
				for (let i = 0; i < 11; i++) {
					const ang = -1.25 + (i / 10) * 2.5;
					const len = 0.22 + ((i * 7) % 5) * 0.07 + (i === 5 ? 0.2 : 0);
					const x = (at.rx + 0.006) * Math.sin(ang);
					const z = cz + (at.rz + 0.006) * Math.cos(ang);
					const chain = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, y - 0.015, z), new THREE.Vector3(x * 1.04, y - len * 0.5, z * 1.06 + 0.004), new THREE.Vector3(x * 1.06, y - len, z * 1.08 + 0.006)], width: 0.014, face: new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)), sway: 0.012, segU: 2, segV: 12, uv: 'metres' }), m.gold);
					own.add(chain);
					const charm = new THREE.Mesh(i % 3 === 0 ? new THREE.SphereGeometry(0.012, 10, 8) : new THREE.BoxGeometry(0.02, 0.03, 0.004), i % 3 === 0 ? m.jadeGreen : m.gold);
					charm.position.set(x * 1.06, y - len - 0.014, z * 1.08 + 0.006);
					own.add(charm);
				}
			}
		}
	}

	/* -------- the knee-cover hung from the belt */
	if (o.apron) {
		const ap = o.apron;
		const zAt = (y: number) => (outer(y).cz ?? 0) + outer(y).rz + 0.014;
		const spine: THREE.Vector3[] = [];
		for (let i = 0; i <= 5; i++) {
			const y = beltY - 0.02 + (ap.hem - beltY + 0.02) * (i / 5);
			spine.push(new THREE.Vector3(0, y, zAt(y) + i * 0.004));
		}
		const panel = (width: (t: number) => number, mat: THREE.Material, lift: number) => {
			const mesh = new THREE.Mesh(stripGeo({ spine: spine.map((p) => p.clone().setZ(p.z + lift)), width, face: new THREE.Vector3(0, 0, 1), sway: 0.016, swayPow: 1.5, segU: 4, segV: 24, uv: 'metres' }), mat);
			mesh.castShadow = true;
			own.add(mesh);
		};
		if (ap.trim) panel((t) => 0.2 + t * 0.07, cloth(m, ap.trim), 0);
		panel((t) => 0.17 + t * 0.06, cloth(m, ap.color, { damask: true }), 0.003);
	}

	/* -------- cape, shawl, fur */
	if (o.cape) {
		const c = o.cape;
		if (c.kind === 'cape') {
			const hem = c.hem ?? 0.4;
			// over shoulder guards a cape hangs from behind them, off the shoulders; otherwise it lies over the shoulders
			const guarded = !!o.armor && (!!o.armor.shoulders || o.armor.kind === 'mingguang');
			const wrap = c.wrap ?? (guarded ? 2.2 : 1.25);
			const R = (y: number): R2 => {
				const k = (1.46 - y) / (1.46 - hem);
				const under = outer(Math.min(y, 1.44));
				// it hangs round what is under it, wherever that stands front to back
				return { cz: under.cz ?? -0.01, rx: Math.max(0.2 + k * 0.1, under.rx + 0.03), rz: Math.max(0.13 + k * 0.1, under.rz + 0.03) };
			};
			own.add(drape(R, 1.46, hem, cloth(m, c.color), { arc: [wrap, Math.PI * 2 - wrap], seg: 40, sway: (t) => t * t * 0.07 }));
			// its band round the neck; a neck guard stands where that would be, and the cape ties under it
			if (!o.armor?.collar) own.add(drape(() => ({ rx: 0.105, rz: 0.092, cz: -0.014 }), 1.475, 1.44, cloth(m, c.color), { seg: 32 }));
		} else if (c.kind === 'fur') {
			const pelt = fur(m, c.color);
			own.add(drape((y) => ({ cz: -0.012, rx: outer(Math.min(y, 1.44)).rx + 0.03 + (1.48 - y) * 0.16, rz: outer(Math.min(y, 1.44)).rz + 0.03 + (1.48 - y) * 0.12 }), 1.48, c.hem ?? 1.2, pelt, { pleat: { n: 34, depth: () => 0.035 } }));
		} else {
			// a long gauze shawl: round the back of the shoulders and down the front on both sides, over the forearms when they are raised
			const gauze = cached(m, `gauze:${c.color}`, () => {
				const mat = silkMaterial(m.kit, c.color, '#ffffff', { damask: false, roughness: 0.5 });
				mat.transparent = true;
				mat.opacity = 0.78;
				return mat;
			});
			own.add(drape((y) => grow(outer(y), 0.014, 0.016), 1.44, 1.3, gauze, { arc: [1.1, Math.PI * 2 - 1.1], seg: 36 }));
			for (const s of [1, -1]) {
				const z = (outer(1.3).cz ?? 0) + outer(1.3).rz + 0.02;
				const spine =
					pose === 'court'
						? [new THREE.Vector3(s * 0.15, 1.43, 0.04), new THREE.Vector3(s * 0.15, 1.3, z + 0.02), new THREE.Vector3(s * 0.165, 1.2, z + 0.09), new THREE.Vector3(s * 0.19, 1.0, z + 0.12), new THREE.Vector3(s * 0.21, c.hem ?? 0.5, z + 0.12)]
						: [new THREE.Vector3(s * 0.15, 1.43, 0.05), new THREE.Vector3(s * 0.13, 1.25, z + 0.01), new THREE.Vector3(s * 0.15, 0.95, z + 0.05), new THREE.Vector3(s * 0.2, c.hem ?? 0.5, z + 0.08)];
				const tail = new THREE.Mesh(stripGeo({ spine, width: 0.13, face: new THREE.Vector3(0, 0, 1), camber: 0.2, twist: s * 0.5, sway: 0.05, swayPow: 1.5, segU: 6, segV: 30, uv: 'metres' }), gauze);
				own.add(tail);
			}
		}
	}

	/* -------- kasaya */
	if (o.kasaya) {
		const k = o.kasaya;
		const mat = patched(m, k.color, k.seam ?? `#${new THREE.Color(k.color).multiplyScalar(0.62).getHexString()}`);
		const hem = k.hem ?? 0.42;
		const R = (y: number) => grow(outer(Math.min(y, 1.472)), 0.016, 0.018);
		own.add(slung(R, hem, mat, (y) => Math.max(0, 1.05 - y) * 0.04));
		// the edge is hemmed with a band of the seam colour
		own.add(band(R, slungEdge(), 0.03, cloth(m, k.seam ?? `#${new THREE.Color(k.color).multiplyScalar(0.62).getHexString()}`), 0.003));
		if (k.ring !== false) {
			// the ring and hook (가사환) that fasten it on the left breast
			const at = R(1.33);
			const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 24), m.gold);
			ring.position.set(0.085, 1.33, (at.cz ?? 0) + at.rz * Math.sqrt(Math.max(0, 1 - Math.pow(0.085 / at.rx, 2))) + 0.006);
			ring.rotation.y = 0.35;
			own.add(ring);
		}
	}

	/* -------- shoes */
	const sh = o.shoes ?? { color: '#2a2622' };
	const shoeMat = leather(m, sh.color);
	for (const s of [1, -1]) {
		const foot = new THREE.Group();
		// the shoe stands where the foot does: its heel 7.8 cm behind the shoe's own middle
		foot.position.set(s * LX, 0, shape ? shape.heel + 0.082 : 0);
		foot.rotation.y = s * (shape ? 0.05 : 0.13);
		const base = sh.sole ? 0.022 : 0;
		// heel, arch and the ball of the foot, the toe a little narrower
		foot.add(lump(shoeMat, 0.037, 0.04, 0.05, 0, 0.04 + base, -0.028));
		foot.add(lump(shoeMat, 0.04, 0.036, 0.075, 0, 0.036 + base, 0.035));
		foot.add(lump(shoeMat, 0.045, 0.029, 0.07, s * 0.003, 0.03 + base, 0.105));
		if (sh.sole) {
			// a thick layered sole (舄)
			const sole = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.024, 0.25), leather(m, sh.sole));
			sole.position.set(0, 0.012, 0.045);
			sole.castShadow = true;
			foot.add(sole);
		}
		if (sh.toe) foot.add(lump(shoeMat, 0.02, 0.026, 0.03, s * 0.003, 0.052 + base, 0.168, [-0.7, 0, 0]));
		own.add(foot);
		if (sh.boot) own.add(drape((y) => legAt(s, y, 0.009 + (o.trousers ? 0.006 : 0)), sh.boot, 0.05, shoeMat, { seg: 22 }));
	}

	/* -------- a covering on the face */
	if (o.mask) {
		const silk = cloth(m, o.mask.color);
		const top = shape ? shape.top : Y.top;
		const eye = shape ? shape.eyeY : chin + 0.118 * HS;
		const ring = (y: number, e: number): Sec => ({ ...headAt(((y - chin) / (top - chin)) * 0.23, e), y });
		if (o.mask.kind === 'eyeband') {
			// a band of cloth across the eyes, knotted behind with its ends left to hang
			own.add(loft([ring(eye + 0.026, 0.006), ring(eye + 0.009, 0.007), ring(eye - 0.009, 0.007), ring(eye - 0.024, 0.006)], silk, { seg: 56 }));
			const back = ring(eye, 0.01);
			const z = (back.cz ?? 0) - back.rz;
			own.add(lump(silk, 0.016, 0.014, 0.01, 0, eye, z - 0.006));
			for (const s of [1, -1]) {
				const tail = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(s * 0.006, eye, z - 0.008), new THREE.Vector3(s * 0.022, eye - 0.07, z - 0.03), new THREE.Vector3(s * 0.03, eye - 0.17, z - 0.035)], width: 0.024, face: new THREE.Vector3(0, 0, -1), twist: s * 0.4, sway: 0.03, swayPow: 1.3, segU: 2, segV: 14, uv: 'metres' }), silk);
				own.add(tail);
			}
		} else if (o.mask.kind === 'mail' || o.mask.kind === 'demon') {
			const demon = o.mask.kind === 'demon';
			const metal = o.mask.metal ?? 'steel';
			// mail hangs from under the eyes to a point below the chin; the demon's plate runs from the brow to the chin
			const y0 = chin - (demon ? 0.012 : 0.03);
			const y1 = demon ? eye + 0.052 : eye - 0.014;
			const WRAP = demon ? 1.2 : 1.45;
			const atY = (y: number) => y0 + ((y + 1) / 2) * (y1 - y0);
			const place = (x: number, y: number, h: number): THREE.Vector3 => {
				const yy = atY(y);
				const r = ring(Math.max(yy, chin + 0.004), demon ? 0.011 : 0.008);
				const a = x * WRAP;
				const nx = Math.sin(a) / r.rx;
				const nz = Math.cos(a) / r.rz;
				const l = Math.hypot(nx, nz);
				const p = new THREE.Vector3((r.cx ?? 0) + r.rx * Math.sin(a), yy, (r.cz ?? 0) + r.rz * Math.cos(a));
				// under the chin it draws in toward the throat
				if (yy < chin + 0.004) p.z -= (chin + 0.004 - yy) * 1.1;
				return p.addScaledVector(new THREE.Vector3(nx / l, 0, nz / l), h);
			};
			const eyeRing = ring(eye, 0);
			const A = { eyeX: Math.asin(Math.min(0.9, 0.031 / eyeRing.rx)) / WRAP, eyeY: ((eye - y0) / (y1 - y0)) * 2 - 1, mouthY: ((chin + 0.036 - y0) / (y1 - y0)) * 2 - 1 };
			const F = new Forge();
			if (demon) {
				const plateMat =
					metal === 'gilt'
						? m.gold
						: metal === 'silver'
							? m.silver
							: metal === 'black'
								? cached(m, 'mask:blackened', () => {
										const mat = m.greyIron.clone();
										mat.onBeforeCompile = m.greyIron.onBeforeCompile;
										mat.customProgramCacheKey = m.greyIron.customProgramCacheKey;
										mat.color.set('#6b6e76');
										mat.metalness = 0.62;
										mat.roughness = 0.32;
										mat.userData.owned = true;
										return mat;
									})
								: m.greyIron;
				// its outline: a brow that dips at the nose, the cheeks drawn in to a rounded chin
				const inside = (x: number, y: number) => y <= 0.98 - 0.12 * Math.abs(x) - 0.1 * x * x && y >= -1 + 0.7 * Math.pow(Math.abs(x), 2.2) && Math.abs(x) <= 0.98;
				const half = eyeRing.rx * WRAP * 0.5;
				F.add(plateMat, faceSheet('demon', place, half, new THREE.Vector3(0, 0, 1), { n: 56, inside, A }));
				// a rolled rim round its edge, and fangs at the corners of the mouth
				const rim: THREE.Vector3[] = [];
				for (let i = 0; i <= 48; i++) {
					const x = -0.97 + (1.94 * i) / 48;
					rim.push(place(x, 0.97 - 0.12 * Math.abs(x) - 0.1 * x * x, faceRelief('demon', x, 0.9, A).h * half + 0.001));
				}
				const trim = metal === 'black' || metal === 'steel' ? m.silver : m.gold;
				F.add(trim, rod(rim, 0.0018, { radial: 5 }));
				for (const s of [-1, 1]) {
					const at = place(s * 0.34, A.mouthY + 0.1, faceRelief('demon', s * 0.34, A.mouthY + 0.1, A).h * half - 0.001);
					F.add(m.silver, turned([[0.0032, 0], [0.0025, 0.004], [0.0002, 0.011]], { at, axis: new THREE.Vector3(0, -1, 0.45), seg: 8 }));
				}
			} else {
				// woven rings, coming to a point under the chin, bound round its upper edge
				const inside = (x: number, y: number) => y >= -1 + 1.0 * Math.pow(Math.abs(x), 1.4) && y <= 1 - 0.05 * x * x;
				F.add(mailMetal(m, metal === 'silver' ? 'steel' : metal), faceSheet('flat', place, 0, new THREE.Vector3(0, 0, 1), { n: 32, inside, uv: 22 }));
				const rim: THREE.Vector3[] = [];
				for (let i = 0; i <= 40; i++) rim.push(place(-1 + i / 20, 1 - 0.05 * Math.pow(-1 + i / 20, 2), 0.0015));
				F.add(leather(m, o.mask.color), rod(rim, 0.0022, { radial: 5, flat: 0.5 }));
			}
			// a cord from each side round behind the head
			const tie = ring(atY(demon ? 0.2 : 0.6), 0.006);
			F.add(cloth(m, o.mask.color), rod(Array.from({ length: 33 }, (_, i) => {
				const a = WRAP + ((Math.PI * 2 - 2 * WRAP) * i) / 32;
				return new THREE.Vector3((tie.cx ?? 0) + tie.rx * Math.sin(a), tie.y, (tie.cz ?? 0) + tie.rz * Math.cos(a));
			}), 0.0016, { radial: 4 }));
			own.add(F.build('war-mask'));
		} else if (o.mask.kind === 'patch') {
			// a patch over the right eye (the wearer's right, -X) on a thin cord round the head
			const at = ring(eye, 0.004);
			const x = -at.rx * 0.36;
			const z = (at.cz ?? 0) + at.rz * Math.sqrt(1 - 0.36 * 0.36);
			own.add(lump(silk, 0.019, 0.016, 0.007, x, eye + 0.002, z - 0.001, [0, -0.36, 0]));
			own.add(loft([ring(eye + 0.008, 0.003), ring(eye + 0.004, 0.0035), ring(eye, 0.003)], silk, { seg: 48 }));
		} else {
			// a cloth wound over the nose, the mouth and the chin, and tied behind the head: only the eyes show
			const secs: Sec[] = [];
			const from = eye - 0.02;
			for (let i = 0; i <= 8; i++) secs.push(ring(from + (chin + 0.006 - from) * (i / 8), 0.007));
			const under = ring(chin + 0.03, 0.004);
			secs.push({ y: chin - 0.02, rx: under.rx * 0.9, rz: under.rz * 0.9, cz: (under.cz ?? 0) - 0.008 });
			own.add(loft(secs, silk, { seg: 56 }));
		}
	}

	/* -------- hair and beard */
	// What is worn on the head, and the knots of hair dressed on it, are made for a head 16.6 cm across. A
	// body's own head is larger or smaller than that (a child's, a short woman's, a giant's), so they go on
	// together, sized to the head from its crown down.
	const headK = shape ? shape.headK : 1;
	const onHead = new THREE.Group();
	onHead.scale.setScalar(headK);
	onHead.position.set(0, Y.top * (1 - headK), -0.005 * (1 - headK));
	own.add(onHead);
	const hair: Hair = o.hair ?? (o.head ? (o.head.seat === 'crown' ? 'bare' : 'none') : 'topknot');
	if (hair !== 'none') {
		const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
		const topY = headAt(0.23).y;
		const neckY = chin - 0.03;
		const napeY = headAt(0.066).y;
		/** A point on the hair of the skull: `h` above the chin, `a` radians round from straight ahead, `e` off the skin. */
		const scalp = (h: number, a: number, e = 0.007) => {
			const s = headAt(h, e);
			return V((s.cx ?? 0) + s.rx * Math.sin(a), s.y, (s.cz ?? 0) + s.rz * Math.cos(a));
		};
		/** The outside of the head, the neck and what is worn, at a height: where hanging hair lies. `side` is -1 behind, 1 before; `off` clear of it, `x` to one side. */
		const lie = (y: number, off: number, x = 0, side: 1 | -1 = -1) => {
			const at = (s: R2) => (s.cz ?? 0) + side * s.rz * Math.sqrt(Math.max(0.2, 1 - (x / s.rx) ** 2));
			const zHead = at(headAt(((Math.max(y, napeY) - chin) / (topY - chin)) * 0.23, 0.007));
			// what is worn stands off the neck at the collar: hair hangs outside it
			const zBody = at(outer(Math.min(y, neckY - 0.035))) + side * 0.004;
			const k = THREE.MathUtils.clamp((y - neckY) / (napeY - neckY), 0, 1);
			return V(x, y, zBody + (zHead - zBody) * k + side * off);
		};
		// the hair lies on the skull: over the crown to a hairline across the brow, and down the back and sides to the nape
		const shaved = hair === 'sides' || hair === 'queue' || hair === 'kun';
		// parted hair lies from the middle to either side and back; the rest is combed up to the crown
		const parted = ['wound', 'coil', 'braid', 'nape', 'locks', 'updo', 'chignon', 'high', 'flip', 'sickle', 'mizura', 'loose', 'horns', 'plaits', 'rings'].includes(hair);
		// a single lock: a narrow card of hair along a path, cupped across and drawn to a point
		const card = (spine: THREE.Vector3[], w0: number, w1: number, face: THREE.Vector3, sway = 0.005) => {
			const mesh = new THREE.Mesh(stripGeo({ spine, width: (t) => w0 + (w1 - w0) * t, face, camber: 0.3, sway, swayPow: 1.5, segU: 2, segV: 10, uv: 'metres' }), hairMat);
			mesh.castShadow = true;
			own.add(mesh);
		};
		const radial = (a: number) => V(Math.sin(a), 0, Math.cos(a));
		if (!shaved) {
			const line = o.hairline ?? (o.build === 'child' ? 'round' : 'peak');
			if (parted) {
				// the hair of the brow and the sides lies across the head from the parting; behind, it runs straight to the knot
				own.add(hairCap(headAt, hairEdge, { line, flow: 'side', arc: [-2.05, 2.05] }));
				own.add(hairCap(headAt, hairEdge, { line, flow: 'up', arc: [2.05, Math.PI * 2 - 2.05] }));
			} else own.add(hairCap(headAt, hairEdge, { line, flow: 'up' }));
			// what a comb never catches: a lock before each ear, and short hairs at the nape when the rest is drawn up
			const long = w || o.build === 'child' ? 0.03 : 0.012;
			for (const s of [1, -1]) card([scalp(0.1, s * 1.37, 0.003), scalp(0.078, s * 1.35, 0.004), scalp(0.066 - long, s * 1.33, 0.006)], 0.008, 0.001, radial(s * 1.37));
			if (!['loose', 'braid', 'plaits', 'coil', 'sickle', 'nape'].includes(hair))
				for (let k = -2; k <= 2; k++) {
					const a = Math.PI + k * 0.2;
					card([scalp(0.076, a, 0.004), scalp(0.062, a + k * 0.012, 0.003), scalp(0.046 + Math.abs(k) * 0.004, a + k * 0.03, 0.006)], 0.007, 0.001, radial(a), 0.004);
				}
		} else if (hair !== 'kun') {
			const back: Sec[] = [];
			for (let i = 0; i <= 10; i++) back.push(headAt(0.17 - (0.17 - 0.052) * (i / 10), 0.006 - 0.004 * Math.abs(i - 5) / 5));
			own.add(loft(back, hairMat, { seg: 28, arc: [1.22, Math.PI * 2 - 1.22] }));
		}
		// a knot is hair twisted and wound up on itself; a turn of a braid or a lock is hair running down it
		const ball = (way: 'round' | 'down', rx: number, ry: number, rz: number, x: number, y: number, z: number, rot?: [number, number, number]) => {
			const mesh = lump(hairMat, rx, ry, rz, x, y, z, rot);
			// a large knot is turned finer, so its outline is round
			if (Math.max(rx, ry, rz) > 0.028) mesh.geometry = new THREE.SphereGeometry(1, 30, 20);
			return comb(mesh, way, Math.PI * (rx + rz), Math.PI * ry);
		};
		const ring = (R: number, r: number, seg: number) => comb(new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, seg), hairMat), 'round', Math.PI * 2 * R, Math.PI * 2 * r);
		const bun = (x: number, y: number, z: number, r: number, sy = 1, turns?: number) => {
			const k = knot(hairMat, r, r * sy, r, { turns });
			k.position.set(x, y, z);
			onHead.add(k);
			return k;
		};
		// a long pin through a knot from side to side, its head at the wearer's left: `at` is the middle of the knot it goes through
		const pin = (into: THREE.Object3D, at: THREE.Vector3, len: number, mat: THREE.Material, head: 'bud' | 'flat') => {
			const g = new THREE.Group();
			const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.003, len, 10), mat);
			shaft.rotation.z = -Math.PI / 2;
			g.add(shaft);
			if (head === 'bud') {
				// 잠두: a rounded bud on a collar
				g.add(lump(mat, 0.0085, 0.0065, 0.0065, len / 2 + 0.004, 0, 0));
				const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0014, 6, 14), mat);
				collar.rotation.y = Math.PI / 2;
				collar.position.x = len / 2 - 0.004;
				g.add(collar);
			} else g.add(lump(mat, 0.003, 0.0055, 0.0055, len / 2, 0, 0));
			g.position.copy(at);
			into.add(g);
		};
		// a band of cloth wound round the foot of a knot, tied behind, its two ends left short
		const bound = (x: number, y: number, z: number, R: number, color: string, tails = 0.05) => {
			const silk = cloth(m, color);
			const wrap = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0058, 8, 22), silk);
			wrap.rotation.x = Math.PI / 2;
			wrap.scale.z = 1.7;
			wrap.position.set(x, y, z);
			onHead.add(wrap);
			if (!tails) return;
			onHead.add(lump(silk, 0.008, 0.007, 0.006, x, y, z - R - 0.004));
			for (const s of [1, -1])
				onHead.add(new THREE.Mesh(stripGeo({ spine: [V(x, y, z - R - 0.005), V(x + s * 0.012, y - tails * 0.4, z - R - 0.022), V(x + s * 0.02, y - tails, z - R - 0.028)], width: 0.013, face: V(0, 0, -1), twist: s * 0.5, sway: 0.012, swayPow: 1.3, segU: 2, segV: 8, uv: 'metres' }), silk));
		};
		// one braid from the back of the head down the neck and the back, lying on what is worn, to `yEnd`
		const braidDown = (lead: THREE.Vector3[], r0: number, r1: number, yEnd: number, sway: number) => {
			const path = [...lead, lie(neckY + 0.012, r0 * 0.8)];
			for (let y = neckY - 0.05; y > yEnd + 0.02; y -= 0.07) path.push(lie(y, r0 * 0.75));
			path.push(lie(yEnd, r1 * 0.8));
			const t = tress(hairMat, path, r0, r1, { sway });
			own.add(t.group);
			return t.end;
		};
		// a ribbon tied at the end of a braid, its two ends flying
		const ribboned = (end: THREE.Vector3) => {
			if (!o.ribbon) return;
			const silk = cloth(m, o.ribbon);
			own.add(blow(lump(silk, 0.02, 0.012, 0.016, 0, end.y - 0.012, end.z), 0.02));
			for (const s of [1, -1])
				own.add(new THREE.Mesh(stripGeo({ spine: [V(0, end.y - 0.015, end.z - 0.004), V(s * 0.02, end.y - 0.09, end.z - 0.012), V(s * 0.03, end.y - 0.18, end.z - 0.012)], width: 0.022, face: V(0, 0, -1), twist: s * 0.4, sway: 0.045, swayPow: 1.2, segU: 2, segV: 14, uv: 'metres' }), silk));
		};
		const KNOT_Z = -0.012;
		if (hair === 'topknot') {
			// 상투: the hair twisted into one rope and wound up on the crown, taller than it is wide, and bound at its foot with a strip of white cloth
			bun(0, Y.top + 0.024, KNOT_Z, 0.027, 1.3, 2.6);
			bound(0, Y.top + 0.003, KNOT_Z, 0.022, o.knotTie ?? '#ece7da');
			if (o.strand) {
				const curve = new THREE.CatmullRomCurve3([V(0, Y.top + 0.05, KNOT_Z), V(0.004, Y.top + 0.085, -0.006), V(0.012, Y.top + 0.115, 0.004)]);
				const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0035, 5), hairMat);
				strand.castShadow = true;
				onHead.add(strand);
			}
		} else if (hair === 'ji') {
			// 髻 under a 小冠: a Chinese man's knot is fuller and rounder than the sangtu, and it is not tied with cloth. A small
			// crown is set over it, and a pin (簪) run through crown and knot from side to side holds both
			const y = Y.top + 0.026;
			bun(0, y, KNOT_Z - 0.002, 0.034, 0.95, 2.1);
			const lacquer = cloth(m, '#16151a', { rough: 0.35 });
			// open behind, where the knot shows
			const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, Math.PI * 1.82, Math.PI * 1.36, 0, Math.PI * 0.6), lacquer);
			shell.scale.set(0.04, 0.045, 0.043);
			shell.position.set(0, y - 0.012, KNOT_Z - 0.002);
			onHead.add(shell);
			// a gilt band round its foot, woven with a key-fret, and a ridge (梁) over the top from front to back
			const gilt = fret(m, '#b98a2c', '#4a3410');
			const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.039, 0.014, 32, 1, true, Math.PI * 1.32, Math.PI * 1.36), gilt);
			foot.scale.z = 1.07;
			foot.position.set(0, y - 0.019, KNOT_Z - 0.002);
			onHead.add(foot);
			const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.0445, 0.0026, 6, 22, Math.PI * 0.72), m.gold);
			ridge.rotation.set(0, -Math.PI / 2, 0);
			ridge.position.set(0, y - 0.013, KNOT_Z - 0.002);
			onHead.add(ridge);
			onHead.add(lump(m.gold, 0.007, 0.007, 0.003, 0, y - 0.004, KNOT_Z + 0.04));
			onHead.add(lump(m.jade, 0.0035, 0.0035, 0.002, 0, y - 0.004, KNOT_Z + 0.0425));
			pin(onHead, V(0, y - 0.006, KNOT_Z - 0.002), 0.14, m.jade, 'flat');
		} else if (hair === 'updo') {
			// 얹은머리 of a married lady: the hair wound up on the crown and a second knot behind it, a binyeo through that one
			bun(0, Y.top + 0.03, -0.02, 0.055, 0.8);
			bun(0, Y.top - 0.01, -0.07, 0.05, 0.9);
			pin(onHead, V(0, Y.top - 0.01, -0.07), 0.155, m.gold, 'bud');
		} else if (hair === 'high') {
			// 高髻: the hair drawn up into one tall knot on the crown
			bun(0, Y.top + 0.012, -0.02, 0.052, 0.62);
			bun(0, Y.top + 0.058, -0.024, 0.042, 1.1, 2.8);
		} else if (hair === 'chignon' || hair === 'rings') {
			// 雙環髻: two standing rings of hair over the crown. A Tang lady's are tall and pinned with a gold comb; a child's are small
			const small = hair === 'rings';
			for (const s of [1, -1]) {
				const loop = ring(small ? 0.027 : 0.038, small ? 0.011 : 0.017, 24);
				loop.position.set(s * (small ? 0.042 : 0.026), Y.top + (small ? 0.03 : 0.058), -0.02);
				loop.rotation.y = s * 0.5;
				onHead.add(loop);
				if (small) bound(s * 0.042, Y.top + 0.004, -0.02, 0.012, o.ribbon ?? '#b3261a', 0.035);
			}
			if (!small) {
				bun(0, Y.top + 0.01, -0.02, 0.05, 0.7);
				const gold = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.004), m.gold);
				gold.position.set(0, Y.top + 0.02, 0.045);
				gold.rotation.x = -0.4;
				onHead.add(gold);
			}
		} else if (hair === 'wound') {
			// 얹은머리: one long braid wound round the head, lower over the brow than behind, threaded with coloured silk and pearls
			const ringAt = (ang: number, r: number) => V(Math.sin(ang) * r, Y.top - 0.014 - Math.cos(ang) * 0.016, -0.014 + Math.cos(ang) * r * 1.12);
			const path: THREE.Vector3[] = [];
			for (let i = 0; i <= 26; i++) path.push(ringAt(Math.PI + (i / 26) * Math.PI * 2, 0.066));
			onHead.add(tress(hairMat, path, 0.024, 0.024, { out: V(0, 1, 0), rooted: false }).group);
			for (let i = 0; i < 11; i++) {
				const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), i % 3 === 0 ? cloth(m, '#b3261a') : m.jade);
				pearl.position.copy(ringAt(((i + 0.5) / 11) * Math.PI * 2, 0.091));
				onHead.add(pearl);
			}
		} else if (hair === 'mizura') {
			// 美豆良: the hair parted, and each half gathered at the ear, folded up on itself and bound round the middle
			for (const s of [1, -1]) {
				const a = s * 1.52;
				const ear = scalp(0.105, a, 0.012);
				const low = V(ear.x + s * 0.006, chin + 0.03, ear.z - 0.002);
				own.add(rope(hairMat, [scalp(0.165, a, 0.004), scalp(0.135, a, 0.01), ear, V(ear.x + s * 0.004, (ear.y + low.y) / 2, ear.z), low], 0.012, 0.016, { blunt: true, sway: 0.004 }));
				// the fold: back up outside the hank it hangs from
				own.add(rope(hairMat, [low, V(low.x + s * 0.016, low.y + 0.004, low.z - 0.004), V(ear.x + s * 0.02, (ear.y + low.y) / 2, ear.z - 0.004), V(ear.x + s * 0.016, ear.y - 0.012, ear.z - 0.004)], 0.016, 0.013, { blunt: true, sway: 0.004 }));
				const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0055, 8, 18), cloth(m, '#ece7da'));
				tie.scale.set(1.45, 1, 2);
				tie.rotation.x = Math.PI / 2;
				tie.position.set(ear.x + s * 0.011, (ear.y + low.y) / 2 + 0.004, ear.z - 0.002);
				own.add(tie);
			}
		} else if (hair === 'kun') {
			// 髡髮: the head shaved. A tuft is left at each temple, plaited and hung before the ear to the breast
			for (const s of [1, -1]) {
				const root = scalp(0.142, s * 1.2, 0.006);
				// the tuft the plait grows from, lying on the temple
				const tuft = ball('down', 0.02, 0.026, 0.006, root.x, root.y + 0.006, root.z);
				tuft.lookAt(root.x * 3, root.y + 0.006, root.z * 3 + 0.012);
				own.add(tuft);
				const x = Math.abs(root.x);
				const path = [root, scalp(0.1, s * 1.24, 0.011), scalp(0.05, s * 1.22, 0.014), V(s * (x - 0.006), neckY + 0.005, lie(neckY, 0.012, x - 0.006, 1).z)];
				for (const y of [1.39, 1.33, 1.27]) path.push(lie(y, 0.011, s * (x - 0.012), 1));
				own.add(tress(hairMat, path, 0.0115, 0.008, { out: V(s * 0.75, 0, 0.66), sway: 0.014 }).group);
			}
		} else if (hair === 'coil' || hair === 'braid' || hair === 'queue') {
			let root = scalp(0.088, Math.PI, 0.013);
			if (hair === 'coil') {
				// Baekje: an unmarried woman's braid coiled on the crown, with one tail left down the back
				const path: THREE.Vector3[] = [];
				for (let i = 0; i <= 18; i++) {
					const a = Math.PI + (i / 18) * Math.PI * 2;
					path.push(V(Math.sin(a) * 0.04, Y.top + 0.004, KNOT_Z + Math.cos(a) * 0.04));
				}
				onHead.add(tress(hairMat, path, 0.019, 0.019, { out: V(0, 1, 0), rooted: false }).group);
				root = scalp(0.212, Math.PI, 0.012);
			}
			// 변발 and 댕기머리: the hair of the back of the head is gathered and plaited from there down
			const r0 = hair === 'queue' ? 0.021 : hair === 'coil' ? 0.017 : 0.02;
			const lead = hair === 'coil' ? [root, scalp(0.17, Math.PI, 0.014), scalp(0.12, Math.PI, 0.014), scalp(0.08, Math.PI, 0.014)] : [scalp(0.105, Math.PI, 0.008), root];
			const end = braidDown(lead, r0, 0.013, hair === 'coil' ? 1.32 : hair === 'queue' ? 1.16 : 1.24, 0.02);
			ribboned(end);
		} else if (hair === 'horns') {
			// 쌍상투, 雙髻: a knot at either side of the crown, each tied
			for (const s of [1, -1]) {
				bun(s * 0.05, Y.top + 0.012, KNOT_Z, 0.026, 1.2);
				bound(s * 0.05, Y.top - 0.007, KNOT_Z, 0.019, o.ribbon ?? '#8d1217', 0.035);
			}
		} else if (hair === 'nape') {
			// 쪽머리: drawn back smooth and knotted low, on the nape itself, with a binyeo through the knot from side to side
			const at = scalp(0.074, Math.PI, 0.02);
			const k = knot(hairMat, 0.031, 0.022, 0.034, { turns: 1.8, thick: 0.34 });
			// the knot is wound about an axis pointing back and a little down
			k.rotation.x = -Math.PI / 2 - 0.25;
			k.position.copy(at);
			own.add(k);
			pin(own, V(at.x, at.y, at.z - 0.004), 0.118, m.gold, 'bud');
		} else if (hair === 'flip') {
			// 半翻髻: one tall knot rising off the crown, its top turned over forward
			bun(0, Y.top + 0.01, -0.02, 0.05, 0.62);
			bun(0, Y.top + 0.05, -0.026, 0.037, 1.0, 2.6);
			bun(0, Y.top + 0.07, 0.004, 0.025, 0.8);
		} else if (hair === 'locks') {
			// 푼기명머리: the hair dressed up, with one lock let down before each ear to the collar
			bun(0, Y.top + 0.02, -0.03, 0.05, 0.8);
			for (const s of [1, -1]) {
				const root = scalp(0.128, s * 1.2, 0.005);
				const x = Math.abs(root.x);
				const low = scalp(0.04, s * 1.2, 0.014);
				own.add(rope(hairMat, [root, scalp(0.085, s * 1.22, 0.011), low, V(low.x, 1.42, Math.max(low.z, lie(1.42, 0.012, x, 1).z)), V(low.x - s * 0.004, 1.35, Math.max(low.z, lie(1.35, 0.01, x, 1).z))], 0.011, 0.005, { flat: 0.75, sway: 0.015 }));
			}
		} else if (hair === 'sickle') {
			// Asuka: full and square over the brow, and the tail turned up behind in a hook
			onHead.add(ball('round', 0.07, 0.035, 0.07, 0, Y.top - 0.014, 0.014));
			const a = lie(neckY + 0.004, 0.018);
			own.add(rope(hairMat, [scalp(0.09, Math.PI, 0.012), lie(napeY, 0.016), a, V(0, a.y - 0.028, a.z - 0.016), V(0, a.y - 0.03, a.z - 0.046), V(0, a.y + 0.004, a.z - 0.064), V(0, a.y + 0.034, a.z - 0.05)], 0.026, 0.013, { flat: 1.5, sway: 0.006 }));
		} else if (hair === 'plaits') {
			// 辮髮: the hair combed back and let down behind in long plaits, a row of them from ear to ear
			for (let k = -2; k <= 2; k++) {
				const a = Math.PI + k * 0.36;
				const root = scalp(0.098, a, 0.004);
				const x = root.x * 0.86;
				const path = [root, scalp(0.074, a, 0.008), lie(neckY + 0.012, 0.011, x)];
				for (const y of [1.4, 1.33, 1.26, 1.2 + (k * k % 4) * 0.008]) path.push(lie(y, 0.01, x * (1 + (1.4 - y) * 0.6)));
				own.add(tress(hairMat, path, 0.0095, 0.0065, { out: V(Math.sin(a) * 0.5, 0, -1), sway: 0.014 + Math.abs(k) * 0.002 }).group);
			}
		} else if (hair === 'loose') {
			// let down: a mass of hair down the back, and over it lock on lock, each ending where it will
			own.add(drape((y) => ({ cz: -0.012, rx: 0.081 * headK + (Y.head - y) * 0.085, rz: 0.093 * headK + (Y.head - y) * 0.105 }), Y.head + 0.01, (o.hairTo ?? 1.2) + 0.05, hairMat, { arc: [1.5, Math.PI * 2 - 1.5], seg: 24, sway: (t) => t * t * 0.01 }));
			const N = 17;
			for (let i = 0; i < N; i++) {
				const a = 1.42 + ((i + 0.5) / N) * (Math.PI * 2 - 2.84);
				const end = (o.hairTo ?? 1.2) - 0.05 * Math.abs(Math.sin(i * 2.4)) + 0.03 * Math.cos(i * 1.3);
				const at = (y: number, e: number) => V(Math.sin(a) * (0.087 * headK + (Y.head - y) * 0.07 + e), y, -0.012 + Math.cos(a) * (0.099 * headK + (Y.head - y) * 0.09 + e));
				const spine = [scalp(0.185, a, 0.008), scalp(0.13, a, 0.011), at(Y.head - 0.04, 0.004)];
				for (let y = Y.head - 0.11; y > end + 0.03; y -= 0.07) spine.push(at(y, 0.005 + 0.004 * Math.sin(i * 1.9 + y * 30)));
				spine.push(at(end, 0.007));
				card(spine, 0.046, 0.004, radial(a), 0.014 + 0.005 * Math.sin(i * 3.1));
			}
		}
	}
	if (o.beard) {
		// from the lip and the line of the jaw down to a point
		const secs: Sec[] = [];
		for (let i = 0; i <= 5; i++) secs.push(headAt(0.036 - 0.036 * (i / 5), 0.004));
		const steps = 6;
		for (let i = 1; i <= steps; i++) {
			const k = i / steps;
			secs.push({ y: chin - o.beard * k, rx: 0.03 * (1 - k * 0.8) + 0.006, rz: 0.03 * (1 - k * 0.75) + 0.006, cz: (shape ? (headAt(0).cz ?? 0) - 0.006 : 0.046 * HS) - k * 0.012 });
		}
		own.add(loft(secs, hairMat, { arc: [-1.05, 1.05], seg: 20 }));
	}
	if (o.headband) {
		const silk = cloth(m, o.headband);
		const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.0845, 0.086, 0.026, 40, 1, true), silk);
		hb.scale.z = 1.25;
		hb.position.set(0, Y.head + 0.052, -0.006);
		hb.rotation.x = -0.1;
		onHead.add(hb);
		for (const s of [1, -1]) {
			const tail = new THREE.Mesh(
				stripGeo({
					spine: [new THREE.Vector3(s * 0.012, Y.head + 0.04, -0.11), new THREE.Vector3(s * 0.03, Y.head - 0.04, -0.145), new THREE.Vector3(s * 0.045, Y.head - 0.16, -0.155), new THREE.Vector3(s * 0.05, Y.head - 0.3, -0.145)],
					width: 0.026,
					face: new THREE.Vector3(0, 0, -1),
					twist: s * 0.5,
					sway: 0.034,
					swayPow: 1.3,
					segU: 3,
					segV: 22,
					uv: 'metres'
				}),
				silk
			);
			onHead.add(tail);
		}
		if (o.crescent) {
			// a new moon: the lower rim of a disc, less a smaller disc set above its centre; horns up, as the flags fly it
			const R = 0.0115;
			const r = 0.0094;
			const d = 0.0058;
			const hy = (R * R - r * r + d * d) / (2 * d);
			const outer = Math.atan2(hy, Math.sqrt(R * R - hy * hy));
			const inner = Math.atan2(hy - d, Math.sqrt(R * R - hy * hy));
			const pts: THREE.Vector2[] = [];
			for (let i = 0; i <= 24; i++) {
				const a = outer - (i / 24) * (Math.PI + 2 * outer);
				pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
			}
			for (let i = 0; i <= 24; i++) {
				const a = Math.PI - inner + (i / 24) * (Math.PI + 2 * inner);
				pts.push(new THREE.Vector2(Math.cos(a) * r, d + Math.sin(a) * r));
			}
			const moon = new THREE.Shape(pts);
			const geo = new THREE.ExtrudeGeometry(moon, { depth: 0.0016, bevelEnabled: false, curveSegments: 28 });
			const mark = new THREE.Mesh(geo, o.crescent === 'gold' ? m.gold : cloth(m, o.crescent, { rough: 0.35 }));
			// on the front of the band, which leans back with it
			mark.position.set(0, Y.head + 0.0545, -0.006 + 0.086 * 1.25 + 0.0006);
			mark.rotation.x = -0.1;
			onHead.add(mark);
		}
	}
	if (o.head) {
		// a cap rests on the crown of the head, a crown's band on the brow, a helmet's rim just above the eyes
		const piece = o.head.make(m);
		if (o.head.scale) piece.scale.setScalar(o.head.scale);
		piece.position.y = Y.top - (o.head.seat === 'cap' ? 0.048 : o.head.seat === 'crown' ? 0.075 : 0.083) + (o.head.lift ?? 0);
		piece.position.z = -0.004;
		onHead.add(piece);
	}

	const hipAt = outer(1.0);
	const palmOf = (i: number, wrist: THREE.Vector3) => {
		const dir = (finalAims[i]?.hand ?? new THREE.Vector3(0, -1, 0)).clone().normalize();
		return { at: wrist.clone().addScaledVector(dir, handLen * 0.42), dir };
	};
	const fig: Figure = { group: g, hip: new THREE.Vector3(hipAt.rx + 0.02, 1.0, 0.02), top: Y.top, pose, hands: wristOf, palms: { left: palmOf(0, wristOf.left), right: palmOf(1, wristOf.right) }, surface: outer };
	if (o.extras) for (const x of o.extras(m, fig)) own.add(x);
	if (shape) fitToBody(own, shape);
	// the clothes, the crown and what is carried go to the card as one mesh per material: a hall of a hundred figures is a few thousand draws, not tens of thousands
	g.add(fuse(own));
	// the paint of the face stays its own mesh: it is drawn in its own turn, after the skin it lies on
	if (facePaint) g.add(facePaint);
	// and the head's inked outline
	if (faceInk) g.add(faceInk);

	g.scale.setScalar((o.height ?? H0) / H0);
	return g;
}

/**
 * Nothing worn passes through the body. Every point of cloth, metal or hair found inside the head, the
 * trunk or a leg is moved straight out to the skin and a hair beyond it: a band too small for the brow
 * opens to fit it, a helmet's rim rides on the skull, a boot stands off the calf.
 */
function fitToBody(own: THREE.Object3D, shape: BodyShape): void {
	own.updateMatrixWorld(true);
	const v = new THREE.Vector3();
	const inv = new THREE.Matrix4();
	const GAP = 0.002;
	const FREE = 0.007;
	const headFoot = shape.chin + 0.03;
	const row: number[] = [];
	const halve = { head: monotone(shape.head), trunk: monotone(shape.trunk), leg: monotone(shape.leg) };
	// one geometry may stand for many beads or plates: it is copied before it is changed for one of them
	const uses = new Map<THREE.BufferGeometry, number>();
	own.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (mesh.isMesh) uses.set(mesh.geometry, (uses.get(mesh.geometry) ?? 0) + 1);
	});
	own.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh || mesh.userData.body || (o as THREE.InstancedMesh).isInstancedMesh) return;
		const p = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
		if (!p || (p as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return;
		inv.copy(mesh.matrixWorld).invert();
		const moved: number[] = [];
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
			let cx = 0;
			let rx: number;
			let rz: number;
			let cz: number;
			let relief: Relief;
			let mirror = false;
			if (v.y >= headFoot && v.y <= shape.top) {
				[rx, rz, cz] = profileInto(shape.head, v.y, row, halve.head);
				relief = shape.relief.head;
			} else if (v.y < headFoot && v.y > shape.fork) {
				[rx, rz, cz] = profileInto(shape.trunk, v.y, row, halve.trunk);
				relief = shape.relief.trunk;
			} else if (v.y <= shape.fork && v.y > 0.1) {
				let lx: number;
				[rx, rz, lx, cz] = profileInto(shape.leg, v.y, row, halve.leg);
				mirror = v.x < 0;
				cx = mirror ? -lx : lx;
				relief = shape.relief.leg;
			} else continue;
			const dx = v.x - cx;
			const dz = v.z - cz;
			const r = Math.hypot(dx, dz);
			if (r < 0.004) continue;
			const ang = Math.atan2(dx, dz);
			const ell = ellipseAt(rx, rz, ang);
			const over = reliefAt(relief, v.y, mirror ? -ang : ang);
			// cloth lying on the body is carried out with it; cloth standing well off it is left where it hangs
			// what was cut inside the body is brought out to it, the deepest nearest the skin, so layers keep their order
			const off = r - ell;
			const stand = off >= FREE ? off : GAP + (FREE - GAP) * Math.exp((off - FREE) / (FREE - GAP));
			const to = ell + stand + over * (1 - THREE.MathUtils.smoothstep(off, 0.04, 0.12));
			if (to - r < 0.0004) continue;
			v.x = cx + (dx / r) * to;
			v.z = cz + (dz / r) * to;
			v.applyMatrix4(inv);
			moved.push(i, v.x, v.y, v.z);
		}
		if (!moved.length) return;
		if ((uses.get(mesh.geometry) ?? 0) > 1) mesh.geometry = mesh.geometry.clone();
		const q = mesh.geometry.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < moved.length; i += 4) q.setXYZ(moved[i], moved[i + 1], moved[i + 2], moved[i + 3]);
		q.needsUpdate = true;
		mesh.geometry.computeVertexNormals();
	});
}

/** The length of a hand, for placing what it holds. */
export const HAND_LENGTH = HAND;
