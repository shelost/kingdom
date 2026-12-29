<script lang="ts">
	/** The guide's lantern: a small light that stays lit, and breathes while she looks. */
	let { size = 9, lit = false }: { size?: number; lit?: boolean } = $props();
</script>

<span class="lamp" class:lit style:width="{size}px" style:height="{size}px" aria-hidden="true"></span>

<style>
	.lamp {
		display: inline-block;
		flex: 0 0 auto;
		border-radius: 50%;
		background: var(--guide-lamp);
		box-shadow: 0 0 12px 2px rgba(242, 165, 74, 0.45);
	}

	.lit {
		animation: guide-lamp 1.8s ease-in-out infinite;
	}

	@keyframes guide-lamp {
		50% {
			opacity: 0.45;
			box-shadow: 0 0 4px 0 rgba(242, 165, 74, 0.3);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lit {
			animation: none;
		}
	}
</style>
