<script lang="ts">
	/**
	 * A hairline of gold along the top while a page loads.
	 *
	 * It waits a beat before it shows, so the quick hops (most of them, with code
	 * warmed on hover) stay clean; a slow one gets a bar that eases toward the end
	 * and runs out when the page lands.
	 */
	import { navigating } from '$app/state';

	const SHOW_AFTER = 140;
	const FINISH = 360;

	let shown = $state(false);
	let finishing = $state(false);

	$effect(() => {
		if (navigating.to) {
			finishing = false;
			const t = setTimeout(() => (shown = true), SHOW_AFTER);
			return () => clearTimeout(t);
		}
		if (!shown) return;
		finishing = true;
		const t = setTimeout(() => {
			shown = false;
			finishing = false;
		}, FINISH);
		return () => clearTimeout(t);
	});
</script>

{#if shown}
	<div class="nav-progress" class:finishing aria-hidden="true"><span></span></div>
{/if}

<style>
	.nav-progress {
		position: fixed;
		inset: 0 0 auto;
		z-index: 10000;
		height: 2px;
		pointer-events: none;
		view-transition-name: nav-progress;

		span {
			display: block;
			height: 100%;
			background: linear-gradient(90deg, transparent, var(--gold) 30%, var(--gold));
			box-shadow: 0 0 8px color-mix(in srgb, var(--gold) 60%, transparent);
			transform-origin: left;
			animation: creep 9s cubic-bezier(0.08, 0.7, 0.2, 1) forwards;
		}

		&.finishing span {
			animation: finish 360ms var(--ease-out, ease-out) forwards;
		}
	}

	@keyframes creep {
		from {
			transform: scaleX(0.04);
		}
		to {
			transform: scaleX(0.88);
		}
	}

	@keyframes finish {
		0% {
			opacity: 1;
		}
		60% {
			transform: scaleX(1);
			opacity: 1;
		}
		100% {
			transform: scaleX(1);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.nav-progress span {
			animation: none;
			transform: scaleX(0.6);
		}
	}
</style>
