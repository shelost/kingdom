import * as THREE from 'three';
import { CEL, brushTexture, celMaterial, celSync, inkMaterial, type CelOpts, type Tones } from './cel';
import { capsule, cone, creases, ellipsoid, noise3, sculpt, sculptGeometry, smax, smin, sphere, type Field, type V3 } from './field';

/**
 * The man the sky sent down, after the prologue's paintings of him: tall, in layered white robes
 * with wide sleeves and a grey sash, a pale fur stole over both shoulders and down the front, long
 * loose black hair and a full black beard. He is sculpted as soft volumes and painted with the same
 * cel tones and inked line as Hallakgungi, so the two stand in one picture.
 *
 * He is not rigged bone by bone. He comes in a few pieces that turn against each other (the body
 * above the sash, the head, each arm), which is what the waking scene asks of him: lying where he
 * fell, pushing himself up out of the snow, standing with his back to us on the crater rim.
 * Figure space: feet at the origin, facing +z.
 */

const WAIST: V3 = [0, 1.12, 0];
const NECK: V3 = [0, 1.63, -0.02];
const EYES: V3 = [0, 1.755, 0.0];
const SHOULDER: V3 = [0.215, 1.535, -0.012];

export const HWANUNG = { height: 1.89, eyes: EYES, waist: WAIST[1], shoulder: SHOULDER };

const PALETTE = {
	// whites that stay paint: a robe brighter than this turns into a lamp against sunlit snow
	robe: { hi: '#ecebe6', lit: '#d9dbdc', shade: '#a3adc2', deep: '#76829c' },
	fur: { hi: '#f0ece2', lit: '#e3ddd0', shade: '#b9b1a2', deep: '#8c8476' },
	sash: { hi: '#aab3c0', lit: '#8791a1', shade: '#5c6676', deep: '#3a4250' },
	skin: { hi: '#f7d3ad', lit: '#e2a878', shade: '#bd774a', deep: '#7c4426' },
	hair: { hi: '#4a4756', lit: '#1d1c22', shade: '#0f0e12', deep: '#050506' }
} satisfies Record<string, Tones>;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ramp = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);

/* ------------------------------------------------------------------ the robes */

/** The whole robe as one soft body: skirt, waist, chest, shoulders. Cut in two at the sash. */
function robe(x: number, y: number, z: number): number {
	// wider across than deep
	const zz = z / 0.8;
	// the skirt flares to the ground, in long folds that deepen toward the hem
	const a = Math.atan2(x, zz);
	const low = smooth(ramp(1.08 - y, 0, 0.9));
	const fold = (Math.sin(a * 9 + Math.sin(y * 4.2) * 0.9) * 0.6 + Math.sin(a * 15 + 1.7) * 0.4) * 0.016 * low;
	let d = cone(x, y, zz, 0, 1.14, 0, 0, 0.0, 0, 0.16, 0.37) - fold;
	// the front edge of the outer robe, lapped left over right
	d = smin(d, capsule(x, y, zz, 0.035, 1.08, 0.2, 0.06, 0.06, 0.4, 0.02) - 0.006, 0.03);
	// chest and back
	d = smin(d, ellipsoid(x, y, z, 0, 1.36, -0.004, 0.225, 0.27, 0.142), 0.07);
	// shoulders, broad and a little sloped
	const ax = Math.abs(x);
	d = smin(d, capsule(ax, y, z, 0, 1.565, -0.012, 0.19, 1.535, -0.012, 0.074), 0.05);
	// the neck of the robe
	d = smin(d, cone(x, y, z, 0, 1.5, -0.012, 0, 1.63, -0.02, 0.085, 0.06), 0.03);
	return Math.max(d, 0.02 - y);
}

/** Below the sash, closed over at the waist by a dome the body above turns on when he bends or sits up. */
const skirt: Field = (x, y, z) => smin(Math.max(robe(x, y, z), y - 1.19), ellipsoid(x, y, z, 0, 1.13, -0.004, 0.19, 0.15, 0.14), 0.03);
/** Above it; it runs a hand's width down inside the skirt so a bow at the waist opens no gap. */
const torso: Field = (x, y, z) => Math.max(robe(x, y, z) + 0.004, 1.02 - y);

/** The sash: a band of the robe's own shape, proud of it, and the knot in front. */
const sash: Field = (x, y, z) => {
	let d = smax(robe(x, y, z) - 0.013, Math.abs(y - 1.125) - 0.034, 0.012);
	d = smin(d, ellipsoid(x, y, z, 0.03, 1.12, 0.148, 0.04, 0.03, 0.026), 0.012);
	// two short ends hanging from the knot
	d = smin(d, cone(x, y, z, 0.02, 1.1, 0.152, 0.0, 0.84, 0.19, 0.016, 0.022), 0.008);
	d = smin(d, cone(x, y, z, 0.045, 1.1, 0.152, 0.075, 0.9, 0.185, 0.016, 0.02), 0.008);
	return d;
};

/** The fur stole: over both shoulders, round the back of the neck, and down the front to the hips. */
const stole: Field = (x, y, z) => {
	const ax = Math.abs(x);
	// the mantle over the shoulder
	let d = ellipsoid(ax, y, z, 0.18, 1.565, -0.01, 0.135, 0.062, 0.14);
	// round the back of the neck
	d = smin(d, capsule(ax, y, z, 0, 1.6, -0.125, 0.15, 1.585, -0.08, 0.062), 0.04);
	// down the front, either side of the opening
	d = smin(d, cone(ax, y, z, 0.15, 1.56, 0.07, 0.115, 1.3, 0.158, 0.07, 0.062), 0.05);
	d = smin(d, cone(ax, y, z, 0.115, 1.3, 0.158, 0.105, 0.97, 0.19, 0.062, 0.05), 0.04);
	// tufts: the fur is long and stands off unevenly
	const tuft = noise3(x * 34, y * 12, z * 34) * 0.62 + noise3(x * 80 + 3, y * 30, z * 80 + 7) * 0.38;
	return d - (tuft - 0.42) * 0.024;
};

/** One wide sleeve hanging from the shoulder, in the arm's own space (the shoulder at the origin). `s` is +1 for his left. */
function sleeveField(s: number): Field {
	return (x, y, z) => {
		const px = x * s;
		// the arm inside, then the bell of the sleeve opening toward the cuff
		let d = cone(px, y, z, 0, 0, 0, 0.05, -0.33, 0.01, 0.086, 0.092);
		d = smin(d, cone(px, y, z, 0.05, -0.33, 0.01, 0.062, -0.64, 0.045, 0.092, 0.132), 0.05);
		// flatter than round, and creased along its length
		const a = Math.atan2(px - 0.055, z - 0.02);
		const fold = Math.sin(a * 5 + y * 7) * 0.012 * smooth(ramp(-y, 0.1, 0.6));
		d = d * 0.9 + Math.abs(px - 0.055 - (-y) * 0.02) * 0.02 - fold;
		return Math.max(d, -0.66 - y);
	};
}

function handField(s: number): Field {
	return (x, y, z) => {
		const px = x * s;
		let d = ellipsoid(px, y, z, 0.064, -0.7, 0.05, 0.036, 0.062, 0.03);
		// the thumb, and the fingers as one soft mass
		d = smin(d, capsule(px, y, z, 0.04, -0.69, 0.07, 0.03, -0.745, 0.086, 0.013), 0.012);
		d = smin(d, ellipsoid(px, y, z, 0.066, -0.765, 0.056, 0.03, 0.034, 0.022), 0.02);
		// the wrist, up inside the sleeve
		return smin(d, capsule(px, y, z, 0.062, -0.6, 0.045, 0.063, -0.67, 0.048, 0.028), 0.02);
	};
}

/* ------------------------------------------------------------------ the head */

/** Head space: the origin between the eyes, y up, z out of the face. A grown man's head: a longer jaw than the boy's. */
function skullOf(x: number, y: number, z: number): number {
	let d = ellipsoid(x, y, z, 0, 0.034, -0.012, 0.082, 0.098, 0.103);
	d = smin(d, ellipsoid(x, y, z, 0, -0.04, 0.018, 0.067, 0.086, 0.072), 0.04);
	return d;
}

const headSkin: Field = (x, y, z) => {
	const ax = Math.abs(x);
	let d = skullOf(x, y, z);
	// chin and the corners of the jaw
	d = smin(d, sphere(x, y, z, 0, -0.114, 0.056, 0.024), 0.026);
	d = smin(d, sphere(ax, y, z, 0.05, -0.07, -0.004, 0.02), 0.03);
	// cheekbones, a brow that overhangs
	d = smin(d, ellipsoid(ax, y, z, 0.05, -0.022, 0.05, 0.022, 0.02, 0.022), 0.026);
	d = smin(d, capsule(ax, y, z, 0.012, 0.024, 0.09, 0.052, 0.022, 0.07, 0.0095), 0.02);
	// the hollows of the eyes
	d = smax(d, -ellipsoid(ax, y, z, 0.038, -0.002, 0.102, 0.024, 0.013, 0.017), 0.016);
	// a straight, strong nose
	let nose = cone(x, y, z, 0, 0.012, 0.09, 0, -0.04, 0.112, 0.0072, 0.01);
	nose = smin(nose, sphere(x, y, z, 0, -0.045, 0.114, 0.0105), 0.008);
	nose = smin(nose, sphere(ax, y, z, 0.012, -0.05, 0.1, 0.0078), 0.008);
	d = smin(d, nose, 0.012);
	// the mouth, under the moustache
	d = smin(d, ellipsoid(x, y, z, 0, -0.076, 0.078, 0.03, 0.02, 0.022), 0.02);
	// ears
	d = smin(d, ellipsoid(ax, y, z, 0.083, -0.012, -0.012, 0.009, 0.033, 0.02), 0.008);
	// the neck, down into the collar
	d = smin(d, cone(x, y, z, 0, -0.07, -0.022, 0, -0.2, -0.034, 0.047, 0.055), 0.03);
	return Math.max(d, -0.22 - y);
};

/** Everything on the face that is hair: beard, moustache, brows, and the lash line of lowered eyes. */
const whiskers: Field = (x, y, z) => {
	const ax = Math.abs(x);
	const skin = headSkin(x, y, z);
	// the beard is a coat over the jaw: within a finger of the skin, below the cheekbone, in front of the ear
	const region = Math.max(y + 0.052 + ax * 0.12, -(z + 0.004) + ax * 0.2, -0.165 - y);
	const coat = 0.011 + 0.012 * smooth(ramp(-y, 0.085, 0.13));
	let d = smax(skin - coat, region, 0.01);
	// it comes to a point below the chin
	d = smin(d, cone(x, y, z, 0, -0.118, 0.058, 0, -0.168, 0.05, 0.03, 0.012), 0.016);
	// the moustache, down round the corners of the mouth
	d = smin(d, capsule(ax, y, z, 0.004, -0.063, 0.098, 0.034, -0.078, 0.082, 0.0088), 0.006);
	d = smin(d, capsule(ax, y, z, 0.034, -0.078, 0.082, 0.04, -0.104, 0.07, 0.0075), 0.006);
	// the lower lip stays clear
	d = smax(d, -ellipsoid(x, y, z, 0, -0.087, 0.094, 0.017, 0.0065, 0.012), 0.004);
	// brows: thick at the root, thinning out and up to the temple
	d = Math.min(d, cone(ax, y, z, 0.012, 0.0235, 0.0985, 0.036, 0.0305, 0.091, 0.0052, 0.0044));
	d = Math.min(d, cone(ax, y, z, 0.036, 0.0305, 0.091, 0.057, 0.0265, 0.0765, 0.0044, 0.0022));
	// lashes: his eyes are shut, each lid a shallow downward curve
	d = Math.min(d, capsule(ax, y, z, 0.018, -0.0025, 0.0925, 0.035, -0.0065, 0.0895, 0.002));
	d = Math.min(d, capsule(ax, y, z, 0.035, -0.0065, 0.0895, 0.053, -0.002, 0.0785, 0.002));
	return d - (noise3(x * 150, y * 150, z * 150) - 0.5) * 0.004;
};

/** Long loose hair: over the skull, down the back to the shoulder blades, a lock before each shoulder. */
const hairMass: Field = (x, y, z) => {
	const ax = Math.abs(x);
	let d = skullOf(x, y, z) - 0.012;
	// the hairline: high over the brow, running down and back over the temples to pass above the ears
	const front = 0.082 - 0.012 * smooth(ramp(ax, 0.02, 0.07));
	const line = front - (0.078 - z) * 0.95;
	d = smax(d, line - y, 0.012);
	// the fall down the back
	d = smin(d, cone(x, y, z, 0, 0.0, -0.085, 0, -0.26, -0.12, 0.085, 0.118) * 0.92 + Math.abs(z + 0.1) * 0.06, 0.04);
	d = smin(d, cone(x, y, z, 0, -0.26, -0.12, 0, -0.5, -0.13, 0.118, 0.07), 0.04);
	// the locks that come forward over the stole, from behind the ears
	d = smin(d, cone(ax, y, z, 0.094, -0.01, -0.035, 0.122, -0.2, 0.035, 0.026, 0.034), 0.03);
	d = smin(d, cone(ax, y, z, 0.122, -0.2, 0.035, 0.112, -0.4, 0.085, 0.034, 0.015), 0.02);
	return d;
};

/** The same mass combed: long grooves running down. */
const hairStrands: Field = (x, y, z) => {
	const a = Math.atan2(x, z + 0.02);
	const wob = noise3(a * 2.4 + 1.3, y * 9, 2.7) * 2.6;
	const groove = Math.sin(a * 26 + wob) * 0.62 + Math.sin(a * 47 + wob * 1.8 + 0.9) * 0.38;
	return hairMass(x, y, z) - groove * 0.0022;
};

/* ------------------------------------------------------------------ the figure */

export type Fallen = {
	group: THREE.Group;
	/** The skirt of the robe. Flatten it (scale.z) when he lies on his back. */
	lower: THREE.Group;
	/** Everything above the sash, turning at the waist. */
	upper: THREE.Group;
	head: THREE.Group;
	/** Each arm, turning at its shoulder: his left, his right. */
	armL: THREE.Group;
	armR: THREE.Group;
	/** A point between his eyes, for a camera that sees what he sees. */
	eye: THREE.Object3D;
	/** The outer robe off his shoulders, loose in the wind. Hidden while he lies. */
	cape: THREE.Group;
	/** Seconds, the frame time, and the wind (0…1) with the way it blows in the world. */
	tick(t: number, dt: number, wind: number, toward?: THREE.Vector3): void;
	dispose(): void;
};

const WIND = new THREE.Vector3(-0.9, 0.05, -0.3).normalize();

export function hwanung(): Fallen {
	const group = new THREE.Group();
	group.name = 'hwanung';
	const brush = brushTexture(23);
	const owned: { dispose(): void }[] = [brush];

	const cel = (tones: Tones, o: Partial<CelOpts> = {}) => {
		const m = celMaterial({ ...tones, brush, ...o });
		owned.push(m);
		return m;
	};
	const ink = (c: string, w: number) => {
		const m = inkMaterial(c, w);
		owned.push(m);
		return m;
	};
	const mats = {
		robe: cel(PALETTE.robe, { brushScale: 5, brushAmt: 0.07, edge: 0.3, turn: [0.1, -0.5, 0.72], hiAmt: 0.75, rim: '#ffffff', rimAmt: 0.55, crease: 1 }),
		fur: cel(PALETTE.fur, { brushScale: [26, 9], brushAmt: 0.16, edge: 0.6, turn: [0.1, -0.5, 0.7], hiAmt: 0.7, rim: '#fff6df', rimAmt: 0.6, crease: 0.75, soft: 0.05 }),
		sash: cel(PALETTE.sash, { brushScale: 12, brushAmt: 0.16, edge: 0.35, turn: [0.1, -0.5, 0.8], hiAmt: 0.5, rim: '#d5dde8', rimAmt: 0.4 }),
		skin: cel(PALETTE.skin, { brushScale: 9, brushAmt: 0.05, edge: 0.05, soft: 0.02, turn: [0.04, -0.6, 0.86], hiAmt: 0.4, glow: '#d2532a', glowAmt: 0.35, rim: '#ffe6c8', rimAmt: 0.45, crease: 0.8 }),
		hair: cel(PALETTE.hair, { brushScale: 14, brushAmt: 0.24, edge: 0.5, turn: [0.4, -0.5, 0.9], hiAmt: 0.45, rim: '#7a7388', rimAmt: 0.45 }),
		cloth: cel(PALETTE.robe, { brushScale: 5, brushAmt: 0.08, edge: 0.3, turn: [0.1, -0.5, 0.72], hiAmt: 0.75, rim: '#ffffff', rimAmt: 0.5, side: THREE.DoubleSide, inner: 0.86 }),
		lock: cel(PALETTE.hair, { brushScale: 14, brushAmt: 0.24, edge: 0.5, turn: [0.4, -0.5, 0.9], hiAmt: 0.45, rim: '#7a7388', rimAmt: 0.45, side: THREE.DoubleSide, inner: 0.9 })
	};
	const inks = { robe: ink('#4d5669', 1.1), fur: ink('#6d5f4c', 0.9), sash: ink('#252b36', 0.9), skin: ink('#5a2c16', 0.85), hair: ink('#020203', 1) };

	const meshes: THREE.Mesh[] = [];
	/** A sculpted piece and its outline, moved so `pivot` sits at its parent's origin. */
	const carve = (parent: THREE.Object3D, f: Field, box: { min: V3; max: V3; cell: number; normals?: Field }, pivot: V3, mat: THREE.Material, line: THREE.Material, reach = 0.014) => {
		const s = sculpt(f, box);
		const g = sculptGeometry(s);
		g.setAttribute('shade', new THREE.BufferAttribute(creases(s, f, reach), 1));
		g.translate(-pivot[0], -pivot[1], -pivot[2]);
		const m = new THREE.Mesh(g, mat);
		m.castShadow = true;
		m.receiveShadow = true;
		const o = new THREE.Mesh(g, line);
		parent.add(m, o);
		meshes.push(m);
		return m;
	};

	// below the sash
	const lower = new THREE.Group();
	group.add(lower);
	carve(lower, skirt, { min: [-0.46, 0, -0.4], max: [0.46, 1.32, 0.46], cell: 0.012 }, [0, 0, 0], mats.robe, inks.robe, 0.03);

	// above it
	const upper = new THREE.Group();
	upper.position.set(...WAIST);
	group.add(upper);
	const chest = carve(upper, torso, { min: [-0.34, 1.0, -0.22], max: [0.34, 1.68, 0.22], cell: 0.011 }, WAIST, mats.robe, inks.robe, 0.025);
	celSync(chest);
	carve(upper, sash, { min: [-0.26, 0.8, -0.2], max: [0.26, 1.2, 0.26], cell: 0.007 }, WAIST, mats.sash, inks.sash);
	carve(upper, stole, { min: [-0.38, 0.88, -0.26], max: [0.38, 1.72, 0.3], cell: 0.0085 }, WAIST, mats.fur, inks.fur, 0.03);

	const arm = (s: number) => {
		const g = new THREE.Group();
		g.position.set(SHOULDER[0] * s, SHOULDER[1] - WAIST[1], SHOULDER[2] - WAIST[2]);
		upper.add(g);
		const box = { min: [s > 0 ? -0.12 : -0.26, -0.82, -0.2] as V3, max: [s > 0 ? 0.26 : 0.12, 0.12, 0.24] as V3 };
		carve(g, sleeveField(s), { ...box, cell: 0.0095 }, [0, 0, 0], mats.robe, inks.robe, 0.025);
		carve(g, handField(s), { min: [s > 0 ? 0 : -0.13, -0.82, -0.02], max: [s > 0 ? 0.13 : 0, -0.58, 0.12], cell: 0.0045 }, [0, 0, 0], mats.skin, inks.skin);
		return g;
	};
	const armL = arm(1);
	const armR = arm(-1);

	const head = new THREE.Group();
	head.position.set(NECK[0] - WAIST[0], NECK[1] - WAIST[1], NECK[2] - WAIST[2]);
	upper.add(head);
	// the head is sculpted in head space, then set where the eyes are, relative to the neck it turns on
	const inHead: V3 = [NECK[0] - EYES[0], NECK[1] - EYES[1], NECK[2] - EYES[2]];
	carve(head, headSkin, { min: [-0.11, -0.224, -0.13], max: [0.11, 0.145, 0.135], cell: 0.004 }, inHead, mats.skin, inks.skin, 0.012);
	carve(head, whiskers, { min: [-0.1, -0.19, -0.03], max: [0.1, 0.05, 0.125], cell: 0.0032 }, inHead, mats.hair, inks.hair, 0.006);
	carve(head, hairMass, { min: [-0.2, -0.56, -0.3], max: [0.2, 0.16, 0.16], cell: 0.0062, normals: hairStrands }, inHead, mats.hair, inks.hair, 0.012);

	const eye = new THREE.Object3D();
	eye.position.set(-inHead[0], -inHead[1], -inHead[2] + 0.02);
	head.add(eye);

	// loose things the wind takes: strips hung by their top edge, laid out again every frame.
	// Hair hangs from the back of the head; the outer robe hangs off the shoulders as a cape.
	type Strip = { mesh: THREE.Mesh; parent: THREE.Object3D; root: V3; len: number; width: number; phase: number; fan: number; catchWind: number };
	const SEG = 16;
	const strips: Strip[] = [];
	const strip = (parent: THREE.Object3D, mat: THREE.Material, root: V3, len: number, width: number, phase: number, fan: number, catchWind: number) => {
		const geo = new THREE.PlaneGeometry(1, 1, 1, SEG);
		geo.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
		const mesh = new THREE.Mesh(geo, mat);
		mesh.frustumCulled = false;
		mesh.castShadow = true;
		parent.add(mesh);
		strips.push({ mesh, parent, root, len, width, phase, fan, catchWind });
		return mesh;
	};
	const LOCKS = 9;
	for (let i = 0; i < LOCKS; i++) {
		const u = i / (LOCKS - 1) - 0.5;
		strip(head, mats.lock, [u * 0.19 - inHead[0], 0.02 - Math.abs(u) * 0.05 - inHead[1], -0.1 + Math.abs(u) * 0.05 - inHead[2]], 0.5 + 0.12 * Math.sin(i * 2.1), 0.05 + 0.014 * Math.cos(i * 1.7), i * 1.37, u * 0.5, 1);
	}
	// the cape is one cloth: a row of chains hung along the shoulders, skinned across
	const cape = new THREE.Group();
	upper.add(cape);
	const COLS = 11;
	const capeGeo = new THREE.PlaneGeometry(1, 1, COLS - 1, SEG);
	capeGeo.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(capeGeo.attributes.position.count), 1));
	const capeMesh = new THREE.Mesh(capeGeo, mats.cloth);
	capeMesh.frustumCulled = false;
	capeMesh.castShadow = true;
	// no inked hull: an open sheet has no inside to grow one from
	cape.add(capeMesh);
	const chains = Array.from({ length: COLS }, (_, i) => {
		const u = i / (COLS - 1) - 0.5;
		return {
			// round the back of the shoulders, under the fur
			root: [u * 0.56, 1.545 - WAIST[1] - Math.abs(u) * 0.09, -0.1 - Math.cos(u * Math.PI) * 0.055] as V3,
			// longest down the middle, torn shorter and uneven at the edges
			len: 1.3 + 0.16 * Math.cos(u * 3.1) + 0.07 * Math.sin(i * 2.7) - (i % 3 === 1 ? 0.09 : 0),
			phase: 2 + u * 2.4,
			fan: u * 1.25
		};
	});

	const down = new THREE.Vector3();
	const q = new THREE.Quaternion();
	const blow = new THREE.Vector3();
	const side = new THREE.Vector3();
	const across = new THREE.Vector3();

	return {
		group,
		lower,
		upper,
		head,
		armL,
		armR,
		eye,
		cape,
		tick(t, _dt, wind, toward) {
			CEL.time.value = t;
			const w = clamp01(wind);
			let last: THREE.Object3D | null = null;
			for (const l of strips) {
				if (!l.mesh.visible || !l.parent.visible) continue;
				// gravity and the wind as the strip's parent feels them: the strip is laid out in that space
				if (l.parent !== last) {
					last = l.parent;
					l.parent.getWorldQuaternion(q).invert();
					blow.copy(toward ?? WIND).applyQuaternion(q);
					down.set(0, -1, 0).applyQuaternion(q);
					across.crossVectors(down, blow);
					if (across.lengthSq() < 1e-4) across.set(1, 0, 0);
					across.normalize();
				}
				const pos = l.mesh.geometry.attributes.position as THREE.BufferAttribute;
				const gust = 0.72 + 0.28 * Math.sin(t * 1.3 + l.phase);
				const pull = w * gust * l.catchWind;
				let cx = l.root[0];
				let cy = l.root[1];
				let cz = l.root[2];
				const step = l.len / SEG;
				for (let j = 0; j <= SEG; j++) {
					const s = j / SEG;
					// it hangs, and the further down it the more the wind has it; a wave runs down its length
					const lift = pull * smooth(s) * 0.94;
					const wave = Math.sin(t * (4 + w * 5) - s * 6.5 + l.phase) * s * (0.1 + 0.42 * pull);
					const fan = l.fan * s * (0.25 + 0.75 * (1 - pull));
					let dx = down.x * (1 - lift) + blow.x * lift + across.x * (wave + fan * 0.3) + blow.x * wave * 0.25;
					let dy = down.y * (1 - lift) + blow.y * lift + across.y * (wave + fan * 0.3) + pull * 0.16 * s;
					let dz = down.z * (1 - lift) + blow.z * lift + across.z * (wave + fan * 0.3) + blow.z * wave * 0.25;
					const n = Math.hypot(dx, dy, dz) || 1;
					dx /= n;
					dy /= n;
					dz /= n;
					if (j > 0) {
						cx += dx * step;
						cy += dy * step;
						cz += dz * step;
					}
					// the strip's width lies across both its own run and the way it is seen from behind
					side.set(dx, dy, dz).cross(blow.lengthSq() > 0 && lift > 0.3 ? down : across);
					if (side.lengthSq() < 1e-5) side.copy(across);
					side.normalize();
					const half = l.width * 0.5 * (1 - 0.55 * s * s) * (1 + 0.5 * s * Math.abs(l.fan));
					// PlaneGeometry rows run from the top down, two vertices a row
					pos.setXYZ(j * 2, cx - side.x * half, cy - side.y * half, cz - side.z * half);
					pos.setXYZ(j * 2 + 1, cx + side.x * half, cy + side.y * half, cz + side.z * half);
				}
				pos.needsUpdate = true;
				l.mesh.geometry.computeVertexNormals();
			}
			if (cape.visible) {
				cape.getWorldQuaternion(q).invert();
				blow.copy(toward ?? WIND).applyQuaternion(q);
				down.set(0, -1, 0).applyQuaternion(q);
				across.crossVectors(down, blow);
				if (across.lengthSq() < 1e-4) across.set(1, 0, 0);
				across.normalize();
				const pos = capeGeo.attributes.position as THREE.BufferAttribute;
				for (let i = 0; i < COLS; i++) {
					const c = chains[i];
					const gust = 0.74 + 0.26 * Math.sin(t * 1.1 + c.phase * 0.6);
					const pull = w * gust * 0.8;
					let cx = c.root[0];
					let cy = c.root[1];
					let cz = c.root[2];
					const step = c.len / SEG;
					for (let j = 0; j <= SEG; j++) {
						const s = j / SEG;
						// the top hangs off the shoulders whatever the wind does; the hem is the wind's
						const lift = pull * smooth(clamp01(s * 1.25 - 0.12)) * 0.9;
						const wave = Math.sin(t * (2.6 + w * 3.4) - s * 5.2 + c.phase) * s * (0.05 + 0.34 * pull);
						const fan = c.fan * s * (0.3 + 0.4 * (1 - pull));
						let dx = down.x * (1 - lift) + blow.x * lift + across.x * (wave + fan) - blow.x * 0.12 * (1 - lift);
						let dy = down.y * (1 - lift) + blow.y * lift + across.y * (wave + fan) + pull * 0.2 * s;
						let dz = down.z * (1 - lift) + blow.z * lift + across.z * (wave + fan) - blow.z * 0.12 * (1 - lift) - 0.1 * (1 - s);
						const n = Math.hypot(dx, dy, dz) || 1;
						if (j > 0) {
							cx += (dx / n) * step;
							cy += (dy / n) * step;
							cz += (dz / n) * step;
						}
						// PlaneGeometry: rows top to bottom, columns left to right
						pos.setXYZ(j * COLS + i, cx, cy, cz);
					}
				}
				pos.needsUpdate = true;
				capeGeo.computeVertexNormals();
			}
		},
		dispose() {
			for (const m of meshes) m.geometry.dispose();
			for (const l of strips) l.mesh.geometry.dispose();
			capeGeo.dispose();
			for (const o of owned) o.dispose();
		}
	};
}
