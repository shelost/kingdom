import * as THREE from 'three';
import { at, beam, box, cylinder, hall, stoneWall, tower, type Builder } from '$lib/stage/build/kit';
import { stageProp } from '../world/props';
import { disposeTree, groundMaterial, groundPlane } from '../world/kit';
import { ALTAR, DRUM, FIELD } from './rules';

/**
 * The review ground south of the fortress, in the low sun of early winter: trampled earth inside
 * dry grass, the wall and its gate to the north, the banquet awnings to the south with the feast
 * still laid and nobody at it, and the Gukmu's altar on the west edge under its five streamers.
 *
 * The wall, the gate, the halls behind it, the awnings and the altar are built with the stage's own
 * builders, so the stone and the red tile are the stage's. The ground, the gate's two leaves (they
 * open) and the crow banners are made here.
 */

/** The gate block: where it stands and how big it is. Its front face looks south over the ground. */
export const GATE = { z: -19.6, w: 15, d: 8.4, h: 8.4, arch: 4.6 } as const;
const WALL = { h: 6.4, t: 4 } as const;
/** Three awnings in a row along the south edge. */
export const AWNING = { z: 17.6, xs: [-10.5, 0, 10.5], w: 8.4, d: 5.2, h: 3.3 } as const;
/** The top of the altar's stone, where the Gukmu stands. */
export const ALTAR_TOP = 0.34;
/** Where the incense burns, for the thread of smoke. */
export const INCENSE = { x: ALTAR.x - 0.2, y: ALTAR_TOP + 0.62, z: 1.05 } as const;

export type Field = {
	group: THREE.Group;
	/** Swing the gate's leaves: 0 shut, 1 open. */
	gate(k: number): void;
	/** Wave the banners. With the eye and the one it follows, a banner standing between them thins so he is never hidden by one. */
	tick(t: number, eye?: THREE.Vector3, him?: THREE.Vector3): void;
	/** Is this point inside something solid? The camera asks, so it never sits in the wall or a canopy. */
	solid(x: number, y: number, z: number): boolean;
	dispose(): void;
};

/* ------------------------------------------------------------------ the stage's builders */

/** The stage's gate block (`gateBlock` in `stage/build/fortress.ts`) without the shut door it bakes in: this gate has leaves that open. */
function gateBlock(b: Builder, m: THREE.Matrix4): { spring: number; crown: number } {
	const { w, d, h, arch: a } = GATE;
	const r = a / 2;
	const crown = Math.min(h - 1.6, Math.max(r + 2.4, h * 0.62));
	const spring = crown - r;
	const pier = (w - a) / 2;
	for (const sx of [1, -1]) box(b, 'courses', m, sx * (a / 2 + pier / 2), (h - 1.5) / 2, 0, pier, h + 1.5, d, { bevel: 0.22 });
	box(b, 'courses', m, 0, (crown + h) / 2, 0, a, h - crown, d);
	// the round head of the arch: stepped fill in the two springing corners
	const steps = Math.max(6, Math.ceil(r * 2.4));
	for (let j = 0; j < steps; j++) {
		const dy = ((j + 0.5) / steps) * r;
		const fill = r - Math.sqrt(r * r - dy * dy);
		for (const sx of [1, -1]) box(b, 'courses', m, sx * (r - fill / 2), spring + dy, 0, fill, r / steps + 0.02, d);
	}
	box(b, 'paving', m, 0, 0.05, 0, a, 0.1, d + 0.6);
	// merlons along the front and the back of the top
	for (const sz of [1, -1]) {
		const z = sz * (d / 2 - 0.35);
		box(b, 'courses', m, 0, h + 0.5, z, w, 1, 0.9, { bevel: 0.1 });
		const n = Math.round(w / 2.4);
		for (let i = 0; i < n; i++) box(b, 'courses', m, -w / 2 + (i + 0.5) * (w / n), h + 1.4, z, (w / n) * 0.55, 0.95, 0.9, { bevel: 0.12 });
	}
	return { spring, crown };
}

/** One banquet awning: undyed cloth on six posts, a long low table laid for a feast, mats down both sides. */
function awning(b: Builder, cx: number, cz: number, seed: number): void {
	const m = at(cx, 0, cz);
	const { w, d, h } = AWNING;
	for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) cylinder(b, 'wood', m, sx * (w / 2 - 0.2), h / 2, sz * (d / 2 - 0.2), 0.07, 0.09, h, 8);
	// the cloth sags between its posts
	const cloth = new THREE.PlaneGeometry(w + 0.6, d + 0.6, 14, 8).rotateX(-Math.PI / 2);
	const p = cloth.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const u = p.getX(i) / (w + 0.6);
		const v = p.getZ(i) / (d + 0.6);
		p.setY(i, -0.3 * Math.cos(u * Math.PI) * Math.cos(v * Math.PI) + 0.05 * Math.cos(u * Math.PI * 4));
	}
	cloth.computeVertexNormals();
	b.push('white', cloth, m.clone().multiply(at(0, h + 0.06, 0)));
	// a dark red valance hangs round its edge
	for (const sz of [-1, 1]) b.push('burgundy', new THREE.PlaneGeometry(w + 0.6, 0.46), m.clone().multiply(at(0, h - 0.16, sz * (d / 2 + 0.3))));
	for (const sx of [-1, 1]) b.push('burgundy', new THREE.PlaneGeometry(d + 0.6, 0.46).rotateY(Math.PI / 2), m.clone().multiply(at(sx * (w / 2 + 0.3), h - 0.16, 0)));

	// the table: lacquered boards on trestles, bowls of bronze, jars of dark ware
	box(b, 'wood', m, 0, 0.36, 0, 5.8, 0.07, 0.86, { bevel: 0.02 });
	for (const sx of [-1, 0, 1]) box(b, 'dark', m, sx * 2.5, 0.17, 0, 0.12, 0.34, 0.7);
	for (let i = 0; i < 9; i++) {
		const x = -2.5 + i * 0.62 + (((i * 7 + seed) % 3) - 1) * 0.06;
		const z = ((i + seed) % 2 ? 0.2 : -0.2) + (((i * 5 + seed) % 3) - 1) * 0.04;
		cylinder(b, 'gold', m, x, 0.44, z, 0.11, 0.06, 0.09, 12);
		if ((i + seed) % 3 === 0) cylinder(b, 'white', m, x + 0.24, 0.47, -z, 0.07, 0.07, 0.14, 10);
	}
	for (const sx of [-1, 1]) cylinder(b, 'dark', m, sx * 3.3, 0.36, 0.1 * sx, 0.14, 0.2, 0.72, 12);
	// one jar lies where it was dropped, and a bowl or two off the table: the feast ended in the middle
	b.push('dark', new THREE.CylinderGeometry(0.14, 0.2, 0.72, 12).rotateZ(Math.PI / 2 - 0.12), m.clone().multiply(at(1.4 - seed * 0.9, 0.19, 1.25, 0.6 + seed)));
	b.push('gold', new THREE.CylinderGeometry(0.11, 0.06, 0.09, 12).rotateX(1.35), m.clone().multiply(at(-0.8 + seed * 0.7, 0.07, -1.05)));
	// straw mats down both sides, a few kicked askew
	for (let i = 0; i < 6; i++) {
		for (const sz of [-1, 1]) {
			const askew = (i * 3 + seed + (sz > 0 ? 1 : 0)) % 4 === 0;
			box(b, 'thatch', m.clone().multiply(at(-2.6 + i * 1.04, 0, sz * (askew ? 1.32 : 1.02), askew ? 0.5 * sz : 0)), 0, 0.025, 0, 0.86, 0.05, 0.8);
		}
	}
}

/** The Gukmu's altar: a round stone of two steps, the offering table behind her, two bird poles and the five streamers between them. */
function altar(b: Builder): void {
	const m = at(ALTAR.x, 0, ALTAR.z);
	cylinder(b, 'stone', m, 0, 0.08, 0, ALTAR.r + 0.34, ALTAR.r + 0.4, 0.16, 36);
	cylinder(b, 'stone', m, 0, 0.16 + (ALTAR_TOP - 0.16) / 2, 0, ALTAR.r, ALTAR.r + 0.04, ALTAR_TOP - 0.16, 36);
	// the offering table at the back of the stone
	const y = ALTAR_TOP;
	box(b, 'wood', m, -1.05, y + 0.5, 0, 0.66, 0.06, 1.9, { bevel: 0.02 });
	for (const sz of [-1, 1]) box(b, 'wood', m, -1.05, y + 0.24, sz * 0.82, 0.56, 0.48, 0.07);
	for (let i = 0; i < 5; i++) {
		const z = -0.72 + i * 0.36;
		cylinder(b, 'gold', m, -1.05, y + 0.58, z, 0.12, 0.07, 0.1, 12);
		if (i % 2 === 0) cylinder(b, 'white', m, -1.05, y + 0.7, z, 0.085, 0.1, 0.14, 12);
		else cylinder(b, 'vermilion', m, -1.05, y + 0.68, z, 0.02, 0.09, 0.1, 10);
	}
	// the incense burner on its own small stand, at her left hand
	const ix = INCENSE.x - ALTAR.x;
	const iz = INCENSE.z - ALTAR.z;
	box(b, 'wood', m, ix, y + 0.2, iz, 0.36, 0.4, 0.36, { bevel: 0.02 });
	cylinder(b, 'gold', m, ix, y + 0.48, iz, 0.13, 0.09, 0.16, 12);

	// two bird poles (솟대) behind the stone, a cord between them, and the five colours hanging from it
	const top = 5.4;
	for (const sz of [-1, 1]) {
		const pm = m.clone().multiply(at(-2.25, 0, sz * 2.3));
		cylinder(b, 'wood', pm, 0, top / 2, 0, 0.045, 0.08, top, 8);
		// the bird looks out over the ground
		box(b, 'dark', pm, 0.06, top + 0.07, 0, 0.42, 0.11, 0.1, { bevel: 0.03 });
		box(b, 'dark', pm, 0.3, top + 0.15, 0, 0.13, 0.1, 0.08, { bevel: 0.02 });
		box(b, 'dark', pm, 0.41, top + 0.14, 0, 0.12, 0.03, 0.03);
		box(b, 'dark', pm, -0.2, top + 0.12, 0, 0.18, 0.04, 0.09, { rot: 0 });
	}
	beam(b, 'wood', m, { x: -2.25, y: top - 0.55, z: -2.3 }, { x: -2.25, y: top - 0.55, z: 2.3 }, 0.03);
	const colours = ['blue', 'vermilion', 'yellow', 'white', 'dark'] as const;
	colours.forEach((c, i) => {
		const strip = new THREE.PlaneGeometry(0.34, 2.9, 3, 10).translate(0.17, -1.45, 0);
		b.pushFlag(c, strip, m.clone().multiply(at(-2.25, top - 0.57, -1.5 + i * 0.75 - 0.17, -Math.PI / 2)));
	});
}

/** The review drum on its frame at the east edge. */
function drum(b: Builder, x: number, z: number): void {
	const m = at(x, 0, z, 0.25);
	for (const sz of [-1, 1]) {
		box(b, 'wood', m, 0, 1.3, sz * 1.0, 0.16, 2.6, 0.16);
		box(b, 'wood', m, 0, 0.08, sz * 1.0, 1.3, 0.16, 0.2);
	}
	box(b, 'wood', m, 0, 2.52, 0, 0.18, 0.16, 2.3);
	b.push('white', new THREE.CylinderGeometry(0.74, 0.74, 1.0, 24).rotateZ(Math.PI / 2), m.clone().multiply(at(0, 1.45, 0)));
	b.push('burgundy', new THREE.CylinderGeometry(0.8, 0.8, 0.78, 24).rotateZ(Math.PI / 2), m.clone().multiply(at(0, 1.45, 0)));
}

/* ------------------------------------------------------------------ painted here */

/** The three-legged crow in the sun, as it sits in the ring of each of his five swords (the strokes are the pommel's). */
function crowBanner(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 640;
	const g = c.getContext('2d')!;
	g.fillStyle = '#7a1c18';
	g.fillRect(0, 0, 256, 640);
	// the weave, and a darker hem
	for (let i = 0; i < 900; i++) {
		g.fillStyle = i % 2 ? 'rgba(255,220,180,0.035)' : 'rgba(20,0,0,0.05)';
		g.fillRect((i * 73) % 256, (i * 151) % 640, 22, 2);
	}
	g.strokeStyle = '#2a100e';
	g.lineWidth = 14;
	g.strokeRect(7, 7, 242, 626);
	g.fillStyle = '#2a100e';
	g.fillRect(0, 520, 256, 12);
	g.fillRect(0, 548, 256, 6);

	const cx = 128;
	const cy = 212;
	const R = 96;
	g.fillStyle = '#d7a436';
	g.beginPath();
	g.arc(cx, cy, R, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = '#8a5a14';
	g.lineWidth = 5;
	g.stroke();

	const S = R * 0.86;
	const X = (x: number) => cx + x * S;
	const Y = (y: number) => cy - y * S + 4;
	g.strokeStyle = '#120e10';
	g.fillStyle = '#120e10';
	g.lineCap = 'round';
	g.lineJoin = 'round';
	const stroke = (pts: [number, number][], w: number[]) => {
		for (let i = 0; i < pts.length - 1; i++) {
			g.lineWidth = Math.max(1.5, (w[i] + w[i + 1]) * S);
			g.beginPath();
			g.moveTo(X(pts[i][0]), Y(pts[i][1]));
			g.lineTo(X(pts[i + 1][0]), Y(pts[i + 1][1]));
			g.stroke();
		}
	};
	// body, beak, crest, wing, covert, two tail feathers, the curl of flame at the breast
	stroke([[-0.3, 0.5], [-0.12, 0.3], [-0.28, 0.02], [-0.1, -0.25], [0.18, -0.22], [0.3, 0.0], [0.18, 0.16], [0.06, 0.06]], [0.07, 0.09, 0.13, 0.15, 0.13, 0.09, 0.06, 0.03]);
	stroke([[-0.44, 0.6], [-0.66, 0.56], [-0.75, 0.43]], [0.05, 0.036, 0.008]);
	stroke([[-0.3, 0.66], [-0.36, 0.86], [-0.56, 0.86], [-0.58, 0.72]], [0.035, 0.042, 0.03, 0.008]);
	stroke([[0.0, 0.28], [0.3, 0.72], [0.62, 0.6], [0.78, 0.2], [0.74, -0.1]], [0.03, 0.08, 0.09, 0.06, 0.01]);
	stroke([[0.12, 0.24], [0.36, 0.48], [0.56, 0.3], [0.56, 0.05]], [0.02, 0.05, 0.045, 0.008]);
	stroke([[0.2, -0.28], [0.5, -0.42], [0.72, -0.4], [0.86, -0.2]], [0.05, 0.06, 0.04, 0.008]);
	stroke([[0.2, -0.32], [0.45, -0.6], [0.64, -0.68]], [0.04, 0.04, 0.008]);
	stroke([[-0.56, 0.06], [-0.78, 0.18], [-0.74, 0.38], [-0.6, 0.3]], [0.02, 0.042, 0.036, 0.008]);
	// the three legs
	for (const x of [-0.28, -0.05, 0.18]) {
		stroke([[x * 0.7, -0.3], [x - 0.02, -0.6], [x - 0.06, -0.9]], [0.045, 0.034, 0.03]);
		stroke([[x - 0.2, -0.85], [x - 0.06, -0.93], [x + 0.1, -0.9]], [0.012, 0.032, 0.012]);
	}
	// the head, and the eye left gold
	g.beginPath();
	g.ellipse(X(-0.36), Y(0.58), 0.14 * S, 0.105 * S, 0, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#d7a436';
	g.beginPath();
	g.arc(X(-0.38), Y(0.61), 0.028 * S, 0, Math.PI * 2);
	g.fill();

	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

/** Planks, iron bands and bronze studs: one leaf of the gate. */
function leafTexture(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#5b2a1d';
	g.fillRect(0, 0, 256, 512);
	for (let i = 0; i < 5; i++) {
		g.fillStyle = i % 2 ? 'rgba(0,0,0,0.1)' : 'rgba(255,200,150,0.05)';
		g.fillRect(i * 51.2, 0, 51.2, 512);
		g.fillStyle = 'rgba(20,8,4,0.7)';
		g.fillRect(i * 51.2 - 1, 0, 2.5, 512);
	}
	for (const y of [70, 256, 442]) {
		g.fillStyle = '#1d1a19';
		g.fillRect(0, y - 15, 256, 30);
		g.fillStyle = '#c59a4c';
		for (let i = 0; i < 6; i++) {
			g.beginPath();
			g.arc(22 + i * 42.4, y, 7, 0, Math.PI * 2);
			g.fill();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

const BANNER = { w: 1.25, h: 3.1, pole: 5.4 } as const;

/** Where the crow banners stand: [x, y of the foot, z]. They all face south, over the ground. */
const BANNERS: [number, number, number][] = [
	[-4.6, 0, -12.6],
	[3.3, 0, -12.6],
	[-12.4, 0, -12.9],
	[11.1, 0, -12.9],
	[-16.6, 0, 13.4],
	[15.3, 0, 13.4],
	[-7.1, GATE.h, GATE.z + GATE.d / 2 - 1.2],
	[5.8, GATE.h, GATE.z + GATE.d / 2 - 1.2],
	[-13.4, WALL.h, GATE.z + 1.1],
	[12.1, WALL.h, GATE.z + 1.1],
	[-25.4, WALL.h, GATE.z + 1.1],
	[24.1, WALL.h, GATE.z + 1.1],
	[-37.4, WALL.h, GATE.z + 1.1],
	[36.1, WALL.h, GATE.z + 1.1]
];

/* ------------------------------------------------------------------ the whole ground */

export function buildField(scene: THREE.Scene): Field {
	const group = new THREE.Group();
	group.name = 'review-ground';
	scene.add(group);

	/* ---- the ground: dry grass far out, trampled earth where the ranks are drawn up, the paved way to the gate */
	const grass = groundPlane(900, 900, 'sand', 8);
	(grass.material as THREE.MeshStandardMaterial).color.set('#d9cc9c');
	grass.position.y = -0.04;
	group.add(grass);

	const rounded = (grow: number) => {
		const hx = FIELD.hx + grow;
		const hz = FIELD.hz + grow;
		const r = FIELD.corner + grow;
		const s = new THREE.Shape();
		s.moveTo(-hx + r, -hz);
		s.lineTo(hx - r, -hz);
		s.absarc(hx - r, -hz + r, r, -Math.PI / 2, 0, false);
		s.lineTo(hx, hz - r);
		s.absarc(hx - r, hz - r, r, 0, Math.PI / 2, false);
		s.lineTo(-hx + r, hz);
		s.absarc(-hx + r, hz - r, r, Math.PI / 2, Math.PI, false);
		s.lineTo(-hx, -hz + r);
		s.absarc(-hx + r, -hz + r, r, Math.PI, Math.PI * 1.5, false);
		return new THREE.ShapeGeometry(s, 10).rotateX(-Math.PI / 2);
	};
	const rim = new THREE.Mesh(rounded(1.5), groundMaterial('earth', 1, 7));
	(rim.material as THREE.MeshStandardMaterial).color.set('#b39c78');
	rim.position.y = -0.02;
	rim.receiveShadow = true;
	const earth = new THREE.Mesh(rounded(0.9), groundMaterial('sand', 1, 5));
	(earth.material as THREE.MeshStandardMaterial).color.set('#f1e3cd');
	earth.receiveShadow = true;
	group.add(rim, earth);

	const road = groundPlane(5.2, 64, 'stone', 3);
	(road.material as THREE.MeshStandardMaterial).color.set('#cdbfa6');
	road.position.set(0, 0.012, -10.3 - 32);
	group.add(road);

	/* ---- what the stage builds */
	let spring = 0;
	let crown = 0;
	const prop = stageProp(
		(b) => {
			({ spring, crown } = gateBlock(b, at(0, 0, GATE.z)));
			// the gate's pavilion: red walls under red-brown tile
			hall(b, at(0, GATE.h, GATE.z), { bays: [3.1, 3.8, 3.1], depth: [2.7, 2.7], colH: 3.2, base: 0.45, front: 'red', back: 'red', sides: 'red', roof: { chimi: true } });
			stoneWall(b, [[-110, GATE.z], [110, GATE.z]], () => 0, { h: WALL.h, t: WALL.t, outward: 1, gaps: [{ at: [0, GATE.z], half: GATE.w / 2 }], step: 4 });
			// the city behind the wall: the hall on the gate's own line, and two keeps that show over the parapet
			hall(b, at(0, 0, -74), { bays: [4, 4.6, 5.2, 4.6, 4], depth: [4, 4.4, 4], colH: 5.4, base: 1.6, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: { chimi: true } });
			tower(
				b,
				at(-29, 0, -46),
				{ bays: [3.6, 4.2, 3.6], depth: [3.4, 3.4], colH: 5, base: 1.4, front: 'red', back: 'red', sides: 'red' },
				{ bays: [3.1, 3.6, 3.1], depth: [2.8, 2.8], colH: 3.8, front: 'doors', back: 'red', sides: 'red', roof: { chimi: true } }
			);
			tower(
				b,
				at(33, 0, -54),
				{ bays: [3.8, 4.4, 3.8], depth: [3.6, 3.6], colH: 5.4, base: 1.6, front: 'red', back: 'red', sides: 'red' },
				{ bays: [3.2, 3.8, 3.2], depth: [3, 3], colH: 4, front: 'doors', back: 'red', sides: 'red', roof: { chimi: true } }
			);
			AWNING.xs.forEach((x, i) => awning(b, x, AWNING.z, i));
			altar(b);
			drum(b, DRUM.x, DRUM.z);
			for (const [x, y, z] of BANNERS) {
				cylinder(b, 'wood', at(x, y, z), 0, BANNER.pole / 2, 0, 0.05, 0.075, BANNER.pole, 8);
				box(b, 'wood', at(x, y, z), 0.66, BANNER.pole - 0.12, 0, 1.42, 0.07, 0.07);
			}
		},
		{ redTiles: true }
	);
	group.add(prop.group);

	/* ---- the gate's two leaves, hung in the passage a pace behind its face */
	const leafMat = new THREE.MeshStandardMaterial({ map: leafTexture(), roughness: 0.8 });
	const leafW = GATE.arch / 2;
	const leafH = spring + (crown - spring) * 0.92;
	const leaves: THREE.Group[] = [];
	for (const sx of [-1, 1]) {
		const pivot = new THREE.Group();
		pivot.position.set(sx * leafW, 0.1, GATE.z + GATE.d / 2 - 1.1);
		const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.2).translate(-sx * (leafW / 2), leafH / 2, 0), leafMat);
		leaf.castShadow = true;
		leaf.receiveShadow = true;
		pivot.add(leaf);
		group.add(pivot);
		leaves.push(pivot);
	}

	/* ---- the crow banners: two cloths that wave out of step, shared between the poles */
	const bannerMat = new THREE.MeshStandardMaterial({ map: crowBanner(), roughness: 0.85, side: THREE.DoubleSide });
	const cloths = [0, 1].map(() => new THREE.PlaneGeometry(BANNER.w, BANNER.h, 5, 10).translate(0.66, -BANNER.h / 2, 0));
	const rest = cloths.map((c) => Float32Array.from(c.attributes.position.array as Float32Array));
	/** The banners that stand on the ground itself can come between the eye and him: each has a cloth of its own to thin. */
	const near: { x: number; z: number; mat: THREE.MeshStandardMaterial }[] = [];
	BANNERS.forEach(([x, y, z], i) => {
		const mat = y === 0 ? bannerMat.clone() : bannerMat;
		if (y === 0) near.push({ x: x + 0.66, z, mat });
		const cloth = new THREE.Mesh(cloths[i % 2], mat);
		cloth.position.set(x, y + BANNER.pole - 0.16, z + 0.05);
		cloth.castShadow = true;
		group.add(cloth);
	});
	let tickT = 0;

	/* ---- the hills round the plain, greyed by the air */
	const hillGeo = new THREE.ConeGeometry(1, 1, 7, 1);
	const hillMats = ['#93876a', '#857f6c', '#7f8480'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }));
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * Math.PI * 2 + 0.2;
		const r = 190 + ((i * 37) % 90);
		const h = 26 + ((i * 53) % 38);
		const m = new THREE.Mesh(hillGeo, hillMats[i % 3]);
		m.scale.set(h * 2.6, h, h * 2.6);
		m.position.set(Math.sin(a) * r, h / 2 - 1.5, Math.cos(a) * r);
		m.rotation.y = i * 1.7;
		group.add(m);
	}

	const solidGate = GATE.z + GATE.d / 2 + 0.35;
	const solidWall = GATE.z + WALL.t / 2 + 0.6;

	return {
		group,
		gate(k) {
			const a = Math.max(0, Math.min(1, k)) * 1.46;
			leaves[0].rotation.y = a;
			leaves[1].rotation.y = -a;
		},
		tick(t, eye, him) {
			prop.tick(t);
			const dt = Math.min(0.1, Math.max(0, t - tickT));
			tickT = t;
			if (eye && him) {
				const ex = him.x - eye.x;
				const ez = him.z - eye.z;
				const l2 = ex * ex + ez * ez || 1;
				for (const b of near) {
					// how far along the line of sight the banner stands, and how far to its side
					const k = ((b.x - eye.x) * ex + (b.z - eye.z) * ez) / l2;
					const off = Math.hypot(b.x - (eye.x + ex * k), b.z - (eye.z + ez * k));
					const want = k > -0.15 && k < 1.05 && off < 1.5 ? 0.12 : 1;
					const o = b.mat.opacity + (want - b.mat.opacity) * Math.min(1, dt * 9);
					b.mat.opacity = o > 0.995 ? 1 : o;
					b.mat.transparent = b.mat.opacity < 1;
					b.mat.depthWrite = b.mat.opacity > 0.5;
				}
			}
			for (let n = 0; n < cloths.length; n++) {
				const p = cloths[n].attributes.position;
				const base = rest[n];
				for (let i = 0; i < p.count; i++) {
					const x = base[i * 3];
					const y = base[i * 3 + 1];
					// pinned along the crossbar, freer toward the foot and the open edge
					const k = Math.min(1, -y / BANNER.h) * (0.45 + 0.55 * (x / (BANNER.w + 0.04)));
					p.setZ(i, (Math.sin(t * 1.7 + y * 1.5 + n * 2.1) * 0.16 + Math.sin(t * 2.9 + y * 3.1 + x * 2 + n) * 0.05) * k);
					p.setX(i, x + Math.sin(t * 1.3 + y * 1.1 + n * 1.3) * 0.05 * k);
				}
				p.needsUpdate = true;
				cloths[n].computeVertexNormals();
			}
		},
		solid(x, y, z) {
			if (z < solidWall && y < WALL.h + 1.4) return true;
			if (z < solidGate && Math.abs(x) < GATE.w / 2 + 0.35 && y < GATE.h + 6) return true;
			if (y > AWNING.h - 0.75 && y < AWNING.h + 0.5 && Math.abs(z - AWNING.z) < AWNING.d / 2 + 0.5) {
				for (const cx of AWNING.xs) if (Math.abs(x - cx) < AWNING.w / 2 + 0.5) return true;
			}
			return false;
		},
		dispose() {
			prop.dispose();
			disposeTree(group);
		}
	};
}
