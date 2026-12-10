import { askMarkdown } from '$lib/askMarkdown';
import source from '../../../docs/document.md?raw';
import type { PageServerLoad } from './$types';

export type DocumentPart = { kind: 'html'; html: string } | { kind: 'chart'; chart: string };

const slug = (text: string) =>
	text
		.replace(/<[^>]+>/g, '')
		.toLowerCase()
		.replace(/&[a-z#0-9]+;/g, '')
		.replace(/[^a-z0-9가-힣]+/g, '-')
		.replace(/^-|-$/g, '');

/**
 * `/document` is the long essay on the whole project, kept in `docs/document.md`.
 * Rendered once here, like the brain, so the page ships no markdown parser.
 * A paragraph that is only `{{chart:name}}` becomes a chart the page draws itself.
 */
export const load: PageServerLoad = () => {
	const toc: { id: string; title: string; level: number }[] = [];
	const seen = new Set<string>();
	const html = askMarkdown(source).replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, level: string, inner: string) => {
		let id = slug(inner) || 'section';
		while (seen.has(id)) id += '-';
		seen.add(id);
		toc.push({ id, title: inner.replace(/<[^>]+>/g, ''), level: Number(level) });
		return `<h${level} id="${id}">${inner}</h${level}>`;
	});

	const parts: DocumentPart[] = [];
	const marker = /<p>\{\{chart:([a-z]+)\}\}<\/p>/g;
	let last = 0;
	for (const m of html.matchAll(marker)) {
		parts.push({ kind: 'html', html: html.slice(last, m.index) });
		parts.push({ kind: 'chart', chart: m[1] });
		last = m.index + m[0].length;
	}
	parts.push({ kind: 'html', html: html.slice(last) });

	const words = source.split(/\s+/).filter(Boolean).length;
	return { parts, toc, words };
};
