import * as THREE from 'three';
import { aura, glowing } from './bladeKit';
import { rng } from './geo';
import { budShape, cubicPts, poly, ribbon, sheet, type Pt } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { chased, planarUV, relief, stripGeo, taperedTube } from './relicSurface';

/**
 * Arms at true size (metres), every sword built along +Y from the butt at y = 0 with its flats facing ±Z.
 *
 * Blades are lofted from a real cross-section (a wedge for the single-edged ring swords, a diamond for
 * the double-edged ones) and polished along their length. Hilts carry their own chasing: wound wire,
 * tortoise-shell cells, punched scales. Bronze daggers are cast, not forged: a round midrib and patina.
 */

/* ------------------------------------------------------------------ blades and fittings */

type BladeOpts = {
	len: number;
	/** Half-width at the base. */
	half: number;
	/** Thickness at the spine or the ridge. */
	thick: number;
	/** Length of the point. */
	tip: number;
	kind: 'single' | 'diamond' | 'lens';
	/** Width at the start of the point, as a share of the base. */
	taper?: number;
};

/** A blade lofted from its section, flat-shaded where it is ground flat. Base at y = 0, spine on -X. */
export function bladeGeo(o: BladeOpts): THREE.BufferGeometry {
	const rows = 40;
	const tipRows = 16;
	const taper = o.taper ?? 0.9;
	const ys: { y: number; xl: number; xr: number; t: number }[] = [];
	const straight = o.len - o.tip;
	for (let j = 0; j <= rows; j++) {
		const y = (j / rows) * straight;
		const w = o.half * (1 + (taper - 1) * (j / rows));
		ys.push({ y, xl: o.kind === 'single' ? -o.half : -w, xr: o.kind === 'single' ? -o.half + 2 * w : w, t: o.thick * (1 - 0.18 * (j / rows)) });
	}
	const wTip = o.half * taper;
	for (let j = 1; j <= tipRows; j++) {
		const u = j / tipRows;
		const y = straight + o.tip * u;
		const t = o.thick * 0.82 * (1 - 0.72 * u);
		if (o.kind === 'single') {
			// the edge sweeps up to meet the straight back at the point
			const xr = -o.half + 2 * wTip * Math.pow(Math.cos(u * Math.PI * 0.5), 0.85);
			ys.push({ y, xl: -o.half + 2 * wTip * 0.05 * u * u, xr: Math.max(xr, -o.half + 0.0002), t });
		} else {
			const f = Math.max(0.004, Math.pow(Math.cos(u * Math.PI * 0.5), 0.9));
			ys.push({ y, xl: -wTip * f, xr: wTip * f, t });
		}
	}
	const section = (r: { xl: number; xr: number; t: number }): Pt[] => {
		const w = r.xr - r.xl;
		const mid = (r.xl + r.xr) / 2;
		if (o.kind === 'single')
			return [
				[r.xl, r.t / 2],
				[r.xl + w * 0.4, r.t * 0.47],
				[r.xr, 0],
				[r.xl + w * 0.4, -r.t * 0.47],
				[r.xl, -r.t / 2]
			];
		if (o.kind === 'diamond')
			return [
				[r.xl, 0],
				[mid, r.t / 2],
				[r.xr, 0],
				[mid, -r.t / 2]
			];
		return [
			[r.xl, 0],
			[r.xl + w * 0.22, r.t * 0.4],
			[mid, r.t / 2],
			[r.xr - w * 0.22, r.t * 0.4],
			[r.xr, 0],
			[r.xr - w * 0.22, -r.t * 0.4],
			[mid, -r.t / 2],
			[r.xl + w * 0.22, -r.t * 0.4]
		];
	};
	const pos: number[] = [];
	const uv: number[] = [];
	const put = (p: Pt, y: number) => {
		pos.push(p[0], y, p[1]);
		uv.push(p[0] / 0.05, y / 0.05);
	};
	for (let j = 0; j < ys.length - 1; j++) {
		const a = section(ys[j]);
		const b = section(ys[j + 1]);
		const n = a.length;
		for (let i = 0; i < n; i++) {
			const k = (i + 1) % n;
			put(a[i], ys[j].y);
			put(a[k], ys[j].y);
			put(b[k], ys[j + 1].y);
			put(a[i], ys[j].y);
			put(b[k], ys[j + 1].y);
			put(b[i], ys[j + 1].y);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.computeVertexNormals();
	return g;
}

/** An oval tube (grip, ferrule, collar) with UVs running round it and along it. */
export function ovalTube(r0: number, r1: number, len: number, sx: number, sz: number, mat: THREE.Material, bulge = 0): THREE.Mesh {
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 14; i++) {
		const t = i / 14;
		pts.push(new THREE.Vector2(r0 + (r1 - r0) * t + bulge * Math.sin(t * Math.PI), t * len));
	}
	const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat);
	mesh.scale.set(sx, 1, sz);
	mesh.castShadow = true;
	return mesh;
}

/** A raised cord or moulding round an oval fitting. */
export function ovalRing(r: number, tube: number, sx: number, sz: number, mat: THREE.Material): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 44), mat);
	mesh.rotation.x = Math.PI / 2;
	mesh.scale.set(sx, sz, 1);
	return mesh;
}

/**
 * A small dragon's head, snout along +X and crown along +Y, `s` metres from nape to nose. Cast in the
 * round: a long upturned snout over a dropped jaw, brow ridges, two swept horns, a beard and a mane.
 */
export function dragonHead(mat: THREE.Material, s: number, eye?: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, turn = 0): THREE.Mesh => {
		const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), mat);
		m.position.set(x * s, y * s, z * s);
		m.scale.set(rx * s, ry * s, rz * s);
		m.rotation.z = turn;
		m.castShadow = true;
		g.add(m);
		return m;
	};
	ball(0.3, 0.04, 0, 0.3, 0.24, 0.22); // skull
	ball(0.66, 0.02, 0, 0.3, 0.13, 0.15, 0.1); // upper snout
	ball(0.93, 0.09, 0, 0.1, 0.1, 0.13, 0.5); // upturned nose
	ball(0.6, -0.17, 0, 0.3, 0.07, 0.12, -0.3); // dropped jaw
	ball(0.13, -0.08, 0, 0.16, 0.18, 0.2); // jowl
	for (const z of [1, -1]) {
		ball(0.44, 0.2, z * 0.13, 0.13, 0.07, 0.07, 0.25); // brow ridge
		const e = ball(0.47, 0.13, z * 0.17, 0.045, 0.045, 0.03);
		if (eye) e.material = eye;
		ball(0.93, 0.13, z * 0.07, 0.035, 0.035, 0.035); // nostril
		// horn sweeping back over the neck, and an ear leaf under it
		const horn = new THREE.Mesh(
			taperedTube([new THREE.Vector3(0.3 * s, 0.24 * s, z * 0.1 * s), new THREE.Vector3(0.08 * s, 0.42 * s, z * 0.14 * s), new THREE.Vector3(-0.22 * s, 0.48 * s, z * 0.17 * s), new THREE.Vector3(-0.42 * s, 0.4 * s, z * 0.2 * s)], 0.05 * s, 0.012 * s, { segs: 12, radial: 8 }),
			mat
		);
		horn.castShadow = true;
		g.add(horn);
		const ear = new THREE.Mesh(sheet(budShape(0.07 * s, 0.22 * s), 0.02 * s, 6), mat);
		ear.position.set(0.16 * s, 0.14 * s, z * 0.21 * s);
		ear.rotation.set(0, z * 0.5, 1.9);
		g.add(ear);
		// whisker curling forward from the lip
		g.add(
			new THREE.Mesh(
				taperedTube([new THREE.Vector3(0.8 * s, -0.02 * s, z * 0.13 * s), new THREE.Vector3(1.02 * s, -0.1 * s, z * 0.2 * s), new THREE.Vector3(1.08 * s, 0.08 * s, z * 0.26 * s), new THREE.Vector3(0.98 * s, 0.2 * s, z * 0.25 * s)], 0.02 * s, 0.006 * s, { segs: 12, radial: 6 }),
				mat
			)
		);
		// teeth
		for (let k = 0; k < 4; k++) {
			const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.018 * s, 0.07 * s, 6), mat);
			tooth.position.set((0.5 + k * 0.11) * s, -0.085 * s, z * 0.1 * s);
			tooth.rotation.x = Math.PI;
			g.add(tooth);
		}
	}
	// beard under the jaw and a mane of three flames down the nape
	const beard = new THREE.Mesh(sheet(budShape(0.07 * s, 0.26 * s), 0.03 * s, 6), mat);
	beard.position.set(0.34 * s, -0.2 * s, 0);
	beard.rotation.z = Math.PI + 0.5;
	g.add(beard);
	for (let k = 0; k < 3; k++) {
		const flame = new THREE.Mesh(sheet(budShape(0.09 * s, (0.34 - k * 0.05) * s), 0.03 * s, 6), mat);
		flame.position.set((0.06 - k * 0.07) * s, (0.16 - k * 0.14) * s, 0);
		flame.rotation.z = 1.25 + k * 0.42;
		g.add(flame);
	}
	return g;
}

/** Wire wound tight round a grip: alternate turns of two metals, each turn a ridge. */
export function wireWrap(mats: RelicMats, a: string, b: string, turns: number): THREE.MeshPhysicalMaterial {
	const r = relief(mats.kit, 64, 512, {
		wrap: true,
		strength: 3,
		height: (g, w, h) => {
			for (let i = 0; i < turns; i++) {
				const y = (i / turns) * h;
				const grad = g.createLinearGradient(0, y, 0, y + h / turns);
				grad.addColorStop(0, '#202020');
				grad.addColorStop(0.5, '#f0f0f0');
				grad.addColorStop(1, '#202020');
				g.fillStyle = grad;
				g.fillRect(0, y, w, h / turns + 1);
			}
		},
		color: (g, w, h) => {
			for (let i = 0; i < turns; i++) {
				g.fillStyle = i % 2 ? a : b;
				g.fillRect(0, (i / turns) * h, w, h / turns + 1);
			}
		}
	});
	const m = chased(mats.gold, r, 0.9);
	m.roughness = 0.3;
	return m;
}

/** Tortoise-shell cells (귀갑문): a net of hexagons in raised wire, a flower or bird boss in each. */
export function tortoiseBand(mats: RelicMats, base: THREE.MeshPhysicalMaterial, cols: number, rows: number): THREE.MeshPhysicalMaterial {
	const r = relief(mats.kit, 512, 256, {
		wrap: true,
		strength: 3.2,
		height: (g, w, h) => {
			const cw = w / cols;
			const ch = h / rows;
			g.strokeStyle = '#ffffff';
			g.lineWidth = 5;
			g.lineJoin = 'round';
			for (let row = -1; row <= rows; row++) {
				for (let col = -1; col <= cols; col++) {
					const cx = (col + (row % 2 ? 0.5 : 0)) * cw + cw / 2;
					const cy = row * ch + ch / 2;
					g.beginPath();
					for (let k = 0; k < 6; k++) {
						const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
						const x = cx + Math.cos(a) * cw * 0.58;
						const y = cy + Math.sin(a) * ch * 0.67;
						if (k) g.lineTo(x, y);
						else g.moveTo(x, y);
					}
					g.closePath();
					g.stroke();
					// a phoenix reduced to a comma and a crest inside each cell
					g.fillStyle = '#e0e0e0';
					g.beginPath();
					g.ellipse(cx, cy, cw * 0.2, ch * 0.16, 0.5, 0, Math.PI * 2);
					g.fill();
					g.beginPath();
					g.arc(cx + cw * 0.14, cy - ch * 0.2, cw * 0.08, 0, Math.PI * 2);
					g.fill();
					g.lineWidth = 3;
					g.beginPath();
					g.arc(cx - cw * 0.16, cy + ch * 0.1, cw * 0.16, 0.4, 2.6);
					g.stroke();
					g.lineWidth = 5;
				}
			}
		}
	});
	return chased(base, r, 1);
}

/** Punched fish scales (어린문) over a sheathed grip. */
export function scaleSheath(mats: RelicMats, base: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
	const r = relief(mats.kit, 256, 512, {
		wrap: true,
		strength: 2.6,
		height: (g, w, h) => {
			const cols = 8;
			const rows = 22;
			g.strokeStyle = '#f4f4f4';
			g.lineWidth = 3.4;
			for (let row = -1; row <= rows; row++) {
				for (let col = -1; col <= cols; col++) {
					const cx = (col + (row % 2 ? 0.5 : 0)) * (w / cols);
					const cy = row * (h / rows);
					g.beginPath();
					g.arc(cx, cy, w / cols / 2, 0, Math.PI);
					g.stroke();
				}
			}
		}
	});
	return chased(base, r, 0.9);
}

/**
 * Dragon Sword of Haemosu (용광검, `obj_dragon_sword.png`): a straight double-edged blade held in a gold
 * dragon's mouth; a second dragon coils the grip and a third is the pommel. The blade gives off its own
 * white light inside a yellow-orange glow, the sun's colour: the god it belongs to is the sun's son.
 *
 * With `look: 'dark'` it is Haewonmek's Myeong-gwang sword (명광검), the chronicle's own: the same
 * three dragons cast in black iron, the blade black, and the light round it purple and blue, the
 * colour of the night road of the dead.
 */
export function dragonSword(mats: RelicMats, look: 'light' | 'dark' = 'light'): THREE.Group {
	const g = new THREE.Group();
	const dark = look === 'dark';
	g.name = dark ? 'crown-myeonggwang-sword' : 'crown-dragon-sword';
	const gold = dark ? mats.darkIron : mats.gold;
	const eyes = dark ? mats.glassBlue : mats.jadeGreen;
	const scales = scaleSheath(mats, gold);

	const pommel = dragonHead(gold, 0.05, eyes);
	pommel.rotation.z = -Math.PI / 2;
	pommel.position.set(0, 0.052, 0);
	pommel.scale.z = 0.8;
	g.add(pommel);

	const grip = ovalTube(0.0128, 0.0134, 0.15, 1.18, 0.78, mats.lacquer, 0.0012);
	grip.position.y = 0.05;
	g.add(grip);
	// the coiled dragon: a scaled body winding five times round the grip
	const coil: THREE.Vector3[] = [];
	for (let i = 0; i <= 80; i++) {
		const t = i / 80;
		const a = t * Math.PI * 9.5;
		coil.push(new THREE.Vector3(Math.cos(a) * 0.0168, 0.056 + t * 0.138, Math.sin(a) * 0.0118));
	}
	const body = new THREE.Mesh(taperedTube(coil, 0.0026, 0.0038, { segs: 160, radial: 8 }), scales);
	body.castShadow = true;
	g.add(body);
	// dorsal fins along the coil
	for (let i = 4; i < 80; i += 5) {
		const p = coil[i];
		const out = new THREE.Vector3(p.x, 0, p.z).normalize();
		const fin = new THREE.Mesh(new THREE.ConeGeometry(0.0016, 0.0062, 5), gold);
		fin.position.copy(p).addScaledVector(out, 0.0042);
		fin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
		g.add(fin);
	}

	// guard: the dragon's face seen from above, jaws parting round the blade
	const guard = new THREE.Group();
	guard.position.y = 0.2;
	const brow = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14), gold);
	brow.scale.set(1.5, 0.72, 0.8);
	brow.position.y = 0.01;
	brow.castShadow = true;
	guard.add(brow);
	for (const s of [1, -1]) {
		// jaws flare out and up into cloud scrolls
		const jaw = cubicPts([s * 0.012, 0.006], [s * 0.05, 0.002], [s * 0.058, 0.04], [s * 0.03, 0.038], 16);
		const scroll = new THREE.Mesh(sheet(ribbon(jaw, (t) => 0.0062 - t * 0.0036), 0.011, 10), gold);
		scroll.castShadow = true;
		guard.add(scroll);
		const curl = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0026, 8, 18, Math.PI * 1.5), gold);
		curl.position.set(s * 0.032, 0.031, 0);
		curl.rotation.z = s > 0 ? 0.6 : Math.PI - 0.6 - Math.PI * 1.5;
		guard.add(curl);
		for (const z of [1, -1]) {
			const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 10, 8), eyes);
			eye.position.set(s * 0.016, 0.014, z * 0.0135);
			guard.add(eye);
			const fang = new THREE.Mesh(new THREE.ConeGeometry(0.0022, 0.012, 6), gold);
			fang.position.set(s * 0.0125, 0.03, z * 0.006);
			guard.add(fang);
		}
	}
	g.add(guard);

	const LEN = 0.66;
	// the blade shines of itself: white for Haemosu, near black lit purple from within for Haewonmek
	const coreMat = dark ? glowing('#2a1670', 0.55, '#09080f') : glowing('#fff1cf', 1.5, '#ffffff');
	const edgeMat = dark ? glowing('#6a52ff', 1.3, '#16142a') : glowing('#ffffff', 2.2, '#ffffff');
	const coreGeo = bladeGeo({ len: LEN, half: 0.0185, thick: 0.0082, tip: 0.075, kind: 'diamond', taper: 0.84 });
	const core = new THREE.Mesh(coreGeo, coreMat);
	core.position.y = 0.214;
	core.castShadow = true;
	g.add(core);
	// the bright ground edges and the ridge stand a hair proud of the blued flats
	const edge = new THREE.Mesh(bladeGeo({ len: LEN + 0.002, half: 0.0196, thick: 0.0022, tip: 0.077, kind: 'lens', taper: 0.84 }), edgeMat);
	edge.position.y = 0.214;
	g.add(edge);
	const ridge = new THREE.Mesh(bladeGeo({ len: LEN - 0.02, half: 0.0016, thick: 0.0094, tip: 0.06, kind: 'diamond', taper: 0.6 }), edgeMat);
	ridge.position.y = 0.214;
	g.add(ridge);
	// the glow: shells of the blade's shape, wider and fainter
	g.add(
		aura(coreGeo, dark ? '#5b3cff' : '#ffa53a', [
			{ spread: 1.9, reach: 1.03, opacity: dark ? 0.42 : 0.38 },
			{ spread: 3.6, reach: 1.07, opacity: dark ? 0.2 : 0.17 },
			{ spread: 6.5, reach: 1.12, opacity: dark ? 0.09 : 0.07 }
		], new THREE.Vector3(0, 0.214, 0))
	);
	return g;
}

/* ------------------------------------------------------------------ Old Joseon bronze */

/** A cast dagger blade from its half outline (x ≥ 0, base to point), with a round midrib. */
export function castBlade(half: Pt[], ribR: number, ribTop: number, mat: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const outline = [...half, ...half.slice(0, -1).reverse().map(([x, y]): Pt => [-x, y])];
	const blade = new THREE.Mesh(edgedPlate(poly(outline), 0.0036, 0.0026, 4), mat);
	planarUV(blade.geometry, [-0.12, 0, 0.12, 0.24]);
	blade.castShadow = true;
	g.add(blade);
	const rib = new THREE.Mesh(taperedTube([new THREE.Vector3(0, half[0][1], 0), new THREE.Vector3(0, ribTop * 0.5, 0), new THREE.Vector3(0, ribTop, 0)], ribR, ribR * 0.3, { segs: 24, radial: 12 }), mat);
	rib.castShadow = true;
	g.add(rib);
	return g;
}

/**
 * The two bronze daggers of Old Joseon, side by side. Left: the mandolin-shaped dagger (비파형동검, as
 * from Songguk-ri, 33.4 cm) on its separately cast T-shaped hilt with a stone pommel weight. Right: the
 * slender dagger (세형동검) that followed it, with the notches in its lower edges. Both lie in the XY plane.
 */
export function bronzeDaggers(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-bronze-daggers';
	const bronze = mats.patina;

	// mandolin blade: swollen lower body, a barb at mid-length on each edge, a long concave point
	const lute: Pt[] = [
		[0.0052, 0],
		[0.0054, 0.03],
		[0.012, 0.034],
		[0.026, 0.05],
		[0.0345, 0.075],
		[0.0355, 0.1],
		[0.031, 0.128],
		[0.0235, 0.152],
		[0.0205, 0.168],
		[0.0262, 0.181],
		[0.0215, 0.196],
		[0.0165, 0.225],
		[0.0115, 0.27],
		[0.0062, 0.31],
		[0, 0.334]
	];
	const a = castBlade(lute, 0.0058, 0.325, bronze);
	a.position.set(-0.062, 0.1, 0);
	g.add(a);
	// T-shaped hilt: a flared grip cast with bands of hatched triangles, and the bar that takes the weight
	const hiltRelief = relief(mats.kit, 256, 256, {
		wrap: true,
		strength: 3,
		height: (c, w, h) => {
			c.strokeStyle = '#f2f2f2';
			c.lineWidth = 2.4;
			for (let band = 0; band < 4; band++) {
				const y0 = band * (h / 4) + 6;
				const y1 = (band + 1) * (h / 4) - 6;
				c.strokeRect(-2, y0, w + 4, y1 - y0);
				for (let i = 0; i < 8; i++) {
					const x0 = (i / 8) * w;
					const up = (i + band) % 2 === 0;
					for (let k = 1; k < 6; k++) {
						c.beginPath();
						c.moveTo(x0 + (k / 6) * (w / 8), up ? y1 : y0);
						c.lineTo(x0 + (up ? w / 8 : 0), up ? y0 + (k / 6) * (y1 - y0) : y1 - (k / 6) * (y1 - y0));
						c.stroke();
					}
				}
			}
		}
	});
	const hiltMat = chased(bronze, hiltRelief, 0.9);
	const gripPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const t = i / 16;
		gripPts.push(new THREE.Vector2(0.0105 + 0.006 * Math.pow(Math.abs(t - 0.45) * 2, 2), 0.018 + t * 0.092));
	}
	const grip = new THREE.Mesh(new THREE.LatheGeometry(gripPts, 32), hiltMat);
	grip.scale.z = 0.72;
	grip.position.set(-0.062, 0, 0);
	grip.castShadow = true;
	g.add(grip);
	const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.016, 0.01, 28), bronze);
	guard.scale.z = 0.6;
	guard.position.set(-0.062, 0.114, 0);
	g.add(guard);
	const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.092, 6, 16), hiltMat);
	bar.rotation.z = Math.PI / 2;
	bar.scale.z = 0.8;
	bar.position.set(-0.062, 0.012, 0);
	bar.castShadow = true;
	g.add(bar);
	// the pommel weight (검파두식): two lobes of polished iron ore lashed under the bar
	for (const s of [1, -1]) {
		const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 14), mats.darkIron);
		lobe.scale.set(1.1, 0.72, 0.8);
		lobe.position.set(-0.062 + s * 0.02, -0.006, 0);
		lobe.castShadow = true;
		g.add(lobe);
	}

	// slender dagger: straight narrow blade, a notch in each edge a third of the way up, ridge ground to facets
	const slim: Pt[] = [
		[0.0046, 0],
		[0.0048, 0.024],
		[0.0165, 0.03],
		[0.0178, 0.085],
		[0.0142, 0.094],
		[0.0142, 0.106],
		[0.0172, 0.116],
		[0.0165, 0.2],
		[0.0128, 0.262],
		[0.0062, 0.305],
		[0, 0.326]
	];
	const b = castBlade(slim, 0.0052, 0.3, bronze);
	b.position.set(0.062, 0.054, 0);
	g.add(b);
	for (const y of [0.094, 0.106]) {
		const node = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0011, 6, 16), bronze);
		node.rotation.x = Math.PI / 2;
		node.position.set(0.062, 0.054 + y, 0);
		g.add(node);
	}
	return g;
}

/* ------------------------------------------------------------------ Silla: the Gyerim-ro dagger */

type Stone = { x: number; y: number; rx: number; ry: number; rot: number; kind: 'garnet' | 'glass'; form?: 'oval' | 'tri' | 'bar' };

/**
 * The Gyerim-ro dagger and sheath (계림로 보검, Treasure 635, Gyeongju National Museum, 36 cm). Gold
 * over a wooden sheath, set with garnets and glass in cells and edged with gold granules: a half-round
 * pommel, a broad mouth plate with a P-shaped mount at one side, and a flared foot. Its work is from
 * the steppe or the Black Sea, and it came east into a Silla tomb.
 *
 * Built in the round: a gold-sheathed body a centimetre thick, every stone a cabochon standing in its
 * own collar, every border a row of soldered granules. Stands in the XY plane, pommel up.
 */
export function gyerimDagger(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gyerim-dagger';
	const H = 0.36;
	const W = 0.19;
	const T = 0.012;
	const FRONT = T / 2;

	// the silhouette, drawn once for the body and once for the chased face
	type Pen = Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'bezierCurveTo' | 'closePath'>;
	const trace = (c: Pen, X: (m: number) => number, Y: (m: number) => number) => {
		// flared foot
		c.moveTo(X(-0.036), Y(0.004));
		c.quadraticCurveTo(X(0), Y(-0.006), X(0.036), Y(0.004));
		c.lineTo(X(0.03), Y(0.05));
		c.quadraticCurveTo(X(0.019), Y(0.056), X(0.0185), Y(0.07));
		// sheath, widening to the mouth
		c.lineTo(X(0.0235), Y(0.192));
		// lower lug on the right
		c.quadraticCurveTo(X(0.058), Y(0.196), X(0.056), Y(0.226));
		c.quadraticCurveTo(X(0.05), Y(0.244), X(0.046), Y(0.262));
		c.lineTo(X(0.019), Y(0.262));
		// grip and half-round pommel
		c.lineTo(X(0.0165), Y(0.318));
		c.lineTo(X(0.03), Y(0.322));
		c.quadraticCurveTo(X(0.03), Y(0.36), X(0), Y(0.36));
		c.quadraticCurveTo(X(-0.03), Y(0.36), X(-0.03), Y(0.322));
		c.lineTo(X(-0.0165), Y(0.318));
		c.lineTo(X(-0.019), Y(0.262));
		// mouth plate and the P-shaped mount on the left
		c.lineTo(X(-0.03), Y(0.262));
		c.bezierCurveTo(X(-0.082), Y(0.27), X(-0.09), Y(0.2), X(-0.05), Y(0.186));
		c.quadraticCurveTo(X(-0.03), Y(0.186), X(-0.0235), Y(0.192));
		c.lineTo(X(-0.0185), Y(0.07));
		c.quadraticCurveTo(X(-0.019), Y(0.056), X(-0.03), Y(0.05));
		c.closePath();
	};

	// the setting plan, in metres: stones, granules, and the sunk grounds they sit in
	const stones: Stone[] = [];
	const grains: [number, number, number][] = [];
	const wells: [number, number, number][] = [];
	const ringOfGrains = (x: number, y: number, r: number, size = 0.00105) => {
		const n = Math.round((2 * Math.PI * r) / (size * 2.05));
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			grains.push([x + Math.cos(a) * r, y + Math.sin(a) * r, size]);
		}
	};
	// three whorl medallions down the sheath: three garnet commas chasing round a glass eye
	[0.092, 0.132, 0.172].forEach((y, i) => {
		ringOfGrains(0, y, 0.0162);
		wells.push([0, y, 0.0148]);
		for (let k = 0; k < 3; k++) {
			const a = (k / 3) * Math.PI * 2 + i * 0.7;
			stones.push({ x: Math.cos(a) * 0.0068, y: y + Math.sin(a) * 0.0068, rx: 0.0062, ry: 0.0034, rot: a + 1.15, kind: 'garnet' });
		}
		stones.push({ x: 0, y, rx: 0.0022, ry: 0.0022, rot: 0, kind: 'glass' });
	});
	// granules down both edges of the sheath
	for (const s of [1, -1]) for (let i = 0; i < 56; i++) grains.push([s * (0.0166 + (i / 55) * 0.0046), 0.068 + (i / 55) * 0.122, 0.00105]);
	// the foot: garnet leaves under a band of glass bars, the whole edged in granules
	for (let i = 0; i < 5; i++) {
		const x = -0.024 + i * 0.012;
		stones.push({ x, y: 0.022, rx: 0.0042, ry: 0.0096, rot: 0, kind: 'garnet' });
		stones.push({ x: x * 0.92, y: 0.043, rx: 0.0042, ry: 0.0028, rot: 0, kind: 'glass', form: 'bar' });
	}
	for (let i = 0; i < 30; i++) grains.push([-0.031 + (i / 29) * 0.062, 0.0085 - 0.004 * Math.sin((i / 29) * Math.PI), 0.00105]);
	for (let i = 0; i < 26; i++) grains.push([-0.0268 + (i / 25) * 0.0536, 0.0362, 0.00105]);
	// mouth plate: a band of triangles, garnet and glass by turns, between granulated rules
	for (let i = 0; i < 9; i++) stones.push({ x: -0.02 + i * 0.005, y: 0.206, rx: 0.0031, ry: 0.0031, rot: i % 2 ? 0 : Math.PI, kind: i % 2 ? 'garnet' : 'glass', form: 'tri' });
	for (const y of [0.1965, 0.2155, 0.258]) for (let i = 0; i < 20; i++) grains.push([-0.02 + (i / 19) * 0.04, y, 0.00105]);
	// between the rules of the mouth plate, a row of garnet drops
	for (let i = 0; i < 5; i++) stones.push({ x: -0.016 + i * 0.008, y: 0.237, rx: 0.003, ry: 0.0074, rot: 0, kind: i % 2 ? 'glass' : 'garnet' });
	// the two mounts: a garnet heart in a rosette of six leaves
	for (const [x, y, r] of [
		[-0.054, 0.226, 0.0205],
		[0.04, 0.226, 0.0125]
	] as const) {
		ringOfGrains(x, y, r);
		wells.push([x, y, r - 0.0018]);
		for (let k = 0; k < 6; k++) {
			const a = (k / 6) * Math.PI * 2;
			stones.push({ x: x + Math.cos(a) * r * 0.56, y: y + Math.sin(a) * r * 0.56, rx: r * 0.29, ry: r * 0.165, rot: a, kind: k % 2 ? 'garnet' : 'glass' });
		}
		stones.push({ x, y, rx: r * 0.2, ry: r * 0.2, rot: 0, kind: 'garnet' });
	}
	// pommel: a fan of leaves under a granulated arch
	for (let k = 0; k < 7; k++) {
		const a = Math.PI * (0.12 + (k / 6) * 0.76);
		stones.push({ x: Math.cos(a) * 0.017, y: 0.326 + Math.sin(a) * 0.019, rx: 0.0076, ry: 0.0033, rot: a, kind: k % 2 ? 'glass' : 'garnet' });
	}
	for (let i = 0; i < 44; i++) {
		const a = Math.PI * (i / 43);
		grains.push([Math.cos(a) * 0.0272, 0.3245 + Math.sin(a) * 0.032, 0.00105]);
	}
	for (let i = 0; i < 26; i++) grains.push([-0.027 + (i / 25) * 0.054, 0.3232, 0.00105]);

	// the body: wood under gold sheet, its edges rolled
	const outline = new THREE.Shape();
	trace(outline, (m) => m, (m) => m);
	const body = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: T - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0018, bevelOffset: -0.0018, bevelSegments: 4, curveSegments: 20 }), mats.gold);
	body.position.z = -(T - 0.004) / 2;
	body.castShadow = true;
	g.add(body);

	// the chased face: sunk grounds in the medallions, collars round every stone
	const r = relief(mats.kit, 1024, 1940, {
		strength: 2.6,
		cut: (c, w, h) => {
			c.fillStyle = '#fff';
			c.beginPath();
			trace(c, (m) => (m / W + 0.5) * w, (m) => (1 - m / H) * h);
			c.fill();
		},
		height: (c, w, h) => {
			const X = (m: number) => (m / W + 0.5) * w;
			const Y = (m: number) => (1 - m / H) * h;
			const S = w / W;
			for (const [x, y, rad] of wells) {
				c.fillStyle = '#5e5e5e';
				c.beginPath();
				c.arc(X(x), Y(y), rad * S, 0, Math.PI * 2);
				c.fill();
			}
			c.strokeStyle = '#e8e8e8';
			c.lineWidth = 3;
			for (const s of stones) {
				c.beginPath();
				c.ellipse(X(s.x), Y(s.y), (s.rx + 0.0005) * S, (s.ry + 0.0005) * S, -s.rot, 0, Math.PI * 2);
				c.stroke();
			}
			// hammer marks in the open ground
			c.fillStyle = 'rgba(255,255,255,0.12)';
			for (let i = 0; i < 2600; i++) c.fillRect((i * 7919) % w, (i * 104729) % h, 2, 2);
		},
		color: (c, w, h) => {
			c.fillStyle = '#f0c670';
			c.fillRect(0, 0, w, h);
			const X = (m: number) => (m / W + 0.5) * w;
			const Y = (m: number) => (1 - m / H) * h;
			const S = w / W;
			c.fillStyle = '#d9a850';
			for (const [x, y, rad] of wells) {
				c.beginPath();
				c.arc(X(x), Y(y), rad * S, 0, Math.PI * 2);
				c.fill();
			}
		}
	});
	const skin = chased(mats.gold, r, 0.8);
	skin.roughness = 0.3;
	skin.polygonOffset = true;
	skin.polygonOffsetFactor = -2;
	skin.polygonOffsetUnits = -2;
	const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), skin);
	face.position.set(0, H / 2, FRONT + 0.0001);
	g.add(face);

	// the grip stands rounder than the sheath and is wound with twisted wire
	const grip = ovalTube(0.0168, 0.0156, 0.056, 1, 0.52, mats.gold, 0.0008);
	grip.position.y = 0.262;
	g.add(grip);
	const wires = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0166, 0.00062, 6, 36), mats.gold, 30);
	const m4 = new THREE.Matrix4();
	const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + 0.07, 0, 0));
	for (let i = 0; i < 30; i++) wires.setMatrixAt(i, m4.compose(new THREE.Vector3(0, 0.2638 + (i / 29) * 0.0524, 0), q, new THREE.Vector3(1, 0.54, 1)));
	g.add(wires);
	// the pommel swells to a low dome
	const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold);
	dome.scale.set(0.0285, 0.0342, 0.0046);
	dome.position.set(0, 0.3255, FRONT - 0.0002);
	g.add(dome);

	// stones: each a cabochon in a gold collar
	const stoneGeo = new THREE.SphereGeometry(1, 18, 12);
	const collarGeo = new THREE.TorusGeometry(1, 0.11, 6, 28);
	const triGeo = new THREE.CylinderGeometry(1, 1.12, 1, 3);
	triGeo.rotateX(Math.PI / 2);
	const barGeo = new THREE.BoxGeometry(2, 2, 1);
	const domeAt = (x: number, y: number) => (Math.hypot(x, y - 0.3255) < 0.027 && y > 0.3255 ? 0.0046 * Math.sqrt(Math.max(0, 1 - ((x * x) / (0.0285 * 0.0285) + ((y - 0.3255) * (y - 0.3255)) / (0.0342 * 0.0342)))) : 0);
	for (const s of stones) {
		const mat = s.kind === 'garnet' ? mats.garnet : mats.glassBlue;
		const z = FRONT + domeAt(s.x, s.y);
		const stone = new THREE.Mesh(s.form === 'tri' ? triGeo : s.form === 'bar' ? barGeo : stoneGeo, mat);
		stone.position.set(s.x, s.y, z + (s.form ? 0.0006 : 0.0002));
		stone.rotation.z = s.form === 'tri' ? s.rot + Math.PI / 2 : s.rot;
		stone.scale.set(s.rx, s.ry, s.form ? 0.0014 : Math.min(0.0019, Math.min(s.rx, s.ry) * 0.62));
		g.add(stone);
		if (!s.form) {
			const collar = new THREE.Mesh(collarGeo, mats.gold);
			collar.position.set(s.x, s.y, z + 0.0003);
			collar.rotation.z = s.rot;
			collar.scale.set(s.rx + 0.0003, s.ry + 0.0003, Math.min(s.rx, s.ry) * 0.9);
			g.add(collar);
		}
	}
	// granulation: every bead a sphere soldered to the sheet
	const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mats.gold, grains.length);
	grains.forEach(([x, y, size], i) => beads.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, FRONT + domeAt(x, y) + size * 0.55), new THREE.Quaternion(), new THREE.Vector3(size, size, size))));
	g.add(beads);

	// the back: two loops on the long mount for the belt cords
	for (const y of [0.212, 0.24]) {
		const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0013, 8, 18), mats.gold);
		loop.rotation.y = Math.PI / 2;
		loop.position.set(-0.056, y, -FRONT - 0.003);
		g.add(loop);
	}
	return g;
}
