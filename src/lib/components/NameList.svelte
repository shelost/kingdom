<script lang="ts">
	/**
	 * A person's names, or a group's members, as the wiki shows them: the name large in Stele,
	 * a coloured kind (name, title, epithet) with its icon, where it comes from, and a seal for
	 * how true it is. Origin, source and notes open on a tap. Data: `$lib/personNames`.
	 */
	import {
		GROUP_LABEL,
		KIND,
		ORIGIN,
		ORIGIN_TRUTH,
		TRUTH,
		type EtymologyTruth,
		type NameGroup,
		type PersonName
	} from '$lib/personNames';

	let {
		rows,
		ko,
		members = false,
		entryId,
		onOpen
	}: {
		rows: PersonName[];
		ko: boolean;
		/** A group's roster, not one person's names. */
		members?: boolean;
		entryId: string;
		onOpen: (id: string) => void;
	} = $props();

	const GROUPS: NameGroup[] = ['name', 'title', 'epithet'];

	let revealedFor = $state<string | null>(null);
	let open = $state<Set<string>>(new Set());

	let showSpoilers = $derived(revealedFor === entryId);
	let shown = $derived(rows.filter((r) => !r.spoiler || showSpoilers));
	let hidden = $derived(rows.length - shown.length);
	let groups = $derived(
		members
			? [{ g: 'name' as NameGroup, rows: shown }]
			: GROUPS.map((g) => ({ g, rows: shown.filter((r) => KIND[r.kind].group === g) })).filter((x) => x.rows.length)
	);
	let truths = $derived(
		(Object.keys(ORIGIN_TRUTH) as EtymologyTruth[]).filter((t) => shown.some((r) => r.truth === t || r.etymology?.truth === t))
	);

	const key = (r: PersonName, i: number) => `${entryId}:${r.name}:${i}`;
	function toggle(k: string) {
		const next = new Set(open);
		if (next.has(k)) next.delete(k);
		else next.add(k);
		open = next;
	}
	const foreign = (r: PersonName) => r.origin === 'chinese' || r.origin === 'japanese' || r.origin === 'turkic';
	const hasMore = (r: PersonName) => !!(r.from || r.note || r.source || r.id || r.etymology?.source);
</script>

<section class="names">
	<h2>{members ? (ko ? '구성원' : 'Members') : ko ? '이름' : 'Names'}</h2>

	{#each groups as { g, rows: list } (g)}
		{#if groups.length > 1 && g !== 'name'}
			<h3 class="group-head">{ko ? GROUP_LABEL[g].ko : GROUP_LABEL[g].en}</h3>
		{/if}
		<ul class="list">
			{#each list as r, i (key(r, i))}
				{@const k = KIND[r.kind]}
				{@const o = r.origin ? ORIGIN[r.origin] : null}
				{@const isOpen = open.has(key(r, i))}
				{@const big = ko && r.korean && !foreign(r) ? r.korean : r.name}
				{@const sub = ko && r.korean && !foreign(r) ? r.name : r.korean}
				<li class="row" class:spoiled={r.spoiler} class:record={r.truth === 'record'} style:--kc={k.color}>
					<button
						type="button"
						class="main"
						aria-expanded={hasMore(r) ? isOpen : undefined}
						disabled={!hasMore(r)}
						onclick={() => toggle(key(r, i))}
					>
						<span class="kind">
							<span class="material-symbols-outlined icon" aria-hidden="true">{k.icon}</span>
							{ko ? (r.labelKo ?? k.ko) : (r.label ?? k.en)}
						</span>
						<span class="title">
							<span class="big" class:hangul={/[가-힣]/.test(big)}>{big}</span>
							{#if r.hanja}<span class="hanja" class:foreign={foreign(r)}>{r.hanja}</span>{/if}
							{#if r.truth}
								<span class="seal seal-{r.truth}" title={ko ? TRUTH[r.truth].ko : TRUTH[r.truth].en}>{TRUTH[r.truth].seal}</span>
							{/if}
						</span>
						{#if sub || r.native || r.meaning}
							<span class="sub">
								{#if sub}
									<span class="reading">
										{#if foreign(r)}<span class="reading-tag">{r.hanja && r.origin !== 'japanese' && !r.sinoKorean ? (ko ? '우리 음' : 'Korean reading') : ko ? '한글 표기' : 'In Hangul'}</span>{/if}{sub}
									</span>
								{/if}
								{#if r.native}
									{#if r.origin === 'turkic'}<span class="native runes" dir="rtl" lang="otk">{r.native}</span>{:else}<span class="native" lang={r.origin === 'japanese' ? 'ja' : undefined}>{r.native}</span>{/if}
								{/if}
								{#if ko ? r.meaningKo : r.meaning}<span class="meaning">“{ko ? r.meaningKo : r.meaning}”</span>{/if}
							</span>
						{/if}
						{#if r.etymology}
							{@const e = r.etymology}
							<span class="etymology">
								{ko ? e.ko : e.en}<span class="seal seal-{e.truth}" title={ko ? ORIGIN_TRUTH[e.truth].ko : ORIGIN_TRUTH[e.truth].en}>{ORIGIN_TRUTH[e.truth].seal}</span>
							</span>
						{/if}
						{#if o}
							<span class="origin" title={ko ? o.ko : o.en}>
								{#if o.crest}<img src={o.crest} alt="" />{:else}<span class="glyph">{o.glyph}</span>{/if}
								<span class="origin-label">{ko ? o.ko : o.en}</span>
							</span>
						{/if}
					</button>
					{#if isOpen}
						<div class="more">
							{#if ko ? r.fromKo : r.from}<p>{ko ? r.fromKo : r.from}</p>{/if}
							{#if ko ? r.noteKo : r.note}<p class="note">{ko ? r.noteKo : r.note}</p>{/if}
							{#if r.etymology?.source}
								<p class="foot">
									<span class="foot-truth">{ko ? '이름의 유래' : 'Where the name comes from'}</span>
									<span>{ko ? (r.etymology.sourceKo ?? r.etymology.source) : r.etymology.source}</span>
								</p>
							{/if}
							<p class="foot">
								{#if r.etymology?.source && (r.truth || r.source)}<span class="foot-truth">{ko ? '이름' : 'The name'}</span>{/if}
								{#if r.truth}<span class="foot-truth">{ko ? TRUTH[r.truth].ko : TRUTH[r.truth].en}</span>{/if}
								{#if ko ? r.sourceKo : r.source}<span>{ko ? r.sourceKo : r.source}</span>{/if}
								{#if r.id}
									{@const id = r.id}
									<button type="button" class="linkish" onclick={() => onOpen(id)}>{ko ? '항목 열기' : 'Open entry'}</button>
								{/if}
							</p>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}

	<p class="foot-line">
		{#each truths as t (t)}
			<span class="key"><span class="seal seal-{t}">{ORIGIN_TRUTH[t].seal}</span>{ko ? ORIGIN_TRUTH[t].ko : ORIGIN_TRUTH[t].en}</span>
		{/each}
		{#if hidden}
			<button type="button" class="linkish reveal" onclick={() => (revealedFor = entryId)}>
				{ko ? `이야기 끝에 밝혀지는 이름 ${hidden}개` : `${hidden === 1 ? 'A name' : `${hidden} names`} the story reveals late`}
			</button>
		{/if}
	</p>
</section>

<style lang="scss">
	.names {
		margin: 0 0 2.9rem;
	}
	.group-head {
		margin: 1.1rem 0 0.45rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--fg-faint);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	.row {
		position: relative;
		border-radius: 0.8rem;
		background: color-mix(in srgb, var(--kc) 6%, transparent);
		transition: background 200ms var(--ease, ease);
		&::before {
			content: '';
			position: absolute;
			left: 0;
			top: 0.8rem;
			bottom: 0.8rem;
			width: 2px;
			border-radius: 2px;
			background: var(--kc);
			opacity: 0.8;
		}
	}
	.main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas:
			'kind origin'
			'title title'
			'sub sub'
			'etymology etymology';
		row-gap: 0.15rem;
		width: 100%;
		padding: 0.7rem 0.95rem 0.75rem;
		border-radius: inherit;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		&:disabled {
			cursor: default;
		}
		&:not(:disabled):hover {
			background: color-mix(in srgb, var(--kc) 5%, transparent);
		}
	}
	.kind {
		grid-area: kind;
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--ui);
		font-size: 0.76rem;
		font-weight: 500;
		letter-spacing: 0.01em;
		color: var(--kc);
		& .icon {
			font-size: 0.95rem;
		}
	}
	.title {
		grid-area: title;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.6rem;
	}
	/* Stele holds the hanja; Hangul and Latin fall to Noto Serif KR in the same stack. */
	/* Latin falls to the title serif (it has Ō and ū); hanja take Stele. */
	.big {
		font-family: 'Stele', var(--serif);
	}
	.hanja {
		font-family: var(--stele);
	}
	.big.hangul,
	.reading {
		font-family: var(--stele-hangul);
		font-weight: 400;
	}
	/* Tang and Yamato hanja keep the printed face (docs/brain/art/stele-font.md). */
	.hanja.foreign {
		font-family: 'Stele Text', 'Noto Serif KR', serif;
	}
	.big {
		font-size: 1.5rem;
		font-weight: 600;
		line-height: 1.2;
		color: var(--fg-strong, var(--fg));
	}
	.hanja {
		font-size: 1.5rem;
		line-height: 1.2;
		color: var(--fg);
		opacity: 0.85;
	}
	.sub {
		grid-area: sub;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.15rem 0.7rem;
		font-size: 0.85rem;
		color: var(--fg-dim);
	}
	/* Where the name comes from: a plain sentence, with how sure it is at its end. */
	.etymology {
		grid-area: etymology;
		max-width: 60ch;
		margin-top: 0.3rem;
		font-size: 0.95rem;
		line-height: 1.5;
		color: var(--fg);
		text-wrap: pretty;
		& .seal {
			width: 1.05rem;
			height: 1.05rem;
			margin-left: 0.4rem;
			font-size: 0.65rem;
			vertical-align: -0.1rem;
		}
	}
	.reading {
		font-size: 1.05rem;
		color: var(--fg);
	}
	.reading-tag {
		margin-right: 0.35rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		letter-spacing: 0.01em;
		color: var(--fg-faint);
	}
	.native {
		font-size: 0.9rem;
	}
	.runes {
		font-family: 'Noto Sans Old Turkic', 'Segoe UI Historic', 'Noto Sans', var(--serif);
		font-size: 1.1rem;
		letter-spacing: 0.08em;
		unicode-bidi: isolate;
	}
	.meaning {
		font-style: italic;
	}
	.origin {
		grid-area: origin;
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--ui);
		font-size: 0.68rem;
		color: var(--fg-dim);
		& img {
			width: 1.05rem;
			height: 1.05rem;
		}
	}
	.glyph {
		display: inline-grid;
		place-items: center;
		width: 1.05rem;
		height: 1.05rem;
		border: 1px solid color-mix(in srgb, var(--fg) 30%, transparent);
		border-radius: 50%;
		font-family: var(--stele);
		font-size: 0.68rem;
		line-height: 1;
		color: var(--fg);
	}
	/* The seal by a name: record is solid vermilion; the rest are outlines. */
	.seal {
		display: inline-grid;
		place-items: center;
		width: 1.3rem;
		height: 1.3rem;
		align-self: center;
		border-radius: 0.2rem;
		font-family: var(--stele);
		font-size: 0.8rem;
		line-height: 1;
		color: #c8432f;
		border: 1.5px solid currentColor;
	}
	.seal-record {
		background: #b8382a;
		border-color: #b8382a;
		color: #fff4e6;
	}
	.seal-reading,
	.seal-late,
	.seal-characters,
	.seal-unknown {
		color: var(--fg-faint);
	}
	.seal-invention {
		color: var(--invented-year, #e2709e);
	}
	.spoiled .big {
		color: var(--kc);
	}
	.more {
		padding: 0 0.75rem 0.65rem;
		font-size: 0.85rem;
		line-height: 1.45;
		color: var(--fg-dim);
		& p {
			margin: 0 0 0.3rem;
		}
		& .note {
			font-style: italic;
		}
	}
	.foot {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.9rem;
		font-size: 0.75rem;
		color: var(--fg-faint);
	}
	.foot-truth {
		font-weight: 600;
	}
	.foot-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
		margin: 0.7rem 0 0;
		font-size: 0.75rem;
		color: var(--fg-faint);
		& .seal {
			width: 1.05rem;
			height: 1.05rem;
			font-size: 0.65rem;
			margin-right: 0.3rem;
		}
	}
	.key {
		display: inline-flex;
		align-items: center;
	}
	.linkish {
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		color: var(--wiki-link);
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.reveal {
		font-size: 0.78rem;
	}
</style>
