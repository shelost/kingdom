/**
 * A player made of rules, for checks: `?auto=1` hands Hallakgungi to it, and the tests run it with no
 * picture at all to see that the field's day can be finished, and how long it takes.
 */
import { FIVE, need, wanted, wantNext, type Field, type Seed } from './beds';
import { BEDS, GATE_ID, NONE, SPRING_ID, aim, front, settle, type P } from './layout';

/** The place to go next, and the seed to sow there if it wants sowing; NONE when there is nothing to do. */
export function plan(f: Field, at: P): { id: number; seed: Seed } {
	const seed = wanted(f)[0] ?? FIVE[Math.min(f.given, FIVE.length - 1)];
	const nearest = (ok: (i: number) => boolean): number => {
		let best = NONE;
		let bestD = Infinity;
		for (let i = 0; i < f.beds.length; i++) {
			if (!ok(i)) continue;
			const d = Math.hypot(BEDS[i].x - at.x, BEDS[i].z - at.z);
			if (d < bestD) {
				best = i;
				bestD = d;
			}
		}
		return best;
	};
	const next = wantNext(f);
	if (next && f.basket.includes(next)) return { id: GATE_ID, seed };
	const bloom = nearest((i) => need(f.beds[i]) === 'gather');
	if (bloom !== NONE) return { id: bloom, seed };
	const weedy = nearest((i) => need(f.beds[i]) === 'weed');
	if (weedy !== NONE) return { id: weedy, seed };
	const dry = nearest((i) => need(f.beds[i]) === 'water');
	if (dry !== NONE) return { id: f.jar > 0 ? dry : SPRING_ID, seed };
	if (wanted(f).length) {
		const open = nearest((i) => need(f.beds[i]) === 'sow');
		if (open !== NONE) return { id: open, seed };
		const wild = nearest((i) => need(f.beds[i]) === 'till');
		if (wild !== NONE) return { id: wild, seed };
	}
	if (f.jar < 3) return { id: SPRING_ID, seed };
	return { id: NONE, seed };
}

/** Metres a second the boy walks, and seconds a piece of work takes. */
export const SPEED = 3.4;
export const WORK = 0.55;

/**
 * Walk a step toward place `id`: true once it is the place before him. `face` is where he faces, and
 * is turned toward where he goes.
 */
export function walkTo(pos: P, face: P, id: number, dt: number, tmp: P = { x: 0, z: 0 }): boolean {
	if (front(pos.x, pos.z, face.x, face.z) === id) return true;
	const a = aim(id, tmp);
	const dx = a.x - pos.x;
	const dz = a.z - pos.z;
	const d = Math.hypot(dx, dz) || 1;
	face.x = dx / d;
	face.z = dz / d;
	if (front(pos.x, pos.z, face.x, face.z) === id) return true;
	const x0 = pos.x;
	const z0 = pos.z;
	pos.x += face.x * SPEED * dt;
	pos.z += face.z * SPEED * dt;
	settle(pos);
	// held up by something solid (the spring, a gatepost): step round it instead
	if (Math.hypot(pos.x - x0, pos.z - z0) < SPEED * dt * 0.3) {
		pos.x = x0 - face.z * SPEED * dt;
		pos.z = z0 + face.x * SPEED * dt;
		settle(pos);
	}
	return false;
}
