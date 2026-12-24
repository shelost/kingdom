<script lang="ts">
	import { onMount } from 'svelte';
	import { asset, resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import SongSheet from '$lib/components/SongSheet.svelte';
	import { storyImg } from '$lib/img';
	import { formatTime, stopTrack } from '$lib/music.svelte';
	import { leadLang } from '$lib/readingState.svelte';
	import { audioLabel, sceneCover, type Scene } from '$lib/scenes';
	import { NEXT_SONGS, noteAt, SONGS, type Chorus, type Song } from '$lib/songs';

	let lang = $derived(leadLang());
	let ko = $derived(lang === 'ko');

	/** The chorus open in each song. */
	let open = $state<Record<string, string>>(Object.fromEntries(SONGS.map((s) => [s.id, s.pick.id])));

	/** The sketch in the player, by file. One plays at a time. */
	let loaded = $state('');
	let playing = $state(false);
	let time = $state(0);
	let failed = $state(false);

	let audio: HTMLAudioElement | undefined;
	let frame = 0;

	const chorusOf = (song: Song): Chorus => song.choruses.find((c) => c.id === open[song.id]) ?? song.choruses[0];
	const sceneHref = (scene: Scene) => `${resolve('/scenes')}?scene=${scene.id}`;

	function follow() {
		if (audio) time = audio.currentTime;
		frame = requestAnimationFrame(follow);
	}

	async function play(chorus: Chorus, from?: number) {
		if (!audio) return;
		/* The chronicle's score may still be on from the page before. */
		stopTrack();
		if (loaded !== chorus.file) {
			audio.src = asset(`/songs/${chorus.file}.mp3`);
			loaded = chorus.file;
			time = 0;
		}
		if (from !== undefined) audio.currentTime = time = from;
		failed = false;
		try {
			await audio.play();
		} catch (e) {
			/* Switching to another chorus aborts the one before; that isn't a failure. */
			if ((e as Error).name !== 'AbortError') failed = true;
		}
	}

	function toggle(chorus: Chorus) {
		if (loaded === chorus.file && playing) audio?.pause();
		else void play(chorus);
	}

	/** Changing tune while one of this song's plays carries on with the new one, from the top. */
	function choose(song: Song, chorus: Chorus) {
		const wasOn = playing && loaded === chorusOf(song).file;
		open[song.id] = chorus.id;
		if (wasOn) void play(chorus, 0);
	}

	function seekTo(chorus: Chorus, t: number) {
		if (loaded === chorus.file && audio) audio.currentTime = time = t;
		else void play(chorus, t);
	}

	/** A pressed note plays from there, in the time through that is already running. */
	function playNote(chorus: Chorus, index: number) {
		const { passes, notes } = chorus.score;
		const second = loaded === chorus.file && time >= passes[1];
		void play(chorus, passes[second ? 1 : 0] + notes[index][0]);
	}

	/** `F major` → `F장조` for Korean readers. */
	function keyName(key: string): string {
		if (!ko) return key.replace(' flat', '♭');
		return key
			.replace(/([A-G])( flat)? (major|minor)/g, (_, n, f, m) => `${n}${f ? '♭' : ''}${m === 'major' ? '장조' : '단조'}`)
			.replace(' to ', '에서 ');
	}

	function facts(c: Chorus): string {
		const beat = c.score.meter === '12/8' ? '♩.' : '♩';
		return [c.lead[lang], c.score.meter, `${beat} = ${c.score.tempo}`, keyName(c.score.key)].join(', ');
	}

	onMount(() => {
		audio = new Audio();
		audio.preload = 'none';
		audio.onplay = () => {
			playing = true;
			cancelAnimationFrame(frame);
			follow();
		};
		audio.onpause = audio.onended = () => {
			playing = false;
			cancelAnimationFrame(frame);
			if (audio?.ended) time = 0;
		};
		return () => {
			cancelAnimationFrame(frame);
			audio?.pause();
			audio = undefined;
		};
	});
</script>

<svelte:head>
	<title>{ko ? '노래 · 삼한왕검' : 'Songs · King for All'}</title>
	<meta name="description" content="Original songs for the scenes: tunes to compare, with their sheet music, words and a sketch to play." />
</svelte:head>

{#snippet cover(scene: Scene, sizes: string)}
	<img {...storyImg(sceneCover(scene), { kind: 'thumb', sizes, widths: [96, 192, 384, 640], alt: '' })} />
{/snippet}

<main class="songs">
	<SiteNavSpace />

	<header class="mast">
		<h1>{ko ? '노래' : 'Songs'}</h1>
		<p class="lede">
			{#if ko}
				장면을 위해 새로 지은 노래입니다. 지금 깔려 있는 임시 음악 자리에 들어갑니다. 한 노래마다 같은 가사에 서로 다른 가락을 붙였으니, 들어 보고 악보를 따라가며 견주어 보세요.
			{:else}
				Original songs for the scenes, to take the place of the temp tracks they run on now. Each one sets the same words to different tunes, so you can listen, follow the sheet, and
				compare.
			{/if}
		</p>
		<p class="note">
			{#if ko}
				모두 초안입니다. 후렴만 있고, 악기로만 연주합니다. 처음에는 조용히, 두 번째에는 악단 전체로 두 번 나옵니다.
			{:else}
				All of them are drafts: the chorus only, on instruments, with no one singing yet. Each plays twice, first quietly and then with the full band.
			{/if}
		</p>

		<nav class="program" aria-label={ko ? '노래 목록' : 'Songs on this page'}>
			{#each SONGS as song (song.id)}
				<a href="#{song.id}">
					<span class="sleeve">{@render cover(song.scene, '8rem')}</span>
					<strong>{song.title[lang]}</strong>
					<span>{song.singer[lang]}</span>
				</a>
			{/each}
		</nav>
	</header>

	{#each SONGS as song (song.id)}
		{@const chorus = chorusOf(song)}
		{@const live = loaded === chorus.file}
		{@const at = live ? time : 0}
		<article id={song.id} class="song">
			<div class="side">
				<a class="art" href={sceneHref(song.scene)} aria-label="{ko ? '장면 보기' : 'Open the scene'}: {song.scene.title}">
					{@render cover(song.scene, '(max-width: 900px) 40vw, 18rem')}
				</a>
				<dl>
					<div>
						<dt>{ko ? '장면' : 'Scene'}</dt>
						<dd><a href={sceneHref(song.scene)}>{song.scene.title}</a></dd>
					</div>
					{#if song.also.length}
						<div>
							<dt>{ko ? '다시 나올 장면' : 'Could return in'}</dt>
							{#each song.also as scene (scene.id)}
								<dd><a href={sceneHref(scene)}>{scene.title}</a></dd>
							{/each}
						</div>
					{/if}
					<div>
						<dt>{ko ? '지금의 임시 음악' : 'Temp track now'}</dt>
						<dd>{audioLabel(song.scene)}</dd>
					</div>
				</dl>
			</div>

			<div class="body">
				<h2>
					{song.title[lang]}
					<span lang={ko ? 'en' : 'ko'}>{song.title[ko ? 'en' : 'ko']}</span>
				</h2>
				<p class="who">{song.singer[lang]}. {song.when[lang]}</p>
				<p class="why">{song.why[lang]}</p>

				<div class="choices" role="group" aria-label={ko ? '가락 고르기' : 'Choose a tune'}>
					{#each song.choruses as c (c.id)}
						<button type="button" aria-pressed={c.id === chorus.id} onclick={() => choose(song, c)}>
							{c[lang]}
							{#if c.id === song.pick.id}<small>{ko ? '추천' : 'suggested'}</small>{/if}
						</button>
					{/each}
				</div>

				<div class="tune">
					<p class="idea">{chorus.idea[lang]}</p>
					{#if chorus.id === song.pick.id}
						<p class="pick">{ko ? '추천하는 까닭:' : 'Why start here:'} {song.pick.why[lang]}</p>
					{/if}
					<p class="facts">{facts(chorus)}</p>

					<div class="player">
						<button
							type="button"
							class="play"
							class:on={live && playing}
							onclick={() => toggle(chorus)}
							aria-label="{live && playing ? (ko ? '멈추기' : 'Pause') : ko ? '듣기' : 'Play'}: {song.title[lang]}, {chorus[lang]}"
						>
							<span class="material-symbols-outlined" aria-hidden="true">{live && playing ? 'pause' : 'play_arrow'}</span>
						</button>
						<label class="bar">
							<span class="sr">{ko ? '재생 위치' : 'Position'}</span>
							<input
								type="range"
								min="0"
								max={chorus.score.seconds}
								step="0.1"
								value={at}
								style:--p="{(at / chorus.score.seconds) * 100}%"
								oninput={(e) => seekTo(chorus, Number(e.currentTarget.value))}
							/>
							<i style:left="{(chorus.score.passes[1] / chorus.score.seconds) * 100}%" title={ko ? '두 번째, 악단 전체' : 'Second time, full band'}></i>
						</label>
						<span class="time">{formatTime(at)} / {formatTime(chorus.score.seconds)}</span>
					</div>
					{#if failed && live}
						<p class="error" role="alert">{ko ? '소리를 불러오지 못했습니다. 다시 눌러 보세요.' : 'The sketch didn’t load. Press play to try again.'}</p>
					{/if}

					<div class="stand">
						<SongSheet
							file={chorus.file}
							label="{ko ? '악보' : 'Sheet music'}: {song.title[lang]}, {chorus[lang]}"
							shape={chorus.score.shape}
							now={live && at > 0 ? noteAt(chorus.score, at) : -1}
							onnote={(i) => playNote(chorus, i)}
						/>
					</div>
					<p class="files">
						<a href={asset(`/songs/${chorus.file}.musicxml`)} download>{ko ? '악보 받기 (MusicXML)' : 'Download the sheet (MusicXML)'}</a>
						<a href={asset(`/songs/${chorus.file}.mp3`)} download>{ko ? '소리 받기 (MP3)' : 'Download the sketch (MP3)'}</a>
					</p>
				</div>

				<ol class="words" aria-label={ko ? '후렴 가사' : 'Chorus words'}>
					{#each song.words as line, i (i)}
						<li>
							{#if line.by && line.by !== song.words[i - 1]?.by}<b>{line.by[lang]}</b>{/if}
							<span class="first" lang={lang}>{line[lang]}</span>
							<span class="second" lang={ko ? 'en' : 'ko'}>{line[ko ? 'en' : 'ko']}</span>
						</li>
					{/each}
				</ol>
			</div>
		</article>
	{/each}

	<section class="next">
		<h2>{ko ? '다음 노래' : 'Songs to write next'}</h2>
		<p>
			{ko ? '아직 노래가 없는 장면 가운데, 노래가 가장 필요한 순서입니다.' : 'Scenes that don’t have a song yet, starting with the one that needs it most.'}
		</p>
		<ol>
			{#each NEXT_SONGS as item (item.scene.id)}
				<li>
					<a href={sceneHref(item.scene)}>
						<span class="sleeve">{@render cover(item.scene, '4.5rem')}</span>
						<span class="text">
							<strong>{item.scene.title}</strong>
							<span class="form">{item.form[lang]}</span>
							<span class="reason">{item.why[lang]}</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	</section>

	<footer>
		{#if ko}
			가사와 가락은 이 이야기를 위해 지은 것입니다. 가야금, 대금, 해금 자리는 고토, 샤쿠하치, 피들 음원이 대신합니다. 영어 가사는 뜻풀이라서 가락에 맞춘 것이 아닙니다.
		{:else}
			Words and tunes were made for this story. Sampled koto, shakuhachi and fiddle stand in for the gayageum, daegeum and haegeum. The English is a reading of the Korean, not yet fitted
			to the notes.
		{/if}
	</footer>
</main>

<style lang="scss">
	.songs {
		--measure: 76rem;
		min-height: 100vh;
		padding: 1rem clamp(1rem, 4vw, 3rem) calc(5rem + var(--tabbar-space));
		background: var(--bg);
		color: var(--fg);
		font-family: var(--sans);
		letter-spacing: var(--tracking-body);
	}

	.mast,
	.song,
	.next,
	footer {
		max-width: var(--measure);
		margin-inline: auto;
	}

	h1,
	h2 {
		margin: 0;
		font-family: var(--serif);
		font-weight: 600;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	a {
		color: inherit;
	}

	.mast {
		padding-top: clamp(1.5rem, 5vw, 3.5rem);

		& h1 {
			font-size: clamp(2.6rem, 6vw, 4.6rem);
			line-height: 1;
		}
	}

	.lede,
	.note {
		max-width: 42rem;
		margin: 1.1rem 0 0;
		font-size: 1.02rem;
		line-height: 1.55;
	}

	.note {
		margin-top: 0.6rem;
		font-size: 0.92rem;
		color: var(--fg-dim);
	}

	/* ————— the list at the top ————— */
	.program {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 1rem;
		margin-top: 2.4rem;

		& a {
			display: grid;
			align-content: start;
			gap: 0.15rem;
			font-size: 0.82rem;
			line-height: 1.35;
			color: var(--fg-dim);
			text-decoration: none;
		}

		& strong {
			font-family: var(--serif);
			font-size: 0.98rem;
			font-weight: 600;
			color: var(--fg-strong);
		}

		& .sleeve {
			margin-bottom: 0.4rem;
		}
	}

	.sleeve {
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--radius);
		background: var(--panel);
	}

	.sleeve img,
	.art img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 20%;
	}

	/* ————— one song ————— */
	.song {
		display: grid;
		grid-template-columns: minmax(11rem, 17rem) minmax(0, 1fr);
		gap: clamp(1.5rem, 4vw, 3.5rem);
		margin-top: clamp(4rem, 9vw, 7rem);
		scroll-margin-top: 4.5rem;
	}

	.art {
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--radius);
		background: var(--panel);
	}

	.side {
		& dl {
			display: grid;
			gap: 0.8rem;
			margin: 1.1rem 0 0;
			font-size: 0.86rem;
			line-height: 1.4;
		}
		& dt {
			color: var(--fg-faint);
		}
		& dd {
			margin: 0;
		}
	}

	@media (min-width: 901px) {
		.side {
			position: sticky;
			top: 4.5rem;
			align-self: start;
		}
	}

	.body h2 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.8rem;
		font-size: clamp(1.9rem, 4vw, 2.9rem);
		line-height: 1.12;

		& span {
			font-size: 0.5em;
			font-weight: 500;
			color: var(--fg-dim);
		}
	}

	.who {
		margin: 0.5rem 0 0;
		color: var(--gold);
	}

	.why {
		max-width: 40rem;
		margin: 0.9rem 0 0;
		line-height: 1.55;
	}

	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1.8rem;

		& button {
			display: inline-flex;
			align-items: baseline;
			gap: 0.5rem;
			min-height: 2.75rem;
			padding: 0.6rem 1rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-control);
			background: transparent;
			color: var(--fg-dim);
			font: 600 0.92rem / 1.3 var(--sans);
			letter-spacing: var(--tracking-ui);
			cursor: pointer;
			transition: color 0.15s var(--ease), background 0.15s var(--ease);

			&:hover {
				color: var(--fg-strong);
			}

			&[aria-pressed='true'] {
				background: var(--highlight);
				border-color: var(--highlight);
				color: var(--on-highlight);
			}
		}

		& small {
			font-size: 0.75rem;
			font-weight: 500;
			opacity: 0.72;
		}
	}

	.tune {
		margin-top: 1.1rem;
	}

	.idea,
	.pick,
	.facts {
		max-width: 40rem;
		margin: 0;
		line-height: 1.5;
	}

	.pick,
	.facts {
		margin-top: 0.3rem;
		font-size: 0.88rem;
		color: var(--fg-dim);
	}

	.player {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		margin-top: 1.1rem;
	}

	.play {
		display: grid;
		place-items: center;
		flex: none;
		width: 3.2rem;
		height: 3.2rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: var(--gold);
		color: var(--on-gold);
		cursor: pointer;

		& .material-symbols-outlined {
			font-size: 1.7rem;
			font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
		}
	}

	.bar {
		position: relative;
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		height: 2.75rem;

		& input {
			appearance: none;
			width: 100%;
			height: 2.75rem;
			margin: 0;
			background: linear-gradient(to right, var(--gold) var(--p), var(--hairline) var(--p)) center / 100% 3px no-repeat;
			cursor: pointer;

			&::-webkit-slider-thumb {
				appearance: none;
				width: 0.9rem;
				height: 0.9rem;
				border-radius: 50%;
				background: var(--gold);
			}
			&::-moz-range-thumb {
				width: 0.9rem;
				height: 0.9rem;
				border: 0;
				border-radius: 50%;
				background: var(--gold);
			}
		}

		/* where the full band comes in */
		& i {
			position: absolute;
			width: 1px;
			height: 0.8rem;
			background: var(--fg-faint);
			pointer-events: none;
		}
	}

	.time {
		flex: none;
		font-size: 0.82rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-dim);
	}

	.error {
		margin: 0.5rem 0 0;
		color: var(--danger);
	}

	.stand {
		margin-top: 0.9rem;
		padding: clamp(0.75rem, 2.4vw, 1.75rem);
		border-radius: var(--radius-panel);
		background: var(--panel-sunken);
	}

	.files {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.4rem;
		margin: 0.7rem 0 0;
		font-size: 0.84rem;
		color: var(--fg-dim);
	}

	.words {
		display: grid;
		gap: 0.55rem;
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;

		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 0 1.5rem;
			align-items: baseline;
			line-height: 1.45;
		}
		& b {
			grid-column: 1 / -1;
			margin-top: 0.5rem;
			font-size: 0.82rem;
			font-weight: 600;
			color: var(--gold);
		}
		& .first {
			font-family: var(--serif);
			font-size: 1.14rem;
			color: var(--fg-strong);
		}
		& .second {
			color: var(--fg-dim);
		}
	}

	/* ————— what comes after ————— */
	.next {
		margin-top: clamp(5rem, 10vw, 8rem);

		& h2 {
			font-size: clamp(1.7rem, 3.4vw, 2.4rem);
		}
		& > p {
			margin: 0.6rem 0 0;
			color: var(--fg-dim);
		}
		& ol {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 1.6rem clamp(1.5rem, 4vw, 3.5rem);
			margin: 1.8rem 0 0;
			padding: 0;
			list-style: none;
			counter-reset: next;
		}
		& li {
			counter-increment: next;
		}
		& a {
			display: grid;
			grid-template-columns: 4.5rem minmax(0, 1fr);
			gap: 1rem;
			align-items: start;
			text-decoration: none;
			line-height: 1.4;
		}
		& .text {
			display: grid;
			gap: 0.1rem;
			font-size: 0.9rem;
		}
		& strong {
			font-family: var(--serif);
			font-size: 1.08rem;
			font-weight: 600;
			color: var(--fg-strong);
			&::before {
				content: counter(next) '. ';
			}
		}
		& a:hover strong {
			text-decoration: underline;
		}
		& .form {
			color: var(--gold);
		}
		& .reason {
			color: var(--fg-dim);
		}
	}

	footer {
		margin-top: 4.5rem;
		padding-top: 1.2rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.84rem;
		line-height: 1.55;
		color: var(--fg-dim);
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.songs :is(a, button, input):focus-visible {
		outline: 2px solid var(--gold);
		outline-offset: 3px;
	}

	@media (max-width: 900px) {
		.program {
			display: flex;
			gap: 0.8rem;
			margin-inline: calc(-1 * clamp(1rem, 4vw, 3rem));
			padding-inline: clamp(1rem, 4vw, 3rem);
			overflow-x: auto;
			scrollbar-width: none;

			& a {
				flex: 0 0 7.2rem;
			}
		}

		.song {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.3rem;
		}

		.side {
			display: grid;
			grid-template-columns: 7.5rem minmax(0, 1fr);
			gap: 1rem;
			align-items: start;

			& dl {
				margin: 0;
				gap: 0.5rem;
			}
		}

		.next ol {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 560px) {
		.choices {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			& button {
				justify-content: space-between;
			}
		}
		.words li {
			grid-template-columns: minmax(0, 1fr);
		}
		.words {
			gap: 0.9rem;
		}
	}
</style>
