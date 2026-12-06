import * as THREE from 'three';
import type { RelicMats } from './relicModels';

/**
 * Three things of Silla's making, at true size (metres), for the relic hall:
 *
 * - the Golden Ruler of Hyukgosé (금척), from the Geoncheon legend: no ruler survives, so its form is ours;
 * - Kim Chunchu's own daegeum (대금), the great bamboo flute, in the blue wrap of the chronicle's stills;
 * - the Thousand-Pace Crossbow (천보노), the Silla crossbow the Tang emperor sent for in 669. No Silla
 *   crossbow survives either: the bow, stock and stand are drawn from the heavy crossbows of the age, and
 *   the bronze lock from the trigger mechanisms of the Han type.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

/** A round rod from a to b. */
function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, seg = 10): THREE.Mesh {
	const d = b.clone().sub(a);
	const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), mat);
	m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
	m.position.copy(a).add(b).multiplyScalar(0.5);
	return m;
}

const owned = <M extends THREE.Material>(m: M): M => {
	m.userData.owned = true;
	return m;
};

/* ------------------------------------------------------------------ the Golden Ruler */

/**
 * The Golden Ruler of Hyukgosé (금척). One Tang foot (尺) of beaten gold, about 30 cm, ten inches
 * (寸) marked down one face by inset studs, the fifth by a small gold flower; a hole at the head for a
 * red silk cord. Its long axis is y, as the hall lays a sword on its cradles.
 */
export function goldenRuler(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-golden-ruler';
	const L = 0.3;
	const W = 0.026;
	const T = 0.0055;
	const bar = new THREE.BoxGeometry(W, L, T, 1, 1, 1);
	g.add(mesh(bar, mats.gold));
	// a raised rim round the face, as a ruler beaten from one sheet and folded at the edges
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.0022, L, T + 0.0016), mats.gold, s * (W / 2 - 0.0011), 0, 0));
	// the ten inches: a stud at each, a long stud at the half, a flower at the fifth
	for (let i = 1; i < 10; i++) {
		const y = -L / 2 + (i * L) / 10;
		if (i === 5) {
			for (let k = 0; k < 6; k++) {
				const a = (k / 6) * Math.PI * 2;
				const petal = mesh(new THREE.SphereGeometry(0.0026, 10, 8), mats.gold, Math.cos(a) * 0.0042, y + Math.sin(a) * 0.0042, T / 2);
				petal.scale.z = 0.5;
				g.add(petal);
			}
			g.add(mesh(new THREE.SphereGeometry(0.0024, 10, 8), mats.jade, 0, y, T / 2 + 0.0006));
		} else {
			const stud = mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.0014, 12), mats.gold, -W * 0.22, y, T / 2 + 0.0005);
			stud.rotation.x = Math.PI / 2;
			g.add(stud);
			const tick = mesh(new THREE.BoxGeometry(W * 0.36, 0.0011, 0.0009), mats.gold, W * 0.12, y, T / 2 + 0.0004);
			g.add(tick);
		}
	}
	// the head: a ring for the cord, and the cord's knot and tassel
	const ring = mesh(new THREE.TorusGeometry(0.0062, 0.0018, 10, 24), mats.gold, 0, L / 2 + 0.006, 0);
	g.add(ring);
	const red = owned(new THREE.MeshStandardMaterial({ color: '#a8201c', roughness: 0.7 }));
	g.add(mesh(new THREE.SphereGeometry(0.0048, 12, 10), red, 0, L / 2 + 0.016, 0));
	for (let k = 0; k < 7; k++) {
		const a = (k / 7) * Math.PI * 2;
		g.add(rod(new THREE.Vector3(0, L / 2 + 0.016, 0), new THREE.Vector3(Math.cos(a) * 0.005, L / 2 + 0.07, Math.sin(a) * 0.005), 0.0011, red, 5));
	}
	return g;
}

/* ------------------------------------------------------------------ the daegeum */

/**
 * Kim Chunchu's daegeum: a yellow bamboo about 80 cm long, its nodes standing out, with the blowing
 * hole near the closed head, the membrane hole (청공) behind it under its reed skin, six finger holes
 * and the open holes at the foot. Blue silk binds it at three places, as in the chronicle's stills.
 * Its long axis is y, head up.
 */
export function chunchuDaegeum(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chunchu-daegeum';
	const L = 0.8;
	const R = 0.0145;
	const bamboo = owned(new THREE.MeshStandardMaterial({ color: '#c8ad6a', roughness: 0.45, metalness: 0 }));
	const node = owned(new THREE.MeshStandardMaterial({ color: '#a88a4a', roughness: 0.5 }));
	const hole = owned(new THREE.MeshStandardMaterial({ color: '#1a120a', roughness: 0.9 }));
	const skin = owned(new THREE.MeshStandardMaterial({ color: '#efe6c4', roughness: 0.6, transparent: true, opacity: 0.85 }));
	// the tube, a little wider at the foot, as a bamboo grows
	g.add(mesh(new THREE.CylinderGeometry(R * 0.94, R * 1.06, L, 28), bamboo));
	// the nodes, unevenly spaced as a real culm's are
	for (const t of [0.07, 0.29, 0.53, 0.78, 0.95]) {
		const y = L / 2 - t * L;
		const ring = mesh(new THREE.TorusGeometry(R * (1.0 + 0.04 * t), 0.0019, 8, 28), node, 0, y, 0);
		ring.rotation.x = Math.PI / 2;
		g.add(ring);
	}
	// holes on the face (+z): blowing hole, membrane hole, six finger holes, then the open holes at the foot
	const dot = (y: number, rx: number, ry: number, mat: THREE.Material, out = 0) => {
		const d = mesh(new THREE.SphereGeometry(1, 14, 8), mat, 0, y, R * 0.97 + out);
		d.scale.set(rx, ry, 0.0014);
		g.add(d);
	};
	dot(L / 2 - 0.085, 0.0058, 0.0075, hole);
	dot(L / 2 - 0.2, 0.0072, 0.0105, skin, 0.0006);
	for (let i = 0; i < 6; i++) dot(-0.02 - i * 0.042, 0.0046, 0.0052, hole);
	for (let i = 0; i < 3; i++) {
		const d = mesh(new THREE.SphereGeometry(1, 12, 8), hole, R * 0.97, -L / 2 + 0.05 + i * 0.028, 0);
		d.scale.set(0.0014, 0.0042, 0.0042);
		g.add(d);
	}
	// blue silk bindings: above the blowing hole, below the membrane, and at the foot
	for (const [y, h] of [
		[L / 2 - 0.035, 0.024],
		[L / 2 - 0.25, 0.018],
		[-L / 2 + 0.135, 0.03]
	] as const) {
		g.add(mesh(new THREE.CylinderGeometry(R * 1.09, R * 1.09, h, 28), mats.sillaBlueSilk, 0, y, 0));
	}
	// the head is closed by its own node; the foot open
	g.add(mesh(new THREE.CircleGeometry(R * 0.9, 24).rotateX(Math.PI / 2), node, 0, -L / 2 + 0.0005, 0));
	const tassel = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.12, 6), mats.sillaBlueSilk, R * 1.1, -L / 2 + 0.075, 0);
	g.add(tassel);
	return g;
}

/* ------------------------------------------------------------------ the Thousand-Pace Crossbow */

/**
 * The Thousand-Pace Crossbow (천보노): a heavy crossbow laid on its own trestle. A composite bow about
 * 1.4 m across, of wood, horn and sinew with black horn tips, lashed into the head of a stock a metre
 * long; a bronze lock of the Han type set into the stock, its trigger hanging below; a long bolt in
 * the groove. Built lying level, its bow across x and its bolt pointing to +z.
 */
export function chunbono(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chunbono';
	const wood = mats.wood;
	const STOCK = 1.02;
	const H = 0.62; // the groove's height above the floor, on its trestle
	const front = STOCK / 2;

	// the stock: a long beam, deeper at the head, with a groove along its top
	const stockGeo = new THREE.BoxGeometry(0.075, 0.085, STOCK);
	g.add(mesh(stockGeo, wood, 0, H - 0.0425, 0));
	g.add(mesh(new THREE.BoxGeometry(0.11, 0.11, 0.16), wood, 0, H - 0.045, front - 0.08));
	g.add(mesh(new THREE.BoxGeometry(0.014, 0.004, STOCK * 0.92), owned(new THREE.MeshStandardMaterial({ color: '#2a1c10', roughness: 0.9 })), 0, H + 0.0005, 0.02));

	// the bow: two limbs swept back from the head and recurved at the tips
	const sinew = owned(new THREE.MeshStandardMaterial({ color: '#6b4a2b', roughness: 0.55 }));
	const tips: THREE.Vector3[] = [];
	for (const s of [-1, 1]) {
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i <= 14; i++) {
			const t = i / 14;
			const x = s * (0.05 + t * 0.66);
			// back toward the shooter along the limb, then the recurve forward at the ear
			const z = front - 0.06 - 0.17 * Math.sin(t * Math.PI * 0.85) + (t > 0.85 ? (t - 0.85) * 0.5 : 0);
			pts.push(new THREE.Vector3(x, H - 0.03, z));
		}
		const curve = new THREE.CatmullRomCurve3(pts);
		const limb = mesh(new THREE.TubeGeometry(curve, 40, 0.013, 10, false), sinew);
		limb.scale.y = 1.5;
		limb.position.y = -(H - 0.03) * 0.5;
		g.add(limb);
		const tip = pts[pts.length - 1].clone();
		tip.y = H - 0.03;
		const ear = rod(pts[pts.length - 3].clone(), tip.clone().add(new THREE.Vector3(s * 0.03, 0, 0.03)), 0.011, mats.lacquer);
		g.add(ear);
		tips.push(tip.clone().add(new THREE.Vector3(s * 0.025, 0, 0.025)));
	}
	// lashing at the head
	const lashing = owned(new THREE.MeshStandardMaterial({ color: '#cbb58a', roughness: 0.9 }));
	for (const x of [-0.07, -0.04, 0.04, 0.07]) g.add(mesh(new THREE.BoxGeometry(0.012, 0.125, 0.125), lashing, x, H - 0.045, front - 0.08));

	// the string, drawn back to the lock
	const LOCK_Z = -0.18;
	const nock = new THREE.Vector3(0, H + 0.006, LOCK_Z + 0.035);
	const cord = owned(new THREE.MeshStandardMaterial({ color: '#e6dcc0', roughness: 0.8 }));
	for (const tip of tips) g.add(rod(tip, nock, 0.0028, cord, 6));

	// the bronze lock (노기): its box let into the stock, the two teeth that hold the string, the sight and the trigger
	g.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.13), mats.bronze, 0, H - 0.02, LOCK_Z));
	for (const x of [-0.008, 0.008]) g.add(mesh(new THREE.BoxGeometry(0.007, 0.03, 0.01), mats.bronze, x, H + 0.014, LOCK_Z + 0.03));
	g.add(mesh(new THREE.BoxGeometry(0.01, 0.05, 0.008), mats.bronze, 0, H + 0.025, LOCK_Z - 0.005));
	const trigger = mesh(new THREE.BoxGeometry(0.012, 0.11, 0.016), mats.bronze, 0, H - 0.1, LOCK_Z - 0.03);
	trigger.rotation.x = 0.25;
	g.add(trigger);
	// bronze pins through the stock
	for (const z of [LOCK_Z - 0.04, LOCK_Z + 0.04]) {
		const pin = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.085, 10), mats.bronze, 0, H - 0.03, z);
		pin.rotation.z = Math.PI / 2;
		g.add(pin);
	}

	// a long bolt in the groove: iron head, three vanes
	const shaft = owned(new THREE.MeshStandardMaterial({ color: '#b59a6a', roughness: 0.6 }));
	const tail = new THREE.Vector3(0, H + 0.008, LOCK_Z + 0.03);
	const head = new THREE.Vector3(0, H + 0.008, front + 0.12);
	g.add(rod(tail, head, 0.0055, shaft, 8));
	const point = mesh(new THREE.ConeGeometry(0.011, 0.07, 4), mats.darkIron, 0, H + 0.008, front + 0.155);
	point.rotation.x = Math.PI / 2;
	g.add(point);
	for (let k = 0; k < 3; k++) {
		const vane = mesh(new THREE.BoxGeometry(0.0015, 0.022, 0.08), mats.featherCrow, 0, 0, 0);
		const a = (k / 3) * Math.PI * 2;
		vane.position.set(Math.sin(a) * 0.012, H + 0.008 + Math.cos(a) * 0.012, LOCK_Z + 0.08);
		vane.rotation.z = -a;
		g.add(vane);
	}

	// the trestle: a fork under the head, a post under the butt, on two sleepers
	for (const [z, w] of [
		[front - 0.12, 0.42],
		[-STOCK / 2 + 0.1, 0.32]
	] as const) {
		g.add(mesh(new THREE.BoxGeometry(w, 0.05, 0.08), wood, 0, 0.025, z));
		for (const s of [-1, 1]) g.add(rod(new THREE.Vector3(s * w * 0.4, 0.05, z), new THREE.Vector3(s * 0.05, H - 0.085, z), 0.016, wood, 8));
		g.add(mesh(new THREE.BoxGeometry(0.15, 0.03, 0.07), wood, 0, H - 0.1, z));
	}
	return g;
}
