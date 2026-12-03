import { CEIL, CENTRE, CLOUD, COURSE, EDGE, PLACES, STORMS, bridgeHit, clearOfDeck, crossing, stormAt, stormBeat } from './sky';

/**
 * How the chariot flies, and the rules of the Sun's Round. There is no three.js here: `game.ts`
 * draws what this decides, and `air.test.ts` flies it without a canvas.
 *
 * The chariot always moves forward. The stick asks for a lean and for a nose; springs carry the
 * car there, which is its weight; the lean is what turns it. Let go and it levels itself.
 *
 * A heading (`yaw`) of 0 looks along +z and a larger yaw turns toward +x, so with +y up the car's
 * right hand is -x at yaw 0, and a turn to the right makes the yaw smaller.
 */

/** What is solid under a point: rock or roof, or 0 over open sky. Decks are asked of `sky.ts`. */
export type Sky = { ground(x: number, z: number): number };

export const FLY = {
	/** Metres a second: at ease, with the dragons given their heads, and reined in. */
	cruise: 58,
	fast: 104,
	slow: 30,
	/** The steepest lean, climb and dive, in radians. */
	bank: 1.05,
	up: 0.8,
	down: 0.9,
	/** Radians a second of turn at full lean; reined in it turns tighter, and at a gallop wider. */
	turn: 0.95,
	tight: 1.55,
	wide: 0.72,
	/** Metres a second lost in a full climb, or won in a full dive. */
	grade: 14,
	/** The springs behind the lean and the nose: stiffness and damping. */
	bankK: 46,
	bankD: 11.5,
	noseK: 30,
	noseD: 9.4,
	/** The gallop: seconds a full meter lasts, seconds to fill it, the pause before it fills, and the least that will start one. */
	boostFor: 3.2,
	boostFill: 6,
	boostRest: 0.7,
	boostMin: 0.12,
	/** The roll: how long it takes, the rest after it, and the sidestep at its middle in metres a second. */
	rollFor: 0.62,
	rollRest: 0.85,
	rollSlip: 30,
	/** The ball round the car that may not pass through rock, roof or deck, and the air the team keeps under it. */
	body: 4.6,
	clear: 2.2,
	/** A lip this high is ridden over; anything higher is a wall, slid along and climbed at `rise` metres a second. */
	step: 3.4,
	rise: 34,
	/** How far above the top of the cloud the car rides at its lowest. */
	floor: 3
};

export const LIGHT = {
	full: 100,
	/** What each harm costs. */
	strike: 25,
	cloud: 14,
	wall: 8,
	brush: 3,
	/** Outside the round the light comes back, this much a second after `calm` seconds unharmed, and never falls below `least`. */
	mend: 9,
	calm: 1.6,
	least: 12,
	/** A ring of the round gives a little back. */
	ring: 3
};

export const BOLT = {
	speed: 320,
	reach: 430,
	/** Seconds between bolts, and how long the hole one burns stays open. */
	rest: 0.26,
	hole: 6,
	count: 8
};

/** The clock never holds more than this, so the round cannot be banked early and coasted. */
export const CLOCK_CAP = 40;

/** A ring counts if the car's middle passes within its radius and this much more. */
const GRACE = 0.15;

export type Stick = {
	/** -1 to 1; right is positive. */
	x: number;
	/** -1 to 1; nose up is positive. */
	y: number;
	boost: boolean;
	brake: boolean;
	/** The roll was asked for on this step. */
	roll: boolean;
	/** The bolt is held: one flies each time the hand is ready. */
	bolt: boolean;
};

export const makeStick = (): Stick => ({ x: 0, y: 0, boost: false, brake: false, roll: false, bolt: false });

export type Pose = { x: number; y: number; z: number; yaw: number };

/** A sun-bolt in flight. `end` says how the last one in this slot ended: 1 burned a thunderhead open, 2 struck rock, 3 spent. The game clears it once shown. */
export type Bolt = { live: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; left: number; end: 0 | 1 | 2 | 3 };

/** How the round ended: won, the time gone, or the light gone. */
export type Result = '' | 'won' | 'late' | 'dark';

/** What happened in the steps since it was last cleared, for the game to show and sound. Indexes are -1 when nothing did. */
export type Did = {
	/** The round began. */
	began: boolean;
	/** The round was begun and no ring of it taken before the time went: nothing is lost, it is simply not begun. */
	lapsed: boolean;
	/** A ring of the round was taken, and the seconds it gave. */
	ring: number;
	gave: number;
	/** The next ring's plane was crossed wide of the ring. */
	missed: boolean;
	/** A place was found. */
	place: number;
	/** A thunderhead struck the car; a roll shrugged a strike off; the car flew into a thunderhead; a bolt burned one open. */
	struck: number;
	shrugged: number;
	clouded: number;
	burned: number;
	/** Light lost to rock, roof or deck, and whether it was a wall. */
	scraped: number;
	walled: boolean;
	rolled: boolean;
	surged: boolean;
	fired: boolean;
	/** The cloud floor bore the car up. */
	skimmed: boolean;
	/** Past the edge of the sky, the team is turning for home. */
	turned: boolean;
};

const makeDid = (): Did => ({ began: false, lapsed: false, ring: -1, gave: 0, missed: false, place: -1, struck: -1, shrugged: -1, clouded: -1, burned: -1, scraped: 0, walled: false, rolled: false, surged: false, fired: false, skimmed: false, turned: false });

export function clearDid(d: Did): void {
	d.began = d.lapsed = d.missed = d.walled = d.rolled = d.surged = d.fired = d.skimmed = d.turned = false;
	d.ring = d.place = d.struck = d.shrugged = d.clouded = d.burned = -1;
	d.gave = d.scraped = 0;
}

export type Air = {
	x: number;
	y: number;
	z: number;
	yaw: number;
	/** Nose up is positive. */
	pitch: number;
	/** Right side down is positive. */
	bank: number;
	speed: number;
	bankV: number;
	pitchV: number;
	/** Radians a second, to the right. */
	turn: number;
	/** Metres a second to the right, from the roll. */
	slip: number;
	/** 0 when not rolling, else how far through the roll, up to 1; and which way. */
	roll: number;
	rollDir: number;
	rollCool: number;
	/** A roll shrugs off one strike. */
	shield: boolean;
	/** The gallop's meter, 0 to 1. */
	boost: number;
	boosting: boolean;
	braking: boolean;
	rest: number;
	/** Seconds left of the scrape now being counted, and what it has cost so far. */
	graze: number;
	grazed: number;
	light: number;
	/** Seconds since the last harm. */
	calm: number;
	/** The sky's own time: the thunderheads drift and strike by it. */
	clock: number;
	/** The round: whether it is on, the ring to take next, seconds left, seconds flown, and how it ended. */
	on: boolean;
	next: number;
	time: number;
	flown: number;
	result: Result;
	/** For each thunderhead: seconds its burned hole stays open, the strike already answered, and whether the car is in its body. */
	holes: number[];
	dealt: number[];
	inside: boolean[];
	/** For each place, whether it is found. */
	found: boolean[];
	bolts: Bolt[];
	boltRest: number;
	did: Did;
};

export function makeAir(at: Pose): Air {
	return {
		x: at.x,
		y: at.y,
		z: at.z,
		yaw: at.yaw,
		pitch: 0,
		bank: 0,
		speed: FLY.cruise,
		bankV: 0,
		pitchV: 0,
		turn: 0,
		slip: 0,
		roll: 0,
		rollDir: 1,
		rollCool: 0,
		shield: false,
		boost: 1,
		boosting: false,
		braking: false,
		rest: 0,
		graze: 0,
		grazed: 0,
		light: LIGHT.full,
		calm: 9,
		clock: 0,
		on: false,
		next: 0,
		time: 0,
		flown: 0,
		result: '',
		holes: STORMS.map(() => 0),
		dealt: STORMS.map(() => -1),
		inside: STORMS.map(() => false),
		found: PLACES.map((p) => !p.hoop),
		bolts: Array.from({ length: BOLT.count }, (): Bolt => ({ live: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, left: 0, end: 0 })),
		boltRest: 0,
		did: makeDid()
	};
}

/** Set the car down somewhere else, level and at ease: a jump on the chart, or the way home after a loss. */
export function setDown(a: Air, at: Pose): void {
	a.x = at.x;
	a.y = at.y;
	a.z = at.z;
	a.yaw = at.yaw;
	a.pitch = a.bank = a.bankV = a.pitchV = a.turn = a.slip = a.roll = a.rollCool = 0;
	a.shield = a.boosting = false;
	a.speed = FLY.cruise;
	for (const b of a.bolts) b.live = false;
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const TAU = Math.PI * 2;

/** The shortest way round from one heading to another. */
export function turnTo(from: number, to: number): number {
	let d = (to - from) % TAU;
	if (d > Math.PI) d -= TAU;
	else if (d < -Math.PI) d += TAU;
	return d;
}

/** The roll the car shows: its lean, and the turn of a roll on top of it. */
export function tilt(a: Air): number {
	if (a.roll <= 0) return a.bank;
	const k = a.roll * a.roll * (3 - 2 * a.roll);
	return a.bank + a.rollDir * TAU * k;
}

/** The way the car is pointing, as a unit vector. */
export function heading(a: Air, out: { x: number; y: number; z: number }): typeof out {
	const c = Math.cos(a.pitch);
	out.x = Math.sin(a.yaw) * c;
	out.y = Math.sin(a.pitch);
	out.z = Math.cos(a.yaw) * c;
	return out;
}

/** The round is on and its first ring has been taken: from here it can be lost. */
export const committed = (a: Air): boolean => a.on && a.next > 1;

function hurt(a: Air, cost: number): void {
	// the light can only go out in a round that has truly been taken up
	a.light = Math.max(committed(a) ? 0 : LIGHT.least, a.light - cost);
	a.calm = 0;
}

/** Rock, roof or deck was touched: it costs a little light, once for one scrape and not on every step of it. */
function brush(a: Air, cost: number): void {
	// a harder knock inside the same scrape costs the difference
	const more = a.graze > 0 ? cost - a.grazed : cost;
	if (more <= 0) return;
	if (a.graze <= 0) a.graze = 0.9;
	a.grazed = Math.max(a.grazed, cost);
	hurt(a, more);
	a.did.scraped += more;
}

/** How far ahead the team looks for rock, in seconds of flight. */
const AHEAD = [0.25, 0.55, 0.9, 1.35];

/** One step of flight: the reins, the springs, the move, and whatever the car met. */
export function fly(a: Air, s: Stick, dt: number, sky: Sky): void {
	let sx = clamp(s.x, -1, 1);
	const sy = clamp(s.y, -1, 1);

	// past the edge of the sky the team turns for home, more firmly the farther out it is
	const ex = a.x - CENTRE.x;
	const ez = a.z - CENTRE.z;
	const out = Math.hypot(ex, ez) - EDGE;
	if (out > 0) {
		const off = turnTo(a.yaw, Math.atan2(-ex, -ez));
		// a growing yaw is a turn to the left
		sx = lerp(sx, clamp(-off * 1.6, -1, 1), Math.min(1, out / 240));
		a.did.turned = true;
	}

	// pace: given their heads, reined in, or at ease
	a.braking = s.brake;
	const gallop = s.boost && !s.brake && (a.boosting ? a.boost > 0 : a.boost >= FLY.boostMin);
	if (gallop && !a.boosting) a.did.surged = true;
	a.boosting = gallop;
	if (gallop) {
		a.boost = Math.max(0, a.boost - dt / FLY.boostFor);
		a.rest = 0;
	} else {
		// it fills only once the gallop is let go, so a held hand does not sputter
		a.rest = s.boost && !s.brake ? 0 : a.rest + dt;
		if (a.rest > FLY.boostRest) a.boost = Math.min(1, a.boost + dt / FLY.boostFill);
	}
	const want = (a.boosting ? FLY.fast : a.braking ? FLY.slow : FLY.cruise) - Math.sin(a.pitch) * FLY.grade;
	const rate = want > a.speed ? (a.boosting ? 2.4 : 1) : a.braking ? 2.6 : 0.8;
	a.speed += (want - a.speed) * Math.min(1, rate * dt);

	// what the reins ask of the lean and the nose
	const lean = sx * FLY.bank;
	let nose = sy > 0 ? sy * FLY.up : sy * FLY.down;

	// the top of the sky and the cloud floor both bend the nose back
	const top = CEIL - a.y;
	if (top < 90) nose = Math.min(nose, lerp(-0.2, FLY.up, clamp(top / 90, 0, 1)));
	const deep = a.y - (CLOUD + FLY.floor);
	if (deep < 18) nose = Math.max(nose, lerp(0.28, -FLY.down, clamp(deep / 18, 0, 1)));

	// the team will not fly into rock it can climb over, nor into a deck it can pass
	const cp = Math.cos(a.pitch);
	const sn = Math.sin(a.yaw);
	const cs = Math.cos(a.yaw);
	const vy = Math.sin(a.pitch);
	let over = -9;
	for (let i = 0; i < AHEAD.length; i++) {
		const d = a.speed * AHEAD[i];
		const ax = a.x + sn * cp * d;
		const az = a.z + cs * cp * d;
		const g = sky.ground(ax, az);
		if (g > 0) {
			// the nose takes a moment to answer, so the climb is reckoned over a shorter run than is left
			const need = Math.atan2(g + FLY.body + FLY.clear - a.y, Math.max(6, cp * d - a.speed * 0.2));
			if (need > over) over = need;
		}
		if (i < 2) {
			const deck = bridgeHit(ax, a.y + vy * d, az, FLY.body + 1.5);
			if (deck) nose = deck.dir > 0 ? Math.max(nose, 0.3) : Math.min(nose, -0.3);
		}
	}
	if (over > nose) nose = Math.min(over, FLY.up * 1.15);

	// the springs: this is the car's weight
	a.bankV += ((lean - a.bank) * FLY.bankK - a.bankV * FLY.bankD) * dt;
	a.bank += a.bankV * dt;
	a.pitchV += ((nose - a.pitch) * FLY.noseK - a.pitchV * FLY.noseD) * dt;
	a.pitch = clamp(a.pitch + a.pitchV * dt, -FLY.down, FLY.up * 1.15);

	// the lean turns it, with a little straight from the reins so a light touch answers at once
	a.turn = FLY.turn * (a.braking ? FLY.tight : a.boosting ? FLY.wide : 1) * (0.72 * (a.bank / FLY.bank) + 0.28 * sx);
	a.yaw -= a.turn * dt;

	// the roll: once round, with a step to the side, and one strike shrugged off
	if (a.rollCool > 0) a.rollCool -= dt;
	if (s.roll && a.roll === 0 && a.rollCool <= 0) {
		a.roll = 1e-6;
		a.rollDir = sx > 0.2 ? 1 : sx < -0.2 ? -1 : a.bank >= 0 ? 1 : -1;
		a.shield = true;
		a.did.rolled = true;
	}
	a.slip = 0;
	if (a.roll > 0) {
		a.roll += dt / FLY.rollFor;
		if (a.roll >= 1) {
			a.roll = 0;
			a.shield = false;
			a.rollCool = FLY.rollRest;
		} else a.slip = Math.sin(Math.PI * a.roll) * FLY.rollSlip * a.rollDir;
	}

	// the move. The right hand is (-cos yaw, sin yaw) on the plan
	const px = a.x;
	const py = a.y;
	const pz = a.z;
	const c2 = Math.cos(a.pitch);
	const s2 = Math.sin(a.yaw);
	const k2 = Math.cos(a.yaw);
	a.x += (s2 * c2 * a.speed - k2 * a.slip) * dt;
	a.y += Math.sin(a.pitch) * a.speed * dt;
	a.z += (k2 * c2 * a.speed + s2 * a.slip) * dt;

	// the top of the sky, and the cloud that bears the car up like a floor
	if (a.y > CEIL) {
		a.y = CEIL;
		if (a.pitchV > 0) a.pitchV = 0;
	}
	const floor = CLOUD + FLY.floor;
	if (a.y < floor) {
		a.y = floor;
		if (a.pitch < 0) a.pitch = Math.min(0, a.pitch + 4 * dt);
		if (a.pitchV < 0) a.pitchV = 0;
		a.did.skimmed = true;
	}

	if (a.graze > 0) {
		a.graze -= dt;
		if (a.graze <= 0) a.grazed = 0;
	}

	// a deck: the car goes over it or under it, whichever side it is on
	const deck = bridgeHit(a.x, a.y, a.z, FLY.body);
	if (deck) {
		const dir = deck.dir;
		a.y += clamp(clearOfDeck(deck, FLY.body) - a.y, -70 * dt, 70 * dt);
		if (dir > 0 ? a.pitch < 0.05 : a.pitch > -0.05) {
			a.pitch = lerp(a.pitch, dir * 0.12, Math.min(1, 8 * dt));
			a.pitchV = 0;
		}
		brush(a, LIGHT.brush);
	}

	// rock and roof
	const g = sky.ground(a.x, a.z);
	const sink = g + FLY.body - a.y;
	if (g > 0 && sink > 0) {
		if (sink <= FLY.step) {
			// a lip or a low roof: the car rides up onto it
			a.y += Math.min(sink, 60 * dt);
			if (a.pitch < 0) a.pitch = Math.min(0, a.pitch + 5 * dt);
			if (a.pitchV < 0) a.pitchV = 0;
			if (sink > 1.4) brush(a, LIGHT.brush);
		} else {
			// a wall: give back the part of the move that went into it, slide along it, and rise
			const e = 5;
			let nx = sky.ground(a.x + e, a.z) - sky.ground(a.x - e, a.z);
			let nz = sky.ground(a.x, a.z + e) - sky.ground(a.x, a.z - e);
			const nl = Math.hypot(nx, nz);
			if (nl < 0.5) {
				nx = s2;
				nz = k2;
			} else {
				nx /= nl;
				nz /= nl;
			}
			const into = (a.x - px) * nx + (a.z - pz) * nz;
			if (into > 0) {
				a.x -= nx * into;
				a.z -= nz * into;
			}
			if (sky.ground(a.x, a.z) + FLY.body - a.y > FLY.step) {
				a.x = px;
				a.z = pz;
			}
			a.y = Math.max(a.y, py) + FLY.rise * dt;
			if (a.pitch < 0.3) a.pitch = lerp(a.pitch, 0.3, Math.min(1, 6 * dt));
			if (a.pitchV < 0) a.pitchV = 0;
			// swing the heading along the wall, the way it was already leaning
			const along = -s2 * nz + k2 * nx;
			a.yaw += turnTo(a.yaw, along >= 0 ? Math.atan2(-nz, nx) : Math.atan2(nz, -nx)) * Math.min(1, 4.5 * dt);
			a.speed = Math.max(FLY.slow, a.speed - 70 * dt);
			brush(a, LIGHT.wall);
			a.did.walled = true;
		}
	}
}

/** Loose a sun-bolt from the car, if the hand is ready. */
export function fire(a: Air): boolean {
	if (a.boltRest > 0) return false;
	for (const b of a.bolts) {
		if (b.live) continue;
		const c = Math.cos(a.pitch);
		const fx = Math.sin(a.yaw) * c;
		const fy = Math.sin(a.pitch);
		const fz = Math.cos(a.yaw) * c;
		b.live = true;
		b.end = 0;
		b.x = a.x + fx * 7;
		b.y = a.y + fy * 7 + 1.5;
		b.z = a.z + fz * 7;
		const v = BOLT.speed + a.speed;
		b.vx = fx * v;
		b.vy = fy * v;
		b.vz = fz * v;
		b.left = BOLT.reach;
		a.boltRest = BOLT.rest;
		a.did.fired = true;
		return true;
	}
	return false;
}

const P = { x: 0, y: 0, z: 0 };
const B = { charge: 0, strike: false, id: 0 };

/**
 * One step of everything that is not flight: the bolts, the thunderheads, the light, the places,
 * and the round. `px, py, pz` is where the car was before this step's move.
 */
export function tend(a: Air, dt: number, px: number, py: number, pz: number, sky: Sky): void {
	a.clock += dt;
	a.calm += dt;
	for (let i = 0; i < STORMS.length; i++) if (a.holes[i] > 0) a.holes[i] = Math.max(0, a.holes[i] - dt);

	// bolts: straight on until they burn a thunderhead open, strike rock, or are spent
	if (a.boltRest > 0) a.boltRest -= dt;
	for (const b of a.bolts) {
		if (!b.live) continue;
		b.x += b.vx * dt;
		b.y += b.vy * dt;
		b.z += b.vz * dt;
		b.left -= Math.hypot(b.vx, b.vy, b.vz) * dt;
		for (let i = 0; i < STORMS.length; i++) {
			const s = STORMS[i];
			stormAt(s, a.clock, P);
			const dx = b.x - P.x;
			const dy = b.y - P.y;
			const dz = b.z - P.z;
			if (dx * dx + dy * dy + dz * dz > s.r * s.r) continue;
			if (a.holes[i] <= 0) a.did.burned = i;
			a.holes[i] = BOLT.hole;
			b.live = false;
			b.end = 1;
			break;
		}
		if (!b.live) continue;
		if (b.y < sky.ground(b.x, b.z) || b.y < CLOUD) {
			b.live = false;
			b.end = 2;
		} else if (b.left <= 0) {
			b.live = false;
			b.end = 3;
		}
	}

	// thunderheads: the body costs light on the way in, and the strike costs more on the beat
	for (let i = 0; i < STORMS.length; i++) {
		if (a.holes[i] > 0) {
			a.inside[i] = false;
			continue;
		}
		const s = STORMS[i];
		stormAt(s, a.clock, P);
		const d = Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z);
		const within = d < s.r;
		if (within && !a.inside[i]) {
			hurt(a, LIGHT.cloud);
			a.did.clouded = i;
		}
		a.inside[i] = within;
		stormBeat(s, a.clock, B);
		if (B.strike && a.dealt[i] !== B.id && d < s.reach) {
			a.dealt[i] = B.id;
			if (a.shield) {
				a.shield = false;
				a.did.shrugged = i;
			} else {
				hurt(a, LIGHT.strike);
				a.did.struck = i;
			}
		}
	}

	// outside the round the light mends itself
	if (!a.on && a.calm > LIGHT.calm && a.light < LIGHT.full) a.light = Math.min(LIGHT.full, a.light + LIGHT.mend * dt);

	// places: fly through the ring of light over one, either way, and it is found
	for (let i = 0; i < PLACES.length; i++) {
		if (a.found[i]) continue;
		const h = PLACES[i].hoop;
		if (!h) continue;
		const d = crossing(h, px, py, pz, a.x, a.y, a.z);
		if (d >= 0 && d <= h.r * (1 + GRACE)) {
			a.found[i] = true;
			a.did.place = i;
		}
	}

	// the round: it begins at the gold ring, each ring in turn puts time on the clock, and it ends at the gold ring again
	if (a.result !== '') return;
	const rings = COURSE.rings;
	if (!a.on) {
		const d = crossing(rings[0], px, py, pz, a.x, a.y, a.z);
		if (d >= 0 && d <= rings[0].r * (1 + GRACE)) {
			a.on = true;
			a.next = 1;
			a.time = COURSE.bonus[0];
			a.flown = 0;
			a.did.began = true;
			a.did.ring = 0;
			a.did.gave = COURSE.bonus[0];
		}
		return;
	}
	a.time -= dt;
	a.flown += dt;
	const r = rings[a.next];
	const d = crossing(r, px, py, pz, a.x, a.y, a.z);
	if (d >= 0 && d <= r.r * (1 + GRACE)) {
		a.time = Math.min(CLOCK_CAP, a.time + COURSE.bonus[a.next]);
		a.light = Math.min(LIGHT.full, a.light + LIGHT.ring);
		a.did.ring = a.next;
		a.did.gave = COURSE.bonus[a.next];
		a.next++;
		if (a.next >= rings.length) {
			a.on = false;
			a.result = 'won';
			return;
		}
	} else if (d >= 0 && d <= r.r * 3.2) a.did.missed = true;
	if (a.light <= 0) {
		a.on = false;
		a.result = 'dark';
	} else if (a.time <= 0) {
		a.time = 0;
		a.on = false;
		if (a.next > 1) a.result = 'late';
		else {
			// the gold ring was passed and nothing more: a round nobody took up is not a round lost
			a.next = 0;
			a.did.lapsed = true;
		}
	}
}

/** One frame: flight and the rest, in two steps when the frame was a long one. */
export function step(a: Air, s: Stick, dt: number, sky: Sky): void {
	const n = dt > 0.03 ? 2 : 1;
	const h = dt / n;
	for (let i = 0; i < n; i++) {
		const px = a.x;
		const py = a.y;
		const pz = a.z;
		fly(a, s, h, sky);
		if (s.bolt) fire(a);
		tend(a, h, px, py, pz, sky);
	}
}

/**
 * A hand on the reins that flies the round by itself: it comes at each ring square, burns open a
 * thunderhead that stands in its way, and rolls when one is about to strike. The tests use it to
 * show that the round can be flown in time; it flies with the same stick a player has.
 */
export function pilot(a: Air, out: Stick, gallop = false): Stick {
	out.boost = out.brake = out.roll = out.bolt = false;
	const rings = COURSE.rings;
	const i = a.on ? a.next : 0;
	const r = rings[i];
	const before = rings[i > 0 ? i - 1 : rings.length - 2];
	let nx = r.nx;
	let nz = r.nz;
	if ((r.x - before.x) * nx + (r.z - before.z) * nz < 0) {
		nx = -nx;
		nz = -nz;
	}
	// how far short of the ring's plane the car is, along the way through it
	const short = (r.x - a.x) * nx + (r.z - a.z) * nz;
	// far off, aim short of the ring so as to come through it square; close, aim through it; past it, come round again
	const lead = short > 26 ? -Math.min(short * 0.45, 64) : short > 0 ? 30 : -110;
	let tx = r.x + nx * lead;
	let ty = r.y;
	let tz = r.z + nz * lead;
	const dist = Math.hypot(r.x - a.x, r.z - a.z);

	let burn = false;
	for (let k = 0; k < STORMS.length; k++) {
		if (a.holes[k] > 1.2) continue;
		const s = STORMS[k];
		stormAt(s, a.clock, P);
		const sx = P.x - a.x;
		const sy = P.y - a.y;
		const sz = P.z - a.z;
		const sd = Math.hypot(sx, sy, sz);
		stormBeat(s, a.clock, B);
		if (sd < s.reach + 16 && B.charge > 0.7) out.roll = true;
		if (sd > 300) continue;
		// does it stand between the car and where it is going?
		const ux = tx - a.x;
		const uy = ty - a.y;
		const uz = tz - a.z;
		const ul = Math.hypot(ux, uy, uz) || 1;
		const t = clamp((sx * ux + sy * uy + sz * uz) / ul, 0, ul);
		if (t <= 0) continue;
		const wide = Math.hypot(sx - (ux / ul) * t, sy - (uy / ul) * t, sz - (uz / ul) * t);
		if (wide < s.r + 12) {
			tx = P.x;
			ty = P.y;
			tz = P.z;
			burn = true;
		}
	}

	const off = turnTo(a.yaw, Math.atan2(tx - a.x, tz - a.z));
	const climb = Math.atan2(ty - a.y, Math.hypot(tx - a.x, tz - a.z));
	out.x = clamp(-off * 2.4, -1, 1);
	out.y = clamp(climb / (climb > 0 ? FLY.up : FLY.down), -1, 1);
	out.brake = Math.abs(off) > 1 && dist < 240;
	out.bolt = burn && Math.abs(off) < 0.12 && Math.abs(climb - a.pitch) < 0.14;
	out.boost = gallop && !out.brake && Math.abs(off) < 0.2;
	return out;
}
