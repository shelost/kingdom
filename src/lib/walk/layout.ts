import { planSlot } from '../stage/data/wolseong-plan';
import type { Face, HallSpec } from './hall';
import { nearestOnPath, type P2 } from '../stage/build/geo';

/**
 * Every hall of the palace courts, as one list: where it stands, which way it faces, and its
 * timber frame. The walk builds from this and so does the stage diorama, so the two views show the
 * same buildings. Positions are metres on the survey grid; a hall's front is its south face before
 * it is turned.
 */

export type Placed = { name: string; x: number; z: number; yaw: number; spec: HallSpec };
export type Plot = { id: string; x: number; z: number; w: number; d: number; gate?: number };

const plot = (id: string) => {
	const { x, z, w, d } = planSlot(id);
	return { x, z, w, d };
};

/** The four palace courts, as they stand in 651. */
export const COURTS: Plot[] = [
	{ id: 'jowon', ...plot('jowon'), gate: 15.4 },
	{ id: 'inner', ...plot('naejeon'), gate: 4.2 },
	// Gangmujeon rises on this plot in 677; in 651 it holds a smaller office of scribes
	{ id: 'scribes', ...plot('gangmu'), w: 60, d: 44, gate: 4.2 },
	{ id: 'treasury', ...plot('store'), gate: 4.2 }
];
export const KITCHEN = { x: 286, z: -14, w: 38, d: 30 };
/** The stage's named office plots, and the plot where Sungnyejeon stands from 698. */
export const NAMED_OFFICES: Plot[] = ['office1', 'office2', 'sungnye'].map((id) => ({ id, ...plot(id), gate: 3.6 }));
export const POND = plot('ongmun');

/** The guard house just inside the west gate (palace.ts sets it down by the gate). */
export const GUARDHOUSE: HallSpec = { bays: [3.2, 3.2, 3.2], depth: [3, 3], colH: 3.1, base: 0.5, rank: 'plain', roof: 'hip', faces: { s: ['window', 'door', 'window'], n: 'wall', e: 'wall', w: 'wall' } };

export const gateSpec = (w: number, royal = false): HallSpec =>
	royal
		? { bays: [3.6, 4.6, 3.6], depth: [3, 3], colH: 4.4, base: 0.7, rank: 'royal', roof: 'hipgable', faces: { s: ['wall', 'door', 'wall'], n: 'open', e: 'wall', w: 'wall' }, steps: ['s', 'n'] }
		: { bays: [w], depth: [2.2], colH: 3, base: 0.2, rank: 'plain', roof: 'gable', faces: { s: 'door', n: 'open', e: 'wall', w: 'wall' }, steps: [] };

/** The halls of one walled office court; `i` varies the roof and whether a side building stands. */
export function officeHalls(c: Plot, i: number): Placed[] {
	const out: Placed[] = [
		{ name: `office-gate${i}`, x: c.x, z: c.z + c.d / 2, yaw: 0, spec: gateSpec(3.6) },
		{
			name: `office${i}`,
			x: c.x,
			z: c.z - c.d / 2 + 8,
			yaw: 0,
			spec: { bays: [3.2, 3.2, 3.6, 3.2, 3.2], depth: [3.2, 3.2], colH: 3.6, base: 0.7, rank: 'office', roof: i % 2 ? 'hip' : 'gable', chimi: i % 3 === 0, faces: { s: ['window', 'window', 'door', 'window', 'window'], n: 'wall', e: 'wall', w: 'wall' } }
		}
	];
	if (i % 2 === 0)
		out.push({
			name: `office-side${i}`,
			x: c.x + (i % 4 ? -13 : 13),
			z: c.z + 5,
			yaw: i % 4 ? Math.PI / 2 : -Math.PI / 2,
			spec: { bays: [3, 3, 3], depth: [3], colH: 3, base: 0.4, rank: 'plain', roof: 'gable', faces: { s: ['wall', 'door', 'wall'], n: 'wall', e: 'wall', w: 'wall' }, steps: [] }
		});
	return out;
}

function build(): Placed[] {
	const [jowon, inner, scribes, store] = COURTS;
	const win9: Face[] = ['window', 'window', 'window', 'door', 'door', 'door', 'window', 'window', 'window'];
	const scribeFaces: Face[] = Array.from({ length: 12 }, (_, i) => (i === 2 || i === 9 ? 'door' : 'window'));
	const out: Placed[] = [
		// Jowonjeon, the audience hall: gate, hall and two side halls
		{ name: 'jowon-gate', x: jowon.x, z: jowon.z + jowon.d / 2, yaw: 0, spec: gateSpec(0, true) },
		{
			name: 'jowonjeon',
			x: jowon.x,
			z: jowon.z - jowon.d / 2 + 26,
			yaw: 0,
			spec: {
				bays: [4.2, 4.2, 4.5, 4.5, 5.4, 4.5, 4.5, 4.2, 4.2],
				depth: [4, 5, 5, 4],
				colH: 6,
				base: 2,
				rank: 'royal',
				roof: 'hipgable',
				faces: { s: win9, n: ['wall', 'wall', 'wall', 'wall', 'door', 'wall', 'wall', 'wall', 'wall'], e: 'window', w: 'window' },
				steps: ['s', 'n']
			}
		},
		// the inner palace
		{ name: 'inner-gate', x: inner.x, z: inner.z + inner.d / 2, yaw: 0, spec: gateSpec(4.2) },
		{
			name: 'naejeon',
			x: inner.x,
			z: inner.z - inner.d / 2 + 14,
			yaw: 0,
			spec: { bays: [3.4, 3.4, 3.8, 3.8, 3.8, 3.4, 3.4], depth: [3, 3.6, 3], colH: 4.2, base: 1.2, rank: 'royal', roof: 'hipgable', faces: { s: ['window', 'window', 'door', 'door', 'door', 'window', 'window'], n: 'wall', e: 'window', w: 'window' } }
		},
		{ name: 'inner-side', x: inner.x + 28, z: inner.z + 8, yaw: -Math.PI / 2, spec: { bays: [3.2, 3.2, 3.2, 3.2], depth: [3, 3], colH: 3.4, base: 0.6, rank: 'office', roof: 'hip', faces: { s: ['window', 'door', 'door', 'window'], n: 'wall', e: 'wall', w: 'wall' } } },
		// the scribes' office: twelve bays by two, 28 m, after the excavated Building 3
		{ name: 'scribes-gate', x: scribes.x, z: scribes.z + scribes.d / 2, yaw: 0, spec: gateSpec(4.2) },
		{ name: 'scribes', x: scribes.x, z: scribes.z - scribes.d / 2 + 9.5, yaw: 0, spec: { bays: Array(12).fill(28 / 12), depth: [3.55, 3.55], colH: 3.5, base: 0.7, rank: 'office', roof: 'hip', chimi: true, faces: { s: scribeFaces, n: 'wall', e: 'wall', w: 'wall' } } },
		// the storehouse
		{ name: 'store-gate', x: store.x, z: store.z + store.d / 2, yaw: 0, spec: gateSpec(4.2) },
		{ name: 'storehouse', x: store.x, z: store.z - 5, yaw: 0, spec: { bays: [3.2, 3.2, 3.2], depth: [3.2, 3.2], colH: 3.3, base: 0.9, rank: 'plain', roof: 'gable', chimi: false, faces: { s: ['wall', 'door', 'wall'], n: 'wall', e: 'wall', w: 'wall' } } },
		// the kitchen, and the pavilion by the frog pond
		{ name: 'kitchen', x: KITCHEN.x - 6, z: KITCHEN.z - 6, yaw: 0, spec: { bays: [3.2, 3.2, 3.2], depth: [3, 3], colH: 3, base: 0.4, rank: 'plain', roof: 'gable', faces: { s: 'open', n: 'wall', e: 'wall', w: 'wall' }, steps: [] } },
		{ name: 'ongmun-pavilion', x: POND.x, z: POND.z - POND.d / 2 - 4, yaw: 0, spec: { bays: [2.8, 2.8, 2.8], depth: [2.6, 2.6], colH: 3, base: 0.6, rank: 'plain', roof: 'hip', faces: { s: 'open', n: 'wall', e: 'open', w: 'open' } } }
	];
	for (const sx of [-1, 1])
		out.push({
			name: `jowon-side${sx}`,
			x: jowon.x + sx * 43,
			z: jowon.z + 4,
			yaw: sx > 0 ? -Math.PI / 2 : Math.PI / 2,
			spec: { bays: [3.6, 3.6, 3.6, 3.6, 3.6], depth: [3.4, 3.4], colH: 4, base: 0.8, rank: 'office', roof: 'hip', chimi: true, faces: { s: ['window', 'door', 'window', 'door', 'window'], n: 'wall', e: 'wall', w: 'wall' } }
		});
	return out;
}

export const HALLS: Placed[] = build();
export const placed = (name: string): Placed => HALLS.find((h) => h.name === name)!;
/** The halls of a court, by the prefix their names share. */
export const hallsOf = (...names: string[]): Placed[] => names.map(placed);

/* ------------------------------------------------------------------ the open ground and its offices */

/**
 * The ball yard and the lesser office courts that line the main walk. Their places follow from the
 * walk's line and the rampart, so both views pass those in and get the same courts back.
 * `signed` is the distance inside the rampart's inner edge.
 */
export function grounds(main: P2[], signed: (x: number, z: number) => number): { yard: Plot; offices: Plot[] } {
	const taken: { x: number; z: number; w: number; d: number }[] = [...COURTS, KITCHEN, ...NAMED_OFFICES, POND];
	const clash = (x: number, z: number, w: number, d: number, pad: number) => taken.some((t) => Math.abs(x - t.x) < (w + t.w) / 2 + pad && Math.abs(z - t.z) < (d + t.d) / 2 + pad);
	const inside = (x: number, z: number, w: number, d: number, inset: number) =>
		[
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
			[0, -1],
			[0, 1]
		].every(([sx, sz]) => signed(x + (sx * w) / 2, z + (sz * d) / 2) > inset);

	let yard: Plot = { id: 'yard', x: -90, z: 60, w: 40, d: 26 };
	for (const off of [30, -30, 44, -44]) {
		const p = nearestOnPath(main, -90, 60).p;
		const c = { id: 'yard', x: p[0], z: p[1] + off, w: 40, d: 26 };
		if (inside(c.x, c.z, c.w, c.d, 12) && !clash(c.x, c.z, c.w, c.d, 6)) {
			yard = c;
			break;
		}
	}
	taken.push(yard);

	const offices: Plot[] = [...NAMED_OFFICES];
	for (let x = -360; x <= 230; x += 62) {
		const p = nearestOnPath(main, x, 0).p;
		for (const off of [34, -34]) {
			const c = { id: `office${offices.length}`, x: p[0], z: p[1] + off, w: 40, d: 30, gate: 3.6 };
			if (!inside(c.x, c.z, c.w, c.d, 10) || clash(c.x, c.z, c.w, c.d, 5)) continue;
			offices.push(c);
			taken.push(c);
		}
	}
	return { yard, offices };
}

/* ------------------------------------------------------------------ court walls */

export const WALL_H = 2.3;
/** A court wall in section, foot to coping: material, height, thickness, base height, overrun. */
export const wallSection = (h = WALL_H): { mat: 'courses' | 'plaster' | 'tile'; h: number; t: number; y: number; over: number }[] => [
	{ mat: 'courses', h: 0.7, t: 0.62, y: 0, over: 0 },
	{ mat: 'plaster', h: h - 0.7, t: 0.5, y: 0.7, over: 0 },
	{ mat: 'tile', h: 0.1, t: 0.95, y: h, over: 0.2 },
	{ mat: 'tile', h: 0.16, t: 0.34, y: h + 0.1, over: 0.2 }
];
/** The wall runs of a court: three whole sides and the south side either side of its gate. */
export function wallRuns(c: Plot): [P2, P2][] {
	const x0 = c.x - c.w / 2;
	const x1 = c.x + c.w / 2;
	const z0 = c.z - c.d / 2;
	const z1 = c.z + c.d / 2;
	const half = (c.gate ?? 4) / 2;
	return [
		[[x0, z0], [x1, z0]],
		[[x0, z0], [x0, z1]],
		[[x1, z0], [x1, z1]],
		[[x0, z1], [c.x - half, z1]],
		[[c.x + half, z1], [x1, z1]]
	];
}
