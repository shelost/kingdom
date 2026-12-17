#!/usr/bin/env node
/**
 * One note per wiki entry, as an Obsidian vault: docs/wiki/<shelf>/<id>.md.
 *
 * Every person, god, place, item, group, clan, bond and idea on /wiki gets a markdown file that an
 * agent can load alone: what the entry is, the facts the repo already holds about it, and typed
 * [[wikilinks]] to every entry it touches. Open docs/wiki as an Obsidian vault and the links and the
 * graph work as they do there; the site draws the same graph at /wiki/graph.
 *
 * Each note has two parts (docs/wiki/README.md says more):
 *
 *   1. Everything above "## Rules" is built here from src/lib/people.ts (the profiles, families,
 *      groups, places, owners, bonds), src/lib/data/visual-canon.json (how places, rooms, animals
 *      and objects always look) and the story facts (which episodes name the entry). Never edit it
 *      by hand: change the source and run this again.
 *   2. "## Rules" and "## With others" are hand-written and kept on every rebuild. A [[link]]
 *      written there joins the graph too.
 *
 *   node scripts/wiki-notes.mjs            write every note and src/lib/data/wiki-graph.json
 *   node scripts/wiki-notes.mjs --check    exit 1 if anything is out of date
 *
 * Character drawing and fighting rules stay in docs/characters/<id>.md (scripts/character-rules.mjs);
 * a character's note points there.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const ROOT = path.resolve(import.meta.dirname, '..');
const VAULT = path.join(ROOT, 'docs/wiki');
const GRAPH = path.join(ROOT, 'src/lib/data/wiki-graph.json');
const CHECK = process.argv.includes('--check');
const HAND = '## Rules';
const HAND_DEFAULT = `${HAND}

<!-- Hand-written. What must always hold when this entry is written or drawn, one rule per line, each with where it comes from (an episode, a brain note, or "Heewon" and the date) and marked CANON, RECORD or INVENTION. Kept when the note is rebuilt. -->

## With others

<!-- Hand-written. How this entry meets the others: what passes between them, what each does to the other, what never happens. Link each one as [[id]] (or [[id|Name]]); the link joins the graph. Kept when the note is rebuilt. -->
`;

/** Wiki kind → vault folder. Cities and rooms are places; tribes are peoples. */
const SHELF = {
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
const LINKS = [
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
const REVERSE = { member: 'has', place: 'here', owner: 'owns', maker: 'made', between: 'bond' };

const server = await createServer({
	root: ROOT,
	server: { middlewareMode: true, hmr: false, watch: null },
	appType: 'custom',
	logLevel: 'error'
});
let exitCode = 0;
try {
	const people = await server.ssrLoadModule('/src/lib/people.ts');
	const wiki = await server.ssrLoadModule('/src/lib/wiki.ts');
	const { STORY_FACTS } = await server.ssrLoadModule('/src/lib/storyFacts.ts');
	const { chapters } = await server.ssrLoadModule('/src/lib/story.ts');
	exitCode = build(people, wiki, STORY_FACTS, chapters);
} finally {
	await server.close();
}
process.exit(exitCode);

function build({ PROFILES, nameOf, colorOf }, { kindOf, episodeCount, lifespanOf, linkSegments }, FACTS, chapters) {
	const CANON = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/data/visual-canon.json'), 'utf8'));
	const byId = new Map(PROFILES.map((p) => [p.id, p]));
	const shelfOf = (p) => SHELF[kindOf(p)] ?? 'other';
	const name = (p) => nameOf(p) || p.name || p.id;
	const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
	const yaml = (s) => JSON.stringify(one(s));
	const link = (id) => {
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
	const add = (a, type, b, label = '') => {
		if (!byId.has(a) || !byId.has(b) || a === b) return;
		const t = (edges.get(a) ?? edges.set(a, new Map()).get(a));
		const m = t.get(type) ?? t.set(type, new Map()).get(type);
		if (!m.has(b) || (!m.get(b) && label)) m.set(b, label);
	};
	const both = (a, type, b, label = '') => {
		add(a, type, b, label);
		add(b, REVERSE[type] ?? type, a, type === 'between' ? label : '');
	};
	/** `kingdom` values whose note is not `nation-<kingdom>`. */
	const KINGDOM_NOTE = { laterbaekje: 'nation-later-baekje', underworld: 'underworld' };
	const nationIds = new Set(PROFILES.filter((p) => kindOf(p) === 'nation').map((p) => p.id));
	for (const p of PROFILES) {
		for (const f of p.family ?? []) add(p.id, 'family', f.id, f.role ?? '');
		/* The hojok lords gave Wang Geon his twenty-nine wives (src/lib/hojokCast.ts). */
		if (p.hojokOrder != null) both(p.id, 'family', 'wanggun', 'father-in-law (hojok lord)');
		/* A lord of the Later Three Kingdoms with no kingdom of his own came in to Goryeo. */
		if (p.kingdom === 'other' && p.tags?.includes('l3k')) add(p.id, 'nation', 'nation-goryeo', 'came in to Goryeo');
		for (const g of [...(p.groups ?? []), ...(p.orgs ?? []), ...(p.clans ?? []), p.clan, p.tribe].filter(Boolean)) both(p.id, 'member', g);
		for (const c of p.career ?? []) if (c.org) both(p.id, 'member', c.org);
		for (const where of [p.cityId, p.placeId].filter(Boolean)) both(p.id, 'place', where);
		for (const o of p.owners ?? []) both(p.id, 'owner', o);
		for (const m of p.madeBy ?? []) both(p.id, 'maker', m);
		if (p.between) for (const b of p.between) both(p.id, 'between', b, p.bond ?? p.tie ?? '');
		const nation = p.kingdom && (KINGDOM_NOTE[p.kingdom] ?? (nationIds.has(p.kingdom) ? p.kingdom : nationIds.has(`nation-${p.kingdom}`) ? `nation-${p.kingdom}` : null));
		if (nation && kindOf(p) !== 'nation') add(p.id, 'nation', nation);
	}
	/* Every other entry its own text names, as the wiki page links them inline (linkSegments). */
	const prose = (p) => {
		const t = (v) => (typeof v === 'string' ? v : (v?.en ?? ''));
		return [p.title, p.tagline, p.arc, t(p.summary), p.nature, t(p.dynamic), p.object, p.quote && t(p.quote), ...(p.events ?? []).map((e) => e.label), ...(p.career ?? []).map((c) => c.title)]
			.filter((x) => typeof x === 'string' && x)
			.join(' \n ');
	};
	for (const p of PROFILES) {
		const text = prose(p);
		if (!text) continue;
		for (const seg of linkSegments(text, p.id)) if (seg.id) add(p.id, 'mention', seg.id);
	}
	/** Nations, ideas and tongues are in nearly every episode; they would crowd out the people. */
	const NO_SCENE = new Set(['nation', 'concept', 'culture', 'language', 'people', 'tribe']);
	/* Who shares the most episodes: the six strongest, when they share at least two. */
	const together = new Map();
	for (const ids of Object.values(FACTS.cast)) {
		const live = ids.filter((id) => byId.has(id) && !NO_SCENE.has(kindOf(byId.get(id))) && id !== 'heaven');
		for (const a of live) {
			const m = together.get(a) ?? together.set(a, new Map()).get(a);
			for (const b of live) if (a !== b) m.set(b, (m.get(b) ?? 0) + 1);
		}
	}
	for (const [a, m] of together) {
		const top = [...m].filter(([, n]) => n >= 2).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 6);
		for (const [b, n] of top) add(a, 'scene', b, `${n} episodes`);
	}

	/* No entry stands alone (Heewon, 2026-12-17). One that still has no link either way is joined to
	   the entries its text names in any case ("gyuku", "baduk"), then to its nation. */
	const linked = new Set();
	for (const [a, t] of edges) for (const m of t.values()) for (const b of m.keys()) (linked.add(a), linked.add(b));
	const words = PROFILES.flatMap((o) => [o.name, ...(o.aliases ?? [])].filter((w) => typeof w === 'string' && w.length >= 4).map((w) => [w.toLowerCase(), o.id]));
	for (const p of PROFILES) {
		if (linked.has(p.id)) continue;
		const text = ` ${prose(p).toLowerCase()} `;
		for (const [w, id] of words) if (id !== p.id && new RegExp(`[^\\p{L}]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\p{L}]`, 'u').test(text)) add(p.id, 'mention', id);
		if (!edges.get(p.id)?.size && p.kingdom && p.kingdom !== 'other') add(p.id, 'nation', KINGDOM_NOTE[p.kingdom] ?? `nation-${p.kingdom}`);
		if (!edges.get(p.id)?.size) console.warn(`  no link at all: ${p.id}`);
	}

	/* ——— Notes ——— */
	const want = new Map(); // file → text
	const handLinks = new Map(); // id → Set(ids)
	for (const p of PROFILES) {
		const file = path.join(VAULT, shelfOf(p), `${p.id}.md`);
		const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
		const handAt = old.indexOf(`\n${HAND}\n`);
		const hand = handAt >= 0 ? old.slice(handAt + 1) : HAND_DEFAULT;
		const handSet = new Set([...hand.matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].trim()).filter((id) => byId.has(id) && id !== p.id));
		handLinks.set(p.id, handSet);
		want.set(file, note(p, hand));
	}

	function note(p, hand) {
		const kind = kindOf(p);
		const L = [];
		L.push('---');
		L.push(`id: ${p.id}`);
		L.push(`kind: ${kind}`);
		L.push(`name: ${yaml(name(p))}`);
		if (p.korean) L.push(`korean: ${yaml(p.korean)}`);
		if (p.hanja) L.push(`hanja: ${yaml(p.hanja)}`);
		if (p.kingdom) L.push(`kingdom: ${p.kingdom}`);
		const aliases = [...new Set((p.aliases ?? []).map(one).filter((a) => a && a !== name(p)))];
		if (aliases.length) L.push(`aliases: [${aliases.map(yaml).join(', ')}]`);
		if (p.spoiler) L.push('spoiler: true');
		L.push(`wiki: /wiki?id=${encodeURIComponent(p.id)}`);
		L.push('---', '');
		L.push(`# ${name(p)}${p.korean ? ` ${p.korean}` : ''}`, '');
		const lede = [p.title, p.tagline].map(one).filter(Boolean);
		if (lede.length) L.push(lede.join('. ').replace(/\.\./g, '.'), '');
		L.push(
			`<!-- Built by scripts/wiki-notes.mjs from people.ts, visual-canon.json and the story. Do not edit above "${HAND}": change the source and run the script. -->`,
			''
		);

		const facts = [];
		const span = kind === 'character' || kind === 'god' ? one(lifespanOf(p)) : '';
		if (span) facts.push(`Lived: ${span}.`);
		if (p.summary?.en) facts.push(`In short: ${one(p.summary.en)}.`.replace(/\.\.$/, '.'));
		const ties = [p.bond, p.tie, ...(p.ties ?? []).flat()].filter(Boolean);
		if (ties.length) facts.push(`Kind of bond: ${[...new Set(ties)].join(', ')}.`);
		if (p.arc) facts.push(`Arc: ${one(p.arc)}`);
		if (p.realm?.en) facts.push(`Realm: ${one(p.realm.en)}.`);
		if (p.nature) facts.push(`Nature: ${one(p.nature)}`);
		const text = (v) => one(typeof v === 'string' ? v : (v?.en ?? (Array.isArray(v) ? v.join('; ') : '')));
		if (text(p.personality)) facts.push(`Temperament: ${text(p.personality)}`);
		if (text(p.dynamic)) facts.push(`Dynamic: ${text(p.dynamic)}`);
		if (p.object) facts.push(`Carries: ${one(p.object)}`);
		if (p.placeKind) facts.push(`Kind of place: ${p.placeKind}.`);
		if (p.region) facts.push(`Region: ${p.region}.`);
		if (p.historical != null) facts.push(p.historical ? 'In the record.' : 'Invented.');
		if (facts.length) L.push('## What it is', '', ...facts.map((f) => `- ${f}`), '');

		const career = (p.career ?? []).map((c) => one([c.title, c.korean && `(${c.korean})`, c.from != null && `from ${c.from}`, c.to != null && `to ${c.to}`].filter(Boolean).join(' ')));
		if (career.length) L.push('## Offices', '', ...career.map((c) => `- ${c}`), '');

		const events = (p.events ?? []).map((e) => `- ${e.year != null ? `${e.year < 0 ? `${-e.year} BC` : e.year}: ` : ''}${one(e.label)}${e.where ? ` (${one(e.where)})` : ''}`);
		if (events.length) L.push('## Timeline', '', ...events, '');

		const look = canonLook(p);
		if (look.length) L.push('## How it always looks', '', ...look.map((s) => `- ${s}`), '');
		if (kind === 'character' && fs.existsSync(path.join(ROOT, 'docs/characters', `${p.id}.md`)))
			L.push('## Drawing and fighting rules', '', `- [docs/characters/${p.id}.md](../../characters/${p.id}.md): weapon, grip, steed, armour, colours, marks, what never appears.`, '');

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

		const eps = (castOf.get(p.id) ?? []).filter((t) => rank.has(t)).sort((a, b) => rank.get(a) - rank.get(b));
		if (eps.length) {
			L.push(`## In the story (${eps.length} episode${eps.length === 1 ? '' : 's'})`, '');
			let last = '';
			for (const t of eps) {
				const ch = chapterOf.get(t);
				if (ch !== last) {
					L.push(`- ${ch}: ${t}`);
					last = ch;
				} else L[L.length - 1] += `, ${t}`;
			}
			L.push('');
		}
		return (L.join('\n').trimEnd() + '\n\n' + hand.trimEnd() + '\n').replace(/\n{3,}/g, '\n\n');
	}

	/** Visual-canon facts for a place, room, animal or object. */
	function canonLook(p) {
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

	/* ——— Graph ——— */
	const ids = PROFILES.map((p) => p.id);
	const index = new Map(ids.map((id, i) => [id, i]));
	const TYPES = LINKS.map(([t]) => t);
	const seen = new Set();
	const links = [];
	const push = (a, b, type) => {
		const [x, y] = [index.get(a), index.get(b)].sort((m, n) => m - n);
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
		if (type === 'note') for (const [a, s] of handLinks) for (const b of s) push(a, b, 'note');
	}
	const graph = {
		types: TYPES,
		nodes: PROFILES.map((p) => [p.id, name(p), p.korean ?? '', shelfOf(p), colorOf(p) ?? '', episodeCount(p.id)]),
		links
	};
	want.set(GRAPH, JSON.stringify(graph) + '\n');

	/* ——— Write, or check ——— */
	const stale = [];
	for (const [file, text] of want) {
		const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
		if (now === text) continue;
		stale.push(path.relative(ROOT, file));
		if (!CHECK) {
			fs.mkdirSync(path.dirname(file), { recursive: true });
			fs.writeFileSync(file, text);
		}
	}
	/* A note whose entry is gone: report it, never delete (its hand part may matter). */
	const orphans = [];
	for (const dir of fs.existsSync(VAULT) ? fs.readdirSync(VAULT, { withFileTypes: true }) : [])
		if (dir.isDirectory())
			for (const f of fs.readdirSync(path.join(VAULT, dir.name)))
				if (f.endsWith('.md') && !want.has(path.join(VAULT, dir.name, f))) orphans.push(`docs/wiki/${dir.name}/${f}`);
	if (orphans.length) console.warn(`No wiki entry for ${orphans.length} note(s); move or delete by hand:\n  ${orphans.join('\n  ')}`);
	if (CHECK) {
		if (stale.length) console.error(`${stale.length} wiki note(s) out of date. Run: node scripts/wiki-notes.mjs\n  ${stale.slice(0, 20).join('\n  ')}`);
		return stale.length ? 1 : 0;
	}
	console.log(`${want.size - 1} notes, ${links.length} links; ${stale.length} file(s) written.`);
	return 0;
}
