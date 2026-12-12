import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cardLayout, cardTree, wordsFit, type CardSpec } from './card';
import { hanjaFiles } from './hanja';
import { dataUri, imageSize, renderCard, type CardFont } from './render';

const file = (path: string) => new Uint8Array(readFileSync(path));
const font = (pkg: string, name: string) => file(`node_modules/@fontsource/${pkg}/files/${name}`);

const FONTS: CardFont[] = [
	{ name: 'Platypi', data: font('platypi', 'platypi-latin-600-normal.woff'), weight: 600, style: 'normal' },
	{ name: 'Platypi', data: font('platypi', 'platypi-latin-400-italic.woff'), weight: 400, style: 'italic' },
	{ name: 'Noto Serif KR', data: font('noto-serif-kr', 'noto-serif-kr-korean-700-normal.woff'), weight: 700, style: 'normal' }
];

const WORDS: CardSpec = { kicker: 'God · Sun', title: 'Haemosu', korean: '해모수', hanja: '解慕漱', line: 'Stopped the chariot exactly once.', color: '#c30000' };

describe('share card', () => {
	it('reads the size of a PNG and of a JPEG', () => {
		const portrait = file('static/ch_haemosu.png');
		expect(imageSize(portrait)).toMatchObject({ type: 'png', width: 1000, height: 1500 });
		expect(imageSize(new Uint8Array([1, 2, 3, 4, 5]))).toBeNull();
	});

	it('stands a tall picture as a portrait, fills the card with a wide one, and does without when there is none', () => {
		const data = 'data:image/png;base64,';
		expect(cardLayout(WORDS)).toBe('plain');
		expect(cardLayout({ ...WORDS, image: { data, width: 1000, height: 1500 } })).toBe('portrait');
		expect(cardLayout({ ...WORDS, image: { data, width: 1200, height: 800 } })).toBe('backdrop');
	});

	it('never lets a long title or line run off the card', () => {
		const long = { ...WORDS, title: 'T'.repeat(300), line: 'word '.repeat(200) };
		const text = JSON.stringify(cardTree(long));
		expect(text).not.toContain('T'.repeat(80));
		expect(text).toContain('…');
	});

	it('keeps a long kicker on one line by setting it smaller, then cutting it', () => {
		const kickerOf = (kicker: string) => {
			// on a still the column is at its narrowest for a wide card
			const text = JSON.stringify(cardTree({ ...WORDS, kicker, image: { data: 'data:image/png;base64,', width: 1200, height: 800 } }));
			return { size: Number(text.match(/"fontSize":(\d+),"fontWeight":600,"color":"#d8b26a"/)?.[1]), text };
		};
		expect(kickerOf('God · Sun').size).toBe(21);
		const long = kickerOf('Spring and Autumn China · 694–632 BC');
		expect(long.size).toBeLessThan(21);
		expect(long.text).toContain('SPRING AND AUTUMN CHINA · 694–632 BC');
		expect(kickerOf('word '.repeat(40)).text).toContain('…');
	});

	it('shrinks the title until the words stand clear of the seal', () => {
		const data = 'data:image/png;base64,';
		const tall: CardSpec = {
			kicker: 'Spring and Autumn China · 694–632 BC',
			title: 'Spring & Autumn and the Hundred Schools of Thought',
			korean: '춘추오패',
			hanja: '春秋五覇',
			line: 'word '.repeat(60),
			color: '#3a8f4c'
		};
		for (const image of [undefined, { data, width: 1000, height: 1500 }, { data, width: 1200, height: 800 }]) {
			expect(wordsFit({ ...tall, image })).toBe(true);
		}
	});

	it('finds the files of the printed face that hold a word’s hanja', () => {
		const css = readFileSync('node_modules/@fontsource/noto-serif-kr/700.css', 'utf8');
		const files = hanjaFiles('春秋五覇', css);
		expect(files.length).toBeGreaterThan(0);
		expect(files.length).toBeLessThanOrEqual(4);
		for (const name of files) expect(() => font('noto-serif-kr', name)).not.toThrow();
		expect(hanjaFiles('Haemosu 해모수', css)).toEqual([]);
		expect(hanjaFiles('春秋五覇戰國七雄三國志演義', css, 2)).toHaveLength(2);
	});

	it('draws a JPEG of 1200 by 630 with a portrait on it', async () => {
		const portrait = file('static/ch_haemosu.png');
		const size = imageSize(portrait)!;
		const jpeg = await renderCard(
			{ ...WORDS, image: { data: dataUri(portrait, size.type), width: size.width, height: size.height }, seal: dataUri(file('static/samhan_logo.png'), 'png') },
			FONTS
		);
		expect(imageSize(jpeg)).toEqual({ type: 'jpeg', width: 1200, height: 630 });
		expect(jpeg.length).toBeLessThan(600_000);
	}, 30_000);
});
