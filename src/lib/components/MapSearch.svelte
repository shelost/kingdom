<script lang="ts" module>
	/** One thing the map can find: a place, a pass, a fort, a port, a resource, a wood, a line of defence. */
	export type MapFind = {
		key: string;
		en: string;
		ko: string;
		/** Other names it answers to (romanizations, hanja, old names). */
		also?: string[];
		kind: { en: string; ko: string; icon: string };
		/** A tint for the kind's dot. */
		color?: string;
	};
</script>

<script lang="ts">
	/**
	 * The map's search: type a name in English, Korean or hanja and pick from the list; the map flies there.
	 * Arrow keys move through the list, Enter takes the first, Escape clears.
	 */
	let { items, ko, onpick }: { items: MapFind[]; ko: boolean; onpick: (f: MapFind) => void } = $props();

	let q = $state('');
	let open = $state(false);
	let at = $state(0);
	let input: HTMLInputElement | undefined = $state();

	const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ’'·\-\s.]/g, '');
	const index = $derived(items.map((f) => ({ f, keys: [f.en, f.ko, ...(f.also ?? [])].map(fold) })));
	const hits = $derived.by(() => {
		const n = fold(q);
		if (!n) return [];
		const scored: { f: MapFind; s: number }[] = [];
		for (const { f, keys } of index) {
			let s = -1;
			for (const k of keys) {
				if (k === n) s = Math.max(s, 3);
				else if (k.startsWith(n)) s = Math.max(s, 2);
				else if (k.includes(n)) s = Math.max(s, 1);
			}
			if (s >= 0) scored.push({ f, s });
		}
		return scored
			.sort((a, b) => b.s - a.s || a.f.en.length - b.f.en.length)
			.slice(0, 9)
			.map((x) => x.f);
	});
	$effect(() => {
		void hits;
		at = 0;
	});

	function take(f: MapFind | undefined) {
		if (!f) return;
		onpick(f);
		q = ko ? f.ko : f.en;
		open = false;
		input?.blur();
	}
	function key(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			at = Math.min(hits.length - 1, at + 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			at = Math.max(0, at - 1);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			take(hits[at]);
		} else if (e.key === 'Escape') {
			e.stopPropagation();
			q = '';
			open = false;
			input?.blur();
		}
	}
</script>

<div class="search" role="search">
	<label class="field">
		<span class="material-symbols-outlined" aria-hidden="true">search</span>
		<input
			bind:this={input}
			bind:value={q}
			type="search"
			placeholder={ko ? '지도에서 찾기' : 'Search the map'}
			aria-label={ko ? '지도에서 찾기' : 'Search the map'}
			aria-autocomplete="list"
			aria-controls="map-search-list"
			aria-expanded={open && hits.length > 0}
			autocomplete="off"
			spellcheck="false"
			onfocus={() => (open = true)}
			oninput={() => (open = true)}
			onblur={() => setTimeout(() => (open = false), 150)}
			onkeydown={key}
		/>
	</label>
	{#if open && hits.length}
		<ul class="list" id="map-search-list" role="listbox">
			{#each hits as f, i (f.key)}
				<li role="option" aria-selected={i === at}>
					<button type="button" class:on={i === at} onmousedown={(e) => e.preventDefault()} onclick={() => take(f)} onpointerenter={() => (at = i)}>
						<span class="material-symbols-outlined kind-icon" style:color={f.color} aria-hidden="true">{f.kind.icon}</span>
						<span class="name">{ko ? f.ko : f.en}<small>{ko ? f.en : f.ko}</small></span>
						<span class="kind">{ko ? f.kind.ko : f.kind.en}</span>
					</button>
				</li>
			{/each}
		</ul>
	{:else if open && q.trim()}
		<p class="none">{ko ? '찾는 곳이 없습니다' : 'Nothing by that name'}</p>
	{/if}
</div>

<style>
	.search {
		position: relative;
		margin: 0.15rem 0 0.1rem;
	}
	.field {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0 0.6rem;
		height: 2.1rem;
		border-radius: 999px;
		background: color-mix(in srgb, currentColor 7%, transparent);
		border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
		cursor: text;
		&:focus-within {
			border-color: color-mix(in srgb, var(--accent, #c9a24a) 80%, transparent);
			background: color-mix(in srgb, currentColor 10%, transparent);
		}
		.material-symbols-outlined {
			font-size: 1.15rem;
			opacity: 0.65;
		}
	}
	input {
		flex: 1;
		min-width: 0;
		border: 0;
		outline: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		&::-webkit-search-cancel-button {
			cursor: pointer;
		}
	}
	.list,
	.none {
		position: absolute;
		z-index: 20;
		top: calc(100% + 0.3rem);
		left: 0;
		right: 0;
		margin: 0;
		padding: 0.3rem;
		list-style: none;
		border-radius: 0.8rem;
		background: rgb(14 13 15 / 0.96);
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.98);
		}
		border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
		box-shadow: 0 10px 30px #0007;
		backdrop-filter: blur(12px);
	}
	.none {
		padding: 0.6rem 0.8rem;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.list button {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		width: 100%;
		padding: 0.4rem 0.5rem;
		border: 0;
		border-radius: 0.55rem;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		&.on {
			background: color-mix(in srgb, currentColor 11%, transparent);
		}
	}
	.kind-icon {
		font-size: 1.1rem;
	}
	.name {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		font-size: 0.88rem;
		font-weight: 600;
		line-height: 1.15;
		overflow: hidden;
		small {
			font-weight: 450;
			font-size: 0.75rem;
			opacity: 0.6;
		}
	}
	.kind {
		font-size: 0.7rem;
		letter-spacing: 0.04em;
		opacity: 0.6;
		white-space: nowrap;
	}
</style>
