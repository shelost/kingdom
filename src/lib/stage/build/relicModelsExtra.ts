import * as THREE from 'three';
import { rng } from './geo';
import { bandMesh, beads, budShape, cubicPts, hang, poly, quadPts, ribbon, sheet, type OrientedPt, type Pt } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { feather, stripGeo, taperedTube } from './relicSurface';

/**
 * More of the Samhan wardrobe and armoury at true size (metres): feather caps beyond the twin-pheasant
 * jougwan, the Baekje silver-flower and winged caps, gold cap ornaments, and the Tang halberd.
 */

/* ------------------------------------------------------------------ shared parts */

/** A cap body turned on a lathe from a brim-to-crown profile, then pressed to the head's oval. */
function latheCap(profile: Pt[], mat: THREE.Material, sx = 1, sz = 1): THREE.Mesh {
	const mesh = new THREE.Mesh(
		new THREE.LatheGeometry(
			profile.map(([r, y]) => new THREE.Vector2(r, y)),
			64
		),
		mat
	);
	mesh.scale.set(sx, 1, sz);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/** Seams or ribs running from the brim to the crown along a lathe profile. */
function meridians(g: THREE.Group, profile: Pt[], mat: THREE.Material, count: number, sx: number, sz: number, r: number, turn = 0): void {
	for (let i = 0; i < count; i++) {
		const a = (i / count) * Math.PI * 2 + turn;
		const pts = profile.map(([pr, y]) => new THREE.Vector3(Math.sin(a) * (pr + r * 0.6) * sx, y, Math.cos(a) * (pr + r * 0.6) * sz));
		g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, r, 6, false), mat));
	}
}

/** Silk chin cords falling from the temples and meeting under the jaw. */
function chinCords(g: THREE.Group, mat: THREE.Material, r: number): void {
	for (const s of [1, -1]) {
		const cord = new THREE.Mesh(
			taperedTube(
				[
					new THREE.Vector3(s * r, 0.012, 0.008),
					new THREE.Vector3(s * (r + 0.006), -0.05, 0.024),
					new THREE.Vector3(s * (r - 0.014), -0.125, 0.038),
					new THREE.Vector3(s * (r - 0.032), -0.18, 0.044)
				],
				0.0026,
				0.0022,
				{ segs: 18, radial: 6 }
			),
			mat
		);
		g.add(cord);
	}
}

/** Fold a flat ornament down its centre line, the way Baekje silver cap flowers were creased. */
function vFold(geo: THREE.BufferGeometry, k: number): THREE.BufferGeometry {
	const p = geo.attributes.position;
	for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - Math.abs(p.getX(i)) * k);
	geo.computeVertexNormals();
	return geo;
}

/** A fan-shaped ginkgo leaf plaque with a notched, scalloped rim, stem at the origin. */
function ginkgoShape(r: number): THREE.Shape {
	const pts: Pt[] = [
		[-r * 0.06, 0],
		[r * 0.06, 0]
	];
	for (let i = 0; i <= 28; i++) {
		const a = THREE.MathUtils.degToRad(28 + (i / 28) * 124);
		const notch = 1 - 0.16 * Math.exp(-(((a - Math.PI / 2) / 0.12) ** 2));
		const rr = r * notch * (1 + 0.025 * Math.sin(a * 22));
		pts.push([Math.cos(a) * rr, r * 0.12 + Math.sin(a) * rr]);
	}
	return poly(pts);
}

/** Points round a rounded square (superellipse), for the square-crowned caps. */
function squarish(r: number, n = 48, power = 4.2): Pt[] {
	const pts: Pt[] = [];
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2;
		const ca = Math.cos(a);
		const sa = Math.sin(a);
		const k = Math.pow(Math.pow(Math.abs(ca), power) + Math.pow(Math.abs(sa), power), -1 / power);
		pts.push([ca * k * r, sa * k * r]);
	}
	return pts;
}

/* ------------------------------------------------------------------ feather caps */

/**
 * Crow-feather cap of Haemosu (오우관, `obj_crow_cap.png`): a small black silk skullcap under a gold
 * vine band, gold seams running to a button, and two black crow flight feathers rising from ginkgo-leaf
 * gold plaques at the temples, with down at their roots. The feathers are black; the blue is only gloss.
 */
export function crowCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-crow-cap';
	const SX = 0.92;
	const SZ = 1.06;
	const profile: Pt[] = [
		[0.086, 0],
		[0.088, 0.02],
		[0.08, 0.05],
		[0.058, 0.074],
		[0.028, 0.087],
		[0, 0.09]
	];
	g.add(latheCap(profile, mats.silk, SX, SZ));

	const band = bandMesh(0.0868, 0.0902, 0.022, mats.gold);
	band.position.y = 0.011;
	band.scale.set(SX, 1, SZ);
	g.add(band);
	// a running vine chased round the band, with a leaf bead at every turn
	const vine: THREE.Vector3[] = [];
	for (let i = 0; i < 96; i++) {
		const a = (i / 96) * Math.PI * 2;
		vine.push(new THREE.Vector3(Math.sin(a) * 0.0912 * SX, 0.011 + 0.0055 * Math.sin(a * 12), Math.cos(a) * 0.0912 * SZ));
	}
	g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vine, true), 192, 0.0011, 6, true), mats.gold));
	const leaves: THREE.Vector3[] = [];
	for (let i = 0; i < 24; i++) {
		const a = ((i + 0.5) / 24) * Math.PI * 2;
		leaves.push(new THREE.Vector3(Math.sin(a) * 0.0916 * SX, 0.011 + (i % 2 ? -0.0072 : 0.0072), Math.cos(a) * 0.0916 * SZ));
	}
	beads(g, leaves, mats.gold, 0.0019);

	meridians(g, profile.slice(1), mats.gold, 6, SX, SZ, 0.0012, Math.PI / 6);
	const button = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 14, 10), mats.gold);
	button.position.y = 0.091;
	button.scale.y = 0.7;
	g.add(button);

	for (const s of [1, -1] as const) {
		const a = s * 0.62;
		const root = new THREE.Vector3(Math.sin(a) * 0.09 * SX, 0.024, Math.cos(a) * 0.09 * SZ);
		const plaque = new THREE.Mesh(sheet(ginkgoShape(0.03), 0.0009, 10), mats.gold);
		plaque.position.copy(root);
		plaque.rotation.y = a;
		plaque.rotation.x = -0.12;
		plaque.castShadow = true;
		g.add(plaque);

		const face = new THREE.Vector3(s * 0.35, 0.2, 1);
		g.add(
			feather({
				spine: [
					root.clone().add(new THREE.Vector3(0, 0.006, 0.002)),
					root.clone().add(new THREE.Vector3(s * 0.012, 0.09, -0.01)),
					root.clone().add(new THREE.Vector3(s * 0.032, 0.185, -0.046)),
					root.clone().add(new THREE.Vector3(s * 0.058, 0.27, -0.102))
				],
				width: 0.05,
				face,
				vane: mats.featherCrow,
				quill: mats.quillDark,
				camber: 0.14,
				twist: s * 0.3,
				sway: 0.016
			})
		);
		// down at the root: three short, soft feathers splayed over the plaque
		for (const [dx, dz, lean] of [
			[0.016, 0.004, 0.5],
			[-0.012, 0.006, -0.45],
			[0.002, 0.01, 0.05]
		] as const) {
			const base = root.clone().add(new THREE.Vector3(0, 0.012, 0.004));
			g.add(
				feather({
					spine: [base, base.clone().add(new THREE.Vector3(s * dx + lean * 0.012, 0.024, dz)), base.clone().add(new THREE.Vector3(s * dx * 2 + lean * 0.03, 0.046, dz * 2))],
					width: 0.028,
					face,
					vane: mats.featherCrow,
					quill: mats.quillDark,
					camber: 0.3,
					sway: 0.006
				})
			);
		}
	}
	return g;
}

/** A black lacquered jougwan cap body: round (원형) or square-crowned (방형), with a gilt band and chin cords. */
function jougwanBody(g: THREE.Group, mats: RelicMats, shape: 'round' | 'square'): void {
	if (shape === 'round') {
		const profile: Pt[] = [
			[0.072, 0],
			[0.074, 0.026],
			[0.066, 0.068],
			[0.048, 0.108],
			[0.024, 0.136],
			[0, 0.145]
		];
		g.add(latheCap(profile, mats.lacquer, 0.86, 1.12));
		const band = bandMesh(0.073, 0.077, 0.028, mats.giltBronze);
		band.position.y = 0.014;
		band.scale.set(0.88, 1, 1.14);
		g.add(band);
		chinCords(g, mats.silk, 0.066);
		return;
	}
	// square crown: a low lacquered box with soft corners, narrowing to a flat top
	const crown = new THREE.ExtrudeGeometry(poly(squarish(0.07)), { depth: 0.058, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 4, curveSegments: 24 });
	crown.rotateX(-Math.PI / 2);
	const body = new THREE.Mesh(crown, mats.lacquer);
	body.position.y = 0.012;
	body.scale.set(0.92, 1, 1.08);
	body.castShadow = true;
	g.add(body);
	const rim = new THREE.Shape(squarish(0.081).map(([x, y]) => new THREE.Vector2(x, y)));
	rim.holes.push(new THREE.Path(squarish(0.076).map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
	const rimGeo = new THREE.ExtrudeGeometry(rim, { depth: 0.024, bevelEnabled: false, curveSegments: 24 });
	rimGeo.rotateX(-Math.PI / 2);
	const band = new THREE.Mesh(rimGeo, mats.giltBronze);
	band.scale.set(0.92, 1, 1.08);
	band.castShadow = true;
	g.add(band);
	chinCords(g, mats.silk, 0.07);
}

/**
 * Fan jougwan (Dunhuang cave 138 envoy, `hat_jougwan_types.png`): a square-crowned lacquered cap with
 * a spray of five barred pheasant tail feathers standing from the back of the crown.
 */
export function jougwanFan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jougwan-fan';
	jougwanBody(g, mats, 'square');
	const root = new THREE.Vector3(0, 0.078, -0.03);
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.022, 14), mats.giltBronze);
	socket.position.copy(root).add(new THREE.Vector3(0, -0.004, 0));
	socket.rotation.x = -0.25;
	g.add(socket);
	for (let i = 0; i < 5; i++) {
		const k = i - 2;
		const len = 0.34 - Math.abs(k) * 0.035;
		const side = k * 0.3;
		g.add(
			feather({
				spine: [
					root.clone().add(new THREE.Vector3(k * 0.004, 0, 0)),
					root.clone().add(new THREE.Vector3(Math.sin(side) * len * 0.3, len * 0.36, -len * 0.06)),
					root.clone().add(new THREE.Vector3(Math.sin(side) * len * 0.66, len * 0.7, -len * 0.2)),
					root.clone().add(new THREE.Vector3(Math.sin(side) * len * 1.02, len * 0.95, -len * 0.42))
				],
				width: 0.036,
				face: new THREE.Vector3(Math.sin(side) * 0.4, 0.3, 1),
				vane: mats.pheasantMat,
				quill: mats.quill,
				twist: k * 0.2,
				sway: 0.018
			})
		);
	}
	return g;
}

/**
 * Plume jougwan (Muyongchong hunters, `hat_jougwan_types.png`): a round lacquered cap with three loose
 * red-dyed plumes that arch up and trail behind the rider.
 */
export function jougwanPlume(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jougwan-plume';
	jougwanBody(g, mats, 'round');
	const root = new THREE.Vector3(0, 0.138, -0.012);
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.024, 14), mats.giltBronze);
	socket.position.copy(root);
	g.add(socket);
	for (const [dx, len, back] of [
		[0, 0.3, 0.2],
		[0.03, 0.25, 0.17],
		[-0.03, 0.26, 0.18]
	] as const) {
		g.add(
			feather({
				spine: [
					root.clone().add(new THREE.Vector3(dx * 0.1, 0.008, 0)),
					root.clone().add(new THREE.Vector3(dx * 0.6, len * 0.42, -back * 0.16)),
					root.clone().add(new THREE.Vector3(dx * 1.2, len * 0.66, -back * 0.62)),
					root.clone().add(new THREE.Vector3(dx * 1.9, len * 0.6, -back * 1.15)),
					root.clone().add(new THREE.Vector3(dx * 2.4, len * 0.4, -back * 1.5))
				],
				width: 0.07,
				face: new THREE.Vector3(dx * 4, 1, 0.5),
				vane: mats.featherCrimson,
				quill: mats.quillDark,
				camber: 0.22,
				sway: 0.03
			})
		);
	}
	return g;
}

/**
 * The hwarang's jougwan, as the chronicle's boards draw it: a small silk cap over the topknot, in the
 * wearer's own colour, set above the crescent headband, with two slim barred feathers rising from it
 * and bowing in at the tips. Every hwarang wears one; the colour of the cap is his. Built at the cap
 * seat like the rest, so `capMat` can be any silk.
 */
export function hwarangJougwanParts(g: THREE.Group, mats: RelicMats, capMat: THREE.Material, vane: THREE.Material = mats.pheasantMat): void {
	const profile: Pt[] = [
		[0.04, 0.026],
		[0.042, 0.05],
		[0.04, 0.08],
		[0.033, 0.1],
		[0.019, 0.113],
		[0, 0.116]
	];
	const cap = latheCap(profile, capMat, 0.9, 1);
	cap.position.z = -0.012;
	g.add(cap);
	// a darker silk tie round its foot, knotted behind
	const tie = bandMesh(0.04, 0.0435, 0.012, mats.silk);
	tie.position.set(0, 0.034, -0.012);
	tie.scale.set(0.9, 1, 1);
	g.add(tie);
	for (const s of [1, -1] as const) {
		const root = new THREE.Vector3(s * 0.022, 0.09, -0.014);
		g.add(
			feather({
				spine: [
					root,
					new THREE.Vector3(s * 0.034, 0.17, -0.03),
					new THREE.Vector3(s * 0.048, 0.26, -0.056),
					new THREE.Vector3(s * 0.044, 0.34, -0.074),
					new THREE.Vector3(s * 0.026, 0.4, -0.08)
				],
				width: 0.022,
				face: new THREE.Vector3(s * 0.2, 0.15, 1),
				vane,
				quill: mats.quill,
				twist: s * 0.25,
				sway: 0.016
			})
		);
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 0.022, 10), mats.giltBronze);
		socket.position.copy(root).add(new THREE.Vector3(0, -0.004, 0));
		socket.rotation.z = -s * 0.15;
		g.add(socket);
	}
}

/** The hwarang's jougwan in crimson, the colour the hall shows it in alone. */
export function hwarangJougwan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-hwarang-jougwan';
	hwarangJougwanParts(g, mats, mats.crimsonSilk);
	return g;
}

/**
 * Yeon Soryu's tall jougwan (the chronicle's board): a high peaked cap of black lacquer, cut in flat
 * facets to a point a hand above the crown, on a gilt band, with two barred pheasant tails standing
 * almost straight up from the temples to twice the height of the head. The tallest hat in the court
 * of Pyongyang, worn by the man who writes its minutes.
 */
export function soryuJougwan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-soryu-jougwan';
	const profile: Pt[] = [
		[0.073, 0],
		[0.075, 0.03],
		[0.066, 0.08],
		[0.05, 0.14],
		[0.032, 0.19],
		[0.014, 0.228],
		[0, 0.244]
	];
	// seven flat facets, a ridge to the front
	const peak = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 7, Math.PI / 7), mats.lacquer);
	peak.geometry.computeVertexNormals();
	peak.scale.set(0.9, 1, 1.1);
	peak.castShadow = true;
	g.add(peak);
	const band = bandMesh(0.074, 0.079, 0.03, mats.giltBronze);
	band.position.y = 0.015;
	band.scale.set(0.9, 1, 1.12);
	g.add(band);
	// a gilt bead at the point
	const tip = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), mats.giltBronze);
	tip.position.y = 0.246;
	g.add(tip);
	for (const s of [1, -1] as const) {
		const root = new THREE.Vector3(s * 0.05, 0.07, -0.012);
		g.add(
			feather({
				spine: [
					root,
					new THREE.Vector3(s * 0.062, 0.22, -0.02),
					new THREE.Vector3(s * 0.076, 0.4, -0.036),
					new THREE.Vector3(s * 0.07, 0.56, -0.056),
					new THREE.Vector3(s * 0.05, 0.68, -0.07)
				],
				width: 0.034,
				face: new THREE.Vector3(s * 0.15, 0.1, 1),
				vane: mats.pheasantMat,
				quill: mats.quill,
				twist: s * 0.2,
				sway: 0.02
			})
		);
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0058, 0.04, 12), mats.giltBronze);
		socket.position.copy(root).add(new THREE.Vector3(0, 0.004, 0));
		socket.rotation.z = -s * 0.06;
		g.add(socket);
	}
	chinCords(g, mats.silk, 0.067);
	return g;
}

/**
 * The joyi's cap (after the Jangcheon tomb 1 mural): the square-crowned black lacquer jougwan with a
 * single short crimson plume streaming back from the crown. The chronicle gives it to the students in
 * black at the Taehak of Pyongyang.
 */
export function joyiJougwan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-joyi-jougwan';
	jougwanBody(g, mats, 'square');
	const root = new THREE.Vector3(0, 0.088, -0.03);
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.02, 12), mats.giltBronze);
	socket.position.copy(root);
	socket.rotation.x = -0.6;
	g.add(socket);
	for (const [dx, len] of [
		[0, 0.2],
		[0.012, 0.16],
		[-0.012, 0.17]
	] as const) {
		g.add(
			feather({
				spine: [
					root.clone().add(new THREE.Vector3(dx * 0.2, 0.004, 0)),
					root.clone().add(new THREE.Vector3(dx, 0.04, -len * 0.25)),
					root.clone().add(new THREE.Vector3(dx * 1.6, 0.06, -len * 0.6)),
					root.clone().add(new THREE.Vector3(dx * 2.2, 0.045, -len))
				],
				width: 0.05,
				face: new THREE.Vector3(dx * 5, 1, 0.2),
				vane: mats.featherCrimson,
				quill: mats.quillDark,
				camber: 0.22,
				sway: 0.026
			})
		);
	}
	return g;
}

/**
 * Gilt-bronze feather cap (금동 조우형 관식, Goguryeo): the jougwan made in metal for the grave. A
 * gilt-bronze cap carries three tall feather-shaped uprights whose edges are cut into a fringe of
 * fine strips, each with a raised midrib and hung with spangles.
 */
export function goguryeoGiltFeatherCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gilt-feather';
	const profile: Pt[] = [
		[0.074, 0],
		[0.076, 0.03],
		[0.066, 0.072],
		[0.046, 0.108],
		[0.022, 0.13],
		[0, 0.136]
	];
	g.add(latheCap(profile, mats.giltBronze, 0.86, 1.12));
	const band = bandMesh(0.075, 0.079, 0.024, mats.giltBronze);
	band.position.y = 0.012;
	band.scale.set(0.88, 1, 1.14);
	g.add(band);
	// punched dot rows round the band and up the cap
	const dots: THREE.Vector3[] = [];
	for (let i = 0; i < 44; i++) {
		const a = (i / 44) * Math.PI * 2;
		for (const y of [0.004, 0.02]) dots.push(new THREE.Vector3(Math.sin(a) * 0.0795 * 0.88, y, Math.cos(a) * 0.0795 * 1.14));
	}
	beads(g, dots, mats.giltBronze, 0.0011);
	meridians(g, profile.slice(1), mats.giltBronze, 8, 0.86, 1.12, 0.0011);

	const rand = rng(77);
	for (const [k, len, lean] of [
		[0, 0.3, 0],
		[1, 0.25, 0.42],
		[-1, 0.25, -0.42]
	] as const) {
		// a feather blade with its edge snipped into strips every 6 mm
		const hw = (t: number) => 0.019 * Math.sin(Math.pow(t, 0.7) * Math.PI) + 0.0025;
		const left: Pt[] = [];
		const right: Pt[] = [];
		const N = Math.round(len / 0.003);
		for (let i = 0; i <= N; i++) {
			const t = i / N;
			const w = hw(t) * (i % 2 ? 0.66 : 1);
			left.push([-w, t * len + (i % 2 ? 0 : 0.0016)]);
			right.push([w, t * len + (i % 2 ? 0 : 0.0016)]);
		}
		const upright = new THREE.Group();
		const blade = new THREE.Mesh(sheet(poly([...left, ...right.reverse()]), 0.0008, 4), mats.giltBronze);
		blade.castShadow = true;
		upright.add(blade);
		const rib = new THREE.Mesh(
			sheet(
				ribbon(
					[
						[0, 0],
						[0, len * 0.5],
						[0, len * 0.97]
					],
					(t) => 0.0016 * (1 - t * 0.7)
				),
				0.0022,
				4
			),
			mats.giltBronze
		);
		upright.add(rib);
		const discs: OrientedPt[] = [];
		for (let i = 0; i < 16; i++) {
			const t = 0.12 + (i / 16) * 0.8;
			const side = i % 2 ? 1 : -1;
			discs.push({ at: new THREE.Vector3(side * hw(t) * (0.35 + rand() * 0.3), t * len, 0.0022), s: 0.9 + rand() * 0.3 });
		}
		hang(upright, discs, mats.gold, 0.0042, 300 + k);
		upright.position.set(k * 0.034, 0.118 - Math.abs(k) * 0.02, -0.004);
		upright.rotation.z = -lean;
		upright.rotation.x = -0.14;
		g.add(upright);
	}
	return g;
}

/* ------------------------------------------------------------------ Baekje caps */

/**
 * Baekje silver-flower official cap (은제 관식 / 은화관식, Neungsan-ri tomb 36, Buyeo National Museum).
 * A thin silver sheet 20.3 cm tall, creased down its centre and cut symmetric: a stem with a pointed
 * swelling two-thirds up, a flame bud at the top, and two tiers of honeysuckle branches ending in buds
 * (five buds: the highest grade, worn from the sixth rank Nasol up). Its curved lower end slides into
 * the front of a black silk cap stiffened by a triangular iron frame.
 */
export function baekjeSilverCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje-silver';
	const SX = 0.84;
	const SZ = 1.1;
	const profile: Pt[] = [
		[0.086, 0],
		[0.09, 0.03],
		[0.083, 0.085],
		[0.061, 0.135],
		[0.03, 0.165],
		[0, 0.172]
	];
	g.add(latheCap(profile, mats.silk, SX, SZ));
	const cuff = latheCap(
		[
			[0.0875, 0],
			[0.0925, 0.016],
			[0.0915, 0.032],
			[0.0885, 0.035]
		],
		mats.velvet,
		SX,
		SZ
	);
	g.add(cuff);
	// the iron frame shows through the silk as a raised triangle at the brow
	const frame = new THREE.Mesh(
		sheet(
			ribbon(
				[
					[-0.034, 0.118],
					[0, 0.036],
					[0.034, 0.118]
				],
				0.0022
			),
			0.003,
			4
		),
		mats.silk
	);
	frame.position.set(0, 0, 0.0935 * SZ);
	frame.rotation.x = -0.2;
	g.add(frame);

	const flower = new THREE.Group();
	const fold = 0.42;
	const add = (shape: THREE.Shape) => {
		const mesh = new THREE.Mesh(vFold(sheet(shape, 0.0007, 14), fold), mats.silver);
		mesh.castShadow = true;
		flower.add(mesh);
	};
	// stem with the pointed swelling at two-thirds, and the flame bud that tops it
	add(
		poly([
			[-0.0052, -0.03],
			[0.0052, -0.03],
			[0.0058, 0.09],
			[0.011, 0.104],
			[0.0046, 0.122],
			[0.0042, 0.152],
			[-0.0042, 0.152],
			[-0.0046, 0.122],
			[-0.011, 0.104],
			[-0.0058, 0.09]
		])
	);
	const top = budShape(0.013, 0.03);
	const topMesh = new THREE.Mesh(vFold(sheet(top, 0.0007, 14), fold), mats.silver);
	topMesh.position.y = 0.148;
	flower.add(topMesh);
	// two tiers of honeysuckle scrolls, each ending in a bud
	for (const [y0, reach, rise] of [
		[0.018, 0.036, 0.062],
		[0.07, 0.03, 0.05]
	] as const) {
		for (const s of [1, -1]) {
			const spine = cubicPts([s * 0.004, y0], [s * reach * 0.9, y0 + 0.004], [s * reach * 1.15, y0 + rise * 0.72], [s * reach * 0.62, y0 + rise], 16);
			add(ribbon(spine, (t) => 0.0034 - t * 0.0012));
			const end = spine[spine.length - 1];
			const prev = spine[spine.length - 3];
			const bud = new THREE.Mesh(vFold(sheet(budShape(0.0078, 0.02), 0.0007, 12), 0), mats.silver);
			bud.position.set(end[0], end[1] - 0.002, -Math.abs(end[0]) * fold);
			bud.rotation.z = Math.atan2(end[1] - prev[1], end[0] - prev[0]) - Math.PI / 2;
			flower.add(bud);
			// a short inner tendril curling back toward the stem
			add(ribbon(cubicPts([s * reach * 0.82, y0 + rise * 0.3], [s * reach * 0.5, y0 + rise * 0.34], [s * reach * 0.34, y0 + rise * 0.56], [s * reach * 0.46, y0 + rise * 0.7], 10), (t) => 0.0022 - t * 0.0012));
		}
	}
	flower.position.set(0, 0.04, 0.0975 * SZ);
	flower.rotation.x = -0.2;
	g.add(flower);
	return g;
}

/**
 * A gold bird-wing ornament as it is worn: not standing flat like a fan, but wrapping the cap. Each wing
 * springs from beside the front plate, runs round the side of the cap and sweeps back and up behind it,
 * spreading outward as it goes; its upper edge is cut in soft round feathers, not points, and spangles
 * hang along it. After the bird-wing cap ornaments of Silla (Cheonmachong, Geumgwanchong) and the
 * reconstructions that fit them round a cap, as on the memorial statue of Park Jesang.
 *
 * `r0`/`r1` are the radius round the cap at the front and at the tip, `a0`/`a1` the bearing from
 * straight ahead where the wing starts and ends (radians), `y0` the foot at the front, `h` the wing's
 * depth, `rise` how far the tip climbs, `flare` how far the upper edge leans out from the cap.
 */
export function wrapWings(
	mats: RelicMats,
	o: { r0: number; r1: number; a0: number; a1: number; y0: number; h: number; rise: number; flare: number; feathers: number; spangles: number; seed: number }
): THREE.Group {
	const g = new THREE.Group();
	const U = 56;
	const V = 7;
	const T = 0.0009;
	const rand = rng(o.seed);
	/** The wing's depth at `t` along it: full by a fifth of the way, carried to a rounded tip. */
	const top = (t: number) => {
		const body = o.h * (0.62 + 0.38 * Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5)) * (1 - Math.pow(Math.max(0, t - 0.78) / 0.22, 2) * 0.55);
		// soft round feathers along the upper edge, growing toward the tip
		const lobe = Math.pow(Math.abs(Math.sin(t * o.feathers * Math.PI)), 0.6);
		return body - o.h * 0.1 * (1 - lobe) * (0.3 + 0.7 * t);
	};
	/** The lower edge lifts toward the tip, so the wing closes there in a round end. */
	const low = (t: number) => o.h * 0.5 * Math.pow(Math.max(0, t - 0.7) / 0.3, 2);
	const at = (t: number, v: number, off: number): THREE.Vector3 => {
		const a = o.a0 + (o.a1 - o.a0) * t;
		const r = o.r0 + (o.r1 - o.r0) * Math.pow(t, 1.4) + v * o.flare + off;
		return new THREE.Vector3(r * Math.sin(a), o.y0 + v + o.rise * t * t, r * Math.cos(a));
	};
	for (const s of [1, -1] as const) {
		const pos: number[] = [];
		const idx: number[] = [];
		for (const side of [1, -1]) {
			const base = pos.length / 3;
			for (let i = 0; i <= U; i++) {
				const t = i / U;
				const lo = low(t);
				const hi = Math.max(lo + 0.002, top(t));
				for (let j = 0; j <= V; j++) {
					const p = at(t, lo + ((hi - lo) * j) / V, (side * T) / 2);
					pos.push(s * p.x, p.y, p.z);
				}
			}
			for (let i = 0; i < U; i++)
				for (let j = 0; j < V; j++) {
					const a = base + i * (V + 1) + j;
					const b = a + V + 1;
					// the outer face looks out from the cap, the inner face in toward it
					if (side * s > 0) idx.push(a, b, a + 1, a + 1, b, b + 1);
					else idx.push(a, a + 1, b, a + 1, b + 1, b);
				}
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		const wing = new THREE.Mesh(geo, mats.gold);
		wing.castShadow = true;
		g.add(wing);
		// a raised rib along the wing, a third of the way up: the quill line of the feathers
		const rib: THREE.Vector3[] = [];
		for (let i = 0; i <= 24; i++) {
			const t = i / 24;
			const p = at(t, low(t) + (top(t) - low(t)) * 0.36, 0.0012);
			rib.push(new THREE.Vector3(s * p.x, p.y, p.z));
		}
		g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rib), 40, 0.0011, 5, false), mats.gold));
		// spangles on short wires all over the outer face, thickest toward the tip
		const discs: OrientedPt[] = [];
		for (let k = 0; k < o.spangles; k++) {
			const t = Math.pow(rand(), 0.8) * 0.97;
			const v = low(t) + (top(t) - low(t)) * (0.12 + rand() * 0.8);
			const p = at(t, v, 0.0024);
			const a = o.a0 + (o.a1 - o.a0) * t;
			discs.push({ at: new THREE.Vector3(s * p.x, p.y, p.z), yaw: s * a, s: 0.8 + rand() * 0.35 });
		}
		hang(g, discs, mats.gold, 0.0032, o.seed + (s > 0 ? 1 : 2));
	}
	return g;
}

/**
 * Winged crown of King Geunchogo (`ch_gunchogo.png`, after the Hanseong-period gilt-bronze caps of
 * Suchon-ri, Bujang-ri and Ipjeom-ri, whose ornaments are bird wings). It is a topknot crown, not a cap
 * for the whole head: a narrow black silk hood that tapers to a ridge, pinned through the topknot, with
 * a dot-pierced gilt plate at the front and a pale fan crest behind the ridge. Its gold wings do not
 * stand up in spikes: they wrap the hood from the front plate round to the back, and sweep back and up
 * past it in soft round feathers.
 */
export function geunchogoWingCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-geunchogo';
	const SX = 1;
	const SZ = 0.8;
	const profile: Pt[] = [
		[0.046, 0],
		[0.0468, 0.028],
		[0.044, 0.074],
		[0.035, 0.112],
		[0.019, 0.134],
		[0, 0.14]
	];
	g.add(latheCap(profile, mats.silk, SX, SZ));
	const band = bandMesh(0.0464, 0.0488, 0.013, mats.gold);
	band.position.y = 0.003;
	band.scale.set(SX, 1, SZ);
	g.add(band);

	// front plate: a round-topped gilt shield pierced with rows of dots, leaning back with the hood
	const plate = new THREE.Shape();
	plate.moveTo(-0.024, 0);
	plate.lineTo(0.024, 0);
	plate.lineTo(0.0255, 0.046);
	plate.bezierCurveTo(0.0255, 0.066, 0.014, 0.078, 0, 0.078);
	plate.bezierCurveTo(-0.014, 0.078, -0.0255, 0.066, -0.0255, 0.046);
	plate.closePath();
	for (let row = 0; row < 8; row++) {
		const y = 0.008 + row * 0.0082;
		const half = row < 5 ? 0.0185 : 0.0185 - (row - 4) * 0.0042;
		const cols = row < 5 ? 6 : 6 - (row - 4);
		for (let c = 0; c < cols; c++) {
			const hole = new THREE.Path();
			hole.absarc(cols === 1 ? 0 : -half + (c / (cols - 1)) * half * 2 + (row % 2 ? 0.0012 : -0.0012), y, 0.0017, 0, Math.PI * 2, true);
			plate.holes.push(hole);
		}
	}
	const plateMesh = new THREE.Mesh(sheet(plate, 0.001, 12), mats.gold);
	plateMesh.position.set(0, 0.015, 0.0478 * SZ);
	plateMesh.rotation.x = -0.1;
	plateMesh.castShadow = true;
	g.add(plateMesh);

	// fan crest: a pale pleated fan standing behind the ridge
	const fan: Pt[] = [[0, 0]];
	for (let i = 0; i <= 36; i++) {
		const a = THREE.MathUtils.degToRad(24 + (i / 36) * 132);
		const r = 0.034 * (1 + 0.07 * Math.abs(Math.sin(a * 9)));
		fan.push([Math.cos(a) * r, Math.sin(a) * r]);
	}
	const crest = new THREE.Mesh(sheet(poly(fan), 0.0009, 8), mats.silver);
	crest.position.set(0, 0.118, -0.008);
	crest.rotation.x = -0.12;
	crest.castShadow = true;
	g.add(crest);

	// the pin through the topknot: a gold knob at one temple and a point at the other
	const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0012, 0.132, 10), mats.gold);
	pin.rotation.z = Math.PI / 2;
	pin.position.set(0.004, 0.024, -0.006);
	pin.castShadow = true;
	g.add(pin);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 18, 12), mats.gold);
	knob.position.set(-0.066, 0.024, -0.006);
	knob.castShadow = true;
	g.add(knob);

	// the wings: from beside the plate round the hood, back and up behind it
	const wings = wrapWings(mats, { r0: 0.05, r1: 0.084, a0: 0.42, a1: 2.75, y0: 0.012, h: 0.058, rise: 0.085, flare: 0.32, feathers: 5, spangles: 70, seed: 346 });
	wings.scale.z = 0.86;
	g.add(wings);
	return g;
}

/**
 * Park Jesang's cap (`ch_park_momal.png`): a black silk cap on the topknot with a gold bird-wing
 * ornament, after the bird-wing ornaments of the Gyeongju mounds (Cheonmachong, Geumgwanchong). A
 * tongue-shaped plate stands at the front; from it the two wings run round the cap and sweep back and
 * up behind the head, as the memorial statue of Park Jesang wears them.
 */
export function jesangWingCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jesang-wings';
	const SX = 0.82;
	const SZ = 1.06;
	const profile: Pt[] = [
		[0.06, 0],
		[0.062, 0.03],
		[0.056, 0.07],
		[0.04, 0.1],
		[0.02, 0.114],
		[0, 0.118]
	];
	g.add(latheCap(profile, mats.silk, SX, SZ));
	const band = bandMesh(0.0605, 0.064, 0.016, mats.velvet);
	band.position.y = 0.006;
	band.scale.set(SX, 1, SZ);
	g.add(band);
	// the front plate: a tongue rising to a round head, pierced with a column of hearts
	const tongue = new THREE.Shape();
	tongue.moveTo(-0.014, 0);
	tongue.quadraticCurveTo(-0.018, 0.05, -0.026, 0.08);
	tongue.quadraticCurveTo(0, 0.104, 0.026, 0.08);
	tongue.quadraticCurveTo(0.018, 0.05, 0.014, 0);
	tongue.closePath();
	for (let k = 0; k < 4; k++) {
		const hole = new THREE.Path();
		hole.absellipse(0, 0.016 + k * 0.018, 0.0045, 0.006, 0, Math.PI * 2, true, 0);
		tongue.holes.push(hole);
	}
	const front = new THREE.Mesh(sheet(tongue, 0.0009, 14), mats.gold);
	front.position.set(0, 0.01, 0.062 * SZ + 0.002);
	front.rotation.x = -0.14;
	front.castShadow = true;
	g.add(front);
	const discs: OrientedPt[] = [];
	const rand = rng(418);
	for (let k = 0; k < 14; k++) discs.push({ at: new THREE.Vector3((rand() - 0.5) * 0.034, 0.03 + rand() * 0.06, 0.062 * SZ + 0.006), s: 0.8 + rand() * 0.3 });
	hang(g, discs, mats.gold, 0.0032, 419);
	const wings = wrapWings(mats, { r0: 0.058, r1: 0.11, a0: 0.3, a1: 2.6, y0: 0.05, h: 0.07, rise: 0.11, flare: 0.42, feathers: 6, spangles: 90, seed: 418 });
	wings.scale.z = 1.02;
	g.add(wings);
	return g;
}

/* ------------------------------------------------------------------ Silla gold cap ornament */

/**
 * Silla butterfly cap ornament (나비모양 금제 관식, Cheonmachong, Gyeongju National Museum, 23 cm):
 * a gold sheet cut as a butterfly with spread wings on a long tang, pierced and hung with spangles,
 * slid into the front of a peaked black silk cap. Chunchu's formal cap carries it.
 */
export function sillaButterflyCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-silla-butterfly';
	const SX = 0.8;
	const SZ = 1.14;
	const profile: Pt[] = [
		[0.088, 0],
		[0.091, 0.03],
		[0.084, 0.08],
		[0.063, 0.128],
		[0.032, 0.158],
		[0, 0.165]
	];
	g.add(latheCap(profile, mats.silk, SX, SZ));
	const band = bandMesh(0.0885, 0.092, 0.03, mats.velvet);
	band.position.y = 0.015;
	band.scale.set(SX, 1, SZ);
	g.add(band);
	// the peaked ridge seam running front to back
	const ridge = profile.map(([r, y]) => new THREE.Vector3(0, y + 0.002, r * SZ + 0.001));
	const back = profile.map(([r, y]) => new THREE.Vector3(0, y + 0.002, -r * SZ - 0.001)).reverse();
	g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...ridge, ...back]), 40, 0.0016, 6, false), mats.velvet));

	// As the Cheonmachong piece is cut: a plain tongue-shaped tang, a body, a rounded head between
	// two wings that sweep up to points, 23 cm across and 23 cm tall
	const fly = new THREE.Shape();
	fly.moveTo(0, -0.115);
	fly.quadraticCurveTo(0.02, -0.113, 0.023, -0.085);
	fly.bezierCurveTo(0.026, -0.05, 0.034, -0.03, 0.038, -0.012);
	fly.lineTo(0.042, 0.012);
	fly.bezierCurveTo(0.07, 0.02, 0.1, 0.06, 0.118, 0.115);
	fly.bezierCurveTo(0.09, 0.098, 0.06, 0.085, 0.034, 0.058);
	fly.quadraticCurveTo(0.03, 0.084, 0, 0.088);
	fly.quadraticCurveTo(-0.03, 0.084, -0.034, 0.058);
	fly.bezierCurveTo(-0.06, 0.085, -0.09, 0.098, -0.118, 0.115);
	fly.bezierCurveTo(-0.1, 0.06, -0.07, 0.02, -0.042, 0.012);
	fly.lineTo(-0.038, -0.012);
	fly.bezierCurveTo(-0.034, -0.03, -0.026, -0.05, -0.023, -0.085);
	fly.quadraticCurveTo(-0.02, -0.113, 0, -0.115);
	const rand = rng(23);
	const discs: OrientedPt[] = [];
	for (const s of [1, -1]) {
		// heart-shaped piercings down the body and one crescent in each wing
		for (const [x, y, rx, ry, turn] of [
			[0.015, 0.0, 0.0075, 0.0052, 0.4],
			[0.016, 0.024, 0.0075, 0.0052, 0.4],
			[0.014, 0.048, 0.007, 0.005, 0.4],
			[0.009, 0.07, 0.0052, 0.0042, 0.2],
			[0.07, 0.062, 0.011, 0.0055, 0.85]
		] as const) {
			const hole = new THREE.Path();
			hole.absellipse(s * x, y, rx, ry, 0, Math.PI * 2, true, s * turn);
			fly.holes.push(hole);
		}
		// spangles crowd the wings and the body, and leave the tang bare
		for (let i = 0; i < 64; i++) {
			const t = rand();
			const x = 0.04 + t * 0.07;
			const y = 0.022 + t * 0.082 + (rand() - 0.5) * 0.024 * (1 - t * 0.6);
			discs.push({ at: new THREE.Vector3(s * x, y, 0.0022), s: 0.8 + rand() * 0.35 });
		}
		for (let i = 0; i < 30; i++) discs.push({ at: new THREE.Vector3(s * (0.004 + rand() * 0.03), -0.012 + rand() * 0.09, 0.0022), s: 0.8 + rand() * 0.35 });
	}
	const ornament = new THREE.Group();
	const sheetMesh = new THREE.Mesh(sheet(fly, 0.0009, 18), mats.gold);
	sheetMesh.castShadow = true;
	ornament.add(sheetMesh);
	hang(ornament, discs, mats.gold, 0.0034, 231);
	ornament.position.set(0, 0.125, 0.0935 * SZ);
	ornament.rotation.x = -0.1;
	g.add(ornament);
	return g;
}

/* ------------------------------------------------------------------ arms */

/**
 * Fangtian huaji (方天畫戟, 방천화극) of Xue Rengui: a 2.34 m Tang halberd. A leaf spearhead stands on
 * a bronze socket; a crescent blade on each side, cutting edge outward, is braced to it by two short
 * bars. The shaft is red-lacquered and banded in gilt (the "painted" of its name), with a horsehair
 * tassel under the head and an iron butt spike. Built along +Y from the butt at y = 0.
 */
export function fangtianJi(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-fangtian-ji';
	const HEAD = 1.93;

	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0165, HEAD - 0.07, 20), mats.vermilion);
	shaft.position.y = 0.07 + (HEAD - 0.07) / 2;
	shaft.castShadow = true;
	g.add(shaft);
	for (let i = 0; i < 7; i++) {
		const y = 0.2 + i * 0.26;
		for (const dy of [-0.012, 0.012]) {
			const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0172, 0.0172, 0.006, 20), mats.giltBronze);
			ring.position.y = y + dy;
			g.add(ring);
		}
	}
	// iron butt spike (鐏) in a bronze ferrule
	const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.017, 0.07, 18), mats.bronze);
	ferrule.position.y = 0.095;
	g.add(ferrule);
	const spike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.07, 14), mats.darkIron);
	spike.rotation.x = Math.PI;
	spike.position.y = 0.035;
	g.add(spike);

	// socket and collar under the blades
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0185, 0.16, 18), mats.bronze);
	socket.position.y = HEAD + 0.06;
	socket.castShadow = true;
	g.add(socket);
	for (const y of [HEAD - 0.012, HEAD + 0.05, HEAD + 0.13]) {
		const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0182 - (y - HEAD) * 0.03, 0.0032, 8, 22), mats.giltBronze);
		collar.rotation.x = Math.PI / 2;
		collar.position.y = y;
		g.add(collar);
	}

	// leaf spearhead, 36 cm, with a raised medial ridge
	const spear = new THREE.Shape();
	spear.moveTo(-0.009, HEAD + 0.12);
	spear.lineTo(0.009, HEAD + 0.12);
	spear.bezierCurveTo(0.03, HEAD + 0.19, 0.024, HEAD + 0.32, 0, HEAD + 0.41);
	spear.bezierCurveTo(-0.024, HEAD + 0.32, -0.03, HEAD + 0.19, -0.009, HEAD + 0.12);
	const spearMesh = new THREE.Mesh(edgedPlate(spear, 0.007, 0.006), mats.steel);
	spearMesh.castShadow = true;
	g.add(spearMesh);
	const ridge = new THREE.Mesh(
		sheet(
			ribbon(
				[
					[0, HEAD + 0.12],
					[0, HEAD + 0.27],
					[0, HEAD + 0.4]
				],
				(t) => 0.0024 * (1 - t * 0.85)
			),
			0.0096,
			4
		),
		mats.steel
	);
	g.add(ridge);

	// crescent blades: outer arc and a flatter inner arc meeting at the two points
	const CY = HEAD + 0.235;
	for (const s of [1, -1]) {
		const outer: Pt[] = [];
		const inner: Pt[] = [];
		for (let i = 0; i <= 24; i++) {
			const a = THREE.MathUtils.degToRad(-62 + (i / 24) * 124);
			outer.push([s * (0.026 + Math.cos(a) * 0.095), CY + Math.sin(a) * 0.095]);
			const b = THREE.MathUtils.degToRad(27.3 - (i / 24) * 54.6);
			inner.push([s * (-0.0917 + Math.cos(b) * 0.1827), CY + Math.sin(b) * 0.1827]);
		}
		const moon = new THREE.Mesh(edgedPlate(poly([...outer, ...inner]), 0.0055, 0.0045, 6), mats.steel);
		moon.castShadow = true;
		g.add(moon);
		for (const dy of [-0.042, 0.042]) {
			const bar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.009, 0.006), mats.darkIron);
			bar.position.set(s * 0.05, CY + dy, 0);
			g.add(bar);
			const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 10, 8), mats.giltBronze);
			pin.position.set(s * 0.086, CY + dy, 0);
			pin.scale.z = 1.3;
			g.add(pin);
		}
	}

	// red horsehair tassel (纓) tied under the head
	const rand = rng(668);
	for (let i = 0; i < 44; i++) {
		const a = (i / 44) * Math.PI * 2 + rand() * 0.1;
		const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
		const drop = 0.13 + rand() * 0.06;
		const top = new THREE.Vector3(0, HEAD - 0.02, 0).addScaledVector(out, 0.017);
		const lock = new THREE.Mesh(
			stripGeo({
				spine: [top, top.clone().addScaledVector(out, 0.016).add(new THREE.Vector3(0, -drop * 0.3, 0)), top.clone().addScaledVector(out, 0.02).add(new THREE.Vector3(0, -drop * 0.68, 0)), top.clone().addScaledVector(out, 0.014).add(new THREE.Vector3(0, -drop, 0))],
				width: (t) => 0.0052 * (1 - t * 0.55),
				face: out,
				camber: 0.3,
				sway: 0.012,
				swayPow: 1.3,
				segU: 2,
				segV: 10,
				uv: 'metres'
			}),
			mats.crimsonSilk
		);
		lock.castShadow = true;
		g.add(lock);
	}
	const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0042, 8, 20), mats.crimsonLeather);
	tie.rotation.x = Math.PI / 2;
	tie.position.y = HEAD - 0.022;
	g.add(tie);

	return g;
}
