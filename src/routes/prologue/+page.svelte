<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import Shell, { type Now } from '$lib/components/prologue/Shell.svelte';
	import { still } from '$lib/prologue/art';
	import { COLD_OPEN } from '$lib/prologue/coldOpen';
	import { EMOTIONS, TALE, timeline, type Beat } from '$lib/prologue/script';
	import { reading } from '$lib/reading.svelte';
	import type { Film, FilmScript } from '$lib/film/types';

	type Cut = { Player: Component<{ film: Film; onclose: () => void }>; film: Film; secs: number };

	type Version = {
		id: string;
		en: string;
		ko: string;
		medium: { en: string; ko: string };
		blurb: { en: string; ko: string };
		thumb: string;
		beats: Beat[];
		captions: boolean;
		light?: boolean;
		/** A version staged by one component under the shared shell… */
		load?: () => Promise<{ default: Component<{ now: Now }> }>;
		/** …or a film cut for the film player, which brings its own clock and captions. */
		film?: () => Promise<Cut>;
		/** Kept, but not on the grid: reached from a line under it. */
		shelved?: boolean;
	};

	/** A film cut for the film player: its script, the player and the 3D stage behind it load together, once. */
	function filmCut(script: () => Promise<FilmScript>): () => Promise<Cut> {
		let cut: Promise<Cut> | null = null;
		return () =>
			(cut ??= Promise.all([import('$lib/components/film/FilmPlayer.svelte'), script(), import('$lib/film/build'), import('$lib/film/timeline')]).then(([player, directed, build, time]) => {
				// the same year the reader's film of this episode is cut with
				const film = build.filmOf(directed, 'Back When Tigers Smoked', 600);
				return { Player: player.default as Cut['Player'], film, secs: time.layout(film).duration };
			}));
	}
	/** The film of version 1, which the reader plays as the episode's film. */
	const loadKingdom = filmCut(() => import('$lib/film/scripts/kingdom').then((m) => m.PAPER_KINGDOM));
	/** The film the reader played before it. */
	const loadFirst = filmCut(() => import('$lib/film/scripts/tigers').then((m) => m.TIGERS));

	const VERSIONS: Version[] = [
		{
			id: 'diorama',
			en: 'The Paper Kingdom',
			ko: '종이 나라',
			medium: { en: '3D cutscene', ko: '3D 컷신' },
			blurb: {
				en: 'The film of the prologue, staged whole in three dimensions. The chariot comes down on the white mountain and its rider wakes through his own eyes to the gardener holding out a flower. The small kingdoms name themselves across the relief map, and the camera dives through cloud into each first city as it rises.',
				ko: '프롤로그 영상을 통째로 입체로 옮겼다. 수레가 흰 산에 떨어지고, 그 안의 사람은 제 눈으로 깨어나 꽃을 내미는 정원사를 본다. 작은 나라들이 입체 지도 위에 이름을 올리고, 카메라는 구름을 뚫고 내려가 솟아오르는 첫 도읍마다 닿는다.'
			},
			thumb: 'prologue-wake-crouch',
			beats: TALE,
			captions: true,
			film: loadKingdom
		},
		{
			id: 'paper',
			en: 'The Paper Theatre',
			ko: '종이 극장',
			medium: { en: 'First cut of version 1', ko: '1번 판본의 첫 편집' },
			blurb: {
				en: 'Paper dioramas built in real space: torn sheets with thickness, folded-paper dolls of the cast, one key light with real shadows, and a camera that flies from set to set through fog.',
				ko: '실제 공간에 세운 종이 디오라마. 두께가 있는 찢은 종이, 접어 만든 등장인물 인형, 진짜 그림자를 드리우는 조명 하나, 그리고 안개를 뚫고 세트 사이를 나는 카메라.'
			},
			thumb: 'prologue-x-paper-refugees',
			beats: TALE,
			captions: true,
			shelved: true,
			load: () => import('$lib/components/prologue/Diorama.svelte')
		},
		{
			id: 'first',
			en: 'The First Film',
			ko: '첫 영화',
			medium: { en: 'The film before version 1', ko: '1번 판본 이전의 영화' },
			blurb: {
				en: 'The film the reader played before the Paper Kingdom took its place: the painted waking, paper dioramas for the tale, and the map.',
				ko: '종이 나라로 바뀌기 전에 읽기 화면에서 틀던 영화. 그림으로 그린 깨어남, 이야기를 펼치는 종이 디오라마, 그리고 지도.'
			},
			thumb: 'prologue-wake-shadow',
			beats: TALE,
			captions: true,
			shelved: true,
			film: loadFirst
		},
		{
			id: 'manhwa',
			en: 'The Moving Page',
			ko: '움직이는 만화',
			medium: { en: 'Animated manhwa', ko: '애니메이션 만화' },
			blurb: {
				en: 'Comic pages that assemble panel by panel. Inside the frames the figures walk, burn and bow; outside them, speech bubbles, caption boxes, speed lines and hand-lettered sound.',
				ko: '칸이 하나씩 맞춰지는 만화 지면. 칸 안에서는 인물들이 걷고, 타오르고, 절한다. 칸 밖에는 말풍선과 해설 상자, 집중선, 손글씨 효과음.'
			},
			thumb: 'prologue-gal-rage',
			beats: TALE,
			captions: false,
			light: true,
			load: () => import('$lib/components/prologue/Manhwa.svelte')
		},
		{
			id: 'scroll',
			en: 'The Long Scroll',
			ko: '긴 두루마리',
			medium: { en: 'Ink handscroll', ko: '수묵 두루마리' },
			blurb: {
				en: 'One unbroken handscroll unrolling right to left. Ink mountains wash in, the paintings are mounted on the paper as album leaves, the book’s sentences are brushed in columns and sealed in red.',
				ko: '오른쪽에서 왼쪽으로 끊김 없이 펼쳐지는 두루마리 한 폭. 먹빛 산이 번지고, 그림은 화첩처럼 종이에 앉고, 책의 문장이 세로로 쓰여 붉은 인장으로 맺힌다.'
			},
			thumb: 'prologue-x-minhwa-tiger',
			beats: TALE,
			captions: false,
			light: true,
			load: () => import('$lib/components/prologue/Scroll.svelte')
		},
		{
			id: 'stars',
			en: 'The Star Chart',
			ko: '별자리 그림',
			medium: { en: 'Constellation myth', ko: '별자리 신화' },
			blurb: {
				en: 'The tale read off the night sky from the queen’s star tower. Stars join into the tiger, the chariot, the three kingdoms; the seven of the generation are the seven stars of the Dipper.',
				ko: '여왕의 첨성대에서 밤하늘로 읽는 이야기. 별들이 이어져 호랑이가 되고, 수레가 되고, 세 나라가 된다. 새 세대의 일곱은 북두칠성의 일곱 별이다.'
			},
			thumb: 'sunduk-chunma-stars',
			beats: TALE,
			captions: true,
			load: () => import('$lib/components/prologue/Stars.svelte')
		},
		{
			id: 'cold',
			en: 'The Cold Open',
			ko: '콜드 오픈',
			medium: { en: 'Trailer cut', ko: '예고편 편집' },
			blurb: {
				en: 'Ninety seconds, hook first. It opens on the queen’s question and the seven words at cutting speed, and only then goes back to when tigers smoked. Built from the story’s own stills and lines.',
				ko: '구십 초, 갈고리부터. 여왕의 질문과 일곱 낱말을 빠른 편집으로 먼저 던지고, 그제야 호랑이 담배 피우던 시절로 돌아간다. 이야기 속 장면과 대사만으로 만들었다.'
			},
			thumb: 'prologue-gal-pride',
			beats: COLD_OPEN,
			captions: false,
			load: () => import('$lib/components/prologue/ColdOpen.svelte')
		}
	];

	let ko = $derived(reading.lang === 'ko');
	let open = $derived(VERSIONS.find((v) => v.id === page.url.searchParams.get('v')) ?? null);
	const clock = (secs: number) => {
		const s = Math.round(secs);
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	};
	/** How long the film runs, once it has been cut. */
	let filmSecs = $state(0);
	const fmt = (v: Version) => (v.film ? (filmSecs ? clock(filmSecs) : '') : clock(timeline(v.beats).duration));
	let grid = $derived(VERSIONS.filter((v) => !v.shelved));

	onMount(() => {
		// cut the film while the page is being read, so its card shows a length and opens at once
		loadKingdom()
			.then((cut) => (filmSecs = cut.secs))
			.catch(() => {});
	});

	function show(id: string | null) {
		void goto(`${resolve('/prologue')}${id ? `?v=${id}` : ''}`, { noScroll: true, keepFocus: true });
	}
</script>

<svelte:head>
	<title>Prologue · King for All</title>
</svelte:head>

<main>
	<header>
		<SiteNavSpace />
		<p class="eyebrow">{ko ? '프롤로그 · 다섯 가지 판본' : 'Prologue · five versions'}</p>
		<h1>{ko ? '호랑이 담배 피우던 시절' : 'Back When Tigers Smoked'}</h1>
		<p class="lede">
			{ko
				? '같은 이야기, 같은 문장을 다섯 가지 매체로 옮겼다. 하늘에서 내려온 사람, 첫 나라, 침략, 세 나라, 그리고 일곱 감정.'
				: 'The same tale and the same sentences, staged in five mediums: the man the sky sent down, the first kingdom, the invasion, the three kingdoms, and the seven emotions.'}
		</p>
	</header>

	<ul class="versions">
		{#each grid as v, i (v.id)}
			<li>
				<button type="button" onclick={() => show(v.id)}>
					<span class="plate" style:background-image="url('{still(v.thumb)}')">
						<span class="play material-symbols-outlined">play_arrow</span>
						{#if fmt(v)}<span class="len">{fmt(v)}</span>{/if}
					</span>
					<span class="num">{i + 1}</span>
					<span class="medium">{ko ? v.medium.ko : v.medium.en}</span>
					<strong>{ko ? v.ko : v.en}</strong>
					<span class="blurb">{ko ? v.blurb.ko : v.blurb.en}</span>
				</button>
			</li>
		{/each}
	</ul>

	<p class="shelf">
		{ko ? '1번 판본의 첫 편집, 찢은 종이로 지은 극장도 남겨 두었다.' : 'The first cut of version 1, a theatre built from torn paper, is kept.'}
		<button type="button" onclick={() => show('paper')}>{ko ? '종이 극장 보기' : 'Watch the Paper Theatre'}</button>
		{ko ? '읽기 화면에서 처음 틀던 영화도 그대로 있다.' : 'So is the film the reader first played.'}
		<button type="button" onclick={() => show('first')}>{ko ? '첫 영화 보기' : 'Watch the first film'}</button>
	</p>

	<section class="seven">
		<h2>{ko ? '일곱 감정' : 'The seven'}</h2>
		<p class="lede">
			{ko ? '모든 판본이 같은 일곱 사람을, 같은 기록과 전설로 소개한다.' : 'Every version introduces the same seven people with the same record and the same legend.'}
		</p>
		<ol>
			{#each EMOTIONS as e (e.id)}
				<li style:--c={e.color}>
					<span class="still" style:background-image="url('{still(e.stills[0])}')"></span>
					<span class="word">{ko ? e.ko : e.en}<i>{e.hanja}</i></span>
					<b>{ko ? e.name.ko : e.name.en}</b>
					<span class="tone">{ko ? e.tone.ko : e.tone.en}</span>
					<span class="rec">{ko ? e.history.ko : e.history.en}</span>
				</li>
			{/each}
		</ol>
	</section>
</main>

{#if open}
	{#key open.id}
		{#if open.film}
			{#await open.film() then cut}
				{@const Player = cut.Player}
				<Player film={cut.film} onclose={() => show(null)} />
			{/await}
		{:else if open.load}
			{#await open.load() then mod}
				{@const Stage = mod.default}
				<Shell beats={open.beats} name={open.en} captions={open.captions} light={open.light} onclose={() => show(null)}>
					{#snippet stage(now: Now)}
						<Stage {now} />
					{/snippet}
				</Shell>
			{/await}
		{/if}
	{/key}
{/if}

<style lang="scss">
	main {
		max-width: 1180px;
		margin: 0 auto;
		padding: 0 1.2rem 5rem;
		font-family: 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
	}
	header {
		padding-bottom: 1.6rem;
	}
	.eyebrow {
		margin: 2.2rem 0 0.4rem;
		font: 600 0.7rem/1 'Inter', sans-serif;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		opacity: 0.6;
	}
	h1 {
		margin: 0;
		font: 900 clamp(2.2rem, 6vw, 4.2rem) / 1.02 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.lede {
		max-width: 44rem;
		margin: 0.9rem 0 0;
		font-size: 1.08rem;
		line-height: 1.5;
		opacity: 0.8;
	}
	.versions {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 2rem 1.4rem;
		li {
			grid-column: span 2;
			&:nth-child(-n + 2) {
				grid-column: span 3;
			}
		}
		@media (max-width: 860px) {
			grid-template-columns: 1fr;
			li,
			li:nth-child(-n + 2) {
				grid-column: auto;
			}
		}
	}
	button {
		all: unset;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 0.6rem;
		cursor: pointer;
		width: 100%;
		&:focus-visible .plate {
			outline: 3px solid #e7c56a;
			outline-offset: 3px;
		}
		&:hover .plate {
			transform: translateY(-3px);
			box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.6);
		}
		&:hover .play {
			opacity: 1;
			scale: 1;
		}
	}
	.plate {
		grid-column: 1 / -1;
		position: relative;
		aspect-ratio: 2 / 1;
		margin-bottom: 0.6rem;
		border-radius: 6px;
		background: #111 center / cover;
		transition:
			transform 0.25s,
			box-shadow 0.25s;
	}
	.play {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 3.4rem;
		height: 3.4rem;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.55);
		color: #fff;
		font-size: 2rem;
		opacity: 0.75;
		scale: 0.9;
		transition:
			opacity 0.2s,
			scale 0.2s;
	}
	.len {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		padding: 0.2rem 0.4rem;
		border-radius: 3px;
		background: rgba(0, 0, 0, 0.7);
		color: #fff;
		font: 600 0.68rem/1 'Inter', sans-serif;
		font-variant-numeric: tabular-nums;
	}
	.num {
		grid-row: span 2;
		font: 900 2.4rem/0.9 'Playfair Display', serif;
		opacity: 0.25;
	}
	.medium {
		align-self: end;
		font: 600 0.64rem/1 'Inter', sans-serif;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		opacity: 0.6;
	}
	strong {
		font: 700 1.45rem/1.1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
	}
	.blurb {
		grid-column: 1 / -1;
		margin-top: 0.3rem;
		font-size: 0.95rem;
		line-height: 1.45;
		opacity: 0.75;
	}
	.shelf {
		margin: 2.2rem 0 0;
		font-size: 0.95rem;
		opacity: 0.75;
		button {
			all: unset;
			display: inline;
			width: auto;
			margin-left: 0.4rem;
			cursor: pointer;
			text-decoration: underline;
			text-underline-offset: 0.2em;
			&:focus-visible {
				outline: 2px solid #e7c56a;
				outline-offset: 3px;
			}
		}
	}
	.seven {
		margin-top: 4.5rem;
		h2 {
			margin: 0;
			font: 900 2rem/1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		}
		ol {
			list-style: none;
			margin: 1.6rem 0 0;
			padding: 0;
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
			gap: 1.6rem 1.2rem;
		}
		li {
			display: grid;
			gap: 0.3rem;
			align-content: start;
			border-top: 3px solid var(--c);
			padding-top: 0.7rem;
		}
		.still {
			aspect-ratio: 2 / 1;
			border-radius: 4px;
			background: #111 center / cover;
			margin-bottom: 0.3rem;
		}
		.word {
			font: 900 1.7rem/1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
			i {
				margin-left: 0.4em;
				font: 600 0.6em 'Stele Text', 'Noto Serif KR', serif;
				color: var(--c);
			}
		}
		.tone {
			font-style: italic;
			opacity: 0.7;
		}
		.rec {
			font-size: 0.92rem;
			line-height: 1.42;
			opacity: 0.82;
		}
	}
</style>
