<script lang="ts">
	/**
	 * The Kling packet for one or two concept pictures (Animate on `/images?tab=concept`, dev only):
	 * the start frame, the references found for everyone and every place in it, the facts from the
	 * wiki notes, and a prompt in the four-act Kling recipe, editable before it is copied or saved
	 * to ~/Downloads/kling-packets/, or sent to Kling (Send to Kling, which spends credits, after a
	 * confirm); see docs/brain/working/kling-packets.md.
	 */
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { KlingPacket, KlingRatio } from '$lib/kling';
	import { CONCEPT_ART } from '$lib/concept';

	let { ids, ko = false, onclose }: { ids: string[]; ko?: boolean; onclose: () => void } = $props();

	let packet = $state<KlingPacket | null>(null);
	let error = $state('');
	let loading = $state(false);
	let seconds = $state(10);
	let ratio = $state<KlingRatio | ''>('');
	let prompt = $state('');
	let edited = $state(false);
	/** References left out by hand, by src. */
	let dropped = $state<string[]>([]);
	let note = $state('');
	let saving = $state(false);
	/** The storyboard panels' text, as edited here. */
	let board = $state<string[]>([]);
	let showBoard = $state(true);

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await fetch('/api/kling', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ids, seconds, ratio: ratio || undefined })
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.statusText);
			packet = (await res.json()) as KlingPacket;
			board = packet.storyboard.map((b) => b.text);
			if (!ratio) ratio = packet.ratio;
			prompt = packet.prompt;
			edited = false;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loading = false;
		}
	}

	function regenerate() {
		if (edited && !confirm(ko ? '고친 프롬프트를 새로 만든 것으로 바꿀까?' : 'Replace your edited prompt with a fresh one?')) return;
		void load();
	}

	const mount: Attachment<HTMLDialogElement> = (node) => {
		node.showModal();
		// untracked: load() reads the options, and a tracked read would rerun this (closing the dialog) on every change
		untrack(() => void load());
		return () => node.open && node.close();
	};

	async function copy() {
		try {
			await navigator.clipboard.writeText(prompt);
			note = ko ? '프롬프트를 복사했다.' : 'Prompt copied.';
		} catch {
			note = ko ? '복사하지 못했다.' : 'Could not copy.';
		}
	}

	async function save() {
		if (!packet || saving) return;
		saving = true;
		note = '';
		try {
			const res = await fetch('/api/kling', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					ids,
					seconds,
					ratio: ratio || undefined,
					save: true,
					prompt,
					keep: packet.refs.map((r) => r.src).filter((s) => !dropped.includes(s)),
					storyboard: board.map((text) => ({ text }))
				})
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.statusText);
			const out = (await res.json()) as { saved: { dir: string; missing: string[] } };
			note = `${ko ? '저장했다' : 'Saved to'} ${out.saved.dir.replace(/^\/Users\/[^/]+/, '~')}${out.saved.missing.length ? ` (${ko ? '못 받음' : 'could not fetch'}: ${out.saved.missing.join(', ')})` : ''}`;
		} catch (e) {
			note = (e as Error).message;
		} finally {
			saving = false;
		}
	}

	/* Send to Kling (spends credits): start and end frames plus the prompt; the boards stay for hand upload. */
	let resolution = $state<'480p' | '1080p'>('480p');
	let task = $state<{ id: string; status: string; message?: string; url?: string; file?: string } | null>(null);
	let sending = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function send() {
		if (!packet || sending) return;
		const what = ko
			? `클링에 보내 크레딧을 쓴다: ${seconds}초, ${resolution}${resolution === '480p' ? ' 초안' : ''}. 보낼까?`
			: `Send to Kling and spend credits: ${seconds} s at ${resolution}${resolution === '480p' ? ' (draft)' : ''}. Send?`;
		if (!confirm(what)) return;
		sending = true;
		note = '';
		try {
			const res = await fetch('/api/kling/send', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ids, prompt, seconds, resolution, slug: packet.slug })
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.statusText);
			task = await res.json();
			poll();
		} catch (e) {
			note = (e as Error).message;
		} finally {
			sending = false;
		}
	}

	function poll() {
		clearTimeout(timer);
		if (!task || !packet || task.status === 'succeeded' || task.status === 'failed') return;
		timer = setTimeout(async () => {
			try {
				const res = await fetch(`/api/kling/send?task=${encodeURIComponent(task!.id)}&slug=${encodeURIComponent(packet!.slug)}`);
				if (res.ok) task = await res.json();
			} catch {
				/* keep polling */
			}
			poll();
		}, 10_000);
	}
	$effect(() => () => clearTimeout(timer));

	/* A take sent earlier from this packet (the panel may have been closed while Kling worked): pick it up again. */
	let resumedFor = '';
	$effect(() => {
		const slug = packet?.slug;
		if (!slug || slug === resumedFor || task) return;
		resumedFor = slug;
		fetch(`/api/kling/send?slug=${encodeURIComponent(slug)}`)
			.then((r) => (r.ok ? r.json() : null))
			.then((t) => {
				if (t && !task && packet?.slug === slug) {
					task = t;
					poll();
				}
			})
			.catch(() => {});
	});

	/* Hang the finished take on the start still, so the wall plays it (dev; uploads to the clips' bucket). */
	const startHas = $derived(!!CONCEPT_ART.find((a) => a.id === ids[0])?.video);
	let hanging = $state(false);
	let hung = $state('');
	async function hang() {
		if (!task?.file || !packet || hanging) return;
		if (startHas && !confirm(ko ? '이 그림의 지금 영상을 바꿀까? 옛 영상은 버킷에 남는다.' : 'Replace the clip this still plays now? The old one stays in the bucket.')) return;
		hanging = true;
		note = '';
		try {
			const res = await fetch('/api/kling/hang', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: ids[0], task: task.id, slug: packet.slug })
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.statusText);
			hung = ((await res.json()) as { video: string }).video;
			note = ko ? '그림에 걸었다. 벽에서 마우스를 올리면 움직인다.' : 'Hung on the still: it plays on the wall on hover.';
		} catch (e) {
			note = (e as Error).message;
		} finally {
			hanging = false;
		}
	}

	const STATUS: Record<string, [string, string]> = {
		submitted: ['Sent to Kling, waiting in line…', '클링에 보냈다, 차례를 기다리는 중…'],
		processing: ['Kling is animating it…', '클링이 움직이는 중…'],
		succeeded: ['Done.', '다 됐다.'],
		failed: ['Kling could not make it', '클링이 만들지 못했다']
	};

	function toggleRef(src: string) {
		dropped = dropped.includes(src) ? dropped.filter((s) => s !== src) : [...dropped, src];
	}
	const kept = $derived(packet ? packet.refs.filter((r) => !dropped.includes(r.src)).length : 0);
	const KIND_LABEL: Record<string, [string, string]> = {
		person: ['People', '인물'],
		place: ['Places', '장소'],
		kit: ['Kit', '복식·물건']
	};
</script>

<dialog class="kling" {@attach mount} onclose={onclose} aria-labelledby="kling-title">
	<header>
		<h2 id="kling-title">{ko ? '클링 꾸러미' : 'Kling packet'}{#if packet}<span class="sub">{packet.title}</span>{/if}</h2>
		<div class="opts">
			<label
				>{ko ? '비율' : 'Ratio'}
				<select bind:value={ratio} onchange={regenerate} disabled={loading}>
					<option value="16:9">16:9</option>
					<option value="9:16">9:16</option>
					<option value="1:1">1:1</option>
				</select></label
			>
			<label
				>{ko ? '길이' : 'Length'}
				<select bind:value={seconds} onchange={regenerate} disabled={loading}>
					{#each [5, 10, 15, 30] as s (s)}<option value={s}>{s} s</option>{/each}
				</select></label
			>
			<button type="button" class="x" aria-label={ko ? '닫기' : 'Close'} onclick={onclose}>
				<span class="material-symbols-outlined" aria-hidden="true">close</span>
			</button>
		</div>
	</header>

	{#if error}
		<p class="err">{error}</p>
	{:else if !packet}
		<p class="wait">{ko ? '위키와 캐논에서 모으는 중…' : 'Gathering from the wiki and the canon…'}</p>
	{:else}
		<div class="body" class:dim={loading}>
			{#if packet.warnings.length}
				<ul class="warn">
					{#each packet.warnings as w (w)}<li>{w}</li>{/each}
				</ul>
			{/if}

			<section>
				<h3>{ko ? '시작 프레임' : 'Start frame'}</h3>
				<div class="row">
					{#each packet.starts as r (r.src)}
						<figure class="start"><img src={r.src} alt={r.label} /><figcaption>{r.label}</figcaption></figure>
					{/each}
				</div>
			</section>

			<section>
				<h3>{ko ? '참고 그림' : 'References'} <span class="n">{kept} / {packet.refs.length}</span></h3>
				{#if !packet.refs.length}
					<p class="none">{ko ? '이 그림의 인물과 장소에서 찾은 참고 그림이 없다.' : 'No references found for the people and places in this picture.'}</p>
				{/if}
				{#each ['person', 'place', 'kit'] as k (k)}
					{@const group = packet.refs.filter((r) => r.kind === k)}
					{#if group.length}
						<p class="kind">{ko ? KIND_LABEL[k][1] : KIND_LABEL[k][0]}</p>
						<div class="row">
							{#each group as r (r.src)}
								<button
									type="button"
									class="ref"
									class:off={dropped.includes(r.src)}
									aria-pressed={!dropped.includes(r.src)}
									title={dropped.includes(r.src) ? (ko ? '다시 넣기' : 'Put back') : ko ? '빼기' : 'Leave out'}
									onclick={() => toggleRef(r.src)}
								>
									<img src={r.src} alt="" loading="lazy" />
									<span>{r.label}</span>
								</button>
							{/each}
						</div>
					{/if}
				{/each}
			</section>

			<section>
				<h3>
					<button type="button" class="fold" aria-expanded={showBoard} onclick={() => (showBoard = !showBoard)}>
						<span class="material-symbols-outlined" aria-hidden="true">{showBoard ? 'expand_more' : 'chevron_right'}</span>
						{ko ? '스토리보드' : 'Storyboard'}
					</button>
					<span class="n">{packet.storyboard.length} {ko ? '칸' : 'panels'} · {new Set(packet.storyboard.map((b) => b.shot)).size} {ko ? '숏' : 'shots'}</span>
				</h3>
				<p class="hint">
					{ko
						? '크레딧을 쓰기 전에 글로 고치는 칸. 클링에는 보내지 않는다; 저장하면 storyboard.md가 된다.'
						: 'Fix the take here while it is still words. Not sent to Kling; Save writes it as storyboard.md.'}
				</p>
				{#if showBoard}
					{#each [1, 2, 3, 4, 5, 6, 7, 8] as s (s)}
						{@const beats = packet.storyboard.filter((b) => b.shot === s)}
						{#if beats.length}
							<p class="kind">
								{ko ? `숏 ${s}` : `Shot ${s}`} · {ko ? `${beats[0].act}막` : `Act ${beats[0].act}`} · {beats[0].at.toFixed(1)} s{#if beats[0].move}<span class="move">&nbsp;· {beats[0].move}</span>{/if}
							</p>
							<ol class="panels">
								{#each beats as b (b.n)}
									<li class="panel" data-size={b.size}>
										<span class="pn">{b.n}<small>{b.at.toFixed(1)} s · {b.size}</small></span>
										<textarea bind:value={board[b.n - 1]} rows="4" spellcheck="false" aria-label={`${ko ? '칸' : 'Panel'} ${b.n}`}></textarea>
									</li>
								{/each}
							</ol>
						{/if}
					{/each}
				{/if}
			</section>

			<section>
				<h3>
					{ko ? '프롬프트' : 'Prompt'}
					<span class="n" class:over={prompt.length > 2500}>{prompt.length} / 2500</span>
				</h3>
				<textarea bind:value={prompt} oninput={() => (edited = true)} rows="16" spellcheck="false"></textarea>
			</section>

			{#if packet.facts.length}
				<section>
					<h3>{ko ? '위키에서' : 'From the wiki'}</h3>
					{#each packet.facts as f (f.for)}
						<details>
							<summary>{f.name}{#if f.note}<code>{f.note}</code>{/if}</summary>
							<ul>
								{#each f.lines as l, i (i)}<li>{l}</li>{/each}
							</ul>
						</details>
					{/each}
					{#if packet.canon}
						<details>
							<summary>{ko ? '시각 캐논 전체' : 'Full visual canon'}</summary>
							<p class="canon">{packet.canon}</p>
						</details>
					{/if}
				</section>
			{/if}
		</div>

		{#if task}
			<div class="task" role="status">
				<span>{(STATUS[task.status] ?? [task.status, task.status])[ko ? 1 : 0]}{#if task.message}: {task.message}{/if}</span>
				{#if task.url}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video src={task.url} controls autoplay muted loop playsinline></video>
					{#if task.file}<span class="saved">{ko ? '저장' : 'Saved to'} {task.file.replace(/^\/Users\/[^/]+/, '~')}</span>
						<button type="button" class="btn" disabled={hanging || !!hung} onclick={hang}
							>{hung
								? ko
									? '그림에 걸었다'
									: 'Hung on the still'
								: hanging
									? ko
										? '거는 중'
										: 'Hanging'
									: ko
										? startHas
											? '그림에 걸기 (지금 영상을 바꾼다)'
											: '그림에 걸기'
										: startHas
											? 'Hang on the still (replaces its clip)'
											: 'Hang on the still'}</button
						>{/if}
				{/if}
			</div>
		{/if}

		<footer>
			<span class="note" role="status">{note}</span>
			<label class="res"
				>{ko ? '화질' : 'Quality'}
				<select bind:value={resolution} disabled={sending}>
					<option value="480p">{ko ? '480p 초안' : '480p draft'}</option>
					<option value="1080p">1080p</option>
				</select></label
			>
			<button type="button" class="btn" disabled={sending || (task != null && task.status !== 'succeeded' && task.status !== 'failed')} onclick={send}
				>{sending ? (ko ? '보내는 중' : 'Sending') : ko ? '클링에 보내기' : 'Send to Kling'}</button
			>
			<button type="button" class="btn" onclick={copy}>{ko ? '프롬프트 복사' : 'Copy prompt'}</button>
			<button type="button" class="btn primary" disabled={saving} onclick={save}
				>{saving ? (ko ? '저장 중' : 'Saving') : ko ? '다운로드에 저장' : 'Save to Downloads'}</button
			>
		</footer>
	{/if}
</dialog>

<style lang="scss">
	.kling {
		width: min(62rem, 94vw);
		max-height: 90dvh;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: 18px;
		background: var(--bg);
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.85rem;
		&::backdrop {
			background: rgb(0 0 0 / 0.55);
			backdrop-filter: blur(4px);
		}
		&[open] {
			display: flex;
			flex-direction: column;
		}
	}
	header,
	footer {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.9rem 1.2rem;
	}
	header {
		justify-content: space-between;
		border-bottom: 1px solid var(--hairline);
	}
	.fold {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		.material-symbols-outlined {
			font-size: 1.1rem;
		}
	}
	.hint {
		margin: 0.2rem 0 0.6rem;
		color: var(--fg-faint);
	}
	.move {
		color: var(--fg-faint);
	}
	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.5rem;
		margin: 0 0 0.9rem;
		padding: 0;
		list-style: none;
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.45rem 0.5rem;
		border: 1px solid var(--hairline);
		border-radius: 8px;
		background: var(--panel);
		&[data-size='Wide'] {
			border-top: 3px solid color-mix(in srgb, var(--gold) 70%, transparent);
		}
		&[data-size='Close'] {
			border-top: 3px solid color-mix(in srgb, var(--fg) 45%, transparent);
		}
		.pn {
			font-family: var(--serif);
			font-size: 0.95rem;
			small {
				margin-left: 0.35rem;
				font-family: var(--ui);
				font-size: 0.68rem;
				color: var(--fg-faint);
			}
		}
		textarea {
			width: 100%;
			resize: vertical;
			border: 0;
			background: transparent;
			color: var(--fg-dim);
			font: inherit;
			font-size: 0.78rem;
			line-height: 1.35;
		}
	}
	.task {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
		padding: 0.8rem 1.2rem;
		border-top: 1px solid var(--hairline);
		color: var(--fg-dim);
		video {
			width: 100%;
			max-height: 40dvh;
			border-radius: 10px;
			background: #000;
		}
		.saved {
			color: var(--fg-faint);
		}
	}
	.res {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		color: var(--fg-dim);
	}
	footer {
		justify-content: flex-end;
		border-top: 1px solid var(--hairline);
	}
	h2 {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.2rem;
		font-weight: 500;
		.sub {
			margin-left: 0.6rem;
			font-family: var(--ui);
			font-size: 0.8rem;
			color: var(--fg-dim);
		}
	}
	.opts {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		label {
			display: flex;
			align-items: center;
			gap: 0.35rem;
			color: var(--fg-dim);
			font-size: 0.75rem;
		}
		select {
			padding: 0.2rem 0.4rem;
			border: 1px solid var(--hairline);
			border-radius: 8px;
			background: none;
			color: var(--fg);
			font: inherit;
		}
	}
	.x {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--fg-dim);
		cursor: pointer;
		&:hover {
			background: color-mix(in srgb, var(--fg) 8%, transparent);
		}
	}
	.body {
		overflow-y: auto;
		padding: 0.4rem 1.2rem 1rem;
		transition: opacity 160ms var(--ease);
		&.dim {
			opacity: 0.5;
		}
	}
	section {
		margin-top: 1rem;
	}
	h3 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0 0 0.5rem;
		font-size: 0.8rem;
		font-weight: 600;
		.n {
			font-weight: 400;
			font-variant-numeric: tabular-nums;
			color: var(--fg-faint);
			&.over {
				color: #e06c5f;
			}
		}
	}
	.kind {
		margin: 0.6rem 0 0.3rem;
		font-size: 0.72rem;
		color: var(--fg-faint);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.start {
		margin: 0;
		img {
			display: block;
			max-height: 14rem;
			max-width: 100%;
			border-radius: 10px;
		}
		figcaption {
			margin-top: 0.3rem;
			font-size: 0.72rem;
			color: var(--fg-dim);
		}
	}
	.ref {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		width: 7.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		font-size: 0.68rem;
		text-align: left;
		cursor: pointer;
		transition: opacity 160ms var(--ease);
		img {
			width: 100%;
			height: 7.5rem;
			object-fit: cover;
			border-radius: 8px;
			outline: 2px solid var(--gold);
			outline-offset: -2px;
		}
		&.off {
			opacity: 0.35;
			img {
				outline-color: transparent;
			}
		}
		&:active {
			transform: scale(0.97);
		}
		&:focus-visible img {
			outline: 2px solid var(--fg);
		}
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 0.7rem 0.8rem;
		border: 1px solid var(--hairline);
		border-radius: 10px;
		background: color-mix(in srgb, var(--panel) 50%, transparent);
		color: var(--fg);
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 0.76rem;
		line-height: 1.5;
		resize: vertical;
	}
	details {
		margin: 0.3rem 0;
		summary {
			cursor: pointer;
			code {
				margin-left: 0.5rem;
				font-size: 0.68rem;
				color: var(--fg-faint);
			}
		}
		ul {
			margin: 0.3rem 0 0.6rem;
			padding-left: 1.1rem;
			color: var(--fg-dim);
			line-height: 1.45;
		}
	}
	.canon {
		color: var(--fg-dim);
		font-size: 0.74rem;
		line-height: 1.45;
	}
	.warn {
		margin: 0.6rem 0 0;
		padding: 0.6rem 0.9rem 0.6rem 1.6rem;
		border-radius: 10px;
		background: color-mix(in srgb, #e0a85f 14%, transparent);
		color: var(--fg);
	}
	.err,
	.wait,
	.none {
		padding: 1rem 1.2rem;
		color: var(--fg-dim);
	}
	.err {
		color: #e06c5f;
	}
	.note {
		margin-right: auto;
		color: var(--fg-dim);
		font-size: 0.76rem;
	}
	.btn {
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: none;
		color: var(--fg);
		font: inherit;
		cursor: pointer;
		transition: transform 140ms var(--ease-out);
		&.primary {
			border-color: var(--gold);
			background: color-mix(in srgb, var(--gold) 18%, transparent);
		}
		&:active {
			transform: scale(0.97);
		}
		&:disabled {
			opacity: 0.5;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.body,
		.ref,
		.btn {
			transition: none;
		}
	}
</style>
