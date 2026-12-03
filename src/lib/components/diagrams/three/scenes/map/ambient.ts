/**
 * One shared beat for the map's idle motion (the sea, the clouds, Hanul's billows).
 * The canvas renders on demand; three animations on their own timers each asked for
 * a frame, up to fifty redraws a second of a still map. On one beat they all ask in
 * the same animation frame, so the map redraws once per beat.
 */
export const AMBIENT_FPS = 15;

/** A gate for one animation task: true once per beat, on the same frame for every caller. */
export function ambientBeat(fps = AMBIENT_FPS): () => boolean {
	let last = -1;
	return () => {
		const beat = Math.floor((performance.now() * fps) / 1000);
		if (beat === last) return false;
		last = beat;
		return true;
	};
}
