import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { stoneMat } from './relicCulture';

/**
 * Things every Samhan people shared and its neighbours did not, at true size (metres). Each stands on
 * the floor, or a low stand, facing +z.
 *
 * - The white clothes (백의): the jacket and trousers of undyed hemp. Records of the Three Kingdoms 30
 *   says of Buyeo 在國衣尚白; the Book of Sui says of Silla 服色尚素.
 * - The gudeul (구들), the heated floor, in a cutaway. The Old Book of Tang says of Goguryeo 冬月皆作長坑
 *   下然熅火以取暖; the flues are found in the Samhan villages of the south as well.
 * - A table dolmen (고인돌), smaller than the great ones of Ganghwa, as tall as a man.
 * - The founders' eggs: Hyukgose's purple egg, Jumong's, and Suro's six of gold in their gold box.
 * - The drum of the heaven festivals (迎鼓, 東盟, 舞天).
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

const owned = <M extends THREE.Material>(m: M): M => {
	m.userData.owned = true;
	return m;
};

const std = (color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
	owned(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));

/** A smooth noise of position, the same for the same point, so a box's shared corners move together. */
function noise(x: number, y: number, z: number, seed: number): number {
	return (
		Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed * 0.7) * 0.5 +
		Math.sin(y * 4.3 + z * 1.9 + seed * 1.3) * 0.3 +
		Math.sin(x * 9.7 + y * 7.1 + z * 8.3 + seed * 2.1) * 0.2
	);
}

/** A box of stone, its faces broken and bulged by `amp`. */
function rough(w: number, h: number, d: number, amp: number, seed: number, seg = 10): THREE.BufferGeometry {
	const geo = new THREE.BoxGeometry(w, h, d, seg, Math.max(2, Math.round(seg * h / Math.max(w, d))), seg);
	const p = geo.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = noise(v.x / w * 2, v.y / h * 2, v.z / d * 2, seed);
		// round the corners a little, then push along the outward direction
		const k = 1 - 0.08 * (Math.abs(v.x / w * 2) * Math.abs(v.y / h * 2) + Math.abs(v.y / h * 2) * Math.abs(v.z / d * 2) + Math.abs(v.x / w * 2) * Math.abs(v.z / d * 2)) / 3;
		const dir = new THREE.Vector3(v.x / w, v.y / h, v.z / d).normalize();
		v.multiplyScalar(k).addScaledVector(dir, n * amp);
		p.setXYZ(i, v.x, v.y, v.z);
	}
	geo.computeVertexNormals();
	return geo;
}

/* ------------------------------------------------------------------ the white clothes */

/**
 * The white clothes of the Samhan: a hip-length jacket of undyed hemp, wrapped and belted, with narrow
 * cuffs and a band of the same cloth a shade darker down its edges, over wide trousers tied at the
 * ankle, hung on a wooden cross-stand. Goguryeo's tomb murals show the cut, and the people of every
 * kingdom wore it white. Its owners in this hall are the farmers, the fishermen and the women at the
 * wells, so it has no colour at all.
 */
export function whiteClothes(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-white-clothes';
	const hemp = std('#ece6d6', 0.92, 0, { side: THREE.DoubleSide });
	const band = std('#d6ccb4', 0.9);
	const stand = mats.wood;

	// the stand: a foot, a post, a cross-bar at the shoulders
	g.add(mesh(new THREE.BoxGeometry(0.62, 0.05, 0.42), stand, 0, 0.025, 0));
	g.add(mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.5, 12), stand, 0, 0.78, -0.02));
	const bar = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.34, 12), stand, 0, 1.47, -0.02);
	bar.rotation.z = Math.PI / 2;
	g.add(bar);
	for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.026, 12, 10), stand, s * 0.67, 1.47, -0.02));

	// the trousers: two wide legs gathered at the waist and tied at the ankle
	const waistY = 1.0;
	for (const s of [-1, 1]) {
		const pts: THREE.Vector2[] = [];
		for (let i = 0; i <= 14; i++) {
			const t = i / 14; // 0 at the ankle, 1 at the waist
			const r = t < 0.06 ? 0.06 + t * 0.9 : 0.115 + Math.sin(t * Math.PI) * 0.03 - t * 0.01;
			pts.push(new THREE.Vector2(r, 0.1 + t * (waistY - 0.1)));
		}
		const leg = mesh(new THREE.LatheGeometry(pts, 20), hemp, s * 0.1, 0, 0);
		leg.scale.z = 0.8;
		g.add(leg);
		// the ankle tie (대님)
		const tie = mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 20), band, s * 0.1, 0.13, 0);
		tie.rotation.x = Math.PI / 2;
		g.add(tie);
	}
	// the waistband and its cord
	g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24, 1, true), hemp, 0, waistY, 0));

	// the jacket: a body from hip to shoulder, wrapped left over right
	const top = 1.47;
	const hip = 0.78;
	const body: THREE.Vector2[] = [];
	for (let i = 0; i <= 12; i++) {
		const t = i / 12;
		const r = 0.235 - t * 0.04 + Math.sin(t * Math.PI) * 0.015;
		body.push(new THREE.Vector2(t > 0.95 ? r * (1 - (t - 0.95) * 10) + 0.07 : r, hip + t * (top - hip)));
	}
	const torso = mesh(new THREE.LatheGeometry(body, 28), hemp, 0, 0, 0);
	torso.scale.z = 0.62;
	g.add(torso);
	// the front flap: a panel laid over from the wearer's right to his left, its edge banded
	const flap = new THREE.Shape();
	flap.moveTo(-0.07, top - 0.02);
	flap.lineTo(0.2, hip + 0.16);
	flap.lineTo(0.21, hip);
	flap.lineTo(-0.2, hip);
	flap.lineTo(-0.2, top - 0.08);
	const flapMesh = mesh(new THREE.ShapeGeometry(flap), hemp, 0, 0, 0.152);
	g.add(flapMesh);
	const edge = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.07, top - 0.02, 0.156), new THREE.Vector3(0.07, hip + 0.42, 0.158), new THREE.Vector3(0.2, hip + 0.16, 0.156), new THREE.Vector3(0.21, hip + 0.01, 0.152)]);
	g.add(mesh(new THREE.TubeGeometry(edge, 24, 0.012, 6, false), band));
	// the collar band round the neck and the hem band
	const collar = mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 24), band, 0, top - 0.005, 0);
	collar.rotation.x = Math.PI / 2;
	collar.scale.y = 0.8;
	g.add(collar);
	const hem = mesh(new THREE.TorusGeometry(0.232, 0.012, 6, 40), band, 0, hip + 0.01, 0);
	hem.rotation.x = Math.PI / 2;
	hem.scale.y = 0.62;
	g.add(hem);
	// the belt, knotted at the front with two tails
	const belt = mesh(new THREE.TorusGeometry(0.228, 0.014, 6, 40), band, 0, hip + 0.2, 0);
	belt.rotation.x = Math.PI / 2;
	belt.scale.y = 0.64;
	g.add(belt);
	g.add(mesh(new THREE.SphereGeometry(0.024, 10, 8), band, 0.05, hip + 0.2, 0.15));
	for (const [dx, len, rz] of [[0.04, 0.2, 0.12], [0.07, 0.16, -0.1]] as const) {
		const tail = mesh(new THREE.BoxGeometry(0.03, len, 0.006), band, dx, hip + 0.2 - len / 2, 0.152);
		tail.rotation.z = rz;
		g.add(tail);
	}
	// the sleeves: along the bar, wide at the shoulder and narrow at the cuff, a little sag
	for (const s of [-1, 1]) {
		const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.17, top - 0.06, -0.01), new THREE.Vector3(s * 0.4, top - 0.09, -0.015), new THREE.Vector3(s * 0.62, top - 0.06, -0.02)]);
		const sleeve = new THREE.TubeGeometry(curve, 24, 1, 16, false);
		const p = sleeve.attributes.position;
		const v = new THREE.Vector3();
		// a tube of radius 1 scaled ring by ring: 9 cm at the shoulder, 4.5 cm at the cuff
		for (let i = 0; i < p.count; i++) {
			const ring = Math.floor(i / 17);
			const t = ring / 24;
			const c = curve.getPointAt(t);
			v.fromBufferAttribute(p, i).sub(c);
			const r = 0.09 - t * 0.045 + Math.sin(t * Math.PI) * 0.01;
			v.multiplyScalar(r);
			v.y *= 1.1;
			p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z * 0.8);
		}
		sleeve.computeVertexNormals();
		g.add(mesh(sleeve, hemp));
		const cuff = mesh(new THREE.TorusGeometry(0.046, 0.01, 6, 18), band, s * 0.62, top - 0.06, -0.02);
		cuff.rotation.y = Math.PI / 2;
		g.add(cuff);
	}
	return g;
}

/* ------------------------------------------------------------------ the gudeul */

/**
 * The gudeul, in a cutaway a metre and a half long. A firebox at the front with embers in it; three
 * flues of laid stone running back under the floor; flat stones over the flues, clay over the stones,
 * and oiled paper over the clay, with the near half cut away so the flues show; a clay chimney at the
 * back. The smoke goes the long way, and the floor holds the heat all night.
 */
export function gudeul(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gudeul';
	const L = 1.5;
	const W = 0.9;
	const H = 0.42;
	const stone = stoneMat('#8f887b');
	const flagstone = stoneMat('#6b665d');
	const clay = std('#a07a52', 0.95);
	const paper = std('#c99a4e', 0.35, 0, { emissive: '#2a1a06', emissiveIntensity: 0.15 });
	const soot = std('#1b1816', 0.95);
	const ember = owned(new THREE.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a08', emissiveIntensity: 1.6, roughness: 0.8 }));
	// the base of packed earth
	g.add(mesh(new THREE.BoxGeometry(W + 0.1, 0.06, L + 0.1), clay, 0, 0.03, 0));
	// the outer walls of laid stone: two long sides and the back
	for (const s of [-1, 1]) g.add(mesh(rough(0.1, H, L, 0.008, 3 + s, 8), stone, s * (W / 2 - 0.05), 0.06 + H / 2, 0));
	g.add(mesh(rough(W, H, 0.1, 0.008, 7, 8), stone, 0, 0.06 + H / 2, -L / 2 + 0.05));
	// the flue walls (고래둑): two rows of stones between three channels, with sooted floors
	const chan = (W - 0.2) / 3;
	for (const k of [-1, 1]) {
		for (let i = 0; i < 9; i++) {
			const z = L / 2 - 0.25 - i * 0.135;
			g.add(mesh(rough(0.07, H - 0.06, 0.12, 0.01, i * 3.1 + k, 4), stone, k * chan / 2, 0.06 + (H - 0.06) / 2, z));
		}
	}
	g.add(mesh(new THREE.BoxGeometry(W - 0.2, 0.01, L - 0.35), soot, 0, 0.066, -0.08));
	// the firebox (아궁이) at the front: a stone arch, embers on its floor
	for (const s of [-1, 1]) g.add(mesh(rough(0.14, H, 0.2, 0.01, 11 + s, 6), stone, s * 0.2, 0.06 + H / 2, L / 2 - 0.1));
	const lintel = mesh(rough(0.56, 0.1, 0.22, 0.01, 13, 8), flagstone, 0, 0.06 + H + 0.02, L / 2 - 0.1);
	g.add(lintel);
	g.add(mesh(new THREE.BoxGeometry(0.26, 0.01, 0.2), soot, 0, 0.067, L / 2 - 0.1));
	for (let i = 0; i < 9; i++) {
		const e = mesh(new THREE.IcosahedronGeometry(0.018 + (i % 3) * 0.006, 0), ember, -0.08 + (i % 5) * 0.04, 0.08, L / 2 - 0.16 + Math.floor(i / 5) * 0.06);
		e.castShadow = false;
		g.add(e);
	}
	// two half-burnt sticks of pine in the mouth
	for (const s of [-1, 1]) {
		const stick = mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.36, 8), soot, s * 0.04, 0.095, L / 2 + 0.04);
		stick.rotation.x = Math.PI / 2 - 0.15;
		stick.rotation.z = s * 0.25;
		g.add(stick);
	}
	// the cover: flat stones (구들장) over the back half, clay over them, oiled paper over the clay
	const coverL = L * 0.55;
	const coverZ = -L / 2 + coverL / 2;
	const topY = 0.06 + H;
	for (let i = 0; i < 4; i++) {
		for (let j = 0; j < 2; j++) {
			g.add(mesh(rough(W / 2 - 0.01, 0.06, coverL / 4 - 0.01, 0.006, i * 5 + j, 6), flagstone, (j - 0.5) * W / 2, topY + 0.03, -L / 2 + (i + 0.5) * coverL / 4));
		}
	}
	g.add(mesh(new THREE.BoxGeometry(W, 0.05, coverL * 0.82), clay, 0, topY + 0.085, -L / 2 + coverL * 0.41));
	g.add(mesh(new THREE.BoxGeometry(W, 0.006, coverL * 0.6), paper, 0, topY + 0.113, -L / 2 + coverL * 0.3));
	// the chimney (굴뚝) at the back corner: clay over stone, a little leaning
	const chim = mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.25, 14), clay, W / 2 - 0.12, 0.06 + 0.625, -L / 2 - 0.12);
	chim.rotation.z = 0.03;
	g.add(chim);
	g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), soot, W / 2 - 0.1, 0.06 + 1.255, -L / 2 - 0.12));
	return g;
}

/* ------------------------------------------------------------------ the dolmen */

/**
 * A table dolmen: two great slabs set on edge, two smaller ones closing the ends, and a capstone laid
 * over them, the chamber between. This one is 1.7 m tall; the greatest, at Bugeun-ri on Ganghwa, is
 * 2.6 m with a capstone 6.4 m long.
 */
export function dolmen(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-dolmen';
	const granite = stoneMat('#958f83');
	const lichen = std('#9a9a6a', 1);
	const H = 1.25;
	for (const s of [-1, 1]) {
		const slab = mesh(rough(0.22, H, 1.3, 0.025, 2 + s * 3, 10), granite, s * 0.62, H / 2 - 0.05, 0);
		slab.rotation.z = -s * 0.04;
		g.add(slab);
	}
	g.add(mesh(rough(1.0, H * 0.82, 0.18, 0.02, 9, 8), granite, 0, H * 0.41 - 0.05, -0.6));
	const cap = mesh(rough(2.5, 0.42, 2.0, 0.05, 17, 14), granite, 0.04, H + 0.17, 0.02);
	cap.rotation.y = 0.08;
	cap.rotation.z = 0.025;
	g.add(cap);
	// a few patches of lichen on the capstone, and stones at the foot
	for (let i = 0; i < 6; i++) {
		const a = i * 1.9;
		const p = mesh(new THREE.CircleGeometry(0.06 + (i % 3) * 0.04, 10), lichen, Math.cos(a) * 0.7, H + 0.39, Math.sin(a) * 0.55);
		p.rotation.x = -Math.PI / 2;
		p.castShadow = false;
		g.add(p);
	}
	for (let i = 0; i < 7; i++) {
		const a = i * 0.9 + 0.4;
		g.add(mesh(rough(0.2 + (i % 3) * 0.08, 0.12, 0.18, 0.02, 30 + i, 4), granite, Math.cos(a) * 1.15, 0.05, Math.sin(a) * 1.05));
	}
	return g;
}

/* ------------------------------------------------------------------ the founders' eggs */

/** An egg standing on its round end, `h` tall. */
function egg(h: number, mat: THREE.Material): THREE.Mesh {
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 24; i++) {
		const t = i / 24;
		const a = t * Math.PI;
		// broad at the foot, narrower at the crown
		const r = Math.sin(a) * (0.36 + 0.07 * Math.cos(a)) * h;
		pts.push(new THREE.Vector2(Math.max(r, 0.0001), (1 - Math.cos(a)) * 0.5 * h));
	}
	return mesh(new THREE.LatheGeometry(pts, 28), mat);
}

/**
 * The founders' eggs on one stand: Hyukgose's purple egg on a red cushion, Jumong's on a white one, and
 * between them Suro's open gold box with its six eggs of gold. A low table of black lacquer holds them.
 */
export function foundersEggs(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-founders-eggs';
	const purple = owned(new THREE.MeshPhysicalMaterial({ color: '#6b3a8c', roughness: 0.28, clearcoat: 0.6, sheen: 0.4, sheenColor: new THREE.Color('#c9a6ff') }));
	const shell = owned(new THREE.MeshPhysicalMaterial({ color: '#f3eee2', roughness: 0.35, clearcoat: 0.3 }));
	const redSilk = mats.crimsonSilk;
	const whiteSilk = std('#efe9dc', 0.7);
	// the table
	g.add(mesh(new THREE.BoxGeometry(0.78, 0.03, 0.34), mats.lacquer, 0, 0.145, 0));
	for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.03, 0.13, 0.03), mats.lacquer, sx * 0.36, 0.065, sz * 0.14));
	const Y = 0.16;
	// Hyukgose's, on the left: purple, 22 cm, on a red cushion
	const cushion = (x: number, mat: THREE.Material) => {
		const c = mesh(new THREE.SphereGeometry(0.1, 20, 12), mat, x, Y + 0.02, 0);
		c.scale.set(1, 0.28, 1);
		g.add(c);
	};
	cushion(-0.25, redSilk);
	const e1 = egg(0.22, purple);
	e1.position.set(-0.25, Y + 0.035, 0);
	g.add(e1);
	// Jumong's, on the right: white, 17 cm, "as large as five sheng"
	cushion(0.25, whiteSilk);
	const e2 = egg(0.17, shell);
	e2.position.set(0.25, Y + 0.035, 0);
	e2.rotation.z = 0.12;
	g.add(e2);
	// Suro's, in the middle: an open gold box of six gold eggs, lid leaning on it
	const BW = 0.2;
	const BD = 0.15;
	const BH = 0.07;
	const gold = mats.gold;
	g.add(mesh(new THREE.BoxGeometry(BW, 0.006, BD), gold, 0, Y + 0.003, 0));
	for (const [w, d, x, z] of [[BW, 0.006, 0, BD / 2], [BW, 0.006, 0, -BD / 2], [0.006, BD, BW / 2, 0], [0.006, BD, -BW / 2, 0]] as const) {
		g.add(mesh(new THREE.BoxGeometry(w, BH, d), gold, x, Y + BH / 2, z));
	}
	g.add(mesh(new THREE.BoxGeometry(BW - 0.01, 0.01, BD - 0.01), mats.crimsonSilk, 0, Y + 0.012, 0));
	for (let i = 0; i < 6; i++) {
		const e = egg(0.055, gold);
		e.position.set(-0.06 + (i % 3) * 0.06, Y + 0.016, (Math.floor(i / 3) - 0.5) * 0.06);
		e.rotation.z = 1.2;
		e.rotation.y = i * 0.7;
		e.position.y += 0.02;
		g.add(e);
	}
	const lid = mesh(new THREE.BoxGeometry(BW + 0.01, 0.012, BD + 0.01), gold, 0, Y + BH + 0.045, -BD / 2 - 0.03);
	lid.rotation.x = -1.15;
	g.add(lid);
	return g;
}

/* ------------------------------------------------------------------ the drum of the heaven festivals */

/**
 * The drum of the heaven festivals: a barrel drum of red-lacquered wood, its two heads of ox hide
 * nailed round with bronze, slung in a frame of four legs, with a pair of beaters on the frame. The
 * records name the festivals, not the drum; Buyeo's even took its name from the drumming.
 */
export function heavenDrum(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-heaven-drum';
	const R = 0.36;
	const L = 0.62;
	const Y = 0.95;
	const hide = std('#d9c6a0', 0.75);
	const red = mats.vermilion;
	// the barrel, along x
	const prof: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const t = i / 16;
		prof.push(new THREE.Vector2(R + Math.sin(t * Math.PI) * 0.06, -L / 2 + t * L));
	}
	const barrel = mesh(new THREE.LatheGeometry(prof, 40), red, 0, Y, 0);
	barrel.rotation.z = Math.PI / 2;
	g.add(barrel);
	for (const s of [-1, 1]) {
		const head = mesh(new THREE.CircleGeometry(R - 0.005, 40), hide, s * (L / 2 + 0.002), Y, 0);
		head.rotation.y = s * Math.PI / 2;
		g.add(head);
		// one painted ring of black at the centre, where the beater falls
		const ring = mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 40), mats.lacquer, s * (L / 2 + 0.004), Y, 0);
		ring.rotation.y = Math.PI / 2;
		g.add(ring);
		// the bronze nails round the rim
		for (let i = 0; i < 28; i++) {
			const a = (i / 28) * Math.PI * 2;
			g.add(mesh(new THREE.SphereGeometry(0.011, 8, 6), mats.bronze, s * (L / 2 - 0.02), Y + Math.cos(a) * (R + 0.005), Math.sin(a) * (R + 0.005)));
		}
	}
	// two iron rings on the barrel, where the drum hangs
	for (const s of [-1, 1]) {
		const ring = mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 18), mats.darkIron, s * 0.12, Y + R + 0.07, 0);
		g.add(ring);
	}
	// the frame: four splayed legs, two cross-pieces at the top, the drum on cords
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			const leg = mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.55, 10), red, sx * 0.5, 0.75, sz * 0.22);
			leg.rotation.z = sx * 0.1;
			leg.rotation.x = -sz * 0.08;
			g.add(leg);
		}
		const cross = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.6), red, sx * 0.43, 1.5, 0);
		g.add(cross);
	}
	const beam = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 12), red, 0, 1.52, 0);
	beam.rotation.z = Math.PI / 2;
	g.add(beam);
	for (const s of [-1, 1]) {
		g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), mats.crimsonSilk, s * 0.12, 1.42, 0));
		for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mats.gold, s * 0.43, 1.5, z * 0.3));
	}
	// the beaters, laid across the frame's foot
	for (const s of [-1, 1]) {
		const stick = mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.42, 8), mats.wood, s * 0.08, 0.06, 0.35);
		stick.rotation.z = Math.PI / 2;
		stick.rotation.y = s * 0.2;
		g.add(stick);
		g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), mats.crimsonSilk, s * 0.08 + Math.cos(s * 0.2) * 0.21, 0.06, 0.35 - Math.sin(s * 0.2) * 0.21));
	}
	return g;
}
