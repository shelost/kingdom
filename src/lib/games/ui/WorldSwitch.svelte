<script lang="ts">
	import { resolve } from '$app/paths';
	import { reading } from '$lib/readingState.svelte';
	import { gameHref, gamesIn } from '../catalog';

	/**
	 * The open world's doors: land, sea and air. They are one game in three mediums, so each of them
	 * shows this switch and a tap takes the player from one to the next. The one they are in is lit;
	 * one still being built is shown and cannot be entered.
	 */
	let { current }: { current: string } = $props();

	const ko = $derived(reading.lang === 'ko');
	const worlds = gamesIn('open');
	const ICON: Record<string, string> = { Land: 'landscape', Sea: 'sailing', Air: 'air' };
	const to = (path: string) => (resolve as (p: string) => string)(path);
</script>

{#if worlds.length > 1}
	<nav class="worlds" aria-label={ko ? '열린 세계 바꾸기' : 'Switch between land, sea and air'}>
		{#each worlds as g (g.id)}
			{@const label = ko ? (g.medium?.ko ?? g.ko) : (g.medium?.en ?? g.en)}
			{@const name = ko ? g.ko : g.en}
			{@const icon = ICON[g.medium?.en ?? ''] ?? g.icon}
			{#if g.id === current}
				<span class="w on" aria-current="page" title={name}>
					<span class="material-symbols-outlined" aria-hidden="true">{icon}</span><b>{label}</b>
				</span>
			{:else if g.status === 'ready'}
				<a class="w" href={to(gameHref(g))} title={name}>
					<span class="material-symbols-outlined" aria-hidden="true">{icon}</span><b>{label}</b>
				</a>
			{:else}
				<span class="w off" aria-disabled="true" title="{name} · {ko ? '만드는 중' : 'being built'}">
					<span class="material-symbols-outlined" aria-hidden="true">{icon}</span><b>{label}</b>
				</span>
			{/if}
		{/each}
	</nav>
{/if}

<style lang="scss">
	.worlds {
		display: inline-flex;
		flex: none;
		padding: 0.14rem;
		gap: 0.1rem;
		border-radius: 999px;
		background: rgba(14, 18, 16, 0.72);
		border: 1px solid rgba(255, 255, 255, 0.18);
		backdrop-filter: blur(8px);
		pointer-events: auto;
		font-family: var(--ui, system-ui, sans-serif);
	}
	.w {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		padding: 0.24rem 0.62rem 0.24rem 0.5rem;
		border-radius: 999px;
		font-size: 0.78rem;
		line-height: 1.2;
		color: #f4efe4;
		text-decoration: none;
		white-space: nowrap;
		b {
			color: inherit;
			font-weight: 600;
		}
		.material-symbols-outlined {
			font-size: 1.05rem;
		}
		&.on {
			background: #f4efe4;
			color: #14181a;
		}
		&.off {
			opacity: 0.42;
		}
	}
	a.w:hover,
	a.w:focus-visible {
		background: rgba(255, 255, 255, 0.16);
	}
	/* a narrow phone keeps the three icons and drops the words of the two you are not in */
	@media (max-width: 520px) {
		.w:not(.on) b {
			display: none;
		}
		.w:not(.on) {
			padding: 0.24rem 0.42rem;
		}
	}
</style>
