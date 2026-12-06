import { describe, expect, it } from 'vitest';
import { castGroups, castKin } from './hallKin';

describe('the hall reads kin and groups from the wiki', () => {
	const ids = ['jinpyung', 'sunduk', 'jinduk', 'chunmyung', 'yongsu', 'chunchu', 'munhee', 'yushin', 'jumong', 'geumwa', 'daeso', 'sosuno', 'biryu', 'onjo', 'chunjiwang', 'daebyul', 'sobyul', 'gesomun', 'namseng'];
	const kin = castKin(ids);

	it('finds parents from either side of a row', () => {
		expect(kin.parents.chunchu).toEqual(expect.arrayContaining(['yongsu', 'chunmyung']));
		expect(kin.parents.namseng).toEqual(['gesomun']);
		expect(kin.parents.biryu).toEqual(['sosuno']);
	});

	it('bridges a figure whose id is not its wiki id', () => {
		expect(kin.parents.daebyul).toEqual(['chunjiwang']);
		expect(kin.parents.sobyul).toEqual(['chunjiwang']);
	});

	it('keeps a foster tie and a niece apart from birth', () => {
		expect(kin.fosters).toEqual(expect.arrayContaining([['jumong', 'geumwa'], ['jinduk', 'jinpyung']]));
		expect(kin.parents.jumong ?? []).not.toContain('geumwa');
		expect(kin.steps.some(([a, b]) => [a, b].sort().join() === 'daeso,jumong')).toBe(true);
	});

	it('pairs the married once', () => {
		expect(kin.spouses.filter(([a, b]) => [a, b].sort().join() === 'chunchu,munhee')).toHaveLength(1);
	});

	it('offers only groups with two or more of the figures', () => {
		const groups = castGroups(ids);
		expect(groups.every((g) => g.members.length >= 2)).toBe(true);
		expect(groups.find((g) => g.id === 'threeunifiers')?.members).toEqual(expect.arrayContaining(['chunchu', 'yushin']));
	});
});
