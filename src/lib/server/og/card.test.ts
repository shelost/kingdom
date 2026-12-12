import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cardLayout, cardTree, type CardSpec } from './card';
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
