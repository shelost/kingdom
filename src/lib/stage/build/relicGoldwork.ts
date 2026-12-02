import * as THREE from 'three';
import { rng } from './geo';
import { beads, sheet } from './crownModels';
import type { RelicMats } from './relicModels';
import { chased, feather, relief } from './relicSurface';

/**
 * Headbands and gold work at true size (metres): the Iron Headband of Chunji, the Silla thick-ring
 * earrings, the Baekje queen's cap ornaments and the Goguryeo sun-crow plaque.
 */

/* ------------------------------------------------------------------ Tamla: the Iron Headband */

/**
 * Iron Headband of Chunji (천지쇠테, `obj_chunji_band.png`). No helmet: a plain hoop of bright grey iron
 * with rolled rims, a rayed sun boss at the brow with an almond eye of polished iron, and at each
 * temple a tall spray of black-green cock feathers streaked with red over a tuft of down.
 */
export function chunjiHeadband(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chunji-band';
	const R = 0.092;
	const SX = 0.95;
	const SZ = 1.06;
	const H = 0.04;

	// the hoop: a 3 mm wall with a rolled bead at each rim
	const wall: THREE.Vector2[] = [];
	const bead = (y: number, from: number, to: number) => {
		for (let i = 0; i <= 8; i++) {
			const a = from + ((to - from) * i) / 8;
			wall.push(new THREE.Vector2(R + 0.0006 + Math.cos(a) * 0.0032, y + Math.sin(a) * 0.0032));
		}
	};
	wall.push(new THREE.Vector2(R - 0.003, 0.002));
	bead(0.0032, -Math.PI * 0.75, Math.PI * 0.5);
	wall.push(new THREE.Vector2(R, 0.0075), new THREE.Vector2(R + 0.0006, H / 2), new THREE.Vector2(R, H - 0.0075));
	bead(H - 0.0032, -Math.PI * 0.5, Math.PI * 0.75);
	wall.push(new THREE.Vector2(R - 0.003, H - 0.002), new THREE.Vector2(R - 0.003, 0.002));
	const iron = mats.greyIron.clone();
	iron.roughness = 0.3;
	iron.normalScale.multiplyScalar(0.55);
	iron.userData.owned = true;
	const hoop = new THREE.Mesh(new THREE.LatheGeometry(wall, 128), iron);
	hoop.scale.set(SX, 1, SZ);
	hoop.castShadow = true;
	hoop.receiveShadow = true;
	g.add(hoop);
	// the smith's lap at the back, closed with two rivets
	const lap = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0014, R + 0.0014, H - 0.016, 16, 1, true, Math.PI - 0.16, 0.32), iron);
	lap.scale.set(SX, 1, SZ);
	lap.position.y = H / 2;
	g.add(lap);
	beads(g, [new THREE.Vector3(0.007, H * 0.33, -(R + 0.002) * SZ), new THREE.Vector3(0.007, H * 0.67, -(R + 0.002) * SZ)], iron, 0.0022);

	// the sun at the brow: twenty-four rays, long and short by turns, round a domed boss
	const sun = new THREE.Shape();
	for (let i = 0; i < 48; i++) {
		const a = (i / 48) * Math.PI * 2;
		const r = i % 2 ? 0.0165 : i % 4 === 0 ? 0.034 : 0.027;
		if (i === 0) sun.moveTo(Math.cos(a) * r, Math.sin(a) * r);
		else sun.lineTo(Math.cos(a) * r, Math.sin(a) * r);
	}
	sun.closePath();
	const boss = new THREE.Group();
	boss.position.set(0, H / 2, R * SZ + 0.0026);
	const rays = new THREE.Mesh(new THREE.ExtrudeGeometry(sun, { depth: 0.0022, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0012, bevelSegments: 2 }), iron);
	rays.castShadow = true;
	boss.add(rays);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(0.0168, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), iron);
	dome.rotation.x = Math.PI / 2;
	dome.scale.set(1, 0.42, 1);
	dome.position.z = 0.0036;
	boss.add(dome);
	const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0168, 0.0016, 8, 40), iron);
	collar.position.z = 0.0038;
	boss.add(collar);
	const eye = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mats.steel);
	eye.scale.set(0.0062, 0.0112, 0.0042);
	eye.position.z = 0.0098;
	boss.add(eye);
	g.add(boss);

	// feathers: nine to a temple, the tallest in the middle, tips breaking back over the head
	const rand = rng(1105);
	for (const s of [1, -1]) {
		const a = s * 1.42;
		const root = new THREE.Vector3(Math.sin(a) * (R + 0.004) * SX, H * 0.45, Math.cos(a) * (R + 0.004) * SZ);
		// an iron clasp gathers the quills
		const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), iron);
		clasp.scale.set(0.55, 1.15, 1.2);
		clasp.position.copy(root);
		clasp.castShadow = true;
		g.add(clasp);
		const SPRAY: [number, number, number, number][] = [
			// length, fore-aft fan, outward lean, width
			[0.33, 0.0, 0.3, 0.058],
			[0.3, 0.22, 0.36, 0.054],
			[0.29, -0.24, 0.34, 0.054],
			[0.25, 0.46, 0.46, 0.048],
			[0.24, -0.5, 0.44, 0.048],
			[0.2, 0.74, 0.6, 0.042],
			[0.19, -0.8, 0.58, 0.042],
			[0.15, 1.02, 0.78, 0.036],
			[0.14, -1.1, 0.8, 0.036]
		];
		SPRAY.forEach(([len, fan, lean, width], k) => {
			const j = () => (rand() - 0.5) * 0.06;
			// up and out from the temple, the fan spread fore and aft
			const dir = new THREE.Vector3(s * Math.sin(lean), Math.cos(lean), Math.sin(fan) * 0.55 + j()).normalize();
			const side = new THREE.Vector3(s * Math.cos(lean), -Math.sin(lean), 0);
			const p0 = root.clone().addScaledVector(dir, 0.004);
			const p1 = p0.clone().addScaledVector(dir, len * 0.36).addScaledVector(side, len * 0.05);
			const p2 = p0.clone().addScaledVector(dir, len * 0.72).addScaledVector(side, len * (0.04 + j()));
			// the tip curls back in over the wearer
			const p3 = p0.clone().addScaledVector(dir, len).addScaledVector(side, -len * (0.16 + rand() * 0.1));
			p3.z += Math.sin(fan) * len * 0.1;
			const f = feather({
				spine: [p0, p1, p2, p3],
				width: width * (0.94 + rand() * 0.12),
				face: new THREE.Vector3(s * 0.25, 0.1, 1),
				vane: mats.featherRooster,
				quill: mats.quillDark,
				camber: 0.2,
				twist: (rand() - 0.5) * 0.5 + fan * 0.3,
				sway: len * 0.16
			});
			f.position.z = -k * 0.0012;
			g.add(f);
		});
		// the tuft under the hoop: a dozen short saddle feathers hanging out and down
		for (let k = 0; k < 13; k++) {
			const len = 0.05 + rand() * 0.045;
			const yaw = (k / 12 - 0.5) * 2.4;
			const dir = new THREE.Vector3(s * (0.55 + rand() * 0.3), -0.75 - rand() * 0.3, Math.sin(yaw) * 0.7).normalize();
			const p0 = root.clone().add(new THREE.Vector3(0, -0.006, 0));
			const p1 = p0.clone().addScaledVector(dir, len * 0.5).add(new THREE.Vector3(s * len * 0.12, 0, 0));
			const p2 = p0.clone().addScaledVector(dir, len).add(new THREE.Vector3(s * len * 0.3, len * 0.12, 0));
			g.add(
				feather({
					spine: [p0, p1, p2],
					width: 0.017 + rand() * 0.008,
					face: new THREE.Vector3(s * 0.4, 0.3, 1),
					vane: mats.featherRooster,
					quill: mats.quillDark,
					camber: 0.3,
					twist: (rand() - 0.5) * 1.2,
					sway: len * 0.3
				})
			);
		}
	}
	return g;
}

/* ------------------------------------------------------------------ Silla: thick-ring earrings */

/** The pen-nib leaf that ends a Silla earring: a heart drawn out to a point. */
function nibShape(w: number, h: number): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(0, 0);
	s.bezierCurveTo(w * 0.7, -h * 0.02, w, -h * 0.5, w * 0.34, -h * 0.82);
	s.quadraticCurveTo(w * 0.1, -h * 0.94, 0, -h);
	s.quadraticCurveTo(-w * 0.1, -h * 0.94, -w * 0.34, -h * 0.82);
	s.bezierCurveTo(-w, -h * 0.5, -w * 0.7, -h * 0.02, 0, 0);
	return s;
}

/**
 * Thick-ring gold earrings (태환이식, National Treasure 90, from the Bubuchong couple's tomb at Bomun-dong,
 * Gyeongju; 8.7 cm). The fat hollow ring is covered in a tortoise-shell net of gold granules, each
 * hexagon holding a four-petal flower. A link carries a ball made of small rings, skirted with two
 * tiers of heart leaves, and a large nib-shaped leaf hangs at the end. A pair, hung from the top of the ring.
 */
export function sillaEarrings(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-silla-earrings';
	const net = chased(
		mats.gold,
		relief(mats.kit, 512, 256, {
			wrap: true,
			strength: 3.2,
			height: (c, w, h) => {
				c.fillStyle = '#ffffff';
				const dot = (x: number, y: number, r: number) => {
					c.beginPath();
					c.arc(x, y, r, 0, Math.PI * 2);
					c.fill();
				};
				// hexagons outlined grain by grain, two rows offset; each holds a flower of four grains round one
				const cw = w / 8;
				const ch = h / 2;
				for (let row = -1; row <= 2; row++) {
					for (let col = -1; col <= 8; col++) {
						const cx = (col + (row % 2 ? 0.5 : 0)) * cw;
						const cy = (row + 0.5) * ch;
						for (let k = 0; k < 6; k++) {
							const a0 = (k / 6) * Math.PI * 2 + Math.PI / 6;
							const a1 = ((k + 1) / 6) * Math.PI * 2 + Math.PI / 6;
							for (let t = 0; t < 5; t++) {
								const f = t / 5;
								dot(cx + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * cw * 0.56, cy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * ch * 0.66, 4.6);
							}
						}
						for (let k = 0; k < 4; k++) dot(cx + Math.cos((k / 4) * Math.PI * 2) * cw * 0.2, cy + Math.sin((k / 4) * Math.PI * 2) * cw * 0.2, 6.5);
						dot(cx, cy, 4.2);
					}
				}
			}
		}),
		1
	);
	const leafBig = sheet(nibShape(0.0125, 0.03), 0.0006, 16);
	const leafMid = sheet(nibShape(0.0068, 0.0155), 0.0005, 12);
	const leafSmall = sheet(nibShape(0.0034, 0.0078), 0.0004, 10);
	const grain = new THREE.SphereGeometry(0.00055, 6, 5);

	for (const s of [1, -1]) {
		const e = new THREE.Group();
		e.position.x = s * 0.034;
		// the thick ring, 3.8 cm across
		const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0065, 28, 96), net);
		ring.position.y = -0.019;
		ring.castShadow = true;
		e.add(ring);
		// the link passes through it, edge on to the viewer
		const link = new THREE.Mesh(new THREE.TorusGeometry(0.0078, 0.0011, 10, 40), mats.gold);
		link.position.y = -0.0335;
		link.rotation.y = Math.PI / 2;
		e.add(link);
		// the ball of rings: six small hoops round an axis, a band of grains at its waist
		const ballY = -0.0485;
		for (let k = 0; k < 6; k++) {
			const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.0034, 0.00075, 8, 20), mats.gold);
			const a = (k / 6) * Math.PI * 2;
			hoop.position.set(Math.sin(a) * 0.0048, ballY, Math.cos(a) * 0.0048);
			hoop.rotation.y = a;
			e.add(hoop);
		}
		for (const y of [ballY + 0.0046, ballY - 0.0046]) {
			const cap = new THREE.Mesh(new THREE.TorusGeometry(0.0034, 0.0009, 8, 24), mats.gold);
			cap.rotation.x = Math.PI / 2;
			cap.position.y = y;
			e.add(cap);
		}
		const waist = new THREE.InstancedMesh(grain, mats.gold, 40);
		const m = new THREE.Matrix4();
		for (let k = 0; k < 40; k++) {
			const a = (k / 40) * Math.PI * 2;
			waist.setMatrixAt(k, m.makeTranslation(Math.sin(a) * 0.0086, ballY, Math.cos(a) * 0.0086));
		}
		e.add(waist);
		// two tiers of small heart leaves hung round the ball on twisted wire
		for (const [count, y, rad, turn] of [
			[8, ballY + 0.002, 0.0092, 0],
			[8, ballY - 0.004, 0.0088, Math.PI / 8]
		] as const) {
			for (let k = 0; k < count; k++) {
				const a = (k / count) * Math.PI * 2 + turn;
				const leaf = new THREE.Mesh(leafSmall, mats.gold);
				leaf.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
				leaf.rotation.order = 'YXZ';
				leaf.rotation.y = a;
				leaf.rotation.x = -0.28;
				leaf.castShadow = true;
				e.add(leaf);
			}
		}
		// the stem, and the three leaves at the end: one large between two lesser
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.006, 8), mats.gold);
		stem.position.y = ballY - 0.0075;
		e.add(stem);
		const big = new THREE.Mesh(leafBig, mats.gold);
		big.position.set(0, ballY - 0.0085, 0);
		big.castShadow = true;
		e.add(big);
		for (const z of [0.0016, -0.0016]) {
			const mid = new THREE.Mesh(leafMid, mats.gold);
			mid.position.set(0, ballY - 0.0085, z);
			mid.rotation.x = z > 0 ? 0.2 : -0.2;
			e.add(mid);
		}
		// a raised rib of grains down the large leaf
		const rib = new THREE.InstancedMesh(grain, mats.gold, 22);
		for (let k = 0; k < 22; k++) rib.setMatrixAt(k, m.makeTranslation(0, ballY - 0.011 - k * 0.0012, 0.0005));
		e.add(rib);
		g.add(e);
	}
	return g;
}

/* ------------------------------------------------------------------ Baekje: the queen's cap ornaments */

/** A stroked curve through points given in the ornament's own frame: u −1..1 across, v 0..1 up. */
type Pen = { line: (pts: [number, number][], width: number) => void; blob: (u: number, v: number, ru: number, rv: number, turn?: number) => void };

function queenFigure(p: Pen): void {
	// the tang that slid into the cap
	p.line(
		[
			[0, 0],
			[0, 0.13]
		],
		0.2
	);
	// an upturned lotus, seven petals, carrying a vase
	for (let k = -3; k <= 3; k++) p.blob(k * 0.13, 0.145 - Math.abs(k) * 0.006, 0.075, 0.03, k * 0.32);
	p.line(
		[
			[-0.46, 0.168],
			[0.46, 0.168]
		],
		0.05
	);
	p.blob(0, 0.225, 0.2, 0.046);
	p.line(
		[
			[0, 0.26],
			[0, 0.31]
		],
		0.13
	);
	p.line(
		[
			[-0.2, 0.312],
			[0.2, 0.312]
		],
		0.045
	);
	// the stem, and the flame bud that crowns it
	p.line(
		[
			[0, 0.31],
			[0, 0.86]
		],
		0.075
	);
	p.blob(0, 0.9, 0.11, 0.075);
	p.line(
		[
			[0, 0.93],
			[0.03, 0.975],
			[0, 1]
		],
		0.05
	);
	// palmette sprays leaving the stem in pairs: each climbs, rolls over outward and ends in a curl and a leaf
	const sprays: [number, number, number][] = [
		[0.33, 0.92, 0.24],
		[0.45, 0.86, 0.22],
		[0.57, 0.68, 0.19],
		[0.69, 0.48, 0.15],
		[0.79, 0.3, 0.1]
	];
	for (const [v, reach, rise] of sprays) {
		for (const s of [1, -1]) {
			const pts: [number, number][] = [];
			for (let i = 0; i <= 26; i++) {
				const t = i / 26;
				// out and up, then a tight roll at the end
				const roll = Math.max(0, t - 0.62) / 0.38;
				const a = roll * Math.PI * 1.7;
				const u = reach * (0.06 + 0.94 * Math.min(1, t / 0.62)) - Math.sin(a) * reach * 0.17 * roll;
				const y = v + rise * Math.sin(Math.min(1, t / 0.62) * Math.PI * 0.5) + (1 - Math.cos(a)) * rise * 0.26 * roll * -1;
				pts.push([s * u, y]);
			}
			p.line(pts, 0.062);
			// leaves along the spray's back, and one in the roll
			p.blob(s * reach * 0.52, v + rise * 0.9, 0.1, 0.022, s * -0.5);
			p.blob(s * reach * 0.82, v + rise * 1.12, 0.085, 0.02, s * -0.15);
			p.blob(s * reach * 0.36, v + rise * 0.3, 0.07, 0.018, s * 0.7);
		}
	}
	// the flame's outline: tongues licking up the outer edge
	for (const s of [1, -1]) {
		for (let k = 0; k < 6; k++) {
			const v = 0.36 + k * 0.095;
			const u = 0.98 * Math.sin(Math.min(1, (1 - (v - 0.3) / 0.72) * 1.25) * Math.PI * 0.5);
			p.line(
				[
					[s * u * 0.86, v],
					[s * u, v + 0.035],
					[s * u * 0.9, v + 0.085]
				],
				0.04
			);
		}
	}
}

/**
 * The queen's gold cap ornaments (무령왕비 금제관식, National Treasure 155, Gongju National Museum;
 * 22.6 cm by 13.4 cm). A matched pair cut from one thin sheet each: a vase standing on an upturned
 * lotus, palmette sprays rising from it on either side, and a flame bud at the top. Unlike the king's,
 * they carry no spangles and are perfectly symmetrical. They stand at either side of a black silk cap.
 */
export function baekjeQueenOrnaments(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje-queen';
	const W = 0.134;
	const H = 0.226;
	const draw = (c: CanvasRenderingContext2D, w: number, h: number, ink: string, grow: number) => {
		c.strokeStyle = ink;
		c.fillStyle = ink;
		c.lineCap = 'round';
		c.lineJoin = 'round';
		const X = (u: number) => (0.5 + u * 0.47) * w;
		const Y = (v: number) => (1 - (0.01 + v * 0.98)) * h;
		queenFigure({
			line: (pts, width) => {
				c.lineWidth = Math.max(1, width * 0.47 * w * grow);
				c.beginPath();
				pts.forEach(([u, v], i) => (i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))));
				c.stroke();
			},
			blob: (u, v, ru, rv, turn = 0) => {
				c.beginPath();
				c.ellipse(X(u), Y(v), ru * 0.47 * w * grow, rv * h * grow, -turn, 0, Math.PI * 2);
				c.fill();
			}
		});
	};
	const r = relief(mats.kit, 1024, 1728, {
		strength: 2.2,
		cut: (c, w, h) => draw(c, w, h, '#ffffff', 1),
		// the sheet is domed a little along every stem: a narrower, brighter line down the middle of each
		height: (c, w, h) => {
			draw(c, w, h, '#9a9a9a', 0.8);
			draw(c, w, h, '#c8c8c8', 0.42);
		}
	});
	const sheetGold = chased(mats.gold, r, 0.8);

	// the cap: black silk over a stiffened frame, a little taller than the head
	const cap: THREE.Vector2[] = [];
	for (let i = 0; i <= 28; i++) {
		const t = i / 28;
		cap.push(new THREE.Vector2(0.086 * Math.pow(Math.cos(t * Math.PI * 0.5), 0.55), 0.158 * Math.sin(t * Math.PI * 0.5)));
	}
	const hood = new THREE.Mesh(new THREE.LatheGeometry(cap, 64), mats.silk);
	hood.scale.set(0.88, 1, 1.08);
	hood.castShadow = true;
	hood.receiveShadow = true;
	g.add(hood);
	const hem = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.0026, 8, 72), mats.velvet);
	hem.rotation.x = Math.PI / 2;
	hem.scale.set(0.88, 1.08, 1);
	hem.position.y = 0.003;
	g.add(hem);

	for (const s of [1, -1]) {
		const leaf = new THREE.Group();
		leaf.position.set(s * 0.066, 0.05, 0.036);
		leaf.rotation.order = 'YXZ';
		leaf.rotation.y = s * 0.5;
		leaf.rotation.z = -s * 0.13;
		leaf.rotation.x = -0.06;
		for (let i = 0; i < 2; i++) {
			const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), sheetGold);
			face.position.set(0, H / 2, i * -0.0005);
			face.castShadow = i === 0;
			leaf.add(face);
		}
		g.add(leaf);
	}
	return g;
}

/* ------------------------------------------------------------------ Goguryeo: the sun-crow plaque */

/**
 * Gilt-bronze openwork with the three-legged crow (해뚫음무늬 금동장식, from Jinpa-ri tomb 7, Pyongyang;
 * about 13 cm tall and 22.8 cm wide, 6th century). Inside a beaded rim, a ring at the centre holds the
 * sun's three-legged crow. A phoenix flies above it and a dragon climbs at either side through
 * cloud-flames. The pierced sheet was laid over a board covered with the wings of jewel beetles, so
 * the pattern stood in gold on shifting green. Faces +Z.
 */
export function sunCrowPlaque(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-sun-crow';
	const W = 0.228;
	const H = 0.13;
	const figure = (c: CanvasRenderingContext2D, w: number, h: number, ink: string, k: number) => {
		const rand = rng(7);
		c.strokeStyle = ink;
		c.fillStyle = ink;
		c.lineCap = 'round';
		c.lineJoin = 'round';
		const cx = w / 2;
		const base = h * 0.965;
		const rx = w * 0.485;
		const ry = h * 0.93;
		// the rim: a flat arch on a straight foot
		c.lineWidth = w * 0.03 * k;
		c.beginPath();
		c.moveTo(cx - rx, base);
		c.ellipse(cx, base, rx, ry, 0, Math.PI, Math.PI * 2);
		c.closePath();
		c.stroke();
		c.save();
		c.beginPath();
		c.ellipse(cx, base, rx, ry, 0, Math.PI, Math.PI * 2);
		c.closePath();
		c.clip();
		// cloud-flames: hooked tongues streaming up and outward from the centre, filling the field
		c.lineWidth = w * 0.0125 * k;
		for (let i = 0; i < 64; i++) {
			const a = Math.PI * (0.03 + 0.94 * ((i * 0.618) % 1));
			const d = 0.34 + 0.62 * rand();
			const x = cx + Math.cos(a) * rx * d;
			const y = base - Math.sin(a) * ry * d;
			const len = w * (0.035 + rand() * 0.03);
			const out = a + (rand() - 0.5) * 0.9;
			const ex = x + Math.cos(out) * len;
			const ey = y - Math.sin(out) * len;
			c.beginPath();
			c.moveTo(x, y);
			c.quadraticCurveTo(x + Math.cos(out + 0.9) * len * 0.6, y - Math.sin(out + 0.9) * len * 0.6, ex, ey);
			c.stroke();
			c.beginPath();
			c.arc(ex - Math.cos(out - 1.3) * len * 0.2, ey + Math.sin(out - 1.3) * len * 0.2, len * 0.2, 0, Math.PI * 1.5);
			c.stroke();
		}
		// the two dragons: an S of a body climbing each side toward the top, head turned back to the sun
		for (const s of [1, -1]) {
			c.lineWidth = w * 0.03 * k;
			c.beginPath();
			c.moveTo(cx + s * rx * 0.9, base - ry * 0.1);
			c.bezierCurveTo(cx + s * rx * 0.5, base - ry * 0.02, cx + s * rx * 0.86, base - ry * 0.5, cx + s * rx * 0.52, base - ry * 0.5);
			c.bezierCurveTo(cx + s * rx * 0.3, base - ry * 0.5, cx + s * rx * 0.46, base - ry * 0.78, cx + s * rx * 0.3, base - ry * 0.8);
			c.stroke();
			// head with an open jaw and a horn
			c.beginPath();
			c.ellipse(cx + s * rx * 0.25, base - ry * 0.79, w * 0.03 * k, w * 0.017 * k, s * 0.5, 0, Math.PI * 2);
			c.fill();
			c.lineWidth = w * 0.011 * k;
			for (const [dx, dy] of [
				[0.16, 0.9],
				[0.19, 0.7],
				[0.34, 0.92]
			]) {
				c.beginPath();
				c.moveTo(cx + s * rx * 0.25, base - ry * 0.8);
				c.lineTo(cx + s * rx * dx, base - ry * dy);
				c.stroke();
			}
			// four legs, each ending in three claws
			for (const [lx, ly, ang] of [
				[0.74, 0.14, 0.4],
				[0.72, 0.36, 2.4],
				[0.5, 0.56, 0.2],
				[0.42, 0.7, 2.6]
			]) {
				const x = cx + s * rx * lx;
				const y = base - ry * ly;
				const fx = x + s * Math.cos(ang) * w * 0.045;
				const fy = y + Math.sin(ang) * w * 0.03;
				c.lineWidth = w * 0.016 * k;
				c.beginPath();
				c.moveTo(x, y);
				c.lineTo(fx, fy);
				c.stroke();
				c.lineWidth = w * 0.008 * k;
				for (const q of [-0.6, 0, 0.6]) {
					c.beginPath();
					c.moveTo(fx, fy);
					c.lineTo(fx + s * Math.cos(ang + q) * w * 0.018, fy + Math.sin(ang + q) * w * 0.018);
					c.stroke();
				}
			}
		}
		c.restore();
		// the sun: clear the field, then two rings and the crow
		const sy = base - ry * 0.4;
		const sr = h * 0.25;
		c.save();
		c.globalCompositeOperation = ink === '#ffffff' ? 'destination-out' : 'source-over';
		c.fillStyle = ink === '#ffffff' ? '#000' : '#808080';
		c.beginPath();
		c.arc(cx, sy, sr * 1.08, 0, Math.PI * 2);
		c.fill();
		c.restore();
		c.fillStyle = ink;
		c.lineWidth = w * 0.014 * k;
		for (const rr of [sr, sr * 0.8]) {
			c.beginPath();
			c.arc(cx, sy, rr, 0, Math.PI * 2);
			c.stroke();
		}
		// the three-legged crow, in profile to the left: crest, hooked beak, wing lifted, tail swept up
		const u = sr * 0.72;
		c.beginPath();
		c.ellipse(cx + u * 0.05, sy - u * 0.05, u * 0.42 * k, u * 0.25 * k, -0.35, 0, Math.PI * 2);
		c.fill();
		c.beginPath();
		c.arc(cx - u * 0.42, sy - u * 0.4, u * 0.17 * k, 0, Math.PI * 2);
		c.fill();
		c.lineWidth = u * 0.11 * k;
		const stroke = (pts: [number, number][]) => {
			c.beginPath();
			pts.forEach(([x, y], i) => (i ? c.lineTo(cx + x * u, sy + y * u) : c.moveTo(cx + x * u, sy + y * u)));
			c.stroke();
		};
		stroke([[-0.55, -0.4], [-0.82, -0.34], [-0.78, -0.22]]);
		stroke([[-0.4, -0.55], [-0.3, -0.84], [-0.1, -0.78]]);
		stroke([[-0.3, -0.2], [-0.42, -0.36]]);
		stroke([[0.0, -0.25], [0.3, -0.74], [0.62, -0.6]]);
		stroke([[0.1, -0.2], [0.48, -0.5], [0.7, -0.32]]);
		stroke([[0.38, 0.02], [0.78, -0.08], [0.86, -0.36]]);
		stroke([[0.4, 0.1], [0.8, 0.12]]);
		for (const x of [-0.2, 0.04, 0.26]) {
			stroke([[x, 0.12], [x - 0.06, 0.6]]);
			c.lineWidth = u * 0.07 * k;
			stroke([[x - 0.22, 0.66], [x - 0.06, 0.6], [x + 0.1, 0.68]]);
			c.lineWidth = u * 0.11 * k;
		}
		// the phoenix above the sun: wings spread, a long tail streaming to one side
		const py = base - ry * 0.8;
		const v = h * 0.085;
		c.beginPath();
		c.ellipse(cx, py, v * 0.5 * k, v * 0.3 * k, 0, 0, Math.PI * 2);
		c.fill();
		c.lineWidth = v * 0.2 * k;
		const pstroke = (pts: [number, number][]) => {
			c.beginPath();
			pts.forEach(([x, y], i) => (i ? c.lineTo(cx + x * v, py + y * v) : c.moveTo(cx + x * v, py + y * v)));
			c.stroke();
		};
		pstroke([[-0.4, -0.1], [-0.8, -0.5], [-1.05, -0.38]]);
		pstroke([[-0.1, -0.2], [-0.5, -1.0], [-1.3, -0.9]]);
		pstroke([[0.1, -0.2], [0.5, -1.0], [1.3, -0.9]]);
		pstroke([[0.4, 0], [1.2, -0.3], [1.9, 0.2]]);
		pstroke([[0.4, 0.1], [1.1, 0.3], [1.6, 0.7]]);
	};
	const r = relief(mats.kit, 2048, 1168, {
		strength: 2.6,
		cut: (c, w, h) => figure(c, w, h, '#ffffff', 1),
		height: (c, w, h) => {
			figure(c, w, h, '#a4a4a4', 0.8);
			// the rim carries a row of punched beads
			c.fillStyle = '#ffffff';
			for (let i = 0; i <= 70; i++) {
				const a = Math.PI + (i / 70) * Math.PI;
				c.beginPath();
				c.arc(w / 2 + Math.cos(a) * w * 0.485, h * 0.965 + Math.sin(a) * h * 0.93, w * 0.0052, 0, Math.PI * 2);
				c.fill();
			}
			for (let i = 0; i <= 44; i++) {
				c.beginPath();
				c.arc(w * (0.015 + (i / 44) * 0.97), h * 0.965, w * 0.0052, 0, Math.PI * 2);
				c.fill();
			}
		}
	});
	const plateMat = chased(mats.giltWorn, r, 0.9);
	for (let i = 0; i < 3; i++) {
		const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), plateMat);
		face.position.set(0, H / 2, 0.0034 - i * 0.0006);
		face.castShadow = i === 0;
		g.add(face);
	}
	// the backing: a board laid with jewel-beetle wing cases, green turning to violet as the eye moves
	const arch = new THREE.Shape();
	arch.moveTo(-W * 0.482, H * 0.03);
	arch.absellipse(0, H * 0.035, W * 0.482, H * 0.925, Math.PI, 0, true);
	arch.closePath();
	const wings = new THREE.MeshPhysicalMaterial({
		color: '#0c5a3a',
		metalness: 0.85,
		roughness: 0.32,
		iridescence: 1,
		iridescenceIOR: 1.9,
		iridescenceThicknessRange: [220, 520],
		normalMap: mats.kit.brushedN,
		normalScale: new THREE.Vector2(0.9, 0.9),
		envMapIntensity: 1.2
	});
	wings.userData.owned = true;
	const board = new THREE.Mesh(new THREE.ExtrudeGeometry(arch, { depth: 0.002, bevelEnabled: false, curveSegments: 48 }), wings);
	board.receiveShadow = true;
	g.add(board);
	return g;
}
