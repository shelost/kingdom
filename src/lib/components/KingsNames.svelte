<script lang="ts">
	/** Everyone in Kingdom of the Lord by their own name. Data: `$lib/kings/names`. */
	import { KINGS_NAMES, LANG_LABEL, SOURCE_LABEL, type OriginalName } from '$lib/kings/names';
	import { plateTab, reading } from '$lib/readingState.svelte';

	const unsure = KINGS_NAMES.filter((n) => n.note);
	const tongue = (n: OriginalName) => plateTab(LANG_LABEL[n.lang].en, LANG_LABEL[n.lang].ko);
</script>

{#snippet who(n: OriginalName)}
	<b>{reading.lang === 'ko' ? n.ko : n.name}</b>
	{#if n.script}<span class="script" lang={n.lang} dir="auto">{n.script}</span>{/if}
	{#if reading.lang !== 'en' || n.en !== n.name}
		<small>{reading.lang === 'ko' ? n.name : n.en}{#if reading.lang === 'both'}{' · '}{n.ko}{/if}</small>
	{/if}
{/snippet}

<p class="lede">
	{plateTab(
		'Everyone goes by the name they had in their own language. The ones under this line need a word of explanation.',
		'모두 자기 말로 부르던 이름을 쓴다. 아래는 설명이 조금 필요한 이름들이다.'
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
	<summary>{plateTab(`All ${KINGS_NAMES.length} names`, `이름 ${KINGS_NAMES.length}개 모두`)}</summary>
	<ul class="all">
		{#each KINGS_NAMES as n (n.name)}
			<li>
				<p class="who">{@render who(n)}</p>
				<p class="from">{tongue(n)}{n.ref ? ` · ${n.ref.replace('.', ' ').replace('.', ':')}` : ''}</p>
			</li>
		{/each}
	</ul>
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
