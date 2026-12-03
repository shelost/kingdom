import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { paintCanvas, stripGeo } from './relicSurface';
import { cached, cloth, leather } from './attireCloth';
import { lump } from './attireShape';
import { Y, type Figure } from './attire';

/**
 * Plain things carried by the figures of the hall of dress: a staff, a book, a fan and bells, a drum,
 * a basket, a bow of horn, a glaive. None of them is a relic. A relic carried by a figure (a named
 * sword, Jumong's bow, the iron hoop) comes from the relic hall instead, as the same model.
 */

type Prop = (m: RelicMats, fig: Figure) => THREE.Object3D[];

const shade = (mat: THREE.Mesh) => {
	mat.castShadow = true;
	return mat;
};

/** A walking staff of knotted wood, as tall as its owner, in the right hand. */
export const staff: Prop = (m, fig) => {
	const w = fig.hands.right;
	const out: THREE.Object3D[] = [];
	const pole = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 1.9, 8), m.wood));
	pole.position.set(w.x - 0.02, 0.95, w.z + 0.05);
	out.push(pole);
	// a crook at the head, and knots down the pole
	const crook = shade(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 16, Math.PI * 1.2), m.wood));
	crook.position.set(w.x - 0.02 + 0.05, 1.9, w.z + 0.05);
	crook.rotation.z = -0.1;
	out.push(crook);
	for (const y of [0.5, 1.12, 1.55]) out.push(lump(m.wood, 0.022, 0.03, 0.022, w.x - 0.02, y, w.z + 0.05));
	return out;
};

/** A bound book of sutras in the left hand. */
export const book: Prop = (m, fig) => {
	const w = fig.hands.left;
	const cover = shade(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.17), cloth(m, '#c8a35a')));
	cover.position.set(w.x + 0.03, w.y - 0.04, w.z + 0.07);
	cover.rotation.z = 0.08;
	const leaves = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.228, 0.16), cloth(m, '#efe6cf'));
	leaves.position.copy(cover.position).add(new THREE.Vector3(0.001, 0, 0.004));
	leaves.rotation.copy(cover.rotation);
	return [cover, leaves];
};

/** A shaman's fan (부채) open in the right hand, painted with the three Buddhas' red, and a bunch of bells (방울) in the left. */
export const fanAndBells: Prop = (m, fig) => {
	const out: THREE.Object3D[] = [];
	const r = fig.hands.right;
	const paper = cached(m, 'prop:fan', () => {
		const mat = new THREE.MeshStandardMaterial({ color: '#f2ecdc', roughness: 0.8, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
	const fan = new THREE.Group();
	const leaf = shade(new THREE.Mesh(new THREE.RingGeometry(0.06, 0.2, 28, 1, 0, Math.PI), paper));
	fan.add(leaf);
	const rim = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.2, 28, 1, 0, Math.PI), cloth(m, '#c8281e'));
	rim.position.z = 0.002;
	fan.add(rim);
	for (let i = 0; i <= 8; i++) {
		const a = (i / 8) * Math.PI;
		const rib = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.2, 0.004), m.wood);
		rib.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.003);
		rib.rotation.z = a - Math.PI / 2;
		fan.add(rib);
	}
	fan.position.set(r.x - 0.02, r.y - 0.05, r.z + 0.1);
	fan.rotation.set(0, -0.5, 0.25);
	out.push(fan);
	const l = fig.hands.left;
	out.push(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 6), m.wood)).translateX(l.x + 0.02).translateY(l.y - 0.11).translateZ(l.z + 0.05));
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * Math.PI * 2;
		out.push(lump(m.gold, 0.017, 0.017, 0.017, l.x + 0.02 + Math.cos(a) * 0.026, l.y - 0.19 + Math.sin(i * 1.7) * 0.012, l.z + 0.05 + Math.sin(a) * 0.026));
	}
	// five-coloured streamers from the bells
	for (const [i, c] of ['#c8281e', '#e8c63a', '#2a5fb0'].entries()) {
		const x = l.x + 0.02 + (i - 1) * 0.015;
		out.push(new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, l.y - 0.2, l.z + 0.05), new THREE.Vector3(x + 0.01, l.y - 0.36, l.z + 0.07), new THREE.Vector3(x + 0.02, l.y - 0.52, l.z + 0.08)], width: 0.025, face: new THREE.Vector3(0, 0, 1), sway: 0.04, swayPow: 1.3, segU: 2, segV: 14, uv: 'metres' }), cloth(m, c)));
	}
	return out;
};

/** A double-headed drum (장구 or 북) slung at the left hip, and its stick in the right hand. */
export const drum: Prop = (m, fig) => {
	const out: THREE.Object3D[] = [];
	const body = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 28, 1, true), cloth(m, '#a8321e')));
	body.rotation.z = Math.PI / 2;
	const at = new THREE.Vector3(fig.hip.x + 0.16, 0.96, 0.17);
	body.position.copy(at);
	out.push(body);
	for (const s of [1, -1]) {
		const head = shade(new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), leather(m, '#e6d4ac')));
		head.rotation.y = (s * Math.PI) / 2;
		head.position.copy(at).add(new THREE.Vector3(s * 0.1, 0, 0));
		out.push(head);
		const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 28), m.wood);
		hoop.rotation.y = Math.PI / 2;
		hoop.position.copy(head.position);
		out.push(hoop);
	}
	const r = fig.hands.right;
	const stick = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.36, 6), m.wood));
	stick.position.set(r.x, r.y - 0.08, r.z + 0.1);
	stick.rotation.x = 1.1;
	out.push(stick);
	return out;
};

/** A woven basket on the left arm. */
export const basket: Prop = (m, fig) => {
	const l = fig.hands.left;
	const weave = cloth(m, '#a07a44', { rough: 0.95 });
	const tub = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.17, 18, 1, true), weave));
	tub.position.set(l.x + 0.1, l.y - 0.02, l.z + 0.08);
	const floor = new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), weave);
	floor.rotation.x = -Math.PI / 2;
	floor.position.copy(tub.position).add(new THREE.Vector3(0, -0.085, 0));
	const handle = shade(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 6, 20, Math.PI), weave));
	handle.position.copy(tub.position).add(new THREE.Vector3(0, 0.08, 0));
	handle.rotation.y = Math.PI / 2;
	// flowers heaped in it
	const heap = ['#d8344a', '#f2d24a', '#f6f0e8', '#9a5ad0', '#e8743a'].map((c, i) => lump(cloth(m, c), 0.04, 0.03, 0.04, tub.position.x + Math.cos(i * 1.3) * 0.07, tub.position.y + 0.09, tub.position.z + Math.sin(i * 1.3) * 0.07));
	return [tub, floor, handle, ...heap];
};

/** A sprig of flowers held up in the right hand: the flowers of the Western Field that raise the dead. */
export const flowers: Prop = (m, fig) => {
	const r = fig.hands.right;
	const out: THREE.Object3D[] = [];
	const colors = ['#d8344a', '#f2d24a', '#f6f0e8'];
	colors.forEach((c, i) => {
		const tip = new THREE.Vector3(r.x - 0.03 + i * 0.03, r.y + 0.2 + (i % 2) * 0.05, r.z + 0.12);
		out.push(new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(r.x, r.y - 0.02, r.z + 0.05), tip], width: 0.006, face: new THREE.Vector3(0, 0, 1), segU: 1, segV: 4, uv: 'metres' }), cloth(m, '#4f7a3a')));
		for (let p = 0; p < 5; p++) {
			const a = (p / 5) * Math.PI * 2;
			out.push(lump(cloth(m, c), 0.016, 0.016, 0.007, tip.x + Math.cos(a) * 0.017, tip.y + Math.sin(a) * 0.017, tip.z));
		}
		out.push(lump(m.gold, 0.008, 0.008, 0.008, tip.x, tip.y, tip.z + 0.005));
	});
	return out;
};

/** A Korean bow of horn and wood (각궁), strung, held upright in the left hand. */
export const hornBow =
	(face = '#7a3b22'): Prop =>
	(m, fig) => {
		const l = fig.hands.left;
		const pts: THREE.Vector3[] = [];
		// the grip, the limbs bending back toward the archer, the ears curling forward again
		for (let i = 0; i <= 24; i++) {
			const t = i / 12 - 1;
			const z = -0.07 * (1 - t * t) + 0.06 * Math.pow(Math.abs(t), 6);
			pts.push(new THREE.Vector3(0, t * 0.6, z));
		}
		const curve = new THREE.CatmullRomCurve3(pts);
		const g = new THREE.Group();
		g.add(shade(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 6), leather(m, face))));
		g.add(lump(cloth(m, '#2a2622'), 0.017, 0.06, 0.017, 0, 0, -0.07));
		const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1.14, 4), cloth(m, '#e8e0cc'));
		string.position.set(0, 0, 0.03);
		g.add(string);
		g.position.set(l.x + 0.03, l.y - 0.05, l.z + 0.1);
		return [g];
	};

/** A long glaive (언월도) stood at the left, its blade curved, two tassels under it. */
export const glaive =
	(tassel = '#2a5fb0'): Prop =>
	(m) => {
		const g = new THREE.Group();
		g.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.9, 8), m.lacquer)).translateY(0.95));
		const blade = new THREE.Shape();
		blade.moveTo(0, 0);
		blade.quadraticCurveTo(0.09, 0.2, 0.03, 0.46);
		blade.quadraticCurveTo(-0.02, 0.24, -0.03, 0);
		blade.lineTo(0, 0);
		const edge = shade(new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.002, bevelSegments: 1 }), m.steel));
		edge.position.set(0, 1.9, -0.004);
		g.add(edge);
		g.add(lump(m.gold, 0.03, 0.02, 0.03, 0, 1.9, 0));
		for (const [i, c] of [tassel, '#c8281e'].entries()) {
			const x = (i - 0.5) * 0.03;
			g.add(new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, 1.88, 0.02), new THREE.Vector3(x + 0.01, 1.74, 0.04), new THREE.Vector3(x + 0.015, 1.6, 0.05)], width: (t) => 0.02 + t * 0.03, face: new THREE.Vector3(0, 0, 1), sway: 0.04, swayPow: 1.3, segU: 2, segV: 12, uv: 'metres' }), cloth(m, c)));
		}
		g.position.set(0.44, 0, 0.1);
		return [g];
	};

/** A bolt of lightning held point-down in the right hand. */
export const bolt: Prop = (m, fig) => {
	const r = fig.hands.right;
	const light = cached(m, 'prop:bolt', () => {
		const mat = new THREE.MeshStandardMaterial({ color: '#f6f3d8', emissive: '#fff2a8', emissiveIntensity: 1.4, roughness: 0.4 });
		mat.userData.owned = true;
		return mat;
	});
	const pts: [number, number][] = [
		[0, 0.3],
		[0.06, 0.12],
		[-0.03, 0.06],
		[0.05, -0.16],
		[-0.02, -0.2],
		[0.03, -0.42]
	];
	const out: THREE.Object3D[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const a = new THREE.Vector3(r.x + pts[i][0], r.y + pts[i][1], r.z + 0.06);
		const b = new THREE.Vector3(r.x + pts[i + 1][0], r.y + pts[i + 1][1], r.z + 0.06);
		const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.012 - i * 0.0015, 0.012 - (i + 1) * 0.0015, a.distanceTo(b), 6), light);
		seg.position.copy(a).add(b).multiplyScalar(0.5);
		seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
		out.push(seg);
	}
	return out;
};

/** A red rabbit sitting up at its master's feet. */
export const rabbit: Prop = (m) => {
	const red = cloth(m, '#c8402a', { rough: 0.95 });
	const x = 0.32;
	const z = 0.3;
	return [
		lump(red, 0.08, 0.1, 0.1, x, 0.1, z),
		lump(red, 0.055, 0.05, 0.06, x, 0.22, z + 0.05),
		lump(red, 0.016, 0.07, 0.01, x - 0.02, 0.31, z + 0.03, [0.2, 0, 0.2]),
		lump(red, 0.016, 0.07, 0.01, x + 0.02, 0.31, z + 0.03, [0.2, 0, -0.2]),
		lump(cloth(m, '#f4efe4'), 0.025, 0.025, 0.025, x, 0.08, z - 0.1)
	];
};

/** A leather pouch hung from the belt at the right hip. */
export const pouch: Prop = (m, fig) => {
	const at = fig.surface(1.0);
	return [lump(leather(m, '#6a4a2e'), 0.045, 0.06, 0.022, -at.rx * 0.8, 0.98, (at.cz ?? 0) + at.rz * 0.6 + 0.02)];
};

/** A gold bead on the brow, set in the headband. */
export const browBead: Prop = (m) => [lump(m.gold, 0.016, 0.016, 0.012, 0, Y.head + 0.052, 0.104)];

/** Gourd of water for the long road: hung at the right hip. */
export const gourd: Prop = (m, fig) => {
	const at = fig.surface(1.0);
	const x = -at.rx - 0.03;
	const skin = cloth(m, '#c9a85a');
	return [lump(skin, 0.05, 0.06, 0.05, x, 0.86, 0.04), lump(skin, 0.035, 0.04, 0.035, x, 0.95, 0.04)];
};

/** A spear stood at one side: a plain shaft and a leaf-shaped head of iron, or of chipped stone (석노) for the Sushen. */
export const spear =
	(o: { stone?: boolean; tassel?: string; length?: number; side?: 1 | -1 } = {}): Prop =>
	(m) => {
		const g = new THREE.Group();
		const len = o.length ?? 2.05;
		g.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, len, 8), m.wood)).translateY(len / 2));
		const leaf = new THREE.Shape();
		leaf.moveTo(0, 0);
		leaf.quadraticCurveTo(0.032, 0.07, 0, 0.24);
		leaf.quadraticCurveTo(-0.032, 0.07, 0, 0);
		const stone = cloth(m, '#4a4842', { rough: 0.9 });
		const head = shade(new THREE.Mesh(new THREE.ExtrudeGeometry(leaf, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), o.stone ? stone : m.steel));
		head.position.set(0, len - 0.01, -0.005);
		g.add(head);
		// the socket, bound with cord
		g.add(lump(o.stone ? cloth(m, '#6a5236') : m.steel, 0.018, 0.04, 0.018, 0, len - 0.03, 0));
		if (o.tassel) g.add(new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(0, len - 0.06, 0.02), new THREE.Vector3(0.01, len - 0.18, 0.04), new THREE.Vector3(0.015, len - 0.3, 0.05)], width: (t) => 0.02 + t * 0.03, face: new THREE.Vector3(0, 0, 1), sway: 0.04, swayPow: 1.3, segU: 2, segV: 12, uv: 'metres' }), cloth(m, o.tassel)));
		// at the wearer's left, or with `side: -1` at the right
		g.position.set((o.side ?? 1) * 0.44, 0, 0.1);
		return [g];
	};

/**
 * The Hayato shield (隼人盾), stood at the right: a tall board painted white, with a double scroll of red and
 * black in the middle and saw-teeth at the head and the foot. Fifteen of them were found in a well at the
 * Heijō palace site, of the early eighth century: 1.5 m tall and about half a metre wide.
 */
export const hayatoShield: Prop = (m) => {
	const face = cached(m, 'prop:hayato-shield', () => {
		const W = 256;
		const H = 768;
		const [c, g] = paintCanvas(W, H);
		g.fillStyle = '#efe9da';
		g.fillRect(0, 0, W, H);
		// saw-teeth, black over red, at the head and the foot
		const teeth = (y: number, dir: 1 | -1) => {
			for (const [col, depth] of [
				['#b3201f', 70],
				['#151316', 46]
			] as const) {
				g.fillStyle = col;
				g.beginPath();
				g.moveTo(0, y);
				const n = 6;
				for (let i = 0; i <= n; i++) {
					const x = (i / n) * W;
					g.lineTo(x, y);
					if (i < n) g.lineTo(x + W / n / 2, y + dir * depth);
				}
				g.lineTo(W, y);
				g.closePath();
				g.fill();
			}
		};
		teeth(0, 1);
		teeth(H, -1);
		// the double scroll: two spirals joined into an S, a band of red with a band of black laid inside it
		const R = 98;
		const R0 = 34;
		const turns = 1.5;
		const spiral = (cy: number, down: boolean): [number, number][] => {
			// the top spiral winds out clockwise and ends at its foot; the bottom one begins at its head and winds in: one unbroken line
			const pts: [number, number][] = [];
			const end = Math.PI / 2;
			for (let t = 0; t <= 1.0001; t += 0.01) {
				const r = R0 + (R - R0) * t;
				const a = down ? -Math.PI / 2 - Math.PI * 2 * turns * (1 - t) : end - Math.PI * 2 * turns * (1 - t);
				pts.push([W / 2 + Math.cos(a) * r, cy + Math.sin(a) * r]);
			}
			return pts;
		};
		const inner = (pts: [number, number][], cy: number, by: number): [number, number][] => pts.map(([x, y]) => {
			const dx = x - W / 2;
			const dy = y - cy;
			const d = Math.hypot(dx, dy) || 1;
			return [x - (dx / d) * by, y - (dy / d) * by];
		});
		const topC = H / 2 - R;
		const botC = H / 2 + R;
		const top = spiral(topC, false);
		// the bottom spiral, read from its outer end inwards, mirrors the top read from its centre outwards
		const bot = spiral(botC, true).reverse();
		const stroke = (pts: [number, number][], col: string, w: number) => {
			g.strokeStyle = col;
			g.lineWidth = w;
			g.lineCap = 'round';
			g.lineJoin = 'round';
			g.beginPath();
			pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
			g.stroke();
		};
		stroke([...top, ...bot], '#b3201f', 22);
		stroke(inner(top, topC, 19), '#151316', 14);
		stroke(inner(bot, botC, 19), '#151316', 14);
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
		mat.userData.owned = true;
		return mat;
	});
	const g = new THREE.Group();
	const board = shade(new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.025), [m.wood, m.wood, m.wood, m.wood, face, m.wood]));
	board.position.y = 0.75;
	g.add(board);
	// horsehair along the head, as on the board
	g.add(lump(cloth(m, '#1a1816', { rough: 1 }), 0.25, 0.04, 0.02, 0, 1.52, -0.005));
	g.position.set(-0.4, 0.02, 0.1);
	g.rotation.y = 0.22;
	g.rotation.z = -0.05;
	return [g];
};
