import type { Clip, Pose } from '../cast/moves';
import { RUN } from './run';

/**
 * How the mounted archer holds himself, over the seat the horse gives him (`horse.riderPose()`):
 * the hands at rest, the arm raised to the river, and the shot behind.
 */

/** Reins in the right hand, the bow low in the left. */
export const HANDS: Pose = { wx: -0.62, wz: 0.06, we: 1.05, wt: 0.35, ox: -0.25, oz: 0.3, oe: 0.9, ot: 0.2 };

/** One arm up to the river. */
export const CALL: Pose = { wx: -2.55, wz: 0.4, we: 0.25, wt: 0, ox: -0.25, oz: 0.3, oe: 0.9, ot: 0.2 };

/** Where in the shot the string is let go, as a share of the whole move. */
export const LOOSE_AT = 0.45;

/**
 * The shot behind, as the hunters ride on the wall of the Tomb of the Dancers: the reins dropped, the
 * body turned back over the horse's quarters, the bow arm straight down the road behind.
 */
export const SHOT_BEHIND: Clip = {
	dur: RUN.drawTime / LOOSE_AT,
	keys: [
		[0, { ty: 0.3, ox: -0.5, oz: 0.5, oe: 0.4, ot: 0, wx: -0.9, wz: 0.3, we: 1.5, wt: 0.5, pitch: 0.1 }],
		[0.3, { ty: 1.45, ox: -0.15, oz: 1.45, oe: 0.08, ot: -1.4, wx: -0.35, wz: 1.2, we: 2.0, wt: 0.2, pitch: 0.02, headX: -0.1 }],
		[LOOSE_AT, { ty: 1.6, ox: -0.1, oz: 1.5, oe: 0.04, ot: -1.5, wx: -0.2, wz: 1.4, we: 2.35, wt: 0.1, pitch: 0, headX: -0.1 }],
		[0.56, { ty: 1.62, ox: -0.1, oz: 1.5, oe: 0.04, ot: -1.5, wx: 0.1, wz: 1.5, we: 1.0, wt: 0, pitch: 0 }],
		[0.8, { ty: 0.9, ox: -0.3, oz: 0.9, oe: 0.4, wx: -0.4, wz: 0.6, we: 1.1, wt: 0.3, pitch: 0.15 }],
		[1, { ty: 0, ox: -0.25, oz: 0.3, oe: 0.9, wx: -0.62, wz: 0.06, we: 1.05, wt: 0.35 }]
	]
};
