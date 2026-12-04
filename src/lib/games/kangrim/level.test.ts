import { describe, expect, it } from 'vitest';
import { L } from '../core/types';
import { PLANK, SOLID, tileAt } from './physics';
import { drawLevel, parseLevel, sectionOf, type LevelFile } from './level';
import { CAKES, HEARTS, IDLE, makeSim, stepSim, travelTo, type Input, type Sim } from './sim';
import { makePilot } from './pilot';
import samhan from './levels/samhan';

const guardian = (id: string) => ({ id, name: L(id, id), role: L('', ''), asks: L('', ''), thanks: L('', '') });

/** A small level for the rules: he walks east here, so the drawing reads the way he goes. */
const yard = (rows: string[], guardians: string[] = [], heading: 1 | -1 = 1): LevelFile => ({
	id: 'yard',
	stop: 'samhan',
	name: L('Yard', '마당'),
	backdrop: 'samhan',
	heading,
	guardians: guardians.map(guardian),
	ending: { title: L('Out', '나서다'), text: L('', '') },
	sections: [{ id: 'a', name: L('A', '가'), look: 'village', rows }]
});

const press = (o: Partial<Input>): Input => ({ ...IDLE, ...o });
const steps = (s: Sim, n: number, input: Input = IDLE) => {
	for (let i = 0; i < n; i++) stepSim(s, i === 0 ? input : { ...input, jump: false, cord: false, give: false });
};
const kinds = (s: Sim) => s.events.map((e) => e.kind);

describe('reading a level', () => {
	it('turns rows into ground, planks and water, row 0 at the bottom', () => {
		const l = parseLevel(yard(['S   =  E', '###~~###']));
		expect(l.w).toBe(8);
		expect(tileAt(l.grid, 0, 0)).toBe(SOLID);
		expect(tileAt(l.grid, 4, 1)).toBe(PLANK);
		expect(l.wet[3]).toBe(1);
		expect(l.start).toEqual({ x: 0.5, y: 1 });
		expect(l.gate).toEqual({ x: 7.5, y: 1 });
	});

	it('stands things on the first ground under their mark', () => {
		const l = parseLevel(yard(['  c     ', 'S      E', '########']));
		expect(l.checkpoints[0]).toMatchObject({ x: 2.5, y: 1 });
	});

	it('lists what is met in the order walked, whichever way he walks', () => {
		const east = parseLevel(yard(['S c  c E', '########']));
		const west = parseLevel(yard(['E c  c S', '########'], [], -1));
		expect(east.checkpoints.map((c) => c.x)).toEqual([2.5, 5.5]);
		expect(west.checkpoints.map((c) => c.x)).toEqual([5.5, 2.5]);
	});

	it('joins sections in the order walked: going west, the first is the easternmost', () => {
		const file = yard(['S ', '##'], [], -1);
		file.sections = [
			{ id: 'first', name: L('', ''), look: 'village', rows: ['  S', '###'] },
			{ id: 'second', name: L('', ''), look: 'pass', rows: ['E   ', '####'] }
		];
		const l = parseLevel(file);
		expect(l.w).toBe(7);
		expect(l.gate.x).toBe(0.5);
		expect(l.start.x).toBe(6.5);
		expect(sectionOf(l, 6)).toBe(0);
		expect(sectionOf(l, 1)).toBe(1);
	});

	it('gives each guardian its barrier and its lift', () => {
		const l = parseLevel(yard(['       l    ', '   B        ', 'S G B  L G E', '############'], ['door', 'lift']));
		expect(l.guardians[0].barrier).toHaveLength(2);
		expect(l.guardians[0].lift).toBeNull();
		expect(l.guardians[1].lift).toMatchObject({ x: 7.5 });
		expect(l.guardians[1].lift!.y1 - l.guardians[1].lift!.y0).toBe(2);
	});

	it('says where a drawing is wrong', () => {
		expect(() => parseLevel(yard(['S  E', '###']))).toThrow(/row 2 is 3 wide/);
		expect(() => parseLevel(yard(['S ? E', '#####']))).toThrow(/unknown mark/);
		expect(() => parseLevel(yard(['    E', '#####']))).toThrow(/0 starts/);
		expect(() => parseLevel(yard(['S r E', '#####']))).toThrow(/no water under it/);
		expect(() => parseLevel(yard(['S G E', '#####']))).toThrow(/1 guardians drawn, 0 named/);
	});
});

describe('the rules of the road', () => {
	it('takes road money by walking through it', () => {
		const s = makeSim(parseLevel(yard(['S ooo  E', '########'])));
		steps(s, 90, press({ x: 1 }));
		expect(s.coins).toBe(3);
	});

	it('a ghost touched costs a heart; a ghost lashed is bound and gone', () => {
		const rows = ['            ', 'S     g    E', '############'];
		const hit = makeSim(parseLevel(yard(rows)));
		for (let i = 0; i < 200 && hit.hearts === HEARTS; i++) stepSim(hit, press({ x: 1 }));
		expect(hit.hearts).toBe(HEARTS - 1);

		const bind = makeSim(parseLevel(yard(rows)));
		let lashed = false;
		for (let i = 0; i < 400; i++) {
			const ahead = bind.ghosts[0].state === 'drift' && Math.abs(bind.ghosts[0].x - bind.body.x) < 3;
			stepSim(bind, press({ x: 1, cord: ahead && !lashed }));
			lashed ||= ahead;
		}
		expect(bind.hearts).toBe(HEARTS);
		expect(bind.bound).toBe(1);
		expect(bind.ghosts[0].state).toBe('gone');
	});

	it('water costs a heart and sets him back at the last cairn', () => {
		const s = makeSim(parseLevel(yard(['S  c       E', '######~~~###', '######~~~###'])));
		for (let i = 0; i < 400 && s.phase === 'play'; i++) stepSim(s, press({ x: 1 }));
		expect(s.phase).toBe('fallen');
		expect(kinds(s)).toContain('splash');
		// the cairn mended nothing (he was whole), and the water took one
		expect(s.hearts).toBe(HEARTS - 1);
		steps(s, 130);
		expect(s.phase).toBe('play');
		expect(s.body.x).toBeCloseTo(3.5);
	});

	it('a cairn gives one heart back, once, on the hard road', () => {
		const s = makeSim(parseLevel(yard(['S    c   E', '##########'])), 'hard');
		s.hearts = 1;
		steps(s, 200, press({ x: 1 }));
		expect(s.hearts).toBe(2);
		expect(s.reached[0]).toBe(true);
	});

	it('out of hearts is the loss', () => {
		const s = makeSim(parseLevel(yard(['S          E', '####~~~~####', '####~~~~####'])));
		for (let i = 0; i < 4000 && s.phase !== 'lost'; i++) stepSim(s, press({ x: 1 }));
		expect(s.phase).toBe('lost');
		expect(s.hearts).toBe(0);
		// the water has him: nothing is left falling under the level
		expect(s.sunk).toBe(true);
		const y = s.body.y;
		steps(s, 400);
		expect(s.body.y).toBe(y);
	});

	it('a ghost keeps two tiles back from a drop, and drifts four tiles where there is room', () => {
		const l = parseLevel(yard(['S   g                E', '#######~~#############']));
		expect(l.ghosts[0].max).toBeCloseTo(4.5);
		const wide = parseLevel(yard(['S         g                E', '############################']));
		expect(wide.ghosts[0].min).toBeCloseTo(6.5);
		expect(wide.ghosts[0].max).toBeCloseTo(14.5);
	});

	it('a gift reaches from the shut gate itself, not only from beside its keeper', () => {
		const rows = ['       B    ', '       B    ', '       B    ', '       B    ', 'S G    B   E', '############'];
		const s = makeSim(parseLevel(yard(rows, ['door'])));
		steps(s, 600, press({ x: 1 }));
		// he stands against the gate, four tiles past the keeper
		expect(s.body.x).toBeGreaterThan(6);
		expect(s.body.x).toBeLessThan(7);
		expect(s.nearKeeper).toBe(0);
		stepSim(s, press({ give: true }));
		expect(s.cakes).toBe(CAKES - 1);
	});

	it('a fed guardian opens its barrier; an unfed one does not', () => {
		const rows = ['      B     ', '      B     ', '      B     ', '      B     ', 'S   G B    E', '############'];
		const shut = makeSim(parseLevel(yard(rows, ['door'])));
		steps(shut, 600, press({ x: 1 }));
		expect(shut.body.x).toBeLessThan(6);
		expect(shut.phase).toBe('play');

		const s = makeSim(parseLevel(yard(rows, ['door'])));
		for (let i = 0; i < 300 && s.nearKeeper < 0; i++) stepSim(s, press({ x: 1 }));
		expect(s.nearKeeper).toBe(0);
		stepSim(s, press({ give: true }));
		expect(s.cakes).toBe(CAKES - 1);
		steps(s, 200);
		expect(s.keepers[0].state).toBe('fed');
		for (let i = 0; i < 600 && s.phase === 'play'; i++) stepSim(s, press({ x: 1 }));
		expect(s.phase).toBe('won');
	});

	it('a fed guardian sends a lift that carries him up', () => {
		const rows = ['E   l       ', '####        ', '####        ', '####        ', '####L  G   S', '############'];
		const s = makeSim(parseLevel(yard(rows, ['lift'], -1)));
		for (let i = 0; i < 300 && s.nearKeeper < 0; i++) stepSim(s, press({ x: -1 }));
		stepSim(s, press({ give: true }));
		steps(s, 200);
		// he walks onto it and it rises under him
		for (let i = 0; i < 900 && s.body.y < 4.9; i++) stepSim(s, press({ x: -1 }));
		expect(s.body.y).toBeGreaterThan(4.9);
		steps(s, 120, press({ x: -1 }));
		expect(s.body.x).toBeLessThan(4);
		expect(s.body.grounded).toBe(true);
	});

	it('the road goes back only to cairns he has reached', () => {
		const s = makeSim(parseLevel(yard(['S   c     c   E', '###############'])));
		expect(travelTo(s, 1)).toBe(false);
		// on past the first cairn, and short of the second
		for (let i = 0; i < 600 && s.body.x < 7; i++) stepSim(s, press({ x: 1 }));
		expect(s.reached).toEqual([true, false]);
		steps(s, 40, press({ x: 1 }));
		expect(travelTo(s, 0)).toBe(true);
		expect(s.body.x).toBeCloseTo(4.5);
		expect(travelTo(s, -1)).toBe(true);
		expect(s.body.x).toBeCloseTo(0.5);
	});

	it('past the gate is the win', () => {
		const s = makeSim(parseLevel(yard(['S    E  ', '########'])));
		for (let i = 0; i < 400 && s.phase === 'play'; i++) stepSim(s, press({ x: 1 }));
		expect(s.phase).toBe('won');
	});
});

describe('The Three Hans', () => {
	const level = parseLevel(samhan);

	it('is drawn clean, with three guardians for three rice cakes', () => {
		expect(level.guardians).toHaveLength(CAKES);
		expect(level.guardians.map((g) => g.spec.id)).toEqual(['post', 'seonang', 'gate']);
		expect(level.guardians[0].barrier.length).toBeGreaterThan(0);
		expect(level.guardians[1].lift).not.toBeNull();
		expect(level.guardians[2].barrier.length).toBeGreaterThan(0);
		expect(level.checkpoints.length).toBeGreaterThanOrEqual(4);
		expect(level.hooks.length).toBeGreaterThanOrEqual(2);
		expect(level.rafts.length).toBeGreaterThanOrEqual(2);
		expect(level.droppers.length).toBeGreaterThanOrEqual(3);
		// he sets out in the east and the gate is in the west
		expect(level.start.x).toBeGreaterThan(level.gate.x);
	});

	it('cannot be finished by running and jumping alone', () => {
		const s = makeSim(level);
		for (let i = 0; i < 120 * 40 && s.phase === 'play'; i++) stepSim(s, press({ x: -1, jump: i % 50 === 0, jumpHeld: true }));
		expect(s.phase).not.toBe('won');
	});

	it('can be finished: a hand that looks ahead reaches the gate with every heart', () => {
		const s = makeSim(level);
		const pilot = makePilot();
		const log: string[] = [];
		let last = '';
		let n = 0;
		for (; n < 120 * 400 && s.phase !== 'won' && s.phase !== 'lost'; n++) {
			stepSim(s, pilot.next(s));
			s.events.length = 0;
			if (pilot.plan !== last) {
				last = pilot.plan;
				log.push(`${s.t.toFixed(1)}s x=${s.body.x.toFixed(1)} y=${s.body.y.toFixed(1)} ${last}`);
			}
			if (pilot.stuck > 45) break;
		}
		const where = `stopped at x=${s.body.x.toFixed(1)} y=${s.body.y.toFixed(1)} after ${s.t.toFixed(1)}s, phase ${s.phase}\n${log.slice(-14).join('\n')}\n${window(level, s)}`;
		expect(s.phase, where).toBe('won');
		expect(s.hearts).toBe(HEARTS);
		expect(s.cakes).toBe(0);
		// a minute and a half to two at a walk; a hand that never hesitates is quicker
		expect(s.t).toBeGreaterThan(28);
		expect(s.t).toBeLessThan(150);
	});
});

/** The stretch of map round him, for a failure message. */
function window(level: ReturnType<typeof parseLevel>, s: Sim): string {
	const x0 = Math.max(0, Math.floor(s.body.x) - 24);
	return drawLevel(level, s.body)
		.split('\n')
		.map((row) => row.slice(x0, x0 + 48))
		.join('\n');
}
