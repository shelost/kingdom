import { json, error } from '@sveltejs/kit';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { readJson, requireDev, serial, writeJson } from '$lib/server/jsonStore';

/**
 * Grades and removals for the concept wall (`/concept`, right-click or long-press a picture).
 * Dev only: it writes `src/lib/data/concept.json`, where agents read the grades back.
 * A removed picture is kept in the list with `hidden: true`; its file is left where it is.
 */
const FILE = path.resolve('src/lib/data/concept.json');
type Row = Record<string, unknown> & { id: string };
const read = () => readJson<Row[]>(FILE, (raw) => (Array.isArray(raw) ? (raw as Row[]) : []), () => []);
const run = serial();

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Concept grades');
	const body = (await request.json()) as { id?: unknown; grade?: unknown; hidden?: unknown };
	const id = typeof body.id === 'string' ? body.id : '';
	const hasGrade = 'grade' in body;
	const hasHidden = 'hidden' in body;
	const grade = body.grade;
	if (!id || (!hasGrade && !hasHidden)) error(400, 'Expected { id, grade? , hidden? }');
	if (hasGrade && grade !== null && !(Number.isInteger(grade) && (grade as number) >= 1 && (grade as number) <= 5))
		error(400, 'grade is 1 to 5, or null to clear it');
	if (hasHidden && typeof body.hidden !== 'boolean') error(400, 'hidden is true or false');

	const row = await run(async () => {
		const rows = await read();
		const at = rows.findIndex((r) => r.id === id);
		if (at < 0) error(404, `No concept picture "${id}"`);
		const next: Row = { ...rows[at] };
		if (hasGrade) {
			if (grade === null) delete next.grade;
			else next.grade = grade;
		}
		if (hasHidden) {
			if (body.hidden) next.hidden = true;
			else delete next.hidden;
		}
		rows[at] = next;
		await writeJson(FILE, rows);
		return next;
	});
	return json({ ok: true, row });
};
