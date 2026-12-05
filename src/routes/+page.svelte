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
	import { prefersReducedMotion } from 'svelte/motion';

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


	/* ------------------------------------------------ the gallery */

	let mounted = $state(false);
	let hovered = $state<string | null>(null);
	let doors = $state<HTMLDialogElement>();
	const HomeCanvas = $derived(mounted ? import('$lib/components/home/HomeCanvas.svelte') : null);

	type Exhibit = { title: string; lede: string; href: string };

	/** The episode being read, else the first. */
	const readingEp = $derived(resume?.ep ?? data.first?.ep ?? null);

	/** The calendar: turned to the part being read, the year of its episode ringed. */
	const calendar = $derived.by(() => {
		const pages = data.calendar.map((c) => {
			const counts = new Map<number, number>();
			for (const [, y] of c.eps) if (y != null && y >= c.from && y <= c.to) counts.set(y, (counts.get(y) ?? 0) + 1);
			return { label: c.label, title: ko ? c.title.ko : c.title.en, hanja: c.hanja, from: c.from, to: c.to, counts };
		});
		let at = data.calendar.findIndex((c) => c.eps.some(([q]) => q === readingEp));
		if (at < 0) at = 0;
		const page = pages[at];
		if (!page) return null;
		const own = data.calendar[at].eps.find(([q]) => q === readingEp)?.[1];
		const year = own != null && own >= page.from && own <= page.to ? own : page.from;
		return { page, prev: pages[at - 1] ?? null, next: pages[at + 1] ?? null, year, index: at };
	});

	/** The volume holding the episode being read, else the first. */
	const active = $derived.by(() => {
		const ep = resume?.ep ?? data.first?.ep;
		return (ep && data.volumes.find((v) => v.eps.includes(ep))?.id) || (data.volumes[0]?.id ?? null);
	});

	/** The hall-of-dress figures on the desk, and the relic hall's pieces on the wall. */
	const FIGURE_NAMES: Record<string, { en: string; ko: string }> = {
		yushin: { en: 'Kim Yushin', ko: '김유신' },
		chunchu: { en: 'Kim Chunchu', ko: '김춘추' },
		sunduk: { en: 'Queen Sunduk', ko: '선덕여왕' },
		gesomun: { en: 'Yeon Gesomun', ko: '연개소문' },
		gyebek: { en: 'General Gyebek', ko: '계백' }
	};
	const RELIC_NAMES: Record<string, { en: string; ko: string; note: { en: string; ko: string } }> = {
		silla: { en: 'Silla gold crown', ko: '신라 천마총 금관', note: { en: 'Excavated · the relic hall', ko: '출토 유물 · 유물관' } },
		'incense-burner': { en: 'Baekje gilt-bronze incense burner', ko: '백제 금동대향로', note: { en: 'Excavated · the relic hall', ko: '출토 유물 · 유물관' } },
		mirror: { en: 'Fine-lined bronze mirror', ko: '정문경 (잔무늬 거울)', note: { en: 'Excavated · the relic hall', ko: '출토 유물 · 유물관' } },
		'sun-crow': { en: 'Goguryeo sun-crow openwork plaque', ko: '진파리 해뚫음무늬 금동장식', note: { en: 'Excavated · the relic hall', ko: '출토 유물 · 유물관' } },
		chiljido: { en: 'Seven-Branched Sword', ko: '백제 칠지도', note: { en: 'Survives in Japan · the relic hall', ko: '일본에 전함 · 유물관' } },
		saingeom: { en: 'Tiger Sword of Yushin', ko: '김유신의 사인검', note: { en: 'The chronicle’s own, not a find · the relic hall', ko: '연대기가 지은 칼, 출토품 아님 · 유물관' } },
		'gesomun-swords': { en: 'Crow Blade of Yeon Gesomun', ko: '연개소문의 까마귀 환도', note: { en: 'Five blades are in the Tang histories; the crow is the chronicle’s · the relic hall', ko: '다섯 칼은 당서의 기록, 까마귀는 연대기의 것 · 유물관' } }
	};
	const SWORDS = new Set(['chiljido', 'saingeom', 'gesomun-swords']);

	/** What each piece in the room is, and where it leads. */
	const exhibits = $derived.by(() => {
		const m = new Map<string, Exhibit>();
		const reading = data.volumes.find((v) => v.id === active);
		if (read)
			m.set('book', {
				title: reading ? `${read.label} · ${t(reading.title)}` : read.label,
				lede: read.ep ?? '',
				href: read.href
			});
		m.set('books', { title: ko ? '서가' : 'The library', lede: t(LEDES['/books']), href: href('/books') });
		for (const v of data.volumes)
			m.set(`vol:${v.id}`, {
				title: `${n(v.number)} · ${t(v.title)}`,
				lede: ko ? `${n(v.eps.length)}화` : `${n(v.eps.length)} episodes`,
				href: href(`/books?v=${encodeURIComponent(v.id)}`)
			});
		m.set('wiki', {
			title: ko ? '삼한 백과' : 'The encyclopedia',
			lede: t(LEDES['/wiki']),
			href: href('/wiki')
		});
		m.set('map', {
			title: ko ? '지도' : 'The atlas',
			lede: ko ? `${n(data.stats.places)}곳의 땅, 해마다 바뀌는 국경.` : `${n(data.stats.places)} places, and borders that move with the years.`,
			href: href('/map')
		});
		if (data.poster)
			m.set('poster', { title: t(data.poster.title), lede: ko ? '사랑 이야기 · 이 화 읽기' : 'A love story · read the episode', href: readHref(data.poster.ep) });
		if (calendar)
			m.set('calendar', {
				title: ko ? `${calendar.year}년 · ${calendar.page.title}` : `${calendar.year} · ${calendar.page.title}`,
				lede: ko ? '지금 읽는 부의 달력 · 연표 보기' : 'The part you are reading · open the timeline',
				href: href('/timeline')
			});
		data.calendar.forEach((c, i) => {
			const first = c.eps[0]?.[0];
			if (first) m.set(`part:${i}`, { title: `${c.label} · ${t(c.title)}`, lede: ko ? '이 부의 첫 화부터' : 'Begin this part', href: readHref(first) });
		});
		data.romance.forEach((r, i) =>
			m.set(`still:${i}`, { title: t(r.title), lede: ko ? '연대기의 한 장면' : 'A scene from the chronicle', href: readHref(r.ep) })
		);
		for (const [id, name] of Object.entries(FIGURE_NAMES))
			m.set(`figure:${id}`, {
				title: t(name),
				lede: ko ? '복식관에서 보기' : 'See them in the hall of dress',
				href: href(`/stage?site=attire&item=${id}`)
			});
		for (const [id, r] of Object.entries(RELIC_NAMES))
			m.set(`${SWORDS.has(id) ? 'sword' : 'relic'}:${id}`, {
				title: ko ? r.ko : r.en,
				lede: t(r.note),
				href: href(`/stage?site=crowns&item=${id}`)
			});
		return m;
	});
	const lit = $derived(hovered ? exhibits.get(hovered) : undefined);

	/** On a touch screen the first tap names a piece and the second opens it; a mouse opens on the click. */
	let armed: string | null = null;
	function pick(id: string) {
		const e = exhibits.get(id);
		if (!e) return;
		if (matchMedia('(hover: none)').matches && armed !== id) {
			armed = id;
			hovered = id;
			return;
		}
		void goto(e.href);
	}

	onMount(() => {
		mounted = true;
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
</svelte:head>

<main class="home">
	<section class="intro" aria-labelledby="home-title">
		<SiteNavSpace />
		<img class="seal" src="/samhan_logo.png" alt="" width="160" height="160" />
		<p class="kicker">{ko ? '신화에서 삼국의 끝까지' : 'From the founding myths to the last of the Three Kingdoms'}</p>
		<h1 id="home-title">
			<span class="title-en">King for All</span>
			<span class="title-ko" lang="ko">삼한왕검</span>
		</h1>
		<p class="premise">
			{ko
				? '하늘에서 내려온 신의 아들에서 시작해, 고구려·백제·신라가 한 왕을 두고 칼을 겨루기까지.'
				: 'It begins with a son of heaven coming down to the mountain, and ends with three kingdoms fighting over who will be king of them all.'}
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
				{ko ? '프롤로그' : 'Prologue'}
			</a>
			<button type="button" class="ghost" onclick={() => doors?.showModal()}>
				<span class="material-symbols-outlined" aria-hidden="true">explore</span>
				{ko ? '세계 둘러보기' : 'Explore the world'}
			</button>
		</div>

		<dl class="stats">
			<div><dt>{ko ? '시대' : 'Span'}</dt><dd>{data.stats.range}</dd></div>
			<div><dt>{ko ? '화' : 'Episodes'}</dt><dd>{n(data.stats.episodes)}</dd></div>
			<div><dt>{ko ? '인물' : 'Characters'}</dt><dd>{n(data.stats.people)}</dd></div>
			<div><dt>{ko ? '장면' : 'Stills'}</dt><dd>{n(data.stats.stills)}</dd></div>
		</dl>
	</section>

	<section class="room" aria-label={ko ? '전시실' : 'The gallery'}>
		{#if HomeCanvas}
			{#await HomeCanvas then { default: Canvas3D }}
				<Canvas3D
					volumes={data.volumes}
					shelves={data.shelves}
					romance={data.romance}
					poster={data.poster}
					{calendar}
					{active}
					{hovered}
					{ko}
					still={prefersReducedMotion.current}
					onhover={(id) => (hovered = id)}
					onpick={pick}
				/>
			{/await}
		{/if}
		<p class="caption" class:on={!!lit} aria-live="polite">
			{#if lit}
				<span class="c-title">{lit.title}</span>
				{#if lit.lede}<span class="c-lede">{lit.lede}</span>{/if}
			{:else}
				<span class="c-hint c-wide">{ko ? '전시물을 눌러 들어가세요' : 'Touch anything in the room to go in'}</span>
				<span class="c-hint c-narrow">{ko ? '밀어서 둘러보기 · 두 번 눌러 들어가기' : 'Swipe to look · tap twice to go in'}</span>
			{/if}
		</p>
		<!-- The room's doors, for keyboards and screen readers. -->
		<ul class="sr-only">
			{#each [...exhibits] as [id, e] (id)}
				<li><a href={e.href}>{e.title}</a></li>
			{/each}
		</ul>
	</section>
</main>

<dialog
	class="doors-sheet"
	bind:this={doors}
	onclick={(e) => {
		if (e.target === doors) doors?.close();
	}}
>
	<header>
		<h2>{ko ? '이 세계의 모든 문' : 'Every door into the world'}</h2>
		<button type="button" class="close" onclick={() => doors?.close()} aria-label={ko ? '닫기' : 'Close'}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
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
</dialog>

<style lang="scss">
	/* One screen: the words on one side, the room on the other. Nothing scrolls. */
	.home {
		position: relative;
		height: calc(100svh - var(--tabbar-space, 0px));
		display: grid;
		grid-template-columns: minmax(20rem, 30rem) 1fr;
		overflow: hidden;

		@media (max-width: 860px) {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}
	}

	.intro {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.55rem;
		padding: 1.5rem 0 2rem clamp(1.25rem, 5vw, 4.5rem);

		@media (max-width: 860px) {
			align-items: center;
			text-align: center;
			gap: 0.4rem;
			padding: 3.4rem 1.25rem 0;
		}
	}

	.seal {
		width: 3rem;
		height: auto;
		filter: var(--logo-filter);
		opacity: 0.9;

		@media (max-width: 860px) {
			display: none;
		}
	}

	.kicker {
		margin: 0.4rem 0 0;
		font-size: 0.68rem;
		font-weight: 500;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--fg-faint);

		@media (max-width: 860px) {
			display: none;
		}
	}

	h1 {
		margin: 0;
		display: flex;
		flex-direction: column;
		line-height: 1;
		font-family: var(--serif);
		font-weight: 600;

		@media (max-width: 860px) {
			align-items: center;
		}
	}

	.title-en {
		font-size: clamp(2.6rem, 5.4vw, 4.6rem);
		letter-spacing: -0.03em;
		color: var(--fg-strong);
	}

	.title-ko {
		margin-top: 0.45rem;
		font-size: clamp(1rem, 1.6vw, 1.3rem);
		letter-spacing: 0.4em;
		color: var(--fg-faint);
	}

	.premise {
		margin: 0.5rem 0 0;
		max-width: 26rem;
		font-family: var(--serif);
		font-size: 1.02rem;
		line-height: 1.55;
		color: var(--fg-dim);

		@media (max-width: 860px) {
			font-size: 0.92rem;
		}

		/* A phone gives the room the screen: the premise is in the title and the doors. */
		@media (max-width: 520px) {
			display: none;
		}
	}

	.actions {
		margin-top: 0.9rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;

		@media (max-width: 860px) {
			justify-content: center;
			margin-top: 0.5rem;
		}

		@media (max-width: 520px) {
			flex-wrap: nowrap;
			gap: 0.35rem;

			.primary,
			.ghost {
				padding: 0.5rem 0.7rem;
				font-size: 0.78rem;
				gap: 0.35rem;
				white-space: nowrap;
			}

			.ghost .material-symbols-outlined,
			.a-ep {
				display: none;
			}
		}
	}

	.primary,
	.ghost {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-control);
		text-decoration: none;
		font: inherit;
		font-weight: 600;
		font-size: 0.86rem;
		cursor: pointer;
		transition:
			transform 0.15s var(--ease),
			border-color 0.15s var(--ease),
			background 0.15s var(--ease);

		&:hover {
			transform: translateY(-1px);
		}
	}

	.primary {
		padding: 0.62rem 1.05rem;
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
		font-size: 0.72rem;
		font-weight: 500;
		opacity: 0.7;
	}

	.ghost {
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--hairline);
		background: transparent;
		color: var(--fg);

		&:hover {
			border-color: var(--fg-faint);
		}
	}

	.stats {
		margin: 1.4rem 0 0;
		display: flex;
		gap: 1.6rem;

		& div {
			display: flex;
			flex-direction: column-reverse;
		}

		& dt {
			font-size: 0.62rem;
			letter-spacing: 0.14em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}

		& dd {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.1rem;
			font-variant-numeric: tabular-nums;
			color: var(--fg-strong);
		}

		@media (max-width: 860px) {
			display: none;
		}
	}

	/* The room fills the rest of the screen; its canvas is transparent over the page. */
	.room {
		position: relative;
		min-height: 0;
	}

	.caption {
		position: absolute;
		left: 50%;
		bottom: clamp(1rem, 4vh, 2.4rem);
		transform: translateX(-50%);
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		max-width: min(90%, 30rem);
		text-align: center;
		pointer-events: none;

		.c-title {
			font-family: var(--serif);
			font-size: 1.15rem;
			color: var(--fg-strong);
		}

		.c-lede {
			font-size: 0.78rem;
			color: var(--fg-dim);
		}

		.c-hint {
			font-size: 0.7rem;
			letter-spacing: 0.16em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}

		.c-narrow {
			display: none;
		}

		/* Touch screens slide the desk and tap twice, so the hint says so. */
		@media (hover: none) {
			.c-wide {
				display: none;
			}

			.c-narrow {
				display: inline;
			}
		}

		@media (max-width: 860px) {
			top: 0.4rem;
			bottom: auto;

			.c-hint {
				letter-spacing: 0.08em;
				white-space: nowrap;
			}
		}
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* Every door: a sheet over the room. */
	.doors-sheet {
		width: min(58rem, calc(100vw - 1.5rem));
		max-width: none;
		max-height: calc(100dvh - 3rem);
		padding: 1.4rem 1.6rem 1.8rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 10px);
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&[open] {
			animation: pop 0.3s var(--ease-out, ease);
		}

		&::backdrop {
			background: rgb(0 0 0 / 0.45);
			backdrop-filter: blur(6px);
		}

		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 1.2rem;
		}

		h2 {
			margin: 0;
			font-family: var(--serif);
			font-weight: 600;
			font-size: 1.5rem;
			color: var(--fg-strong);
		}

		.close {
			display: grid;
			place-items: center;
			width: 2rem;
			height: 2rem;
			padding: 0;
			border: 0;
			border-radius: 999px;
			background: none;
			color: var(--fg-dim);
			cursor: pointer;
		}
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.985);
		}
	}

	.shelves {
		display: grid;
		gap: 1.6rem;
	}

	.shelf-group h3 {
		margin: 0 0 0.6rem;
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-faint);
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
			padding: 0.7rem 0.8rem;
			border-radius: var(--radius-control);
			border: 1px solid var(--hairline);
			color: inherit;
			text-decoration: none;
			transition: border-color 0.15s var(--ease);

			&:hover {
				border-color: var(--fg-faint);
			}
		}

		& .material-symbols-outlined {
			grid-row: 1 / 3;
			font-size: 1.3rem;
			color: var(--fg-dim);
		}
	}

	.door-title {
		font-size: 0.88rem;
		font-weight: 600;
		color: var(--fg-strong);
	}

	.door-lede {
		font-size: 0.75rem;
		line-height: 1.35;
		color: var(--fg-faint);
	}
</style>
