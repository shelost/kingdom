import { Marked, marked, type Token } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/** Markdown → HTML for text we wrote ourselves (the brain notes, the document). Drops scripts and inline handlers. */
export function askMarkdown(src: string): string {
	const html = marked.parse(src, { async: false }) as string;
	return html
		.replace(/<script[\s\S]*?<\/script>/gi, '')
		.replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
		.replace(/\son\w+=("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
		.replace(/href="javascript:[^"]*"/gi, 'href="#"');
}

const escapeHtml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** An address a model may link to: the web, mail, or a page of ours. Nothing that runs. */
function safeHref(href: string): boolean {
	const h = href.trim();
	if (/^(https?:|mailto:)/i.test(h)) return true;
	return /^[/#?]/.test(h) && !h.startsWith('//');
}

/**
 * Model text is not ours: a reader's question, a crafted link or an outside record can steer
 * what it says. So its raw HTML is shown as text, never run, and its links go only to the web
 * or to our own pages.
 */
const untrusted = new Marked({
	gfm: true,
	breaks: true,
	walkTokens(token: Token) {
		if (token.type === 'html') token.text = escapeHtml(token.text);
		else if ((token.type === 'link' || token.type === 'image') && !safeHref(token.href)) token.href = '#';
	}
});

/** Markdown → HTML for what a model wrote (the guide's answers). */
export function modelMarkdown(src: string): string {
	return untrusted.parse(src, { async: false }) as string;
}
