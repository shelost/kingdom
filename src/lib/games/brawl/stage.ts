/**
 * The wall walk, as numbers. Nothing here knows about three.js: the rules stand on it, the tests
 * read it, and the scene builds its stone and timber to these same measures.
 *
 * The play plane is z = 0: x runs along the wall, y is up, and the walk itself is y = 0.
 * Metres throughout; a fighter is about 1.75 tall.
 */

export type Plat = {
	/** A name for the scene and the tests. */
	id: 'walk' | 'west' | 'east' | 'beacon';
	x0: number;
	x1: number;
	y: number;
	/**
	 * The walk is stone: nothing passes it, and its end faces go on down.
	 * The rest are boards and a ledge: jumped up through from below, dropped through from above.
	 */
	solid: boolean;
};

export const WALK: Plat = { id: 'walk', x0: -11, x1: 11, y: 0, solid: true };

export const PLATS: readonly Plat[] = [
	WALK,
	// two timber hoardings, one to each side
	{ id: 'west', x0: -8.6, x1: -3.6, y: 3.1, solid: false },
	{ id: 'east', x0: 3.6, x1: 8.6, y: 3.1, solid: false },
	// the lip of the beacon tower, higher still
	{ id: 'beacon', x0: -2.3, x1: 2.3, y: 6, solid: false }
];

/** Past these lines a fighter is gone, whichever way they went. */
export const BLAST = { left: -26, right: 26, top: 20, bottom: -11 } as const;

/** Where the two stand when the bout opens. */
export const STARTS: readonly [number, number] = [-4.5, 4.5];

/** Where each comes back after a fall: in the air above their own hoarding. */
export const RETURNS: readonly [{ x: number; y: number }, { x: number; y: number }] = [
	{ x: -6.1, y: 8.6 },
	{ x: 6.1, y: 8.6 }
];

/** How far past a board's end a foot still finds it. */
export const TOE = 0.2;
