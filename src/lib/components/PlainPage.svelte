<script lang="ts">
	/** A plain prose page in the About page's column: the privacy policy, support. */
	import type { Snippet } from 'svelte';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<main class="plain">
	<SiteNavSpace />
	<article class="column">
		<h1>{title}</h1>
		{@render children()}
	</article>
</main>

<style lang="scss">
	.plain {
		min-height: 100dvh;
		padding: 0 max(1.25rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px))
			max(1.25rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.column {
		max-width: var(--script-measure);
		margin-inline: auto;
	}

	h1 {
		margin: 3rem 0 1.5rem;
		font-family: var(--serif);
		font-size: clamp(2rem, 4vw, 2.6rem);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.column :global(h2) {
		margin: 2.4rem 0 0.6rem;
		font-family: var(--ui);
		font-size: 0.95rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		color: var(--fg-strong);
	}

	.column :global(p),
	.column :global(li) {
		font-size: 1rem;
		font-weight: var(--weight-body);
		line-height: 1.6;
		letter-spacing: var(--tracking-body);
		color: var(--fg-dim);
	}

	.column :global(p) {
		margin: 0 0 0.9rem;
	}

	.column :global(ul) {
		margin: 0 0 0.9rem;
		padding-left: 1.2rem;
	}

	.column :global(li) {
		margin-bottom: 0.35rem;
	}

	.column :global(a) {
		color: var(--gold);
	}

	.column :global(.meta) {
		font-size: 0.85rem;
		color: var(--fg-faint);
	}
</style>
