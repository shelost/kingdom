/**
 * Kling packets: everything one Kling animation job needs, gathered from the repo for the concept
 * pictures Heewon picks on `/images?tab=concept` (the Animate button).
 *
 * A packet holds the start frame(s), the reference pictures found for each person and place in
 * them (visual-canon boards, the best-graded concept portraits, place boards), the facts the wiki
 * notes and character rules give, and a prompt laid out the way the Haemosu and Yuhwa draft worked
 * (Kling 4.5 recipe, see docs/brain/working/kling-packets.md): one start frame at the video ratio
 * with every character in it, a timed shot list in four acts, each with a named camera move and
 * one slow-motion beat, a sound section, a dusk or moonlit setting with a landmark, and a 480p
 * draft before the 1080p take.
 *
 * Nothing here calls Kling or spends credits: the packet is copied or saved to ~/Downloads and
 * uploaded by hand. Dev only, since it reads the notes from disk.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CONCEPT_ART, CONCEPT_BUCKET, type ConceptArt } from '$lib/concept';
import { byId } from '$lib/people';
import { PLACES } from '$lib/places';
import { buildCanon, CANON } from '../../../scripts/visual-canon.mjs';

import type { KlingPacket, KlingRatio, KlingRef, KlingFact, KlingBeat } from '$lib/kling';
export type { KlingPacket, KlingRatio, KlingRef, KlingFact, KlingBeat };

const ROOT = process.cwd();
const BYID = new Map(CONCEPT_ART.map((a) => [a.id, a]));

/** Concept art straight from the bucket, so the address works from anywhere (the packet leaves the site). */
const bucketSrc = (a: ConceptArt) => (a.file ? `${CONCEPT_BUCKET}/${a.file}` : (a.url ?? ''));

export function ratioFor(r: number | undefined): KlingRatio {
	if (!r) return '16:9';
	if (r >= 1.2) return '16:9';
	if (r <= 0.85) return '9:16';
	return '1:1';
}
const RATIO_NUM: Record<KlingRatio, number> = { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1 };

/* ---------- wiki notes and character rules ---------- */

let noteIndex: Map<string, string> | null = null;
/** id → path of its wiki note, over every shelf. */
function notes(): Map<string, string> {
	if (noteIndex) return noteIndex;
	noteIndex = new Map();
	const base = path.join(ROOT, 'docs/wiki');
	for (const shelf of fs.readdirSync(base, { withFileTypes: true })) {
		if (!shelf.isDirectory()) continue;
		for (const f of fs.readdirSync(path.join(base, shelf.name))) {
			if (f.endsWith('.md')) noteIndex.set(f.slice(0, -3), path.join(base, shelf.name, f));
		}
	}
	return noteIndex;
}

/** The lines of a wiki note a camera can use: its one-line tagline, realm, what it carries, temperament, and its hand rules. */
function noteFacts(id: string): { lines: string[]; note?: string } {
	const file = notes().get(id);
	if (!file) return { lines: [] };
	const md = fs.readFileSync(file, 'utf8').replace(/^---[\s\S]*?\n---\n/, '');
	const lines: string[] = [];
	const tagline = md
		.split('\n## ')[0]
		.split('\n')
		.map((l) => l.trim())
		.find((l) => l && !l.startsWith('#') && !l.startsWith('<!--'));
	if (tagline) lines.push(tagline);
	for (const key of ['Realm', 'Carries', 'Temperament', 'Kind', 'Where', 'Era']) {
		const m = md.match(new RegExp(`^- ${key}: (.+)$`, 'm'));
		if (m) lines.push(`${key}: ${m[1].trim()}`);
	}
	const rules = md.split(/\n## Rules\n/)[1]?.split(/\n## /)[0] ?? '';
	for (const r of rules.split('\n').filter((l) => l.startsWith('- ')).slice(0, 4))
		lines.push(`Rule: ${r.slice(2).replace(/;?\s*\[[^\]]*\]\([^)]*\)/g, '').trim()}`);
	return { lines, note: path.relative(ROOT, file) };
}

/** The weapon and steed headings of docs/characters/<id>.md, which a moving shot most often gets wrong. */
function ruleFacts(id: string): string[] {
	const file = path.join(ROOT, 'docs/characters', `${id}.md`);
	if (!fs.existsSync(file)) return [];
	const md = fs.readFileSync(file, 'utf8');
	const out: string[] = [];
	for (const head of ['Weapon', 'How they fight']) {
		const sec = md.split(`\n## ${head}\n`)[1]?.split(/\n## /)[0] ?? '';
		const first = sec.split('\n').find((l) => l.startsWith('- '));
		if (first) out.push(`${head}: ${first.slice(2).replace(/\*\*/g, '').trim()}`);
	}
	return out;
}

/* ---------- people and places in a picture ---------- */

function peopleOf(a: ConceptArt): string[] {
	const ids = [a.person, ...(a.people ?? [])].filter((x): x is string => !!x && byId.has(x));
	return [...new Set(ids)];
}

/** Places named in a picture's title or subject (whole words, longer names first so "New Fortress" beats "Fortress"). */
function placesOf(a: ConceptArt): string[] {
	// The realms (Sky, the Underworld) match too much plain English; they count only in a picture of the gods.
	const gods = a.themes?.includes('gods') ?? false;
	const text = `${a.title} ${a.subject}`;
	const hits: string[] = [];
	const all = Object.values(PLACES).sort((x, y) => y.name.length - x.name.length);
	let rest = text;
	for (const p of all) {
		if (p.kind === 'realm' && !gods) continue;
		const names = [p.name.replace(/^The /, ''), p.korean, p.id.replace(/_/g, ' ')].filter((n): n is string => !!n && n.length >= 3);
		for (const n of names) {
			const re = new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'iu');
			if (re.test(rest)) {
				hits.push(p.id);
				rest = rest.replace(re, ' ');
				break;
			}
		}
	}
	return hits;
}

/** The best concept portraits of one person (graded first), not counting the pictures already picked. */
function portraitsOf(id: string, skip: Set<string>, n = 2): ConceptArt[] {
	return CONCEPT_ART.filter((a) => !a.hidden && a.kind === 'character' && a.person === id && !skip.has(a.id) && a.file)
		.sort((x, y) => (y.grade ?? 0) - (x.grade ?? 0))
		.slice(0, n);
}

const staticRef = (r: string, label: string, forId: string, kind: KlingRef['kind']): KlingRef | null => {
	const file = path.join(ROOT, 'static', r);
	return fs.existsSync(file) ? { label, for: forId, src: r, file, kind } : null;
};

/* ---------- the prompt ---------- */

const MOVES: Record<string, string[]> = {
	war: ['slow tracking shot along the line', 'low dolly in at ground level', 'whip pan into slow motion', 'crane up and back over the field'],
	gods: ['slow crane down from the sky', 'gentle orbit around them', 'slow push in, slow motion', 'slow pull back into the wide'],
	love: ['slow push in', 'gentle arc around the two', 'close rack focus, slow motion', 'slow pull back'],
	default: ['slow push in from the wide', 'gentle arc to the side', 'close push, slow motion', 'slow crane up and back']
};
const SOUNDS: Record<string, string> = {
	war: 'war drums far off, hooves, lamellar armour rattling, wind over the field, no music',
	gods: 'a low jing gong, wind, a far bell, river water; no dialogue',
	love: 'river water, night insects, cloth moving, breath; a single geomungo note at the turn',
	omen: 'a deep drone, wind, a crow, silence before the turn',
	default: 'wind, distant water, the room or field around them; no music, no dialogue'
};
const pick = (themes: string[], table: Record<string, string> | Record<string, string[]>) => {
	for (const t of themes) if (t in table) return t;
	return 'default';
};

function yearLabel(y?: number): string {
	if (y == null) return '';
	return y < 0 ? `${-y} BC` : `AD ${y}`;
}

/** Splits `seconds` into four acts, rounded to whole seconds. */
function acts(seconds: number): [number, number][] {
	const cuts = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * seconds));
	return [0, 1, 2, 3].map((i) => [cuts[i], cuts[i + 1]]);
}

function buildPrompt(p: {
	starts: ConceptArt[];
	cast: { id: string; name: string; look: string }[];
	places: string[];
	themes: string[];
	seconds: number;
	ratio: KlingRatio;
	nevers: string[];
	year?: number;
}): string {
	const main = p.starts[0];
	const who = p.cast.map((c) => c.name);
	const lead = who[0] ?? 'the figure';
	const placeNames = p.places.map((id) => PLACES[id]?.name).filter(Boolean);
	const moves = MOVES[pick(p.themes, MOVES)];
	const sound = SOUNDS[pick(p.themes, SOUNDS)];
	const when = [yearLabel(p.year)].filter(Boolean).join('');
	const [a1, a2, a3, a4] = acts(p.seconds);
	const L: string[] = [];
	L.push(
		`Animate the start frame (${p.ratio}): ${main.subject}.${p.starts.length > 1 ? ` End on the second frame: ${p.starts[1].subject}.` : ''} Every character is already in the frame; keep their faces, dress and colours exactly as painted.`
	);
	if (p.cast.length) L.push(`CAST: ${p.cast.map((c) => `${c.name}: ${c.look}`).join(' ')}`);
	L.push(
		`SETTING: ${placeNames.length ? placeNames.join(', ') : 'the place in the frame'}${when ? `, ${when}` : ''}, at dusk turning to moonlight; keep the landmark in the frame as the anchor of every shot.`
	);
	L.push(`SHOT LIST (${p.seconds} s, one continuous take):`);
	L.push(`${a1[0]}–${a1[1]} s, Act 1, ${moves[0]}: the wide; ${who.length ? who.join(' and ') : 'the figure'} small against the place, the light low.`);
	L.push(`${a2[0]}–${a2[1]} s, Act 2, ${moves[1]}: ${lead} moves first; the action of the frame begins (${main.title.toLowerCase()}).`);
	L.push(`${a3[0]}–${a3[1]} s, Act 3, ${moves[2]}: the turn, one gesture held in slow motion; cloth, hair and dust drift.`);
	L.push(`${a4[0]}–${a4[1]} s, Act 4, ${moves[3]}: the aftermath; hold on ${lead}, the moon or last light settling.`);
	L.push('Long connected shots with few cuts.');
	L.push(`SOUND: ${sound}.`);
	L.push('STYLE: hand-painted, painterly, one strong light, a small figure in a wide frame; no text, no subtitles, no logos, no extra people.');
	if (p.nevers.length) L.push(`NEVER: ${p.nevers.join('; ')}.`);
	L.push('RENDER: 480p draft first; render 1080p only for the take you keep.');
	return L.join('\n');
}

/*
 * The storyboard: the four-act shot list drawn out as 36 to 72 one-line panels, read and fixed while
 * they are still words, before a credit is spent (after dogukanbuilds' 72-panel Kling fight, 2026-12).
 * Each act is two long connected shots, so the panels also show where the few cuts fall.
 * The lines are a scaffold from the picture's title, cast and place: Heewon edits them in the panel.
 */
type BeatT = [KlingBeat['size'], string];
const BEATS: Record<1 | 2 | 3 | 4, BeatT[]> = {
	1: [
		['Wide', '{place} at dusk; {all} small in the frame, the light low'],
		['Wide', 'the landmark holds the frame; wind moves the grass, water or smoke'],
		['Medium', '{lead} still, before the move; breath visible in the cold'],
		['Insert', 'cloth and hair lifting in the wind'],
		['Close', '{lead}’s eyes find {other}'],
		['Medium', '{other} answers the look, not yet moving'],
		['Wide', 'the camera settles; the two lines of sight meet across the place'],
		['Insert', 'the object that matters in this picture, caught in the last light'],
		['Close', 'a small sound: {sound}'],
	],
	2: [
		['Medium', '{lead} moves first: {title}'],
		['Medium', '{other} turns into it'],
		['Insert', 'hands: the grip, the reach, the touch'],
		['Close', '{lead}’s face, set and sure'],
		['Medium', 'the distance between them closes'],
		['Wide', 'the place reacts: birds lift, water shivers, a banner snaps'],
		['Close', '{other}’s face, the first sign of the turn'],
		['Insert', 'feet on stone, grass or water, the weight shifting'],
		['Medium', 'the action builds; the camera keeps moving with it, no cut'],
	],
	3: [
		['Close', 'the turn: one gesture begins'],
		['Close', 'slow motion: the gesture at its height'],
		['Insert', 'dust, petals, sparks or rain hanging in the air'],
		['Close', '{lead}’s eyes at the moment it lands'],
		['Medium', 'slow motion: both of them inside the one gesture'],
		['Insert', 'the light catches the edge of it'],
		['Close', '{other}’s reaction, held'],
		['Medium', 'time comes back to normal speed'],
		['Close', 'the breath after'],
	],
	4: [
		['Medium', 'the aftermath; neither moves'],
		['Close', '{lead}, the feeling plain on the face'],
		['Insert', 'what is left: a hand, a blade, a flower, the water settling'],
		['Medium', '{other} lets go or steps back'],
		['Wide', 'the camera draws back; the landmark returns'],
		['Wide', 'moonlight replaces the last of the dusk'],
		['Medium', 'hold on {lead}'],
		['Wide', '{all} small again in the wide'],
		['Wide', 'the final frame rests; nothing moves but the wind'],
	]
};

function storyboard(p: { title: string; who: string[]; place: string; seconds: number; moves: string[]; sound: string }): KlingBeat[] {
	const total = Math.min(72, Math.max(36, Math.round((p.seconds * 72) / 30 / 4) * 4));
	const per = total / 4;
	const lead = p.who[0] ?? 'the figure';
	const other = p.who[1] ?? 'the world around them';
	const fill = (t: string) =>
		t
			.replace('{place}', p.place)
			.replace('{all}', p.who.length ? p.who.join(' and ') : 'the figure')
			.replaceAll('{lead}', lead)
			.replaceAll('{other}', other)
			.replace('{title}', `“${p.title}”`)
			.replace('{sound}', p.sound.split(',')[0]);
	const out: KlingBeat[] = [];
	const span = acts(p.seconds);
	for (const act of [1, 2, 3, 4] as const) {
		const [a, b] = span[act - 1];
		const list = BEATS[act];
		for (let i = 0; i < per; i++) {
			// Spread the act's templates over its panels, in order, so the arc of each act survives any count.
			const [size, text] = list[Math.floor((i * list.length) / per)];
			const shot = (act - 1) * 2 + (i < per / 2 ? 1 : 2);
			out.push({
				n: out.length + 1,
				at: Math.round((a + ((b - a) * i) / per) * 10) / 10,
				act,
				shot,
				move: i === 0 ? p.moves[act - 1] : i === Math.ceil(per / 2) ? 'the same move, carried on' : undefined,
				size,
				text: fill(text)
			});
		}
	}
	return out;
}

export function storyboardMarkdown(beats: KlingBeat[]): string {
	const L = ['# Storyboard', '', 'Review only: not sent to Kling. Two long connected shots per act.', ''];
	let shot = 0;
	for (const b of beats) {
		if (b.shot !== shot) {
			shot = b.shot;
			L.push('', `## Shot ${shot} (Act ${b.act})${b.move ? `: ${b.move}` : ''}`, '');
		}
		L.push(`${b.n}. ${b.at.toFixed(1)} s · ${b.size}: ${b.text}`);
	}
	return L.join('\n') + '\n';
}

/** One person's look in two sentences, from their own visual-canon block (people.ts and visual-canon.json together). */
function castLine(id: string, year?: number): string {
	const text = buildCanon([id], year != null ? { year } : {}).text.replace(/^CANON — /, '');
	const own = text.split(' | ').find((seg) => seg !== CANON.faces?.common && !/^[A-Z ]{4,}:/.test(seg)) ?? '';
	// The block speaks to a still generator ("FACE from attached /ch_x.png"): keep only the sentences that describe.
	const clean = own
		.replace(/^[^a-z]*? — /, '')
		.replace(/\s*\([^)]*attached[^)]*\)/gi, '')
		.replace(/\s+/g, ' ')
		.trim();
	return clean
		.split(/(?<=\.)\s/)
		.filter((x) => !/attached|\/\w+\.(png|jpe?g)|invent a new pose|^#[0-9a-f]{3,8}\b|^Never:/i.test(x))
		.map((x) => x.replace(/^(Dress|Look|Carry): /, ''))
		.slice(0, 2)
		.join(' ');
}

/* ---------- the packet ---------- */

export function buildPacket(ids: string[], opts: { seconds?: number; ratio?: KlingRatio } = {}): KlingPacket {
	const starts = ids.map((id) => BYID.get(id)).filter((a): a is ConceptArt => !!a);
	if (!starts.length) throw new Error('No concept picture with those ids');
	const main = starts[0];
	const ratio = opts.ratio ?? ratioFor(main.ratio);
	const seconds = opts.seconds ?? 10;
	const skip = new Set(starts.map((a) => a.id));
	const year = starts.find((a) => a.year != null)?.year;
	const themes = [...new Set(starts.flatMap((a) => a.themes ?? []))];
	const people = [...new Set(starts.flatMap(peopleOf))];
	const places = [...new Set(starts.flatMap(placesOf))];
	const warnings: string[] = [];

	const startRefs: KlingRef[] = starts.map((a, i) => ({
		label: `${i ? 'End' : 'Start'} frame: ${a.title}`,
		for: a.id,
		src: bucketSrc(a),
		kind: 'start'
	}));
	for (const a of starts) {
		const off = Math.abs((a.ratio ?? 1) - RATIO_NUM[ratio]) / RATIO_NUM[ratio];
		if (off > 0.12) warnings.push(`“${a.title}” is ${a.ratio?.toFixed(2)}:1, not ${ratio}; Kling will crop it. Expand or crop the frame first.`);
	}

	const refs: KlingRef[] = [];
	const facts: KlingFact[] = [];
	const cast: { id: string; name: string; look: string }[] = [];
	const nevers: string[] = [];
	const canonIds = [...people, ...places.filter((id) => CANON.places?.[id]).map((id) => `place:${id}`)];
	const canon = canonIds.length ? buildCanon(canonIds, year != null ? { year } : {}) : { refs: [], text: '' };

	for (const id of people) {
		const p = byId.get(id)!;
		const c = CANON.characters?.[id] as Record<string, unknown> | undefined;
		const name = p.name;
		cast.push({ id, name, look: castLine(id, year) || `${p.title ?? name}.` });
		for (const n of ((c?.never as unknown[]) ?? []).slice(0, 3)) {
			const t = typeof n === 'string' ? n : (n as { text?: string })?.text;
			if (t) nevers.push(t);
		}
		const nf = noteFacts(id);
		facts.push({ for: id, name: `${name}${p.korean ? ` ${p.korean}` : ''}`, lines: [...nf.lines, ...ruleFacts(id)], note: nf.note });
		let found = 0;
		for (const r of canon.refs) {
			if (!r.includes(id)) continue;
			const what = /\/bn_/.test(r) ? 'hair ornament' : /\/obj_/.test(r) ? 'object' : /\/ref_/.test(r) ? 'reference' : 'character board';
			const ref = staticRef(r, `${name}: ${what}`, id, 'person');
			if (ref) refs.push(ref), found++;
		}
		for (const a of portraitsOf(id, skip)) {
			refs.push({ label: `${name}: concept portrait${a.grade ? ` (${a.grade}★)` : ''}`, for: id, src: bucketSrc(a), kind: 'person' });
			found++;
		}
		if (!found) warnings.push(`No reference picture found for ${name}; the start frame is the only guide to their look.`);
	}
	for (const id of places) {
		const pl = PLACES[id];
		const nf = noteFacts(id);
		facts.push({ for: `place:${id}`, name: `${pl.name}${pl.korean ? ` ${pl.korean}` : ''}`, lines: [pl.blurb, ...nf.lines].filter(Boolean), note: nf.note });
		const cp = CANON.places?.[id] as { board?: string; refs?: string[] } | undefined;
		for (const r of [cp?.board, ...(cp?.refs ?? [])].filter((x): x is string => !!x)) {
			const ref = staticRef(r, `${pl.name}: place board`, `place:${id}`, 'place');
			if (ref && !refs.some((x) => x.src === ref.src)) refs.push(ref);
		}
	}
	// Kit boards the canon attached (costume charts, crowns, flags, swords) that no person or place claimed.
	for (const r of canon.refs) {
		if (refs.some((x) => x.src === r)) continue;
		const word = path.basename(r).replace(/\.\w+$/, '').replace(/^(pl|ref|obj)_/, '').replace(/[_-]+/g, ' ');
		const ref = r.startsWith('/pl_') ? staticRef(r, `Place board: ${word}`, 'canon', 'place') : staticRef(r, `Kit: ${word}`, 'canon', 'kit');
		if (ref) refs.push(ref);
	}

	const prompt = buildPrompt({ starts, cast, places, themes, seconds, ratio, nevers: [...new Set(nevers)].slice(0, 6), year });
	const board = storyboard({
		title: main.title,
		who: cast.map((c) => c.name),
		place: places.map((id) => PLACES[id]?.name).filter(Boolean).join(', ') || 'the place in the frame',
		seconds,
		moves: MOVES[pick(themes, MOVES)],
		sound: SOUNDS[pick(themes, SOUNDS)]
	});
	if (prompt.length > 2500) warnings.push(`The prompt is ${prompt.length} characters; Kling reads about 2,500. Trim the cast lines.`);
	const slug = `${main.id}-${new Date().toISOString().slice(0, 10)}`;
	return { slug, title: main.title, ratio, seconds, starts: startRefs, refs, facts, canon: canon.text, prompt, storyboard: board, warnings };
}

/* ---------- saving ---------- */

function packetMarkdown(p: KlingPacket, prompt: string, refs: KlingRef[], saved: Map<KlingRef, string>): string {
	const L = [`# Kling packet: ${p.title}`, '', `Ratio ${p.ratio} · ${p.seconds} s · made ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, ''];
	L.push('## Upload', '');
	for (const r of [...p.starts, ...refs]) L.push(`- ${saved.get(r) ?? r.src}: ${r.label}`);
	L.push('', '## Prompt', '', '```', prompt, '```', '');
	if (p.warnings.length) L.push('## Check first', '', ...p.warnings.map((w) => `- ${w}`), '');
	L.push('## Facts', '');
	for (const f of p.facts) {
		L.push(`### ${f.name}`, '');
		for (const l of f.lines) L.push(`- ${l}`);
		if (f.note) L.push(`- Note: \`${f.note}\``);
		L.push('');
	}
	if (p.canon) L.push('## Visual canon', '', p.canon, '');
	return L.join('\n');
}

async function fetchTo(src: string, file: string): Promise<boolean> {
	try {
		const res = await fetch(src);
		if (!res.ok) return false;
		fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
		return true;
	} catch {
		return false;
	}
}

/** Writes the packet to ~/Downloads/kling-packets/<slug>/: the pictures numbered in upload order, prompt.txt and packet.md. */
export async function savePacket(p: KlingPacket, prompt: string, keep: string[], board?: KlingBeat[]): Promise<{ dir: string; missing: string[] }> {
	const dir = path.join(os.homedir(), 'Downloads', 'kling-packets', p.slug);
	fs.mkdirSync(dir, { recursive: true });
	const refs = p.refs.filter((r) => keep.includes(r.src));
	const saved = new Map<KlingRef, string>();
	const missing: string[] = [];
	let n = 0;
	for (const r of [...p.starts, ...refs]) {
		n++;
		const ext = path.extname(r.file ?? new URL(r.src, 'http://x').pathname) || '.jpg';
		const name = `${String(n).padStart(2, '0')}-${r.label.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 48)}${ext}`;
		const out = path.join(dir, name);
		const ok = r.file ? (fs.copyFileSync(r.file, out), true) : await fetchTo(r.src, out);
		if (ok) saved.set(r, name);
		else missing.push(r.label);
	}
	fs.writeFileSync(path.join(dir, 'prompt.txt'), prompt + '\n');
	fs.writeFileSync(path.join(dir, 'packet.md'), packetMarkdown(p, prompt, refs, saved));
	fs.writeFileSync(path.join(dir, 'storyboard.md'), storyboardMarkdown(board ?? p.storyboard));
	return { dir, missing };
}
