import type { GameCategory, GameMeta, Text } from './core/types';

/**
 * Every game on the hub. A game joins by having a `meta.ts` in its own folder; nothing here is
 * edited to add one, so two games built side by side never touch the same file.
 */

const found = import.meta.glob<{ default: GameMeta }>('./*/meta.ts', { eager: true });

const ALL: GameMeta[] = Object.values(found)
	.map((m) => m.default)
	.sort((a, b) => a.order - b.order);

/** The games the hub lists. */
export const GAMES: GameMeta[] = ALL.filter((g) => !g.hidden);

/** The hub's shelves, in order. */
export const CATEGORIES: { id: GameCategory; en: string; ko: string; note: Text }[] = [
	{ id: 'fighters', en: 'Fighters', ko: '대전', note: { en: 'One against one, in three dimensions or two.', ko: '일대일 승부, 3D와 2D.' } },
	{
		id: 'open',
		en: 'Open World',
		ko: '열린 세계',
		note: { en: 'One world to roam, by land, by sea and by air. Step from one to the next from inside any of them.', ko: '땅과 바다와 하늘로 누비는 하나의 세계. 어느 쪽에서든 다른 쪽으로 바로 건너갑니다.' }
	},
	{ id: 'other', en: 'Other', ko: '기타', note: { en: 'A game for each tale that asked for its own.', ko: '저마다의 이야기가 청한 놀이들.' } },
	{ id: 'real', en: 'Real Games', ko: '전통 놀이', note: { en: 'Games people really played, with someone to play them against.', ko: '실제로 즐기던 놀이를, 마주 앉을 상대와 함께.' } }
];

/** The games on one shelf, in hub order. */
export function gamesIn(category: GameCategory): GameMeta[] {
	return GAMES.filter((g) => g.category === category);
}

/** Any game or tool by id, the hidden ones too. */
export function gameById(id: string): GameMeta | undefined {
	return ALL.find((g) => g.id === id);
}

/** Where a game is played: its own route if it has one. */
export function gameHref(g: GameMeta): string {
	return g.href ?? `/games/${g.id}`;
}

/** The game last opened on this device, so the hub comes back to it. */
const LAST = 'kfa.games.last';

/** Note that a game was opened (the hub features it next time). */
export function rememberGame(id: string): void {
	try {
		localStorage.setItem(LAST, id);
	} catch {
		/* private mode, or no storage */
	}
}

/** The game last opened here, if it is still on the hub. */
export function lastGame(): GameMeta | undefined {
	try {
		const id = localStorage.getItem(LAST);
		return id ? GAMES.find((g) => g.id === id) : undefined;
	} catch {
		return undefined;
	}
}
