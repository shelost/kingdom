<script lang="ts">
	/**
	 * The offensive record as a timeline. Invaders sit left of the arrow,
	 * holders on the right. A bold name took the field.
	 */
	import { resolve } from '$app/paths';
	import {
		BATTLES,
		SIDES,
		battleFace,
		eventSections,
		linkRuns,
		sideLabel,
		whenLabel,
		WARS,
		type Battle,
		type SideId
	} from '$lib/events';
	import { avatarOf, byId, nameOf } from '$lib/people';
	import { EP_QUERY, reading } from '$lib/readingState.svelte';
	import { episodeQueryForTitle } from '$lib/lifeArcView';

	let {
		battles = BATTLES,
		sort = 'year',
		onOpen
	}: {
		battles?: Battle[];
		sort?: 'category' | 'year';
		/** Opens a wiki profile in the side panel. */
		onOpen?: (id: string) => void;
	} = $props();

	const sections = $derived(eventSections(battles, sort));
	const ko = $derived(reading.lang === 'ko');

	function goRead(title: string): string {
		const q = episodeQueryForTitle(title);
		return q ? `${resolve('/read')}?${EP_QUERY}=${encodeURIComponent(q)}` : resolve('/read');
	}

	function open(id: string) {
		onOpen?.(id);
	}

	function wikiId(href: string): string | undefined {
		const id = href.split('id=')[1];
		return id || undefined;
	}

	function menOf(battle: Battle, sides: SideId[]) {
		const want = new Set(sides);
		return battle.commanders
			.filter((c) => want.has(c.side))
			.slice(0, 5)
			.map((commander) => {
				const person = commander.personId ? byId.get(commander.personId) : undefined;
				const name = person ? nameOf(person, battle.year) : commander.name;
				const art = person ? (avatarOf(person, undefined, battle.year) ?? undefined) : undefined;
				return { name, art, id: commander.personId, initial: name.slice(0, 1) };
			});
	}

	function won(battle: Battle, side: SideId): boolean {
		return battle.victor?.includes(side) === true;
	}

	function sideWon(battle: Battle, sides: SideId[]): boolean {
		return sides.some((side) => won(battle, side));
	}

	function countsOf(battle: Battle, sides: SideId[]): string[] {
		const want = new Set(sides);
		return battle.numbers
			.filter((n) => want.has(n.side))
			.map((n) => (ko && n.countKo ? n.countKo : n.count));
	}
</script>

{#snippet linked(text: string)}
	{#each linkRuns(text) as run, i (i)}
		{#if run.href}
			{@const id = wikiId(run.href)}
			{#if id && onOpen}
				<button type="button" class="name" onclick={() => id && open(id)}>
					{#if run.personId}
						{@const person = byId.get(run.personId)}
						{#if person && avatarOf(person)}
							<img src={avatarOf(person) ?? ''} alt="" />
						{/if}
					{/if}
					{run.text}
				</button>
			{:else}
				<a class="name" href={run.href.startsWith('/') ? resolve(run.href as '/wiki') : run.href}>{run.text}</a>
			{/if}
		{:else}
			{run.text}
		{/if}
	{/each}
{/snippet}

{#snippet party(battle: Battle, sides: SideId[])}
	<span class="party" class:alliance={sides.length > 1}>
		{#each sides as side, i (side)}
			{#if i > 0}<span class="join">·</span>{/if}
			{@const id = SIDES[side].wikiId}
			<button type="button" class="nation" class:won={won(battle, side)} onclick={() => open(id)}>
				{sideLabel(side, ko ? 'ko' : 'en')}
			</button>
		{/each}
	</span>
{/snippet}

{#snippet leads(battle: Battle, sides: SideId[])}
	<span class="leads">
		{#each menOf(battle, sides) as lead (lead.name)}
			<button type="button" class="lead" onclick={() => lead.id && open(lead.id)} disabled={!lead.id}>
				{#if lead.art}
					<img src={lead.art} alt="" />
				{:else}
					<span class="blank">{lead.initial}</span>
				{/if}
				{lead.name}
			</button>
		{/each}
	</span>
{/snippet}

<article class="record">
	{#each sections as section (section.key)}
		{@const war = WARS.find((w) => w.id === section.key)}
		<section>
			<h2>
				<button type="button" onclick={() => open(`event-${section.key}`)}>
					{ko && war ? `${war.phase}단계 · ${war.ko}` : section.title}
					{#if section.years}<span class="years">{section.years}</span>{/if}
				</button>
			</h2>
			<ol class="event-rail">
				{#each section.battles as item (item.id)}
					{@const face = battleFace(item)}
					<li>
						<span class="dot" aria-hidden="true"></span>
						<article class="beat" id={item.id}>
							<header>
								<button type="button" class="title" onclick={() => open(`event-${item.id}`)}>
									{#if ko && face.prefixKo}
										<span class="prefix">{face.prefixKo}</span>
									{:else if face.prefix}
										<span class="prefix">{face.prefix}</span>
									{/if}
									<span class="place">{ko && face.placeKo ? face.placeKo : face.place}</span>
								</button>
								{#if face.placeKo && !(ko && face.placeKo)}
									<p class="native" lang="ko">{face.placeKo}</p>
								{:else if ko && face.placeKo}
									<p class="native">{face.place}</p>
								{/if}
								<p class="when">{whenLabel(item, ko ? 'ko' : 'en')}</p>
							</header>
							<p class="move">
								{@render party(item, item.attackers)}
								<span class="arrow" aria-hidden="true">
									{#if sideWon(item, item.attackers)}<span class="chk">✓</span>{/if}
									→
									{#if sideWon(item, item.defenders)}<span class="chk">✓</span>{/if}
								</span>
								{@render party(item, item.defenders)}
							</p>
							<p class="generals">
								{@render leads(item, item.attackers)}
								{@render leads(item, item.defenders)}
							</p>
							{#if item.numbers.length}
								<p class="counts">
									{countsOf(item, item.attackers).join(' · ')}
									{#if countsOf(item, item.attackers).length && countsOf(item, item.defenders).length}
										<span class="join">·</span>
									{/if}
									{countsOf(item, item.defenders).join(' · ')}
								</p>
							{/if}
							{#if face.episodes.length}
								<p class="shown">
									{ko ? '등장' : 'Shown in'}
									{#each face.episodes as ep, i (ep.title)}
										{#if i > 0}<span class="join">·</span>{/if}
										<a href={goRead(ep.title)}>{ko ? ep.ko : ep.title}</a>
									{/each}
								</p>
							{/if}
							<p class="sum">{@render linked(item.summary)}</p>
						</article>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</article>

<style>
	.record {
		max-width: 40rem;
		font-family: var(--serif);
		font-size: 1.05rem;
		line-height: 1.55;
		color: var(--fg);
	}

	section { margin-top: 2.2rem; }

	h2 {
		margin: 0 0 0.2rem;
		font-size: 1.35rem;
		font-weight: 650;
	}

	h2 button, .title {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.years {
		color: var(--gold);
		font-size: 0.95rem;
		font-weight: 500;
		margin-left: 0.45rem;
	}

	.event-rail {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0 0 0 1.35rem;
		border-left: 1px solid var(--hairline);
	}

	.event-rail > li {
		position: relative;
		padding: 0 0 1.65rem 0.15rem;
	}

	.dot {
		position: absolute;
		left: -1.35rem;
		top: 0.45rem;
		width: 0.55rem;
		height: 0.55rem;
		margin-left: -0.28rem;
		border-radius: 50%;
		background: var(--fg);
		box-shadow: 0 0 0 3px var(--bg, #15120e);
	}

	.prefix {
		font-weight: 500;
		opacity: 0.62;
		margin-right: 0.3rem;
	}

	.place { font-weight: 750; }

	.native, .when {
		margin: 0.05rem 0 0;
		color: var(--fg-faint, #8a847c);
		font-size: 0.86rem;
	}

	.native { font-family: 'Stele Text', 'Noto Serif KR', var(--serif); }

	.move, .generals {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 0.45rem;
		margin: 0.45rem 0 0;
	}

	.party {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.28rem;
	}

	.party.alliance {
		padding: 0.05rem 0.45rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
	}

	.nation, .lead, .name, .shown a, h2 button {
		color: inherit;
		text-decoration: none;
	}

	.nation, .lead, .name {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		cursor: pointer;
	}

	.nation.won, .nation.won:hover { font-weight: 750; }

	.arrow {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		opacity: 0.8;
		font-weight: 500;
	}

	.chk { font-weight: 750; }

	.counts {
		margin: 0.2rem 0 0;
		color: var(--fg-dim);
		font-size: 0.86rem;
	}

	.leads {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.55rem;
	}

	.lead {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.92rem;
	}

	.lead:disabled { cursor: default; }

	.lead img, .blank, .name img {
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 50%;
		object-fit: cover;
		object-position: center 18%;
	}

	.blank {
		display: inline-grid;
		place-items: center;
		background: color-mix(in srgb, var(--fg) 12%, transparent);
		font-size: 0.68rem;
	}

	.name {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		vertical-align: baseline;
	}

	.name img {
		width: 1.15rem;
		height: 1.15rem;
	}

	.join { opacity: 0.45; }

	.shown {
		margin: 0.35rem 0 0;
		font-size: 0.88rem;
		color: var(--fg-dim);
	}

	.shown a:hover, .title:hover .place { opacity: 0.8; }

	.sum { margin: 0.4rem 0 0; }
</style>
