import { PEOPLE } from '$lib/people';

/* Kept out of +server.ts: SvelteKit refuses any export from an endpoint but its handlers, and the live build fails on it. */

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
