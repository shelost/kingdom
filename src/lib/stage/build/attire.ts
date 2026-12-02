import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { silkMaterial, stripGeo } from './relicSurface';
import { armPath, armTube, band, drape, fuse, grow, loft, lump, type ArmPath, type R2, type Sec } from './attireShape';
import { banded, brocade, cached, cloth, dotted, dragonRobe, fourOrnaments, fret, fur, horses, lamellae, leather, patched, riveted, splints, striped, twelveOrnaments, type PlateLook } from './attireCloth';

/**
 * Dress and armour at true size on a museum mannequin (metres; the figure faces +Z and stands on y = 0).
 *
 * The form is a linen-covered figure in adult proportions, seven and a half heads tall: a head with a
 * jaw, a brow, a nose and ears; a neck set forward on sloping shoulders; a chest, waist and hips cut
 * differently for a man and a woman; arms that bend at the elbow and end in hands; thighs, knees and
 * calves. Everything it wears is cut for it in layers, inside out: trousers or a skirt, a robe with
 * its collar band and sleeves, armour laced in overlapping rows, a belt, and at last the head piece.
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
	const asc = rows[0][0] < rows[rows.length - 1][0];
	const n = rows.length;
	let i = 0;
	while (i < n - 2 && (asc ? x > rows[i + 1][0] : x < rows[i + 1][0])) i++;
	const p1 = rows[i];
	const p2 = rows[i + 1];
	const p0 = rows[Math.max(0, i - 1)];
	const p3 = rows[Math.min(n - 1, i + 2)];
	const k = THREE.MathUtils.clamp((x - p1[0]) / (p2[0] - p1[0]), 0, 1);
	const out: number[] = [];
	for (let c = 1; c < p1.length; c++) {
		const v = 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * k + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * k * k + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * k * k * k);
		// never overshoot past both neighbours
		out.push(THREE.MathUtils.clamp(v, Math.min(p1[c], p2[c]) - 0.004, Math.max(p1[c], p2[c]) + 0.004));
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
	damask?: boolean;
	/** A woven, dyed or embroidered figure in place of plain cloth. */
	figure?: { kind: 'dots' | 'brocade' | 'horses' | 'dragon'; color: string } | { kind: 'twelve' };
	/** A band of another colour over the shoulders. */
	yoke?: string;
	/** Loose, with no belt drawn in at the waist. */
	loose?: boolean;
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
	/** A standing collar of long plates round the neck (경갑). */
	collar?: boolean;
	/** Rows of lamellae over the shoulder and upper arm (견갑·상박갑). */
	shoulders?: boolean;
	/** Lamellar trousers to the ankle (대퇴갑), the gaemamusa's. */
	legs?: boolean;
	/** Splinted forearm guards (굉갑). */
	arms?: boolean;
	/** Splinted shin guards (경갑). */
	greaves?: boolean;
};

export type Hair = 'topknot' | 'updo' | 'coil' | 'wound' | 'chignon' | 'high' | 'loose' | 'braid' | 'bare' | 'sides' | 'none';

export type Outfit = {
	woman?: boolean;
	/** Standing height, metres. */
	height?: number;
	/** How the arms are held: at rest by the sides, or raised with the hands joined before the belt (공수), as a court stands. Great sleeves default to the second. */
	pose?: 'rest' | 'court';
	/** Radians the arms are held further off the body, to clear a sword at the hip. */
	armsOut?: number;
	hair?: Hair;
	hairColor?: string;
	/** A ribbon tied at the end of a braid. */
	ribbon?: string;
	/** A beard to this length below the chin, metres. */
	beard?: number;
	/** A cloth band tied round the brow, its ends left to fly behind. */
	headband?: string;
	/** What is worn on the head: a model at true size and how it seats. */
	head?: { make: (m: RelicMats) => THREE.Group; seat: 'cap' | 'crown' | 'helm'; lift?: number; scale?: number };
	/** Colour of the under-robe showing at the collar. */
	inner?: string;
	trousers?: { color: string; dots?: string; wide?: number; tie?: string };
	skirt?: { color: string; top?: number; hem?: number; flare?: number; pleats?: number; stripes?: string[]; band?: string; figure?: 'four' };
	robe?: RobeSpec;
	belt?: { kind: 'sash' | 'leather' | 'plaque' | 'gold'; color: string; y?: number; tails?: number };
	/** A panel hung from the belt down the front (蔽膝). */
	apron?: { color: string; trim?: string; hem: number };
	armor?: ArmorSpec;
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
	const hairMat = cached(m, `hair:${o.hairColor ?? ''}`, () => {
		const mat = new THREE.MeshStandardMaterial({ color: o.hairColor ?? '#0d0c0e', roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
	const TABLE = w ? WOMAN : MAN;
	const body = (y: number): R2 => {
		const [rx, rz, cz] = profile(TABLE, THREE.MathUtils.clamp(y, 0.09, 1.475));
		return { rx, rz, cz };
	};
	const SX = w ? 0.166 : 0.186;
	const pose: 'rest' | 'court' = o.pose ?? (o.robe && o.robe.sleeve >= 0.15 && !o.armor ? 'court' : 'rest');

	/* -------- the form */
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
	const HS = w ? 0.96 : 1;
	const headAt = (h: number, e = 0): Sec => {
		const [rx, rz, cz] = profile(HEAD, h);
		return { y: Y.top - (0.23 - h) * HS, rx: rx * HS + e, rz: rz * HS + e, cz: cz * HS };
	};
	const skull: Sec[] = [];
	for (let i = 0; i <= 30; i++) skull.push(headAt(0.23 * (1 - i / 30)));
	own.add(loft(skull, linen, { seg: 40 }));
	const chin = Y.top - 0.23 * HS;
	// a nose, a brow and ears: enough of a face to read which way the figure looks
	own.add(lump(linen, 0.0105 * HS, 0.027 * HS, 0.016 * HS, 0, chin + 0.104 * HS, 0.091 * HS, [0.28, 0, 0]));
	own.add(lump(linen, 0.05 * HS, 0.009 * HS, 0.014 * HS, 0, chin + 0.143 * HS, 0.084 * HS));
	for (const s of [1, -1]) own.add(lump(linen, 0.007 * HS, 0.029 * HS, 0.017 * HS, s * 0.0735 * HS, chin + 0.118 * HS, -0.006, [0, 0, -s * 0.12]));

	const arms: ArmPath[] = [];
	const wristOf = { left: new THREE.Vector3(), right: new THREE.Vector3() };
	for (const s of [1, -1]) {
		const S = new THREE.Vector3(s * SX, Y.shoulder, -0.012);
		const out = o.armsOut ?? 0;
		const up = pose === 'court' ? new THREE.Vector3(s * 0.2, -0.955, 0.2) : new THREE.Vector3(s * (0.16 + out), -0.985, -0.03);
		const fore = pose === 'court' ? new THREE.Vector3(-s * 0.62, 0.06, 0.78) : new THREE.Vector3(s * (0.07 + out), -0.975, 0.21);
		const E = S.clone().addScaledVector(up.normalize(), UPPER);
		const W = E.clone().addScaledVector(fore.normalize(), FORE);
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
		// the left hand lies over the right
		if (pose === 'court') h.position.z += s * 0.012;
		own.add(h);
	}
	const legAt = (s: number, y: number, e = 0): R2 => {
		const [rx, rz, cz] = profile(LEG, THREE.MathUtils.clamp(y, 0.05, 0.87));
		return { rx: rx * (w ? 0.95 : 1) + e, rz: rz * (w ? 0.95 : 1) + e, cx: s * LEG_X, cz };
	};
	for (const s of [1, -1]) own.add(drape((y) => legAt(s, y), 0.87, 0.06, linen, { seg: 22 }));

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
				const full: R2 = { rx: r, rz: r * 1.04, cx: s * (LEG_X + 0.003), cz: -0.004 };
				if (!tuck || y > tuck + 0.08) return full;
				// tucked into a boot or bound under a shin guard: the cloth blouses over the top and lies on the leg below it
				const leg = legAt(s, y, 0.005);
				const f = THREE.MathUtils.smoothstep(y, tuck - 0.01, tuck + 0.08);
				return { rx: leg.rx + (full.rx - leg.rx) * f, rz: leg.rz + (full.rz - leg.rz) * f, cx: (leg.cx ?? 0) + ((full.cx ?? 0) - (leg.cx ?? 0)) * f, cz: (leg.cz ?? 0) + ((full.cz ?? 0) - (leg.cz ?? 0)) * f };
			};
			own.add(drape(R, 0.86, 0.11, mat, { seg: 28, sway: (k) => k * k * 0.01 }));
			if (t.tie) own.add(drape(() => ({ rx: 0.054, rz: 0.056, cx: s * (LEG_X + 0.003), cz: -0.004 }), 0.135, 0.11, cloth(m, t.tie), { seg: 20 }));
		}
	}

	/* -------- skirt */
	let skirtR: ((y: number) => R2) | null = null;
	if (o.skirt) {
		const k = o.skirt;
		const top = k.top ?? 1.1;
		const hem = k.hem ?? 0.03;
		const flare = k.flare ?? 0.3;
		const n = k.pleats ?? 0;
		const mat = k.figure === 'four' ? fourOrnaments(m, k.color) : k.stripes ? striped(m, k.stripes) : cloth(m, k.color);
		const R = (y: number): R2 => {
			const b = body(Math.max(y, 0.9));
			const f = Math.pow(Math.max(0, (top - y) / (top - hem)), 0.85);
			return { cz: b.cz, rx: b.rx + 0.02 + (flare - b.rx) * f * (y < top ? 1 : 0), rz: b.rz + 0.02 + (flare * 0.82 - b.rz) * f };
		};
		skirtR = R;
		const uv = k.stripes && n ? { u: n / k.stripes.length, v: 1 } : undefined;
		own.add(drape(R, top, hem, mat, { seg: n ? Math.max(96, n * 6) : 64, pleat: n ? { n, depth: (t) => 0.02 + t * 0.07 } : undefined, uv, sway: (t) => t * t * 0.022 }));
		if (k.band) {
			const bandMat = cloth(m, k.band);
			own.add(drape((y) => ({ ...R(y), rx: R(y).rx * 1.035 + 0.004, rz: R(y).rz * 1.035 + 0.004 }), hem + 0.07, hem - 0.004, bandMat, { seg: 64, sway: () => 0.022 }));
			own.add(drape((y) => grow(body(y), 0.026), top + 0.012, top - 0.03, bandMat));
		}
	}

	/* -------- robe */
	let surface: (y: number) => R2 = (y) => grow(body(y), 0.012);
	/** The outermost garment's body without the shoulders it carries over the arms: what armour is laced round. */
	let torso: (y: number) => R2 = surface;
	const beltY = o.belt?.y ?? (o.skirt && (o.skirt.top ?? 1.1) > 1.2 ? 1.27 : w ? 1.1 : 1.09);
	if (o.robe) {
		const r = o.robe;
		const ease = r.loose ? 0.03 : 0.016;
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
		const span = (SX / 0.186) * (o.armor ? 0.86 : 1);
		const RR = (y: number): R2 => {
			const t = RT(y);
			if (y < 1.3 || y > 1.478) return t;
			return { ...t, rx: Math.max(t.rx, profile(SHOULDER, y)[0] * span + (r.loose ? 0.01 : 0)) };
		};
		torso = RT;
		surface = RR;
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
		const robeSway = (y: number) => Math.max(0, (1.472 - y) / (1.472 - r.hem) - 0.55) * 0.045;
		// cut finely over the shoulders, where the line turns fast, and in 3 cm steps below
		const yokeFoot = Math.max(r.hem, 1.28);
		own.add(drape(RR, 1.472, yokeFoot, mat, { arc: arcOpen, step: 0.01, sway: (k) => robeSway(1.472 + (yokeFoot - 1.472) * k) }));
		if (r.hem < yokeFoot) own.add(drape(RR, yokeFoot, r.hem, mat, { arc: arcOpen, sway: (k) => robeSway(yokeFoot + (r.hem - yokeFoot) * k) }));
		const trim = cloth(m, r.trim ?? r.color);
		const tw = r.trimW ?? 0.045;
		const inner = o.inner ? cloth(m, o.inner) : null;
		if (r.collar === 'round') {
			// the Tang round collar: a narrow standing band, closed at the wearer's right
			own.add(drape((y) => grow(RR(Math.min(y, 1.472)), 0.012), 1.488, 1.452, trim, { seg: 40 }));
			if (inner) own.add(drape(() => ({ rx: 0.062, rz: 0.064, cz: -0.014 }), 1.5, 1.482, inner, { seg: 32 }));
			own.add(
				band(
					RR,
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
			own.add(band(RR, nape, tw, trim, 0.008));
			for (const s of [1, -1]) {
				const edge: [number, number][] = [
					[1.47, s * 2.3],
					[1.464, s * 1.3],
					[1.42, s * 0.66],
					[1.3, s * (GAP + 0.06)],
					[(1.3 + r.hem) / 2, s * (GAP + 0.03)],
					[r.hem + 0.005, s * (GAP + 0.03)]
				];
				if (inner) own.add(band(RR, edge.map(([y, a]): [number, number] => [y, a + s * 0.07]), tw + 0.02, inner, 0.004));
				own.add(band(RR, edge, tw, trim, 0.008));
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
				for (const p of [under, lap]) own.add(band(RR, p.map(([y, a]): [number, number] => [y + 0.004, a * 0.9]), tw + 0.026, inner, 0.003));
			}
			own.add(band(RR, under, tw, trim, 0.0055));
			own.add(band(RR, lap, tw, trim, 0.008));
			own.add(band(RR, nape, tw, trim, 0.008));
			// below the belt the front edge of a long robe runs on down to the hem
			if (r.hem < beltY - 0.12 && r.trim)
				own.add(
					band(
						RR,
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
		if (r.trim || r.fret) own.add(drape((y) => grow(RR(y), 0.005), r.hem + tw + (r.fret ? 0.02 : 0), r.hem - 0.003, r.fret ? fret(m, r.trim ?? r.color, r.fret) : trim, { arc, sway: () => 0.02 }));
		if (r.yoke) own.add(drape((y) => grow(RR(y), 0.006), 1.45, 1.345, cloth(m, r.yoke), { arc }));

		// sleeves: cut straight from the shoulder, as deep at the cuff as the rank allows
		const sleeveMat = r.sleeveBands ? banded(m, r.sleeveBands) : mat;
		const wide = r.sleeve > 0.085;
		arms.forEach((path) => {
			let a: (t: number) => number;
			let b: (t: number) => number;
			let len: number;
			let hang: number | undefined;
			if (pose === 'court') {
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
			// a great sleeve hanging from a lowered arm gathers in folds; held up, it falls flat
			const pleat = wide && pose !== 'court' ? { n: 6, depth: 0.08 } : undefined;
			const sw = wide ? 0.03 : 0.008;
			own.add(armTube(path, -0.06, len, a, b, sleeveMat, { hang, sway: sw, pleat, seg: wide ? 40 : 30, radial: wide ? 40 : 24 }));
			if (r.trim || r.cuff) own.add(armTube(path, len - 0.1, len + 0.004, (t) => a(t) + 0.004, (t) => b(t) + 0.004, r.cuff ? cloth(m, r.cuff) : trim, { hang: hang === undefined ? undefined : hang + 0.004, sway: sw, pleat, seg: 6, radial: wide ? 40 : 24 }));
			if (inner && wide) own.add(armTube(path, len - 0.05, len + 0.012, (t) => a(t) * 0.86, (t) => b(t) * 0.94, inner, { hang: hang === undefined ? undefined : hang * 0.94, sway: sw, seg: 4, radial: wide ? 40 : 24 }));
		});
	}

	/* -------- armour, over the robe */
	let outer = surface;
	if (o.armor) {
		const a = o.armor;
		const look = a.look ?? 'steel';
		const plates = lamellae(m, look, a.cord);
		const edge = cloth(m, a.cord);
		const strap = leather(m, '#3a2418');
		const WAIST = 1.085;
		const bell = a.bell ?? 0.085;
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
			return { cz: wst.cz, rx: wst.rx + 0.012 + Math.pow(f, 0.8) * bell, rz: wst.rz + 0.012 + Math.pow(f, 0.8) * bell * 0.9 };
		};
		outer = A;
		/** Rows of plates: each row hangs outside the foot of the row above it. */
		const rows = (R: (y: number) => R2, yTop: number, yBot: number, mat: THREE.Material, rowH: number, plateW: number, arc?: [number, number], swayK = 0) => {
			const step = rowH * 0.8;
			const n = Math.max(1, Math.round((yTop - yBot - rowH * 0.2) / step));
			const h = (yTop - yBot) / (n * 0.8 + 0.2);
			for (let i = 0; i < n; i++) {
				const y = yTop - i * h * 0.8;
				const y1 = y - h;
				const t0 = R(y);
				const t1 = R(y1);
				const frac = arc ? (arc[1] - arc[0]) / (Math.PI * 2) : 1;
				const count = Math.max(6, Math.round((frac * Math.PI * (t0.rx + t0.rz)) / plateW));
				own.add(loft([{ y, ...grow(t0, 0.008) }, { y: y1, ...grow(t1, -0.001) }], mat, { seg: 48, arc, uv: { u: count, v: 1 }, sway: swayK ? () => swayK : undefined }));
			}
		};
		if (a.kind === 'plate') {
			// 종장판갑: a rigid shell of long upright strips riveted edge to edge. It does not follow the waist; it stands on the hips.
			const shell = riveted(m, false);
			const S = (y: number): R2 => {
				const k = (1.42 - y) / (1.42 - a.skirt);
				const belly = Math.sin(k * Math.PI) * 0.012;
				const foot = Math.max(0, k - 0.8) * 0.12;
				return { cz: -0.004, rx: 0.186 + belly + foot, rz: 0.136 + belly + foot };
			};
			outer = S;
			own.add(drape(S, 1.42, a.skirt, shell, { uv: { u: 15, v: 3 } }));
			// the rim plates at top and hem (도련판), riveted across
			const rim = riveted(m, true);
			own.add(drape((yy) => grow(S(yy), 0.004), 1.425, 1.395, rim, { seg: 56, uv: { u: 14, v: 1 } }));
			own.add(drape((yy) => grow(S(yy), 0.004), a.skirt + 0.04, a.skirt - 0.002, rim, { seg: 56, uv: { u: 16, v: 1 } }));
			// it opens down the front: the right front plate laps the left
			own.add(band(S, [[1.41, 0.02], [a.skirt + 0.03, 0.02]], 0.022, m.greyIron, 0.005));
			// the tall plate that stands behind the neck (후경판), and a lower one at each side of it (측경판)
			own.add(
				loft(
					[
						{ y: 1.6, rx: 0.152, rz: 0.132, cz: -0.004 },
						{ y: 1.52, rx: 0.132, rz: 0.114, cz: -0.004 },
						{ y: 1.42, rx: 0.152, rz: 0.12, cz: -0.004 }
					],
					shell,
					{ arc: [1.9, Math.PI * 2 - 1.9], seg: 28, uv: { u: 5, v: 1 } }
				)
			);
			for (const s of [1, -1])
				own.add(
					loft(
						[
							{ y: 1.52, rx: 0.15, rz: 0.125, cz: -0.004 },
							{ y: 1.47, rx: 0.14, rz: 0.116, cz: -0.004 },
							{ y: 1.42, rx: 0.156, rz: 0.122, cz: -0.004 }
						],
						shell,
						{ arc: s > 0 ? [0.95, 1.9] : [-1.9, -0.95], seg: 14, uv: { u: 3, v: 1 } }
					)
				);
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
			rows(A, 1.405, 1.135, plates, 0.06, 0.027);
			// the waist: one row of long plates bowed in to the body (요찰)
			const hi = A(1.14);
			const mid = A(1.085);
			const lo = A(1.03);
			const count = Math.round((Math.PI * (mid.rx + mid.rz)) / 0.026);
			own.add(loft([{ y: 1.145, ...grow(hi, 0.009) }, { y: 1.085, ...grow(mid, 0.001) }, { y: 1.03, ...grow(lo, 0.006) }], plates, { seg: 48, uv: { u: count, v: 1 } }));
			// the skirt (상갑): larger plates, flaring over the hips and thighs
			rows(A, 1.04, a.skirt, plates, 0.078, 0.031, undefined, 0.005);
			own.add(drape((y) => grow(A(y), 0.004), a.skirt + 0.014, a.skirt - 0.024, edge, { sway: () => 0.012 }));
			own.add(drape((y) => grow(A(y), 0.011), 1.425, 1.4, edge));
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
			if (a.kind === 'mingguang') {
				// the two bright mirrors (圓護) that give the armour its name
				const mid = A(1.29);
				for (const s of [1, -1]) {
					const x = s * 0.076;
					const z = (mid.cz ?? 0) + Math.sqrt(Math.max(0, 1 - Math.pow(x / mid.rx, 2))) * mid.rz + 0.012;
					const disc = lump(m.blade, 0.064, 0.064, 0.017, x, 1.29, z, [0, s * 0.42, 0]);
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
				// the belly guard and the broad cloth band over it
				own.add(drape((y) => grow(A(y), 0.014), 1.17, 1.06, cloth(m, a.cord, { damask: true })));
				const belly = lump(m.blade, 0.07, 0.07, 0.016, 0, 1.115, (ringAt.cz ?? 0) + A(1.115).rz + 0.016);
				own.add(belly);
				const bellyRim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.004, 8, 40), m.gold);
				bellyRim.position.copy(belly.position);
				own.add(bellyRim);
				// a padded guard round the base of the neck (項護)
				own.add(drape((y) => ({ rx: 0.094 + (1.47 - y) * 0.5, rz: 0.086 + (1.47 - y) * 0.36, cz: -0.016 }), 1.475, 1.43, edge, { seg: 40 }));
			}
		}
		if (a.collar) {
			// 경갑: long plates standing round the neck and flaring to the jaw, open at the throat
			const C = (y: number): R2 => {
				const k = (y - 1.42) / 0.15;
				return { cz: -0.012, rx: 0.118 + k * 0.022 + (1 - k) * 0.03, rz: 0.104 + k * 0.03 + (1 - k) * 0.012 };
			};
			own.add(loft([{ y: 1.575, ...C(1.575) }, { y: 1.5, ...C(1.5) }, { y: 1.42, ...grow(C(1.42), 0.004) }], plates, { arc: [0.34, Math.PI * 2 - 0.34], seg: 44, uv: { u: 26, v: 1 } }));
			own.add(loft([{ y: 1.582, ...grow(C(1.58), 0.003) }, { y: 1.57, ...grow(C(1.57), 0.003) }], edge, { arc: [0.34, Math.PI * 2 - 0.34], seg: 44 }));
		}
		arms.forEach((path, i) => {
			const s = i === 0 ? 1 : -1;
			if (a.shoulders || a.kind === 'mingguang') {
				// rows from the point of the shoulder to above the elbow, each outside the one above
				const broad = a.kind === 'mingguang' ? 0.012 : 0;
				for (let k = 0; k < 5; k++) {
					const t0 = -0.04 + k * 0.094;
					const r0 = 0.083 + broad - k * 0.003;
					own.add(armTube(path, t0, t0 + 0.118, () => r0, (t) => r0 + 0.006 - (t - t0) * 0.06, plates, { uv: { u: 18, v: 1 }, seg: 3, radial: 22 }));
				}
				own.add(armTube(path, 0.43, 0.46, () => 0.074 + broad, () => 0.074 + broad, edge, { seg: 2, radial: 22 }));
				if (a.kind === 'mingguang') {
					const boss = lump(m.gold, 0.03, 0.03, 0.03, path.shoulder.x + s * 0.05, path.shoulder.y + 0.03, 0.03);
					own.add(boss);
				}
			}
			if (a.arms) {
				const guard = splints(m, look, a.cord);
				own.add(armTube(path, 0.58, 0.985, (t) => 0.056 - (t - 0.58) * 0.032, (t) => 0.058 - (t - 0.58) * 0.032, guard, { uv: { u: 9, v: 1 }, seg: 8, radial: 18 }));
				for (const t of [0.58, 0.97]) own.add(armTube(path, t, t + 0.022, () => 0.06 - (t - 0.58) * 0.032, () => 0.062 - (t - 0.58) * 0.032, edge, { seg: 2, radial: 18 }));
			}
		});
		if (a.legs) {
			for (const s of [1, -1]) rows((y) => legAt(s, y, 0.028 + Math.max(0, y - 0.6) * 0.04), Math.min(0.84, a.skirt + 0.1), 0.13, plates, 0.064, 0.028);
		}
		if (a.greaves) {
			const guard = splints(m, look, a.cord);
			for (const s of [1, -1]) {
				own.add(drape((y) => legAt(s, y, 0.02), 0.47, 0.12, guard, { seg: 24, uv: { u: 10, v: 1 } }));
				for (const y of [0.47, 0.14]) own.add(drape((yy) => legAt(s, yy, 0.024), y, y - 0.02, edge, { seg: 24 }));
			}
		}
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
			const wrap = c.wrap ?? 1.25;
			const R = (y: number): R2 => {
				const k = (1.46 - y) / (1.46 - hem);
				const under = outer(Math.min(y, 1.44));
				return { cz: -0.01, rx: Math.max(0.2 + k * 0.1, under.rx + 0.03), rz: Math.max(0.13 + k * 0.1, under.rz + 0.03) };
			};
			own.add(drape(R, 1.46, hem, cloth(m, c.color), { arc: [wrap, Math.PI * 2 - wrap], seg: 40, sway: (t) => t * t * 0.07 }));
			own.add(drape(() => ({ rx: 0.105, rz: 0.092, cz: -0.014 }), 1.475, 1.44, cloth(m, c.color), { seg: 32 }));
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
		// the top edge comes over the left shoulder, runs down across the breast and the back, and passes under the right arm
		const topAt = (a: number) => 1.235 + 0.237 * Math.pow((1 + Math.sin(a)) / 2, 1.4);
		const seg = 72;
		const rows = 46;
		const pos: number[] = [];
		const uv: number[] = [];
		const sway: number[] = [];
		const idx: number[] = [];
		for (let j = 0; j <= rows; j++) {
			for (let i = 0; i <= seg; i++) {
				const a = -Math.PI + (2 * Math.PI * i) / seg;
				const top = topAt(a);
				const y = top + (hem - top) * (j / rows);
				const r = R(y);
				pos.push((r.cx ?? 0) + r.rx * Math.sin(a), y, (r.cz ?? 0) + r.rz * Math.cos(a));
				uv.push(a * (r.rx + r.rz) * 0.5, y);
				sway.push(Math.max(0, 1.05 - y) * 0.04, 0, 0);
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
		const robeOver = new THREE.Mesh(geo, mat);
		robeOver.castShadow = true;
		robeOver.receiveShadow = true;
		own.add(robeOver);
		// the edge is hemmed with a band of the seam colour
		const edge: [number, number][] = [];
		for (let i = 0; i <= 24; i++) {
			const a = -Math.PI + (2 * Math.PI * i) / 24;
			edge.push([topAt(a) - 0.012, a]);
		}
		own.add(band(R, edge, 0.03, cloth(m, k.seam ?? `#${new THREE.Color(k.color).multiplyScalar(0.62).getHexString()}`), 0.003));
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
		foot.position.set(s * LEG_X, 0, 0);
		foot.rotation.y = s * 0.13;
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

	/* -------- hair and beard */
	const hair: Hair = o.hair ?? (o.head ? (o.head.seat === 'crown' ? 'bare' : 'none') : 'topknot');
	if (hair !== 'none') {
		// the hair lies on the skull: over the crown to a hairline across the brow, and down the back and sides to the nape
		if (hair !== 'sides') {
			const cap: Sec[] = [];
			for (let i = 0; i <= 12; i++) cap.push(headAt(0.2315 - (0.2315 - 0.166) * (i / 12), 0.006));
			own.add(loft(cap, hairMat, { seg: 36 }));
		}
		const back: Sec[] = [];
		for (let i = 0; i <= 10; i++) back.push(headAt(0.17 - (0.17 - 0.052) * (i / 10), 0.006));
		own.add(loft(back, hairMat, { seg: 28, arc: [1.22, Math.PI * 2 - 1.22] }));
		const bun = (x: number, y: number, z: number, r: number, sy = 1) => own.add(lump(hairMat, r, r * sy, r, x, y, z));
		if (hair === 'topknot') {
			bun(0, Y.top + 0.022, -0.012, 0.03, 1.25);
			const tie = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20), cloth(m, o.inner ?? '#8d1217'));
			tie.rotation.x = Math.PI / 2;
			tie.position.set(0, Y.top + 0.004, -0.012);
			own.add(tie);
		} else if (hair === 'updo') {
			bun(0, Y.top + 0.03, -0.02, 0.055, 0.8);
			bun(0, Y.top - 0.01, -0.07, 0.05, 0.9);
		} else if (hair === 'high') {
			// 高髻: the hair drawn up into one tall knot on the crown
			bun(0, Y.top + 0.012, -0.02, 0.058, 0.7);
			bun(0, Y.top + 0.075, -0.024, 0.05, 1.35);
		} else if (hair === 'chignon') {
			// the tall looped chignon of a Tang lady, pinned with a gold comb
			for (const s of [1, -1]) {
				const loop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.02, 10, 24), hairMat);
				loop.position.set(s * 0.03, Y.top + 0.07, -0.02);
				loop.rotation.y = s * 0.5;
				own.add(loop);
			}
			bun(0, Y.top + 0.01, -0.02, 0.05, 0.7);
			const comb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.004), m.gold);
			comb.position.set(0, Y.top + 0.02, 0.045);
			comb.rotation.x = -0.4;
			own.add(comb);
		} else if (hair === 'wound') {
			// Silla: braids wound round the head, threaded with coloured silk and pearls
			const braid = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.02, 10, 40), hairMat);
			braid.rotation.x = Math.PI / 2 + 0.22;
			braid.position.set(0, Y.top - 0.045, -0.008);
			braid.scale.set(1, 1.12, 1);
			own.add(braid);
			for (let i = 0; i < 16; i++) {
				const ang = (i / 16) * Math.PI * 2;
				const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), i % 4 === 0 ? cloth(m, '#b3261a') : m.jade);
				pearl.position.set(Math.sin(ang) * 0.1, Y.top - 0.045 - Math.cos(ang) * 0.022, -0.008 + Math.cos(ang) * 0.112);
				own.add(pearl);
			}
		} else if (hair === 'coil' || hair === 'braid') {
			if (hair === 'coil') {
				// Baekje: an unmarried woman's braid coiled on the crown with one tail left down the back
				const coil = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.02, 10, 28), hairMat);
				coil.rotation.x = Math.PI / 2;
				coil.position.set(0, Y.top + 0.012, -0.012);
				own.add(coil);
			}
			// one braid down the back, lying on what is worn
			const n = hair === 'coil' ? 12 : 16;
			let end = new THREE.Vector3();
			for (let i = 0; i < n; i++) {
				const y = 1.52 - i * 0.034;
				const s = outer(Math.min(y, 1.46));
				const z = Math.min(-0.1, (s.cz ?? 0) - s.rz - 0.02);
				end = new THREE.Vector3((i % 2 ? 1 : -1) * 0.004, y, z);
				own.add(lump(hairMat, 0.02 - i * 0.0006, 0.022, 0.017, end.x, end.y, end.z));
			}
			if (o.ribbon) {
				const silk = cloth(m, o.ribbon);
				own.add(lump(silk, 0.02, 0.012, 0.016, 0, end.y - 0.012, end.z));
				for (const s of [1, -1]) {
					const tail = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(0, end.y - 0.015, end.z - 0.004), new THREE.Vector3(s * 0.02, end.y - 0.09, end.z - 0.012), new THREE.Vector3(s * 0.03, end.y - 0.18, end.z - 0.012)], width: 0.022, face: new THREE.Vector3(0, 0, -1), twist: s * 0.4, sway: 0.03, swayPow: 1.3, segU: 2, segV: 14, uv: 'metres' }), silk);
					own.add(tail);
				}
			}
		} else if (hair === 'loose') {
			own.add(drape((y) => ({ cz: -0.012, rx: 0.086 + (Y.top - y) * 0.06, rz: 0.102 + (Y.top - y) * 0.06 }), Y.top - 0.04, 1.2, hairMat, { arc: [1.5, Math.PI * 2 - 1.5], seg: 24, sway: (t) => t * t * 0.012 }));
		}
	}
	if (o.beard) {
		// from the lip and the line of the jaw down to a point
		const secs: Sec[] = [];
		for (let i = 0; i <= 5; i++) secs.push(headAt(0.036 - 0.036 * (i / 5), 0.004));
		const steps = 6;
		for (let i = 1; i <= steps; i++) {
			const k = i / steps;
			secs.push({ y: chin - o.beard * k, rx: 0.03 * (1 - k * 0.8) + 0.006, rz: 0.03 * (1 - k * 0.75) + 0.006, cz: 0.046 * HS - k * 0.012 });
		}
		own.add(loft(secs, hairMat, { arc: [-1.05, 1.05], seg: 20 }));
	}
	if (o.headband) {
		const silk = cloth(m, o.headband);
		const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.0845, 0.086, 0.026, 40, 1, true), silk);
		hb.scale.z = 1.25;
		hb.position.set(0, Y.head + 0.052, -0.006);
		hb.rotation.x = -0.1;
		own.add(hb);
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
			own.add(tail);
		}
	}
	if (o.head) {
		// a cap rests on the crown of the head, a crown's band on the brow, a helmet's rim just above the eyes
		const piece = o.head.make(m);
		if (o.head.scale) piece.scale.setScalar(o.head.scale);
		piece.position.y = Y.top - (o.head.seat === 'cap' ? 0.048 : o.head.seat === 'crown' ? 0.075 : 0.083) + (o.head.lift ?? 0);
		piece.position.z = -0.004;
		own.add(piece);
	}

	const hipAt = outer(1.0);
	const fig: Figure = { group: g, hip: new THREE.Vector3(hipAt.rx + 0.02, 1.0, 0.02), top: Y.top, pose, hands: wristOf, surface: outer };
	if (o.extras) for (const x of o.extras(m, fig)) own.add(x);
	// the clothes, the crown and what is carried go to the card as one mesh per material: a hall of a hundred figures is a few thousand draws, not tens of thousands
	g.add(fuse(own));

	g.scale.setScalar((o.height ?? H0) / H0);
	return g;
}

/** The length of a hand, for placing what it holds. */
export const HAND_LENGTH = HAND;
