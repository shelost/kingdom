import { displayArtOf } from '$lib/cueArt';
import { slotById } from '$lib/slotIndex';

/** A story still by slot id, as the reader would show it. */
export function still(id: string): string {
	const found = slotById(id);
	return (found && displayArtOf(found.slot)) || `/temp/${id}.jpg`;
}

/** The same still from this origin, so WebGL may use it as a texture. */
export function texture(id: string): string {
	return `/prologue/art/${encodeURIComponent(id)}`;
}

/** Warm the cache so a still is there when its beat lands. */
export function preload(ids: string[]): void {
	if (typeof Image === 'undefined') return;
	for (const id of ids) {
		const img = new Image();
		img.decoding = 'async';
		img.src = still(id);
	}
}
