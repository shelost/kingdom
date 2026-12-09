/**
 * One shared beat for the map's idle motion (the sea, the clouds, Hanul's billows).
 * The canvas renders on demand; three animations on their own timers each asked for
 * a frame, up to fifty redraws a second of a still map. On one beat they all ask in
 * the same animation frame, so the map redraws once per beat.
 */
export const AMBIENT_FPS = 15;

/**
 * The map's Motion switch: off, every beat stops, so the sea, the clouds, the nomads' camps, the
 * roads' pulses and the ships all hold still where they are (and the map stops redrawing).
 */
let moving = true;
export function setMotion(on: boolean): void {
	moving = on;
}
export const motionOn = (): boolean => moving;

/** A gate for one animation task: true once per beat, on the same frame for every caller. */
export function ambientBeat(fps = AMBIENT_FPS): () => boolean {
	let last = -1;
	return () => {
		if (!moving) return false;
		const beat = Math.floor((performance.now() * fps) / 1000);
		if (beat === last) return false;
		last = beat;
		return true;
	};
}
