import * as THREE from 'three';
import { piece, merge, blob, lathe, type V3 } from './rig';
import { at, box, type Builder } from './kit';
import type { Label, View } from './types';

/**
 * Kingdom crowns as free-standing stage objects. The same geometry dresses the noble heads in
 * `people.ts`; here it sits on short posts so the crowns can be read up close.
 *
 * Drawn from the museum pieces (Cheonmachong / Hwangnamdaechong, King Muryeong’s cap ornaments,
 * the Goguryeo gilt openwork band, the Gaya leaf crown):
 *
 * - Silla: open sheet-gold crown, three 出 tree uprights, two rear antlers, jade gogok, temple pendants
 * - Baekje: black silk cap with twin openwork gold flame ornaments
 * - Goguryeo: gold band crowded with cut branch-and-leaf sprays and spangles
 * - Gaya: gold band with upright leaf finials and jade gogok
 */

export type CrownKind = 'silla' | 'baekje' | 'goguryeo' | 'gaya';

const GOLD = '#d4a640';
const JADE = '#3f8f5a';
const LACQUER = '#18161a';

const NAME: Record<CrownKind, { en: string; ko: string }> = {
	silla: { en: 'Silla gold crown', ko: '신라 금관' },
	baekje: { en: 'Baekje flame-cap', ko: '백제 금제관식' },
	goguryeo: { en: 'Goguryeo branch crown', ko: '고구려 금관' },
	gaya: { en: 'Gaya leaf crown', ko: '가야 금관' }
};

/** Where the crown sits relative to a head (or a local origin for a museum stand). */
export type CrownFrame = {
	/** Brow height of the band. */
	brow: number;
	/** Band radius. */
	r: number;
	/** Head centre Y (pendants hang toward it). */
	headY: number;
	/** Top of the skull (Baekje flames rest above it). */
	top: number;
	/** Head joint for figures; omitted on free-standing crowns. */
	attach?: { part: number; pivot: V3 };
};

type Parts = THREE.BufferGeometry[];
type Bin = 'gold' | 'jade' | 'cloth';
type Joint = { part?: number; pivot?: V3 };
type Bins = Record<Bin, Parts>;

function emptyBins(): Bins {
	return { gold: [], jade: [], cloth: [] };
}

function add(bins: Bins, bin: Bin, g: THREE.BufferGeometry, color: string, H: Joint): void {
	bins[bin].push(piece(g, color, { ...H, grad: bin === 'cloth' ? 0.14 : 0.03 }));
}

/** A thin sheet of metal from a to b, the way the museum crowns are cut from gold leaf. */
function strip(bins: Bins, a: V3, b: V3, w: number, H: Joint, depth = 0.0045): void {
	const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
	const len = d.length();
	if (len < 0.001) return;
	const g = new THREE.BoxGeometry(w, len, depth);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
	g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
	add(bins, 'gold', g, GOLD, H);
}

function band(bins: Bins, y: number, r: number, H: Joint, h = 0.038): void {
	const t = new THREE.CylinderGeometry(r, r, h, 28, 1, true);
	t.translate(0, y, -0.004);
	add(bins, 'gold', t, GOLD, H);
}

function disc(bins: Bins, at: V3, radius: number, yaw: number, H: Joint): void {
	const g = new THREE.CylinderGeometry(radius, radius, 0.0025, 8);
	g.rotateX(Math.PI / 2);
	g.rotateY(yaw);
	g.translate(at[0], at[1], at[2]);
	add(bins, 'gold', g, GOLD, H);
}

/** A curved jade gogok, the comma that hangs off every Samhan gold crown. */
function gogok(bins: Bins, at: V3, yaw: number, H: Joint): void {
	const g = new THREE.TorusGeometry(0.016, 0.0045, 5, 10, Math.PI * 1.35);
	g.rotateY(yaw);
	g.rotateZ(0.7);
	g.translate(at[0], at[1] - 0.028, at[2]);
	add(bins, 'jade', g, JADE, H);
}

function bud(bins: Bins, at: V3, H: Joint): void {
	add(bins, 'gold', blob(0.012, 0.016, 0.005, at[0], at[1], at[2], 6), GOLD, H);
}

/** Silla tree upright: a flat stem whose branches turn up at right angles, like 出. */
function treeUpright(bins: Bins, on: (a: number, y: number, out?: number) => V3, a: number, tall: number, brow: number, H: Joint): void {
	const base = on(a, brow);
	const tip = on(a, brow + tall);
	strip(bins, base, tip, 0.02, H);
	bud(bins, [tip[0], tip[1] + 0.012, tip[2]], H);
	const side: V3 = [Math.cos(a), 0, -Math.sin(a)];
	for (let k = 0; k < 4; k++) {
		const y = brow + tall * (0.16 + k * 0.19);
		const stem = on(a, y);
		for (const s of [1, -1]) {
			const elbow: V3 = [stem[0] + side[0] * s * 0.048, y, stem[2] + side[2] * s * 0.048];
			const up: V3 = [elbow[0], y + 0.058, elbow[2]];
			strip(bins, stem, elbow, 0.012, H);
			strip(bins, elbow, up, 0.011, H);
			bud(bins, up, H);
			disc(bins, [elbow[0], y - 0.012, elbow[2]], 0.008, a, H);
		}
	}
}

/** The two shorter antlers stand at the back, branches alternating, never horns at the sides. */
function antler(bins: Bins, on: (a: number, y: number, out?: number) => V3, a: number, s: number, brow: number, H: Joint): void {
	const base = on(a, brow);
	const tip: V3 = [base[0] + s * 0.07, brow + 0.22, base[2] - 0.02];
	strip(bins, base, tip, 0.014, H);
	bud(bins, tip, H);
	for (const t of [0.32, 0.58, 0.82]) {
		const m: V3 = [base[0] + (tip[0] - base[0]) * t, base[1] + (tip[1] - base[1]) * t, base[2] + (tip[2] - base[2]) * t];
		const twig: V3 = [m[0] + s * 0.04, m[1] + 0.045, m[2]];
		strip(bins, m, twig, 0.01, H);
		bud(bins, twig, H);
		disc(bins, [m[0], m[1] - 0.01, m[2]], 0.007, a, H);
	}
}

/** Long leaf-chain that falls from each temple of the Silla crown. */
function pendant(bins: Bins, x: number, y0: number, y1: number, H: Joint): void {
	const n = 7;
	for (let i = 0; i < n; i++) {
		const y = y0 + ((y1 - y0) * i) / n;
		const w = 0.012 + (i / n) * 0.008;
		const g = new THREE.BoxGeometry(w, 0.02, 0.003);
		g.rotateZ(0.15);
		g.translate(x, y, 0.02);
		add(bins, 'gold', g, GOLD, H);
	}
	const tip = new THREE.ConeGeometry(0.012, 0.04, 6);
	tip.rotateX(Math.PI);
	tip.translate(x, y1 - 0.02, 0.02);
	add(bins, 'gold', tip, GOLD, H);
}

/** One cut sprig of the Goguryeo crown: a stem, two leaves, a trembling disc. */
function sprig(bins: Bins, on: (a: number, y: number, out?: number) => V3, a: number, h: number, brow: number, H: Joint): void {
	const base = on(a, brow + 0.02);
	const tip = on(a, brow + h, 0.01);
	strip(bins, base, tip, 0.01, H, 0.0035);
	const side: V3 = [Math.cos(a), 0, -Math.sin(a)];
	for (const s of [1, -1]) {
		const leaf: V3 = [base[0] + (tip[0] - base[0]) * 0.62 + side[0] * s * 0.028, brow + h * 0.62, base[2] + (tip[2] - base[2]) * 0.62 + side[2] * s * 0.028];
		strip(bins, [base[0] + (tip[0] - base[0]) * 0.4, brow + h * 0.4, base[2] + (tip[2] - base[2]) * 0.4], leaf, 0.008, H, 0.003);
	}
	bud(bins, tip, H);
	disc(bins, [tip[0], tip[1] - 0.016, tip[2]], 0.007, a, H);
}

/** Gaya upright: a central leaf with two side lobes, the fleur cut in the museum gold. */
function leafUpright(bins: Bins, on: (a: number, y: number, out?: number) => V3, a: number, h: number, brow: number, H: Joint): void {
	const base = on(a, brow + 0.02);
	const tip = on(a, brow + h, 0.012);
	strip(bins, base, tip, 0.016, H);
	bud(bins, tip, H);
	const side: V3 = [Math.cos(a), 0, -Math.sin(a)];
	for (const s of [1, -1]) {
		const lobe: V3 = [base[0] + side[0] * s * 0.03, brow + h * 0.62, base[2] + side[2] * s * 0.03];
		strip(bins, [base[0], brow + h * 0.42, base[2]], lobe, 0.01, H);
		bud(bins, lobe, H);
	}
}

function crownBins(kind: CrownKind, f: CrownFrame): Bins {
	const bins = emptyBins();
	const H = f.attach ?? {};
	const { brow, r, headY, top } = f;
	const on = (a: number, y: number, out = 0): V3 => [Math.sin(a) * (r + out), y, Math.cos(a) * (r + out) - 0.004];

	if (kind === 'silla') {
		band(bins, brow, r, H, 0.032);
		for (let k = 0; k < 18; k++) disc(bins, on(-2.4 + (k / 17) * 4.8, brow + 0.012, 0.012), 0.006, 0, H);
		for (const a of [0, Math.PI / 2, -Math.PI / 2]) treeUpright(bins, on, a, 0.36, brow, H);
		antler(bins, on, Math.PI + 0.62, 1, brow, H);
		antler(bins, on, Math.PI - 0.62, -1, brow, H);
		for (let k = 0; k < 9; k++) {
			const a = -1.15 + (k / 8) * 2.3;
			gogok(bins, on(a, brow, 0.012), a, H);
		}
		pendant(bins, r + 0.02, brow - 0.02, headY - 0.22, H);
		pendant(bins, -(r + 0.02), brow - 0.02, headY - 0.22, H);
	} else if (kind === 'baekje') {
		const c = lathe(
			[
				[0, 0],
				[0.168, 0],
				[0.176, 0.06],
				[0.17, 0.14],
				[0.145, 0.22],
				[0.09, 0.3],
				[0, 0.32]
			],
			20
		);
		c.translate(0, headY + 0.02, -0.008);
		add(bins, 'cloth', c, LACQUER, H);
		const brim = new THREE.CylinderGeometry(r + 0.01, r + 0.012, 0.028, 20, 1, true);
		brim.translate(0, headY + 0.04, -0.008);
		add(bins, 'cloth', brim, '#0e0d10', H);
		for (const s of [1, -1] as const) {
			const ox = s * (r + 0.008);
			const oy = headY + 0.06;
			const oz = -0.008;
			// Mounted tangent to the left and right sides of the cap, fanning front-to-back along Z and slightly outward.
			for (const [zLean, h, outFlare] of [
				[0.02, 0.34, 0.028],
				[0.09, 0.24, 0.022],
				[-0.08, 0.22, 0.022],
				[0.14, 0.14, 0.016],
				[-0.13, 0.13, 0.016]
			] as const) {
				const mid: V3 = [ox + s * outFlare * 0.55, oy + h * 0.54, oz + zLean * 0.55];
				const tip: V3 = [ox + s * outFlare, oy + h, oz + zLean];
				strip(bins, [ox, oy, oz], mid, 0.011, H, 0.0035);
				strip(bins, mid, tip, 0.008, H, 0.003);
				bud(bins, tip, H);
				disc(bins, [mid[0] + s * 0.004, mid[1] - 0.008, mid[2]], 0.006, s * Math.PI * 0.5, H);
			}
		}
	} else if (kind === 'goguryeo') {
		band(bins, brow, r, H, 0.05);
		for (let k = 0; k < 22; k++) disc(bins, on((k / 22) * Math.PI * 2, brow + 0.01, 0.01), 0.0055, 0, H);
		for (let k = 0; k < 16; k++) {
			const a = (k / 16) * Math.PI * 2;
			const h = 0.14 + 0.1 * Math.abs(Math.cos(a)) + (k % 3) * 0.015;
			sprig(bins, on, a, h, brow, H);
		}
	} else {
		band(bins, brow, r, H, 0.036);
		for (let k = 0; k < 14; k++) disc(bins, on(-2.2 + (k / 13) * 4.4, brow + 0.01, 0.01), 0.005, 0, H);
		const angles = [-1.15, -0.55, 0, 0.55, 1.15];
		angles.forEach((a, i) => {
			leafUpright(bins, on, a, i === 2 ? 0.3 : 0.24, brow, H);
			gogok(bins, on(a, brow, 0.012), a, H);
		});
	}
	return bins;
}

/** Push the crown metal / silk pieces into `p` (no hair, no head). */
export function pushCrownParts(p: Parts, kind: CrownKind, f: CrownFrame): void {
	const bins = crownBins(kind, f);
	p.push(...bins.gold, ...bins.jade, ...bins.cloth);
}

/** A free-standing crown, band resting near y = 0, facing +z. Gold, jade and silk keep their own metal. */
export function crownMesh(kind: CrownKind, scale = 1): THREE.Object3D {
	const hr = 0.17;
	const brow = 0.08;
	const bins = crownBins(kind, { brow, r: hr + 0.012, headY: 0, top: hr });
	const root = new THREE.Group();
	root.name = `crown-${kind}`;
	const look: Record<Bin, { roughness: number; metalness: number }> = {
		gold: { roughness: 0.22, metalness: 0.88 },
		jade: { roughness: 0.28, metalness: 0.08 },
		cloth: { roughness: 0.64, metalness: 0.04 }
	};
	for (const bin of ['gold', 'jade', 'cloth'] as const) {
		if (!bins[bin].length) continue;
		const g = merge(bins[bin]);
		g.translate(0, -brow + 0.022, 0);
		if (scale !== 1) g.scale(scale, scale, scale);
		const mat = new THREE.MeshStandardMaterial({
			vertexColors: true,
			roughness: look[bin].roughness,
			metalness: look[bin].metalness,
			side: THREE.DoubleSide
		});
		mat.userData.owned = true;
		const mesh = new THREE.Mesh(g, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		root.add(mesh);
	}
	return root;
}

export type CrownsSpec = {
	/** Centre of the plinth. */
	x: number;
	z: number;
	/** Direction the row faces (0 = +z, south). */
	rot?: number;
	/** Ground under the plinth; the site's height by default. */
	y?: number;
	/** Which crowns to show; defaults to the three kingdoms. */
	kinds?: CrownKind[];
	note?: string;
};

export type Crowns = {
	group: THREE.Group;
	labels: Label[];
	view: View;
};

export const CROWNS_VIEW = 'crowns';

const THREE_KINGDOMS: CrownKind[] = ['silla', 'baekje', 'goguryeo', 'gaya'];
const GAP = 1.55;
const PLINTH = 0.28;
const POST = 0.9;
/** Museum scale — large enough to read the uprights from the camera. */
const SCALE = 1.85;

/**
 * A museum lineup of the three kingdoms' crowns on short posts, with its own camera.
 */
export function crowns(spec: CrownsSpec, b: Builder, height: (x: number, z: number) => number): Crowns {
	const rot = spec.rot ?? 0;
	const fx = Math.sin(rot);
	const fz = Math.cos(rot);
	const rx = Math.cos(rot);
	const rz = -Math.sin(rot);
	const kinds = spec.kinds ?? THREE_KINGDOMS;
	const y = (spec.y ?? height(spec.x, spec.z)) + PLINTH;
	const length = kinds.length * GAP;

	box(b, 'stone', at(spec.x, y - PLINTH, spec.z, rot), 0, (PLINTH + 0.5) / 2 - 0.5, 0, length + 1.2, PLINTH + 0.5, 2.4, {
		bevel: 0.08
	});

	const group = new THREE.Group();
	group.name = 'crowns';
	const labels: Label[] = [];

	kinds.forEach((kind, i) => {
		const along = -length / 2 + GAP / 2 + i * GAP;
		const px = spec.x + rx * along;
		const pz = spec.z + rz * along;

		box(b, 'stone', at(px, y, pz, rot), 0, POST / 2, 0, 0.28, POST, 0.28, { bevel: 0.02 });
		box(b, 'gold', at(px, y + POST, pz, rot), 0, 0.04, 0, 0.36, 0.08, 0.36, { bevel: 0.01 });

		const mesh = crownMesh(kind, SCALE);
		mesh.position.set(px, y + POST + 0.08, pz);
		mesh.rotation.y = rot;
		group.add(mesh);

		labels.push({
			id: `crown-${kind}`,
			en: NAME[kind].en,
			ko: NAME[kind].ko,
			at: [px, y + POST + 0.95 * SCALE, pz],
			status: 'recorded',
			note: spec.note,
			view: CROWNS_VIEW
		});
	});

	const fov = 34;
	const halfWide = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 1.25;
	const eye = (length / 2 + 0.8) / halfWide;
	const view: View = {
		id: CROWNS_VIEW,
		en: 'Crowns',
		ko: '관',
		pos: [spec.x + fx * eye, y + 1.55, spec.z + fz * eye],
		target: [spec.x, y + POST + 0.35, spec.z],
		fov
	};

	return { group, labels, view };
}
