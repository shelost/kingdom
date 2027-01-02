<script lang="ts">
	import { onMount } from 'svelte';
	import {
		byId,
		ageAt,
		hasHumanAge,
		avatarOf,
		nameOf,
		titleOf,
		koreanOf,
		titleKoOf,
		kingdomName,
		isPlaceholderArt,
		KINGDOMS,
		colorOf,
		accentColorsOf,
		hangulInitial,
		photoOf,
		binyeoArtOf,
		swordArtOf,
		kingdomFlag,
		hwarangClassColor,
		type Person
	} from '$lib/people';
	import { BOND_LABEL } from '$lib/relations';
	import { epithetsOf } from '$lib/epithets';
	import {
		orgsOf,
		membersOf,
		groupsOf,
		groupMembersOf,
		clanOf,
		clanEntriesOf,
		clanMembersOf,
		swordOfPerson,
		lifespanOf,
		chronological
	} from '$lib/wiki';
	import Lifespan from '$lib/components/Lifespan.svelte';
	import { profiles, openProfile, closeProfile } from '$lib/profiles.svelte';
	import { loadPeopleDetail, peopleDetail, warmPeopleDetail } from '$lib/peopleDetailState.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { ui } from '$lib/uiLang';
	import { resolve } from '$app/paths';
	import { storyImg } from '$lib/img';
	import { stageSiteOf } from '$lib/stage/placeStage';
	import StageLink from '$lib/components/stage/StageLink.svelte';

	// hover card
	let hovered = $state<Person | null>(null);
	let hoverYear = $state<number | null>(null);
	let x = $state(0);
	let y = $state(0);
	let below = $state(false);

	/* The panel shows the profile prose, which loads apart from the page
	   ($lib/peopleDetailState): warmed while idle, awaited if a profile opens first. */
	let peeked = $derived(peopleDetail.ready ? profiles.peeked : null);
	$effect(() => {
		if (profiles.peeked) void loadPeopleDetail();
	});

	let hoverTimer: ReturnType<typeof setTimeout> | undefined;
	let card: HTMLElement | undefined = $state();

	function yearOf(el: HTMLElement): number | null {
		const art = el.closest<HTMLElement>('[data-year]');
		const v = art?.dataset.year;
		return v ? Number(v) : null;
	}

	function place(el: HTMLElement) {
		const r = el.getBoundingClientRect();
		const w = card?.offsetWidth ?? 300;
		const h = card?.offsetHeight ?? 150;
		below = r.top < h + 24; // not enough room above → flip under
		x = Math.min(Math.max(r.left + r.width / 2, w / 2 + 12), window.innerWidth - w / 2 - 12);
		y = below ? r.bottom + 10 : r.top - 10;
	}

	onMount(warmPeopleDetail);

	onMount(() => {
		const over = (e: Event) => {
			const el = (e.target as HTMLElement)?.closest?.('.person') as HTMLElement | null;
			if (!el) return;
			const p = byId.get(el.dataset.person ?? '');
			if (!p) return;
			clearTimeout(hoverTimer);
			hoverTimer = setTimeout(() => {
				hovered = p;
				hoverYear = yearOf(el);
				// place after the card has a size
				requestAnimationFrame(() => place(el));
			}, 90);
		};

		const out = (e: Event) => {
			const el = (e.target as HTMLElement)?.closest?.('.person');
			if (!el) return;
			clearTimeout(hoverTimer);
			hoverTimer = setTimeout(() => (hovered = null), 120);
		};

		const click = (e: Event) => {
			const el = (e.target as HTMLElement)?.closest?.('.person') as HTMLElement | null;
			if (!el) return;
			e.preventDefault();
			const p = byId.get(el.dataset.person ?? '');
			if (!p) return;
			hovered = null;
			openProfile(p, yearOf(el) ?? reading.year);
		};

		const key = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				closeProfile();
				hovered = null;
			}
		};

		document.addEventListener('mouseover', over);
		document.addEventListener('mouseout', out);
		document.addEventListener('click', click);
		document.addEventListener('keydown', key);
		window.addEventListener('scroll', () => (hovered = null), { passive: true });

		return () => {
			document.removeEventListener('mouseover', over);
			document.removeEventListener('mouseout', out);
			document.removeEventListener('click', click);
			document.removeEventListener('keydown', key);
		};
	});

</script>

<!-- ————— floating preview ————— -->
{#if hovered}
	{@const k = { ...KINGDOMS[hovered.kingdom], color: colorOf(hovered) }}
	{@const art = avatarOf(hovered, undefined, hoverYear)}
	{@const ko = koreanOf(hovered, hoverYear)}
	{@const koMode = reading.lang === 'ko'}
	{@const who = koMode ? (ko || nameOf(hovered, hoverYear)) : nameOf(hovered, hoverYear)}
	{@const role = koMode ? titleKoOf(hovered, hoverYear) : titleOf(hovered, hoverYear)}
	<div
		class="card"
		class:below
		bind:this={card}
		style:left="{x}px"
		style:top="{y}px"
		style:--k={k.color}
		role="tooltip"
	>
		<div class="card-top">
			<span class="avatar" class:silhouette={isPlaceholderArt(art)} aria-hidden="true">
				{#if art}
					<img {...storyImg(art, { kind: 'thumb', alt: '', sizes: '32px' })} />
				{:else}
					{hangulInitial(hovered)}
				{/if}
			</span>
			<div class="card-id">
				<span class="card-name">{who}</span>
				<span class="card-sub">
					{#if ko && !koMode}<span class="ko">{ko}</span>{/if}
					<span class="k-dot"></span>
					{#if kingdomFlag(hovered.kingdom)}<img class="card-flag" src={kingdomFlag(hovered.kingdom)} alt="" />{/if}
					{kingdomName(hovered.kingdom, koMode ? 'ko' : 'en')}
				</span>
			</div>
			{#if ageAt(hovered, hoverYear) != null}
				<span class="card-age">{ageAt(hovered, hoverYear)}</span>
			{/if}
		</div>
		{#if role}
			<p class="card-title">
				{role}
				{#if reading.lang === 'both' && titleKoOf(hovered, hoverYear) && titleKoOf(hovered, hoverYear) !== role}
					<span class="ko">{titleKoOf(hovered, hoverYear)}</span>
				{/if}
			</p>
		{/if}
		<p class="card-line">{hovered.tagline}</p>
		<p class="card-hint">
			{#if hovered.entity === 'place'}
				Place · click to open
			{:else}
				<Lifespan person={hovered} />{#if lifespanOf(hovered)}&nbsp;·{/if} click to open
			{/if}
		</p>
	</div>
{/if}

<!-- ————— floating profile peek ————— -->
{#if peeked}
	{@const k = { ...KINGDOMS[peeked.kingdom], color: colorOf(peeked) }}
	{@const accents = accentColorsOf(peeked)}
	{@const isBond = peeked.entity === 'relationship'}
	{@const isPlace = peeked.entity === 'place'}
	{@const isOrg = peeked.entity === 'organization'}
	{@const isGroup = peeked.entity === 'group'}
	{@const isClan = peeked.entity === 'clan'}
	{@const isSword = peeked.entity === 'sword'}
	{@const linkedSword = !isSword && peeked.blade ? swordOfPerson(peeked.id) : undefined}
	{@const stageYear = profiles.year}
	{@const art = avatarOf(peeked, undefined, stageYear)}
	{@const photo = photoOf(peeked)}
	{@const binyeoArt = binyeoArtOf(peeked)}
	{@const swordArt = swordArtOf(peeked)}
	{@const flag = kingdomFlag(peeked.kingdom)}
	{@const ko = koreanOf(peeked, stageYear)}
	{@const koMode = reading.lang === 'ko'}
	{@const who = koMode ? (ko || nameOf(peeked, stageYear)) : nameOf(peeked, stageYear)}
	{@const role = koMode ? titleKoOf(peeked, stageYear) : titleOf(peeked, stageYear)}
	{@const memberships = isOrg || isGroup || isClan || isBond ? [] : orgsOf(peeked)}
	{@const groupMemberships =
		isOrg || isGroup || isClan || isBond ? [] : groupsOf(peeked)}
	{@const orgMembers = isOrg
		? membersOf(peeked.id)
		: isGroup
			? groupMembersOf(peeked.id)
			: isClan
				? clanMembersOf(peeked.id)
				: []}
	{@const clanLabel = isOrg || isGroup || isClan || isBond || isPlace ? undefined : clanOf(peeked)}
	{@const clanEntries =
		isOrg || isGroup || isClan || isBond || isPlace ? [] : clanEntriesOf(peeked)}
	{@const accentA = accents[0] ?? k.color}
	{@const accentB = accents[1] ?? accents[0] ?? k.color}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="scrim" onclick={() => closeProfile()}></div>
	<aside
		class="peek"
		style:--k={isBond ? accentA : k.color}
		style:--k2={isBond ? accentB : (peeked.colorSecondary ?? k.color)}
		aria-label="{who} profile"
	>
		<header class="peek-head">
			<button class="close" onclick={() => closeProfile()} aria-label="Close">✕</button>
			{#if peeked.main}<span class="lead">{ui('Lead')}</span>{/if}
			{#if peeked.entity === 'concept'}<span class="lead concept">{ui('Institution')}</span>{/if}
			{#if peeked.entity === 'organization'}<span class="lead concept">{ui('Organization')}</span>{/if}
			{#if peeked.entity === 'tribe'}<span class="lead concept">{ui('Tribe')}</span>{/if}
			{#if peeked.entity === 'group'}<span class="lead concept">{ui('Group')}</span>{/if}
			{#if peeked.entity === 'clan'}<span class="lead concept">{ui('Clan')}</span>{/if}
			{#if peeked.entity === 'flower'}<span class="lead concept">{ui('Flower')}</span>{/if}
			{#if peeked.entity === 'animal'}<span class="lead concept">{ui('Animal')}</span>{/if}
			{#if peeked.entity === 'god'}<span class="lead god">{ui('God')}</span>{/if}
			{#if isPlace}<span class="lead place">{ui('Place')}</span>{/if}
			{#if isBond}<span class="lead bond">{peeked.bond ? BOND_LABEL[peeked.bond] : ui('Bond')}</span>{/if}
			<a
				class="wiki-link"
				href={resolve(`/wiki?id=${encodeURIComponent(peeked.id)}`)}
				title={ui('Wiki')}>{ui('Wiki')}</a
			>
			{#if isPlace}
				{@const stageSite = stageSiteOf(peeked.id)}
				{#if stageSite}<StageLink site={stageSite} />{/if}
			{/if}
		</header>

		<div class="peek-body">
			{#if photo}
				<figure class="peek-photo">
					<img {...storyImg(photo, { kind: 'hero', priority: true, alt: who, sizes: '30rem' })} />
					{#if peeked.photoCredit}<figcaption>{peeked.photoCredit}</figcaption>{/if}
				</figure>
			{/if}

			<!-- The art stands on the right; the name, native script and defining
			     line sit in front of it, lifted off the picture by a scrim. -->
			<div class="hero" class:has-art={!!art} class:stand-in={isPlaceholderArt(art)} class:place={isPlace}>
				{#if art}
					<figure class="hero-art" aria-hidden="true">
						<img {...storyImg(art, { kind: 'portrait', priority: true, alt: '', sizes: '22rem' })} />
					</figure>
				{/if}
				<div class="hero-id">
					{#if !art && !photo}
						<span class="peek-avatar" aria-hidden="true">{hangulInitial(peeked)}</span>
					{/if}
					<h2 class="peek-name">{who}</h2>
					<p class="peek-native">
						{#if peeked.hanja}<span class="hanja">{peeked.hanja}</span>{/if}
						{#if ko && !koMode}<span class="ko">{ko}</span>{/if}
					</p>
					{#if peeked.quote}
						<figure class="defining">
							<blockquote>{peeked.quote}</blockquote>
						</figure>
					{/if}
				</div>
			</div>

			<dl class="props">
				{#if role}
					<div>
						<dt>{ui(isBond ? 'Bond' : isPlace ? 'Type' : 'Role')}</dt>
						<dd>
							{role}
							{#if reading.lang === 'both' && titleKoOf(peeked, stageYear) && titleKoOf(peeked, stageYear) !== role}
								<span class="clan-ko"> {titleKoOf(peeked, stageYear)}</span>
							{/if}
						</dd>
					</div>
				{/if}
				{#if isBond && peeked.between}
					<div>
						<dt>{ui('Between')}</dt>
						<dd class="between">
							{#each peeked.between as id, i (id)}
								{@const other = byId.get(id)}
								{#if i > 0}<span class="amp">·</span>{/if}
								{#if other}
									<button
										type="button"
										class="linkish partner"
										onclick={() => openProfile(other, stageYear)}
									>
										<span class="swatch" style:--sw={colorOf(other)} aria-hidden="true"></span>
										{koMode ? (koreanOf(other, stageYear) || nameOf(other, stageYear)) : nameOf(other, stageYear)}{#if reading.lang === 'both' && koreanOf(other, stageYear) && koreanOf(other, stageYear) !== nameOf(other, stageYear)}<span class="clan-ko"> ({koreanOf(other, stageYear)})</span>{/if}
									</button>
								{/if}
							{/each}
						</dd>
					</div>
				{/if}
				<div>
					<dt>{ui(isPlace ? 'Territory' : isBond ? 'Kingdoms' : 'Kingdom')}</dt>
					<dd>
						{#if isBond && peeked.between}
							<span class="pill-row">
								{#each peeked.between as id (id)}
									{@const other = byId.get(id)}
									{#if other}
										{@const pk = { ...KINGDOMS[other.kingdom], color: colorOf(other) }}
										<span class="pill" style:--pill={pk.color}>
											{#if kingdomFlag(other.kingdom)}<img class="pill-flag" src={kingdomFlag(other.kingdom)} alt="" />{/if}
											{kingdomName(other.kingdom, koMode ? 'ko' : 'en')}
										</span>
									{/if}
								{/each}
							</span>
						{:else}
							<span class="pill">
								{#if flag}<img class="pill-flag" src={flag} alt="" />{/if}
								{kingdomName(peeked.kingdom, koMode ? 'ko' : 'en')}{#if reading.lang === 'both' && kingdomName(peeked.kingdom, 'ko') !== kingdomName(peeked.kingdom, 'en')}<span class="clan-ko"> {kingdomName(peeked.kingdom, 'ko')}</span>{/if}
							</span>
						{/if}
					</dd>
				</div>
				{#if peeked.entity === 'nation' && k.icons}
					<div><dt>{ui('Signs')}</dt><dd class="icons">{k.icons}</dd></div>
				{/if}
				{#if peeked.blade || swordArt || (isSword && peeked.tagline)}
					<div class={{ 'prop-art': swordArt }}>
						<dt>{ui('Blade')}</dt>
						<dd class={{ 'prop-art-row': swordArt }}>
							{#if swordArt}
								<img
									class="prop-art-fig"
									{...storyImg(swordArt, { kind: 'hero', alt: '', sizes: '28rem' })}
								/>
							{/if}
							{#if isSword && peeked.tagline}
								<span class="prop-art-cap">{peeked.tagline}</span>
							{:else if peeked.blade}
								{#if linkedSword}
									<button
										type="button"
										class="prop-art-link"
										onclick={() => openProfile(linkedSword.id)}
									>
										<span class="prop-art-cap">{peeked.blade}</span>
									</button>
								{:else}
									<span class="prop-art-cap">{peeked.blade}</span>
								{/if}
							{/if}
						</dd>
					</div>
				{/if}
				{#if peeked.binyeo}
					<div class="prop-art">
						<dt>{ui('Binyeo')}</dt>
						<dd class="prop-art-row">
							{#if binyeoArt}
								<img
									class="prop-art-fig"
									{...storyImg(binyeoArt, { kind: 'hero', alt: '', sizes: '28rem' })}
								/>
							{/if}
							<span class="prop-art-cap">{peeked.binyeo}</span>
						</dd>
					</div>
				{/if}
				{#if lifespanOf(peeked)}
					<div>
						<dt>{ui(hasHumanAge(peeked) ? 'Lived' : 'Active')}</dt>
						<dd><Lifespan person={peeked} /></dd>
					</div>
				{/if}
				{#if hasHumanAge(peeked) && peeked.born != null && peeked.died != null}
					<div><dt>{ui('Age at death')}</dt><dd>{peeked.died - peeked.born}</dd></div>
				{/if}
				{#if peeked.hwarangClass}
					{@const hwColor = hwarangClassColor(peeked)}
					<div>
						<dt>{ui('Hwarang class')}</dt>
						<dd>
							<span
								class="hwarang-class-chip"
								style:--hw={hwColor}
								title="Hwarang {peeked.hwarangClass.label}"
								>{peeked.hwarangClass.label}</span
							>{#if peeked.hwarangClass.korean}
								<span class="clan-ko"> ({peeked.hwarangClass.korean})</span>{/if}
						</dd>
					</div>
				{/if}
				{#if clanLabel}
					<div>
						<dt>{ui('Clan')}</dt>
						<dd class="between">
							{#if clanEntries.length}
								{#each clanEntries as c, i (c.id)}
									{#if i > 0}<span class="amp">·</span>{/if}
									<button
										type="button"
										class="linkish"
										onclick={() => openProfile(c, stageYear)}
										>{koMode ? (c.korean || nameOf(c)) : nameOf(c)}{#if c.korean && !koMode}
											<span class="clan-ko"> ({c.korean})</span>{/if}</button>
									>
								{/each}
							{:else}
								{clanLabel}
							{/if}
						</dd>
					</div>
				{/if}
				{#if memberships.length}
					<div>
						<dt>{ui('Organizations')}</dt>
						<dd class="between">
							{#each memberships as org, i (org.id)}
								{#if i > 0}<span class="amp">·</span>{/if}
								<button
									type="button"
									class="linkish"
									onclick={() => openProfile(org, stageYear)}>{koMode ? (org.korean || nameOf(org)) : nameOf(org)}{#if reading.lang === 'both' && org.korean && org.korean !== nameOf(org)}<span class="clan-ko"> ({org.korean})</span>{/if}</button>
								>
							{/each}
						</dd>
					</div>
				{/if}
				{#if groupMemberships.length}
					<div>
						<dt>{ui('Groups')}</dt>
						<dd class="between">
							{#each groupMemberships as g, i (g.id)}
								{#if i > 0}<span class="amp">·</span>{/if}
								<button
									type="button"
									class="linkish"
									onclick={() => openProfile(g, stageYear)}>{koMode ? (g.korean || nameOf(g)) : nameOf(g)}{#if reading.lang === 'both' && g.korean && g.korean !== nameOf(g)}<span class="clan-ko"> ({g.korean})</span>{/if}</button>
								>
							{/each}
						</dd>
					</div>
				{/if}
				<div>
					<dt>{ui(isBond ? 'Colours' : 'Identifier')}</dt>
					<dd class="accent-row">
						{#each accents as hex (hex)}
							<code class="hex" style:--chip={hex}>{hex}</code>
						{/each}
					</dd>
				</div>
				{#if peeked.firstLine}
					<div>
						<dt>{ui('First line')}</dt>
						<dd class="spoken">
							{#if koMode && peeked.firstLine.ko}
								<span class="spoken-ko">{peeked.firstLine.ko}</span>
							{:else}
								<span class="spoken-en">“{peeked.firstLine.en}”</span>
								{#if peeked.firstLine.ko}
									<span class="spoken-ko">{peeked.firstLine.ko}</span>
								{/if}
							{/if}
						</dd>
					</div>
				{/if}
				{#if peeked.lastLine}
					<div>
						<dt>{ui('Last line')}</dt>
						<dd class="spoken">
							{#if koMode && peeked.lastLine.ko}
								<span class="spoken-ko">{peeked.lastLine.ko}</span>
							{:else}
								<span class="spoken-en">“{peeked.lastLine.en}”</span>
								{#if peeked.lastLine.ko}
									<span class="spoken-ko">{peeked.lastLine.ko}</span>
								{/if}
							{/if}
						</dd>
					</div>
				{/if}
			</dl>

			<p class="tagline">{peeked.tagline}</p>

			{#if epithetsOf(peeked).length}
				<ul class="sobriquets">
					{#each epithetsOf(peeked) as s (s.name)}
						<li>{koMode ? (s.korean ?? s.name) : s.name}</li>
					{/each}
				</ul>
			{/if}

			{#if orgMembers.length}
				<h3>{ui('Members')}</h3>
				<ul class="between" style="flex-direction: column; align-items: flex-start; gap: 0.2rem;">
					{#each orgMembers as m (m.id)}
						<li>
							<button
								type="button"
								class="linkish"
								onclick={() => openProfile(m, stageYear)}>{koMode ? (koreanOf(m, stageYear) || nameOf(m, stageYear)) : nameOf(m, stageYear)}{#if reading.lang === 'both' && koreanOf(m, stageYear) && koreanOf(m, stageYear) !== nameOf(m, stageYear)}<span class="clan-ko"> ({koreanOf(m, stageYear)})</span>{/if}</button>
							>
						</li>
					{/each}
				</ul>
			{/if}

			{#if peeked.nature}
				<h3>{ui('Nature')}</h3>
				<p class="arc nature">{peeked.nature}</p>
			{/if}

			{#if peeked.arc}
				<h3>
					{ui(
						isBond
							? 'Story of the bond'
							: isPlace
								? 'About this place'
								: isOrg
									? 'About this organization'
									: isGroup
										? 'About this group'
										: peeked.entity === 'god'
											? 'Myth'
											: 'Character arc'
					)}
				</h3>
				<p class="arc">{peeked.arc}</p>
			{/if}

			{#if peeked.events?.length}
				<h3>{ui('Key events')}</h3>
				<ol class="timeline">
					{#each chronological(peeked.events) as ev, i (i)}
						<li>
							<span class="tl-year">{ev.year == null ? '—' : ev.year < 0 ? `${-ev.year} ${ui('BCE')}` : ev.year}</span>
							<span class="tl-dot" aria-hidden="true"></span>
							<span class="tl-text">
								{ev.label}
								{#if peeked.born != null && ev.year != null && ev.year >= peeked.born}
									<span class="tl-age">{koMode ? `${ev.year - peeked.born}살` : `age ${ev.year - peeked.born}`}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	</aside>
{/if}

<style lang="scss">
	/* ————— hover preview ————— */

	.card {
		position: fixed;
		z-index: 120;
		width: 19rem;
		transform: translate(-50%, -100%);
		background: var(--glass);
		backdrop-filter: blur(18px) saturate(150%);
		border: 1px solid var(--hairline);
		border-top: 2px solid var(--k);
		border-radius: var(--radius);
		box-shadow: 0 20px 55px rgba(0, 0, 0, 0.6);
		padding: 0.8rem 0.9rem;
		pointer-events: none;
		animation: pop 0.24s cubic-bezier(0.22, 0.61, 0.36, 1);
		&.below {
			transform: translate(-50%, 0);
		}
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: translate(-50%, calc(-100% + 6px)) scale(0.97);
		}
	}

	.card-top {
		display: flex;
		align-items: center;
		gap: 0.55rem;
	}

	.avatar,
	.peek-avatar {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 2rem;
		height: 2rem;
		overflow: hidden;
		border-radius: var(--radius);
		font-family: var(--serif);
		font-weight: 700;
		color: #fff;
		background: transparent;
	}

	.avatar:not(:has(img)),
	.peek-avatar:not(:has(img)) {
		background: color-mix(in srgb, var(--k) 72%, #000);
	}

	/* Full standing bust — never crop heads/feet. */

	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center bottom;
		background: transparent;
	}

	.avatar.silhouette img {
		opacity: 0.62;
	}

	.card-id {
		min-width: 0;
		flex: 1;
	}

	.card-name {
		display: block;
		font-weight: 600;
		font-size: 0.92rem;
		color: var(--fg-strong);
		letter-spacing: var(--tracking-display);
	}

	.card-sub {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	.k-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--k);
	}

	.card-flag {
		width: 0.95rem;
		height: 0.64rem;
		object-fit: cover;
		border-radius: 1px;
	}

	.card-age {
		font-family: var(--serif);
		font-size: 1.2rem;
		font-weight: 700;
		color: var(--k);
		line-height: 1;
	}

	.card-title {
		margin: 0.55rem 0 0;
		font-size: 0.75rem;
		color: var(--fg-dim);
	}

	.card-line {
		margin: 0.35rem 0 0;
		font-size: 0.8rem;
		line-height: 1.45;
		color: var(--fg);
	}

	.card-hint {
		margin: 0.55rem 0 0;
		font-size: 0.66rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	/* ————— floating profile peek ————— */

	.scrim {
		position: fixed;
		inset: 0;
		z-index: 110;
		background: rgba(0, 0, 0, 0.55);
		backdrop-filter: blur(2px);
		animation: fade 0.3s ease;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	.peek {
		position: fixed;
		top: 0.85rem;
		right: 0.85rem;
		bottom: 0.85rem;
		z-index: 115;
		width: min(30rem, calc(100vw - 1.7rem));
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--panel);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-top: 2px solid var(--k);
		border-radius: var(--radius);
		box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55), 0 8px 24px rgba(0, 0, 0, 0.35);
		animation: slide 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
	}

	@keyframes slide {
		from {
			opacity: 0.85;
			transform: translateX(calc(100% + 1rem));
		}
	}

	.peek-head {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 0.6rem;
		padding: 0.8rem 1rem;
		border-bottom: 1px solid var(--hairline);
		background: var(--panel);
	}

	.close {
		width: 1.8rem;
		height: 1.8rem;
		display: grid;
		place-items: center;
		font-size: 0.8rem;
		color: var(--fg-dim);
		background: transparent;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		cursor: pointer;
		transition: background 0.2s var(--ease), color 0.2s var(--ease);
		&:hover {
			background: color-mix(in srgb, var(--fg) 8%, transparent);
			color: var(--fg-strong);
		}
	}

	.accent-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.hex {
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.72rem;
		color: #fffdf8;
		border: 1px solid color-mix(in srgb, var(--chip, var(--k)) 45%, transparent);
		background: var(--chip, var(--k));
		border-radius: var(--radius);
		padding: 0.05rem 0.4rem;
		text-shadow: 0 0 2px rgba(0, 0, 0, 0.65);
	}

	.lead.concept {
		color: var(--fg-dim);
		border-color: var(--hairline);
	}

	.lead.god {
		color: color-mix(in srgb, var(--gold, #d8b26a) 75%, var(--fg-strong));
		border-color: color-mix(in srgb, var(--gold, #d8b26a) 45%, transparent);
	}

	.lead.place {
		color: color-mix(in srgb, var(--k) 65%, var(--fg-strong));
		border-color: color-mix(in srgb, var(--k) 40%, transparent);
	}

	.lead.bond {
		color: color-mix(in srgb, var(--k) 70%, var(--fg-strong));
		border-color: color-mix(in srgb, var(--k) 45%, transparent);
	}

	/* place art: fill the hero like a landscape, not a bust */

	.hero.place.has-art {
		min-height: 13.5rem;
	}

	.hero.place .hero-art {
		inset: 0;
		width: 100%;
		& img {
			object-fit: cover;
			object-position: center;
			-webkit-mask-image: none;
			mask-image: none;
		}
	}

	.hero.place.has-art::after {
		display: none;
	}

	.hero.place .hero-id {
		text-shadow: 0 1px 10px rgba(8, 8, 12, 0.72);
	}

	.between {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		& .amp {
			opacity: 0.45;
			margin: 0 0.1rem;
		}
	}

	.clan-ko {
		font-weight: 400;
		color: var(--fg-dim);
	}

	.hwarang-class-chip {
		display: inline-block;
		margin-right: 0.2rem;
		padding: 0.08rem 0.38rem;
		border-radius: var(--radius-pill);
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		vertical-align: 0.12em;
		color: color-mix(in srgb, var(--hw) 72%, var(--fg));
		background: color-mix(in srgb, var(--hw) 14%, transparent);
		border: 1px solid color-mix(in srgb, var(--hw) 28%, transparent);
	}

	.between .partner {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.swatch {
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 2px;
		background: var(--sw);
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
		flex-shrink: 0;
	}

	.pill-row {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		& .pill {
			border-color: color-mix(in srgb, var(--pill, var(--k)) 45%, transparent);
			background: color-mix(in srgb, var(--pill, var(--k)) 16%, transparent);
		}
	}

	.spoken {
		display: flex;
		flex-direction: column;
		gap: 0.18rem;
	}

	.spoken-en {
		font-family: var(--serif);
		font-style: italic;
		color: var(--fg-strong);
		line-height: 1.35;
	}

	.spoken-ko {
		font-size: 0.82rem;
		color: var(--fg-dim);
	}

	.linkish {
		padding: 0;
		border: none;
		background: none;
		color: color-mix(in srgb, var(--k) 55%, var(--fg-strong));
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.15em;
		cursor: pointer;
		&:hover {
			color: var(--fg-strong);
		}
	}

	.lead {
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--gold);
		border: 1px solid rgba(216, 178, 106, 0.4);
		border-radius: var(--radius-pill);
		padding: 0.15rem 0.55rem;
	}

	.wiki-link {
		margin-left: auto;
		font-size: 0.62rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		text-decoration: none;
		color: var(--fg-faint);
		padding: 0.15rem 0.45rem;
		border-radius: var(--radius);
		transition: color 0.2s var(--ease), background 0.2s var(--ease);
		&:hover {
			color: var(--gold);
			background: rgba(216, 178, 106, 0.08);
		}
	}

	.peek-body {
		flex: 1;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		padding: 1.6rem 1.8rem 4rem;
	}

	/* ————— hero: art on the right, identity in front of it ————— */

	.hero {
		position: relative;
		margin: 0 0 1.3rem;
		&.has-art {
			/* bleed to body edges (shell overflow clips to rounded frame) */
			margin: -1.6rem -1.8rem 1.4rem;
			padding: 1.6rem 1.8rem 1.3rem;
			display: flex;
			align-items: flex-end;
			min-height: 17.5rem;
			overflow: hidden;
			background: color-mix(in srgb, var(--k) 13%, var(--panel-sunken));
			border-bottom: 1px solid var(--hairline);
		}
		&.stand-in .hero-art img {
			/* a placeholder body: present, but visibly not a likeness */
			opacity: 0.45;
		}
	}

	.hero-art {
		position: absolute;
		inset: 0 0 0 auto;
		z-index: 0;
		width: min(22rem, 72%);
		margin: 0;
		pointer-events: none;
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: contain;
			object-position: right center;
			/* soft edge toward the name — keep the bust itself opaque */
			-webkit-mask-image: linear-gradient(to right, transparent 0%, #000 18%, #000 100%);
			mask-image: linear-gradient(to right, transparent 0%, #000 18%, #000 100%);
		}
	}

	/* Panel wash only under the text column — do not grey out the portrait. */

	.hero.has-art::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background: linear-gradient( 100deg, var(--panel) 0%, color-mix(in srgb, var(--panel) 88%, transparent) 34%, color-mix(in srgb, var(--panel) 35%, transparent) 52%, transparent 68% );
	}

	.hero-id {
		position: relative;
		z-index: 2;
		max-width: 20rem;
	}

	/* ————— the line the character would answer everything with ————— */

	.defining {
		position: relative;
		margin: 1rem 0 0;
		padding-left: 1.2rem;
		&::before {
			content: '\201C';
			position: absolute;
			left: -0.05rem;
			top: 0.62em;
			font-family: var(--serif);
			font-size: 2.2rem;
			line-height: 0;
			color: color-mix(in srgb, var(--k) 60%, var(--gold));
		}
		& blockquote {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.14rem;
			font-style: italic;
			font-weight: 500;
			line-height: 1.45;
			letter-spacing: var(--tracking-display);
			color: var(--fg-strong);
			text-shadow: 0 1px 14px color-mix(in srgb, var(--bg) 80%, transparent);
		}
	}

	.peek-photo {
		margin: 0 0 1.1rem;
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--hairline);
		& img {
			display: block;
			width: 100%;
			max-height: 15rem;
			object-fit: cover;
		}
		& figcaption {
			padding: 0.4rem 0.6rem;
			font-size: 0.62rem;
			letter-spacing: 0.03em;
			color: var(--fg-faint);
			background: color-mix(in srgb, var(--fg) 3%, transparent);
		}
	}

	.peek-avatar {
		width: 3.4rem;
		height: 3.4rem;
		border-radius: var(--radius);
		font-size: 1.5rem;
		margin-bottom: 0.9rem;
	}

	.peek-name {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.9rem;
		font-weight: 700;
		letter-spacing: var(--tracking-display);
		line-height: 1.1;
		color: var(--fg-strong);
	}

	.peek-native {
		margin: 0.3rem 0 0;
		display: flex;
		gap: 0.7rem;
		font-family: 'Stele Text', 'Noto Serif KR', serif;
		& .hanja {
			color: var(--k);
			font-weight: 900;
		}
		& .ko {
			color: var(--fg-dim);
		}
	}

	.props {
		margin: 0 0 1.4rem;
		display: grid;
		gap: 0.05rem;
		& > div {
			display: grid;
			grid-template-columns: 7.5rem 1fr;
			align-items: baseline;
			padding: 0.32rem 0;
			border-bottom: 1px solid color-mix(in srgb, var(--fg) 5%, transparent);
		}
	}

	dt {
		font-size: 0.74rem;
		color: var(--fg-faint);
	}

	dd {
		margin: 0;
		font-size: 0.85rem;
		color: var(--fg);
	}

	.props > div.prop-art {
		grid-template-columns: 1fr;
		gap: 0.35rem;
		align-items: start;
	}

	.prop-art-row {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.45rem;
	}

	.prop-art-fig {
		display: block;
		width: 100%;
		height: auto;
		object-fit: contain;
	}

	.prop-art-cap {
		line-height: 1.45;
	}

	.prop-art-link {
		display: block;
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: pointer;
		&:hover .prop-art-cap {
			text-decoration: underline;
			text-underline-offset: 0.15em;
		}
	}

	.pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.72rem;
		padding: 0.1rem 0.5rem 0.1rem 0.28rem;
		border-radius: var(--radius-pill);
		color: color-mix(in srgb, var(--k) 70%, var(--fg-strong));
		background: color-mix(in srgb, var(--k) 22%, transparent);
		border: 1px solid color-mix(in srgb, var(--k) 40%, transparent);
	}

	.pill-flag {
		width: 1.15rem;
		height: 0.76rem;
		object-fit: cover;
		border-radius: 2px;
		flex-shrink: 0;
	}

	.icons {
		font-size: 0.78rem;
		letter-spacing: 0.02em;
		color: var(--fg-dim);
	}

	.tagline {
		margin: 0 0 1.6rem;
		font-family: var(--serif);
		font-style: italic;
		font-size: 1.02rem;
		line-height: 1.5;
		color: color-mix(in srgb, var(--k) 45%, var(--fg-strong));
	}

	.sobriquets {
		list-style: none;
		margin: -0.8rem 0 1.4rem;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		& li {
			padding: 0.15rem 0.5rem;
			border: 1px solid color-mix(in srgb, var(--k) 40%, transparent);
			border-radius: var(--radius-pill);
			font-size: 0.72rem;
			font-style: italic;
			color: var(--fg-dim);
		}
	}

	h3 {
		margin: 1.5rem 0 0.6rem;
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.arc {
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.48;
		color: var(--fg-dim);
	}

	/* ————— timeline ————— */

	.timeline {
		list-style: none;
		margin: 0;
		padding: 0;
		& li {
			position: relative;
			display: grid;
			grid-template-columns: 3.6rem 1rem minmax(0, 1fr);
			align-items: start;
			padding-bottom: 0.85rem;
		}
	}

	.tl-year {
		font-family: var(--serif);
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--fg-strong);
		letter-spacing: 0;
	}

	.tl-dot {
		position: relative;
		width: 100%;
		height: 100%;
		&::before {
			content: '';
			position: absolute;
			left: 50%;
			top: 0.42em;
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--k);
			transform: translateX(-50%);
			box-shadow: 0 0 12px -1px var(--k);
		}
	}

	/* connector line, hidden on the last item */

	.timeline li:not(:last-child) .tl-dot::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 1.1em;
		bottom: -0.85rem;
		width: 1px;
		background: color-mix(in srgb, var(--fg) 12%, transparent);
		transform: translateX(-50%);
	}

	.tl-text {
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--fg-dim);
	}

	.tl-age {
		display: inline-block;
		margin-left: 0.4rem;
		font-size: 0.68rem;
		color: var(--fg-faint);
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		padding: 0 0.4rem;
		white-space: nowrap;
	}

	/* narrow panel: floating inset + bust gives ground for name/quote */

	@media (max-width: 560px) {
		.card {
			width: min(19rem, calc(100vw - 1.5rem));
		}
		.peek {
			top: max(0.35rem, env(safe-area-inset-top, 0px));
			right: max(0.35rem, env(safe-area-inset-right, 0px));
			bottom: max(0.35rem, env(safe-area-inset-bottom, 0px));
			left: max(0.35rem, env(safe-area-inset-left, 0px));
			width: auto;
			border-radius: var(--radius);
		}
		.close {
			width: 2.75rem;
			height: 2.75rem;
			font-size: 0.95rem;
		}
		.peek-body {
			padding: 1.25rem 1.2rem max(3.5rem, calc(env(safe-area-inset-bottom, 0px) + 2rem));
		}
		.hero.has-art {
			min-height: 12.5rem;
			margin: -1.25rem -1.2rem 1.15rem;
			padding: 1.25rem 1.2rem 1.1rem;
		}
		.hero-art {
			width: 58%;
		}
		.props > div {
			grid-template-columns: 6.2rem 1fr;
		}
		.defining blockquote {
			font-size: 1.02rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		.peek,
		.scrim {
			animation: none;
		}
	}
</style>
