<script lang="ts">
	/** An entry's own markdown file, as it is written: read, copy, and follow its [[links]] to other files. */
	import { resolve } from '$app/paths';
	import { byId } from '$lib/people';
	import { editUi } from '$lib/editUi.svelte';
	import { koChrome } from '$lib/uiLang';
	import { readLines } from '$lib/wikiRaw';

	let { id, onOpen }: { id: string; onOpen: (id: string) => void } = $props();

	type File = { id: string; path: string; text: string; keptBack: number };
	let ko = $derived(koChrome());
	let file = $state.raw<File>();
	let failed = $state(false);
	let tries = $state(0);
	let copied = $state(false);

	$effect(() => {
		const want = id;
		const whole = editUi.enabled ? '?whole' : '';
		void tries;
		let gone = false;
		failed = false;
		copied = false;
		fetch(`${resolve('/wiki/raw/[id]', { id: want })}${whole}`)
			.then(async (r) => {
				if (!r.ok) throw new Error(String(r.status));
				const text = await r.text();
				if (!gone) file = { id: want, text, path: decodeURI(r.headers.get('x-wiki-file') ?? ''), keptBack: Number(r.headers.get('x-kept-back') ?? 0) };
			})
			.catch(() => {
				if (!gone) failed = true;
			});
		return () => (gone = true);
	});

	const shown = $derived(file?.id === id ? file : undefined);
	const lines = $derived(shown ? readLines(shown.text) : []);

	async function copy() {
		if (!shown) return;
		try {
			await navigator.clipboard.writeText(shown.text);
			copied = true;
			setTimeout(() => (copied = false), 1600);
		} catch {
			/* the browser said no: the text can still be selected */
		}
	}
</script>

<section class="source" aria-label={ko ? '마크다운 원본' : 'Markdown file'}>
	<header>
		<div class="what">
			<p class="path">{shown ? shown.path.split('/').slice(-2).join('/') : `${id}.md`}</p>
			{#if shown?.keptBack}
				<p class="kept">
					{ko ? `${shown.keptBack}개 부분은 제작용이라 뺐다` : `${shown.keptBack} ${shown.keptBack === 1 ? 'part is' : 'parts are'} kept behind the scenes`}
				</p>
			{/if}
		</div>
		<button type="button" class="copy" disabled={!shown} onclick={copy}>
			<span class="material-symbols-outlined" aria-hidden="true">{copied ? 'check' : 'content_copy'}</span>
			<span aria-live="polite">{copied ? (ko ? '복사됨' : 'Copied') : ko ? '복사' : 'Copy'}</span>
		</button>
	</header>
	{#if shown}
		<!-- One element per line, each ending in its own newline, so a selection copies the file as it is. -->
		<pre><code>{#each lines as line, i (i)}<span class="line {line.kind}">{#each line.pieces as p, k (k)}{#if p.kind === 'link' && p.id && byId.has(p.id)}<button type="button" class="link" onclick={() => onOpen(p.id!)}>{p.text}</button>{:else}<span class={p.kind}>{p.text}</span>{/if}{/each}{'\n'}</span>{/each}</code></pre>
	{:else if failed}
		<p class="wait">
			{ko ? '파일을 불러오지 못했다.' : 'The file did not load.'}
			<button type="button" class="again" onclick={() => tries++}>{ko ? '다시' : 'Try again'}</button>
		</p>
	{:else}
		<p class="wait" aria-busy="true">{ko ? '불러오는 중…' : 'Loading the file…'}</p>
	{/if}
</section>

<style lang="scss">
	.source {
		/* A page of about eighty characters, in the middle of whatever holds it. */
		padding: 0.4rem max(1.25rem, calc((100% - 48rem) / 2)) 2rem;
		animation: turn 0.26s var(--ease-out);
	}
	@keyframes turn {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	header {
		position: sticky;
		top: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.6rem 0;
		background: var(--source-ground, var(--panel));
	}
	p {
		margin: 0;
	}
	.what {
		min-width: 0;
	}
	.path {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.8rem;
		color: var(--fg);
	}
	.kept {
		margin-top: 0.15rem;
		font-family: var(--ui);
		font-size: 0.74rem;
		color: var(--fg-dim);
	}
	.copy {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.2rem;
		padding: 0.4rem 0.85rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--fg) 8%, transparent);
		font-family: var(--ui);
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--fg-strong);
		cursor: pointer;
		transition: background 0.16s ease;
		& .material-symbols-outlined {
			font-size: 1rem;
		}
		&:hover {
			background: color-mix(in srgb, var(--fg) 14%, transparent);
		}
		&:disabled {
			opacity: 0.5;
			cursor: default;
		}
	}
	pre {
		margin: 0.6rem 0 0;
		padding: 0;
		background: none;
		border: 0;
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'Stele Text', monospace, 'Noto Sans KR';
		font-size: 0.8rem;
		line-height: 1.7;
		color: var(--fg);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		tab-size: 2;
	}
	code {
		font: inherit;
		background: none;
		padding: 0;
	}
	.line {
		display: block;
	}
	.facts,
	.note {
		color: var(--fg-dim);
	}
	.head,
	.strong {
		font-weight: 650;
		color: var(--fg-strong);
	}
	.mark {
		font-weight: 400;
		color: color-mix(in srgb, var(--fg-dim) 78%, var(--fg-faint));
	}
	.facts .mark {
		color: color-mix(in srgb, var(--k, var(--gold)) 50%, var(--fg));
	}
	.link,
	.again {
		display: inline;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: color-mix(in srgb, var(--k, var(--gold)) 45%, var(--fg-strong));
		text-align: left;
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
		text-underline-offset: 0.22em;
		cursor: pointer;
		user-select: text;
		&:hover {
			text-decoration-color: currentColor;
		}
	}
	.wait {
		padding: 1.4rem 0;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);
	}
	@media (prefers-reduced-motion: reduce) {
		.source {
			animation: none;
		}
	}
</style>
