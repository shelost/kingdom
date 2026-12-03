/**
 * Where things are in the field, and how a boy walks among them, with no three.js: the nine beds, the
 * spring, the gate where Bari waits, and the walled bed of the flower that ends a family. The camera
 * looks north (−z) from the south at first: the spring is to the west, the gate to the east.
 *
 * A place is a number: a bed's index (0–8), or one of the ids below. `front` says which place lies
 * just before a walker; `targetAt` which place a tap on the ground meant.
 */

export type P = { x: number; z: number };

/** A bed is this many metres square, and beds stand this far apart, centre to centre. */
export const BED = 2.4;
export const PITCH = 3.7;
/** The beds in three rows of three, the far row first. */
export const BEDS: readonly P[] = Array.from({ length: 9 }, (_, i) => ({ x: ((i % 3) - 1) * PITCH, z: (Math.floor(i / 3) - 1) * PITCH }));

export const SPRING = { x: -8.6, z: 0.6, r: 1.25 };
/** Where Bari stands, in the gateway, and the gate's two posts either side of her. */
export const BARI = { x: 9.2, z: 0.4 };
export const GATE_POSTS: readonly P[] = [
	{ x: 9.75, z: -0.85 },
	{ x: 9.75, z: 1.65 }
];
/** The walled bed of Ruin-Human at the far end, and the one Kind-Mind that came up facing it. */
export const RUIN = { x: 0, z: -9.4, w: 3.4, d: 1.5 };
export const KIND = { x: 0, z: -7.55 };
/** The island's walkable edge, in metres from the field's centre. */
export const SHORE = 21.5;
/** He starts at the foot of the field, facing the beds; Bari's gate is off to his right. */
export const START = { x: 0.9, z: 6 };

export const SPRING_ID = 100;
export const GATE_ID = 101;
export const RUIN_ID = 102;
export const NONE = -1;

/** How far ahead of a walker the place before him is looked for. */
const PROBE = 0.55;

/** Distance from a point to a rectangle centred at (cx, cz); 0 inside. */
export function toRect(x: number, z: number, cx: number, cz: number, hw: number, hd: number): number {
	const dx = Math.max(0, Math.abs(x - cx) - hw);
	const dz = Math.max(0, Math.abs(z - cz) - hd);
	return Math.hypot(dx, dz);
}

/** The place just before a walker at (x, z) facing (fx, fz), or NONE. The nearest wins. */
export function front(x: number, z: number, fx: number, fz: number): number {
	const l = Math.hypot(fx, fz) || 1;
	const px = x + (fx / l) * PROBE;
	const pz = z + (fz / l) * PROBE;
	let best = NONE;
	let bestD = Infinity;
	const consider = (id: number, d: number, reach: number) => {
		if (d <= reach && d < bestD) {
			best = id;
			bestD = d;
		}
	};
	for (let i = 0; i < BEDS.length; i++) consider(i, toRect(px, pz, BEDS[i].x, BEDS[i].z, BED / 2, BED / 2), 0.45);
	consider(SPRING_ID, Math.hypot(px - SPRING.x, pz - SPRING.z) - SPRING.r, 0.7);
	consider(GATE_ID, Math.hypot(px - BARI.x, pz - BARI.z) - 0.3, 0.6);
	consider(RUIN_ID, toRect(px, pz, RUIN.x, RUIN.z, RUIN.w / 2, RUIN.d / 2), 0.5);
	return best;
}

/** The place a tap on the ground at (x, z) meant, or NONE. A tap a little off a bed still means it. */
export function targetAt(x: number, z: number): number {
	for (let i = 0; i < BEDS.length; i++) if (toRect(x, z, BEDS[i].x, BEDS[i].z, BED / 2, BED / 2) <= 0.3) return i;
	if (Math.hypot(x - SPRING.x, z - SPRING.z) <= SPRING.r + 0.6) return SPRING_ID;
	if (Math.hypot(x - BARI.x, z - BARI.z) <= 0.9) return GATE_ID;
	if (toRect(x, z, RUIN.x, RUIN.z, RUIN.w / 2, RUIN.d / 2) <= 0.4) return RUIN_ID;
	return NONE;
}

/** The point to walk toward to reach a place. */
export function aim(id: number, out: P = { x: 0, z: 0 }): P {
	const p = id === SPRING_ID ? SPRING : id === GATE_ID ? BARI : id === RUIN_ID ? RUIN : BEDS[id];
	out.x = p.x;
	out.z = p.z;
	return out;
}

const solidCircles = [
	{ x: SPRING.x, z: SPRING.z, r: SPRING.r + 0.3 },
	{ x: BARI.x, z: BARI.z, r: 0.45 },
	...GATE_POSTS.map((p) => ({ x: p.x, z: p.z, r: 0.3 }))
];

/** Push a walker out of anything solid (the spring, Bari, the gateposts, the walled bed) and keep him on the island. */
export function settle(p: P): P {
	for (const c of solidCircles) {
		const dx = p.x - c.x;
		const dz = p.z - c.z;
		const d = Math.hypot(dx, dz);
		if (d < c.r) {
			const k = d > 1e-6 ? c.r / d : 1;
			p.x = c.x + (d > 1e-6 ? dx * k : c.r);
			p.z = c.z + (d > 1e-6 ? dz * k : 0);
		}
	}
	// the walled bed: out by the nearest side
	const hw = RUIN.w / 2 + 0.3;
	const hd = RUIN.d / 2 + 0.3;
	const ox = hw - Math.abs(p.x - RUIN.x);
	const oz = hd - Math.abs(p.z - RUIN.z);
	if (ox > 0 && oz > 0) {
		if (ox < oz) p.x = RUIN.x + Math.sign(p.x - RUIN.x || 1) * hw;
		else p.z = RUIN.z + Math.sign(p.z - RUIN.z || 1) * hd;
	}
	const r = Math.hypot(p.x, p.z);
	if (r > SHORE) {
		p.x *= SHORE / r;
		p.z *= SHORE / r;
	}
	return p;
}

/** Named places to jump to: where to stand, and which way to face (yaw: 0 faces −z, north). */
export const PLACES: { id: string; at: P; yaw: number; en: string; ko: string }[] = [
	{ id: 'beds', at: { x: 0, z: 5.6 }, yaw: 0, en: 'The beds', ko: '꽃밭 이랑' },
	{ id: 'spring', at: { x: SPRING.x + SPRING.r + 0.75, z: SPRING.z }, yaw: Math.PI / 2, en: 'The spring', ko: '샘' },
	{ id: 'gate', at: { x: BARI.x - 1.3, z: BARI.z }, yaw: -Math.PI / 2, en: 'The gate', ko: '꽃밭 문' },
	{ id: 'ruin', at: { x: 1.5, z: RUIN.z + RUIN.d / 2 + 0.75 }, yaw: 0, en: 'The last row', ko: '끝 이랑' }
];
