import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { chased, featherOutline, metalMaterial, paintCanvas, relief, silkMaterial, stripGeo, taperedTube } from './relicSurface';
import { fuse, lump } from './attireShape';
import { cached, cloth, leather, lighten } from './attireCloth';
import { Forge, RX, along, border, onOval, plate, rod, sheet, stamp, turned, type Spot } from './helmKit';
import { swapGlb } from '../glbSwap';

/**
 * Helmets and court headdresses that stand in the relic hall and are worn, as the same models, by the
 * figures in the hall of armour and dress.
 *
 * A helmet's origin is on the brow line, 8.3 cm below the top of the head. A cap's or a headdress's
 * origin is 4.8 cm below the top of the head, where the relic hall's cap stands carry them.
 */

/* ------------------------------------------------------------------ helmets */

type Metal = 'iron' | 'black' | 'gilt' | 'silver';

type HelmSpec = {
	name: string;
	/** `cone` is the tall southern helm of upright plates, `peak` Goguryeo's, `round` the bowl of Baekje, Tang and Yamato. */
	shape: 'cone' | 'peak' | 'round';
	/** The metal of the bowl. */
	metal: Metal;
	/** Upright plates round the bowl, riveted edge over edge (종장판주). None for a bowl of bands or of one piece. */
	plates?: number;
	/** Bands riveted round the bowl in place of upright strips (Yamato's 橫矧板). */
	bands?: boolean;
	/** Raised ribs from brow to crown on a one-piece bowl (Tang). */
	ribs?: number;
	/** The metal of the rivets, the band's rims, the cap and the fittings. */
	trim: Metal;
	/** The lacing of the lamellae and the chin cords. */
	cord: string;
	/** The metal of the lamellae, when it is not the bowl's. */
	lames?: Metal;
	/** `ox` is the Tang general's: a tall brush of dyed yak tail (牦牛尾) standing up from a gilt finial and spilling back at the top. */
	plume?: { kind: 'tail' | 'tuft' | 'pheasant' | 'ox'; color: string };
	/** The bowl lacquered over in a colour, its ribs and rims left in the trim's metal. */
	lacquer?: string;
	/** Gilt horns standing off the temples: short blades, or great ones swept out and up like an ox's. */
	horns?: 'short' | 'great';
	/**
	 * Goguryeo's wings: the cheek plate at each side hinged at the brow band and swung up, so it stands
	 * off the temple like an opened visor: a leaf of plate with a rolled rim, veined like a feather.
	 */
	wings?: 'red' | 'silver' | 'iron';
	/** A leaf of plate riveted over the brow: plain flame-work, or the three-legged crow in its sun. */
	frontal?: 'flame' | 'crow';
	/** The brow band chased with a running scroll. */
	scroll?: boolean;
	/** What hangs beside the face: lamellae in rows, or one plate to each cheek. */
	cheeks?: 'lamellae' | 'plate';
	/** What guards the neck: lamellae in rows, Tang's deep flaring curtain of broad plates, or Yamato's flaring bands of plate (錣). */
	neck: 'lamellae' | 'curtain' | 'shikoro';
	/** Tang's: a tall spike over a red tassel, a peak over the brow, the ear flaps curled up like a phoenix's wings. */
	tang?: boolean;
	/** A ridge over the crown that juts as a prow at the brow (衝角). */
	beak?: boolean;
};

/** Forged iron lacquered black: Yeon's house colour, and the Gongsanseong armour's. */
const blackIron = (m: RelicMats): THREE.MeshPhysicalMaterial =>
	cached(m, 'helm:black-iron', () => {
		const mat = metalMaterial(m.kit, { color: '#1b1c20', roughness: 0.4, normal: 'forged', bump: 0.45, metalness: 0.88, env: 1.1 });
		mat.clearcoat = 0.45;
		mat.clearcoatRoughness = 0.22;
		return mat;
	});
/** Polished horn: an ox's, dark at the root and paler toward the point. */
const hornMat = (m: RelicMats): THREE.MeshPhysicalMaterial =>
	cached(m, 'helm:horn', () => {
		const mat = new THREE.MeshPhysicalMaterial({ color: '#2b2520', roughness: 0.34, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
const lacquerRed = (m: RelicMats): THREE.MeshPhysicalMaterial =>
	cached(m, 'helm:lacquer-red', () => {
		const mat = new THREE.MeshPhysicalMaterial({ color: '#8e1016', roughness: 0.34, metalness: 0.1, clearcoat: 0.85, clearcoatRoughness: 0.14, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
const metalOf = (m: RelicMats, k: Metal): THREE.MeshPhysicalMaterial => (k === 'black' ? blackIron(m) : k === 'gilt' ? m.giltBronze : k === 'silver' ? m.silver : m.greyIron);

/** The wing plate's chasing: a border line inside the rim, a midrib, and barbs running up and out from it like a feather's. */
function wingRelief(m: RelicMats, face: THREE.MeshPhysicalMaterial, key: string): THREE.MeshPhysicalMaterial {
	return cached(m, `helm:wing:${key}`, () =>
		chased(
			face,
			relief(m.kit, 256, 512, {
				strength: 3.2,
				height: (g, w, h) => {
					g.lineCap = 'round';
					// the canvas is the plate unrolled: u across, the root at the bottom
					g.strokeStyle = '#e8e8e8';
					g.lineWidth = 7;
					for (const x of [0.13, 0.87]) {
						g.beginPath();
						g.moveTo(w * x, h * 0.99);
						g.lineTo(w * x, h * 0.04);
						g.stroke();
					}
					g.strokeStyle = '#d0d0d0';
					g.lineWidth = 3.4;
					for (let i = 0; i < 13; i++) {
						const y = h * (0.94 - i * 0.068);
						for (const s of [1, -1]) {
							g.beginPath();
							g.moveTo(w * 0.5, y);
							g.quadraticCurveTo(w * (0.5 + s * 0.2), y - h * 0.035, w * (0.5 + s * 0.34), y - h * 0.085);
							g.stroke();
						}
					}
					// hollows between the barbs
					g.strokeStyle = '#5c5c5c';
					g.lineWidth = 2;
					for (let i = 0; i < 13; i++) {
						const y = h * (0.906 - i * 0.068);
						for (const s of [1, -1]) {
							g.beginPath();
							g.moveTo(w * (0.5 + s * 0.03), y);
							g.quadraticCurveTo(w * (0.5 + s * 0.2), y - h * 0.035, w * (0.5 + s * 0.33), y - h * 0.08);
							g.stroke();
						}
					}
				}
			}),
			1.1
		)
	);
}

/** The frontal's chasing, on gilt: flame-work, or the three-legged crow standing in the sun. */
function frontalRelief(m: RelicMats, kind: 'flame' | 'crow'): THREE.MeshPhysicalMaterial {
	return cached(m, `helm:frontal:${kind}`, () =>
		chased(
			m.giltBronze,
			relief(m.kit, 256, 384, {
				strength: 3.4,
				height: (g, w, h) => {
					g.lineCap = 'round';
					g.lineJoin = 'round';
					g.strokeStyle = '#ececec';
					g.lineWidth = 6;
					for (const x of [0.14, 0.86]) {
						g.beginPath();
						g.moveTo(w * x, h * 0.98);
						g.lineTo(w * x, h * 0.05);
						g.stroke();
					}
					if (kind === 'crow') {
						const cx = w * 0.5;
						const cy = h * 0.6;
						const R = w * 0.27;
						// the sun's ring, and rays above it
						g.lineWidth = 7;
						g.beginPath();
						g.arc(cx, cy, R, 0, Math.PI * 2);
						g.stroke();
						g.lineWidth = 4;
						for (let i = -2; i <= 2; i++) {
							g.beginPath();
							g.moveTo(cx + i * w * 0.07, cy - R - h * 0.03);
							g.lineTo(cx + i * w * 0.045, h * 0.13 + Math.abs(i) * h * 0.05);
							g.stroke();
						}
						// the crow: body, head and beak, a raised wing, a tail, three legs
						g.fillStyle = '#f4f4f4';
						g.beginPath();
						g.ellipse(cx - R * 0.05, cy + R * 0.02, R * 0.42, R * 0.26, -0.5, 0, Math.PI * 2);
						g.fill();
						g.beginPath();
						g.arc(cx + R * 0.34, cy - R * 0.3, R * 0.16, 0, Math.PI * 2);
						g.fill();
						g.beginPath();
						g.moveTo(cx + R * 0.44, cy - R * 0.38);
						g.lineTo(cx + R * 0.78, cy - R * 0.3);
						g.lineTo(cx + R * 0.46, cy - R * 0.2);
						g.closePath();
						g.fill();
						g.beginPath();
						g.moveTo(cx - R * 0.1, cy - R * 0.12);
						g.quadraticCurveTo(cx - R * 0.3, cy - R * 0.85, cx - R * 0.72, cy - R * 0.55);
						g.quadraticCurveTo(cx - R * 0.4, cy - R * 0.4, cx - R * 0.3, cy + R * 0.02);
						g.closePath();
						g.fill();
						g.beginPath();
						g.moveTo(cx - R * 0.36, cy + R * 0.12);
						g.lineTo(cx - R * 0.82, cy + R * 0.42);
						g.lineTo(cx - R * 0.5, cy + R * 0.3);
						g.closePath();
						g.fill();
						g.strokeStyle = '#f4f4f4';
						g.lineWidth = 4;
						for (const dx of [-0.16, 0.02, 0.2]) {
							g.beginPath();
							g.moveTo(cx + R * (dx * 0.6 - 0.02), cy + R * 0.2);
							g.lineTo(cx + R * dx, cy + R * 0.72);
							g.stroke();
						}
					} else {
						// flames: three tongues, the middle one tallest, each a pair of curling lines
						g.lineWidth = 5;
						for (const [x, top, sw] of [
							[0.5, 0.12, 0.16],
							[0.3, 0.36, 0.1],
							[0.7, 0.36, 0.1]
						]) {
							for (const s of [1, -1]) {
								g.beginPath();
								g.moveTo(w * (x + s * sw), h * 0.92);
								g.bezierCurveTo(w * (x + s * sw * 1.3), h * 0.66, w * (x - s * sw * 0.5), h * (top + 0.28), w * x, h * top);
								g.stroke();
							}
						}
						g.fillStyle = '#f0f0f0';
						g.beginPath();
						g.arc(w * 0.5, h * 0.74, w * 0.07, 0, Math.PI * 2);
						g.fill();
					}
				}
			}),
			1.2
		)
	);
}

/** The brow band's chasing: a running scroll between two beaded lines, eight times round. */
function scrollBand(m: RelicMats, base: THREE.MeshPhysicalMaterial, key: string): THREE.MeshPhysicalMaterial {
	return cached(m, `helm:scroll:${key}`, () =>
		chased(
			base,
			relief(m.kit, 512, 128, {
				strength: 3,
				wrap: true,
				height: (g, w, h) => {
					g.strokeStyle = '#e6e6e6';
					g.fillStyle = '#e6e6e6';
					g.lineCap = 'round';
					g.lineWidth = 5;
					for (let k = 0; k < 2; k++) {
						const x0 = (k * w) / 2;
						g.beginPath();
						g.moveTo(x0, h * 0.72);
						g.bezierCurveTo(x0 + w * 0.12, h * 0.1, x0 + w * 0.3, h * 0.1, x0 + w * 0.28, h * 0.45);
						g.bezierCurveTo(x0 + w * 0.27, h * 0.62, x0 + w * 0.19, h * 0.6, x0 + w * 0.2, h * 0.46);
						g.stroke();
						g.beginPath();
						g.moveTo(x0 + w * 0.25, h * 0.28);
						g.bezierCurveTo(x0 + w * 0.37, h * 0.9, x0 + w * 0.46, h * 0.9, x0 + w * 0.5, h * 0.72);
						g.stroke();
					}
					for (let i = 0; i < 32; i++)
						for (const y of [0.08, 0.92]) {
							g.beginPath();
							g.arc(((i + 0.5) * w) / 32, h * y, 3.2, 0, Math.PI * 2);
							g.fill();
						}
				}
			}),
			1
		)
	);
}

/** Horsehair as a lock: a strip painted with many fine hairs of uneven length and cut out along them, so a plume has body and a ragged end. */
function hairLock(m: RelicMats, color: string): THREE.MeshPhysicalMaterial {
	return cached(m, `helm:hair:${color}`, () => {
		const mat = silkMaterial(m.kit, color, lighten(color, 0.4), { roughness: 0.56, damask: false });
		const W = 128;
		const Hh = 512;
		const [ac, ag] = paintCanvas(W, Hh);
		const [cc, cg] = paintCanvas(W, Hh);
		ag.fillStyle = '#000';
		ag.fillRect(0, 0, W, Hh);
		cg.fillStyle = color;
		cg.fillRect(0, 0, W, Hh);
		const rnd = seeded(77);
		const base = new THREE.Color(color);
		for (let i = 0; i < 90; i++) {
			// the root is at the foot of the canvas; each hair runs up it, wavering, to its own length
			const x0 = 4 + rnd() * (W - 8);
			const len = Hh * (0.55 + rnd() * 0.45);
			const drift = (rnd() - 0.5) * 14;
			const shade = base.clone().multiplyScalar(0.55 + rnd() * 0.75);
			for (const [g, style, lw] of [
				[ag, '#fff', 2.3],
				[cg, `#${shade.getHexString()}`, 2.6]
			] as [CanvasRenderingContext2D, string, number][]) {
				g.strokeStyle = style;
				g.lineWidth = lw;
				g.lineCap = 'round';
				g.beginPath();
				g.moveTo(x0, Hh);
				g.bezierCurveTo(x0 + drift * 0.3, Hh - len * 0.35, x0 + drift, Hh - len * 0.7, x0 + drift * 0.6, Hh - len);
				g.stroke();
			}
		}
		const tex = (c: HTMLCanvasElement, srgb: boolean) => {
			const t = new THREE.CanvasTexture(c);
			t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
			t.anisotropy = 8;
			return m.kit.own(t);
		};
		mat.alphaMap = tex(ac, false);
		mat.alphaTest = 0.42;
		mat.map = tex(cc, true);
		mat.color.set('#ffffff');
		mat.normalMap = null;
		return mat;
	});
}

/** Lay horsehair along a set of paths: most as painted locks, the rest as single hairs standing free of them. */
function horsehair(F: Forge, m: RelicMats, color: string, paths: THREE.Vector3[][], width: number, sway: number): void {
	const lock = hairLock(m, color);
	const single = cloth(m, color, { rough: 0.78 });
	paths.forEach((pts, i) => {
		if (i % 3 === 2) F.add(single, taperedTube(pts, 0.0017, 0.0006, { segs: 12, radial: 3, sway }));
		else {
			const a = (i * 2.399) % (Math.PI * 2);
			F.add(lock, stripGeo({ spine: pts, width: (t) => width * (0.7 + 0.5 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5)), face: new THREE.Vector3(Math.sin(a), 0.2, Math.cos(a)), camber: 0.18, twist: (i % 5) * 0.25 - 0.5, sway, segU: 2, segV: 14, uv: 'unit' }));
		}
	});
}

/** A cheap repeatable scatter, so every helm of a kind has the same plume. */
function seeded(seed: number): () => number {
	let s = seed >>> 0;
	return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** UV repeats to a metre: the forged and hammered grounds are drawn for about this. */
const UVK = 3.2;

/**
 * A helmet, built of its parts: a bowl of plates riveted edge over edge, a brow band with rolled rims,
 * a domed cap and a plume socket at the crown, and a guard for the neck of lamellae laced in rows.
 */
function helmet(m: RelicMats, o: HelmSpec): THREE.Group {
	const F = new Forge();
	const H = o.shape === 'cone' ? 0.215 : o.shape === 'peak' ? 0.178 : 0.15;
	const TOP = o.shape === 'round' ? 0.95 : o.shape === 'peak' ? 0.9 : 0.95;
	const prof = (t: number): number => {
		const k = o.shape === 'round' ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2))) : o.shape === 'peak' ? Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), 0.62) : Math.pow(1 - t, 0.6) * (1 + 0.1 * Math.sin(t * Math.PI)) * 0.96 + 0.2 * t;
		return Math.max(0.06, Math.min(1.02, k));
	};
	/** A point on the helm: on the bowl above the brow, straight down from the brow below it. */
	const at = (a: number, y: number, d = 0): THREE.Vector3 => onOval(a, y > 0 ? prof(Math.min(1, y / H)) : 1, y, d);
	const TAU = Math.PI * 2;
	const bowl = o.lacquer
		? cached(m, `helm:lacquer:${o.lacquer}`, () => {
				const mat = new THREE.MeshPhysicalMaterial({ color: o.lacquer, roughness: 0.4, metalness: 0.08, clearcoat: 0.55, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
				mat.userData.owned = true;
				return mat;
			})
		: metalOf(m, o.metal);
	const trim = metalOf(m, o.trim);
	const lame = metalOf(m, o.lames ?? o.metal);
	const cord = cloth(m, o.cord, { rough: 0.7 });
	const rivetSize: [number, number, number] = [0.0026, 0.0017, 0.0026];
	const rivets: Spot[] = [];

	/* ---- the bowl */
	const under: (u: number, v: number) => THREE.Vector3 = (u, v) => at(u * TAU, v * H * TOP, 0);
	F.add(bowl, sheet(under, 72, 20, { closeU: true, uv: [TAU * RX * UVK, H * UVK] }));
	if (o.plates) {
		// every other strip lies over its neighbours' edges and is riveted down through them
		const n = o.plates;
		const half = (TAU / n) * 0.58;
		const rows = Math.max(4, Math.round((H * TOP) / 0.03));
		for (let k = 0; k < n; k += 2) {
			const ak = (k * TAU) / n;
			const fn = (u: number, v: number) => at(ak + (u - 0.5) * 2 * half, v * H * TOP, 0.0021 + 0.0014 * (1 - Math.pow(2 * u - 1, 2)));
			F.add(bowl, plate(fn, 4, 14, 0.0021, { uv: [2 * half * RX * UVK, H * UVK] }));
			for (const u of [0.1, 0.9]) rivets.push(...along(fn, u, 0.1, u, 0.9, rows));
		}
	}
	if (o.bands) {
		// two bands round the bowl over the plates between: one above the brow, one at the waist of the bowl
		for (const [t0, t1] of [
			[0.05, 0.3],
			[0.5, 0.68]
		]) {
			const fn = (u: number, v: number) => at(u * TAU, (t0 + (t1 - t0) * v) * H, 0.0022);
			F.add(bowl, plate(fn, 72, 3, 0.0022, { closeU: true, uv: [TAU * RX * UVK, 0.1] }));
			for (const v of [0.14, 0.86]) rivets.push(...along(fn, 0, v, 1 - 1 / 28, v, 28));
		}
	}
	if (o.ribs) {
		for (let k = 0; k < o.ribs; k++) {
			const a = ((k + 0.5) * TAU) / o.ribs;
			const pts = Array.from({ length: 15 }, (_, i) => at(a, 0.024 + (i / 14) * (H * TOP - 0.03), 0.0006));
			F.add(trim, rod(pts, 0.0034, { radial: 6, flat: 0.6 }));
		}
	}

	/* ---- the brow band: a hoop of plate with a rolled rim above and below */
	const B0 = -0.009;
	const B1 = 0.021;
	const bandFn = (u: number, v: number) => at(u * TAU, B0 + (B1 - B0) * v, 0.0036);
	const bandMat = o.scroll ? scrollBand(m, trim, o.trim) : o.trim === o.metal ? bowl : trim;
	F.add(bandMat, plate(bandFn, 72, 3, 0.003, { closeU: true, uv: [8, 1] }));
	for (const y of [B0, B1]) F.add(trim, rod(Array.from({ length: 64 }, (_, i) => at((i / 64) * TAU, y, 0.0042)), 0.0026, { closed: true, radial: 6 }));
	if (!o.scroll) rivets.push(...along(bandFn, 0, 0.5, 1 - 1 / 24, 0.5, 24));

	/* ---- the crown: the domed cap (복발) and the socket the plume stands in */
	const capY = H * TOP - 0.006;
	const capR = RX * prof(TOP) + 0.006;
	if (o.tang) {
		// stacked discs under a tall spike
		F.add(
			o.plume?.kind === 'ox' ? m.gold : trim,
			turned(
				[
					[capR * 1.05, 0],
					[capR * 1.05, 0.006],
					[capR * 0.8, 0.009],
					[capR * 0.72, 0.02],
					[capR * 0.5, 0.023],
					[capR * 0.44, 0.034],
					[0.012, 0.038],
					...((o.plume?.kind === 'ox'
						? [
								[0.0115, 0.05],
								[0.016, 0.058],
								[0.016, 0.064],
								[0.0125, 0.066]
							]
						: [
								[0.009, 0.06],
								[0.004, 0.15],
								[0.0008, 0.19]
							]) as [number, number][])
				],
				{ at: new THREE.Vector3(0, capY, 0), seg: 24 }
			)
		);
		F.add(o.plume?.kind === 'ox' ? m.gold : trim, stamp('ball', [{ p: new THREE.Vector3(0, capY + 0.044, 0), n: new THREE.Vector3(0, 1, 0) }], [0.0125, 0.0125, 0.0125]));
	} else {
		F.add(
			trim,
			turned(
				[
					[capR, 0],
					[capR, 0.004],
					[capR * 0.95, 0.009],
					[capR * 0.74, 0.02],
					[capR * 0.44, 0.028],
					[0.017, 0.031]
				],
				{ at: new THREE.Vector3(0, capY, 0), seg: 28, squash: 1.14 }
			)
		);
		F.add(
			trim,
			turned(
				[
					[0.019, 0],
					[0.019, 0.005],
					[0.0125, 0.008],
					[0.0115, 0.034],
					[0.0165, 0.045],
					[0.0165, 0.049],
					[0.0128, 0.049],
					[0.0105, 0.03]
				],
				{ at: new THREE.Vector3(0, capY + 0.029, 0), seg: 20 }
			)
		);
		// rivets round the cap's foot
		for (let i = 0; i < 10; i++) {
			const a = (i / 10) * TAU;
			rivets.push({ p: new THREE.Vector3(Math.sin(a) * capR * 0.9, capY + 0.011, Math.cos(a) * capR * 0.9 * 1.14), n: new THREE.Vector3(Math.sin(a) * 0.5, 0.86, Math.cos(a) * 0.5).normalize() });
		}
	}
	const tip = capY + 0.07;

	/* ---- the plume */
	const rnd = seeded(o.name.length * 7919 + 13);
	if (o.plume?.kind === 'ox') {
		// yak tail dyed in the wearer's colour, standing tall out of the finial, spreading and spilling back at the top
		const paths: THREE.Vector3[][] = [];
		const foot = capY + 0.062;
		// a fountain: up out of the finial, then over and down on every side, longest behind
		for (let i = 0; i < 300; i++) {
			const a = rnd() * TAU;
			const r = Math.sqrt(rnd()) * 0.012;
			const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
			const behind = 0.5 - 0.5 * Math.cos(a);
			const h = 0.1 + rnd() * 0.05 + behind * 0.02;
			const spread = 0.035 + rnd() * 0.03 + behind * 0.025;
			const fall = 0.04 + rnd() * 0.05 + behind * 0.05;
			const p = (k: number, y: number) => out.clone().multiplyScalar(k).setY(foot + y);
			paths.push([p(r, -0.004), p(r * 1.2 + spread * 0.08, h * 0.45), p(r * 1.3 + spread * 0.35, h * 0.88), p(r * 1.4 + spread * 0.75, h), p(r * 1.5 + spread * 1.05, h - fall * 0.5), p(r * 1.5 + spread * 1.2, h - fall)]);
		}
		horsehair(F, m, o.plume.color, paths, 0.022, 0.026);
	} else if (o.tang) {
		// a ring of red horsehair falling from under the spike
		const paths: THREE.Vector3[][] = [];
		for (let i = 0; i < 66; i++) {
			const a = (i / 66) * TAU + rnd() * 0.08;
			const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
			const reach = 0.05 + rnd() * 0.022;
			const p = (r: number, y: number) => out.clone().multiplyScalar(r).setY(capY + y);
			paths.push([p(0.012, 0.036), p(reach * 0.55, 0.036), p(reach * 0.95, 0.01), p(reach * 1.08, -0.03 - rnd() * 0.02)]);
		}
		horsehair(F, m, o.plume?.color ?? '#b3201f', paths, 0.014, 0.012);
	} else if (o.plume?.kind === 'tail') {
		// horsehair standing out of the socket, arching back and falling behind the helm
		const paths: THREE.Vector3[][] = [];
		for (let i = 0; i < 150; i++) {
			const a = rnd() * TAU;
			const r = Math.sqrt(rnd()) * 0.01;
			const x = Math.sin(a) * r;
			const z = Math.cos(a) * r;
			const spread = (rnd() - 0.5) * 0.085;
			const len = 0.7 + rnd() * 0.55;
			const rise = 0.06 + rnd() * 0.055;
			paths.push([
				new THREE.Vector3(x, tip - 0.03, z),
				new THREE.Vector3(x * 1.4 + spread * 0.08, tip + rise * 0.6, z * 1.4 - 0.008),
				new THREE.Vector3(x * 2 + spread * 0.3, tip + rise, z * 2 - 0.05 - rnd() * 0.02),
				new THREE.Vector3(x * 2.4 + spread * 0.62, tip + rise * 0.5, -0.118 * len - 0.03),
				new THREE.Vector3(x * 2.6 + spread * 0.9, tip - 0.08 * len, -0.168 * len - 0.03),
				new THREE.Vector3(x * 2.6 + spread, tip - 0.21 * len - rnd() * 0.04, -0.186 * len - 0.03)
			]);
		}
		horsehair(F, m, o.plume.color, paths, 0.017, 0.02);
	} else if (o.plume?.kind === 'tuft') {
		// a short brush standing in the socket
		const paths: THREE.Vector3[][] = [];
		for (let i = 0; i < 96; i++) {
			const a = rnd() * TAU;
			const r = Math.sqrt(rnd()) * 0.011;
			const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
			const lean = 0.012 + rnd() * 0.04;
			const h = 0.075 + rnd() * 0.05;
			const p = (k: number, y: number) => out.clone().multiplyScalar(k).setY(y);
			paths.push([p(r, tip - 0.03), p(r * 1.3 + lean * 0.2, tip + h * 0.5), p(r * 1.5 + lean, tip + h), p(r * 1.5 + lean * 1.7, tip + h * 0.86)]);
		}
		horsehair(F, m, o.plume.color, paths, 0.012, 0.012);
	} else if (o.plume?.kind === 'pheasant') {
		// three long barred tail feathers arching back
		const vane = cloth(m, o.plume.color, { rough: 0.7 });
		const bar = cloth(m, '#2a1c10', { rough: 0.7 });
		for (let i = 0; i < 3; i++) {
			const x = (i - 1) * 0.05;
			const len = 0.34 - Math.abs(i - 1) * 0.05;
			const spine = [new THREE.Vector3(x * 0.1, tip - 0.02, 0), new THREE.Vector3(x * 0.5, tip + len * 0.45, -0.02), new THREE.Vector3(x, tip + len * 0.82, -0.08), new THREE.Vector3(x * 1.3, tip + len, -0.17)];
			F.add(vane, stripGeo({ spine, width: (t) => 0.03 * featherOutline(Math.min(1, t * 0.9 + 0.1)) + 0.002, face: new THREE.Vector3(0, 0, 1), camber: 0.25, sway: 0.03, segU: 4, segV: 24, uv: 'metres' }));
			F.add(bar, taperedTube(spine.map((p) => p.clone().add(new THREE.Vector3(0, 0, 0.001))), 0.0022, 0.0006, { segs: 20, radial: 4, sway: 0.03 }));
			// the bars across the vane
			for (let b = 2; b < 12; b++) {
				const t = b / 13;
				const c = new THREE.CatmullRomCurve3(spine).getPoint(t);
				const w = 0.03 * featherOutline(Math.min(1, t * 0.9 + 0.1));
				F.add(bar, stripGeo({ spine: [c.clone().add(new THREE.Vector3(-w * 0.46, -0.004, 0.0012)), c.clone().add(new THREE.Vector3(0, 0.004, 0.0016)), c.clone().add(new THREE.Vector3(w * 0.46, -0.004, 0.0012))], width: 0.006, face: new THREE.Vector3(0, 0, 1), segU: 1, segV: 4 }));
			}
		}
	} else {
		F.add(trim, stamp('ball', [{ p: new THREE.Vector3(0, tip - 0.012, 0), n: new THREE.Vector3(0, 1, 0) }], [0.016, 0.016, 0.016]));
	}

	/* ---- lamellae, laced in rows: each plate its own, lapped over the next, its foot rounded */
	const laces: Spot[] = [];
	const lamRow = (a0: number, a1: number, yTop: number, h: number, d0: number, d1: number, count: number): void => {
		const da = (a1 - a0) / count;
		for (let i = 0; i < count; i++) {
			const ac = a0 + (i + 0.5) * da;
			const fn = (u: number, v: number) => {
				// v runs down the plate; the foot's corners are rounded off
				const round = v < 0.78 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.78) / 0.22, 2) * 0.7));
				const x = (u - 0.5) * 1.16 * round;
				return onOval(ac + x * da, 1, yTop - v * h, d0 + (d1 - d0) * v + (u - 0.5) * 0.0036 + 0.0016 * (1 - Math.pow(2 * u - 1, 2)));
			};
			F.add(lame, plate(fn, 3, 4, 0.0016, { uv: [0.06, 0.2] }));
			// two stitches of the lacing on each plate, and a rivet-like knot under them
			for (const u of [0.3, 0.7]) {
				const [sp] = along(fn, u, 0.2, u, 0.2, 1);
				laces.push({ p: sp.p.clone().addScaledVector(sp.n, 0.0006), n: sp.n, s: [0.0016, 0.001, 0.009] });
			}
		}
		// the lace that ties the row, run along it over the stitches
		const pts = Array.from({ length: 40 }, (_, i) => onOval(a0 + ((i + 0.5) / 40) * (a1 - a0), 1, yTop - 0.42 * h, d0 + (d1 - d0) * 0.42 + 0.0031));
		F.add(cord, rod(pts, 0.0014, { radial: 4, flat: 0.6 }));
	};

	const neck0 = o.cheeks === 'plate' || o.wings ? 1.5 : o.cheeks ? 1.3 : 0.95;
	if (o.neck === 'shikoro') {
		// four bands of plate, each riveted under the one above and flaring out past it: a skirt, not a curtain
		const a0 = 0.62;
		const a1 = TAU - 0.62;
		for (let k = 0; k < 4; k++) {
			const y = -0.004 - k * 0.03;
			const r0 = 0.006 + k * 0.027;
			const r1 = r0 + 0.034;
			const fn = (u: number, v: number) => onOval(a0 + (a1 - a0) * u, 1, y - v * 0.042, r0 + (r1 - r0) * v);
			F.add(bowl, plate(fn, 56, 3, 0.002, { uv: [TAU * (RX + r0) * UVK, 0.14] }));
			rivets.push(...along(fn, 0.02, 0.2, 0.98, 0.2, 26 + k * 4));
			F.add(trim, rod(Array.from({ length: 57 }, (_, i) => fn(i / 56, 1)), 0.0024, { radial: 5 }));
		}
	} else {
		const deep = o.neck === 'curtain';
		const rows = deep ? 4 : 3;
		const flare = deep ? 0.03 : 0.015;
		for (let k = 0; k < rows; k++) {
			const a0 = neck0 - k * 0.08;
			const d0 = 0.0065 + k * flare;
			lamRow(a0, TAU - a0, -0.004 - k * 0.043, 0.062, d0, d0 + flare + 0.006, Math.round(((TAU - 2 * a0) * (RX + d0)) / (deep ? 0.03 : 0.021)));
		}
		// the binding along the foot of the last row
		const k = rows - 1;
		const a0 = neck0 - k * 0.08;
		const d = 0.0065 + k * flare + flare + 0.007;
		const yb = -0.004 - k * 0.043 - 0.062;
		const fn = (u: number, v: number) => onOval(a0 + (TAU - 2 * a0) * u, 1, yb + 0.007 - v * 0.009, d + 0.0012);
		F.add(leather(m, '#3a1114'), plate(fn, 48, 1, 0.0022, { uv: [8, 0.2] }));
	}

	/* ---- beside the face */
	for (const s of [1, -1]) {
		if (o.cheeks === 'lamellae') {
			for (let k = 0; k < 2; k++) {
				const a0 = s > 0 ? 0.56 : -(neck0 - 0.02);
				const a1 = s > 0 ? neck0 - 0.02 : -0.56;
				lamRow(a0 + (s > 0 ? k * 0.05 : 0), a1 - (s > 0 ? 0 : k * 0.05), -0.004 - k * 0.046, 0.064, 0.006 - k * 0.001, 0.005 - k * 0.003, Math.round(((a1 - a0 - k * 0.05) * RX) / 0.021));
			}
		}
		if (o.cheeks === 'plate') {
			// one plate to each cheek, hung from the band over the ear and drawn forward to the jaw
			const fn = (u: number, v: number) => {
				const ac = s * (1.02 - 0.2 * v);
				const hw = 0.4 * Math.sqrt(Math.max(0.02, 1 - 0.82 * Math.pow(v, 2.4)));
				return onOval(ac + s * (u - 0.5) * 2 * hw, 1 - 0.07 * v * v, -0.006 - v * 0.116, 0.0058 + 0.003 * Math.sin(v * Math.PI));
			};
			F.add(lame, plate(fn, 10, 12, 0.0024, { uv: [0.3, 0.4] }));
			F.add(trim, rod(border(fn, 14, ['u0', 'v1', 'u1']), 0.0026, { radial: 6 }));
			const [boss] = along(fn, 0.5, 0.42, 0.5, 0.42, 1);
			F.add(trim, stamp('dome', [boss], [0.011, 0.005, 0.011]));
			F.add(trim, stamp('dome', [{ p: boss.p.clone().addScaledVector(boss.n, 0.004), n: boss.n }], [0.0048, 0.004, 0.0048]));
			rivets.push(...along(fn, 0.12, 0.08, 0.88, 0.08, 4));
			// the chin cord: knotted under the plate, its end a tassel
			const [hang] = along(fn, 0.5, 0.97, 0.5, 0.97, 1);
			const drop = [hang.p.clone(), hang.p.clone().add(new THREE.Vector3(-s * 0.004, -0.03, 0.006)), hang.p.clone().add(new THREE.Vector3(-s * 0.012, -0.075, 0.016)), hang.p.clone().add(new THREE.Vector3(-s * 0.016, -0.118, 0.02))];
			F.add(cord, taperedTube(drop, 0.0026, 0.0024, { segs: 10, radial: 5, sway: 0.008 }));
			F.add(cord, stamp('ball', [{ p: drop[1], n: new THREE.Vector3(0, 1, 0) }], [0.0052, 0.0052, 0.0052]));
			F.add(cord, turned([[0.0034, 0], [0.006, -0.008], [0.0072, -0.034], [0.002, -0.036]].map(([r, y]) => [r, y] as [number, number]).reverse(), { at: drop[3], seg: 10 }));
		}
		if (o.wings) {
			// the cheek plate swung up on its hinge: a leaf of plate standing off the temple, its face to the front and side
			const face = o.wings === 'red' ? lacquerRed(m) : o.wings === 'silver' ? m.silver : m.greyIron;
			const root = onOval(s * 1.06, 1, 0.012, 0.009);
			const up = new THREE.Vector3(s * 0.27, 1, -0.06).normalize();
			const out = new THREE.Vector3(s * Math.sin(0.86), 0, Math.cos(0.86));
			const across = new THREE.Vector3().crossVectors(up, out).normalize();
			const nrm = new THREE.Vector3().crossVectors(across, up).normalize();
			if (nrm.dot(out) < 0) nrm.negate();
			// the tip is swept toward the back of the head, as a wing's is
			const sweep = across.z < 0 ? 1 : -1;
			const L = 0.196;
			const W = 0.064;
			const wide = (v: number) => W * (v < 0.42 ? 0.6 + 0.4 * Math.sin((v / 0.42) * Math.PI * 0.5) : Math.pow(Math.max(0, Math.cos(((v - 0.42) / 0.58) * Math.PI * 0.5)), 0.82));
			const fn = (u: number, v: number) => {
				const w = Math.max(0.0006, wide(v));
				const x = (u - 0.5) * 2;
				return root
					.clone()
					.addScaledVector(up, v * L)
					.addScaledVector(across, x * w + sweep * 0.03 * v * v)
					.addScaledVector(nrm, 0.22 * w * (1 - x * x) + 0.03 * Math.pow(v, 2.4) - 0.004 * v);
			};
			F.add(wingRelief(m, face, o.wings), plate(fn, 12, 26, 0.0026, { facing: nrm, uv: [1, 1] }));
			F.add(trim, rod(border(fn, 26, ['u0', 'u1']), 0.003, { radial: 6 }));
			F.add(trim, rod(Array.from({ length: 16 }, (_, i) => fn(0.5, 0.03 + (i / 15) * 0.87).addScaledVector(nrm, 0.0012)), (t) => 0.003 - t * 0.0022, { radial: 5 }));
			// the hinge it turns on, a barrel along the band with a knob at each end, and the two straps riveted to the wing
			const h0 = root.clone().addScaledVector(across, -0.036).addScaledVector(nrm, 0.002);
			const h1 = root.clone().addScaledVector(across, 0.036).addScaledVector(nrm, 0.002);
			F.add(trim, rod([h0, h0.clone().lerp(h1, 0.5), h1], 0.0058, { radial: 8 }));
			F.add(trim, stamp('ball', [{ p: h0, n: across }, { p: h1, n: across }], [0.0068, 0.0068, 0.0068]));
			for (const u of [0.25, 0.75]) {
				const strap = (a: number, b: number) => (uu: number, vv: number) => fn(u + (uu - 0.5) * 0.16, a + (b - a) * vv).addScaledVector(nrm, 0.0016);
				F.add(trim, plate(strap(0.0, 0.2), 2, 4, 0.0016, { facing: nrm }));
				const pin = fn(u, 0.15);
				F.add(trim, stamp('dome', [{ p: pin.addScaledVector(nrm, 0.003), n: nrm }], [0.0042, 0.003, 0.0042]));
			}
		}
		if (o.horns) {
			const great = o.horns === 'great';
			const pts = great
				? [new THREE.Vector3(s * 0.094, 0.05, 0.02), new THREE.Vector3(s * 0.15, 0.062, 0.03), new THREE.Vector3(s * 0.205, 0.105, 0.034), new THREE.Vector3(s * 0.232, 0.18, 0.026), new THREE.Vector3(s * 0.222, 0.26, 0.012), new THREE.Vector3(s * 0.196, 0.31, 0)]
				: [new THREE.Vector3(s * 0.094, 0.045, 0.022), new THREE.Vector3(s * 0.122, 0.078, 0.026), new THREE.Vector3(s * 0.142, 0.135, 0.022), new THREE.Vector3(s * 0.144, 0.19, 0.014), new THREE.Vector3(s * 0.134, 0.232, 0.006)];
			const dir = pts[1].clone().sub(pts[0]).normalize();
			// a socket riveted to the bowl, and the horn standing in it
			F.add(trim, turned([[great ? 0.03 : 0.022, -0.004], [great ? 0.029 : 0.021, 0.004], [great ? 0.026 : 0.018, 0.016], [great ? 0.027 : 0.019, 0.02], [great ? 0.0235 : 0.016, 0.022]], { at: pts[0].clone().addScaledVector(dir, -0.002), axis: dir, seg: 18, squash: great ? 1 : 0.55 }));
			F.add(great ? hornMat(m) : trim, taperedTube(pts, great ? 0.0235 : 0.016, 0.0016, { segs: 26, radial: 10, flat: great ? 0.92 : 0.5, face: new THREE.Vector3(0, 0, 1) }));
			if (great) for (const t of [0.3, 0.52]) {
				const c = new THREE.CatmullRomCurve3(pts);
				const p = c.getPoint(t);
				const tg = c.getTangent(t);
				const r = 0.0235 * (1 - t) + 0.002;
				F.add(trim, turned([[r + 0.0012, -0.004], [r + 0.002, 0], [r + 0.0012, 0.004]], { at: p, axis: tg, seg: 14 }));
			}
		}
		if (o.tang) {
			// the ear flap, rolled up and out and curling back over at the top like a phoenix's wing
			const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.102, -0.03, 0), new THREE.Vector3(s * 0.137, -0.016, 0), new THREE.Vector3(s * 0.174, 0.024, 0), new THREE.Vector3(s * 0.192, 0.078, 0), new THREE.Vector3(s * 0.172, 0.116, 0), new THREE.Vector3(s * 0.146, 0.104, 0)]);
			const fn = (u: number, v: number) => {
				const c = curve.getPoint(v);
				const w = 0.124 - v * 0.05;
				const x = u - 0.5;
				return c.add(new THREE.Vector3(-s * 0.012 * (1 - 4 * x * x) * (1 - v), 0, x * w - 0.004));
			};
			const facing = new THREE.Vector3(s, 0.3, 0);
			F.add(trim, plate(fn, 8, 20, 0.0022, { facing, uv: [0.3, 0.5] }));
			F.add(bowl === trim ? m.gold : bowl, rod(border(fn, 20, ['u0', 'v1', 'u1']), 0.0026, { radial: 5 }));
		}
	}

	/* ---- over the brow */
	if (o.frontal) {
		const fn = (u: number, v: number) => {
			const leaf = v < 0.3 ? 0.74 + 0.26 * Math.sin((v / 0.3) * Math.PI * 0.5) : Math.pow(Math.max(0, Math.cos(((v - 0.3) / 0.7) * Math.PI * 0.5)), 0.8);
			const dip = 0.012 * Math.max(0, 1 - Math.abs(u - 0.5) * 5) * (1 - v);
			return at((u - 0.5) * 2 * 0.31 * Math.max(0.012, leaf), -0.014 - dip + v * 0.118, 0.0066 + 0.002 * Math.sin(u * Math.PI));
		};
		F.add(frontalRelief(m, o.frontal), plate(fn, 10, 16, 0.0024, { uv: [1, 1] }));
		F.add(trim, rod(border(fn, 16, ['u0', 'u1']), 0.0026, { radial: 6 }));
		rivets.push(...along(fn, 0.2, 0.06, 0.8, 0.06, 2));
	}
	if (o.tang) {
		// a peak: the front of the band turned out and down over the eyes
		const fn = (u: number, v: number) => {
			const a = (u - 0.5) * 1.9;
			return onOval(a, 1, 0.006 - v * 0.02 * Math.cos(a * 0.7), 0.004 + v * 0.05 * Math.pow(Math.cos(a * 0.82), 1.4));
		};
		F.add(trim, plate(fn, 24, 5, 0.0022, { facing: new THREE.Vector3(0, 1, 0.2), uv: [0.5, 0.15] }));
		F.add(m.gold, rod(Array.from({ length: 25 }, (_, i) => fn(i / 24, 1)), 0.0024, { radial: 5 }));
	}
	if (o.beak) {
		// the top plate runs from the crown forward and down, and juts at the brow like a ship's prow
		const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, H * 0.86, -0.062), new THREE.Vector3(0, H + 0.006, 0.0), new THREE.Vector3(0, H * 0.8, 0.078), new THREE.Vector3(0, H * 0.36, 0.118), new THREE.Vector3(0, 0.004, 0.15)]);
		const fn = (u: number, v: number) => {
			const c = curve.getPoint(v);
			const tg = curve.getTangent(v);
			const n = new THREE.Vector3(0, tg.z, -tg.y).normalize();
			if (n.y < 0 && v < 0.5) n.negate();
			const w = 0.058 * (1 - Math.pow(v, 2.6) * 0.92);
			const x = (u - 0.5) * 2;
			return c.addScaledVector(n, 0.004 - 0.4 * w * Math.pow(Math.abs(x), 1.6)).add(new THREE.Vector3(x * w, 0, 0));
		};
		F.add(bowl, plate(fn, 10, 26, 0.0024, { facing: (p) => new THREE.Vector3(0, p.y, p.z), uv: [0.2, 0.9] }));
		for (const u of [0.12, 0.88]) rivets.push(...along(fn, u, 0.06, u, 0.8, 9, new THREE.Vector3(0, 1, 1)));
	}

	F.add(o.trim === 'iron' || o.trim === 'black' ? trim : m.gold, stamp('dome', rivets, rivetSize));
	F.add(cord, stamp('box', laces, [0.0016, 0.001, 0.009]));
	const built = F.build(o.name);
	// the helmets baked in Blender (scripts/blender/manifest/relics.json) stand in once they load: same origin, true size
	const glb = HELM_GLB[o.name];
	return glb ? swapGlb(built, glb) : built;
}

/** The Blender helmets, by the code helmet's name. */
const HELM_GLB: Record<string, string> = {
	'crown-silla-helm': '/models/relics/silla-helm.glb',
	'crown-goguryeo-helm': '/models/relics/goguryeo-helm.glb',
	'crown-eulji-helm': '/models/relics/eulji-helm.glb',
	'crown-goguryeo-wing-helm': '/models/relics/goguryeo-wing-helm.glb',
	'crown-gesomun-helm': '/models/relics/gesomun-helm.glb',
	'crown-goguryeo-iron-helm': '/models/relics/goguryeo-iron-helm.glb',
	'crown-baekje-helm': '/models/relics/baekje-helm.glb',
	'crown-baekje-lacquer-helm': '/models/relics/baekje-lacquer-helm.glb',
	'crown-tang-helm': '/models/relics/tang-helm.glb',
	'crown-tang-helm-white': '/models/relics/tang-helm-white.glb',
	'crown-tang-helm-red': '/models/relics/tang-helm-red.glb',
	'crown-tang-helm-blue': '/models/relics/tang-helm-blue.glb',
	'crown-tang-helm-black': '/models/relics/tang-helm-black.glb'
};

/** Silla's helmet of upright plates (종장판주): a tall bell of two dozen strips under a domed cap, cheek guards of lamellae, and a short red brush. */
export function sillaPlateHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-silla-helm', shape: 'cone', metal: 'iron', plates: 24, trim: 'iron', cord: '#a01c20', plume: { kind: 'tuft', color: '#b3201f' }, cheeks: 'lamellae', neck: 'lamellae' });
}

/** Goguryeo's horned helmet, as the armoured riders of the murals wear it: a peaked bowl of plates, a gilt horn at each temple, a red horsehair tail. */
export function goguryeoHornHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-helm', shape: 'peak', metal: 'iron', plates: 18, trim: 'gilt', scroll: true, cord: '#8d1217', plume: { kind: 'tail', color: '#b3201f' }, horns: 'short', frontal: 'flame', cheeks: 'lamellae', neck: 'lamellae' });
}

/** Eulji Mundeok's: the horned helm made his own, with an ox's great horns in gilt sockets, a black tail and dark lacing. */
export function euljiHornHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-eulji-helm', shape: 'peak', metal: 'iron', plates: 18, trim: 'gilt', scroll: true, cord: '#22232a', plume: { kind: 'tail', color: '#1c1a1e' }, horns: 'great', cheeks: 'plate', neck: 'lamellae' });
}

/**
 * Goguryeo's winged helmet: a peaked bowl whose two cheek plates are hinged at the brow and swung up, so
 * they stand off the temples like wings, rimmed and veined. The palace guard's are silver under a white tail.
 */
export function goguryeoWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-wing-helm', shape: 'peak', metal: 'iron', plates: 18, trim: 'silver', scroll: true, cord: '#2a2c33', plume: { kind: 'tail', color: '#ece8de' }, wings: 'silver', frontal: 'flame', cheeks: 'plate', neck: 'lamellae' });
}

/**
 * Yeon Gesomun's: the winged helm in his house's black iron. The wings are lacquered red and rimmed in
 * gilt, the three-legged crow stands in its sun over the brow, and the tail is crimson.
 */
export function gesomunWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-gesomun-helm', shape: 'peak', metal: 'black', plates: 16, trim: 'gilt', scroll: true, cord: '#a01c20', plume: { kind: 'tail', color: '#96131a' }, wings: 'red', frontal: 'crow', cheeks: 'plate', neck: 'lamellae' });
}

/** The riders' helm in plain iron, its wing plates iron too (Tonggou tomb 12, Samsilchong). */
export function goguryeoIronWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-iron-helm', shape: 'peak', metal: 'iron', plates: 18, trim: 'iron', cord: '#8d1217', plume: { kind: 'tuft', color: '#1c1a1e' }, wings: 'iron', cheeks: 'lamellae', neck: 'lamellae' });
}

/** The round helmet of the chronicle's Baekje, a spray of pheasant tail in its socket: Gyebek's. */
export function baekjeRoundHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-baekje-helm', shape: 'round', metal: 'iron', plates: 12, trim: 'gilt', scroll: true, cord: '#a01c20', plume: { kind: 'pheasant', color: '#b08a3a' }, cheeks: 'lamellae', neck: 'lamellae' });
}

/** The same bowl in black lacquer over hide, laced in yellow, to go with the Gongsanseong armour. */
export function baekjeLacquerHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-baekje-lacquer-helm', shape: 'round', metal: 'black', plates: 12, trim: 'black', cord: '#c9981c', cheeks: 'lamellae', neck: 'lamellae' });
}

/**
 * A Tang helmet (兜鍪), as the armoured guardians of the Tang tombs wear it: a round bowl of one piece
 * ribbed in gilt under a tall spike and a ring of red horsehair, a peak over the brow, the ear flaps
 * curled up and back, and a deep curtain of broad plates flaring to the shoulders.
 */
export function tangHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-tang-helm', shape: 'round', metal: 'gilt', ribs: 8, trim: 'gilt', scroll: true, cord: '#96391a', plume: { kind: 'tuft', color: '#b3201f' }, neck: 'curtain', tang: true });
}

/**
 * The Tang generals' helmets, one for each colour of the Four Dragons and the Four Beasts: the Tang
 * bowl with its curled ear flaps and deep neck guard, lacquered or left bright, and in place of the
 * spike a gilt finial with a tall brush of yak tail dyed the general's colour. Gold is kept to the
 * finial and a few rims; the rest is the colour, grey and black.
 */
export function tangGeneralHelm(color: 'white' | 'red' | 'blue' | 'black'): (m: RelicMats) => THREE.Group {
	const C = {
		white: { metal: 'silver', trim: 'silver', plume: '#efebe2', cord: '#d9d3c2' },
		red: { metal: 'black', trim: 'black', plume: '#b3201f', cord: '#8a1512', lacquer: '#8e1016' },
		blue: { metal: 'iron', trim: 'iron', plume: '#1f4c9e', cord: '#123a78', lacquer: '#1d3b78' },
		black: { metal: 'black', trim: 'silver', plume: '#151317', cord: '#2a2a30' }
	} as const;
	const c: { metal: Metal; trim: Metal; plume: string; cord: string; lacquer?: string } = C[color];
	return (m) => helmet(m, { name: `crown-tang-helm-${color}`, shape: 'round', metal: c.metal, ribs: 8, trim: c.trim, scroll: true, cord: c.cord, lacquer: c.lacquer, lames: color === 'white' ? 'silver' : color === 'blue' ? 'iron' : 'black', plume: { kind: 'ox', color: c.plume }, neck: 'curtain', tang: true });
}

/**
 * Yamato's prowed helmet (衝角付冑): bands riveted round the bowl, a top plate that juts at the brow
 * like a ship's prow, and a neck guard of four broad plate bands flaring wider and wider, rimmed in gilt bronze.
 */
export function yamatoProwHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-yamato-helm', shape: 'round', metal: 'iron', bands: true, trim: 'gilt', cord: '#5a2a22', neck: 'shikoro', beak: true });
}

/* ------------------------------------------------------------------ court headdresses */

/**
 * The mian (冕冠) of the Tang emperor's gunmian: a black cap under a board that is round in front and
 * square behind, black above and crimson beneath, with twelve strings of white jade beads hanging
 * before the face and twelve behind, a jade hairpin through the cap, and silk plugs hung at the ears.
 */
export function mianCrown(m: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-mian';
	const black = m.lacquer;
	const red = cloth(m, '#a3251e');
	// the cap (武)
	const body = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.08, 0.1, 48, 1, true), black);
	body.scale.z = 1.22;
	body.position.y = 0.046;
	body.castShadow = true;
	g.add(body);
	const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.004, 48), black);
	lid.scale.z = 1.22;
	lid.position.y = 0.096;
	g.add(lid);
	for (const [y, r] of [
		[0.0, 0.0805],
		[0.094, 0.0745]
	]) {
		const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.003, 8, 56), m.gold);
		rim.rotation.x = Math.PI / 2;
		rim.scale.set(1, 1.22, 1);
		rim.position.y = y;
		g.add(rim);
	}
	// a gold plaque at the brow
	const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.003), m.gold);
	plaque.position.set(0, 0.04, 0.096);
	g.add(plaque);
	// the jade pin that holds cap to topknot (玉簪導)
	const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0025, 0.26, 10), m.jade);
	pin.rotation.z = Math.PI / 2;
	pin.position.y = 0.05;
	g.add(pin);
	// the board (綖): front edge rounded and a little lower than the back
	const W = 0.2;
	const L = 0.42;
	const board = new THREE.Group();
	board.position.y = 0.106;
	board.rotation.x = 0.1;
	const shape = new THREE.Shape();
	shape.moveTo(-W / 2, -L / 2);
	shape.lineTo(W / 2, -L / 2);
	shape.lineTo(W / 2, L / 2 - 0.05);
	shape.quadraticCurveTo(W / 2, L / 2, W / 2 - 0.05, L / 2);
	shape.lineTo(-W / 2 + 0.05, L / 2);
	shape.quadraticCurveTo(-W / 2, L / 2, -W / 2, L / 2 - 0.05);
	shape.closePath();
	const top = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: false, curveSegments: 10 }), black);
	top.rotation.x = Math.PI / 2;
	top.position.y = 0.009;
	top.castShadow = true;
	board.add(top);
	const under = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }), red);
	under.rotation.x = Math.PI / 2;
	under.position.y = 0.004;
	board.add(under);
	// twelve strings before and twelve behind (旒), twelve white jade beads on each
	const STR = 12;
	const BEADS = 12;
	const beadGeo = new THREE.SphereGeometry(0.0042, 10, 8);
	const beads = new THREE.InstancedMesh(beadGeo, m.jade, STR * BEADS * 2);
	const mat4 = new THREE.Matrix4();
	let n = 0;
	for (const end of [1, -1]) {
		for (let i = 0; i < STR; i++) {
			const x = (i - (STR - 1) / 2) * 0.0158;
			const z = end * (L / 2 - 0.006) - (end > 0 ? Math.pow(Math.abs(x) / (W / 2), 2.4) * 0.03 : 0);
			const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, BEADS * 0.0125 + 0.008, 4), red);
			cord.position.set(x, -(BEADS * 0.0125 + 0.008) / 2, z);
			board.add(cord);
			for (let k = 0; k < BEADS; k++) {
				mat4.makeTranslation(x, -0.012 - k * 0.0125, z);
				beads.setMatrixAt(n++, mat4);
			}
		}
	}
	beads.castShadow = true;
	board.add(beads);
	g.add(board);
	// the cords tied under the chin (纓) and the plugs of yellow silk at the ears (充耳)
	for (const s of [1, -1]) {
		const tie = new THREE.Mesh(
			stripGeo({ spine: [new THREE.Vector3(s * 0.078, 0.03, 0.01), new THREE.Vector3(s * 0.084, -0.06, 0.02), new THREE.Vector3(s * 0.07, -0.16, 0.04), new THREE.Vector3(s * 0.05, -0.25, 0.05)], width: 0.012, face: new THREE.Vector3(s, 0, 0.3), sway: 0.012, segU: 2, segV: 18, uv: 'metres' }),
			red
		);
		g.add(tie);
		const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.1, 4), m.gold);
		thread.position.set(s * 0.118, 0, 0);
		g.add(thread);
		g.add(lump(cloth(m, '#e2b01e'), 0.008, 0.008, 0.008, s * 0.118, -0.054, 0));
	}
	return g;
}

/**
 * The flower hairpins of a Tang consort (鈿釵): gilt flower plaques set across the front of a high
 * knot of hair, one for each step of her rank, a spray of small gold flowers on a wire behind each,
 * a wing-shaped plate at each temple (博鬢) and a long pendant falling to the shoulder.
 */
export function flowerHairpins(m: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-flower-hairpins';
	const RX = 0.066;
	const RZ = 0.078;
	const N = 8;
	// the frame the plaques are pinned to
	for (const [y, k] of [
		[0.055, 1],
		[0.1, 0.9]
	]) {
		const hoop = new THREE.Mesh(new THREE.TorusGeometry(RX * k, 0.002, 6, 48, Math.PI * 1.3), m.gold);
		hoop.rotation.set(Math.PI / 2, 0, Math.PI / 2 - Math.PI * 0.65);
		hoop.scale.set(1, RZ / RX, 1);
		hoop.position.y = y;
		g.add(hoop);
	}
	for (let i = 0; i < N; i++) {
		const a = (i - (N - 1) / 2) * 0.27;
		const x = Math.sin(a) * (RX + 0.006);
		const z = Math.cos(a) * (RZ + 0.006);
		const yaw = Math.atan2(Math.sin(a) / RX, Math.cos(a) / RZ);
		// a plaque (鈿): six petals of gold round a pearl
		const flower = new THREE.Group();
		flower.position.set(x, 0.078 + Math.cos(a) * 0.012, z);
		flower.rotation.y = yaw;
		for (let k = 0; k < 6; k++) {
			const p = (k / 6) * Math.PI * 2;
			const petal = lump(m.gold, 0.007, 0.0095, 0.002, Math.cos(p) * 0.0095, Math.sin(p) * 0.0095, 0, [0, 0, p - Math.PI / 2]);
			flower.add(petal);
		}
		flower.add(lump(m.jade, 0.0046, 0.0046, 0.004, 0, 0, 0.002));
		g.add(flower);
		// the spray behind it (花樹): a wire stem with small flowers that tremble
		const h = 0.07 + Math.cos(a) * 0.03;
		const lean = new THREE.Vector3(Math.sin(a) * 0.02, h, Math.cos(a) * 0.006);
		const base = new THREE.Vector3(x * 0.92, 0.1, z * 0.92);
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.001, lean.length(), 5), m.gold);
		stem.position.copy(base).addScaledVector(lean, 0.5);
		stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean.clone().normalize());
		g.add(stem);
		for (let k = 0; k < 3; k++) {
			const at = base.clone().addScaledVector(lean, 0.5 + k * 0.25);
			const bud = lump(k === 2 ? m.jade : m.gold, 0.0052, 0.0052, 0.0052, at.x + (k - 1) * 0.008 * Math.cos(a), at.y, at.z);
			g.add(bud);
		}
	}
	for (const s of [1, -1]) {
		// 博鬢: a plate sweeping back from the temple
		const wing = new THREE.Mesh(
			stripGeo({ spine: [new THREE.Vector3(s * 0.07, 0.062, 0.03), new THREE.Vector3(s * 0.086, 0.04, -0.02), new THREE.Vector3(s * 0.094, 0.0, -0.07), new THREE.Vector3(s * 0.09, -0.05, -0.1)], width: (t) => 0.03 * Math.sin((t * 0.85 + 0.15) * Math.PI) + 0.004, face: new THREE.Vector3(s, 0, 0), camber: 0.12, segU: 3, segV: 18, uv: 'metres' }),
			m.gold
		);
		wing.castShadow = true;
		g.add(wing);
		// a pendant from the temple to the shoulder, a leaf of gold at its end
		const drop = new THREE.Mesh(
			stripGeo({ spine: [new THREE.Vector3(s * 0.076, 0.05, 0.05), new THREE.Vector3(s * 0.088, -0.04, 0.056), new THREE.Vector3(s * 0.092, -0.14, 0.056), new THREE.Vector3(s * 0.094, -0.23, 0.054)], width: (t) => (t > 0.86 ? 0.018 * Math.sin(((t - 0.86) / 0.14) * Math.PI) + 0.003 : 0.003), face: new THREE.Vector3(s * 0.3, 0, 1), sway: 0.016, swayPow: 1.4, segU: 2, segV: 28, uv: 'metres' }),
			m.gold
		);
		g.add(drop);
	}
	return g;
}

/**
 * The black horsehair hat (갓) the gods of the kut are dressed in: a wide brim and a small straight
 * crown, tied under the chin. With `feathers` it is the dancing hat of the mudang, two tall feathers
 * standing from the crown.
 */
function gat(m: RelicMats, name: string, o: { brim: number; strings: string; feathers?: string }): THREE.Group {
	const g = new THREE.Group();
	g.name = name;
	const hair = leather(m, '#0c0c0f');
	// the brim (양태): a shallow cone, lowest at its edge
	const brimPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 12; i++) {
		const t = i / 12;
		brimPts.push(new THREE.Vector2(0.066 + (o.brim - 0.066) * t, 0.036 - t * t * 0.022));
	}
	const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 64), hair);
	brim.castShadow = true;
	g.add(brim);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(o.brim, 0.0022, 6, 72), hair);
	rim.rotation.x = Math.PI / 2;
	rim.position.y = 0.014;
	g.add(rim);
	// the crown (대우)
	const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.125, 48), hair);
	crown.position.y = 0.036 + 0.0625;
	crown.castShadow = true;
	g.add(crown);
	const bandMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0685, 0.069, 0.012, 48, 1, true), cloth(m, '#1a1a20'));
	bandMesh.position.y = 0.044;
	g.add(bandMesh);
	// the strings (갓끈), tied under the chin and left long
	const silk = cloth(m, o.strings);
	for (const s of [1, -1]) {
		const tie = new THREE.Mesh(
			stripGeo({ spine: [new THREE.Vector3(s * 0.07, 0.034, 0.012), new THREE.Vector3(s * 0.08, -0.08, 0.03), new THREE.Vector3(s * 0.05, -0.2, 0.07), new THREE.Vector3(s * 0.03, -0.36, 0.09)], width: 0.016, face: new THREE.Vector3(s * 0.4, 0, 1), sway: 0.02, swayPow: 1.4, segU: 2, segV: 24, uv: 'metres' }),
			silk
		);
		g.add(tie);
	}
	if (o.feathers) {
		const vane = cloth(m, o.feathers, { rough: 0.7 });
		for (const s of [1, -1]) {
			const spine = [new THREE.Vector3(s * 0.02, 0.16, 0), new THREE.Vector3(s * 0.034, 0.24, -0.004), new THREE.Vector3(s * 0.05, 0.31, -0.012), new THREE.Vector3(s * 0.06, 0.37, -0.03)];
			g.add(new THREE.Mesh(stripGeo({ spine, width: (t) => 0.034 * Math.sin((t * 0.9 + 0.1) * Math.PI) + 0.004, face: new THREE.Vector3(0, 0, 1), camber: 0.25, sway: 0.024, segU: 4, segV: 20, uv: 'metres' }), vane));
		}
	}
	return g;
}

/** The death-messenger's hat: the brim wide enough to hide his eyes, the strings white. */
export function reaperGat(m: RelicMats): THREE.Group {
	return gat(m, 'crown-reaper-gat', { brim: 0.25, strings: '#ece7da' });
}

/** Bari's hat: the mudang's black hat with two orange feathers and red strings. */
export function bariGat(m: RelicMats): THREE.Group {
	return gat(m, 'crown-bari-gat', { brim: 0.24, strings: '#b3261a', feathers: '#e07a1c' });
}
