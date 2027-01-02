/**
 * Everything the world holds about one entry, gathered as text: for the guide, the picture tools and
 * whoever is about to write or draw it. The entry's own file has the facts and the hand-kept rules;
 * this adds what only the other files know (who links to it, which episodes name it).
 *
 *   openNotes().noteOf(id)   what it is, its dates, its links, where it is in the story, its rules
 *   rulesOf(id)              weapon, grip, steed, armour, dress, marks: how to draw and fight them
 *   openNotes(true).graph()  every link between entries, for /wiki/graph (`scripts/wiki-notes.mjs`)
 *
 * Nothing here is written to disk: read one with `node scripts/wiki-notes.mjs <id>`.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import WORLD_BEHIND from '$world/wiki/behind';
import BLADES from '$world/wiki/by/blades';
import HUES from '$world/wiki/by/hue';
import KIT from '$world/look/canon';
import MAP_DRAWING from '$world/map/drawing';
import PLACE_RECORDS from '$world/map/places';
import WIKI_DRAWING from '$world/wiki/drawing';
import { PROFILES, byId, colorOf, nameOf } from '$lib/people';
import { chapters } from '$lib/story';
import { STORY_FACTS as FACTS } from '$lib/storyFacts';
import { episodeCount, kindOf, lifespanOf, linkSegments } from '$lib/wiki';
import { canonOf } from '../../../ovid/canon';

const CANON = canonOf(KIT ?? {}, { pages: WIKI_DRAWING, places: MAP_DRAWING }, PROFILES, PLACE_RECORDS ?? []);
const BEHIND: Record<string, Record<string, string>> = WORLD_BEHIND ?? {};
/** Every sword on its own. A page that gathers several blades lists each under its settings. */
const SWORDS: any[] = PROFILES.filter((p) => p.entity === 'sword').flatMap((p) => BLADES?.[p.id] ?? [p]);

/** The hand-kept part of an entry's file, as it is written there. */
export const handOf = (id: string): string =>
	['Rules', 'With others'].flatMap((k) => (BEHIND[id]?.[k] ? [`## ${k}\n\n${BEHIND[id][k]}`] : [])).join('\n\n');

/** Wiki kind → vault folder. Cities and rooms are places; tribes are peoples. */
const SHELF: Record<string, string> = {
	character: 'characters',
	god: 'gods',
	city: 'places',
	place: 'places',
	room: 'places',
	object: 'items',
	animal: 'animals',
	flower: 'flowers',
	people: 'peoples',
	tribe: 'peoples',
	language: 'languages',
	nation: 'nations',
	concept: 'concepts',
	culture: 'culture',
	organization: 'organizations',
	group: 'groups',
	clan: 'clans',
	relationship: 'bonds',
	event: 'events',
	other: 'other'
};

/** Link kinds, in the order a note lists them. The graph keeps the same codes. */
const LINKS: [string, string][] = [
	['family', 'Family'],
	['bond', 'Bonds'],
	['between', 'Between'],
	['member', 'Belongs to'],
	['has', 'Members'],
	['place', 'Where'],
	['here', 'Here'],
	['owner', 'Held by'],
	['owns', 'Holds'],
	['maker', 'Made by'],
	['made', 'Made'],
	['nation', 'Nation'],
	['mention', 'Named in its entry'],
	['scene', 'Often in the same episodes'],
	['note', 'Written links']
];
const REVERSE: Record<string, string> = { member: 'has', place: 'here', owner: 'owns', maker: 'made', between: 'bond' };

/* ——— how to draw and fight them ——— */

const KINGDOM: Record<string, string> = {
	silla: 'Silla',
	baekje: 'Baekje',
	goguryeo: 'Goguryeo',
	gaya: 'Gaya',
	tang: 'Tang',
	tamla: 'Tamla',
	yamato: 'Yamato'
};

/* ——— helpers ——— */
const yearOf = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
function span(e: any) {
	if (e.from != null && e.until != null) return `${yearOf(e.from)} to ${yearOf(e.until)}`;
	if (e.from != null) return `From ${yearOf(e.from)}`;
	if (e.until != null) return `Until ${yearOf(e.until)}`;
	return 'Always';
}
const one = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** A field that is a string, or a list of { from?, until?, text | id }: one bullet each. */
function bullets(value: any, say = (e: any) => e.text ?? e.id): string[] {
	if (value == null || value === '') return [];
	if (typeof value === 'string') return [`- ${one(value)}`];
	if (Array.isArray(value))
		return value.map((e) => (typeof e === 'string' ? `- ${one(e)}` : `- **${span(e)}:** ${one(say(e))}`));
	if (typeof value === 'object' && value.text) return [`- ${one(value.text)}`];
	return [];
}
const refs = (list?: string[]) => (list?.length ? [`- Reference pictures: ${list.map((r) => `\`${r}\``).join(', ')}`] : []);

function steed(id: string) {
	const a = CANON.animals[id];
	if (!a) return `\`${id}\``;
	const name = a.ko ? `${a.name} ${a.ko}` : a.name;
	return one(`**${name}** (${a.kind}). ${a.look ?? ''} ${a.temperament ?? ''}${a.board ? ` Board: \`${a.board}\`.` : ''}`);
}

function swordLine(def: any) {
	const name = [def.name, def.korean, def.hanja].filter(Boolean).join(' ');
	return one(`**${name}.** ${def.tagline}`);
}

function hatLine(e: any) {
	const t = e.text ?? e.id;
	if (t === false || t === 'none') return 'bare-headed, no feather cap';
	if (t === 'jougwan') return 'the jougwan (feather cap) out of armour';
	return t;
}

/** Who has such rules: everyone drawn by hand, and whoever owns a blade or an animal. */
const RULED = new Set<string>([
	...Object.keys(CANON.characters),
	...SWORDS.flatMap((d) => d.owners ?? []),
	...Object.values<any>(CANON.animals).flatMap((a) => a.owner ?? []),
	...PROFILES.filter((p) => p.blade && !p.entity).map((p) => p.id)
]);

/** The rules for one character, from `## Drawing` in their file and their blades and animals; empty when there are none. */
export function rulesOf(id: string): string {
	if (!RULED.has(id)) return '';
	const c = CANON.characters[id] ?? {};
	const p: any = byId.get(id) ?? {};
	const name = p.name ?? id;
	const out: string[] = [];
	const section = (title: string, lines: string[]) => {
		const kept = lines.filter(Boolean);
		if (kept.length) out.push(`## ${title}`, '', ...kept, '');
	};

	/* weapon */
	const owned = SWORDS.filter((d) => d.owners?.includes(id));
	const named = typeof c.sword === 'string' ? SWORDS.find((d) => d.id === c.sword) : undefined;
	const swords = [...new Set([named, ...owned].filter(Boolean))];
	const weapon = swords.map((d) => `- ${swordLine(d)}`);
	if (Array.isArray(c.sword))
		for (const e of c.sword) {
			const d = SWORDS.find((x) => x.id === (e.id ?? e.text));
			const line = `- **${span(e)}:** ${d ? swordLine(d) : one(e.text ?? e.id)}`;
			if (!d || !swords.includes(d)) weapon.push(line);
		}
	if (c.sword === false) weapon.push('- Carries no sword.');
	if (p.blade && !swords.some((d) => d.tagline === p.blade)) weapon.push(`- ${one(p.blade)}`);
	if (c.pommel) weapon.push(`- Pommel: ${c.pommel}.`);
	weapon.push(...bullets(c.carry).map((b) => (b.startsWith('- **') ? b.replace(/^- (\*\*[^*]+\*\*) /, '- $1 carried: ') : b.replace(/^- /, '- Carried: '))));
	section('Weapon', weapon);

	section('How they fight', bullets(c.fighting));

	/* steed and animals */
	const rides = [];
	if (typeof c.horse === 'string') rides.push(`- ${steed(c.horse)}`);
	else if (Array.isArray(c.horse)) for (const e of c.horse) rides.push(`- **${span(e)}:** ${steed(e.id ?? e.text)}`);
	for (const [aid, a] of Object.entries<any>(CANON.animals)) {
		const listed = typeof c.horse === 'string' ? [c.horse] : (c.horse ?? []).map((e: any) => e.id);
		if (a.owner === id && !listed.includes(aid) && aid !== c.animal) rides.push(`- ${steed(aid)}`);
	}
	if (c.animal) rides.push(`- ${steed(c.animal)}`);
	section('Steed and animals', rides);

	/* armour */
	const armour = [];
	if (c.armor) {
		const kit = CANON.armor[c.armor];
		armour.push(`- ${one(kit?.text ?? `${KINGDOM[c.armor] ?? c.armor} kit.`)}`);
	}
	armour.push(...bullets(c.armorNote), ...refs(c.armorRefs));
	section('Armour', armour);

	/* dress and colours */
	const hex = p.color ?? HUES?.[id];
	section('Dress and colours', [
		...bullets(c.dress),
		hex ? `- Their colour: \`${hex}\`.` : '',
		...refs(c.dressRefs),
		...bullets(c.jewelry).map((b) => b.replace(/^- /, '- Jewellery: ')),
		...refs(c.jewelry?.refs)
	]);

	section('Face and body', bullets(c.look));

	/* head, marks, things carried */
	const marks = [];
	if (c.hat === false) marks.push('- Headwear: bare-headed, no feather cap.');
	else if (typeof c.hat === 'string') marks.push(`- Headwear: ${hatLine({ text: c.hat })}.`);
	else if (Array.isArray(c.hat)) for (const e of c.hat) marks.push(`- **${span(e)}:** headwear, ${hatLine(e)}.`);
	if (c.crown) marks.push(`- Crown: ${c.crown === 'noble' ? 'the great-clan crown of their kingdom, out of battle' : c.crown}.`);
	marks.push(...bullets(c.crownNote), ...refs(c.crownRefs));
	marks.push(...bullets(c.props).map((b) => b.replace(/^- /, '- Always with them: ')));
	marks.push(...bullets(c.element).map((b) => b.replace(/^- /, '- Their element in the frame: ')));
	marks.push(...bullets(c.style).map((b) => b.replace(/^- /, '- Drawing: ')));
	section('Headwear, marks and things kept', marks);

	/* by year */
	const years = bullets(c.eras);
	for (const [key, look] of Object.entries<any>(c.looks ?? {})) years.push(`- **Look \`${key}\`:** ${one(look.text)}`);
	section('By year and by look', years);

	section('Manner', [...bullets(c.demeanor), ...bullets(c.presence).map((b) => b.replace(/^- /, '- In the frame: '))]);

	section('Never', bullets(c.never));

	if (!out.length) return '';

	const title = p.korean ? `${name} ${p.korean}` : name;
	const about = [p.title, KINGDOM[p.kingdom] ?? null].filter(Boolean).join(', ');
	return [`# ${title}: what always holds`, '', ...(about ? [`${about}.`, ''] : []), ...out].join('\n');
}

/* ——— what it is and whom it touches ——— */

/** `full`: also every entry its text names, and who shares its episodes. Slower; the guide does without. */
export function openNotes(full = false) {
	const shelfOf = (p: any) => SHELF[kindOf(p)] ?? 'other';
	const name = (p: any) => nameOf(p) || p.name || p.id;
	const yaml = (s: unknown) => JSON.stringify(one(s));
	const link = (id: string) => {
		const p = byId.get(id);
		return p ? `[[${id}|${name(p).replace(/[|\]]/g, ' ')}]]` : null;
	};

	/* ——— Episodes, in reading order ——— */
	const order = [];
	for (const ch of chapters) for (const e of ch.entries) order.push({ title: e.title, chapter: ch.title });
	const castOf = new Map();
	for (const [title, ids] of Object.entries(FACTS.cast)) for (const id of ids) (castOf.get(id) ?? castOf.set(id, []).get(id)).push(title);
	const rank = new Map(order.map((o, i) => [o.title, i]));
	const chapterOf = new Map(order.map((o) => [o.title, o.chapter]));

	/* ——— Edges from the profiles ——— */
	const edges = new Map(); // id → Map(type → Map(otherId → label))
	const add = (a: string, type: string, b: string, label = '') => {
		if (!byId.has(a) || !byId.has(b) || a === b) return;
		const t = (edges.get(a) ?? edges.set(a, new Map()).get(a));
		const m = t.get(type) ?? t.set(type, new Map()).get(type);
		if (!m.has(b) || (!m.get(b) && label)) m.set(b, label);
	};
	const both = (a: string, type: string, b: string, label = '') => {
		add(a, type, b, label);
		add(b, REVERSE[type] ?? type, a, type === 'between' ? label : '');
	};
	/** `kingdom` values whose note is not `nation-<kingdom>`. */
	const KINGDOM_NOTE: Record<string, string> = { laterbaekje: 'nation-later-baekje', underworld: 'underworld' };
	const nationIds = new Set(PROFILES.filter((p) => kindOf(p) === 'nation').map((p) => p.id));
	for (const p of PROFILES) {
		for (const f of p.family ?? []) add(p.id, 'family', f.id, f.role ?? '');
		/* The hojok lords gave Wang Geon his twenty-nine wives (src/lib/hojokCast.ts). */
		if (p.hojokOrder != null) both(p.id, 'family', 'wanggun', 'father-in-law (hojok lord)');
		/* A lord of the Later Three Kingdoms with no kingdom of his own came in to Goryeo. */
		if (p.kingdom === 'other' && p.tags?.includes('l3k')) add(p.id, 'nation', 'nation-goryeo', 'came in to Goryeo');
		for (const g of [...(p.groups ?? []), ...(p.orgs ?? []), ...(p.clans ?? []), p.clan, p.tribe].filter((x): x is string => !!x)) both(p.id, 'member', g);
		for (const c of p.career ?? []) if (c.org) both(p.id, 'member', c.org);
		for (const where of [p.cityId, p.placeId].flat().filter((x): x is string => !!x)) both(p.id, 'place', where);
		for (const o of p.owners ?? []) both(p.id, 'owner', o);
		for (const m of p.madeBy ?? []) both(p.id, 'maker', m);
		if (p.between) for (const b of p.between) both(p.id, 'between', b, p.bond ?? p.tie ?? '');
		const nation = p.kingdom && (KINGDOM_NOTE[p.kingdom] ?? (nationIds.has(p.kingdom) ? p.kingdom : nationIds.has(`nation-${p.kingdom}`) ? `nation-${p.kingdom}` : null));
		if (nation && kindOf(p) !== 'nation') add(p.id, 'nation', nation);
	}
	/* Every other entry its own text names, as the wiki page links them inline (linkSegments). */
	const prose = (p: any) => {
		const t = (v: any) => (typeof v === 'string' ? v : (v?.en ?? ''));
		return [p.title, p.tagline, p.arc, t(p.summary), p.nature, t(p.dynamic), p.object, p.quote && t(p.quote), ...(p.events ?? []).map((e: any) => e.label), ...(p.career ?? []).map((c: any) => c.title)]
			.filter((x) => typeof x === 'string' && x)
			.join(' \n ');
	};
	if (full) for (const p of PROFILES) {
		const text = prose(p);
		if (!text) continue;
		for (const seg of linkSegments(text, p.id)) if (seg.id) add(p.id, 'mention', seg.id);
	}
	/** Nations, ideas and tongues are in nearly every episode; they would crowd out the people. */
	const NO_SCENE = new Set(['nation', 'concept', 'culture', 'language', 'people', 'tribe']);
	/* Who shares the most episodes: the six strongest, when they share at least two. */
	const together = new Map();
	for (const ids of Object.values(FACTS.cast)) {
		const live = ids.filter((id) => byId.has(id) && !NO_SCENE.has(kindOf(byId.get(id)!)) && id !== 'heaven');
		for (const a of live) {
			const m = together.get(a) ?? together.set(a, new Map()).get(a);
			for (const b of live) if (a !== b) m.set(b, (m.get(b) ?? 0) + 1);
		}
	}
	if (full) for (const [a, m] of together) {
		const top = [...m].filter(([, n]) => n >= 2).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 6);
		for (const [b, n] of top) add(a, 'scene', b, `${n} episodes`);
	}

	/* No entry stands alone (Heewon, 2026-12-17). One that still has no link either way is joined to
	   the entries its text names in any case ("gyuku", "baduk"), then to its nation. */
	const linked = new Set();
	for (const [a, t] of edges) for (const m of t.values()) for (const b of m.keys()) (linked.add(a), linked.add(b));
	const words = PROFILES.flatMap((o) => [o.name, ...(o.aliases ?? [])].filter((w) => typeof w === 'string' && w.length >= 4).map((w) => [w.toLowerCase(), o.id]));
	if (full) for (const p of PROFILES) {
		if (linked.has(p.id)) continue;
		const text = ` ${prose(p).toLowerCase()} `;
		for (const [w, id] of words) if (id !== p.id && new RegExp(`[^\\p{L}]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\p{L}]`, 'u').test(text)) add(p.id, 'mention', id);
		if (!edges.get(p.id)?.size && p.kingdom && p.kingdom !== 'other') add(p.id, 'nation', KINGDOM_NOTE[p.kingdom] ?? `nation-${p.kingdom}`);
		if (!edges.get(p.id)?.size) console.warn(`  no link at all: ${p.id}`);
	}

	function note(p: any) {
		const hand = handOf(p.id);
		const kind = kindOf(p);
		const L = [];
		L.push('---');
		L.push(`id: ${p.id}`);
		L.push(`kind: ${kind}`);
		L.push(`name: ${yaml(name(p))}`);
		if (p.korean) L.push(`korean: ${yaml(p.korean)}`);
		if (p.hanja) L.push(`hanja: ${yaml(p.hanja)}`);
		if (p.kingdom) L.push(`kingdom: ${p.kingdom}`);
		const aliases = [...new Set<string>((p.aliases ?? []).map(one).filter((a: string) => a && a !== name(p)))];
		if (aliases.length) L.push(`aliases: [${aliases.map(yaml).join(', ')}]`);
		if (p.spoiler) L.push('spoiler: true');
		L.push(`wiki: /wiki?id=${encodeURIComponent(p.id)}`);
		L.push('---', '');
		L.push(`# ${name(p)}${p.korean ? ` ${p.korean}` : ''}`, '');
		const lede = [p.title, p.tagline].map(one).filter(Boolean);
		if (lede.length) L.push(lede.join('. ').replace(/\.\./g, '.'), '');

		const facts = [];
		const span = kind === 'character' || kind === 'god' ? one(lifespanOf(p)) : '';
		if (span) facts.push(`Lived: ${span}.`);
		if (p.summary?.en) facts.push(`In short: ${one(p.summary.en)}.`.replace(/\.\.$/, '.'));
		const ties = [p.bond, p.tie, ...(p.ties ?? []).flat()].filter(Boolean);
		if (ties.length) facts.push(`Kind of bond: ${[...new Set(ties)].join(', ')}.`);
		if (p.arc) facts.push(`Arc: ${one(p.arc)}`);
		if (p.realm?.en) facts.push(`Realm: ${one(p.realm.en)}.`);
		if (p.nature) facts.push(`Nature: ${one(p.nature)}`);
		const text = (v: any) => one(typeof v === 'string' ? v : (v?.en ?? (Array.isArray(v) ? v.join('; ') : '')));
		if (text(p.personality)) facts.push(`Temperament: ${text(p.personality)}`);
		if (text(p.dynamic)) facts.push(`Dynamic: ${text(p.dynamic)}`);
		if (p.object) facts.push(`Carries: ${one(p.object)}`);
		if (p.placeKind) facts.push(`Kind of place: ${p.placeKind}.`);
		if (p.region) facts.push(`Region: ${p.region}.`);
		if (p.historical != null) facts.push(p.historical ? 'In the record.' : 'Invented.');
		if (facts.length) L.push('## What it is', '', ...facts.map((f) => `- ${f}`), '');

		const career = (p.career ?? []).map((c: any) => one([c.title, c.korean && `(${c.korean})`, c.from != null && `from ${c.from}`, c.to != null && `to ${c.to}`].filter(Boolean).join(' ')));
		if (career.length) L.push('## Offices', '', ...career.map((c: string) => `- ${c}`), '');

		const events = (p.events ?? []).map((e: any) => `- ${e.year != null ? `${e.year < 0 ? `${-e.year} BC` : e.year}: ` : ''}${one(e.label)}${e.where ? ` (${one(e.where)})` : ''}`);
		if (events.length) L.push('## Timeline', '', ...events, '');

		const look = canonLook(p);
		if (look.length) L.push('## How it always looks', '', ...look.map((s) => `- ${s}`), '');

		const mine = edges.get(p.id) ?? new Map();
		const linked = [];
		for (const [type, label] of LINKS) {
			if (type === 'note') continue;
			const m = mine.get(type);
			if (!m?.size) continue;
			const rows = [...m].map(([id, l]) => [id, l, link(id)]).filter((r) => r[2]);
			if (!rows.length) continue;
			linked.push(`### ${label}`, '', ...rows.map(([, l, ln]) => `- ${ln}${l ? ` (${one(l)})` : ''}`), '');
		}
		if (linked.length) L.push('## Links', '', ...linked);

		const eps = (castOf.get(p.id) ?? []).filter((t: string) => rank.has(t)).sort((a: string, b: string) => rank.get(a)! - rank.get(b)!);
		if (eps.length) {
			L.push(`## In the story (${eps.length} episode${eps.length === 1 ? '' : 's'})`, '');
			let last = '';
			for (const t of eps) {
				const ch = chapterOf.get(t)!;
				if (ch !== last) {
					L.push(`- ${ch}: ${t}`);
					last = ch;
				} else L[L.length - 1] += `, ${t}`;
			}
			L.push('');
		}
		return (L.join('\n').trimEnd() + (hand ? `\n\n${hand}` : '') + '\n').replace(/\n{3,}/g, '\n\n');
	}

	/** Visual-canon facts for a place, room, animal or object. */
	function canonLook(p: any) {
		const out = [];
		const keys = [p.space, p.id, p.id.replace(/-/g, '_')].filter(Boolean);
		for (const shelf of ['places', 'rooms', 'animals', 'objects']) {
			for (const k of keys) {
				const v = CANON[shelf]?.[k];
				if (!v || typeof v !== 'object') continue;
				for (const f of ['dna', 'look', 'temperament', 'text']) if (v[f]) out.push(one(v[f]));
				if (v.board) out.push(`Board: \`${v.board}\`.`);
				break;
			}
		}
		return [...new Set(out)];
	}

	function graph() {
		/* ——— Graph ——— */
		const ids = PROFILES.map((p) => p.id);
		const index = new Map(ids.map((id, i) => [id, i]));
		const TYPES = LINKS.map(([t]) => t);
		const seen = new Set();
		const links: number[][] = [];
		const push = (a: string, b: string, type: string) => {
			const [x, y] = [index.get(a), index.get(b)].sort((m, n) => (m ?? 0) - (n ?? 0));
			const key = `${x}-${y}`;
			if (x == null || y == null || seen.has(key)) return;
			seen.add(key);
			links.push([x, y, TYPES.indexOf(type)]);
		};
		const ORDER = ['family', 'between', 'bond', 'owner', 'maker', 'place', 'member', 'note', 'nation', 'mention', 'scene'];
		for (const type of ORDER) {
			for (const [a, t] of edges) {
				const m = type === 'note' ? null : t.get(type);
				if (m) for (const b of m.keys()) push(a, b, type);
			}
			if (type === 'note') for (const p of PROFILES) for (const m of handOf(p.id).matchAll(/\[\[([^\]|#]+)/g)) if (byId.has(m[1].trim()) && m[1].trim() !== p.id) push(p.id, m[1].trim(), 'note');
		}
		return {
			types: TYPES,
			nodes: PROFILES.map((p) => [p.id, name(p), p.korean ?? '', shelfOf(p), colorOf(p) ?? '', episodeCount(p.id)]),
			links
		};
	}

	return { noteOf: (id: string) => (byId.has(id) ? note(byId.get(id)) : ''), graph };
}
