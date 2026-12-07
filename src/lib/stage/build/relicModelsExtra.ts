import * as THREE from 'three';
import { rng } from './geo';
import { bandMesh, beads, budShape, cubicPts, hang, poly, quadPts, ribbon, sheet, type OrientedPt, type Pt } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { feather, paintCanvas, stripGeo, taperedTube } from './relicSurface';
import { cached } from './attireCloth';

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

/**
 * A peaked cap (절풍), the Samhan cap of the topknot: from the front a pointed arch, from the side a
 * round dome, so its top is a short ridge running front to back. Its seam is at the back; `u` runs
 * round from the back (0) past the front (0.5), `v` from the foot to the peak.
 */
function peakedCapGeo(rx: number, rz: number, h: number, y0 = 0): THREE.BufferGeometry {
	const U = 72;
	const V = 28;
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= V; j++) {
		const t = j / V;
		const { kx, kz } = peakAt(t);
		for (let i = 0; i <= U; i++) {
			const a = Math.PI + (i / U) * Math.PI * 2;
			pos.push(Math.sin(a) * rx * kx, y0 + h * t, Math.cos(a) * rz * kz);
			uv.push(i / U, t);
		}
	}
	for (let j = 0; j < V; j++)
		for (let i = 0; i < U; i++) {
			const a = j * (U + 1) + i;
			const b = a + U + 1;
			idx.push(a, a + 1, b, a + 1, b + 1, b);
		}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
}
/** How far the peaked cap reaches across (`kx`) and front to back (`kz`) at height `t`, as fractions of its foot. */
function peakAt(t: number): { kx: number; kz: number } {
	return { kx: Math.max(0.004, Math.pow(1 - t, 0.82) * (1 + 0.12 * Math.sin(t * Math.PI))), kz: Math.max(0.004, Math.sqrt(Math.max(0, 1 - Math.pow(t, 3.2)))) };
}
/** The ridge of a peaked cap, from the foot at the front over the top to the foot at the back. */
function peakRidge(rz: number, h: number, y0: number, lift = 0.0015): THREE.Vector3[] {
	const pts: THREE.Vector3[] = [];
	for (let j = 0; j <= 16; j++) pts.push(new THREE.Vector3(0, y0 + h * (j / 16) * 0.985, (rz * peakAt((j / 16) * 0.985).kz + lift)));
	for (let j = 16; j >= 0; j--) pts.push(new THREE.Vector3(0, y0 + h * (j / 16) * 0.985, -(rz * peakAt((j / 16) * 0.985).kz + lift)));
	return pts;
}

/** A metal laid over a cap where a painted canvas lets it through: openwork, or gold thread on silk. */
function patterned(mats: RelicMats, key: string, color: string, metal: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.MeshStandardMaterial {
	return cached(mats, `pattern:${key}`, () => {
		const W = 1024;
		const H = 512;
		const [c, g] = paintCanvas(W, H);
		g.fillStyle = '#000';
		g.fillRect(0, 0, W, H);
		g.fillStyle = '#fff';
		g.strokeStyle = '#fff';
		draw(g, W, H);
		const tex = new THREE.CanvasTexture(c);
		tex.anisotropy = 8;
		tex.userData.owned = true;
		const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: 0.34, alphaMap: tex, alphaTest: 0.5, side: THREE.DoubleSide });
		m.userData.owned = true;
		return m;
	});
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
		const len = 0.22 - Math.abs(k) * 0.022;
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
		[0, 0.2, 0.14],
		[0.03, 0.17, 0.12],
		[-0.03, 0.18, 0.125]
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
 * The hwarang's jougwan. After the Silla caps of the Gyeongju mounds (the Cheonmachong cap of gold
 * plates and the birch-bark caps covered in silk found with it): a peaked cap (절풍) over the topknot,
 * in the wearer's own silk, worked all over in a gold-thread lattice of small diamonds with a dot in
 * each, crossed by gold bands up the front, the back and both sides that meet at the ridge, on a gilt
 * band. From its sides rise two slim barred feathers, short and upright, the way the Silla envoys wear
 * them on the walls at Afrasiab. `capMat` can be any silk.
 */
export function hwarangJougwanParts(g: THREE.Group, mats: RelicMats, capMat: THREE.Material, vane: THREE.Material = mats.pheasantMat): void {
	const RX = 0.046;
	const RZ = 0.058;
	const H = 0.12;
	const Y0 = 0.02;
	const Z = -0.01;
	const geo = peakedCapGeo(RX, RZ, H, Y0);
	const cap = new THREE.Mesh(geo, capMat);
	cap.position.z = Z;
	cap.castShadow = true;
	g.add(cap);
	const thread = patterned(mats, 'hwarang-lattice', '#d9b158', 0.7, (c, W, Hh) => {
		// the lattice: diamonds of thread with a dot in each
		c.lineWidth = 5;
		const n = 26;
		const rows = 9;
		const dx = W / n;
		const dy = Hh / rows;
		for (let i = -rows; i <= n + rows; i++) {
			c.beginPath();
			c.moveTo(i * dx, Hh);
			c.lineTo(i * dx + rows * dx, 0);
			c.stroke();
			c.beginPath();
			c.moveTo(i * dx, 0);
			c.lineTo(i * dx + rows * dx, Hh);
			c.stroke();
		}
		for (let i = 0; i < n; i++)
			for (let j = 0; j < rows; j++) {
				c.beginPath();
				c.arc((i + 0.5) * dx, (j + 0.5) * dy * 1, 4.5, 0, Math.PI * 2);
				c.fill();
			}
		// the four bands, wide at the front and back
		for (const [u, w] of [
			[0, 46],
			[0.5, 46],
			[1, 46],
			[0.25, 26],
			[0.75, 26]
		]) c.fillRect(u * W - w / 2, 0, w, Hh);
	});
	const lattice = new THREE.Mesh(geo, thread);
	lattice.scale.set(1.016, 1.004, 1.012);
	lattice.position.z = Z;
	g.add(lattice);
	const band = bandMesh(RX + 0.0006, RX + 0.0042, 0.013, mats.giltBronze);
	band.position.set(0, Y0 + 0.0065, Z);
	band.scale.set(1, 1, RZ / RX);
	g.add(band);
	for (const s of [1, -1] as const) {
		const root = new THREE.Vector3(s * 0.034, Y0 + 0.05, Z + 0.016);
		g.add(
			feather({
				spine: [root, new THREE.Vector3(s * 0.04, 0.13, Z + 0.012), new THREE.Vector3(s * 0.046, 0.19, Z + 0.004), new THREE.Vector3(s * 0.046, 0.245, Z - 0.008)],
				width: 0.022,
				face: new THREE.Vector3(s * 0.25, 0.1, 1),
				vane,
				quill: mats.quill,
				twist: s * 0.2,
				sway: 0.012
			})
		);
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 0.022, 10), mats.giltBronze);
		socket.position.copy(root).add(new THREE.Vector3(0, 0.002, 0));
		socket.rotation.z = -s * 0.1;
		g.add(socket);
	}
}

/** The envoy's jougwan of Afrasiyab: a plain peaked cap of black lacquer on a gilt band, two feathers standing straight up from its sides. */
export function envoyJougwan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-envoy-jougwan';
	const RX = 0.048;
	const RZ = 0.06;
	const Y0 = 0.016;
	const cap = new THREE.Mesh(peakedCapGeo(RX, RZ, 0.12, Y0), mats.lacquer);
	cap.castShadow = true;
	g.add(cap);
	const band = bandMesh(RX + 0.0006, RX + 0.0042, 0.012, mats.giltBronze);
	band.position.y = Y0 + 0.006;
	band.scale.set(1, 1, RZ / RX);
	g.add(band);
	for (const s of [1, -1] as const) {
		const root = new THREE.Vector3(s * 0.038, Y0 + 0.03, 0.004);
		g.add(feather({ spine: [root, new THREE.Vector3(s * 0.041, 0.12, 0.002), new THREE.Vector3(s * 0.043, 0.18, -0.002), new THREE.Vector3(s * 0.044, 0.235, -0.006)], width: 0.02, face: new THREE.Vector3(s * 0.3, 0, 1), vane: mats.pheasantMat, quill: mats.quill, sway: 0.01 }));
	}
	chinCords(g, mats.silk, 0.05);
	return g;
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
					new THREE.Vector3(s * 0.062, 0.18, -0.02),
					new THREE.Vector3(s * 0.074, 0.31, -0.034),
					new THREE.Vector3(s * 0.068, 0.42, -0.05),
					new THREE.Vector3(s * 0.052, 0.5, -0.062)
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
 * The sunin's cap (after the Jangcheon tomb 1 mural): the square-crowned black lacquer jougwan with a
 * single short crimson plume streaming back from the crown. The chronicle gives it to the students in
 * black at the Taehak of Pyongyang.
 */
export function suninJougwan(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-sunin-jougwan';
	jougwanBody(g, mats, 'square');
	const root = new THREE.Vector3(0, 0.088, -0.03);
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.02, 12), mats.giltBronze);
	socket.position.copy(root);
	socket.rotation.x = -0.6;
	g.add(socket);
	for (const [dx, len] of [
		[0, 0.15],
		[0.012, 0.12],
		[-0.012, 0.13]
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
 * The gilt-bronze cap of Hanseong Baekje (백제 금동관모), after the caps of Gongju Suchon-ri, Seosan
 * Bujang-ri and Iksan Ipjeom-ri. RECORD (excavated): two half-round side plates of gilt bronze meet
 * along a ridge band riveted from brow to nape, so the cap is a pointed arch from the front and a round
 * hood from the side; the plates are cut through, at Bujang-ri in a lattice of hexagons with a bird or
 * a dragon in each; an ornament stands at the front and another at the back; and from the back of the
 * crown a long tube rises to a hemispherical cup. The cap was lined (birch bark and cloth were found
 * inside); the lining here is dark silk, so the openwork reads. The exact figure in each cell is ours.
 */
export function baekjeGiltHood(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje-hat';
	const RX = 0.062;
	const RZ = 0.092;
	const H = 0.175;
	const Y0 = 0.004;
	const lining = cached(mats, 'gauze:hood-lining', () => {
		const m = new THREE.MeshPhysicalMaterial({ color: '#191317', roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#4a3f4a') });
		m.userData.owned = true;
		return m;
	});
	const inner = new THREE.Mesh(peakedCapGeo(RX * 0.965, RZ * 0.975, H * 0.975, Y0), lining);
	g.add(inner);
	const openwork = patterned(mats, 'baekje-hood-openwork', '#c9a04c', 0.86, (c, W, Hh) => {
		// a lattice of hexagons; in each a small bird: a body, a turned head and a raised wing
		const r = 46;
		const w = Math.sqrt(3) * r;
		c.lineJoin = 'round';
		for (let row = -1; row * r * 1.5 < Hh + r; row++)
			for (let col = -1; col * w < W + w; col++) {
				const cx = col * w + (row % 2 ? w / 2 : 0);
				const cy = row * r * 1.5;
				c.lineWidth = 9;
				c.beginPath();
				for (let k = 0; k <= 6; k++) {
					const a = Math.PI / 6 + (k * Math.PI) / 3;
					const x = cx + Math.cos(a) * r;
					const y = cy + Math.sin(a) * r;
					if (k) c.lineTo(x, y);
					else c.moveTo(x, y);
				}
				c.stroke();
				const flip = (row + col) % 2 ? -1 : 1;
				c.lineWidth = 6;
				c.beginPath();
				c.ellipse(cx, cy + 6, 15, 8, flip * 0.3, 0, Math.PI * 2);
				c.fill();
				c.beginPath();
				c.arc(cx + flip * 15, cy - 8, 6, 0, Math.PI * 2);
				c.fill();
				c.beginPath();
				c.moveTo(cx - flip * 4, cy);
				c.quadraticCurveTo(cx - flip * 20, cy - 26, cx - flip * 30, cy - 12);
				c.stroke();
				c.beginPath();
				c.moveTo(cx - flip * 10, cy + 10);
				c.quadraticCurveTo(cx - flip * 26, cy + 22, cx - flip * 32, cy + 12);
				c.stroke();
			}
		// solid along the foot and up the two seams
		c.fillRect(0, Hh - 46, W, 46);
		for (const u of [0, 0.5, 1]) c.fillRect(u * W - 16, 0, 32, Hh);
	});
	openwork.normalMap = mats.kit.hammeredN;
	openwork.normalScale = new THREE.Vector2(0.25, 0.25);
	const shell = new THREE.Mesh(peakedCapGeo(RX, RZ, H, Y0), openwork);
	shell.castShadow = true;
	g.add(shell);
	// the ridge band: a flat strap from brow over the crown to the nape, with a rivet every centimetre
	const ridge = peakRidge(RZ, H, Y0, 0.0012);
	const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridge), 120, 0.005, 10, false), mats.giltBronze);
	strap.scale.x = 1.5;
	strap.castShadow = true;
	g.add(strap);
	const curve = new THREE.CatmullRomCurve3(ridge);
	for (let i = 1; i < 44; i++) {
		const p = curve.getPoint(i / 44);
		const out = new THREE.Vector3(0, p.y - Y0 - H * 0.35, p.z).normalize();
		for (const sx of [-1, 1]) {
			const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0017, 8, 6), mats.gold);
			rivet.position.copy(p).addScaledVector(out, 0.0042).add(new THREE.Vector3(sx * 0.0042, 0, 0));
			g.add(rivet);
		}
	}
	// the foot band, with a punched row of dots along each edge
	const band = bandMesh(RX + 0.0008, RX + 0.004, 0.016, mats.giltBronze);
	band.position.y = Y0 + 0.008;
	band.scale.set(1, 1, RZ / RX);
	g.add(band);
	for (let i = 0; i < 60; i++) {
		const a = (i / 60) * Math.PI * 2;
		for (const y of [0.003, 0.013]) {
			const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0012, 6, 5), mats.gold);
			dot.position.set(Math.sin(a) * (RX + 0.0042), Y0 + y, Math.cos(a) * (RZ * (1 + 0.0042 / RX)));
			g.add(dot);
		}
	}
	/** A standing ornament: a stem that opens into three flame leaves, the middle one tallest, each pierced. */
	const trefoil = (h: number, w: number): THREE.Mesh => {
		const sh = new THREE.Shape();
		sh.moveTo(-w * 0.16, 0);
		sh.lineTo(-w * 0.14, h * 0.34);
		sh.bezierCurveTo(-w * 0.62, h * 0.36, -w * 0.56, h * 0.62, -w * 0.42, h * 0.74);
		sh.bezierCurveTo(-w * 0.36, h * 0.6, -w * 0.3, h * 0.52, -w * 0.15, h * 0.5);
		sh.bezierCurveTo(-w * 0.3, h * 0.68, -w * 0.16, h * 0.86, 0, h);
		sh.bezierCurveTo(w * 0.16, h * 0.86, w * 0.3, h * 0.68, w * 0.15, h * 0.5);
		sh.bezierCurveTo(w * 0.3, h * 0.52, w * 0.36, h * 0.6, w * 0.42, h * 0.74);
		sh.bezierCurveTo(w * 0.56, h * 0.62, w * 0.62, h * 0.36, w * 0.14, h * 0.34);
		sh.lineTo(w * 0.16, 0);
		sh.closePath();
		for (const [x, y, rx, ry, rot] of [
			[0, h * 0.72, w * 0.07, h * 0.1, 0],
			[-w * 0.36, h * 0.52, w * 0.06, h * 0.07, 0.5],
			[w * 0.36, h * 0.52, w * 0.06, h * 0.07, -0.5],
			[0, h * 0.2, w * 0.05, h * 0.07, 0]
		] as const) {
			const hole = new THREE.Path();
			hole.absellipse(x, y, rx, ry, 0, Math.PI * 2, true, rot);
			sh.holes.push(hole);
		}
		const mesh = new THREE.Mesh(sheet(sh, 0.0011, 12), mats.giltBronze);
		mesh.castShadow = true;
		return mesh;
	};
	const front = trefoil(0.125, 0.085);
	front.position.set(0, Y0 + 0.012, RZ + 0.004);
	front.rotation.x = -0.05;
	g.add(front);
	const back = trefoil(0.085, 0.056);
	back.position.set(0, Y0 + 0.012, -RZ - 0.004);
	back.rotation.set(0.05, Math.PI, 0);
	g.add(back);
	// the tube and cup: from the back of the crown a long slender tube curves up and back to an open bowl
	const tubeFoot = new THREE.Vector3(0, Y0 + H * 0.62, -RZ * peakAt(0.62).kz);
	const tubeLine = new THREE.CatmullRomCurve3([tubeFoot, tubeFoot.clone().add(new THREE.Vector3(0, 0.035, -0.026)), tubeFoot.clone().add(new THREE.Vector3(0, 0.085, -0.04)), tubeFoot.clone().add(new THREE.Vector3(0, 0.135, -0.04))]);
	const tube = new THREE.Mesh(new THREE.TubeGeometry(tubeLine, 40, 0.0036, 12, false), mats.giltBronze);
	tube.castShadow = true;
	g.add(tube);
	const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0018, 8, 20), mats.gold);
	collarRing.position.copy(tubeFoot);
	collarRing.rotation.x = Math.PI / 2 - 0.6;
	g.add(collarRing);
	const cupProfile = [new THREE.Vector2(0.0036, 0), new THREE.Vector2(0.008, 0.002), new THREE.Vector2(0.019, 0.012), new THREE.Vector2(0.023, 0.024), new THREE.Vector2(0.0215, 0.0245), new THREE.Vector2(0.0175, 0.013), new THREE.Vector2(0.007, 0.0035), new THREE.Vector2(0.001, 0.003)];
	const cup = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 36), mats.giltBronze);
	cup.position.copy(tubeLine.getPoint(1));
	cup.castShadow = true;
	g.add(cup);
	// spangles wired to the side plates
	const discs: OrientedPt[] = [];
	const rand = rng(295);
	for (let i = 0; i < 46; i++) {
		const t = 0.14 + rand() * 0.6;
		const a = (0.25 + rand() * 0.5) * Math.PI * (i % 2 ? 1 : -1);
		const { kx, kz } = peakAt(t);
		discs.push({ at: new THREE.Vector3(Math.sin(a) * (RX * kx + 0.0025), Y0 + H * t, Math.cos(a) * (RZ * kz + 0.0025)), yaw: a, s: 0.8 + rand() * 0.3 });
	}
	hang(g, discs, mats.gold, 0.0032, 296);
	return g;
}

/**
 * King Geunchogo's crown. RECORD: the Baekje king wears a cap of black gauze ornamented with gold
 * flowers (烏羅冠 飾以金花, Old Book of Tang 199; Samguk Sagi 24). No crown of his survives. The form
 * here is the chronicle's reading of that line, made to be known from across a field: a tall black
 * gauze cap drawn to a point over the topknot, a collar of gilt openwork round its foot, a gold flame
 * standing at each side cut through like the flame ornaments of King Muryeong's tomb, and a flared
 * gold crest rising behind the point. Each plate is cut through for real (its holes are holes), dished
 * a little like beaten sheet, and hung with spangles.
 */
export function geunchogoWingCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-geunchogo';
	const RX = 0.05;
	const RZ = 0.062;
	const Y0 = 0.004;
	const COLLAR = 0.03; // where the collar's foot is
	const CH = 0.05; // and how tall it is
	const gauze = cached(mats, 'gauze:black-king', () => {
		const m = new THREE.MeshPhysicalMaterial({ color: '#0e0d11', roughness: 0.62, sheen: 1, sheenColor: new THREE.Color('#5a5670'), sheenRoughness: 0.42 });
		m.userData.owned = true;
		return m;
	});
	// the cap: a low swell that sits on the hair, then the long point
	const foot = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), gauze);
	foot.scale.set(RX * 1.12, COLLAR * 1.5, RZ * 1.12);
	foot.position.y = Y0;
	foot.castShadow = true;
	g.add(foot);
	const point = new THREE.Mesh(peakedCapGeo(RX * 0.8, RZ * 0.8, 0.215, Y0 + COLLAR), gauze);
	point.castShadow = true;
	g.add(point);
	// the collar: gilt openwork of a running vine between two beaded rims, black showing through
	const vine = patterned(mats, 'geunchogo-collar', '#d6a94a', 0.9, (c, W, Hh) => {
		c.lineWidth = 16;
		c.lineCap = 'round';
		const n = 12;
		const w = W / n;
		for (let k = 0; k < n; k++) {
			const x = k * w;
			// an S of vine and a curled bud in each bay, turned over in every other one
			const up = k % 2 === 0;
			const y0 = up ? Hh * 0.82 : Hh * 0.18;
			const y1 = up ? Hh * 0.18 : Hh * 0.82;
			c.beginPath();
			c.moveTo(x, y0);
			c.bezierCurveTo(x + w * 0.5, y0, x + w * 0.5, y1, x + w, y1);
			c.stroke();
			c.beginPath();
			c.arc(x + w * 0.5, Hh * 0.5 + (up ? -1 : 1) * Hh * 0.2, Hh * 0.13, 0, Math.PI * 1.6, !up);
			c.stroke();
			c.beginPath();
			c.arc(x + w * 0.5, Hh * 0.5 + (up ? 1 : -1) * Hh * 0.24, Hh * 0.055, 0, Math.PI * 2);
			c.fill();
		}
		c.fillRect(0, 0, W, Hh * 0.1);
		c.fillRect(0, Hh * 0.9, W, Hh * 0.1);
	});
	const collar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, CH, 72, 1, true), vine);
	collar.scale.set(RX * 0.93, 1, RZ * 0.93);
	collar.position.y = Y0 + COLLAR + CH / 2;
	collar.castShadow = true;
	g.add(collar);
	const lining = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, CH, 48, 1, true), gauze);
	lining.scale.set(RX * 0.9, 1, RZ * 0.9);
	lining.position.copy(collar.position);
	g.add(lining);
	for (const [y, k] of [
		[COLLAR, 1.06],
		[COLLAR + CH, 1]
	] as const) {
		const rim = bandMesh(RX * 0.93 * k, RX * 0.93 * k + 0.0028, 0.0045, mats.gold);
		rim.position.y = Y0 + y;
		rim.scale.set(1, 1, RZ / RX);
		g.add(rim);
		// a row of beaded rivets on each rim
		for (let i = 0; i < 36; i++) {
			const a = (i / 36) * Math.PI * 2;
			const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 6), mats.gold);
			bead.position.set(Math.sin(a) * (RX * 0.93 * k + 0.003), Y0 + y, Math.cos(a) * (RZ * 0.93 * k + 0.003));
			g.add(bead);
		}
	}
	// a gold flower on the collar's front, the record's 金花, with a jade heart
	const flower = new THREE.Shape();
	for (let k = 0; k <= 60; k++) {
		const a = (k / 60) * Math.PI * 2;
		const rr = 0.015 * (0.55 + 0.45 * Math.abs(Math.cos(a * 3)));
		if (k) flower.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
		else flower.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
	}
	const bloom = new THREE.Mesh(sheet(flower, 0.0012, 10), mats.gold);
	bloom.position.set(0, Y0 + COLLAR + CH / 2, RZ * 0.96 + 0.002);
	g.add(bloom);
	const heart = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 14, 10), mats.jadeGreen);
	heart.position.copy(bloom.position).add(new THREE.Vector3(0, 0, 0.002));
	heart.scale.z = 0.5;
	g.add(heart);

	/** A flame of beaten gold sheet, `h` tall and `w` across at its widest, cut through in paired commas up a solid rib. */
	const flame = (h: number, w: number, tongues: number, seed: number): THREE.Group => {
		const out = new THREE.Group();
		const half = (t: number) => w * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 1.15) * (1 - 0.3 * t);
		const lick = (t: number) => 1 + 0.26 * (1 - Math.abs(((t * tongues) % 1) - 0.25) * 1.33) * (0.5 + 0.5 * t);
		const shape = new THREE.Shape();
		const N = 90;
		for (let i = 0; i <= N; i++) {
			const t = i / N;
			const x = Math.max(0.0035, half(t) * lick(t));
			if (i) shape.lineTo(x, t * h);
			else shape.moveTo(x, 0);
		}
		for (let i = N; i >= 0; i--) {
			const t = i / N;
			shape.lineTo(-Math.max(0.0035, half(t) * lick(t)), t * h);
		}
		shape.closePath();
		// the openwork: two columns of commas to each side of the rib, growing and shrinking with the flame
		const rows = 17;
		for (let r = 0; r < rows; r++) {
			const t = 0.08 + (r / (rows - 1)) * 0.76;
			const hw = half(t);
			if (hw < 0.006) continue;
			for (const sx of [1, -1]) {
				const inner = new THREE.Path();
				inner.absellipse(sx * hw * 0.3, t * h, hw * 0.15, Math.min(0.0034, h * 0.014), 0, Math.PI * 2, true, sx * 0.9);
				shape.holes.push(inner);
				if (hw < 0.012) continue;
				const outer = new THREE.Path();
				outer.absellipse(sx * hw * 0.68, t * h + h * 0.012, hw * 0.13, Math.min(0.003, h * 0.012), 0, Math.PI * 2, true, sx * 0.5);
				shape.holes.push(outer);
			}
		}
		const geo = sheet(shape, 0.0011, 4);
		// beaten, not flat: dished across, and the tip leaning forward a little
		const pos = geo.getAttribute('position');
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = pos.getY(i);
			pos.setZ(i, pos.getZ(i) - (x * x) / (w * 2.6) + Math.pow(Math.max(0, y) / h, 2.4) * h * 0.06);
		}
		geo.computeVertexNormals();
		const plate = new THREE.Mesh(geo, mats.gold);
		plate.castShadow = true;
		out.add(plate);
		// the rib, raised, and a bud at its head
		const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0019, h * 0.86, 6), mats.gold);
		rib.position.set(0, h * 0.44, 0.0012);
		out.add(rib);
		const discs: OrientedPt[] = [];
		const rand = rng(seed);
		for (let r = 0; r < 9; r++) {
			const t = 0.14 + r * 0.075;
			for (const sx of [1, -1]) discs.push({ at: new THREE.Vector3(sx * half(t) * 0.82, t * h, 0.0026), s: 0.75 + rand() * 0.3 });
		}
		hang(out, discs, mats.gold, 0.0026, seed + 1);
		return out;
	};
	for (const s of [1, -1]) {
		const wing = flame(0.24, 0.062, 9, 351 + s);
		wing.position.set(s * RX * 0.9, Y0 + COLLAR + 0.006, 0.004);
		wing.rotation.set(0, s * -0.22, s * -0.24, 'YXZ');
		g.add(wing);
		// the socket that holds it to the collar
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.026, 10), mats.gold);
		socket.position.set(s * RX * 0.93, Y0 + COLLAR + 0.02, 0.004);
		socket.rotation.z = s * -0.27;
		g.add(socket);
	}
	// the crest behind the point: a stem that opens into a fan with a cut head
	const crest = new THREE.Shape();
	const CHt = 0.235;
	const stem = 0.0075;
	const fan = 0.03;
	crest.moveTo(-stem, 0);
	crest.lineTo(-stem, CHt * 0.52);
	crest.bezierCurveTo(-stem, CHt * 0.7, -fan * 0.8, CHt * 0.78, -fan, CHt * 0.9);
	const teeth = 5;
	for (let k = 0; k <= teeth * 2; k++) {
		const u = -1 + k / teeth;
		crest.lineTo(u * fan, CHt * (k % 2 ? 1 : 0.93) - Math.abs(u) * CHt * 0.03);
	}
	crest.bezierCurveTo(fan * 0.8, CHt * 0.78, stem, CHt * 0.7, stem, CHt * 0.52);
	crest.lineTo(stem, 0);
	crest.closePath();
	for (let k = 0; k < 4; k++) {
		const hole = new THREE.Path();
		hole.absellipse(0, CHt * (0.14 + k * 0.1), 0.003, 0.0058, 0, Math.PI * 2, true, 0);
		crest.holes.push(hole);
	}
	for (let k = -2; k <= 2; k++) {
		const hole = new THREE.Path();
		hole.absellipse(k * 0.0098, CHt * 0.84 - Math.abs(k) * 0.004, 0.0028, 0.011, 0, Math.PI * 2, true, -k * 0.17);
		crest.holes.push(hole);
	}
	const crestMesh = new THREE.Mesh(sheet(crest, 0.0012, 10), mats.gold);
	crestMesh.position.set(0, Y0 + COLLAR + 0.004, -RZ * 0.9);
	crestMesh.rotation.x = -0.1;
	crestMesh.castShadow = true;
	g.add(crestMesh);
	return g;
}

/**
 * Park Jesang's cap: a peaked black silk cap (절풍) on the topknot with the gold bird-wing ornament of
 * the Gyeongju mounds (금제 조익형 관식, Cheonmachong and Geumgwanchong) slid into its front. The
 * ornament is one sheet: a narrow tongue that goes into the cap, and from its head two wings spreading
 * up and out in a V, their outer edges cut into feathers, pierced along the quill line and hung all over
 * with spangles. It stands in front of the cap like the butterfly on Chunchu's, and rises above it.
 */
export function jesangWingCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jesang-wings';
	const RX = 0.05;
	const RZ = 0.062;
	const H = 0.13;
	const Y0 = 0.004;
	const cap = new THREE.Mesh(peakedCapGeo(RX, RZ, H, Y0), mats.silk);
	cap.castShadow = true;
	g.add(cap);
	const band = bandMesh(RX + 0.0006, RX + 0.004, 0.014, mats.velvet);
	band.position.y = Y0 + 0.007;
	band.scale.set(1, 1, RZ / RX);
	g.add(band);
	const orn = new THREE.Group();
	// the tongue, pierced with a column of hearts
	const tongue = new THREE.Shape();
	tongue.moveTo(-0.008, 0);
	tongue.lineTo(-0.009, 0.05);
	tongue.quadraticCurveTo(0, 0.062, 0.009, 0.05);
	tongue.lineTo(0.008, 0);
	tongue.closePath();
	for (let k = 0; k < 3; k++) {
		const hole = new THREE.Path();
		hole.absellipse(0, 0.012 + k * 0.014, 0.0028, 0.004, 0, Math.PI * 2, true, 0);
		tongue.holes.push(hole);
	}
	orn.add(new THREE.Mesh(sheet(tongue, 0.0009, 12), mats.gold));
	// the wings: each from the head of the tongue up and out, the outer edge cut in five round feathers
	for (const s of [1, -1]) {
		const pivot = new THREE.Group();
		pivot.position.set(0, 0.046, 0);
		const w = new THREE.Shape();
		const P = (x: number, y: number) => new THREE.Vector2(s * x, y);
		const start = P(0.004, 0);
		w.moveTo(start.x, start.y);
		const inner = P(0.03, 0.16);
		const c1 = P(0.008, 0.09);
		w.quadraticCurveTo(c1.x, c1.y, inner.x, inner.y);
		// the feathered outer edge, from the tip down and out, then back to the root
		const edge: [number, number][] = [
			[0.03, 0.16],
			[0.05, 0.15],
			[0.068, 0.132],
			[0.082, 0.11],
			[0.09, 0.086],
			[0.088, 0.062]
		];
		for (let k = 1; k < edge.length; k++) {
			const [x0, y0] = edge[k - 1];
			const [x1, y1] = edge[k];
			const mx = (x0 + x1) / 2 + (y1 - y0) * -0.5;
			const my = (y0 + y1) / 2 + (x1 - x0) * 0.5;
			const cp = P(mx, my);
			const to = P(x1, y1);
			w.quadraticCurveTo(cp.x, cp.y, to.x, to.y);
		}
		const c2 = P(0.05, 0.02);
		const end = P(0.009, 0.002);
		w.quadraticCurveTo(c2.x, c2.y, end.x, end.y);
		w.closePath();
		for (let k = 0; k < 6; k++) {
			const t = (k + 1) / 7;
			const hole = new THREE.Path();
			hole.absarc(s * (0.012 + t * 0.05), 0.02 + t * 0.1, 0.0022, 0, Math.PI * 2, true);
			w.holes.push(hole);
		}
		pivot.add(new THREE.Mesh(sheet(w, 0.0009, 10), mats.gold));
		const discs: OrientedPt[] = [];
		const rand = rng(s > 0 ? 418 : 419);
		for (let k = 0; k < 34; k++) {
			const t = rand();
			const v = rand();
			discs.push({ at: new THREE.Vector3(s * (0.012 + t * 0.06 + v * 0.012), 0.012 + t * 0.11 + v * 0.03, 0.0024), s: 0.8 + rand() * 0.35 });
		}
		hang(pivot, discs, mats.gold, 0.0031, s > 0 ? 420 : 421);
		// the wings bend back a little round the cap, as they were made to
		pivot.rotation.y = -s * 0.32;
		orn.add(pivot);
	}
	orn.position.set(0, Y0 + 0.008, RZ + 0.004);
	orn.rotation.x = -0.12;
	orn.traverse((o) => (o.castShadow = true));
	g.add(orn);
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
