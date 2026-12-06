import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { stripGeo } from './relicSurface';
import { fuse, loft, lump } from './attireShape';
import { cloth, lamellae, leather, riveted, type PlateLook } from './attireCloth';

/**
 * Helmets and court headdresses that stand in the relic hall and are worn, as the same models, by the
 * figures in the hall of armour and dress.
 *
 * A helmet's origin is on the brow line, 8.3 cm below the top of the head. A cap's or a headdress's
 * origin is 4.8 cm below the top of the head, where the relic hall's cap stands carry them.
 */

/* ------------------------------------------------------------------ helmets */

type HelmSpec = {
	name: string;
	/** `cone` is the tall southern helm of upright plates, `peak` Goguryeo's, `round` the bowl of Baekje and Tang. */
	shape: 'cone' | 'peak' | 'round';
	look?: PlateLook;
	cord: string;
	/** Bands riveted round the bowl in place of upright strips (Yamato). */
	across?: boolean;
	/** A horsehair plume in a cup at the crown; without one the crown carries a gilt knob. */
	plume?: string;
	/** Long tail feathers in the cup in place of horsehair. */
	feathers?: string;
	/** The domed cap that closes the top of a helm of upright strips (복발). */
	cap?: boolean;
	/** Gilt horns standing off the temples: short ones, or great ones swept out and up like an ox's. */
	horns?: 'short' | 'great';
	/** A ridge over the crown that juts as a prow at the brow (衝角). */
	beak?: boolean;
	/** Side flaps turned up and out (Tang). */
	flaps?: boolean;
	/** Cheek guards of lamellae hanging beside the face (볼가리개). */
	cheeks?: boolean;
	/**
	 * Goguryeo's wings: a solid cheek plate at each side, hinged at the brow band and swung up and out
	 * like an opened visor, edged and studded in gilt. The colour is the plate's.
	 */
	flipFlaps?: 'red' | 'silver' | 'iron';
	/** Tang's: a tall gilt spike over a red tassel, gilt ribs down the bowl, a brow peak, the ear flaps curled up like a phoenix's wings. */
	tang?: boolean;
	/** Yamato's neck guard (錣): broad bands of riveted plate, each flaring wider than the one above, in place of lamellae. */
	shikoro?: boolean;
};

/** A helmet: a bowl of riveted plates, a brow band, and a neck guard of lamellae in rows, each row outside the one above. */
function helmet(m: RelicMats, o: HelmSpec): THREE.Group {
	const g = new THREE.Group();
	const H = o.shape === 'cone' ? 0.215 : o.shape === 'peak' ? 0.18 : 0.15;
	const RX = 0.099;
	const SZ = 1.17;
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 20; i++) {
		const t = i / 20;
		// the cone swells a little above the brow before it draws in: the bell of the southern helm
		const r = o.shape === 'round' ? Math.cos(t * Math.PI * 0.5) : o.shape === 'cone' ? Math.pow(1 - t, 0.6) * (1 + 0.1 * Math.sin(t * Math.PI)) * 0.96 + 0.2 * t : Math.pow(Math.cos(t * Math.PI * 0.5), 0.8);
		pts.push(new THREE.Vector2(Math.max(0.012, RX * Math.min(1.02, r)), t * H));
	}
	const shell = riveted(m, !!o.across);
	const bowlGeo = new THREE.LatheGeometry(pts, 48);
	const uv = bowlGeo.attributes.uv;
	for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (o.across ? 6 : 16), uv.getY(i) * (o.across ? 4 : 1));
	const bowl = new THREE.Mesh(bowlGeo, shell);
	bowl.scale.set(1, 1, SZ);
	bowl.castShadow = true;
	g.add(bowl);
	const brow = new THREE.Mesh(new THREE.TorusGeometry(RX + 0.001, 0.008, 10, 48), o.look === 'gilt' ? m.gold : m.greyIron);
	brow.rotation.x = Math.PI / 2;
	brow.scale.set(1, SZ, 1);
	g.add(brow);
	const plates = lamellae(m, o.look ?? 'steel', o.cord);
	const edge = cloth(m, o.cord);
	if (o.shikoro) {
		// four bands of plate, each riveted under the one above and flaring out past it: a skirt, not a curtain
		const band = riveted(m, true);
		const arc: [number, number] = [0.6, Math.PI * 2 - 0.6];
		for (let k = 0; k < 4; k++) {
			const y = -k * 0.03;
			const r0 = 0.104 + k * 0.027;
			const r1 = r0 + 0.032;
			g.add(loft([{ y, rx: r0, rz: r0 * SZ }, { y: y - 0.04, rx: r1, rz: r1 * SZ }], band, { arc, seg: 40, uv: { u: 10, v: 1 } }));
			g.add(loft([{ y: y - 0.037, rx: r1 - 0.001, rz: (r1 - 0.001) * SZ }, { y: y - 0.043, rx: r1 + 0.002, rz: (r1 + 0.002) * SZ }], m.giltBronze, { arc, seg: 40 }));
		}
	} else {
		// the neck guard (수미부 가리개): from temple to temple round the back, falling to the shoulders
		const flare = o.tang ? 0.034 : 0.02;
		for (let k = 0; k < 3; k++) {
			const y = -k * 0.046;
			const r0 = 0.106 + k * flare;
			const r1 = r0 + 0.016 + (o.tang ? 0.01 : 0);
			g.add(loft([{ y, rx: r0, rz: r0 * SZ }, { y: y - 0.06, rx: r1, rz: r1 * SZ }], plates, { arc: [0.98 - k * 0.1, Math.PI * 2 - 0.98 + k * 0.1], seg: 36, uv: { u: 16 + k * 2, v: 1 } }));
		}
		const e = 0.164 + (o.tang ? 0.04 : 0);
		g.add(loft([{ y: -0.15, rx: e, rz: e * SZ }, { y: -0.164, rx: e + 0.002, rz: (e + 0.002) * SZ }], edge, { arc: [0.78, Math.PI * 2 - 0.78], seg: 36 }));
	}
	if (o.cheeks) {
		// two rows beside each cheek, tied under the chin
		for (const s of [1, -1])
			for (let k = 0; k < 2; k++) {
				const y = -0.004 - k * 0.05;
				const r = 0.103 + k * 0.004;
				g.add(loft([{ y, rx: r, rz: r * SZ }, { y: y - 0.062, rx: r - 0.004, rz: (r - 0.008) * SZ }], plates, { arc: s > 0 ? [0.5, 1.05] : [-1.05, -0.5], seg: 8, uv: { u: 3, v: 1 } }));
			}
	}
	if (o.cap) {
		const top = lump(m.greyIron, 0.03, 0.022, 0.034, 0, H - 0.004, 0);
		g.add(top);
	}
	const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.034, 16), m.gold);
	cup.position.y = H + (o.cap ? 0.026 : 0.008);
	if (!o.tang) g.add(cup);
	const tip = cup.position.y + 0.012;
	if (o.tang) {
		// stacked gilt discs, a ring of short red horsehair falling from the lowest, and a tall spike over all
		const y0 = H - 0.006;
		for (const [r, h, y] of [
			[0.03, 0.008, y0 + 0.004],
			[0.022, 0.012, y0 + 0.014],
			[0.014, 0.01, y0 + 0.025]
		]) {
			const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 24), m.gold);
			disc.position.y = y;
			g.add(disc);
		}
		const hair = cloth(m, o.plume ?? '#b3201f', { rough: 0.8 });
		for (let i = 0; i < 22; i++) {
			const a = (i / 22) * Math.PI * 2;
			const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a) * SZ);
			const at = (r: number, y: number) => out.clone().multiplyScalar(r).setY(y);
			g.add(new THREE.Mesh(stripGeo({ spine: [at(0.02, y0 + 0.016), at(0.04, y0 + 0.012), at(0.058, y0 - 0.012), at(0.066, y0 - 0.045)], width: 0.012, face: out, sway: 0.015, segU: 2, segV: 8, uv: 'metres' }), hair));
		}
		const spike = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.13, 12), m.gold);
		spike.position.y = y0 + 0.03 + 0.065;
		spike.castShadow = true;
		g.add(spike);
		g.add(lump(m.gold, 0.011, 0.011, 0.011, 0, y0 + 0.05, 0));
		// gilt ribs from the brow to the crown
		for (let k = 0; k < 8; k++) {
			const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
			const spine = pts.filter((_, i) => i % 2 === 0 && i <= 18).map((p) => new THREE.Vector3(Math.sin(a) * (p.x + 0.0015), p.y, Math.cos(a) * (p.x + 0.0015) * SZ));
			g.add(new THREE.Mesh(stripGeo({ spine, width: 0.007, face: new THREE.Vector3(Math.sin(a), 0.3, Math.cos(a)), segU: 1, segV: 16, uv: 'metres' }), m.gold));
		}
		// a peak over the brow, the front of the band turned out and down
		g.add(loft([{ y: 0.004, rx: RX + 0.004, rz: (RX + 0.004) * SZ }, { y: -0.014, rx: RX + 0.046, rz: (RX + 0.05) * SZ }], m.gold, { arc: [-0.95, 0.95], seg: 24 }));
	} else if (o.plume) {
		// horsehair standing in the cup and falling back
		const hair = cloth(m, o.plume, { rough: 0.8 });
		for (let i = 0; i < 18; i++) {
			const a = (i / 18) * Math.PI * 2;
			const lean = 0.03 + (i % 3) * 0.012;
			const strand = new THREE.Mesh(
				stripGeo({
					spine: [new THREE.Vector3(Math.sin(a) * 0.008, tip, Math.cos(a) * 0.008), new THREE.Vector3(Math.sin(a) * 0.016, tip + 0.08, Math.cos(a) * 0.016 - 0.01), new THREE.Vector3(Math.sin(a) * lean, tip + 0.13, Math.cos(a) * lean - 0.04), new THREE.Vector3(Math.sin(a) * lean * 1.6, tip + 0.1, Math.cos(a) * lean * 1.6 - 0.09)],
					width: 0.012,
					face: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
					sway: 0.02,
					segU: 2,
					segV: 12,
					uv: 'metres'
				}),
				hair
			);
			g.add(strand);
		}
	} else if (o.feathers) {
		// pheasant tail: three long barred feathers arching back
		const vane = cloth(m, o.feathers, { rough: 0.7 });
		const bar = cloth(m, '#2a1c10', { rough: 0.7 });
		for (let i = 0; i < 3; i++) {
			const x = (i - 1) * 0.05;
			const len = 0.34 - Math.abs(i - 1) * 0.05;
			const spine = [new THREE.Vector3(x * 0.1, tip, 0), new THREE.Vector3(x * 0.5, tip + len * 0.45, -0.02), new THREE.Vector3(x, tip + len * 0.82, -0.08), new THREE.Vector3(x * 1.3, tip + len, -0.17)];
			g.add(new THREE.Mesh(stripGeo({ spine, width: (t) => 0.026 * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) + 0.003, face: new THREE.Vector3(0, 0, 1), camber: 0.25, sway: 0.03, segU: 4, segV: 24, uv: 'metres' }), vane));
			g.add(new THREE.Mesh(stripGeo({ spine: spine.map((p) => p.clone().add(new THREE.Vector3(0, 0, 0.0015))), width: 0.004, face: new THREE.Vector3(0, 0, 1), sway: 0.03, segU: 1, segV: 24, uv: 'metres' }), bar));
		}
	} else {
		g.add(lump(m.gold, 0.016, 0.016, 0.016, 0, tip + 0.01, 0));
	}
	if (o.horns) {
		// a gilt horn at each temple, curving up and out
		for (const s of [1, -1]) {
			const great = o.horns === 'great';
			const spine = great
				? [new THREE.Vector3(s * 0.098, 0.05, 0.02), new THREE.Vector3(s * 0.15, 0.08, 0.03), new THREE.Vector3(s * 0.2, 0.13, 0.03), new THREE.Vector3(s * 0.215, 0.21, 0.02), new THREE.Vector3(s * 0.196, 0.27, 0.01)]
				: [new THREE.Vector3(s * 0.098, 0.04, 0.02), new THREE.Vector3(s * 0.125, 0.085, 0.024), new THREE.Vector3(s * 0.142, 0.15, 0.02), new THREE.Vector3(s * 0.136, 0.215, 0.012)];
			const horn = new THREE.Mesh(stripGeo({ spine, width: (t) => (great ? 0.04 * (1 - t * 0.88) + 0.003 : 0.034 * (1 - t * 0.85) + 0.004), face: great ? new THREE.Vector3(s * 0.2, 0.2, 1) : new THREE.Vector3(s * 0.3, 0, 1), camber: great ? 0.45 : 0.3, segU: 5, segV: 22, uv: 'metres' }), m.gold);
			horn.castShadow = true;
			g.add(horn);
		}
	}
	if (o.flipFlaps) {
		// each flap is the cheek guard of a Goguryeo helm, hinged at the brow band in front of the ear and
		// swung up and out: a broad plate with a rounded end, edged in gilt, a gilt line down its middle
		// and three gilt studs, the hinge a gilt bar
		const plate = o.flipFlaps === 'red' ? cloth(m, '#b51a1e', { rough: 0.32 }) : o.flipFlaps === 'silver' ? m.silver : m.greyIron;
		for (const s of [1, -1]) {
			const spine = [new THREE.Vector3(s * 0.103, 0.006, 0.036), new THREE.Vector3(s * 0.13, 0.05, 0.032), new THREE.Vector3(s * 0.162, 0.1, 0.02), new THREE.Vector3(s * 0.186, 0.152, 0.004)];
			const face = new THREE.Vector3(s * 0.88, -0.38, 0.3).normalize();
			const shape = (t: number) => (0.084 * (0.82 + 0.18 * Math.sin(t * Math.PI)) * Math.sqrt(Math.max(0.03, 1 - Math.pow(Math.max(0, t - 0.74) / 0.26, 2))));
			const lift = (d: number) => spine.map((p) => p.clone().addScaledVector(face, d));
			const rim = spine.map((p) => p.clone());
			rim[3] = rim[3].clone().add(rim[3].clone().sub(rim[2]).setLength(0.008));
			g.add(new THREE.Mesh(stripGeo({ spine: rim, width: (t) => shape(t) + 0.009, face, camber: 0.16, segU: 6, segV: 22, uv: 'metres' }), m.gold));
			const front = new THREE.Mesh(stripGeo({ spine: lift(0.0016), width: shape, face, camber: 0.16, segU: 6, segV: 22, uv: 'metres' }), plate);
			front.castShadow = true;
			g.add(front);
			g.add(new THREE.Mesh(stripGeo({ spine: lift(0.0032).slice(1), width: 0.006, face, camber: 0.16, segU: 1, segV: 16, uv: 'metres' }), m.gold));
			for (const t of [0.34, 0.6, 0.86]) {
				const i = Math.min(2, Math.floor(t * 3));
				const p = spine[i].clone().lerp(spine[i + 1], t * 3 - i).addScaledVector(face, 0.005);
				g.add(lump(m.gold, 0.008, 0.008, 0.004, p.x, p.y, p.z));
			}
			const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 10), m.gold);
			hinge.position.set(s * 0.104, 0.006, 0.03);
			hinge.rotation.set(Math.PI / 2, 0, s * 0.35);
			g.add(hinge);
		}
	}
	if (o.beak) {
		// the top plate runs from the crown forward and down to a prow at the brow
		const spine = [new THREE.Vector3(0, H * 0.9, -0.05), new THREE.Vector3(0, H + 0.004, 0.02), new THREE.Vector3(0, H * 0.72, 0.092), new THREE.Vector3(0, 0.02, 0.128)];
		const keel = new THREE.Mesh(stripGeo({ spine, width: (t) => 0.05 - t * 0.022, face: new THREE.Vector3(0, 1, 1), camber: 0.5, segU: 4, segV: 20, uv: 'metres' }), m.greyIron);
		keel.castShadow = true;
		g.add(keel);
		const prow = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 4), m.greyIron);
		prow.position.set(0, 0.014, 0.142);
		prow.rotation.x = Math.PI / 2 + 0.5;
		prow.scale.set(0.7, 1, 1.5);
		g.add(prow);
	}
	if (o.flaps) {
		// the ear flaps of a Tang helm, rolled up and out
		for (const s of [1, -1]) {
			// out, up, and curling back over at the top like a phoenix's wing
			const spine = [new THREE.Vector3(s * 0.1, -0.03, 0), new THREE.Vector3(s * 0.135, -0.016, 0), new THREE.Vector3(s * 0.172, 0.022, 0), new THREE.Vector3(s * 0.19, 0.075, 0), new THREE.Vector3(s * 0.17, 0.112, 0), new THREE.Vector3(s * 0.145, 0.1, 0)];
			const flap = new THREE.Mesh(stripGeo({ spine, width: (t) => 0.11 - t * 0.06, face: new THREE.Vector3(s, 0.4, 0), camber: 0.22, segU: 6, segV: 24, uv: 'metres' }), m.gold);
			flap.castShadow = true;
			g.add(flap);
		}
	}
	const out = fuse(g);
	out.name = o.name;
	return out;
}

/** Silla's helmet of upright plates (종장판주): a tall bell of some two dozen strips under a domed cap, cheek guards, and a short red plume. */
export function sillaPlateHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-silla-helm', shape: 'cone', cord: '#a01c20', plume: '#b3201f', cap: true, cheeks: true });
}

/** Goguryeo's horned helmet, as the armoured riders of the murals wear it: a peaked bowl, a gilt horn at each temple, a red plume. */
export function goguryeoHornHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-helm', shape: 'peak', cord: '#8d1217', plume: '#b3201f', horns: 'short', cheeks: true });
}

/** Eulji Mundeok's: the horned helm made his own, its horns great gilt sweeps out and up like an ox's, the plume black, the lacing dark. */
export function euljiHornHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-eulji-helm', shape: 'peak', cord: '#22232a', plume: '#1c1a1e', horns: 'great', cheeks: true });
}

/**
 * Goguryeo's winged helmet: a peaked bowl whose two cheek plates are hinged at the brow and swung up and
 * out, so they stand off the temples like wings, edged and studded in gilt. The palace guard's are silver
 * under a white plume.
 */
export function goguryeoWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-wing-helm', shape: 'peak', cord: '#2a2c33', plume: '#ece8de', flipFlaps: 'silver' });
}

/** Yeon Gesomun's: the same helm with its wing plates lacquered red, a black plume and red lacing. */
export function gesomunWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-gesomun-helm', shape: 'peak', cord: '#8d1217', plume: '#1c1a1e', flipFlaps: 'red' });
}

/** The riders' helm in plain iron, its wing plates iron too (Tonggou tomb 12, Samsilchong). */
export function goguryeoIronWingHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-goguryeo-iron-helm', shape: 'peak', cord: '#8d1217', plume: '#1c1a1e', flipFlaps: 'iron' });
}

/** The round helmet of the chronicle's Baekje, a spray of pheasant tail in its cup: Gyebek's. */
export function baekjeRoundHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-baekje-helm', shape: 'round', cord: '#a01c20', feathers: '#b08a3a', cheeks: true });
}

/** The same bowl in black lacquer over hide, laced in yellow, to go with the Gongsanseong armour. */
export function baekjeLacquerHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-baekje-lacquer-helm', shape: 'round', look: 'black', cord: '#c9981c' });
}

/**
 * A Tang helmet (兜鍪), as the armoured guardians of the Tang tombs wear it: a round bowl ribbed in gilt
 * under a tall spike and a ring of red horsehair, a peak over the brow, the ear flaps curled up and back
 * in gilt, and a deep flaring neck guard.
 */
export function tangHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-tang-helm', shape: 'round', look: 'gilt', cord: '#96391a', plume: '#b3201f', flaps: true, tang: true });
}

/**
 * Yamato's prowed helmet (衝角付冑): bands riveted round the bowl, a top plate that juts at the brow
 * like a ship's prow, and a neck guard of four broad plate bands flaring wider and wider, edged in gilt bronze.
 */
export function yamatoProwHelm(m: RelicMats): THREE.Group {
	return helmet(m, { name: 'crown-yamato-helm', shape: 'round', look: 'gilt', cord: '#5a2a22', across: true, beak: true, shikoro: true });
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
