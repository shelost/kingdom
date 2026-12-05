/**
 * Computes `StoryFacts` from the full script.
 *
 * In dev, `virtual:story/facts` imports this and runs it in the page, so an
 * edit to the script shows at once. The build runs it once in Node (Vite's
 * `runnerImport`, from vite-plugin-story-json.ts) and ships the JSON instead.
 * Keep it to pure helpers that never read the facts themselves (a loop in dev),
 * and no `$app/*` beyond what the build shims provide.
 */

import { buildBeats, isTuckedOrphan } from '$lib/beats';
import { buildFirsts } from '$lib/firstsBuild';
import { entryId } from '$lib/story';
import { chapters } from '$lib/storyFull';
import type { CueFact, StoryFacts } from '$lib/storyFacts';
import { collectWidgets, type WidgetInstance } from '$lib/widgets';
import {
	blockIndexForSlot,
	buildAppearanceCounts,
	buildStoryCastIndex,
	personIdsNear,
	placeContextAt,
	placeIdsInBlocks,
	synopsisOf,
	wordsIn
} from '$lib/storyWalk';

/**
 * The first widget of each kind, in reading order: the live specimens on About and the Guide.
 * Baked into a module of their own (`virtual:story/specimens`), so those pages never download the script.
 */
export function computeWidgetSpecimens(): WidgetInstance[] {
	const seen = new Set<string>();
	return collectWidgets(chapters).filter((w) => !seen.has(w.kind) && !!seen.add(w.kind));
}

export function computeStoryFacts(): StoryFacts {
	const firsts = buildFirsts(chapters);

	const episodes: StoryFacts['episodes'] = {};
	const tucked: string[] = [];
	const entryNear: string[][][] = [];
	const cues: CueFact[][][] = [];

	for (const ch of chapters) {
		const nearRow: string[][] = [];
		const cueRow: CueFact[][] = [];
		for (const entry of ch.entries) {
			const blocks = entry.blocks ?? [];
			const images = entry.images ?? [];
			episodes[entryId(ch.id, entry.title)] = { words: wordsIn(blocks), synopsis: synopsisOf(blocks) };
			nearRow.push(personIdsNear(blocks));

			const list: CueFact[] = [];
			buildBeats(entry).forEach((beat, beatIndex) => {
				beat.images.forEach((slot, inBeat) => {
					let image = images.indexOf(slot);
					if (image < 0) image = images.findIndex((s) => s.id === slot.id);
					const places = [
						...new Set([...placeIdsInBlocks(beat.blocks), ...placeContextAt(blocks, blockIndexForSlot(blocks, slot.at))])
					];
					list.push([image, beatIndex, inBeat, personIdsNear(beat.blocks), places]);
				});
			});
			cueRow.push(list);

			for (const slot of images) if (isTuckedOrphan(blocks, slot)) tucked.push(slot.id);
		}
		entryNear.push(nearRow);
		cues.push(cueRow);
	}

	return {
		appearances: Object.fromEntries(buildAppearanceCounts(chapters)),
		cast: Object.fromEntries([...buildStoryCastIndex(chapters)].map(([title, ids]) => [title, [...ids]])),
		firsts: firsts.beats,
		firstsOrder: firsts.order,
		episodes,
		entryNear,
		cues,
		tucked
	};
}
