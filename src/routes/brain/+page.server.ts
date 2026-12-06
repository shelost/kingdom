import { askMarkdown } from '$lib/askMarkdown';
import { buildBrain, linkNotes } from '$lib/brain';
import { BRAIN_FILES } from '$lib/brainSource';
import type { PageServerLoad } from './$types';

/** `/brain` shows the notes in `docs/brain/`, rendered once here so the page ships no markdown parser. */
export const load: PageServerLoad = () => {
	const brain = buildBrain(BRAIN_FILES);
	const known = new Set(brain.notes.map((n) => n.id));
	const render = (note: { id: string; folder: string; body: string }) =>
		linkNotes(askMarkdown(note.body), note.folder, known, (id) => `?note=${encodeURIComponent(id)}`);
	return {
		intro: brain.intro && { ...brain.intro, html: render(brain.intro) },
		folders: brain.folders.map((f) => ({ ...f, notes: f.notes.map(({ body: _body, ...n }) => n) })),
		notes: brain.notes.map((n) => ({ ...n, html: render(n) }))
	};
};
