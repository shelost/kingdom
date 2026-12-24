<script lang="ts">
	import { FACTION_MARKS } from '$lib/breaking/factionMarks';
	import type { FactionId } from '$lib/breaking/factions';

	/** A faction's emblem. Always beside its name, so it is hidden from screen readers. */
	let { id, hex }: { id: FactionId; hex: string } = $props();
</script>

<svg viewBox="0 0 96 96" aria-hidden="true" style:color={hex}>{@html FACTION_MARKS[id]}</svg>

<style>
	svg {
		--mark-paper: #f4ecd9;
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
