import * as THREE from 'three';
import { budShape, poly, ribbon, sheet, type Pt } from './crownModels';
import { CHILJIDO_BACK, CHILJIDO_FRONT, edgedPlate, type RelicMats } from './relicModels';
import { bladeGeo, dragonHead, ovalRing, ovalTube, scaleSheath, tortoiseBand, wireWrap } from './relicArms';
import { chased, planarUV, relief, silkMaterial, stripGeo } from './relicSurface';

/**
 * The ring swords of the chronicle at true size (metres). Every sword is built along +Y from the butt
 * at y = 0 with its flats facing ±Z, so the ring is read face-on with the blade.
 *
 * Anatomy follows `sw_bidam.png`: a small hollow ring at the butt holding a cast figure, a gold band
 * with a pointed tongue, a one-fist grip of black cord crossed over gold, a thin gold collar (never a
 * guard), and a straight single-edged blade three times the length of the handle. The figures in the
 * rings follow the pommel boards (`sword_crow.png`, `sword_fish.png`, `sword_dragon.png`,
 * `sword_horse.png`, `sword_lotus.png`).
 */

/* ------------------------------------------------------------------ casting */

/** A figure cast in the round from a flat outline: the edges are rolled over, so light runs along them. */
function cast(shape: THREE.Shape, thick: number, round: number, mat: THREE.Material): THREE.Mesh {
	const bevel = Math.min(round, thick * 0.46);
	const geo = new THREE.ExtrudeGeometry(shape, { depth: thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: round, bevelOffset: -round, bevelSegments: 4, curveSegments: 18 });
	geo.translate(0, 0, -(thick - bevel * 2) / 2);
	geo.computeVertexNormals();
	const m = new THREE.Mesh(geo, mat);
	m.castShadow = true;
	return m;
}

/** A sculptor's kit for one figure: strokes and bosses in unit coordinates (the ring's inner radius is 1). */
class Figure {
	readonly g = new THREE.Group();
	constructor(
		private R: number,
		private thick: number,
		private mat: THREE.Material
	) {}

	/** A limb drawn through `ctrl`, its half-width running through `widths` from end to end. `lift` raises it off the plane. */
	stroke(ctrl: Pt[], widths: number[], lift = 0, depth = 1): this {
		const curve = new THREE.SplineCurve(ctrl.map(([x, y]) => new THREE.Vector2(x * this.R, y * this.R)));
		const n = Math.max(14, ctrl.length * 9);
		const pts = curve.getPoints(n).map((p): Pt => [p.x, p.y]);
		const w = (t: number) => {
			const f = t * (widths.length - 1);
			const i = Math.min(widths.length - 2, Math.floor(f));
			return Math.max(0.006, widths[i] + (widths[i + 1] - widths[i]) * (f - i)) * this.R;
		};
		const min = Math.min(...widths.map((x) => Math.max(0.006, x))) * this.R;
		const m = cast(ribbon(pts, w), this.thick * depth, Math.min(this.thick * depth * 0.42, min * 0.7), this.mat);
		m.position.z = lift * this.thick;
		this.g.add(m);
		return this;
	}

	/** A rounded boss: a skull, a haunch, a petal. */
	boss(x: number, y: number, rx: number, ry: number, turn = 0, depth = 1.15): this {
		const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), this.mat);
		m.position.set(x * this.R, y * this.R, 0);
		m.scale.set(rx * this.R, ry * this.R, (this.thick * depth) / 2);
		m.rotation.z = turn;
		m.castShadow = true;
		this.g.add(m);
		return this;
	}

	/** A pointed leaf or flame standing at (x, y) and pointing along `turn` (0 is up). */
	flame(x: number, y: number, w: number, h: number, turn: number, depth = 0.8): this {
		const m = cast(budShape(w * this.R, h * this.R), this.thick * depth, Math.min(this.thick * 0.3, w * this.R * 0.5), this.mat);
		m.position.set(x * this.R, y * this.R, 0);
		m.rotation.z = turn;
		this.g.add(m);
		return this;
	}

	eye(x: number, y: number, mat: THREE.Material, r = 0.045): this {
		for (const s of [1, -1]) {
			const e = new THREE.Mesh(new THREE.SphereGeometry(r * this.R, 10, 8), mat);
			e.position.set(x * this.R, y * this.R, s * this.thick * 0.5);
			this.g.add(e);
		}
		return this;
	}
}

export type Emblem = 'crow' | 'phoenix' | 'fish' | 'dragon' | 'horse' | 'lotus';

/**
 * The figure inside a ring, `R` being the ring's inner radius. All face the viewer's left with the
 * blade pointing down, as on the pommel boards.
 */
export function emblem(kind: Emblem, R: number, thick: number, mat: THREE.Material, eye: THREE.Material): THREE.Group {
	const f = new Figure(R, thick, mat);
	if (kind === 'crow' || kind === 'phoenix') {
		// the sun's crow (삼족오): crested head, hooked beak, an S of neck and breast that rolls into a
		// spiral, one wing thrown up behind, and three legs braced on the ring
		f.stroke(
			[
				[-0.3, 0.5],
				[-0.12, 0.3],
				[-0.28, 0.02],
				[-0.1, -0.25],
				[0.18, -0.22],
				[0.3, 0.0],
				[0.18, 0.16],
				[0.06, 0.06]
			],
			[0.07, 0.09, 0.13, 0.15, 0.13, 0.09, 0.06, 0.03]
		);
		f.boss(-0.36, 0.58, 0.14, 0.105, 0.2);
		f.stroke(
			[
				[-0.44, 0.6],
				[-0.66, 0.56],
				[-0.75, 0.43]
			],
			[0.05, 0.036, 0.008]
		);
		f.stroke(
			[
				[-0.3, 0.66],
				[-0.36, 0.86],
				[-0.56, 0.86],
				[-0.58, 0.72]
			],
			[0.035, 0.042, 0.03, 0.008],
			0,
			0.8
		);
		// the wing: a long outer blade and a shorter covert inside it
		f.stroke(
			[
				[0.0, 0.28],
				[0.3, 0.72],
				[0.62, 0.6],
				[0.78, 0.2],
				[0.74, -0.1]
			],
			[0.03, 0.08, 0.09, 0.06, 0.01]
		);
		f.stroke(
			[
				[0.12, 0.24],
				[0.36, 0.48],
				[0.56, 0.3],
				[0.56, 0.05]
			],
			[0.02, 0.05, 0.045, 0.008],
			0.15,
			0.8
		);
		// tail plumes
		f.stroke(
			[
				[0.2, -0.28],
				[0.5, -0.42],
				[0.72, -0.4],
				[0.86, -0.2]
			],
			[0.05, 0.06, 0.04, 0.008]
		);
		f.stroke(
			[
				[0.2, -0.32],
				[0.45, -0.6],
				[0.64, -0.68]
			],
			[0.04, 0.04, 0.008],
			0,
			0.8
		);
		// a flame curl before the breast
		f.stroke(
			[
				[-0.56, 0.06],
				[-0.78, 0.18],
				[-0.74, 0.38],
				[-0.6, 0.3]
			],
			[0.02, 0.042, 0.036, 0.008],
			0,
			0.8
		);
		for (const x of kind === 'crow' ? [-0.28, -0.05, 0.18] : [-0.2, 0.1]) {
			f.stroke(
				[
					[x * 0.7, -0.3],
					[x - 0.02, -0.6],
					[x - 0.06, -0.9]
				],
				[0.045, 0.034, 0.03]
			);
			f.stroke(
				[
					[x - 0.2, -0.85],
					[x - 0.06, -0.93],
					[x + 0.1, -0.9]
				],
				[0.012, 0.032, 0.012],
				0,
				0.8
			);
		}
		f.eye(-0.38, 0.61, eye);
	} else if (kind === 'fish') {
		// Gaya's twin fish (쌍어): two fish chasing each other round the ring, their bodies one S
		for (const turn of [0, Math.PI]) {
			const fish = new Figure(R, thick, mat);
			fish.stroke(
				[
					[-0.18, 0.52],
					[-0.5, 0.44],
					[-0.68, 0.1],
					[-0.5, -0.3],
					[-0.12, -0.2],
					[0.0, 0.0]
				],
				[0.1, 0.16, 0.17, 0.15, 0.11, 0.085]
			);
			fish.boss(-0.1, 0.54, 0.17, 0.115, -0.1);
			fish.stroke(
				[
					[0.02, 0.57],
					[0.17, 0.51],
					[0.15, 0.4]
				],
				[0.05, 0.032, 0.008]
			);
			// dorsal fin on the ring, pectoral curl inside the bend, a split tail
			fish.stroke(
				[
					[-0.6, 0.42],
					[-0.82, 0.5],
					[-0.8, 0.66]
				],
				[0.03, 0.045, 0.008],
				0,
				0.8
			);
			fish.stroke(
				[
					[-0.3, 0.3],
					[-0.12, 0.2],
					[-0.2, 0.06],
					[-0.32, 0.12]
				],
				[0.03, 0.042, 0.032, 0.008],
				0,
				0.8
			);
			fish.stroke(
				[
					[-0.52, -0.34],
					[-0.72, -0.56],
					[-0.56, -0.78]
				],
				[0.05, 0.06, 0.01],
				0,
				0.8
			);
			fish.stroke(
				[
					[-0.44, -0.36],
					[-0.34, -0.62],
					[-0.14, -0.74]
				],
				[0.04, 0.05, 0.01],
				0,
				0.8
			);
			// gill line
			fish.stroke(
				[
					[-0.2, 0.64],
					[-0.27, 0.52],
					[-0.22, 0.4]
				],
				[0.012, 0.018, 0.012],
				0.55,
				0.5
			);
			fish.eye(-0.06, 0.57, eye, 0.04);
			fish.g.rotation.z = turn;
			f.g.add(fish.g);
		}
	} else if (kind === 'dragon') {
		// one dragon bent in an S, flames along its back
		f.stroke(
			[
				[-0.5, -0.56],
				[0.02, -0.76],
				[0.44, -0.42],
				[0.1, 0.0],
				[-0.4, 0.3],
				[-0.32, 0.68],
				[0.06, 0.7]
			],
			[0.03, 0.1, 0.14, 0.155, 0.155, 0.135, 0.11]
		);
		const head = dragonHead(mat, R * 0.74, eye);
		head.position.set(R * 0.02, R * 0.62, 0);
		head.scale.z = (thick * 1.5) / (R * 0.74 * 0.44);
		f.g.add(head);
		for (const [x, y, turn, h] of [
			[-0.56, 0.36, 1.2, 0.3],
			[-0.52, 0.62, 0.6, 0.26],
			[-0.62, 0.12, 1.7, 0.26],
			[0.3, -0.02, -1.0, 0.28],
			[0.6, -0.3, -1.3, 0.3],
			[0.5, -0.6, -2.1, 0.26],
			[-0.2, -0.56, 2.9, 0.22],
			[-0.62, -0.32, 2.2, 0.26],
			[-0.1, 0.24, -2.4, 0.2]
		] as const)
			f.flame(x, y, 0.07, h, turn);
	} else if (kind === 'horse') {
		// the heavenly horse (천마): head drawn back on an arched neck, mane and tail streaming as flame
		f.boss(0.12, -0.08, 0.42, 0.22, -0.12);
		f.stroke(
			[
				[0.0, 0.06],
				[0.14, 0.5],
				[-0.12, 0.72],
				[-0.36, 0.62]
			],
			[0.15, 0.135, 0.11, 0.095]
		);
		f.stroke(
			[
				[-0.34, 0.64],
				[-0.5, 0.42],
				[-0.53, 0.14]
			],
			[0.1, 0.09, 0.05]
		);
		f.stroke(
			[
				[-0.28, 0.72],
				[-0.34, 0.92]
			],
			[0.045, 0.008],
			0,
			0.8
		);
		for (const [x, y, turn, h] of [
			[0.02, 0.82, -0.3, 0.26],
			[0.24, 0.66, -0.9, 0.3],
			[0.36, 0.42, -1.2, 0.3],
			[0.42, 0.2, -1.4, 0.26]
		] as const)
			f.flame(x, y, 0.065, h, turn);
		for (const leg of [
			[
				[-0.22, -0.14],
				[-0.5, -0.3],
				[-0.64, -0.6]
			],
			[
				[-0.1, -0.2],
				[-0.3, -0.55],
				[-0.18, -0.86]
			],
			[
				[0.4, -0.15],
				[0.6, -0.45],
				[0.45, -0.82]
			],
			[
				[0.46, -0.05],
				[0.78, -0.25],
				[0.86, -0.5]
			]
		] as Pt[][])
			f.stroke(leg, [0.075, 0.05, 0.03]);
		f.stroke(
			[
				[0.5, 0.04],
				[0.82, 0.3],
				[0.7, 0.62],
				[0.5, 0.5]
			],
			[0.04, 0.07, 0.05, 0.01]
		);
		// cloud curls chased on shoulder and haunch
		for (const [x, y] of [
			[-0.12, -0.04],
			[0.34, -0.06]
		] as const) {
			const pts: Pt[] = [];
			for (let i = 0; i <= 14; i++) {
				const a = (i / 14) * Math.PI * 2.6;
				const r = 0.03 + (i / 14) * 0.1;
				pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
			}
			f.stroke(pts, [0.012, 0.02, 0.02, 0.012], 0.6, 0.5);
		}
		f.eye(-0.44, 0.5, eye, 0.035);
	} else {
		// Baekje's lotus: a bud between four opening petals, and a curl of flame rising from it
		for (const [x, turn, w, h] of [
			[0.3, -1.3, 0.14, 0.5],
			[-0.3, 1.3, 0.14, 0.5],
			[0.2, -0.7, 0.19, 0.58],
			[-0.2, 0.7, 0.19, 0.58],
			[0, 0, 0.22, 0.68]
		] as const)
			f.flame(x, -0.72, w, h, turn, 1.1);
		const spiral: Pt[] = [];
		for (let i = 0; i <= 26; i++) {
			const t = i / 26;
			const a = 2.4 - t * Math.PI * 3.1;
			const r = 0.05 + t * 0.3;
			spiral.push([-0.06 + Math.cos(a) * r, 0.34 + Math.sin(a) * r]);
		}
		spiral.push([0.42, 0.56], [0.5, 0.36], [0.44, 0.2]);
		f.stroke(spiral, [0.03, 0.06, 0.09, 0.1, 0.07, 0.01]);
		f.stroke(
			[
				[0, -0.08],
				[0.0, 0.02],
				[-0.02, 0.1]
			],
			[0.03, 0.02, 0.03],
			0,
			0.8
		);
	}
	return f.g;
}

/* ------------------------------------------------------------------ fittings */

/** The ring itself: two rolled rims with a row of beads between them, or a plain brushed band. Centred at the origin in XY. */
function ringBody(R: number, style: 'beaded' | 'plain', mat: THREE.Material): { group: THREE.Group; inner: number } {
	const g = new THREE.Group();
	const band = style === 'beaded' ? 0.0078 : 0.0088;
	const web = new THREE.Shape();
	web.absarc(0, 0, R, 0, Math.PI * 2, false);
	const hole = new THREE.Path();
	hole.absarc(0, 0, R - band, 0, Math.PI * 2, true);
	web.holes.push(hole);
	if (style === 'plain') {
		const geo = new THREE.ExtrudeGeometry(web, { depth: 0.0046, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0014, bevelOffset: -0.0014, bevelSegments: 4, curveSegments: 64 });
		geo.translate(0, 0, -0.0023);
		const m = new THREE.Mesh(geo, mat);
		m.castShadow = true;
		g.add(m);
	} else {
		const geo = new THREE.ExtrudeGeometry(web, { depth: 0.0034, bevelEnabled: false, curveSegments: 64 });
		geo.translate(0, 0, -0.0017);
		g.add(new THREE.Mesh(geo, mat));
		for (const [r, tube] of [
			[R - 0.0012, 0.0026],
			[R - band + 0.001, 0.0022]
		]) {
			const rim = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 72), mat);
			rim.castShadow = true;
			g.add(rim);
		}
		const count = Math.round((R - band / 2) * 2 * Math.PI / 0.0068);
		const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.00195, 12, 10), mat, count * 2);
		const m = new THREE.Matrix4();
		for (let i = 0; i < count; i++) {
			const a = (i / count) * Math.PI * 2;
			for (const s of [0, 1]) beads.setMatrixAt(i * 2 + s, m.makeTranslation(Math.cos(a) * (R - band / 2 - 0.0002), Math.sin(a) * (R - band / 2 - 0.0002), (s ? -1 : 1) * 0.0019));
		}
		g.add(beads);
	}
	return { group: g, inner: R - band };
}

/** The pointed tongue a band throws over the grip, on both faces. `dir` is +1 toward the blade. */
function tongues(g: THREE.Group, y: number, dir: number, halfW: number, len: number, z: number, mat: THREE.Material): void {
	for (const s of [1, -1]) {
		const t = new THREE.Mesh(
			sheet(
				poly([
					[-halfW, 0],
					[halfW, 0],
					[0, len * dir]
				]),
				0.0016,
				2
			),
			mat
		);
		t.position.set(0, y, s * z);
		g.add(t);
	}
}

/** Cord crossed over foil: a grip wound in one colour of silk cord, the metal under it showing as diamonds. */
const CORD_GRIPS = new WeakMap<RelicMats, Map<string, THREE.MeshPhysicalMaterial>>();

function cordGrip(mats: RelicMats, cord: string, foil: string): THREE.MeshPhysicalMaterial {
	let made = CORD_GRIPS.get(mats);
	if (!made) CORD_GRIPS.set(mats, (made = new Map()));
	const key = `${cord}:${foil}`;
	let grip = made.get(key);
	if (!grip) made.set(key, (grip = cordGripMaterial(mats, cord, foil)));
	return grip;
}

function cordGripMaterial(mats: RelicMats, cord: string, foil: string): THREE.MeshPhysicalMaterial {
	const draw = (c: CanvasRenderingContext2D, w: number, h: number, a: string, b: string, width: number) => {
		c.fillStyle = a;
		c.fillRect(0, 0, w, h);
		c.strokeStyle = b;
		c.lineWidth = width;
		for (let y = -h; y < h * 2; y += h / 8) {
			c.beginPath();
			c.moveTo(-8, y);
			c.lineTo(w + 8, y + h * 0.375);
			c.stroke();
			c.beginPath();
			c.moveTo(w + 8, y);
			c.lineTo(-8, y + h * 0.375);
			c.stroke();
		}
	};
	const r = relief(mats.kit, 128, 256, {
		wrap: true,
		strength: 3,
		height: (c, w, h) => {
			draw(c, w, h, '#303030', '#f0f0f0', 17);
			// the cord's own twist
			c.strokeStyle = 'rgba(0,0,0,0.35)';
			c.lineWidth = 1.5;
			for (let y = -h; y < h * 2; y += 5) {
				c.beginPath();
				c.moveTo(0, y);
				c.lineTo(w, y + 30);
				c.stroke();
			}
		},
		color: (c, w, h) => draw(c, w, h, foil, cord, 18)
	});
	const m = chased(mats.gold, r, 0.9);
	m.metalness = 0.55;
	m.roughness = 0.5;
	return m;
}

type RingSwordSpec = {
	name: string;
	emblem: Emblem | 'dragonhead' | 'three' | 'none';
	ring?: 'beaded' | 'plain';
	metal: THREE.MeshPhysicalMaterial;
	grip: THREE.Material;
	/** Bands at each end of the grip, if they differ from the plain metal. */
	ends?: THREE.Material;
	/** Whole length, butt to point; the handle takes a quarter of it. */
	length?: number;
	ringR?: number;
	/** A line of enamel let into the fuller. */
	fuller?: THREE.Material;
	/** A beast mask on the pommel band (the Grand Commander's haetae). */
	mask?: boolean;
};

/**
 * One ring sword. The handle (ring, band, grip, collar) is a quarter of the whole and the blade three
 * quarters; the blade is ground to a wedge, its back straight and its edge sweeping up to the point.
 */
export function ringSword(mats: RelicMats, o: RingSwordSpec): THREE.Group {
	const g = new THREE.Group();
	g.name = o.name;
	const L = o.length ?? 0.86;
	const R = o.ringR ?? 0.0275;
	const SX = 1.2;
	const SZ = 0.68;
	const ringY = R;

	if (o.emblem === 'three') {
		// 삼루: three rings joined as a clover, the single ring outermost and the pair against the band
		for (const [x, y] of [
			[0, -0.0125],
			[-0.0148, 0.012],
			[0.0148, 0.012]
		] as const) {
			const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.004, 14, 44), o.metal);
			loop.position.set(x, ringY + y, 0);
			loop.scale.z = 0.86;
			loop.castShadow = true;
			g.add(loop);
			const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0011, 8, 44), o.metal);
			rim.position.set(x, ringY + y, 0.0036);
			g.add(rim, rim.clone().translateZ(-0.0072));
		}
	} else {
		const ring = ringBody(R, o.ring ?? 'beaded', o.metal);
		ring.group.position.y = ringY;
		g.add(ring.group);
		if (o.emblem === 'dragonhead') {
			// a single dragon's head on a short neck, the form of King Muryeong's sword
			const s = ring.inner * 1.5;
			const head = dragonHead(o.metal, s, mats.jadeGreen);
			head.position.set(-ring.inner * 0.78, ringY + ring.inner * 0.06, 0);
			head.scale.z = 0.5;
			g.add(head);
			const neck = new Figure(ring.inner, 0.0062, o.metal);
			neck.stroke(
				[
					[-0.5, 0.1],
					[-0.86, 0.3],
					[-0.72, 0.7],
					[-0.3, 0.92]
				],
				[0.16, 0.15, 0.13, 0.1]
			);
			neck.g.position.y = ringY;
			g.add(neck.g);
		} else if (o.emblem !== 'none') {
			const fig = emblem(o.emblem, ring.inner * 0.98, 0.0058, o.metal, mats.jadeGreen);
			fig.position.y = ringY;
			g.add(fig);
		}
	}

	// the band under the ring, with its tongue over the grip
	const bandY = ringY * 2 - 0.0065;
	const band = ovalTube(0.0152, 0.0162, 0.021, SX, SZ, o.ends ?? o.metal, 0.0004);
	band.position.y = bandY;
	g.add(band);
	for (const y of [bandY + 0.0012, bandY + 0.0198]) {
		const cord = ovalRing(0.0163, 0.001, SX, SZ, o.metal);
		cord.position.y = y;
		g.add(cord);
	}
	tongues(g, bandY + 0.0205, 1, 0.0078, 0.012, 0.0144 * SZ + 0.0006, o.metal);
	if (o.mask) {
		// the haetae: a horned lion's mask on each face of the band
		for (const s of [1, -1]) {
			const mask = new THREE.Group();
			mask.position.set(0, bandY + 0.0105, s * (0.016 * SZ + 0.0004));
			const face = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 16, 12), o.metal);
			face.scale.set(1.15, 0.95, 0.5);
			mask.add(face);
			const horn = new THREE.Mesh(new THREE.ConeGeometry(0.0016, 0.0066, 8), o.metal);
			horn.position.y = 0.0074;
			mask.add(horn);
			const snout = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 10, 8), o.metal);
			snout.position.set(0, -0.0022, s * 0.0026);
			snout.scale.set(1.3, 0.8, 0.8);
			mask.add(snout);
			for (const x of [1, -1]) {
				const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0011, 8, 6), mats.garnet);
				eye.position.set(x * 0.003, 0.0016, s * 0.0029);
				mask.add(eye);
				const curl = new THREE.Mesh(new THREE.TorusGeometry(0.002, 0.0007, 6, 14, Math.PI * 1.5), o.metal);
				curl.position.set(x * 0.0072, 0.001, s * 0.001);
				curl.rotation.z = x > 0 ? 0 : Math.PI;
				mask.add(curl);
			}
			g.add(mask);
		}
	}

	const handle = L / 4;
	const gripY = bandY + 0.021;
	const gripLen = handle - gripY - 0.022;
	const grip = ovalTube(0.0138, 0.0143, gripLen, SX, SZ, o.grip, 0.0008);
	grip.position.y = gripY;
	g.add(grip);

	// the collar: a thin gold band with a tongue back over the grip, and no guard
	const collarY = gripY + gripLen;
	const collar = ovalTube(0.0158, 0.0152, 0.022, SX * 1.03, SZ, o.ends ?? o.metal, 0.0004);
	collar.position.y = collarY;
	g.add(collar);
	for (const y of [collarY + 0.0012, collarY + 0.0208]) {
		const cord = ovalRing(0.0161, 0.001, SX * 1.03, SZ, o.metal);
		cord.position.y = y;
		g.add(cord);
	}
	tongues(g, collarY + 0.0006, -1, 0.0074, 0.0115, 0.0143 * SZ + 0.0006, o.metal);

	const base = collarY + 0.022;
	const len = L - base;
	const HALF = 0.0152;
	const THICK = 0.0072;
	const steel = new THREE.Mesh(bladeGeo({ len, half: HALF, thick: THICK, tip: 0.058, kind: 'single', taper: 0.95 }), mats.blade);
	steel.position.y = base;
	steel.castShadow = true;
	g.add(steel);
	// a seat of gold where the blade leaves the collar
	const seat = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.0012, 0.0052, THICK + 0.0016), o.metal);
	seat.position.y = base + 0.0026;
	g.add(seat);
	// the fuller: a narrow groove along the back of each flat, two thirds of the blade
	for (const s of [1, -1]) {
		const groove = new THREE.Mesh(new THREE.PlaneGeometry(0.0034, len * 0.64), o.fuller ?? mats.darkIron);
		groove.material = (o.fuller ?? mats.darkIron).clone();
		(groove.material as THREE.MeshPhysicalMaterial).polygonOffset = true;
		(groove.material as THREE.MeshPhysicalMaterial).polygonOffsetFactor = -2;
		(groove.material as THREE.MeshPhysicalMaterial).polygonOffsetUnits = -2;
		groove.material.userData.owned = true;
		groove.position.set(-HALF + 0.0062, base + 0.014 + len * 0.32, s * THICK * 0.462);
		if (s < 0) groove.rotation.y = Math.PI;
		g.add(groove);
	}
	return g;
}

/** The sword every Samhan kingdom shares: a phoenix in a beaded ring, black cord crossed over gold. */
export function ringPommelSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, { name: 'crown-hwandudaedo', emblem: 'phoenix', metal: mats.gold, grip: cordGrip(mats, '#141318', '#c89b3c') });
}

/**
 * King Muryeong's sword (용봉문 환두대도, Gongju National Museum, 82 cm). A single dragon's head inside a
 * plain ring; the grip wound in alternate gold and silver wire between two gilt bands of tortoise-shell
 * cells, a phoenix in each cell.
 */
export function muryeongSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, {
		name: 'crown-muryeong-sword',
		emblem: 'dragonhead',
		ring: 'plain',
		metal: mats.gold,
		grip: wireWrap(mats, '#f1cd7c', '#e8e8e4', 46),
		ends: tortoiseBand(mats, mats.gold, 6, 2),
		length: 0.82,
		ringR: 0.029
	});
}

/** Silla three-ring sword (삼루환두대도): a clover of three rings at the butt and a grip sheathed in punched silver scales. */
export function threeRingSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, { name: 'crown-three-ring', emblem: 'three', metal: mats.giltBronze, grip: scaleSheath(mats, mats.silver), length: 0.88, ringR: 0.0245 });
}

/* ------------------------------------------------------------------ racks */

type RackSword = { spec: RingSwordSpec; ribbon: string; sheen: string };

/**
 * Swords stood in a black lacquer rack, points down in a slotted foot and rings up at eye level, each
 * with a silk ribbon tied through its ring.
 */
function swordRack(mats: RelicMats, name: string, swords: RackSword[]): THREE.Group {
	const g = new THREE.Group();
	g.name = name;
	const PITCH = 0.125;
	const width = PITCH * (swords.length - 1) + 0.16;
	const lac = mats.lacquer;
	const tallest = Math.max(...swords.map((s) => s.spec.length ?? 0.86));
	const foot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.15), lac);
	foot.position.y = 0.025;
	foot.castShadow = true;
	foot.receiveShadow = true;
	g.add(foot);
	const RAIL = tallest * 0.56;
	for (const s of [1, -1]) {
		const post = new THREE.Mesh(new THREE.BoxGeometry(0.026, RAIL + 0.03, 0.026), lac);
		post.position.set(s * (width / 2 - 0.013), (RAIL + 0.03) / 2 + 0.04, -0.045);
		post.castShadow = true;
		g.add(post);
		const cap = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), mats.gold);
		cap.position.set(s * (width / 2 - 0.013), RAIL + 0.082, -0.045);
		g.add(cap);
	}
	const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.022, 0.022), lac);
	rail.position.set(0, RAIL + 0.04, -0.045);
	rail.castShadow = true;
	g.add(rail);
	for (const y of [0.052, 0.002]) {
		const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.004, 0.004, 0.154), mats.gold);
		trim.position.y = y;
		g.add(trim);
	}

	swords.forEach((sw, i) => {
		const x = (i - (swords.length - 1) / 2) * PITCH;
		const L = sw.spec.length ?? 0.86;
		const sword = ringSword(mats, sw.spec);
		// point down into the foot, ring up
		sword.rotation.z = Math.PI;
		sword.position.set(x, L + 0.034, 0);
		g.add(sword);
		// a brass fork on the rail holds the blade
		const fork = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 8, 20, Math.PI), mats.bronze);
		fork.rotation.x = Math.PI / 2;
		fork.position.set(x, RAIL + 0.04, -0.012);
		g.add(fork);
		const socket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.006, 0.016), mats.bronze);
		socket.position.set(x, 0.053, 0);
		g.add(socket);
		// the ribbon: knotted through the ring and left to hang beside the grip
		const silk = silkMaterial(mats.kit, sw.ribbon, sw.sheen, { damask: false, roughness: 0.5 });
		const top = L + 0.034 - 0.012;
		for (const [side, drop, w] of [
			[1, 0.24, 0.016],
			[-1, 0.19, 0.014]
		] as const) {
			const tail = new THREE.Mesh(
				stripGeo({
					spine: [
						new THREE.Vector3(x + side * 0.006, top, 0.006),
						new THREE.Vector3(x + side * 0.03, top - drop * 0.18, 0.022),
						new THREE.Vector3(x + side * 0.034, top - drop * 0.6, 0.026),
						new THREE.Vector3(x + side * 0.03, top - drop, 0.024)
					],
					width: (t) => w * (0.6 + 0.4 * Math.min(1, t * 5)),
					face: new THREE.Vector3(0, 0, 1),
					camber: 0.12,
					twist: side * 0.8,
					sway: 0.02,
					swayPow: 1.4,
					segU: 4,
					segV: 26,
					uv: 'metres'
				}),
				silk
			);
			tail.castShadow = true;
			g.add(tail);
		}
		const knot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), silk);
		knot.position.set(x, top, 0.006);
		knot.scale.set(1.3, 0.9, 0.9);
		g.add(knot);
	});
	return g;
}

/** The five Crow Blades by the direction each one keeps; `centre` is the Grand Commander's own. */
export type CrowBladeId = 'east' | 'north' | 'centre' | 'south' | 'west';

const CROW_BLADES: Record<CrowBladeId, { cord: string; ribbon: string; sheen: string; extra?: Partial<RingSwordSpec> }> = {
	east: { cord: '#16263f', ribbon: '#1f55a8', sheen: '#8fbcff' },
	north: { cord: '#0e0e12', ribbon: '#15151a', sheen: '#6a6a80' },
	centre: { cord: '#3a2a10', ribbon: '#c9981c', sheen: '#ffe08a', extra: { mask: true, length: 0.92, ringR: 0.03 } },
	south: { cord: '#4a1014', ribbon: '#a81c22', sheen: '#ff8478' },
	west: { cord: '#d8d2c2', ribbon: '#ece6d6', sheen: '#ffffff' }
};
export const CROW_BLADE_ORDER: CrowBladeId[] = ['east', 'north', 'centre', 'south', 'west'];

function crowBladeSpec(mats: RelicMats, id: CrowBladeId): RingSwordSpec {
	const b = CROW_BLADES[id];
	return { name: `sword-${id}`, emblem: 'crow', metal: mats.gold, grip: cordGrip(mats, b.cord, '#c89b3c'), ...b.extra };
}

/** One of the five Crow Blades, as it stands in the rack and as Gesomun wears it. */
export function crowBlade(mats: RelicMats, id: CrowBladeId): THREE.Group {
	return ringSword(mats, crowBladeSpec(mats, id));
}

/** How long a Crow Blade is, butt to point. */
export function crowBladeLength(id: CrowBladeId): number {
	return CROW_BLADES[id].extra?.length ?? 0.86;
}

/**
 * The five swords of Yeon Gesomun (오도, 身佩五刀). The Tang histories say he wore five blades on his
 * body and no one dared look up at him. In the chronicle they are the four cardinal Crow Blades of the
 * march commanders and the Grand Commander's own, taken at the banquet of 642. Every ring holds the
 * three-legged crow; the ribbons are the colours of the five directions. From the viewer's left: East
 * (blue, his own), North (black), the Grand Commander's (yellow, with the haetae mask on its band, the
 * longest), South (red), West (white).
 */
export function gesomunFiveSwords(mats: RelicMats): THREE.Group {
	return swordRack(
		mats,
		'crown-gesomun-swords',
		CROW_BLADE_ORDER.map((id) => ({ spec: crowBladeSpec(mats, id), ribbon: CROW_BLADES[id].ribbon, sheen: CROW_BLADES[id].sheen }))
	);
}

const horseSpec = (mats: RelicMats): RingSwordSpec => ({ name: 'sword-horse', emblem: 'horse', ring: 'plain', metal: mats.gold, grip: cordGrip(mats, '#141318', '#c89b3c') });
const seaDragonSpec = (mats: RelicMats): RingSwordSpec => ({ name: 'sword-dragon', emblem: 'dragon', ring: 'plain', metal: mats.gold, grip: cordGrip(mats, '#12203a', '#c89b3c'), length: 0.9, ringR: 0.03 });
const lotusSpec = (mats: RelicMats): RingSwordSpec => ({ name: 'sword-lotus', emblem: 'lotus', ring: 'plain', metal: mats.gold, grip: cordGrip(mats, '#141318', '#c89b3c') });

/** Bidam's heavenly-horse sword (천마검), as it stands in the pommel rack. */
export function heavenlyHorseSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, horseSpec(mats));
}

/** Munmu's sea-dragon sword (해룡검), as it stands in the pommel rack. */
export function seaDragonSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, seaDragonSpec(mats));
}

/** The lotus-ring sword of the Baekje court, as it stands in the pommel rack. */
export function lotusSword(mats: RelicMats): THREE.Group {
	return ringSword(mats, lotusSpec(mats));
}

/**
 * Three named ring swords of the chronicle, to show their pommels side by side: Bidam's heavenly-horse
 * sword (천마검), Munmu's sea-dragon sword (해룡검) and the lotus ring of the Baekje court (the ring of
 * Sunchung and Hungsu). The horse, dragon and lotus stand in plain brushed rings.
 */
export function pommelRack(mats: RelicMats): THREE.Group {
	return swordRack(mats, 'crown-pommel-rack', [
		{ spec: horseSpec(mats), ribbon: '#1f4c9e', sheen: '#7fb0ff' },
		{ spec: seaDragonSpec(mats), ribbon: '#1f4c9e', sheen: '#7fb0ff' },
		{ spec: lotusSpec(mats), ribbon: '#b8741a', sheen: '#ffd57e' }
	]);
}

/* ------------------------------------------------------------------ the Treasure Sword of Yushin */

/** The sword's incantation, read down the blade in gold: the text the later Joseon tiger swords (사인검) carry. */
const SAINGEOM_TEXT = '乾降精坤援靈日月象岡澶形撝雷電運玄坐推山惡玄斬貞';

/**
 * Where "down" lies for a sword on the hall's cradles, in the sword's own frame: it rests with its
 * point raised 20°, so a ribbon tied to it falls toward +X and a little toward the butt.
 */
const LYING_DOWN = new THREE.Vector3(0.94, -0.342, 0);

/** A silk ribbon tied at `at` on a lying sword and left to hang. */
function hangingRibbon(at: THREE.Vector3, drop: number, width: number, lean: number, twist: number, mat: THREE.Material): THREE.Mesh {
	const side = new THREE.Vector3(-LYING_DOWN.y, LYING_DOWN.x, 0);
	const p = (t: number, off: number, z: number) => at.clone().addScaledVector(LYING_DOWN, drop * t).addScaledVector(side, off).add(new THREE.Vector3(0, 0, z));
	const m = new THREE.Mesh(
		stripGeo({
			spine: [p(0, 0, 0.012), p(0.25, lean * 0.6, 0.022), p(0.62, lean, 0.016), p(1, lean * 0.7, 0.02)],
			width: (t) => width * (0.55 + 0.45 * Math.min(1, t * 4)) * (1 + 0.25 * t),
			face: new THREE.Vector3(0, 0, 1),
			camber: 0.14,
			twist,
			sway: 0.024,
			swayPow: 1.3,
			segU: 5,
			segV: 30,
			uv: 'metres'
		}),
		mat
	);
	m.castShadow = true;
	return m;
}

/**
 * Treasure Sword of Yushin (보검, `obj_treasure_sword.png`). The Kim line's fish sword made a king's: a
 * straight double-edged blade of blued steel with bright edges, the Seven Stars of the Dipper let into
 * one face in gold and joined by a gold line, and the sword's incantation down the other. Gaya's twin
 * fish stand in the ring and again in a gold roundel at the root of the blade. A lotus cup of two rows
 * of petals guards the hand, the grip is rose gold chased with tiger stripes, and ribbons of Silla blue
 * are tied at the guard and through the ring.
 */
export function treasureSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-saingeom';
	const gold = mats.gold;
	const rose = mats.giltBronze;
	const blue = silkMaterial(mats.kit, '#1f4c9e', '#8fbcff', { damask: false, roughness: 0.5 });

	const R = 0.03;
	const ring = ringBody(R, 'beaded', gold);
	ring.group.position.y = R;
	g.add(ring.group);
	const fish = emblem('fish', ring.inner * 0.98, 0.0062, gold, mats.jadeGreen);
	fish.position.y = R;
	g.add(fish);

	const stripes = relief(mats.kit, 256, 512, {
		wrap: true,
		strength: 3.2,
		height: (c, w, h) => {
			c.strokeStyle = '#ffffff';
			c.lineCap = 'round';
			// tiger stripes: broken, forked bars that wrap the grip
			for (let i = 0; i < 16; i++) {
				const y = (i + 0.5) * (h / 16);
				c.lineWidth = 9 - (i % 3) * 2;
				c.beginPath();
				c.moveTo(-10, y - 12);
				c.bezierCurveTo(w * 0.3, y + 16, w * 0.55, y - 20, w * 0.72, y + 4);
				c.stroke();
				c.lineWidth = 5;
				c.beginPath();
				c.moveTo(w * 0.5, y - 8);
				c.quadraticCurveTo(w * 0.8, y - 20, w + 10, y - 6);
				c.stroke();
			}
			// a fine ground of hair between the bars
			c.strokeStyle = 'rgba(255,255,255,0.3)';
			c.lineWidth = 1;
			for (let x = 0; x < w; x += 4) {
				c.beginPath();
				c.moveTo(x, 0);
				c.lineTo(x + 3, h);
				c.stroke();
			}
		},
		color: (c, w, h) => {
			c.fillStyle = '#3a1c14';
			c.fillRect(0, 0, w, h);
			c.strokeStyle = '#e9a880';
			c.lineCap = 'round';
			for (let i = 0; i < 16; i++) {
				const y = (i + 0.5) * (h / 16);
				c.lineWidth = 9 - (i % 3) * 2;
				c.beginPath();
				c.moveTo(-10, y - 12);
				c.bezierCurveTo(w * 0.3, y + 16, w * 0.55, y - 20, w * 0.72, y + 4);
				c.stroke();
				c.lineWidth = 5;
				c.beginPath();
				c.moveTo(w * 0.5, y - 8);
				c.quadraticCurveTo(w * 0.8, y - 20, w + 10, y - 6);
				c.stroke();
			}
		}
	});
	const SX = 1.18;
	const SZ = 0.76;
	const bandY = R * 2 - 0.0065;
	const band = ovalTube(0.0156, 0.0166, 0.022, SX, SZ, rose, 0.0004);
	band.position.y = bandY;
	g.add(band);
	tongues(g, bandY + 0.0215, 1, 0.008, 0.013, 0.0152 * SZ + 0.0006, rose);
	const gripY = bandY + 0.022;
	const grip = ovalTube(0.0146, 0.0152, 0.128, SX, SZ, chased(rose, stripes, 0.9), 0.0012);
	grip.position.y = gripY;
	g.add(grip);
	for (const y of [bandY + 0.001, gripY, gripY + 0.043, gripY + 0.086, gripY + 0.128]) {
		const cord = ovalRing(0.0162, 0.0011, SX, SZ, gold);
		cord.position.y = y;
		g.add(cord);
	}

	// the lotus cup: a boss with a beaded rim, an outer row of ten petals laid back and an inner row standing
	const guardY = gripY + 0.136;
	const guard = new THREE.Group();
	guard.position.y = guardY;
	const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.0175, 0.016, 40), rose);
	boss.scale.set(1.2, 1, 0.8);
	guard.add(boss);
	const rim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0016, 8, 6), gold, 36);
	const m4 = new THREE.Matrix4();
	for (let i = 0; i < 36; i++) {
		const a = (i / 36) * Math.PI * 2;
		rim.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * 0.0256, 0.0084, Math.sin(a) * 0.0171));
	}
	guard.add(rim);
	for (const [count, rad, tilt, w, h, turn, y] of [
		[10, 0.024, -1.32, 0.0105, 0.024, 0, 0.001],
		[10, 0.018, -0.72, 0.0085, 0.018, Math.PI / 10, 0.004]
	] as const) {
		for (let i = 0; i < count; i++) {
			const a = (i / count) * Math.PI * 2 + turn;
			const petal = new THREE.Mesh(sheet(budShape(w, h), 0.0036, 8), rose);
			petal.position.set(Math.cos(a) * rad * 1.15, y, Math.sin(a) * rad * 0.78);
			petal.rotation.order = 'YXZ';
			petal.rotation.y = -a + Math.PI / 2;
			petal.rotation.x = tilt;
			petal.castShadow = true;
			guard.add(petal);
			// a raised vein down each petal
			const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, h * 0.8, 5), gold);
			vein.position.set(0, h * 0.45, 0.002);
			petal.add(vein);
		}
	}
	g.add(guard);

	// Silla-blue silk bound above the guard and through the ring, the ends left to hang
	const wrap = ovalTube(0.0182, 0.0174, 0.022, 1.16, 0.78, blue);
	wrap.position.y = guardY + 0.011;
	g.add(wrap);
	g.add(hangingRibbon(new THREE.Vector3(0.012, guardY + 0.022, 0), 0.2, 0.03, 0.03, 0.9, blue));
	g.add(hangingRibbon(new THREE.Vector3(0.014, guardY + 0.016, 0), 0.16, 0.026, -0.035, -1.1, blue));
	g.add(hangingRibbon(new THREE.Vector3(0.02, R * 0.6, 0), 0.14, 0.024, 0.02, 0.7, blue));
	g.add(hangingRibbon(new THREE.Vector3(0.02, R * 0.5, 0), 0.1, 0.02, -0.03, -0.8, blue));

	const LEN = 0.6;
	const Y0 = guardY + 0.03;
	const blade = new THREE.Mesh(bladeGeo({ len: LEN, half: 0.017, thick: 0.0078, tip: 0.06, kind: 'diamond', taper: 0.86 }), mats.bluedSteel);
	blade.position.y = Y0;
	blade.castShadow = true;
	g.add(blade);
	const edge = new THREE.Mesh(bladeGeo({ len: LEN + 0.002, half: 0.018, thick: 0.002, tip: 0.062, kind: 'lens', taper: 0.86 }), mats.blade);
	edge.position.y = Y0;
	g.add(edge);
	// a bright ridge down the middle of each face
	for (const s of [1, -1]) {
		const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.0012, LEN - 0.07, 0.0006), mats.blade);
		ridge.position.set(0, Y0 + (LEN - 0.07) / 2, s * 0.0037);
		g.add(ridge);
	}
	// the twin fish again, a gold roundel at the root of the blade on both faces
	for (const s of [1, -1]) {
		const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.0012, 36), gold);
		disc.rotation.x = Math.PI / 2;
		disc.position.set(0, Y0 + 0.03, s * 0.0036);
		g.add(disc);
		const seal = emblem('fish', 0.0104, 0.0018, gold, mats.jadeGreen);
		seal.position.set(0, Y0 + 0.03, s * 0.0046);
		g.add(seal);
		const ringlet = new THREE.Mesh(new THREE.TorusGeometry(0.0116, 0.0009, 8, 36), gold);
		ringlet.position.set(0, Y0 + 0.03, s * 0.0044);
		g.add(ringlet);
	}

	// front: the Seven Stars, joined; back: the incantation. Both are gold let into the steel.
	const stars = relief(mats.kit, 128, 1024, {
		height: () => {},
		cut: (c, w, h) => {
			c.strokeStyle = '#fff';
			c.fillStyle = '#fff';
			c.lineWidth = 3;
			const pts: Pt[] = [];
			// the bowl (four) and the handle (three) of the Dipper
			const DIPPER: Pt[] = [
				[0.3, 0.92],
				[0.7, 0.86],
				[0.72, 0.74],
				[0.32, 0.7],
				[0.42, 0.55],
				[0.55, 0.4],
				[0.36, 0.24]
			];
			for (const [u, v] of DIPPER) pts.push([u * w, v * h]);
			c.beginPath();
			pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
			c.lineTo(pts[3][0], pts[3][1]);
			c.stroke();
			for (const [x, y] of pts) {
				c.beginPath();
				c.arc(x, y, 15, 0, Math.PI * 2);
				c.fill();
			}
			// clouds at either end of the stars
			for (const y of [h * 0.08, h * 0.985]) {
				c.lineWidth = 4;
				for (let k = 0; k < 3; k++) {
					c.beginPath();
					c.arc(w * (0.3 + k * 0.2), y + (k % 2) * 8, 12, Math.PI, Math.PI * 2.6);
					c.stroke();
				}
			}
		}
	});
	const words = relief(mats.kit, 128, 2048, {
		height: () => {},
		cut: (c, w, h) => {
			c.fillStyle = '#fff';
			c.font = '500 62px "Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "Songti SC", "Noto Serif KR", serif';
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			const pitch = (h - 60) / SAINGEOM_TEXT.length;
			for (let i = 0; i < SAINGEOM_TEXT.length; i++) c.fillText(SAINGEOM_TEXT[i], w / 2, 30 + pitch * (i + 0.5));
		}
	});
	[stars, words].forEach((r, i) => {
		const inlay = chased(gold, r, 0);
		inlay.emissive = new THREE.Color('#7a5410');
		inlay.emissiveIntensity = 0.5;
		inlay.polygonOffset = true;
		inlay.polygonOffsetFactor = -2;
		inlay.polygonOffsetUnits = -2;
		inlay.side = THREE.FrontSide;
		const face = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.44), inlay);
		face.position.set(0, Y0 + 0.285, (i ? -1 : 1) * 0.0041);
		if (i) face.rotation.y = Math.PI;
		g.add(face);
	});
	return g;
}

/* ------------------------------------------------------------------ the Seven-Branched Sword */

/** The blade's outline: a straight double-edged body, a leaf point, and six hooked branches, three a side. */
function chiljidoOutline(): Pt[] {
	const HW = 0.0148;
	const LEN = 0.655;
	const BW = 0.0128;
	const R = 0.046;
	const RISE = 0.094;
	/** One branch on the right-hand edge, traced going up: out along the under-side, round the tip, back along the inside. */
	const branch = (y0: number): Pt[] => {
		const outer: Pt[] = [];
		const inner: Pt[] = [];
		for (let i = 0; i <= 14; i++) {
			const a = -Math.PI / 2 + (i / 14) * (Math.PI / 2);
			outer.push([HW + Math.cos(a) * (R + BW / 2), y0 + R + Math.sin(a) * (R + BW / 2)]);
			inner.push([HW + Math.cos(a) * (R - BW / 2), y0 + R + Math.sin(a) * (R - BW / 2)]);
		}
		const top = y0 + RISE;
		const tip: Pt[] = [];
		// the branch ends in a short blunt point, a little toward the blade
		for (let i = 0; i <= 10; i++) {
			const a = (i / 10) * Math.PI;
			tip.push([HW + R + Math.cos(a) * (BW / 2) - 0.0012 * Math.sin(a), top + Math.sin(a) * BW * 1.05]);
		}
		return [...outer, ...tip, ...inner.reverse()];
	};
	const side = (roots: number[]): Pt[] => {
		const path: Pt[] = [[HW, 0]];
		for (const y0 of roots) path.push(...branch(y0));
		for (let i = 0; i <= 12; i++) {
			const t = i / 12;
			path.push([HW * 0.97 * Math.pow(Math.cos(t * Math.PI * 0.5), 0.75), LEN - 0.075 + 0.075 * Math.sin(t * Math.PI * 0.5)]);
		}
		return path;
	};
	const right = side([0.205, 0.35, 0.495]);
	const left = side([0.135, 0.28, 0.425])
		.map(([x, y]): Pt => [-x, y])
		.reverse();
	return [...right, ...left.slice(1)];
}

/**
 * Seven-Branched Sword (칠지도, Baekje, dated 369; Isonokami Shrine, `obj_chiljido.png`). Shown as it was
 * made, not as it survives: bright grey iron ground to an edge all round, a straight blade with a leaf
 * point, and six branches that leave it at right angles, three a side and staggered, each bending up to
 * stand beside the blade. Gold wire is hammered into both faces between ruled lines: 34 characters on
 * the front, 27 on the back. The original is a bare 74.9 cm with a tang and no fitting; the chronicle
 * gives it a short black lacquer hilt with a gold collar and cap.
 */
export function sevenBranchedSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chiljido';
	const THICK = 0.0054;
	const iron = mats.greyIron.clone();
	// satin, not mirror: a flat plate of pure metal shows only the dark of the room, so some of its light is its own
	iron.color.set('#dfe3e7');
	iron.metalness = 0.58;
	iron.roughness = 0.38;
	iron.normalScale.multiplyScalar(0.5);
	iron.userData.owned = true;

	const geo = edgedPlate(poly(chiljidoOutline()), THICK, 0.0034, 6);
	planarUV(geo, [-0.08, 0, 0.08, 0.66]);
	geo.computeVertexNormals();
	const blade = new THREE.Mesh(geo, iron);
	blade.castShadow = true;
	g.add(blade);

	// the inscriptions: gold wire in cut grooves, one column a face between two ruled lines
	[CHILJIDO_FRONT, CHILJIDO_BACK].forEach((text, i) => {
		const r = relief(mats.kit, 160, 4096, {
			height: () => {},
			cut: (c, w, h) => {
				c.strokeStyle = '#fff';
				c.fillStyle = '#fff';
				c.lineWidth = 2.4;
				for (const x of [22, w - 22]) {
					c.beginPath();
					c.moveTo(x, 10);
					c.lineTo(x, h - 10);
					c.stroke();
				}
				c.font = '500 96px "Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "Noto Serif KR", "Songti SC", serif';
				c.textAlign = 'center';
				c.textBaseline = 'middle';
				const pitch = (h - 60) / text.length;
				for (let k = 0; k < text.length; k++) {
					const y = 30 + pitch * (k + 0.5);
					if (text[k] === '△') {
						// a character too worn to read: a few flecks of wire
						for (let q = 0; q < 5; q++) c.fillRect(w / 2 - 24 + ((q * 37) % 48), y - 30 + ((q * 53) % 60), 10, 3);
						continue;
					}
					c.fillText(text[k], w / 2, y);
				}
			}
		});
		const wire = chased(mats.gold, r, 0);
		wire.emissive = new THREE.Color('#7a5410');
		wire.emissiveIntensity = 0.5;
		wire.side = THREE.FrontSide;
		wire.polygonOffset = true;
		wire.polygonOffsetFactor = -2;
		wire.polygonOffsetUnits = -2;
		const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.0215, 0.55), wire);
		inlay.position.set(0, 0.03 + 0.275, (i ? -1 : 1) * (THICK / 2 + 0.00012));
		if (i) inlay.rotation.y = Math.PI;
		g.add(inlay);
	});

	// the chronicle's hilt: black lacquer, a gold collar at the blade and a gold cap
	const SX = 1.25;
	const SZ = 0.66;
	const grip = ovalTube(0.0128, 0.0138, 0.098, SX, SZ, mats.lacquer, 0.0012);
	grip.position.y = -0.1;
	g.add(grip);
	const collar = ovalTube(0.0152, 0.0146, 0.018, SX, SZ, mats.gold, 0.0003);
	collar.position.y = -0.008;
	g.add(collar);
	for (const y of [-0.0075, 0.0095]) {
		const cord = ovalRing(0.0153, 0.001, SX, SZ, mats.gold);
		cord.position.y = y;
		g.add(cord);
	}
	const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0142, 24, 16), mats.gold);
	cap.scale.set(SX, 1.05, SZ);
	cap.position.y = -0.104;
	cap.castShadow = true;
	g.add(cap);
	const capBand = ovalRing(0.0134, 0.0012, SX, SZ, mats.gold);
	capBand.position.y = -0.098;
	g.add(capBand);
	// a small seven-branched sword in gold on each face of the grip
	for (const s of [1, -1]) {
		const motif = new THREE.Group();
		motif.position.set(0, -0.052, s * (0.0134 * SZ + 0.0006));
		const stem = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.05, 0.0008), mats.gold);
		motif.add(stem);
		for (let k = 0; k < 6; k++) {
			const side = k % 2 ? 1 : -1;
			const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0058, 0.0012, 0.0008), mats.gold);
			arm.position.set(side * 0.0034, -0.016 + k * 0.006, 0);
			motif.add(arm);
			const up = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0062, 0.0008), mats.gold);
			up.position.set(side * 0.0058, -0.0135 + k * 0.006, 0);
			motif.add(up);
		}
		g.add(motif);
	}
	return g;
}
