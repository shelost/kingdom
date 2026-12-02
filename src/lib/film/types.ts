/**
 * The film medium: an episode staged as scenes of dialogue, each in a place the
 * camera can move through (a 3D stage site, Kangrim's road on the cosmos, or
 * the painted stills), with effects drawn over the frame and transitions that
 * carry the viewer from one place to the next.
 */
import type { StageSiteId } from '$lib/stage/sites';
import type { StageStyle } from '$lib/stage/post';
import type { PaperId } from './paper/scenes';

export type FxId =
	| 'scent'
	| 'petals'
	| 'embers'
	| 'snow'
	| 'rain'
	| 'motes'
	| 'wisps'
	| 'cloud'
	| 'fog'
	| 'foxfire'
	| 'flicker'
	| 'heartbeat'
	| 'speed'
	| 'stars';

/** One effect over the frame. `at` is the emitter, 0…1 across and down the frame. */
export type Fx = { id: FxId; color?: string; at?: [number, number]; amount?: number };

/**
 * How the camera crosses a still. `orbit` tips the plate in perspective so it reads as a turning body;
 * `punch` lands close and eases back, for a hit.
 */
export type PlateMove = 'push' | 'pull' | 'left' | 'right' | 'rise' | 'still' | 'orbit' | 'punch';

/** Where a peninsula shot looks. `wide` is the whole coast; the others close in. */
export type MapFocus = 'wide' | 'north' | 'southeast' | 'southwest';

/** The three kingdoms the geography follows. */
export type Realm = 'goguryeo' | 'silla' | 'baekje';

/**
 * What the peninsula is painted with over one shot.
 * `found`: the small kingdoms ink in one by one. `statelets`: all of them, held.
 * `rise`: the three grow over them and brighten. `realms`: the three, held (`lit` one brightest).
 * `year`: whoever holds each cell in `year`.
 */
export type MapPaint = 'none' | 'found' | 'statelets' | 'rise' | 'realms' | 'year';

/** A camera on the 3D stage: a site view (or a labelled feature), then a drift over the shot. */
export type StageShot = {
	/** Site view id; `*` takes the site's views in turn. */
	view?: string;
	/** Frame a labelled feature instead of a view. */
	label?: string;
	/** Fraction of the way toward the target travelled over the shot; negative pulls back. */
	dolly?: number;
	/** Degrees swung round the target over the shot. */
	orbit?: number;
	/** Height gained over the shot, as a fraction of the distance to the target. */
	rise?: number;
	fov?: number;
	/** The site rises out of the ground over the first seconds of the shot, on the film clock. */
	build?: boolean;
};

/** Where a scene is staged. */
export type FilmSet =
	| {
			kind: 'stage';
			site: StageSiteId;
			year?: number;
			hour?: number;
			look?: StageStyle;
			people?: boolean;
			/** Coverage the camera cuts back to between stills. */
			shots: StageShot[];
	  }
	| { kind: 'road'; step: string }
	| { kind: 'still' };

/** `mist`: the map dives and turns into a bank of cloud, and the next picture pushes in out of it. */
export type Transition = 'cut' | 'fade' | 'flash' | 'wake' | 'ink' | 'iris' | 'fly' | 'travel' | 'door' | 'mist';

/** What fills the frame for one stretch of the film. A still named only by `id` takes its art from the episode. */
export type Visual =
	| { kind: 'still'; src: string; id?: string; move: PlateMove }
	/** A cut-paper shadow box drawn live from the film clock. */
	| { kind: 'paper'; scene: PaperId }
	/** `site` and `hour` override the scene's set, so one scene can travel. */
	| { kind: 'stage'; shot: StageShot; year?: number; site?: StageSiteId; hour?: number; people?: boolean }
	| { kind: 'road'; step: string }
	/** The tilted relief of the peninsula. `arrows` draw on `'draw'`, stay on `'hold'` and dim away on `'fade'`. */
	| { kind: 'peninsula'; year?: number; focus: MapFocus; paint?: MapPaint; lit?: Realm; arrows?: 'draw' | 'hold' | 'fade' }
	/** Behind a chariot falling out of heaven, through the clouds, onto the white mountain. */
	| { kind: 'descent' }
	| { kind: 'black' };

export type Beat = {
	/** `line` is spoken; `card` is a short narrator card; `title` names the scene. */
	kind: 'line' | 'card' | 'title';
	en: string;
	ko: string;
	person?: string;
	speaker?: string;
	look?: string;
	/** Absent: the previous picture carries on under this beat. */
	visual?: Visual;
	/** How this beat's picture comes in, when it is not the scene's first. */
	enter?: Transition;
	hold?: number;
	fx?: Fx[];
	/** A title set small and quiet, for an opening line rather than a name. */
	small?: boolean;
	/**
	 * A year that counts from `from` to `to`. `span` is how long the whole count would take;
	 * the shot may end first, so the numbers are still moving when the next picture comes.
	 * Negative years are BC.
	 */
	roll?: { from: number; to: number; span: number };
	/** A name over the picture: it floats up at the top, hangul in `color` beneath. */
	crest?: { en: string; ko: string; color: string };
};

/** A beat written by hand in a script: a card unless it names a speaker. */
export type ScriptBeat = Omit<Beat, 'kind'> & { kind?: Beat['kind'] };

export type FilmScene = {
	id: string;
	label: string;
	ko?: string;
	set: FilmSet;
	enter: Transition;
	fx: Fx[];
	/** Inside a flashback: the picture drains toward memory. */
	memory: boolean;
	beats: Beat[];
};

export type Film = { title: string; ko?: string; year: number; look: StageStyle; scenes: FilmScene[] };

/** A director's note for one scene of the story. */
export type SceneScript = {
	/** The story's scene label; `@open` is everything before the first scene. */
	scene: string;
	set?: FilmSet;
	enter?: Transition;
	fx?: Fx[];
	/** The picture under the scene title, if not the set's first shot. */
	open?: Visual;
	/** Short cards before the dialogue, standing in for the narration. */
	cards?: ScriptBeat[];
	/** Direction for single lines, matched on a fragment of the English; `before` plays ahead of the line. */
	at?: { line: string; visual?: Visual; fx?: Fx[]; before?: ScriptBeat[] }[];
	/** Cards after the last line. */
	end?: ScriptBeat[];
	/** Replace the scene's beats outright. */
	beats?: ScriptBeat[];
	skip?: boolean;
	/** Keep only the first N spoken lines. */
	limit?: number;
};

/** A scene written outright, for a film that does not follow the text. */
export type CutScene = { label: string; ko?: string; set?: FilmSet; enter?: Transition; fx?: Fx[]; memory?: boolean; beats: ScriptBeat[] };

export type FilmScript = {
	look?: StageStyle;
	scenes: SceneScript[];
	/** Replaces the drafted film with these scenes. */
	cut?: CutScene[];
};
