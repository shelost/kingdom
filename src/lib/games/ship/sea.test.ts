import { describe, expect, it } from 'vitest';
import {
	EDGE,
	FOGS,
	HOME,
	HULL,
	HUNT,
	LINE,
	PLACES,
	ROUTES,
	SAIL,
	SHIP,
	SIGHT,
	START,
	WIND,
	clearDid,
	elev,
	fan,
	fogAt,
	inFan,
	jump,
	makeSea,
	pilot,
	polar,
	rangeFor,
	sees,
	speedFor,
	step,
	type Sea,
	type Stick
} from './sea';

const DT = 1 / 30;

/** Sail on with the stick held, `s` seconds. */
const run = (sea: Sea, stick: Stick, s: number): void => {
	for (let t = 0; t < s; t += DT) {
		clearDid(sea.did);
		step(sea, stick, DT);
	}
};

/** Every patrol sent far off, so a test can look at one thing alone. */
const clearSea = (sea: Sea): void => {
	sea.patrols.forEach((p, i) => {
		p.x = -1500 + i * 40;
		p.z = 1250;
		p.yaw = 0;
		p.state = 'beat';
		p.route = 1;
		p.speed = 0;
	});
	sea.phase = 'open';
};

describe('the sea', () => {
	it('lays every place, the start and the pilot’s line on open water', () => {
		for (const p of PLACES) {
			expect(elev(p.x, p.z), p.id).toBeLessThan(-SAIL.draft);
			expect(elev(p.arrive.x, p.arrive.z), `${p.id} arrive`).toBeLessThan(-SAIL.draft);
		}
		expect(elev(START.x, START.z)).toBeLessThan(-2);
		expect(elev(SHIP.x, SHIP.z)).toBeLessThan(-2);
		for (const w of LINE) expect(elev(w.x, w.z), `line ${w.x},${w.z}`).toBeLessThan(-SAIL.draft);
	});

	it('gives every patrol a beat of open water a warship can row', () => {
		ROUTES.forEach((r, ri) => {
			for (let i = 0; i < r.length; i++) {
				const a = r[i];
				const b = r[(i + 1) % r.length];
				const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 5);
				for (let k = 0; k <= n; k++) {
					const x = a.x + ((b.x - a.x) * k) / n;
					const z = a.z + ((b.z - a.z) * k) / n;
					expect(elev(x, z), `route ${ri} leg ${i} at ${Math.round(x)},${Math.round(z)}`).toBeLessThan(-HUNT.draft - 0.3);
				}
			}
		});
	});

	it('has the coast of Silla on the east and the harbour in its bay', () => {
		expect(elev(EDGE.x1 + 200, 150)).toBeGreaterThan(2);
		expect(elev(PLACES[HOME].x, PLACES[HOME].z)).toBeLessThan(-2);
	});
});

describe('sailing', () => {
	it('is fastest across the wind, slower before it and close to it, slowest head to wind, and never stops', () => {
		const beam = polar(WIND.to + Math.PI / 2);
		const run_ = polar(WIND.to);
		const close = polar(WIND.to + (Math.PI * 2) / 3);
		const head = polar(WIND.to + Math.PI);
		expect(beam).toBeCloseTo(1, 5);
		expect(run_).toBeLessThan(beam);
		expect(close).toBeLessThan(beam);
		expect(head).toBeLessThan(close);
		expect(head).toBeGreaterThan(0.3);
		expect(speedFor(WIND.to + Math.PI, 0)).toBeCloseTo(SAIL.oar, 5);
	});

	it('goes faster with more sail, and is seen farther', () => {
		expect(speedFor(Math.PI / 2, 1)).toBeGreaterThan(speedFor(Math.PI / 2, 0.3));
		expect(rangeFor(1)).toBe(SIGHT.full);
		expect(rangeFor(0)).toBe(SIGHT.bare);
	});

	it('lets the sail out with W and takes it in with S, and settles at the speed the wind gives', () => {
		const sea = makeSea();
		clearSea(sea);
		sea.boat.x = -1300;
		sea.boat.z = -100;
		run(sea, { steer: 0, sail: 1 }, 2);
		expect(sea.boat.sail).toBe(1);
		run(sea, { steer: 0, sail: 0 }, 12);
		expect(sea.boat.speed).toBeGreaterThan(speedFor(sea.boat.yaw, 1) * 0.97);
		run(sea, { steer: 0, sail: -1 }, 2);
		expect(sea.boat.sail).toBe(0);
	});

	it('turns right with the stick to the right', () => {
		const sea = makeSea();
		clearSea(sea);
		const yaw = sea.boat.yaw;
		run(sea, { steer: 1, sail: 0 }, 1);
		expect(sea.boat.yaw).toBeLessThan(yaw);
	});

	it('loses a plank to rock at speed, and nothing to a slow touch', () => {
		const sea = makeSea();
		clearSea(sea);
		const b = sea.boat;
		// due west of Dukmul's shore, heading east at full sail
		b.x = 300;
		b.z = -180;
		b.yaw = Math.PI / 2;
		b.sail = 1;
		b.speed = 11;
		let rock = false;
		for (let t = 0; t < 30 && !rock; t += DT) {
			clearDid(sea.did);
			step(sea, { steer: 0, sail: 0 }, DT);
			rock = sea.did.rock;
		}
		expect(rock).toBe(true);
		expect(b.planks).toBe(HULL.planks - 1);
		// slow onto the same shore: no plank
		b.grace = 0;
		b.sail = 0;
		b.speed = 1;
		run(sea, { steer: 0, sail: 0 }, 6);
		expect(b.planks).toBe(HULL.planks - 1);
	});
});

describe('sight', () => {
	it('sees the boat in the cone and not outside it', () => {
		const sea = makeSea();
		clearSea(sea);
		const p = sea.patrols[0];
		p.x = -1300;
		p.z = -200;
		p.yaw = Math.PI / 2;
		sea.boat.sail = 1;
		fan(sea, p);
		expect(inFan(p, -1000, -200)).toBe(true);
		expect(inFan(p, -1300, 100)).toBe(false);
		expect(inFan(p, -1300 + SIGHT.full + 30, -200)).toBe(false);
	});

	it('is cut short by an island', () => {
		const sea = makeSea();
		clearSea(sea);
		const p = sea.patrols[0];
		// west of the middle isle, looking east across it
		p.x = -520;
		p.z = -200;
		p.yaw = Math.PI / 2;
		sea.boat.sail = 1;
		fan(sea, p);
		expect(inFan(p, -50, -200)).toBe(false);
		// the same distance over open water to the south is seen
		p.z = 300;
		p.x = -1100;
		fan(sea, p);
		expect(inFan(p, -700, 300)).toBe(true);
	});

	it('is cut short by fog, and a boat in fog is hidden', () => {
		const sea = makeSea();
		clearSea(sea);
		const f = FOGS[0];
		const p = sea.patrols[0];
		p.x = f.x - f.r - 150;
		p.z = f.z;
		p.yaw = Math.PI / 2;
		sea.boat.sail = 1;
		fan(sea, p);
		sea.boat.x = f.x - f.r + 60;
		sea.boat.z = f.z;
		sea.boat.fog = fogAt(sea.boat.x, sea.boat.z);
		expect(sea.boat.fog).toBe(0);
		expect(sees(p, sea.boat)).toBe(false);
		// and a patrol inside the fog is blind past arm's length
		p.x = f.x;
		p.z = f.z;
		fan(sea, p);
		expect(inFan(p, f.x + SIGHT.blind + 30, f.z)).toBe(false);
		expect(inFan(p, f.x + SIGHT.blind - 10, f.z)).toBe(true);
	});

	it('turns a patrol to chase after a breath in its cone', () => {
		const sea = makeSea();
		clearSea(sea);
		const p = sea.patrols[0];
		p.x = -1300;
		p.z = -200;
		p.yaw = Math.PI / 2;
		p.route = 0;
		sea.boat.x = -1050;
		sea.boat.z = -200;
		sea.boat.yaw = Math.PI / 2;
		sea.boat.sail = 1;
		run(sea, { steer: 0, sail: 0 }, SIGHT.notice * 0.5);
		expect(p.state).toBe('beat');
		run(sea, { steer: 0, sail: 0 }, SIGHT.notice);
		expect(p.state).toBe('chase');
		expect(sea.hunted).toBe(true);
	});
});

describe('the hunt', () => {
	it('takes a plank with a ram, and sinks her after three', () => {
		const sea = makeSea();
		clearSea(sea);
		const b = sea.boat;
		const p = sea.patrols[0];
		for (let k = 0; k < HULL.planks; k++) {
			b.x = -1000;
			b.z = 0;
			b.speed = 0;
			b.sail = 0;
			b.grace = 0;
			p.x = b.x - HUNT.bow - 3;
			p.z = b.z;
			p.yaw = Math.PI / 2;
			p.speed = 8;
			p.state = 'chase';
			p.burst = 5;
			clearDid(sea.did);
			step(sea, { steer: 0, sail: 0 }, DT);
			expect(sea.did.ram).toBe(0);
		}
		expect(b.planks).toBe(0);
		expect(sea.result).toBe('sunk');
	});

	it('takes her with hooks when a hunter lies alongside', () => {
		const sea = makeSea();
		clearSea(sea);
		const b = sea.boat;
		const p = sea.patrols[0];
		b.x = -1000;
		b.z = 0;
		b.sail = 0;
		b.speed = 0;
		b.yaw = Math.PI / 2;
		p.x = -1000;
		p.z = 10;
		p.yaw = Math.PI / 2;
		p.speed = 0;
		p.state = 'chase';
		run(sea, { steer: 0, sail: 0 }, HUNT.hold + 0.5);
		expect(sea.result).toBe('taken');
	});

	it('crowds the great ship for the first minute, then spreads', () => {
		const sea = makeSea();
		expect(sea.patrols.filter((p) => p.state === 'crowd').length).toBe(3);
		let spread = false;
		for (let t = 0; t < HUNT.crowd + 1; t += DT) {
			clearDid(sea.did);
			step(sea, { steer: 0, sail: 0 }, DT);
			if (sea.did.spread) spread = true;
		}
		expect(spread).toBe(true);
		expect(sea.patrols.some((p) => p.state === 'crowd')).toBe(false);
	});

	it('lets a boat that casts off at once get clear of the crowd unseen', () => {
		const sea = makeSea();
		let seen = false;
		for (let t = 0; t < HUNT.crowd; t += DT) {
			clearDid(sea.did);
			step(sea, { steer: 0, sail: 0.4 }, DT);
			if (sea.seen) seen = true;
		}
		expect(seen).toBe(false);
	});
});

describe('jumps', () => {
	it('go only to places reached on this crossing, and never while a patrol has her in sight', () => {
		const sea = makeSea();
		clearSea(sea);
		const rock = PLACES.findIndex((p) => p.id === 'rock');
		expect(jump(sea, rock)).toBe('unknown');
		sea.reached[rock] = true;
		sea.seen = true;
		expect(jump(sea, rock)).toBe('seen');
		sea.seen = false;
		expect(jump(sea, rock)).toBe('ok');
		expect(sea.boat.x).toBe(PLACES[rock].arrive.x);
		expect(jump(sea, HOME)).toBe('unknown');
	});
});

describe('the crossing', () => {
	it('can be made: the pilot brings her home from the seeded start', () => {
		const sea = makeSea();
		const stick: Stick = { steer: 0, sail: 0 };
		let chases = 0;
		let t = 0;
		for (; t < 900 && sea.result === ''; t += DT) {
			clearDid(sea.did);
			pilot(sea, stick);
			step(sea, stick, DT);
			if (sea.did.spotted >= 0) chases++;
		}
		const b = sea.boat;
		const where = `at ${Math.round(b.x)},${Math.round(b.z)} after ${Math.round(t)} s, wp ${sea.wp}, planks ${b.planks}, chases ${chases}, result '${sea.result}'`;
		expect(sea.result, where).toBe('won');
		expect(t, where).toBeLessThan(600);
	});
});
