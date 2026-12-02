import * as THREE from 'three';
import { rng } from './geo';
import { metalMaterial, windify, type SurfaceKit } from './relicSurface';

/**
 * Museum crowns at true size (metres), measured to published museum records and chronicle boards.
 *
 * Silla — Cheonmachong gold crown, National Treasure 188, Gyeongju National Museum.
 *   32.5 cm to the tallest bud, ~19 cm diameter, open headband with repoussé dotted borders.
 *   Three 4-tier 出 uprights (front 0°, sides ±85°) facing radially outward with slight chalice
 *   flare and lotus-bud tips; two shorter antler uprights at the rear (±136°); 58 pale jade
 *   gogok wired directly onto the gold faces; 382 round gold spangles; twin lush multi-strand
 *   temple pendants (수하식) with openwork gold spheres and hollow pen-nib leaves.
 *
 * Baekje — Black velvet/silk dome cap (오라관) with King Muryeong’s pair of openwork gold
 *   honeysuckle-flame diadem ornaments (National Treasure 154, Gongju National Museum:
 *   30.7 × 14.0 cm and 29.2 × 13.6 cm). Mounted TANGENT to the left and right sides of the cap,
 *   flaring gently outward so their sweeping flame silhouettes frame the dome from the front
 *   and their pierced lotus-vine faces look left and right. Front lower floral tendril droops
 *   over the black cuff; rear sprig flares back; ~127 concave gold spangles on each sheet.
 *
 * Goguryeo — Flame-spray gold/gilt-bronze crown (`ref_crown_goguryeo.png`): wide circular band
 *   with repoussé borders and spangles, carrying 7 tall airy openwork flame-palmette uprights
 *   densely hung with trembling round gold spangles.
 *
 * Gaya — Daegaya gold crown, National Treasure 138 (`ref_crown_gaya.png`, Hoam / Leeum):
 *   20.7 cm diameter, wide gold band with dotted diamond borders, 4 bold sculptural double-tiered
 *   baroque fleur-de-lis (초화형) uprights facing radially outward, green & pale-jade gogok wired
 *   onto the band face, and dangling gold spangles.
 */

/** High-carat burial gold: close to gold's measured reflectance (linear 1.00, 0.77, 0.34), a touch richer. */
const GOLD = '#ffd684';
const GILT_BRONZE = '#eeb968';
const JADE_PALE = '#8cc49d';
const JADE_GREEN = '#3f8a58';
const JADE_BLUE = '#6ca8a2';

export type CrownMats = {
	gold: THREE.MeshPhysicalMaterial;
	giltBronze: THREE.MeshPhysicalMaterial;
	jade: THREE.MeshPhysicalMaterial;
	jadeGreen: THREE.MeshPhysicalMaterial;
	jadeBlue: THREE.MeshPhysicalMaterial;
	silk: THREE.MeshPhysicalMaterial;
	velvet: THREE.MeshPhysicalMaterial;
};

export function crownMaterials(kit: SurfaceKit): CrownMats {
	// Gold is a pure metal: no base coat, no lacquer. Its colour is what it reflects, tinted by its
	// own reflectance, over a hand-hammered and burnished surface. Hung spangles tremble in the wind.
	const gold = windify(metalMaterial(kit, { color: GOLD, roughness: 0.26, bump: 0.16 }));
	const giltBronze = windify(metalMaterial(kit, { color: GILT_BRONZE, roughness: 0.36, bump: 0.2 }));
	const jade = new THREE.MeshPhysicalMaterial({
		color: JADE_PALE,
		metalness: 0,
		roughness: 0.16,
		transmission: 0.16,
		thickness: 0.008,
		ior: 1.62,
		transparent: true,
		opacity: 0.96,
		envMapIntensity: 0.9,
		side: THREE.DoubleSide
	});
	const jadeGreen = jade.clone();
	jadeGreen.color.set(JADE_GREEN);
	jadeGreen.transmission = 0.12;
	const jadeBlue = jade.clone();
	jadeBlue.color.set(JADE_BLUE);
	// Black cap silk: a true black that only shows as cloth where the light skims its weave
	const silk = new THREE.MeshPhysicalMaterial({
		color: '#08070b',
		roughness: 0.66,
		metalness: 0,
		sheen: 0.7,
		sheenColor: new THREE.Color('#23212f'),
		sheenRoughness: 0.4,
		anisotropy: 0.4,
		// the softbox overhead is bright: turned down in the cloth, or black silk reads as grey
		envMapIntensity: 0.34,
		side: THREE.DoubleSide
	});
	const velvet = new THREE.MeshPhysicalMaterial({
		color: '#09080c',
		roughness: 0.78,
		metalness: 0,
		sheen: 0.7,
		sheenColor: new THREE.Color('#262433'),
		sheenRoughness: 0.5,
		anisotropy: 0.3,
		envMapIntensity: 0.3,
		side: THREE.DoubleSide
	});
	for (const m of [silk, velvet]) {
		m.normalMap = kit.weaveN;
		m.normalScale.set(0.7, 0.7);
	}
	for (const m of [gold, giltBronze, jade, jadeGreen, jadeBlue, silk, velvet]) m.userData.owned = true;
	return { gold, giltBronze, jade, jadeGreen, jadeBlue, silk, velvet };
}

export type Pt = [number, number];
export type Pose = { angle: number; face: number; flare?: number; lean?: number; y: number; r: number };

export function poly(pts: Pt[]): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(pts[0][0], pts[0][1]);
	for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
	s.closePath();
	return s;
}

export function sheet(shape: THREE.Shape, depth = 0.0007, curveSegments = 12): THREE.BufferGeometry {
	const g = new THREE.ExtrudeGeometry(shape, {
		depth,
		bevelEnabled: true,
		bevelThickness: depth * 0.42,
		bevelSize: Math.min(0.00022, depth * 0.32),
		bevelSegments: 2,
		curveSegments
	});
	g.translate(0, 0, -depth / 2);
	g.computeVertexNormals();
	return g;
}

/** Tapered or constant-width ribbon along a polyline. `w` may be a number or per-point half-width fn. */
export function ribbon(pts: Pt[], w: number | ((t: number) => number)): THREE.Shape {
	const L: Pt[] = [];
	const R: Pt[] = [];
	const n = pts.length;
	for (let i = 0; i < n; i++) {
		const prev = pts[Math.max(0, i - 1)];
		const next = pts[Math.min(n - 1, i + 1)];
		let dx = next[0] - prev[0];
		let dy = next[1] - prev[1];
		const len = Math.hypot(dx, dy) || 1;
		dx /= len;
		dy /= len;
		const hw = typeof w === 'function' ? w(i / Math.max(1, n - 1)) : w;
		L.push([pts[i][0] - dy * hw, pts[i][1] + dx * hw]);
		R.push([pts[i][0] + dy * hw, pts[i][1] - dx * hw]);
	}
	return poly([...L, ...R.reverse()]);
}

/** Sample a quadratic Bézier curve into `n` points. */
export function quadPts(p0: Pt, p1: Pt, p2: Pt, n = 10): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const u = 1 - t;
		out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
	}
	return out;
}

/** Sample a cubic Bézier curve into `n` points. */
export function cubicPts(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 12): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const u = 1 - t;
		out.push([
			u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
			u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
		]);
	}
	return out;
}

export function applyPose(obj: THREE.Object3D, p: Pose): void {
	obj.position.set(Math.sin(p.angle) * p.r, p.y, Math.cos(p.angle) * p.r);
	obj.rotation.order = 'YXZ';
	obj.rotation.y = p.face;
	obj.rotation.x = p.flare ?? 0;
	obj.rotation.z = p.lean ?? 0;
	obj.updateMatrix();
}

function localPoint(m: THREE.Matrix4, x: number, y: number, z = 0): THREE.Vector3 {
	return new THREE.Vector3(x, y, z).applyMatrix4(m);
}

/** Points sampled along a closed outline, offset outward by `hang`. */
export function outside(pts: Pt[], gap: number, hang: number): Pt[] {
	const out: Pt[] = [];
	const n = pts.length;
	let carry = 0;
	for (let i = 0; i < n; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % n];
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		const len = Math.hypot(dx, dy);
		if (len < 1e-5) continue;
		const nx = -dy / len;
		const ny = dx / len;
		let d = gap - carry;
		while (d <= len) {
			const t = d / len;
			out.push([a[0] + dx * t + nx * hang, a[1] + dy * t + ny * hang]);
			d += gap;
		}
		carry = len - (d - gap);
		if (carry < 0) carry = 0;
	}
	return out;
}

/** A hung spangle: a thin disc on a wire at its top edge, free to tip in and out in the wind. */
function discGeo(r: number): THREE.BufferGeometry {
	const g = new THREE.CylinderGeometry(r, r * 0.94, 0.00038, 14);
	g.rotateX(Math.PI / 2);
	const pos = g.attributes.position;
	const sway = new Float32Array(pos.count * 3);
	for (let i = 0; i < pos.count; i++) sway[i * 3 + 2] = ((r - pos.getY(i)) / (2 * r)) * r * 1.1;
	g.setAttribute('sway', new THREE.BufferAttribute(sway, 3));
	return g;
}

export type OrientedPt = { at: THREE.Vector3; yaw?: number; s?: number };

export function hang(
	parent: THREE.Object3D,
	pts: (THREE.Vector3 | OrientedPt)[],
	mat: THREE.Material,
	r: number,
	seed: number
): void {
	if (pts.length < 1) return;
	const rand = rng(seed);
	const mesh = new THREE.InstancedMesh(discGeo(r), mat, pts.length);
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const e = new THREE.Euler(0, 0, 0, 'YXZ');
	const s = new THREE.Vector3();
	pts.forEach((item, i) => {
		const isVec = item instanceof THREE.Vector3;
		const p = isVec ? item : item.at;
		const yaw = isVec ? 0 : (item.yaw ?? 0);
		const sc = isVec ? 1 : (item.s ?? 1);
		e.set((rand() - 0.5) * 0.42, yaw + (rand() - 0.5) * 0.45, (rand() - 0.5) * 0.5);
		q.setFromEuler(e);
		const k = sc * (0.86 + rand() * 0.28);
		s.set(k, k, k);
		m.compose(p, q, s);
		mesh.setMatrixAt(i, m);
	});
	parent.add(mesh);
}

export function beads(parent: THREE.Object3D, pts: THREE.Vector3[], mat: THREE.Material, r: number): void {
	if (pts.length < 1) return;
	const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), mat, pts.length);
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const s = new THREE.Vector3(r, r, r);
	pts.forEach((p, i) => {
		m.compose(p, q, s);
		mesh.setMatrixAt(i, m);
	});
	parent.add(mesh);
}

export function bandMesh(
	inner: number,
	outer: number,
	height: number,
	mat: THREE.Material,
	open?: { start: number; length: number }
): THREE.Mesh {
	if (open) {
		const pts = [
			new THREE.Vector2(outer, -height / 2),
			new THREE.Vector2(outer, height / 2),
			new THREE.Vector2(inner, height / 2),
			new THREE.Vector2(inner, -height / 2)
		];
		const g = new THREE.LatheGeometry(pts, 84, open.start, open.length);
		g.computeVertexNormals();
		const mesh = new THREE.Mesh(g, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		return mesh;
	}
	const s = new THREE.Shape();
	s.absarc(0, 0, outer, 0, Math.PI * 2, false);
	const hole = new THREE.Path();
	hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
	s.holes.push(hole);
	const g = new THREE.ExtrudeGeometry(s, {
		depth: height,
		bevelEnabled: true,
		bevelThickness: 0.0004,
		bevelSize: 0.0003,
		bevelSegments: 2,
		curveSegments: 72
	});
	g.translate(0, 0, -height / 2);
	g.rotateX(-Math.PI / 2);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/** Fine incised repoussé dotted wave & horizontal border lines around a gold headband. */
function bandRepousse(
	parent: THREE.Group,
	r: number,
	h: number,
	mat: THREE.Material,
	from: number,
	to: number,
	waves = 22
): void {
	const pts: THREE.Vector3[] = [];
	const span = to - from;
	const borderN = Math.max(48, Math.round((Math.abs(span) / (Math.PI * 2)) * 110));
	for (let i = 0; i <= borderN; i++) {
		const a = from + (i / borderN) * span;
		const sx = Math.sin(a) * (r + 0.0005);
		const sz = Math.cos(a) * (r + 0.0005);
		pts.push(new THREE.Vector3(sx, h * 0.42, sz));
		pts.push(new THREE.Vector3(sx, h * 0.32, sz));
		pts.push(new THREE.Vector3(sx, -h * 0.32, sz));
		pts.push(new THREE.Vector3(sx, -h * 0.42, sz));
		// Fine diamond / zigzag wave across the middle zone
		const wavePhase = (i / borderN) * waves * Math.PI * 2;
		const wy = Math.sin(wavePhase) * (h * 0.24);
		pts.push(new THREE.Vector3(sx, wy, sz));
		pts.push(new THREE.Vector3(sx, -wy, sz));
	}
	beads(parent, pts, mat, 0.00068);
}

/** Authentic curved jade comma (곡옥 / gogok): plump perforated head curving cleanly to a tapered tail. */
export function commaGeometry(): THREE.BufferGeometry {
	const n = 22;
	const sides = 10;
	const frames: THREE.Vector3[] = [];
	const radii: number[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		// Top plump head curving down and curling left like a real jade magatama / gogok
		const a = Math.PI * 0.55 - t * Math.PI * 1.18;
		const R = 0.0086;
		frames.push(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R - R * 0.82, Math.sin(t * Math.PI) * 0.0009));
		const headBulge = t < 0.22 ? Math.sin((t / 0.22) * Math.PI * 0.5) : 1;
		radii.push(headBulge * (0.0038 * (1 - t * 0.72) + 0.0007));
	}
	const pos: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= n; i++) {
		const prev = frames[Math.max(0, i - 1)];
		const next = frames[Math.min(n, i + 1)];
		const tan = next.clone().sub(prev).normalize();
		const side = new THREE.Vector3(0, 0, 1).cross(tan);
		if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
		side.normalize();
		const up = tan.clone().cross(side).normalize();
		for (let k = 0; k < sides; k++) {
			const ang = (k / sides) * Math.PI * 2;
			const p = frames[i]
				.clone()
				.addScaledVector(side, Math.cos(ang) * radii[i] * 0.85)
				.addScaledVector(up, Math.sin(ang) * radii[i]);
			pos.push(p.x, p.y, p.z);
		}
	}
	for (let i = 0; i < n; i++) {
		for (let k = 0; k < sides; k++) {
			const a = i * sides + k;
			const b = i * sides + ((k + 1) % sides);
			const c = (i + 1) * sides + k;
			const d = (i + 1) * sides + ((k + 1) % sides);
			idx.push(a, c, b, b, c, d);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

export function commas(
	parent: THREE.Object3D,
	pts: { at: THREE.Vector3; s: number; yaw?: number; flip?: boolean }[],
	mat: THREE.Material,
	seed: number
): void {
	if (!pts.length) return;
	const rand = rng(seed);
	const mesh = new THREE.InstancedMesh(commaGeometry(), mat, pts.length);
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const e = new THREE.Euler(0, 0, 0, 'YXZ');
	const sc = new THREE.Vector3();
	pts.forEach((p, i) => {
		e.set(0.08 + (rand() - 0.5) * 0.14, (p.yaw ?? 0) + (rand() - 0.5) * 0.25, (rand() - 0.5) * 0.22);
		q.setFromEuler(e);
		sc.set(p.flip ? -p.s : p.s, p.s, p.s);
		m.compose(p.at, q, sc);
		mesh.setMatrixAt(i, m);
	});
	parent.add(mesh);
}

/** Broad pointed lotus-bud / peach finial (보주형) seen at every branch tip of the Cheonmachong crown. */
export function budShape(w = 0.0085, h = 0.018): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(0, 0);
	s.bezierCurveTo(w * 0.85, h * 0.06, w * 1.12, h * 0.52, 0, h);
	s.bezierCurveTo(-w * 1.12, h * 0.52, -w * 0.85, h * 0.06, 0, 0);
	return s;
}

export function leafShape(w: number, h: number): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(0, -h * 0.5);
	s.quadraticCurveTo(w, -h * 0.05, 0, h * 0.5);
	s.quadraticCurveTo(-w, -h * 0.05, 0, -h * 0.5);
	return s;
}

/** Open 5-petal lotus/honeysuckle flower shape for Baekje Muryeong diadems. */
function blossomShape(r: number): THREE.Shape {
	const s = new THREE.Shape();
	const petals = 5;
	for (let i = 0; i < petals; i++) {
		const a0 = (i / petals) * Math.PI * 2 - Math.PI / 2;
		const aMid = a0 + Math.PI / petals;
		const a1 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
		const p0: Pt = [Math.cos(a0) * r * 0.34, Math.sin(a0) * r * 0.34];
		const c1: Pt = [Math.cos(a0 + 0.15) * r * 0.92, Math.sin(a0 + 0.15) * r * 0.92];
		const tip: Pt = [Math.cos(aMid) * r, Math.sin(aMid) * r];
		const c2: Pt = [Math.cos(a1 - 0.15) * r * 0.92, Math.sin(a1 - 0.15) * r * 0.92];
		if (i === 0) s.moveTo(p0[0], p0[1]);
		s.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
		s.quadraticCurveTo(c2[0], c2[1], Math.cos(a1) * r * 0.34, Math.sin(a1) * r * 0.34);
	}
	s.closePath();
	return s;
}

/* ================================================================== 1. SILLA GOLD CROWN (Cheonmachong NT 188) */

function chuPoints(tiers = 4): Pt[] {
	const sw = 0.0085;
	const bt = 0.0068;
	const y0 = 0.018;
	const pitch = 0.058;
	const up = 0.029;
	const spreads = [0.032, 0.029, 0.026, 0.023];
	const left: Pt[] = [[-sw, 0]];
	for (let i = 0; i < tiers; i++) {
		const y = y0 + i * pitch;
		const xOut = -(sw + spreads[i]);
		const xIn = xOut + bt;
		left.push([-sw, y], [xOut, y], [xOut, y + up], [xIn, y + up], [xIn, y + bt], [-sw, y + bt]);
	}
	const H = y0 + (tiers - 1) * pitch + bt + 0.016;
	left.push([-sw, H]);
	const right = left
		.slice()
		.reverse()
		.map(([x, y]) => [-x, y] as Pt);
	return [...left, ...right];
}

const BAND_R = 0.095;
const BAND_H = 0.045;

/** Cheonmachong Gold Crown (NT 188): 32.5 cm tall, 3 radial 4-tier 出 uprights, 2 rear antlers, 58 jade gogok, 382 spangles. */
export function sillaCrown(mats: CrownMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-silla';
	// Open sheet-gold band (~318°, narrow overlap/gap at rear φ = π) with fine chased repoussé wave borders.
	g.add(bandMesh(BAND_R - 0.0018, BAND_R, BAND_H, mats.gold, { start: -2.8, length: 5.6 }));
	bandRepousse(g, BAND_R, BAND_H, mats.gold, -2.75, 2.75, 22);

	const y0 = BAND_H / 2 - 0.004;
	const outline = chuPoints(4);
	const treeGeo = sheet(poly(outline), 0.00075);
	const smallBudGeo = sheet(budShape(0.0105, 0.021), 0.0007);
	const apexBudGeo = sheet(budShape(0.0185, 0.035), 0.0008);

	const discs: OrientedPt[] = [];
	const edgeBeads: THREE.Vector3[] = [];
	const jades: { at: THREE.Vector3; s: number; yaw: number; flip?: boolean }[] = [];

	// Three 4-tier 出 uprights: front (0°) and over each ear (±86°), facing RADIALLY outward with gentle 5° chalice flare.
	const trees: Pose[] = [
		{ angle: 0, face: 0, flare: 0.08, y: y0, r: BAND_R - 0.0005 },
		{ angle: 1.5, face: 1.5, flare: 0.09, y: y0, r: BAND_R - 0.0005 },
		{ angle: -1.5, face: -1.5, flare: 0.09, y: y0, r: BAND_R - 0.0005 }
	];
	const spreads = [0.032, 0.029, 0.026, 0.023];
	const pitch = 0.058;
	const stemTop = 0.018 + 3 * pitch + 0.0068 + 0.016;

	for (const pose of trees) {
		const holder = new THREE.Group();
		applyPose(holder, pose);
		const mesh = new THREE.Mesh(treeGeo, mats.gold);
		mesh.castShadow = true;
		holder.add(mesh);

		// Apex peach/lotus bud
		const apex = new THREE.Mesh(apexBudGeo, mats.gold);
		apex.position.set(0, stemTop - 0.002, 0);
		holder.add(apex);

		// Branch-tip lotus buds
		for (let i = 0; i < 4; i++) {
			const tipY = 0.018 + i * pitch + 0.029;
			const tipX = 0.0085 + spreads[i] - 0.0034;
			for (const s of [1, -1]) {
				const bud = new THREE.Mesh(smallBudGeo, mats.gold);
				bud.position.set(s * tipX, tipY - 0.002, 0);
				holder.add(bud);
			}
		}
		g.add(holder);
		holder.updateMatrixWorld(true);
		const M = holder.matrix;

		// Edge repoussé dots & gold spangles along the upright
		for (const [x, y] of outside(outline, 0.0145, 0.0055)) {
			discs.push({ at: localPoint(M, x, y, 0.0032), yaw: pose.face });
		}
		for (const [x, y] of outside(outline, 0.0046, 0.0003)) {
			edgeBeads.push(localPoint(M, x, y, 0.0008));
		}

		// Jade gogok wired DIRECTLY onto the outer gold face of the upright (center stem + branch buds + apex)
		for (let i = 0; i < 4; i++) {
			const by = 0.018 + i * pitch;
			const sc = 1.05 - i * 0.13;
			// Central stem gogok
			jades.push({ at: localPoint(M, 0, by + 0.018, 0.0045), s: sc, yaw: pose.face, flip: i % 2 === 1 });
			// Branch-tip gogok under each lotus bud
			const tipX = 0.0085 + spreads[i] - 0.0034;
			for (const s of [1, -1]) {
				jades.push({
					at: localPoint(M, s * tipX, by + 0.036, 0.0045),
					s: sc * 0.92,
					yaw: pose.face,
					flip: s < 0
				});
				// Spangle flanking each bud
				discs.push({ at: localPoint(M, s * (tipX + 0.007), by + 0.032, 0.003), yaw: pose.face });
			}
		}
		// Apex bud gogok + flanking spangles
		jades.push({ at: localPoint(M, 0, stemTop + 0.022, 0.0048), s: 0.72, yaw: pose.face });
		discs.push({ at: localPoint(M, 0.015, stemTop + 0.012, 0.003), yaw: pose.face });
		discs.push({ at: localPoint(M, -0.015, stemTop + 0.012, 0.003), yaw: pose.face });
	}

	// Two rear antler uprights (±136°), curving smoothly outward & upward with 3 alternating curved tines
	for (const sign of [1, -1] as const) {
		const ant = sillaAntler(sign, mats.gold, smallBudGeo);
		const pose: Pose = { angle: sign * 2.38, face: sign * 2.38, flare: 0.11, y: y0, r: BAND_R - 0.001 };
		applyPose(ant, pose);
		g.add(ant);
		const M = ant.matrix;
		const spine = antlerSpine(sign);
		for (let i = 1; i < spine.length; i++) {
			discs.push({ at: localPoint(M, spine[i][0], spine[i][1], 0.0036), yaw: pose.face });
			discs.push({ at: localPoint(M, spine[i][0] + sign * 0.008, spine[i][1] - 0.004, 0.0036), yaw: pose.face });
			edgeBeads.push(localPoint(M, spine[i][0], spine[i][1], 0.0008));
			if (i % 2 === 1) {
				jades.push({ at: localPoint(M, spine[i][0], spine[i][1] + 0.006, 0.0048), s: 0.85, yaw: pose.face, flip: sign < 0 });
			}
		}
	}

	// Prominent row of large jade gogok wired directly onto the front/side face of the gold headband
	for (let i = 0; i < 11; i++) {
		const a = -1.65 + (i / 10) * 3.3;
		jades.push({
			at: new THREE.Vector3(Math.sin(a) * (BAND_R + 0.0042), 0.006, Math.cos(a) * (BAND_R + 0.0042)),
			s: 1.24 - Math.abs(a) * 0.08,
			yaw: a,
			flip: i % 2 === 0
		});
	}

	// Rim spangles around the lower and upper edge of the band
	for (let i = 0; i < 44; i++) {
		const a = -2.72 + (i / 43) * 5.44;
		discs.push({
			at: new THREE.Vector3(Math.sin(a) * (BAND_R + 0.0036), -BAND_H * 0.44, Math.cos(a) * (BAND_R + 0.0036)),
			yaw: a
		});
		if (i % 2 === 0) {
			discs.push({
				at: new THREE.Vector3(Math.sin(a) * (BAND_R + 0.0036), BAND_H * 0.25, Math.cos(a) * (BAND_R + 0.0036)),
				yaw: a
			});
		}
	}
	beads(g, edgeBeads, mats.gold, 0.0007);

	hang(g, discs.slice(0, 382), mats.gold, 0.0036, 188);
	commas(g, jades.slice(0, 58), mats.jade, 58);

	for (const s of [1, -1] as const) sillaPendant(g, mats, s);
	return g;
}

function antlerSpine(sign: number): Pt[] {
	return [
		[0, 0],
		[sign * 0.012, 0.048],
		[sign * 0.028, 0.098],
		[sign * 0.045, 0.148],
		[sign * 0.058, 0.194],
		[sign * 0.064, 0.232]
	];
}

function sillaAntler(sign: number, mat: THREE.Material, budGeo: THREE.BufferGeometry): THREE.Group {
	const group = new THREE.Group();
	const spine = antlerSpine(sign);
	const beam = new THREE.Mesh(
		sheet(
			ribbon(spine, (t) => 0.0062 - t * 0.0018),
			0.0007
		),
		mat
	);
	beam.castShadow = true;
	group.add(beam);

	const tines: [number, number, number][] = [
		[1, 0.046, sign * 0.95],
		[2, 0.05, -sign * 0.85],
		[3, 0.042, sign * 0.88]
	];
	for (const [i, len, ang] of tines) {
		const [x, y] = spine[i];
		const mid: Pt = [x + Math.sin(ang) * len * 0.56, y + Math.cos(ang) * len * 0.36];
		const tip: Pt = [x + Math.sin(ang) * len, y + Math.cos(ang) * len * 0.82];
		const tine = new THREE.Mesh(
			sheet(
				ribbon(quadPts(spine[i], mid, tip, 8), (t) => 0.0044 - t * 0.0014),
				0.0006
			),
			mat
		);
		tine.castShadow = true;
		group.add(tine);
		const bud = new THREE.Mesh(budGeo, mat);
		bud.position.set(tip[0], tip[1] - 0.002, 0);
		bud.scale.setScalar(0.88);
		group.add(bud);
	}
	const end = spine[spine.length - 1];
	const tipBud = new THREE.Mesh(budGeo, mat);
	tipBud.position.set(end[0], end[1] - 0.002, 0);
	tipBud.scale.setScalar(1.08);
	group.add(tipBud);
	return group;
}

/** 3D hollow pen-nib leaf finial (관옥/금제 잎드리개) for Silla temple pendants. */
function penNibLeaf(w: number, h: number, mat: THREE.Material): THREE.Group {
	const grp = new THREE.Group();
	const half = new THREE.Shape();
	half.moveTo(0, h * 0.5);
	half.bezierCurveTo(w, h * 0.34, w * 0.85, -h * 0.12, 0, -h * 0.5);
	half.lineTo(0, h * 0.5);
	const halfGeo = sheet(half, 0.00055, 10);
	for (const side of [1, -1]) {
		const wing = new THREE.Mesh(halfGeo, mat);
		wing.scale.x = side;
		wing.rotation.y = side * 0.28;
		grp.add(wing);
	}
	return grp;
}

/** Temple pendant (수하식): hollow gold ring, openwork sphere medallion, lush leaf-chains & hollow pen-nib drops. */
function sillaPendant(parent: THREE.Group, mats: CrownMats, side: number): void {
	const pose: Pose = { angle: side * 1.18, face: side * 0.42, y: -BAND_H / 2, r: BAND_R + 0.002 };
	const root = new THREE.Group();
	applyPose(root, pose);
	const z = 0.005;

	// Thick hollow suspension ring (태환)
	const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0028, 10, 22), mats.gold);
	ring.position.set(0, -0.011, z);
	root.add(ring);

	// Openwork spherical filigree medallion below the ring
	const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.011, 1), mats.gold);
	sphere.position.set(0, -0.029, z);
	root.add(sphere);
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2;
		const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0009, 6, 12), mats.gold);
		r2.position.set(Math.cos(a) * 0.0095, -0.029 + Math.sin(a) * 0.0095, z + 0.004);
		root.add(r2);
	}

	const heartLeaf = sheet(leafShape(0.0052, 0.012), 0.0004);
	// 1) Long main cascading strand
	let y = -0.044;
	for (let i = 0; i < 20; i++) {
		for (const k of [-1, 0, 1]) {
			const leaf = new THREE.Mesh(heartLeaf, mats.gold);
			leaf.position.set(k * 0.0048, y, z + (k === 0 ? 0.003 : -0.001));
			leaf.rotation.y = k * 0.45 + (i % 2 ? 0.25 : -0.25);
			leaf.rotation.z = k * 0.22;
			root.add(leaf);
		}
		y -= 0.0102;
	}
	const mainNib = penNibLeaf(0.0125, 0.046, mats.gold);
	mainNib.position.set(0, y - 0.019, z);
	root.add(mainNib);

	// 2) Medium outer branching strand
	let y2 = -0.046;
	for (let i = 0; i < 11; i++) {
		const leaf = new THREE.Mesh(heartLeaf, mats.gold);
		leaf.scale.setScalar(0.84);
		leaf.position.set(side * 0.013, y2, z + 0.001);
		leaf.rotation.y = (i % 2 ? 0.5 : -0.5);
		root.add(leaf);
		y2 -= 0.0095;
	}
	const midNib = penNibLeaf(0.0095, 0.034, mats.gold);
	midNib.position.set(side * 0.013, y2 - 0.014, z + 0.001);
	root.add(midNib);

	// 3) Shorter inner drop strand
	let y3 = -0.046;
	for (let i = 0; i < 6; i++) {
		const leaf = new THREE.Mesh(heartLeaf, mats.gold);
		leaf.scale.setScalar(0.75);
		leaf.position.set(-side * 0.011, y3, z + 0.002);
		root.add(leaf);
		y3 -= 0.009;
	}
	const shortNib = penNibLeaf(0.0075, 0.025, mats.gold);
	shortNib.position.set(-side * 0.011, y3 - 0.011, z + 0.002);
	root.add(shortNib);

	parent.add(root);
}

/* ================================================================== 2. BAEKJE FLAME CROWN (King Muryeong NT 154) */

/**
 * One King Muryeong openwork gold honeysuckle-flame diadem (30.7 × 14.0 cm).
 * `frontSign` (+1 or -1) specifies which local X direction points toward the FRONT (+Z) of the cap,
 * so the asymmetrical long drooping floral tendril always hangs gracefully forward over the brow cuff!
 */
function muryeongDiadem(frontSign: 1 | -1, mats: CrownMats, seed: number): THREE.Group {
	const grp = new THREE.Group();
	const discs: OrientedPt[] = [];
	const fs = frontSign;
	const bs = -frontSign;

	const addStrand = (pts: Pt[], w0: number, w1: number, depth = 0.00095) => {
		const mesh = new THREE.Mesh(
			sheet(
				ribbon(pts, (t) => w0 + (w1 - w0) * t),
				depth,
				8
			),
			mats.gold
		);
		mesh.castShadow = true;
		grp.add(mesh);
	};

	const addBlossom = (x: number, y: number, r: number, rot = 0) => {
		const mesh = new THREE.Mesh(sheet(blossomShape(r), 0.00085, 8), mats.gold);
		mesh.position.set(x, y, 0.0003);
		mesh.rotation.z = rot;
		mesh.castShadow = true;
		grp.add(mesh);
		// Central spangle + flanking spangles on the blossom
		discs.push({ at: new THREE.Vector3(x, y, 0.0028), s: 0.92 });
		discs.push({ at: new THREE.Vector3(x + r * 0.55, y + r * 0.25, 0.0026), s: 0.78 });
		discs.push({ at: new THREE.Vector3(x - r * 0.52, y - r * 0.2, 0.0026), s: 0.78 });
	};

	// Flat rectangular tang tucked behind the black silk headband cuff
	const tang = new THREE.Mesh(
		sheet(
			poly([
				[-0.0085, -0.028],
				[0.0085, -0.028],
				[0.01, 0.018],
				[-0.01, 0.018]
			]),
			0.0012
		),
		mats.gold
	);
	grp.add(tang);

	// Sweeping OUTER FLAME-TINES curving dramatically up BOTH flanks (the iconic winged flame silhouette of NT 154)
	for (const side of [fs, bs]) {
		const isFront = side === fs;
		const k = isFront ? 1.04 : 0.96;
		// Outer-most long razor flame tine
		addStrand(
			cubicPts(
				[side * 0.008, 0.012],
				[side * 0.068 * k, 0.026],
				[side * 0.078 * k, 0.108],
				[side * 0.064 * k, 0.168],
				14
			),
			0.0046,
			0.0005
		);
		// Second tall inner-flank flame tine rising higher
		addStrand(
			cubicPts(
				[side * 0.008, 0.016],
				[side * 0.06 * k, 0.044],
				[side * 0.064 * k, 0.132],
				[side * 0.046 * k, 0.212],
				14
			),
			0.0048,
			0.0005
		);
		// Third tall upper-flank flame tine hugging the upper blossom crown
		addStrand(
			cubicPts(
				[side * 0.006, 0.026],
				[side * 0.048 * k, 0.072],
				[side * 0.048 * k, 0.168],
				[side * 0.028 * k, 0.242],
				14
			),
			0.0042,
			0.0005
		);
		// Lower inner crescent scroll tying the flame flanks to the floral heart
		addStrand(
			cubicPts(
				[side * 0.012, 0.024],
				[side * 0.044 * k, 0.056],
				[side * 0.036 * k, 0.098],
				[side * 0.016 * k, 0.118],
				10
			),
			0.0036,
			0.0012
		);
		// Mid-tier floral leaf scroll arching outward
		addStrand(
			cubicPts(
				[side * 0.006, 0.088],
				[side * 0.036 * k, 0.118],
				[side * 0.038 * k, 0.156],
				[side * 0.018 * k, 0.186],
				10
			),
			0.0034,
			0.001
		);
	}

	// Graceful S-curved central vine stem rising to the flaming spire (30.7 cm)
	const centralStem = cubicPts([0, 0.01], [fs * 0.012, 0.095], [bs * 0.01, 0.195], [fs * 0.003, 0.305], 18);
	addStrand(centralStem, 0.0052, 0.0006, 0.001);

	// Upper triple-pronged flame crown at the spire
	for (const side of [fs, bs]) {
		addStrand(
			quadPts([side * 0.004, 0.218], [side * 0.025, 0.252], [side * 0.016, 0.286], 10),
			0.0032,
			0.0005
		);
	}

	// Openwork 5-petal honeysuckle/lotus blossoms stacked richly through the heart of the flame
	const blossoms: [number, number, number, number][] = [
		[fs * 0.038, 0.068, 0.0165, 0.2],
		[bs * 0.034, 0.078, 0.0155, -0.3],
		[fs * 0.026, 0.125, 0.0175, 0.4],
		[bs * 0.024, 0.132, 0.017, -0.15],
		[fs * 0.016, 0.174, 0.016, 0.3],
		[bs * 0.014, 0.182, 0.015, -0.4],
		[0, 0.224, 0.0175, 0.1],
		[fs * 0.016, 0.254, 0.0125, 0.25],
		[bs * 0.014, 0.26, 0.012, -0.25],
		[fs * 0.002, 0.278, 0.013, 0]
	];
	for (const [bx, by, br, rot] of blossoms) addBlossom(bx, by, br, rot);

	// ASYMMETRICAL LOWER BRANCHES (key NT 154 archaeological signature!)
	// 1) Front drooping floral tendril hanging gracefully DOWN over the black silk headband cuff
	const frontDrop = cubicPts(
		[fs * 0.008, 0.014],
		[fs * 0.034, 0.004],
		[fs * 0.044, -0.026],
		[fs * 0.036, -0.062],
		12
	);
	addStrand(frontDrop, 0.0042, 0.00055);
	addBlossom(fs * 0.039, -0.034, 0.0135, 0.3);
	addBlossom(fs * 0.026, -0.004, 0.01, -0.2);

	// 2) Rear shorter outward floral sprig angling backward-down
	const rearSprig = quadPts([bs * 0.008, 0.014], [bs * 0.036, 0.002], [bs * 0.056, -0.028], 10);
	addStrand(rearSprig, 0.0038, 0.00055);
	addBlossom(bs * 0.04, -0.011, 0.013, -0.3);

	// Scatter remaining spangles along the vine stems & flame ribs up to ~127 per sheet
	const rand = rng(seed);
	for (let i = 0; i < 95; i++) {
		const y = 0.025 + rand() * 0.245;
		const maxW = 0.052 * Math.sin(Math.min(1, y / 0.28) * Math.PI * 0.85) + 0.008;
		const x = (rand() - 0.5) * 2 * maxW;
		const zSide = i % 3 === 0 ? -0.0026 : 0.0028;
		discs.push({ at: new THREE.Vector3(x, y, zSide), s: 0.72 + rand() * 0.32 });
	}
	hang(grp, discs.slice(0, 127), mats.gold, 0.0025, seed);

	return grp;
}

/** Baekje King's Crown: tall black velvet dome cap (오라관) with King Muryeong's twin gold flame diadems on the LEFT & RIGHT sides. */
export function baekjeCrown(mats: CrownMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje';

	// Tall, full black silk cap (오라관): the cap is the crown's body, so it stands 22 cm over a 23 cm
	// brow and the gold flames read against it instead of dwarfing it
	const capProfile = [
		new THREE.Vector2(0.106, 0),
		new THREE.Vector2(0.114, 0.034),
		new THREE.Vector2(0.116, 0.086),
		new THREE.Vector2(0.11, 0.134),
		new THREE.Vector2(0.09, 0.176),
		new THREE.Vector2(0.056, 0.206),
		new THREE.Vector2(0.023, 0.218),
		new THREE.Vector2(0, 0.22)
	];
	const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 72), mats.velvet);
	capMesh.castShadow = true;
	capMesh.receiveShadow = true;
	g.add(capMesh);

	// Distinct folded black silk lower cuff around the brow (~4.6 cm tall) with subtle seam lip
	const cuffProfile = [
		new THREE.Vector2(0.117, 0),
		new THREE.Vector2(0.121, 0.022),
		new THREE.Vector2(0.12, 0.043),
		new THREE.Vector2(0.114, 0.048),
		new THREE.Vector2(0.113, 0.041)
	];
	const cuffMesh = new THREE.Mesh(new THREE.LatheGeometry(cuffProfile, 72), mats.silk);
	cuffMesh.castShadow = true;
	cuffMesh.receiveShadow = true;
	g.add(cuffMesh);

	// Twin Muryeong gold flame ornaments (30.7 cm & 29.2 cm), mounted TANGENT to the LEFT and RIGHT sides of the cap!
	// Right side (+X): rotation.y = +π/2 => local +Z faces +X (outward right), local -X faces +Z (front) => frontSign = -1.
	// Left side  (-X): rotation.y = -π/2 => local +Z faces -X (outward left),  local +X faces +Z (front) => frontSign = +1.
	const wings: { s: 1 | -1; scale: number; frontSign: 1 | -1 }[] = [
		{ s: 1, scale: 1.0, frontSign: -1 },
		{ s: -1, scale: 29.2 / 30.7, frontSign: 1 }
	];
	for (const wing of wings) {
		const flame = muryeongDiadem(wing.frontSign, mats, 154 + wing.s * 7);
		flame.scale.setScalar(wing.scale);
		flame.rotation.order = 'YXZ';
		flame.position.set(wing.s * 0.119, 0.046, 0.002);
		// Tangent to the left/right sides of the cap, flaring gracefully outward (local +Y leans toward local +Z = outward)
		flame.rotation.y = wing.s * (Math.PI * 0.5 - 0.06);
		flame.rotation.x = 0.095;
		g.add(flame);
	}
	return g;
}

/* ================================================================== 3. GOGURYEO FLAME CROWN (`ref_crown_goguryeo.png`) */

/** One airy openwork flame-palmette upright for the Goguryeo crown: central flame spear + 3 pairs of upward-curling flame prongs. */
function goguryeoFlameUpright(h: number, mat: THREE.Material): { group: THREE.Group; spangles: Pt[] } {
	const grp = new THREE.Group();
	const spangles: Pt[] = [];

	const addRib = (pts: Pt[], w0: number, w1: number) => {
		const mesh = new THREE.Mesh(
			sheet(
				ribbon(pts, (t) => w0 + (w1 - w0) * t),
				0.00065,
				8
			),
			mat
		);
		mesh.castShadow = true;
		grp.add(mesh);
	};

	// Undulating central flame spear
	addRib(
		cubicPts([0, 0], [0.003, h * 0.33], [-0.003, h * 0.68], [0, h], 14),
		0.0044,
		0.0007
	);
	// Lotus bud tip at apex
	const tipBud = new THREE.Mesh(sheet(budShape(0.0065, 0.015), 0.0006), mat);
	tipBud.position.set(0, h - 0.004, 0);
	grp.add(tipBud);

	// 3 pairs of symmetrical upward-sweeping crescent flame prongs
	const tiers: [number, number, number][] = [
		[h * 0.12, 0.032, h * 0.52],
		[h * 0.34, 0.027, h * 0.76],
		[h * 0.58, 0.019, h * 0.94]
	];
	for (const [yStart, spread, yTip] of tiers) {
		for (const s of [1, -1]) {
			const pts = cubicPts(
				[s * 0.003, yStart],
				[s * spread * 1.08, yStart + (yTip - yStart) * 0.25],
				[s * spread * 1.15, yStart + (yTip - yStart) * 0.68],
				[s * spread * 0.78, yTip],
				12
			);
			addRib(pts, 0.0036, 0.0006);
			// Inner curling lotus tendril inside each flame crescent
			const inner = quadPts(
				[s * spread * 0.62, yStart + (yTip - yStart) * 0.34],
				[s * spread * 0.28, yStart + (yTip - yStart) * 0.52],
				[s * spread * 0.45, yStart + (yTip - yStart) * 0.68],
				8
			);
			addRib(inner, 0.0024, 0.0007);
			// Spangles hanging in the open bays of each flame tier
			spangles.push([s * spread * 0.68, yStart + (yTip - yStart) * 0.45]);
			spangles.push([s * spread * 0.92, yTip - 0.008]);
			spangles.push([s * spread * 0.32, yStart + (yTip - yStart) * 0.22]);
		}
	}
	spangles.push([0, h * 0.28], [0, h * 0.54], [0, h * 0.78]);
	return { group: grp, spangles };
}

/** Goguryeo Flame Crown (`ref_crown_goguryeo.png`): wide repoussé gold band + 7 airy openwork flame-palmette uprights + rich spangles. */
export function goguryeoCrown(mats: CrownMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-goguryeo';
	const r = 0.096;
	const h = 0.044;

	g.add(bandMesh(r - 0.0022, r, h, mats.gold));
	bandRepousse(g, r, h, mats.gold, -Math.PI, Math.PI, 26);

	const discs: OrientedPt[] = [];
	const count = 7;
	for (let i = 0; i < count; i++) {
		const a = (i / count) * Math.PI * 2;
		// Front upright tallest (~14.8 cm above band), gently tapering toward the back
		const frontness = 0.5 + 0.5 * Math.cos(a);
		const tall = 0.118 + 0.032 * frontness;
		const { group: upright, spangles } = goguryeoFlameUpright(tall, mats.gold);
		const pose: Pose = { angle: a, face: a, flare: 0.075, y: h / 2 - 0.004, r: r - 0.0005 };
		applyPose(upright, pose);
		g.add(upright);
		const M = upright.matrix;
		for (const [sx, sy] of spangles) {
			discs.push({ at: localPoint(M, sx, sy, 0.0036), yaw: a, s: 1.0 });
		}
	}

	// Spangles suspended around both upper & lower borders of the wide headband
	for (let i = 0; i < 36; i++) {
		const a = (i / 36) * Math.PI * 2;
		discs.push({
			at: new THREE.Vector3(Math.sin(a) * (r + 0.0035), -h * 0.44, Math.cos(a) * (r + 0.0035)),
			yaw: a,
			s: 1.05
		});
		if (i % 2 === 0) {
			discs.push({
				at: new THREE.Vector3(Math.sin(a) * (r + 0.0035), h * 0.14, Math.cos(a) * (r + 0.0035)),
				yaw: a,
				s: 0.95
			});
		}
	}
	hang(g, discs, mats.gold, 0.0042, 37);
	return g;
}

/* ================================================================== 4. GAYA GOLD CROWN (Daegaya NT 138, `ref_crown_gaya.png`) */

/** Bold, sculptural double-tiered baroque fleur-de-lis (초화형) upright from Daegaya National Treasure 138. */
function gayaFleurShape(): THREE.Shape {
	const s = new THREE.Shape();
	// Right half rising from trapezoidal base tab -> lower outward scroll -> pinched waist -> grand upper scroll -> plump pointed lotus-jewel crest
	s.moveTo(0, 0);
	s.lineTo(0.017, 0);
	s.lineTo(0.015, 0.016);
	// Lower outward-curling baroque scroll arm
	s.bezierCurveTo(0.028, 0.016, 0.036, 0.028, 0.031, 0.041);
	s.bezierCurveTo(0.027, 0.048, 0.019, 0.044, 0.021, 0.037);
	s.bezierCurveTo(0.022, 0.033, 0.016, 0.031, 0.012, 0.035);
	// Pinched waist between lower & upper scrolls
	s.quadraticCurveTo(0.009, 0.044, 0.011, 0.052);
	// Grand upper downward-curling baroque volute
	s.bezierCurveTo(0.03, 0.05, 0.043, 0.068, 0.036, 0.086);
	s.bezierCurveTo(0.031, 0.097, 0.018, 0.096, 0.019, 0.084);
	s.bezierCurveTo(0.02, 0.077, 0.014, 0.075, 0.011, 0.081);
	// Plump pointed lotus-bud / jewel crest at apex
	s.bezierCurveTo(0.024, 0.092, 0.023, 0.114, 0, 0.132);
	// Symmetrical left half descending back to origin
	s.bezierCurveTo(-0.023, 0.114, -0.024, 0.092, -0.011, 0.081);
	s.bezierCurveTo(-0.014, 0.075, -0.02, 0.077, -0.019, 0.084);
	s.bezierCurveTo(-0.018, 0.096, -0.031, 0.097, -0.036, 0.086);
	s.bezierCurveTo(-0.043, 0.068, -0.03, 0.05, -0.011, 0.052);
	s.quadraticCurveTo(-0.009, 0.044, -0.012, 0.035);
	s.bezierCurveTo(-0.016, 0.031, -0.022, 0.033, -0.021, 0.037);
	s.bezierCurveTo(-0.019, 0.044, -0.027, 0.048, -0.031, 0.041);
	s.bezierCurveTo(-0.036, 0.028, -0.028, 0.016, -0.015, 0.016);
	s.lineTo(-0.017, 0);
	s.closePath();
	return s;
}

/** Gaya Gold Crown (Daegaya NT 138, `ref_crown_gaya.png`): 4 bold baroque fleur-de-lis uprights + dotted band + plump jade gogok. */
export function gayaCrown(mats: CrownMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gaya';
	const r = 0.101;
	const h = 0.039;

	g.add(bandMesh(r - 0.0022, r, h, mats.gold));
	bandRepousse(g, r, h, mats.gold, -Math.PI, Math.PI, 24);

	const fleurShape = gayaFleurShape();
	const fleurGeo = sheet(fleurShape, 0.00085, 16);
	const fleurPts = fleurShape.getSpacedPoints(72).map((p): Pt => [p.x, p.y]);
	const edgeBeads: THREE.Vector3[] = [];
	const discs: OrientedPt[] = [];

	// 4 broad sculptural uprights at front-left, front-right, and left/right sides (matching `ref_crown_gaya.png`)
	const angles = [-1.72, -0.58, 0.58, 1.72];
	for (const a of angles) {
		const mesh = new THREE.Mesh(fleurGeo, mats.gold);
		mesh.castShadow = true;
		const pose: Pose = { angle: a, face: a, flare: 0.085, y: h / 2 - 0.003, r: r - 0.0005 };
		applyPose(mesh, pose);
		g.add(mesh);
		const M = mesh.matrix;
		// Dotted repoussé outline + central chased rib dots on each baroque upright
		for (let i = 0; i < fleurPts.length; i += 2) {
			edgeBeads.push(localPoint(M, fleurPts[i][0] * 0.9, fleurPts[i][1] * 0.96 + 0.002, 0.0009));
		}
		for (let k = 0; k < 10; k++) {
			edgeBeads.push(localPoint(M, 0, 0.012 + k * 0.0115, 0.001));
		}
		// Dangling gold spangles beneath the scroll volutes
		for (const s of [1, -1]) {
			discs.push({ at: localPoint(M, s * 0.031, 0.025, 0.0032), yaw: a, s: 0.95 });
			discs.push({ at: localPoint(M, s * 0.035, 0.064, 0.0032), yaw: a, s: 0.95 });
			discs.push({ at: localPoint(M, s * 0.018, 0.104, 0.0032), yaw: a, s: 0.9 });
		}
	}

	// Large luminous green & celadon-white jade gogok wired directly onto the face of the gold band
	const greenJades: { at: THREE.Vector3; s: number; yaw: number; flip?: boolean }[] = [];
	const paleJades: { at: THREE.Vector3; s: number; yaw: number; flip?: boolean }[] = [];
	const jadeAngles = [-2.25, -1.55, -0.82, 0, 0.82, 1.55, 2.25];
	jadeAngles.forEach((a, i) => {
		const item = {
			at: new THREE.Vector3(Math.sin(a) * (r + 0.0046), 0.006, Math.cos(a) * (r + 0.0046)),
			s: i === 3 ? 1.52 : 1.38,
			yaw: a,
			flip: i % 2 === 1
		};
		if (i % 2 === 1) greenJades.push(item);
		else paleJades.push(item);
	});

	// Dangling gold spangles around the upper & lower edges of the headband
	for (let i = 0; i < 36; i++) {
		const a = (i / 36) * Math.PI * 2;
		discs.push({
			at: new THREE.Vector3(Math.sin(a) * (r + 0.0032), -h * 0.44, Math.cos(a) * (r + 0.0032)),
			yaw: a,
			s: 0.88
		});
		if (i % 2 === 0) {
			discs.push({
				at: new THREE.Vector3(Math.sin(a) * (r + 0.0032), h * 0.24, Math.cos(a) * (r + 0.0032)),
				yaw: a,
				s: 0.84
			});
		}
	}

	beads(g, edgeBeads, mats.gold, 0.00072);
	hang(g, discs, mats.gold, 0.0038, 138);
	commas(g, greenJades, mats.jadeGreen, 14);
	commas(g, paleJades, mats.jade, 15);
	return g;
}
