/** The trailer cut: the hook and the seven words first, then back to the beginning, fast. */
import { EMOTIONS, LINES, feel, type Beat } from './script';

const b = (id: string, dur: number, act: Beat['act'], text: { en: string; ko: string }, sound?: Beat['sound']): Beat => ({ id, dur, act, sound, ...text });

export const HOOK = {
	en: 'A country that does not count people as people. How is that meant to last a thousand years?',
	ko: '사람을 사람으로 세지 않는 나라. 그게 어떻게 천 년을 가겠느냐?'
};

export const COLD_OPEN: Beat[] = [
	b('hook', 6.5, 'age', HOOK, 'bell'),
	b('slam', 0.85 * 7 + 0.6, 'feel', { en: '', ko: '' }),
	b('but', 3.2, 'myth', { en: 'But the story starts long before any of them.', ko: '그러나 이야기는 그들 누구보다도 훨씬 먼저 시작된다.' }, 'gong'),
	b('tigers', 4.2, 'myth', LINES.tigers, 'bell'),
	b('heaven', 4.4, 'myth', LINES.heaven),
	b('love', 5, 'myth', LINES.love),
	b('wanggum', 5.2, 'myth', LINES.wanggum, 'gong'),
	b('invasion', 4.6, 'fall', LINES.invasion, 'roll'),
	b('refugees', 4.4, 'fall', LINES.refugees),
	b('three', 6.6, 'three', { en: 'Three great kingdoms rose among them: Goguryeo, Silla, Baekje. Together, Samhan.', ko: '그 가운데 세 큰 나라가 일어섰다. 고구려, 신라, 백제. 함께 일러 삼한.' }, 'drum'),
	b('century', 6, 'age', LINES.century, 'bell'),
	b('generation', 4, 'age', LINES.generation, 'roll'),
	...EMOTIONS.map((e) => feel(e.id, 5.4)),
	b('heard', 3.8, 'crown', LINES.heard, 'bell'),
	b('crown', 4.6, 'crown', LINES.crown, 'roll'),
	b('title', 5.5, 'crown', LINES.title, 'gong')
];

/** The painted plate each of the tale's sentences is told over. */
export const PLATES: Record<string, string> = {
	tigers: 'prologue-x-minhwa-tiger',
	heaven: 'prologue-x-mural-heaven',
	love: 'prologue-love-birch',
	wanggum: 'prologue-wanggum',
	invasion: 'prologue-x-woodcut-invasion',
	refugees: 'prologue-x-paper-refugees',
	goguryeo: 'prologue-goguryeo',
	silla: 'prologue-silla',
	baekje: 'prologue-baekje',
	samhan: 'prologue-seventh-century',
	century: 'prologue-seventh-century',
	generation: 'prologue-generation',
	every: 'prologue-x-seven-shadow',
	heard: 'prologue-x-seven-shadow',
	crown: 'prologue-wanggum',
	title: 'prologue-generation'
};
