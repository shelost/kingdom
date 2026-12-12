import { byId, GROUP_ROSTERS, PROFILES, type Person } from '$lib/people';

/**
 * Who in a hall of figures belongs with whom, read from the wiki's own records: the named groups a
 * person is listed in (`groups`), and the kin written on each profile (`family`). The hall of dress
 * sorts by these; nothing is decided here that the wiki does not already say.
 */

/** A wiki group and those of its members who stand in the hall, in the roster's order. */
export type CastGroup = { id: string; en: string; ko: string; members: string[] };
/**
 * Kin among the hall's figures, by figure id: each one's parents, the married pairs, brothers and
 * sisters, and the looser ties a tree draws with a broken line. `fosters` is [younger, elder]: a
 * foster child, or a niece or nephew whose own parent does not stand in the hall. `steps` are
 * step-brothers and step-sisters. `far` is [descendant, ancestor]: a line of descent that is not a
 * father's or a mother's, a grandson or a king many generations on, drawn dotted.
 */
export type CastKin = {
	parents: Record<string, string[]>;
	spouses: [string, string][];
	siblings: [string, string][];
	fosters: [string, string][];
	steps: [string, string][];
	far: [string, string][];
	/** The figures that stand for a person in the wiki: only these have kin to read. */
	people: string[];
	born: Record<string, number>;
};

/** Hall figures that stand under another id than their wiki profile's. */
const WIKI: Record<string, string> = {
	momal: 'jesang',
	gunchogo: 'gyeonggeunchogo',
	soryu: 'dosuryu',
	gwanggeto: 'gwanggaeto',
	ulbul: 'micheon',
	heo: 'heohwangok',
	'xue-rengui': 'xuerengui',
	'lishiji-beast': 'lishiji',
	'wu-zetian': 'wuzetian',
	chunjiwang: 'heavenearthking',
	daebyul: 'daebyeol',
	sobyul: 'sobyeol',
	sumyung: 'sumyeongjangja',
	gusamsin: 'yongnyeo',
	hallakgungi: 'sara',
	'go-eulna': 'go_tamla',
	'yang-eulna': 'yang_tamla',
	'bu-eulna': 'bu_tamla'
};
const wikiOf = (id: string) => WIKI[id] ?? id;
const person = (id: string) => byId.get(wikiOf(id)) as Person | undefined;

const PARENT = /^(father|mother|adoptive (father|mother))\b/i;
const CHILD = /^((eldest|elder|second|third|youngest|younger|only|adopted|first)\s+)?(son|daughter)\b/i;
const SPOUSE = /^((first|second|third|chief|principal)\s+)?(wife|husband|spouse|consort|queen consort)\b/i;
const SIBLING = /^((elder|older|younger|twin|half-?)\s*)?(brother|sister|twin)\b/i;
const ELDER = /^(foster (father|mother)|step-?(father|mother)|uncle|aunt)\b/i;
const YOUNGER = /^(foster (son|daughter)|step-?(son|daughter)|niece|nephew)\b/i;
const STEP = /^step-?(brother|sister)\b/i;
/** A descendant who is not a son or daughter: a grandson, or one many generations on. */
const FAR_YOUNG = /^(descendant|distant descendant|(great-)*grand(son|daughter|child))\b/i;
/** The ancestor of such a one. */
const FAR_ELDER = /^(ancestor|forefather|distant ancestor|(great-)*grand(father|mother|parent))\b/i;

/** The wiki groups with two or more of these figures in them, largest first. */
export function castGroups(ids: string[]): CastGroup[] {
	const here = ids.filter((id) => person(id));
	const out: CastGroup[] = [];
	for (const g of PROFILES) {
		if (g.entity !== 'group') continue;
		const roster = GROUP_ROSTERS[g.id] ?? [];
		const members = here.filter((id) => person(id)!.groups?.includes(g.id));
		if (members.length < 2) continue;
		const rank = (id: string) => {
			const i = roster.indexOf(wikiOf(id));
			return i < 0 ? 1e6 + ids.indexOf(id) : i;
		};
		members.sort((a, b) => rank(a) - rank(b));
		out.push({ id: g.id, en: g.name, ko: g.korean ?? g.name, members });
	}
	return out.sort((a, b) => b.members.length - a.members.length);
}

/** Kin among these figures, from each one's `family` rows (a row on either of two people is enough). */
export function castKin(ids: string[]): CastKin {
	// a wiki person to the figure that stands for them
	const figure = new Map<string, string>();
	for (const id of ids) if (person(id) && !figure.has(wikiOf(id))) figure.set(wikiOf(id), id);
	const parents: Record<string, string[]> = {};
	const spouses: [string, string][] = [];
	const siblings: [string, string][] = [];
	const fosters: [string, string][] = [];
	const steps: [string, string][] = [];
	const far: [string, string][] = [];
	const born: Record<string, number> = {};
	const addParent = (child: string, parent: string) => {
		if (child === parent) return;
		const list = (parents[child] ??= []);
		if (!list.includes(parent) && list.length < 2 && !(parents[parent] ?? []).includes(child)) list.push(parent);
	};
	const pair = (list: [string, string][], a: string, b: string) => {
		if (a !== b && !list.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) list.push([a, b]);
	};
	const foster = (young: string, elder: string) => {
		if (young !== elder && !fosters.some(([y, e]) => y === young && e === elder)) fosters.push([young, elder]);
	};
	const farTie = (young: string, elder: string) => {
		if (young !== elder && !far.some(([y, e]) => y === young && e === elder)) far.push([young, elder]);
	};
	for (const [wiki, id] of figure) {
		const p = byId.get(wiki) as Person;
		if (p.born != null) born[id] = p.born;
		for (const row of p.family ?? []) {
			const other = figure.get(row.id);
			if (!other) continue;
			const role = row.role.trim();
			if (PARENT.test(role)) addParent(id, other);
			else if (CHILD.test(role)) addParent(other, id);
			else if (SPOUSE.test(role)) pair(spouses, id, other);
			else if (SIBLING.test(role)) pair(siblings, id, other);
			else if (ELDER.test(role)) foster(id, other);
			else if (YOUNGER.test(role)) foster(other, id);
			else if (STEP.test(role)) pair(steps, id, other);
			else if (FAR_ELDER.test(role)) farTie(id, other);
			else if (FAR_YOUNG.test(role)) farTie(other, id);
		}
	}
	return { parents, spouses, siblings, fosters: fosters.filter(([y, e]) => !(parents[y] ?? []).includes(e)), steps, far: far.filter(([y, e]) => !(parents[y] ?? []).includes(e)), people: [...figure.values()], born };
}
