import * as THREE from 'three';
import type { RelicMats } from './relicModels';

/**
 * Three things of Silla's making, at true size (metres), for the relic hall:
 *
 * - the Golden Ruler of Hyukgosé (금척), from the Geoncheon legend: no ruler survives, so its form is ours;
 * - Kim Chunchu's own daegeum (대금), the great bamboo flute, in the blue wrap of the chronicle's stills;
 * - the Thousand-Pace Crossbow (천보노), the Silla crossbow the Tang emperor sent for in 669. No Silla
 *   crossbow survives either: the bow is a Korean horn bow made big, the lock is the Han type, the
 *   windlass is the Tang bed-crossbow's.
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
 * Gu Jincheon's Thousand-Pace Crossbow (천보노), cocked and laid on its trestle, at true size.
 *
 * The bow is a horn bow of the Korean kind (각궁), made big: a bamboo and mulberry core with water-buffalo
 * horn on the belly (the side toward the shooter), sinew on the back, and cherry bark over the sinew. Strung
 * and drawn, both limbs sweep back toward the shooter in one steady curve, and the stiff ears (고자) at the
 * tips turn the other way, forward and out, so the string leaves them at an angle. That is how a strung
 * Korean bow stands: deep reflex unstrung, then bent back past straight. The string runs from the ears to
 * the bronze lock, where two teeth hold it.
 *
 * The stock is mulberry lacquered red-black, its grain showing through, with gilt-bronze bands, silver
 * inlay and a silver crescent, Silla's banner moon, on each cheek. Under the butt a windlass with four
 * spokes a side spans the bow; a bolt box hangs from the rear legs. No Silla crossbow survives: this is the
 * heavy crossbow of the age (the Han lock, the Tang bed-crossbow's windlass) built by a man who loved it.
 *
 * +z is the head (where the bolt flies), +y up, the shooter stands at -z.
 */

type CrossbowSkins = { grain: THREE.CanvasTexture; bark: THREE.CanvasTexture; cord: THREE.CanvasTexture };
const crossbowSkins = new WeakMap<object, CrossbowSkins>();

function crossbowSkinsFor(mats: RelicMats): CrossbowSkins {
	const hit = crossbowSkins.get(mats.kit);
	if (hit) return hit;
	const canvas = (w: number, h: number) => {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		return [c, c.getContext('2d')!] as const;
	};
	let seed = 9071;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	// mulberry under red-black lacquer: long wavering grain lines, darker at the late wood
	const [gc, g] = canvas(256, 1024);
	g.fillStyle = '#6b2f17';
	g.fillRect(0, 0, 256, 1024);
	for (let i = 0; i < 90; i++) {
		const x0 = rand() * 256;
		const amp = 2 + rand() * 7;
		const f = 0.004 + rand() * 0.01;
		g.strokeStyle = `rgba(${30 + rand() * 30}, ${10 + rand() * 10}, 6, ${0.18 + rand() * 0.3})`;
		g.lineWidth = 0.6 + rand() * 2.4;
		g.beginPath();
		for (let y = 0; y <= 1024; y += 8) g.lineTo(x0 + Math.sin(y * f + i) * amp, y);
		g.stroke();
	}
	for (let i = 0; i < 30; i++) {
		g.fillStyle = `rgba(150, 70, 30, ${0.05 + rand() * 0.08})`;
		g.fillRect(rand() * 256, rand() * 1024, 3 + rand() * 18, 40 + rand() * 200);
	}
	const grain = mats.kit.own(new THREE.CanvasTexture(gc));
	grain.colorSpace = THREE.SRGBColorSpace;
	grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
	grain.anisotropy = 4;
	// cherry bark (화피) over the sinew, as on every Korean bow: dark red-brown, a soft sheen, and the pale
	// lenticel dashes that ring the tree running across the limb
	const [bc, b] = canvas(1024, 128);
	b.fillStyle = '#4a1c13';
	b.fillRect(0, 0, 1024, 128);
	for (let i = 0; i < 60; i++) {
		b.fillStyle = `rgba(${90 + rand() * 50}, ${34 + rand() * 20}, ${22 + rand() * 12}, 0.35)`;
		b.fillRect(rand() * 1024, 0, 10 + rand() * 80, 128);
	}
	for (let i = 0; i < 240; i++) {
		b.fillStyle = `rgba(${186 + rand() * 30}, ${150 + rand() * 24}, ${112 + rand() * 24}, ${0.18 + rand() * 0.3})`;
		b.fillRect(rand() * 1024, rand() * 128, 1.2 + rand() * 2, 6 + rand() * 22);
	}
	for (let i = 0; i < 200; i++) {
		b.fillStyle = `rgba(24, 8, 6, ${0.3 + rand() * 0.4})`;
		b.fillRect(rand() * 1024, rand() * 128, 1 + rand() * 1.5, 4 + rand() * 12);
	}
	const bark = mats.kit.own(new THREE.CanvasTexture(bc));
	bark.colorSpace = THREE.SRGBColorSpace;
	bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
	// twisted silk cord: diagonal light and shade
	const [cc, c] = canvas(64, 64);
	c.fillStyle = '#e9dcc0';
	c.fillRect(0, 0, 64, 64);
	for (let k = -64; k < 128; k += 8) {
		c.strokeStyle = 'rgba(120, 96, 60, 0.45)';
		c.lineWidth = 2;
		c.beginPath();
		c.moveTo(k, 0);
		c.lineTo(k + 32, 64);
		c.stroke();
	}
	const cord = mats.kit.own(new THREE.CanvasTexture(cc));
	cord.colorSpace = THREE.SRGBColorSpace;
	cord.wrapS = cord.wrapT = THREE.RepeatWrapping;
	const skins = { grain, bark, cord };
	crossbowSkins.set(mats.kit, skins);
	return skins;
}

/**
 * A rounded bar swept along `pts`: `tall` across the vertical, `thick` in the horizontal plane (a
 * crossbow's bow lies flat, so it bends in that plane). `shift` moves the section toward the bow's
 * back (+) or belly (-). U runs along the length, V round the section.
 */
function sweptBar(
	pts: THREE.Vector3[],
	tall: (t: number) => number,
	thick: (t: number) => number,
	shift: (t: number) => number = () => 0,
	uLength = 1
): THREE.BufferGeometry {
	const K = 12;
	const n = pts.length - 1;
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const Y = new THREE.Vector3(0, 1, 0);
	// a path that runs the other way round flips the section's winding: turn the faces back out
	const T0 = pts[1].clone().sub(pts[0]).normalize();
	const N0 = new THREE.Vector3().crossVectors(T0, Y).normalize();
	if (N0.z < 0) N0.negate();
	const flip = new THREE.Vector3().crossVectors(N0, Y).dot(T0) > 0;
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const T = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
		const N = new THREE.Vector3().crossVectors(T, Y).normalize();
		if (N.z < 0) N.negate();
		const c = pts[i].clone().addScaledVector(N, shift(t));
		for (let j = 0; j <= K; j++) {
			const a = (j / K) * Math.PI * 2;
			// a squarish round: flat faces, eased corners
			const ca = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6;
			const sa = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6;
			const p = c.clone().addScaledVector(N, (ca * thick(t)) / 2).addScaledVector(Y, (sa * tall(t)) / 2);
			pos.push(p.x, p.y, p.z);
			uv.push(t * uLength, j / K);
		}
	}
	for (let i = 0; i < n; i++)
		for (let j = 0; j < K; j++) {
			const a = i * (K + 1) + j;
			const b = a + K + 1;
			if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1);
			else idx.push(a, b, a + 1, b, b + 1, a + 1);
		}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
}

export function chunbono(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chunbono';
	const skins = crossbowSkinsFor(mats);

	const stockWood = owned(
		new THREE.MeshPhysicalMaterial({ color: '#8a4a2c', map: skins.grain, roughness: 0.34, metalness: 0.02, clearcoat: 0.7, clearcoatRoughness: 0.22 })
	);
	const trestleWood = owned(new THREE.MeshPhysicalMaterial({ color: '#6a4a33', map: skins.grain, roughness: 0.5, clearcoat: 0.25 }));
	const barkMat = owned(new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: skins.bark, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
	// deep crimson silk cord for the bindings, not a flat red
	const lashing = owned(new THREE.MeshPhysicalMaterial({ color: '#8a1a28', map: skins.cord, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ff8a8a'), sheenRoughness: 0.4 }));
	const horn = owned(new THREE.MeshPhysicalMaterial({ color: '#1a120d', roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.38 }));
	const hornPale = owned(new THREE.MeshPhysicalMaterial({ color: '#b9a888', roughness: 0.45, clearcoat: 0.3 }));
	const silkCord = owned(new THREE.MeshStandardMaterial({ color: '#ffffff', map: skins.cord, roughness: 0.75 }));
	const gilt = mats.giltBronze;
	const groove = owned(new THREE.MeshStandardMaterial({ color: '#1a0c06', roughness: 0.8 }));

	const STOCK = 1.08;
	const H = 0.64; // the groove's height above the floor, on its trestle
	const HEAD = STOCK / 2; // z of the stock's head
	const LOCK_Z = -0.2;

	/* ---------------- the stock: a side profile, deep at the head, slim at the waist, a full butt */
	const W = 0.072;
	const prof = new THREE.Shape();
	prof.moveTo(-STOCK / 2, -0.012);
	prof.lineTo(-STOCK / 2 + 0.02, 0);
	prof.lineTo(HEAD - 0.02, 0);
	prof.lineTo(HEAD, -0.014);
	prof.lineTo(HEAD, -0.12);
	prof.quadraticCurveTo(HEAD - 0.02, -0.142, HEAD - 0.1, -0.14);
	prof.quadraticCurveTo(0.2, -0.1, 0.02, -0.082);
	prof.quadraticCurveTo(-0.3, -0.075, -0.42, -0.108);
	prof.quadraticCurveTo(-STOCK / 2, -0.13, -STOCK / 2, -0.1);
	prof.lineTo(-STOCK / 2, -0.012);
	const stockGeo = new THREE.ExtrudeGeometry(prof, { depth: W, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 18 });
	stockGeo.rotateY(-Math.PI / 2);
	stockGeo.translate(W / 2, H, 0);
	// let the grain run the length of the stock
	const suv = stockGeo.getAttribute('uv') as THREE.BufferAttribute;
	for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getY(i) * 1.5, suv.getX(i) * 0.9);
	g.add(mesh(stockGeo, stockWood));
	// the groove the bolt runs in, and a gilt rail along each lip
	g.add(mesh(new THREE.BoxGeometry(0.012, 0.004, STOCK * 0.9), groove, 0, H + 0.0085, 0.03));
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.004, 0.004, STOCK * 0.86), gilt, s * 0.011, H + 0.0095, 0.04));
	// silver inlay: two lines down each cheek, and a crescent moon
	for (const s of [-1, 1]) {
		for (const y of [-0.022, -0.05]) g.add(mesh(new THREE.BoxGeometry(0.0016, 0.0022, 0.62), mats.silver, s * (W / 2 + 0.0085), H + y, -0.02));
		const moon = new THREE.Shape();
		moon.absarc(0, 0, 0.022, -Math.PI * 0.62, Math.PI * 0.62, false);
		moon.absarc(0.011, 0, 0.018, Math.PI * 0.55, -Math.PI * 0.55, true);
		const m = mesh(new THREE.ExtrudeGeometry(moon, { depth: 0.0015, bevelEnabled: false }), mats.silver, s * (W / 2 + 0.008), H - 0.072, HEAD - 0.075);
		m.rotation.y = s * Math.PI / 2;
		g.add(m);
	}
	// gilt-bronze furniture: a cap on the butt, bands at the waist and round the head
	g.add(mesh(new THREE.BoxGeometry(W + 0.024, 0.124, 0.022), gilt, 0, H - 0.058, -STOCK / 2 + 0.003));
	for (const z of [-0.36, 0.06, HEAD - 0.17, HEAD - 0.012]) {
		const deep = z > 0.3 ? 0.15 : z > 0 ? 0.095 : 0.1;
		g.add(mesh(new THREE.BoxGeometry(W + 0.02, deep, 0.014), gilt, 0, H + 0.004 - deep / 2, z));
	}

	/* ---------------- the bow: one sweep back toward the shooter, the ears turning forward */
	const BOW_Z = HEAD - 0.09;
	const BOW_Y = H - 0.05;
	const SPAN = 0.6;
	const tips: THREE.Vector3[] = [];
	for (const s of [-1, 1]) {
		const limb: THREE.Vector3[] = [];
		for (let i = 0; i <= 30; i++) {
			const t = i / 30;
			// out along x, and back along -z faster toward the tip: the drawn limb
			limb.push(new THREE.Vector3(s * (0.03 + t * SPAN), BOW_Y, BOW_Z - 0.2 * t ** 1.7));
		}
		const tall = (t: number) => 0.04 - 0.016 * t;
		const thick = (t: number) => 0.024 - 0.009 * t;
		// cherry bark on the back, then the horn belly toward the shooter, with a pale horn edge
		g.add(mesh(sweptBar(limb, tall, thick, () => 0.002, 3), barkMat));
		g.add(mesh(sweptBar(limb, (t) => tall(t) * 0.86, (t) => thick(t) * 0.45, (t) => -thick(t) * 0.42, 3), horn));
		g.add(mesh(sweptBar(limb, (t) => tall(t) * 0.94, () => 0.003, (t) => -thick(t) * 0.12, 3), hornPale));
		// silk bindings at the limb's working joints (대림), each edged in gilt
		for (const [a, w] of [
			[0.18, 0.05],
			[0.62, 0.035]
		] as const) {
			const span = limb.filter((_, i) => Math.abs(i / 30 - a) <= w / 2 + 1e-6);
			if (span.length < 2) continue;
			g.add(mesh(sweptBar(span, () => tall(a) * 1.08, () => thick(a) * 1.25, () => -0.002, 4), lashing));
			for (const e of [span[0], span[span.length - 1]]) {
				const ring = mesh(new THREE.BoxGeometry(0.004, tall(a) * 1.16, thick(a) * 1.4), gilt, e.x, e.y, e.z - 0.002);
				ring.rotation.y = s * Math.atan2(0.2 * 1.7 * a ** 0.7, SPAN);
				g.add(ring);
			}
		}
		// the ear (고자): stiff, lacquered, angled forward and out from the limb's end
		const end = limb[limb.length - 1];
		const dir = new THREE.Vector3(s * 0.5, 0, 0.87).normalize();
		const ear: THREE.Vector3[] = [];
		for (let i = 0; i <= 8; i++) ear.push(end.clone().addScaledVector(dir, (i / 8) * 0.14).add(new THREE.Vector3(0, 0, -0.004 * Math.sin((i / 8) * Math.PI))));
		g.add(mesh(sweptBar(ear, (t) => 0.026 - 0.008 * t, (t) => 0.022 - 0.006 * t), horn));
		// a gilt sleeve where ear meets limb, a horn string-bridge, and a nock cap at the tip
		const joint = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 14), gilt, end.x, end.y, end.z);
		joint.rotation.z = Math.PI / 2;
		joint.rotation.y = -s * 0.5;
		g.add(joint);
		const tip = ear[ear.length - 1];
		const cap = mesh(new THREE.SphereGeometry(0.014, 14, 10), gilt, tip.x, tip.y, tip.z);
		cap.scale.set(1, 1.4, 1);
		g.add(cap);
		g.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.012), hornPale, end.x + s * 0.01, end.y, end.z - 0.012));
		tips.push(tip.clone().addScaledVector(dir, -0.006));
	}
	// the grip, where the bow goes through the head: horn centre, bound in crimson silk cord, gilt at each end
	g.add(mesh(new THREE.BoxGeometry(0.1, 0.044, 0.03), horn, 0, BOW_Y, BOW_Z));
	for (const s of [-1, 1]) {
		const wrapGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.05, 16, 1, false);
		const wuv = wrapGeo.getAttribute('uv') as THREE.BufferAttribute;
		for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) * 3, wuv.getY(i) * 2);
		const wrap = mesh(wrapGeo, lashing, s * 0.075, BOW_Y, BOW_Z - 0.003);
		wrap.rotation.z = Math.PI / 2;
		wrap.scale.set(1, 1, 0.8);
		g.add(wrap);
		for (const x of [0.048, 0.102]) {
			const ring = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 16), gilt, s * x, BOW_Y, BOW_Z - 0.003);
			ring.rotation.z = Math.PI / 2;
			ring.scale.set(1, 1, 0.8);
			g.add(ring);
		}
	}
	for (const z of [BOW_Z - 0.03, BOW_Z + 0.03]) g.add(mesh(new THREE.BoxGeometry(W + 0.03, 0.01, 0.008), gilt, 0, BOW_Y, z));

	/* ---------------- the string, drawn back to the lock and held by its teeth */
	const nut = new THREE.Vector3(0, H + 0.014, LOCK_Z + 0.022);
	for (const tip of tips) {
		g.add(rod(tip, nut, 0.0032, silkCord, 8));
		// served ends: a whipping of finer cord near each ear
		const d = nut.clone().sub(tip).normalize();
		g.add(rod(tip.clone().addScaledVector(d, 0.01), tip.clone().addScaledVector(d, 0.07), 0.0042, lashing, 8));
	}
	g.add(rod(nut.clone().add(new THREE.Vector3(-0.03, 0, 0.004)), nut.clone().add(new THREE.Vector3(0.03, 0, 0.004)), 0.0042, silkCord, 8));

	/* ---------------- the lock (노기), Han type, in gilt bronze */
	g.add(mesh(new THREE.BoxGeometry(0.036, 0.062, 0.15), mats.bronze, 0, H - 0.024, LOCK_Z));
	g.add(mesh(new THREE.BoxGeometry(0.04, 0.006, 0.152), gilt, 0, H + 0.008, LOCK_Z));
	// the teeth (牙) that hold the string
	for (const x of [-0.009, 0.009]) {
		const tooth = mesh(new THREE.BoxGeometry(0.008, 0.034, 0.012), gilt, x, H + 0.022, LOCK_Z + 0.03);
		tooth.rotation.x = -0.25;
		g.add(tooth);
	}
	// the sight (望山): a tall blade behind the teeth, cut with a range scale
	const sight = mesh(new THREE.BoxGeometry(0.022, 0.08, 0.006), gilt, 0, H + 0.05, LOCK_Z + 0.004);
	sight.rotation.x = -0.12;
	g.add(sight);
	for (let k = 0; k < 7; k++) {
		const tick = mesh(new THREE.BoxGeometry(k % 2 ? 0.01 : 0.016, 0.0014, 0.0012), mats.darkIron, 0, H + 0.024 + k * 0.009, LOCK_Z + 0.0005 - k * 0.001);
		g.add(tick);
	}
	// the trigger (懸刀) hanging below, and the two pins through the lock with domed heads
	const trigger = mesh(new THREE.BoxGeometry(0.012, 0.12, 0.018), gilt, 0, H - 0.115, LOCK_Z - 0.035);
	trigger.rotation.x = 0.28;
	g.add(trigger);
	g.add(mesh(new THREE.SphereGeometry(0.01, 12, 10), gilt, 0, H - 0.17, LOCK_Z - 0.05));
	for (const z of [LOCK_Z - 0.045, LOCK_Z + 0.045]) {
		const pin = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, W + 0.03, 12), gilt, 0, H - 0.035, z);
		pin.rotation.z = Math.PI / 2;
		g.add(pin);
		for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.009, 12, 8), gilt, s * (W / 2 + 0.014), H - 0.035, z));
	}

	/* ---------------- a long bolt in the groove: red-lacquered bands, three crow vanes, a square iron head */
	const BOLT_TAIL = LOCK_Z + 0.03;
	const BOLT_TIP = HEAD + 0.2;
	const shaftMat = owned(new THREE.MeshStandardMaterial({ color: '#c3a575', roughness: 0.5 }));
	const by = H + 0.016;
	g.add(rod(new THREE.Vector3(0, by, BOLT_TAIL), new THREE.Vector3(0, by, BOLT_TIP - 0.07), 0.0062, shaftMat, 10));
	for (const z of [BOLT_TAIL + 0.012, BOLT_TAIL + 0.16, BOLT_TIP - 0.1]) g.add(rod(new THREE.Vector3(0, by, z - 0.006), new THREE.Vector3(0, by, z + 0.006), 0.0068, mats.vermilion, 10));
	const head = mesh(new THREE.ConeGeometry(0.012, 0.085, 4), mats.darkIron, 0, by, BOLT_TIP - 0.03);
	head.rotation.x = Math.PI / 2;
	head.rotation.z = Math.PI / 4;
	g.add(head);
	g.add(mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.03, 8).rotateX(Math.PI / 2), mats.darkIron, 0, by, BOLT_TIP - 0.08));
	const vane = new THREE.Shape();
	vane.moveTo(0, 0);
	vane.lineTo(0.11, 0);
	vane.quadraticCurveTo(0.08, 0.02, 0.012, 0.024);
	vane.lineTo(0, 0);
	const vaneGeo = new THREE.ShapeGeometry(vane, 6);
	for (let k = 0; k < 3; k++) {
		const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
		const v = mesh(vaneGeo, mats.featherCrow);
		const holder = new THREE.Group();
		holder.position.set(0, by, BOLT_TAIL + 0.03);
		holder.rotation.z = a;
		v.rotation.y = -Math.PI / 2;
		v.position.y = 0.006;
		holder.add(v);
		g.add(holder);
	}

	/* ---------------- the trestle: a forked yoke under the head on a pivot, a post under the butt */
	const legs = (z: number, spread: number, top: number) => {
		g.add(mesh(new THREE.BoxGeometry(spread + 0.12, 0.045, 0.09), trestleWood, 0, 0.0225, z));
		for (const s of [-1, 1]) {
			g.add(mesh(new THREE.BoxGeometry(0.05, 0.016, 0.1), gilt, s * (spread / 2 + 0.02), 0.052, z));
			g.add(rod(new THREE.Vector3(s * spread * 0.48, 0.045, z), new THREE.Vector3(s * 0.045, top, z), 0.019, trestleWood, 10));
		}
		g.add(mesh(new THREE.BoxGeometry(spread * 0.55, 0.03, 0.05), trestleWood, 0, top * 0.42, z));
	};
	const FRONT = HEAD - 0.2;
	const REAR = -STOCK / 2 + 0.16;
	legs(FRONT, 0.5, H - 0.2);
	legs(REAR, 0.4, H - 0.16);
	// the yoke cradles the stock, and turns on a gilt pin
	g.add(mesh(new THREE.BoxGeometry(0.17, 0.04, 0.08), trestleWood, 0, H - 0.18, FRONT));
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.022, 0.11, 0.07), trestleWood, s * (W / 2 + 0.022), H - 0.13, FRONT));
	const pivot = mesh(new THREE.CylinderGeometry(0.009, 0.009, W + 0.09, 12), gilt, 0, H - 0.1, FRONT);
	pivot.rotation.z = Math.PI / 2;
	g.add(pivot);
	g.add(mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), trestleWood, 0, H - 0.165, REAR));
	// sleepers joining the two frames
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.04, 0.035, FRONT - REAR + 0.08), trestleWood, s * 0.17, 0.06, (FRONT + REAR) / 2));

	/* ---------------- the windlass under the butt, for spanning the bow */
	const WZ = REAR - 0.02;
	const WY = 0.3;
	const drum = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 18), trestleWood, 0, WY, WZ);
	drum.rotation.z = Math.PI / 2;
	g.add(drum);
	for (let k = 0; k < 7; k++) {
		const turn = mesh(new THREE.TorusGeometry(0.034, 0.004, 6, 20), silkCord, -0.06 + k * 0.02, WY, WZ);
		turn.rotation.y = Math.PI / 2;
		g.add(turn);
	}
	for (const s of [-1, 1]) {
		g.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 18).rotateZ(Math.PI / 2), gilt, s * 0.106, WY, WZ));
		for (let k = 0; k < 4; k++) {
			const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
			const from = new THREE.Vector3(s * 0.112, WY, WZ);
			const to = from.clone().add(new THREE.Vector3(0, Math.cos(a) * 0.11, Math.sin(a) * 0.11));
			g.add(rod(from, to, 0.007, trestleWood, 8));
			g.add(mesh(new THREE.SphereGeometry(0.01, 10, 8), gilt, to.x, to.y, to.z));
		}
	}
	// its rope runs up to a hook that takes the string
	g.add(rod(new THREE.Vector3(0, WY + 0.034, WZ), new THREE.Vector3(0, H - 0.1, -STOCK / 2 + 0.03), 0.004, silkCord, 6));

	/* ---------------- a box of spare bolts hung on the rear legs */
	const BOX_Z = REAR + 0.13;
	const boxY = 0.2;
	for (const [w, h, d, x, y, z] of [
		[0.16, 0.012, 0.08, 0, boxY - 0.06, BOX_Z],
		[0.16, 0.12, 0.01, 0, boxY, BOX_Z - 0.035],
		[0.16, 0.12, 0.01, 0, boxY, BOX_Z + 0.035],
		[0.01, 0.12, 0.08, -0.075, boxY, BOX_Z],
		[0.01, 0.12, 0.08, 0.075, boxY, BOX_Z]
	] as const)
		g.add(mesh(new THREE.BoxGeometry(w, h, d), trestleWood, x, y, z));
	for (let k = 0; k < 6; k++) {
		const x = -0.055 + k * 0.022;
		const z = BOX_Z + (k % 2 ? 0.012 : -0.012);
		const top = boxY + 0.22 + (k % 3) * 0.01;
		g.add(rod(new THREE.Vector3(x, boxY - 0.05, z), new THREE.Vector3(x, top, z), 0.005, shaftMat, 8));
		const p = mesh(new THREE.ConeGeometry(0.009, 0.05, 4), mats.darkIron, x, top + 0.025, z);
		p.rotation.y = Math.PI / 4;
		g.add(p);
	}
	return g;
}
