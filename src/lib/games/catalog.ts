import type { GameMeta } from './core/types';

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

/** Any game or tool by id, the hidden ones too. */
export function gameById(id: string): GameMeta | undefined {
	return ALL.find((g) => g.id === id);
}
