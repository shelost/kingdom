import { beforeAll, describe, expect, it } from 'vitest';
import { askFind, askSystem } from './askContext';
import { openLibrary } from './askCorpus';
import { kinOf } from './askKin';

const ties = (q: string) => askSystem(askFind(q, '', ''), [], 'English').match(/## Family tree[\s\S]*?(?=\n\n## |$)/)?.[0] ?? '';
const named = (q: string) => askFind(q, '', '').named;

describe('the family tie a question asks for', () => {
	beforeAll(() => openLibrary(false));

	it.each(['how are onjo and yuhwa related', 'How are Onjo and Yuhwa related?', 'HOW ARE ONJO AND YUHWA RELATED', 'is lady yuhwa onjos grandmother', "is yuhwa onjo's grandma", '온조와 유화는 무슨 사이예요?'])(
		'reaches her however it is typed: %s',
		(q) => expect(ties(q)).toMatch(/ASKED: .*(Onjo's \(onjo\) grandmother|Lady Yuhwa's \(yuhwa\) grandson)/)
	);

	it('says so when the tree holds no tie, and never stays silent', () => {
		expect(ties('how is gyebek related to yushin')).toMatch(/ASKED: .*records no tie of blood or marriage/);
	});

	it('tells a tie by marriage', () => {
		expect(ties('how are chunchu and yushin related')).toMatch(/ASKED: .*married to/);
	});

	it('keeps a half-brother out of the other father’s line', () => {
		expect(kinOf('onjo', 'biryu')?.en).toBe('brother');
		expect(kinOf('haemosu', 'biryu')).toBeNull();
	});

	it('reads a slip in a long name, and leaves plain words alone', () => {
		expect(['who is chunchuu', 'tell me about yusin', 'who was gyebeck'].map((q) => named(q)[0])).toEqual(['chunchu', 'yushin', 'gyebek']);
		expect(named('list all the gods')).toEqual(['pantheon']);
		expect(named('did chunchu ever go to the sky or wear gold')).toEqual(['chunchu']);
	});
});
