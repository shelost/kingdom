<script lang="ts">
	import { avatarOf, nameOf, colorOf, hangulInitial, wearsSquare, godRingOf, isRealmGod, type Person } from '$lib/people';
	import { storyImg } from '$lib/img';
	import HexStroke from './HexStroke.svelte';

	/**
	 * A clickable face badge for anyone on a card: opens their profile through
	 * PersonLayer (`.person[data-person]`). Sovereigns wear a square frame with
	 * softened corners; everyone else a circle.
	 */
	let {
		person,
		year = null,
		look,
		size = '2.7rem',
		crop = 'head',
		label = false,
		interactive = true
	}: {
		person: Person;
		year?: number | null;
		look?: string;
		/** Edge of the badge (any CSS length). */
		size?: string;
		/** `head`: zoom onto the face of a standing portrait; `bust`: the whole figure. */
		crop?: 'head' | 'bust';
		/** Print the name beside the face. */
		label?: boolean;
		/** False when nested in another button: render a span, no person-layer click. */
		interactive?: boolean;
	} = $props();

	let art = $derived(avatarOf(person, undefined, year, look));
	let who = $derived(nameOf(person, year, look));
	let monarch = $derived(wearsSquare(person, year, look));
	let ring = $derived(godRingOf(person));
	let glow = $derived(isRealmGod(person));
</script>

<svelte:element
	this={interactive ? 'button' : 'span'}
	type={interactive ? 'button' : undefined}
	class={['avatar', { person: interactive, labelled: label }]}
	data-person={interactive ? person.id : undefined}
	style:--c={colorOf(person)}
	style:--size={size}
	title={who}
	aria-label={label || !interactive ? undefined : who}
>
	<span
		class={['face', crop, { monarch, 'god-ring': !!ring, 'realm-glow': glow }]}
		style:--god-ring={ring}
		data-tier={ring ? person.godTier : undefined}
	>
		{#if ring}<HexStroke />{/if}
		<span class="god-cut">
			{#if art}
				<img {...storyImg(art, { kind: 'thumb', alt: '', sizes: '56px' })} />
			{:else}
				<span class={['initial', { seal: !!person.seal, long: (person.seal?.length ?? 0) > 1 }]}
					>{hangulInitial(person)}</span>
			{/if}
		</span>
	</span>
	{#if label}<span class="name">{who}</span>{/if}
</svelte:element>

<style lang="scss">
	.avatar {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0;
		font: inherit;
		color: inherit;
		background: none;
		border: none;
		cursor: inherit;
		&.person {
			cursor: pointer;
		}
	}

	.face {
		flex: none;
		width: var(--size);
		height: var(--size);
		display: grid;
		place-items: center;
		overflow: hidden;
		border: 2px solid var(--c);
		border-radius: 50%;
		background: var(--c);
		box-shadow: 0 6px 16px -6px rgb(0 0 0 / 0.55);
		transition: transform 0.25s var(--ease);
		/* Government-badge frame for whoever holds the throne that year. */
		&.monarch {
			border-radius: var(--monarch-radius);
		}
		.avatar.person:hover & {
			transform: scale(1.08) rotate(-4deg);
		}
		.avatar.person:hover &.god-ring {
			transform: scale(1.065);
		}
	}

	.avatar.person:focus-visible {
		outline: none;
		& .face {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
	}

	.face img {
		width: 100%;
		height: 100%;
	}

	/* Portraits are full standing figures; the head crop zooms onto the face. */

	.head img {
		object-fit: cover;
		object-position: center top;
		transform: scale(2.1);
		transform-origin: 50% 12%;
	}

	.bust img {
		object-fit: contain;
		object-position: center bottom;
	}

	.initial {
		font-family: var(--serif);
		font-size: calc(var(--size) * 0.36);
		font-weight: 700;
		color: #fff;
		&.seal {
			font-family: 'Stele Text', 'LXGW WenKai TC', 'Nanum Brush Script', serif;
		}
		&.long {
			font-size: calc(var(--size) * 0.28);
			letter-spacing: -0.04em;
		}
	}

	.name {
		font-family: var(--serif);
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--name-ink, var(--fg-strong));
	}

	@media (prefers-reduced-motion: reduce) {
		.face {
			transition: none;
		}
	}
</style>
