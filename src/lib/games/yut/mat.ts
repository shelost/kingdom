import * as THREE from 'three';
import { painted, speckle } from '../world/kit';
import { BANG, CHAM, DWITMO, JJIMO, MO, STATIONS, type Side } from './rules';
import type { Spot } from '../world/tabletop';

/**
 * The straw mat and the board laid on it: where each of the twenty-nine stations is, where each
 * side keeps the pieces that wait and the pieces that are home, and where the sticks lie between
 * throws. Everything is in the mat's own space: the playing surface is y = 0, +z is toward the
 * near player (side 0), +x is that player's right.
 *
 * The board is the round one, with the cross turned to an X so that it reads like the square board
 * people know: pieces set out from the near right, run up the right side and round against the clock.
 */

/** Radius of the ring of stations, in metres. */
export const RING = 0.8;
/** The cloth the board is drawn on. */
export const CLOTH = 0.92;
export const MAT = { w: 2.7, d: 4.1, h: 0.035 };
/** How far from the centre each player sits. */
export const SEAT = 1.64;

export const PIECE = { r: 0.058, h: 0.034 };

/** Places off the board, numbered on from the stations so one table holds them all. */
export const HOME_SPOT = [STATIONS, STATIONS + 2] as const;
export const WAIT_SPOT = [STATIONS + 1, STATIONS + 3] as const;
export const BUNDLE_SPOT = [STATIONS + 4, STATIONS + 5] as const;

const DEG = Math.PI / 180;
const CORNER = RING * Math.SQRT1_2;

/** Where a station is on the mat. */
export function stationXZ(id: number): [number, number] {
	if (id < 20) {
		// chammeogi at the near right, then against the clock: up the right side, along the far side, down the left
		const a = (-45 + 18 * id) * DEG;
		return [RING * Math.cos(a), -RING * Math.sin(a)];
	}
	switch (id) {
		case 20:
			return [(CORNER * 2) / 3, (-CORNER * 2) / 3];
		case 21:
			return [CORNER / 3, -CORNER / 3];
		case 23:
			return [-CORNER / 3, CORNER / 3];
		case 24:
			return [(-CORNER * 2) / 3, (CORNER * 2) / 3];
		case 25:
			return [(-CORNER * 2) / 3, (-CORNER * 2) / 3];
		case 26:
			return [-CORNER / 3, -CORNER / 3];
		case 27:
			return [CORNER / 3, CORNER / 3];
		case 28:
			return [(CORNER * 2) / 3, (CORNER * 2) / 3];
		default:
			return [0, 0];
	}
}

const TRAY = { x: 0.56, z: 0.985, gap: 0.068, size: 0.31 };

/** The four places in a side's tray: `wait` at its right hand, `home` at its left. Slots 0 and 1 are nearest the board. */
export function traySlot(side: Side, kind: 'wait' | 'home', i: number): [number, number] {
	const s = side === 0 ? 1 : -1;
	const cx = (kind === 'wait' ? TRAY.x : -TRAY.x) * s;
	const cz = TRAY.z * s;
	const dx = (i % 2 === 0 ? -1 : 1) * TRAY.gap * s;
	const dz = (i < 2 ? -1 : 1) * TRAY.gap * s;
	return [cx + dx, cz + dz];
}

export function trayXZ(side: Side, kind: 'wait' | 'home'): [number, number] {
	const s = side === 0 ? 1 : -1;
	return [(kind === 'wait' ? TRAY.x : -TRAY.x) * s, TRAY.z * s];
}

/** Where a side's sticks lie between throws: before its knees. */
export function bundleXZ(side: Side): [number, number] {
	return [0, side === 0 ? 1.1 : -1.1];
}

/** Every place a tap can mean, for the table. */
export function spots(): Spot[] {
	const out: Spot[] = [];
	for (let id = 0; id < STATIONS; id++) {
		const [x, z] = stationXZ(id);
		out.push({ id, x, z });
	}
	for (const side of [0, 1] as const) {
		const [hx, hz] = trayXZ(side, 'home');
		const [wx, wz] = trayXZ(side, 'wait');
		const [bx, bz] = bundleXZ(side);
		out.push({ id: HOME_SPOT[side], x: hx, z: hz, reach: 0.2, size: 0.19 });
		out.push({ id: WAIT_SPOT[side], x: wx, z: wz, reach: 0.2, size: 0.19 });
		out.push({ id: BUNDLE_SPOT[side], x: bx, z: bz, reach: 0.24, size: 0.2 });
	}
	return out;
}

/* ------------------------------------------------------------------ the mat itself */

const INK = '#2a2420';
const SEAL = '#a8302a';

/** The board, brushed in ink on a round of pale hemp: a ring, two roads across it, and a dot for every station. */
function clothTexture(): THREE.CanvasTexture {
	return painted(1024, (g, s) => {
		const u = s / 2 / CLOTH;
		const px = (x: number) => s / 2 + x * u;
		g.fillStyle = '#e9dfc6';
		g.fillRect(0, 0, s, s);
		speckle(g, s, 5200, '#f7f0dd', '#cbbd9c', 2.6, 7);
		// the weave: fine threads both ways
		g.globalAlpha = 0.07;
		g.strokeStyle = '#8f8363';
		g.lineWidth = 1;
		for (let i = 0; i < s; i += 5) {
			g.beginPath();
			g.moveTo(i, 0);
			g.lineTo(i, s);
			g.moveTo(0, i);
			g.lineTo(s, i);
			g.stroke();
		}
		g.globalAlpha = 1;

		// the roads, thin and a little uneven, as a brush leaves them
		g.strokeStyle = INK;
		g.lineCap = 'round';
		g.globalAlpha = 0.5;
		g.lineWidth = u * 0.009;
		g.beginPath();
		g.arc(px(0), px(0), RING * u, 0, Math.PI * 2);
		g.stroke();
		for (const [a, b] of [
			[MO, JJIMO],
			[DWITMO, CHAM]
		]) {
			const [ax, az] = stationXZ(a);
			const [bx, bz] = stationXZ(b);
			g.beginPath();
			g.moveTo(px(ax), px(az));
			g.lineTo(px(bx), px(bz));
			g.stroke();
		}
		g.globalAlpha = 1;

		for (let id = 0; id < STATIONS; id++) {
			const [x, z] = stationXZ(id);
			const big = id === CHAM || id === MO || id === DWITMO || id === JJIMO || id === BANG;
			const r = (big ? 0.062 : 0.04) * u;
			// clear the road under the dot, then the dot
			g.fillStyle = '#e9dfc6';
			g.beginPath();
			g.arc(px(x), px(z), r * 1.22, 0, Math.PI * 2);
			g.fill();
			if (big) {
				g.strokeStyle = id === CHAM ? SEAL : INK;
				g.lineWidth = u * 0.013;
				g.beginPath();
				g.arc(px(x), px(z), r, 0, Math.PI * 2);
				g.stroke();
				g.fillStyle = id === CHAM ? SEAL : INK;
				g.beginPath();
				g.arc(px(x), px(z), r * 0.5, 0, Math.PI * 2);
				g.fill();
			} else {
				g.fillStyle = INK;
				g.globalAlpha = 0.86;
				g.beginPath();
				g.arc(px(x), px(z), r * 0.62, 0, Math.PI * 2);
				g.fill();
				g.globalAlpha = 1;
			}
		}
		// a stitched hem
		g.strokeStyle = '#7b6a4a';
		g.globalAlpha = 0.55;
		g.lineWidth = u * 0.012;
		g.setLineDash([u * 0.03, u * 0.02]);
		g.beginPath();
		g.arc(px(0), px(0), (CLOTH - 0.03) * u, 0, Math.PI * 2);
		g.stroke();
		g.setLineDash([]);
		g.globalAlpha = 1;
	});
}

/** Plaited straw: short lengths laid in rows, each row a half step along from the last. */
function strawTexture(repeat: [number, number]): THREE.CanvasTexture {
	return painted(
		256,
		(g, s) => {
			g.fillStyle = '#b9984f';
			g.fillRect(0, 0, s, s);
			const tones = ['#d6ba74', '#c7a85e', '#b3914a', '#dcc383', '#a88743'];
			const rowH = 8;
			const len = 32;
			for (let row = 0; row < s / rowH; row++) {
				const off = row % 2 ? len / 2 : 0;
				for (let k = -1; k <= s / len; k++) {
					const i = row * 37 + k * 11;
					g.fillStyle = tones[Math.abs(i * 7 + row) % tones.length];
					g.fillRect(k * len + off + 1, row * rowH + 1, len - 2, rowH - 2);
					g.fillStyle = 'rgba(60,40,10,0.22)';
					g.fillRect(k * len + off + 1, row * rowH + rowH - 3, len - 2, 2);
				}
			}
			speckle(g, s, 900, '#f0dc9c', '#6d5524', 1.6, 3);
		},
		repeat
	);
}

export type Mat = { group: THREE.Group; dispose(): void };

/** The mat, the board cloth and the four trays. Its origin is the centre of the board, on the playing surface. */
export function makeMat(): Mat {
	const group = new THREE.Group();
	group.name = 'mat';
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};

	const strawMap = keep(strawTexture([MAT.w / 0.42, MAT.d / 0.42]));
	const straw = keep(new THREE.MeshStandardMaterial({ map: strawMap, roughness: 0.95 }));
	const slab = new THREE.Mesh(keep(new THREE.BoxGeometry(MAT.w, MAT.h, MAT.d)), straw);
	slab.position.y = -MAT.h / 2 - 0.004;
	slab.receiveShadow = true;
	slab.castShadow = true;
	group.add(slab);
	// a bound edge, darker, all the way round
	const hemMat = keep(new THREE.MeshStandardMaterial({ color: '#7a5a2c', roughness: 0.9 }));
	const hem = (w: number, d: number, x: number, z: number) => {
		const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, MAT.h + 0.008, d)), hemMat);
		m.position.set(x, -MAT.h / 2 - 0.002, z);
		m.receiveShadow = true;
		group.add(m);
	};
	hem(MAT.w + 0.06, 0.06, 0, MAT.d / 2);
	hem(MAT.w + 0.06, 0.06, 0, -MAT.d / 2);
	hem(0.06, MAT.d, MAT.w / 2, 0);
	hem(0.06, MAT.d, -MAT.w / 2, 0);

	const clothMap = keep(clothTexture());
	const cloth = new THREE.Mesh(keep(new THREE.CircleGeometry(CLOTH, 72).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ map: clothMap, roughness: 0.92 })));
	cloth.position.y = -0.0015;
	cloth.receiveShadow = true;
	group.add(cloth);

	// the trays: a board for what waits (pale under the black pieces, dark under the pale), a red cloth for what is home
	const boards = [keep(new THREE.MeshStandardMaterial({ color: '#c79a62', roughness: 0.65 })), keep(new THREE.MeshStandardMaterial({ color: '#4a3324', roughness: 0.6 }))];
	const silk = keep(new THREE.MeshStandardMaterial({ color: '#8d2420', roughness: 0.75 }));
	const trayGeo = keep(new THREE.BoxGeometry(TRAY.size, 0.012, TRAY.size));
	for (const side of [0, 1] as const) {
		for (const kind of ['wait', 'home'] as const) {
			const [x, z] = trayXZ(side, kind);
			const m = new THREE.Mesh(trayGeo, kind === 'wait' ? boards[side] : silk);
			m.position.set(x, -0.004, z);
			m.receiveShadow = true;
			group.add(m);
		}
	}

	return {
		group,
		dispose() {
			for (const x of own) x.dispose();
			group.removeFromParent();
		}
	};
}

/* ------------------------------------------------------------------ the pieces */

export type Counter = { group: THREE.Group; side: Side; index: number };

export type Counters = {
	list: [Counter[], Counter[]];
	dispose(): void;
};

/** Four counters a side: black lacquer with a red eye for the near side, pale bone with a rust eye for the far. */
export function makeCounters(parent: THREE.Object3D): Counters {
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const body = keep(new THREE.CylinderGeometry(PIECE.r * 0.94, PIECE.r, PIECE.h, 28).translate(0, PIECE.h / 2, 0));
	const eye = keep(new THREE.CylinderGeometry(PIECE.r * 0.5, PIECE.r * 0.5, 0.004, 20).translate(0, PIECE.h + 0.001, 0));
	const looks = [
		{ body: '#17151a', eye: '#c8322c', rough: 0.32 },
		{ body: '#eee4cc', eye: '#b4541f', rough: 0.5 }
	];
	const list: [Counter[], Counter[]] = [[], []];
	for (const side of [0, 1] as const) {
		const bodyMat = keep(new THREE.MeshStandardMaterial({ color: looks[side].body, roughness: looks[side].rough }));
		const eyeMat = keep(new THREE.MeshStandardMaterial({ color: looks[side].eye, roughness: 0.5 }));
		for (let index = 0; index < 4; index++) {
			const g = new THREE.Group();
			const b = new THREE.Mesh(body, bodyMat);
			b.castShadow = true;
			b.receiveShadow = true;
			const e = new THREE.Mesh(eye, eyeMat);
			g.add(b, e);
			parent.add(g);
			list[side].push({ group: g, side, index });
		}
	}
	return {
		list,
		dispose() {
			for (const side of list) for (const c of side) c.group.removeFromParent();
			for (const x of own) x.dispose();
		}
	};
}
