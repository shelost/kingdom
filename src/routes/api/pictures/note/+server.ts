import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { FALL_THROUGH, providers } from '$lib/server/llm';
import { requireEditor } from '$lib/server/editor';
import { CONCEPT_ERAS, CONCEPT_NATIONS, CONCEPT_THEMES } from '$lib/concept';
import { PEOPLE, byId } from '$lib/people';
import { chapters } from '$lib/story';
import { cleanEdit, type PictureEdit } from '$lib/pictureEdits';

/**
 * A note in words about one picture ("this is actually 660, and it is Gyebek, not Kim Yushin")
 * turned into an edit of its fields. The model is given the picture as it stands and every id it
 * may use (ages, sub-eras, nations, themes, episodes, and the characters the note seems to name);
 * what it returns is cleaned to those ids before the page sees it. Editor only: it spends the key.
 */

type Current = {
	title?: string;
	subject?: string;
	year?: number;
	era?: string;
	sub?: string;
	episode?: string;
	people?: string[];
	nations?: string[];
	themes?: string[];
	kind?: string;
	source?: string;
};

const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Characters the note names, by full name, Korean name, alias, or a distinctive last word of the name. */
export function namedIn(note: string): string[] {
	const text = ` ${fold(note)} `;
	const hit = (w: string | undefined) => {
		if (!w) return false;
		const f = fold(w).trim();
		if (f.length < 3) return false;
		return /[가-힣]/.test(f) ? text.includes(f) : new RegExp(`[^a-z]${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z]`).test(text);
	};
	const out: string[] = [];
	for (const p of PEOPLE) {
		const last = p.name.split(/\s+/).at(-1);
		if (
			hit(p.name) ||
			hit(p.korean) ||
			(p.aliases ?? []).some(hit) ||
			(last && last.length >= 4 && last !== p.name && hit(last))
		)
			out.push(p.id);
		if (out.length >= 40) break;
	}
	return out;
}

const SYSTEM = `You keep the catalogue of pictures for "King for All", a Korean epic told from the first gods to the end of the Three Kingdoms.
The editor writes a short note about one picture. Turn the note into changes to the picture's record.

Answer with one JSON object: {"edit": {...}, "summary": "..."}.
- "edit" holds only the fields the note changes or makes clear. Leave every other field out.
- Fields: "title" (a short specific English label that names who and what: "Gyebek's last stand at Hwangsan", not "A Baekje general"), "subject" (who or what it shows, in words), "year" (an integer, negative for BC), "era" and "sub" (ids from the ages list), "episode" (an exact title from the episode list), "people" (character ids from the candidates, the main one first; give the whole new list), "nations" (ids from the nations list; give the whole new list), "themes" (ids from the themes list; give the whole new list).
- When the year changes, set "era" and "sub" to the age and sub-era that hold that year, or null when none does. When the people change, rewrite the title and subject to match, and set nations from the people's kingdoms if the note does not say otherwise.
- Use only the ids given. If the note names someone who is not among the candidates, say so in the summary and leave people as they are.
- "summary": one short sentence in plain English saying what changed, e.g. "Moved to 660 and relabelled as Gyebek."`;

export const POST: RequestHandler = async ({ request, cookies }) => {
	requireEditor(cookies);
	const body = (await request.json().catch(() => null)) as { note?: unknown; current?: Current } | null;
	const note = typeof body?.note === 'string' ? body.note.trim() : '';
	if (!note || note.length > 1200) error(400, 'Write a note of up to 1200 characters');
	const current = body?.current ?? {};
	const list = providers();
	if (!list.length) error(503, 'No model key on this server: set OPENAI_API_KEY or OPENROUTER_API_KEY');

	const candidates = [...new Set([...(current.people ?? []), ...namedIn(note)])].flatMap((id) => {
		const p = byId.get(id);
		return p ? [`${p.id}: ${p.name}${p.korean ? ` (${p.korean})` : ''}${p.kingdom ? `, ${p.kingdom}` : ''}${p.born != null ? `, born ${p.born}` : ''}`] : [];
	});
	const ages = CONCEPT_ERAS.map(
		(e) =>
			`${e.id}: ${e.en} (${e.span}${e.from != null ? `; years ${e.from} to ${e.to}` : ''})` +
			(e.subs?.length ? `\n  subs: ${e.subs.map((s) => `${s.id} = ${s.en}${s.from != null ? ` [${s.from}–${s.to}]` : ''}`).join('; ')}` : '')
	).join('\n');
	const eps = chapters.flatMap((c) => c.entries.map((e) => `${e.title} (${e.year})`)).join('; ');
	const user = [
		`The picture now:\n${JSON.stringify(current)}`,
		`The note:\n${note}`,
		`Ages:\n${ages}`,
		`Nations: ${CONCEPT_NATIONS.map((n) => `${n.id} = ${n.en}`).join('; ')}`,
		`Themes: ${CONCEPT_THEMES.map((t) => `${t.id} = ${t.en}`).join('; ')}`,
		`Episodes: ${eps}`,
		`Character candidates:\n${candidates.join('\n') || '(none matched the note)'}`
	].join('\n\n');

	const failures: string[] = [];
	for (const p of list) {
		const res = await fetch(p.url, {
			method: 'POST',
			headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
			body: JSON.stringify({
				model: p.model,
				response_format: { type: 'json_object' },
				temperature: 0.2,
				messages: [
					{ role: 'system', content: SYSTEM },
					{ role: 'user', content: user }
				]
			})
		});
		if (!res.ok) {
			failures.push(`${p.name} ${res.status}`);
			if (FALL_THROUGH.includes(res.status)) continue;
			break;
		}
		const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
		let out: { edit?: unknown; summary?: unknown } = {};
		try {
			out = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
		} catch {
			error(502, 'The model answered in a shape I could not read');
		}
		const edit = keepKnown(cleanEdit(out.edit));
		edit.note = note;
		return json({ edit, summary: typeof out.summary === 'string' ? out.summary.slice(0, 300) : '' });
	}
	error(502, `The model did not answer. ${failures.join(' · ')}`);
};

/** Drop any id the catalogue does not know, so a model's guess never lands on the page. */
function keepKnown(e: PictureEdit): PictureEdit {
	if (e.people) e.people = e.people.filter((id) => byId.has(id));
	if (e.nations) e.nations = e.nations.filter((id) => CONCEPT_NATIONS.some((n) => n.id === id));
	if (e.themes) e.themes = e.themes.filter((id) => CONCEPT_THEMES.some((t) => t.id === id));
	if (e.era && !CONCEPT_ERAS.some((x) => x.id === e.era)) delete e.era;
	if (e.sub) {
		const era = CONCEPT_ERAS.find((x) => x.id === e.era);
		if (era && !era.subs?.some((s) => s.id === e.sub)) delete e.sub;
	}
	if (e.episode && !chapters.some((c) => c.entries.some((x) => x.title === e.episode))) delete e.episode;
	return e;
}
