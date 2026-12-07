import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { cached, cloth, dotted, lighten } from './attireCloth';
import { silkMaterial } from './relicSurface';
import { loft, lump, type Sec } from './attireShape';
import { hwarangJougwanParts } from './relicModelsExtra';

/**
 * Soft headwear for the hall of dress: caps of black silk, a felt hat, a hood, a kerchief, cloth wound
 * round the head, and one god's helmet. These belong to no relic. Anything that is a relic (every crown,
 * gold or gilt cap, excavated helmet and gat in the relic hall) is worn from `crownHall.ts` instead.
 *
 * Each is built at the cap seat: its origin sits 4.8 cm under the top of the head, where the skull
 * is about 7.3 cm wide to each side and 9.4 cm deep, centred 6 mm behind the axis.
 */

export type HatMaker = (m: RelicMats) => THREE.Group;

const HEAD_RX = 0.074;
const HEAD_RZ = 0.096;
const HEAD_CZ = -0.008;

/** Sections round the skull from `y0` up to a closed top, `out` metres clear of it. */
function dome(y0: number, height: number, out: number, swell = 1): Sec[] {
	const secs: Sec[] = [];
	for (let i = 0; i <= 10; i++) {
		const t = i / 10;
		const k = Math.sqrt(Math.max(0, 1 - t * t)) * (1 + Math.sin(t * Math.PI) * (swell - 1));
		secs.push({ y: y0 + height * t, rx: (HEAD_RX + out) * k + 0.001, rz: (HEAD_RZ + out) * k + 0.001, cz: HEAD_CZ });
	}
	return secs;
}

/** A small black cap of silk gauze over the topknot, with its knot showing behind (幘): the envoys’ cap in the Tang scroll. */
export const clothCap =
	(color = '#17151a', knot = true): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const silk = cloth(m, color);
		g.add(loft(dome(-0.016, 0.085, 0.006, 1.05), silk, { seg: 36 }));
		// the raised back over the topknot
		g.add(lump(silk, 0.045, 0.05, 0.04, 0, 0.06, -0.035));
		if (knot) for (const s of [1, -1]) g.add(lump(silk, 0.012, 0.035, 0.008, s * 0.03, 0.005, -0.1, [0.3, 0, s * 0.3]));
		return g;
	};

/** The small black lacquered cap of the Asuka court: a short upright box over the topknot, on a flat brim, as the men of the Takamatsuzuka walls wear it. */
export const asukaCap =
	(): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const lacquer = cloth(m, '#0e0d10', { rough: 0.32 });
		const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.006, 40), lacquer);
		brim.position.set(0, 0.058, -0.012);
		g.add(brim);
		const body = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.035, 0.074, 28), lacquer);
		body.position.set(0, 0.1, -0.012);
		g.add(body);
		return g;
	};

/** A tall felt cap with a rounded top, dotted all over: the Persian envoy’s on the chronicle’s board. */
export const feltCap =
	(base: string, dot: string): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const felt = dotted(m, base, dot);
		const secs: Sec[] = [];
		const rows: [number, number][] = [
			[-0.02, 1.08],
			[0.03, 1.1],
			[0.09, 1.08],
			[0.14, 1.0],
			[0.18, 0.84],
			[0.205, 0.6],
			[0.22, 0.3],
			[0.224, 0.02]
		];
		for (const [y, k] of rows) secs.push({ y, rx: HEAD_RX * k + 0.004, rz: HEAD_RZ * k + 0.004, cz: HEAD_CZ });
		g.add(loft(secs, felt, { seg: 40 }));
		// a rolled band at the brow
		const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.011, 8, 40), cloth(m, '#c9a23a'));
		band.rotation.x = Math.PI / 2;
		band.scale.set(HEAD_RX * 1.08 + 0.006, HEAD_RZ * 1.08 + 0.006, 1);
		band.position.set(0, -0.014, HEAD_CZ);
		g.add(band);
		return g;
	};

/** A small pointed hat, tied at the brow: the Rabbit King’s. */
export const peakedHat =
	(color: string, band: string): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const silk = cloth(m, color);
		const secs: Sec[] = [];
		for (let i = 0; i <= 8; i++) {
			const t = i / 8;
			const k = Math.pow(1 - t, 1.25);
			secs.push({ y: -0.01 + t * 0.2, rx: (HEAD_RX * 0.82 + 0.004) * k + 0.001, rz: (HEAD_RZ * 0.82 + 0.004) * k + 0.001, cz: HEAD_CZ - t * 0.02 });
		}
		g.add(loft(secs, silk, { seg: 32 }));
		const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 36), cloth(m, band));
		ring.rotation.x = Math.PI / 2;
		ring.scale.set(HEAD_RX * 0.84 + 0.006, HEAD_RZ * 0.84 + 0.006, 1);
		ring.position.set(0, -0.004, HEAD_CZ);
		g.add(ring);
		return g;
	};

/** A hood or veil over the head, open at the face and falling to the shoulders behind: the state shaman’s white veil, an old woman’s kerchief. */
export const hood =
	(color: string, o: { drop?: number; edge?: string; open?: number } = {}): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const silk = cloth(m, color);
		const drop = o.drop ?? 0.26;
		const open = o.open ?? 0.78;
		const secs: Sec[] = [];
		const n = 14;
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const y = 0.062 - t * (0.062 + drop);
			// round over the crown, straight down the sides, spreading onto the shoulders
			const over = y > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.064, 2))) : 1;
			const spread = y < -0.12 ? (-0.12 - y) * 0.9 : 0;
			secs.push({ y, rx: (HEAD_RX + 0.012) * over + spread + 0.002, rz: (HEAD_RZ + 0.012) * over + spread * 0.8 + 0.002, cz: HEAD_CZ - 0.008 - spread * 0.3 });
		}
		g.add(loft(secs, silk, { seg: 40, arc: [open, Math.PI * 2 - open], sway: (t) => t * t * 0.02 }));
		if (o.edge) {
			const tie = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 6, 40, Math.PI * 2 - open * 2), cloth(m, o.edge));
			tie.rotation.set(Math.PI / 2, 0, open - Math.PI / 2 + Math.PI);
			tie.scale.set(HEAD_RX + 0.016, HEAD_RZ + 0.016, 1);
			tie.position.set(0, 0.004, HEAD_CZ - 0.008);
			g.add(tie);
		}
		return g;
	};

/** A length of cloth wound twice round the head and knotted at the brow: the Wa envoy of the Liang scroll. */
export const headWrap =
	(color: string): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const silk = cloth(m, color);
		for (const [y, r] of [
			[-0.006, 0.02],
			[0.024, 0.018]
		]) {
			const turn = new THREE.Mesh(new THREE.TorusGeometry(1, r, 8, 40), silk);
			turn.rotation.x = Math.PI / 2;
			turn.scale.set(HEAD_RX + 0.008 - y * 0.15, HEAD_RZ + 0.008 - y * 0.15, 1);
			turn.position.set(0, y, HEAD_CZ);
			g.add(turn);
		}
		g.add(lump(silk, 0.03, 0.026, 0.02, 0, 0.012, HEAD_RZ + HEAD_CZ + 0.02));
		return g;
	};

/**
 * A black gat with a round crown: a low dome like an overturned bowl on a wide flat brim, tied under the
 * chin, a streamer hung from the brim. The fire warrior's; the crown is never the tall cylinder of the later gat.
 */
export const roundGat =
	(color = '#141216', streamer?: string): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const silk = cloth(m, color, { rough: 0.5 });
		const BRIM = 0.004;
		// the brim: a flat ring, a finger's width of droop at its edge
		g.add(
			loft(
				[
					{ y: BRIM + 0.004, rx: HEAD_RX + 0.004, rz: HEAD_RZ + 0.004, cz: HEAD_CZ },
					{ y: BRIM + 0.003, rx: 0.15, rz: 0.158, cz: HEAD_CZ },
					{ y: BRIM - 0.004, rx: 0.212, rz: 0.218, cz: HEAD_CZ },
					{ y: BRIM - 0.008, rx: 0.214, rz: 0.22, cz: HEAD_CZ },
					{ y: BRIM - 0.006, rx: 0.15, rz: 0.158, cz: HEAD_CZ },
					{ y: BRIM - 0.003, rx: HEAD_RX + 0.004, rz: HEAD_RZ + 0.004, cz: HEAD_CZ }
				],
				silk,
				{ seg: 64 }
			)
		);
		// the crown: half a sphere, no taller than it is wide
		g.add(loft(dome(BRIM, 0.07, 0.008, 1.02), silk, { seg: 48 }));
		const cord = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0045, 8, 48), cloth(m, streamer ?? '#2a2630'));
		cord.rotation.x = Math.PI / 2;
		cord.scale.set(HEAD_RX + 0.011, HEAD_RZ + 0.011, 1);
		cord.position.set(0, BRIM + 0.008, HEAD_CZ);
		g.add(cord);
		// the ties come down in front of the ears to a knot under the chin
		for (const s of [1, -1]) {
			const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.2, 6), cloth(m, '#e9e4d8'));
			tie.position.set(s * (HEAD_RX + 0.012 - 0.022), -0.098, HEAD_CZ + 0.03);
			tie.rotation.z = s * 0.22;
			g.add(tie);
		}
		if (streamer) {
			// a long streamer from the back of the brim
			const band = cloth(m, streamer);
			for (const s of [1, -1]) {
				const tail = lump(band, 0.012, 0.2, 0.003, s * 0.05, -0.2, HEAD_CZ - 0.2, [0.08, 0, s * 0.06]);
				g.add(tail);
			}
		}
		return g;
	};

/** A god’s bowl helmet of blued steel with a gilt trident on the brow: Uré the Thunder’s. It is worn at the cap seat: its rim rides on the brow, clear of the eyes. */
export const tridentHelm =
	(): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const steel = cached(m, 'hat:blued', () => {
			const mat = m.bluedSteel.clone();
			mat.color.set('#4d6f9e');
			mat.userData.owned = true;
			return mat;
		});
		g.add(loft(dome(-0.014, 0.1, 0.014, 1.04), steel, { seg: 40 }));
		const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 8, 40), m.gold);
		rim.rotation.x = Math.PI / 2;
		rim.scale.set(HEAD_RX + 0.018, HEAD_RZ + 0.018, 1);
		rim.position.set(0, -0.012, HEAD_CZ);
		g.add(rim);
		// a short guard of plates behind the neck, hung from the rim
		g.add(
			loft(
				[
					{ y: -0.012, rx: HEAD_RX + 0.018, rz: HEAD_RZ + 0.018, cz: HEAD_CZ },
					{ y: -0.07, rx: HEAD_RX + 0.03, rz: HEAD_RZ + 0.03, cz: HEAD_CZ - 0.006 },
					{ y: -0.12, rx: HEAD_RX + 0.05, rz: HEAD_RZ + 0.046, cz: HEAD_CZ - 0.012 }
				],
				steel,
				{ seg: 28, arc: [1.75, Math.PI * 2 - 1.75] }
			)
		);
		// the trident stands from a plate on the brow
		const z = HEAD_RZ + HEAD_CZ + 0.012;
		g.add(lump(m.gold, 0.026, 0.022, 0.006, 0, 0.022, z));
		for (const [x, h, tilt] of [
			[0, 0.17, 0],
			[0.032, 0.11, -0.28],
			[-0.032, 0.11, 0.28]
		]) {
			const prong = new THREE.Mesh(new THREE.ConeGeometry(0.008, h, 6), m.gold);
			prong.position.set(x + Math.sin(-tilt) * h * 0.45, 0.042 + h * 0.5, z + 0.006);
			prong.rotation.z = tilt;
			g.add(prong);
		}
		const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), m.gold);
		bar.rotation.z = Math.PI / 2;
		bar.position.set(0, 0.052, z + 0.006);
		g.add(bar);
		// a tuft of red at the top of the bowl
		g.add(lump(m.crimsonSilk, 0.02, 0.03, 0.02, 0, 0.096, HEAD_CZ));
		return g;
	};

/** A tall round cap of fur with a thick rolled brim and a knob on the crown: the Khitan chief's, on the chronicle's board. */
export const furHat =
	(fur: string, crown = fur): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const pelt = cloth(m, fur, { rough: 1 });
		g.add(loft(dome(0.02, 0.16, 0.022, 1.12), cloth(m, crown, { rough: 1 }), { seg: 40 }));
		// the brim: lumps of fur round the head, thick as a fist
		for (let i = 0; i < 14; i++) {
			const a = (i / 14) * Math.PI * 2;
			g.add(lump(pelt, 0.05, 0.042, 0.05, Math.sin(a) * (HEAD_RX + 0.03), 0.012, HEAD_CZ + Math.cos(a) * (HEAD_RZ + 0.03)));
		}
		g.add(lump(cloth(m, '#a8803a'), 0.022, 0.03, 0.022, 0, 0.19, HEAD_CZ));
		return g;
	};

/**
 * A hawk's head worn over the brow: a cap of brown feathers with the bird's beak over the forehead, its eyes
 * above, two tufts standing, and a red band tied under it. The Falcon Chief's, on the chronicle's board.
 */
export const falconHat =
	(): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		const plume = cloth(m, '#8a6a4a', { rough: 1 });
		g.add(loft(dome(-0.012, 0.09, 0.012, 1.08), plume, { seg: 36 }));
		// the face of the bird over the brow: pale cheeks, black eyes ringed in yellow, a hooked beak
		const z = HEAD_RZ + HEAD_CZ + 0.012;
		g.add(lump(cloth(m, '#e8dcc4', { rough: 1 }), 0.06, 0.04, 0.03, 0, 0.04, z - 0.01));
		for (const s of [1, -1]) {
			g.add(lump(cloth(m, '#d9a42a'), 0.017, 0.017, 0.008, s * 0.03, 0.05, z + 0.012));
			g.add(lump(cloth(m, '#111013'), 0.01, 0.01, 0.006, s * 0.03, 0.05, z + 0.018));
			// the ear tufts
			g.add(lump(plume, 0.016, 0.06, 0.012, s * 0.055, 0.105, HEAD_CZ + 0.02, [0, 0, -s * 0.5]));
		}
		g.add(lump(cloth(m, '#3a3430'), 0.012, 0.026, 0.018, 0, 0.022, z + 0.02, [0.5, 0, 0]));
		// feathers down the back of the neck
		for (let i = 0; i < 5; i++) g.add(lump(plume, 0.05 - i * 0.004, 0.03, 0.014, 0, -0.03 - i * 0.03, HEAD_CZ - HEAD_RZ - 0.01, [0.2, 0, 0]));
		const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 40), cloth(m, '#c8202e'));
		band.rotation.x = Math.PI / 2;
		band.scale.set(HEAD_RX + 0.012, HEAD_RZ + 0.012, 1);
		band.position.set(0, -0.012, HEAD_CZ);
		g.add(band);
		return g;
	};

/** The line a flopped crown follows, from the bowl up, over and down to its hanging tip. */
const FLOP = new THREE.CatmullRomCurve3([
	new THREE.Vector3(0, 0.012, -0.008),
	new THREE.Vector3(0, 0.1, -0.02),
	new THREE.Vector3(0, 0.168, -0.004),
	new THREE.Vector3(0, 0.196, 0.046),
	new THREE.Vector3(0, 0.176, 0.098),
	new THREE.Vector3(0, 0.128, 0.122),
	new THREE.Vector3(0, 0.092, 0.118)
]);

/**
 * A silk crown that cannot stand: a tapering sock that rises, folds forward and hangs, creased where it
 * folds, flattened a little by its own weight where it hangs, and free to swing from the fold to the tip.
 */
function flopGeo(): THREE.BufferGeometry {
	const N = 56;
	const R = 40;
	const pos: number[] = [];
	const sway: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const X = new THREE.Vector3(1, 0, 0);
	for (let i = 0; i <= N; i++) {
		const t = i / N;
		const p = FLOP.getPoint(t);
		const T = FLOP.getTangent(t);
		const Nn = new THREE.Vector3().crossVectors(T, X).normalize();
		// full at the bowl, slimming steadily, with a small soft knob of a tip
		const r = (0.079 - 0.058 * Math.pow(t, 0.75)) * (t > 0.94 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.94) / 0.06, 2))) * 0.9 + 0.1 : 1);
		// how hard the cloth is folding here, and how far along the hanging part it is
		const fold = Math.exp(-Math.pow((t - 0.5) / 0.16, 2));
		const hang = THREE.MathUtils.smoothstep(t, 0.5, 1);
		for (let k = 0; k <= R; k++) {
			const a = (k / R) * Math.PI * 2;
			// creases: on the inside of the fold (toward the brow) the cloth bunches; a seam's slight ridge runs up the back
			const inner = Math.max(0, -Math.sin(a));
			const crease = 1 + fold * inner * 0.16 * Math.sin(a * 7 + t * 9) - fold * inner * 0.12 + 0.025 * Math.sin(a * 3 + t * 14) * (0.3 + hang);
			const rx = r * crease * (1 + 0.1 * hang);
			const rn = r * crease * (1 - 0.14 * hang) * (1 + 0.26 * Math.max(0, 1 - t / 0.3));
			const v = p.clone().addScaledVector(X, Math.cos(a) * rx).addScaledVector(Nn, Math.sin(a) * rn);
			pos.push(v.x, v.y, v.z);
			// the hanging end swings; the standing part does not
			const sw = hang * hang;
			sway.push(0.02 * sw, 0, 0.014 * sw);
			uv.push(k / R, t);
		}
	}
	for (let i = 0; i < N; i++)
		for (let k = 0; k < R; k++) {
			const a0 = i * (R + 1) + k;
			const b0 = a0 + R + 1;
			idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
		}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
}


/**
 * A soft cap of black cloth whose tall crown leans and folds forward over the brow, with a small
 * round button at the front of the band: the Goguryeo-style cap the chronicle calls bokbalgun (복발건).
 * The murals show soft folded caps (절풍, 책) on men of every rank; this one, with its crown flopping
 * forward, is the chronicle's reading of them, not an excavated piece.
 */
export const foldedCap =
	(color = '#17151a', button: string | null = '#c9c4b8'): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		// soft silk worn matt: black stays black, with only a low sheen where the light skims a fold
		const silk = cached(m, `cloth:flop:${color}`, () => {
			const mat = silkMaterial(m.kit, color, lighten(color, 0.22), { damask: false, roughness: 0.82 });
			mat.sheen = 0.45;
			mat.sheenRoughness = 0.6;
			return mat;
		});
		// the band and the bowl over the skull
		g.add(loft(dome(-0.02, 0.08, 0.008, 1.08), silk, { seg: 36 }));
		// the crown: one soft sock of silk rising off the bowl, folding over and hanging before the brow
		const crown = new THREE.Mesh(flopGeo(), silk);
		crown.castShadow = true;
		g.add(crown);
		if (button) g.add(lump(cloth(m, button, { rough: 0.35 }), 0.011, 0.011, 0.005, 0, 0.022, (HEAD_RZ + 0.008) * 0.98 + HEAD_CZ));
		return g;
	};

/**
 * The Invisibility Cap of the Dokkaebi (도깨비감투): a bokbalgun like any other, in a black worn soft
 * and brownish, and one square of red cloth patched onto the side of its crown where an ember once
 * burned through. The folk tale's patch is what gives the thief away; the chronicle keeps it.
 */
export const dokkaebiGamtu: HatMaker = (m) => {
	const g = foldedCap('#221d1c', null)(m);
	g.name = 'crown-dokkaebi-gamtu';
	const red = cloth(m, '#b3201c', { rough: 0.8 });
	// the patch, on his right side of the crown where it leans forward, with its four stitched edges
	const patch = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.034, 0.03), red);
	patch.position.set(-0.041, 0.176, 0.03);
	patch.rotation.set(0, 0.35, 0.12);
	patch.castShadow = true;
	g.add(patch);
	const thread = cloth(m, '#e9dcc0', { rough: 0.9 });
	for (const [dy, dz] of [
		[0.016, 0],
		[-0.016, 0],
		[0, 0.015],
		[0, -0.015]
	] as const) {
		g.add(lump(thread, 0.0012, dy ? 0.0012 : 0.015, dz ? 0.0012 : 0.013, -0.0455, 0.176 + dy, 0.03 + dz, [0, 0.35, 0.12]));
	}
	return g;
};

/**
 * A hwarang's jougwan in his own colour: the small silk cap over the topknot with two slim feathers,
 * barred pheasant or, for a few, crimson. The relic hall shows the same cap in crimson
 * (`hwarang-jougwan`).
 */
export const hwarangCap =
	(color: string, plume: 'pheasant' | 'crimson' | 'crow' = 'pheasant'): HatMaker =>
	(m) => {
		const g = new THREE.Group();
		g.name = 'hat-hwarang-jougwan';
		hwarangJougwanParts(g, m, cloth(m, color), plume === 'crimson' ? m.featherCrimson : plume === 'crow' ? m.featherCrow : m.pheasantMat);
		return g;
	};
