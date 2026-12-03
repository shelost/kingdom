/**
 * Tiny UI bridge so the reader's map tiles and cards can open the map over the page.
 * `focus` is the place to open on; with none, the story's own place.
 */
export const mapUi = $state({
	open: false,
	focus: null as string | null
});

export function openStoryMap(focus: string | null = null) {
	mapUi.focus = focus;
	mapUi.open = true;
}

export function closeStoryMap() {
	mapUi.open = false;
	mapUi.focus = null;
}
