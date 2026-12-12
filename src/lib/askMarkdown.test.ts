import { describe, expect, it } from 'vitest';
import { askMarkdown, modelMarkdown } from './askMarkdown';

describe('modelMarkdown', () => {
	it('shows raw HTML as text instead of running it', () => {
		for (const bad of [
			'<img src=x onerror =alert(1)>',
			'<script>alert(1)</script>',
			'hello <iframe src="https://example.com"></iframe> there',
			'<form action="javascript:alert(1)"><button>go</button></form>',
			"<a href='javascript:alert(1)'>x</a>",
			'<svg onload=alert(1)>'
		]) {
			const html = modelMarkdown(bad);
			expect(html, bad).not.toMatch(/<(img|script|iframe|form|button|a|svg)\b/i);
			expect(html, bad).toContain('&lt;');
		}
	});

	it('keeps links to the web and to our own pages, and defuses the rest', () => {
		expect(modelMarkdown('[Gyebek](/wiki?id=gyebek)')).toContain('href="/wiki?id=gyebek"');
		expect(modelMarkdown('[source](https://db.history.go.kr/x)')).toContain('href="https://db.history.go.kr/x"');
		expect(modelMarkdown('[x](javascript:alert(1))')).not.toMatch(/javascript:/i);
		expect(modelMarkdown('[x](JaVaScRiPt:alert(1))')).not.toMatch(/javascript:/i);
		expect(modelMarkdown('[x](data:text/html,<b>hi</b>)')).not.toMatch(/href="data:/i);
		expect(modelMarkdown('[x](//evil.example/a)')).toContain('href="#"');
		expect(modelMarkdown('![x](javascript:alert(1))')).not.toMatch(/javascript:/i);
	});

	it('still renders ordinary markdown', () => {
		const html = modelMarkdown('**Yushin** took the field.\n\n- one\n- two\n\n> a record');
		expect(html).toContain('<strong>Yushin</strong>');
		expect(html).toContain('<li>one</li>');
		expect(html).toContain('<blockquote>');
	});
});

describe('askMarkdown', () => {
	it('keeps the HTML our own notes use', () => {
		expect(askMarkdown('a <span class="hanja">未詳</span> b')).toContain('<span class="hanja">未詳</span>');
	});
});
