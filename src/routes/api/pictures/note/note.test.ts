import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { OPENAI_API_KEY: 'test' } }));
vi.mock('$app/environment', () => ({ dev: true, browser: false }));

describe('picture note', () => {
	it('finds the characters a note names', async () => {
		const { namedIn } = await import('./namedIn');
		const ids = namedIn('This is actually the year 660 and depicts Gyebek instead of Kim Yushin');
		expect(ids).toContain('gyebek');
		expect(ids).toContain('yushin');
	});

	it('keeps only known ids from the model and records the note', async () => {
		const { POST } = await import('./+server');
		const answer = {
			edit: { year: 660, era: 'kingfall', sub: 'baekje', people: ['gyebek', 'not-a-person'], nations: ['baekje', 'atlantis'], title: 'Gyebek before Hwangsan' },
			summary: 'Moved to 660 and relabelled as Gyebek.'
		};
		vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer) } }] }))));
		const res = await POST({
			request: new Request('http://x', { method: 'POST', body: JSON.stringify({ note: 'It is 660 and Gyebek', current: { people: ['yushin'] } }) }),
			cookies: { get: () => undefined }
		} as never);
		const out = await res.json();
		expect(out.edit).toEqual({
			year: 660,
			era: 'kingfall',
			sub: 'baekje',
			people: ['gyebek'],
			nations: ['baekje'],
			title: 'Gyebek before Hwangsan',
			note: 'It is 660 and Gyebek'
		});
		expect(out.summary).toMatch(/Gyebek/);
	});
});
