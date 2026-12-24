<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { asset } from '$app/paths';
	import type { Score } from '$lib/songs';

	let {
		file,
		label,
		shape,
		now = -1,
		onnote
	}: {
		/** Stem in static/songs, such as `munhee-a`. */
		file: string;
		label: string;
		shape: Score['shape'];
		/** The notehead sounding now, counted from the start of the sheet. */
		now?: number;
		onnote?: (index: number) => void;
	} = $props();

	/** Under this the narrow engraving reads better: the same tune with fewer bars to a line. */
	const NARROW = 600;

	let width = $state(0);
	let svg = $state('');
	let failed = $state(false);
	let box = $state<HTMLElement>();

	/** Every sheet is engraved twice by scripts/songs/score.py. */
	let cut = $derived(width === 0 ? '' : width < NARROW ? 'narrow' : 'wide');

	$effect(() => {
		if (!cut) return;
		const path = asset(`/songs/${file}-${cut}.svg`);
		let stale = false;
		failed = false;
		fetch(path)
			.then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
			.then((text) => {
				if (!stale) svg = text;
			})
			.catch(() => {
				if (!stale) failed = true;
			});
		return () => {
			stale = true;
		};
	});

	const notesOf = (el: HTMLElement | undefined) => [...(el?.querySelectorAll<SVGGElement>('g.note') ?? [])];

	$effect(() => {
		if (!svg) return;
		const lit = notesOf(box)[now];
		lit?.classList.add('now');
		return () => lit?.classList.remove('now');
	});

	/** Press a note to play from it. The seek bar does the same from the keyboard. */
	const pressable: Attachment<HTMLElement> = (el) => {
		const press = (e: MouseEvent) => {
			const note = (e.target as Element).closest('g.note');
			if (note) onnote?.(notesOf(el).indexOf(note as SVGGElement));
		};
		el.addEventListener('click', press);
		return () => el.removeEventListener('click', press);
	};
</script>

<div class="frame">
	<div class="sheet" style:--wide={shape.wide} style:--narrow={shape.narrow} bind:clientWidth={width} bind:this={box} role="img" aria-label={label} {@attach pressable}>
		{#if failed}
			<p>The sheet didn’t load. Reload the page to try again.</p>
		{:else}
			<!-- our own engraving, from static/songs -->
			{@html svg}
		{/if}
	</div>
</div>

<style lang="scss">
	.frame {
		container-type: inline-size;
	}

	.sheet {
		aspect-ratio: var(--wide);
		color: var(--fg);

		& :global(svg) {
			display: block;
			width: 100%;
			height: auto;
			overflow: visible;
			fill: currentColor;
		}

		& :global(svg.definition-scale) {
			font-family: 'Noto Serif KR', serif;
		}

		& :global(.harm) {
			color: var(--fg-dim);
			fill: currentColor;
		}

		& :global(.dir) {
			fill: var(--gold);
			font-style: normal;
		}

		& :global(.mNum) {
			fill: var(--fg-faint);
		}

		& :global(.note) {
			cursor: pointer;
			pointer-events: bounding-box;
			transition: color 0.25s var(--ease), fill 0.25s var(--ease);
		}

		& :global(.note.now) {
			color: var(--gold);
			fill: var(--gold);
			transition: none;
		}

		/* The singers' names are engraved in both languages. */
		& :global(tspan.ko) {
			display: none;
		}
	}

	:global(html[data-lang='ko']) .sheet {
		& :global(tspan.ko) {
			display: inline;
		}
		& :global(tspan.en) {
			display: none;
		}
	}

	/* Same width as NARROW above. */
	@container (max-width: 599.98px) {
		.sheet {
			aspect-ratio: var(--narrow);
		}
	}

	p {
		margin: 0;
		padding: 2rem 0;
		color: var(--fg-dim);
	}
</style>
