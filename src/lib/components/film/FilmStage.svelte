<script lang="ts">
	import StageCanvas from '$lib/components/stage/StageCanvas.svelte';
	import type { CastFactory, Label, StageDrive, View } from '$lib/stage/build';
	import type { StageStyle } from '$lib/stage/post';
	import type { StageSiteId } from '$lib/stage/sites';

	let {
		site,
		year,
		hour,
		look,
		people,
		drive,
		cast,
		onbuilt
	}: {
		site: StageSiteId;
		year: number;
		hour: number;
		look: StageStyle;
		people: boolean;
		drive: StageDrive;
		/** The figures the film brings onto this site. */
		cast?: CastFactory;
		onbuilt: (site: StageSiteId, info: { views: View[]; labels: Label[]; allViews?: View[]; allLabels?: Label[] } | null) => void;
	} = $props();

	// The film makes its frame anew at every tick and reads each of these out of it. Handed straight down, the stage
	// took every tick for a new site, a new hour and a new cast: it parked the ground, stood it up again, built the
	// whole cast afresh and put the shadows out, sixty times a second. Held here, it hears of one only when it changes.
	const where = $derived(site);
	const when = $derived(year);
	const light = $derived(hour);
	const grade = $derived(look);
	const crowd = $derived(people);
	const troupe = $derived(cast);
</script>

<div class="stage">
	<StageCanvas
		site={where}
		year={when}
		hour={light}
		view="board"
		labels={false}
		style={grade}
		people={crowd}
		boats={false}
		quality="medium"
		{drive}
		cast={troupe}
		onbuilt={(info) => onbuilt(where, info)}
	/>
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
	}
	.stage :global(.host) {
		width: 100%;
		height: 100%;
	}
</style>
