#!/usr/bin/env node
/**
 * One rules file per character: docs/characters/<id>.md.
 *
 * Each file says what must always hold when that character is written or drawn: weapon, how it
 * is held, fighting style, steed, armour, dress and colours, marks, what changes by year, and what
 * never appears. Nothing is made up here. Every line above the "Also holds" heading is copied
 * from lore already set in the repo:
 *
 *   src/lib/data/visual-canon.json   look, dress, demeanor, carry, fighting, horse, eras, never, …
 *   src/lib/swords.ts                the named blades and who owns them
 *   src/lib/people.ts                name, kingdom, the `blade` line, the character colour
 *
 * Change a fact there, then run this again:
 *
 *   node scripts/character-rules.mjs            write every file
 *   node scripts/character-rules.mjs --check    exit 1 if any file is out of date
 *
 * Whatever sits under "## Also holds" in a file is hand-written and is kept as it is.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SWORD_DEFS } from '../src/lib/swords.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs/characters');
const CANON = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/data/visual-canon.json'), 'utf8'));
const HAND = '## Also holds';
const HAND_HINT =
	'<!-- Hand-written rules the files above do not hold. One per line, each with where it comes from (an episode, a brain note, or "Heewon" and the date). Kept when the file is rebuilt. -->';

/* ——— people.ts, read as text (it cannot be imported outside the app) ——— */
const PEOPLE_SRC = fs.readFileSync(path.join(ROOT, 'src/lib/people.ts'), 'utf8');
const PEOPLE = new Map();
for (const chunk of PEOPLE_SRC.split(/\n\t\{\n/).slice(1)) {
	const body = '\n' + chunk.split(/\n\t\},?\n/)[0];
	const field = (name) => {
		const m = body.match(new RegExp(`\\n\\t\\t${name}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`));
		return m ? (m[1] ?? m[2]).replace(/\\'/g, "'") : undefined;
	};
	const id = field('id');
	if (!id || PEOPLE.has(id)) continue;
	PEOPLE.set(id, {
		name: field('name'),
		korean: field('korean'),
		title: field('title'),
		kingdom: field('kingdom'),
		entity: field('entity'),
		blade: field('blade')
	});
}

/** The character's own colour: CHARACTER_COLORS first, else COLOR (as scripts/visual-canon.mjs reads it). */
function hexFor(id) {
	const key = `\\n\\t'?${id}'?: `;
	const accents = PEOPLE_SRC.slice(PEOPLE_SRC.indexOf('const CHARACTER_COLORS'));
	const a = accents.slice(0, accents.indexOf('\n};')).match(new RegExp(`${key}\\{ color: '(#\\w+)'`));
	if (a) return a[1];
	const base = PEOPLE_SRC.slice(PEOPLE_SRC.indexOf('const COLOR: Record'));
	return base.slice(0, base.indexOf('\n};')).match(new RegExp(`${key}'(#[0-9a-fA-F]{3,8})'`))?.[1];
}

const KINGDOM = {
	silla: 'Silla',
	baekje: 'Baekje',
	goguryeo: 'Goguryeo',
	gaya: 'Gaya',
	tang: 'Tang',
	tamla: 'Tamla',
	yamato: 'Yamato'
};

/* ——— helpers ——— */
const yearOf = (y) => (y < 0 ? `${-y} BC` : `${y}`);
function span(e) {
	if (e.from != null && e.until != null) return `${yearOf(e.from)} to ${yearOf(e.until)}`;
	if (e.from != null) return `From ${yearOf(e.from)}`;
	if (e.until != null) return `Until ${yearOf(e.until)}`;
	return 'Always';
}
const one = (s) => String(s).replace(/\s+/g, ' ').trim();
/** A field that is a string, or a list of { from?, until?, text | id }: one bullet each. */
function bullets(value, say = (e) => e.text ?? e.id) {
	if (value == null || value === '') return [];
	if (typeof value === 'string') return [`- ${one(value)}`];
	if (Array.isArray(value))
		return value.map((e) => (typeof e === 'string' ? `- ${one(e)}` : `- **${span(e)}:** ${one(say(e))}`));
	if (typeof value === 'object' && value.text) return [`- ${one(value.text)}`];
	return [];
}
const refs = (list) => (list?.length ? [`- Reference pictures: ${list.map((r) => `\`${r}\``).join(', ')}`] : []);

function steed(id) {
	const a = CANON.animals[id];
	if (!a) return `\`${id}\``;
	const name = a.ko ? `${a.name} ${a.ko}` : a.name;
	return one(`**${name}** (${a.kind}). ${a.look ?? ''} ${a.temperament ?? ''}${a.board ? ` Board: \`${a.board}\`.` : ''}`);
}

function swordLine(def) {
	const name = [def.name, def.korean, def.hanja].filter(Boolean).join(' ');
	return one(`**${name}.** ${def.tagline}`);
}

function hatLine(e) {
	const t = e.text ?? e.id;
	if (t === false || t === 'none') return 'bare-headed, no feather cap';
	if (t === 'jougwan') return 'the jougwan (feather cap) out of armour';
	return t;
}

/* ——— one file ——— */
function build(id) {
	const c = CANON.characters[id] ?? {};
	const p = PEOPLE.get(id) ?? {};
	const name = p.name ?? id;
	const out = [];
	const section = (title, lines) => {
		const kept = lines.filter(Boolean);
		if (kept.length) out.push(`## ${title}`, '', ...kept, '');
	};

	/* weapon */
	const owned = SWORD_DEFS.filter((d) => d.owners.includes(id));
	const named = typeof c.sword === 'string' ? SWORD_DEFS.find((d) => d.id === c.sword) : undefined;
	const swords = [...new Set([named, ...owned].filter(Boolean))];
	const weapon = swords.map((d) => `- ${swordLine(d)}`);
	if (Array.isArray(c.sword))
		for (const e of c.sword) {
			const d = SWORD_DEFS.find((x) => x.id === (e.id ?? e.text));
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
	for (const [aid, a] of Object.entries(CANON.animals)) {
		const listed = typeof c.horse === 'string' ? [c.horse] : (c.horse ?? []).map((e) => e.id);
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
	const hex = hexFor(id);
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
	for (const [key, look] of Object.entries(c.looks ?? {})) years.push(`- **Look \`${key}\`:** ${one(look.text)}`);
	section('By year and by look', years);

	section('Manner', [...bullets(c.demeanor), ...bullets(c.presence).map((b) => b.replace(/^- /, '- In the frame: '))]);

	section('Never', bullets(c.never));

	if (!out.length) return null;

	const title = p.korean ? `${name} ${p.korean}` : name;
	const about = [p.title, KINGDOM[p.kingdom] ?? null].filter(Boolean).join(', ');
	return [
		'---',
		`id: ${id}`,
		`name: ${JSON.stringify(name)}`,
		p.korean ? `korean: ${p.korean}` : null,
		'---',
		'',
		`# ${title}: what always holds`,
		'',
		`${about ? `${about}. ` : ''}Read this before writing or drawing ${name}. Wiki profile: \`/wiki?id=${id}\`.`,
		'',
		'<!-- Built by scripts/character-rules.mjs from visual-canon.json, swords.ts and people.ts. Do not edit above "Also holds": change the source and run the script. -->',
		'',
		...out
	]
		.filter((l) => l !== null)
		.join('\n');
}

/** The hand-written tail of an existing file, heading included; a fresh one when there is none. */
function handOf(file) {
	if (fs.existsSync(file)) {
		const text = fs.readFileSync(file, 'utf8');
		const at = text.indexOf(`\n${HAND}\n`);
		if (at >= 0) return text.slice(at + 1).trimEnd() + '\n';
	}
	return `${HAND}\n\n${HAND_HINT}\n`;
}

const ids = new Set([
	...Object.keys(CANON.characters),
	...SWORD_DEFS.flatMap((d) => d.owners),
	...Object.values(CANON.animals).map((a) => a.owner).filter(Boolean),
	...[...PEOPLE].filter(([, p]) => p.blade && !p.entity).map(([id]) => id)
]);

const check = process.argv.includes('--check');
fs.mkdirSync(OUT, { recursive: true });
let written = 0;
const stale = [];
for (const id of [...ids].sort()) {
	const body = build(id);
	if (!body) continue;
	const file = path.join(OUT, `${id}.md`);
	const text = `${body}\n${handOf(file)}`;
	if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) continue;
	if (check) stale.push(id);
	else {
		fs.writeFileSync(file, text);
		written++;
	}
}
if (check && stale.length) {
	console.error(`Out of date (${stale.length}): ${stale.join(', ')}\nRun: node scripts/character-rules.mjs`);
	process.exit(1);
}
console.log(check ? 'Every character rules file is up to date.' : `Wrote ${written} file(s) in docs/characters.`);
