import * as THREE from 'three';
import { poly, type Pt } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { bladeGeo, castBlade, ovalRing, ovalTube } from './relicArms';
import { aura, glowing, scabbard } from './bladeKit';
import { cordGrip, lacquerOf, ringSheath } from './relicSwords';

/**
 * The swords of the relic hall that are not Samhan ring swords, and the scabbards of those that are.
 * Every sword is built along +Y from the butt at y = 0, its flats facing ±Z.
 *
 * Three lands, three hilts, so a sword is known by its end: the Samhan sword is straight with a ring
 * at the butt; the Chinese sword is broad or curved, with no ring, only a gilt cap; the sword of the
 * islands is straight and short, its grip bound in cord crossed over white so it shows a run of
 * diamonds. That last is the chronicle's sign for Yamato, not a seventh-century fact: the crossed cord
 * belongs to later Japanese swords.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	return m;
};

/* ------------------------------------------------------------------ scabbards of the ring swords */

/** Ring-sword scabbards, by the sword's id in the hall: lacquer colour, metal, length. */
export function namedRingSheath(mats: RelicMats, id: 'hwandudaedo' | 'muryeong' | 'three-ring' | 'horse' | 'sea-dragon' | 'tide' | 'posting' | 'chunchu'): THREE.Group {
	switch (id) {
		case 'hwandudaedo':
			return ringSheath(mats, { body: mats.lacquer, metal: mats.gold });
		case 'muryeong':
			return ringSheath(mats, { length: 0.82, body: mats.lacquer, metal: mats.gold, bands: 3 });
		case 'three-ring':
			return ringSheath(mats, { length: 0.88, body: lacquerOf(mats, '#2a1712'), metal: mats.giltBronze, bands: 2 });
		case 'horse':
			return ringSheath(mats, { body: lacquerOf(mats, '#ece8de'), metal: mats.silver, bands: 2 });
		case 'sea-dragon':
			return ringSheath(mats, { length: 0.9, body: lacquerOf(mats, '#123a6a'), metal: mats.gold, bands: 2 });
		case 'tide':
			return ringSheath(mats, { body: mats.lacquer, metal: mats.giltBronze, bands: 3 });
		case 'posting':
			return ringSheath(mats, { length: 0.84, body: lacquerOf(mats, '#4a3424'), metal: mats.silver, bands: 1 });
		case 'chunchu':
			return ringSheath(mats, { length: 0.88, body: lacquerOf(mats, '#8c0f55'), metal: mats.gold, bands: 4 });
	}
}

/**
 * The Treasure Sword's scabbard: Silla blue lacquer with gold mounts. Its mouth is cut short of the
 * guard so the three ribbons on the root of the blade still show when the sword is sheathed.
 */
export function treasureSheath(mats: RelicMats): THREE.Group {
	return scabbard(mats, { y0: 0.2915, y1: 0.856, half: 0.0215, tipHalf: 0.019, thick: 0.0082, body: lacquerOf(mats, '#1f4c9e'), metal: mats.gold, style: 'ring', bands: 2 });
}

/** The Dragon-Light Sword's scabbard: white lacquer and gold; the Myeong-gwang sword's is black and iron. */
export function dragonSwordSheath(mats: RelicMats, look: 'light' | 'dark' = 'light'): THREE.Group {
	return scabbard(mats, {
		y0: 0.226,
		y1: 0.888,
		half: 0.0245,
		tipHalf: 0.021,
		thick: 0.0088,
		body: lacquerOf(mats, look === 'dark' ? '#0c0b10' : '#f1ede4'),
		metal: look === 'dark' ? mats.darkIron : mats.gold,
		style: 'ring',
		bands: 3
	});
}

/* ------------------------------------------------------------------ a Chinese sabre of the age */

const DAO = { CAP: 0.034, GRIP: 0.156, GUARD: 0.21, BLADE: 0.236, LEN: 0.68 };

/** The dao's blade outline in the sword's frame: a straight back near the hand curving gently back toward a broad point. */
function daoOutline(): { back: Pt[]; edge: Pt[]; centre: (t: number) => number } {
	const back: Pt[] = [];
	const edge: Pt[] = [];
	for (let i = 0; i <= 40; i++) {
		const t = i / 40;
		const y = DAO.BLADE + DAO.LEN * t;
		const cx = -0.04 * t * t;
		const w = (0.034 + 0.012 * Math.sin(t * Math.PI * 0.75)) * (t > 0.86 ? Math.max(0.02, 1 - ((t - 0.86) / 0.14) ** 1.5) : 1);
		back.push([cx - 0.016 - (t > 0.9 ? (t - 0.9) * 0.08 : 0), y]);
		edge.push([cx - 0.016 + w, y]);
	}
	return { back, edge, centre: (t) => -0.04 * t * t + 0.003 };
}

/**
 * A Chinese sabre (刀) of the Tang armouries, as any officer of the expedition carries it: a broad
 * single-edged blade that curves a little back toward a heavy point, a small oval guard, a grip bound in
 * dark cord over pale ray skin, and at the butt no ring: a gilt cap cast with clouds. An object, not
 * anyone's.
 */
export function chineseDao(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chinese-dao';
	const { back, edge } = daoOutline();
	g.add(mesh(edgedPlate(poly([...back, ...[...edge].reverse()]), 0.0064, 0.0058, 4), mats.blade));
	// a fuller along the back, a third of the blade
	for (const s of [1, -1]) {
		const groove = mesh(new THREE.BoxGeometry(0.0034, DAO.LEN * 0.42, 0.0004), mats.darkIron, -0.0085, DAO.BLADE + DAO.LEN * 0.24, s * 0.0029);
		g.add(groove);
	}
	// the gilt cap: a dome with three cloud lobes over a flared collar
	const cap = mesh(new THREE.SphereGeometry(0.0158, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold, 0, 0.012);
	cap.rotation.x = Math.PI;
	cap.scale.set(1.15, 0.8, 0.78);
	g.add(cap);
	for (const k of [-1, 0, 1]) {
		const lobe = mesh(new THREE.SphereGeometry(0.0075, 12, 10), mats.gold, k * 0.011, 0.006 - (k === 0 ? 0.004 : 0), 0);
		lobe.scale.set(1, 0.8, 0.9);
		g.add(lobe);
	}
	const collar = ovalTube(0.0142, 0.0148, 0.02, 1.15, 0.78, mats.gold);
	collar.position.y = 0.012;
	g.add(collar);
	const grip = ovalTube(0.0138, 0.0146, DAO.GRIP, 1.15, 0.78, cordGrip(mats, '#2a1a12', '#e9e1cc'), 0.0009);
	grip.position.y = DAO.CAP;
	g.add(grip);
	const ferrule = ovalTube(0.0152, 0.0158, 0.018, 1.15, 0.78, mats.gold);
	ferrule.position.y = DAO.CAP + DAO.GRIP;
	g.add(ferrule);
	// a small flat oval guard
	const guard = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 36), mats.gold, -0.004, DAO.GUARD + 0.003, 0);
	guard.scale.set(1.2, 1, 0.72);
	g.add(guard);
	const collarB = ovalTube(0.0175, 0.0168, DAO.BLADE - DAO.GUARD - 0.006, 1.1, 0.5, mats.gold);
	collarB.position.set(-0.004, DAO.GUARD + 0.006, 0);
	g.add(collarB);
	return g;
}

/** The dao's scabbard: black lacquer, two P-mounts and a cloud chape in gilt bronze. */
export function chineseDaoSheath(mats: RelicMats): THREE.Group {
	const { centre } = daoOutline();
	return scabbard(mats, { y0: DAO.BLADE - 0.004, y1: DAO.BLADE + DAO.LEN + 0.014, half: 0.022, tipHalf: 0.026, thick: 0.0084, centre, body: mats.lacquer, metal: mats.giltBronze, style: 'tang', bands: 2 });
}

/* ------------------------------------------------------------------ swords of the islands */

type Chokuto = { name: string; blade: number; grip: number; cord: string; under: string; metal: THREE.Material; guard: THREE.Material; round?: boolean };

/** A straight sword of Yamato: a gilt cap, a grip of cord crossed over white in a run of diamonds, a small square guard, a straight single-edged blade. */
function chokuto(mats: RelicMats, o: Chokuto): { g: THREE.Group; base: number } {
	const g = new THREE.Group();
	g.name = o.name;
	const SX = 1.12;
	const SZ = 0.74;
	// the cap (頭): a gilt-bronze cup over the end of the grip
	const cap = ovalTube(0.0142, 0.0136, 0.02, SX, SZ, o.metal);
	g.add(cap);
	const end = mesh(new THREE.SphereGeometry(0.0142, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), o.metal);
	end.scale.set(SX, 0.4, SZ);
	g.add(end);
	const grip = ovalTube(0.0132, 0.0138, o.grip, SX, SZ, cordGrip(mats, o.cord, o.under), 0.0006);
	grip.position.y = 0.02;
	g.add(grip);
	const top = 0.02 + o.grip;
	const seam = ovalRing(0.014, 0.0012, SX, SZ, o.metal);
	seam.position.y = top;
	g.add(seam);
	const fuchi = ovalTube(0.0142, 0.0146, 0.01, SX, SZ, o.metal);
	fuchi.position.y = top;
	g.add(fuchi);
	// a small guard: square with the corners cut, or round
	const guard = mesh(new THREE.CylinderGeometry(o.round ? 0.031 : 0.03, o.round ? 0.031 : 0.03, 0.0055, o.round ? 40 : 8), o.guard, 0, top + 0.013, 0);
	if (!o.round) guard.rotation.y = Math.PI / 8;
	guard.scale.set(1, 1, o.round ? 0.86 : 0.82);
	g.add(guard);
	const habaki = ovalTube(0.0118, 0.0112, 0.016, 1.15, 0.58, o.metal);
	habaki.position.y = top + 0.016;
	g.add(habaki);
	const base = top + 0.032;
	// straight, single-edged, ground flat to a bevel near the edge (切刃造)
	const blade = mesh(bladeGeo({ len: o.blade, half: 0.0142, thick: 0.0068, tip: 0.042, kind: 'single', taper: 0.94 }), mats.blade, 0, base);
	g.add(blade);
	return { g, base };
}

/**
 * A straight sword of Yamato (直刀), as the islanders bring it across the sea: shorter than a Samhan
 * sword, straight and single-edged, a small square guard, a gilt cap at the butt, and a grip of black
 * cord crossed over white so it reads as a run of diamonds. They hold it backwards as often as not,
 * the blade along the forearm. An object, not anyone's.
 */
export function yamatoChokuto(mats: RelicMats): THREE.Group {
	return chokuto(mats, { name: 'crown-yamato-chokuto', blade: 0.5, grip: 0.16, cord: '#121214', under: '#efe9dc', metal: mats.giltBronze, guard: mats.darkIron }).g;
}

/** The Yamato sword's scabbard: black lacquer, gilt-bronze hangers and a cord knob. */
export function yamatoChokutoSheath(mats: RelicMats): THREE.Group {
	const base = 0.02 + 0.16 + 0.032;
	return scabbard(mats, { y0: base - 0.014, y1: base + 0.5 + 0.012, half: 0.0185, tipHalf: 0.0175, thick: 0.0082, body: mats.lacquer, metal: mats.giltBronze, style: 'yamato', bands: 1 });
}

const HOKUTO = { blade: 0.62, grip: 0.18 };

/**
 * Abe no Hirafu's Hokuto sword (北斗劍), the chronicle's: a long straight sword of the islands with the
 * Northern Dipper let into its blade in gold, seven stars joined by a line, after the Asuka-period
 * Seven Stars Sword kept at Shitennō-ji. The cord is indigo over white, the guard round and pierced
 * with seven holes, the cap gilt. The sword is the islands' own; giving it to the admiral of the cold
 * north is invention.
 */
export function hokutoSword(mats: RelicMats): THREE.Group {
	const { g, base } = chokuto(mats, { name: 'crown-hokuto-sword', blade: HOKUTO.blade, grip: HOKUTO.grip, cord: '#1b2a5a', under: '#efe9dc', metal: mats.gold, guard: mats.gold, round: true });
	// the round guard is pierced with seven stars
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * Math.PI * 2;
		const hole = mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0064, 10), mats.lacquer, Math.cos(a) * 0.022, base - 0.019, Math.sin(a) * 0.022 * 0.86);
		g.add(hole);
	}
	// the Dipper on both faces: four stars of the bowl near the guard, three of the handle toward the point
	const STARS: Pt[] = [
		[0.004, 0.08],
		[-0.004, 0.12],
		[0.003, 0.16],
		[-0.003, 0.2],
		[0.0045, 0.27],
		[-0.002, 0.34],
		[0.003, 0.41]
	];
	for (const s of [1, -1]) {
		const z = s * 0.0024;
		STARS.forEach(([x, y], i) => {
			const star = mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0008, 12), mats.gold, x, base + y, z);
			star.rotation.x = Math.PI / 2;
			g.add(star);
			if (i) {
				const [px, py] = STARS[i - 1];
				const len = Math.hypot(x - px, y - py);
				const line = mesh(new THREE.BoxGeometry(0.0007, len, 0.0006), mats.gold, (x + px) / 2, base + (y + py) / 2, z);
				line.rotation.z = Math.atan2(px - x, y - py);
				g.add(line);
			}
		});
		// a cloud scroll at each end of the stars
		for (const y of [0.05, 0.45]) {
			const cloud = mesh(new THREE.TorusGeometry(0.0034, 0.0006, 6, 14, Math.PI * 1.5), mats.gold, 0, base + y, z);
			g.add(cloud);
		}
	}
	return g;
}

/** The Hokuto sword's scabbard: blue-black lacquer, gold hangers, seven gold stars down its face. */
export function hokutoSheath(mats: RelicMats): THREE.Group {
	const base = 0.02 + HOKUTO.grip + 0.032;
	const g = scabbard(mats, { y0: base - 0.014, y1: base + HOKUTO.blade + 0.012, half: 0.0188, tipHalf: 0.0178, thick: 0.0084, body: lacquerOf(mats, '#121a33'), metal: mats.gold, style: 'yamato', bands: 2 });
	for (let i = 0; i < 7; i++) {
		const star = mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.001, 12), mats.gold, 0, base + 0.16 + i * 0.05, 0.0092);
		star.rotation.x = Math.PI / 2;
		g.add(star);
	}
	return g;
}

/**
 * Echi no Takutsu's hand spear (手槍), the chronicle's: a short spear for the crowded deck, a narrow
 * blade of triangular section on a black lacquered shaft banded in gilt copper, an iron butt. The hand
 * spear is a later Japanese weapon; it is his sign here, not a find. Built along +Y from the butt.
 */
export function teyari(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-teyari';
	const SHAFT = 1.62;
	g.add(mesh(new THREE.ConeGeometry(0.014, 0.06, 12).rotateX(Math.PI), mats.darkIron, 0, 0.03));
	g.add(mesh(new THREE.CylinderGeometry(0.0135, 0.0142, SHAFT, 16), mats.lacquer, 0, 0.06 + SHAFT / 2));
	for (const y of [0.07, 0.42, 0.9, 1.3, SHAFT + 0.02]) g.add(mesh(new THREE.CylinderGeometry(0.0152, 0.0152, y > SHAFT ? 0.06 : 0.012, 16), mats.giltBronze, 0, 0.06 + y - (y > SHAFT ? 0.03 : 0)));
	// a red cord wound under the head, the grip for the forward hand
	for (let i = 0; i < 9; i++) {
		const turn = mesh(new THREE.TorusGeometry(0.0146, 0.0022, 6, 18), lacquerOf(mats, '#9b161b'), 0, 0.06 + SHAFT - 0.14 + i * 0.0068);
		turn.rotation.x = Math.PI / 2 + 0.15;
		g.add(turn);
	}
	const head = mesh(bladeGeo({ len: 0.2, half: 0.0105, thick: 0.0125, tip: 0.05, kind: 'diamond', taper: 0.95 }), mats.blade, 0, 0.06 + SHAFT + 0.05);
	g.add(head);
	return g;
}

/* ------------------------------------------------------------------ the Broken Sword of Jumong */

const BROKEN = { BLADE: 0.15, LEN: 0.6, HALF: 0.021 };

/**
 * The Broken Sword of Jumong (단검, 斷劍). Samguk Sagi 13: before he fled Buyeo, Jumong told his wife
 * that he had hidden a token under a pine on a seven-cornered stone; their son Yuri found half a
 * sword under a pillar of the house, carried it south, and when the king set his own half to it the
 * two joined. The sword is plain, a Buyeo sword of the founder's age: a short broad two-edged iron
 * blade with a raised rib, its edges running almost straight to a short point, on a bronze grip with a
 * plain crossbar and a round pommel, a step from the bronze daggers of Old Joseon toward the iron sword.
 * The break runs across the middle of the blade and still burns red where the halves met.
 */
export function brokenSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-broken-sword';
	const bronze = mats.bronze;
	// a round pommel, a plain grip bound in three bronze bands, a short straight crossbar
	const pommel = mesh(new THREE.SphereGeometry(0.017, 20, 14), bronze, 0, 0.016);
	pommel.scale.set(1, 0.8, 0.7);
	g.add(pommel);
	const grip = mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 0.1, 18), lacquerOf(mats, '#3a2a1e'), 0, 0.078);
	grip.scale.z = 0.72;
	g.add(grip);
	for (const y of [0.034, 0.078, 0.122]) {
		const band = mesh(new THREE.CylinderGeometry(0.0132, 0.0132, 0.007, 18), bronze, 0, y);
		band.scale.z = 0.74;
		g.add(band);
	}
	g.add(mesh(new THREE.BoxGeometry(0.066, 0.016, 0.014), bronze, 0, BROKEN.BLADE - 0.008));
	// the blade: broad at the root, the edges drawing in a little and a short point, a rib down the middle
	const L = BROKEN.LEN;
	const H = BROKEN.HALF;
	const half: Pt[] = [
		[0.012, 0],
		[H, 0.012],
		[H * 0.99, L * 0.45],
		[H * 0.9, L * 0.78],
		[H * 0.62, L * 0.9],
		[0, L]
	];
	const blade = castBlade(half, 0.0042, L * 0.95, mats.greyIron);
	blade.position.y = BROKEN.BLADE;
	g.add(blade);
	// the break: a jagged seam across the middle that burns red, a little proud of both faces
	const ember = glowing('#ff2a0e', 2.4, '#ff4a26');
	const crackY = BROKEN.BLADE + L * 0.47;
	const jag: Pt[] = [
		[-H - 0.0005, 0.003],
		[-H * 0.6, -0.005],
		[-H * 0.28, 0.006],
		[0.0005, -0.004],
		[H * 0.32, 0.005],
		[H * 0.66, -0.003],
		[H + 0.0005, 0.003]
	];
	for (let i = 1; i < jag.length; i++) {
		const [x0, y0] = jag[i - 1];
		const [x1, y1] = jag[i];
		const len = Math.hypot(x1 - x0, y1 - y0);
		const seg = mesh(new THREE.BoxGeometry(len + 0.0008, 0.0016, 0.0105), ember, (x0 + x1) / 2, crackY + (y0 + y1) / 2, 0);
		seg.rotation.z = Math.atan2(y1 - y0, x1 - x0);
		seg.castShadow = false;
		g.add(seg);
	}
	g.add(
		aura(new THREE.BoxGeometry(H * 2.1, 0.012, 0.008), '#ff3a14', [
			{ spread: 1.4, reach: 1.6, opacity: 0.4 },
			{ spread: 2.4, reach: 3, opacity: 0.16 }
		], new THREE.Vector3(0, crackY, 0))
	);
	return g;
}

/** The Broken Sword's sheath: dark wood with cast bronze mouth and chape. */
export function brokenSwordSheath(mats: RelicMats): THREE.Group {
	return scabbard(mats, { y0: BROKEN.BLADE - 0.002, y1: BROKEN.BLADE + BROKEN.LEN + 0.014, half: BROKEN.HALF + 0.005, tipHalf: BROKEN.HALF * 0.8, thick: 0.0095, body: lacquerOf(mats, '#3a2a1e'), metal: mats.bronze, style: 'bronze', bands: 2 });
}

/* ------------------------------------------------------------------ the Sword of Joseon */

const JOSEON = { BLADE: 0.175, LEN: 0.56 };

/**
 * The Sword of Joseon (조선검), Dangun's, the chronicle's own: the slender bronze dagger of Old Joseon
 * (세형동검) drawn out to a sword's length, its two edges notched a third of the way up and a round
 * midrib down its spine, on a plain bronze bar of a hilt with a short crossbar and a large oval ring
 * at the butt, the ring the first of all the Samhan rings. Bright bronze, as cast, not as dug up.
 */
export function swordOfJoseon(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-sword-of-joseon';
	const bronze = mats.bronze;
	// the oval ring
	const ring = mesh(new THREE.TorusGeometry(0.026, 0.0052, 12, 48), bronze, 0, 0.034);
	ring.scale.set(0.72, 1.18, 1);
	g.add(ring);
	// the bar: flat, thickening to the crossbar, with three raised bands
	const bar = mesh(new THREE.BoxGeometry(0.018, 0.1, 0.009), bronze, 0, 0.11);
	g.add(bar);
	for (const y of [0.075, 0.11, 0.145]) g.add(mesh(new THREE.BoxGeometry(0.021, 0.006, 0.0115), bronze, 0, y));
	const cross = mesh(new THREE.BoxGeometry(0.064, 0.012, 0.012), bronze, 0, 0.166);
	g.add(cross);
	for (const s of [1, -1]) g.add(mesh(new THREE.SphereGeometry(0.0072, 12, 10), bronze, s * 0.032, 0.166, 0));
	// the blade, from its half outline: straight to the notches, a waist, then straight again to a long point
	const L = JOSEON.LEN;
	const half: Pt[] = [
		[0.0068, 0],
		[0.0168, 0.01],
		[0.0172, L * 0.3],
		[0.0136, L * 0.335],
		[0.015, L * 0.36],
		[0.0146, L * 0.7],
		[0.0108, L * 0.86],
		[0.005, L * 0.96],
		[0, L]
	];
	const blade = castBlade(half, 0.0048, L * 0.97, bronze);
	blade.position.y = JOSEON.BLADE;
	g.add(blade);
	return g;
}

/** The Sword of Joseon's sheath: dark lacquered wood with a cast bronze mouth and chape. */
export function swordOfJoseonSheath(mats: RelicMats): THREE.Group {
	return scabbard(mats, { y0: JOSEON.BLADE - 0.002, y1: JOSEON.BLADE + JOSEON.LEN + 0.014, half: 0.022, tipHalf: 0.017, thick: 0.009, body: lacquerOf(mats, '#2a1e18'), metal: mats.bronze, style: 'bronze', bands: 3 });
}
