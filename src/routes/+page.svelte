<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { dev } from '$app/environment';
	import { page } from '$app/state';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { hrefWithNsfw } from '$lib/nsfwUi.svelte';
	import { lastEpisodeLink, reading, type LastEpisodeLink } from '$lib/readingState.svelte';
	import { LINK_GROUPS, SITE_LINKS } from '$lib/siteLinks';
	import type { Attachment } from 'svelte/attachments';

	let { data } = $props();

	let ko = $derived(reading.lang === 'ko');
	const t = (c: { en: string; ko: string }) => (ko ? c.ko : c.en);

	function href(path: string): string {
		const [base, q] = path.split('?');
		const resolved = (resolve as (p: string) => string)(base || '/');
		return hrefWithNsfw(q ? `${resolved}?${q}` : resolved, page.url);
	}
	const readHref = (ep: string) => href(`/read?ep=${encodeURIComponent(ep)}`);
	const n = (v: number) => v.toLocaleString(ko ? 'ko-KR' : 'en-US');

	let resume = $state<LastEpisodeLink | null>(null);
	let read = $derived.by(() => {
		if (resume)
			return {
				label: ko ? '이어 읽기' : 'Continue reading',
				ep: resume.label ? t(resume.label) : null,
				href: readHref(resume.ep)
			};
		if (data.first)
			return { label: ko ? '첫 화부터 읽기' : 'Begin the story', ep: t(data.first.label), href: readHref(data.first.ep) };
		return null;
	});

	/* The map draws the whole border history; it loads once the Atlas scrolls near. */
	let atlasNear = $state(false);
	const MapTimelapse = $derived(atlasNear ? import('$lib/components/MapTimelapse.svelte') : null);
	const nearAtlas: Attachment<HTMLElement> = (node) => {
		if (typeof IntersectionObserver === 'undefined') return void (atlasNear = true);
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				atlasNear = true;
				io.disconnect();
			},
			{ rootMargin: '400px' }
		);
		io.observe(node);
		return () => io.disconnect();
	};

	/** One line under each door in the repository. Pages without one show their label alone. */
	const LEDES: Record<string, { en: string; ko: string }> = {
		'/read': { en: 'The chronicle, episode by episode.', ko: '연대기를 한 화씩.' },
		'/books': { en: 'Volumes on a shelf, by part.', ko: '부마다 꽂힌 권.' },
		'/stories': { en: 'Every story at a glance.', ko: '모든 이야기 한눈에.' },
		'/breaking': { en: 'The Great Han people.', ko: '대한사람.' },
		'/later': { en: 'The Later Three Kingdoms.', ko: '후삼국.' },
		'/wives': { en: 'Queens and the courts they ran.', ko: '왕후와 그들의 궁.' },
		'/timeline': { en: 'Six centuries in one line.', ko: '여섯 세기를 한 줄로.' },
		'/events': { en: 'Wars, pacts, and turning points.', ko: '전쟁, 맹약, 전환점.' },
		'/parallel': { en: 'Years stacked against lives.', ko: '세월과 목숨이 겹친다.' },
		'/comic': { en: 'The chronicle as panels.', ko: '만화로 보는 연대기.' },
		'/quotes': { en: 'Lines worth carving in stone.', ko: '돌에 새길 만한 말.' },
		'/tree': { en: 'Royal blood as a living diagram.', ko: '살아 있는 왕통도.' },
		'/wiki': { en: 'Every name, place, sword, bond.', ko: '이름, 땅, 칼, 인연.' },
		'/characters': { en: 'Who loves, hates, and serves whom.', ko: '누가 누구를 사랑하고 미워하나.' },
		'/map': { en: 'The peninsula as it changes.', ko: '바뀌는 반도.' },
		'/stage': { en: 'Walk the kingdoms in 3D.', ko: '3D로 걷는 왕국.' },
		'/momal': { en: 'Ask the chronicle anything.', ko: '연대기에게 무엇이든.' },
		'/about': { en: 'What this is, and why.', ko: '이 이야기에 대하여.' },
		'/guide': { en: 'How to read it.', ko: '읽는 법.' },
		'/research': { en: 'The sources under the myth.', ko: '신화 아래의 사료.' },
		'/images': { en: 'The chronicle as a gallery.', ko: '연대기를 그림으로.' },
		'/music': { en: 'Leitmotifs and the score.', ko: '주제 선율과 음악.' },
		'/scenes': { en: 'Scenes, cut by mood.', ko: '분위기별 장면.' }
	};

	/** The nav calls both readers "Read"; here they sit side by side, so the shelf gets its own name. */
	const TITLES: Record<string, { en: string; ko: string }> = {
		'/books': { en: 'Library', ko: '서가' }
	};

	/** Every page of the universe, filed the way the ⋯ menu files them. Studio tools stay in dev. */
	const SHELVES = LINK_GROUPS.filter((g) => dev || g.id !== 'studio')
		.map((g) => ({ ...g, links: SITE_LINKS.filter((l) => l.group === g.id && l.href !== '/') }))
		.filter((g) => g.links.length);

	onMount(() => {
		/* Very old links put the reader's spot in the hash of `/`. */
		if (location.hash) {
			void goto(`${resolve('/read')}${location.search}${location.hash}`, { replaceState: true });
			return;
		}
		resume = lastEpisodeLink();
	});
</script>

<svelte:head>
	<title>King for All 삼한왕검</title>
	<meta
		name="description"
		content={ko
			? '삼한왕검 — 신화에서 시작해 삼국의 끝까지, 한 세계로 지은 서사. 연대기, 위키, 지도, 장면, 음악.'
			: 'King for All — an epic of Samhan from its founding myths to the fall of the Three Kingdoms. One universe: the chronicle, a wiki, maps, stills and music.'}
	/>
	{#if data.gallery[0]}
		<link rel="preload" as="image" href={data.gallery[0].src} fetchpriority="high" />
	{/if}
</svelte:head>

<main class="home">
	<!-- ── Threshold ─────────────────────────────────────────── -->
	<section class="threshold" aria-labelledby="home-title">
		<div class="mosaic" aria-hidden="true">
			{#each data.gallery as still, i (i)}
				<img src={still.src} alt="" loading={i < 6 ? 'eager' : 'lazy'} decoding="async" style:--i={i} />
			{/each}
		</div>
		<div class="veil" aria-hidden="true"></div>

		<div class="threshold-inner">
			<SiteNavSpace />
			<img class="seal" src="/samhan_logo.png" alt="" width="160" height="160" />
			<p class="kicker">{ko ? '신화에서 삼국의 끝까지' : 'From the founding myths to the last of the Three Kingdoms'}</p>
			<h1 id="home-title">
				<span class="title-en">King for All</span>
				<span class="title-ko" lang="ko">삼한왕검</span>
			</h1>
			<p class="premise">
				{ko
					? '하늘에서 내려온 신의 아들에서 시작해, 고구려·백제·신라가 한 왕을 두고 칼을 겨루기까지. 역사를 몰라도 따라올 수 있게 쓴, 드라마보다 큰 삼한의 서사.'
					: 'It begins with a son of heaven coming down to the mountain, and ends with three kingdoms fighting over who will be king of them all. An epic of ancient Korea, written so you need not know the history to follow it.'}
			</p>

			<div class="actions">
				{#if read}
					<a class="primary" href={read.href}>
						<span class="material-symbols-outlined" aria-hidden="true">auto_stories</span>
						<span>
							<span class="a-label">{read.label}</span>
							{#if read.ep}<span class="a-ep">{read.ep}</span>{/if}
						</span>
					</a>
				{/if}
				<a class="ghost" href={href('/intro')}>
					<span class="material-symbols-outlined" aria-hidden="true">play_circle</span>
					{ko ? '프롤로그 보기' : 'Watch the prologue'}
				</a>
				<a class="ghost" href="#universe">
					<span class="material-symbols-outlined" aria-hidden="true">explore</span>
					{ko ? '세계 둘러보기' : 'Explore the world'}
				</a>
			</div>

			<dl class="stats">
				<div><dt>{ko ? '시대' : 'Span'}</dt><dd>{data.stats.range}</dd></div>
				<div><dt>{ko ? '부' : 'Parts'}</dt><dd>{n(data.stats.parts)}</dd></div>
				<div><dt>{ko ? '화' : 'Episodes'}</dt><dd>{n(data.stats.episodes)}</dd></div>
				<div><dt>{ko ? '단어' : 'Words'}</dt><dd>{n(data.stats.words)}</dd></div>
				<div><dt>{ko ? '인물' : 'Characters'}</dt><dd>{n(data.stats.people)}</dd></div>
				<div><dt>{ko ? '위키' : 'Wiki'}</dt><dd>{n(data.stats.wiki)}</dd></div>
				<div><dt>{ko ? '장면' : 'Stills'}</dt><dd>{n(data.stats.stills)}</dd></div>
			</dl>
		</div>
	</section>

	<div class="body">
		<!-- ── The saga ─────────────────────────────────────────── -->
		<section class="band" aria-labelledby="saga-h">
			<header class="band-head">
				<p class="eyebrow">{ko ? '이야기' : 'The saga'}</p>
				<h2 id="saga-h">{ko ? '부로 나뉜 하나의 이야기' : 'One story, told in parts'}</h2>
				<a class="more" href={href('/books')}>{ko ? '서가 전체' : 'The whole shelf'} →</a>
			</header>
			<ol class="parts">
				{#each data.parts as part, i (part.id)}
					<li>
						<a href={part.ep ? readHref(part.ep) : href('/books')}>
							<div class="part-art">
								{#if part.still}<img src={part.still} alt="" loading="lazy" decoding="async" />{/if}
								<span class="part-no">{i + 1}</span>
							</div>
							<div class="part-copy">
								<p class="part-label">{part.label} · {part.range}</p>
								<h3>{t(part.title)}</h3>
								{#if part.synopsis}<p class="part-syn">{t(part.synopsis)}</p>{/if}
								<p class="part-count">{n(part.episodes)} {ko ? '화' : 'episodes'}</p>
							</div>
						</a>
					</li>
				{/each}
			</ol>
		</section>

		<!-- ── Three kingdoms ───────────────────────────────────── -->
		<section class="band" aria-labelledby="realms-h">
			<header class="band-head">
				<p class="eyebrow">{ko ? '세 나라' : 'The realms'}</p>
				<h2 id="realms-h">{ko ? '하나의 반도, 세 개의 왕관' : 'One peninsula, three crowns'}</h2>
			</header>
			<div class="realms">
				{#each data.kingdoms as k (k.id)}
					<a class="realm" href={href(`/wiki?id=nation-${k.id}`)} style:--realm={k.color}>
						{#if k.flag}<img class="flag" src={k.flag} alt="" width="56" height="40" />{/if}
						<span class="realm-name">{k.label}<span lang="ko">{k.korean}</span></span>
						<span class="realm-count">{n(k.people)} {ko ? '명' : 'people'}</span>
					</a>
				{/each}
			</div>
		</section>

		<!-- ── The cast ─────────────────────────────────────────── -->
		<section class="band" aria-labelledby="cast-h">
			<header class="band-head">
				<p class="eyebrow">{ko ? '인물' : 'The cast'}</p>
				<h2 id="cast-h">{ko ? '가장 많이 말하는 얼굴들' : 'The voices you will hear most'}</h2>
				<a class="more" href={href('/characters')}>{ko ? '인물 관계도' : 'Who is who'} →</a>
			</header>
			<ul class="cast">
				{#each data.cast as f (f.id)}
					<li>
						<a href={href(`/wiki?id=${encodeURIComponent(f.id)}`)} style:--ring={f.color} title={f.title ?? f.name}>
							<img src={f.avatar} alt="" loading="lazy" decoding="async" />
							<span class="face-name">{ko && f.korean ? f.korean : f.name}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>

		<!-- ── Atlas ────────────────────────────────────────────── -->
		<section class="band atlas" aria-labelledby="atlas-h" {@attach nearAtlas}>
			<div class="atlas-copy">
				<p class="eyebrow">{ko ? '지도' : 'The atlas'}</p>
				<h2 id="atlas-h">{ko ? '해마다 바뀌는 국경' : 'Borders that move with the years'}</h2>
				<p>
					{ko
						? `${n(data.stats.places)}곳의 땅과 성, 그리고 그 사이를 오간 전쟁. 지도는 이야기와 함께 움직입니다.`
						: `${n(data.stats.places)} places, the wars fought between them, and a map that moves with the story.`}
				</p>
				<div class="atlas-links">
					<a class="ghost small" href={href('/map')}>{ko ? '지도' : 'Map'}</a>
					<a class="ghost small" href={href('/timeline')}>{ko ? '연표' : 'Timeline'}</a>
					<a class="ghost small" href={href('/stage')}>3D</a>
				</div>
			</div>
			<a class="atlas-map" href={href('/map')} aria-label={ko ? '지도 열기' : 'Open the map'}>
				{#if MapTimelapse}
					{#await MapTimelapse then { default: Map }}
						<Map {ko} />
					{/await}
				{/if}
			</a>
		</section>

		<!-- ── Library ──────────────────────────────────────────── -->
		<section class="band" aria-labelledby="lib-h">
			<header class="band-head">
				<p class="eyebrow">{ko ? '서가' : 'The library'}</p>
				<h2 id="lib-h">{ko ? '권으로 읽기' : 'Read it as books'}</h2>
				<a class="more" href={href('/books')}>{ko ? '서가 열기' : 'Open the shelf'} →</a>
			</header>
			<ul class="shelf">
				{#each data.volumes as v (v.id)}
					<li>
						<a href={href(`/books?v=${encodeURIComponent(v.id)}`)} title={t(v.title)} style:--spine={v.spine} style:--ink={v.ink}>
							{#if v.cover}
								<img src={v.cover} alt="" loading="lazy" decoding="async" />
							{:else}
								<span class="spine-title">{t(v.title)}</span>
							{/if}
							<span class="vol-no">{v.number}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>

		<!-- ── The universe ─────────────────────────────────────── -->
		<section class="band" id="universe" aria-labelledby="uni-h">
			<header class="band-head">
				<p class="eyebrow">{ko ? '세계' : 'The universe'}</p>
				<h2 id="uni-h">{ko ? '이 세계의 모든 문' : 'Every door into the world'}</h2>
			</header>
			<div class="shelves">
				{#each SHELVES as g (g.id)}
					<div class="shelf-group">
						<h3>{ko ? g.ko : g.en}</h3>
						<ul class="doors">
							{#each g.links as l (l.href + l.icon)}
								<li>
									<a href={href(l.href)}>
										<span class="material-symbols-outlined" aria-hidden="true">{l.icon}</span>
										<span class="door-title">{TITLES[l.href] ? t(TITLES[l.href]) : ko ? l.ko : l.label}</span>
										{#if LEDES[l.href]}<span class="door-lede">{t(LEDES[l.href])}</span>{/if}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>

		<!-- ── Momal ────────────────────────────────────────────── -->
		<section class="band ask">
			<p class="eyebrow">{ko ? '모말' : 'Momal'}</p>
			<h2>{ko ? '길을 잃었다면, 물어보세요.' : 'Lost? Ask.'}</h2>
			<p>
				{ko
					? '모말은 이 연대기를 다 읽은 안내자입니다. 누가 누구의 아들인지, 그 전투는 언제였는지.'
					: 'Momal has read the whole chronicle. Whose son is that, when was that battle, what happened to her.'}
			</p>
			<a class="primary" href={href('/momal')}>
				<span class="material-symbols-outlined" aria-hidden="true">forum</span>
				<span class="a-label">{ko ? '모말에게 묻기' : 'Ask Momal'}</span>
			</a>
		</section>
	</div>
</main>

<style lang="scss">
	.home {
		--home-max: 74rem;
		padding-bottom: calc(2rem + var(--tabbar-space, 0px));
	}

	/* ── Threshold ─────────────────────────────────────────── */

	.threshold {
		position: relative;
		min-height: min(100svh, 56rem);
		display: grid;
		overflow: hidden;
		isolation: isolate;
		color: #ece9e4;
		background: #0a0908;
	}

	:global(html[data-theme='light']) .threshold {
		color: var(--fg);
		background: var(--bg);
	}

	.mosaic {
		position: absolute;
		inset: -6% -4%;
		z-index: -2;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		grid-auto-rows: 1fr;
		gap: 4px;
		transform: rotate(-4deg) scale(1.08);
		animation: drift 80s linear infinite alternate;
		/* A gallery wall, not a collage: the stills recede to quiet tone. */
		opacity: 0.5;
		filter: grayscale(0.7) contrast(0.92);
		& img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			opacity: 0;
			animation: rise 1.6s var(--ease-out) forwards;
			animation-delay: calc(var(--i) * 70ms);
		}
	}

	@keyframes rise {
		to {
			opacity: 1;
		}
	}

	@keyframes drift {
		to {
			transform: rotate(-4deg) scale(1.08) translateY(-6%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mosaic,
		.mosaic img {
			animation: none;
			opacity: 1;
		}
	}

	:global(html[data-theme='light']) .mosaic {
		opacity: 0.2;
		filter: grayscale(0.9) contrast(0.85) brightness(1.15);
	}

	.veil {
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			radial-gradient(ellipse 70% 60% at 50% 48%, rgba(10, 9, 8, 0.6), rgba(10, 9, 8, 0.94) 80%),
			linear-gradient(to bottom, rgba(10, 9, 8, 0.4), transparent 30%, transparent 70%, var(--bg));
	}

	:global(html[data-theme='light']) .veil {
		background:
			radial-gradient(ellipse 70% 60% at 50% 48%, rgba(252, 250, 248, 0.82), rgba(252, 250, 248, 0.97) 80%),
			linear-gradient(to bottom, rgba(252, 250, 248, 0.5), transparent 30%, transparent 70%, var(--bg));
	}

	.threshold-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		padding: 1rem 1.25rem 3rem;
		text-align: center;
		max-width: 52rem;
		margin: 0 auto;
	}

	.seal {
		width: 4.2rem;
		height: auto;
		/* Black ink on a dark threshold: lift it to a warm paper tone. */
		filter: invert(0.92) opacity(0.9);
	}

	:global(html[data-theme='light']) .seal {
		filter: opacity(0.85);
	}

	.kicker {
		margin: 0;
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	h1 {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1;
		font-family: var(--serif);
		font-weight: 300;
	}

	.title-en {
		font-size: clamp(3rem, 8.5vw, 6rem);
		letter-spacing: -0.03em;
		color: var(--fg-strong);
	}

	:global(html:not([data-theme='light'])) .title-en {
		color: #f8f6f2;
	}

	.title-ko {
		margin-top: 0.4rem;
		font-size: clamp(1.1rem, 2.6vw, 1.6rem);
		letter-spacing: 0.4em;
		font-weight: 400;
		color: var(--fg-faint);
	}

	.premise {
		margin: 0.6rem 0 0;
		max-width: 38rem;
		font-family: var(--serif);
		font-size: clamp(1rem, 1.6vw, 1.15rem);
		line-height: 1.6;
		color: var(--fg-dim);
	}

	.actions {
		margin-top: 1rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.55rem;
	}

	.primary,
	.ghost {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-control);
		text-decoration: none;
		font-weight: 500;
		font-size: 0.9rem;
		transition:
			transform 0.15s var(--ease),
			filter 0.15s var(--ease),
			border-color 0.15s var(--ease);
		&:hover {
			transform: translateY(-1px);
			filter: brightness(1.06);
		}
	}

	.primary {
		padding: 0.75rem 1.25rem;
		background: var(--highlight);
		color: var(--on-highlight);
		text-align: left;
		& > span:last-child {
			display: flex;
			flex-direction: column;
			line-height: 1.2;
		}
	}

	.a-ep {
		font-size: 0.74rem;
		font-weight: 500;
		opacity: 0.72;
	}

	.ghost {
		padding: 0.7rem 1.05rem;
		color: inherit;
		border: 1px solid var(--hairline);
		background: transparent;
		&:hover {
			border-color: var(--fg-faint);
		}
		&.small {
			padding: 0.42rem 0.85rem;
			font-size: 0.8rem;
			background: transparent;
			backdrop-filter: none;
		}
	}

	.stats {
		margin: 1.6rem 0 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.4rem 1.4rem;
		& div {
			display: flex;
			flex-direction: column-reverse;
			align-items: center;
		}
		& dt {
			font-size: 0.66rem;
			letter-spacing: 0.1em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}
		& dd {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.15rem;
			font-variant-numeric: tabular-nums;
			font-weight: 300;
			color: var(--fg-strong);
		}
	}

	/* ── Bands ─────────────────────────────────────────────── */

	.body {
		max-width: var(--home-max);
		margin: 0 auto;
		padding: 0 1.25rem;
	}

	.band {
		padding: 3.2rem 0 0.5rem;
	}

	.band-head {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: end;
		gap: 0.2rem 1rem;
		margin-bottom: 1.1rem;
		& .eyebrow {
			grid-column: 1 / -1;
		}
	}

	.eyebrow {
		margin: 0;
		font-size: 0.7rem;
		font-weight: 650;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--gold);
	}

	h2 {
		margin: 0;
		font-family: var(--serif);
		font-size: clamp(1.4rem, 2.6vw, 1.9rem);
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--fg-strong);
	}

	.more {
		font-size: 0.82rem;
		color: var(--fg-dim);
		text-decoration: none;
		white-space: nowrap;
		&:hover {
			color: var(--gold);
		}
	}

	/* Saga */

	.parts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.9rem;
		& a {
			display: flex;
			flex-direction: column;
			height: 100%;
			border-radius: var(--radius-panel, 10px);
			overflow: hidden;
			border: 1px solid var(--hairline);
			background: var(--panel-sunken);
			color: inherit;
			text-decoration: none;
			transition: border-color 0.2s var(--ease);
			&:hover {
				border-color: color-mix(in srgb, var(--gold) 55%, var(--hairline));
				& img {
					transform: scale(1.04);
				}
			}
		}
	}

	.part-art {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--bg-raised);
		& img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			transition: transform 0.6s var(--ease-out);
		}
	}

	.part-no {
		position: absolute;
		left: 0.6rem;
		bottom: 0.3rem;
		font-family: var(--serif);
		font-size: 2.4rem;
		font-weight: 600;
		line-height: 1;
		color: #fffaf0;
		text-shadow: 0 2px 16px rgba(0, 0, 0, 0.7);
	}

	.part-copy {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		padding: 0.8rem 0.9rem 0.9rem;
		flex: 1;
		& h3 {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.12rem;
			font-weight: 600;
			color: var(--fg-strong);
		}
	}

	.part-label,
	.part-count {
		margin: 0;
		font-size: 0.72rem;
		color: var(--fg-faint);
		font-variant-numeric: tabular-nums;
	}

	.part-count {
		margin-top: auto;
		padding-top: 0.3rem;
	}

	.part-syn {
		margin: 0;
		font-size: 0.84rem;
		line-height: 1.45;
		color: var(--fg-dim);
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	/* Realms */

	.realms {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.9rem;
	}

	.realm {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 1.2rem 1.1rem;
		border-radius: var(--radius-panel, 10px);
		border: 1px solid color-mix(in srgb, var(--realm) 40%, var(--hairline));
		background:
			radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--realm) 28%, transparent), transparent 70%),
			var(--panel-sunken);
		color: inherit;
		text-decoration: none;
		overflow: hidden;
		transition: border-color 0.2s var(--ease);
		&:hover {
			border-color: var(--realm);
		}
	}

	.flag {
		width: auto;
		height: 2rem;
		align-self: flex-start;
		border-radius: 3px;
	}

	.realm-name {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 600;
		color: var(--fg-strong);
		& span {
			font-size: 0.95rem;
			color: var(--fg-dim);
		}
	}

	.realm-count {
		font-size: 0.78rem;
		color: var(--fg-faint);
	}

	/* Cast */

	.cast {
		list-style: none;
		margin: 0;
		padding: 0 0 0.4rem;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(6.2rem, 1fr));
		gap: 1rem 0.6rem;
		& a {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.45rem;
			color: inherit;
			text-decoration: none;
			&:hover img {
				transform: translateY(-2px);
				box-shadow: 0 0 0 2px var(--ring), 0 8px 24px color-mix(in srgb, var(--ring) 35%, transparent);
			}
		}
		& img {
			width: 5rem;
			height: 5rem;
			border-radius: 50%;
			object-fit: cover;
			object-position: top;
			background: var(--bg-raised);
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--ring) 55%, transparent);
			transition:
				transform 0.2s var(--ease),
				box-shadow 0.2s var(--ease);
		}
	}

	.face-name {
		font-size: 0.8rem;
		font-weight: 600;
		text-align: center;
		color: var(--fg);
	}

	/* Atlas */

	.atlas {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: 1.5rem;
		align-items: center;
		& p {
			color: var(--fg-dim);
			line-height: 1.55;
		}
	}

	.atlas-copy {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.atlas-links {
		display: flex;
		gap: 0.4rem;
		color: var(--fg);
	}

	.atlas-map {
		display: block;
		aspect-ratio: 4 / 3;
		border-radius: var(--radius-panel, 10px);
		border: 1px solid var(--hairline);
		background: var(--panel-sunken);
		overflow: hidden;
		color: inherit;
		& :global(.canvas) {
			height: 100%;
		}
	}

	/* Library */

	.shelf {
		list-style: none;
		margin: 0;
		padding: 0.2rem 0 0.8rem;
		display: flex;
		gap: 0.75rem;
		overflow-x: auto;
		scrollbar-width: thin;
		& li {
			flex: 0 0 auto;
		}
		& a {
			position: relative;
			display: block;
			width: 7.2rem;
			aspect-ratio: 2 / 3;
			border-radius: 3px 6px 6px 3px;
			overflow: hidden;
			background: var(--spine);
			box-shadow:
				inset 4px 0 0 rgba(0, 0, 0, 0.25),
				0 6px 18px rgba(0, 0, 0, 0.35);
			color: var(--ink);
			text-decoration: none;
			transition: transform 0.2s var(--ease);
			&:hover {
				transform: translateY(-4px) rotate(-1deg);
			}
		}
		& img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
	}

	.spine-title {
		position: absolute;
		inset: 0.8rem 0.6rem;
		font-family: var(--serif);
		font-size: 0.9rem;
		font-weight: 600;
	}

	.vol-no {
		position: absolute;
		right: 0.35rem;
		bottom: 0.25rem;
		font-size: 0.7rem;
		font-weight: 700;
		color: #fff;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
	}

	/* Universe */

	.shelves {
		display: grid;
		gap: 1.6rem;
	}

	.shelf-group h3 {
		margin: 0 0 0.6rem;
		font-size: 0.78rem;
		font-weight: 650;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.doors {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 0.5rem;
		& a {
			display: grid;
			grid-template-columns: auto 1fr;
			grid-template-rows: auto auto;
			column-gap: 0.65rem;
			align-items: center;
			height: 100%;
			box-sizing: border-box;
			padding: 0.7rem 0.8rem;
			border-radius: var(--radius-panel, 10px);
			border: 1px solid var(--hairline);
			background: var(--panel-sunken);
			color: inherit;
			text-decoration: none;
			transition: border-color 0.15s var(--ease);
			&:hover {
				border-color: color-mix(in srgb, var(--gold) 55%, var(--hairline));
			}
		}
		& .material-symbols-outlined {
			grid-row: 1 / 3;
			font-size: 1.35rem;
			color: var(--gold);
		}
	}

	.door-title {
		font-size: 0.9rem;
		font-weight: 650;
		color: var(--fg-strong);
	}

	.door-lede {
		font-size: 0.76rem;
		line-height: 1.35;
		color: var(--fg-faint);
	}

	/* Momal */

	.ask {
		margin-top: 2.4rem;
		padding: 2.4rem 1.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
		text-align: center;
		border-radius: var(--radius-panel, 10px);
		border: 1px solid var(--hairline);
		background: radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 70%),
			var(--panel-sunken);
		& p {
			margin: 0;
			max-width: 32rem;
			color: var(--fg-dim);
			line-height: 1.5;
		}
		& .primary {
			margin-top: 0.4rem;
		}
	}

	@media (max-width: 900px) {
		.atlas {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 720px) {
		.mosaic {
			grid-template-columns: repeat(3, 1fr);
		}
		.band {
			padding-top: 2.4rem;
		}
		.realms {
			gap: 0.5rem;
		}
		.realm {
			padding: 0.8rem 0.7rem;
		}
		.realm-name {
			flex-direction: column;
			gap: 0;
			font-size: 1.05rem;
		}
		.cast {
			grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
			& img {
				width: 4.2rem;
				height: 4.2rem;
			}
		}
	}
</style>
