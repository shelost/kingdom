import * as THREE from 'three';
import type { RelicMats } from './relicModels';

/**
 * Heaven's gifts and the founders' keepsakes, at true size (metres), each on the floor or its own low
 * stand, facing +z.
 *
 * - The Jade Belt of Jinpyeong (天賜玉帶): Samguk Yusa 1, 天賜玉帶. In the king's first year an angel came
 *   down to the palace and gave him a jade belt from the Lord on High; he wore it at the great rites of
 *   Heaven and the ancestral temple. Gyeongsun gave it to Wang Geon in 937. Its sixty-two plaques are
 *   the record's (鈒帶六十二); the rest of the form follows Silla's excavated gold belts, done in jade.
 * - The Jade Whip of Jumong (玉鞭): Yi Gyu-bo's Lay of King Dongmyeong (1193), quoting the old Samguk-sa:
 *   with the flood over Songyang's city, the king drew a line on the water with his jade whip and the
 *   water went down. The form is the chronicle's.
 * - The Pasa stone pagoda (婆娑石塔): Samguk Yusa 3, 金官城婆娑石塔: four-sided, five storeys, of a strange
 *   faintly red stone, brought on Heo Hwang-ok's ship from Ayuta to still the waves. It stands at her
 *   tomb in Gimhae today, worn and broken; the hall shows it whole.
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

/* ------------------------------------------------------------------ the Jade Belt of Jinpyeong */

/**
 * Laid out on a low black-lacquer stand, as it would be brought out for a rite: a band of dark leather
 * in an open oval, sixty-two square jade plaques round it each in a thin gold frame, a gold buckle at
 * the front, and Silla's hanging pendants (gold chains ending in comma-shaped jades, a fish, a tiny
 * knife) falling over the stand's front edge.
 */
export function jadeBelt(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jade-belt';
	const leather = owned(new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.7 }));
	const jade = mats.jadeGreen;
	const gold = mats.gold;
	/* the stand */
	const top = 0.16;
	g.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.5), mats.lacquer, 0, top - 0.015, 0));
	for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.035, top - 0.03, 0.035), mats.lacquer, sx * 0.27, (top - 0.03) / 2, sz * 0.21));
	/* the belt lies on a silk-covered board tilted up toward the viewer, its front edge on the stand */
	const deck = new THREE.Group();
	const inner = new THREE.Group();
	deck.add(inner);
	deck.position.set(0, top, 0.23);
	inner.position.set(0, -top, -0.23);
	deck.rotation.x = 0.55;
	g.add(deck);
	inner.add(mesh(new THREE.BoxGeometry(0.6, 0.02, 0.48), mats.lacquer, 0, top - 0.01, 0));
	inner.add(mesh(new THREE.BoxGeometry(0.58, 0.006, 0.46), mats.crimsonSilk, 0, top + 0.003, 0));
	/* the band: an oval 0.5 × 0.36, open at the front where the buckle closes it */
	const A = 0.24;
	const B = 0.17;
	const y = top + 0.012;
	const N = 62;
	const at = (t: number): [number, number, number] => {
		const a = Math.PI / 2 + t * Math.PI * 2;
		return [Math.cos(a) * A, Math.sin(a) * B, a];
	};
	const band = new THREE.CatmullRomCurve3(
		Array.from({ length: 65 }, (_, i) => {
			const [x, z] = at(0.02 + (i / 64) * 0.96);
			return new THREE.Vector3(x, y, z);
		})
	);
	const strap = mesh(new THREE.TubeGeometry(band, 128, 0.012, 4, false), leather);
	strap.scale.y = 0.5;
	strap.position.y = y * 0.5;
	inner.add(strap);
	/* the plaques: square, a gold frame round a jade face, each turned to the band */
	const plaque = new THREE.BoxGeometry(0.019, 0.006, 0.019);
	const frame = new THREE.BoxGeometry(0.023, 0.004, 0.023);
	for (let i = 0; i < N; i++) {
		const t = 0.035 + (i / (N - 1)) * 0.93;
		const [x, z, a] = at(t);
		const f = mesh(frame, gold, x, y + 0.004, z);
		f.rotation.y = -a;
		inner.add(f);
		const p = mesh(plaque, jade, x, y + 0.008, z);
		p.rotation.y = -a;
		inner.add(p);
	}
	/* the buckle at the front: a gold oval ring and its tongue */
	const buckle = mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 20), gold, 0, y + 0.006, B + 0.004);
	buckle.rotation.x = Math.PI / 2;
	buckle.scale.set(1.2, 1, 1);
	inner.add(buckle);
	inner.add(mesh(new THREE.BoxGeometry(0.006, 0.006, 0.05), gold, 0, y + 0.01, B));
	/* the pendants, falling over the stand's front edge */
	const drops = [-0.2, -0.13, -0.07, 0.07, 0.13, 0.2];
	drops.forEach((x, i) => {
		const len = 0.12 + (i % 3) * 0.04;
		const z0 = 0.23;
		/* a chain of gold links down the lacquer's front */
		for (let k = 0; k < 7; k++) {
			const link = mesh(new THREE.TorusGeometry(0.006, 0.0018, 4, 8), gold, x, top - (k * len) / 7, z0 + 0.008);
			link.rotation.y = k % 2 ? Math.PI / 2 : 0;
			g.add(link);
		}
		const end = top - len - 0.012;
		if (i % 3 === 0) {
			/* a comma-shaped jade (gogok) */
			const comma = mesh(new THREE.TorusGeometry(0.012, 0.008, 8, 14, Math.PI * 1.25), jade, x, end, z0 + 0.012);
			comma.rotation.z = Math.PI * 0.3;
			g.add(comma);
		} else if (i % 3 === 1) {
			/* a gold fish */
			const fish = mesh(new THREE.SphereGeometry(0.012, 10, 6), gold, x, end, z0 + 0.012);
			fish.scale.set(0.5, 1.6, 0.25);
			g.add(fish);
		} else {
			/* a small gold leaf */
			const leaf = mesh(new THREE.CircleGeometry(0.014, 5), gold, x, end, z0 + 0.012);
			leaf.scale.set(0.7, 1.2, 1);
			g.add(leaf);
		}
	});
	return g;
}

/* ------------------------------------------------------------------ the Jade Whip of Jumong */

/**
 * A rider's whip laid level on its rest: a grip of pale green jade carved in bamboo joints, gold
 * ferrules at both ends, a gold ring at the butt with a red silk cord and tassel, and a lash of
 * braided rawhide curving off the end.
 */
export function jadeWhip(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jade-whip';
	const jade = mats.jade;
	const gold = mats.gold;
	const hide = owned(new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.75 }));
	/* lying along x, the grip's middle at the origin */
	const L = 0.46;
	const joints = 5;
	for (let i = 0; i < joints; i++) {
		const seg = mesh(new THREE.CylinderGeometry(0.011, 0.012, L / joints - 0.004, 18), jade, -L / 2 + (i + 0.5) * (L / joints), 0, 0);
		seg.rotation.z = Math.PI / 2;
		g.add(seg);
		if (i) {
			const node = mesh(new THREE.TorusGeometry(0.0118, 0.0022, 6, 18), jade, -L / 2 + i * (L / joints), 0, 0);
			node.rotation.y = Math.PI / 2;
			g.add(node);
		}
	}
	for (const x of [-L / 2, L / 2]) {
		const f = mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.026, 18), gold, x, 0, 0);
		f.rotation.z = Math.PI / 2;
		g.add(f);
	}
	const ring = mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 18), gold, -L / 2 - 0.026, 0, 0);
	ring.rotation.y = Math.PI / 2;
	g.add(ring);
	/* the red cord and tassel from the ring */
	const cord = new THREE.CatmullRomCurve3([new THREE.Vector3(-L / 2 - 0.035, 0, 0), new THREE.Vector3(-L / 2 - 0.07, -0.01, 0.03), new THREE.Vector3(-L / 2 - 0.09, -0.012, 0.07)]);
	g.add(mesh(new THREE.TubeGeometry(cord, 16, 0.0025, 5, false), mats.crimsonSilk));
	const tassel = mesh(new THREE.ConeGeometry(0.012, 0.06, 10, 1, true), mats.crimsonSilk, -L / 2 - 0.1, -0.014, 0.1);
	tassel.rotation.x = Math.PI / 2;
	g.add(tassel);
	/* the lash: a braided thong curving off the tip and lying on the rest */
	const lash = new THREE.CatmullRomCurve3([
		new THREE.Vector3(L / 2 + 0.013, 0, 0),
		new THREE.Vector3(L / 2 + 0.12, -0.004, 0.02),
		new THREE.Vector3(L / 2 + 0.22, -0.008, 0.07),
		new THREE.Vector3(L / 2 + 0.28, -0.01, 0.14),
		new THREE.Vector3(L / 2 + 0.27, -0.011, 0.21)
	]);
	const thong = new THREE.TubeGeometry(lash, 64, 0.0055, 6, false);
	/* taper it toward the end */
	const p = thong.getAttribute('position');
	const v = new THREE.Vector3();
	const c = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const t = Math.floor(i / 7) / 64;
		lash.getPointAt(Math.min(1, t), c);
		v.sub(c).multiplyScalar(1 - t * 0.7).add(c);
		p.setXYZ(i, v.x, v.y, v.z);
	}
	thong.computeVertexNormals();
	g.add(mesh(thong, hide));
	return g;
}

/* ------------------------------------------------------------------ the Pasa stone pagoda */

/** A block of stone, its faces gently broken, in the faint red the record gives it. */
function block(w: number, h: number, d: number, seed: number): THREE.BufferGeometry {
	const geo = new THREE.BoxGeometry(w, h, d, 6, 3, 6);
	const p = geo.getAttribute('position');
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = Math.sin(v.x * 37 + seed) * Math.cos(v.z * 29 - seed) * 0.5 + Math.sin(v.y * 53 + v.x * 17 + seed * 2) * 0.5;
		const k = 1 + n * 0.05;
		p.setXYZ(i, v.x * k, v.y * (1 + n * 0.03), v.z * k);
	}
	geo.computeVertexNormals();
	return geo;
}

/**
 * Four-sided, five storeys: on a broad base stone, each storey a body stone and a flat roof stone,
 * stepping in as it rises, and a small finial on top. About a metre.
 */
export function pasaPagoda(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-pasa-pagoda';
	/* a reddish stone speckled pale, as the record says: 赤斑色 */
	const stone = owned(
		new THREE.MeshStandardMaterial({
			color: '#7a4c40',
			roughness: 0.92,
			map: speckle()
		})
	);
	let y = 0;
	const base = 0.6;
	g.add(mesh(block(base, 0.14, base, 1), stone, 0, y + 0.07, 0));
	y += 0.14;
	for (let s = 0; s < 5; s++) {
		const w = 0.36 - s * 0.045;
		const bh = 0.13 - s * 0.012;
		g.add(mesh(block(w, bh, w, 3 + s), stone, 0, y + bh / 2, 0));
		y += bh;
		const rw = w + 0.12;
		const rh = 0.045;
		const roof = mesh(block(rw, rh, rw, 11 + s), stone, 0, y + rh / 2, 0);
		g.add(roof);
		y += rh;
	}
	const finial = mesh(new THREE.SphereGeometry(0.05, 12, 8), stone, 0, y + 0.04, 0);
	finial.scale.y = 1.3;
	g.add(finial);
	return g;
}

function speckle(): THREE.CanvasTexture | null {
	if (typeof document === 'undefined') return null;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const ctx = c.getContext('2d')!;
	ctx.fillStyle = '#ffffff';
	ctx.fillRect(0, 0, 128, 128);
	for (let i = 0; i < 900; i++) {
		const r = Math.random();
		ctx.fillStyle = r < 0.5 ? 'rgba(255,236,220,0.9)' : r < 0.8 ? 'rgba(120,70,60,0.8)' : 'rgba(80,60,60,0.7)';
		ctx.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2);
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.SRGBColorSpace;
	t.userData.owned = true;
	return t;
}
