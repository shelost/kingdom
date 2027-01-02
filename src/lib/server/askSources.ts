/**
 * What this world's guide may read, and where each thing comes from. This is the one file that
 * knows how King for All keeps its wiki, notes and story; the search (`askLibrary.ts`), the
 * briefing (`askContext.ts`) and the page know only `Passage`. Another world swaps this file.
 *
 * Two rows of the shelves are open to every reader. The third, the WORKSHOP, is the author's:
 * drafts, proposals, reviews of the ending, how the pictures and pages are made. The guide reads
 * it only under `pnpm dev`, where the reader is the author.
 */

import { dev } from '$app/environment';
import SUMMARIES from '$lib/data/scene-summaries.json';
import KEY_EVENTS from '$lib/data/key-events.json';
import { BRAIN_FILES } from '$lib/brainSource';
import { splitHeader } from '$lib/brain';
import { BONDS as FACTION_BONDS, FACTIONS } from '$lib/breaking/factions';
import { THREADS, KINDS } from '$lib/callbacks';
import { LEITMOTIFS, INSTRUMENT_LABELS, tempsOf } from '$lib/leitmotifs';
import { OUTLINES } from '$lib/outlines';
import { RHYMES, SCRIPTURE_TYPES, TITLE_TYPES } from '$lib/parallels';
import { EPITHETS } from '$lib/epithets';
import { PERSON_NAMES, originOf } from '$lib/personNames';
import { KINGDOMS, byId, nameOf, type Person } from '$lib/people';
import { TOPICS } from '$lib/research';
import { SCENES } from '$lib/scenes';
import { plainText } from '$lib/speech';
import { entryId, entrySlug, type Block, type Entry } from '$lib/story';
import { chapters } from '$lib/storyFull';
import { beautyIsEstimate, beautyOf, clanOf, kindOf, powerOf } from '$lib/wiki';
import { cutMarkdown, type Passage } from '$lib/server/askLibrary';

const WIKI_NOTES = import.meta.glob('/docs/wiki/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const CHARACTER_RULES = import.meta.glob('/docs/characters/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const DOCS = import.meta.glob('/docs/{document,elements-in-the-story,living-world-catalogue,story-review,games,vision-plates}.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

/** The shelves, as the reader sees them named while the guide looks things up. */
export const SHELVES = {
	wiki: { en: 'Wiki', ko: '위키', icon: 'menu_book' },
	note: { en: 'Notes', ko: '노트', icon: 'psychology' },
	script: { en: 'Script', ko: '대본', icon: 'theaters' },
	record: { en: 'Record', ko: '기록', icon: 'history_edu' }
} as const;

export type ShelfId = keyof typeof SHELVES;

/* ——— What stays in the workshop ——— */

/** Notes about making the site and the pictures, and ideas nobody has agreed to. */
const WORKSHOP_NOTES = [
	/^working\//,
	/^art\/(blender-pipeline|character-model-bar|concept-gallery|drawn-profile-eyes-faces|hall-|image-preferences|korean-comic-inspiration|painted-look-after-rodin|reference-stills|stage-plates|stele-font|still-house-style|toon-characters)/,
	/* The author's own voice, politics and drafts; the site's /brain page still shows them. */
	/^story\/(heewon-voice|themes-to-grow|the-crowning-split|wanggeom-song|what-the-story-believes)$/,
	/^world\/(minigame-ideas|a-simulation-someday-a-game|explore-and-ansi|real-surroundings-on-the-stage)$/
];
/** Whole documents that plan, criticise or list work to come. */
const WORKSHOP_DOCS = /\/(story-review|games|vision-plates|living-world-catalogue)\.md$/;
/** A section of an open note that is still being decided. */
const UNDECIDED = /\b(proposed|proposal|not (yet )?(settled|decided|agreed|placed)|open questions?|left open|still open|waiting for|to decide|suggestions?|ways to grow|in the code|where it (shows|lives) in the code)\b/i;
const UNDECIDED_LINE = /^\s*(?:[-*]\s*)?\*{0,2}(still open|open|not (yet )?(settled|decided)|proposed|left open|todo)\b/i;

function published(text: string): string {
	return text
		.split('\n')
		.filter((line) => !UNDECIDED_LINE.test(line))
		.join('\n')
		.trim();
}

/* ——— The wiki ——— */

const one = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** `[[gyebek|Gyebek]]` → `Gyebek [gyebek]`: the id stays, since the guide's cards need it. */
const openLinks = (s: string) => s.replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, name?: string) => (name ? `${name} [${id}]` : `[${id}]`));
const text = (v: unknown): string => one(typeof v === 'string' ? v : ((v as { en?: string } | undefined)?.en ?? ''));

/** The parts of an entry's note that would only pad a briefing. */
const PADDING = new Set(['Named in its entry', 'Often in the same episodes', 'Nation']);

function entryNames(p: Person): string[] {
	return [p.name, p.korean, p.hanja, ...(p.aliases ?? []), ...(p.sobriquets ?? [])].filter((n): n is string => !!n?.trim());
}

/** What the profile holds that its note leaves out. */
function profileExtras(p: Person): string[] {
	const out: string[] = [];
	const add = (label: string, value: unknown) => {
		const v = one(value);
		if (v) out.push(`- ${label}: ${v}`);
	};
	const k = KINGDOMS[p.kingdom];
	add('Side', k && `${k.label}${k.korean ? ` / ${k.korean}` : ''}`);
	const clan = clanOf(p);
	if (clan) add('Clan', clan);
	const ours = [p.bornInvented && 'birth year', p.diedInvented && 'death year'].filter(Boolean).join(' and ');
	if (ours) add('Invented by the story', ours);
	if (p.quote) add('Defining line', `“${text(p.quote)}”`);
	if (p.firstLine) add('First line in the story', `“${p.firstLine.en}”`);
	if (p.lastLine) add('Last line in the story', `“${p.lastLine.en}”`);
	if (p.voice) add('How they talk', p.voice);
	const beauty = beautyOf(p);
	if (beauty != null) add('Beauty out of 100', `${beauty}${beautyIsEstimate(p) ? ' (an estimate)' : ' (the author’s own score)'}`);
	add('Martial power out of 100', powerOf(p));
	if (p.character)
		add('National character', [p.character.temper, `Strengths: ${p.character.strengths}`, `Weaknesses: ${p.character.weaknesses}`, `The others say: ${p.character.said}`].join(' '));
	for (const t of p.turns ?? []) add(`Turn, ${t.year}`, `${t.event} (${t.who})`);
	for (const s of p.lifeArc ?? []) add(`Inner journey${s.year != null ? `, ${s.year}` : ''}`, `${s.title}: ${text(s.summary)}`);
	for (const x of p.examples ?? []) add('Example', `${x.name}: ${x.note}`);
	if (p.parody) add('Parody of', `${p.parody.of} (${p.parody.from})`);
	const origin = originOf(p.id);
	if (origin) add('Where the name comes from', `${origin.en} (${origin.truth}${origin.source ? `, ${origin.source}` : ''})`);
	for (const n of [...(PERSON_NAMES[p.id] ?? []), ...(EPITHETS[p.id] ?? [])]) {
		if (n.spoiler) continue;
		add('Name', [n.name, n.korean, n.hanja, n.meaning && `“${n.meaning}”`, n.from, n.truth && `(${n.truth}${n.source ? `, ${n.source}` : ''})`, n.note].filter(Boolean).join(' · '));
	}
	return out;
}

function wikiPassages(): Passage[] {
	const out: Passage[] = [];
	const rules = new Map(Object.entries(CHARACTER_RULES).map(([file, md]) => [file.split('/').pop()!.replace(/\.md$/, ''), md]));
	for (const [file, raw] of Object.entries(WIKI_NOTES)) {
		const { header, body } = splitHeader(raw);
		const id = header.id;
		const p = id ? byId.get(id) : undefined;
		if (!p || file.endsWith('/README.md')) continue;
		const names = entryNames(p);
		const title = `${nameOf(p)}${p.korean ? ` / ${p.korean}` : ''}${p.hanja ? ` / ${p.hanja}` : ''}`;
		const base = {
			shelf: 'wiki',
			title,
			find: [...names, p.arcKo, p.natureKo].filter(Boolean).join(' '),
			href: `/wiki?id=${encodeURIComponent(p.id)}`,
			parent: `wiki:${p.id}`,
			entry: p.id
		};
		const main: string[] = [`wiki id: ${p.id} · kind: ${kindOf(p)}${p.spoiler ? ' · SPOILER: this entry gives away a later turn' : ''}`];
		const others = [...new Set(names)].filter((n) => n !== p.name);
		if (others.length) main.push(`Also called: ${others.join(', ')}`);
		const tail: string[] = [];
		for (const { heading, text } of cutMarkdown(body)) {
			const [head, sub] = heading.split(' › ');
			if (sub && PADDING.has(sub)) continue;
			if (head === 'Drawing and fighting rules') continue;
			const lines = openLinks(text);
			if (!head) main.push(lines);
			else if (head === 'Links') tail.push(`${sub}: ${lines.replace(/^- /gm, '').replace(/\n+/g, '; ')}`);
			else main.push(`${head}:\n${lines}`);
			if (head === 'What it is') main.push(...profileExtras(p));
		}
		if (!main.some((l) => l.startsWith('What it is'))) main.push(...profileExtras(p));
		out.push({ ...base, id: `wiki:${p.id}`, text: [...main, ...tail].join('\n') });

		const rule = rules.get(p.id);
		if (rule) {
			const parts = cutMarkdown(splitHeader(rule).body);
			let buf = '';
			let n = 0;
			const put = () => {
				if (buf.trim()) out.push({ ...base, id: `look:${p.id}:${n++}`, title: `${title}: weapon, dress and look`, find: names.join(' '), text: buf.trim() });
				buf = '';
			};
			for (const { heading, text } of parts) {
				if (!heading) continue;
				const piece = `${heading}:\n${openLinks(text)}\n`;
				if (buf && buf.length + piece.length > 2200) put();
				buf += piece;
			}
			put();
		}
	}
	return out;
}

/* ——— Notes, documents and the lists the pages are drawn from ——— */

const SECTION_PART = 2000;

function notePassages(workshop: boolean): Passage[] {
	const out: Passage[] = [];
	const cut = (id: string, title: string, find: string, md: string, href: string | undefined, open: boolean) => {
		/* Short sections are read together, so a rule comes with its table and its reason. */
		let n = 0;
		let held: { heading: string; text: string } | null = null;
		const put = () => {
			if (held) out.push({ id: `${id}#${n++}`, shelf: 'note', title: held.heading ? `${title} › ${held.heading}` : title, find, text: held.text, href, parent: id });
			held = null;
		};
		for (const { heading, text } of cutMarkdown(md)) {
			if (!open && UNDECIDED.test(heading)) continue;
			const body = open ? text : published(text);
			if (body.length < 30) continue;
			if (held && held.text.length + body.length < SECTION_PART) held.text += `\n\n${heading ? `${heading.split(' › ').pop()}:\n` : ''}${body}`;
			else {
				put();
				held = { heading, text: body };
			}
		}
		put();
	};
	for (const [file, raw] of Object.entries(BRAIN_FILES)) {
		const id = file.replace('/docs/brain/', '').replace(/\.md$/, '');
		if (id === 'index') continue;
		const inWorkshop = WORKSHOP_NOTES.some((re) => re.test(id));
		if (inWorkshop && !workshop) continue;
		const { header, body } = splitHeader(raw);
		const title = header.title ?? id;
		cut(`note:${id}`, `${title}${inWorkshop ? ' (workshop note)' : ''}`, `${title} ${header.korean ?? ''} ${header.eyebrow ?? ''}`, body, `/brain?note=${encodeURIComponent(id)}`, workshop);
	}
	const DOC_META: Record<string, { title: string; href?: string }> = {
		document: { title: 'The thesis on King for All', href: '/document' },
		'elements-in-the-story': { title: 'The elements in the story' }
	};
	for (const [file, md] of Object.entries(DOCS)) {
		if (WORKSHOP_DOCS.test(file) && !workshop) continue;
		const id = file.split('/').pop()!.replace(/\.md$/, '');
		const meta = DOC_META[id] ?? { title: `${id.replace(/-/g, ' ')} (workshop document)` };
		cut(`doc:${id}`, meta.title, '', md, meta.href, workshop);
	}
	return out;
}

/** Small lists the site draws pages from: plants and payoffs, echoes, melodies, scenes, dress research. */
function listPassages(): Passage[] {
	const out: Passage[] = [];
	const put = (id: string, title: string, text: string, more: Partial<Passage> = {}) => out.push({ id, shelf: 'note', title, text, ...more });

	for (const t of THREADS) {
		const kind = KINDS.find((k) => k.id === t.kind);
		put(`plant:${t.id}`, `Plant and payoff: ${t.head}`, [`${kind?.label ?? t.kind}. ${t.note}`, ...t.beats.map((b) => `- ${b.mark}, in “${b.episode}” (${b.year}): ${b.line}`)].join('\n'), { find: `${t.ko ?? ''} foreshadowing callback 복선` });
	}
	RHYMES.forEach((r, i) => put(`rhyme:${i}`, `Echo: ${r.earlier} and ${r.later}`, `${r.move}. ${r.pattern}`, { find: 'parallel rhyme echo 병행', href: '/parallel' }));
	SCRIPTURE_TYPES.forEach((r, i) => put(`type:${i}`, `Biblical parallel: ${r.figure} and ${r.type}`, `${r.move}. ${r.pattern}`, { find: 'bible scripture type christian 성경' }));
	TITLE_TYPES.forEach((r, i) => put(`virtue:${i}`, `What ${r.figure} stands for`, `${r.year}. ${r.represents}. ${r.note}`, { find: r.ko, quiet: true }));
	for (const [id, m] of Object.entries(LEITMOTIFS)) {
		const p = byId.get(id) ?? byId.get(`nation-${id}`);
		const temps = tempsOf(m).map((t) => one((t as { title?: string }).title)).filter(Boolean);
		put(
			`motif:${id}`,
			`Leitmotif of ${p ? nameOf(p) : id}`,
			`${m.idea} Instrument: ${INSTRUMENT_LABELS[m.instrument ?? 'gayageum']}. ${m.bpm} beats a minute.${temps.length ? ` Tone references: ${temps.join('; ')}.` : ''}`,
			{ find: `${p?.korean ?? ''} melody theme music song tune 주제곡 선율 음악`, href: '/music', entry: p?.id, quiet: true }
		);
	}
	for (const s of SCENES) {
		const a = s.audio as { title?: string; artist?: string };
		put(`scene:${s.id}`, `Scene with music: ${s.title}`, `${s.place}. Music: ${[a.title, a.artist].filter(Boolean).join(', sung by ')}.`, { find: 'scene song soundtrack 장면 노래', href: '/scenes', quiet: true });
	}
	for (const t of TOPICS) {
		t.body.forEach((para, i) => put(`dress:${t.id}:${i}`, `What the finds show: ${t.title}`, para, { textKo: t.bodyKo[i], find: `${t.ko} research archaeology 유물`, href: '/research', parent: `dress:${t.id}` }));
		(t.records ?? []).forEach((r, i) =>
			out.push({ id: `dressrecord:${t.id}:${i}`, shelf: 'record', title: `${r.source}: dress of ${r.kingdom}`, text: `Source: ${r.source}\nHanja: ${r.hanja}\nEnglish: ${r.en}\nKorean: ${r.ko}`, find: t.ko, href: '/research', parent: `dress:${t.id}` })
		);
	}
	for (const e of KEY_EVENTS as { id: string; year: number; en: string; ko: string; covers: { ep: string }[] }[])
		put(`turn:${e.id}`, `${e.year}: ${e.en}`, `${e.ko}. Told in: ${[...new Set(e.covers.map((c) => c.ep))].join(', ')}.`, { quiet: true });
	const faction = new Map(FACTIONS.map((f) => [f.id, f.en]));
	for (const f of FACTIONS)
		put(
			`faction:${f.id}`,
			`Breaking, a faction of 1876 to 1910: ${f.en} / ${f.ko}`,
			`${f.alsoEn}. ${f.years}. ${f.shortEn}. Wants: ${f.wantEn} Why: ${f.whyEn} People: ${f.people.map((p) => p.en).join(', ')}.`,
			{ textKo: `${f.alsoKo}. ${f.years}. ${f.shortKo}. ${f.wantKo} ${f.whyKo} ${f.people.map((p) => p.ko).join(', ')}.`, find: 'breaking factions 대한사람', href: '/breaking', parent: 'factions' }
		);
	FACTION_BONDS.forEach((b, i) => put(`factionbond:${i}`, `Breaking: ${faction.get(b.a)} and ${faction.get(b.b)}`, b.en, { textKo: b.ko, href: '/breaking', parent: 'factions' }));
	return out;
}

/** The other stories of the same shelf, kept as outlines. */
function outlinePassages(): Passage[] {
	const out: Passage[] = [];
	for (const o of OUTLINES) {
		const base = { shelf: 'note', href: `/stories/${o.slug}`, parent: `story:${o.slug}`, find: `${o.title} ${o.ko}` };
		const name = `${o.title} / ${o.ko} (another story, not King for All)`;
		out.push({ ...base, id: `story:${o.slug}`, title: name, text: `${o.tagline}. ${o.era}, ${o.years}. ${o.logline}\nCast: ${o.cast.map((c) => `${c.name} (${c.epithet})`).join('; ')}` });
		for (const part of o.parts)
			for (const e of part.episodes)
				out.push({ ...base, id: `story:${o.slug}:${part.id}:${e.title}`, title: `${o.title} › ${e.title} / ${e.ko}`, text: `${e.year}. ${e.hook} ${e.beats.join(' ')}`, find: `${base.find} ${e.ko}` });
		for (const c of o.cast)
			out.push({
				...base,
				id: `story:${o.slug}:cast:${c.name}`,
				title: `${o.title} › ${c.name} / ${c.ko}`,
				text: [`${c.epithet}. ${c.life}. ${c.side}.`, `Wants: ${c.want}`, `Voice: ${c.voice}`, `Line: ${c.line}`, `Arc: ${c.arc}`, c.creed ? `Stance: ${c.creed.stance}. ${c.creed.history}` : ''].filter(Boolean).join('\n')
			});
		for (const l of [...(o.legends ?? []), ...(o.concepts ?? [])]) out.push({ ...base, id: `story:${o.slug}:lore:${l.name}`, title: `${o.title} › ${l.name}${l.ko ? ` / ${l.ko}` : ''}`, text: l.body });
	}
	return out;
}

/* ——— The story ——— */

export type Episode = {
	id: string;
	queryId: string;
	title: string;
	subtitle?: string;
	year: string;
	logline: string;
	cast: string[];
	/** The arc it belongs to, for the table of contents. */
	arc: string;
	card: string;
	find: string;
};

/**
 * The lines behind the Intimate switch never reach the guide: it answers everyone, and the server
 * cannot see how a reader has set the switch.
 */
function walk(blocks: Block[] | undefined, visit: (b: Block) => void) {
	for (const b of blocks ?? []) {
		if ((b as { nsfw?: boolean }).nsfw) continue;
		visit(b);
		if (b.kind === 'flashback') walk(b.blocks, visit);
	}
}

type Line = { en: string; ko: string };

function blockLines(b: Block): Line | null {
	const clean = (s: unknown) => (typeof s === 'string' ? plainText(s) : '');
	if (b.kind === 'p' || b.kind === 'quote' || b.kind === 'monologue' || b.kind === 'moral' || b.kind === 'cite')
		return { en: clean(b.html), ko: clean('ko' in b ? b.ko : '') };
	if (b.kind === 'dialogue') {
		const p = b.person ? byId.get(b.person) : undefined;
		const say = (who: string, lines: string[] | undefined) => (lines ?? []).map(plainText).filter(Boolean).map((l) => `${who}: ${l}`).join('\n');
		return { en: say(p ? nameOf(p) : (b.person ?? b.speaker ?? 'Someone'), b.en), ko: say(p?.korean ?? b.speaker ?? p?.name ?? '누군가', b.lines) };
	}
	if (b.kind === 'verse') return { en: (b.en ?? []).map(plainText).join(' / '), ko: (b.lines ?? []).map(plainText).join(' / ') };
	if (b.kind === 'edict' || b.kind === 'covenant' || b.kind === 'oath' || b.kind === 'poem')
		return { en: `${clean(b.html)}${b.source ? ` (${b.source})` : ''}`, ko: clean('ko' in b ? b.ko : '') };
	return null;
}

function castIds(entry: Entry): string[] {
	if (entry.cast?.length) return entry.cast;
	const ids = new Set<string>();
	walk(entry.blocks, (b) => {
		if (b.kind === 'dialogue' && b.person) ids.add(b.person);
	});
	return [...ids].slice(0, 10);
}

const SCENE_PART = 1900;

function scenePassages(entry: Entry, id: string, queryId: string): Passage[] {
	const out: Passage[] = [];
	const summaries = SUMMARIES as Record<string, { en?: string; ko?: string }>;
	const used = new Map<string, number>();
	let label = entry.title;
	let slug = 'open';
	let lines: Line[] = [];

	const flush = () => {
		const sum = summaries[`${id}-${slug}`] ?? (slug === 'open' ? summaries[id] : undefined);
		const title = label === entry.title ? `“${entry.title}”, opening` : `“${entry.title}”, scene: ${label}`;
		const base = { shelf: 'script', title, href: `/read?ep=${encodeURIComponent(queryId)}`, parent: `scene:${id}-${slug}`, episode: id };
		/* A long scene is cut into parts, so its middle and end can be found as well as its start. */
		let part: Line[] = [];
		let size = 0;
		let n = 0;
		const put = () => {
			if (!part.length && (n || !sum)) return;
			const head = (lang: 'en' | 'ko') => (sum?.[lang] && !n ? `Summary: ${sum[lang]}\n` : '');
			const say = (lang: 'en' | 'ko') => part.map((l) => l[lang] || l[lang === 'en' ? 'ko' : 'en']).filter(Boolean).join('\n');
			out.push({ ...base, id: `scene:${id}-${slug}:${n}`, text: `${head('en')}${say('en')}`, textKo: `${head('ko')}${say('ko')}`, find: entry.subtitle });
			n++;
			part = [];
			size = 0;
		};
		for (const l of lines) {
			if (part.length && size + l.en.length > SCENE_PART) put();
			part.push(l);
			size += l.en.length || l.ko.length;
		}
		put();
		lines = [];
	};

	walk(entry.blocks, (b) => {
		const next = b.kind === 'scene' || b.kind === 'day' || b.kind === 'story' || b.kind === 'section' ? b.label : b.kind === 'flashback' ? b.title : undefined;
		if (next) {
			flush();
			const base = entrySlug(next) || 'scene';
			const k = (used.get(base) ?? 0) + 1;
			used.set(base, k);
			slug = k === 1 ? base : `${base}-${k}`;
			label = next;
			return;
		}
		const l = blockLines(b);
		if (l && (l.en || l.ko)) lines.push(l);
	});
	flush();
	return out;
}

function storyShelves(): { episodes: Episode[]; scenes: Passage[]; records: Passage[] } {
	const slugs = new Map<string, number>();
	for (const ch of chapters) for (const e of ch.entries) slugs.set(entrySlug(e.title), (slugs.get(entrySlug(e.title)) ?? 0) + 1);
	const episodes: Episode[] = [];
	const scenes: Passage[] = [];
	const records: Passage[] = [];
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			if (entry.hidden) continue;
			const id = entryId(ch.id, entry.title);
			const slug = entrySlug(entry.title);
			const queryId = slugs.get(slug) === 1 ? slug : id;
			const cast = castIds(entry);
			const logline = entry.logline ? `${entry.logline.en}${entry.logline.ko ? ` / ${entry.logline.ko}` : ''}` : '';
			const castNames = cast.map((c) => byId.get(c)).filter((p): p is Person => !!p).map((p) => `${p.name}${p.korean ? ` (${p.korean})` : ''}`).join(', ');
			episodes.push({
				id,
				queryId,
				title: entry.title,
				subtitle: entry.subtitle,
				year: entry.year,
				logline,
				cast,
				arc: `${ch.title}${ch.korean ? ` / ${ch.korean}` : ''}${ch.range ? `, ${ch.range}` : ''}`,
				card: [
					`Episode: ${entry.title}${entry.subtitle ? ` / ${entry.subtitle}` : ''} · ?ep=${queryId} · year ${entry.year} · in ${ch.title}${ch.korean ? ` / ${ch.korean}` : ''}`,
					logline && `Logline: ${logline}`,
					castNames && `Cast: ${castNames}`
				]
					.filter(Boolean)
					.join('\n'),
				find: `${entry.title} ${entry.subtitle ?? ''} ${queryId}`
			});
			scenes.push(...scenePassages(entry, id, queryId));
			let n = 0;
			walk(entry.blocks, (b) => {
				if (b.kind !== 'quote' && b.kind !== 'edict' && b.kind !== 'covenant' && b.kind !== 'oath') return;
				records.push({
					id: `record:${id}:${n++}`,
					shelf: 'record',
					title: b.source ?? 'Quoted in the story',
					text: [`Source: ${b.source ?? ''}`, b.hanja ? `Hanja: ${plainText(b.hanja)}` : '', b.ko ? `Korean: ${plainText(b.ko)}` : '', `English: ${plainText(b.html)}`].filter(Boolean).join('\n'),
					href: `/read?ep=${encodeURIComponent(queryId)}`,
					episode: id
				});
			});
		}
	}
	return { episodes, scenes, records };
}

/* ——— Everything ——— */

export type Sources = { passages: Passage[]; episodes: Episode[] };

/** Every passage the guide may read. `workshop` adds the author's own notes and drafts. */
export function readSources(workshop = dev): Sources {
	const { episodes, scenes, records } = storyShelves();
	return { passages: [...wikiPassages(), ...notePassages(workshop), ...listPassages(), ...outlinePassages(), ...scenes, ...records], episodes };
}

/** When one name fits several entries (Sunduk, and Sunduk's tomb), the smaller number is meant. */
const CLAIM: Record<string, number> = { character: 0, god: 0, nation: 2, relationship: 8, language: 8 };

/** Every entry's names, for finding who or what a question names. */
export function entryNameList(): { id: string; names: string[]; korean?: string; name: string; claim: number }[] {
	return [...new Set(byId.values())].map((p) => ({
		id: p.id,
		name: p.name,
		korean: p.korean,
		names: entryNames(p),
		claim: p.id.startsWith('tomb-') ? 6 : (CLAIM[kindOf(p)] ?? 4)
	}));
}
