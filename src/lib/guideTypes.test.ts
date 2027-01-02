import { describe, expect, it } from 'vitest';
import { guidePlain, parseGuide } from './guideTypes';

const NEXT = '{"type":"followups","items":["Who is {Bidam}\'s mother?","What does \\"gukseon\\" mean?"]}';
const ITEMS = ["Who is {Bidam}'s mother?", 'What does "gukseon" mean?'];
const KIN = '{"type":"kin","a":"yushin","b":"bidam"}';
const fence = (json: string, lang = 'widget') => `\`\`\`${lang}\n${json}\n\`\`\``;
const kinds = (s: string, live = false) => parseGuide(s, live).segments.map((x) => x.kind);

describe('parseGuide', () => {
	it('reads fenced cards between paragraphs', () => {
		const { segments, followups } = parseGuide(`They are cousins.\n\n${fence(KIN)}\n\nMore.\n\n${fence(NEXT)}`);
		expect(segments.map((s) => s.kind)).toEqual(['text', 'widget', 'text']);
		expect(followups).toEqual(ITEMS);
	});

	it.each([
		['on the last paragraph', `They are cousins. ${NEXT}`],
		['on a line of its own', `They are cousins.\n\n${NEXT}\n`],
		['in a json fence', `They are cousins.\n\n${fence(NEXT, 'json')}`],
		['in a fence with no language', `They are cousins.\n\n${fence(NEXT, '')}`],
		['in a fence on one line', `They are cousins.\n\n\`\`\`widget ${NEXT} \`\`\``],
		['under the bare word widget', `They are cousins.\n\nwidget\n${NEXT}`],
		['with spaces in the JSON', `They are cousins. ${NEXT.replace('{"type":', '{ "type" : ')}`]
	])('finds follow-ups %s', (_, answer) => {
		const { segments, followups } = parseGuide(answer);
		expect(followups).toEqual(ITEMS);
		expect(segments).toHaveLength(1);
		expect(segments[0].kind === 'text' && segments[0].text.trim()).toBe('They are cousins.');
		expect(guidePlain(answer)).toBe('They are cousins.');
	});

	it.each(['Who is Jumong?\nWhere is Wirye?\nWho is Biryu?', '- Who is Jumong?\n- Where is Wirye?\n- Who is Biryu?', '1. Who is Jumong?\n2. Where is Wirye?\n3. Who is Biryu?'])(
		'takes questions written as plain lines: %s',
		(tail) => {
			const { segments, followups } = parseGuide(`She is his grandmother.\n\n${fence(KIN)}\n\n${tail}`);
			expect(followups).toEqual(['Who is Jumong?', 'Where is Wirye?', 'Who is Biryu?']);
			expect(segments.map((x) => x.kind)).toEqual(['text', 'widget']);
		}
	);

	it('leaves one question, and a paragraph with questions in it, in the prose', () => {
		for (const s of ['Who knows?', 'He asked her once.\n\nWas it love?', 'He asked:\nWas it love?\nShe left.'])
			expect(parseGuide(s).followups).toEqual([]);
	});

	it('keeps the prose after a bare card', () => {
		expect(kinds(`Before. ${KIN} After. ${NEXT}`)).toEqual(['text', 'widget', 'text']);
	});

	it.each([`They are cousins. ${NEXT}`, `They are cousins.\n\n${fence(NEXT)}`, `They are cousins.\n\n${fence(NEXT, 'json')}`])(
		'never shows raw JSON while it streams: %s',
		(answer) => {
			for (let i = 1; i <= answer.length; i++) {
				const text = parseGuide(answer.slice(0, i), true).segments.flatMap((s) => (s.kind === 'text' ? [s.text] : []));
				expect('They are cousins.').toContain(text.join('').trim().replace(/`{1,2}$/, '').trim());
			}
		}
	);

	it('drops a card the answer was cut off in', () => {
		expect(parseGuide(`They are cousins. ${NEXT.slice(0, 40)}`)).toEqual({
			segments: [{ kind: 'text', text: 'They are cousins. ' }],
			followups: []
		});
	});

	it('leaves other braces and code alone', () => {
		const answer = 'A set {a, b} and `{"type":"tree"}` stay.';
		expect(parseGuide(answer, true).segments).toEqual([{ kind: 'text', text: answer }]);
	});
});
