import * as THREE from 'three';
import type { RelicMats } from './relicModels';

/**
 * Things of the gods of the living world, at true size (metres).
 *
 * The Five-Dragon Chariot of Haemosu (오룡거, 五龍車), without its dragons. The Samguk Yusa (Northern
 * Buyeo) says the Lord of Heaven came down at Heulseunggol riding a chariot of five dragons; Yi
 * Gyubo's Lay of King Dongmyeong (1193), from the lost Old History of the Three Kingdoms, has him come
 * down every morning in it with a hundred followers on white swans, and go back up at evening. The
 * record gives no form. This one follows the chronicle's board (`/obj_haemosu_chariot.png`): a gold
 * car on two spoked wheels, open at the back, a rail that sweeps up into a prow, a sun at the front, a
 * single curved pole, and a yoke for five with its five saddles empty. Its reins are in the five
 * dragons' colours: jade, azure, crimson, gold and white.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, seg = 48): THREE.Mesh =>
	mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10, false), mat);

const owned = <M extends THREE.Material>(m: M): M => {
	m.userData.owned = true;
	return m;
};

/** The five dragons' colours, left to right as they run: jade, azure, crimson, gold, white. */
const FIVE = ['#2f7d4a', '#3b82c4', '#c0302a', '#e0b030', '#f2eee4'];

/** A spoked wheel in the x = 0 plane: rim, felloe, eighteen spokes, a hub with a gold sun on its cap. */
function wheel(mats: RelicMats, R: number, out: number): THREE.Group {
	const g = new THREE.Group();
	const rim = mesh(new THREE.TorusGeometry(R - 0.02, 0.026, 10, 72), mats.gold);
	rim.rotation.y = Math.PI / 2;
	g.add(rim);
	const tyre = mesh(new THREE.TorusGeometry(R - 0.002, 0.012, 8, 72), mats.giltBronze);
	tyre.rotation.y = Math.PI / 2;
	g.add(tyre);
	const N = 18;
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		const spoke = mesh(new THREE.CylinderGeometry(0.009, 0.013, R - 0.09, 8), mats.gold);
		spoke.position.set(out * 0.03, Math.sin(a) * (R / 2 + 0.025), Math.cos(a) * (R / 2 + 0.025));
		spoke.rotation.x = -a + Math.PI / 2;
		// spokes dished outward, as a chariot wheel's are
		spoke.rotation.z = out * 0.06;
		g.add(spoke);
	}
	const hub = mesh(
		new THREE.LatheGeometry(
			[
				[0.03, -0.14],
				[0.07, -0.1],
				[0.085, 0],
				[0.07, 0.1],
				[0.04, 0.16]
			].map(([r, y]) => new THREE.Vector2(r, y)),
			24
		),
		mats.gold
	);
	hub.rotation.z = (-out * Math.PI) / 2;
	g.add(hub);
	const sun = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 24), mats.giltBronze, out * 0.165, 0, 0);
	sun.rotation.z = Math.PI / 2;
	g.add(sun);
	// the linchpin through the axle end
	const pin = mesh(new THREE.BoxGeometry(0.012, 0.11, 0.016), mats.darkIron, out * 0.15, 0, 0);
	g.add(pin);
	return g;
}

/** A sun on the prow: a gold disc with a raised rim and twelve rays. */
function sunDisc(mats: RelicMats, r: number): THREE.Group {
	const g = new THREE.Group();
	const disc = mesh(new THREE.CylinderGeometry(r, r, 0.014, 40), mats.gold);
	disc.rotation.x = Math.PI / 2;
	g.add(disc);
	const ring = mesh(new THREE.TorusGeometry(r * 0.72, 0.008, 8, 40), mats.giltBronze, 0, 0, 0.008);
	g.add(ring);
	const boss = mesh(new THREE.SphereGeometry(r * 0.3, 20, 12), mats.gold, 0, 0, 0.004);
	boss.scale.z = 0.4;
	g.add(boss);
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const ray = mesh(new THREE.ConeGeometry(0.022, r * 0.55, 4), mats.gold, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, 0);
		ray.rotation.z = a - Math.PI / 2;
		ray.scale.z = 0.35;
		g.add(ray);
	}
	return g;
}

/**
 * The Five-Dragon Chariot. Built standing on the floor, its pole pointing to +z: wheels 1.2 m high,
 * the car 1.3 m wide, about 4.4 m from the back of the car to the yoke, the yoke 2.6 m across.
 */
export function fiveDragonChariot(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-five-dragon-chariot';
	const R = 0.6;
	const AX = R; // axle height
	const CW = 1.3; // car width
	const CD = 1.05; // car depth
	const FY = AX + 0.06; // floor height
	const crimson = owned(new THREE.MeshPhysicalMaterial({ color: '#8f1a16', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
	const cushion = owned(new THREE.MeshStandardMaterial({ color: '#b3201f', roughness: 0.75 }));

	// the axle and the wheels, outside the car
	const axle = mesh(new THREE.CylinderGeometry(0.03, 0.03, CW + 0.52, 14), mats.darkIron, 0, AX, 0);
	axle.rotation.z = Math.PI / 2;
	g.add(axle);
	for (const s of [-1, 1]) {
		const w = wheel(mats, R, s);
		w.position.set(s * (CW / 2 + 0.16), AX, 0);
		g.add(w);
	}

	// the floor: crimson lacquer framed in gold, with a crimson cushion
	g.add(mesh(new THREE.BoxGeometry(CW, 0.06, CD), crimson, 0, FY, 0));
	for (const s of [-1, 1]) {
		g.add(mesh(new THREE.BoxGeometry(CW + 0.04, 0.07, 0.04), mats.gold, 0, FY, s * (CD / 2 + 0.01)));
		g.add(mesh(new THREE.BoxGeometry(0.04, 0.07, CD + 0.04), mats.gold, s * (CW / 2 + 0.01), FY, 0));
	}
	g.add(mesh(new THREE.BoxGeometry(CW - 0.14, 0.05, CD - 0.18), cushion, 0, FY + 0.055, -0.02));

	// the side panels, gold, low at the back and sweeping up to the prow; open at the back
	const panelH = (z: number) => 0.34 + 0.32 * Math.pow(THREE.MathUtils.clamp((z + CD / 2) / CD, 0, 1), 2.2);
	for (const s of [-1, 1]) {
		const shape = new THREE.Shape();
		shape.moveTo(-CD / 2, 0);
		for (let i = 0; i <= 20; i++) {
			const z = -CD / 2 + (i / 20) * CD;
			shape.lineTo(z, panelH(z));
		}
		shape.lineTo(CD / 2, 0);
		shape.lineTo(-CD / 2, 0);
		// the panel's openwork: three cloud-shaped windows
		for (const [cz, cy, cr] of [
			[-0.28, 0.18, 0.07],
			[0.02, 0.2, 0.08],
			[0.3, 0.26, 0.09]
		] as const) {
			const hole = new THREE.Path();
			hole.absellipse(cz, cy, cr, cr * 0.6, 0, Math.PI * 2, true);
			shape.holes.push(hole);
		}
		const panel = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), mats.gold);
		panel.rotation.y = -Math.PI / 2;
		panel.position.set(s * (CW / 2) + (s > 0 ? 0 : 0.025), FY + 0.03, 0);
		g.add(panel);
		// the rail along its top, rolled over at the back
		const rail: THREE.Vector3[] = [];
		for (let i = 0; i <= 16; i++) {
			const z = -CD / 2 + (i / 16) * CD;
			rail.push(new THREE.Vector3(s * (CW / 2 + 0.012), FY + 0.04 + panelH(z), z));
		}
		g.add(tube(rail, 0.018, mats.gold));
		const curl = mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 20, Math.PI * 1.5), mats.gold, s * (CW / 2 + 0.012), FY + 0.04 + panelH(-CD / 2) - 0.05, -CD / 2);
		curl.rotation.y = Math.PI / 2;
		g.add(curl);
	}
	// the prow: a front panel rising higher still, with the sun on it
	const PH = panelH(CD / 2);
	const prow = new THREE.Shape();
	prow.moveTo(-CW / 2, 0);
	prow.lineTo(CW / 2, 0);
	prow.lineTo(CW / 2, PH);
	prow.quadraticCurveTo(CW / 4, PH + 0.08, 0, PH + 0.26);
	prow.quadraticCurveTo(-CW / 4, PH + 0.08, -CW / 2, PH);
	prow.lineTo(-CW / 2, 0);
	g.add(mesh(new THREE.ExtrudeGeometry(prow, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), mats.gold, 0, FY + 0.03, CD / 2 - 0.01));
	const sun = sunDisc(mats, 0.15);
	sun.position.set(0, FY + 0.03 + PH * 0.62, CD / 2 + 0.03);
	g.add(sun);
	// a hand bar across the prow for the driver to hold
	const bar = mesh(new THREE.CylinderGeometry(0.016, 0.016, CW - 0.1, 14), mats.gold, 0, FY + 0.03 + PH + 0.04, CD / 2 - 0.05);
	bar.rotation.z = Math.PI / 2;
	g.add(bar);

	// the pole (輈): out from under the floor, curving up and forward to the yoke
	const YOKE_Z = CD / 2 + 3.2;
	const YOKE_Y = 1.22;
	const polePts = [
		new THREE.Vector3(0, FY - 0.06, -CD / 2 + 0.1),
		new THREE.Vector3(0, FY - 0.07, CD / 2),
		new THREE.Vector3(0, FY + 0.05, CD / 2 + 1.0),
		new THREE.Vector3(0, YOKE_Y - 0.12, CD / 2 + 2.3),
		new THREE.Vector3(0, YOKE_Y, YOKE_Z)
	];
	g.add(tube(polePts, 0.042, crimson, 64));
	for (const t of [0.3, 0.5, 0.7, 0.86]) {
		const p = new THREE.CatmullRomCurve3(polePts).getPoint(t);
		const band = mesh(new THREE.TorusGeometry(0.047, 0.01, 8, 20), mats.gold, p.x, p.y, p.z);
		band.rotation.x = 0.2;
		g.add(band);
	}
	// the pole's end: a gold cloud finial
	const fin = mesh(new THREE.SphereGeometry(0.07, 18, 12), mats.gold, 0, YOKE_Y + 0.07, YOKE_Z + 0.06);
	fin.scale.set(1, 1.3, 0.8);
	g.add(fin);
	for (const s of [-1, 1]) {
		const lobe = mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 18, Math.PI * 1.4), mats.gold, s * 0.06, YOKE_Y + 0.12, YOKE_Z + 0.06);
		lobe.rotation.z = s > 0 ? -0.3 : Math.PI + 0.3;
		g.add(lobe);
	}

	// the yoke (衡) across the pole's end, curved down at its tips, with five saddles (軛) hanging empty
	const YW = 2.6;
	const yokePts: THREE.Vector3[] = [];
	for (let i = 0; i <= 12; i++) {
		const t = i / 12;
		const x = -YW / 2 + t * YW;
		yokePts.push(new THREE.Vector3(x, YOKE_Y + 0.02 - 0.08 * Math.pow(Math.abs(x) / (YW / 2), 3), YOKE_Z));
	}
	g.add(tube(yokePts, 0.032, crimson, 48));
	for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), mats.gold, (s * YW) / 2, YOKE_Y - 0.06, YOKE_Z));
	const silk = FIVE.map((c) => owned(new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, side: THREE.DoubleSide })));
	for (let k = 0; k < 5; k++) {
		const x = (k - 2) * 0.56;
		const y = YOKE_Y + 0.02 - 0.08 * Math.pow(Math.abs(x) / (YW / 2), 3);
		// the saddle: an inverted V of gold, its two legs splayed, made to sit on a neck that is not there
		for (const s of [-1, 1]) {
			const leg = mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.34, 10), mats.gold, x + s * 0.08, y - 0.16, YOKE_Z);
			leg.rotation.z = s * 0.45;
			g.add(leg);
			const foot = mesh(new THREE.SphereGeometry(0.026, 10, 8), mats.gold, x + s * 0.155, y - 0.31, YOKE_Z);
			g.add(foot);
		}
		g.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), mats.gold, x, y + 0.03, YOKE_Z));
		// the reins, in that dragon's colour, sagging back from the saddle to the hand bar
		const from = new THREE.Vector3(x, y - 0.05, YOKE_Z - 0.02);
		const to = new THREE.Vector3((k - 2) * 0.12, FY + 0.03 + PH + 0.04, CD / 2 - 0.04);
		const mid = from.clone().lerp(to, 0.5);
		mid.y -= 0.35;
		g.add(tube([from, from.clone().lerp(mid, 0.5).add(new THREE.Vector3(0, -0.12, 0)), mid, mid.clone().lerp(to, 0.5).add(new THREE.Vector3(0, -0.08, 0)), to], 0.007, silk[k], 40));
	}

	// gold ribbons streaming back from the prow's corners
	const gold = owned(new THREE.MeshStandardMaterial({ color: '#e2b23e', roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide }));
	for (const s of [-1, 1]) {
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i <= 12; i++) {
			const t = i / 12;
			pts.push(new THREE.Vector3(s * (CW / 2 + 0.03 + t * 0.12), FY + PH + 0.04 - t * 0.5 + Math.sin(t * 7) * 0.05, CD / 2 - t * 1.4));
		}
		const curve = new THREE.CatmullRomCurve3(pts);
		// two radial segments make the tube a flat band: a ribbon
		g.add(mesh(new THREE.TubeGeometry(curve, 48, 0.035, 2, false), gold));
	}
	return g;
}
