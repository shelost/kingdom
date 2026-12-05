/**
 * Facts derived from the chronicle script, baked at build.
 *
 * The script (`virtual:story/blocks`) is most of the app's weight. Pages that
 * only need who appears where, an episode's length, or which stills sit in
 * which beat read these instead and never download it. In dev the module
 * computes them from the live script (see `storyFacts.build.ts`), so edits show
 * at once; the build runs the same code once and ships the JSON.
 */

import facts from 'virtual:story/facts';
import type { FirstBeat } from '$lib/firsts';

/**
 * One still in reading order: index in `entry.images`, beat, place in beat,
 * speakers near it, places named. The prose around it (`cueContext`) is left
 * out: only the author's grading view shows it, and that reads the live script.
 */
export type CueFact = [image: number, beat: number, inBeat: number, near: string[], places: string[]];

export interface StoryFacts {
	/** Person id → mention-weighted appearances (`appearanceCount`). */
	appearances: Record<string, number>;
	/** Episode title → people in it (`STORY_CAST` in wiki). */
	cast: Record<string, string[]>;
	/** Person id → how they enter the book (`firstsOf`). */
	firsts: [string, FirstBeat[]][];
	/** Episode title → reading order, for sorting arrivals. */
	firstsOrder: Record<string, number>;
	/** Episode id → words and the opening line for a card. */
	episodes: Record<string, { words: number; synopsis: { en: string; ko: string } }>;
	/** Speakers anywhere in an episode, `[chapter][entry]` over visible entries. */
	entryNear: string[][][];
	/** Stills per episode in gallery order, `[chapter][entry]` over visible entries. */
	cues: CueFact[][][];
	/** Slot ids the reader tucks (no anchor in the script). */
	tucked: string[];
}

export const STORY_FACTS = facts as unknown as StoryFacts;
