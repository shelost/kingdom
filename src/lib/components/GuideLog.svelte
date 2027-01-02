<script lang="ts">
	/**
	 * The guide's conversation, shared by the corner panel and the full page.
	 * `anchor="bottom"` sticks to the newest token (the panel). `anchor="turn"` lifts each
	 * new question to the top and leaves room under it for the answer (the page).
	 */
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';
	import { lift, settle } from '$lib/guideMotion';
	import { storyAsk, lastAssistant, type AskMsg } from '$lib/storyAsk.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { askAutoScroll } from '$lib/askScroll';
	import GuideAnswer from '$lib/components/GuideAnswer.svelte';

	type Turn = { key: string; user?: AskMsg; reply?: AskMsg };

	let {
		large = false,
		anchor = 'bottom',
		onretry,
		onask,
		empty
	}: {
		large?: boolean;
		anchor?: 'bottom' | 'turn';
		onretry: () => void;
		/** Ask a follow-up question straight from an answer. */
		onask?: (q: string) => void;
		empty?: Snippet;
	} = $props();

	const ko = $derived(reading.lang === 'ko');
	const live = $derived(storyAsk.pending ? lastAssistant() : undefined);
	const lastId = $derived(storyAsk.messages[storyAsk.messages.length - 1]?.id);

	const turns = $derived.by(() => {
		const out: Turn[] = [];
		for (const m of storyAsk.messages) {
			if (m.role === 'user') out.push({ key: m.id, user: m });
			else if (out.length && !out[out.length - 1].reply) out[out.length - 1].reply = m;
			else out.push({ key: m.id, reply: m });
		}
		return out;
	});
	const lastUserId = $derived(turns[turns.length - 1]?.user?.id);

	/** "more", "why?", "더 알려줘": a nudge, not a heading. It stays small over its answer. */
	const isAside = (q: string) => q.trim().length <= 18 && q.trim().split(/\s+/).length <= 3;

	function askFrom(q: string, from?: Element) {
		lift(from);
		onask?.(q);
	}

	let logEl = $state<HTMLElement | undefined>();
	let lastTurnEl: HTMLElement | undefined;
	let pinned = $state(true);
	let spacer = $state(0);

	function attachLog(el: HTMLElement) {
		logEl = el;
		pinned = true;
		const cleanup =
			anchor === 'bottom'
				? askAutoScroll(el, (sticky) => {
						pinned = sticky;
					})
				: () => {};
		return () => {
			if (logEl === el) logEl = undefined;
			cleanup();
		};
	}

	/** Room under the newest turn, so it can sit at the top of the page while it is short. */
	function measure() {
		if (!logEl || !lastTurnEl) {
			spacer = 0;
			return;
		}
		const cs = getComputedStyle(logEl);
		const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
		spacer = Math.max(0, logEl.clientHeight - pad - lastTurnEl.offsetHeight - 24);
	}

	function attachLastTurn(el: HTMLElement) {
		lastTurnEl = el;
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		if (logEl) ro.observe(logEl);
		measure();
		return () => {
			ro.disconnect();
			if (lastTurnEl === el) lastTurnEl = undefined;
		};
	}

	let seenUser: string | undefined | null = null;
	$effect(() => {
		const id = lastUserId;
		if (anchor !== 'turn' || !logEl) return;
		const first = seenUser === null;
		if (!first && id === seenUser) return;
		seenUser = id;
		void tick().then(() =>
			requestAnimationFrame(() => {
				if (!logEl || !lastTurnEl) return;
				measure();
				/* It stops below the page's header, where the first question stands. */
				const head = parseFloat(getComputedStyle(logEl).paddingTop);
				logEl.scrollTo({ top: Math.max(0, lastTurnEl.offsetTop - head), behavior: first ? 'instant' : 'smooth' });
			})
		);
	});

	function jumpToLatest() {
		if (!logEl) return;
		pinned = true;
		logEl.scrollTo({ top: logEl.scrollHeight, behavior: 'smooth' });
	}

</script>

<div
	class="log"
	class:large
	role="log"
	aria-live="polite"
	aria-busy={storyAsk.pending}
	onwheel={(e) => e.stopPropagation()}
	{@attach attachLog}
>
	<div class="column">
		{#if !storyAsk.messages.length && empty}
			{@render empty()}
		{/if}
		{#each turns as turn, i (turn.key)}
			<div class="turn" {@attach anchor === 'turn' && i === turns.length - 1 ? attachLastTurn : undefined}>
				{#if turn.user}
					<p class="asked" class:aside={i > 0 && isAside(turn.user.content)} in:settle>{turn.user.content}</p>
				{/if}
				{#if turn.reply}
					{@const m = turn.reply}
					<GuideAnswer
						{m}
						{large}
						onask={onask && askFrom}
						{onretry}
						live={m.id === live?.id}
						last={m.id === lastId && !storyAsk.pending}
					/>
				{/if}
			</div>
		{/each}
		{#if storyAsk.error}
			<p class="err">
				{storyAsk.error}
				{#if !storyAsk.pending && turns.length}
					<button type="button" onclick={onretry}>{ko ? '다시 시도' : 'Try again'}</button>
				{/if}
			</p>
		{/if}
		{#if anchor === 'turn' && turns.length}
			<div class="spacer" style:height="{spacer}px" aria-hidden="true"></div>
		{/if}
	</div>
</div>

{#if anchor === 'bottom' && !pinned && storyAsk.messages.length}
	<button type="button" class="jump" onclick={jumpToLatest} aria-label={ko ? '맨 아래로' : 'Jump to latest'}>
		<span class="material-symbols-outlined" aria-hidden="true">arrow_downward</span>
	</button>
{/if}

<style lang="scss">
	.log {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
		padding: 0.4rem 1.2rem 1.4rem;
		scrollbar-width: thin;
		scrollbar-color: var(--guide-line) transparent;
		&.large {
			padding: calc(5rem + env(safe-area-inset-top, 0px)) 1.5rem 11rem;
		}
	}

	.column {
		min-height: 100%;
		display: flex;
		flex-direction: column;
		gap: 2rem;
		.large & {
			min-height: 0;
			max-width: 42rem;
			margin: 0 auto;
			gap: 4rem;
		}
	}

	.turn {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		.large & {
			gap: 1.3rem;
		}
	}

	/* The question stands over its answer as a heading would. In flight it passes over the input. */
	.asked {
		position: relative;
		z-index: 4;
		width: fit-content;
		margin: 0;
		font-family: var(--guide-voice);
		font-size: 1.25rem;
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--guide-lamp);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		text-wrap: balance;
		.large & {
			font-size: clamp(1.5rem, 3.4vw, 1.9rem);
			line-height: 1.22;
			letter-spacing: -0.015em;
		}
		&.aside {
			font-size: 1.05rem;
			letter-spacing: 0;
			.large & {
				font-size: 1.2rem;
			}
		}
	}

	.err {
		margin: 0;
		.large & {
			margin-top: -2.7rem;
			font-size: 1rem;
		}
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--guide-soft);
		button {
			margin-left: 0.4rem;
			padding: 0;
			border: none;
			background: none;
			font: inherit;
			color: var(--guide-lamp);
			text-decoration: underline;
			text-underline-offset: 0.2em;
			cursor: pointer;
		}
	}

	.spacer {
		flex: 0 0 auto;
		margin-top: -2rem;
	}

	.jump {
		position: absolute;
		left: 50%;
		bottom: 5.6rem;
		z-index: 2;
		width: 2.2rem;
		height: 2.2rem;
		display: grid;
		place-items: center;
		border: 1px solid var(--guide-line);
		border-radius: 50%;
		background: var(--guide-raised);
		color: var(--guide-cream);
		cursor: pointer;
		transform: translateX(-50%);
		& .material-symbols-outlined {
			font-size: 1.1rem;
		}
	}
</style>
