import { describe, expect, it } from 'vitest';
import { PLANK, SOLID, STEP, TUNING, attach, flatGrid, jumpHeight, jumpLength, makeBody, makePlatform, setTile, stepBody, type Body, type Pad, type World } from './physics';

const pad = (o: Partial<Pad> = {}): Pad => ({ x: 0, jump: false, jumpHeld: false, down: false, ...o });

/** A body standing on a floor one tile thick, in a world `w` wide. */
function standing(w = 60, x = 30): { b: Body; world: World } {
	const world: World = { grid: flatGrid(w, 40, 1), platforms: [] };
	const b = makeBody(x, 1);
	for (let i = 0; i < 4; i++) stepBody(b, pad(), world);
	return { b, world };
}

/** Step `seconds` with a pad that may depend on the step number. */
function run(b: Body, world: World, seconds: number, at: (i: number) => Partial<Pad> = () => ({})): void {
	const n = Math.round(seconds / STEP);
	for (let i = 0; i < n; i++) stepBody(b, pad(at(i)), world);
}

describe('the run', () => {
	it('stands still on flat ground', () => {
		const { b, world } = standing();
		run(b, world, 0.5);
		expect(b.grounded).toBe(true);
		expect(b.y).toBe(1);
		expect(b.vx).toBe(0);
	});

	it('is at a run in a third of a second, and gathers to a sprint only if kept up', () => {
		const { b, world } = standing(200, 20);
		run(b, world, 0.3, () => ({ x: 1 }));
		expect(b.vx).toBeGreaterThanOrEqual(TUNING.run - 1e-6);
		expect(b.vx).toBeLessThan(TUNING.sprint - 0.5);
		run(b, world, 1.2, () => ({ x: 1 }));
		expect(b.vx).toBeCloseTo(TUNING.sprint, 5);
	});

	it('slides a little when the stick is let go, and not far', () => {
		const { b, world } = standing(200, 20);
		run(b, world, 2, () => ({ x: 1 }));
		const from = b.x;
		run(b, world, 1);
		expect(b.vx).toBe(0);
		expect(b.x - from).toBeGreaterThan(0.4);
		expect(b.x - from).toBeLessThan(1.6);
	});

	it('turns on the heel faster than it stops', () => {
		const { b, world } = standing(200, 100);
		run(b, world, 2, () => ({ x: 1 }));
		let steps = 0;
		while (b.vx > 0 && steps < 1000) {
			stepBody(b, pad({ x: -1 }), world);
			steps++;
		}
		expect(steps * STEP).toBeLessThan(TUNING.sprint / TUNING.decel);
		expect(b.face).toBe(-1);
	});

	it('stops at a wall, and the ends of the level are walls', () => {
		const { b, world } = standing(20, 3);
		setTile(world.grid, 8, 1, SOLID);
		setTile(world.grid, 8, 2, SOLID);
		run(b, world, 2, () => ({ x: 1 }));
		expect(b.x).toBeCloseTo(8 - b.hw, 3);
		run(b, world, 3, () => ({ x: -1 }));
		expect(b.x).toBeCloseTo(b.hw, 3);
	});
});

describe('the jump', () => {
	it('rises higher the longer the button is held', () => {
		// held for about a third of the rise: the rise is timed from the tuning, as a quicker body rises sooner
		const rise = TUNING.jump / TUNING.gravityUp;
		const tap = jumpHeight(0.02);
		const half = jumpHeight(rise * 0.36);
		const full = jumpHeight(1);
		expect(tap).toBeGreaterThan(0.6);
		expect(tap).toBeLessThan(1.4);
		expect(half).toBeGreaterThan(tap + 0.5);
		expect(full).toBeGreaterThan(half + 0.5);
		// the numbers the level is drawn to: a full jump clears three tiles and not four
		expect(full).toBeGreaterThan(3.15);
		expect(full).toBeLessThan(3.9);
	});

	it('carries five tiles at a run and six at a sprint, and not eight', () => {
		expect(jumpLength(TUNING.run)).toBeGreaterThan(5.2);
		expect(jumpLength(TUNING.sprint)).toBeGreaterThan(6.4);
		expect(jumpLength(TUNING.sprint)).toBeLessThan(8);
	});

	it('falls faster than it rises', () => {
		const { b, world } = standing();
		let up = 0;
		let down = 0;
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		for (let i = 0; i < 600 && !b.grounded; i++) {
			if (b.vy > 0) up++;
			else down++;
			stepBody(b, pad({ jumpHeld: true }), world);
		}
		expect(down).toBeLessThan(up);
	});

	it('still counts a moment after the ledge is gone (grace at the edge)', () => {
		const world: World = { grid: flatGrid(40, 40, 6), platforms: [] };
		// a cliff: the floor ends at column 20
		for (let cx = 20; cx < 40; cx++) for (let cy = 1; cy < 6; cy++) setTile(world.grid, cx, cy, 0);
		const b = makeBody(18, 6);
		run(b, world, 0.05);
		while (b.grounded) stepBody(b, pad({ x: 1 }), world);
		// off the edge, and falling: a press within the grace still jumps
		run(b, world, TUNING.coyote - 0.03, () => ({ x: 1 }));
		expect(b.grounded).toBe(false);
		stepBody(b, pad({ x: 1, jump: true, jumpHeld: true }), world);
		expect(b.jumped).toBe(true);
		expect(b.vy).toBeGreaterThan(10);
	});

	it('does not count once the grace is spent', () => {
		const world: World = { grid: flatGrid(40, 40, 6), platforms: [] };
		for (let cx = 20; cx < 40; cx++) for (let cy = 1; cy < 6; cy++) setTile(world.grid, cx, cy, 0);
		const b = makeBody(18, 6);
		run(b, world, 0.05);
		while (b.grounded) stepBody(b, pad({ x: 1 }), world);
		run(b, world, TUNING.coyote + 0.03, () => ({ x: 1 }));
		stepBody(b, pad({ x: 1, jump: true, jumpHeld: true }), world);
		expect(b.jumped).toBe(false);
		expect(b.vy).toBeLessThan(0);
	});

	it('keeps a press made just before landing and uses it on touching down', () => {
		const { b, world } = standing();
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let jumps = 1;
		let pressed = false;
		for (let i = 0; i < 400; i++) {
			// press again when a tenth of a second from the ground, on the way down
			const soon = !pressed && b.vy < 0 && b.y - 1 < 0.9;
			if (soon) pressed = true;
			stepBody(b, pad({ jump: soon, jumpHeld: true }), world);
			if (b.jumped) jumps++;
			if (jumps === 2) break;
		}
		expect(pressed).toBe(true);
		expect(jumps).toBe(2);
	});

	it('forgets a press made far too early', () => {
		const { b, world } = standing();
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let jumps = 1;
		for (let i = 0; i < 400; i++) {
			stepBody(b, pad({ jump: i === 5, jumpHeld: i < 30 }), world);
			if (b.jumped) jumps++;
		}
		expect(jumps).toBe(1);
		expect(b.grounded).toBe(true);
	});

	it('cannot be made twice in the air', () => {
		const { b, world } = standing();
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		run(b, world, 0.25, () => ({ jumpHeld: true }));
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		expect(b.jumped).toBe(false);
	});

	it('tells the landing and how hard it was', () => {
		const { b, world } = standing();
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let hit = 0;
		for (let i = 0; i < 400 && !hit; i++) {
			stepBody(b, pad({ jumpHeld: true }), world);
			hit = b.landed;
		}
		expect(hit).toBeGreaterThan(10);
		expect(b.y).toBe(1);
		stepBody(b, pad(), world);
		expect(b.landed).toBe(0);
	});
});

describe('tiles', () => {
	it('lands on a plank from above and rises through it from below', () => {
		const { b, world } = standing(40, 10);
		for (let cx = 8; cx <= 12; cx++) setTile(world.grid, cx, 3, PLANK);
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let passed = false;
		for (let i = 0; i < 400; i++) {
			stepBody(b, pad({ jumpHeld: true }), world);
			if (b.y > 4.1) passed = true;
			if (b.grounded) break;
		}
		expect(passed).toBe(true);
		expect(b.y).toBe(4);
		expect(b.grounded).toBe(true);
	});

	it('walks through a plank from the side', () => {
		const { b, world } = standing(40, 10);
		setTile(world.grid, 13, 1, PLANK);
		setTile(world.grid, 13, 2, PLANK);
		run(b, world, 1, () => ({ x: 1 }));
		expect(b.x).toBeGreaterThan(14);
	});

	it('drops through a plank on down and jump, and not through earth', () => {
		const { b, world } = standing(40, 10);
		for (let cx = 8; cx <= 12; cx++) setTile(world.grid, cx, 3, PLANK);
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		for (let i = 0; i < 400 && !(b.grounded && b.y === 4); i++) stepBody(b, pad({ jumpHeld: true }), world);
		expect(b.y).toBe(4);
		stepBody(b, pad({ down: true, jump: true, jumpHeld: true }), world);
		run(b, world, 0.6, () => ({ down: true }));
		expect(b.y).toBe(1);
		stepBody(b, pad({ down: true, jump: true, jumpHeld: true }), world);
		expect(b.jumped).toBe(true);
	});

	it('bumps its head on a ceiling and comes down', () => {
		const { b, world } = standing(40, 10);
		for (let cx = 6; cx <= 14; cx++) setTile(world.grid, cx, 4, SOLID);
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let bumped = false;
		for (let i = 0; i < 400 && !b.grounded; i++) {
			stepBody(b, pad({ jumpHeld: true }), world);
			if (b.bumped) bumped = true;
			expect(b.y + b.h).toBeLessThanOrEqual(4);
		}
		expect(bumped).toBe(true);
	});

	it('slides round a ceiling corner its head only clips', () => {
		const { b, world } = standing(40, 10);
		// the block's edge is 0.15 inside the body's right shoulder
		setTile(world.grid, 11, 3, SOLID);
		b.x = 11 - b.hw + 0.15;
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		let top = 0;
		for (let i = 0; i < 400 && !b.grounded; i++) {
			stepBody(b, pad({ jumpHeld: true }), world);
			top = Math.max(top, b.y);
		}
		expect(top).toBeGreaterThan(3.5);
	});

	it('steps onto a ledge its toes just fail to clear (grace at the corner)', () => {
		const { b, world } = standing(40, 10);
		for (let cx = 14; cx < 40; cx++) for (let cy = 1; cy <= 3; cy++) setTile(world.grid, cx, cy, SOLID);
		// thrown at the ledge so that the feet arrive a hand below its top
		b.x = 14 - b.hw - 0.05;
		b.y = 3.8;
		b.vx = 6;
		b.vy = -1;
		b.grounded = false;
		run(b, world, 0.4, () => ({ x: 1 }));
		expect(b.grounded).toBe(true);
		expect(b.y).toBe(4);
		expect(b.x).toBeGreaterThan(14);
	});

	it('does not step onto a ledge at its knees', () => {
		const { b, world } = standing(40, 10);
		for (let cx = 14; cx < 40; cx++) for (let cy = 1; cy <= 3; cy++) setTile(world.grid, cx, cy, SOLID);
		b.x = 14 - b.hw - 0.05;
		b.y = 3.4;
		b.vx = 6;
		b.vy = -1;
		b.grounded = false;
		run(b, world, 0.6, () => ({ x: 1 }));
		expect(b.y).toBe(1);
		expect(b.x).toBeLessThan(14);
	});

	it('falls out of the bottom where there is no floor', () => {
		const world: World = { grid: flatGrid(20, 20, 0), platforms: [] };
		const b = makeBody(10, 5);
		run(b, world, 2);
		expect(b.y).toBeLessThan(-10);
		expect(b.vy).toBeCloseTo(-TUNING.maxFall, 5);
	});
});

describe('platforms', () => {
	it('carries whoever stands on it, and gives its speed to a jump off it', () => {
		const world: World = { grid: flatGrid(60, 30, 0), platforms: [makePlatform(20, 5, 3)] };
		const p = world.platforms[0];
		const b = makeBody(20, 5.2);
		const move = (v: number) => {
			p.px = p.x;
			p.py = p.y;
			p.x += v * STEP;
		};
		for (let i = 0; i < 120; i++) {
			move(2);
			stepBody(b, pad(), world);
		}
		expect(b.grounded).toBe(true);
		expect(b.on).toBe(0);
		expect(b.y).toBe(5);
		// once it has its feet, it keeps its place on the raft
		const place = b.x - p.x;
		for (let i = 0; i < 120; i++) {
			move(2);
			stepBody(b, pad(), world);
		}
		expect(b.x - p.x).toBeCloseTo(place, 6);
		// a jump straight up comes down on the raft again
		move(2);
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		expect(b.cvx).toBeCloseTo(2, 5);
		for (let i = 0; i < 400 && !b.grounded; i++) {
			move(2);
			stepBody(b, pad({ jumpHeld: true }), world);
		}
		expect(b.on).toBe(0);
		expect(b.x - p.x).toBeCloseTo(place, 1);
	});

	it('rises with a lift and does not fall through one that drops away', () => {
		const world: World = { grid: flatGrid(60, 60, 0), platforms: [makePlatform(20, 5, 3)] };
		const p = world.platforms[0];
		const b = makeBody(20, 5.2);
		const move = (v: number) => {
			p.px = p.x;
			p.py = p.y;
			p.y += v * STEP;
		};
		for (let i = 0; i < 240; i++) {
			move(i < 60 ? 0 : 3);
			stepBody(b, pad(), world);
		}
		expect(b.on).toBe(0);
		expect(b.y).toBeCloseTo(p.y, 5);
		expect(p.y).toBeGreaterThan(9);
		let air = 0;
		for (let i = 0; i < 240; i++) {
			move(-3);
			stepBody(b, pad(), world);
			if (!b.grounded) air++;
		}
		expect(air).toBe(0);
		expect(b.y).toBeCloseTo(p.y, 5);
	});

	it('is passed through from below', () => {
		const world: World = { grid: flatGrid(60, 30, 1), platforms: [makePlatform(20, 3.2, 3)] };
		const b = makeBody(20, 1);
		run(b, world, 0.05);
		stepBody(b, pad({ jump: true, jumpHeld: true }), world);
		for (let i = 0; i < 400 && !b.grounded; i++) stepBody(b, pad({ jumpHeld: true }), world);
		expect(b.y).toBe(3.2);
		expect(b.on).toBe(0);
	});
});

describe('the cord on a hook', () => {
	/** Two cliffs with a gap between them and a hook over the middle. */
	function chasm(gap: number, hookUp: number): { world: World; edge: number; far: number; hook: [number, number] } {
		const world: World = { grid: flatGrid(80, 40, 0), platforms: [] };
		const edge = 30;
		const far = edge + gap;
		for (let cx = 0; cx < 80; cx++) if (cx < edge || cx >= far) for (let cy = 0; cy < 6; cy++) setTile(world.grid, cx, cy, SOLID);
		return { world, edge, far, hook: [edge + gap / 2, 6 + hookUp] };
	}

	it('cannot leap a gap that wide without it', () => {
		const { world, edge, far } = chasm(10, 7);
		const b = makeBody(edge - 12, 6);
		let jumped = false;
		for (let i = 0; i < 1200 && b.y > -5; i++) {
			const go = !jumped && b.x >= edge - b.hw - 0.2;
			if (go) jumped = true;
			stepBody(b, pad({ x: 1, jump: go, jumpHeld: true }), world);
			if (b.grounded && b.x > far) break;
		}
		expect(b.y).toBeLessThan(0);
	});

	it('swings across on it and lands on the far side', () => {
		const { world, edge, far, hook } = chasm(10, 7);
		const b = makeBody(edge - 12, 6);
		let jumped = false;
		let caught = false;
		let let_go = false;
		for (let i = 0; i < 2400 && b.y > -5; i++) {
			const go = !jumped && b.x >= edge - b.hw - 0.2;
			if (go) jumped = true;
			// throw the cord near the top of the leap
			if (jumped && !caught && b.air > 0.15 && b.vy < 3) {
				attach(b, hook[0], hook[1]);
				caught = true;
			}
			// leap off on the upswing past the hook
			const off = caught && !let_go && !!b.rope && b.x > hook[0] + 1.2 && b.vy > 0;
			if (off) let_go = true;
			stepBody(b, pad({ x: 1, jump: go || off, jumpHeld: true }), world);
			if (b.grounded && b.x > far) break;
		}
		expect(caught).toBe(true);
		expect(let_go).toBe(true);
		expect(b.grounded).toBe(true);
		expect(b.x).toBeGreaterThan(far);
		expect(b.y).toBe(6);
	});

	it('holds the body at the rope’s length and no further', () => {
		const { world, hook } = chasm(10, 7);
		const b = makeBody(hook[0] - 2, 9);
		b.vx = 5;
		attach(b, hook[0], hook[1]);
		const len = b.rope!.len;
		for (let i = 0; i < 600; i++) {
			stepBody(b, pad(), world);
			const d = Math.hypot(b.x - hook[0], b.y + b.grip - hook[1]);
			expect(d).toBeLessThanOrEqual(len + 1e-6);
		}
	});

	it('comes free when the feet find ground', () => {
		const world: World = { grid: flatGrid(60, 40, 2), platforms: [] };
		const b = makeBody(20, 4);
		b.grounded = false;
		attach(b, 21, 9);
		b.rope!.len = b.rope!.want = 7;
		run(b, world, 2);
		expect(b.rope).toBe(null);
		expect(b.grounded).toBe(true);
	});
});
