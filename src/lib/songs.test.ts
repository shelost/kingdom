import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NEXT_SONGS, noteAt, SONGS, songForScene } from './songs';

const file = (name: string) => `static/songs/${name}`;
const hangul = (s: string) => s.replace(/[^가-힣]/g, '');

describe('songs', () => {
	const all = SONGS.flatMap((song) => song.choruses.map((chorus) => ({ song, chorus })));

	it('gives every chorus a sketch, two sheets and a download', () => {
		for (const { chorus } of all) {
			for (const name of [`${chorus.file}.mp3`, `${chorus.file}-wide.svg`, `${chorus.file}-narrow.svg`, `${chorus.file}.musicxml`]) {
				expect(existsSync(file(name)), name).toBe(true);
			}
			expect(chorus.score, chorus.file).toBeDefined();
		}
	});

	it('sings the words on the page, and lights one notehead at a time', () => {
		for (const { song, chorus } of all) {
			const words = hangul(song.words.map((w) => w.ko).join(''));
			for (const cut of ['wide', 'narrow']) {
				const svg = readFileSync(file(`${chorus.file}-${cut}.svg`), 'utf8');
				const sung = [...svg.matchAll(/class="syl">[\s\S]*?>([가-힣])</g)].map((m) => m[1]).join('');
				/* Kangrim's third chorus adds the bearers' answer; Chunchu's second repeats its last line. */
				expect(sung.replaceAll('어허', '').startsWith(words), `${chorus.file} ${cut}`).toBe(true);
				/* A run with no size of its own inherits Verovio's 0px, which once hid every flat. */
				expect(svg, `${chorus.file} ${cut}`).not.toMatch(/<tspan>[^<]/);
				expect(svg.match(/class="note"/g)?.length, `${chorus.file} ${cut}`).toBe(chorus.score.notes.length);
			}
			const { passes, notes } = chorus.score;
			notes.forEach(([from, long], i) => {
				expect(noteAt(chorus.score, passes[0] + from + long / 2)).toBe(i);
				expect(noteAt(chorus.score, passes[1] + from + long / 2)).toBe(i);
			});
			expect(noteAt(chorus.score, 0)).toBe(-1);
		}
	});

	it('links scenes and songs both ways', () => {
		for (const song of SONGS) {
			expect(songForScene(song.scene.id)?.id).toBe(song.id);
			expect(song.choruses.some((c) => c.id === song.pick.id)).toBe(true);
		}
		for (const next of NEXT_SONGS) expect(SONGS.some((s) => s.scene.id === next.scene.id), next.scene.id).toBe(false);
	});
});
