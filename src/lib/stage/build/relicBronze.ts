import * as THREE from 'three';
import { rng } from './geo';
import { budShape, cubicPts, ribbon, sheet, type Pt } from './crownModels';
import type { RelicMats } from './relicModels';
import { dragonHead } from './relicArms';
import { chased, planarUV, relief, taperedTube } from './relicSurface';

/**
 * Cast bronze and fired clay at true size (metres): the Old Joseon mirror and rattle, the Baekje
 * gilt-bronze incense burner, and two Gaya stoneware cups.
 */

/* ------------------------------------------------------------------ Old Joseon */

/** Fill a triangle with fine parallel lines running along its first edge. */
function hatch(g: CanvasRenderingContext2D, a: Pt, b: Pt, c: Pt, pitch: number): void {
	g.save();
	g.beginPath();
	g.moveTo(a[0], a[1]);
	g.lineTo(b[0], b[1]);
	g.lineTo(c[0], c[1]);
	g.closePath();
	g.clip();
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy) || 1;
	const nx = -dy / len;
	const ny = dx / len;
	const reach = Math.abs((c[0] - a[0]) * nx + (c[1] - a[1]) * ny);
	const sign = (c[0] - a[0]) * nx + (c[1] - a[1]) * ny > 0 ? 1 : -1;
	for (let d = 0; d <= reach; d += pitch) {
		g.beginPath();
		g.moveTo(a[0] + nx * d * sign - (dx / len) * len, a[1] + ny * d * sign - (dy / len) * len);
		g.lineTo(b[0] + nx * d * sign + (dx / len) * len, b[1] + ny * d * sign + (dy / len) * len);
		g.stroke();
	}
	g.restore();
}

/**
 * Fine-lined bronze mirror (정문경 / 다뉴세문경, National Treasure 141, Soongsil University, 21.2 cm).
 * The back is cast with some thirteen thousand lines a third of a millimetre apart: three ring zones of
 * triangles, each hatched against its neighbour, eight pairs of concentric circles in the outer zone,
 * a half-round rim, and two knobs set off-centre for a cord. Shown back outward, facing +Z.
 */
export function fineLineMirror(mats: RelicMats): THREE.Group {
	const cast = mats.patina === mats.bronze;
	const g = new THREE.Group();
	g.name = 'crown-mirror';
	const R = 0.106;
	const S = 2048;
	const lines = (c: CanvasRenderingContext2D, ink: string) => {
			const px = (m: number) => (m / (2 * R)) * S;
			const at = (rad: number, a: number): Pt => [S / 2 + Math.cos(a) * px(rad), S / 2 + Math.sin(a) * px(rad)];
			c.strokeStyle = ink;
			c.lineWidth = 1.5;
			const zones: [number, number, number][] = [
				[0.008, 0.034, 12],
				[0.037, 0.064, 24],
				[0.067, 0.093, 36]
			];
			for (const [r0, r1, n] of zones) {
				for (let i = 0; i < n; i++) {
					const a0 = (i / n) * Math.PI * 2;
					const a1 = ((i + 1) / n) * Math.PI * 2;
					const am = (a0 + a1) / 2;
					// one triangle standing on the inner ring, two hanging from the outer, each hatched its own way
					hatch(c, at(r0, a0), at(r0, a1), at(r1, am), 3.2);
					hatch(c, at(r1, am), at(r1, a0), at(r0, a0), 3.2);
					hatch(c, at(r1, a1), at(r1, am), at(r0, a1), 3.2);
				}
				for (const rr of [r0 - 0.0012, r0, r1, r1 + 0.0012]) {
					c.beginPath();
					c.arc(S / 2, S / 2, px(rr), 0, Math.PI * 2);
					c.stroke();
				}
			}
			// eight pairs of concentric circles in the outer zone, cut over the hatching
			for (let k = 0; k < 4; k++) {
				for (const off of [-0.12, 0.12]) {
					const [x, y] = at(0.08, (k / 4) * Math.PI * 2 + Math.PI / 4 + off);
					c.fillStyle = ink === '#f6f6f6' ? '#808080' : '#33463c';
					c.beginPath();
					c.arc(x, y, px(0.0092), 0, Math.PI * 2);
					c.fill();
					for (let ring = 1; ring <= 9; ring++) {
						c.beginPath();
						c.arc(x, y, px(0.001 * ring), 0, Math.PI * 2);
						c.stroke();
					}
				}
			}
	};
	const r = relief(mats.kit, S, S, {
		strength: 2.4,
		height: (c) => lines(c, '#f6f6f6'),
		// as found: an even dark patina with the raised lines rubbed bright, so the pattern reads from across the hall.
		// as cast (the hall hands the builder bright bronze for its patina): pale tin bronze, the cut lines in shadow
		color: (c) => {
			const rand = rng(141);
			c.fillStyle = cast ? '#d9c08a' : '#33463c';
			c.fillRect(0, 0, S, S);
			for (let i = 0; i < 420; i++) {
				if (cast) c.fillStyle = rand() < 0.5 ? `rgba(255, 240, 200, ${0.03 + rand() * 0.05})` : `rgba(120, 90, 40, ${0.03 + rand() * 0.05})`;
				else c.fillStyle = rand() < 0.5 ? `rgba(70, 128, 104, ${0.05 + rand() * 0.1})` : `rgba(22, 28, 24, ${0.06 + rand() * 0.12})`;
				c.beginPath();
				c.arc(rand() * S, rand() * S, 12 + rand() * 90, 0, Math.PI * 2);
				c.fill();
			}
			lines(c, cast ? 'rgba(255, 246, 214, 0.75)' : 'rgba(176, 196, 150, 0.8)');
		}
	});
	const back = chased(mats.patina, r, 0.75);
	back.roughness = cast ? 0.3 : 0.5;
	back.metalness = cast ? 0.9 : 0.75;

	// the disc: a thin plate with a half-round rim standing 5 mm off the patterned back
	const profile: THREE.Vector2[] = [new THREE.Vector2(0, 0.0034), new THREE.Vector2(0.094, 0.0034)];
	for (let i = 0; i <= 10; i++) {
		const a = Math.PI - (i / 10) * Math.PI;
		profile.push(new THREE.Vector2(0.1 + Math.cos(a) * 0.006, 0.0034 + Math.sin(a) * 0.0052));
	}
	profile.push(new THREE.Vector2(0.106, 0), new THREE.Vector2(0.1045, -0.0012));
	const disc = new THREE.LatheGeometry(profile, 128);
	disc.rotateX(Math.PI / 2);
	planarUV(disc, [-R, -R, R, R]);
	const plate = new THREE.Mesh(disc, back);
	plate.castShadow = true;
	g.add(plate);
	// the face: tin-rich bronze, once polished to a mirror, gently convex
	const face = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 8, 0, Math.PI * 2, 0, Math.asin(0.1045 / 0.9)), mats.bronze);
	face.rotation.x = -Math.PI / 2;
	face.position.z = 0.9 * Math.cos(Math.asin(0.1045 / 0.9)) - 0.0012;
	g.add(face);
	// two bridge knobs above the centre; the cord ran through both
	for (const s of [1, -1]) {
		const knob = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0024, 10, 20, Math.PI), mats.patina);
		knob.rotation.set(Math.PI / 2, 0, Math.PI / 2);
		knob.position.set(s * 0.013, 0.02, 0.0034);
		knob.castShadow = true;
		g.add(knob);
	}
	return g;
}

/**
 * Eight-branched bronze bell (팔주령, as National Treasure 143 from Daegok-ri, Hwasun; 12.3 cm across).
 * An eight-pointed plate with hollowed sides, its face cast with a sunburst of short hatched rays inside
 * dotted borders, and a slit bell holding a bronze pellet at every point. A loop on the back took the
 * shaman's cord. Faces +Z.
 */
export function octagonalBell(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-paljuryeong';
	const R = 0.049;
	const star = new THREE.Shape();
	const outline: Pt[] = [];
	for (let i = 0; i < 8; i++) {
		const a0 = (i / 8) * Math.PI * 2;
		const am = ((i + 0.5) / 8) * Math.PI * 2;
		const a1 = ((i + 1) / 8) * Math.PI * 2;
		if (i === 0) star.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
		star.quadraticCurveTo(Math.cos(am) * R * 0.6, Math.sin(am) * R * 0.6, Math.cos(a1) * R, Math.sin(a1) * R);
		outline.push([Math.cos(a0) * R, Math.sin(a0) * R]);
	}
	const S = 1024;
	const SPAN = 0.104;
	const r = relief(mats.kit, S, S, {
		strength: 2.6,
		height: (c) => {
			const px = (m: number) => (m / SPAN) * S;
			c.strokeStyle = '#f4f4f4';
			c.fillStyle = '#f4f4f4';
			c.lineWidth = 2.2;
			// the sun: a boss in rings, then two rows of short slanting rays
			for (const rr of [0.0045, 0.0075, 0.0165, 0.0185, 0.0285, 0.0305]) {
				c.beginPath();
				c.arc(S / 2, S / 2, px(rr), 0, Math.PI * 2);
				c.stroke();
			}
			for (const [r0, r1, n, slant] of [
				[0.0082, 0.0158, 44, 0.16],
				[0.0192, 0.0278, 72, -0.12]
			] as const) {
				for (let i = 0; i < n; i++) {
					const a = (i / n) * Math.PI * 2;
					c.beginPath();
					c.moveTo(S / 2 + Math.cos(a) * px(r0), S / 2 + Math.sin(a) * px(r0));
					c.lineTo(S / 2 + Math.cos(a + slant) * px(r1), S / 2 + Math.sin(a + slant) * px(r1));
					c.stroke();
				}
			}
			// a hatched spoke out to each point, between dotted lines that follow the hollowed sides
			for (let i = 0; i < 8; i++) {
				const a = (i / 8) * Math.PI * 2;
				for (let k = 0; k < 9; k++) {
					const rad = 0.032 + k * 0.0016;
					const half = 0.0038 * (1 - k / 11);
					c.beginPath();
					c.moveTo(S / 2 + Math.cos(a) * px(rad) - Math.sin(a) * px(half), S / 2 + Math.sin(a) * px(rad) + Math.cos(a) * px(half));
					c.lineTo(S / 2 + Math.cos(a) * px(rad) + Math.sin(a) * px(half), S / 2 + Math.sin(a) * px(rad) - Math.cos(a) * px(half));
					c.stroke();
				}
				const am = ((i + 0.5) / 8) * Math.PI * 2;
				for (let k = -7; k <= 7; k++) {
					const t = (k + 7) / 14;
					// along the quadratic edge, inset 2 mm
					const u = 1 - t;
					const a1 = ((i + 1) / 8) * Math.PI * 2;
					const x = u * u * Math.cos(a) * R + 2 * u * t * Math.cos(am) * R * 0.6 + t * t * Math.cos(a1) * R;
					const y = u * u * Math.sin(a) * R + 2 * u * t * Math.sin(am) * R * 0.6 + t * t * Math.sin(a1) * R;
					c.beginPath();
					c.arc(S / 2 + px(x * 0.93), S / 2 + px(y * 0.93), 3.2, 0, Math.PI * 2);
					c.fill();
				}
			}
		}
	});
	const plateMat = chased(mats.patina, r, 0.85);
	const bodyGeo = new THREE.ExtrudeGeometry(star, { depth: 0.0036, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0011, bevelSegments: 3, curveSegments: 20 });
	bodyGeo.translate(0, 0, -0.0018);
	planarUV(bodyGeo, [-SPAN / 2, -SPAN / 2, SPAN / 2, SPAN / 2]);
	const body = new THREE.Mesh(bodyGeo, plateMat);
	body.castShadow = true;
	g.add(body);

	// the bells: hollow, slit down the front and the back, a pellet loose inside
	const slit = relief(mats.kit, 256, 128, {
		height: () => {},
		cut: (c, w, h) => {
			c.fillStyle = '#fff';
			c.fillRect(0, 0, w, h);
			c.fillStyle = '#000';
			for (const u of [0.25, 0.75]) {
				c.beginPath();
				c.ellipse(u * w, h * 0.5, w * 0.022, h * 0.3, 0, 0, Math.PI * 2);
				c.fill();
			}
		}
	});
	const bellMat = chased(mats.patina, slit, 0.6);
	bellMat.normalMap = mats.patina.normalMap;
	const bellGeo = new THREE.SphereGeometry(0.0108, 28, 18);
	const pelletGeo = new THREE.SphereGeometry(0.0036, 10, 8);
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		const bell = new THREE.Mesh(bellGeo, bellMat);
		bell.position.set(Math.cos(a) * 0.0525, Math.sin(a) * 0.0525, 0);
		// poles along the spoke, slits to the front and back
		bell.rotation.z = a - Math.PI / 2;
		bell.scale.set(0.94, 1.08, 0.94);
		bell.castShadow = true;
		g.add(bell);
		const pellet = new THREE.Mesh(pelletGeo, mats.darkIron);
		pellet.position.set(Math.cos(a) * 0.0525, Math.sin(a) * 0.0525 - 0.004, 0);
		g.add(pellet);
		const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0044, 0.005, 10), mats.patina);
		neck.position.set(Math.cos(a) * 0.0432, Math.sin(a) * 0.0432, 0);
		neck.rotation.z = a - Math.PI / 2;
		g.add(neck);
	}
	const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 8, 20, Math.PI), mats.patina);
	loop.position.set(0, 0, -0.0026);
	loop.rotation.x = -Math.PI / 2;
	g.add(loop);
	return g;
}

/* ------------------------------------------------------------------ Baekje: the incense burner */

type Surf = (t: number) => [number, number];

/**
 * A scale lying on a surface of revolution (a lotus petal, a mountain peak): `width` gives its
 * half-width along its length, `lift` how far each point stands off the surface. Built at angle 0;
 * instances turn it round the axis.
 */
function scalePatch(surf: Surf, t0: number, t1: number, half: number, width: (v: number) => number, lift: (u: number, v: number) => number, segU = 10, segV = 14): THREE.BufferGeometry {
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= segV; j++) {
		const v = j / segV;
		const t = t0 + (t1 - t0) * v;
		const [r, y] = surf(t);
		const [r2, y2] = surf(t + 0.004);
		const tl = Math.hypot(r2 - r, y2 - y) || 1;
		// outward normal of the profile
		const nr = (y2 - y) / tl;
		const ny = -(r2 - r) / tl;
		for (let i = 0; i <= segU; i++) {
			const u = (i / segU) * 2 - 1;
			const a = u * half * width(v);
			const out = lift(u, v);
			const rr = r + nr * out;
			pos.push(Math.sin(a) * rr, y + ny * out, Math.cos(a) * rr);
			uv.push(i / segU, v);
		}
	}
	const row = segU + 1;
	for (let j = 0; j < segV; j++) {
		for (let i = 0; i < segU; i++) {
			const a = j * row + i;
			idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** Copies of one geometry turned round the Y axis. */
function ringOf(geo: THREE.BufferGeometry, mat: THREE.Material, count: number, turn = 0): THREE.InstancedMesh {
	const mesh = new THREE.InstancedMesh(geo, mat, count);
	const m = new THREE.Matrix4();
	for (let i = 0; i < count; i++) mesh.setMatrixAt(i, m.makeRotationY((i / count) * Math.PI * 2 + turn));
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/**
 * Gilt-bronze incense burner of Baekje (백제 금동대향로, National Treasure 287, Buyeo National Museum).
 * 61.8 cm, 11.8 kg, found in 1993 in a wooden tank at the Neungsan-ri temple site. A dragon rears from
 * the waves with one foreleg raised and holds a lotus bud in its mouth: the bowl, three rows of eight
 * petals. The lid is the mountain of the immortals, seventy-four peaks in five tiers, five musicians
 * among the highest, with the smoke holes hidden behind the ridges. A phoenix stands on the summit on a
 * jewel, a pearl under its chin and its tail swept up over its back.
 */
export function incenseBurner(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-incense-burner';
	const gilt = mats.giltWorn;

	const scales = chased(
		gilt,
		relief(mats.kit, 256, 256, {
			wrap: true,
			strength: 3,
			height: (c, w, h) => {
				c.strokeStyle = '#f4f4f4';
				c.lineWidth = 4;
				for (let row = -1; row <= 8; row++) {
					for (let col = -1; col <= 6; col++) {
						c.beginPath();
						c.arc((col + (row % 2 ? 0.5 : 0)) * (w / 6), row * (h / 8), w / 12, 0, Math.PI);
						c.stroke();
					}
				}
			}
		}),
		1
	);
	const veined = chased(
		gilt,
		relief(mats.kit, 256, 512, {
			strength: 3,
			height: (c, w, h) => {
				c.strokeStyle = '#f4f4f4';
				c.lineWidth = 5;
				// a rib down the petal and a raised line just inside its edge
				c.beginPath();
				c.moveTo(w / 2, h);
				c.lineTo(w / 2, h * 0.08);
				c.stroke();
				c.lineWidth = 3;
				for (const s of [0.2, 0.8]) {
					c.beginPath();
					c.moveTo(w * s, h);
					c.quadraticCurveTo(w * s, h * 0.35, w / 2, h * 0.03);
					c.stroke();
				}
				// the small creature cast on each petal: a body, a head, a tail
				c.fillStyle = '#ffffff';
				c.beginPath();
				c.ellipse(w * 0.5, h * 0.62, w * 0.13, h * 0.035, 0.3, 0, Math.PI * 2);
				c.fill();
				c.beginPath();
				c.arc(w * 0.62, h * 0.585, w * 0.05, 0, Math.PI * 2);
				c.fill();
			}
		}),
		1
	);
	const ridged = chased(
		gilt,
		relief(mats.kit, 256, 512, {
			strength: 3.4,
			height: (c, w, h) => {
				const rand = rng(287);
				c.strokeStyle = '#f6f6f6';
				c.lineWidth = 3;
				// the peak's rim is cut with short slanting strokes; trees and rocks stand on its face
				for (let i = 0; i < 46; i++) {
					const v = i / 46;
					for (const s of [-1, 1]) {
						const x = w / 2 + s * w * 0.46 * Math.pow(1 - v, 0.6);
						c.beginPath();
						c.moveTo(x, h * (1 - v));
						c.lineTo(x - s * w * 0.11, h * (1 - v) - h * 0.03);
						c.stroke();
					}
				}
				for (let i = 0; i < 7; i++) {
					const x = w * (0.3 + rand() * 0.4);
					const y = h * (0.35 + rand() * 0.5);
					c.beginPath();
					c.moveTo(x, y);
					c.lineTo(x, y - h * 0.07);
					c.stroke();
					c.beginPath();
					c.arc(x, y - h * 0.08, w * 0.035, 0, Math.PI * 2);
					c.stroke();
				}
			}
		}),
		1
	);
	const clouds = chased(
		gilt,
		relief(mats.kit, 1024, 64, {
			wrap: true,
			strength: 3,
			height: (c, w, h) => {
				c.strokeStyle = '#f6f6f6';
				c.lineWidth = 5;
				c.lineCap = 'round';
				// a running cloud scroll round the rim
				for (let i = 0; i < 24; i++) {
					const x = (i / 24) * w;
					c.beginPath();
					c.moveTo(x, h * 0.75);
					c.bezierCurveTo(x + 10, h * 0.1, x + 34, h * 0.1, x + 30, h * 0.5);
					c.bezierCurveTo(x + 27, h * 0.72, x + 18, h * 0.62, x + 21, h * 0.45);
					c.stroke();
				}
			}
		}),
		1
	);

	/* ---- the bowl: a lotus bud */
	const B0 = 0.168;
	const BH = 0.108;
	const RIM = 0.095;
	const bowl: Surf = (t) => [0.017 + (RIM - 0.017) * Math.pow(Math.sin(Math.min(1, Math.max(0, t)) * Math.PI * 0.5), 0.8), B0 + BH * t];
	const bowlPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 40; i++) {
		const [r, y] = bowl(i / 40);
		bowlPts.push(new THREE.Vector2(r, y));
	}
	const bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 96), gilt);
	bowlMesh.castShadow = true;
	g.add(bowlMesh);
	const petalWidth = (v: number) => Math.pow(Math.max(0, 1 - Math.pow(v, 2.4)), 0.62) * (0.72 + 0.28 * Math.min(1, v * 3.5));
	const petalLift = (u: number, v: number) => 0.0012 + 0.0052 * (1 - u * u) * Math.sin(Math.min(1, v * 1.15) * Math.PI) + 0.011 * Math.pow(v, 5);
	for (const [t0, t1, turn] of [
		[0.1, 0.56, 0],
		[0.34, 0.82, Math.PI / 8],
		[0.58, 1.0, 0]
	] as const) {
		g.add(ringOf(scalePatch(bowl, t0, t1, (Math.PI / 8) * 1.08, petalWidth, petalLift), veined, 8, turn));
	}
	// rims of bowl and lid: two flat bands chased with a running cloud
	for (const y of [B0 + BH - 0.001, B0 + BH + 0.0075]) {
		const band = new THREE.Mesh(new THREE.CylinderGeometry(RIM + 0.0022, RIM + 0.0022, 0.0078, 128, 1, true), clouds);
		band.position.y = y + 0.0035;
		band.castShadow = true;
		g.add(band);
	}

	/* ---- the lid: the mountain */
	const L0 = B0 + BH + 0.012;
	const LH = 0.158;
	const lid: Surf = (t) => {
		const k = Math.min(1.05, Math.max(0, t));
		return [0.019 + (RIM - 0.019) * Math.pow(Math.cos(Math.min(1, k) * Math.PI * 0.5), 0.82), L0 + LH * k];
	};
	const lidPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 40; i++) {
		const [r, y] = lid(i / 40);
		lidPts.push(new THREE.Vector2(r, y));
	}
	const lidMesh = new THREE.Mesh(new THREE.LatheGeometry(lidPts, 96), gilt);
	lidMesh.castShadow = true;
	lidMesh.receiveShadow = true;
	g.add(lidMesh);
	// seventy-four peaks: each a tall crest between two shoulders, standing off the dome and leaning out at the tip
	const peakWidth = (v: number) => Math.max(v < 0.5 ? Math.pow(1 - v / 0.5, 0.45) : 0, 0.56 * Math.pow(Math.max(0, 1 - v), 0.55));
	const TIERS = [16, 16, 15, 14, 13];
	TIERS.forEach((n, i) => {
		const t0 = 0.0 + i * 0.172;
		const t1 = t0 + 0.3 - i * 0.012;
		const peakLift = (u: number, v: number) => 0.0015 + 0.0045 * (1 - u * u) * Math.sin(Math.min(1, v * 1.3) * Math.PI) + 0.006 * v + 0.013 * Math.pow(v, 3);
		g.add(ringOf(scalePatch(lid, t0, t1, (Math.PI / n) * 1.3, peakWidth, peakLift, 10, 14), ridged, n, (i % 2) * (Math.PI / n) + i * 0.21));
	});
	// smoke holes: five behind the fourth tier, five behind the summit peaks
	const hole = new THREE.MeshBasicMaterial({ color: '#050403' });
	hole.userData.owned = true;
	for (const [t, turn] of [
		[0.6, 0.31],
		[0.86, 0.94]
	] as const) {
		for (let i = 0; i < 5; i++) {
			const a = (i / 5) * Math.PI * 2 + turn;
			const [r, y] = lid(t);
			const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0034, 14), hole);
			dot.position.set(Math.sin(a) * (r + 0.0006), y, Math.cos(a) * (r + 0.0006));
			dot.lookAt(Math.sin(a) * 2, y + 0.9, Math.cos(a) * 2);
			g.add(dot);
		}
	}
	// five musicians seated among the highest peaks, and a bird on each peak between them
	for (let i = 0; i < 5; i++) {
		const a = (i / 5) * Math.PI * 2 + 0.2;
		const [r, y] = lid(0.74);
		const seat = new THREE.Group();
		seat.position.set(Math.sin(a) * (r + 0.007), y + 0.002, Math.cos(a) * (r + 0.007));
		seat.rotation.y = a;
		const robe = new THREE.Mesh(new THREE.ConeGeometry(0.0085, 0.017, 12), gilt);
		robe.position.y = 0.0085;
		robe.castShadow = true;
		seat.add(robe);
		const head = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 12, 10), gilt);
		head.position.y = 0.0205;
		seat.add(head);
		const knot = new THREE.Mesh(new THREE.SphereGeometry(0.002, 8, 6), gilt);
		knot.position.set(0.0034, 0.0245, 0);
		seat.add(knot);
		// each plays something different: a long pipe, a lute, a drum, a zither, a set of pipes
		const kind = i % 5;
		const thing = new THREE.Mesh(
			kind === 0 ? new THREE.CylinderGeometry(0.0009, 0.0009, 0.02, 6) : kind === 1 ? new THREE.SphereGeometry(0.0046, 10, 8) : kind === 2 ? new THREE.CylinderGeometry(0.0046, 0.0046, 0.006, 12) : new THREE.BoxGeometry(0.016, 0.0022, 0.006),
			gilt
		);
		thing.position.set(0, 0.011, 0.0072);
		thing.rotation.z = kind === 0 ? 0.9 : 0.2;
		if (kind === 1) thing.scale.set(1, 1.3, 0.5);
		if (kind === 2) thing.rotation.x = Math.PI / 2;
		seat.add(thing);
		g.add(seat);

		const b = a + Math.PI / 5;
		const [br, by] = lid(0.93);
		const bird = new THREE.Group();
		bird.position.set(Math.sin(b) * (br + 0.014), by + 0.012, Math.cos(b) * (br + 0.014));
		bird.rotation.y = b + Math.PI / 2;
		const bb = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 12, 10), gilt);
		bb.scale.set(1.5, 0.9, 0.8);
		bird.add(bb);
		const bh = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 10, 8), gilt);
		bh.position.set(0.006, 0.0042, 0);
		bird.add(bh);
		const tail = new THREE.Mesh(sheet(budShape(0.003, 0.014), 0.0012, 5), gilt);
		tail.position.set(-0.006, 0.001, 0);
		tail.rotation.z = 1.2;
		bird.add(tail);
		g.add(bird);
	}

	/* ---- the phoenix on the summit */
	const top = L0 + LH;
	const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.014, 32), gilt);
	neckRing.position.y = top + 0.005;
	g.add(neckRing);
	const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.0172, 28, 20), gilt);
	jewel.position.y = top + 0.026;
	jewel.castShadow = true;
	g.add(jewel);
	const bird = new THREE.Group();
	bird.position.y = top + 0.042;
	// it faces to the viewer's left, as the dragon below does
	bird.scale.x = -1;
	const featherMat = chased(
		gilt,
		relief(mats.kit, 128, 512, {
			strength: 3,
			height: (c, w, h) => {
				c.strokeStyle = '#f4f4f4';
				c.lineWidth = 3;
				c.beginPath();
				c.moveTo(w / 2, h);
				c.lineTo(w / 2, 0);
				c.stroke();
				c.lineWidth = 2;
				for (let i = 0; i < 40; i++) {
					const y = (i / 40) * h;
					for (const s of [-1, 1]) {
						c.beginPath();
						c.moveTo(w / 2, y);
						c.lineTo(w / 2 + s * w * 0.5, y - h * 0.035);
						c.stroke();
					}
				}
			}
		}),
		1
	);
	const plume = (pts: Pt[], w0: number, w1: number, depth: number): THREE.Mesh => {
		const geo = sheet(ribbon(pts, (t) => w0 + (w1 - w0) * t), depth, 6);
		// lay the barbs along the plume: U across, V from root to tip
		const pos = geo.attributes.position;
		const uv = new Float32Array(pos.count * 2);
		const first = pts[0];
		const last = pts[pts.length - 1];
		const span = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1;
		for (let i = 0; i < pos.count; i++) {
			const d = Math.hypot(pos.getX(i) - first[0], pos.getY(i) - first[1]) / span;
			uv[i * 2] = pos.getZ(i) > 0 ? 0.25 : 0.75;
			uv[i * 2 + 1] = Math.min(1, d);
		}
		geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		const mesh = new THREE.Mesh(geo, featherMat);
		mesh.castShadow = true;
		return mesh;
	};
	for (const z of [0.008, -0.008]) {
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.003, 0.02, 8), gilt);
		leg.position.set(0, 0.008, z);
		bird.add(leg);
	}
	const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), scales);
	body.scale.set(0.036, 0.024, 0.021);
	body.position.set(0, 0.034, 0);
	body.rotation.z = 0.42;
	body.castShadow = true;
	bird.add(body);
	const neck = [new THREE.Vector3(0.024, 0.046, 0), new THREE.Vector3(0.036, 0.064, 0), new THREE.Vector3(0.033, 0.084, 0), new THREE.Vector3(0.04, 0.098, 0)];
	const neckMesh = new THREE.Mesh(taperedTube(neck, 0.0115, 0.0068, { segs: 16, radial: 12 }), scales);
	neckMesh.castShadow = true;
	bird.add(neckMesh);
	const skull = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 18, 14), gilt);
	skull.position.set(0.044, 0.102, 0);
	skull.scale.set(1.2, 1, 0.9);
	bird.add(skull);
	bird.add(new THREE.Mesh(taperedTube([new THREE.Vector3(0.052, 0.103, 0), new THREE.Vector3(0.064, 0.1, 0), new THREE.Vector3(0.068, 0.09, 0)], 0.0046, 0.0008, { segs: 8, radial: 8 }), gilt));
	for (const [len, turn] of [
		[0.026, -0.9],
		[0.03, -1.35],
		[0.024, -1.8]
	] as const) {
		const crest = new THREE.Mesh(sheet(budShape(0.0042, len), 0.0022, 6), gilt);
		crest.position.set(0.04, 0.108, 0);
		crest.rotation.z = turn + Math.PI / 2;
		bird.add(crest);
	}
	// the pearl held between chin and breast
	const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 18, 14), gilt);
	pearl.position.set(0.045, 0.084, 0);
	bird.add(pearl);
	// wings half raised, six flight feathers each, the longest reaching back level with the tail's root
	for (const s of [1, -1]) {
		const wing = new THREE.Group();
		wing.position.set(0.008, 0.042, s * 0.017);
		wing.rotation.x = -s * 0.5;
		for (let k = 0; k < 6; k++) {
			const len = 0.05 + k * 0.007;
			const a = 0.5 + k * 0.2;
			const tip: Pt = [-Math.cos(a - 0.9) * len, Math.sin(a - 0.9) * len + len * 0.5];
			const f = plume(cubicPts([0, 0], [-len * 0.2, len * 0.5], [tip[0] * 0.7, tip[1] * 0.96], tip, 12), 0.0074, 0.0026, 0.0012);
			f.position.z = s * k * 0.0009;
			wing.add(f);
		}
		const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 14, 10), scales);
		shoulder.scale.set(1.3, 1, 0.5);
		shoulder.position.set(-0.004, 0.008, 0);
		wing.add(shoulder);
		bird.add(wing);
	}
	// the tail: five long plumes that leave the body level, climb, and break over forward at the top
	for (let k = 0; k < 5; k++) {
		const spread = (k - 2) * 0.16;
		const lenK = 1 - Math.abs(k - 2) * 0.12;
		const t = plume(cubicPts([-0.026, 0.03], [-0.085 * lenK, 0.024], [-0.105 * lenK, 0.105 * lenK], [-0.052 * lenK, 0.132 * lenK], 20), 0.0088, 0.0034, 0.0013);
		t.rotation.order = 'YXZ';
		t.rotation.y = spread * 0.8;
		t.rotation.x = spread * 0.4;
		bird.add(t);
		const curl = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.002, 6, 14, Math.PI * 1.4), gilt);
		curl.position.set(-0.047 * lenK, 0.127 * lenK, -Math.sin(spread * 0.8) * 0.05);
		curl.rotation.z = 0.4;
		bird.add(curl);
	}
	g.add(bird);

	/* ---- the dragon */
	const coil: THREE.Vector3[] = [];
	// tail tip out on the ring, one and a third turns inward and upward, then the neck rearing to the stem
	for (let i = 0; i <= 44; i++) {
		const t = i / 44;
		const a = t * Math.PI * 2.7 + 0.6;
		const rad = 0.084 - 0.062 * Math.pow(t, 1.6);
		coil.push(new THREE.Vector3(Math.sin(a) * rad, 0.013 + 0.07 * Math.pow(t, 2.2) + Math.sin(t * Math.PI * 6) * 0.004, Math.cos(a) * rad));
	}
	coil.push(new THREE.Vector3(0.012, 0.1, 0.006), new THREE.Vector3(0.006, 0.122, 0), new THREE.Vector3(-0.004, 0.138, 0));
	const dragon = new THREE.Mesh(taperedTube(coil, 0.0048, 0.017, { segs: 150, radial: 14 }), scales);
	dragon.castShadow = true;
	dragon.receiveShadow = true;
	g.add(dragon);
	const fin = new THREE.ConeGeometry(0.003, 0.012, 5);
	for (let i = 6; i < 44; i += 2) {
		const p = coil[i];
		const spine = new THREE.Mesh(fin, gilt);
		spine.position.set(p.x, p.y + 0.006 + (i / 44) * 0.012, p.z);
		g.add(spine);
	}
	const head = dragonHead(gilt, 0.07);
	head.rotation.z = Math.PI / 2;
	head.position.set(-0.006, 0.112, 0);
	g.add(head);
	// the stem the dragon holds, with a collar where the bud begins
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.0125, 0.03, 20), gilt);
	stem.position.y = B0 - 0.012;
	g.add(stem);
	const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0034, 8, 28), gilt);
	collar.rotation.x = Math.PI / 2;
	collar.position.y = B0 + 0.002;
	g.add(collar);
	// three legs braced on the ground and one foreleg flung up, each with three claws and a spur
	const legs: [number, boolean][] = [
		[0.5, false],
		[2.6, false],
		[4.5, false],
		[5.6, true]
	];
	for (const [a, raised] of legs) {
		const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
		const hip = out.clone().multiplyScalar(0.036).setY(0.05);
		const knee = out.clone().multiplyScalar(0.072).setY(raised ? 0.085 : 0.062);
		const foot = out.clone().multiplyScalar(raised ? 0.098 : 0.094).setY(raised ? 0.118 : 0.008);
		const leg = new THREE.Mesh(taperedTube([hip, knee, foot], 0.0095, 0.0058, { segs: 14, radial: 10 }), scales);
		leg.castShadow = true;
		g.add(leg);
		for (let k = -1; k <= 1; k++) {
			const dir = out.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.55);
			if (raised) dir.y = 0.9;
			dir.normalize();
			const claw = new THREE.Mesh(new THREE.ConeGeometry(0.0034, 0.02, 6), gilt);
			claw.position.copy(foot).addScaledVector(dir, 0.009);
			claw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
			claw.castShadow = true;
			g.add(claw);
		}
		// flame fins at the elbow
		const flame = new THREE.Mesh(sheet(budShape(0.006, 0.026), 0.002, 6), gilt);
		flame.position.copy(knee);
		flame.lookAt(knee.clone().add(new THREE.Vector3(-out.z, 0, out.x)));
		flame.rotateZ(0.5);
		g.add(flame);
	}
	// waves and cloud curls thrown up between the legs: the dragon is rising out of the sea
	const rand = rng(1993);
	for (let i = 0; i < 9; i++) {
		const a = (i / 9) * Math.PI * 2 + 0.25;
		const rad = 0.07 + rand() * 0.02;
		const curl = new THREE.Mesh(new THREE.TorusGeometry(0.011 + rand() * 0.006, 0.0032, 8, 22, Math.PI * 1.55), gilt);
		curl.position.set(Math.sin(a) * rad, 0.016 + rand() * 0.012, Math.cos(a) * rad);
		curl.rotation.set(0.3 - rand() * 0.6, a + Math.PI / 2, rand() * 2);
		curl.castShadow = true;
		g.add(curl);
		const leaf = new THREE.Mesh(sheet(budShape(0.008, 0.03), 0.0022, 6), gilt);
		leaf.position.set(Math.sin(a + 0.3) * (rad + 0.008), 0.006, Math.cos(a + 0.3) * (rad + 0.008));
		leaf.rotation.set(-1.25, a + 0.3, 0);
		g.add(leaf);
	}
	return g;
}

/* ------------------------------------------------------------------ Gaya stoneware */

export type Window = { y0: number; y1: number; count: number; turn?: number; half: (f: number) => number; lean?: number };

/** A thrown pot wall from a profile, with openings cut through it (투창). Inner and outer skins, so the cuts show a thickness. */
export function thrown(profile: Pt[], mat: THREE.Material, windows: Window[] = [], wall = 0.004): THREE.Group {
	const g = new THREE.Group();
	const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
	const ROWS = 72;
	const COLS = 192;
	const pts = curve.getSpacedPoints(ROWS);
	for (const inset of [0, wall]) {
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		for (let j = 0; j <= ROWS; j++) {
			for (let i = 0; i <= COLS; i++) {
				const a = (i / COLS) * Math.PI * 2;
				const r = Math.max(0.0005, pts[j].x - inset);
				pos.push(Math.sin(a) * r, pts[j].y, Math.cos(a) * r);
				uv.push((i / COLS) * 4, pts[j].y * 9);
			}
		}
		const open = (a: number, y: number): boolean => {
			for (const w of windows) {
				if (y < w.y0 || y > w.y1) continue;
				const f = (y - w.y0) / (w.y1 - w.y0);
				const step = (Math.PI * 2) / w.count;
				const centre = (w.turn ?? 0) + (w.lean ?? 0) * f * f;
				const d = ((((a - centre) % step) + step * 1.5) % step) - step / 2;
				if (Math.abs(d) < w.half(f)) return true;
			}
			return false;
		};
		const row = COLS + 1;
		for (let j = 0; j < ROWS; j++) {
			for (let i = 0; i < COLS; i++) {
				if (open(((i + 0.5) / COLS) * Math.PI * 2, (pts[j].y + pts[j + 1].y) / 2)) continue;
				const a = j * row + i;
				if (inset) idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
				else idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
			}
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
	}
	return g;
}

/** A raised cordon round a pot. */
export function cordon(r: number, y: number, mat: THREE.Material, tube = 0.0018): THREE.Mesh {
	const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 96), mat);
	m.rotation.x = Math.PI / 2;
	m.position.y = y;
	return m;
}

/**
 * Wheel-shaped horn cup (수레바퀴 모양 토기, Treasure 637, Jinju National Museum; 18.5 cm tall, said to be
 * from Uiryeong). Two horn cups joined in a bow stand on a trumpet foot pierced with slits, a spoked
 * wheel on either side and a fern curl between the mouths. A funeral cup: the wheels carry the dead.
 */
export function gayaWheelCup(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gaya-wheel-cup';
	const clay = mats.stoneware;
	const slit = (f: number) => (f > 0.06 && f < 0.94 ? 0.2 : 0);
	g.add(
		thrown(
			[
				[0.062, 0],
				[0.058, 0.006],
				[0.044, 0.02],
				[0.031, 0.045],
				[0.024, 0.07],
				[0.023, 0.082]
			],
			clay,
			[{ y0: 0.016, y1: 0.064, count: 5, half: slit }]
		)
	);
	for (const [r, y] of [
		[0.0592, 0.006],
		[0.0465, 0.016],
		[0.0252, 0.066]
	] as const)
		g.add(cordon(r, y, clay));
	// the bow of two horns: one tube rising to an open mouth at each end
	const bow = [new THREE.Vector3(-0.07, 0.185, 0), new THREE.Vector3(-0.064, 0.14, 0), new THREE.Vector3(-0.04, 0.1, 0), new THREE.Vector3(0, 0.086, 0), new THREE.Vector3(0.04, 0.1, 0), new THREE.Vector3(0.064, 0.14, 0), new THREE.Vector3(0.07, 0.185, 0)];
	const curve = new THREE.CatmullRomCurve3(bow);
	const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.02, 24, false), clay);
	// horns narrow toward the join and flare at the lips
	const hp = horn.geometry.attributes.position;
	const centre = new THREE.Vector3();
	for (let j = 0; j <= 64; j++) {
		curve.getPointAt(j / 64, centre);
		const k = 0.62 + 0.5 * Math.pow(Math.abs(j / 64 - 0.5) * 2, 1.4);
		for (let i = 0; i <= 24; i++) {
			const n = j * 25 + i;
			hp.setXYZ(n, centre.x + (hp.getX(n) - centre.x) * k, centre.y + (hp.getY(n) - centre.y) * k, centre.z + (hp.getZ(n) - centre.z) * k);
		}
	}
	horn.geometry.computeVertexNormals();
	horn.castShadow = true;
	g.add(horn);
	const dark = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.9 });
	dark.userData.owned = true;
	for (const s of [1, -1]) {
		const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0222, 0.0022, 8, 32), clay);
		lip.rotation.x = Math.PI / 2;
		lip.position.set(s * 0.07, 0.185, 0);
		g.add(lip);
		const well = new THREE.Mesh(new THREE.CircleGeometry(0.0208, 28), dark);
		well.rotation.x = -Math.PI / 2;
		well.position.set(s * 0.07, 0.1815, 0);
		g.add(well);
	}
	// wheels: a rim, a hub and six spokes, joined through the cups by an axle
	for (const s of [1, -1]) {
		const wheel = new THREE.Group();
		wheel.position.set(0, 0.118, s * 0.034);
		const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0062, 10, 64), clay);
		rim.scale.z = 0.7;
		rim.castShadow = true;
		wheel.add(rim);
		const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.014, 20), clay);
		hub.rotation.x = Math.PI / 2;
		wheel.add(hub);
		for (let k = 0; k < 6; k++) {
			const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.0068, 0.04, 0.0058), clay);
			const a = (k / 6) * Math.PI * 2;
			spoke.position.set(Math.sin(a) * 0.03, Math.cos(a) * 0.03, 0);
			spoke.rotation.z = -a;
			spoke.castShadow = true;
			wheel.add(spoke);
		}
		g.add(wheel);
	}
	const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.092, 12), clay);
	axle.rotation.x = Math.PI / 2;
	axle.position.y = 0.118;
	g.add(axle);
	// fern curls (고사리) rising between the two mouths
	for (const s of [1, -1]) {
		const fern = new THREE.Mesh(
			taperedTube(
				[new THREE.Vector3(s * 0.006, 0.1, 0), new THREE.Vector3(s * 0.01, 0.14, 0), new THREE.Vector3(s * 0.026, 0.166, 0), new THREE.Vector3(s * 0.04, 0.156, 0), new THREE.Vector3(s * 0.036, 0.142, 0), new THREE.Vector3(s * 0.027, 0.148, 0)],
				0.0048,
				0.003,
				{ segs: 28, radial: 8 }
			),
			clay
		);
		fern.castShadow = true;
		g.add(fern);
	}
	return g;
}

/**
 * Flame-window pedestal dish with its lid (불꽃무늬 굽다리접시, Ara Gaya, Haman; about 20 cm). The tall
 * foot is pierced with windows cut as flames, the mark of Haman's kilns; the dish is shallow and the
 * lid has a button knob and bands of combed dots.
 */
export function gayaFlameCup(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gaya-flame-cup';
	const combed = chased(
		mats.stoneware,
		relief(mats.kit, 512, 256, {
			wrap: true,
			strength: 2.6,
			height: (c, w, h) => {
				// the potter's fingers, then two bands of short comb strokes
				c.strokeStyle = 'rgba(255,255,255,0.35)';
				c.lineWidth = 1.5;
				for (let y = 3; y < h; y += 7) {
					c.beginPath();
					c.moveTo(0, y);
					c.lineTo(w, y);
					c.stroke();
				}
				c.strokeStyle = '#1e1e1e';
				c.lineWidth = 2.4;
				for (const y of [h * 0.3, h * 0.62]) {
					for (let x = 2; x < w; x += 7) {
						c.beginPath();
						c.moveTo(x, y);
						c.lineTo(x + 4, y + h * 0.13);
						c.stroke();
					}
				}
			}
		}),
		0.9
	);
	// a flame: a round belly, a waist, and a tip that leans
	const flame = (f: number) => (f < 0.3 ? 0.17 * Math.sqrt(Math.max(0, 1 - ((0.3 - f) / 0.3) ** 2)) : 0.17 * Math.pow(Math.max(0, 1 - (f - 0.3) / 0.7), 1.25));
	g.add(
		thrown(
			[
				[0.064, 0],
				[0.061, 0.006],
				[0.05, 0.02],
				[0.036, 0.05],
				[0.029, 0.085],
				[0.028, 0.108],
				[0.034, 0.116]
			],
			mats.stoneware,
			[{ y0: 0.024, y1: 0.094, count: 5, half: flame, lean: 0.18 }]
		)
	);
	for (const [r, y] of [
		[0.0615, 0.007],
		[0.051, 0.018],
		[0.03, 0.1]
	] as const)
		g.add(cordon(r, y, mats.stoneware));
	// the dish, and the gallery its lid sits in
	g.add(
		thrown(
			[
				[0.03, 0.112],
				[0.056, 0.122],
				[0.072, 0.14],
				[0.0745, 0.152],
				[0.07, 0.156]
			],
			combed
		)
	);
	g.add(cordon(0.0752, 0.15, mats.stoneware, 0.0022));
	g.add(
		thrown(
			[
				[0.0715, 0.154],
				[0.07, 0.166],
				[0.056, 0.184],
				[0.03, 0.196],
				[0.012, 0.199],
				[0.0005, 0.2]
			],
			combed
		)
	);
	const knobPts = [new THREE.Vector2(0.006, 0.198), new THREE.Vector2(0.007, 0.206), new THREE.Vector2(0.0145, 0.212), new THREE.Vector2(0.015, 0.216), new THREE.Vector2(0.006, 0.219), new THREE.Vector2(0, 0.2195)];
	const knob = new THREE.Mesh(new THREE.LatheGeometry(knobPts, 32), mats.stoneware);
	knob.castShadow = true;
	g.add(knob);
	return g;
}
