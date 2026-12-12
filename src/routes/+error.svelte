<script lang="ts">
	/**
	 * Every address the app cannot serve lands here: a dead link, a page that threw, a
	 * dropped line. It says which of the three it is and leads back into the chronicle.
	 * The 未詳 line is RECORD (Samguk Sagi, book 37); see docs/brain/working/the-error-page.md.
	 */
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { reading } from '$lib/readingState.svelte';

	let ko = $derived(reading.lang === 'ko');
	let offline = $state(false);
	onMount(() => {
		offline = !navigator.onLine;
	});

	type Kind = 'missing' | 'offline' | 'broken';
	let kind: Kind = $derived(page.status === 404 ? 'missing' : offline ? 'offline' : 'broken');

	const WORDS: Record<Kind, { hanja: string; gloss: string; en: string; ko: string; noteEn: string; noteKo: string }> = {
		missing: {
			hanja: '未詳',
			gloss: '미상',
			en: 'This page is not in the chronicle.',
			ko: '연대기에 없는 쪽입니다.',
			noteEn:
				'The Samguk Sagi ends its geography with a list of places “whose names remain but whose ground is unknown” (有名未詳地分). This address is one more.',
			noteKo:
				'삼국사기는 지리지 끝에 “이름만 있고 그 땅을 알 수 없는 곳”(有名未詳地分)을 적어 두었습니다. 이 주소도 그 가운데 하나입니다.'
		},
		offline: {
			hanja: '不通',
			gloss: '불통',
			en: 'The road is cut.',
			ko: '길이 끊겼습니다.',
			noteEn: 'This device is offline. Pages you have already opened still work; this one needs the connection back.',
			noteKo: '기기가 오프라인입니다. 이미 연 쪽은 그대로 열리지만, 이 쪽은 연결이 돌아와야 합니다.'
		},
		broken: {
			hanja: '誤',
			gloss: '오',
			en: 'Something went wrong on our side.',
			ko: '저희 쪽에서 문제가 생겼습니다.',
			noteEn: 'The page failed while it was being made. Trying again usually works.',
			noteKo: '쪽을 만드는 중에 오류가 났습니다. 다시 시도하면 대개 열립니다.'
		}
	};
	let w = $derived(WORDS[kind]);

	const DOORS = [
		{ href: '/', icon: 'home', en: 'Home', ko: '처음으로' },
		{ href: '/read', icon: 'auto_stories', en: 'Read the chronicle', ko: '연대기 읽기' },
		{ href: '/wiki', icon: 'menu_book', en: 'Wiki', ko: '위키' },
		{ href: '/map', icon: 'map', en: 'Map', ko: '지도' }
	] as const;
</script>

<svelte:head>
	<title>{page.status} · King for All</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="lost">
	<SiteNavSpace />
	<section class="column" aria-labelledby="lost-title">
		<p class="mark" lang="ko-Hani" aria-hidden="true">{w.hanja}</p>
		<p class="gloss">
			<span lang="ko">{w.gloss}</span>
			<span class="dot" aria-hidden="true">·</span>
			<span class="status">{page.status}</span>
		</p>
		<h1 id="lost-title">{ko ? w.ko : w.en}</h1>
		{#if reading.lang === 'both'}<p class="other" lang="ko">{w.ko}</p>{/if}
		<p class="note" lang={ko ? 'ko' : 'en'}>{ko ? w.noteKo : w.noteEn}</p>

		<nav class="doors" aria-label={ko ? '돌아가는 길' : 'Ways back'}>
			{#if kind !== 'missing'}
				<button type="button" class="door primary" onclick={() => location.reload()}>
					<span class="material-symbols-outlined" aria-hidden="true">refresh</span>
					{ko ? '다시 시도' : 'Try again'}
				</button>
			{/if}
			{#each DOORS as d, i (d.href)}
				<a class="door" class:primary={kind === 'missing' && i === 0} href={resolve(d.href)}>
					<span class="material-symbols-outlined" aria-hidden="true">{d.icon}</span>
					{ko ? d.ko : d.en}
				</a>
			{/each}
		</nav>
	</section>
</main>

<style lang="scss">
	.lost {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		padding: 0 max(1.25rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px))
			max(1.25rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.column {
		flex: 1;
		width: 100%;
		max-width: 34rem;
		margin-inline: auto;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding-block: 2.5rem;
	}

	/* The stone's two characters, cut large and quiet. */
	.mark {
		margin: 0;
		font-family: var(--stele);
		font-size: clamp(4.5rem, 22vw, 8rem);
		line-height: 1;
		letter-spacing: 0.06em;
		color: var(--gold);
		opacity: 0.9;
	}

	.gloss {
		margin: 0.9rem 0 0;
		display: flex;
		gap: 0.5rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.status {
		font-variant-numeric: tabular-nums;
	}

	h1 {
		margin: 1.4rem 0 0;
		font-family: var(--serif);
		font-size: clamp(1.7rem, 5vw, 2.4rem);
		font-weight: 500;
		line-height: 1.12;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
		text-wrap: balance;
	}

	.other {
		margin: 0.4rem 0 0;
		font-family: var(--serif);
		font-size: 1.05rem;
		color: var(--fg-dim);
	}

	.note {
		margin: 1.1rem 0 0;
		max-width: 30rem;
		font-size: 0.98rem;
		line-height: 1.6;
		color: var(--fg-dim);
		text-wrap: pretty;
	}

	.doors {
		margin-top: 2rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.door {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid var(--hairline);
		border-radius: var(--control-radius);
		background: transparent;
		font: inherit;
		font-family: var(--ui);
		font-size: 0.92rem;
		font-weight: 500;
		color: var(--fg);
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;

		.material-symbols-outlined {
			font-size: 1.15rem;
		}

		@media (hover: hover) {
			&:hover {
				background: var(--bg-raised);
				border-color: color-mix(in srgb, var(--fg) 24%, transparent);
			}
		}

		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}

		&.primary {
			border-color: transparent;
			background: var(--fg-strong);
			color: var(--bg);

			@media (hover: hover) {
				&:hover {
					background: var(--fg);
				}
			}
		}
	}
</style>
