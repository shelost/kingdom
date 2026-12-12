import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { swapGlb } from '../glbSwap';

/**
 * Things of the gods of the living world, at true size (metres).
 *
 * The Five-Dragon Chariot of Haemosu (오룡거, 五龍車), without its dragons. The Samguk Yusa (Northern
 * Buyeo) says the Lord of Heaven came down at Heulseunggol riding a chariot of five dragons; Yi
 * Gyubo's Lay of King Dongmyeong (1193), from the lost Old History of the Three Kingdoms, has him come
 * down every morning in it with a hundred followers on white swans, and go back up at evening. The
 * record gives no form. This one follows the chronicle's board (`/obj_haemosu_chariot.png`): a gold
 * car on four spoked wheels, boat-shaped and open at the back, its sides cut through with cloud
 * openwork, the prow rising into a curling cloud with the sun on it. The car alone: no pole, no yoke.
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

/** A cloud scroll in relief: a gold coil laid flat against a panel, facing +x. */
function scroll(mats: RelicMats, r: number, turns = 1.6): THREE.Mesh {
	const pts: THREE.Vector3[] = [];
	const n = 40;
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const a = t * turns * Math.PI * 2;
		const rr = r * (1 - t * 0.78);
		pts.push(new THREE.Vector3(0, Math.sin(a) * rr, Math.cos(a) * rr));
	}
	return tube(pts, r * 0.14, mats.gold, 48);
}

/**
 * The Five-Dragon Chariot, the car alone: no pole, no yoke, no rails, as the board draws it under
 * its dragons. Built standing on the floor, facing +z: a gold car 2.1 m long and 1.3 m wide, shaped
 * like a boat, its sides cut through with cloud openwork in two registers and carved with scrolls,
 * the prow rising into a curling cloud with the sun on its face, on four spoked wheels 0.96 m high.
 */
export function fiveDragonChariot(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-five-dragon-chariot';
	const R = 0.48;
	const AX = R; // axle height
	const CW = 1.3; // car width
	const CL = 2.1; // car length
	const FY = AX + 0.16; // floor height
	const crimson = owned(new THREE.MeshPhysicalMaterial({ color: '#8f1a16', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
	const cushion = owned(new THREE.MeshStandardMaterial({ color: '#b3201f', roughness: 0.75 }));
	const lining = owned(new THREE.MeshStandardMaterial({ color: '#5e1210', roughness: 0.6, side: THREE.DoubleSide }));

	// four wheels on two axles, under a chassis of two crimson beams banded in gold
	for (const az of [-0.6, 0.62]) {
		const axle = mesh(new THREE.CylinderGeometry(0.028, 0.028, CW + 0.46, 14), mats.darkIron, 0, AX, az);
		axle.rotation.z = Math.PI / 2;
		g.add(axle);
		for (const s of [-1, 1]) {
			const w = wheel(mats, R, s);
			w.position.set(s * (CW / 2 + 0.1), AX, az);
			g.add(w);
		}
	}
	for (const s of [-1, 1]) {
		g.add(mesh(new THREE.BoxGeometry(0.08, 0.1, CL - 0.2), crimson, s * 0.36, AX + 0.07, 0));
		for (const z of [-0.6, 0.62]) g.add(mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), mats.gold, s * 0.36, AX + 0.07, z));
	}

	// the car's sides: low at the open back, dipping, then sweeping up into the prow
	const topY = (z: number) => {
		const t = THREE.MathUtils.clamp((z + CL / 2) / CL, 0, 1);
		return 0.42 - 0.06 * Math.sin(t * Math.PI) + 0.34 * Math.pow(t, 2.6);
	};
	// the floor sits in a tub whose bottom curves up at both ends, as a boat's does
	const botY = (z: number) => {
		const t = (z + CL / 2) / CL;
		return 0.1 * Math.pow(Math.abs(2 * t - 1), 3);
	};
	// the car narrows to the prow
	const halfW = (z: number) => {
		const t = (z + CL / 2) / CL;
		return (CW / 2) * (1 - 0.32 * Math.pow(Math.max(0, t - 0.55) / 0.45, 2));
	};
	for (const s of [-1, 1]) {
		const shape = new THREE.Shape();
		const N = 32;
		shape.moveTo(-CL / 2, botY(-CL / 2));
		for (let i = 0; i <= N; i++) {
			const z = -CL / 2 + (i / N) * CL;
			shape.lineTo(z, topY(z));
		}
		for (let i = N; i >= 0; i--) {
			const z = -CL / 2 + (i / N) * CL;
			shape.lineTo(z, botY(z));
		}
		// openwork: a lower register of cloud windows, an upper of round sun-holes
		const holes: [number, number, number, number][] = [];
		for (let k = 0; k < 7; k++) holes.push([-0.84 + k * 0.27, 0.15, 0.095, 0.055]);
		for (let k = 0; k < 6; k++) {
			const z = -0.7 + k * 0.27;
			holes.push([z, topY(z) - 0.12, 0.045, 0.045]);
		}
		for (const [hz, hy, rx, ry] of holes) {
			const hole = new THREE.Path();
			hole.absellipse(hz, hy, rx, ry, 0, Math.PI * 2, true);
			shape.holes.push(hole);
		}
		const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, curveSegments: 16, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
		// bend the flat panel in to follow the car's narrowing toward the prow
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const z = pos.getX(i);
			pos.setZ(i, pos.getZ(i) - s * (halfW(z) - CW / 2));
		}
		geo.computeVertexNormals();
		const panel = mesh(geo, mats.gold);
		panel.rotation.y = -Math.PI / 2;
		panel.position.set(s * (CW / 2) + (s > 0 ? 0 : 0.03), FY - 0.06, 0);
		g.add(panel);
		// a lining of crimson lacquer inside, seen through the openwork
		const lin = mesh(new THREE.PlaneGeometry(CL * 0.7, 0.36), lining, s * (CW / 2 - 0.05), FY + 0.16, -0.2);
		lin.rotation.y = Math.PI / 2;
		g.add(lin);
		// carved relief on the outer face: cloud scrolls between the windows, a band of studs along the foot
		for (let k = 0; k < 6; k++) {
			const z = -0.7 + k * 0.27;
			const sc = scroll(mats, 0.045);
			sc.position.set(s * (halfW(z + 0.135) + 0.035), FY - 0.06 + (topY(z + 0.135) + 0.15) / 2 + 0.02, z + 0.135);
			if (s < 0) sc.rotation.y = Math.PI;
			g.add(sc);
		}
		for (let k = 0; k < 15; k++) {
			const z = -0.95 + k * 0.135;
			const stud = mesh(new THREE.SphereGeometry(0.022, 10, 8), mats.giltBronze, s * (halfW(z) + 0.032), FY - 0.03 + botY(z), z);
			stud.scale.x = 0.5;
			g.add(stud);
		}
		// a moulded rim along the top edge, part of the panel, not a rail to hold
		const rim: THREE.Vector3[] = [];
		for (let i = 0; i <= 24; i++) {
			const z = -CL / 2 + (i / 24) * CL * 0.86;
			rim.push(new THREE.Vector3(s * (halfW(z) + 0.015), FY - 0.06 + topY(z), z));
		}
		g.add(tube(rim, 0.012, mats.giltBronze, 40));
	}

	// the floor: crimson lacquer framed in gold, a cushion of crimson silk at the back for the god to stand off
	g.add(mesh(new THREE.BoxGeometry(CW - 0.04, 0.06, CL - 0.06), crimson, 0, FY - 0.03, 0));
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(CW + 0.06, 0.08, 0.05), mats.gold, 0, FY - 0.03, s * (CL / 2 - 0.02)));
	g.add(mesh(new THREE.BoxGeometry(CW - 0.3, 0.07, 0.6), cushion, 0, FY + 0.03, -0.55));
	// the open back: a gold step for mounting
	g.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 0.22), mats.gold, 0, FY - 0.24, -CL / 2 - 0.1));
	for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), mats.gold, s * 0.22, FY - 0.14, -CL / 2 - 0.02));

	// the prow: a front panel between the sides, rising into a curling cloud, the sun on its face
	const PZ = CL / 2;
	const PH = topY(PZ);
	const pw = halfW(PZ) * 2;
	const prow = new THREE.Shape();
	prow.moveTo(-pw / 2, botY(PZ));
	prow.lineTo(pw / 2, botY(PZ));
	prow.lineTo(pw / 2, PH);
	prow.quadraticCurveTo(pw / 4, PH + 0.1, 0, PH + 0.3);
	prow.quadraticCurveTo(-pw / 4, PH + 0.1, -pw / 2, PH);
	prow.lineTo(-pw / 2, botY(PZ));
	const pg = new THREE.ExtrudeGeometry(prow, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
	const pm = mesh(pg, mats.gold, 0, FY - 0.06, PZ - 0.04);
	pm.rotation.x = -0.12;
	g.add(pm);
	// the prow's face: a raised gold frame studded round, cloud scrolls in its upper corners
	for (let k = 0; k < 11; k++) {
		const x = -pw / 2 + 0.06 + (k / 10) * (pw - 0.12);
		for (const y of [botY(PZ) + 0.06, PH - 0.04]) {
			const st = mesh(new THREE.SphereGeometry(0.02, 10, 8), mats.giltBronze, x, FY - 0.06 + y, PZ + 0.03 + (PH - y) * 0.12);
			st.scale.z = 0.5;
			g.add(st);
		}
	}
	const sun = sunDisc(mats, 0.17);
	sun.position.set(0, FY - 0.06 + PH * 0.6, PZ + 0.06);
	sun.rotation.x = -0.12;
	g.add(sun);
	// the cloud that crowns the prow: a thick scroll curling back over the car, and two smaller ones beside it
	const crest: THREE.Vector3[] = [];
	for (let i = 0; i <= 50; i++) {
		const t = i / 50;
		const a = -0.6 + t * Math.PI * 2.6;
		const rr = 0.13 * (1 - t * 0.85);
		crest.push(new THREE.Vector3(0, FY - 0.06 + PH + 0.2 + Math.sin(a) * rr, PZ - 0.04 - (1 - Math.cos(a)) * rr * 0.9));
	}
	g.add(tube(crest, 0.032, mats.gold, 80));
	for (const s of [-1, 1]) {
		const sc = scroll(mats, 0.1, 1.4);
		sc.rotation.y = Math.PI / 2;
		sc.position.set(s * (pw / 2 - 0.05), FY - 0.06 + PH + 0.08, PZ - 0.02);
		g.add(sc);
	}

	// gold ribbons streaming up and back from the car's rear corners, as on the board
	const gold = owned(new THREE.MeshStandardMaterial({ color: '#e2b23e', roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide }));
	for (const s of [-1, 1]) {
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i <= 14; i++) {
			const t = i / 14;
			pts.push(new THREE.Vector3(s * (halfW(-CL / 2) + 0.02 + t * 0.2), FY + 0.32 + t * 0.6 + Math.sin(t * 6) * 0.08, -CL / 2 + 0.06 - t * 0.9));
		}
		g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.06, 2, false), gold));
	}
	// Blender's chariot (scripts/blender/five-dragon-chariot.py) in its place once it loads: white lacquer
	// and gold on two wheels 1.4 m high, the five heads carved in its breastwork. This one stands in until then.
	return swapGlb(g, '/models/vehicles/five-dragon-chariot.glb');
}
