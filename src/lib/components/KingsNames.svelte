<script lang="ts">
	/** Everyone and everywhere in a Bible story by their own name. Data: `$lib/kings/names`. */
	import { LANG_LABEL, SOURCE_LABEL, type NameKind, type OriginalName } from '$lib/kings/names';
	import { plateTab, reading } from '$lib/readingState.svelte';

	/** `names`: the ones this story uses. `english` and `korean`: its own forms for a name two people share. */
	let { names, english = {}, korean = {} }: { names: OriginalName[]; english?: Record<string, string>; korean?: Record<string, string> } = $props();

	const KINDS: { id: NameKind; en: string; ko: string }[] = [
		{ id: 'person', en: 'People', ko: '사람' },
		{ id: 'place', en: 'Places', ko: '땅' },
		{ id: 'people', en: 'Peoples and titles', ko: '민족과 칭호' },
		{ id: 'book', en: 'Books of the Bible', ko: '성경 책 이름' }
	];
	const unsure = $derived(names.filter((n) => n.note));
	const groups = $derived(KINDS.map((k) => ({ ...k, list: names.filter((n) => n.kind === k.id) })).filter((g) => g.list.length));
	const inKo = (n: OriginalName) => korean[n.name] ?? n.ko;
	const small = (n: OriginalName) => english[n.name] ?? n.en;
	const tongue = (n: OriginalName) => plateTab(LANG_LABEL[n.lang].en, LANG_LABEL[n.lang].ko);
</script>

{#snippet who(n: OriginalName)}
	<b>{reading.lang === 'ko' ? inKo(n) : n.name}</b>
	{#if n.script}<span class="script" lang={n.lang} dir="auto">{n.script}</span>{/if}
	{#if reading.lang !== 'en' || small(n) !== n.name}
		<small>{reading.lang === 'ko' ? n.name : small(n)}{#if reading.lang === 'both'}{' · '}{inKo(n)}{/if}</small>
	{/if}
{/snippet}

<p class="lede">
	{plateTab(
		'People, places and the books of the Bible go by their original names. The ones under this line need a word of explanation.',
		'사람도, 땅도, 성경의 책도 본래 이름으로 부른다. 아래는 설명이 조금 필요한 이름들이다.'
	)}
</p>
<ul class="unsure">
	{#each unsure as n (n.name)}
		<li>
			<p class="who">{@render who(n)}</p>
			<p class="note">
				{#if n.source !== 'text'}<span class="mark">{plateTab(SOURCE_LABEL[n.source].en, SOURCE_LABEL[n.source].ko)}</span>{/if}
				{n.note}
			</p>
		</li>
	{/each}
</ul>

<details>
	<summary>{plateTab(`All ${names.length} names`, `이름 ${names.length}개 모두`)}</summary>
	{#each groups as g (g.id)}
		<h3>{plateTab(g.en, g.ko)}</h3>
		<ul class="all">
			{#each g.list as n (n.name)}
				<li>
					<p class="who">{@render who(n)}</p>
					<p class="from">{tongue(n)}{n.ref ? ` · ${n.ref.replace('.', ' ').replace('.', ':')}` : ''}</p>
				</li>
			{/each}
		</ul>
	{/each}
</details>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	p {
		margin: 0;
		line-height: 1.45;
	}
	.lede {
		margin-bottom: 1rem;
		font-size: 0.9rem;
		color: var(--fg-dim);
	}
	.unsure {
		display: grid;
		gap: 0.9rem;
	}
	.who b {
		font-family: var(--ui);
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--fg-strong);
	}
	.script {
		margin-left: 0.4rem;
		font-family: 'David', 'Times New Roman', serif;
		font-size: 1.05rem;
		color: var(--fg-dim);
	}
	small {
		display: block;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-faint);
	}
	.note {
		margin-top: 0.15rem;
		font-size: 0.9rem;
		color: var(--fg-dim);
	}
	.mark {
		margin-right: 0.35rem;
		padding: 0.05rem 0.45rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		font-family: var(--ui);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	h3 {
		margin: 1.6rem 0 0;
		font-family: var(--ui);
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--fg-dim);
	}
	details {
		margin-top: 1.5rem;
	}
	summary {
		padding: 0.6rem 0;
		font-family: var(--ui);
		font-size: 0.9rem;
		color: var(--gold);
		cursor: pointer;
	}
	.all {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
		gap: 0.9rem 1.2rem;
		margin-top: 0.6rem;
	}
	.from {
		font-family: var(--ui);
		font-size: 0.72rem;
		color: var(--fg-faint);
	}
</style>
