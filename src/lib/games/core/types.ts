import type * as THREE from 'three';
import type { Input } from './input';
import type { Sound } from './audio';
import type { Labels } from './labels';

/**
 * The contract every game keeps. A game is a folder under `src/lib/games/<id>/` with a `meta.ts`
 * (what the hub shows) and a `game.ts` whose `start(ctx)` builds the scene and returns a handle.
 * The shell owns the canvas, the loop, input, sound, the HUD, pause and the result card; a game
 * owns its world and its rules. See `docs/games.md`.
 */

export type Text = { en: string; ko: string };
export const L = (en: string, ko: string): Text => ({ en, ko });

/** What a game stands on: the record, a legend, our own invention, or a mix told apart in the note. */
export type Basis = { kind: 'record' | 'legend' | 'invention' | 'mixed'; en: string; ko: string };

export type ButtonId = 'a' | 'b' | 'c' | 'd';

/** One row of the help card: the keys, and what they do. */
/**
 * One line of the help card. `keys` is what a keyboard player presses; `touch` is the same thing on a
 * phone (`{ en: 'Left thumb', ko: '왼손 엄지' }`), or null where a phone has no such control.
 */
export type Control = { keys: string; touch?: Text | null; en: string; ko: string };

/** What the thumbs get on a phone. Buttons sit in an arc at the right thumb, `a` nearest. */
export type TouchLayout = {
	/** The left thumb steers. */
	stick?: boolean;
	/** A drag on the right half looks around. */
	look?: boolean;
	buttons?: { id: ButtonId; en: string; ko: string }[];
};

export type GameStatus = 'ready' | 'soon';

/**
 * The shelf a game sits on in the hub. `open` is one open world in three mediums (land, sea, air):
 * those games carry a `medium` and the shell lets the player step from one to the next.
 */
export type GameCategory = 'fighters' | 'open' | 'other' | 'real';

export type GameMeta = {
	id: string;
	en: string;
	ko: string;
	/** One sentence on the hub card. */
	blurb: Text;
	/** The kind of game, in two or three words: the label on its card ("3D Fighter", "Tower Defense"). */
	genre: Text;
	category: GameCategory;
	/** For the open-world games: what you move through (Land, Sea, Air). It names the game on the switcher. */
	medium?: Text;
	/** For the real games: who you play with ("with Li Shimin"). */
	with?: Text;
	basis: Basis;
	/** A Material Symbols name. */
	icon: string;
	/** The card's colour. */
	tint: string;
	status: GameStatus;
	/** Place on the hub, low first. */
	order: number;
	/** A game that lives at its own route (the Wolseong walk). */
	href?: string;
	/** A tool kept off the hub (the cast studio): reachable by its address only. */
	hidden?: boolean;
	controls?: Control[];
	touch?: TouchLayout;
	/** The realm it is set in, for the shell's ground colour: Heaven on white, the Dead on black. */
	realm?: 'living' | 'heaven' | 'dead' | 'flower';
	/** The game's code, fetched only when it is opened. Leave out while `status` is `soon`. */
	load?: () => Promise<{ start: GameStart }>;
};

/* ------------------------------------------------------------------ the HUD the shell draws */

export type HudBar = {
	id: string;
	label?: Text;
	value: number;
	max: number;
	color?: string;
	/** Which top corner it sits in. */
	side?: 'left' | 'right';
	/** A smaller second bar under the first (guard, breath). */
	sub?: { value: number; max: number; color?: string };
	/** Round pips won, shown beside the name. */
	pips?: number;
};

export type HudLine = { label: Text; value: string | Text };

export type HudAction = { id: string; label: Text; arg?: unknown; on?: boolean; off?: boolean; key?: string };

export type HudOption = { id: string; label: Text; note?: Text; tint?: string; off?: boolean; /** A Material Symbols name drawn before the label. */ icon?: string; /** A heading laid across the menu before this choice, where a new group begins. */ group?: Text; /** How the choice is drawn: `special` is a set piece, `passage` a brief crossing. */ kind?: 'special' | 'passage' };

/** A chooser laid over the scene: who to play, which side, how hard. */
export type HudMenu = {
	id: string;
	title: Text;
	text?: Text;
	options: HudOption[];
	/** Esc answers with `act(id, null)`. */
	cancel?: boolean;
	/** `bottom` lays the choices along the foot of the screen and leaves the scene in view. */
	dock?: 'center' | 'bottom';
};

export type HudResult = { won: boolean | null; title: Text; text?: Text; score?: string | Text };

export type HudState = {
	/** Top centre: where and when. */
	title?: Text | null;
	sub?: Text | null;
	lines?: HudLine[];
	bars?: HudBar[];
	/** Bottom centre, small: what a key will do here. */
	prompt?: { key?: string; text: Text } | null;
	/** Someone speaking. */
	talk?: { name: Text; role?: Text; line: Text } | null;
	/** A row of buttons at the bottom; each calls the game's `act(id, arg)`. */
	actions?: HudAction[];
	menu?: HudMenu | null;
	/** Large words across the middle for a moment ("Round 1"). Set by `hud.banner`. */
	banner?: Text | null;
	/** A small line that fades. Set by `hud.toast`. */
	toast?: Text | null;
	result?: HudResult | null;
};

export type Hud = {
	set(patch: Partial<HudState>): void;
	toast(text: Text, ms?: number): void;
	banner(text: Text, ms?: number): void;
};

/* ------------------------------------------------------------------ what a game is handed */

export type Quality = 'low' | 'medium' | 'high';

export type GameContext = {
	meta: GameMeta;
	canvas: HTMLCanvasElement;
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	input: Input;
	sound: Sound;
	hud: Hud;
	labels: Labels;
	/**
	 * A layer over the canvas and under the shell's own chrome, for what the HUD state cannot say: a
	 * minimap, a hand of cards, a score sheet. It lets clicks through; give an element of yours
	 * `pointer-events: auto` to take them. The shell empties it when the game stops.
	 */
	overlay: HTMLElement;
	/** Pick the reader's language. */
	t(en: string, ko: string): string;
	lang(): 'en' | 'ko';
	save: { get<T>(key: string, fallback: T): T; set(key: string, value: unknown): void };
	/**
	 * The canvas in CSS pixels, and who is driving. `coarse` is true on a phone or tablet from the first
	 * frame (the shell shows its thumbs by it): lay out for fingers by it. `touch` turns true only once a
	 * finger has landed on the canvas, which is after the title card.
	 */
	view(): { w: number; h: number; aspect: number; touch: boolean; coarse: boolean };
	quality(): Quality;
	/** The game is over: the shell stops the clock and shows the card with "Again" and "All games". */
	end(result: HudResult): void;
	/** Options the route passed in (`?who=yushin`), all strings. */
	params: Record<string, string>;
};

export type GameHandle = {
	/** One frame: `dt` in seconds (never more than 1/20), `t` seconds since the start. Not called while paused. */
	update(dt: number, t: number): void;
	/** Draw the frame. Leave out to have the shell draw `scene` through `camera`. */
	render?(): void;
	resize?(w: number, h: number): void;
	/** A HUD action or a menu choice. */
	act?(id: string, arg?: unknown): void;
	/** What the game knows about itself, for a check in the console (`__game.handle.debug()`): phase, scores, positions. */
	debug?(): unknown;
	dispose(): void;
};

export type GameStart = (ctx: GameContext) => GameHandle | Promise<GameHandle>;
